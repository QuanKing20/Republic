"use strict";
// GOVERNOR-SAVE-INTEGRITY.
//
//   node tools/qa/save/gov-integrity.js
//
// A save is the record of a career: loading it must reproduce that career, field for field, and then simulate the same
// future. The Executive resilience run found a governor save whose district, district lean and archetype all changed on
// load. The cause was loadText → refreshDist(1): the "keep" guard only recognised a district whose stored level matched
// the office, so a record without a level (a save written where the office changed outside syncSeat, an older save, a
// tool fixture) was re-derived during the load. That rewrite set the district's statewide flag, and driftDist() skips
// statewide records — so the reloaded game drew a different number of random numbers every election and the whole world
// forked (state economies, laws, election results).
//
// This runner measures, on this revision:
//   1. promotion paths — installing the player as governor or president through setExec, syncSeat+setExec, each state and
//      seed — must store one consistent constituency and round-trip exactly;
//   2. a save with a stale district record (what the defect produced) must load byte-identically, be reconciled by the
//      next quarter in both the live and the reloaded game, and continue identically for 12 quarters;
//   3. five save/load cycles in every office level keep the same stored state;
//   4. a 40-quarter governorship saved at two points and replayed from the save matches the career played straight
//      through, news and laws included;
//   5. a save with no district at all (older versions) still loads and gets one, without creating people or spending
//      random numbers;
//   6. the same round trip in the real page, and the Office screen naming the state as the constituency.
//
// It writes QA/screenshots/save-integrity/gov.json and governor-office.png; tests/save-gov-integrity.test.js re-reads
// that evidence against this exact revision.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { load } = require("../../../tests/harness");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/save-integrity");
const git = (...a) => execSync("git " + a.join(" "), { cwd: ROOT }).toString().trim();
const blob = f => {
  const b = Buffer.from(fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n"));
  return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex");
};
const stage = m => process.stderr.write("[gov-integrity " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");
const rejects = [];
const check = (ok, why) => { if (!ok) rejects.push(why); return !!ok; };

// ------------------------------------------------------------------ state comparison
/** Every path at which two stored games differ, capped so a forked world cannot flood the record. */
function stateDiff(a, b, limit = 200) {
  const out = [];
  const walk = (x, y, p) => {
    if (out.length >= limit) return;
    if (x === y) return;
    if (x && y && typeof x === "object" && typeof y === "object") {
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
        if (out.length >= limit) return;
        walk(x[k], y[k], p + (Array.isArray(x) ? "[" + k + "]" : "." + k));
      }
      return;
    }
    out.push(p + ": " + JSON.stringify(x) + " -> " + JSON.stringify(y));
  };
  walk(a, b, "G");
  return out;
}
const saveOf = g => JSON.parse(g.run("saveText()"));
const stateOf = g => saveOf(g).G;

function boot({ state = "OH", party = "D", seed = 21, name = "Dana Whitfield", role = "gov", quarters = 0, promote }) {
  const g = load();
  g.run(`newGame({st:${JSON.stringify(state)},pt:"D",sd:${seed},ix:-40,se:"comp",nm:${JSON.stringify(name)},start:"office"})`);
  g.run("G.intro=0;G.plat=['edu','hlt'];G.inbox=[];G.en=null");
  if (promote === "setexec") g.run(`G.off=${role === "gov" ? 1 : 2};setExec('${role}',G.me)`);
  else if (promote === "syncseat") g.run(`G.off=${role === "gov" ? 1 : 2};syncSeat();setExec('${role}',G.me)`);
  for (let i = 0; i < quarters; i++) g.run("tick(1);if(G.en)G.en.seen=1");
  g.run("G.en=null;G.cap=4");
  return g;
}
const loadInto = text => { const g = load(); check(g.run(`loadText(${JSON.stringify(text)})`), "a save did not load"); return g; };
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1);if(G.en)G.en.seen=1;G.cap=4"); };

