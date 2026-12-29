(async function(){let e=document.location.pathname.toLowerCase();if(e===`/index.aspx`||e===`/indexeng.aspx`){let t=e===`/index.aspx`?0:1,n={grad_dir:[`left`,`right`],padding:[`1em 0 1em 3em`,`1em 3em 1em 0`],title:[`לחץ להתחלת תהליך השיתוף`,`Click to start the sharing process`],button:[`שיתוף היסטוגרמות עם CheeseFork`,`Share histograms with CheeseFork`],info:[`למידע אודות שיתוף היסטוגרמות`,`For information about sharing histograms`],info_link:[`לחץ כאן`,`press here`]},r=new DOMParser().parseFromString(`
	    <div style="margin-bottom: 1em; border-width: 2px 0; border-image: linear-gradient(to ${n.grad_dir[t]}, rgb(6, 62, 111), transparent) 1; width: max-content;padding: ${n.padding[t]}; border-style: solid;">
	        <a class="tplus_download" id="cf_loader" title="${n.title[t]}">
	        	<i class="far fa-hand-point-${n.grad_dir[t]} fa-fw"></i> ${n.button[t]}
	        </a><br />
	        <small style="margin: 4px;">
	            (${n.info[t]} 
	            <a href="https://cheesefork.cf/share-histograms.html" target="_blank" rel="noopener noreferrer">${n.info_link[t]}</a>.)
	        </small>
	    </div>`,`text/html`).body.firstChild,i=document.getElementById(`contents`),a=i.insertBefore(r,i.firstChild).querySelector(`#cf_loader`);a.addEventListener(`click`,()=>{let e=document.createElement(`script`);e.setAttribute(`charset`,`utf-8`),e.src=chrome.runtime.getURL(`./lib/cheesefork/share-histograms.js`),e.onload=()=>a.remove(),(document.head||document.documentElement).append(e)})}})();