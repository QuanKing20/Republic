"use strict";
// SAVE-INTEGRITY-INDEPENDENT-REVIEW — the real page.
//
//   NODE_PATH=<playwright> node tools/qa/save-review/page-check.js --app=<worktree> [--expect=fail]
//
// Opens the checkout's own index.html, builds a governorship in the page, saves, reloads the page and loads that save,
// then compares the two save texts and reads the Office screen. Also does it once with a stale district (no level), the
// shape the defect produced, and once with no district at all.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");

const arg = (k, d) => { const i = process.argv.findIndex(x => x.startsWith("--" + k + "=")); return i < 0 ? d : process.argv[i].split("=").slice(1).join("="); };
const APP = path.resolve(arg("app", path.join(__dirname, "..", "..", "..")));
const EXPECT = arg("expect", "pass");
const OUT = path.join(__dirname, "..", "art-critic", "evidence");
const SHOTS = path.join(__dirname, "..", "..", "..", "qa-report", "art-critic", "save-review");

const BUILD = `(() => {
  newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"});
  G.intro=0;G.plat=['edu','hlt'];G.inbox=[];G.en=null;G.cap=4;
  G.off=1;setExec('gov',G.me);
  for(let i=0;i<3;i++){tick(1);if(G.en)G.en.seen=1}
  G.en=null;G.cap=4;
  tab="Office";render();
  return saveText();
})()`;

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--allow-file-access-from-files"] });
  const errors = [];
  const rows = [];
  const check = (name, ok, detail) => { rows.push({ name, pass: !!ok, detail }); };
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", e => errors.push(String(e.message).slice(0, 160)));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });

  await page.goto("file:///" + APP.replace(/\\/g, "/") + "/index.html");
  await page.waitForFunction(() => typeof newGame === "function" && typeof saveText === "function");
  const saved = await page.evaluate(BUILD);
  const district = await page.evaluate("JSON.stringify({lv:G.me.dst&&G.me.dst.lv,nm:G.me.dst&&G.me.dst.nm,sw:G.me.dst&&G.me.dst.sw})");
  const officeText = await page.evaluate("document.querySelector('.shell').innerText.replace(/\\s+/g,' ')");
  await page.screenshot({ path: path.join(SHOTS, "governor-office.png"), animations: "disabled", caret: "hide" });

  // reload the page, as a player does, then load the save
  await page.reload();
  await page.waitForFunction(() => typeof loadText === "function");
  const loaded = await page.evaluate(t => loadText(t), saved);
  const after = await page.evaluate("saveText()");
  check("page/loads", loaded, { loaded });
  check("page/bytes", after === saved, { equal: after === saved, before: saved.length, after: after.length });
  check("page/district-named", /all of Ohio/.test(await page.evaluate("G.me.dst&&G.me.dst.nm||''")), { nm: await page.evaluate("G.me.dst&&G.me.dst.nm") });
  check("page/office-screen", /Ohio/.test(officeText), { sample: officeText.slice(0, 200) });

  // a stale district (no level) must not be rewritten by the load
  // A real older save carries the same district in every copy of the player; JSON writes the player once per place, so
  // the fixture edits every copy and not only G.me.dst (a single edit builds a save the game never writes).
  const stale = await page.evaluate(t => { const x = JSON.parse(t); const nm = x.G.me.dst && x.G.me.dst.nm; const walk = o => { if (!o || typeof o !== "object") return; if (o.dst && nm && o.dst.nm === nm) delete o.dst.lv; for (const k in o) walk(o[k]); }; walk(x.G); return JSON.stringify(x); }, saved);
  await page.evaluate(t => { const ok = loadText(t); return ok; }, stale);
  const staleAfter = await page.evaluate("saveText()");
  const staleDiff = await page.evaluate(([a, b]) => {
    const A = JSON.parse(a).G, B = JSON.parse(b).G, out = [];
    const walk = (x, y, p) => { if (out.length >= 6 || x === y) return; if (x && y && typeof x === "object" && typeof y === "object") { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { if (out.length >= 6) return; walk(x[k], y[k], p + "." + k); } return; } out.push(p + ": " + JSON.stringify(x) + " -> " + JSON.stringify(y)); };
    walk(A, B, "G"); return out;
  }, [stale, staleAfter]);
  check("page/stale-not-rewritten", staleAfter === stale, { equal: staleAfter === stale, lv: await page.evaluate("G.me.dst&&G.me.dst.lv"), diff: staleDiff });
  const reconciled = await page.evaluate("(() => { tick(1); if(G.en)G.en.seen=1; return JSON.stringify({lv:G.me.dst&&G.me.dst.lv,nm:G.me.dst&&G.me.dst.nm,sw:G.me.dst&&G.me.dst.sw,match:G.me.dst&&G.me.dst.lv===G.off}); })()");
  check("page/stale-reconciled", JSON.parse(reconciled).match, JSON.parse(reconciled));

  // a save with no district at all still loads and gets one
  const bare = await page.evaluate(t => { const x = JSON.parse(t); const nm = x.G.me.dst && x.G.me.dst.nm; const walk = o => { if (!o || typeof o !== "object") return; if (o.dst && nm && o.dst.nm === nm) { delete o.dst; delete o.dst0; } for (const k in o) walk(o[k]); }; walk(x.G); return JSON.stringify(x); }, saved);
  const bareOk = await page.evaluate(t => loadText(t), bare);
  const bareDistrict = await page.evaluate("(() => ({lv:G.me.dst&&G.me.dst.lv,nm:G.me.dst&&G.me.dst.nm,dl:G.me.dl}))()");
  check("page/no-district-loads", bareOk && bareDistrict.lv === 1, { ok: bareOk, district: bareDistrict });

  // the page reads the district in the Office screen and names the state
  await page.evaluate("tab='Office';render()");
  const officeAfter = await page.evaluate("document.querySelector('.shell').innerText.replace(/\\s+/g,' ')");
  check("page/office-after", /all of Ohio|Ohio/.test(officeAfter), { sample: officeAfter.slice(0, 240) });
  check("page/no-errors", errors.length === 0, { errors: errors.slice(0, 4) });

  const hash = (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: APP }).toString().trim(); } catch (e) { return ""; } })();
  const pass = rows.filter(r => !r.pass).length === 0;
  const report = { schema: "republic.save-review.page/1", head: hash, expect: EXPECT, verdict: pass ? "pass" : "fail", district: JSON.parse(district), reconciled: JSON.parse(reconciled), rows, pageErrors: errors, at: new Date().toISOString() };
  fs.mkdirSync(OUT, { recursive: true });
  const tag = (EXPECT === "fail" ? "negative-" : "") + (hash || "worktree").slice(0, 8);
  fs.writeFileSync(path.join(OUT, "save-review-page-" + tag + ".json"), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ head: hash.slice(0, 12), verdict: report.verdict, failed: rows.filter(r => !r.pass).map(r => r.name + ": " + JSON.stringify(r.detail).slice(0, 160)), district: report.district, reconciled: report.reconciled, pageErrors: errors.length }, null, 1));
  await browser.close();
  process.exitCode = EXPECT === "fail" ? (pass ? 3 : 0) : (pass ? 0 : 1);
})().catch(e => { console.error(e && e.stack || e); process.exit(2); });
