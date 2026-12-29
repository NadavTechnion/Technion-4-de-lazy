function e(e){return/^moodle\d*\.technion\.ac\.il$/.test(e)?`moodle`:e.endsWith(`panopto.eu`)?`panopto`:/^grades(\.cs)?\.technion\.ac\.il$/.test(e)?`grades`:e===`portalex.technion.ac.il`||e.startsWith(`students.`)?`sap`:e.startsWith(`webwork`)?`webwork`:e.endsWith(`.cs.technion.ac.il`)||e===`cs.technion.ac.il`?`cs`:`other`}(async function(){let t=`tsk-site-meta`,n=e(location.hostname),r=new Set([`moodle24.technion.ac.il`,`moodle25.technion.ac.il`,`moodle26.technion.ac.il`,`moodle2222.technion.ac.il`,`moodle2223.technion.ac.il`,`moodle2324.technion.ac.il`]).has(location.hostname),i=/^\/login\//.test(location.pathname)||/^\/mod\/quiz\/(attempt|summary|review|startattempt)\.php/.test(location.pathname)||location.pathname===`/mod/assign/view.php`&&/^(editsubmission|submit|savesubmission)$/.test(new URLSearchParams(location.search).get(`action`)??``);function a(e){if(r){e&&!i?document.documentElement.setAttribute(`tsk-mt`,``):document.documentElement.removeAttribute(`tsk-mt`);return}let n=document.getElementById(t);if(e&&!n){let e=document.createElement(`style`);e.id=t,e.textContent=`
@scope (html) to (#tsk-ai-root, #tfdl-control-root, #tfdl-study-root, .tsk-slides-btn, .tsk-course-btn) {
:scope {
	--tskm-accent: #0a5ad4;          /* 6.2:1 on white */
	--tskm-accent-dark: #6aa8ff;     /* 7.4:1 on #18191a */
	--tskm-radius: 10px;
}
:scope { font-family: "Segoe UI", system-ui, -apple-system, "Noto Sans Hebrew", Arial, sans-serif; }

/* links: accent colour only; underline/weight stay the site's */
:where(a):not(.btn):not(.button):not([class*="btn-"]):not(.nav-link):not(.dropdown-item) { color: var(--tskm-accent); }
@media (prefers-color-scheme: dark) {
	:where(a):not(.btn):not(.button):not([class*="btn-"]):not(.nav-link):not(.dropdown-item) { color: var(--tskm-accent-dark); }
}
html.theme-dark :where(a):not(.btn):not(.button):not([class*="btn-"]):not(.nav-link):not(.dropdown-item) { color: var(--tskm-accent-dark); }

/* rounded corners only (no size changes). Purely cosmetic, so !important is safe here. */
:where(button, .btn, input[type="submit"], input[type="button"], .sapMBtn) { border-radius: var(--tskm-radius) !important; }
:where(input, select, textarea, .form-control, .sapMInputBaseInner) { border-radius: 8px !important; }

/* primary buttons: accent background, white text (6.2:1) */
:where(.btn-primary, input[type="submit"], .sapMBtnEmphasized) {
	background-color: var(--tskm-accent) !important;
	border-color: var(--tskm-accent) !important;
	color: #fff !important;
}

/* cards: soft rounded surfaces */
:where(
	.card, .block, .generalbox, .activity-item, .course-content .section,
	.panel, .well, .modal-content, .forumpost, .detail-pair, .sapMPanel
) {
	border-radius: var(--tskm-radius) !important;
	box-shadow: 0 1px 3px rgb(0 0 0 / 10%) !important;
}

/* always-visible keyboard focus */
:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
	outline: 3px solid var(--tskm-accent) !important;
	outline-offset: 2px !important;
}
@media (prefers-color-scheme: dark) {
	:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible { outline-color: var(--tskm-accent-dark) !important; }
}
}
`,(document.head??document.documentElement).appendChild(e)}else!e&&n&&n.remove()}function o(e){r&&(e===`top`&&!i?document.documentElement.setAttribute(`tsk-mt-index`,`top`):document.documentElement.removeAttribute(`tsk-mt-index`))}let s=await chrome.storage.local.get({sites_meta:!1,sites_meta_off:[],moodle_index_pos:`side`}),c=()=>s.sites_meta&&!s.sites_meta_off.includes(n);a(c()),o(s.moodle_index_pos),chrome.storage.onChanged.addListener((e,t)=>{t===`local`&&e.moodle_index_pos&&o(e.moodle_index_pos.newValue??`side`),t===`local`&&(e.sites_meta||e.sites_meta_off)&&(s={...s,sites_meta:e.sites_meta?e.sites_meta.newValue:s.sites_meta,sites_meta_off:e.sites_meta_off?e.sites_meta_off.newValue??[]:s.sites_meta_off},a(c()))})})();