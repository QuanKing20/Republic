"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { root } = require("../../tools/qa/ch20-lib.cjs");
const install = require("../ch33/cache.cjs"), math = require("../../tools/qa/ch32/math.cjs");
const { validate, loadDir, summarize, JOBS } = require("./analyze.cjs");
const hash = b => crypto.createHash("sha256").update(b).digest("hex");
const lf = x => Buffer.from(String(x).replace(/\r\n/g, "\n"), "utf8");
const lfHash = f => hash(lf(fs.readFileSync(path.join(root, f), "utf8")));
const raw26 = loadDir(path.join(__dirname, "raw/node26"));
const raw22 = loadDir(path.join(__dirname, "raw/node22"));

test("cache preserves values, zero signs, errors and bounds under eviction", () => {
  for (const limit of [0, 1, 4096]) {
    const m = { ...math }, stats = install(m, limit);
    for (const key of Object.keys(m)) {
      for (const x of [-0, 0, Number.MIN_VALUE, 0.75, 0.75, 3.8, 1, Infinity, NaN, null, -2, -2, 2 ** 61]) {
        let expected;
        try { expected = math[key](x); }
        catch (e) { assert.throws(() => m[key](x), { name: e.name, message: e.message }); continue; }
        assert(Object.is(m[key](x), expected));
      }
    }
    for (let i = 1; i <= 8200; i++) {
      const x = i / 1000, y = math.sin(x);
      assert.equal(m.sin(x), y);
      assert.equal(m.sin(x), y);
    }
    assert.equal(stats.sin.peak, limit);
    assert(stats.sin.evicted >= (limit ? 8192 : 0));
    if (limit) assert(stats.sin.hits >= 8200);
    else assert.equal(stats.sin.hits + stats.sin.evicted, 0);
  }
  for (const cap of [4097, Infinity, -1, 0.1]) assert.throws(() => install({ ...math }, cap), /cache capacity/);
});

test("cache is local to instance and function and cannot mask a cold error", () => {
  const a = { ...math }, b = { ...math };
  const left = install(a, 4096), right = install(b, 4096);
  a.sin(1); a.sin(1); a.cos(1); b.sin(1);
  assert.equal(left.sin.hits, 1);
  assert.equal(left.cos.hits + right.sin.hits, 0);
  for (let i = 0; i < 2; i++) assert.throws(() => a.log(-1), /negative log/);
  assert.equal(left.log.peak, 0);
});

test("published CH32/CH33 source receipts and frozen gate match canonical LF bytes", () => {
  const expected = {
    "docs/ch33/run.cjs": "0e0e56f2b333177a17fcf36b7dfd31c1f2009c86985946d73052175a9adbe40c",
    "docs/ch33/cache.cjs": "1e1ec932dddb2b6ec2a4ce1ef457f674cd1e80f782df2d24ecb2617dd4175baf",
    "docs/ch32/careers.json": "2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9",
    "docs/ch28/run.cjs": "054199f68d756fe766f1337349eabcfae6dbda7ac02b1ededdcb2b87aca47785",
    "tools/qa/ch32/math.cjs": "32b30697c407067d2239cc1db6134b10a183aef96203d2f92b8326b7e86898cb",
    "tools/qa/ch32/adapter.cjs": "8c1ebbe829ea7c2a80bdeceb3eaf68a30b66c2b52a4342ff791e57dedc2dc688",
    "docs/ch33/runs.json": "493ef52fb947471a7598044d2716c83bdb40e8a46be7a05737a6ea874f536497",
    "tests/career-holdout.test.js": "742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550"
  };
  for (const [f, h] of Object.entries(expected)) assert.equal(lfHash(f), h, "LF receipt " + f);
  const gateRaw = hash(fs.readFileSync(path.join(root, "tests/career-holdout.test.js")));
  assert(gateRaw === expected["tests/career-holdout.test.js"] || gateRaw === "923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33");
  const runs = JSON.parse(fs.readFileSync(path.join(root, "docs/ch33/runs.json"), "utf8"));
  assert.equal(runs.length, 20);
  assert.equal(runs[0].base, "f3aa0c1a3298bbd8ee1582f93106906527fd375b");
  for (const r of runs) {
    assert.equal(r.identity["docs/ch33/run.cjs"], expected["docs/ch33/run.cjs"]);
    assert.equal(r.identity["docs/ch33/cache.cjs"], expected["docs/ch33/cache.cjs"]);
    assert.equal(r.identity["docs/ch32/careers.json"], expected["docs/ch32/careers.json"]);
    assert.equal(r.identity["docs/ch28/run.cjs"], expected["docs/ch28/run.cjs"]);
  }
  const diff = require("node:child_process").execFileSync("git", ["diff", "--name-only", "f65e43133ddf8468802c5e3e154075a0aef0a68e", "--", "src", "assets", "index.html", "tests", "tools", "workflows", ".github"], { cwd: root, encoding: "utf8" }).trim();
  assert.equal(diff, "", "protected paths changed");
});

