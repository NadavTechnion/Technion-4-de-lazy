"""Self-update of a "Load unpacked" copy (src/js/self_update.ts) and its Mac installer (scripts/auto-update-mac.sh).

The browser part changes the version in a temporary copy of dist/ and checks that the extension reloads into it, but not
while one of its pages is open. The installer part runs the real script against a local git repository, with stand-ins for
macOS's own commands. Nothing reaches the network.
Run:  CHROME=<Chrome for Testing / Chromium> python3 tests/e2e_self_update.py
"""
import asyncio, json, os, re, shutil, subprocess, sys, tempfile
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.environ.get("DIST", os.path.join(HERE, "..", "dist"))
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
R = {}


def ok(name, cond, info=None):
    R[name] = {"pass": bool(cond), **({"info": info} if info is not None else {})}


def set_version(folder, version):
    path = os.path.join(folder, "manifest.json")
    manifest = json.load(open(path, encoding="utf-8"))
    manifest["version"] = version
    json.dump(manifest, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent="\t")


async def browser():
    ext = os.path.join(tempfile.mkdtemp(prefix="ext-upd-"), "ext")
    shutil.copytree(DIST, ext)
    profile = tempfile.mkdtemp(prefix="prof-upd-")
    os.makedirs(os.path.join(profile, "Default"))
    json.dump({"extensions": {"ui": {"developer_mode": True}}}, open(os.path.join(profile, "Default", "Preferences"), "w"))
    async with async_playwright() as p:
        ctx = await p.chromium.launch_persistent_context(
            profile, executable_path=CHROME, headless=True,
            args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}", "--headless=new",
                  "--host-resolver-rules=MAP * ~NOTFOUND"])
        sw = ctx.service_workers[0] if ctx.service_workers else await ctx.wait_for_event("serviceworker", timeout=15000)
        base = sw.url.rsplit("/js/", 1)[0]
        await asyncio.sleep(1.5)
        ok("A_checks_are_scheduled", await sw.evaluate("chrome.alarms.get('tfdl_self_update').then(a => a?.periodInMinutes)") == 10)
        for page in ctx.pages[1:]:
            await page.close()
        before = await sw.evaluate("chrome.runtime.getManifest().version")
        await sw.evaluate("chrome.storage.local.set({keep: 'me'})")

        ring = "chrome.alarms.create('tfdl_self_update', {when: Date.now() + 50})"
        set_version(ext, "99.0.1")
        options = await ctx.new_page()
        await options.goto(f"{base}/html/options.html")
        for _ in range(3):
            await sw.evaluate(ring)
            await asyncio.sleep(1.5)
        ok("B_waits_while_an_extension_page_is_open",
           not options.is_closed() and await options.evaluate("chrome.runtime.getManifest().version") == before)
        await options.close()
        await sw.evaluate(ring)
        await asyncio.sleep(4)
        about = await ctx.new_page()
        await about.goto(f"{base}/html/p_about.html")
        after = await about.evaluate("chrome.runtime.getManifest().version")
        kept = await about.evaluate("chrome.storage.local.get('keep').then(x => x.keep)")
        ok("C_reloads_into_the_new_version_and_keeps_its_data", after == "99.0.1" and kept == "me", [before, after, kept])
        ok("D_shows_what_changed", any("release_notes" in p.url for p in ctx.pages), [p.url for p in ctx.pages])
        await ctx.close()


