"use strict";
// Verify one Courts or Justice comparison pack before the owner is asked to look at it.
//
// Checks, in order: the candidate contract is complete, every image exists and no two are the same picture, the
// studio page is blind (no direction names, no "base"), nothing leaves the machine, the built page has no errors,
// and each candidate's own control still drives the model through the game's handlers.
//
//   node tools/qa/art-director/verify-workspace-pack.js --pack=qa-report/art-director/pack-courts --screen=Courts
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { chromium } = require("playwright");

const ROOT = process.cwd();
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };
const PACK = arg("pack", "qa-report/art-director/pack-courts");
const SCREEN = arg("screen", "Courts");
const DIRS = ["A", "B", "C", "D", "E", "F"];
const spec = { Courts: { file: "courts", global: "COURTPROTO" }, Justice: { file: "justice", global: "JUSTPROTO" } }[SCREEN];
if (!spec) { console.error("--screen must be Courts or Justice"); process.exit(1); }
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const abs = p => path.resolve(ROOT, p);

// Words that would give the answer away. They are the direction names, the internal ids and the old studio's labels.
const LEAKS = ["courtroom", "casebook", "bench strategy", "docket ledger", "seat succession", "doctrine atlas",
  "operations board", "official report", "analyst", "public safety ledger", "community brief", "policy lab",
  "cv-", "jv-", "data-cv", "data-jv", "base.png", "variant", "direction"];

