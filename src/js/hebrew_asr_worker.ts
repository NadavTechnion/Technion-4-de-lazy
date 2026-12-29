// Hebrew speech recognition on the computer's own GPU: ivrit.ai's Whisper large-v3-turbo through Transformers.js.
// The library and its WebAssembly ship inside the extension. The model's weights (data, not code) are downloaded once
// from Hugging Face and kept in the browser's cache. The audio never leaves this worker.
import {
	BaseStreamer,
	env,
	InterruptableStoppingCriteria,
	LogitsProcessor,
	LogitsProcessorList,
	pipeline,
	type AutomaticSpeechRecognitionPipeline,
	type Tensor,
} from "@huggingface/transformers";
import runtime from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url";
import {
	applyTimestampRules,
	collapseRepeats,
	isLooping,
	isSettled,
	stepWindow,
	tokensToLines,
	type Line,
} from "../asr/whisper_decode";

const MODEL = "ivrit-ai/whisper-large-v3-turbo-onnx";
const RATE = 16000;
const START = 50258;

/** One window of up to 30 seconds. `last`: nothing is missing after it, so keep a line that touches its end. */
export type AsrRequest = {pcm: Float32Array<ArrayBuffer>; base: number; last: boolean};
/** Instead of a window: get the model ready, or drop the window in progress because the student jumped elsewhere. */
export type AsrCommand = "load" | "skip";
export type AsrMessage =
	| {type: "load"; bytes: number}
	| {type: "line"; from: number; to: number; text: string}
	| {type: "done"; next: number}
	| {type: "error"; message: string};

env.allowLocalModels = false;
env.useWasmCache = false; // it is already local, and chrome-extension:// files can't go into the Cache API
env.backends.onnx.wasm!.wasmPaths = {wasm: new URL(runtime, self.location.href).href};

type Generation = {
	no_timestamps_token_id: number;
	lang_to_id: Record<string, number>;
	task_to_id: Record<string, number>;
};

class Timestamps extends LogitsProcessor {
	private readonly prompt: number;
	private readonly noTimestamps: number;
	constructor(prompt: number, noTimestamps: number) {
		super();
		this.prompt = prompt;
		this.noTimestamps = noTimestamps;
	}
	_call(ids: bigint[][], logits: Tensor) {
		ids.forEach((row, i) => {
			const scores = (logits as unknown as {data: Float32Array}[])[i].data;
			applyTimestampRules(scores, row.slice(this.prompt), this.noTimestamps);
		});
		return logits;
	}
}

let loading: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
function load(send: (m: AsrMessage) => void) {
	const got: Record<string, number> = {};
	loading ??= pipeline("automatic-speech-recognition", MODEL, {
		device: "webgpu",
		dtype: {encoder_model: "q4f16", decoder_model_merged: "q4f16"},
		progress_callback: (p) => {
			if (p.status !== "progress") return;
			got[p.file] = p.loaded;
			send({type: "load", bytes: Object.values(got).reduce((a, b) => a + b, 0)});
		},
	}) as Promise<AutomaticSpeechRecognitionPipeline>;
	return loading;
}

function loudness(x: Float32Array) {
	let sum = 0;
	for (let i = 0; i < x.length; i += 8) sum += x[i] * x[i];
	return Math.sqrt(sum / (x.length / 8));
}

/** Hands over the tokens made so far after each one, so lines are shown while the model still works. */
class Progress extends BaseStreamer {
	private readonly tokens: number[] = [];
	private readonly report: (tokens: number[]) => void;
	private readonly skip: number;
	constructor(prompt: number, report: (tokens: number[]) => void) {
		super();
		this.skip = prompt;
		this.report = report;
	}
	put(value: bigint[][]) {
		this.tokens.push(...value[0].map(Number));
		if (this.tokens.length > this.skip) this.report(this.tokens.slice(this.skip));
	}
	end() {}
}

const stopper = new InterruptableStoppingCriteria();
let skipped = false;
let before = "";
let repeats = 0;

