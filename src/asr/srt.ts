// SRT in and out, for the Hebrew transcript.
import type {Line} from "./whisper_decode";

const RLM = "\u200F";
const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
const stamp = (sec: number) => {
	const ms = Math.round(sec * 1000);
	return `${two(ms / 3600000)}:${two((ms / 60000) % 60)}:${two((ms / 1000) % 60)},${String(ms % 1000).padStart(3, "0")}`;
};
const seconds = (s: string) => {
	const [, h, m, sec, ms] = s.match(/(\d+):(\d+):(\d+)[,.](\d+)/) ?? [];
	return h === undefined ? NaN : +h * 3600 + +m * 60 + +sec + +ms.padEnd(3, "0") / 1000;
};

export const toSrt = (lines: Line[]) =>
	lines
		.map((l, i) => `${i + 1}\n${stamp(l.from)} --> ${stamp(Math.max(l.to, l.from + 0.5))}\n${RLM}${l.text}\n`)
		.join("\n");

export function fromSrt(file: string): Line[] {
	const lines: Line[] = [];
	for (const block of file.replace(/\uFEFF|\r/g, "").split(/\n\s*\n/)) {
		const rows = block.split("\n");
		const at = rows.findIndex((x) => x.includes("-->"));
		if (at < 0) continue;
		const [from, to] = rows[at].split("-->").map(seconds);
		const text = rows
			.slice(at + 1)
			.join(" ")
			.replace(/<[^>]+>|[\u200e\u200f\u202a-\u202e]/g, "")
			.trim();
		if (text && from >= 0 && to > from) lines.push({from, to, text});
	}
	return lines;
}
