// Extension page behind the Hebrew captions, embedded invisibly in the Panopto viewer. It only starts the worker that
// runs the speech model and hands it a private channel to the content script, so the model never runs inside
// Panopto's own page.
const PANOPTO = "https://panoptotech.cloud.panopto.eu";

window.addEventListener("message", (e) => {
	if (e.origin !== PANOPTO || e.source !== window.parent || e.data !== "tfdl-asr-connect" || !e.ports[0]) return;
	const worker = new Worker(new URL("hebrew_asr_worker.js", location.href.replace("/html/", "/js/")), {
		type: "module",
	});
	const port = e.ports[0];
	worker.onerror = (err) => port.postMessage({type: "error", message: err.message || "המנוע לא נטען"});
	worker.postMessage(null, [port]);
});