(async () => {
  const problems = [];
  const gallery = JSON.parse(fs.readFileSync(path.join(abs(PACK), "candidates.json"), "utf8"));
  const structure = JSON.parse(fs.readFileSync(path.join(abs(PACK), "structure.json"), "utf8"));
  const studio = JSON.parse(fs.readFileSync(path.join(abs(PACK), "studio.json"), "utf8"));
  const manifest = JSON.parse(fs.readFileSync(path.join(abs(PACK), "manifest.json"), "utf8"));

  if (gallery.screen !== SCREEN) problems.push("candidates.json is for " + gallery.screen);
  if (gallery.candidates.length !== 6) problems.push("expected six candidates, found " + gallery.candidates.length);
  const ids = gallery.candidates.map(c => c.id).sort().join("");
  if (ids !== DIRS.join("")) problems.push("candidate ids are " + ids);
  const hashes = new Map();
  for (const c of gallery.candidates) {
    if (!fs.existsSync(abs(c.image))) { problems.push("missing candidate image " + c.image); continue; }
    const h = sha(abs(c.image));
    if (hashes.has(h)) problems.push("candidates " + hashes.get(h) + " and " + c.id + " are the same picture");
    hashes.set(h, c.id);
    if (c.facts && !(c.facts.differencePercent > structure.noiseFloorPercent)) problems.push("candidate " + c.id + " is inside the noise floor");
  }
  if (structure.rejected.length) problems.push("the builder rejected " + structure.rejected.length + " candidate(s): " + JSON.stringify(structure.rejected));
  if (structure.pageErrors.length) problems.push("capture page errors: " + structure.pageErrors.join(" | "));
  for (const d of DIRS) {
    const f = structure.functional[d];
    if (!f || !f.found) problems.push("candidate " + d + " has no action control");
    else if (!f.acted) problems.push("candidate " + d + "'s action did not change the model");
    const a = structure.accessibility[d];
    if (!a) problems.push("candidate " + d + " has no accessibility record");
    else if (a.lowContrastTotal || a.unnamed || a.noAlt || a.missingHandlers.length) problems.push("candidate " + d + " failed accessibility");
  }
  const copies = studio.decisions.flatMap(d => [d.leftCopy, d.rightCopy]);
  const missing = copies.filter(c => !fs.existsSync(abs(c)));
  if (missing.length) problems.push(missing.length + " studio copies missing");
  if (studio.decisions.some(d => d.leftSha === d.rightSha)) problems.push("a studio pair shows the same image twice");
  if (studio.decisions.length !== manifest.comparisons.length) problems.push("studio has " + studio.decisions.length + " decisions for " + manifest.comparisons.length + " comparisons");
  const distinctCopies = new Set(copies.map(c => sha(abs(c))));
  if (distinctCopies.size < 6) problems.push("only " + distinctCopies.size + " distinct images across the pack");

  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const reqs = [], errors = [];
  p.on("request", r => reqs.push(r.url()));
  p.on("pageerror", e => errors.push(e.message));
  await p.goto("file://" + path.join(abs(PACK), "index.html").split(path.sep).join("/"));
  await p.waitForTimeout(400);
  const blind = await p.evaluate(leaks => {
    const t = document.body.innerText.toLowerCase();
    return {
      total: (t.match(/comparison \d+ of (\d+)/) || [])[1] || null,
      leaks: leaks.filter(w => t.includes(w)),
      images: [...document.images].filter(i => i.naturalWidth > 0).length
    };
  }, LEAKS);
  if (!blind.total) problems.push("the studio page does not state its comparison count");
  if (Number(blind.total) !== studio.decisions.length) problems.push("the page shows " + blind.total + " of " + studio.decisions.length + " comparisons");
  if (blind.leaks.length) problems.push("the page leaks " + JSON.stringify(blind.leaks));
  if (blind.images !== 2) problems.push("the first comparison has " + blind.images + " loaded images");
  const external = reqs.filter(u => !u.startsWith("file://"));
  if (external.length) problems.push(external.length + " external request(s)");

  // Independent functional check on the real game: inject each candidate and press its own control.
  await p.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await p.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await p.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    for (let i = 0; i < 16; i++) tick(1);
    G.en = null; PRO = null; HLP = 0; MNU = 0;
    G.off = 2; syncSeat(); setExec("pres", G.me);
    G.ct.sc.F[1] = null; G.ct.vac = [{ lv: "F", i: 1, q: G.n.q - 9 }]; ctBench();
    CTV = "F"; CTC = null; tab = "Courts"; render();
  });
  await p.addStyleTag({ path: path.join(__dirname, "prototypes", spec.file + ".css") });
  await p.addScriptTag({ path: path.join(__dirname, "prototypes", spec.file + ".js") });
  const functional = {};
  for (const d of DIRS) {
    functional[d] = await p.evaluate(({ g, dir, screen }) => {
      window[g].render(dir);
      const view = document.querySelector("main.view");
      const btn = [...view.querySelectorAll("[onclick]")].find(el => {
        const code = el.getAttribute("onclick") || "";
        return screen === "Courts" ? /^CTC=/.test(code) : /^jDraft\(/.test(code);
      });
      if (!btn) return { found: false, acted: false };
      if (screen === "Courts") CTC = null; else TXT = "";
      const before = screen === "Courts" ? String(CTC) : String(TXT || "");
      btn.click();
      const after = screen === "Courts" ? String(CTC) : String(TXT || "");
      tab = screen; render(); window[g].render(dir);
      return { found: true, acted: before !== after };
    }, { g: spec.global, dir: d, screen: SCREEN });
    if (!functional[d].found || !functional[d].acted) problems.push("independent check failed for candidate " + d);
    if (SCREEN === "Courts") {
      const jur = await p.evaluate(({ g, dir }) => {
        window[g].render(dir);
        const btn = [...document.querySelectorAll("main.view [onclick]")].find(el => {
          const code = el.getAttribute("onclick") || "";
          const target = (code.match(/^CTV='([FS])'/) || [])[1];
          return target && target !== CTV;
        });
        if (!btn) return { found: false, acted: false };
        const before = CTV; btn.click(); const after = CTV;
        tab = "Courts"; render(); window[g].render(dir);
        return { found: true, acted: before !== after };
      }, { g: spec.global, dir: d });
      functional[d].jurisdiction = jur;
      if (!jur.found || !jur.acted) problems.push("candidate " + d + " lost the federal/state court switch");
    }
  }
  await b.close();

  const out = {
    pack: PACK, screen: SCREEN,
    candidates: gallery.candidates.length, comparisons: studio.decisions.length,
    distinctImages: distinctCopies.size,
    blindLeaks: blind.leaks, loadedImages: blind.images,
    network: { total: reqs.length, external: external.length },
    pageErrors: errors, functional,
    problems
  };
  console.log(JSON.stringify(out, null, 1));
  process.exitCode = problems.length ? 1 : 0;
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
