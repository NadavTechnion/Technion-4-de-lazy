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
		if (text) lines.push({from: Math.min(start, windowSec), to: Math.min(end, windowSec), text});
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

/** A line at the window's edge may be cut mid-word: drop it and start the next window there instead. */
export function stepWindow(lines: Line[], windowSec: number, last: boolean): {keep: Line[]; advance: number} {
	const edge = lines.length > 1 ? lines.at(-1)!.from : 0;
	return !last && edge > 10 ? {keep: lines.slice(0, -1), advance: edge} : {keep: lines, advance: windowSec};
}