// ------------------------------------------------------------------ 1. promotion paths
const CASES = [["OH", 3], ["TX", 7], ["NE", 55], ["CA", 21], ["PA", 42]];
const promotion = [];
for (const [st, sd] of CASES) {
  for (const promote of ["setexec", "syncseat"]) {
    const g = boot({ state: st, seed: sd, role: "gov", quarters: 1, promote });
    const t = g.run("saveText()"), before = JSON.parse(t);
    const lv = g.run("G.me.dst&&G.me.dst.lv"), sw = g.run("G.me.dst&&G.me.dst.sw"), dl = g.run("G.me.dl");
    const h = loadInto(t), diffs = stateDiff(before.G, stateOf(h));
    const after = saveOf(h);
    const row = { state: st, seed: sd, promote, districtLevel: lv, statewideFlag: sw, lean: dl, identical: h.run("saveText()") === t, diffs: diffs.length, first: diffs.slice(0, 4), rng: before.R === after.R };
    promotion.push(row);
    check(lv === 1 && sw === 1, `${st}/${sd}/${promote}: a governor's constituency is not the state (level ${lv}, flag ${sw})`);
    check(row.identical && row.diffs === 0, `${st}/${sd}/${promote}: loading changed the saved game (${diffs.slice(0, 2).join("; ")})`);
    check(row.rng, `${st}/${sd}/${promote}: the random generator state changed`);
  }
}

// ------------------------------------------------------------------ 2. a stale district record (the defect's own save)
const stale = [];
for (const [st, sd] of CASES) {
  // Build the save the defective path produced: a governor whose stored constituency is still the old legislative
  // district, without a level, and the player's lean still that district's.
  const g = boot({ state: st, seed: sd, role: "gov", quarters: 1, promote: "syncseat" });
  g.run("G.me.dst={ar:'inner',dl:4.5,inc:1.12,ind:2,nm:'Old Ward',no:9};G.me.dl=4.5;G.me.ar='inner'");
  const t = g.run("saveText()"), before = JSON.parse(t);
  const h = loadInto(t);
  const loadedDiffs = stateDiff(before.G, stateOf(h));
  const identical = h.run("saveText()") === t;
  const storedDl = h.run("G.me.dl"), storedName = h.run("G.me.dst.nm"), storedLevel = h.run("G.me.dst.lv");
  // The next quarter reconciles it, in the game that never quit and in the reloaded one, at the same moment.
  tickN(g, 1); tickN(h, 1);
  const repaired = { live: g.run("G.me.dst&&G.me.dst.lv"), loaded: h.run("G.me.dst&&G.me.dst.lv") };
  const afterOne = stateDiff(stateOf(g), stateOf(h));
  tickN(g, 12); tickN(h, 12);
  const A = stateOf(g), B = stateOf(h), diffs = stateDiff(A, B);
  const row = {
    state: st, seed: sd, identical, loadedDiffs: loadedDiffs.length, firstLoaded: loadedDiffs.slice(0, 4),
    stored: { lean: storedDl, name: storedName, level: storedLevel }, repaired,
    afterOneQuarter: afterOne.length, afterTwelveQuarters: diffs.length, first: diffs.slice(0, 4),
    sameNews: JSON.stringify((A.news || []).slice(0, 8).map(x => x[0] || x.t)) === JSON.stringify((B.news || []).slice(0, 8).map(x => x[0] || x.t)),
    sameLaws: (A.laws || []).length === (B.laws || []).length && (A.bills || []).length === (B.bills || []).length,
  };
  stale.push(row);
  check(identical && row.loadedDiffs === 0, `${st}/${sd}: loading a stale district rewrote the save (${row.firstLoaded.slice(0, 2).join("; ")})`);
  check(Number.isFinite(storedDl) && storedName === "Old Ward" && storedLevel === undefined, `${st}/${sd}: the stored district was not preserved`);
  check(repaired.live === 1 && repaired.loaded === 1, `${st}/${sd}: the next quarter did not reconcile the constituency in both games (${repaired.live}/${repaired.loaded})`);
  check(row.afterOneQuarter === 0, `${st}/${sd}: one quarter after the load the two games differ (${row.afterOneQuarter} fields)`);
  check(row.afterTwelveQuarters === 0, `${st}/${sd}: twelve quarters after the load the two games differ (${row.first.slice(0, 3).join("; ")})`);
  check(row.sameNews && row.sameLaws, `${st}/${sd}: the reloaded career tells a different story`);
}

