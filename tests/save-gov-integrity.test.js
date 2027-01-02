// GOVERNOR-SAVE-INTEGRITY — a saved game is the record of a career, so loading it must reproduce that career exactly.
// The Executive resilience run found a governor save whose district, lean and archetype changed during the load
// (loadText → refreshDist(1) re-derived a district record that carried no office level). Set the district's statewide
// flag and driftDist() stops drawing a random number for the player each election, so the reloaded career forked from
// the same career played straight through: different economies, laws and election results 20 quarters later.
//
// These tests read the runner's evidence (tools/qa/save/gov-integrity.js, the browser and simulation matrix) against
// this exact revision, and re-check the invariants in process so a stale evidence file cannot pass on its own.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { load } = require("./harness");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const blob = f => {
  const b = Buffer.from(read(f).replace(/\r\n/g, "\n"));
  return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex");
};
const EV = "QA/screenshots/save-integrity/gov.json";
const ev = () => JSON.parse(read(EV));

const governor = (st = "OH", pt = "D", sd = 21, fromSave = false) => {
  const g = load();
  g.run(`newGame({st:${JSON.stringify(st)},pt:${JSON.stringify(pt)},sd:${sd},ix:${pt === "D" ? "-40" : "40"},se:"comp",nm:"Dana Whitfield",start:"office"})`);
  g.run("G.intro=0;G.plat=['edu','hlt'];G.inbox=[];G.en=null;G.off=1;syncSeat();setExec('gov',G.me);G.cap=4");
  if (fromSave) { const t = g.run("saveText()"); g.run(`loadText(${JSON.stringify(t)})`); }
  return g;
};

