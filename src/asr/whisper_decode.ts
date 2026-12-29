// The parts of Whisper decoding that are plain arithmetic: timestamp rules, tokens → timed lines, window stepping.
export type Line = {from: number; to: number; text: string};
export const END_OF_TEXT = 50257;

/**
 * Whisper's timestamp rules, applied to one row of next-token scores in place. Timestamps come in pairs, a line opens
 * with one, and a timestamp wins when all timestamps together are likelier than the best word.
 * `noTimestamps` is the id just before the first timestamp token; `made` holds the tokens generated so far.
 */
export function applyTimestampRules(scores: Float32Array, made: ArrayLike<bigint | number>, noTimestamps: number) {
	const first = noTimestamps + 1;
	scores[noTimestamps] = -Infinity;
	const n = made.length;
	if (n === 0) {
		scores.fill(-Infinity, 0, first);
		return;
	}
	if (Number(made[n - 1]) >= first) {
		if (n < 2 || Number(made[n - 2]) >= first) {
			scores.fill(-Infinity, first);
			return;
		}
		scores.fill(-Infinity, 0, END_OF_TEXT);
	}
	let word = -Infinity,
		stamp = -Infinity,
		sum = 0;
	for (let i = 0; i < first; i++) if (scores[i] > word) word = scores[i];
	for (let i = first; i < scores.length; i++) if (scores[i] > stamp) stamp = scores[i];
	for (let i = first; i < scores.length; i++) sum += Math.exp(scores[i] - stamp);
	if (stamp + Math.log(sum) > word) scores.fill(-Infinity, 0, first);
}

const clean = (s: string) => s.replace(/[\u200e\u200f\u202a-\u202e]/g, "").trim();

/** Generated tokens → lines, with times in seconds from the start of the window. */
export function tokensToLines(
	tokens: number[],
	noTimestamps: number,
	windowSec: number,
	decode: (ids: number[]) => string
): Line[] {
	const lines: Line[] = [];
	let start = 0;
	let ids: number[] = [];
	const flush = (end: number) => {
		const text = ids.length ? clean(decode(ids)) : "";
		if (text && start < windowSec) lines.push({from: start, to: Math.min(end, windowSec), text});
		ids = [];
	};
	for (const id of tokens) {
		if (id > noTimestamps) {
			const t = (id - noTimestamps - 1) * 0.02;
			flush(t);
			start = t;
		} else if (id < END_OF_TEXT) ids.push(id);
	}
	flush(windowSec);
	return lines;
}

const EDGE = 1; // a line that ends this close to the window's end may have been cut mid-word
/** True when a line can be shown as soon as it is heard, before the rest of the window is done. */
export const isSettled = (line: Line, windowSec: number) => line.to < windowSec - EDGE;

/** Which lines to keep, and where the next window starts. A line cut by the window's edge is redone from its start. */
export function stepWindow(lines: Line[], windowSec: number, last: boolean): {keep: Line[]; advance: number} {
	const end = lines.at(-1);
	if (last || !end) return {keep: lines, advance: windowSec};
	// A long quiet stretch after the last line: nothing more was said in this window.
	if (isSettled(end, windowSec)) return {keep: lines, advance: windowSec - end.to > 5 ? windowSec : end.to};
	if (lines.length > 1 && end.from > windowSec / 3) return {keep: lines.slice(0, -1), advance: end.from};
	return {keep: lines, advance: windowSec};
}

/**
 * Whisper sometimes gets stuck and writes one phrase over and over instead of listening. True when the latest words
 * are such a loop: a phrase of up to 20 tokens, repeated far more than people do ("מאוד מאוד מאוד" is fine).
 */
export function isLooping(tokens: number[]): boolean {
	const words = tokens.filter((t) => t < END_OF_TEXT);
	for (let size = 1; size <= 20; size++) {
		let same = 0;
		while (same < words.length - size && words[words.length - 1 - same] === words[words.length - 1 - same - size])
			same++;
		const times = same / size + 1;
		if (times >= 6 || (times >= 4 && same + size >= 24)) return true;
	}
	return false;
}

/** "We'll see, We'll see, We'll see, We'll see," → "We'll see," */
export const collapseRepeats = (text: string) =>
	`${text} `.replace(/(?<![^\s])(\S(?:.{0,60}?\S)??\s)\1{3,}/g, "$1").trim();
