"use strict";
// Tests for the QA laboratory (tools/qa/lab). They check the laboratory's own instruments: they must be able to fail.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http");
const L = p => require("../tools/qa/lab/" + p);

test("provenance: a report is stale when the game or QA tools changed, or it has no provenance, or it is old", () => {
  const P = L("provenance"), pv = P.capture("test");
  assert.match(pv.gameHash, /^[0-9a-f]{16}$/); assert.match(pv.qaHash, /^[0-9a-f]{16}$/); assert.ok(pv.machine.id && pv.machine.cores > 0);
  assert.equal(P.staleness(pv).stale, false);
  assert.equal(P.staleness({ ...pv, gameHash: "0".repeat(16) }).stale, true);
  assert.match(P.staleness({ ...pv, gameHash: "0".repeat(16) }).why, /game source/);
  assert.match(P.staleness({ ...pv, qaHash: "f".repeat(16) }).why, /QA tools/);
  assert.equal(P.staleness(null).stale, true); assert.equal(P.staleness({}).stale, true);
  assert.match(P.staleness({ ...pv, startedAt: new Date(Date.now() - 30 * 3600e3).toISOString() }).why, /hours old/);
});

test("provenance: line endings do not change the hash (Windows checkouts)", () => {
  const P = L("provenance"), d = fs.mkdtempSync(path.join(os.tmpdir(), "prov-")), rel = path.relative(P.ROOT, d); fs.writeFileSync(path.join(d, "a.js"), "a\nb\n"); const h1 = P.hashOf([rel], /^$/);
  assert.notEqual(h1, "e3b0c44298fc1c14", "the file was found"); fs.writeFileSync(path.join(d, "a.js"), "a\r\nb\r\n"); assert.equal(P.hashOf([rel], /^$/), h1); fs.writeFileSync(path.join(d, "a.js"), "a\nc\n"); assert.notEqual(P.hashOf([rel], /^$/), h1);
});

test("resources: the budget gives way to other programs, low RAM and portrait generation", () => {
  const R = L("resources"), base = { cores: 8, load: 0.05, freeMB: 16000, totalMB: 16384, gpu: null, portrait: { running: false, processes: [], gpuApps: [] } };
  const idle = R.budget(base); assert.equal(idle.workers, 7); assert.equal(idle.why.length, 0);
  const busy = R.budget({ ...base, load: 0.9 }); assert.ok(busy.workers <= 2, "heavy outside load leaves few workers: " + busy.workers);
  const ram = R.budget({ ...base, freeMB: 3000 }); assert.equal(ram.workers, 2); assert.match(ram.why.join(), /RAM/);
  const gpu = R.budget({ ...base, portrait: { running: true, processes: ["python gen.py"], gpuApps: [] } }); assert.equal(gpu.workers, 3); assert.match(gpu.why.join(), /portrait/); assert.equal(gpu.niceness, "low");
  assert.equal(R.budget({ ...base, gpu: { name: "x", util: 80, usedMB: 1, totalMB: 2, apps: [] } }).workers, 3, "a busy GPU alone also limits workers");
  assert.equal(R.budget({ ...base, freeMB: 500 }).pause, true);
  assert.equal(R.budget({ ...base, cores: 1, load: 0.99, freeMB: 100 }).workers, 1, "never fewer than one worker");
  assert.equal(R.budget(base, { want: 2 }).workers, 2);
  // our own workers must not be mistaken for outside load
  assert.equal(R.budget({ ...base, load: 0.6 }, { own: 5 }).workers, 7);
});

test("jobstore: results are reused only for the same code, and only successful ones", () => {
  const { JobStore } = L("jobstore"), d = fs.mkdtempSync(path.join(os.tmpdir(), "js-")), a = new JobStore(d, "stampA"), job = { type: "play", spec: { sd: 1 } }, job2 = { type: "play", spec: { sd: 2 } };
  a.put(job, { ok: true, res: { x: 1 }, ms: 5 }); a.put(job2, { ok: false, error: "boom" });
  assert.deepEqual(a.get(job).res, { x: 1 }); assert.equal(a.get(job2), null); assert.equal(a.count([job, job2]), 1);
  assert.equal(new JobStore(d, "stampB").get(job), null, "different code -> no reuse"); a.clear(); assert.equal(a.count([job]), 0);
});

