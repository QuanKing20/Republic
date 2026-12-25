"use strict";
// Run from checkout with node candidate-qa/preview-resource-coverage.cjs [--browser]
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "../desktop-preview");
const {start} = require(path.join(root, "tools/runtime-profile/launch.cjs"));

async function check() {
  const app = start(root, {desktop: true, testPort: 49177});
  await app.listen();
  try {
    const response = await fetch(app.url);
    assert.equal(response.status, 200);
    const html = (await response.text()).replace(/<!--[\s\S]*?-->/g, "");
    const refs = new Set();
    for (const [tag] of html.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*>/gi)) {
      const match = tag.match(/\s(?:href|src)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
      if (!match) continue;
      const url = new URL(match[1] || match[2] || match[3], response.url);
      if (url.origin === app.origin) refs.add(url.href);
    }
    assert.ok(refs.has(app.origin + "/src/main.js"), "No main script found");
    const failures = [];
    for (const href of refs) {
      const r = await fetch(href, {redirect:"manual"});
      const type = r.headers.get("content-type") || "";
      const name = new URL(href).pathname;
      if (r.status !== 200 || !(await r.arrayBuffer()).byteLength ||
          (name.endsWith(".js") && !type.includes("javascript")) ||
          (name.endsWith(".css") && !type.includes("text/css"))) {
        failures.push({name, status:r.status, type});
      }
    }
    console.log(app.receipt, refs.size, "local references", failures);
    assert.deepEqual(failures, []);
    if (process.argv.includes("--browser")) {
      const fs = require("node:fs");
      const {chromium} = require("playwright-core");
      const executablePath = process.env.REPUBLIC_BROWSER || [
        chromium.executablePath(), "/usr/bin/google-chrome", "/usr/lib/chromium/chromium",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ...[process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA]
          .filter(Boolean).map(dir => path.join(dir, "Google/Chrome/Application/chrome.exe"))
      ].find(p => fs.existsSync(p));
      const browser = await chromium.launch(executablePath ? {executablePath} : {});
      try {
        const page = await browser.newPage();
        const errors = [];
        page.on("pageerror", e => errors.push(e.message));
        await page.goto(app.url, {waitUntil:"load"});
        assert.deepEqual(await page.evaluate(() => [
          typeof window.slTick, window.__ch151Focus,
          [...document.styleSheets].some(s => s.href?.endsWith("/src/ch151-focus.css"))
        ]), ["function", true, true]);
        await page.getByRole("button", {name:/New career/i}).first().waitFor({state:"visible", timeout:10000});
        assert.deepEqual(errors, []);
        console.log("PASS", browser.version(), "New career visible, storyline script, focus helper and stylesheet loaded");
      } finally { await browser.close(); }
    }
  } finally {
    app.server.close();
    app.server.closeAllConnections();
  }
}
check().catch(e => { console.error(e.message); process.exitCode = 1; });
