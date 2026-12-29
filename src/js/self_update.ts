// Automatic updates for a copy loaded with "Load unpacked". Chrome never updates such a copy, but something else can
// refresh its folder (scripts/auto-update-mac.sh does, with git). This notices the new version on disk and reloads the
// extension at a quiet moment. Copies from a web store are left alone: Chrome updates those by itself.
export const SELF_UPDATE_ALARM = "tfdl_self_update";
const EVERY_MINUTES = 10;
const VIEWER = "https://panoptotech.cloud.panopto.eu/Panopto/Pages/Viewer.aspx*";
// Pages that open by themselves and hold nothing the student could lose.
const HARMLESS = /\/html\/(release_notes|welcome|p_about)\.html/;

/** `seen` is the version found on disk at the previous check: a folder that is just being written isn't used yet. */
export function decide(running: string, onDisk: string, seen: string, busy: boolean): "nothing" | "wait" | "reload" {
	if (onDisk === running) return "nothing";
	return onDisk === seen && !busy ? "reload" : "wait";
}

/** Reloading closes the extension's own pages and cuts off a transcription, so wait for both, and for a playing video. */
async function isBusy(): Promise<boolean> {
	const pages = (await chrome.runtime.getContexts?.({contextTypes: ["TAB", "POPUP"]})) ?? [];
	if (pages.some((p) => !HARMLESS.test(p.documentUrl ?? ""))) return true;
	for (const tab of await chrome.tabs.query({url: VIEWER})) {
		const answer = (await chrome.tabs.sendMessage(tab.id!, {type: "tfdl_busy"}).catch(() => null)) as {
			busy?: boolean;
		} | null;
		if (answer?.busy) return true;
	}
	return false;
}

async function check() {
	const response = await fetch(chrome.runtime.getURL("manifest.json"), {cache: "no-store"});
	const onDisk = ((await response.json()) as {version: string}).version;
	const running = chrome.runtime.getManifest().version;
	const {tfdl_update_seen} = (await chrome.storage.session.get({tfdl_update_seen: ""})) as {tfdl_update_seen: string};
	const next = decide(running, onDisk, tfdl_update_seen, onDisk !== running && (await isBusy()));
	if (next === "nothing") return;
	await chrome.storage.session.set({tfdl_update_seen: onDisk});
	if (next === "wait") return;
	await chrome.storage.local.set({tfdl_self_updated: true}); // the release notes then open without taking the focus
	chrome.runtime.reload();
}

export function installSelfUpdate() {
	chrome.alarms.onAlarm.addListener((alarm) => {
		// A failed check (e.g. the folder is mid-write) is simply repeated at the next alarm.
		if (alarm.name === SELF_UPDATE_ALARM) check().catch((e) => console.warn("TFDL: update check failed —", e));
	});
	void (async () => {
		const {installType} = await chrome.management.getSelf();
		if (installType !== "development") return void chrome.alarms.clear(SELF_UPDATE_ALARM);
		if (!(await chrome.alarms.get(SELF_UPDATE_ALARM)))
			await chrome.alarms.create(SELF_UPDATE_ALARM, {delayInMinutes: 1, periodInMinutes: EVERY_MINUTES});
	})();
}