// ------------------------------------------------------------------ 3. repeated cycles, every office level
const OFFICE = { 0: "state house", 1: "governor", 2: "president", 3: "state senate", 4: "U.S. House", 5: "U.S. Senate" };
const cycles = [];
for (const [st, pt, sd] of [["OH", "D", 42], ["TX", "R", 9], ["NE", "D", 71]]) {
  for (const off of [0, 1, 2, 3, 4, 5]) {
    const g = load();
    g.run(`newGame({st:${JSON.stringify(st)},pt:${JSON.stringify(pt)},sd:${sd},ix:${pt === "D" ? "-40" : "40"},se:"comp",nm:"Dana Whitfield",start:"office"})`);
    g.run("G.intro=0;G.plat=['edu','hlt'];G.inbox=[];G.en=null");
    g.run(`G.off=${off};syncSeat();${off === 1 ? "setExec('gov',G.me);" : off === 2 ? "setExec('pres',G.me);" : ""}G.cap=4`);
    g.run("tick(1);if(G.en)G.en.seen=1");
    const first = g.run("saveText()");
    const levels = [];
    let same = true;
    for (let i = 0; i < 5; i++) {
      const text = g.run("saveText()");
      const h = loadInto(text);
      levels.push(h.run("G.me.dst&&G.me.dst.lv"));
      // A cycle compares the whole stored game, not the text alone: JSON key order is stable, shape is what matters.
      if (JSON.stringify(stateOf(h)) !== JSON.stringify(JSON.parse(text).G)) same = false;
      if (h.run("saveText()") !== text) same = false;
    }
    cycles.push({ state: st, party: pt, seed: sd, office: off, name: OFFICE[off], cycles: 5, same, stable: g.run("saveText()") === first, levels });
    check(same && g.run("saveText()") === first, `${st}/${sd}/${OFFICE[off]}: five save/load cycles changed the stored game`);
  }
}

// ------------------------------------------------------------------ 4. a long governorship, replayed from a save
const career = [];
for (const [st, sd, at] of [["OH", 105, 9], ["TX", 118, 25], ["CA", 3, 33]]) {
  const g = boot({ state: st, seed: sd, role: "gov", quarters: at, promote: "syncseat" });
  const t = g.run("saveText()"), snap = JSON.parse(t).G;
  const h = loadInto(t);
  const loadedDiffs = stateDiff(snap, stateOf(h));
  // Read the round trip before either game advances, then advance both from the same point.
  const identical = h.run("saveText()") === t, rng = saveOf(h).R === JSON.parse(t).R;
  tickN(g, 12); tickN(h, 12);
  const A = stateOf(g), B = stateOf(h), diffs = stateDiff(A, B);
  const row = {
    state: st, seed: sd, quarter: snap.n.q, identical, rng, loadedDiffs: loadedDiffs.length,
    afterTwelveQuarters: diffs.length, first: diffs.slice(0, 4),
    playerOffice: g.run("G.off"), sameApproval: JSON.stringify(A.S[st].why) === JSON.stringify(B.S[st].why),
    sameLaws: (A.laws || []).length === (B.laws || []).length, sameElections: JSON.stringify(A.en || null) === JSON.stringify(B.en || null),
    sameNews: JSON.stringify((A.news || []).map(x => x[0] || x.t)) === JSON.stringify((B.news || []).map(x => x[0] || x.t)),
  };
  career.push(row);
  check(row.identical && row.rng && row.loadedDiffs === 0, `${st}/${sd} q${row.quarter}: loading the career changed it`);
  check(row.afterTwelveQuarters === 0, `${st}/${sd} q${row.quarter}: the replayed career diverged (${row.first.slice(0, 3).join("; ")})`);
  check(row.sameNews && row.sameLaws, `${st}/${sd} q${row.quarter}: the replayed career produced different news or laws`);
}

// ------------------------------------------------------------------ 5. a save with no district at all (older versions)
const legacy = {};
for (const [st, sd] of [["OH", 21], ["TX", 7]]) {
  const g = boot({ state: st, seed: sd, role: "gov", quarters: 1, promote: "syncseat" });
  const raw = JSON.parse(g.run("saveText()"));
  delete raw.G.me.dst; delete raw.G.me.dst0;
  const people = g.run("Object.keys(pool()).length"), members = g.run("CHALL.reduce((a,c)=>a+members(c).length,0)"), R = raw.R;
  const h = load();
  const ok = h.run(`loadText(${JSON.stringify(JSON.stringify(raw))})`);
  const row = {
    state: st, seed: sd, loads: !!ok, district: h.run("G.me.dst&&G.me.dst.lv"), people: h.run("Object.keys(pool()).length"),
    members: h.run("CHALL.reduce((a,c)=>a+members(c).length,0)"), rngSame: h.run("R") === R,
  };
  legacy[st] = row;
  check(row.loads && row.district === 1, `${st}: an older save without a district did not load with one`);
  check(row.people === people && row.members === members, `${st}: loading invented people`);
  check(row.rngSame, `${st}: loading spent random numbers`);
}