def installer():
    root = tempfile.mkdtemp(prefix="mac-")
    home, bin_, repo = (os.path.join(root, d) for d in ("My Home", "bin", "repo"))
    for d in (home, bin_, repo):
        os.makedirs(d)
    fakes = {"uname": "echo Darwin", "launchctl": f'echo "$@" >> "{root}/launchctl.log"', "open": "true"}
    for name, body in fakes.items():
        open(os.path.join(bin_, name), "w").write(f"#!/bin/bash\n{body}\n")
        os.chmod(os.path.join(bin_, name), 0o755)
    env = {**os.environ, "HOME": home, "PATH": f"{bin_}:{os.environ['PATH']}", "TFDL_REPO": f"file://{repo}",
           "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}

    def sh(cmd, cwd=repo, stdin=""):
        return subprocess.run(cmd, cwd=cwd, env=env, input=stdin, text=True, capture_output=True, shell=isinstance(cmd, str))

    def publish(version):
        json.dump({"name": "Technion 4 de lazy :)", "version": version}, open(os.path.join(repo, "manifest.json"), "w"))
        r = sh(f"git add -A && git commit -qm {version}")
        assert r.returncode == 0, r.stderr

    version = lambda folder: json.load(open(os.path.join(folder, "manifest.json")))["version"]
    script = ["bash", os.path.join(HERE, "..", "scripts", "auto-update-mac.sh")]
    updater = os.path.join(home, "Library", "Application Support", "technion-4-de-lazy", "update.sh")
    plist = os.path.join(home, "Library", "LaunchAgents", "com.technion-4-de-lazy.update.plist")
    sh("git init -q -b release")
    publish("1.0.0")

    new = os.path.join(home, "technion-4-de-lazy")
    r = sh(script, root, "\n")
    ok("E_new_folder", r.returncode == 0 and version(new) == "1.0.0" and "Load unpacked" in r.stdout, r.stdout[-300:] + r.stderr)
    parsed = __import__("plistlib").load(open(plist, "rb"))
    ok("F_job_installed", parsed["ProgramArguments"] == ["/bin/bash", updater] and parsed["StartInterval"] == 3600
       and "bootstrap" in open(f"{root}/launchctl.log").read())
    publish("1.0.1")
    first, second = sh(["bash", updater], "/"), sh(["bash", updater], "/")
    ok("G_job_updates_and_is_quiet_otherwise", version(new) == "1.0.1" and "1.0.1" in first.stdout and second.stdout == "",
       [first.stdout, first.stderr, second.stdout])

    old = os.path.join(home, "my apps", "ext 1.15.0")  # an existing copy, unzipped by hand
    os.makedirs(old)
    json.dump({"name": "Technion 4 de lazy :)", "version": "0.9"}, open(os.path.join(old, "manifest.json"), "w"))
    r = sh(script, root, old.replace(" ", "\\ ") + " \n")
    publish("1.0.2")
    sh(["bash", updater], "/")
    ok("H_existing_folder_is_kept_in_place", r.returncode == 0 and version(old) == "1.0.2" and "↻" in r.stdout, r.stdout[-200:] + r.stderr)

    downloads = os.path.join(home, "Downloads", "ext")
    shutil.copytree(old, downloads, ignore=shutil.ignore_patterns(".git"))
    r = sh(script, root, downloads.replace(" ", "\\ ") + "\n")
    ok("I_protected_folder_is_replaced_by_a_new_one", r.returncode == 0 and not os.path.exists(os.path.join(downloads, ".git"))
       and version(new) == "1.0.2" and "Load unpacked" in r.stdout, r.stdout[-300:] + r.stderr)
    other = os.path.join(home, "thesis")
    os.makedirs(other)
    r = sh(script, root, other + "\n")
    r2 = sh(script, root, other.replace(" ", "\\ ") + "\n")
    ok("J_refuses_other_folders", r.returncode != 0 and r2.returncode != 0 and os.listdir(other) == [], r2.stderr)
    r = sh([*script, "uninstall"], root)
    ok("K_uninstall", r.returncode == 0 and not os.path.exists(plist) and not os.path.exists(updater) and os.path.exists(new))


installer()
asyncio.run(browser())
print(json.dumps(R, ensure_ascii=False, indent=1))
bad = [k for k, v in R.items() if not v["pass"]]
print("FAILED:" if bad else "ALL PASS", ", ".join(bad))
sys.exit(bool(bad))
