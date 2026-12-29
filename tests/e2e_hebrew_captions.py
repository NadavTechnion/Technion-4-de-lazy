"""Hebrew captions on a Panopto recording, end to end: the panel's button → audio out of the MP4 → the speech engine
inside the extension (Transformers.js + WebAssembly + WebGPU, bundled) → captions over the video, the saved transcript,
and the panel's other tools using it instead of Panopto's English captions.

The model is a tiny stand-in (tests/asr_fixture.py) and the page, video and captions are invented. Nothing reaches the
network, and the test fails if the extension tries to contact any host other than the model's.
Needs: pip install onnx, and ffmpeg.
Run:  CHROME=<Chrome for Testing / Chromium> python3 tests/e2e_hebrew_captions.py
"""
import asyncio, json, os, re, shutil, subprocess, sys, tempfile
from contextlib import asynccontextmanager
from playwright.async_api import async_playwright
from asr_fixture import files

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.environ.get("DIST", os.path.join(HERE, "..", "dist"))
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
PANOPTO = "https://panoptotech.cloud.panopto.eu"
ID = "11111111-2222-3333-4444-555555555555"
SECONDS = 420
HEADED = os.environ.get("HEADED") == "1"
R = {}


def ok(name, cond, info=None):
    R[name] = {"pass": bool(cond), **({"info": info} if info is not None else {})}


VIEWER = """<!doctype html><html lang="en"><meta charset="utf-8"><title>Intro To AI - 236501 - Tutorial 09</title><body style="margin:0">
<div id="player" style="background:#000"><video id="primaryVideo" src="https://video.example/lecture.mp4" crossorigin muted style="width:640px;height:360px"></video>
<div id="dockedCaption" style="height:70px"><div id="dockedCaptionText">Morning. Wash back simulat</div></div></div>
<button id="fs" style="position:fixed;right:10px;bottom:10px" onclick="document.getElementById('player').requestFullscreen()">full screen</button>
<ul id="contentsTabPane"><li>Active RL 32:50</li><li>Q-learning 36:02</li></ul></body></html>"""
DELIVERY = {"Delivery": {"SessionName": "x", "AvailableCaptions": [{"Language": 1}], "Streams": []}}
ENGLISH = [{"Caption": "Morning. Wash back simulat", "Time": 3}, {"Caption": "avu b as anishad", "Time": 9}]


def test_build():
    """A copy of dist/ asking for another dtype: software WebGPU has no 16-bit floats, which the real files need."""
    to = os.path.join(tempfile.mkdtemp(prefix="dist-asr-"), "dist")
    shutil.copytree(DIST, to)
    path = os.path.join(to, "js", "hebrew_asr_worker.js")
    text = open(path, encoding="utf-8").read()
    patched = re.sub(r'(encoder_model:\s*)(["\'`])q4f16\2(,\s*decoder_model_merged:\s*)(["\'`])q4f16\4', r'\1"q8"\3"q8"', text)
    assert patched != text, "dtype not found in the built worker"
    open(path, "w", encoding="utf-8").write(patched)
    return to


def test_video():
    path = os.path.join(tempfile.mkdtemp(prefix="vid-"), "lecture.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x180:rate=5",
                    "-f", "lavfi", "-i", "sine=frequency=300:sample_rate=48000", "-t", str(SECONDS),
                    "-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "8", "-b:v", "60k",
                    "-c:a", "libopus", "-b:a", "32k", "-ac", "2", "-movflags", "+faststart", "-strict", "-2", path], check=True)
    return open(path, "rb").read()


async def main():
    video, ext = test_video(), test_build()
    await captions(video, files("quantized"), ext)
    await stuck_model(video, files("quantized", stuck=True), ext)
    print(json.dumps(R, ensure_ascii=False, indent=1))
    bad = [k for k, v in R.items() if not v["pass"]]
    print("FAILED:" if bad else "ALL PASS", ", ".join(bad))
    sys.exit(bool(bad))


