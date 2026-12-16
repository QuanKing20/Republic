"use strict";
// Independent CH13 qualification orchestrator. Writes all raw reruns to a new output directory
// and a compact results.json. No production files are changed.
// Usage:
//   node ch13-study.cjs --out=NEW_DIR --node20=... --node22=... --node24=... --node26=...
//     --chromium159=... --chromium160=... --playwright=node_modules_dir
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const assert = require("node:assert/strict");
const { ROOT, sha256, gateHashes, runtimeInfo, jsonWrite, diffJson } = require("./ch13-lib.cjs");
const { probe } = require("./ch13-math.cjs");
const outDir = path.resolve(process.argv.find(x => x.startsWith("--out=")).slice(6));
if (fs.existsSync(outDir) && fs.readdirSync(outDir).length) throw Error("output directory must be new or empty: " + outDir);
fs.mkdirSync(outDir, { recursive: true });
function arg(name) {
  const hit = process.argv.find(x => x.startsWith("--" + name + "="));
  if (!hit) throw Error("--" + name + "=... required");
  return hit.slice(name.length + 3);
}
const bins = {
  20: arg("node20"), 22: arg("node22"), 24: arg("node24"), 26: arg("node26"),
  c159: arg("chromium159"), c160: arg("chromium160"), playwright: arg("playwright")
};
for (const f of Object.values(bins)) assert(fs.existsSync(f), "missing binary/path: " + f);
const WORK = require(path.join(ROOT, "docs/ch12/results.json"));
const hash = sha256;
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const rel = f => path.relative(outDir, f).replace(/\\/g, "/");
const envBase = { ...process.env, NODE_OPTIONS: "" };
function spawnAsync(bin, args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const p = cp.spawn(bin, args, { cwd: ROOT, env: { ...envBase, ...extraEnv }, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    p.stdout.on("data", d => stdout += d); p.stderr.on("data", d => stderr += d);
    p.on("error", reject);
    p.on("close", code => resolve({ code, stdout, stderr }));
  });
}
async function must(bin, args, extraEnv) {
  const r = await spawnAsync(bin, args, extraEnv);
  if (r.code !== 0) throw Error("command failed (" + r.code + ")" + (r.stderr || r.stdout).slice(0, 2000));
  return r;
}
async function pool(tasks, limit = 4) {
  const out = new Array(tasks.length); let next = 0;
  async function worker() { while (next < tasks.length) { const i = next++; out[i] = await tasks[i](); } }
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return out;
}