test("pool: resume skips finished jobs and the rest still run", async () => {
  const { runPool } = require("../tools/qa/pool"), { JobStore } = L("jobstore"), d = fs.mkdtempSync(path.join(os.tmpdir(), "pool-")), store = new JobStore(d, "S");
  const jobs = [0, 1, 2].map(i => ({ type: "determinism", spec: { strategy: "idle", st: "OH", pt: "D", sd: 3 + i, quarters: 2 } }));
  const r1 = await runPool(jobs.slice(0, 2), { jobs: 2, store, resume: false }); assert.equal(r1.filter(x => x.ok).length, 2); assert.equal(store.count(jobs), 2);
  const r2 = await runPool(jobs, { jobs: 2, store, resume: true }); assert.equal(r2.length, 3); assert.equal(r2.filter(x => x.ok).length, 3); assert.equal(r2.filter(x => x.resumed).length, 2, "two came from disk");
});

test("fork: rewinding the game is exact", () => {
  const { Bot } = require("../tools/qa/play/bot"), FK = L("fork"), b = new Bot({ st: "OH", pt: "D", sd: 12, start: "office", se: "comp" }, { label: "t" });
  for (let i = 0; i < 4; i++) b.tick(); const r = FK.selfTest(b); assert.equal(r.ok, true, r.why);
  const h = FK.save(b), f0 = FK.fingerprint(b); b.tick(); b.tick(); assert.notEqual(FK.fingerprint(b), f0, "time passed"); FK.restore(b, h); assert.equal(FK.fingerprint(b), f0); FK.drop(b, h);
});

test("funnel: the obstacle between a player and the next office is classified from the game's own words", () => {
  const { blocker, aggregate } = L("funnel"), it = (t, ok) => ({ t, ok });
  assert.equal(blocker({ elig: "you must be 25 to run for State Senate", ok: false, items: [] }), "AGE");
  assert.equal(blocker({ elig: "you have served two consecutive terms", ok: false, items: [] }), "TERM_LIMIT");
  assert.equal(blocker({ elig: "you are not a resident of the state", ok: false, items: [] }), "RESIDENCY");
  assert.equal(blocker({ elig: "something else is wrong", ok: false, items: [] }), "ELIGIBILITY");
  assert.equal(blocker({ ok: false, items: [it("age 30", true)] }), "WINDOW", "legally fine but the filing window is closed");
  assert.equal(blocker({ ok: true, items: [it("petition signatures", false)] }), "SIGNATURES");
  assert.equal(blocker({ ok: true, items: [it("filing fee", false)] }), "FILING_FEE");
  assert.equal(blocker({ ok: true, items: [it("something", false)] }), "OTHER_REQUIREMENT");
  assert.equal(blocker({ ok: true, items: [], v: 0.4 }), "VIABILITY");
  assert.equal(blocker({ ok: true, items: [], v: 0.8 }), "NONE");
  const run = (b, c) => ({ controlled: !!c, spec: { strategy: "x" }, metrics: { funnel: { ss: { q: 10, blockers: b, ready: null, declared: null } } } });
  const ag = aggregate([run({ AGE: 6, WINDOW: 4 }), run({ AGE: 2, NONE: 8 }), run({ NONE: 10 }, true)]);
  assert.equal(ag.careers, 2, "controlled scenarios are not natural careers"); assert.equal(ag.dominant[0].blocker, "AGE"); assert.equal(ag.byRung.ss.quarters, 20);
});

