"use strict";
// Cross-browser career lifecycle (issue #65): the same real-interface steps on Chromium, Firefox and WebKit.
//   create a career through the wizard -> play -> save -> export to a file -> import that file into an empty profile
//   -> reload and Continue -> refuse corrupted slots, corrupted imports and newer-version saves without touching the live career
//   -> migrate older save versions (the fields each migration adds are removed, then restored on load).
// Usage: node tools/qa/lab/cross-browser-career.js --browser=chromium|firefox|webkit [--origin=file|http]
// The game is served over http:// for Firefox and WebKit (IndexedDB and storage are restricted on file:// there); Chromium defaults to file://.
const assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http"), { pathToFileURL } = require("node:url");
const pw = require("playwright");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const BROWSER = arg("browser", "chromium"), engine = pw[BROWSER];
if (!["chromium", "firefox", "webkit"].includes(BROWSER) || !engine) throw Error("Use --browser=chromium|firefox|webkit");
const ORIGIN = arg("origin", BROWSER === "chromium" ? "file" : "http");
const ROOT = path.resolve(__dirname, "../../..");
const steps = [], step = (name, detail) => { steps.push({ name, detail }); console.log("STEP", name, detail === undefined ? "" : JSON.stringify(detail)); };

async function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
  const server = http.createServer((req, res) => {
    try { const u = new globalThis.URL(req.url, "http://localhost"), f = path.resolve(ROOT, "." + decodeURIComponent(u.pathname));
      if (!f.startsWith(ROOT + path.sep) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
      res.setHeader("Content-Type", types[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(res); } catch (e) { res.writeHead(404).end(); }
  });
  await new Promise((ok, no) => { server.once("error", no); server.listen(0, "127.0.0.1", ok); });
  return { server, url: "http://127.0.0.1:" + server.address().port + "/index.html" };
}
const live = p => p.evaluate(() => ({ name: G.me.nm, q: G.n.q, home: G.home, off: G.off, ver: SAVE_VER, tab, run: G.run }));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-career-")), errors = [];
  let server, URL0 = pathToFileURL(path.join(ROOT, "index.html")).href;
  if (ORIGIN === "http") { const s = await serve(); server = s.server; URL0 = s.url; }
  const launch = async d => { const ctx = await engine.launchPersistentContext(d, { headless: true, acceptDownloads: true, viewport: { width: 1280, height: 900 }, ...(BROWSER === "chromium" ? { args: ["--no-sandbox"] } : {}) }); const p = ctx.pages()[0] || await ctx.newPage(); p.on("pageerror", e => errors.push(BROWSER + ": " + e.message)); return { ctx, p }; };
  let { ctx, p } = await launch(dir);
  try {
    // 1. create a career through the real wizard
    await p.goto(URL0); await p.waitForFunction(() => typeof MN !== "undefined" && typeof render === "function");
    step("engine", { browser: BROWSER, origin: ORIGIN, userAgent: await p.evaluate(() => navigator.userAgent), storage: await p.evaluate(() => { try { localStorage.setItem("x", "1"); localStorage.removeItem("x"); return "localStorage ok"; } catch (e) { return "localStorage " + e.name; } }) });
    await p.getByText("New career", { exact: false }).first().click();
    await p.locator(".pfo").first().click(); await p.locator("#wnext").click();
    await p.locator("#ng-nm").fill("Dana Whitfield"); assert.equal(await p.locator("#ng-nm").inputValue(), "Dana Whitfield");
    for (let i = 0; i < 8; i++) {
      const btn = p.locator("#wnext"); await btn.waitFor({ state: "visible" }); assert.equal(await btn.isEnabled(), true, "wizard step " + (await p.evaluate(() => MN.step)) + " is stuck");
      const last = await p.evaluate(() => MN.step === WST.length - 1); await btn.click(); if (last) break;
    }
    await p.waitForFunction(() => typeof G !== "undefined" && G && G.me && G.me.nm === "Dana Whitfield", null, { timeout: 30000 });
    const made = await live(p); assert.equal(made.name, "Dana Whitfield"); assert.equal(made.ver, 11); step("career created through the wizard", made);

    // 2. play, save, export
    await p.evaluate(() => { for (let i = 0; i < 4; i++) tick(1); if (G.en) G.en.seen = 1; MN.on = 0; render(); });
    const played = await live(p); assert.equal(played.q, made.q + 4); assert.equal(await p.evaluate(() => sv("1", 1)), true);
    assert.ok(await p.evaluate(() => localStorage.getItem("rps1") !== null), "slot 1 written");
    await p.evaluate(() => { MN.on = 1; MN.v = "load"; render(); }); await p.getByRole("button", { name: /Export career to file/ }).waitFor();
    const [download] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: /Export career to file/ }).click()]);
    const exported = path.join(dir, "export.json"); await download.saveAs(exported); const text = fs.readFileSync(exported, "utf8"), parsed = JSON.parse(text);
    assert.equal(parsed.v, 11); assert.equal(parsed.G.n.q, played.q); assert.equal(parsed.G.me.nm, "Dana Whitfield"); assert.ok(text.length > 100000, "an export holds a whole world (" + text.length + " bytes)");
    step("saved to a slot and exported", { exportBytes: text.length, file: download.suggestedFilename().replace(/[^A-Za-z0-9.-]/g, "_") });

    // 3. reload, Continue
    await p.reload(); await p.waitForFunction(() => typeof MN !== "undefined" && typeof bestSlot === "function");
    await p.getByRole("button", { name: /Continue/ }).click(); await p.waitForFunction(() => G && G.n.q > 0 && G.me.nm === "Dana Whitfield");
    assert.equal((await live(p)).q, played.q); step("reload and Continue restores the career", await live(p));

    // 4. import the exported file into an empty profile (second browser profile, no storage)
    const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), "republic-career2-")), second = await launch(dir2);
    await second.p.goto(URL0); await second.p.waitForFunction(() => typeof MN !== "undefined" && typeof impPick === "function");
    assert.equal(await second.p.evaluate(() => G === null || G === undefined || !G.me), true, "the second profile starts without a career");
    await second.p.evaluate(() => { MN.on = 1; MN.v = "load"; render(); });
    await second.p.locator("#imp").setInputFiles(exported);
    await second.p.waitForFunction(() => G && G.me && G.me.nm === "Dana Whitfield", null, { timeout: 30000 });
    const imported = await live(second.p); assert.equal(imported.q, played.q);
    const again = await second.p.evaluate(() => { if (G.en) G.en.seen = 1; return saveText(); }); assert.equal(JSON.parse(again).G.n.q, played.q);
    step("import into an empty profile", imported); await second.ctx.close();

    // 5. corrupted slots and files never replace the live career
    const before = await live(p);
    const refusals = await p.evaluate(() => {
      const results = {}, bad = {
        truncated: JSON.stringify({ v: 11, G: {} }).slice(0, 9), garbage: "\u0000\u0001not a save", empty: "", wrongShape: JSON.stringify({ v: 11, G: { n: 5 } }),
        newer: JSON.stringify({ v: 999, G: {} }), noVersion: JSON.stringify({ G: {} }), nullRoot: "null",
      };
      for (const [k, t] of Object.entries(bad)) { const r = loadText(t); results[k] = { loaded: r, msg: String(msg || "").slice(0, 80), same: G.me.nm === "Dana Whitfield" }; }
      return results;
    });
    for (const [k, r] of Object.entries(refusals)) { assert.equal(r.loaded, false, k + " must be refused"); assert.equal(r.same, true, k + " must leave the live career untouched"); assert.ok(r.msg.length > 0, k + " must explain itself"); }
    assert.deepEqual(await live(p), before);
    // a damaged slot in storage, through the real Load screen
    await p.evaluate(() => { localStorage.setItem("rps2", "{not json"); MN.on = 1; MN.v = "load"; render(); });
    await p.evaluate(() => { ld("2"); }); assert.equal((await live(p)).name, "Dana Whitfield", "damaged slot did not replace the career");
    assert.match(await p.locator("body").innerText(), /could not be read|damaged|untouched/i, "the player is told why the slot did not load");
    // a damaged import file
    const badFile = path.join(dir, "bad.json"); fs.writeFileSync(badFile, "{\"v\":11,\"G\":");
    await p.evaluate(() => { MN.on = 1; MN.v = "load"; render(); }); await p.locator("#imp").setInputFiles(badFile);
    await p.getByRole("heading", { name: /Replace your current career/ }).waitFor({ timeout: 15000 });
    await p.getByRole("button", { name: /Import this file without saving/ }).click();
    await p.waitForFunction(() => document.body.innerText.length > 0);
    assert.equal((await live(p)).name, "Dana Whitfield", "damaged import did not replace the career"); assert.equal((await live(p)).q, played.q);
    // OPEN DEFECT (src/menu.js impDo, ChatGPT lane, reported on issue #65): after a failed import the confirmation screen stays up, now titled
    // "Load that save", and nothing tells the player the file was rejected. This asserts the defect as it is; once it is fixed the check flips.
    const stale = await p.evaluate(() => ({ confirm: /Replace your current career/.test(document.body.innerText), told: /damaged|could not|not valid|not a valid|rejected/i.test(document.body.innerText) }));
    if (process.argv.includes("--expect-fixed")) { assert.equal(stale.confirm, false, "a failed import must not leave the replace confirmation open"); assert.equal(stale.told, true, "the player must be told the file was rejected"); }
    else { assert.deepEqual(stale, { confirm: true, told: false }, "the known defect changed: if it is fixed, run with --expect-fixed and remove this branch"); console.log("OPEN-DEFECT failed-import-leaves-stale-confirmation", JSON.stringify(stale)); }
    const cancel = p.getByRole("button", { name: /Cancel: keep my career/ }); if (await cancel.count()) await cancel.click();
    // and a good file over a live career goes through the same confirmation and does replace it
    await p.evaluate(() => { MN.on = 1; MN.v = "load"; render(); }); await p.locator("#imp").setInputFiles(exported);
    await p.getByRole("button", { name: /Import this file without saving/ }).click(); await p.waitForFunction(q => G && G.n.q === q && G.me.nm === "Dana Whitfield", played.q);
    step("corrupted slot, corrupted import and newer-version saves are refused", Object.keys(refusals));

    // 6. migrations: remove what each migration adds, load, and see it rebuilt
    const mig = await p.evaluate(() => {
      const base = JSON.parse(saveText()), out = {};
      const old10 = JSON.parse(JSON.stringify(base)); old10.v = 10; delete old10.G.cau; out.v10 = loadText(JSON.stringify(old10)) && Array.isArray(G.cau);
      const old9 = JSON.parse(JSON.stringify(base)); old9.v = 9; delete old9.G.cau; delete old9.G.cmo; out.v9 = loadText(JSON.stringify(old9)) && Array.isArray(G.cau) && !!G.cmo && G.me.nm === "Dana Whitfield";
      const old8 = JSON.parse(JSON.stringify(base)); old8.v = 8; delete old8.G.cau; delete old8.G.cmo; for (const id in old8.G.S) delete old8.G.S[id].ec; out.v8 = loadText(JSON.stringify(old8)) && Object.values(G.S).every(s => !!s.ec) && Array.isArray(G.cau);
      out.q = G.n.q; return out;
    });
    assert.deepEqual({ v10: mig.v10, v9: mig.v9, v8: mig.v8 }, { v10: true, v9: true, v8: true }); assert.equal(mig.q, played.q); step("migrations from versions 10, 9 and 8", mig);

    assert.deepEqual(errors, [], "no uncaught page errors"); console.log("CROSS-BROWSER CAREER PASS:", JSON.stringify({ browser: BROWSER, origin: ORIGIN, steps: steps.length }));
  } finally { await ctx.close().catch(() => {}); if (server) server.close(); }
})().catch(e => { console.error("CROSS-BROWSER CAREER FAIL:", e && e.stack || e); process.exit(1); });
