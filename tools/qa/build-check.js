// Boot check for the packaged build: opens dist/Republic/index.html by file://,
// starts a career, renders the Office and fails on any page error or a missing
// portrait. Run after `node tools/package.js`.
"use strict";
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const ROOT = path.resolve(__dirname, "..", "..");
const ENTRY = path.join(ROOT, "dist", "Republic", "index.html");

(async () => {
  if (!fs.existsSync(ENTRY)) { console.error("no packaged build at " + ENTRY); process.exit(1); }
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", e => errors.push(String(e).slice(0, 200)));
  await p.goto("file:///" + ENTRY.split(path.sep).join("/"));
  await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await p.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; for (let i = 0; i < 9; i++) tick(1); tab = "Office"; render();
  });
  await p.waitForFunction(() => document.querySelector("main.view [data-off], main.view .office-head-portrait img"));
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(i => i.decode ? i.decode().catch(() => {}) : null));
  });
  const out = await p.evaluate(() => {
    const img = document.querySelector(".office-head-portrait img");
    return { rev: typeof REV === "string" ? REV : null, office: !!document.querySelector("main.view [data-off], main.view .office-front"),
      portrait: img ? { src: img.getAttribute("src"), w: img.naturalWidth } : null,
      files: [...document.querySelectorAll("script[src]")].length };
  });
  fs.mkdirSync(path.join(ROOT,"qa","screenshots","build"),{recursive:true});
  await p.screenshot({ path: path.join(ROOT, "qa", "screenshots", "build", "dist-office.png") });
  await b.close();
  const ok = out.office && out.portrait && out.portrait.w > 0 && !errors.length;
  console.log(ok ? "BUILD OK" : "BUILD FAILED", JSON.stringify({ ...out, errors }));
  process.exit(ok ? 0 : 1);
})();