test("props: the engine is seeded, finds failures and shrinks them to the smallest case", () => {
  const PR = L("props"), mkProp = () => ({ gen: r => ({ n: r.int(0, 1000), l: Array.from({ length: r.int(0, 8) }, () => r.int(0, 9)) }), shrinks: v => PR.shrinkRec(v, { n: 0, l: [] }, { n: PR.shrinkInt, l: PR.shrinkList }), test: v => v.n >= 37 && v.l.includes(7) ? "bad: n>=37 with 7" : null });
  const a = PR.check(mkProp(), { runs: 200, seed: 3 }), b = PR.check(mkProp(), { runs: 200, seed: 3 });
  assert.equal(a.ok, false); assert.deepEqual(a.counterexample, { n: 37, l: [7] }, "shrunk to the boundary"); assert.deepEqual(a.original, b.original, "same seed, same inputs");
  assert.equal(PR.check({ gen: r => r.int(0, 9), test: () => null }, { runs: 30 }).ok, true);
  assert.equal(PR.check({ gen: r => r.int(0, 9), test: v => { if (v === 5) throw new Error("kaboom"); return null; } }, { runs: 300, seed: 2 }).ok, false, "an exception counts as a failure");
});

test("props: the game's own rules hold for generated input (escaping, parser accounting)", () => {
  const PR = L("props"), out = PR.runAll({ runs: 15, seed: 11, only: ["esc-safe", "parser-accounts"] });
  assert.deepEqual(out.findings.map(f => f.actual), [], "no property failure"); assert.equal(out.summary.length, 2); assert.ok(out.summary.every(s => s.runs === 15));
});

test("props: the saved regression corpus is replayed and still holds", () => {
  const PR = L("props"), cases = PR.loadCorpus(); assert.ok(cases.length >= 1, "the repository keeps at least one saved counterexample (an empty corpus made this test vacuous)");
  for (const c of cases) assert.ok(PR.PROPS.find(p => p.id === c.prop), "corpus names a property that exists: " + c.prop);
  assert.deepEqual(PR.replayCorpus().map(f => f.why), []);
});

test("props: a career in any legal starting configuration plays (a few fixed cases, including independents and hostile names)", () => {
  const PR = L("props"), p = PR.PROPS.find(x => x.id === "career-sound");
  for (const v of [{ ...PR.DEFAULT, aff: "I", nm: "<img src=x onerror=alert(1)>", q: 3 }, { ...PR.DEFAULT, st: "AK", pt: "R", se: "up", nm: "", q: 2, acts: ["file", "fund", "answer"] }, { ...PR.DEFAULT, start: "citizen", st: "VT", sd: 77, q: 3, acts: ["stories", "outreach"] }]) assert.equal(p.test(v), null, JSON.stringify(v));
});

test("perf: regressions are flagged on the same machine only, with a tolerance", () => {
  const PF = L("perf"), mk = (qps, id = "m1") => ({ prov: { machine: { id } }, perf: { qps, norm: qps, p95: 100, heapMB: 50 } }), hist = [mk(20), mk(21), mk(19), mk(20)];
  const cur = q => ({ qps: q, norm: q, p95: 100, heapMB: 50, scenarios: [] });
  assert.equal(PF.regressions(cur(19), hist, "m1").length, 0, "5% slower is noise");
  assert.ok(PF.regressions(cur(12), hist, "m1").length >= 1, "40% slower is a regression");
  assert.equal(PF.regressions(cur(5), hist, "other").length, 0, "another machine's raw speed is not comparable");
  assert.equal(PF.regressions(cur(5), hist.slice(0, 2), "m1").length, 0, "too little history to judge");
  assert.ok(PF.calibrate(1).ms > 0);
});

test("perf: a strategy that throws during a measured career is counted and reported, not swallowed", { timeout: 60000 }, () => {
  const PF = L("perf"), { STRATEGIES } = require("../tools/qa/play/strategies");
  STRATEGIES.__qaThrows = { start: "office", quarter(b, i) { if (i < 2) throw new Error("boom in quarter " + i + "\nsecond line"); } };
  try {
    const r = PF.measure({ strategy: "__qaThrows", st: "OH", pt: "D", sd: 7, quarters: 3 });
    assert.equal(r.quarters, 3, "the three quarters were still played"); assert.equal(r.strategyErrors, 2, "two quarters threw"); assert.equal(r.firstStrategyError, "boom in quarter 0", "first line of the first message");
    const sum = PF.summarize([r], { ms: 150 }); assert.equal(sum.strategyErrors, 2); assert.equal(sum.scenarios[0].errors, 2);
    const f = PF.regressions(sum, [], "m1"); assert.equal(f.length, 1); assert.equal(f[0].key, "strategy-error:__qaThrows/OH"); assert.match(f[0].actual, /2 quarter\(s\).*boom in quarter 0/);
    const clean = PF.measure({ strategy: "__qaClean", st: "OH", pt: "D", sd: 7, quarters: 2 }); assert.equal(clean.strategyErrors, 0); assert.equal(PF.regressions(PF.summarize([clean], { ms: 150 }), [], "m1").length, 0, "a clean career raises nothing");
  } finally { delete STRATEGIES.__qaThrows; }
});

