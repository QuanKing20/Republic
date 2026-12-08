#!/usr/bin/env node
"use strict";
// Content-coherence audit: opens the real game, produces a set of career states through the game's own
// entry points, renders every workspace in each state, and checks what the screen *claims* against the
// state it was rendered from.
//
//   node tools/qa/content-audit.js                       every state x every tab
//   node tools/qa/content-audit.js --states=citizen,former --tabs=Office,Stories
//   node tools/qa/content-audit.js --selftest            rules against labelled fixtures, no browser
//   node tools/qa/content-audit.js --root=DIR            audit another checkout
//
// Exit 0 only with no high/medium finding, complete coverage and no page errors. Writes
// qa-report/content/content-findings.json and .md (git-ignored).
const fs = require("node:fs"), path = require("node:path");
const C = require("./content/coherence");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { verifiedPackage, hashFile } = require("./visual/design-evidence");
const ROOT = path.resolve(__dirname, "../..");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };
const ROOTDIR = path.resolve(arg("root") || ROOT);
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report/content"));
const CAREERS = "citizen,organizer,legislator,governor,president,former".split(",");
const STATES = String(arg("states") || CAREERS.join(",")).split(",").map(s => s.trim()).filter(Boolean);
const TABS = arg("tabs") ? String(arg("tabs")).split(",").map(s => s.trim()).filter(Boolean) : null;

// ---- fixture calibration: the rules must find these and must abstain on their twins -------------
const FIX = {
  defects: [
    { id: "F1", screen: "Stories", state: "citizen", facts: { off: -1, cit: 1, held: 0 }, blocks: p("None of it is automatic and a comeback is never guaranteed. You begin with nothing but a plan.", 120) , expect: "career.never-held-comeback" },
    { id: "F2", screen: "Office", state: "former", facts: { off: -1, cit: 0, held: 1 }, blocks: p("You represent the twelfth district and your constituents write every week.", 120), expect: "career.out-of-office-office-claim" },
    { id: "F3", screen: "Office", state: "legislator", facts: { off: 0, cit: 0, held: 1 }, blocks: p("You hold no office. The next election is in two years and nobody knows your name.", 120), expect: "career.in-office-no-office-claim" },
    { id: "F4", screen: "Press", state: "citizen", facts: { off: -1, cit: 1, held: 0 }, blocks: p("Name recognition: 41%. Favorability: 12%.", 120), expect: "number.unscoped-measure" },
    { id: "F5", screen: "Economy", state: "legislator", facts: { off: 0, cit: 0, held: 1 }, blocks: p("Unemployment is NaN% and average pay is $undefinedk this quarter.", 120), expect: "text.placeholder" },
    { id: "F6", screen: "History", state: "legislator", facts: { off: 0, cit: 0, held: 1 }, blocks: [{ tag: "p", text: "The chamber scheduled the bill for a floor vote in the spring session." }, { tag: "p", text: "The chamber scheduled the bill for a floor vote in the spring session." }], expect: "content.repeat-sentence" },
    { id: "F7", screen: "Justice", state: "legislator", facts: { off: 0, cit: 0, held: 1 }, blocks: [{ tag: "p", text: "Nothing yet." }], expect: "content.empty-screen" },
    { id: "F8", screen: "Stories", state: "citizen", facts: { off: -1, cit: 1, held: 0 }, blocks: [{ tag: "h3", text: "Out of office: what now?" }, { tag: "figcaption", text: "Illustrative setting \u00b7 Rebuilding" }, { tag: "p", text: "The signatures, your state's rule and the filing deadline are tracked on Elections. This file reports the situation." }], expect: "career.never-held-office-label" },
  ],
  clean: [
    { id: "C1", screen: "Office", state: "former", facts: { off: -1, cit: 0, held: 1 }, blocks: p("Your comeback begins with the record you kept. You hold no office, and the next election is in two years.", 200) },
    { id: "C2", screen: "Office", state: "legislator", facts: { off: 0, cit: 0, held: 1 }, blocks: p("You represent the twelfth district; your constituents write about schools and transit.", 200) },
    { id: "C3", screen: "Office", state: "citizen", facts: { off: -1, cit: 1, held: 0 }, blocks: p("You hold no office. Nobody knows your name yet, so the quarters before the filing window are for building a base.", 220) },
    { id: "C4", screen: "Press", state: "citizen", facts: { off: -1, cit: 1, held: 0 }, blocks: p("Name recognition: 41% of district voters (n=600, margin 4 points). Favorability: 12% among the same sample.", 220) },
    { id: "C5", screen: "Economy", state: "legislator", facts: { off: 0, cit: 0, held: 1 }, blocks: p("Unemployment is 4.2% and average pay is $61.5k this quarter, below the national 4.4%.", 200) },
    // the same title and chip are correct for a former official
    { id: "C6", screen: "Stories", state: "former", facts: { off: -1, cit: 0, held: 1 }, blocks: [{ tag: "h3", text: "Out of office: what now?" }, { tag: "p", text: "The seat belongs to someone else. Standing comes from colleagues who remember you and voters who see you at work, and the next election is the next chance." }] },
    // a newspaper article quotes what was printed at the time: it is not a live claim
    { id: "C7", screen: "Office", state: "former", facts: { off: -1, cit: 0, held: 1 }, blocks: [{ tag: "h4", text: "Welcome to Ohio", quote: true }, { tag: "p", quote: true, text: "You hold a seat in the 99-member State House. Draft a bill, build trust, then advance time." }, { tag: "p", text: "You hold no office. The next general election is Q4 2028, and your comeback begins with the record you kept." }] },
    // two separate records with the same legal basis are data, not a template printed twice
    { id: "C8", screen: "Office", state: "governor", facts: { off: 1, cit: 0, held: 1 }, blocks: [{ tag: "p", box: 1, text: "no statute covers this; inherent powers only; issued through notice and comment" }, { tag: "p", box: 2, text: "no statute covers this; inherent powers only; issued through notice and comment" }, { tag: "p", text: "Each order costs a schedule slot and binds the agencies that carry it out this quarter." }] },
  ],
};
function p(text, n) {
  return [{ tag: "p", text }, { tag: "p", text: "The chamber is in session and the calendar is set for the spring, with two bills waiting on a chair." }];
}

