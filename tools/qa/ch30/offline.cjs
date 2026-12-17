"use strict";
// CH30 offline launch probe on a fresh package extraction: START HERE gallery, offline Game load, save/load roundtrip and legacy import.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const args = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
if (!args.extract || !args.out) { console.error("usage: offline.cjs --extract= --out= [--legacy=]"); process.exit(2); }
const root = path.resolve(args.extract);
const legacy = args.legacy && fs.existsSync(args.legacy) ? fs.readFileSync(args.legacy, "utf8") : null;
(async () => {
  const b = await chromium.launch({ args: ["--disable-gpu"] }), ctx = await b.newContext({ offline: true, viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  const errors = [], httpRequests = [];
  p.on("pageerror", e => errors.push("pageerror: " + e.message));
  p.on("console", e => { if (e.type() === "error") errors.push("console: " + e.text()); });
  p.on("request", r => { if (/^https?:/i.test(r.url())) httpRequests.push(r.url()); });
  const out = { extract: root, offline: true, node: process.version, browser: await b.version() };
  try {
    await p.goto(pathToFileURL(path.join(root, "START HERE.html")).href);
    out.gallery = await p.evaluate(async () => {
      const all = [...document.images], withSrc = all.filter(i => i.getAttribute("src"));
      await Promise.all(withSrc.map(i => i.decode ? i.decode().catch(() => {}) : null));
      const gameLinks = [...document.querySelectorAll('a[href*="Game/index.html"]')].length;
      return { title: document.title, images: all.length, emptySrcImages: all.length - withSrc.length, loadedImages: withSrc.length, brokenImages: withSrc.filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute("src")), gameLinks, scrollWidth: document.body.scrollWidth, innerWidth };
    });
    await p.goto(pathToFileURL(path.join(root, "Game/index.html")).href + "?look=original");
    await p.waitForFunction(() => typeof newGame === "function" && typeof saveText === "function" && typeof loadText === "function");
    out.game = await p.evaluate((legacyText) => {
      const res = {};
      newGame({ st: "OH", pt: "D", sd: 41, ix: -40, se: "comp", nm: "Offline Check", start: "office" });
      if (typeof G !== "undefined" && G) { G.intro = 0; }
      res.globals = { newGame: typeof newGame, saveText: typeof saveText, loadText: typeof loadText, render: typeof render };
      res.bodyText = document.body.innerText.length;
      const t0 = saveText(); res.t0 = { len: t0.length, head: t0.slice(0, 40) };
      res.loadStart = !!loadText(t0); res.sameAfterStart = saveText() === t0;
      try { if (typeof tick === "function") tick(1); } catch (e) { res.tickError = String(e && e.message || e); }
      const t1 = saveText(); res.t1 = { len: t1.length, sameAsT0: t1 === t0, q: (typeof G !== "undefined" && G) ? G.q : null };
      res.loadAfterTick = !!loadText(t1); res.sameAfterTick = saveText() === t1;
      if (legacyText) {
        try {
          res.legacyLoaded = !!loadText(legacyText);
          res.legacySaveLen = saveText().length;
          res.legacyMe = (typeof G !== "undefined" && G && G.me) ? G.me.nm : null;
          res.legacyQ = (typeof G !== "undefined" && G) ? G.q : null;
          res.legacyReload = !!loadText(saveText());
        } catch (e) { res.legacyError = String(e && e.message || e); }
      }
      return res;
    }, legacy);
    out.errors = errors; out.httpRequests = httpRequests;
    out.ok = errors.length === 0 && httpRequests.length === 0 && out.gallery.brokenImages.length === 0 && out.game.sameAfterStart && out.game.sameAfterTick && (!legacy || !!out.game.legacyLoaded);
  } catch (e) { out.fatal = String(e && e.stack || e); out.errors = errors; out.httpRequests = httpRequests; out.ok = false; }
  fs.writeFileSync(args.out, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ ok: out.ok, gallery: out.gallery, game: out.game, errors: out.errors, httpRequests: out.httpRequests, fatal: out.fatal }));
  await b.close();
  process.exitCode = out.ok ? 0 : 1;
})();