// ------------------------------------------------------------------ browser pass
async function browserPass() {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e && e.message || e).split("\n")[0]));
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function" && typeof loadText === "function", null, { timeout: 30000 });
  const out = await page.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.en = null;
    G.off = 1; setExec("gov", G.me); tick(1); G.en = null; G.cap = 4;
    const saved = saveText();
    const ok = loadText(saved);
    const afterLoad = saveText();
    // The defect's own save: a governor whose stored district is the old ward.
    G.me.dst = { ar: "inner", dl: 4.5, inc: 1.12, ind: 2, nm: "Old Ward", no: 9 }; G.me.dl = 4.5; G.me.ar = "inner";
    const stale = saveText();
    const okStale = loadText(stale);
    const staleKept = saveText() === stale, keptName = G.me.dst.nm;
    tick(1); G.en = null;
    const repaired = G.me.dst && G.me.dst.lv;
    const round = saveText();
    const okRound = loadText(round);
    tab = "Office"; render();
    const view = document.querySelector("main.view");
    const text = (view ? view.textContent : "").replace(/\s+/g, " ");
    return {
      ok, identical: afterLoad === saved, okStale, staleKept, keptName, repaired,
      okRound, roundTrip: saveText() === round, constituency: /Your constituency: all of Ohio/.test(text),
      panelHead: (text.match(/Your constituency:[^.]{0,40}/) || [""])[0], quarter: G.n.q,
    };
  });
  await page.waitForTimeout(250);
  fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: path.join(OUT, "governor-office.png") });
  await browser.close();
  return { ...out, errors: errors.slice(0, 5) };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.rmSync(path.join(OUT, "gov.json"), { force: true });
  stage("promotion paths"); stage("stale records"); stage("cycles"); stage("long career");
  check(promotion.length === CASES.length * 2, "the promotion matrix is incomplete");
  check(cycles.length === 18, "the office cycle matrix is incomplete");
  stage("browser");
  const browser = await browserPass();
  check(browser.ok && browser.identical, "the page did not round-trip a governor save");
  check(browser.okStale && browser.staleKept && browser.keptName === "Old Ward", "the page rewrote a stale district on load");
  check(browser.repaired === 1, "the page did not reconcile the stale district by the next quarter");
  check(browser.okRound && browser.roundTrip, "the page did not round-trip the repaired save");
  check(browser.constituency, "the Office screen does not name the state as the governor's constituency");
  check(browser.errors.length === 0, "the page raised errors: " + browser.errors.join(" | "));

  const summary = {
    cases: promotion.length + stale.length + cycles.length + career.length + Object.keys(legacy).length + 1,
    promotion: promotion.length, stale: stale.length, cycles: cycles.length, career: career.length,
    states: [...new Set(CASES.map(c => c[0]))].length,
    seeds: [...new Set(CASES.map(c => c[1]))].length,
    maxDiff: Math.max(0, ...promotion.map(r => r.diffs), ...stale.map(r => Math.max(r.loadedDiffs, r.afterTwelveQuarters)), ...career.map(r => Math.max(r.loadedDiffs, r.afterTwelveQuarters))),
    cyclesRun: cycles.reduce((a, r) => a + r.cycles, 0),
  };
  const baseBranch = "chatgpt/integrated-alpha";
  // A local tracking branch is not guaranteed; the remote one is what this work branches from.
  const baseRevision = (() => { try { return git("rev-parse", baseBranch); } catch (e) { return git("rev-parse", "origin/" + baseBranch); } })();
  const out = {
    schema: "federalis.save.gov-integrity/1",
    at: new Date().toISOString(),
    head: git("rev-parse", "HEAD"),
    base: { branch: baseBranch, revision: baseRevision },
    source: Object.fromEntries(["src/congress.js", "src/sim.js", "src/campaign.js", "tests/harness.js"].map(f => [f, { file: f, gitBlob: blob(f) }])),
    promotion, stale, cycles, career, legacy, browser, summary, rejects,
  };
  fs.writeFileSync(path.join(OUT, "gov.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(JSON.stringify({ head: out.head, summary, browser, rejects: rejects.slice(0, 6) }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