test("the runner exercises the defect, can fail, and measures the real page", () => {
  const src = read("tools/qa/save/gov-integrity.js");
  assert.match(src, /G\.me\.dst=\{ar:'inner',dl:4\.5,inc:1\.12,ind:2,nm:'Old Ward',no:9\}/, "no save with a stale district is built");
  assert.match(src, /check\(identical && row\.loadedDiffs === 0,/, "a load that rewrites the save is not a failure");
  assert.match(src, /repaired\.live === 1 && repaired\.loaded === 1/, "the next-quarter reconciliation is not required in both games");
  assert.match(src, /row\.afterTwelveQuarters === 0/, "a forked career after twelve quarters is not a failure");
  assert.match(src, /fs\.rmSync\(path\.join\(OUT, "gov\.json"\), \{ force: true \}\)/, "stale evidence is not removed before the run");
  assert.match(src, /newGame\(\{ st: "OH", pt: "D", sd: 21/, "the real page is never loaded");
  assert.match(src, /saveText\(\) === stale/, "the page is not checked for rewriting a stale district");
  assert.match(src, /gitBlob: blob\(f\)/, "the evidence does not name the files it measured");
  assert.match(src, /for \(let i = 0; i < 5; i\+\+\)/, "repeated save/load cycles are not run");
  assert.match(src, /tickN\(g, 12\); tickN\(h, 12\)/, "the reloaded career is not advanced alongside the live one");
});

test("the evidence was measured on this revision and rejected nothing", () => {
  const e = ev();
  assert.equal(e.schema, "federalis.save.gov-integrity/1");
  assert.match(e.head, /^[0-9a-f]{40}$/);
  assert.match(e.base.revision, /^[0-9a-f]{40}$/);
  for (const [k, s] of Object.entries(e.source)) {
    assert.ok(fs.existsSync(path.join(ROOT, s.file)), k + ": " + s.file + " is missing");
    assert.equal(blob(s.file), s.gitBlob, k + ": " + s.file + " is not the file this evidence measured");
  }
  assert.deepEqual(e.rejects, [], "the runner rejected something: " + JSON.stringify(e.rejects));
  assert.equal(e.summary.maxDiff, 0, "some replayed career still diverged");
  assert.ok(e.summary.states >= 4 && e.summary.seeds >= 4, "too few states or seeds were tested");
  assert.equal(e.summary.cyclesRun, e.cycles.reduce((a, r) => a + r.cycles, 0));
  assert.equal(e.summary.cases, e.promotion.length + e.stale.length + e.cycles.length + e.career.length + Object.keys(e.legacy).length + 1);
});

test("installing the player in an executive office stores that office's constituency and round-trips it", () => {
  const e = ev();
  assert.equal(e.promotion.length, 10, "the promotion matrix is not two paths in five state/seed pairs");
  for (const r of e.promotion) {
    assert.equal(r.districtLevel, 1, r.state + "/" + r.promote + ": the constituency is not the state");
    assert.equal(r.statewideFlag, 1, r.state + "/" + r.promote + ": the district is still drawn as a single district");
    assert.equal(r.identical, true, r.state + "/" + r.promote + ": loading changed the save");
    assert.equal(r.diffs, 0, r.state + "/" + r.promote + ": " + JSON.stringify(r.first));
    assert.equal(r.rng, true, r.state + "/" + r.promote + ": the random generator state changed");
  }
});

test("a stale district record is preserved by the load and reconciled by the next quarter", () => {
  const e = ev();
  assert.equal(e.stale.length, 5);
  for (const r of e.stale) {
    assert.equal(r.identical, true, r.state + ": loading rewrote the save");
    assert.equal(r.loadedDiffs, 0, r.state + ": " + JSON.stringify(r.firstLoaded));
    assert.equal(r.stored.name, "Old Ward", r.state + ": the stored district name was lost");
    assert.equal(r.stored.lean, 4.5, r.state + ": the stored lean was rewritten");
    assert.equal(r.stored.level, undefined, r.state + ": the stored record gained a level during the load");
    assert.equal(r.repaired.live, 1, r.state + ": the live game did not reconcile its constituency");
    assert.equal(r.repaired.loaded, 1, r.state + ": the reloaded game did not reconcile its constituency");
    assert.equal(r.afterOneQuarter, 0, r.state + ": the two games differ one quarter after the load");
    assert.equal(r.afterTwelveQuarters, 0, r.state + ": the two games diverge over twelve quarters: " + JSON.stringify(r.first));
    assert.equal(r.sameNews, true, r.state + ": the reloaded career tells different news");
    assert.equal(r.sameLaws, true, r.state + ": the reloaded career has different laws or bills");
  }
});

test("five save/load cycles in every office level keep the same stored game", () => {
  const e = ev();
  assert.equal(e.cycles.length, 18, "the cycle matrix is not six offices in three careers");
  for (const r of e.cycles) {
    assert.equal(r.cycles, 5);
    assert.equal(r.same, true, r.state + "/" + r.name + ": a cycle changed the stored game");
    assert.equal(r.stable, true, r.state + "/" + r.name + ": the saved text drifted between cycles");
    assert.equal(r.levels.length, 5);
    for (const lv of r.levels) {
      if (r.office === 0) assert.equal(lv == null, true, r.state + ": a state house member carries an office-level district");
      else assert.equal(lv, r.office, r.state + "/" + r.name + ": the constituency is not the held office");
    }
  }
});

test("a governorship saved mid-career replays identically from the save", () => {
  const e = ev();
  assert.equal(e.career.length, 3);
  for (const r of e.career) {
    assert.ok(r.quarter >= 9, r.state + ": the career was saved too early to have a history");
    assert.equal(r.identical, true, r.state + " q" + r.quarter + ": loading changed the career");
    assert.equal(r.rng, true, r.state + ": the random generator state changed");
    assert.equal(r.loadedDiffs, 0, r.state + ": " + JSON.stringify(r.first));
    assert.equal(r.afterTwelveQuarters, 0, r.state + ": the replayed career diverged: " + JSON.stringify(r.first));
    assert.equal(r.sameNews, true, r.state + ": twelve quarters of news differ");
    assert.equal(r.sameLaws, true, r.state + ": the laws differ");
    assert.equal(r.sameApproval, true, r.state + ": the state's approval arithmetic differs");
  }
});

test("an older save with no district still loads, gets one, and invents nobody", () => {
  const e = ev();
  assert.deepEqual(Object.keys(e.legacy).sort(), ["OH", "TX"]);
  for (const [st, r] of Object.entries(e.legacy)) {
    assert.equal(r.loads, true, st + ": the save did not load");
    assert.equal(r.district, 1, st + ": no constituency was derived");
    assert.equal(r.rngSame, true, st + ": loading spent random numbers");
  }
  const a = e.legacy.OH, b = e.legacy.TX;
  assert.ok(a.people > 0 && a.members > 0, "the recorded person counts are empty");
  assert.equal(b.people > 0, true);
});

test("the real page loads the governor save unchanged and names the state as the constituency", () => {
  const e = ev().browser;
  assert.equal(e.ok, true, "the page could not load the save");
  assert.equal(e.identical, true, "the page's load changed the save");
  assert.equal(e.okStale, true, "the page could not load a stale-district save");
  assert.equal(e.staleKept, true, "the page rewrote the stale district during the load");
  assert.equal(e.keptName, "Old Ward");
  assert.equal(e.repaired, 1, "the page did not reconcile the constituency by the next quarter");
  assert.equal(e.roundTrip, true, "the repaired save did not round-trip");
  assert.equal(e.constituency, true, "the Office screen does not show the whole state as the constituency");
  assert.deepEqual(e.errors, [], "the page raised errors");
});

test("in process: loading a governor's save changes no stored field, and the quarter reconciles it", () => {
  const g = governor();
  // The save the defect produced: the office was changed outside syncSeat, so the stored district is the old ward.
  g.run("G.me.dst={ar:'inner',dl:4.5,inc:1.12,ind:2,nm:'Old Ward',no:9};G.me.dl=4.5;G.me.ar='inner'");
  const t = g.run("saveText()");
  assert.ok(g.run(`loadText(${JSON.stringify(t)})`));
  assert.equal(g.run("saveText()"), t, "loading changed a stored field");
  assert.equal(g.run("G.me.dl"), 4.5, "the stored lean was rewritten");
  assert.equal(g.run("G.me.dst.nm"), "Old Ward");
  g.run("tick(1)");
  assert.equal(g.run("G.me.dst.lv"), 1, "the next quarter did not derive the statewide constituency");
  assert.equal(g.run("G.me.dl"), g.run("G.S.OH.lean"), "the state's lean was not adopted after the reconciliation");
  // From then on the record is consistent, so loading is a no-op again.
  const t2 = g.run("saveText()"); assert.ok(g.run(`loadText(${JSON.stringify(t2)})`));assert.equal(g.run("saveText()"), t2);
});

test("the load path keeps a stored district; the derivation lives in the office change and the quarter", () => {
  const congress = read("src/congress.js"), sim = read("src/sim.js"), campaign = read("src/campaign.js");
  assert.match(congress, /if\(keep&&me\.dst\)return;/, "refreshDist still re-derives a stored district on load");
  assert.match(congress, /function distSync\(\)\{/, "there is no quarter-time reconciliation");
  assert.match(sim, /n\.q\+\+;if\(G\.off>=0\)G\.yrs\+=\.25;distSync\(\);/, "tick does not reconcile the constituency before simulating");
  assert.match(campaign, /if\(w&&w===G\.me&&\(k==="gov"\?G\.off===1:G\.off===2\)\)refreshDist\(\)/, "installing the player in an executive office does not refresh the constituency");
  // The governor fixture the Executive preview run used: setExec only, no syncSeat.
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"});G.intro=0;G.en=null;G.off=1;setExec("gov",G.me)');
  assert.equal(g.run("G.me.dst.lv"), 1, "a governor installed by setExec alone keeps a legislative district");
  const t = g.run("saveText()"); assert.ok(g.run(`loadText(${JSON.stringify(t)})`));
  assert.equal(g.run("saveText()"), t, "that governor's save still changes on load");
});
