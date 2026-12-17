"use strict";
// Regression tests for the defects found in the independent Foundry review (docs/foundry-review/REPORT.md).
const test = require("node:test"), assert = require("node:assert/strict"), zlib = require("node:zlib");
const png = require("../tools/qa/visual/png");

function craft(w, h, inflated) {
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, "latin1"); d.copy(b, 8); b.writeUInt32BE(png.crc(Buffer.concat([Buffer.from(t, "latin1"), d])), 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(inflated, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
test("PNG decoder: inflation is bounded by the header, huge dimensions are refused", () => {
  const ok = png.encode(png.solid(8, 8, [1, 2, 3]));
  assert.equal(png.decode(ok).w, 8);
  // 64 MiB of zeros declared as an 8x8 image: must fail without materialising it.
  const bomb = craft(8, 8, Buffer.alloc(64 << 20));
  const before = process.memoryUsage().rss;
  assert.throws(() => png.decode(bomb), /does not match its header/);
  assert.ok(process.memoryUsage().rss - before < 48 << 20, "decoder allocated the inflated stream");
  assert.throws(() => png.decode(craft(100000, 100000, Buffer.alloc(16))), /pixel limit/);
  assert.throws(() => png.decode(craft(0, 4, Buffer.alloc(16))), /pixel limit/);
  // short stream still rejected
  assert.throws(() => png.decode(craft(8, 8, Buffer.alloc(10))), /does not match its header/);
});

const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const ev = require("../tools/foundry/evidence"), core = require("../tools/foundry/core"), { demos } = require("../tools/foundry");
const row = () => ({ width: 1280, height: 720, stats: { heap: 1, median: 1, p95: 2 }, before: "a".repeat(64), after: "a".repeat(64), action: { cap: 3, cash: 12 }, errors: [], focus: true,
  measure: { viewport: [1280, 720], dpr: 1, zoom: "1", mode: "C", q: 1, phase: "prim", pollY: 270, fundY: 640, fundBottom: 690, headlineY: 12, fieldSize: 1, pollText: 300, overflow: 0, cap: 4, cash: 0, fold: 649 },
  audit: { version: "x", passed: 1, incomplete: [["color-contrast", 1, [[".elw"]]]], violations: [] } });
test("visual reproduction compares identities exactly and positions within a tolerance", () => {
  const a = row(), same = (mut) => { const b = JSON.parse(JSON.stringify(a)); mut(b); ev.sameVisualRow(a, b, "C", "t"); };
  same(b => { b.measure.pollY += 7; b.measure.fundY += 7; b.measure.fundBottom += 7; });            // browser-build drift passes
  for (const mut of [b => { b.measure.fundBottom = 600; b.measure.fundY = 550; },                      // funding moves above the fold: caught
    b => { b.before = "b".repeat(64); }, b => { b.measure.q = 2; }, b => { b.action.cash = 99; },
    b => { b.measure.pollY += 40; }, b => { b.audit.violations.push(["x", 1, "y"]); }, b => { b.measure.phase = "gen"; }])
    assert.throws(() => same(mut), /Reproduction differs/);
});
test("a defect receipt with invented sources or trace does not reproduce", async t => {
  const [kind, , base, head, variant] = ["defect", "x", ...demos.defect];
  try { core.exact(base); core.exact(head); } catch (e) { return t.skip("history for the demo commits is not available (shallow clone)"); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fh-")); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const sig = "SIG:lg-context-counts-federal(2 of 2)", plan = { schema: 1, kind, task: "forged", base, head, variant };
  const fake = { full: ["new-game", "advance-one-quarter", "enact-state-law", "enact-federal-laws"], steps: ["new-game", "enact-federal-laws"], base: [sig, sig], head: [null, null], repeated: sig, sources: ["0".repeat(20), "1".repeat(20)] };
  fs.writeFileSync(path.join(dir, "observations.json"), JSON.stringify(fake));
  await assert.rejects(() => ev.reproduce(dir, plan), /does not reproduce/);
});
test("a defect signature must be a single complete SIG token, not a prefix", () => {
  const base = { full: ["new-game", "advance-one-quarter", "enact-state-law", "enact-federal-laws"], steps: ["new-game", "enact-federal-laws"], head: [null, null], sources: ["a".repeat(20), "b".repeat(20)] };
  const ok = "SIG:lg-context-counts-federal(2 of 2)";
  ev.proof({ ...base, base: [ok, ok], repeated: ok }, "lg-federal-overcount");
  for (const bad of [ok.slice(0, -1) + ") trailing text", ok + "x", "SIG:lg-context-counts-federal(" + "9".repeat(60) + ")", "SIG:lg-context-counts-federal(2 of 2)\nSIG:x("])
    assert.throws(() => ev.proof({ ...base, base: [bad, bad], repeated: bad }, "lg-federal-overcount"));
});

const { schedule, score } = require("../tools/foundry/study");
const sha = core.git("rev-parse", "HEAD"), H = s => core.hash(s);
const mkPlan = (over = {}, f = t => t) => ({ schema: 1, environment: H("e"), grader: H("g"), salt: H("s"), model: "m-test", reviewer: "rev", repeats: 2, seconds: 60, tokens: 500, attempts: 2, ...over,
  tasks: ["aa", "bb", "cc", "dd"].map((x, i) => f({ id: x, kind: i < 2 ? "visual" : "gameplay", base: sha, prompt: H(x), key: H("k" + x), checks: 3, claims: 4, proofs: 1, regressionTests: 5 }, i)) });
const mkRecs = (plan, f) => schedule(plan).map(({ trial, task, arm }) => ({ trial, receipt: H(trial), model: plan.model, environment: plan.environment, reviewer: plan.reviewer, grader: plan.grader, base: sha, status: "submitted",
  seconds: 30, attempts: 1, tokens: 100, checks: 3, claims: 4, proofs: 1, regressions: 0, regressionTests: 5, rubric: ["aa", "bb"].includes(task) ? [2, 2, 2, 2, 2] : null, ...f({ arm, task }) }));
const run = (plan, recs) => score(plan, recs, t => { const { receipt, ...g } = recs.find(x => x.trial === t); return g; });
test("scorer: wrong claims cannot complete a task; accuracy is reported", () => {
  const plan = mkPlan(), arms = {}; schedule(plan).forEach(j => arms[j.trial] = j.arm);
  const recs = mkRecs(plan, () => ({})).map(r => ({ ...r, claims: arms[r.trial] === "foundry" ? 0 : 4 }));
  const out = run(plan, recs);
  assert.equal(out.aggregate.completion.meanDelta, -1);       // control completes, foundry (all claims wrong) does not
  assert.equal(out.aggregate.accuracy.meanDelta, -1);
});
test("scorer: task-clustered interval, deterministic, with small-sample warnings", () => {
  const plan = mkPlan(), recs = mkRecs(plan, ({ arm }) => ({ seconds: arm === "foundry" ? 20 : 40 }));
  const a = run(plan, recs), b = run(plan, recs), s = a.aggregate.seconds;
  assert.deepEqual(a.aggregate, b.aggregate);
  assert.equal(s.pairs, 8); assert.equal(s.tasks, 4); assert.equal(s.meanDelta, -20);
  assert.deepEqual(s.ci95, [-20, -20]);
  assert.ok(a.warnings.some(w => /Fewer than 8 tasks/.test(w)) && a.warnings.some(w => /one base commit/.test(w)));
  // mixed outcomes widen the interval beyond a point
  const mixed = run(plan, mkRecs(plan, ({ arm, task }) => ({ seconds: arm === "foundry" ? (task === "aa" ? 55 : 10) : 30 })));
  assert.ok(mixed.aggregate.seconds.ci95[0] < mixed.aggregate.seconds.ci95[1]);
});
test("scorer: unreported tokens are excluded, duplicate evaluator keys and reused prompts refused", () => {
  const plan = mkPlan(), out = run(plan, mkRecs(plan, ({ arm }) => ({ tokens: arm === "foundry" ? 0 : 100 })));
  assert.equal(out.aggregate.tokens.pairs, 0); assert.equal(out.aggregate.tokens.meanDelta, null);
  assert.throws(() => schedule(mkPlan({}, t => ({ ...t, key: H("shared") }))), /reused prompt or key/);
  assert.throws(() => schedule(mkPlan({}, t => ({ ...t, key: t.prompt }))), /reused prompt or key/);
});

const { brief } = require("../tools/foundry/knowledge"), { rankFiles } = require("../tools/foundry/rank"), cp = require("node:child_process");
const root = path.resolve(__dirname, "..");
test("brief: IDF ranking finds the module a task names, with matched terms and an honest no-match signal", () => {
  const b = brief("fundraising primary defeat campaign");
  assert.ok(b.files.length === 4 && b.files.includes("src/career.js"), b.files.join());
  assert.match(b.text, /1\. src\/[a-z]+\.js — [a-z]+×\d+/);
  assert.ok(b.text.length <= 2600);
  const none = brief("zzzz qqqq xxxx");
  assert.deepEqual(none.files, []); assert.deepEqual(none.skills, []);
  assert.match(none.text, /NO SOURCE MATCH/);
  assert.throws(() => brief("a\nb")); assert.throws(() => brief("x"));
});
test("brief: lesson notes never inject file paths into the ranked list", () => {
  const ranked = rankFiles(root, "fundraising primary defeat campaign", 4).map(r => r.file);
  assert.deepEqual(brief("fundraising primary defeat campaign").files, ranked);
});
test("ranking is deterministic and cheap", () => {
  const t = process.hrtime.bigint(); rankFiles(root, "law ledger"); const first = rankFiles(root, "law ledger");
  assert.deepEqual(first, rankFiles(root, "law ledger"));
  assert.ok(Number(process.hrtime.bigint() - t) / 1e6 < 2000);
});
test("Windows device names and unsafe names are refused; error text names the fix", () => {
  for (const n of ["con", "nul", "aux", "prn", "com1", "lpt9", "CON"]) assert.throws(() => core.id(n), /device name/);
  for (const n of ["NUL", "con.json", "aux.png", "com3.txt"]) assert.throws(() => core.file(n));
  assert.equal(core.file("observations.json"), "observations.json"); assert.equal(core.id("election-proof"), "election-proof");
  assert.throws(() => core.exact("HEAD"), /full 40-character/);
  assert.throws(() => core.exact("f".repeat(40)), /not in this clone/);
});
test("snapshot extracts through a relative tar name (no drive-letter ambiguity)", () => {
  const s = core.snapshot(sha);
  try { assert.ok(fs.existsSync(path.join(s.tmp, "index.html")) && fs.existsSync(path.join(s.tmp, "src"))); assert.ok(!fs.existsSync(path.join(s.tmp, "sources.tar"))); }
  finally { s.cleanup(); }
});
test("python is found among python, python3, py or PYTHON, else a clear error", () => {
  const { python } = require("../tools/foundry/package"), old = process.env.PYTHON;
  try { process.env.PYTHON = "my-python"; assert.equal(python(), "my-python"); delete process.env.PYTHON; const p = cp.spawnSync("python3", ["--version"]); if (!p.error) assert.ok(["python", "python3", "py"].includes(python())); }
  finally { if (old === undefined) delete process.env.PYTHON; else process.env.PYTHON = old; }
});
test("doctor reports every dependency with a fix and never throws", () => {
  const d = require("../tools/foundry/doctor").doctor();
  for (const n of ["node", "git", "tar", "playwright (visual demos only)", "axe-core (visual demos only)", "python 3 (pack only)"]) assert.ok(d.checks.some(c => c.name === n), n);
  for (const c of d.checks) assert.ok(c.ok || typeof c.fix === "string" && c.fix.length > 0, c.name);
  assert.equal(typeof d.ready.brief, "boolean");
});
test("every command in every skill exists; skills are task procedures, not fixed demos", () => {
  const src = fs.readFileSync(path.join(root, "tools/foundry/index.js"), "utf8"), known = new Set([...src.matchAll(/case "([a-z-]+)"/g)].map(m => m[1]));
  const demoLines = [];
  for (const dir of fs.readdirSync(path.join(root, "skills"))) {
    const t = fs.readFileSync(path.join(root, "skills", dir, "SKILL.md"), "utf8").replace(/\r\n/g, "\n"); // Windows checkouts convert line endings
    assert.match(t, new RegExp("^---\\nname: " + dir + "\\ndescription: .{60,400}\\n---\\n"));
    assert.ok(/\*\*Steps\*\*\n1\./.test(t) && t.includes("**Inputs**") && t.includes("**Output**") && t.includes("**Pitfall**") && t.includes("**Limit**"), dir);
    for (const m of t.matchAll(/node tools\/foundry ([a-z-]+)/g)) assert.ok(known.has(m[1]), dir + ": unknown subcommand " + m[1]);
    for (const m of t.matchAll(/node (tools\/[\w./-]+\.js)/g)) assert.ok(fs.existsSync(path.join(root, m[1])), dir + ": missing " + m[1]);
    if (/foundry demo /.test(t)) demoLines.push(dir);
    assert.ok(t.length < 2600, dir + " is too long for a small context");
  }
  assert.ok(demoLines.length <= 5);
  for (const dir of ["discover", "coordinate"]) assert.ok(!/foundry demo /.test(fs.readFileSync(path.join(root, "skills", dir, "SKILL.md"), "utf8")));
});

test("CH21: reordered rules and nodes pass, altered findings, zoom or versions fail", () => {
  const a = row();
  a.audit.violations = [["contrast", 2, [["#one"], ["iframe", "#two"]]], ["label", 1, [["input"]]]];
  const compare = b => ev.sameVisualRow(a, b, "C", "1280");
  const reordered = structuredClone(a);
  reordered.audit.violations[0][2].reverse();
  reordered.audit.violations.reverse();
  compare(reordered);
  for (const [pattern, change] of [
    [/violations/, b => b.audit.violations[0][0] = "link-name"],
    [/violations/, b => b.audit.violations[0][2][1].reverse()],
    [/violations/, b => b.audit.violations[0][1]++],
    [/violations/, b => b.audit.violations[0] = ["contrast", 1, [["#one"]]]],
    [/incomplete/, b => b.audit.incomplete[0][2][0][0] = ".other"],
    [/passes/, b => b.audit.passed++],
    [/axe version/, b => b.audit.version = "other"],
    [/zoom/, b => b.measure.zoom = "1.25"]
  ]) {
    const b = structuredClone(a);
    change(b);
    assert.throws(() => compare(b), pattern);
  }
  const truncated = structuredClone(a);
  truncated.audit.violations[0][2].pop();
  assert.throws(() => ev.validateRow(truncated, "C", 1280, 720), /accessibility targets/);
});

test("CH21: equal length dirty edits, restored timestamps, renames and worktree switches", t => {
  const { rankFiles } = require("../tools/foundry/rank");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "foundry-cache-"));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const file = (lane, name) => path.join(root, lane, "src", name + ".js");
  const hit = lane => rankFiles(path.join(root,lane), "needle").map(r => r.file);
  for (const lane of ["one","two"]) fs.mkdirSync(path.dirname(file(lane,"a")), {recursive:true});
  function write(lane,name,value) {
    fs.writeFileSync(file(lane,name), value);
    fs.utimesSync(file(lane,name), 10000, 10000);
  }
  write("one","a","needle"); write("one","b","absent");
  assert.deepEqual(hit("one"), ["src/a.js"]);
  write("one","a","absent"); write("one","b","needle");
  assert.deepEqual(hit("one"), ["src/b.js"]);
  fs.renameSync(file("one","b"),file("one","c"));
  assert.deepEqual(hit("one"), ["src/c.js"]);
  write("two","a","needle");
  assert.deepEqual(hit("two"), ["src/a.js"]);
  assert.deepEqual(hit("one"), ["src/c.js"]);
});

test("CH21: browser override cannot silently fall back or launch during doctor", () => {
  const old = process.env.CHROME;
  const status = () => require("../tools/foundry/doctor").doctor().checks.find(x => x.name.startsWith("chromium"));
  try {
    for (const value of ["",os.tmpdir(),path.join(os.tmpdir(),"absent-"+process.pid)]) {
      process.env.CHROME = value;
      assert.equal(status().ok,false);
    }
    process.env.CHROME = process.execPath; // executable fixture only
    assert.equal(status().ok,true);
    assert.match(status().detail,/launch untested/);
  } finally {
    if (old === undefined) delete process.env.CHROME;
    else process.env.CHROME = old;
  }
});

test("CH21: coordination distinguishes claim, resume and release", () => {
  const guide = require("../tools/foundry/knowledge").skill("coordinate");
  assert.match(guide,/--claim=OWNER[\s\S]*Returning owners[\s\S]*--verify --owner=OWNER[\s\S]*preflight BASE BRANCH OWNER[\s\S]*--owner=OWNER --note=.*--files=a,b --push[\s\S]*--owner=OWNER --release/);
});