/*
 * The model gets no text hint (Whisper's "previous text"), although it could be given the slide titles. Tried on real
 * lectures: English titles alone made it write invented English, loop or stay silent in 5 windows out of 5, and a
 * Hebrew sentence around them still looped in 1 of 5. Without a hint: none. Terms are fixed afterwards instead.
 */
async function transcribe({pcm, base, last}: AsrRequest, send: (m: AsrMessage) => void) {
	const {model, processor, tokenizer} = await load(send);
	skipped = false;
	const g = model.generation_config as unknown as Generation;
	const noTimestamps = g.no_timestamps_token_id;
	const prompt = [START, g.lang_to_id["<|he|>"], g.task_to_id.transcribe];
	const rules = new LogitsProcessorList();
	rules.push(new Timestamps(prompt.length, noTimestamps));

	/** Transcribes from second `from` of the window. Returns where to go on, and whether the model got stuck there. */
	async function attempt(from: number, careful: boolean): Promise<{next: number; stuck: boolean}> {
		const part = pcm.subarray(Math.round(from * RATE));
		const sec = part.length / RATE;
		// Whisper invents text for silence, so silent windows are skipped.
		if (sec < 0.2 || loudness(part) <= 0.0015) return {next: from + sec, stuck: false};
		stopper.reset();
		const toLines = (made: number[]) =>
			tokensToLines(made, noTimestamps, sec, (ids) => tokenizer.decode(ids, {skip_special_tokens: true}));
		let sent = 0;
		let reached = 0;
		let stuck = false;
		const show = (lines: Line[]) => {
			for (const l of lines.slice(sent)) {
				const text = collapseRepeats(l.text);
				repeats = text === before ? repeats + 1 : 0;
				before = text;
				if (repeats < 2) send({type: "line", from: base + from + l.from, to: base + from + l.to, text});
				sent++;
				reached = l.to;
			}
		};
		const {input_features} = await processor!(part);
		const out = (await model.generate({
			inputs: input_features,
			decoder_input_ids: [prompt],
			logits_processor: rules,
			stopping_criteria: stopper,
			streamer: new Progress(prompt.length, (made) => {
				if (isLooping(made)) {
					stuck = true;
					stopper.interrupt();
				} else if (made.at(-1)! > noTimestamps) {
					const lines = toLines(made);
					const open = lines.findIndex((l) => !isSettled(l, sec));
					show(open < 0 ? lines : lines.slice(0, open));
				}
			}),
			return_timestamps: false,
			begin_suppress_tokens: null,
			max_new_tokens: 300,
			// On a second try, no phrase of 8 tokens may come back within the window, which breaks the loop.
			...(careful ? {no_repeat_ngram_size: 8} : {}),
		} as unknown as Parameters<typeof model.generate>[0])) as Tensor;
		if (stuck || skipped) return {next: from + reached, stuck};
		const made = (out.tolist() as (bigint | number)[][])[0].slice(prompt.length).map(Number);
		const {keep, advance} = stepWindow(toLines(made), sec, last);
		show(keep);
		return {next: from + advance, stuck: false};
	}

	let {next, stuck} = await attempt(0, false);
	if (stuck && !skipped) ({next, stuck} = await attempt(next, true));
	// Still stuck: leave a few seconds without a caption and go on from there.
	if (stuck && !skipped) next = Math.min(next + 5, pcm.length / RATE);
	send({type: "done", next: base + next});
}

self.addEventListener("message", (e: MessageEvent) => {
	const port = e.ports[0];
	if (!port) return;
	const send = (m: AsrMessage) => port.postMessage(m);
	port.onmessage = (ev: MessageEvent<AsrRequest | AsrCommand>) => {
		if (ev.data === "skip") {
			skipped = true;
			return stopper.interrupt();
		}
		const work =
			ev.data === "load" ? load(send).then(() => send({type: "done", next: 0})) : transcribe(ev.data, send);
		work.catch((err: unknown) =>
			send({type: "error", message: String((err as Error)?.message ?? err).slice(0, 300)})
		);
	};
});
