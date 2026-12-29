(async function(){if(window.top!==window.self||document.getElementById(`tsk-ai-root`))return;let e=6e4,t={claude:{name:`Claude`,url:e=>e?`https://claude.ai/new?q=${encodeURIComponent(e)}`:`https://claude.ai/new`},chatgpt:{name:`ChatGPT`,url:e=>e?`https://chatgpt.com/?q=${encodeURIComponent(e)}`:`https://chatgpt.com/`},gemini:{name:`Gemini`,url:()=>`https://gemini.google.com/app`},perplexity:{name:`Perplexity`,url:e=>e?`https://www.perplexity.ai/search?q=${encodeURIComponent(e)}`:`https://www.perplexity.ai/`},copy:{name:`העתקה בלבד`,url:null}},n=[[``,`בלי הוראה – רק תוכן הדף`],[`סכם לי את הדף הזה ותן רשימה של כל מה שאני צריך לעשות (דדליינים, הגשות, בחנים).`,`סיכום + משימות`],[`עזור לי לפתור את התרגיל הזה צעד אחר צעד. תסביר את הדרך, אל תיתן רק תשובה סופית.`,`עזרה בתרגיל`],[`הסבר לי את החומר בפשטות, כאילו אני רואה אותו בפעם הראשונה, ואז תן 3 שאלות תרגול.`,`הסבר + תרגול`],[`רשום כטבלה את כל הדדליינים, המבחנים ותאריכי ההגשה שמופיעים בדף.`,`שליפת דדליינים`],[`Translate this page to English and keep the structure.`,`תרגום לאנגלית`],[`בנה מהתוכן הזה אתר לימוד אינטראקטיבי בקובץ HTML אחד (עברית, RTL): נושאים, נוסחאות עם KaTeX, דוגמאות פתורות ובוחן קצר בסוף.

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
<\/script>`,`בניית אתר לימוד`],[`צור מהתוכן הזה 20 כרטיסיות לחזרה מרווחת ובוחן של 10 שאלות עם פתרונות.`,`כרטיסיות ובוחן`],[`כתוב תסריט לסרטון הסבר של 2–3 דקות על התוכן הזה: סצנות, מה רואים בכל סצנה וטקסט קריינות.`,`תסריט לסרטון`]],r=await chrome.storage.local.get({ai_helper:!0,ai_provider:`claude`,ai_redact_ids:!0,ai_preset:``,ai_hebrew_rtl:!0}),i=`כללי עברית מימין לשמאל (חובה בכל מסמך, אתר או קובץ שתיצור):
- HTML: <html dir="rtl" lang="he"> ו־text-align:right. עטוף כל מונח באנגלית, קוד, מספר או נוסחה בתוך טקסט עברי ב־<bdi> (או unicode-bidi:isolate). בלוקי קוד ונוסחאות מוצגות: direction:ltr.
- Markdown: בראש הקובץ frontmatter עם cssclasses: [hebrew-rtl]. כל שורת טקסט, כותרת או רשימה שמתחילה באנגלית, במספר, ב־\`קוד\` או ב־**מודגש** — פתח בתו RLM (U+200F). בלי RLM בתוך בלוקי קוד וב־frontmatter.
- טבלאות: העמודה הראשונה בצד ימין.
- Word / Google Docs: כיוון פסקה מימין לשמאל.`,a=e=>r.ai_hebrew_rtl&&/[\u0590-\u05FF]/.test(e);if(!r.ai_helper)return;r.ai_provider in t||(r.ai_provider=`claude`);let o=new Set([`SCRIPT`,`STYLE`,`NOSCRIPT`,`SVG`,`CANVAS`,`TEMPLATE`,`HEAD`,`META`,`LINK`]),s=/^(P|DIV|SECTION|ARTICLE|LI|UL|OL|TR|DL|DT|DD|BLOCKQUOTE|FORM|FIELDSET|HEADER|FOOTER|NAV|MAIN|ASIDE)$/,c=e=>e?e.innerText??e.textContent??``:``,l=e=>(e||``).replace(/[ \t\u00a0]+/g,` `).trim();function u(e){if(e.id===`tsk-ai-root`||e.hidden||e.getAttribute(`aria-hidden`)===`true`)return!0;let t=e.ownerDocument.defaultView;if(!t||!e.isConnected)return!1;let n=t.getComputedStyle(e);return n.display===`none`||n.visibility===`hidden`}function d(e){let t=[...e.rows].map(e=>[...e.cells].map(e=>l(c(e)).replace(/\|/g,`\\|`).replace(/\n+/g,` `)));if(!t.length)return``;let n=Math.max(...t.map(e=>e.length));t.forEach(e=>{for(;e.length<n;)e.push(``)});let r=e=>`| ${e.join(` | `)} |`;return`\n${[r(t[0]),r(t[0].map(()=>`---`)),...t.slice(1).map(r)].join(`
`)}\n`}function f(e){let t=``;if(e.id)try{t=c(e.ownerDocument.querySelector(`label[for="${CSS.escape(e.id)}"]`))}catch{}if(t=l(t||e.getAttribute(`aria-label`)||e.placeholder||e.name||`field`),e instanceof HTMLSelectElement){let n=[...e.options].map(e=>e.selected?`**${l(e.text)}**`:l(e.text));return`[select: ${t} → ${n.join(` / `)}]`}let n=e.type;return n===`radio`||n===`checkbox`?e.checked?`[x] `:`[ ] `:[`hidden`,`submit`,`button`,`password`,`file`,`image`,`reset`].includes(n)?``:`[input: ${t} = "${e.value||``}"]`}function p(e,t){if(e.nodeType===Node.TEXT_NODE){t.push(e.textContent??``);return}if(e.nodeType!==Node.ELEMENT_NODE&&e.nodeType!==Node.DOCUMENT_FRAGMENT_NODE)return;if(e.nodeType===Node.DOCUMENT_FRAGMENT_NODE){e.childNodes.forEach(e=>p(e,t));return}let n=e,r=n.tagName;if(r===`SCRIPT`&&/^math\/tex/.test(n.getAttribute(`type`)??``)){t.push(` $${n.textContent??``}$ `);return}if(o.has(r)||u(n))return;if(/^H[1-6]$/.test(r)){t.push(`\n\n${`#`.repeat(+r[1])} ${l(c(n))}\n`);return}if(r===`TABLE`)return void t.push(d(n));if(r===`INPUT`||r===`SELECT`||r===`TEXTAREA`)return void t.push(f(n));if(r===`IMG`){let e=n.alt?.trim();e&&t.push(`[image: ${e}]`);return}if(r===`BR`)return void t.push(`
`);if(r===`PRE`)return void t.push(`\n\`\`\`\n${c(n)}\n\`\`\`\n`);if(r===`MATH`){let e=n.getAttribute(`alttext`)||n.querySelector(`annotation`)?.textContent;if(e)return void t.push(` $${e}$ `)}if(r===`IFRAME`){try{let e=n.contentDocument;e?.body&&(t.push(`
[embedded frame]
`),p(e.body,t),t.push(`
[/embedded frame]
`))}catch{}return}if(r===`A`){let e=n.href,r=l(c(n));if(e&&!e.startsWith(`javascript:`)&&r)return void t.push(`[${r}](${e})`)}let i=s.test(r);i&&t.push(`
`),r===`LI`&&t.push(`- `),n.childNodes.forEach(e=>p(e,t)),i&&t.push(`
`)}let m=()=>document.querySelector(`#region-main, #page-content main, main, [role='main'], #problemMainForm, .course-content, #content, #main`)||document.body;function h(e){let t=window.getSelection(),n=[],i=m();if(e&&t&&!t.isCollapsed&&t.toString().trim().length>20)for(let e=0;e<t.rangeCount;e++)p(t.getRangeAt(e).cloneContents(),n);else p(i,n);let a=n.join(``).replace(/[ \t]+\n/g,`
`).replace(/\n{3,}/g,`

`).trim();return r.ai_redact_ids&&(a=a.replace(/(?<!\d)\d{9}(?!\d)/g,`[ID]`)),a}function g(t,n){let r=h(n),o=``;r.length>e&&(r=r.slice(0,e),o=`

[…page truncated…]`);let s=location.hostname.replace(`.technion.ac.il`,``);return`${t?`${t.trim()}${a(t)?`\n\n${i}`:``}\n\n`:``}Below is content from a Technion website (${s}). Links are kept as [text](url).\n**Page:** ${document.title}\n**URL:** ${location.href}\n\n---\n${r}${o}`}async function _(e){try{return await navigator.clipboard.writeText(e),!0}catch{let t=document.createElement(`textarea`);t.value=e,t.style.cssText=`position:fixed;top:-9999px;opacity:0`,document.body.appendChild(t),t.select();let n=!1;try{n=document.execCommand(`copy`)}catch{}return t.remove(),n}}let v=document.createElement(`div`);v.id=`tsk-ai-root`;let y=v.attachShadow({mode:`open`});y.innerHTML=`
<style>
:host{all:initial;--a:#0866ff;--ah:#0059e6;--s:#fff;--s2:#f0f2f5;--p:#e4e6eb;--t:#050505;--m:#65676b;--d:#e4e6eb;--soft:#ebf5ff;--at:#0a5ad4;--sh:0 12px 28px rgb(0 0 0/20%),0 2px 4px rgb(0 0 0/10%)}
@media (prefers-color-scheme:dark){:host{--a:#1f6feb;--ah:#1a5fcc;--s:#242526;--s2:#3a3b3c;--p:#4e4f50;--t:#e4e6eb;--m:#b0b3b8;--d:#3e4042;--soft:#263951;--at:#6aa8ff;--sh:0 12px 28px rgb(0 0 0/50%),0 2px 4px rgb(0 0 0/30%)}}
*{box-sizing:border-box;font-family:"Segoe UI Historic","Segoe UI",system-ui,-apple-system,Helvetica,Arial,sans-serif}
.wrap{position:fixed;bottom:16px;left:16px;z-index:2147483646;direction:rtl}
.main{display:flex;align-items:center;gap:2px;border-radius:999px;overflow:hidden;background:var(--a);box-shadow:var(--sh);padding:2px}
.main button{border:0;background:transparent;color:#fff;font-weight:600;font-size:15px;cursor:pointer;padding:8px 14px;border-radius:999px;transition:background .1s}
.main button:hover{background:rgb(255 255 255/16%)}
.main button:focus-visible{outline:3px solid #fff;outline-offset:-4px}
:focus-visible{outline:3px solid var(--a);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
.main .side{padding:8px 10px;font-size:12px}
.main.ok{background:#15803d}.main.err{background:#c4122f}
.panel{display:none;position:absolute;bottom:52px;left:0;width:320px;background:var(--s);color:var(--t);border-radius:8px;box-shadow:var(--sh);padding:12px;font-size:14px}
.panel.open{display:block}
.row{margin-bottom:12px}
.lbl{font-weight:700;margin-bottom:6px;display:block;font-size:15px}
.ais{display:flex;flex-wrap:wrap;gap:6px}
.ais button{border:0;background:var(--p);border-radius:999px;padding:6px 12px;cursor:pointer;font-size:13px;font-weight:600;color:var(--t)}
.ais button:hover{filter:brightness(.96)}
.ais button.sel{background:var(--soft);color:var(--at)}
select,textarea{width:100%;font-size:14px;border:1px solid var(--d);border-radius:6px;padding:8px;background:var(--s);color:var(--t)}
select:focus,textarea:focus{outline:none;border-color:var(--a);box-shadow:0 0 0 2px color-mix(in srgb,var(--a) 25%,transparent)}
textarea{height:64px;resize:vertical}
label.chk{display:flex;gap:8px;align-items:center;margin:6px 0;cursor:pointer}
input[type=checkbox]{accent-color:var(--a);width:16px;height:16px}
.go{width:100%;padding:9px;border:0;border-radius:6px;color:#fff;font-size:15px;font-weight:600;cursor:pointer;background:var(--a)}
.go:hover{background:var(--ah)}
.share{width:100%;margin-top:8px;padding:9px;border-radius:6px;border:0;background:var(--p);color:var(--t);font-size:15px;font-weight:600;cursor:pointer}
.share:hover{filter:brightness(.96)}
.hint{color:var(--m);font-size:12px;margin-top:10px}
</style>
<div class="wrap">
 <div class="panel" id="panel" role="group" aria-label="אפשרויות שליחה ל־AI">
  <div class="row"><span class="lbl" id="ais_lbl">לשלוח אל</span><div class="ais" id="ais" role="group" aria-labelledby="ais_lbl"></div></div>
  <div class="row"><span class="lbl">הוראה מהירה</span><select id="preset" aria-label="הוראה מהירה"></select></div>
  <div class="row"><textarea id="custom" aria-label="שאלה משלך" placeholder="…או כתוב שאלה משלך (לא חובה)"></textarea></div>
  <div class="row">
   <label class="chk"><input type="checkbox" id="selOnly" checked> רק הטקסט המסומן (אם יש)</label>
   <label class="chk"><input type="checkbox" id="redact"> הסתרת מספרי זהות (9 ספרות)</label>
  </div>
  <button class="go" id="go">שלח</button>
  <button class="share" id="share">🤖 תן ל־Claude לשלוט בלשונית הזו</button>
  <div class="hint">קיצור מקלדת: Alt+A · אפשר לכבות את הכפתור בהגדרות התוסף</div>
 </div>
 <div class="main" id="main"><button id="send"></button><button class="side" id="caret" title="אפשרויות" aria-label="אפשרויות" aria-expanded="false" aria-controls="panel">▾</button><button class="side" id="hide" title="הסתר עד רענון" aria-label="הסתר עד רענון">✕</button></div>
</div>`;let b=e=>y.getElementById(e),x=b(`panel`),S=b(`send`),C=b(`main`),w=b(`preset`),T=b(`custom`),E=b(`selOnly`),D=b(`redact`);for(let[e,t]of n)w.add(new Option(t,e));w.value=r.ai_preset,D.checked=r.ai_redact_ids;let O=!1;function k(){let e=t[r.ai_provider];O||(S.textContent=r.ai_provider===`copy`?`📋 העתק לבינה`:`✨ שאל את ${e.name}`),y.querySelectorAll(`.ais button`).forEach(e=>{let t=e.dataset.k===r.ai_provider;e.classList.toggle(`sel`,t),e.setAttribute(`aria-pressed`,String(t))})}Object.keys(t).forEach(e=>{let n=document.createElement(`button`);n.textContent=t[e].name,n.dataset.k=e,n.addEventListener(`click`,()=>{r.ai_provider=e,chrome.storage.local.set({ai_provider:e}),k()}),b(`ais`).appendChild(n)});let A=b(`caret`),j=e=>{x.classList.toggle(`open`,e),A.setAttribute(`aria-expanded`,String(e))};A.addEventListener(`click`,()=>j(!x.classList.contains(`open`))),y.addEventListener(`keydown`,e=>{e.key===`Escape`&&x.classList.contains(`open`)&&(j(!1),A.focus())}),b(`share`).addEventListener(`click`,async()=>{j(!1);let e=await chrome.runtime.sendMessage({type:`tfdl_share`});e?.ok?M(`🤖 הלשונית שותפה עם Claude`):M(`⚠️ ${e?.error??`השיתוף נכשל`}`,!1)}),b(`hide`).addEventListener(`click`,()=>v.remove()),w.addEventListener(`change`,()=>{r.ai_preset=w.value,chrome.storage.local.set({ai_preset:w.value})}),D.addEventListener(`change`,()=>{r.ai_redact_ids=D.checked,chrome.storage.local.set({ai_redact_ids:D.checked})}),v.addEventListener(`mousedown`,e=>{let t=e.composedPath()[0].tagName;[`TEXTAREA`,`SELECT`,`OPTION`,`INPUT`].includes(t)||e.preventDefault()});function M(e,t=!0){O=!0,S.textContent=e,C.classList.add(t?`ok`:`err`),setTimeout(()=>{O=!1,C.classList.remove(`ok`,`err`),k()},1800)}function N(e){let t=new TextEncoder().encode(e),n=``;for(let e=0;e<t.length;e+=32768)n+=String.fromCharCode(...t.subarray(e,e+32768));return btoa(n)}let P=e=>`${String(Math.floor(e/60)).padStart(2,`0`)}:${String(Math.floor(e%60)).padStart(2,`0`)}`;function F(e,t,n){let r=atob(t),i=new Uint8Array(r.length);for(let e=0;e<r.length;e++)i[e]=r.charCodeAt(e);let a=URL.createObjectURL(new Blob([i],{type:n})),o=document.createElement(`a`);o.href=a,o.download=e,document.body.appendChild(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(a),1e4)}async function I(){let e=Array.from(document.querySelectorAll(`video`)).filter(e=>e.videoWidth>0&&e.readyState>=2).sort((e,t)=>t.clientWidth*t.clientHeight-e.clientWidth*e.clientHeight).slice(0,2),t=[],n=0;for(let[r,i]of e.entries())try{let e=Math.min(1,1600/i.videoWidth),a=document.createElement(`canvas`);a.width=Math.round(i.videoWidth*e),a.height=Math.round(i.videoHeight*e);let o=a.getContext(`2d`);o.drawImage(i,0,0,a.width,a.height);let s=a.toDataURL(`image/jpeg`,.85).split(`,`)[1];try{let e=o.getImageData(0,0,a.width,a.height).data,t=0;for(let n=0;n<e.length;n+=3988)t=Math.max(t,e[n],e[n+1],e[n+2]);if(t<10)continue}catch{}n||=i.currentTime,t.push({name:`frame-${P(i.currentTime).replace(`:`,`-`)}${r?`-2`:``}.jpg`,mime:`image/jpeg`,b64:s})}catch{}if(t.length)return{frames:t,time:n};try{let t=await chrome.runtime.sendMessage({type:`tfdl_capture_visible`}),n=e[0]?.currentTime??0;if(t?.b64)return{frames:[{name:`screen-${P(n).replace(`:`,`-`)}.jpg`,mime:`image/jpeg`,b64:t.b64}],time:n}}catch{}return null}async function L(){let e=T.value.trim()||r.ai_preset,n=g(e,E.checked),o=t[r.ai_provider];j(!1);let s=!!o.url&&r.ai_provider!==`gemini`&&n.length<=6e3;if(Array.from(document.querySelectorAll(`video`)).some(e=>e.videoWidth>0)){let e=await I();if(e&&(r.ai_provider===`claude`||r.ai_provider===`chatgpt`)){let t=`${n}\n\n[מצורפת תמונה של מה שרואים בסרטון ברגע ${P(e.time)}.]`;await _(t),await chrome.runtime.sendMessage({type:`tfdl_ai_files`,provider:r.ai_provider,prompt:t,files:e.frames}),M(`✅ נפתח ב־${o.name} עם תמונה מהסרטון`);return}if(e){for(let t of e.frames)F(t.name,t.b64,t.mime);let t=await _(n);if(o.url){let e=window.open(o.url(s?n:``),`_blank`);e&&(e.opener=null)}M(o.url?`✅ נפתח ב־${o.name} — תמונה מהסרטון נשמרה בהורדות, גררו אותה לצ'אט`:`✅ ${t?`הועתק`:`לא הועתק`} — תמונה נשמרה בהורדות`);return}}if(!s&&(r.ai_provider===`claude`||r.ai_provider===`chatgpt`)){let t=location.hostname.replace(`.technion.ac.il`,``),n=`${e.trim()?`${e.trim()}${a(e)?`\n\n${i}`:``}\n\n`:``}תוכן הדף "${document.title}" מצורף כקובץ טקסט — בססו את התשובה עליו.`,s=`Content from a Technion website (${t}). Links are [text](url).\nPage: ${document.title}\nURL: ${location.href}\n\n---\n${h(E.checked)}`;await _(n);let c=`${(document.title||`דף`).replace(/[\\/:*?"<>|]+/g,` `).trim().slice(0,80)||`דף`}.txt`;await chrome.runtime.sendMessage({type:`tfdl_ai_files`,provider:r.ai_provider,prompt:n,files:[{name:c,mime:`text/plain;charset=utf-8`,b64:N(s)}]}),M(`✅ נפתח ב־${o.name} עם תוכן הדף כקובץ`);return}let c=await _(n);if(!o.url){M(c?`✅ הועתק (${Math.round(n.length/1e3)}k תווים)`:`⚠️ ההעתקה נכשלה`,c);return}if(!s&&!c){M(`⚠️ ההעתקה נכשלה – נסה שוב`,!1);return}let l=window.open(o.url(s?n:``),`_blank`);if(l)l.opener=null;else if(!s){M(`✅ הועתק! פתח את האתר והדבק`);return}M(s?`✅ נפתח ב־${o.name}`:`✅ הועתק! הדבק (Ctrl+V) ב־${o.name}`)}S.addEventListener(`click`,()=>void L()),b(`go`).addEventListener(`click`,()=>void L()),document.addEventListener(`keydown`,e=>{e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.code===`KeyA`&&(e.preventDefault(),L())},!0),chrome.storage.onChanged.addListener((e,n)=>{if(n===`local`&&(e.ai_helper&&e.ai_helper.newValue===!1&&v.remove(),e.ai_provider)){let n=e.ai_provider.newValue;r.ai_provider=n in t?n:`claude`,k()}}),k(),(document.body??document.documentElement).appendChild(v)})();