function selftest() {
  const rows = [], problems = [];
  for (const f of FIX.defects) {
    const got = C.checkScreen(f).map(x => x.check);
    const ok = got.includes(f.expect);
    rows.push({ fixture: f.id, kind: "defect", expect: f.expect, got: [...new Set(got)], ok });
    if (!ok) problems.push(`${f.id}: expected ${f.expect}, got ${JSON.stringify([...new Set(got)])}`);
  }
  for (const f of FIX.clean) {
    const got = C.checkScreen(f);
    const ok = got.length === 0;
    rows.push({ fixture: f.id, kind: "control", expect: "no finding", got: got.map(x => x.check), ok });
    if (!ok) problems.push(`${f.id}: clean control produced ${JSON.stringify(got.map(x => x.check + " :: " + x.text.slice(0, 60)))}`);
  }
  const defects = FIX.defects.length, clean = FIX.clean.length;
  const recall = rows.filter(r => r.kind === "defect" && r.ok).length / defects;
  const cleanRate = clean ? rows.filter(r => r.kind === "control" && r.ok).length / clean : 1;
  console.log(`content calibration: ${rows.filter(r => r.ok).length}/${rows.length} correct · recall ${recall} · controls clean ${cleanRate}`);
  for (const r of rows) console.log(`  ${r.ok ? "ok  " : "FAIL"} ${r.fixture} ${r.kind} ${r.expect} -> ${JSON.stringify(r.got)}`);
  for (const p of problems) console.log("  " + p);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "calibration.json"), JSON.stringify({ schema: "republic.content.calibration/1", rows, recall, cleanRate, problems }, null, 1) + "\n");
  return problems.length ? 1 : 0;
}