@asynccontextmanager
async def viewer(video, model, ext):
    """A browser with the extension, on an invented recording."""
    outside, model_hits = [], []

    async def serve_video(route):
        m = re.match(r"bytes=(\d+)-(\d*)", route.request.headers.get("range", "bytes=0-"))
        a, b = int(m[1]), min(int(m[2] or len(video)), len(video) - 1)
        await route.fulfill(status=206, body=video[a : b + 1], headers={
            "content-type": "video/mp4", "accept-ranges": "bytes", "access-control-allow-origin": PANOPTO,
            "content-range": f"bytes {a}-{b}/{len(video)}"})

    async def serve_model(route):
        path = route.request.url.split("/resolve/main/")[-1]
        model_hits.append(path)
        body = model.get(path)
        await route.fulfill(status=200 if body else 404, body=body or b"", headers={
            "access-control-allow-origin": "*", "content-length": str(len(body or b""))})

    async def panopto(route):
        req = route.request
        if "DeliveryInfo.aspx" in req.url:
            rows = "getCaptions" in (req.post_data or "")
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps(ENGLISH if rows else DELIVERY))
        await route.fulfill(status=200, content_type="text/html; charset=utf-8", body=VIEWER)

    async def elsewhere(route):
        url = route.request.url
        if url.startswith(("chrome-extension://", "blob:", "data:")):
            return await route.continue_()
        outside.append(url)
        await route.abort()

    async with async_playwright() as p:
        script = open(os.path.join(ext, "js", "panopto_study.js"), encoding="utf-8").read()
        ok("0_content_script_keeps_its_names_to_itself", re.match(r"\(\(\)\s*=>\s*\{|\(function", script) is not None, script[:40])
        ctx = await p.chromium.launch_persistent_context(
            tempfile.mkdtemp(prefix="prof-asr-"), executable_path=CHROME, headless=not HEADED, accept_downloads=True,
            viewport={"width": 1100, "height": 760},
            args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}", *([] if HEADED else ["--headless=new"]),
                  "--host-resolver-rules=MAP * ~NOTFOUND", "--enable-unsafe-webgpu", "--use-webgpu-adapter=swiftshader",
                  "--autoplay-policy=no-user-gesture-required"])
        sw = ctx.service_workers[0] if ctx.service_workers else await ctx.wait_for_event("serviceworker", timeout=15000)
        await ctx.route("**/*", elsewhere)
        await ctx.route(f"{PANOPTO}/**", panopto)
        await ctx.route("https://video.example/**", serve_video)
        await ctx.route("https://huggingface.co/ivrit-ai/**", serve_model)

        pg = await ctx.new_page()
        logs = []
        pg.on("console", lambda m: logs.append(m.text[:300]))
        await pg.goto(f"{PANOPTO}/Panopto/Pages/Viewer.aspx?id={ID}")
        await pg.wait_for_selector("#tfdl-study-root", state="attached", timeout=10000)
        root = pg.locator("#tfdl-study-root")
        await root.locator("#open").click()
        await pg.wait_for_function("document.getElementById('primaryVideo').readyState >= 1")
        try:
            yield pg, sw, root, logs, model_hits, outside
        finally:
            await ctx.close()


async def stuck_model(video, model, ext):
    async with viewer(video, model, ext) as (pg, sw, root, *_):
        await root.locator("#cc_go").click()
        await pg.wait_for_function(
            "/^✓|נעצר|לא זוהה/.test(document.getElementById('tfdl-study-root').shadowRoot.getElementById('cc_st').textContent)", timeout=240000)
        key = f"he_captions_{ID}"
        rows = (await sw.evaluate(f"chrome.storage.local.get('{key}')")).get(key) or []
        ok("S_a_stuck_model_is_stopped_and_its_repeats_never_shown",
           (await root.locator("#cc_st").inner_text()).startswith("✓") and any(r[2] == "שלום לכולם" for r in rows)
           and max(len(r[2]) for r in rows) < 40, [len(rows), rows[:3], max((len(r[2]) for r in rows), default=None)])


