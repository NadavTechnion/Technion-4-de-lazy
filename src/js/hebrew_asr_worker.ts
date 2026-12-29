// Hebrew speech recognition on the computer's own GPU: ivrit.ai's Whisper large-v3-turbo through Transformers.js.
// The library and its WebAssembly ship inside the extension. The model's weights (data, not code) are downloaded once
// from Hugging Face and kept in the browser's cache. The audio never leaves this worker.
import {
	env,
	LogitsProcessor,
	LogitsProcessorList,
	pipeline,
	type AutomaticSpeechRecognitionPipeline,
	type Tensor,
} from "@huggingface/transformers";
import runtime from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url";
import {applyTimestampRules, stepWindow, tokensToLines} from "../asr/whisper_decode";

const MODEL = "ivrit-ai/whisper-large-v3-turbo-onnx";
const RATE = 16000;
const WINDOW = 30 * RATE;
const START_OF_PREVIOUS = 50362;
const START = 50258;
const MAX_HINT_TOKENS = 140;

/** `final`: the recording ends with this audio, so transcribe its tail too instead of handing it back. */
export type AsrRequest = {pcm: Float32Array<ArrayBuffer>; base: number; final: boolean; hint: string};
export type AsrMessage =
	| {type: "load"; bytes: number}
	| {type: "line"; from: number; to: number; text: string}
	| {type: "step"; at: number}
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

async function transcribe({pcm, base, final, hint}: AsrRequest, send: (m: AsrMessage) => void) {
	const {model, processor, tokenizer} = await load(send);
	const g = model.generation_config as unknown as Generation;
	// Course terms go in as "previous text", which nudges the model toward spelling them correctly.
	const previous = hint
		? [START_OF_PREVIOUS, ...tokenizer.encode(` ${hint}`, {add_special_tokens: false}).slice(0, MAX_HINT_TOKENS)]
		: [];
	const prompt = [...previous.map(Number), START, g.lang_to_id["<|he|>"], g.task_to_id.transcribe];
	const rules = new LogitsProcessorList();
	rules.push(new Timestamps(prompt.length, g.no_timestamps_token_id));
	const decode = (ids: number[]) => tokenizer.decode(ids, {skip_special_tokens: true});

	let pos = 0,
		before = "",
		repeats = 0;
	while (pos < pcm.length - RATE / 2 && (final || pcm.length - pos >= WINDOW)) {
		const part = pcm.subarray(pos, pos + WINDOW);
		const sec = part.length / RATE;
		let advance = sec;
		// Whisper invents text for silence, so silent windows are skipped.
		if (loudness(part) > 0.0015) {
			const {input_features} = await processor!(part);
			const out = (await model.generate({
				inputs: input_features,
				decoder_input_ids: [prompt],
				logits_processor: rules,
				return_timestamps: false,
				begin_suppress_tokens: null,
				max_new_tokens: 300,
			} as unknown as Parameters<typeof model.generate>[0])) as Tensor;
			const made = (out.tolist() as (bigint | number)[][])[0].slice(prompt.length).map(Number);
			const step = stepWindow(
				tokensToLines(made, g.no_timestamps_token_id, sec, decode),
				sec,
				final && pos + part.length >= pcm.length
			);
			advance = step.advance;
			for (const l of step.keep) {
				repeats = l.text === before ? repeats + 1 : 0;
				before = l.text;
				// The same line three times in a row is the model looping, not the lecturer.
				if (repeats < 2)
					send({type: "line", from: base + pos / RATE + l.from, to: base + pos / RATE + l.to, text: l.text});
			}
		}
		pos += Math.round(advance * RATE);
		send({type: "step", at: base + pos / RATE});
	}
	send({type: "done", next: base + pos / RATE});
}

self.addEventListener("message", (e: MessageEvent) => {
	const port = e.ports[0];
	if (!port) return;
	const send = (m: AsrMessage) => port.postMessage(m);
	port.onmessage = (ev: MessageEvent<AsrRequest>) => {
		transcribe(ev.data, send).catch((err: unknown) =>
			send({type: "error", message: String((err as Error)?.message ?? err).slice(0, 300)})
		);
	};
});
