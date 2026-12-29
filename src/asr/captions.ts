// Hebrew captions for a Panopto recording, made on this computer. Used by panopto_study.ts, which owns the panel.
// Flow: pick the first missing part at the playback position → hand up to 30 seconds of audio to the engine
// (hebrew_asr.html, an invisible extension frame) → fix course terms → show each line over the video as it arrives.
import type {AsrCommand, AsrMessage, AsrRequest} from "../js/hebrew_asr_worker";
import type {Line} from "./whisper_decode";
import {audioBetween, audioIndex, httpRange, readMoov} from "./mp4_audio";
import {Coverage} from "./coverage";
import {termFixer} from "./hebrew_fixes";

const RATE = 16000;
const WINDOW = 30; // the most the model takes at once
const QUICK = 12; // when the student is waiting for captions right here, a shorter window answers sooner
const CHUNK = 120; // seconds of audio read ahead
const KEEP = 40; // saved recordings; a two-hour lecture is roughly 200 KB
const INDEX = "he_captions_index";
const keyOf = (id: string) => `he_captions_${id}`;

export type Captions = {
	/** Finished lines of the whole recording, or null while there is no full transcript. */
	complete: () => Line[] | null;
	lines: () => Line[];
	running: () => boolean;
	visible: () => boolean;
	setVisible: (on: boolean) => void;
	start: () => Promise<void>;
	stop: () => void;
	/** Use a ready transcript (an SRT the student loaded) instead of transcribing. */
	use: (ready: Line[]) => Promise<void>;
};
type Events = {
	status: (text: string, kind?: "" | "ok" | "err") => void;
	/** Lines were added, cleared or restored, or a run started or ended. */
	changed: () => void;
	/** Playback moved to this line (or to a moment without one). */
	now: (line: Line | null) => void;
};

