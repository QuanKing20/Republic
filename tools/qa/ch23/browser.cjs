"use strict";
// CH23 Chromium compatibility worker. Loads the corrected UMD module with plain script tags (no shim).
const fs = require("node:fs"), http = require("node:http"), path = require("node:path");
const argv = Object.fromEntries(process.argv.slice(2).map(x => { const m = /^--([^=]+)=(.*)$/.exec(x); if (!m) throw Error("bad arg " + x); return [m[1], m[2]]; }));
if (!argv.chromium || !argv.out) throw Error("usage: node browser.cjs --chromium=EXE --out=JSON");
const rulesPath = path.join(__dirname, "rules.cjs"), vectorsPath = path.join(__dirname, "vectors.cjs"), probePath = path.join(__dirname, "probe.cjs"), oldPath = path.join(__dirname, "../ch14/rules.cjs");
async function run() {
  const { chromium } = require("playwright");
  const server = http.createServer((req, res) => {
    if (req.url === "/") { res.setHeader("content-type", "text/html; charset=utf-8"); res.end("<!doctype html><meta charset=\"utf-8\"><title>CH23</title><body></body>"); return; }
    if (req.url === "/favicon.ico") { res.statusCode = 204; res.end(); return; }
    const files = { "/rules.js": rulesPath, "/vectors.js": vectorsPath, "/probe.js": probePath, "/ch14-rules.js": oldPath };
    const file = files[req.url];
    if (!file) { res.statusCode = 404; res.end("no"); return; }
    res.setHeader("content-type", "application/javascript; charset=utf-8"); res.end(fs.readFileSync(file));
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: argv.chromium, headless: true });
  const chromiumVersion = browser.version();
  try {
    const page = await browser.newPage();
    const consoleErrors = [], pageErrors = [];
    page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
    page.on("pageerror", e => pageErrors.push(String(e.message || e)));
    await page.goto(base + "/");
    const features = await page.evaluate(() => ({ secureContext: window.isSecureContext, subtle: !!(window.crypto && window.crypto.subtle), requireType: typeof window.require, moduleType: typeof window.module }));
    const beforeOld = pageErrors.length;
    let oldLoad;
    try { await page.addScriptTag({ url: base + "/ch14-rules.js" }); }
    catch (e) { pageErrors.push(String(e.message || e)); }
    await new Promise(r => setTimeout(r, 50));
    const oldErrors = pageErrors.slice(beforeOld);
    pageErrors.length = beforeOld;
    oldLoad = { ok: oldErrors.length === 0, error: oldErrors.join(" | ").replace(/\s+/g, " ").slice(0, 300) };
    await page.addScriptTag({ url: base + "/vectors.js" });
    await page.addScriptTag({ url: base + "/rules.js" });
    await page.addScriptTag({ url: base + "/probe.js" });
    const result = await page.evaluate(async () => {
      const probe = window.CH23Probe.run(window.RepublicPortableRules, window.CH23Vectors);
      const webCrypto = [];
      const enc = new window.TextEncoder();
      for (const h of window.CH23Vectors.hashStrings) {
        const buf = await window.crypto.subtle.digest("SHA-256", enc.encode(h.value));
        const hex = Array.from(new Uint8Array(buf), x => x.toString(16).padStart(2, "0")).join("");
        webCrypto.push({ name: h.name, digest: hex, sync: window.RepublicPortableRules.hash(h.value), match: hex === window.RepublicPortableRules.hash(h.value) });
      }
      return { version: window.RepublicPortableRules.version, probe, webCrypto, hasNodeRequire: typeof require !== "undefined", globalName: typeof window.RepublicPortableRules };
    });
    const out = { browser: "chromium", chromiumVersion, executable: argv.chromium, ...features, oldLoad, consoleErrors, pageErrors, ...result };
    fs.mkdirSync(path.dirname(argv.out), { recursive: true });
    fs.writeFileSync(argv.out, JSON.stringify(out, null, 1) + "\n");
    console.log("browser", result.version, "errors", consoleErrors.length, pageErrors.length, "oldLoad", oldLoad.ok, "webCrypto", result.webCrypto.every(x => x.match));
  } finally { await browser.close(); server.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