test("CH35 raw evidence validates across Node 26/22, arms and hosts", () => {
  const v = validate(raw26, raw22);
  assert.equal(v.trials, 48);
  assert.equal(v.node26, 32);
  assert.equal(v.node22, 16);
  assert.equal(v.jobs, 8);
  assert.equal(v.original, 5);
  assert.equal(v.holdouts, 3);
  assert.equal(v.directCheckpoints, 2 * (33 + 33 + 65 + 33 + 33 + 33 + 33 + 49));
  assert.equal(v.continuationCheckpoints, 8 * 2 * 4 * 2);
  const s = summarize(raw26, raw22);
  assert.equal(Object.keys(s.runtimes.node26.jobs).length, 8);
  assert.equal(Object.keys(s.runtimes.node22.jobs).length, 8);
});

test("tampered or incomplete CH35 receipts fail at intended controls", () => {
  const cases = [
    [r => r.pop(), /missing Node 26 trial/],
    [r => { const t = r.filter(x => x.job === "PA" && x.runtime === "v26.14.0").sort((a, b) => a.at.localeCompare(b.at)); [t[0].at, t[3].at] = [t[3].at, t[0].at]; }, /trial order/],
    [r => { r[0].identity["docs/ch33/cache.cjs"].lf = "0".repeat(64); }, /source receipt/],
    [r => { r[0].node.samples.pop(); }, /sample count/],
    [r => { const t = r.find(x => x.arm === "B"); t.chrome.stats.sin.peak = 4097; }, /cache bounds/],
    [r => { const t = r.find(x => x.arm === "B"); t.chrome.stats.sin.hits = 0; }, /cached sine misses/],
    [r => { const t = r.find(x => x.arm === "A"); t.node.stats.sin.hits = 1; }, /uncached activity/],
    [r => { const t = r.find(x => x.arm === "B" && x.job === "PA" && x.runtime === "v26.14.0"); t.node.stats.sin.calls++; }, /Node calls differ between arms/],
    [r => { r[0].chrome.rss = 0; }, /memory receipt/],
    [r => { r[0].node.samples[0][0] = -1; }, /invalid timings/],
    [r => { r[0].toNode.trace[0][2] = "0".repeat(64); }, /continuation differs from direct/],
    [r => { r[0].toBrowser.count--; }, /continuation count/],
    [r => { r[0].node.trace[0][2] = "0".repeat(64); }, /CH32 gold|direct cross-host trace/],
    [r => { const t = r.find(x => x.job === "H1"); t.node.trace[0][2] = "0".repeat(64); t.chrome.trace[0][2] = "0".repeat(64); }, /state trace differs/],
    [r => { r[0].runtime = "v24.0.0"; }, /runtime/],
    [r => { r[0].browser = "158.0.0.0"; }, /160\.0\.8195\.19/],
    [r => { r[0].seed++; }, /Expected values to be strictly equal/],
    [r => { r[0].node.stats.sin.calls = 0; }, /missing sine workload|hits exceed calls/]
  ];
  for (const [mutate, reason] of cases) {
    const a = structuredClone(raw26), b = structuredClone(raw22);
    mutate(a);
    assert.throws(() => validate(a, b), reason);
  }
});

test("frozen gate evidence and diagnostics are present and honest", () => {
  const gate = JSON.parse(fs.readFileSync(path.join(__dirname, "gate.json"), "utf8"));
  assert.equal(gate.hashes.checkoutLF, "742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550");
  assert.equal(gate.protectedDiff, "");
  assert.equal(gate.assessment.productionPass, false);
  const orig22 = gate.runs.find(r => r.label === "original-node22");
  const orig26 = gate.runs.find(r => r.label === "original-node26");
  assert(orig22 && orig22.exitCode !== 0 && orig22.fail > 0, "original Node 22 gate should fail as baseline");
  assert(orig26 && orig26.exitCode === 0 && orig26.pass === 4 && orig26.fail === 0, "original Node 26 gate should pass");
  for (const r of gate.runs) assert(fs.existsSync(path.join(root, r.log)), "missing gate log " + r.log);
  const diag = JSON.parse(fs.readFileSync(path.join(__dirname, "diagnostics.json"), "utf8"));
  assert(diag.az && diag.wi && diag.menu && diag.callSites, "missing diagnostics sections");
  assert(diag.az.regressionReproduced !== undefined);
  assert(diag.wi.startupSinCounts && Object.keys(diag.wi.startupSinCounts).length > 0);
});