async def captions(video, model, ext):
    async with viewer(video, model, ext) as (pg, sw, root, logs, model_hits, outside):

        # ---- before: Panopto's own captions are English noise, and the panel says so
        async with pg.expect_download() as d:
            await root.locator("#dl_txt").click()
        text = open(await (await d.value).path(), encoding="utf-8").read()
        suggestion = await root.locator("#nx_t").inner_text()
        ok("A_without_hebrew_uses_panopto_and_warns",
           "Wash back" in text and "באנגלית" in await root.locator("#st").inner_text() and "בעברית" in suggestion, suggestion)

        # ---- the panel explains the download, and one click starts
        await pg.evaluate("document.getElementById('primaryVideo').currentTime = 200")
        note = await root.locator("#cc_st").inner_text()
        ok("B_download_explained_before_the_click", "565MB" in note and not model_hits, note)
        # From here on, note every caption shown over the video and every line, in order of arrival.
        await pg.evaluate("""() => { window.seen = []; window.order = [];
          const list = document.getElementById('tfdl-study-root').shadowRoot.getElementById('cc_list');
          new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { const [a, b] = n.querySelector('bdi').textContent.split(':'); window.order.push(a * 60 + +b); }))).observe(list, {childList: true});
          setInterval(() => { const c = document.getElementById('tfdl-he-captions'); if (c && c.style.display !== 'none' && window.seen.at(-1) !== c.textContent) window.seen.push(c.textContent); }, 30); }""")
        await root.locator("#cc_go").click()
        await pg.wait_for_function("window.order.length > 0", timeout=60000)
        first = await pg.evaluate("window.order[0]")
        ok("C_starts_at_the_playback_position", first == 200, first)

        # ---- captions show up over the video while the rest is still being transcribed
        await pg.wait_for_function("window.seen.includes('שלום לכולם')", timeout=10000)
        busy = "עצירת" in await root.locator("#cc_go").inner_text()
        seen = await pg.evaluate("window.seen")
        ok("C_caption_shown_while_transcribing", busy and seen[0].startswith("טוען") and "מתמלל…" not in seen[-1:], seen)

        # ---- a jump takes the transcription along
        await pg.evaluate("window.mark = window.order.length; document.getElementById('primaryVideo').currentTime = 350")
        await pg.wait_for_function("window.order.slice(window.mark).includes(350)", timeout=10000)
        order = await pg.evaluate("window.order.slice(window.mark)")
        ok("C_follows_a_jump", order.index(350) <= 3 and max(order[: order.index(350)], default=0) < 300, order[:6])
        await pg.wait_for_function(
            "/^✓|נעצר|לא זוהה/.test(document.getElementById('tfdl-study-root').shadowRoot.getElementById('cc_st').textContent)", timeout=180000)
        done = await root.locator("#cc_st").inner_text()
        ok("D_finishes", done.startswith("✓"), [done, logs[-5:]])
        key = f"he_captions_{ID}"
        rows = (await sw.evaluate(f"chrome.storage.local.get('{key}')")).get(key) or []
        starts = [r[0] for r in rows]
        gaps = [round(b[0] - a[1], 2) for a, b in zip(rows, rows[1:])]
        ok("E_saved_in_order_and_covers_everything",
           rows and starts == sorted(starts) and starts[0] < 1 and rows[-1][1] > SECONDS - 12 and max(gaps) < 1.5,
           [len(rows), starts[:4], rows[-1:], max(gaps, default=None)])
        ok("F_terms_fixed_from_slide_headings", any(r[2] == "היום Active RL" for r in rows) and not any("אקטיברל" in r[2] for r in rows))
        ok("G_old_warning_cleared", "באנגלית" not in await root.locator("#st").inner_text())
        ok("G_engine_removed_when_done", not any("hebrew_asr" in f.url for f in pg.frames))

        # ---- captions over the video
        cap = """() => { const c = document.getElementById('tfdl-he-captions'), r = c.getBoundingClientRect(), v = document.getElementById('primaryVideo').getBoundingClientRect();
          return {text: c.textContent, shown: getComputedStyle(c).display !== 'none', centred: Math.abs(r.x + r.width / 2 - v.x - v.width / 2) < 2,
                  below: r.top > v.bottom - 60, host: c.parentNode.id || c.parentNode.tagName, own: getComputedStyle(document.getElementById('dockedCaptionText')).visibility}; }"""
        line = next(r for r in rows if r[2] == "היום Active RL")
        await pg.evaluate(f"document.getElementById('primaryVideo').currentTime = {line[0] + 1}")
        await pg.wait_for_function("document.getElementById('tfdl-he-captions').textContent === 'היום Active RL'", timeout=5000)
        c = await pg.evaluate(cap)
        ok("H_caption_shown_over_the_video", c["shown"] and c["centred"] and c["below"] and c["own"] == "hidden", c)
        ok("I_current_line_marked", await root.locator("#cc_list .on").count() == 1)
        if os.environ.get("SHOTS"):
            await pg.screenshot(path=os.path.join(os.environ["SHOTS"], "hebrew-captions.png"))
        # Headless Chrome refuses full screen whenever an extension is loaded; run with HEADED=1 to cover this step.
        await pg.click("#fs")
        await pg.wait_for_timeout(1000)
        if await pg.evaluate("!!document.fullscreenElement"):
            c = await pg.evaluate(cap)
            ok("J_caption_follows_full_screen", c["shown"] and c["host"] == "player", c)
            await pg.evaluate("document.exitFullscreen()")
            await pg.wait_for_function("document.getElementById('tfdl-he-captions').parentNode === document.body", timeout=5000)
        else:
            print("skipped: J_caption_follows_full_screen (this browser refused full screen)")
        await root.locator("#cc_show").click()
        await pg.wait_for_timeout(400)
        c = await pg.evaluate(cap)
        ok("K_can_be_hidden_and_panopto_captions_return", not c["shown"] and c["own"] == "visible", c)

        # ---- the other tools now use the Hebrew transcript
        async with pg.expect_download() as d:
            await root.locator("#dl_txt").click()
        text = open(await (await d.value).path(), encoding="utf-8").read()
        ok("L_transcript_download_is_hebrew", "היום Active RL" in text and "Wash back" not in text, text[:160])
        async with pg.expect_download() as d:
            await root.locator("#cc_srt").click()
        srt = open(await (await d.value).path(), encoding="utf-8").read()
        ok("M_srt", re.search(r"^\ufeff?1\n00:00:00,\d{3} --> 00:00:0\d,\d{3}\n\u200fשלום לכולם\n", srt) is not None, srt[:120])

        # ---- a reload shows it at once; replacing it takes two clicks; stopping works
        hits = len(model_hits)
        await pg.reload()
        await pg.wait_for_selector("#tfdl-study-root", state="attached", timeout=10000)
        await root.locator("#open").click()
        count = await root.locator("#cc_list div").count()
        await root.locator("#cc_go").click()
        warned = await root.locator("#cc_st").inner_text()
        ok("N_restored_after_reload", count == len(rows) and len(model_hits) == hits and "יחליף" in warned, [count, warned])
        await root.locator("#cc_go").click()
        await pg.wait_for_function(
            "document.getElementById('tfdl-study-root').shadowRoot.getElementById('cc_go').textContent.includes('עצירת')", timeout=10000)
        await root.locator("#cc_go").click()
        await pg.wait_for_timeout(1500)
        kept = (await sw.evaluate(f"chrome.storage.local.get('{key}')")).get(key) or []
        shown = await root.locator("#cc_list div").count()
        ok("O_stop_keeps_the_finished_transcript",
           len(kept) == shown == len(rows) and "נעצר" in await root.locator("#cc_st").inner_text(), [len(kept), shown])
        await root.locator("#cc_file").set_input_files(
            {"name": "fixed.srt", "mimeType": "text/plain", "buffer": "1\n00:00:01,000 --> 00:00:04,000\nשורה מתוקנת\n".encode()})
        await pg.wait_for_function(
            "document.getElementById('tfdl-study-root').shadowRoot.getElementById('cc_list').children.length === 1", timeout=5000)
        await pg.evaluate("document.getElementById('primaryVideo').currentTime = 2")
        await pg.wait_for_function("document.getElementById('tfdl-he-captions').textContent === 'שורה מתוקנת'", timeout=5000)
        stored = (await sw.evaluate(f"chrome.storage.local.get('{key}')")).get(key)
        ok("Q_a_corrected_srt_can_be_loaded", stored == [[1, 4, "שורה מתוקנת"]], stored)
        ok("P_no_other_hosts", not outside, sorted(set(outside))[:5])


asyncio.run(main())
