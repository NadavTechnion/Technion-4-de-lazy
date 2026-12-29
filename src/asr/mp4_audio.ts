// Reads only the audio track of a Panopto MP4, a few minutes at a time, with HTTP range requests.
// Audio stays in memory: nothing here writes a file or sends the recording anywhere.
export type RangeReader = (from: number, to: number) => Promise<Uint8Array<ArrayBuffer>>;
export type AudioIndex = {
	/** Ticks per second of `start` and `dur`. */
	timescale: number;
	count: number;
	offset: Float64Array;
	size: Uint32Array;
	start: Float64Array;
	dur: Uint32Array;
	/** The original sample-description box, copied as is so any AAC flavour keeps working. */
	stsd: Uint8Array;
};
type Box = {type: string; at: number; start: number; end: number};

const CHUNK = 8 * 1024 * 1024;
const fourcc = (m: Uint8Array, o: number) => String.fromCharCode(m[o], m[o + 1], m[o + 2], m[o + 3]);
const view = (m: Uint8Array) => new DataView(m.buffer, m.byteOffset, m.byteLength);

function boxes(m: Uint8Array, from: number, to: number): Box[] {
	const dv = view(m);
	const out: Box[] = [];
	while (from + 8 <= to) {
		let size = dv.getUint32(from);
		let header = 8;
		if (size === 1) {
			size = Number(dv.getBigUint64(from + 8));
			header = 16;
		}
		if (size === 0) size = to - from;
		if (size < header) break;
		out.push({type: fourcc(m, from + 4), at: from, start: from + header, end: Math.min(from + size, to)});
		from += size;
	}
	return out;
}

export const httpRange =
	(url: string): RangeReader =>
	async (from, to) => {
		const r = await fetch(url, {headers: {Range: `bytes=${from}-${to}`}});
		if (r.status !== 206) throw new Error(`השרת החזיר ${r.status} במקום חלק מהקובץ`);
		return new Uint8Array(await r.arrayBuffer());
	};

/** Finds the `moov` box (the file's index), wherever it sits. */
export async function readMoov(get: RangeReader): Promise<Uint8Array> {
	let pos = 0;
	for (let i = 0; i < 20; i++) {
		const head = await get(pos, pos + 15);
		if (head.length < 16) break;
		const dv = view(head);
		let size = dv.getUint32(0);
		if (size === 1) size = Number(dv.getBigUint64(8));
		if (fourcc(head, 4) === "moov") return get(pos, pos + size - 1);
		if (size < 8) break;
		pos += size;
	}
	throw new Error("ההקלטה זמינה רק כזרם (HLS), ולכן אי אפשר לתמלל אותה כאן");
}

export function audioIndex(moov: Uint8Array): AudioIndex {
	const dv = view(moov);
	const kid = (b: Box, type: string) => boxes(moov, b.start, b.end).find((x) => x.type === type);
	const root = boxes(moov, 0, moov.length)[0];
	for (const trak of boxes(moov, root.start, root.end).filter((b) => b.type === "trak")) {
		const mdia = kid(trak, "mdia")!;
		if (fourcc(moov, kid(mdia, "hdlr")!.start + 8) !== "soun") continue;
		const mdhd = kid(mdia, "mdhd")!;
		const timescale = dv.getUint32(mdhd.start + (moov[mdhd.start] ? 20 : 12));
		const stbl = kid(kid(mdia, "minf")!, "stbl")!;
		const table = (type: string) => kid(stbl, type)!;
		const stsd = table("stsd"),
			stsz = table("stsz"),
			stsc = table("stsc"),
			stts = table("stts");
		const chunks = table("stco") ?? table("co64");
		const wide = chunks.type === "co64";
		const fixed = dv.getUint32(stsz.start + 4);
		const count = dv.getUint32(stsz.start + 8);
		if (!count) throw new Error("פורמט ההקלטה (MP4 מפוצל) עדיין לא נתמך");
		const offset = new Float64Array(count),
			size = new Uint32Array(count),
			start = new Float64Array(count),
			dur = new Uint32Array(count);
		let k = 0,
			t = 0;
		for (let i = 0, n = dv.getUint32(stts.start + 4); i < n; i++) {
			const repeat = dv.getUint32(stts.start + 8 + i * 8);
			const ticks = dv.getUint32(stts.start + 12 + i * 8);
			for (let j = 0; j < repeat && k < count; j++) {
				start[k] = t;
				dur[k++] = ticks;
				t += ticks;
			}
		}
		const runs = dv.getUint32(stsc.start + 4);
		let run = 0,
			s = 0;
		for (let c = 1, n = dv.getUint32(chunks.start + 4); c <= n && s < count; c++) {
			while (run + 1 < runs && dv.getUint32(stsc.start + 8 + (run + 1) * 12) <= c) run++;
			const perChunk = dv.getUint32(stsc.start + 12 + run * 12);
			let o = wide
				? Number(dv.getBigUint64(chunks.start + 8 + (c - 1) * 8))
				: dv.getUint32(chunks.start + 8 + (c - 1) * 4);
			for (let j = 0; j < perChunk && s < count; j++, s++) {
				size[s] = fixed || dv.getUint32(stsz.start + 12 + s * 4);
				offset[s] = o;
				o += size[s];
			}
		}
		return {timescale, count, offset, size, start, dur, stsd: moov.slice(stsd.at, stsd.end)};
	}
	throw new Error("אין פס קול בהקלטה הזו");
}

