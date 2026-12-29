(async function(){async function e(e,t){e.setAttribute(`data-course`,t);let n=e.querySelectorAll(`.TP_expand`),r=e.querySelectorAll(`iframe`);for(let e=0;e<n.length;e++)n[e].addEventListener(`click`,()=>{n[e].getAttribute(`data-expanded`)===`false`?(r[e].style.height=`600px`,n[e].setAttribute(`data-expanded`,`true`)):(r[e].style.height=``,n[e].setAttribute(`data-expanded`,`false`))});let i=e.querySelector(`#TP_infobox > div`),a=e.querySelector(`input[type='checkbox']`),o=e=>{a.checked=e,e?(i.style.display=`block`,r[0].src=`https://cheesefork.cf/course-widget-histograms.html?course=${t}`,r[1].src=`https://cheesefork.cf/course-widget-comments.html?course=${t}`):(i.style.display=`none`,r[0].src=``,r[1].src=``)};a.addEventListener(`change`,async()=>{o(a.checked),await chrome.storage.local.set({sap_hist:a.checked})}),o((await chrome.storage.local.get({sap_hist:!1})).sap_hist)}async function t(){let t=document.querySelector(`.sapUxAPObjectPageSectionContainer`);if(!t)return;let n=(document.querySelector(`#__xmlview1--objectPageLayout-anchBar-__xmlview1--objectPageLayout-0-anchor-internalSplitBtn`)??document.querySelector(`#__xmlview1--objectPageLayout-anchBar-__xmlview1--objectPageLayout-0-anchor`))?.getAttribute(`aria-checked`)===`true`,r=/([0-9]+)/.exec((document.querySelectorAll(`.sapMObjectNumberUnit`)?.[1]??document.querySelector(`#__layout0-0header-content-0-0`))?.textContent)?.[0];if(!n||!r)return;let i=t.querySelector(`#TP_bigbox`);if(i&&i.getAttribute(`data-course`)===r)return;let a=new DOMParser().parseFromString(`
<div id="TP_bigbox" data-course="">
<h3 class="card-title">היסטוגרמות וחוות דעת</h3>
<div id="TP_histograms" class="card-body collapse show">
<div id="TP_infobox">
<div style="display: none">
<div class="properties-section">
היסטוגרמות משנים קודמות
<div class="TP_expand" data-expanded="false"><i class="icon-resize-full icon-white"></i></div>
</div>
<iframe src=""></iframe>
<div class="properties-section">
חוות דעת סטודנטים
<div class="TP_expand" data-expanded="false"><i class="icon-resize-full icon-white"></i></div>
</div>
<iframe src=""></iframe>
</div>
<div class="properties-section" style="font-size: 0.8em; text-align: left; font-weight: 400">
<label><input type="checkbox" /> הצג היסטוגרמות וחוות דעת</label>
המידע מובא באדיבות CheeseFork על ידי <span style="unicode-bidi: plaintext">${{name:`Technion 4 de lazy :)`,shortName:`Technion 4 de lazy :)`,author:`Liad Simchony`,authorHe:`ליעד שמחוני`,description:`Everything a Technion student needs: auto-login, deadlines, Panopto downloads, AI study tools and a cleaner Moodle.`,repo:`https://github.com/Isttutter/Technion-4-de-lazy`,geckoId:`technion-4-de-lazy@liadsimchony`,coffee:{url:`https://paypal.me/LiadSimchony`,label:`☕ תמיכה דרך PayPal`},social:{instagram:`https://www.instagram.com/liad_simchony`},charities:[{name:`פורום יהלומי קרב (יהלומים לחיים)`,desc:`סיוע להלומי קרב`,url:`https://secure.cardcom.solutions/EA/EA5/NS2QW48Zk6UFDMrqu5qZA/PaymentSP`},{name:`ארגון נכי צה״ל (ידידי הארגון)`,desc:`תמיכה בנכי צה״ל`,url:`https://yedidim-inz.org.il/donate/`}]}.name}</span>
</div>
</div>
</div>
</div>`,`text/html`).body.firstChild;t.insertBefore(a,t.querySelector(`#__xmlview1--objectPageLayout-0-1`)),await e(a,r);let o=document.createElement(`link`);o.rel=`stylesheet`,o.type=`text/css`,o.href=chrome.runtime.getURL(`../css/sap.css`),document.head.append(o)}new MutationObserver(t).observe(document,{childList:!0,subtree:!0})})();