test("witness: a fix is VERIFIED only when enough suitable careers ran clean", () => {
  const W = L("witness"), known = [{ id: "BL-029", check: "disp.render-pure" }, { id: "BL-013", check: "gui.dialog" }], run = (strategy, q) => ({ spec: { strategy }, metrics: { quarters: q }, controlled: false });
  const rep = (hit, mode) => ({ mode: mode || "full", coverage: [], backlog: [{ id: "BL-029", check: "disp.render-pure", occurrences: hit }, { id: "BL-013", check: "gui.dialog", occurrences: 0 }] });
  const v = (hit, runs) => Object.fromEntries(W.verdictsFromRuns(rep(hit), known, runs).map(x => [x.id, x.verdict]));
  assert.equal(v(2, [])["BL-029"], "STILL PRESENT");
  assert.equal(v(0, [])["BL-029"], "INCONCLUSIVE", "no exposure -> no conclusion");
  assert.equal(v(0, Array.from({ length: 8 }, () => run("legislator", 20)))["BL-029"], "VERIFIED");
  assert.equal(v(0, Array.from({ length: 8 }, () => run("legislator", 4)))["BL-029"], "INCONCLUSIVE", "careers too short to matter");
  assert.equal(v(0, Array.from({ length: 8 }, () => run("idle", 40)))["BL-029"], "INCONCLUSIVE", "wrong kind of career");
  assert.equal(v(0, [])["BL-013"], "NOT TESTABLE");
});

test("launchers: the Windows scripts are PowerShell 5.1 safe, and the checker catches PS7-only syntax", () => {
  const { staticChecks, launcherChecks } = require("../tools/qa/diag/static"), ROOT = path.resolve(__dirname, ".."), real = []; launcherChecks(ROOT, real);
  assert.deepEqual(real.map(f => f.actual), [], "repository launchers are clean");
  assert.ok(fs.readdirSync(path.join(ROOT, "QA")).filter(f => /\.cmd$/.test(f)).length >= 8, "one-click launchers exist");
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "ln-")); fs.mkdirSync(path.join(d, "scripts"));
  fs.writeFileSync(path.join(d, "scripts", "bad.ps1"), '$a = $b ?? 1\nif ($x) { Write-Host "a" } && Write-Host "b"\n$z = "café"\n<# && inside a comment is fine #>\n');
  fs.writeFileSync(path.join(d, "scripts", "bad.cmd"), "@echo off\necho hi\n");
  const f = []; launcherChecks(d, f); const text = f.map(x => x.actual).join("\n");
  assert.match(text, /bad\.ps1:1:.*null-coalescing/); assert.match(text, /bad\.ps1:2:.*chain operator/); assert.match(text, /non-ASCII|byte/); assert.doesNotMatch(text, /bad\.ps1:4/); assert.ok(f.some(x => /bad\.cmd/.test(x.actual) || /Unix line/.test(x.title)));
  assert.equal(staticChecks().filter(x => x.check === "static.launcher").length, 0);
});

test("doctor: reports ready or the exact problem, and never throws", () => {
  const DR = L("doctor"), d = DR.diagnose({}); assert.ok(d.rows.find(r => r.name === "Node.js" && r.level === "ok")); assert.ok(d.rows.every(r => ["ok", "warn", "fail"].includes(r.level))); assert.equal(typeof d.summary, "string");
});

