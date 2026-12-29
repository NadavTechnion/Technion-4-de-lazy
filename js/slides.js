import{a as e,c as t,l as n,n as r,s as i,u as a}from"./ai_shared-BsZctJYL.js";import{i as o,n as s,o as c,r as l,t as u}from"./office_text-DEYXcpBZ.js";import{r as d}from"./utils-sh-oe3v1.js";import{n as f,t as p}from"./next_step-CmN0lGbS.js";var m={pdf:`pdf`,pptx:`pptx`,docx:`docx`,epub:`epub`,ipynb:`ipynb`,text:`txt`,html:`html`,image:`png`},h=6e4,g=e=>document.getElementById(e),_=new URLSearchParams(location.search),v=_.get(`u`)??``,y=[];try{let e=JSON.parse(_.get(`m`)??`[]`);Array.isArray(e)&&(y=e.map(e=>({u:String(e.u??``),t:String(e.t??``)})).filter(e=>e.u))}catch{y=[]}var b=(_.get(`t`)??``).trim(),x=await chrome.storage.local.get({ai_provider:`claude`,ai_hebrew_rtl:!0,theme:`auto`});d(x.theme);var S={pptx:{what:`מצגת PowerPoint`,part:`שקף`,loc:`מספרי השקפים`},pdf:{what:`קובץ PDF`,part:`עמוד`,loc:`מספרי העמודים`},docx:{what:`מסמך Word`,part:`סעיף`,loc:`הכותרות`},epub:{what:`ספר אלקטרוני`,part:`פרק`,loc:`מספרי הפרקים`},ipynb:{what:`מחברת Jupyter`,part:`תא`,loc:`מספרי התאים`},text:{what:`קובץ טקסט או קוד`,part:`חלק`,loc:`הכותרות או השורות`},html:{what:`דף או ספר מהמודל`,part:`פרק`,loc:`הכותרות`},image:{what:`תמונה`,part:`חלק`,loc:`האזורים בתמונה`}};function C(e,t){return e===`ipynb`||e===`text`&&/\.(py|c|h|cc|cpp|hpp|java|js|ts|m|r|sql|s|asm|v|vhd|sh)$/i.test(t)?`code`:/תרגול|תרגיל|גיליון|גליון|מטלה|שיעורי בית|פתרון|tirgul|tutorial|exercise|homework|\bhw\s*\d|sheet|assignment|recitation/i.test(t)?`exercise`:e===`epub`||/ספר|פרק|book|chapter/i.test(t)?`book`:`slides`}var w=[{id:`summary`,label:()=>`📄 סיכום מסודר`,prompt:e=>`זה חומר לימוד מקורס בטכניון (${e.what}). כתוב סיכום מסודר בעברית: כותרות לפי נושאים, כל ההגדרות, המשפטים והנוסחאות (ב־LaTeX), דוגמאות פתורות צעד אחר צעד, ובסוף רשימת הנקודות החשובות למבחן. ציין ליד כל נושא את ${e.loc} שלו.`},{id:`solve`,label:()=>`✍️ פתרון מלא לכל התרגילים`,prompt:()=>`זה תרגול או גיליון תרגילים מקורס בטכניון. עבור על כל שאלה בנפרד ופתור צעד אחר צעד: מה נתון, מה מבקשים, באיזה כלל או נוסחה משתמשים ולמה, החישוב המלא, והתשובה הסופית (עם יחידות). אם בחומר כבר יש פתרון — הסבר כל שלב שלו במקום לפתור מחדש, ותקן אם יש בו טעות. בסוף: אילו טכניקות חוזרות בתרגול הזה ואיך לזהות מתי להשתמש בהן.`},{id:`similar`,label:()=>`🔁 תרגילים דומים לאימון`,prompt:()=>`צור 6 תרגילים חדשים באותו סגנון ורמת קושי כמו בחומר הזה (עם נתונים ומספרים אחרים), מהקל לקשה, כמו שהיו יכולים להופיע במבחן בטכניון. את הפתרונות המלאים צעד אחר צעד שים בסוף, מופרדים, כדי שאפשר יהיה לנסות לבד קודם.`},{id:`code`,label:()=>`💻 הסבר הקוד`,prompt:()=>`הסבר את הקוד הזה ברמה של סטודנט למדעי המחשב בטכניון: מה כל חלק עושה ולמה, זרימת התוכנית, סיבוכיות זמן ומקום, באגים אפשריים ומקרי קצה, ואיך היו שואלים על זה במבחן (עם 3 שאלות ופתרונות).`},{id:`bypart`,label:e=>`🗂️ ${e.part} אחר ${e.part}`,prompt:e=>`עבור על החומר ${e.part} אחר ${e.part}. לכל ${e.part}: כותרת קצרה, 1–3 משפטים שמסבירים מה כתוב בו במילים פשוטות, ונוסחאות אם יש. אחד חלקים שממשיכים אותו רעיון.`},{id:`flash`,label:()=>`🧠 כרטיסיות ובוחן`,prompt:()=>`צור מהחומר 20 כרטיסיות (שאלה / תשובה קצרה) לחזרה מרווחת, ואחריהן בוחן של 10 שאלות אמריקאיות ו־3 שאלות פתוחות בסגנון מבחן, עם פתרונות מלאים בסוף.`},{id:`exam`,label:()=>`❓ שאלות מבחן אפשריות`,prompt:()=>`לפי החומר, מה הכי סביר שיופיע במבחן? תן 8 שאלות בסגנון מבחן בטכניון (חישוב, הוכחה או הסבר), מהקלה לקשה, ואחרי כל אחת רמז ופתרון מלא.`},{id:`site`,label:()=>`🌐 אתר לימוד`,prompt:()=>`בנה אתר לימוד אינטראקטיבי בקובץ HTML אחד מהחומר: ניווט לפי נושאים, נוסחאות עם KaTeX, דוגמאות פתורות, תרשים או סימולציה אחת שמסבירה את הרעיון המרכזי, ובוחן קצר בסוף עם בדיקת תשובות.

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
<\/script>`},{id:`video`,label:()=>`🎬 תסריט לסרטון`,prompt:()=>`כתוב תסריט לסרטון הסבר של 2–3 דקות על הרעיון המרכזי בחומר: חלוקה לסצנות, מה רואים על המסך בכל סצנה, וטקסט קריינות בעברית פשוטה.`}],T={exercise:[`solve`,`similar`,`summary`,`exam`,`flash`,`bypart`,`site`],book:[`summary`,`bypart`,`flash`,`exam`,`similar`,`site`,`video`],code:[`code`,`summary`,`exam`,`similar`,`flash`],slides:[`summary`,`bypart`,`flash`,`exam`,`similar`,`site`,`video`]},E=``,D=(e,t=!1)=>{let n=g(`status`);n.innerHTML=e,n.classList.toggle(`err`,t)},O=(e,t=!1)=>{let n=g(`msg`);n.textContent=e,n.classList.toggle(`err`,t)},k={claude:`Claude`,chatgpt:`ChatGPT`,gemini:`Gemini`,perplexity:`Perplexity`,copy:`העתקה`};{let e=g(`prov`),t=Object.keys(k);t.includes(x.ai_provider)||(x.ai_provider=`claude`);let n=()=>e.querySelectorAll(`button`).forEach(e=>{e.classList.toggle(`sel`,e.dataset.k===x.ai_provider),e.setAttribute(`aria-pressed`,String(e.dataset.k===x.ai_provider))});for(let r of t){let t=document.createElement(`button`);t.type=`button`,t.dataset.k=r,t.textContent=k[r],t.addEventListener(`click`,()=>{x.ai_provider=r,chrome.storage.local.set({ai_provider:r}),n()}),e.appendChild(t)}n()}var A=null,j=null,M=``,N=!1,P=!1;function F(e,t){A=e,b||=t.replace(/\.\w{2,5}$/i,``),document.title=`${b} | סיכום עם AI`,g(`title`).textContent=b;let n=s[e.kind],r=e.units<=1||[`docx`,`text`,`html`,`image`].includes(e.kind);g(`sub`).textContent=`${e.kind.toUpperCase()}${r?``:` · ${e.units} ${n}`}${t?` · ${t}`:``}`;let i=e.text.replace(/--- (שקף|עמוד|פרק) \S+ ---/g,``).replace(/\s/g,``).length,a=!r&&e.units>0&&e.emptyUnits/e.units>=.5;N=!P&&(e.kind===`image`||i<15||a),D(N?`🖼️ ${e.kind===`image`?`זו תמונה`:i<15?`אין בקובץ טקסט — הוא שמור כתמונות`:`ב־${e.emptyUnits} מתוך ${e.units} ${n} אין טקסט (תמונות)`}. לכן נשלח ל־AI את <b>הקובץ עצמו</b>: Claude ו־ChatGPT קוראים גם תמונות, כתב יד, נוסחאות ותרשימים. בחר מה לעשות — הצ'אט ייפתח עם ההוראה והקובץ מצורף.`:`✓ חולץ טקסט ${r?`מהקובץ`:`מ־${e.units-e.emptyUnits} מתוך ${e.units} ${n}`}.${e.emptyUnits&&!r?` ${e.emptyUnits} ${n} בלי טקסט (תמונות) לא ייכללו — אם הם חשובים, השתמש ב"📎 שלח את הקובץ עצמו".`:``}`);let o=S[e.kind],c=T[C(e.kind,`${b} ${t}`)],l=g(`presets`);l.textContent=``,E=``,p();let u=new Map;for(let e of c){let t=w.find(t=>t.id===e),n=t.prompt(o);E||=n;let r=document.createElement(`button`);r.textContent=t.label(o),r.addEventListener(`click`,async()=>{p();let t=N?await z(n):await B(n),r=c[c.indexOf(e)+1],i=r&&u.get(r);t&&i&&f(`אחרי שתעבור על התשובה ב־AI: ${i.textContent}.`,[{label:`מעבר ל״${i.textContent}״`,run:()=>i.focus()}])}),u.set(e,r),l.appendChild(r)}g(`work-title`).textContent=N?`מה לעשות עם החומר? (הקובץ יישלח כמו שהוא)`:`מה לעשות עם החומר?`,g(`copy`).hidden=N,g(`save`).hidden=N,g(`textbox`).hidden=N,g(`text`).textContent=e.text,g(`count`).textContent=`הטקסט שחולץ (${e.text.length.toLocaleString(`he-IL`)} תווים)`,g(`work`).hidden=!1}function I(e){if(!A)return``;let t=A.text,n=``;t.length>h&&(t=t.slice(0,h),n=`

[…הטקסט קוצר…]`);let{what:i,part:a}=S[A.kind];return`${e}${x.ai_hebrew_rtl?`\n\n${r}`:``}\n\nזה הטקסט שחולץ מ${i} בשם "${b}". כל ${a} שהוא תמונה בלבד לא נכלל, אז אם משהו חסר — אמור זאת.\n\n---\n${t}${n}`}function L(){if(!A)return;let e=URL.createObjectURL(new Blob([`﻿`+A.text],{type:`text/plain;charset=utf-8`})),t=document.createElement(`a`);t.href=e,t.download=`${b.replace(/[\\/:*?"<>|]+/g,` `).slice(0,100)||`חומר`} - טקסט.txt`,t.click(),setTimeout(()=>URL.revokeObjectURL(e),1e4)}function R(){if(!j||!A)return``;let e=(M||b).replace(/[\\/:*?"<>|]+/g,` `).trim()||`חומר`,t=/\.\w{2,5}$/.test(e)?e:`${e}.${m[A.kind]}`,n=A.kind,r=URL.createObjectURL(new Blob([j],{type:u[n]})),i=document.createElement(`a`);return i.href=r,i.download=t,i.click(),setTimeout(()=>URL.revokeObjectURL(r),3e4),t}async function z(e){if(!j||!A)return!1;let i=`${e}${x.ai_hebrew_rtl?`\n\n${r}`:``}\n\nהקובץ "${b}" (${S[A.kind].what}) מצורף. חלק גדול ממנו שמור כתמונות, אז קרא אותו ישירות — כולל הטקסט שבתוך התמונות, כתב יד, הנוסחאות והתרשימים. אם חלק לא קריא, אמור זאת.`,o=x.ai_provider,s=A.kind,c=(M||b).replace(/[\\/:*?"<>|]+/g,` `).trim()||`חומר`,l=/\.\w{2,5}$/.test(c)?c:`${c}.${m[s]}`;if(await t(i,o,[{name:l,mime:s===`image`?/\.jpe?g$/i.test(l)?`image/jpeg`:/\.gif$/i.test(l)?`image/gif`:/\.webp$/i.test(l)?`image/webp`:`image/png`:u[s],b64:a(j)}],e=>e?O(`✓ הקובץ צורף בצ'אט. עבור ללשונית של ה־AI ולחץ שלח.`):O(`לא הצלחתי לצרף אוטומטית — הקובץ ירד לתיקיית ההורדות. גרור אותו לחלון הצ'אט ושלח.`,!0)))return O(`✓ פתחתי את ${o===`claude`?`Claude`:`ChatGPT`} עם ההוראה ומצרף לשם את "${l}"…`),!0;let d=R(),f=await n(i,o);return O(f.ok?`✓ הקובץ "${d}" ירד לתיקיית ההורדות וההוראה הועתקה. גרור את הקובץ לחלון הצ'אט ושלח.`:f.msg,!f.ok),f.ok}async function B(e){if(!A)return!1;let{what:i,part:o}=S[A.kind],s=`${e}${x.ai_hebrew_rtl?`\n\n${r}`:``}\n\nהטקסט המלא שחולץ מ${i} בשם "${b}" מצורף כקובץ טקסט — בססו את התשובה עליו ולא על ידע כללי. (כל ${o} שהוא תמונה בלבד לא נכלל, אז אם משהו חסר אמרו זאת.)`,c=x.ai_provider,l=`${(b||`חומר`).replace(/[\\/:*?"<>|]+/g,` `).slice(0,100)} - טקסט.txt`,u=new TextEncoder().encode(`\uFEFF${A.text}`),d={name:l,mime:`text/plain;charset=utf-8`,b64:a(u.buffer)};if(await t(s,c,[d],e=>e?O(`✓ קובץ הטקסט צורף בצ'אט. עבור ללשונית של ה־AI ולחץ שלח.`):O(`לא הצלחתי לצרף אוטומטית — קובץ הטקסט ירד להורדות. גרור אותו לחלון הצ'אט ושלח.`,!0)))return O(`✓ פתחתי את ${c===`claude`?`Claude`:`ChatGPT`} עם ההוראה ומצרף את קובץ הטקסט…`),!0;L();let f=await n(I(e),c);return O(f.ok?`${f.msg}. בנוסף קובץ הטקסט ירד להורדות — אפשר לגרור אותו לצ'אט במקום להדביק.`:f.msg,!f.ok),f.ok}g(`copy`).addEventListener(`click`,async()=>{A&&O(await e(A.text)?`✓ הטקסט הועתק`:`ההעתקה נכשלה`,!1)}),g(`save`).addEventListener(`click`,L),g(`attach`).addEventListener(`click`,()=>z(E)),g(`nlm`).addEventListener(`click`,async()=>{if(A){if(N){let e=R();window.open(`https://notebooklm.google.com/`,`_blank`,`noopener`),O(`✓ הקובץ "${e}" ירד. ב־NotebookLM: מחברת חדשה ← הוסף מקור ← העלה את הקובץ ← Studio.`)}else L(),await e(A.text),window.open(`https://notebooklm.google.com/`,`_blank`,`noopener`),O(`✓ הטקסט הורד והועתק. ב־NotebookLM: מחברת חדשה ← הוסף מקור (העלאה או Copied text) ← Studio.`)}}),g(`nlmcc`).addEventListener(`click`,async()=>{if(!A)return;let t;N?t=R():(L(),t=`${b.replace(/[\\/:*?"<>|]+/g,` `).slice(0,100)||`חומר`} - טקסט.txt`);let n=P?`course topic (several files merged into one text file)`:{pptx:`slide deck`,pdf:`PDF`,docx:`Word document`,epub:`e-book`,ipynb:`Jupyter notebook`,text:`text/code file`,html:`Moodle page`,image:`image`}[A.kind],r=await e(i(b||`Study material`,t,n));O(r?`✓ "${t}" ירד והבקשה ל־Claude Code הועתקה. בטרמינל: cd ~/Downloads && claude ← הדביקו ← Enter.`:`ההעתקה נכשלה — נסו שוב.`,!r)});async function V(e,t){D(`מחלץ טקסט…`);try{j=e.slice(0),M=t,F(await l(e,t),t)}catch(e){D(String(e).includes(`unsupported`)?`הפורמט הזה לא נתמך. אפשר PDF, PPTX, DOCX, EPUB, מחברת Jupyter, קבצי טקסט וקוד, דפי HTML ותמונות. קובץ PPT או DOC ישן? פתח ושמור בשם כ־PPTX/DOCX או PDF.`:`לא הצלחתי לקרוא את הקובץ (${String(e)}).`,!0),g(`drop`).hidden=!1}}var H=g(`drop`),U=g(`file`);U.addEventListener(`change`,async()=>{let e=U.files?.[0];e&&await V(await e.arrayBuffer(),e.name)}),H.addEventListener(`dragover`,e=>{e.preventDefault(),H.classList.add(`over`)}),H.addEventListener(`dragleave`,()=>H.classList.remove(`over`)),H.addEventListener(`drop`,async e=>{e.preventDefault(),H.classList.remove(`over`);let t=e.dataTransfer?.files?.[0];t&&await V(await t.arrayBuffer(),t.name)});async function W(e){H.hidden=!0;let t=[],n=[],r=new Map,i=0,a=0;for(let s=0;s<e.length;s++){let u=e[s];if(D(`מחלץ טקסט מקובץ ${s+1} מתוך ${e.length}: ${u.t||`קובץ`}…`),!c(u.u))n.push(u.t||u.u);else try{let{buf:e,name:s}=await o(u.u),c=await l(e,s),d=c.text.trim();if(!d||c.kind===`image`){n.push(`${u.t||s} (תמונות בלבד)`);continue}r.set(c.kind,(r.get(c.kind)??0)+1),i+=c.units,a+=c.emptyUnits,t.push(`=== קובץ ${t.length+1}: ${u.t||s} ===\n${d}`)}catch(e){n.push(`${u.t||`קובץ`}${String(e).includes(`login`)?` (צריך להתחבר למודל)`:``}`)}}if(!t.length){D(`לא הצלחתי לחלץ טקסט מאף קובץ בנושא${n.length?`: ${n.join(`, `)}`:``}. ודא שאתה מחובר למודל ונסה שוב.`,!0),H.hidden=!1;return}let s=[...r.entries()].sort((e,t)=>t[1]-e[1])[0][0],u=`${t.length} קבצים מהנושא "${b||`נושא במודל`}" — כל קובץ מתחיל בשורת === קובץ N ===.\n\n`;P=!0,F({text:u+t.join(`

`),units:i,kind:s,emptyUnits:a},`${t.length} קבצים`),g(`attach`).hidden=!0,n.length?D(`✓ חולץ טקסט מ־${t.length} מתוך ${e.length} קבצים. דילגתי על: ${n.join(`, `)}. בחר מה לעשות — כל הקבצים יישלחו יחד כקובץ טקסט אחד.`):D(`✓ חולץ טקסט מכל ${t.length} הקבצים בנושא. בחר מה לעשות — הם יישלחו יחד כקובץ טקסט אחד.`)}if(y.length)await W(y.slice(0,40));else if(!v)D(`בחר קובץ מהמחשב (מצגת, PDF, תרגול, ספר, מחברת או קוד), או לחץ על ✨ סכם ליד חומר במודל.`),H.hidden=!1;else if(!c(v))D(`הכתובת הזו לא מאתר של הטכניון, אז לא טענתי אותה. אפשר לבחור את הקובץ מהמחשב.`,!0),H.hidden=!1;else try{let{buf:e,name:t}=await o(v);await V(e,t)}catch(e){let t=String(e);D(t.includes(`login`)?`נראה שאתה לא מחובר למודל. התחבר במודל ולחץ שוב על ✨ סכם — או הורד את הקובץ וגרור אותו לכאן.`:t.includes(`nofile`)?`לא מצאתי קובץ בפריט הזה במודל. אם זה קישור לאתר אחר, פתח אותו ישירות. אפשר גם להוריד את הקובץ ולגרור לכאן.`:`לא הצלחתי לטעון את הקובץ (${t}). הורד אותו וגרור לכאן.`,!0),H.hidden=!1}