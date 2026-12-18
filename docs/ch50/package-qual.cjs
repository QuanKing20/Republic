"use strict";
// CH50 independent offline qualification of a fresh extracted package.
// Usage: node docs/ch50/package-qual.cjs <extractRoot> <out.json>
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), crypto = require("node:crypto"), { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const [, , rootArg, outFile] = process.argv;
if (!rootArg || !outFile) { console.error("usage: node docs/ch50/package-qual.cjs <extractRoot> <out.json>"); process.exit(2); }
const root = path.resolve(rootArg), game = path.join(root, "Game"), tmp = path.join(os.tmpdir(), "ch50-pkg");
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const out = { schema: "republic-ch50-package-qual/1", generatedAt: new Date().toISOString(), node: process.version, platform: process.platform, osRelease: os.release(), arch: process.arch, extractRoot: root, controls: {}, errors: [] };
(async () => {
const ctx = await chromium.launch({ headless: true });
out.browser = ctx.version();
const bctx = await ctx.newContext({ viewport: { width: 1440, height: 900 }, offline: true, acceptDownloads: true });
const page = await bctx.newPage();
const pageErrors = [], consoleErrors = [], requests = [], failed = [];
page.on("pageerror", e => pageErrors.push(e.message));
page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("request", r => requests.push(r.url()));
page.on("requestfailed", r => failed.push({ url: r.url(), err: r.failure() && r.failure().errorText }));
const wait = ms => new Promise(r => setTimeout(r, ms));
// 1. offline launch: entry html + game
await page.goto(pathToFileURL(path.join(root, "START HERE.html")).href);
await page.waitForLoadState("load");
out.controls.startHere = await page.evaluate(() => ({ title: document.title, hasGameLink: !!document.querySelector('a[href*="Game/index.html"]'), textLen: document.body.innerText.trim().length }));
await page.goto(pathToFileURL(path.join(game, "index.html")).href);
await page.waitForLoadState("load"); await wait(300);
out.controls.offlineLaunch = await page.evaluate(() => ({ title: document.title, api: { newGame: typeof newGame, tick: typeof tick, sv: typeof sv, loadText: typeof loadText, saveText: typeof saveText, render: typeof render }, bodyLen: document.body.innerText.trim().length }));
// 2. start career through game functions (same cfg shape as UI newGame)
const cfg = { st: "OH", pt: "D", sd: 42, start: "office", se: "comp", age: 45, nm: "CH50 Tester", ix: -40, pri: ["edu", "hlt"] };
await page.evaluate(c => { newGame(c); render(); tick(1); render(); }, cfg);
await wait(100);
const saved = await page.evaluate(() => ({ q: G.n.q, R, hash: saveText().length, text: saveText(), state: { q: G.n.q, home: G.home, off: G.off, nm: G.me.nm } }));
out.controls.start = { q: saved.q, R: saved.R, len: saved.text.length, sha256: sha(saved.text), state: saved.state };
// slot save, metadata, reload and load via UI path
await page.evaluate(() => { sv("1", 1); });
const slot = await page.evaluate(() => ({ raw: !!slotRaw("1"), meta: slotMeta("1") }));
out.controls.saveSlot = { stored: slot.raw, meta: slot.meta && { nm: slot.meta.nm, off: slot.meta.off, when: slot.meta.when } };
fs.writeFileSync(path.join(tmp, "exported-save.json"), saved.text, "utf8");
await page.reload({ waitUntil: "load" }); await wait(200);
await page.evaluate(() => { ld("1"); });
await wait(100);
const loaded = await page.evaluate(() => ({ q: G.n.q, R, text: saveText(), msg }));
out.controls.reloadLoad = { q: loaded.q, R: loaded.R, exact: loaded.text === saved.text, sha256: sha(loaded.text), msg: loaded.msg };
// 3. import valid save file into a fresh page (no current game): setInputFiles triggers real importSave
const page2 = await bctx.newPage();
const pe2 = [], ce2 = [], rq2 = [], ff2 = [];
page2.on("pageerror", e => pe2.push(e.message)); page2.on("console", m => { if (m.type() === "error") ce2.push(m.text()); });
page2.on("request", r => rq2.push(r.url())); page2.on("requestfailed", r => ff2.push({ url: r.url(), err: r.failure() && r.failure().errorText }));
await page2.goto(pathToFileURL(path.join(game, "index.html")).href); await page2.waitForLoadState("load"); await wait(200);
await page2.evaluate(() => { MN.on = 1; MN.v = "load"; render(); });
await page2.setInputFiles("#imp", path.join(tmp, "exported-save.json"));
await wait(500);
const imported = await page2.evaluate(() => ({ hasG: typeof G !== "undefined" && !!G, q: G ? G.n.q : null, R: G ? R : null, text: G ? saveText() : null, msg: typeof msg === "string" ? msg : "" }));
out.controls.importValid = { hasG: imported.hasG, q: imported.q, R: imported.R, exact: imported.text === saved.text, sha256: imported.text ? sha(imported.text) : null, msg: imported.msg, pageErrors: pe2 };
// 4. invalid import controls: bad text and malformed JSON payload, current career must stay byte-identical
const invalidCases = [
  ["plain text", "this is not a save file\n"],
  ["malformed json", "{\"schema\":\"wrong\",\"G\":"],
  ["unknown version / missing G", JSON.stringify({ format: 999, version: 999, v: 999, G: null })],
];
out.controls.importInvalid = [];
for (const [name, body] of invalidCases) {
  const f = path.join(tmp, "invalid-" + name.replace(/[^a-z0-9]+/gi, "-") + ".json");
  fs.writeFileSync(f, body, "utf8");
  const before = await page2.evaluate(() => ({ q: G ? G.n.q : null, text: G ? saveText() : null }));
  await page2.evaluate(() => { MN.on = 1; MN.v = "load"; MN.importError = ""; render(); });
  const hasImp = await page2.locator("#imp").count();
  if (!hasImp) { await page2.evaluate(() => { MN.on = 1; MN.v = "load"; render(); }); }
  await page2.setInputFiles("#imp", f);
  await wait(350);
  let after = await page2.evaluate(() => ({ q: G ? G.n.q : null, text: G ? saveText() : null, ask: MN.ask || null, v: MN.v, importError: MN.importError || "" }));
  // If the UI asks for replacement, proceed with import: the invalid payload must be rejected by loadText and keep the career.
  let proceeded = false;
  if (after.ask === "imp") { await page2.evaluate(() => { proceed(); }); await wait(300); proceeded = true; after = await page2.evaluate(() => ({ q: G ? G.n.q : null, text: G ? saveText() : null, ask: MN.ask || null, v: MN.v, importError: MN.importError || "" })); }
  out.controls.importInvalid.push({ name, bytes: Buffer.byteLength(body), hasInput: !!hasImp, ask: after.ask, proceeded, importError: after.importError, rejected: !!after.importError && after.text === before.text, stateUnchanged: before.q === after.q && before.text === after.text, q: after.q, sha256: after.text ? sha(after.text) : null });
}
out.controls.page2 = { pageErrors: pe2, consoleErrors: ce2, requestProtocols: [...new Set(rq2.map(u => u.split(":")[0]))], httpRequests: rq2.filter(u => /^https?:/.test(u)).length, failed: ff2 };
out.controls.page1 = { pageErrors, consoleErrors, requestProtocols: [...new Set(requests.map(u => u.split(":")[0]))], httpRequests: requests.filter(u => /^https?:/.test(u)).length, failed };
out.allOffline = out.controls.page1.httpRequests === 0 && out.controls.page2.httpRequests === 0;
out.noPageErrors = pageErrors.length === 0 && pe2.length === 0;
out.validImportExact = out.controls.importValid.exact;
out.reloadLoadExact = out.controls.reloadLoad.exact;
out.invalidControlsPreserved = out.controls.importInvalid.every(x => x.stateUnchanged && x.proceeded && x.rejected);
out.ok = out.allOffline && out.noPageErrors && out.validImportExact && out.reloadLoadExact && out.invalidControlsPreserved && out.controls.saveSlot.stored;
fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
await bctx.close(); await ctx.close();
console.log(JSON.stringify({ ok: out.ok, browser: out.browser, offline: out.allOffline, launch: out.controls.offlineLaunch, start: out.controls.start, saveSlot: out.controls.saveSlot, reloadLoad: out.controls.reloadLoad, importValid: out.controls.importValid, importInvalid: out.controls.importInvalid }));
process.exitCode = out.ok ? 0 : 1;
})().catch(e => { console.error(e.stack || e); process.exit(1); });
