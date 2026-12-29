import{a as e,c as t,l as n,n as r}from"./ai_shared-BsZctJYL.js";import{r as i}from"./utils-sh-oe3v1.js";import{n as a,t as o}from"./next_step-CmN0lGbS.js";var s=e=>document.getElementById(e),c=await chrome.storage.local.get({ai_provider:`claude`,ai_hebrew_rtl:!0,theme:`auto`});i(c.theme);var l=8,u=(e,t=!1)=>{s(`status`).innerHTML=e,s(`status`).classList.toggle(`err`,t)},d=(e,t=!1)=>{s(`msg`).textContent=e,s(`msg`).classList.toggle(`err`,t)},f=e=>`${String(Math.floor(e/60)).padStart(2,`0`)}:${String(Math.floor(e%60)).padStart(2,`0`)}`,p=``,m=[],h=``,g=0;function _(e){let t=e.replace(/\r/g,``);if(/-->/.test(t)){let e=[];for(let n of t.split(/\n\n+/)){let t=n.split(`
`),r=t.findIndex(e=>e.includes(`-->`)),i=r>=0?/(\d+):(\d+):(\d+)/.exec(t[r]):null;if(!i)continue;let a=t.slice(r+1).join(` `).replace(/<[^>]+>/g,``).trim();a&&e.push(`[${f(i[1]*3600+i[2]*60+ +i[3])}] ${a}`)}return e.join(`
`)}return t.trim()}async function v(e,t){let n=Math.min(1,1280/(e.videoWidth||1280)),r=document.createElement(`canvas`);r.width=Math.round((e.videoWidth||1280)*n),r.height=Math.round((e.videoHeight||720)*n);let i=r.getContext(`2d`),a=[],o=e.duration&&isFinite(e.duration)?e.duration:0;for(let n=0;n<t;n++){let c=o?o*(n+.5)/t:0;await new Promise(t=>{let n=!1,r=()=>{n||(n=!0,e.removeEventListener(`seeked`,r),t())};e.addEventListener(`seeked`,r),e.currentTime=c,setTimeout(r,4e3)});try{i.drawImage(e,0,0,r.width,r.height)}catch{continue}a.push({name:`frame-${f(c).replace(`:`,`-`)}.jpg`,mime:`image/jpeg`,b64:r.toDataURL(`image/jpeg`,.82).split(`,`)[1]}),s(`bar`).value=(n+1)/t}return a}async function y(e){p=e.name.replace(/\.\w+$/,``),s(`title`).textContent=p;let t=s(`player`);t.src=URL.createObjectURL(e),t.hidden=!1,s(`drop`).hidden=!0,u(`קורא את הסרטון וחותך תמונות… (הכול במחשב שלך)`),s(`bar`).hidden=!1,await new Promise((e,n)=>{t.addEventListener(`loadedmetadata`,()=>e(),{once:!0}),t.addEventListener(`error`,()=>n(Error(`video`)),{once:!0})}),g=t.duration;try{m=await v(t,l)}catch{u(`לא הצלחתי לחתוך תמונות מהסרטון. נסה קובץ וידאו אחר (למשל MP4).`,!0);return}s(`bar`).hidden=!0,s(`sub`).textContent=`וידאו · ${f(g)} · ${m.length} תמונות`,b()}function b(){u(`✓ מוכן: ${m.length} תמונות לאורך ${f(g)}${h?`, עם תמלול`:` (אפשר לגרור גם קובץ תמלול לדיוק רב יותר)`}. התמונות נשלחות ל־AI רק כשתבחר פעולה.`),s(`detail`).textContent=`${m.length} תמונות מההרצאה${h?`, ותמלול של ${h.length.toLocaleString(`he-IL`)} תווים`:``} — יצורפו לצ'אט שייפתח.`,s(`count`).textContent=`מה יישלח ל־AI`,s(`work`).hidden=!1}var x=[[`📄 סיכום ההרצאה`,`אלה תמונות לאורך הרצאה מוקלטת מהטכניון (לפי הסדר הכרונולוגי), ותמלול אם צורף. כתוב סיכום מסודר בעברית: כותרות לפי נושאים, ההגדרות, המשפטים והנוסחאות (LaTeX), ודוגמאות פתורות צעד אחר צעד. ציין [mm:ss] ליד כל נושא לפי זמני התמונות.`],[`🧠 כרטיסיות ובוחן`,`מההרצאה המצולמת הזו (תמונות + תמלול אם צורף) צור 20 כרטיסיות (שאלה/תשובה) לחזרה מרווחת, ואחריהן בוחן של 10 שאלות אמריקאיות ו־3 שאלות פתוחות בסגנון מבחן, עם פתרונות מלאים בסוף.`],[`❓ שאלות מבחן`,`לפי ההרצאה המצולמת הזו, מה הכי סביר שיופיע במבחן בטכניון? תן 8 שאלות (חישוב, הוכחה או הסבר), מהקל לקשה, ואחרי כל אחת רמז ופתרון מלא.`],[`📝 תמליל משוחזר`,`עבור על תמונות ההרצאה לפי הסדר ושחזר מה נלמד: לכל קטע זמן, מה הוצג על הלוח/המסך ומה הרעיון. אם צורף תמלול, שלב אותו. זה ישמש לי כסיכום קריא של ההרצאה.`],[`🌐 אתר לימוד`,`בנה אתר לימוד אינטראקטיבי בקובץ HTML אחד מההרצאה המצולמת הזו: נושאים לפי סדר, נוסחאות עם KaTeX, דוגמאות פתורות, ובוחן קצר בסוף עם בדיקת תשובות.

כללי נוסחאות (חובה, כדי שכל נוסחה תוצג כמתמטיקה ולא כקוד גולמי באדום):
- כל נוסחה עם מפרידים: בתוך משפט \\( ... \\), נוסחה בשורה נפרדת או בתיבה/מסגרת/תשובה \\[ ... \\]. לא $ בודד. אל תקרא בעצמך ל־katex.render ואל תשתמש ב־throwOnError:false.
- TeX תקני בלבד: גרש כ־' רגיל (x'(t), לא ′ או ’), \\vec{r}, \\dot{x}, \\frac{dV}{dt}, \\qquad. בלי תווי כיוון (RLM/LRM) בתוך נוסחה. מילים בעברית בתוך נוסחה: \\text{...}.
- נוסחאות שנוספות אחרי לחיצה (תשובות בבוחן) — כתוב אותן באותה צורה; הסקריפט מציג גם אותן.
- הדבק ב־<head> בדיוק את השורות האלה (KaTeX 0.19.1 עם בדיקת שלמות, והסקריפט שמציג את הנוסחאות):
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css" integrity="sha384-WwGtaC6ywCHxA5cstpj/3+xIZvTez8dq2IcBQaXRkenHZ7FVVq1ZROtURwfbtTlG" crossorigin="anonymous">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.js" integrity="sha384-a1WQdjRj162i159OYq041X6I4K8NenkrI09LlPmiHg0YOb7CR+wJOraXwK9abpnE" crossorigin="anonymous"><\/script>
<style>.math-d{display:block;direction:ltr;text-align:center;margin:.6em 0;overflow-x:auto;overflow-y:hidden}.math-i{direction:ltr;unicode-bidi:isolate}.tex-fallback{font-family:ui-monospace,Menlo,Consolas,monospace;color:inherit;background:rgba(127,127,127,.12);border-radius:4px;padding:0 .3em;white-space:pre-wrap;cursor:help}</style>
<script>
(function () {
	var HE = /[\\u0590-\\u05FF]/;
	var SKIP = "SCRIPT,STYLE,TEXTAREA,CODE,PRE,NOSCRIPT,INPUT,SELECT,OPTION";
	function normalize(s) {
		return String(s)
			.replace(/[\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069\\uFEFF]/g, "")
			.replace(/\\u00A0/g, " ")
			.replace(/\\u2033/g, "''")
			.replace(/[\\u2032\\u2019\\u02B9\\u00B4]/g, "'")
			.replace(/\\\\[,;:! ]\\s*(?=')/g, "")
			.trim();
	}
	function isBare(t) {
		t = String(t).trim();
		return (
			t.length > 2 &&
			t.length < 3000 &&
			!HE.test(t) &&
			!/\\$\\$|\\\\\\(|\\\\\\[/.test(t) &&
			/\\\\[A-Za-z]{2,}/.test(t) &&
			/[=^_{}]|\\\\(vec|frac|dot|hat|sqrt|sum|int|partial|cdot|qquad|quad|left|mathbf|mathrm|lim|infty)\\b/.test(t)
		);
	}
	function draw(el, tex, display) {
		var K = window.katex;
		el.classList.add(display ? "math-d" : "math-i");
		try {
			if (!K) throw new Error("KaTeX לא נטען (אין חיבור לאינטרנט?)");
			K.render(normalize(tex), el, {displayMode: display, throwOnError: true, strict: "ignore"});
		} catch (e) {
			el.textContent = tex;
			el.classList.add("tex-fallback");
			el.title = \`לא הצלחתי להציג את הנוסחה, אז מוצג המקור שלה: \${(e && e.message) || e}\`;
		}
		el.setAttribute("dir", "ltr");
		el.setAttribute("data-math", "1");
	}
	var RE = /\\$\\$([\\s\\S]+?)\\$\\$|\\\\\\[([\\s\\S]+?)\\\\\\]|\\\\\\(([\\s\\S]+?)\\\\\\)/g;
	function inText(node) {
		var s = node.nodeValue,
			m,
			last = 0,
			frag = document.createDocumentFragment();
		RE.lastIndex = 0;
		while ((m = RE.exec(s))) {
			if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
			var span = document.createElement("span");
			draw(span, m[1] || m[2] || m[3], m[3] === undefined);
			frag.appendChild(span);
			last = RE.lastIndex;
		}
		if (!last) return;
		if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
		node.parentNode.replaceChild(frag, node);
	}
	function render(root) {
		if (!root || root.nodeType !== 1 || root.closest("[data-math],.katex")) return;
		var all = [root].concat([].slice.call(root.querySelectorAll("*")));
		all.forEach(function (el) {
			if (el.closest("[data-math],.katex") || SKIP.indexOf(el.tagName) >= 0) return;
			if (el.hasAttribute("data-tex")) return draw(el, el.getAttribute("data-tex"), !el.matches("span,b,i,em"));
			if (!el.children.length && isBare(el.textContent)) draw(el, el.textContent, el.tagName !== "SPAN");
		});
		var w = document.createTreeWalker(root, 4),
			n,
			list = [];
		while ((n = w.nextNode())) {
			var p = n.parentNode;
			if (RE.test(n.nodeValue) && !p.closest("[data-math],.katex") && !p.closest(SKIP.toLowerCase()))
				list.push(n);
			RE.lastIndex = 0;
		}
		list.forEach(inText);
	}
	window.TSKMath = {normalize: normalize, isBare: isBare, render: render};
	function start() {
		render(document.body);
		new MutationObserver(function (ms) {
			ms.forEach(function (m) {
				[].forEach.call(m.addedNodes, function (x) {
					if (x.nodeType === 3 && x.parentNode) render(x.parentNode);
					else render(x);
				});
			});
		}).observe(document.body, {childList: true, subtree: true});
	}
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
	else start();
})();
<\/script>`]];async function S(i){let a=`${i}${c.ai_hebrew_rtl?`\n\n${r}`:``}`+(h?`\n\n---\nתמלול ההרצאה:\n${h.slice(0,5e4)}`:``);if(await t(a,c.ai_provider,m,e=>e?d(`✓ התמונות צורפו בצ'אט. עבור ללשונית של ה־AI ולחץ שלח.`):d(`לא הצלחתי לצרף אוטומטית — פתח את הצ'אט, גרור את התמונות ושלח.`,!0)))return d(`✓ פתחתי את ${c.ai_provider===`claude`?`Claude`:`ChatGPT`} ומצרף ${m.length} תמונות…`),!0;await e(a);let o=await n(a,c.ai_provider);return d(o.ok?`✓ ההוראה הועתקה. צרף ב־AI את התמונות שתשמור, או השתמש ב־Claude/ChatGPT לצירוף אוטומטי.`:o.msg,!o.ok),o.ok}var C=[];x.forEach(([e,t],n)=>{let r=document.createElement(`button`);r.textContent=e,r.addEventListener(`click`,async()=>{o();let e=C[n+1];await S(t)&&e&&a(`אחרי שתעבור על התשובה ב־AI: ${e.textContent}.`,[{label:`מעבר ל״${e.textContent}״`,run:()=>e.focus()}])}),C.push(r),s(`presets`).appendChild(r)});async function w(e){/^video\//.test(e.type)||/\.(mp4|webm|mkv|mov|m4v|ogg)$/i.test(e.name)?await y(e):/\.(srt|vtt|txt)$/i.test(e.name)?(h=_(await e.text()),m.length?b():u(`✓ התמלול נטען. עכשיו גרור גם את קובץ הווידאו.`)):u(`קובץ לא נתמך. גרור קובץ וידאו (MP4, WEBM…) או תמלול (.srt / .vtt / .txt).`,!0)}var T=s(`file`);T.addEventListener(`change`,()=>{for(let e of Array.from(T.files??[]))w(e)});var E=s(`drop`);E.addEventListener(`dragover`,e=>{e.preventDefault(),E.classList.add(`over`)}),E.addEventListener(`dragleave`,()=>E.classList.remove(`over`)),E.addEventListener(`drop`,e=>{e.preventDefault(),E.classList.remove(`over`);for(let t of Array.from(e.dataTransfer?.files??[]))w(t)});