/** Reads audio samples [a, b). Audio and video are interleaved, so nearby samples share one request. */
async function readSamples(get: RangeReader, ix: AudioIndex, a: number, b: number): Promise<Uint8Array<ArrayBuffer>> {
	const order = Array.from({length: b - a}, (_, i) => a + i).sort((x, y) => ix.offset[x] - ix.offset[y]);
	const at = new Float64Array(b - a);
	let bytes = 0;
	for (let i = a; i < b; i++) {
		at[i - a] = bytes;
		bytes += ix.size[i];
	}
	const data = new Uint8Array(bytes);
	for (let p = 0; p < order.length;) {
		const from = ix.offset[order[p]];
		let q = p,
			to = from;
		while (q < order.length) {
			const i = order[q],
				end = ix.offset[i] + ix.size[i];
			if (q > p && (end - from > CHUNK || ix.offset[i] - to > 1 << 20)) break;
			to = Math.max(to, end);
			q++;
		}
		const buf = await get(from, to - 1);
		if (buf.length !== to - from) throw new Error("ההורדה נקטעה, נסו שוב");
		for (; p < q; p++) {
			const i = order[p],
				s = ix.offset[i] - from;
			data.set(buf.subarray(s, s + ix.size[i]), at[i - a]);
		}
	}
	return data;
}

const u32 = (...v: number[]) => {
	const b = new Uint8Array(v.length * 4);
	v.forEach((x, i) => view(b).setUint32(i * 4, x));
	return b;
};
const u16 = (...v: number[]) => {
	const b = new Uint8Array(v.length * 2);
	v.forEach((x, i) => view(b).setUint16(i * 2, x));
	return b;
};
const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const join = (parts: Uint8Array[]) => {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let i = 0;
	for (const p of parts) {
		out.set(p, i);
		i += p.length;
	}
	return out;
};
const box = (type: string, ...parts: Uint8Array[]) => {
	const body = join(parts);
	return join([u32(body.length + 8), ascii(type), body]);
};
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

/** Wraps samples [a, b) as a small in-memory M4A, so the browser's own decoder can read them. No re-encoding. */
function wrapM4a(ix: AudioIndex, a: number, b: number, data: Uint8Array): Uint8Array<ArrayBuffer> {
	const n = b - a;
	const runs: [number, number][] = [];
	const sizes: number[] = [];
	let ticks = 0;
	for (let i = a; i < b; i++) {
		ticks += ix.dur[i];
		sizes.push(ix.size[i]);
		const last = runs.at(-1);
		if (last?.[1] === ix.dur[i]) last[0]++;
		else runs.push([1, ix.dur[i]]);
	}
	const ms = Math.round((ticks / ix.timescale) * 1000);
	const table = new Uint8Array(n * 4);
	sizes.forEach((x, i) => view(table).setUint32(i * 4, x));
	const ftyp = box("ftyp", ascii("M4A "), u32(0), ascii("M4A mp42isom"));
	const moov = (dataAt: number) =>
		box(
			"moov",
			box("mvhd", u32(0, 0, 0, 1000, ms, 0x10000), u16(0x0100, 0), u32(0, 0), MATRIX, u32(0, 0, 0, 0, 0, 0, 2)),
			box(
				"trak",
				box("tkhd", u32(7, 0, 0, 1, 0, ms, 0, 0), u16(0, 0, 0x0100, 0), MATRIX, u32(0, 0)),
				box(
					"mdia",
					box("mdhd", u32(0, 0, 0, ix.timescale, ticks), u16(0x55c4, 0)),
					box("hdlr", u32(0, 0), ascii("soun"), u32(0, 0, 0), ascii("Sound\0")),
					box(
						"minf",
						box("smhd", u32(0, 0)),
						box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
						box(
							"stbl",
							ix.stsd,
							box("stts", u32(0, runs.length, ...runs.flat())),
							box("stsc", u32(0, 1, 1, n, 1)),
							box("stsz", u32(0, 0, n), table),
							box("stco", u32(0, 1, dataAt))
						)
					)
				)
			)
		);
	const head = ftyp.length + moov(0).length + 8;
	return join([ftyp, moov(head), u32(data.length + 8), ascii("mdat"), data]);
}

/** The audio between two moments, as an M4A, and the exact second it starts at. */
export async function audioBetween(
	get: RangeReader,
	ix: AudioIndex,
	fromSec: number,
	toSec: number
): Promise<{m4a: Uint8Array<ArrayBuffer>; from: number}> {
	let a = 0;
	while (a < ix.count && ix.start[a] / ix.timescale < fromSec) a++;
	let b = a;
	while (b < ix.count && ix.start[b] / ix.timescale < toSec) b++;
	if (a === b) throw new Error("אין אודיו בקטע הזה");
	return {m4a: wrapM4a(ix, a, b, await readSamples(get, ix, a, b)), from: ix.start[a] / ix.timescale};
}
