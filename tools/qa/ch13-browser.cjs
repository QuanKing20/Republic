"use strict";
// Real Chromium browser check through Playwright: page init, actual UI quarter clicks,
// Save & load export/import downloads and uploads, Node-save import and continuation.
// Usage (NODE_PATH must make require("playwright") resolvable):
//   node ch13-browser.cjs --out=OUT.json --saves=DIR --chromium=CHROME.exe
//     [--node22-q14=FILE] [--node26-q14=FILE] [--node22-q30=FILE] [--math=FILE]
const fs = require("node:fs"), path = require("node:path"), http = require("node:http"), assert = require("node:assert/strict");
const { ROOT, sha256, runtimeInfo, jsonWrite } = require("./ch13-lib.cjs");
const { probe } = require("./ch13-math.cjs");
function arg(name, def) {
  const hit = process.argv.find(x => x === "--" + name || x.startsWith("--" + name + "="));
  if (!hit) return def;
  if (hit === "--" + name) return true;
  return hit.slice(name.length + 3);
}
const outFile = path.resolve(arg("out", "ch13-browser.json"));
const saveDir = path.resolve(arg("saves", "ch13-browser-saves"));
const chrome = arg("chromium", null);
assert(chrome && fs.existsSync(chrome), "--chromium=CHROME.exe required");
const node22q14 = arg("node22-q14", null), node26q14 = arg("node26-q14", null), node22q30 = arg("node22-q30", null);
fs.mkdirSync(saveDir, { recursive: true });
const { chromium } = require("playwright");
const types = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".woff2": "font/woff2", ".ico": "image/x-icon", ".map": "application/json"
};
const server = http.createServer((req, res) => {
  try {
    const rel = decodeURIComponent((req.url || "/").split("?")[0]);
    if (rel === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    const file = path.resolve(ROOT, "." + rel);
    if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end("not found"); return;
    }
    res.writeHead(200, { "content-type": types[path.extname(file).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
const listen = () => new Promise(resolve => server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
const hashExpr = `(async()=>{const t=saveText();const b=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)));return {hash:Array.from(b,x=>x.toString(16).padStart(2,"0")).join(""),chars:t.length,q:G.n.q,R:R,storyR:G.sx&&G.sx.r,intro:G.intro}})()`;
const state = page => page.evaluate(hashExpr);
async function waitState(page, q) {
  await page.waitForFunction(qq => typeof G !== "undefined" && G && G.n && G.n.q === qq, q, { timeout: 60000 });
  return state(page);
}
async function settleOverlays(page) {
  // Real play pauses on election night and on story/office moment dialogs. Dismiss them
  // through their visible buttons, as a player must, before clicking the rail or advance button.
  for (let guard = 0; guard < 8; guard++) {
    const s = await page.evaluate(() => ({
      mm: !!(typeof G !== "undefined" && G && G.mm && G.mm.length),
      en: !!(typeof G !== "undefined" && G && G.en && !G.en.seen && !G.en.none)
    }));
    if (s.mm) {
      const mm = page.locator('.mm button.big');
      if (await mm.count()) { await mm.first().click(); continue; }
    }
    if (s.en) {
      const skip = page.locator('#election-skip');
      if (await skip.count() && await skip.isVisible()) { await skip.click(); continue; }
      const cont = page.locator('[role="dialog"][aria-label="Election night"] button').filter({ hasText: "Continue" });
      if (await cont.count()) { await cont.first().click(); continue; }
      const anyCont = page.getByRole("button", { name: "Continue", exact: true });
      if (await anyCont.count()) { await anyCont.first().click(); continue; }
    }
    break;
  }
}
async function openDrawer(page) {
  await settleOverlays(page);
  await page.locator('button[aria-label="Save and load"]').click();
  await page.getByRole("dialog", { name: "Game menu" }).waitFor({ state: "visible", timeout: 15000 });
}
async function exportFile(page, dest, label) {
  await openDrawer(page);
  const before = await state(page);
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 30000 }),
    page.getByRole("button", { name: "Export file", exact: true }).click()
  ]);
  await download.saveAs(dest);
  const text = fs.readFileSync(dest, "utf8");
  const rec = { label, path: dest.replace(/\\/g, "/"), suggested: download.suggestedFilename(), chars: text.length, hash: sha256(text), matchesPageState: sha256(text) === before.hash, q: before.q, R: before.R };
  fs.writeFileSync(dest + ".page-copy", await page.evaluate("saveText()"));
  rec.exactCopy = fs.readFileSync(dest, "utf8") === fs.readFileSync(dest + ".page-copy", "utf8");
  fs.unlinkSync(dest + ".page-copy");
  await page.locator('[role="dialog"] button[aria-label="Close"]').click();
  await page.getByRole("dialog", { name: "Game menu" }).waitFor({ state: "detached", timeout: 10000 });
  return rec;
}
async function importFile(page, src, label) {
  await openDrawer(page);
  const before = await state(page);
  await page.locator("#imp").setInputFiles(src);
  await page.getByText("Replace your current career?", { exact: false }).waitFor({ state: "visible", timeout: 15000 });
  await page.getByRole("button", { name: /without saving/ }).click();
  await page.waitForFunction(() => !(typeof MN !== "undefined" && MN && MN.on), null, { timeout: 60000 });
  const after = await state(page);
  const info = await page.evaluate(() => ({
    importError: (typeof MN !== "undefined" && MN && (MN.importError || MN.saveError)) || "",
    msg: typeof msg === "string" ? msg : "",
    q: G.n.q, R: R, storyR: G.sx && G.sx.r, luis: (() => { const m = G.pool && G.pool[50146]; return m ? { nm: m.nm, lv: m.lv, out: m.out || null } : null })()
  }));
  return { label, file: path.basename(src), inputHash: sha256(fs.readFileSync(src, "utf8")), before, after, exactRestored: after.hash === sha256(fs.readFileSync(src, "utf8")), info };
}
async function clickQuarter(page, times = 1) {
  for (let i = 0; i < times; i++) {
    await settleOverlays(page);
    await page.locator('button[onclick="nq(1)"]').click({ timeout: 30000 });
  }
  await settleOverlays(page);
}
async function badImport(page, text, label) {
  const bad = path.join(saveDir, label + ".json");
  fs.writeFileSync(bad, text);
  // A previous rejected import leaves the Load career screen open, which also contains #imp.
  if (!(await page.locator("#imp").count())) await openDrawer(page);
  const before = await state(page);
  await page.locator("#imp").setInputFiles(bad);
  await page.waitForFunction(() => typeof MN !== "undefined" && MN && MN.ask === "imp", null, { timeout: 15000 });
  await page.getByRole("button", { name: /without saving/ }).click();
  await page.waitForFunction(() => typeof MN !== "undefined" && MN && MN.importError, null, { timeout: 15000 });
  const ui = await page.evaluate(() => ({ mnOn: MN.on, ask: MN.ask, v: MN.v, importError: MN.importError || "", saveError: MN.saveError || "" }));
  const after = await state(page);
  return { label, bytes: text.length, ui, before, after, unchanged: after.hash === before.hash, error: ui.importError };
}
(async () => {
  const port = await listen();
  const url = `http://127.0.0.1:${port}/index.html`;
  const result = { ...runtimeInfo(), chromium: { executablePath: chrome.replace(/\\/g, "/"), fileSha256: sha256(fs.readFileSync(chrome)), playwrightVersion: (() => { try { return require("playwright/package.json").version; } catch (e) { return null; } })() }, url, consoleErrors: [], pageErrors: [], requestsFailed: [] };
  if (arg("math", null)) result.nodeMathReference = JSON.parse(fs.readFileSync(path.resolve(arg("math", null)), "utf8"));
  const browser = await chromium.launch({ headless: true, executablePath: chrome, args: ["--no-sandbox"] });
  try {
    result.chromium.version = browser.version();
    const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    page.on("console", m => { if (m.type() === "error") result.consoleErrors.push(m.text()); });
    page.on("pageerror", e => result.pageErrors.push(String(e)));
    page.on("requestfailed", r => result.requestsFailed.push({ url: r.url(), error: r.failure() && r.failure().errorText }));
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction(() => typeof newGame === "function" && typeof saveText === "function", null, { timeout: 30000 });
    result.navigator = await page.evaluate(() => ({ userAgent: navigator.userAgent, platform: navigator.platform, languages: navigator.languages, hardwareConcurrency: navigator.hardwareConcurrency, secureContext: window.isSecureContext }));
    result.mathBrowser = await page.evaluate(`(${probe.toString()})()`);
    result.displayed = await page.evaluate(() => ({ title: document.title, bodyChars: document.body.innerText.length, hasStart: /Republic/i.test(document.body.innerText) }));

    // 1. Browser baseline newGame using the exact cautious OH/D/301 config.
    const cfg = { st: "OH", pt: "D", sd: 301, start: "office", se: "comp", nm: "QA Player", ix: -40, pri: ["edu", "hlt"] };
    const created = await page.evaluate(c => { newGame(c); return { q: G.n.q, R, intro: G.intro, home: G.home, me: G.me.nm, storyR: G.sx && G.sx.r }; }, cfg);
    const q0Save = await page.evaluate("saveText()");
    const q0File = path.join(saveDir, "browser-q0.json");
    fs.writeFileSync(q0File, q0Save);
    result.q0 = { ...(await state(page)), created, saveFile: q0File.replace(/\\/g, "/"), saveHashNode: sha256(q0Save) };
    result.q0.saveHash = result.q0.saveHashNode;

    // 2. Actual UI quarter advances, one click per quarter, recording the full Q0..Q15 trace.
    result.trace = [{ q: result.q0.q, hash: result.q0.hash, R: result.q0.R, storyR: result.q0.storyR, intro: result.q0.intro }];
    for (let k = 1; k <= 15; k++) {
      await clickQuarter(page, 1);
      const st = await waitState(page, k);
      result.trace.push(st);
      if (k === 1) result.q1 = st;
      if (k === 14) {
        result.q14 = st;
        result.q14.export = await exportFile(page, path.join(saveDir, "browser-q14-export.json"), "browser-q14");
      }
      if (k === 15) {
        result.q15 = st;
        result.q15.press = await page.evaluate(() => ({ title: (G.sx.st.find(s => s.k === "int") || {}).t || null, j: ((G.sx.st.find(s => s.k === "int") || {}).d || {}).j || null, jobs: G.sx.jr ? G.sx.jr.map(x => [x.id, x.skep]) : null }));
        result.q15.luis = await page.evaluate(() => { const m = G.pool && G.pool[50146]; return m ? { nm: m.nm, lv: m.lv, out: m.out || null } : null; });
        result.q15.export = await exportFile(page, path.join(saveDir, "browser-q15-export.json"), "browser-q15");
      }
    }

    // 3. Browser local slot save (packed when large enough) and browser slotText round-trip.
    await openDrawer(page);
    await page.selectOption("#sl", "1");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.waitForFunction(() => typeof slotRaw === "function" && slotRaw("1") != null, null, { timeout: 15000 });
    result.slot1 = await page.evaluate(() => {
      const raw = slotRaw("1"), text = slotText("1"), now = saveText();
      return { rawChars: raw.length, textChars: text.length, packed: raw !== text, decodedEqualsCurrent: text === now, currentHash: null };
    });
    result.slot1.decodedHash = sha256(await page.evaluate('slotText("1")'));
    result.slot1.currentHash = (await state(page)).hash;
    result.slot1.loadTextAccepted = await page.evaluate('loadText(slotText("1"))');
    await page.locator('[role="dialog"] button[aria-label="Close"]').click();
    await page.getByRole("dialog", { name: "Game menu" }).waitFor({ state: "detached", timeout: 10000 });
    result.slot1.restoredHash = (await state(page)).hash;

    // 4. Import Node Q14 saves into the running browser game and advance one UI quarter.
    if (node22q14) {
      const imp = await importFile(page, path.resolve(node22q14), "node22-q14");
      result.importNode22Q14 = imp;
      await clickQuarter(page, 1);
      result.importNode22Q14.next = await waitState(page, imp.after.q + 1);
      result.importNode22Q14.next.press = await page.evaluate(() => ({ title: (G.sx.st.find(s => s.k === "int") || {}).t || null, j: ((G.sx.st.find(s => s.k === "int") || {}).d || {}).j || null }));
    }
    if (node26q14) {
      const imp = await importFile(page, path.resolve(node26q14), "node26-q14");
      result.importNode26Q14 = imp;
      await clickQuarter(page, 1);
      result.importNode26Q14.next = await waitState(page, imp.after.q + 1);
      result.importNode26Q14.next.press = await page.evaluate(() => ({ title: (G.sx.st.find(s => s.k === "int") || {}).t || null, j: ((G.sx.st.find(s => s.k === "int") || {}).d || {}).j || null }));
    }

    // 5. Re-import the browser's own exported Q14 file and replay the Q15 quarter.
    const own = await importFile(page, path.join(saveDir, "browser-q14-export.json"), "browser-q14-own");
    result.importOwnQ14 = own;
    await clickQuarter(page, 1);
    result.importOwnQ14.next = await waitState(page, own.after.q + 1);
    result.importOwnQ14.replaysOriginalQ15 = result.importOwnQ14.next.hash === result.q15.hash && result.importOwnQ14.next.R === result.q15.R;

    // 6. Import a Node Q30 save and advance one UI quarter into the Q31 campaign race.
    if (node22q30) {
      const imp = await importFile(page, path.resolve(node22q30), "node22-q30");
      result.importNode22Q30 = imp;
      await clickQuarter(page, 1);
      result.importNode22Q30.next = await waitState(page, imp.after.q + 1);
      result.importNode22Q30.next.luis = await page.evaluate(() => { const m = G.pool && G.pool[50146]; return m ? { nm: m.nm, lv: m.lv, out: m.out || null } : null; });
    }

    // 7. Negative controls: invalid JSON and a newer save version leave the current career untouched.
    result.badImports = [];
    result.badImports.push(await badImport(page, "{not valid json", "bad-malformed"));
    result.badImports.push(await badImport(page, JSON.stringify({ app: "republic", v: 999, G: {}, R: 1 }), "bad-newer-version"));

    result.pageStateAtEnd = await state(page);
    result.consoleErrorsCount = result.consoleErrors.length;
    result.pageErrorsCount = result.pageErrors.length;
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
  jsonWrite(outFile, result);
  const small = { ...result, mathBrowser: undefined, nodeMathReference: undefined };
  process.stdout.write(JSON.stringify(small, null, 1) + "\n");
})().catch(e => { console.error(e && e.stack || e); server.close(); process.exit(1); });