test("dashboard: serves only this computer, needs the page's token to act, runs only whitelisted tasks, and cannot read other files", async () => {
  const D = L("dashboard"), dash = await D.create({ port: 8830 }), base = dash.url.slice(0, -1);
  const req = (pth, { method = "GET", headers = {} } = {}) => new Promise((res, rej) => { const u = new URL(base + pth); const r = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method, headers }, x => { let b = ""; x.on("data", c => b += c); x.on("end", () => res({ s: x.statusCode, b })); }); r.on("error", rej); r.end(); });
  try {
    const st = await req("/api/status"); assert.equal(st.s, 200); const j = JSON.parse(st.b); assert.ok(j.token.length >= 16); assert.ok(j.resources.cores > 0); assert.ok(Array.isArray(j.reports));
    assert.match((await req("/")).b, /Republic QA laboratory/);
    assert.equal((await req("/api/run?task=quick", { method: "POST" })).s, 403, "no token, no action");
    assert.equal((await req("/api/run?task=quick", { method: "POST", headers: { "x-token": "wrong" } })).s, 403);
    assert.equal((await req("/api/run?task=" + encodeURIComponent("x; rm -rf /"), { method: "POST", headers: { "x-token": j.token } })).s, 400, "not on the whitelist");
    assert.equal((await req("/api/status", { headers: { host: "evil.example.com" } })).s, 403, "foreign Host header (DNS rebinding) is refused");
    assert.equal((await req("/report/..%2f..%2fpackage.json")).s, 404, "no path traversal");
    assert.equal((await req("/report/%2e%2e/%2e%2e/package.json")).s, 404);
    assert.equal((await req("/api/publish?mode=..%2f..", { method: "POST", headers: { "x-token": j.token } })).s, 400);
    assert.ok(Object.keys(D.TASKS).every(k => /^[a-z]+$/.test(k)));
  } finally { await dash.stop(); }
});

test("planner: plays only through the interface (no state edits) and is deterministic", { timeout: 120000 }, () => {
  const { STRATEGIES } = require("../tools/qa/play/strategies"), { Bot } = require("../tools/qa/play/bot"); const S = STRATEGIES.planner; assert.ok(S, "planner strategy exists"); assert.equal(!!S.controlled, false, "a natural career");
  const run = () => { const b = new Bot({ st: "OH", pt: "D", sd: 31, start: "office", se: "comp" }, { label: "t" }); for (let i = 0; i < 6; i++) { S.quarter(b, i); b.tick(); } return { save: b.g.run("saveText()"), q: b.q, err: b.errors.length }; };
  const a = run(), c = run(); assert.equal(a.q, 6, "exactly six real quarters passed: the what-if trials left no trace"); assert.equal(a.err, 0); assert.equal(a.save, c.save, "same seed, same career");
});

test("planner: the declared fact follows the real campaign (it used to be a constant false)", () => {
  const { Planner, plan } = require("../tools/qa/lab/planner"), facts = Planner.prototype.facts;
  const r = { ok: true, v: 0.9, elig: "", items: [] };
  assert.equal(facts(r, { fo: true, off: 0, camp: null }, "ush").declared, false, "no campaign, not declared");
  assert.equal(facts(r, { fo: true, off: 0, camp: { k: "ush", ph: 0 } }, "ush").declared, true, "running for this office: declared");
  assert.equal(facts(r, { fo: true, off: 0, camp: { k: "gov", ph: 0 } }, "ush").declared, false, "running for another office is not declaring for this one");
  assert.equal(facts(r, { fo: true, off: 0, camp: { k: "seat", ph: 0 } }, "seat").declared, false, "re-election for the seat already held is not a new declaration");
  assert.equal(facts({ ...r, v: 0.2 }, { fo: true, off: 0, camp: null }, "ush").viable, false);
  const p = plan(facts(r, { fo: true, off: 0, camp: { k: "ush", ph: 0 } }, "ush"), { build: 9, gather: 9, wait: 9 });
  assert.deepEqual(p.steps, ["campaign"], "a declared candidate has only the campaign left to plan");
  const q = plan(facts(r, { fo: true, off: 0, camp: null }, "ush"), { build: 9, gather: 9, wait: 9 });
  assert.deepEqual(q.steps, ["declare", "campaign"], "a ready, undeclared candidate declares first");
});

