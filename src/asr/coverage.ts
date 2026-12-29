// Which parts of the recording are already transcribed, and which part to do next. The next part is always the first
// missing one at or after the playback position, so captions keep up with the student even after a jump.
export type Span = {from: number; to: number};
const TINY = 0.6; // gaps shorter than this are not worth a run of the model

export class Coverage {
	private spans: Span[] = [];
	private readonly total: number;
	constructor(total: number) {
		this.total = total;
	}
	add(from: number, to: number) {
		const all = [...this.spans, {from, to}].sort((a, b) => a.from - b.from);
		this.spans = [];
		for (const s of all) {
			const last = this.spans.at(-1);
			if (last && s.from - last.to < TINY) last.to = Math.max(last.to, s.to);
			else this.spans.push({...s});
		}
	}
	/** The covered span around a moment, if any. */
	at(t: number): Span | null {
		return this.spans.find((s) => t >= s.from && t < s.to) ?? null;
	}
	/** The next missing part, seen from playback at `t`; null when nothing is missing. */
	next(t: number): Span | null {
		const gapFrom = (start: number): Span | null => {
			const from = this.at(start)?.to ?? start;
			if (this.total - from < TINY) return null;
			return {from, to: this.spans.find((s) => s.from >= from)?.from ?? this.total};
		};
		return gapFrom(Math.max(0, t)) ?? gapFrom(this.spans[0]?.from < TINY ? this.spans[0].to : 0);
	}
	fraction() {
		return this.spans.reduce((n, s) => n + s.to - s.from, 0) / this.total;
	}
}