// ---- the game: one state per fresh page, every tab extracted ------------------------------------
const SETUP = function (name) {
  const base = { st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"] };
  const mk = extra => newGame(Object.assign({}, base, extra));
  if (name === "citizen" || name === "organizer") mk({ start: name }); else mk({ start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.en = null; PRO = null; HLP = 0; MNU = 0;
  if (typeof CD !== "undefined" && CD) CD.ask = null;
  for (let i = 0; i < (name === "citizen" || name === "organizer" ? 3 : 5); i++) tick(1);
  if (name === "governor") { G.off = 1; syncSeat(); setExec("gov", G.me); }
  if (name === "president") { G.off = 2; syncSeat(); setExec("pres", G.me); }
  let how = "newGame";
  if (name === "former") {
    how = "engine resignation";
    if (G.off < 0) throw Error("Resignation fixture must begin in office");
    res();
    if (G.off >= 0) throw Error("Scripted resignation did not vacate the office");
  }
  G.inbox = []; tab = "Office"; render();
  return { how, off: G.off, held: !!G.me.held, cit: G.me.cit || 0, q: G.n.q, nm: G.me.nm };
};

const EXTRACT = function (screen) {
  tab = screen; render();
  const main = document.getElementById("main-content") || document.body;
  const sel = "h1,h2,h3,h4,p,li,summary,td,th,figcaption,dt,dd,blockquote";
  // the nearest record container: a list item, table row, article, order row or card. Duplication
  // is judged inside one of these; repetition between two records is measured, not gated.
  const REC = "article,li,tr,.row,.n,.office-row,.office-person,.office-choice,.person-card,.sxl,.c";
  const boxes = new Map();
  const boxOf = el => { let q = el.parentElement; while (q && q !== main) { if (q.matches && q.matches(REC)) { if (!boxes.has(q)) boxes.set(q, boxes.size + 1); return boxes.get(q); } q = q.parentElement; } return 0; };
  const blocks = [];
  for (const el of main.querySelectorAll(sel)) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const nested = [...el.querySelectorAll(sel)].some(k => (k.innerText || "").trim());
    if (nested && !/^H[1-4]$/.test(el.tagName)) continue;
    const text = (el.innerText || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    blocks.push({
      tag: el.tagName.toLowerCase(), text, cls: String(el.className || "").slice(0, 60),
      box: boxOf(el), quote: screen === "News" && !!el.closest(".press-edition .lead > p,.press-edition article,.press-edition .ed"),
    });
  }
  const controls = [...main.querySelectorAll("button,a")].filter(el => el.offsetParent).map(el => (el.innerText || "").replace(/\s+/g, " ").trim()).filter(Boolean);
  // Inline fragments that carry numbers, captions and labels: the prose rules never read them.
  // Control labels are measured as controls, so they are left out here.
  const inline = [];
  for (const el of main.querySelectorAll("small,span,b,strong,em,time,label,abbr")) {
    if (el.children.length && [...el.children].some(c => (c.innerText || "").trim())) continue;
    const ics = getComputedStyle(el); if (ics.display === "none" || ics.visibility === "hidden") continue;
    const ir = el.getBoundingClientRect(); if (!ir.width && !ir.height) continue;
    if (el.closest("button,a") || el.closest("#screen-reader,script,style")) continue;
    const it = (el.innerText || "").replace(/\s+/g, " ").trim(); if (!it) continue;
    inline.push({ tag: el.tagName.toLowerCase(), cls: String(el.className || "").slice(0, 40), text: it.slice(0, 200) });
  }
  const facts = {
    off: G.off, cit: G.me.cit || 0, held: !!G.me.held, q: G.n.q, nm: G.me.nm,
    office: typeof OFF === "function" ? OFF() : null, run: G.run,
  };
  return { blocks, controls, inline, facts, screen, state: null, heading: (main.querySelector("h1") || {}).innerText || "" };
};

(async () => {
  if (arg("selftest")) process.exitCode = selftest();
  if (arg("selftest") && !arg("game")) { if (!process.exitCode) console.log("content calibration PASS"); return; }
  if (!STATES.length || new Set(STATES).size !== STATES.length || STATES.some(s => !CAREERS.includes(s))) {
    throw Error("Choose distinct, known career states");
  }
  const git = args => execFileSync("git", args, { cwd: ROOTDIR, encoding: "utf8" }).trim();
  const revision = git(["rev-parse", "HEAD"]);
  if (arg("revision") && arg("revision") !== revision) throw Error("Content revision mismatch");
  const packaged = arg("package");
  if (packaged && (!arg("revision") || !arg("out") || fs.existsSync(OUT))) {
    throw Error("Packaged content evidence requires --revision and a fresh --out directory");
  }
  const packageRoot = path.join(OUT, "package");
  const pkg = packaged ? verifiedPackage(ROOTDIR, packageRoot) : null;
  const sources = [__filename, require.resolve("./content/coherence"), require.resolve("./visual/design-evidence")];
  const auditHashes = sources.map(hashFile);
  const url = pathToFileURL(path.join(pkg ? packageRoot : ROOTDIR, "index.html")).href;
  const { chromium } = require("playwright");
  const report = { schema: "republic.content.findings/1", revision, package: pkg, auditHashes, states: [], screens: [], findings: [], abstained: [], coverage: { expected: 0, complete: false, errors: [] }, metrics: {}, limitations: [] };
  const b = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb"] });
  report.browserVersion = b.version();
  const tabsWanted = TABS;
  let registry;
  try {
  for (const name of STATES) {
    const page = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, offline: true });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function", null, { timeout: 20000 });
    // a checkout that fails to boot is a coverage error, not a crash of the audit
    let setup = null;
    try { setup = await page.evaluate(SETUP, name); }
    catch (e) { report.coverage.errors.push(`${name}: setup failed: ${e.message}`); await page.close(); continue; }
    const all = await page.evaluate(() => TABS.map(t => t[0]));
    if (registry && JSON.stringify(registry) !== JSON.stringify(all)) throw Error("Inconsistent live workspace registry");
    registry = all;
    if (tabsWanted && (!tabsWanted.length || new Set(tabsWanted).size !== tabsWanted.length || tabsWanted.some(t => !all.includes(t)))) {
      throw Error("Choose distinct, known workspaces");
    }
    const tabs = tabsWanted ?? all;
    const per = { state: name, setup, tabs: tabs.length, screens: [] };
    for (const t of tabs) {
      const sc = await page.evaluate(EXTRACT, t);
      sc.state = name;
      sc.heading = String(sc.heading || "").trim();
      report.screens.push({ state: name, screen: t, facts: sc.facts, blocks: sc.blocks, controls: sc.controls, heading: sc.heading, metrics: C.screenMetrics(sc.blocks) });
      report.metrics.inline = (report.metrics.inline || 0) + (sc.inline || []).length;
      const out = C.checkScreen({ screen: t, state: name, facts: sc.facts, blocks: sc.blocks });
      out.push(...C.inlineHygiene(sc.inline, { screen: t, state: name, facts: sc.facts }));
      report.abstained.push(...(out.skipped || []).map(x => ({ ...x, screen: t, state: name })));
      report.findings.push(...out);
      per.screens.push(t);
    }
    report.states.push(per);
    report.coverage.errors.push(...errors.map(e => `${name}: ${e}`));
    await page.close();
  }
  } finally { await b.close(); }
  report.coverage.expected = STATES.length * (tabsWanted || registry || []).length;
  if (git(["rev-parse", "HEAD"]) !== revision || sources.map(hashFile).some((hash, i) => hash !== auditHashes[i]) ||
      (packaged && git(["status", "--porcelain", "--untracked-files=no"]))) {
    report.coverage.errors.push("Checkout revision or audit inputs changed during capture");
  }
  report.coverage.complete = report.coverage.expected > 0 && report.screens.length === report.coverage.expected &&
    report.states.length === STATES.length && !report.coverage.errors.length;

  // stable identity + dedupe, so a re-run compares like with like
  const seen = new Map();
  for (const f of report.findings) { const k = C.findingKey(f); if (!seen.has(k)) seen.set(k, { ...f, id: k, states: [f.state] }); else seen.get(k).states.push(f.state); }
  report.findings = [...seen.values()].sort((a, b) => C.rank(b.severity) - C.rank(a.severity) || a.check.localeCompare(b.check));

  // cross-state containment: how much of each tab is identical between states (context blindness)
  const byState = {};
  for (const s of report.screens) (byState[s.state] = byState[s.state] || {})[s.screen] = s.blocks;
  const pairs = [];
  for (let i = 0; i < STATES.length; i++) for (let j = i + 1; j < STATES.length; j++) {
    for (const t of (tabsWanted || Object.keys(byState[STATES[i]] || {}))) {
      const m = C.stateContainment(byState[STATES[i]] && byState[STATES[i]][t], byState[STATES[j]] && byState[STATES[j]][t]);
      if (m && m.share >= 0.8) pairs.push({ a: STATES[i], b: STATES[j], screen: t, ...m });
    }
  }
  report.metrics.containment = pairs.sort((x, y) => y.share - x.share).slice(0, 20);
  // repetition across separate records on one screen: reported as a measure, never as a finding
  report.metrics.repeatAcrossRecords = report.screens
    .map(s => ({ state: s.state, screen: s.screen, repeated: C.repeatAcrossRecords(s.blocks) }))
    .filter(x => x.repeated.length)
    .map(x => ({ state: x.state, screen: x.screen, count: x.repeated.length, top: x.repeated.slice(0, 3) }));
  report.metrics.byCheck = report.findings.reduce((m, f) => (m[f.check] = (m[f.check] || 0) + 1, m), {});
  report.metrics.bySeverity = report.findings.reduce((m, f) => (m[f.severity] = (m[f.severity] || 0) + 1, m), {});

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "content-findings.json"), JSON.stringify(report, null, 1) + "\n");
  const md = [];
  md.push("# Content coherence findings", "", "Revision " + report.revision,
    "Coverage " + report.screens.length + "/" + report.coverage.expected + " screens",
    "Page errors " + report.coverage.errors.length, "Recorded abstentions " + report.abstained.length,
    "", "## Findings by rule", "", "| Rule | Count |", "| --- | --- |");
  for (const [rule, count] of Object.entries(report.metrics.byCheck)) md.push("| " + rule + " | " + count + " |");
  md.push("", "The local JSON report contains the captured text and details.");
  fs.writeFileSync(path.join(OUT, "content-findings.md"), md.join("\n") + "\n");

  const blocking = report.findings.filter(f => f.severity === "high" || f.severity === "medium");
  console.log(`content coherence · ${report.screens.length}/${report.coverage.expected} screens · ${report.findings.length} findings (${blocking.length} high/medium) · ${report.coverage.errors.length} page errors`);
  for (const [rule, count] of Object.entries(report.metrics.byCheck)) console.log("  " + rule + " " + count);
  if (report.metrics.containment.length) console.log(`  cross-state identical: ${report.metrics.containment.map(c => `${c.screen} ${c.a}/${c.b} ${c.share}`).join(", ")}`);
  process.exitCode = (!report.coverage.complete || blocking.length) ? 1 : 0;
})().catch(error => { console.error(error.message); process.exitCode = 1; });