test("player-facing profile: argument parsing, the percentile convention and the report table (the browser run itself is exercised by qa.js profile)", () => {
  const P = require("../tools/qa/gui/profile");
  assert.deepEqual(P.args(["--q=60", "--tabs=Office,People", "--game", "plain"]), { q: "60", tabs: "Office,People", game: true }, "key=value, a bare flag, and positional words ignored");
  assert.deepEqual(P.args(["--out=a=b"]), { out: "a=b" }, "only the first = splits");
  const hundred = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.equal(P.pct([], .5), 0, "no samples: zero, not NaN"); assert.equal(P.pct([5, 1, 3], .5), 3); assert.equal(P.pct(hundred, .95), 96, "the index convention floor(n * p) of the sorted samples");
  assert.equal(P.pct([1, 2, 3], 1), 3, "p = 1 is clamped to the last sample"); assert.deepEqual(hundred.slice(0, 2), [100, 99], "the input is not sorted in place");
  assert.equal(P.LIMITS.quarterP95Ms, 1000); assert.ok(P.LIMITS.storageBytes <= 4 * 1024 * 1024, "the storage limit stays under the browser's 5 MB");
  const rep = ({ findings = [], warnings = [] } = {}) => ({ quarters: 120, cfg: { st: "OH", pt: "D", sd: 42 }, newGameMs: 90, quarter: { p50: 100, p95: 200, worst: 300, tick: 80, save: 10, render: 10, share: { tick: 80, save: 10, render: 10 } },
    byDecade: [{ from: 1, to: 40, p50: 90, tick: 70, save: 10, render: 10 }], samples: [{ q: 1, heapMB: 20, kb: 100, storedKb: 40, saveMs: 5, loadMs: 20, loadRenderMs: 30, nodes: 900, people: 500, laws: 2, alog: 10, rows: { Office: 12, People: 40 } }],
    worstRender: 40, growth: { heapMBPer100q: 3, saveKbPer100q: 400 }, cold: [{ ok: true, ms: 120 }], longTasks: { n: 2, worst: 90 }, storage: { maxCodeUnits: 5e5, maxUtf16Bytes: 1e6, packedGrowthKbPer100q: 300, exactRestores: 1 }, warnings, findings });
  const clean = P.table(rep()); assert.match(clean, /Player-facing profile: 120 quarters, OH D, seed 42/); assert.match(clean, /No limit broken\./); assert.doesNotMatch(clean, /FINDINGS/);
  assert.match(clean, /\| 1-40 \| 90 \| 70 \| 10 \| 10 \|/, "the per-decade row"); assert.match(clean, /Office 12, People 40/);
  const bad = P.table(rep({ findings: ["a quarter takes 1200 ms"], warnings: ["Uncompressed JSON grows"] }));
  assert.match(bad, /FINDINGS:\n- a quarter takes 1200 ms/); assert.match(bad, /WARNING: Uncompressed JSON grows/); assert.doesNotMatch(bad, /No limit broken/);
});

test("gui explorer: a click that changes nothing is inert, a readable change is not, and an unreadable game state is never called unchanged", () => {
  const { sameView } = require("../tools/qa/gui/gui"), v = (o = {}) => ({ bad: false, h: 5, len: 100, dom: "400|0", msg: "", tab: "Office", y: 0, ...o });
  assert.equal(sameView(v(), v()), true, "nothing changed");
  for (const k of [{ h: 6 }, { len: 101 }, { dom: "401|0" }, { msg: "Saved." }, { tab: "People" }, { y: 300 }]) assert.equal(sameView(v(), v(k)), false, "a change in " + Object.keys(k)[0] + " is a change");
  assert.equal(sameView(v({ bad: true }), v()), null, "the state before could not be read"); assert.equal(sameView(v(), v({ bad: true })), null, "the state after could not be read");
});

