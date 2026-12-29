// Hebrew captions: reading the audio out of an MP4, Whisper's timestamp rules, and the course-term fixes.
import {test} from "node:test";
import assert from "node:assert/strict";
import {audioBetween, audioIndex, readMoov, type RangeReader} from "../../src/asr/mp4_audio.ts";
import {
	applyTimestampRules,
	collapseRepeats,
	isLooping,
	isSettled,
	stepWindow,
	tokensToLines,
} from "../../src/asr/whisper_decode.ts";
import {Coverage} from "../../src/asr/coverage.ts";
import {fromSrt, toSrt} from "../../src/asr/srt.ts";
import {termFixer} from "../../src/asr/hebrew_fixes.ts";

/* ---------- a tiny MP4: 8 audio samples of 0.5s in 4 chunks, separated by "video" bytes ---------- */
const be = (...v: number[]) => v.flatMap((x) => [(x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255]);
const str = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const box = (type: string, ...parts: number[][]) => {
	const body = parts.flat();
	return [...be(body.length + 8), ...str(type), ...body];
};
const STSD = box("stsd", be(0, 1), box("mp4a", [1, 2, 3, 4]));
const SAMPLES = Array.from({length: 8}, (_, i) => Array.from({length: 3 + i}, () => 100 + i));

function mp4(moovFirst: boolean): Uint8Array<ArrayBuffer> {
	const make = (base: number) => {
		const offsets: number[] = [];
		const mdat: number[] = [];
		for (let c = 0; c < 4; c++) {
			mdat.push(...Array(50).fill(7)); // video
			offsets.push(base + mdat.length);
			mdat.push(...SAMPLES[c * 2], ...SAMPLES[c * 2 + 1]);
		}
		const trak = (kind: string, stbl: number[]) =>
			box(
				"trak",
				box(
					"mdia",
					box("mdhd", be(0, 0, 0, 1000, 4000, 0)),
					box("hdlr", be(0, 0), str(kind)),
					box("minf", stbl)
				)
			);
		const moov = box(
			"moov",
			trak("vide", box("stbl")),
			trak(
				"soun",
				box(
					"stbl",
					STSD,
					box("stts", be(0, 1, 8, 500)),
					box("stsc", be(0, 1, 1, 2, 1)),
					box("stsz", be(0, 0, 8, ...SAMPLES.map((s) => s.length))),
					box("stco", be(0, 4, ...offsets))
				)
			)
		);
		return {moov, mdat: box("mdat", mdat)};
	};
	const ftyp = box("ftyp", str("isom"));
	const size = make(0).moov.length;
	const {moov, mdat} = make(ftyp.length + (moovFirst ? size : 0) + 8);
	return new Uint8Array([...ftyp, ...(moovFirst ? [...moov, ...mdat] : [...mdat, ...moov])]);
}
const reader =
	(file: Uint8Array<ArrayBuffer>, log: number[][] = []): RangeReader =>
	async (a, b) => {
		log.push([a, b]);
		return file.slice(a, b + 1);
	};

for (const first of [true, false])
	test(`reads the audio samples when the index is at the ${first ? "start" : "end"} of the file`, async () => {
		const get = reader(mp4(first));
		const ix = audioIndex(await readMoov(get));
		assert.equal(ix.count, 8);
		assert.equal(ix.timescale, 1000);
		assert.deepEqual([...ix.stsd], STSD);
		const {m4a, from} = await audioBetween(get, ix, 0, Infinity);
		assert.equal(from, 0);
		assert.deepEqual([...m4a.slice(-SAMPLES.flat().length)], SAMPLES.flat());
	});

test("takes only the requested part, and the new file indexes itself correctly", async () => {
	const get = reader(mp4(true));
	const ix = audioIndex(await readMoov(get));
	const {m4a, from} = await audioBetween(get, ix, 1, 2.5);
	assert.equal(from, 1);
	const again = audioIndex(await readMoov(reader(m4a)));
	assert.equal(again.count, 3);
	const bytes = Array.from({length: 3}, (_, i) => [
		...m4a.slice(again.offset[i], again.offset[i] + again.size[i]),
	]).flat();
	assert.deepEqual(bytes, SAMPLES.slice(2, 5).flat());
});

test("a part with no audio, and a stream that isn't an MP4, fail with a clear message", async () => {
	const get = reader(mp4(true));
	const ix = audioIndex(await readMoov(get));
	await assert.rejects(audioBetween(get, ix, 50, 60), /אין אודיו/);
	await assert.rejects(readMoov(reader(new Uint8Array(str("#EXTM3U\n#EXT-X-VERSION:3\n")))), /HLS/);
});

/* ---------- Whisper ---------- */
const NOTS = 50364;
const TS = (sec: number) => NOTS + 1 + Math.round(sec / 0.02);
const best = (s: Float32Array) => s.indexOf(Math.max(...Array.from(s)));
const scores = (peaks: Record<number, number>) => {
	const s = new Float32Array(51866).fill(-20);
	for (const [i, v] of Object.entries(peaks)) s[+i] = v;
	return s;
};

test("timestamp rules: a line opens with a timestamp, and they come in pairs", () => {
	const start = scores({100: 9, [TS(0)]: 1});
	applyTimestampRules(start, [], NOTS);
	assert.equal(best(start), TS(0));

	const afterOpening = scores({100: 1, [TS(1)]: 9});
	applyTimestampRules(afterOpening, [TS(0)], NOTS);
	assert.equal(best(afterOpening), 100);

	const afterClosing = scores({100: 9, [TS(2)]: 1});
	applyTimestampRules(afterClosing, [BigInt(TS(0)), 100n, BigInt(TS(2))], NOTS);
	assert.equal(best(afterClosing), TS(2));

	const never = scores({[NOTS]: 50, 100: 1});
	applyTimestampRules(never, [TS(0), 100], NOTS);
	assert.equal(best(never), 100);
});

test("timestamp rules: many plausible timestamps together beat one slightly better word", () => {
	const peaks: Record<number, number> = {100: 5};
	for (let i = 0; i < 20; i++) peaks[TS(3 + i * 0.02)] = 4;
	const s = scores(peaks);
	applyTimestampRules(s, [TS(0), 100], NOTS);
	assert.ok(best(s) >= TS(3));
});

test("tokens become timed lines, without direction marks, special tokens or empty text", () => {
	const words: Record<number, string> = {1: "\u202bשלום", 2: " עולם", 3: "  "};
	const lines = tokensToLines([TS(0), 1, 2, TS(2), TS(2), 3, TS(3), TS(3), 1, 50257], NOTS, 30, (ids) =>
		ids.map((i) => words[i]).join("")
	);
	assert.deepEqual(lines, [
		{from: 0, to: 2, text: "שלום עולם"},
		{from: 3, to: 30, text: "שלום"},
	]);
});

test("a line cut by the window's edge is redone from its start, except at the end", () => {
	const lines = [
		{from: 0, to: 12, text: "א"},
		{from: 24, to: 30, text: "ב"},
	];
	assert.deepEqual(stepWindow(lines, 30, false), {keep: [lines[0]], advance: 24});
	assert.deepEqual(stepWindow(lines, 30, true), {keep: lines, advance: 30});
	assert.deepEqual(stepWindow([lines[1]], 30, false), {keep: [lines[1]], advance: 30});
	assert.deepEqual(stepWindow([], 30, false), {keep: [], advance: 30});
});

test("a line that ends well before the edge is shown at once, and is never taken back", () => {
	const lines = [
		{from: 0, to: 12, text: "א"},
		{from: 12, to: 27, text: "ב"},
	];
	assert.ok(lines.every((l) => isSettled(l, 30)));
	assert.deepEqual(stepWindow(lines, 30, false), {keep: lines, advance: 27});
	assert.deepEqual(stepWindow(lines.slice(0, 1), 30, false), {keep: lines.slice(0, 1), advance: 30}, "then silence");
	assert.ok(!isSettled({from: 24, to: 29.5, text: "ג"}, 30));
});

test("a stuck model is caught early, and people repeating themselves are not", () => {
	const words = Array.from({length: 40}, (_, i) => 1000 + i);
	const say = (phrase: number[], times: number) => [...words, ...Array(times).fill(phrase).flat()];
	assert.ok(isLooping(say([7, 8, 9, 10], 6)), "We'll see, ×6");
	assert.ok(isLooping(say([5], 6)), "one word");
	assert.ok(isLooping(say(words.slice(0, 12), 5).slice(0, -3)), "a long phrase");
	assert.ok(
		isLooping([...words, ...Array.from({length: 6}, (_, i) => [TS(i), 7, 8, 9, TS(i + 1)]).flat()]),
		"across lines"
	);
	assert.ok(!isLooping(words));
	assert.ok(!isLooping(say([5, 6], 4)), "מאוד מאוד מאוד מאוד");
	assert.ok(!isLooping(say([5, 6, 7, 8, 9], 3)), "משפרים, משערכים ×3");
	assert.ok(!isLooping([]));
});

test("repeats that slip through are shown once", () => {
	assert.equal(collapseRepeats(`and ${"We'll see, ".repeat(30)}We'll`), "and We'll see, We'll");
	assert.equal(collapseRepeats("אותה ".repeat(20)), "אותה");
	assert.equal(collapseRepeats("זה מאוד מאוד מאוד נוקשה"), "זה מאוד מאוד מאוד נוקשה");
	assert.equal(collapseRepeats("שלום לכולם"), "שלום לכולם");
});

/* ---------- what to transcribe next ---------- */
test("transcription follows playback, jumps with it, and fills in the rest at the end", () => {
	const c = new Coverage(100);
	assert.deepEqual(c.next(40), {from: 40, to: 100});
	c.add(40, 52);
	assert.deepEqual(c.next(45), {from: 52, to: 100}, "keeps going from where it got to");
	assert.deepEqual(c.next(80), {from: 80, to: 100}, "a jump forward");
	c.add(80, 100);
	assert.deepEqual(c.next(45), {from: 52, to: 80}, "only up to the part already done");
	c.add(52, 80.2);
	assert.deepEqual(c.next(45), {from: 0, to: 40}, "then the beginning");
	assert.deepEqual(c.next(10), {from: 10, to: 40}, "a jump back");
	c.add(10, 40);
	assert.deepEqual(c.next(45), {from: 0, to: 10});
	c.add(0, 9.8);
	assert.equal(c.next(45), null);
	assert.ok(c.fraction() > 0.99);
	assert.equal(c.at(100), null);
});

/* ---------- vocabulary ---------- */
const RL = termFixer("Intro To AI - 236501 - Tutorial 09", ["Passive-RL vs", "Q-learning", "שקף"]);

test("course terms are fixed when the slides are about the subject", () => {
	for (const [heard, meant] of [
		["לעומתו, אקטיברל זה שהסוכן", "לעומתו, Active RL זה שהסוכן"],
		["מודל-פרי ומודל-בייס,", "model-free ו-model-based,"],
		["באמצעות מונטה קרו אספימיישן,", "באמצעות Monte Carlo estimation,"],
		["נקראת איברי ויזית מונטה קארלו.", "נקראת every visit Monte Carlo."],
		["את העיקרון של אקספורשן vs אקספורשן,", "את העיקרון של exploration vs exploitation,"],
		["נעשה אקספוריטציה, ולא אקספלורציה", "נעשה exploitation, ולא exploration"],
		["כלל האפסידון מקרי-D יעבוד", "כלל ה-epsilon-greedy יעבוד"],
		["לעבר V-סטאר ול-Py-סטאר", "לעבר V* ול-π*"],
		["איך להעניץ אותם בפסודוקות", "איך להריץ אותם בפסאודו-קוד"],
	])
		assert.equal(RL(heard), meant);
	const mpi = termFixer("Conccurent and distributed programming-tutorial 7", ["Message Passing"]);
	assert.equal(mpi("אז כמובן, MESHAS PASSING יהיה יותר"), "אז כמובן, message passing יהיה יותר");
});

test("ordinary Hebrew is left alone, and subject fixes don't leak into other courses", () => {
	for (const s of ["בתרגיל יש אקטיבציה ומדינה אחת", "המודל בייסיק", "direct utility estimation", "פסיבי ואקטיבי"])
		assert.equal(RL(s), s);
	const other = termFixer("מבוא להיסטוריה", ["מדינות אירופה"]);
	assert.equal(other("שתי מדינות ומוצב אחד"), "שתי מדינות ומוצב אחד");
	assert.equal(other("צריך להעניץ את זה"), "צריך להריץ את זה");
});

/* ---------- SRT ---------- */
test("a transcript survives being saved as SRT and loaded again", () => {
	const lines = [
		{from: 0, to: 2.5, text: "שלום לכולם"},
		{from: 3661.25, to: 3663.04, text: "Q-learning הוא model-free"},
	];
	assert.match(
		toSrt(lines),
		/^1\n00:00:00,000 --> 00:00:02,500\n\u200fשלום לכולם\n\n2\n01:01:01,250 --> 01:01:03,040\n/
	);
	assert.deepEqual(fromSrt(`\uFEFF${toSrt(lines)}`), lines);
	assert.deepEqual(fromSrt(toSrt(lines).replace(/\n/g, "\r\n")), lines);
	assert.deepEqual(fromSrt("not subtitles at all"), []);
});