const clock = (s: number) =>
	`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const mainVideo = () => {
	const all = Array.from(document.querySelectorAll("video")).filter((v) => v.currentSrc.startsWith("https:"));
	return all.find((v) => v.id === "primaryVideo") ?? all[0] ?? null;
};

async function toPcm(m4a: Uint8Array<ArrayBuffer>): Promise<Float32Array<ArrayBuffer>> {
	const audio = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(m4a.buffer); // also resamples to 16 kHz
	const out = new Float32Array(audio.length);
	for (let c = 0; c < audio.numberOfChannels; c++) {
		const data = audio.getChannelData(c);
		for (let i = 0; i < data.length; i++) out[i] += data[i] / audio.numberOfChannels;
	}
	return out;
}

/** Hands out short stretches of audio, reading ahead so the model never waits for the network. */
function audioFeed(url: string, total: number) {
	type Chunk = {from: number; to: number; pcm: Float32Array<ArrayBuffer>};
	const get = httpRange(url);
	const index = readMoov(get).then(audioIndex);
	index.catch(() => {}); // reported by whoever awaits it below
	let now: Chunk | null = null;
	let ahead: {from: number; chunk: Promise<Chunk | null>} | null = null;
	const load = async (from: number, to: number): Promise<Chunk> => {
		const audio = await audioBetween(get, await index, from, Math.min(to, total));
		const pcm = await toPcm(audio.m4a);
		return {from: audio.from, to: audio.from + pcm.length / RATE, pcm};
	};
	const holds = (c: Chunk | null, from: number, to: number): c is Chunk =>
		!!c && from >= c.from - 0.1 && (to <= c.to + 0.1 || c.to >= total - 0.5);
	return async (from: number, to: number) => {
		if (!holds(now, from, to) && ahead) {
			// After a jump the part read ahead is of no use: don't wait for it.
			if (from >= ahead.from && from < ahead.from + CHUNK) now = await ahead.chunk;
			ahead = null;
		}
		if (!holds(now, from, to)) now = await load(from, from + WINDOW + 5);
		const c = now;
		if (!ahead && c.to < total - 0.5 && to > c.to - 2 * WINDOW) {
			const start = c.to - WINDOW - 1;
			ahead = {from: start, chunk: load(start, c.to + CHUNK).catch(() => null)};
		}
		const a = Math.max(0, Math.round((from - c.from) * RATE));
		return {pcm: c.pcm.slice(a, Math.round((to - c.from) * RATE)), from: c.from + a / RATE};
	};
}

/** The engine frame plus a private channel to it. */
async function connect() {
	const frame = document.createElement("iframe");
	frame.src = chrome.runtime.getURL("html/hebrew_asr.html");
	frame.tabIndex = -1;
	frame.setAttribute("aria-hidden", "true");
	frame.style.cssText = "position:fixed;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
	const ready = new Promise((ok) => frame.addEventListener("load", ok, {once: true}));
	document.body.appendChild(frame);
	await ready;
	const {port1, port2} = new MessageChannel();
	frame.contentWindow!.postMessage("tfdl-asr-connect", new URL(frame.src).origin, [port2]);
	return {
		ask: (request: AsrRequest | AsrCommand, on: (m: AsrMessage) => void) =>
			new Promise<number>((ok, fail) => {
				port1.onmessage = ({data}: MessageEvent<AsrMessage>) => {
					if (data.type === "done") ok(data.next);
					else if (data.type === "error") fail(new Error(data.message));
					else on(data);
				};
				port1.postMessage(request, typeof request === "string" ? [] : [request.pcm.buffer]);
			}),
		skip: () => port1.postMessage("skip" satisfies AsrCommand),
		close: () => {
			port1.close();
			frame.remove();
		},
	};
}

/** Slide headings from the viewer's Contents tab, without its buttons and times. */
const slideHeadings = () =>
	Array.from(document.querySelectorAll("#contentsTabPane li, #contentsTab li, [id*='ontents'] li"), (li) =>
		(li.textContent ?? "")
			.replace(/Retry|Cancel|\d+:\d\d(?::\d\d)?/g, " ")
			.replace(/\s+/g, " ")
			.trim()
	);

export async function hebrewCaptions(id: string, title: () => string, events: Events): Promise<Captions> {
	let lines: Line[] = [];
	let full = false;
	let on = true;
	let run: {stop: () => void} | null = null;

	const saved = (await chrome.storage.local.get(keyOf(id)))[keyOf(id)] as [number, number, string][] | undefined;
	if (saved?.length) {
		lines = saved.map(([from, to, text]) => ({from, to, text}));
		full = true;
	}
	async function save() {
		const index = ((await chrome.storage.local.get(INDEX))[INDEX] ?? []) as string[];
		const next = [id, ...index.filter((x) => x !== id)];
		await chrome.storage.local.remove(next.slice(KEEP).map(keyOf));
		await chrome.storage.local.set({
			[INDEX]: next.slice(0, KEEP),
			[keyOf(id)]: lines.map((l) => [+l.from.toFixed(2), +l.to.toFixed(2), l.text]),
		});
	}

	function add(line: Line) {
		const i = lines.findIndex((l) => l.from > line.from);
		if (i < 0) lines.push(line);
		else lines.splice(i, 0, line);
		events.changed();
	}

	/* ---------- captions over the video ---------- */
	const cap = document.createElement("div");
	cap.id = "tfdl-he-captions";
	cap.dir = "rtl";
	cap.lang = "he";
	cap.setAttribute("aria-hidden", "true"); // the same words are spoken; a screen reader has the panel's list
	cap.style.cssText =
		"position:fixed;z-index:2147483645;transform:translate(-50%,-100%);padding:6px 14px;border-radius:8px;background:rgb(0 0 0/.78);color:#fff;font:600 24px/1.4 system-ui,sans-serif;text-align:center;pointer-events:none;display:none;max-height:4.6em;overflow:hidden";
	// Panopto's own captions sit in the same strip, and for Hebrew lectures they are usually English gibberish.
	const quiet = document.createElement("style");
	quiet.textContent = "#dockedCaptionText,#overlayCaption{visibility:hidden!important}";

	function place() {
		const full = document.fullscreenElement;
		const host = full && full.tagName !== "VIDEO" ? full : document.body;
		if (cap.parentNode !== host) host.appendChild(cap);
		const big = Array.from(document.querySelectorAll("video"), (v) => v.getBoundingClientRect()).sort(
			(a, b) => b.width * b.height - a.width * a.height
		)[0];
		if (!big) return;
		const strip = document.getElementById("dockedCaption")?.getBoundingClientRect();
		const bottom =
			strip && strip.height > 20 && strip.bottom <= innerHeight
				? strip.bottom - 4
				: Math.min(big.bottom, innerHeight - 90) - 12;
		cap.style.left = `${big.left + big.width / 2}px`;
		cap.style.top = `${bottom}px`;
		cap.style.maxWidth = `${big.width * 0.86}px`;
		cap.style.fontSize = `${Math.round(Math.max(16, Math.min(30, big.width / 38)))}px`;
	}
	let current: Line | null = null;
	// What to say over the video during a run, at a moment that hasn't been transcribed yet.
	let waiting = "";
	let transcribed: (t: number) => boolean = () => false;
	setInterval(() => {
		const t = mainVideo()?.currentTime ?? -1;
		const line = lines.find((l) => t >= l.from && t < l.to) ?? null;
		const text = line?.text ?? (transcribed(t) ? "" : waiting);
		const show = on && !!text;
		if (show) {
			place();
			if (cap.textContent !== text) cap.textContent = text;
			cap.style.opacity = line ? "1" : "0.75";
		}
		cap.style.display = show ? "block" : "none";
		if (!on || (!lines.length && !run)) quiet.remove();
		else if (!quiet.isConnected) document.head.appendChild(quiet);
		if (line !== current) events.now((current = line));
	}, 200);

	/* ---------- transcribing ---------- */
	async function start() {
		if (run) return;
		const video = mainVideo();
		if (!navigator.gpu) return events.status("הדפדפן הזה לא תומך ב־WebGPU, שנדרש לתמלול במחשב.", "err");
		if (!video || !Number.isFinite(video.duration))
			return events.status("לא נמצא וידאו לתמלול. הפעילו את ההקלטה ונסו שוב.", "err");
		let live = true;
		let engine: Awaited<ReturnType<typeof connect>> | null = null;
		let busy: {from: number; to: number} | null = null;
		let skipped: boolean;
		const before = full ? lines : null;
		const total = video.duration;
		const done = new Coverage(total);
		transcribed = (t) => !!done.at(t);
		// A jump to a part without captions: drop the current window and go there.
		const jumped = () => {
			const t = video.currentTime;
			if (!busy || done.at(t) || (t >= busy.from - 1 && t <= busy.to)) return;
			skipped = true;
			engine?.skip();
		};
		video.addEventListener("seeked", jumped);
		run = {
			stop: () => {
				live = false;
				waiting = "";
				video.removeEventListener("seeked", jumped);
				engine?.close();
				run = null;
				// Stopped halfway through a redo: the finished transcript from before is still the better one.
				if (!full && before) {
					lines = before;
					full = true;
				}
			},
		};
		const me = run;
		const began = performance.now();
		lines = [];
		full = false;
		events.changed();
		const say = (text: string) => {
			waiting = text;
			events.status(text);
		};
		say("טוען את מנוע התמלול…");
		try {
			const fixTerms = termFixer(title(), slideHeadings());
			const audio = audioFeed(video.currentSrc, total);
			engine = await connect();
			if (!live) return engine.close();
			await engine.ask("load", (m) => {
				if (live && m.type === "load") say(`מוריד את מודל התמלול… ${Math.round(m.bytes / 1e6)}MB`);
			});
			waiting = "מתמלל…";
			for (;;) {
				if (!live) return;
				// Where the student is now, not where they were when they clicked: loading takes a while, and they may jump.
				const t = video.currentTime;
				const missing = !done.at(t);
				// While the video plays, aim slightly ahead, so the first line isn't late the moment it is ready.
				const gap = done.next(missing && !video.paused ? t + video.playbackRate : t);
				if (!gap) break;
				const here = missing && gap.from >= t && gap.from < t + 5;
				const to = Math.min(gap.to, gap.from + (here ? QUICK : WINDOW));
				busy = {from: gap.from, to};
				skipped = false;
				const part = await audio(gap.from, to);
				if (!live) return;
				if (skipped) continue;
				const next = await engine.ask({pcm: part.pcm, base: part.from, last: to >= gap.to}, (m) => {
					if (live && m.type === "line") add({from: m.from, to: m.to, text: fixTerms(m.text)});
				});
				if (!live) return;
				busy = null;
				// A dropped window counts only as far as its finished lines; any other one always moves forward.
				if (!skipped) done.add(gap.from, Math.max(next, gap.from + 1));
				else if (next > part.from + 0.1) done.add(gap.from, next);
				const ready = done.at(video.currentTime)?.to;
				events.status(
					`מתמלל… ${Math.round(done.fraction() * 100)}%${ready ? `, מוכן עד ${clock(ready)}` : ""}`
				);
			}
			full = lines.length > 0;
			me.stop();
			if (full) await save();
			events.status(
				full
					? `✓ ${clock(total)} דקות תומללו ב־${clock((performance.now() - began) / 1000)}. התמליל נשמר בדפדפן.`
					: "לא זוהה דיבור בהקלטה.",
				full ? "ok" : "err"
			);
		} catch (e) {
			if (!live) return;
			me.stop();
			events.status(`התמלול נעצר: ${(e as Error).message}`, "err");
		}
		events.changed();
	}

	return {
		complete: () => (full ? lines : null),
		lines: () => lines,
		running: () => !!run,
		visible: () => on,
		setVisible: (v) => {
			on = v;
		},
		start,
		stop: () => {
			run?.stop();
			events.status("התמלול נעצר.");
			events.changed();
		},
		use: async (ready) => {
			run?.stop();
			lines = [...ready].sort((a, b) => a.from - b.from);
			full = true;
			await save();
			events.changed();
		},
	};
}
