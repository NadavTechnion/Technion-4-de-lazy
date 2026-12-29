// Course vocabulary for the Hebrew captions: fixes for words the compressed model keeps getting wrong.
// To support another subject, add an entry to TOPICS.
type Fix = [RegExp, string | ((match: string, ...groups: string[]) => string)];
type Topic = {
	/** Matched against the recording's title and its slide headings. */
	test: RegExp;
	fixes: Fix[];
};

// \b doesn't work for Hebrew, so words are matched by "no Hebrew letter before or after".
const word = (pattern: string) => new RegExp(`(?<![א-ת])${pattern}(?![א-ת])`, "g");
/** Hebrew prefix letter + English term: "במודל בייס" → "ב-model-based". */
const english =
	(term: string) =>
	(_: string, prefix = "") =>
		(prefix ? `${prefix}-` : "") + term;
/** Hebrew prefix letter + Hebrew term: "בפסודוקוד" → "בפסאודו-קוד". */
const hebrew =
	(term: string) =>
	(_: string, prefix = "") =>
		prefix + term;

const GENERAL: Fix[] = [
	[word("להע(?:ריץ|ניץ|נוץ)"), "להריץ"],
	[word("בהערצה"), "בהרצאה"],
	[word("הערצה"), "הרצה"],
	[word("ממכם"), "מכם"],
	[word("רמדומליות"), "רנדומליות"],
	[word("במ(?:כן|מחן)"), "במבחן"],
	[word("לאורח הדרך"), "לאורך הדרך"],
	[word("([ולבה])?(?:אב|ה)?פ?סו?ד(?:ו| ה)קו[דת]"), hebrew("פסאודו-קוד")],
	[word("(ב)?פסודוקות"), hebrew("פסאודו-קוד")],
	[word("(?:ה)?אבסודוקוד"), "הפסאודו-קוד"],
	[word("(ה)?(?:אר(?:גוריתם|גוריטר)|ריבוריתם)"), hebrew("אלגוריתם")],
	[word("(ה)?סימו(?:נצ|אצ)יה"), hebrew("סימולציה")],
	[word("(ה)?סימו(?:נצ|אצ)יות"), hebrew("סימולציות")],
	[word("([הב])?איתרציות"), hebrew("איטרציות")],
	[word("(ה)?(?:עתכון|אתכון|אבכון)"), hebrew("עדכון")],
	[word("(ו)?מעתקנים"), hebrew("מעדכנים")],
	[word("(ו)?מש(?:ארח|ארכ|רכ)ים"), hebrew("משערכים")],
	[/(?<![א-ת])לשערכת ה/g, "לשערך את ה"],
	[word("(ה)?שי(?:ערוך|רוף)"), hebrew("שערוך")],
	[word("(ה)?(?:תגמונים|תמודלים|דגמולים)"), hebrew("תגמולים")],
	[word("ארג-?מקס"), "argmax"],
	[word("(ש)?ממ?חסמת"), hebrew("ממקסמת")],
];

const EXPLORE = "אקספ[א-ת]*|[Ee]xploration";
const TOPICS: Topic[] = [
	{
		test: /\bMPI\b|message passing|distributed programming/i,
		fixes: [[/\bmes+h?[ae](?:s|ge)s? passing\b/gi, "message passing"]],
	},
	{
		test: /\bRL\b|reinforcement|q-?learning/i,
		fixes: [
			[word("([ובלהמ])?(?:אקטיב(?:ר|רל)?|EcTive)[ -]?(?:ה?רל|ר-אל|RL)?"), english("Active RL")],
			[word("([ובלהמ])?פא?סיב(?:ר|רל)?[ -]?(?:ה?רל|ר-אל|RL)?"), english("Passive RL")],
			[word("([ובלה])?מודל[ -]?(?:בייס|[Bb]ased?)"), english("model-based")],
			[word("([ובלה])?מודל[ -]?(?:פרי[טז]?|[Ff]ree)"), english("model-free")],
			[/model-base(?!d)/g, "model-based"],
			[word("ב(?:הראל|ארל|הרל)"), "ב-RL"],
			[word("(?:הראל|הרל)"), "RL"],
			[/re-inforcement/g, "reinforcement"],
			[word("([בול])?מונט[יה][ -]?ק(?:ארלו|רלו|רו|ראו|רל)"), english("Monte Carlo")],
			[/Monte Carlo א?ס[פת]?[טימ]*יי?ש[ןה]/g, "Monte Carlo estimation"],
			[word("([בלה])?טמפורל דיפרנס"), english("Temporal Difference")],
			[word("פרסט ויזי[טת]"), "first visit"],
			[word("א[יב]?ברי? ויזי[טת]"), "every visit"],
			[new RegExp(`(?:${EXPLORE}) (?:vs|versus) (?:${EXPLORE})`, "g"), "exploration vs exploitation"],
			[word("([בהלו])?אקספל?ו?ר?[יו]?טציה"), english("exploitation")],
			[word("([בהלו])?אקספל?ו?ר?יטיישן"), english("exploitation")],
			[word("([בהלו])?אקספל?ו?ר?(?:ורציה|ציה|יישן|וריישן|ישן)"), english("exploration")],
			[word("([בהל])?אפסי?[א-ת]+ (?:גרידי|קרידים|מקרי-D)"), english("epsilon-greedy")],
			[word("אפסי(?:ון|לום|ום)"), "אפסילון"],
			[word("(ה)?אפיזול(?:ה|ות)?"), hebrew("אפיזודה")],
			[word("(ה)?מדינ(?:ות|ת|ים)"), hebrew("מדיניות")],
			[word("(ל|ב|ה|מה)?מוצב"), hebrew("מצב")],
			[word("(ל|ב|ה|מה)?מוצבים"), hebrew("מצבים")],
			[word("אימפרובנט"), "improvement"],
			[/\b[Ss][- ]?(?:[Tt]ag|TAG)\b/g, "S'"],
			[/\bV[- ](?:סטאר|STAR)/g, "V*"],
			[/(?:(?<![א-ת])פא?י|\bPy)[- ](?:סטאר|STAR)/g, "π*"],
			[word("(?:כאילו לרנינג|קיל?לרנינג)"), "Q-learning"],
		],
	},
];

/** A function that fixes one line of a recording's transcript. */
export function termFixer(title: string, headings: string[]): (text: string) => string {
	const everything = [title, ...headings].join(" ");
	const fixes = [...GENERAL, ...TOPICS.filter((t) => t.test.test(everything)).flatMap((t) => t.fixes)];
	return (text) => fixes.reduce((s, [from, to]) => s.replace(from, to as string), text);
}