(async () => {
  const result = {
    chamber: 13, kind: "independent determinism qualification",
    base: "289f388e8ce697a27a31bb7e36d9696362cd54df",
    runner: runtimeInfo(), generatedBy: "tools/qa/ch13-study.cjs",
    binaries: {}, gateHashes: gateHashes(),
    work: { commit: WORK.base, gate: WORK.gate, initUnequalPublished: WORK.init.unequalResults }
  };
  for (const [k, f] of Object.entries(bins)) result.binaries[k] = { path: f.replace(/\\/g, "/"), sha256: k === "playwright" ? null : hash(fs.readFileSync(f)) };
  result.gateHashes.matchesWorkLf = result.gateHashes.lf === WORK.gate;

  // 0. Math probes in four Node runtimes.
  const math = {};
  for (const v of [20, 22, 24, 26]) {
    const r = await must(bins[v], ["tools/qa/ch13-math.cjs"]);
    math[v] = JSON.parse(r.stdout);
  }
  const mathDiff = (a, b) => {
    const rows = [];
    for (const k of Object.keys(a)) {
      assert(k in b, "probe key " + k);
      const n = a[k].filter((v, i) => !Object.is(v, b[k][i])).length;
      if (n) rows.push([k, n]);
    }
    return rows;
  };
  result.mathProbes = {
    valuesPerRuntime: Object.fromEntries(Object.entries(math).map(([v, x]) => [v, x.values])),
    diff20vs22: mathDiff(math[20].probe, math[22].probe),
    diff22vs24: mathDiff(math[22].probe, math[24].probe),
    diff24vs26: mathDiff(math[24].probe, math[26].probe),
    diff22vs26: mathDiff(math[22].probe, math[26].probe),
    probesPow: Object.fromEntries(Object.entries(math).map(([v, x]) => [v, x.probe.pow]))
  };

  // 1. Initialization instrumentation and single-site swaps (Node 22, 24, 26).
  const initDir = path.join(outDir, "init"); fs.mkdirSync(initDir);
  await pool([22, 26, 24].map(v => async () => {
    await must(bins[v], ["tools/qa/ch13-init.cjs", "trace", path.join(initDir, "o" + v + ".json")]);
  }), 3);
  const init = { 22: readJson(path.join(initDir, "o22.json")), 26: readJson(path.join(initDir, "o26.json")), 24: readJson(path.join(initDir, "o24.json")) };
  await pool([1, 2606, 2608].map(i => async () => {
    await must(bins[26], ["tools/qa/ch13-init.cjs", "swap", path.join(initDir, "s" + i + ".json"), path.join(initDir, "o22.json"), String(i)]);
  }), 3);
  const swaps = [1, 2606, 2608].map(i => {
    const x = readJson(path.join(initDir, "s" + i + ".json"));
    return { index: i, site: x.substitutions[0].site, otherNative: x.substitutions[0].otherNative, used: x.substitutions[0].used, after: x.saveHash, matchesNode22: x.saveHash === init[22].saveHash, matchesNode26: x.saveHash === init[26].saveHash, stack: x.substitutions[0].stack };
  });
  const powDiff = [];
  for (let i = 0; i < init[22].powers.length; i++) {
    if (!Object.is(init[22].powers[i][3], init[26].powers[i][3])) powDiff.push(i);
  }
  const powBySite = {};
  for (const i of powDiff) { const k = init[22].powers[i][0]; powBySite[k] = (powBySite[k] || 0) + 1; }
  const siteCounts = body => { const o = {}; for (const p of body) o[p[0]] = (o[p[0]] || 0) + 1; return o; };
  result.init = {
    powers: init[22].powerCount, sites: siteCounts(init[22].powers), powerCountEqual: [24, 26].every(v => init[v].powerCount === init[22].powerCount),
    hashes: { 22: init[22].saveHash, 24: init[24].saveHash, 26: init[26].saveHash },
    chars: { 22: init[22].saveChars, 24: init[24].saveChars, 26: init[26].saveChars },
    unequalResults: { windows22vs26: powDiff.length, workLinuxPublished: WORK.init.unequalResults, difference: WORK.init.unequalResults - powDiff.length },
    firstUnequalIndex: powDiff[0], firstUnequal22: init[22].powers[powDiff[0]], firstUnequal26: init[26].powers[powDiff[0]],
    unequalBySite: powBySite, ledger22: init[22].ledger, ledger26: init[26].ledger,
    ledgerMatchesWork: JSON.stringify([init[22].ledger, init[26].ledger]) === JSON.stringify(WORK.init.ledger),
    saveHashesMatchWork: init[22].saveHash === WORK.init.saves[0] && init[26].saveHash === WORK.init.saves[1],
    swaps, targetIndex2608Site: init[22].powers[2608] && init[22].powers[2608][0]
  };

  // 2. Cost probe on the isolated Q15 roster/state.
  const roster = JSON.stringify([["J1", 0.83], ["J2", 0.68], ["J3", 0.59], ["J4", 0.55], ["J5", 0.86], ["J6", 0.54], ["J7", 0.72]]);
  const costOut = {};
  for (const v of [22, 26]) {
    const r = await must(bins[v], ["tools/qa/ch13-cost.cjs", roster, "-125957658"]);
    costOut[v] = JSON.parse(r.stdout);
  }
  const costWork = { 22: require(path.join(ROOT, "docs/ch12/cost22.json")), 26: require(path.join(ROOT, "docs/ch12/cost26.json")) };
  result.cost = {
    node22: costOut[22], node26: costOut[26],
    countsMatchWork: [22, 26].every(v => ["native", "binary", "plain", "keys"].every(k => JSON.stringify(costOut[v].counts[k]) === JSON.stringify(costWork[v].counts[k]))),
    work22Present: !!costWork[22].counts, work26Present: !!costWork[26].counts
  };

  // 3. Career traces: cautious OH/D/301, Q31, with call stacks, Q31 race pools and Q30 Luis probes.
  const traceDir = path.join(outDir, "trace"); fs.mkdirSync(traceDir);
  const job31 = { strategy: "cautious", st: "OH", pt: "D", sd: 301, q: 31 };
  const traceSaves = path.join(traceDir, "saves");
  const traceFiles = { 22: "t22.json", 26: "t26.json", 24: "t24.json", old26: "told26.json" };
  const traceJobs = [
    { name: "22", bin: bins[22], flag: [], extra: ["--calls", "--calls-through=31", "--stack-quarter=31", "--race-quarter=31", "--actions", "--probe-luis", "--saves=" + path.join(traceSaves, "22")] },
    { name: "26", bin: bins[26], flag: [], extra: ["--calls", "--calls-through=31", "--stack-quarter=31", "--race-quarter=31", "--actions", "--probe-luis", "--saves=" + path.join(traceSaves, "26")] },
    { name: "24", bin: bins[24], flag: [], extra: ["--race-quarter=31", "--probe-luis", "--saves=" + path.join(traceSaves, "24")] },
    { name: "old26", bin: bins[26], flag: ["--no-use-std-math-pow"], extra: ["--race-quarter=31", "--probe-luis", "--saves=" + path.join(traceSaves, "old26")] }
  ];
  await pool(traceJobs.map(t => async () => {
    const out = path.join(traceDir, traceFiles[t.name]);
    await must(t.bin, [...t.flag, "tools/qa/ch13-career.cjs", "--job=" + JSON.stringify(job31), "--method=native", "--out=" + out, ...t.extra]);
  }), 4);
  const tr = {}; for (const [k, f] of Object.entries(traceFiles)) tr[k] = readJson(path.join(traceDir, f));
  const q15Save = v => readJson(path.join(traceSaves, v, "q15.json"));
  const pressInfo = save => {
    const st = save.G.sx.st.find(s => s.k === "int");
    return { title: st && st.t, selected: st && st.d && st.d.j, jobs: save.G.sx.jr.map(x => [x.id, x.skep]) };
  };
  const compactTrace = x => x.trace.map(r => ({ q: r.q, R: r.R, storyR: r.storyR, hash: r.hash, luis: r.luis }));
  const decision15 = x => {
    const d = x.decisions.find(z => z.q === 15);
    return d ? { q: d.q, state: d.state, roster: d.roster, pairs: d.pairs, order: d.order, selected: d.selected, postR: d.postR } : null;
  };
  const q15Title = {};
  for (const v of ["22", "26", "24", "old26"]) q15Title[v] = pressInfo(q15Save(v));
  result.oh = {
    job: job31, q15SaveHashes: Object.fromEntries(["22", "26", "24", "old26"].map(v => [v, hash(fs.readFileSync(path.join(traceSaves, v, "q15.json"), "utf8"))])),
    q15Press: q15Title,
    decisions15: Object.fromEntries(["22", "26", "24", "old26"].map(v => [v, decision15(tr[v])])),
    decisions27: Object.fromEntries(["22", "26", "24", "old26"].map(v => { const d = tr[v].decisions.find(z => z.q === 27); return [v, d ? [d.pairs.length, d.selected, d.postR, d.state] : null]; })),
    traces: Object.fromEntries(Object.keys(tr).map(v => [v, compactTrace(tr[v])])),
    q30Luis: Object.fromEntries(["22", "26", "24", "old26"].map(v => [v, tr[v].trace[30].luis])),
    q31RaceAtFirstMainDiffR: Object.fromEntries(["22", "26", "24", "old26"].map(v => [v, tr[v].races.find(r => r.R === -1757600245) || null])),
    traceLengths: Object.fromEntries(Object.keys(tr).map(v => [v, tr[v].trace.length])),
    actions: Object.fromEntries(["22", "26", "24", "old26"].map(v => [v, { count: Array.isArray(tr[v].actions) ? tr[v].actions.length : null }]))
  };
  // Trace comparisons against Work Linux published traces and each other.
  const traceMismatch = (a, b) => {
    const idx = []; for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i].hash !== b[i].hash) idx.push(i); return idx;
  };
  const rMismatch = (a, b) => {
    const idx = []; for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i].R !== b[i].R) idx.push(i); return idx;
  };
  const wTr = { 22: WORK.oh.traces["22"], 26: WORK.oh.traces["26"], old: WORK.oh.traces.old };
  result.oh.compare = {
    node22HashMismatchesWork: traceMismatch(tr[22].trace, wTr[22]),
    node22HashEqualCount: tr[22].trace.filter((x, i) => x.hash === wTr[22][i].hash).length,
    node22DecisionsEqualWork: (() => { const a = decision15(tr[22]), b = WORK.oh.decisions["22"]; return a.state === b.state && a.selected === b.order[0] && a.postR === b.storyR && a.pairs.length === b.pairs.length && JSON.stringify(a.roster) === JSON.stringify(b.roster) && JSON.stringify(a.order) === JSON.stringify(b.order) && JSON.stringify(a.pairs) === JSON.stringify(b.pairs); })(),
    node26WindowsHashMismatchesWork: traceMismatch(tr[26].trace, wTr[26]),
    node26WindowsHashEqualQuarters: tr[26].trace.map((x, i) => x.hash === wTr[26][i].hash ? i : null).filter(i => i !== null),
    node26WindowsRMatchesWorkAllQuarters: rMismatch(tr[26].trace, wTr[26]).length === 0,
    node26WindowsDecisionsEqualWork: (() => { const a = decision15(tr[26]), b = WORK.oh.decisions["26"]; return a.state === b.state && a.selected === b.order[0] && a.postR === b.storyR && a.pairs.length === b.pairs.length && JSON.stringify(a.roster) === JSON.stringify(b.roster) && JSON.stringify(a.order) === JSON.stringify(b.order) && JSON.stringify(a.pairs) === JSON.stringify(b.pairs); })(),
    q15TitlesMatchWork: { node22: q15Title["22"].title === WORK.oh.decisions["22"].title, node26: q15Title["26"].title === WORK.oh.decisions["26"].title },
    node22vs26FirstHashDiff: traceMismatch(tr[22].trace, tr[26].trace)[0],
    node22vs26FirstRDiff: rMismatch(tr[22].trace, tr[26].trace)[0],
    node22vs24FirstHashDiff: traceMismatch(tr[22].trace, tr[24].trace)[0],
    node22vs24FirstRDiff: rMismatch(tr[22].trace, tr[24].trace)[0],
    node26vs24FirstHashDiff: traceMismatch(tr[26].trace, tr[24].trace)[0],
    node26vs24FirstRDiff: rMismatch(tr[26].trace, tr[24].trace)[0],
    old26VsNode22FirstHashDiff: traceMismatch(tr.old26.trace, tr[22].trace)[0],
    old26VsWorkOldHashMismatches: traceMismatch(tr.old26.trace, wTr.old),
    old26RMatchesNode26AllQuarters: rMismatch(tr.old26.trace, tr[26].trace).length === 0,
    q15FirstTwoPairs: {
      node22: decision15(tr[22]).pairs.slice(0, 2), node26: decision15(tr[26]).pairs.slice(0, 2),
      sameFirstPair: JSON.stringify(decision15(tr[22]).pairs[0]) === JSON.stringify(decision15(tr[26]).pairs[0]),
      pair1DrawsEqual: JSON.stringify(decision15(tr[22]).pairs[1].slice(2, 4)) === JSON.stringify(decision15(tr[26]).pairs[1].slice(2, 4)),
      pair1OpponentDiffers: decision15(tr[22]).pairs[1][1] !== decision15(tr[26]).pairs[1][1]
    },
    q30LuisMatchesWork: (() => {
      const same = (luis, prior) => !!luis && luis.nm === prior.name && luis.lv === prior.lv && JSON.stringify(luis.out || null) === JSON.stringify(prior.out || null);
      return { node22: same(tr[22].trace[30].luis, WORK.oh.races["22"].prior), node26: same(tr[26].trace[30].luis, WORK.oh.races["26"].prior) };
    })(),
    q31RaceMatchesWorkPool: (() => {
      const a = tr[22].races.find(r => r.R === -1757600245), b = tr[26].races.find(r => r.R === -1757600245);
      return { node22: JSON.stringify(a && a.ids) === JSON.stringify(WORK.oh.races["22"].pool.ids), node26: JSON.stringify(b && b.ids) === JSON.stringify(WORK.oh.races["26"].pool.ids) };
    })()
  };
  // Call stream analysis from Node 22 and Node 26 native runs.
  const flattenCalls = x => x.calls.flatMap(bl => bl.calls.map(c => [bl.q, ...c]));
  const f22 = flattenCalls(tr[22]), f26 = flattenCalls(tr[26]);
  const mainOf = x => x.filter(r => r[3] === 0), storyOf = x => x.filter(r => r[3] > 0);
  const m22 = mainOf(f22), m26 = mainOf(f26);
  let allI = 0; while (allI < Math.min(f22.length, f26.length) && JSON.stringify(f22[allI]) === JSON.stringify(f26[allI])) allI++;
  let mainI = 0; while (mainI < Math.min(m22.length, m26.length) && JSON.stringify(m22[mainI]) === JSON.stringify(m26[mainI])) mainI++;
  const cutStack = row => row ? { q: row[4], preR: row[1], value: row[2], depth: row[3], stack: row[5] } : null;
  const firstMainRows = [mainI - 1, mainI, mainI + 1].map(i => ({ i, node22: cutStack(m22[i]), node26: cutStack(m26[i]) }));
  const atR = R => {
    const a = m22.findIndex(r => r[1] === R), b = m26.findIndex(r => r[1] === R);
    return { index22: a, index26: b, node22: [a - 1, a, a + 1].map(i => cutStack(m22[i])), node26: [b - 1, b, b + 1].map(i => cutStack(m26[i])) };
  };
  const storyAtQ15 = x => storyOf(x).filter(r => r[4] === 15);
  const s15a = storyAtQ15(f22), s15b = storyAtQ15(f26);
  let sI = 0; while (sI < Math.min(s15a.length, s15b.length) && JSON.stringify(s15a[sI]) === JSON.stringify(s15b[sI])) sI++;
  result.oh.callStream = {
    totalDraws22: f22.length, totalDraws26: f26.length, mainDraws22: m22.length, mainDraws26: m26.length,
    storyDraws22: f22.length - m22.length, storyDraws26: f26.length - m26.length,
    firstDifferingCallIndexIncludingStory: allI, firstDifferingCall22: f22[allI], firstDifferingCall26: f26[allI],
    firstMainStreamDiffIndex: mainI, firstMainRows,
    rMinus1757600245: atR(-1757600245),
    q15StoryDraws: { node22: s15a.length, node26: s15b.length, firstDiffIndex: sI, node22FirstDiff: s15a[sI], node26FirstDiff: s15b[sI] }
  };

  // 4. Controls on Node 26 legacy binary (matches Work's "old" control engine).
  const ctrlDir = path.join(outDir, "controls"); fs.mkdirSync(ctrlDir);
  const ctrlJobs = ["identity", "count"].map(m => async () => {
    await must(bins[26], ["--no-use-std-math-pow", "tools/qa/ch13-career.cjs", "--job=" + JSON.stringify(job31), "--method=" + m, "--probe-luis", "--out=" + path.join(ctrlDir, m + ".json")]);
  });
  await pool(ctrlJobs, 2);
  const controls = {}; for (const m of ["identity", "count"]) {
    const x = readJson(path.join(ctrlDir, m + ".json"));
    const d = x.decisions.find(z => z.q === 15);
    controls[m] = { first: d.override, comparisons: d.pairs.length, storyQ30: x.trace[30].storyR, retirement: x.trace[30].luis && x.trace[30].luis.out, mainQ31: x.R, saveHash: x.saveHash, matchesWork: false };
    const w = WORK.oh.controls[m];
    controls[m].matchesWork = JSON.stringify({ first: controls[m].first, comparisons: controls[m].comparisons, storyQ30: controls[m].storyQ30, retirement: controls[m].retirement, mainQ31: controls[m].mainQ31 }) === JSON.stringify(w);
  }
  result.controls = controls;

  // 5. Focused compatibility panels (frozen five gate jobs; selected legacy/insertion/keys arms).
  const gateText = fs.readFileSync(path.join(ROOT, "tests/career-holdout.test.js"), "utf8");
  const gateJobs = [...gateText.matchAll(/\{ strategy: "(\w+)", st: "(\w+)", pt: "(\w+)", sd: (\d+), q: 64 \}/g)].map(([, strategy, st, pt, sd]) => ({ strategy, st, pt, sd: +sd, q: 64 }));
  assert.equal(gateJobs.length, 5);
  const panelDir = path.join(outDir, "panels"); fs.mkdirSync(panelDir);
  const arms = {
    p22: { bin: bins[22], flag: [], method: "native", jobs: gateJobs },
    p26: { bin: bins[26], flag: [], method: "native", jobs: gateJobs },
    p24: { bin: bins[24], flag: [], method: "native", jobs: gateJobs },
    pold: { bin: bins[26], flag: ["--no-use-std-math-pow"], method: "native", jobs: gateJobs },
    pboth: { bin: bins[26], flag: ["--no-use-std-math-pow"], method: "binary", jobs: gateJobs },
    preverse: { bin: bins[22], flag: [], method: "plain", jobs: gateJobs },
    k22: { bin: bins[22], flag: [], method: "keys", jobs: [gateJobs[0], { ...gateJobs[3], sd: 12304 }, { ...gateJobs[4], sd: 12305 }] },
    k26: { bin: bins[26], flag: [], method: "keys", jobs: [gateJobs[0], { ...gateJobs[3], sd: 12304 }, { ...gateJobs[4], sd: 12305 }] }
  };
  const panelTasks = [];
  for (const [arm, spec] of Object.entries(arms)) {
    for (let i = 0; i < spec.jobs.length; i++) {
      panelTasks.push({ arm, i, job: spec.jobs[i], bin: spec.bin, flag: spec.flag, method: spec.method, out: path.join(panelDir, arm + "-" + spec.jobs[i].sd + ".json") });
    }
  }
  await pool(panelTasks.map(t => async () => {
    await must(t.bin, [...t.flag, "tools/qa/ch13-career.cjs", "--job=" + JSON.stringify(t.job), "--method=" + t.method, "--out=" + t.out]);
  }), 4);
  const panels = {};
  for (const arm of Object.keys(arms)) panels[arm] = arms[arm].jobs.map(j => {
    const x = readJson(path.join(panelDir, arm + "-" + j.sd + ".json"));
    return { job: j, node: x.node, v8: x.v8, method: x.method, execArgv: x.execArgv, ms: x.ms, held: x.held, won: x.won, lost: x.lost, wonOffices: x.wonOffices, lostOffices: x.lostOffices, cash: x.cash, R: x.R, save: x.saveHash, trace15Hash: x.trace[15] && x.trace[15].hash };
  });
  const outcomeFields = ["held", "won", "lost", "wonOffices", "lostOffices", "cash", "R"];
  const compareRows = (our, work) => {
    const out = { saveMatches: 0, RMatches: 0, outcomeMatches: 0, mismatches: [] };
    our.forEach((r, i) => {
      const w = work[i];
      if (!w) { out.mismatches.push({ i, missingWork: true }); return; }
      if (r.save === w.save) out.saveMatches++;
      if (r.R === w.R) out.RMatches++;
      const fields = outcomeFields.filter(k => JSON.stringify(r[k]) !== JSON.stringify(w[k]));
      if (!fields.length) out.outcomeMatches++; else out.mismatches.push({ sd: r.job.sd, fields, ours: Object.fromEntries(fields.map(k => [k, r[k]])), work: Object.fromEntries(fields.map(k => [k, w[k]])) });
    });
    return out;
  };
  result.panels = {
    jobs: gateJobs, arms: panels,
    compare: {
      p22VsWork: compareRows(panels.p22, WORK.panels.p22.rows),
      p26WindowsVsWorkLinux: compareRows(panels.p26, WORK.panels.p26.rows),
      poldVsWork: compareRows(panels.pold, WORK.panels.pold.rows),
      pbothVsP22: compareRows(panels.pboth, panels.p22),
      preverseVsPold: compareRows(panels.preverse, panels.pold),
      pbothVsWorkP22: compareRows(panels.pboth, WORK.panels.p22.rows),
      preverseVsWorkPold: compareRows(panels.preverse, WORK.panels.pold.rows),
      p24VsP22: compareRows(panels.p24, panels.p22),
      p24VsP26: compareRows(panels.p24, panels.p26),
      p26VsP22: compareRows(panels.p26, panels.p22),
      heldPatterns: Object.fromEntries(Object.keys(arms).map(a => [a, panels[a].map(r => r.held).join("")])),
      workHeldPatterns: { p22: WORK.panels.p22.rows.map(r => r.held).join(""), p26: WORK.panels.p26.rows.map(r => r.held).join(""), pold: WORK.panels.pold.rows.map(r => r.held).join("") }
    },
    keysHoldout: {
      selectedSeeds: arms.k22.jobs.map(j => j.sd),
      k22R: panels.k22.map(r => [r.job.sd, r.R, r.save]),
      k26R: panels.k26.map(r => [r.job.sd, r.R, r.save]),
      k22VsK26RDriftSeeds: panels.k22.filter((r, i) => r.R !== panels.k26[i].R).map(r => r.job.sd),
      workK22RowsForSelectedSeeds: WORK.panels.k22.rows.filter(r => arms.k22.jobs.some(j => j.sd === r.job.sd)).map(r => [r.job.sd, r.R, r.save]),
      workK26RowsForSelectedSeeds: WORK.panels.k26.rows.filter(r => arms.k26.jobs.some(j => j.sd === r.job.sd)).map(r => [r.job.sd, r.R, r.save]),
      workDriftExpected: WORK.panels.k22.rows.filter((r, i) => r.R !== WORK.panels.k26.rows[i].R).map(r => r.job.sd)
    }
  };

  // 6. Frozen Node check with genuine Node 20/22/24/26 gate logs; record inherited Windows CRLF weakness.
  const checkDir = path.join(outDir, "checks"); fs.mkdirSync(checkDir);
  const ch12check = await spawnAsync(bins[26], ["--test", "tools/qa/ch12-check.cjs"]);
  fs.writeFileSync(path.join(checkDir, "ch12-check-windows.log"), (ch12check.stdout || "") + (ch12check.stderr || "") + "EXIT:" + ch12check.code + "\n");
  const gateLogs = {};
  for (const v of [20, 22, 24, 26]) {
    const f = path.join(ROOT, "docs/ch13/gate" + v + ".log");
    if (fs.existsSync(f)) {
      const t = fs.readFileSync(f, "utf8");
      gateLogs[v] = { file: "docs/ch13/gate" + v + ".log", sha256: hash(t), pass: /pass \d+/i.test(t) ? (t.match(/pass (\d+)/i) || [])[1] : null, fail: /fail (\d+)/i.test(t) ? (t.match(/fail (\d+)/i) || [])[1] : null, exit: t.match(/EXIT:(\d+)/) ? +t.match(/EXIT:(\d+)/)[1] : null };
    }
  }
  result.checks = { ch12CheckOnWindows: { exit: ch12check.code, log: "checks/ch12-check-windows.log", failedGateHashOnly: /gate.*hash|frozen contract/i.test(ch12check.stdout + ch12check.stderr) }, gateLogs };
  const execLogFile = path.join(ROOT, "docs/ch13/executive-inherited.log");
  if (fs.existsSync(execLogFile)) {
    const t = fs.readFileSync(execLogFile, "utf8");
    result.checks.executiveInherited = { file: "docs/ch13/executive-inherited.log", sha256: hash(t), fail: (t.match(/fail (\d+)/i) || [])[1], pass: (t.match(/pass (\d+)/i) || [])[1], exit: t.match(/EXIT:(\d+)/) ? +t.match(/EXIT:(\d+)/)[1] : null, failures: [...t.matchAll(/not ok \d+ - (.+)/g)].map(m => m[1]) };
  }

  // 7. Browser qualification with two installed Chromium versions in parallel.
  const browserDir = path.join(outDir, "browser"); fs.mkdirSync(browserDir);
  const pwEnv = { NODE_PATH: bins.playwright };
  const browserTask = (version, chrome) => ({
    out: path.join(browserDir, "browser" + version + ".json"),
    saves: path.join(browserDir, "saves" + version),
    args: ["tools/qa/ch13-browser.cjs", "--out=" + path.join(browserDir, "browser" + version + ".json"), "--saves=" + path.join(browserDir, "saves" + version), "--chromium=" + chrome,
      "--node22-q14=" + path.join(traceSaves, "22", "q14.json"), "--node26-q14=" + path.join(traceSaves, "26", "q14.json"), "--node22-q30=" + path.join(traceSaves, "22", "q30.json"), "--math=" + path.join(outDir, "node26-math.json")]
  });
  jsonWrite(path.join(outDir, "node26-math.json"), math[26]);
  const bt = [browserTask("159", bins.c159), browserTask("160", bins.c160)];
  await pool(bt.map(t => async () => {
    const r = await spawnAsync(process.execPath, t.args, pwEnv);
    if (r.code !== 0) throw Error("browser failed: " + (r.stderr || r.stdout).slice(0, 1500));
    fs.writeFileSync(t.out + ".stdout", r.stdout);
    fs.writeFileSync(t.out + ".stderr", r.stderr);
  }), 2);
  const browser = { 159: readJson(bt[0].out), 160: readJson(bt[1].out) };
  result.browser = {};
  for (const v of ["159", "160"]) {
    const b = browser[v];
    const diffPaths = target => {
      const sNode = JSON.parse(init[target].save), sB = JSON.parse(fs.readFileSync(path.join(outDir, "browser", "saves" + v, "browser-q0.json"), "utf8"));
      const d = diffJson(sNode, sB, "");
      const by = {}; for (const x of d) { const p = x.path.replace(/^\/G\/S\/[A-Z]{2}/, "/G/S/*"); by[p] = (by[p] || 0) + 1; }
      return { leafCount: d.length, byPath: by, first: d.slice(0, 5) };
    };
    const bm = b.mathBrowser;
    result.browser[v] = {
      chromium: b.chromium, navigator: b.navigator, consoleErrors: b.consoleErrors, pageErrors: b.pageErrors, requestsFailed: b.requestsFailed, displayed: b.displayed,
      mathDiffVsNode26: mathDiff(bm, math[26].probe), mathDiffVsNode22: mathDiff(bm, math[22].probe),
      q0: { hash: b.q0.hash, chars: b.q0.chars, R: b.q0.R, intro: b.q0.intro, created: b.q0.created },
      q0DiffVsNode22: diffPaths("22"), q0DiffVsNode26: diffPaths("26"), q0DiffVsNode24: diffPaths("24"),
      trace: b.trace,
      q14: { hash: b.q14.hash, R: b.q14.R, storyR: b.q14.storyR, export: b.q14.export },
      q15: { hash: b.q15.hash, R: b.q15.R, storyR: b.q15.storyR, press: b.q15.press, luis: b.q15.luis, export: b.q15.export },
      slot1: b.slot1,
      importNode22Q14: { inputHash: b.importNode22Q14.inputHash, after: b.importNode22Q14.after, info: b.importNode22Q14.info, exactRestored: b.importNode22Q14.exactRestored, next: b.importNode22Q14.next },
      importNode26Q14: { inputHash: b.importNode26Q14.inputHash, after: b.importNode26Q14.after, info: b.importNode26Q14.info, exactRestored: b.importNode26Q14.exactRestored, next: b.importNode26Q14.next },
      importOwnQ14: { exactRestored: b.importOwnQ14.exactRestored, after: b.importOwnQ14.after, next: b.importOwnQ14.next, replaysOriginalQ15: b.importOwnQ14.replaysOriginalQ15 },
      importNode22Q30: { inputHash: b.importNode22Q30.inputHash, after: b.importNode22Q30.after, info: b.importNode22Q30.info, exactRestored: b.importNode22Q30.exactRestored, next: b.importNode22Q30.next },
      badImports: b.badImports.map(x => ({ label: x.label, unchanged: x.unchanged, error: x.error, ui: x.ui })),
      browserVsNodeVerdict: {
        q1RMatchesNode: b.trace[1].R === tr[22].trace[1].R && b.trace[1].storyR === tr[22].trace[1].storyR,
        firstMainRDivergenceQuarter: (() => { for (let i = 0; i < b.trace.length; i++) if (b.trace[i].R !== tr[22].trace[i].R) return i; return null; })(),
        firstMainRDivergenceQuarterVs26: (() => { for (let i = 0; i < b.trace.length; i++) if (b.trace[i].R !== tr[26].trace[i].R) return i; return null; })()
      }
    };
  }
  result.browser.compare = {
    versionsIdentical: {
      q0: browser["159"].q0.hash === browser["160"].q0.hash,
      traceAll: (() => {
        const norm = x => x.trace.map(r => [r.q, r.hash, r.R, r.storyR, r.intro]);
        return JSON.stringify(norm(browser["159"])) === JSON.stringify(norm(browser["160"]));
      })(),
      math: JSON.stringify(browser["159"].mathBrowser) === JSON.stringify(browser["160"].mathBrowser),
      q14q15Exports: browser["159"].q14.export.hash === browser["160"].q14.export.hash && browser["159"].q15.export.hash === browser["160"].q15.export.hash
    },
    firstMainRDivergenceNode22: result.browser["160"].browserVsNodeVerdict.firstMainRDivergenceQuarter
  };

  // 8. Resume and packed-slot checks across Node 22/24/26.
  const resumeDir = path.join(outDir, "resume"); fs.mkdirSync(resumeDir);
  const saves4 = [
    ["node22-q14", path.join(traceSaves, "22", "q14.json")],
    ["node26-q14", path.join(traceSaves, "26", "q14.json")],
    ["node22-q30", path.join(traceSaves, "22", "q30.json")],
    ["node26-q30", path.join(traceSaves, "26", "q30.json")]
  ];
  await pool([22, 26, 24].map(v => async () => {
    const r = await must(bins[v], ["tools/qa/ch13-resume.cjs", ...saves4.map(x => x[1])]);
    jsonWrite(path.join(resumeDir, "node" + v + ".json"), JSON.parse(r.stdout));
  }), 3);
  const compactResume = (x, labels = saves4.map(s => s[0])) => ({
    node: x.node, runtime: { v8: x.v8, platform: x.platform, execArgv: x.execArgv },
    out: x.out.map((o, i) => ({
      label: labels[i] || o.file, file: o.file, q: o.q, inputHash: o.inputHash, restoredHash: o.restoredHash, packed: o.packed, rawStoredHash: o.rawStoredHash,
      decodedMatches: o.decodedMatches, reloadedPackedHash: o.reloadedPackedHash,
      tickNextHash: o.tickNextHash, uiNextHash: o.uiNextHash,
      beforeR: o.before.R, afterR: o.after.R, beforeStoryR: o.before.storyR, afterStoryR: o.after.storyR,
      afterLuis: o.after.luis, beforePress: o.before.press, afterPress: o.after.press
    }))
  });
  const resume = { node22: compactResume(readJson(path.join(resumeDir, "node22.json"))), node24: compactResume(readJson(path.join(resumeDir, "node24.json"))), node26: compactResume(readJson(path.join(resumeDir, "node26.json"))) };
  result.resume = {
    inputs: { node22q14: hash(fs.readFileSync(saves4[0][1], "utf8")), node26q14: hash(fs.readFileSync(saves4[1][1], "utf8")), node22q30: hash(fs.readFileSync(saves4[2][1], "utf8")), node26q30: hash(fs.readFileSync(saves4[3][1], "utf8")) },
    inputsMatchWork: {
      node22q14: resume.node22.out[0].inputHash === WORK.resume[0][0].input,
      node26q14: resume.node22.out[1].inputHash === WORK.resume[0][1].input,
      node22q30: resume.node22.out[2].inputHash === WORK.resume[0][2].input,
      node26q30Windows: resume.node22.out[3].inputHash === WORK.resume[0][3].input
    },
    nodes: resume,
    nextQuarterAllDistinct: {
      node22q14: new Set([resume.node22.out[0].tickNextHash, resume.node24.out[0].tickNextHash, resume.node26.out[0].tickNextHash]).size,
      node26q14: new Set([resume.node22.out[1].tickNextHash, resume.node24.out[1].tickNextHash, resume.node26.out[1].tickNextHash]).size,
      node22q30: new Set([resume.node22.out[2].tickNextHash, resume.node24.out[2].tickNextHash, resume.node26.out[2].tickNextHash]).size,
      node26q30: new Set([resume.node22.out[3].tickNextHash, resume.node24.out[3].tickNextHash, resume.node26.out[3].tickNextHash]).size
    },
    workComparison: {
      node22DirectTickMatches: [0, 1, 2].map(i => resume.node22.out[i].tickNextHash === WORK.resume[0][i].next),
      node26WorkLinuxNext: [0, 1, 2, 3].map(i => WORK.resume[1][i].next),
      node26WindowsDirectTick: [0, 1, 2, 3].map(i => resume.node26.out[i].tickNextHash),
      storyRvsWork: { node22: resume.node22.out.map(o => o.afterStoryR), work22: WORK.resume[0].map(o => o.story), node26: resume.node26.out.map(o => o.afterStoryR), work26: WORK.resume[1].map(o => o.story), byteDifferentFromWorkNode26: resume.node26.out.map((o, i) => o.tickNextHash !== WORK.resume[1][i].next) }
    }
  };

  // 9. Browser-origin saves loaded and continued in Node 22/24/26.
  const bsave0 = path.join(browserDir, "saves160", "browser-q0.json");
  const bsave14 = path.join(browserDir, "saves160", "browser-q14-export.json");
  assert(fs.existsSync(bsave0) && fs.existsSync(bsave14), "browser saves missing");
  await pool([22, 26, 24].map(v => async () => {
    const r = await must(bins[v], ["tools/qa/ch13-resume.cjs", bsave0, bsave14]);
    jsonWrite(path.join(resumeDir, "browser-node" + v + ".json"), JSON.parse(r.stdout));
  }), 3);
  const bres = {}; for (const v of [22, 26, 24]) bres[v] = compactResume(readJson(path.join(resumeDir, "browser-node" + v + ".json")), ["browser-q0", "browser-q14-export"]);
  result.browserResumeInNodes = {
    browserQ0Hash: browser["160"].q0.hash, browserQ14Hash: browser["160"].q14.hash,
    browserNextHashes: { q1: browser["160"].trace[1].hash, q15: browser["160"].trace[15].hash },
    nodes: bres,
    restoredExactlyInAllNodes: [22, 26, 24].every(v => bres[v].out[0].restoredHash === browser["160"].q0.hash && bres[v].out[1].restoredHash === browser["160"].q14.hash),
    continuationDiffersFromBrowser: {
      q1: [22, 26, 24].map(v => bres[v].out[0].tickNextHash !== browser["160"].trace[1].hash),
      q15: [22, 26, 24].map(v => bres[v].out[1].tickNextHash !== browser["160"].trace[15].hash)
    }
  };

  // 10. Node 20 native check on the same cautious OH301 career so the 20/22 relationship is explicit.
  const n20out = path.join(traceDir, "raw20-q64.json");
  await must(bins[20], ["tools/qa/ch13-career.cjs", "--job=" + JSON.stringify({ strategy: "cautious", st: "OH", pt: "D", sd: 301, q: 64 }), "--method=raw", "--out=" + n20out]);
  const n20 = readJson(n20out);
  result.node20 = { node: n20.node, v8: n20.v8, held: n20.held, won: n20.won, lost: n20.lost, R: n20.R, saveHash: n20.saveHash, matchesNode22: n20.saveHash === panels.p22[0].save && n20.R === panels.p22[0].R };

  // 11. Work breadth note and scope declaration.
  const countPanelRows = Object.values(WORK.panels).reduce((n, p) => n + p.rows.length, 0);
  result.coverage = {
    workPublishedPanelRows: countPanelRows,
    workPanelRowsRepeatedInThisStudy: panelTasks.length,
    workPanelArmsRepeated: Object.keys(arms),
    workPanelArmsNotRepeated: ["k22 full 15", "k26 full 15", "offsets 12000/22000 for p22/p26/pold/pboth/p24/preverse", "Work's original 95-row matrix is not repeated"],
    gatesRepeatedHere: false,
    gateLogsUsed: Object.keys(gateLogs),
    browserVersions: ["159.0.8154.6", "160.0.8195.19"],
    note: "Frozen five gate jobs repeated on Node 22/24/26 native plus 26 legacy, 26 legacy+binary, 22 plain; keys sampled at seeds 301,12304,12305; Q15/Q31 causal traces and browser flows run once per runtime."
  };
  result.caveats = [
    "Node 26 native saved bytes depend on the platform math library: on Windows native Node 26 matches Work Linux published trace hashes only at Q0-Q3 and Q13-Q14, and matches all Q15 interview pairs/order/R/storyR and all 32 main R states, but mismatches Work Linux hashes at Q4-Q12 and Q15-Q31 and all five Work Linux p26 panel save hashes (outcomes and R match 5/5). --no-use-std-math-pow reproduces Work Linux legacy/old trace hashes and pold saves.",
    "Windows Node 22 matches Work Linux Node 22 hashes, Q15 decisions and frozen-panel rows where directly compared. Node 24 (not in Work's arms) uses Node 26 Math.pow and Node 22's old sort schedule (binary insertion with run detection); its outcomes/R match Node 22 5/5 on the frozen gate jobs but every saved hash differs from Node 22 and Node 26.",
    "Chromium 159 and 160 agree with each other exactly in these flows, including math probes, Q0-Q15 traces and exports. Both differ from every Node runtime: Q0 has 19 differing leaf paths from Node 26/24 and 22 from Node 22, the first main RNG divergence is Q2, and Q15 selects J1/Imani Jablonski with story R -576876834. Importing a Node save restores its bytes exactly, but browser continuation bytes differ from Node continuation bytes even when R/story R agree; browser own export/import replays its own Q15 exactly.",
    "Work's published init unequalResults=375; the independent Windows runs (both Work's ch12-origin.cjs and CH13's expanded init instrument) observe 373 bit-different outputs with identical save hashes, ledger and 3,094 power count. The two-count difference is consistent with platform std::pow/libm; Linux was not available for rerun.",
    "Work's gate-hash check compares raw bytes; on this Windows CRLF checkout it fails because the raw file hashes to 923189ea... while the published LF hash 742abca3... matches LF normalization.",
    "Work origin instrumentation covered Math.pow and three economic exponentiation sites; residual ** sites exist in src/policy.js and src/sim.js, and src/exec.js has a separate random comparator (sort(()=>rnd()-.5)); these were not part of Work's causal claim or this rerun.",
    "No production change, threshold change, engine migration, mobile work, or deployment was made."
  ];
  result.evidenceFiles = {
    initDir: rel(initDir), traceDir: rel(traceDir), panelsDir: rel(panelDir), controlsDir: rel(ctrlDir), resumeDir: rel(resumeDir),
    browser159: rel(bt[0].out), browser160: rel(bt[1].out), checksDir: rel(checkDir)
  };
  jsonWrite(path.join(outDir, "results.json"), result);
  process.stdout.write(JSON.stringify({
    out: outDir, init: { hashes: result.init.hashes, unequal: result.init.unequalResults, swaps: swaps.map(s => [s.index, s.after.slice(0, 12), s.matchesNode22, s.matchesNode26]) },
    q15: Object.fromEntries(["22", "26", "24", "old26"].map(v => [v, { selected: result.oh.decisions15[v].selected, pairs: result.oh.decisions15[v].pairs.length, postR: result.oh.decisions15[v].postR, title: q15Title[v].title, q15save: result.oh.q15SaveHashes[v].slice(0, 12) }])),
    panels: { held: result.panels.compare.heldPatterns, workHeld: result.panels.compare.workHeldPatterns, p22: result.panels.compare.p22VsWork, p26: result.panels.compare.p26WindowsVsWorkLinux, pold: result.panels.compare.poldVsWork, pboth: result.panels.compare.pbothVsP22, preverse: result.panels.compare.preverseVsPold, p24vs22: result.panels.compare.p24VsP22 },
    controls: Object.fromEntries(Object.entries(controls).map(([k, v]) => [k, { ...v, matchesWork: v.matchesWork }])),
    browser: { v160: result.browser["160"].browserVsNodeVerdict, v159q15: result.browser["159"].q15.press, errors: [result.browser["159"].consoleErrors.length, result.browser["160"].consoleErrors.length] },
    check: result.checks
  }, null, 1) + "\n");
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
