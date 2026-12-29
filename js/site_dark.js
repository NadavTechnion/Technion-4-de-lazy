(async function(){if(/^moodle\d*\.technion\.ac\.il$/.test(location.hostname))return;let e=`tsk-site-dark`,{sites_dark:t}=await chrome.storage.local.get({sites_dark:`off`}),n=window.matchMedia(`(prefers-color-scheme: dark)`);function r(t){let r=t===`on`||t===`auto`&&n.matches,i=document.getElementById(e);if(r&&!i){let t=document.createElement(`style`);t.id=e,t.textContent=`
html { filter: invert(0.9) hue-rotate(180deg) !important; background: #fff !important; }
img, video, picture, canvas, iframe, embed, object, svg image,
[style*="background-image"], #tsk-ai-root {
	filter: invert(1) hue-rotate(180deg) !important;
}
`,(document.head??document.documentElement).appendChild(t)}else!r&&i&&i.remove()}let i=t;r(i),n.addEventListener(`change`,()=>r(i)),chrome.storage.onChanged.addListener((e,t)=>{t===`local`&&e.sites_dark&&(i=e.sites_dark.newValue,r(i))})})();