test("planner: windowWait reads the year from the game's sentence, and says so when the sentence has none", () => {
  const { windowWait } = require("../tools/qa/lab/planner"), o = { yr: 2027, q: 0, fo: true };
  assert.equal(windowWait({ ok: 1, why: "" }, o), 0, "open now and filing is open: no wait");
  assert.equal(windowWait({ ok: 1, why: "" }, { ...o, fo: false }), 1, "open, but filing is not: next quarter");
  assert.equal(windowWait({ ok: 0, why: "Ohio elects its governor in 2030, not in 2028." }, o), 12, "the latest year the sentence names, in quarters");
  assert.equal(windowWait({ ok: 0, why: "Ohio elects its governor in 2030, not in 2028." }, { ...o, q: 3 }), 9, "later in the year, fewer quarters remain");
  assert.equal(windowWait({ ok: 0, why: "Neither of your state\u2019s Senate seats is up this cycle." }, o), 8, "no year in the sentence: the documented default of two years");
  assert.equal(windowWait({ ok: 0, why: "The last vote was in 2020." }, o), 8, "a year in the past is not a window");
});

test("portrait performance tool: arguments, limits and the report table", () => {
  const pp = require("../tools/qa/gui/portrait-perf");
  assert.deepEqual(pp.args(["--ids=300", "--missing", "--lib=/x"]), { ids: "300", missing: true, lib: "/x" });
  assert.ok(pp.LIMITS.renderMs > 0 && pp.LIMITS.brokenImages === 0, "a missing portrait file is never acceptable");
  const rep = { kind: "synthetic", library: { ids: 2 }, tabs: { People: { faces: 34, drawnFaces: 37, renderPainted: 27, renderDrawn: 140, settlePainted: 49, settleDrawn: 34, broken: 3, scrollP95: 17, scrollP95Drawn: 20 } }, cold: { People: [] }, longTasks: { n: 0, worst: 0 }, heapMB: 16, requests: { failed: 4, expectedMissing: 4, unexpected: [] }, recovery: { failedLoads: 4, fallbackSvgs: 4, connectedBroken: 0 }, errors: [], quality: { minSourcePerDisplayPx: 7.4, decodedMBWorstScreen: 24 }, save: { kb: 900, saveMs: 7, loadMs: 21, sameIdentity: true }, findings: ["People: 3 broken portrait image(s)"] };
  const t = pp.table(rep); assert.match(t, /\| People \| 34 \(drawn 37\) \| 27 \/ 140 \|/); assert.match(t, /FINDINGS:\n- People: 3 broken/);
  // three kinds of evidence stay apart: failed requests, recoveries (replaced images), and images still broken on screen
  assert.match(t, /requests failed 4 \(4 expected: files this run removed\); recovered by drawn face 4 \(drawn fallbacks on screen: 4\); broken still visible 0; page errors 0/);
  assert.match(t, /identity kept true/);
});

test("portrait performance judge: a run that measured nothing, or never exercised the missing-file fallback, is not a pass", () => {
  const pp = require("../tools/qa/gui/portrait-perf");
  const row = (tab, o = {}) => ({ tab, faces: 10, svgFaces: 10, renderMs: 20, settleMs: 50, broken: [], failedLoads: 0, fallbackSvgs: 0, minSharp: 2, decodedMB: 5, heapMB: 20, scroll: { p95: 16 }, ...o });
  const base = () => ({ findings: [], tabs: {}, library: { removed: 0 }, requests: { failed: 0, expectedMissing: 0 }, recovery: { failedLoads: 0, fallbackSvgs: 0, connectedBroken: 0 }, save: { sameIdentity: true, faces: 5 }, quality: { minSourcePerDisplayPx: 2 }, longTasks: { worst: 10 } });
  const J = (rep, o = {}) => (rep.errors = o.errs || [], pp.judge(rep, { on: [row("People")], off: [row("People")], tabs: ["People"], errs: [], unexpected: [], gone: 0, ...o }).findings);
  assert.deepEqual(J(base()), [], "a healthy run");
  assert.match(J(base(), { on: [row("People", { faces: 0 })] }).join("|"), /no painted portrait was drawn on any screen/);
  const r = base(); r.library.removed = 5; assert.match(J(r, { gone: 5 }).join("|"), /5 file\(s\) were removed but none was requested/);
  const r2 = base(); r2.library.removed = 5; r2.requests.expectedMissing = 2; assert.deepEqual(J(r2, { gone: 5 }), [], "removed files that screens asked for exercise the fallback");
  assert.match(J(base(), { on: [row("People", { broken: ["a.webp"] })] }).join("|"), /1 broken portrait image/);
  assert.match(J(base(), { on: [row("People", { renderMs: 900 })] }).join("|"), /render\(\) takes 900 ms/);
  assert.match(J(base(), { errs: ["boom"] }).join("|"), /page errors/);
  const r3 = base(); r3.save.sameIdentity = false; assert.match(J(r3).join("|"), /lost its portrait identity/);
});

