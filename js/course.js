import{c as e,l as t,n,o as r,u as i}from"./ai_shared-BsZctJYL.js";import{i as a,o,r as s,s as c}from"./office_text-DEYXcpBZ.js";import{a as l,i as u,n as d,r as f}from"./panopto_api-TrXM9Dqh.js";import{o as p,r as m}from"./utils-sh-oe3v1.js";import{n as h,t as g}from"./next_step-CmN0lGbS.js";var _=e=>document.getElementById(e),v=await chrome.storage.local.get({ai_provider:`claude`,ai_hebrew_rtl:!0,theme:`auto`});m(v.theme);var y=(e,t=!1)=>{_(`status`).innerHTML=e,_(`status`).classList.toggle(`err`,t)},b=(e,t=!1)=>{_(`msg`).textContent=e,_(`msg`).classList.toggle(`err`,t)},x=e=>p(e,`ללא שם`,90),S=new URLSearchParams(location.search).get(`k`)??``,C=(await chrome.storage.session.get(S))[S]??null,w=[],T=e=>{try{return decodeURIComponent(e)}catch{return e}};async function E(e){try{let t=await fetch(e.url,{credentials:`include`}),n=new DOMParser().parseFromString(await t.text(),`text/html`);return Array.from(n.querySelectorAll(`a[href*='pluginfile.php']`)).map(e=>new URL(e.getAttribute(`href`),t.url).href).filter((e,t,n)=>n.indexOf(e)===t&&/\.(pdf|pptx|docx|epub|ipynb|txt|md|csv|tex|py|c|h|cc|cpp|hpp|java|js|ts|m|r|sql|html?|png|jpe?g|gif|webp)$/i.test(new URL(e).pathname)).map(t=>({kind:`file`,url:t,name:T(new URL(t).pathname.split(`/`).pop()??``),section:`${e.section} / ${e.name}`}))}catch{return[]}}async function D(e){_(`title`).textContent=e.title,document.title=`${e.title} | אתר לימוד`;let t=[];for(let n of e.items)n.kind===`file`?t.push(n):n.kind===`folder`&&t.push(...await E(n));for(let e of t)w.push({type:`file`,url:e.url,name:e.name,section:e.section});let n=new Set;for(let t of e.folders)try{for(let e of await f(t.id))n.has(e.id)||(n.add(e.id),w.push({type:`video`,s:e,section:`🎬 ${t.label}`}))}catch{}for(let t of e.items.filter(e=>e.kind===`panopto`)){let e=/[?&]id=([0-9a-f-]{36})/i.exec(t.url)?.[1];e&&!n.has(e)&&(n.add(e),w.push({type:`video`,s:{id:e,title:t.name,date:``,mp4:``},section:t.section}))}}function O(){let e=_(`list`);e.textContent=``;let t=new Map;for(let e of w)t.set(e.section,[...t.get(e.section)??[],e]);for(let[n,r]of t){let t=document.createElement(`div`);t.className=`cr-sec`;let i=document.createElement(`h3`);i.textContent=n,t.appendChild(i);for(let e of r){let n=document.createElement(`label`);n.className=`cr-item`;let r=document.createElement(`input`);r.type=`checkbox`,r.checked=!0;let i=document.createElement(`span`);i.textContent=e.type===`file`?`📄 ${e.name}`:`🎬 ${e.s.title}`;let a=document.createElement(`small`);a.textContent=e.type===`video`&&e.s.date?new Date(e.s.date).toLocaleDateString(`he-IL`):``,n.append(r,i,a),e.el=n,e.box=r,t.appendChild(n)}e.appendChild(t)}let n=w.filter(e=>e.type===`file`).length,r=w.length-n;_(`sub`).textContent=`${n} קבצים · ${r} הקלטות`,_(`list_card`).hidden=!1,_(`actions`).hidden=!1,y(w.length?`נמצאו ${n} קבצים ו־${r} הקלטות. סמן מה לכלול ובחר מה לעשות.${r?``:` לא נמצאו הקלטות — ודא שאתה מחובר לפנופטו, או שלקורס אין הקלטות.`}`:`לא מצאתי קבצים או הקלטות בדף הקורס. גלול בדף הקורס כדי שכל הנושאים ייטענו ונסה שוב.`,!w.length)}var k=()=>w.filter(e=>e.box?.checked),A=(e,t,n=``)=>{e.el&&(e.el.classList.remove(`done`,`fail`),n&&e.el.classList.add(n),e.el.querySelector(`small`).textContent=t)},j=(e,t)=>{let n=_(`bar`);n.hidden=!1,n.max=Math.max(1,t),n.value=e},M=!1;function N(e){M=e;for(let t of[`build`,`summarize`,`plan`,`dl`,`pack`])_(t).disabled=e}async function P(){let e=k(),t=_(`with_videos`).checked,n=`Technion 4 de lazy/${x(C.title)}`,i=0,o=0;for(let s of e){j(++o,e.length);try{if(s.type===`file`&&!chrome.downloads){let{buf:e,name:t}=await a(s.url);r(e,x(t||s.name),`application/octet-stream`),A(s,`✓ ירד`,`done`),i++}else if(s.type===`file`){let{buf:e,name:t}=await a(s.url),r=URL.createObjectURL(new Blob([e]));await chrome.downloads.download({url:r,filename:`${n}/${x(s.section)}/${x(t||s.name)}`,conflictAction:`uniquify`}),setTimeout(()=>URL.revokeObjectURL(r),12e4),A(s,`✓ ירד`,`done`),i++}else if(t&&!chrome.downloads)window.open(s.s.mp4||`https://panoptotech.cloud.panopto.eu/Panopto/Podcast/Syndication/${s.s.id}.mp4`,`_blank`),A(s,`⬇ נפתח`,`done`),i++;else if(t){let e=s.s.mp4||`https://panoptotech.cloud.panopto.eu/Panopto/Podcast/Syndication/${s.s.id}.mp4`;await chrome.downloads.download({url:e,filename:`${n}/הקלטות/${x(s.s.title)}.mp4`,conflictAction:`uniquify`}),A(s,`⬇ בהורדה`,`done`),i++}}catch(e){A(s,`✗ נכשל`,`fail`),console.warn(e)}}b(`✓ ${i} פריטים ירדו לתיקייה "${n}" בתיקיית ההורדות.${t?` סרטונים גדולים ממשיכים לרדת ברקע.`:``}`),i&&I(`files`)}var F=(e,t)=>({label:t,run:()=>{_(e).scrollIntoView({block:`center`}),_(e).focus()}});function I(e){let t=_(`exam_date`).value;switch(e){case`files`:return h(`הקבצים אצלך. כדי ללמוד מהם מהר, אפשר לבקש סיכום של כל החומר מה־AI שבחרת.`,[F(`summarize`,`מעבר ל״סיכום של כל החומר״`)]);case`pack`:return h(`ב־NotebookLM: מחברת חדשה ← העלאת החבילה ← Studio, ושם סקירה קולית, סרטון או כרטיסיות.`,[{label:`פתיחת NotebookLM`,href:`https://notebooklm.google.com/`}]);case`summary`:return h(t?`אחרי שתקרא את הסיכום: תוכנית למידה עד המבחן, לפי התאריך שבחרת.`:`אחרי שתקרא את הסיכום: בחר את תאריך המבחן ובנה תוכנית למידה עד אליו.`,[t?F(`plan`,`מעבר ל״תוכנית למידה״`):F(`exam_date`,`בחירת תאריך מבחן`)]);case`plan`:return h(`כדי לתרגל לפי התוכנית: אתר לימוד עם כרטיסיות, בחנים ומבחן מסכם.`,[F(`build`,`מעבר ל״אתר לימוד מלא״`)]);case`site`:return h(`כשהאתר מוכן בצ'אט, שמור אותו כקובץ HTML ופתח אותו בדפדפן. אפשר גם להוריד את הקבצים ללימוד בלי רשת.`,[F(`dl`,`מעבר ל״הורד את כל הקבצים״`)])}}var L=`‏`,R=e=>e.split(`
`).map((e,t,n)=>{if(n.slice(0,t).filter(e=>e===`---`).length===1||e===`---`||!e.trim())return e;let r=/^(\s*(?:#{1,6}\s+|[-*+]\s+|\d+\.\s+)?)(.*)$/.exec(e);return/^[A-Za-z0-9`*_[]/.test(r[2])&&!r[2].startsWith(`[http`)?`${r[1]}${L}${r[2]}`:e}).join(`
`),z=26214400,B=10;async function V(){let e=k(),t=[`---`,`cssclasses: [hebrew-rtl]`,`---`,`# ${C.title}`,``,`חבילת קורס שנוצרה על ידי Technion 4 de lazy מתוך ${C.url}`,``],n=[],r=0,o=0,f=0,p=0,m=0,h=``;for(let g of e)if(j(++m,e.length),g.section!==h&&(t.push(`## ${g.section}`,``),h=g.section),g.type===`file`){A(g,`קורא…`);try{let{buf:e,name:l}=await a(g.url),u=e.slice(0),d=await s(e,l),f=d.text.replace(/--- (שקף|עמוד) \S+ ---/g,``).replace(/\s/g,``).length<15||d.kind!==`docx`&&d.emptyUnits/Math.max(1,d.units)>=.5;if(t.push(`### 📄 ${g.name}`,``),f&&n.length<B&&r+u.byteLength<=z){let e=c(u,l)??`pdf`,a=/\.\w{2,5}$/i.test(l)?l:`${x(g.name)}.${e===`image`?`png`:e}`;n.push({name:a,mime:e===`pdf`?`application/pdf`:e===`image`?`image/png`:`application/octet-stream`,b64:i(u)}),r+=u.byteLength,t.push(`[השקפים שמורים כתמונות — הקובץ "${a}" מצורף בנפרד. קרא אותו ישירות.]`,``),A(g,`📎 יצורף כקובץ`,`done`)}else f?(t.push(`[השקפים שמורים כתמונות ולא נכנסו לחבילה — אין להם טקסט.]`,``),A(g,`⚠ תמונות בלבד`,`fail`)):(t.push(d.text,``),p++,A(g,`✓ טקסט`,`done`));o++}catch{t.push(`### 📄 ${g.name}`,``,`[לא הצלחתי לטעון את הקובץ]`,``),A(g,`✗ נכשל`,`fail`)}}else{A(g,`מתמלל…`);let e=await u(g.s.id).catch(()=>({text:``,source:``}));t.push(`### 🎬 ${g.s.title}`,``,`- צפייה: ${l(g.s.id)}`,`- הטמעה (iframe): ${d(g.s.id)}`,``),t.push(e.text?`תמליל (${e.source}):\n${e.text}`:`[אין תמליל להקלטה הזו]`,``),A(g,e.text?`✓ תמליל`:`⚠ בלי תמליל`,e.text?`done`:`fail`),f++}let g=t.join(`
`);return{md:v.ai_hebrew_rtl?R(g):g,attach:n,files:o,videos:f,withText:p}}var H=(e,t)=>`זה כל חומר הלימוד של "${e}" מהטכניון: חבילה מצורפת (course-pack.md) עם הטקסט של כל הקבצים והתמלילים של ההקלטות${t?`, ועוד ${t} קבצים מצורפים ששמורים כתמונות (קרא אותם ישירות)`:``}.

כתוב סיכום מסודר בעברית של כל החומר, לפי סדר הנושאים:
1. לכל נושא: ההגדרות, המשפטים והנוסחאות (LaTeX), ודוגמה פתורה צעד אחר צעד. ציין מאיזה קובץ או הקלטה (עם [mm:ss]) כל דבר מגיע.
2. לתרגולים ולגיליונות תרגילים: פתרון מלא לכל תרגיל, צעד אחר צעד.
3. בסוף: דף נוסחאות מרוכז, ורשימת הנקודות החשובות למבחן.
אל תמציא חומר שלא מופיע בחבילה. אם הסיכום ארוך מדי לתשובה אחת, סכם את שלושת הנושאים הראשונים ושאל אם להמשיך.`;function U(){let e=document.getElementById(`exam_date`)instanceof HTMLInputElement?_(`exam_date`).value:``;if(!e)return null;let t=Math.ceil((new Date(`${e}T09:00`).getTime()-Date.now())/864e5);return{date:new Date(`${e}T09:00`).toLocaleDateString(`he-IL`),days:t}}var W=(e,t)=>{let n=U(),r=n?n.days>0?`המבחן ב־${n.date}, בעוד ${n.days} ימים (כולל היום).`:`המבחן היום או שכבר עבר — תן תוכנית חזרה מרוכזת ל־24 השעות הקרובות.`:`לא צוין תאריך — הנח שנשארו 10 ימים.`;return`זה כל חומר הלימוד של "${e}" מהטכניון: חבילה מצורפת (course-pack.md) עם הטקסט של הקבצים והתמלילים של ההקלטות${t?`, ועוד ${t} קבצים מצורפים ששמורים כתמונות (קרא אותם ישירות)`:``}. ${r}

בנה לי תוכנית למידה יומית ריאלית למבחן, לסטודנט שגם עובד ועייף:
1. טבלה: יום ← אילו נושאים, כמה זמן, ומה בדיוק לעשות (לקרוא איזה קובץ, לצפות באיזו הקלטה עם [mm:ss], אילו תרגילים לפתור).
2. סדר לפי חשיבות למבחן ולפי מה שבונה על מה. שים את הנושאים הכבדים מוקדם, והשאר את היומיים האחרונים לחזרה ולמבחנים קודמים.
3. לכל יום: 3 שאלות בדיקה קצרות עם תשובות בסוף, כדי לדעת אם הנושא נסגר.
4. בסוף: דף נוסחאות מרוכז ורשימת "אם אין לי זמן — מה חובה לדעת".
אל תמציא חומר שלא מופיע בחבילה.`},G=(e,t)=>`בנה אתר e-learning מלא לקורס "${e}" מהטכניון, בקובץ HTML אחד, מתוך חבילת הקורס המצורפת (course-pack.md)${t?` ו־${t} הקבצים הנוספים שמצורפים (מצגות ששמורות כתמונות — קרא אותן ישירות)`:``}.

דרישות:
1. מודול לכל נושא לפי סדר הקורס. בכל מודול: סיכום ברור, כל ההגדרות, המשפטים והנוסחאות (KaTeX), ודוגמאות פתורות צעד אחר צעד.
2. סרטונים: בכל מודול הטמע את הקלטות הפנופטו הרלוונטיות עם iframe לכתובת "הטמעה" שבחבילה (צפייה דורשת התחברות לפנופטו), ומתחת לכל סרטון רשימת רגעים חשובים מהתמליל [mm:ss] שלחיצה עליהם קופצת לנקודה (הוסף &start=<שניות> לכתובת ההטמעה).
3. תרגול: כרטיסיות לחזרה ובוחן אמריקאי עם בדיקה והסבר בכל מודול, ומבחן מסכם לכל הקורס בסגנון מבחן בטכניון.
4. אתר נוח: ניווט צדדי, חיפוש בכל התוכן, סימון "סיימתי" ומעקב התקדמות (localStorage), מצב כהה, מותאם לנייד.
5. אל תמציא חומר שלא מופיע בחבילה. אם משהו חסר או לא קריא — כתוב זאת במקום המתאים.
6. אם החומר ארוך מדי לתשובה אחת: בנה את מבנה האתר המלא ואת 3 המודולים הראשונים, ושאל אם להמשיך למודולים הבאים.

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
<\/script>`;async function K(a,o=`site`){if(!M&&C){N(!0);try{g(),b(`אוסף טקסט מהקבצים ותמלילים מההקלטות… זה יכול לקחת כמה דקות בקורס גדול.`);let s=await V(),c=`${x(C.title)} - course-pack.md`;if(!a){r(s.md,c,`text/markdown;charset=utf-8`);for(let e of s.attach)r(Uint8Array.from(atob(e.b64),e=>e.charCodeAt(0)),e.name,e.mime);b(`✓ חבילת הקורס ירדה (${s.files} קבצים, ${s.videos} הקלטות). ב־NotebookLM: מחברת חדשה ← העלה את החבילה${s.attach.length?` ואת המצגות שירדו`:``} ← Studio (Video Overview, Audio Overview, כרטיסיות ובוחן).`),I(`pack`);return}let l=`${(o===`site`?G:o===`plan`?W:H)(C.title,s.attach.length)}${v.ai_hebrew_rtl?`\n\n${n}`:``}`,u=[{name:c,mime:`text/markdown`,b64:i(new TextEncoder().encode(s.md).buffer)},...s.attach];if(await e(l,v.ai_provider,u,e=>b(e?`✓ החבילה צורפה בצ'אט. עבור ללשונית של ה־AI ולחץ שלח${o===`site`?` — האתר ייבנה שם`:``}.`:`לא הצלחתי לצרף אוטומטית — הקבצים ירדו. גרור אותם לחלון הצ'אט ושלח.`,!e)))I(o),b(`✓ פתחתי את ${v.ai_provider===`claude`?`Claude`:`ChatGPT`} ומצרף את חבילת הקורס${s.attach.length?` ועוד ${s.attach.length} קבצים`:``}…`);else{r(s.md,c,`text/markdown;charset=utf-8`);let e=await t(l,v.ai_provider);b(e.ok?`✓ החבילה ירדה וההוראה הועתקה. העלה את החבילה לצ'אט ושלח.`:e.msg,!e.ok),e.ok&&I(o)}}finally{N(!1)}}}_(`build`).addEventListener(`click`,()=>void K(!0)),_(`summarize`).addEventListener(`click`,()=>void K(!0,`summary`)),_(`plan`).addEventListener(`click`,()=>void K(!0,`plan`)),_(`pack`).addEventListener(`click`,()=>void K(!1)),_(`dl`).addEventListener(`click`,async()=>{if(!M){N(!0);try{await P()}finally{N(!1)}}}),_(`all`).addEventListener(`click`,()=>w.forEach(e=>e.box&&(e.box.checked=!0))),_(`none`).addEventListener(`click`,()=>w.forEach(e=>e.box&&(e.box.checked=!1))),!C||!o(C.url)?y(`לא נמצאו נתוני קורס. פתח דף קורס במודל ולחץ שם על "🎓 אתר לימוד לכל הקורס".`,!0):(await D(C),O());