test("qa-career tool: it reads the field the game really sets on election night, fails on a missing milestone, and the overlay's folio is styled", () => {
  const fs = require("node:fs"), tool = fs.readFileSync(require("node:path").join(__dirname, "../tools/qa-career.js"), "utf8"), career = fs.readFileSync(require("node:path").join(__dirname, "../src/career.js"), "utf8"), css = fs.readFileSync(require("node:path").join(__dirname, "../src/ui3.css"), "utf8");
  assert.match(career, /en\.pl=mine/, "the game marks the player's own election night with en.pl");
  assert.ok(!/G\.en\.me\b/.test(tool), "the tool must not read G.en.me (it was renamed; the election-night photo was silently never taken)");
  assert.match(tool, /G\.en\.pl/);
  assert.match(tool, /process\.exit\(1\)/, "the run fails instead of printing a clean line when a milestone or the win is missing");
  assert.match(css, /\.night \.hero-folio\{display:flex;flex-direction:column/, "the election-night masthead folio is a stack, not one line of run-together text");
});

test("history: summaries compare by commit and report what appeared, resolved and changed", () => {
  const H = L("history"), mk = (by, qps) => ({ findings: by, perf: { qps, norm: qps }, strategies: {} });
  const d = H.diff(mk({ "a|x": { sev: "high", n: 1 }, "b|y": { sev: "low", n: 5 } }, 20), mk({ "b|y": { sev: "low", n: 5 }, "c|z": { sev: "medium", n: 1 } }, 15));
  assert.deepEqual(d.appeared.map(x => x.k), ["c|z"]); assert.deepEqual(d.resolved.map(x => x.k), ["a|x"]); assert.equal(d.perf.change, -25);
  const all = [{ name: "1", mode: "quick", prov: { commit: "abc123" } }, { name: "2", mode: "quick", prov: { commit: "def456" } }, { name: "3", mode: "full", prov: { commit: "ghi789" } }];
  assert.equal(H.pick(all, "abc", "quick").name, "1"); assert.equal(H.pick(all, "latest", "quick").name, "2"); assert.equal(H.pick(all, "previous", "quick").name, "1"); assert.equal(H.pick(all, "zzz"), null);
});

test("reload equivalence: a controlled partial copy of the player as governor is reported, a consistent game is not", () => {
  const RL = L("reload"), { load } = require("./harness.js"), mk = () => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:5,start:"office",se:"comp",nm:"Reload Tester",ix:-40})`); g.run("render=function(){}"); for (let i = 0; i < 2; i++) g.run("tick(1)"); return g; };
  const clean = RL.compare({ g: mk() }, 3);
  assert.equal(clean.loaded, true); assert.equal(clean.atLoad.paths, 0, "a consistent game stores nothing new at load: " + clean.atLoad.sample); assert.equal(clean.visible, null);
  // CONTROLLED (labeled): the stand-in career.js builds when the player wins the governorship (BL-038); the office is assigned, not won
  const g = mk(); g.run("G.off=1;G.gov=Object.assign({nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1})");
  const bad = RL.compare({ g }, 3);
  assert.ok(bad.atLoad.paths > 10, "relinking the copy adds the player's fields: " + bad.atLoad.paths);
  assert.match(RL.lines(bad).join("\n"), /stored fields differ from the save just written/);
});
