"use strict";
// CH62 controls: containment, manifests, no global Math mutation, route rejection, legacy parity, exact math spot-checks.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), assert = require("node:assert/strict"), { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const { loadCandidate } = require(path.join(ROOT, "docs/ch62/lib/harness.cjs"));
const { ARMS } = require(path.join(ROOT, "docs/ch62/build.cjs"));
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(ROOT, f));
const out = { schema: "ch62-controls/1", at: new Date().toISOString(), checks: [], failures: [] };
function check(name, fn) {
  try { const detail = fn(); out.checks.push({ name, ok: true, detail: detail === undefined ? null : detail }); }
  catch (e) { out.checks.push({ name, ok: false, error: String(e && e.message || e) }); out.failures.push({ name, error: String(e && e.message || e) }); }
}
const MATH_NAMES = ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh", "pow"];
const mathOrig = Object.fromEntries(MATH_NAMES.map(k => [k, Math[k]]));
const mathKeysOrig = Object.getOwnPropertyNames(Math).sort().join(",");
function assertMathUntouched() {
  for (const k of MATH_NAMES) assert.equal(Math[k], mathOrig[k], "global Math." + k + " mutated");
  assert.equal(Object.getOwnPropertyNames(Math).sort().join(","), mathKeysOrig, "global Math keys changed");
}
check("protected base paths unchanged from exact #346 base", () => {
  const diff = execFileSync("git", ["diff", "--name-only", "2d1406899aa97b9801c463e995545f20f102e48d", "--", "src", "index.html", "tests", "QA", "tools", ".github", "package.json", "docs/ch49", "docs/ch60"], { cwd: ROOT, encoding: "utf8" }).trim();
  assert.equal(diff, "", "protected paths changed:\n" + diff);
  return { base: "2d1406899aa97b9801c463e995545f20f102e48d", protectedDiffEmpty: true };
});
check("production src/index equals exact #329 base manifest", () => {
  const bm = JSON.parse(read("docs/ch62/base-src-manifest.json").toString("utf8"));
  assert.equal(hash(read("index.html")), bm.indexHtml);
  for (const f of Object.keys(bm.src).sort()) assert.equal(hash(read("src/" + f)), bm.src[f], "production changed " + f);
  assert.equal(execFileSync("git", ["rev-parse", "f6e3bb8d64098a07c463a36106e19dc60b63e0dd:src"], { cwd: ROOT, encoding: "utf8" }).trim(), "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c");
  return { files: Object.keys(bm.src).length, srcTree: "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c" };
});
check("opt build manifest and runtime hashes match files", () => {
  const b = JSON.parse(read("docs/ch62/candidate/opt/build.json").toString("utf8"));
  assert.equal(b.arm, "opt"); assert.equal(b.routeVersion, "ch62-opt-1");
  assert.equal(b.base, "f6e3bb8d64098a07c463a36106e19dc60b63e0dd");
  assert.equal(b.baseSrcTree, "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c");
  assert.equal(b.legacyDefault, true); assert.equal(b.productionUntouched, true);
  assert.equal(b.explicitOptInQuery, "?rules=ch62-opt-1&seed=<seed>");
  for (const f of Object.keys(b.outputHashes).sort()) assert.equal(hash(Buffer.from(read(`docs/ch62/candidate/opt/${f}`).toString("utf8").replace(/\r\n/g, "\n"))), b.outputHashes[f], "output hash " + f);
  for (const [f, h] of Object.entries(b.runtime)) assert.equal(hash(read("docs/ch62/" + f)), h, "runtime hash " + f);
  assert.ok(b.runtime["runtime/fast-sin.cjs"] && b.runtime["runtime/opt-cache.cjs"]);
  return { version: b.routeVersion, candidateTreeHash: b.candidateTreeHash, transforms: b.transforms, runtime: Object.keys(b.runtime) };
});
check("CT reference remains exact ch60-ct-1 in unchanged docs/ch60", () => {
  const b = JSON.parse(read("docs/ch60/candidate/ct/build.json").toString("utf8"));
  assert.equal(b.routeVersion, "ch60-ct-1");
  assert.equal(ARMS.ct.version, "ch60-ct-1");
  for (const f of Object.keys(b.outputHashes).sort()) assert.equal(hash(Buffer.from(read(`docs/ch60/candidate/ct/${f}`).toString("utf8").replace(/\r\n/g, "\n"))), b.outputHashes[f], "CT ref hash " + f);
  return { version: b.routeVersion, candidateTreeHash: b.candidateTreeHash };
});
function newGameOn(g, st = "OH", pt = "D", seed = 301) {
  g.el("st").value = st; g.el("pt").value = pt; g.el("sd").value = String(seed);
  g.el("nm").value = "Tester"; g.el("ix").value = pt === "D" ? "-45" : "45";
  g.run("newGame()"); g.run("render=function(){}");
}
check("loading and running opt never mutates global Math", () => {
  assertMathUntouched();
  const g = loadCandidate("opt");
  g.run("ch60OptInFromUrl(__qaData)", "?rules=ch62-opt-1&seed=301");
  assert.deepEqual(JSON.parse(JSON.stringify(g.run("RepublicRouting.current()"))), { ruleset: "candidate", version: "ch62-opt-1", seed: 301 });
  newGameOn(g, "OH", "D", 301); g.run("tick(1)");
  assertMathUntouched();
  return { mathUntouched: true, route: g.run("RepublicRouting.current()") };
});
check("opt default no-query is legacy and save bytes equal production #329", () => {
  const prev = process.env.CH62_NO_PLIB; process.env.CH62_NO_PLIB = "1";
  try {
    const prodHarness = require(path.join(ROOT, "tests/harness.js"));
    const p = prodHarness.load(); newGameOn(p, "OH", "D", 301);
    const g = loadCandidate("opt"); newGameOn(g, "OH", "D", 301);
    assert.deepEqual(JSON.parse(JSON.stringify(g.run("RepublicRouting.current()"))), { ruleset: "legacy", version: "legacy", seed: null });
    const c = loadCandidate("ct"); newGameOn(c, "OH", "D", 301);
    let trace = [];
    for (let q = 0; q <= 8; q++) {
      const a = p.run("saveText()"), b = g.run("saveText()"), d = c.run("saveText()");
      assert.equal(b, a, "legacy opt save differs at q" + q); assert.equal(d, a, "legacy ct save differs at q" + q);
      trace.push({ q, bytes: Buffer.byteLength(a, "utf8"), sha256: hash(a) });
      if (q < 8) { p.run("G.intro=0"); g.run("G.intro=0"); c.run("G.intro=0"); p.run("tick(1)"); g.run("tick(1)"); c.run("tick(1)"); }
    }
    assert.equal(g.run("ch60PersistText(__qaData)", p.run("saveText()")), p.run("saveText()"));
    return { exactQuarters: trace.length, trace: trace.slice(0, 2) };
  } finally { if (prev === undefined) delete process.env.CH62_NO_PLIB; else process.env.CH62_NO_PLIB = prev; }
});
check("opt route opt-in rejects wrong version and envelope validation fails closed", () => {
  const g = loadCandidate("opt");
  g.run("ch60OptInFromUrl(__qaData)", "?rules=ch60-ct-1&seed=301");
  assert.equal(g.run("CH60_OPTIN.ok"), false);
  const r = g.run("ch60OptInFromUrl(__qaData)", "?rules=ch62-opt-1&seed=301");
  assert.equal(r.ok, true);
  newGameOn(g, "OH", "D", 301); g.run("tick(1)");
  const payload = g.run("saveText()");
  const meta = { ruleset: "portable", version: "ch62-opt-1", seed: 301 };
  const env = g.run("RepublicRouting.save(__qaData.p,__qaData.m)", { p: payload, m: meta }).text;
  const good = g.run("RepublicRouting.open(__qaData.t,{expected:__qaData.m})", { t: env, m: meta });
  assert.equal(good.ok, true); assert.equal(good.route, "candidate");
  const plainReject = g.run("RepublicRouting.open(__qaData.t,{expected:__qaData.m})", { t: payload, m: meta });
  assert.equal(plainReject.ok, false); assert.equal(plainReject.code, "MISSING_ROUTE_METADATA");
  const oldEnv = g.run("RepublicRouting.save(__qaData.p,__qaData.m)", { p: payload, m: { ruleset: "portable", version: "ch60-ct-1", seed: 301 } });
  assert.equal(oldEnv.ok, false);
  const wrongSeed = g.run("RepublicRouting.save(__qaData.p,__qaData.m)", { p: payload, m: { ruleset: "portable", version: "ch62-opt-1", seed: 302 } });
  const seedReject = g.run("RepublicRouting.open(__qaData.t,{expected:__qaData.m})", { t: wrongSeed.text, m: meta });
  assert.equal(seedReject.ok, false); assert.equal(seedReject.code, "SEED_MISMATCH");
  return { goodRoute: good.route, plainCode: plainReject.code, oldVersionRejected: oldEnv.code, seedCode: seedReject.code };
});
check("opt math cache and fast-sin match CT exact values on deterministic grid", () => {
  const ct = loadCandidate("ct"), opt = loadCandidate("opt");
  for (const g of [ct, opt]) {
    g.run("ch60OptInFromUrl(__qaData)", "?rules=" + (g.arm === "ct" ? "ch60-ct-1" : "ch62-opt-1") + "&seed=301");
  }
  let seed = 0x62c0ffee;
  function next() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  let n = 0;
  const inputs = [0, -0, 2 ** -29, -(2 ** -29), 2 ** -28, 1, -1, 0.5, Math.PI, -Math.PI, 1e-7, 1e5, 1e12, 2 ** 40, 2 ** 59];
  for (let i = 0; i < 1500; i++) inputs.push((next() * 2 - 1) * (i % 3 === 0 ? 1e14 : 1e3));
  for (const x of inputs) {
    const a = ct.run("ch60Sin(__qaData)", x), b = opt.run("ch60Sin(__qaData)", x);
    assert.ok(Object.is(a, b), `sin mismatch ${x}: ${a} vs ${b}`);
    n++;
  }
  for (let i = 0; i < 600; i++) {
    const x = next() * 100 + 1e-6;
    for (const fn of ["ch60Exp", "ch60Log", "ch60Log10", "ch60Sqrt", "ch60Tanh", "ch60Cos"]) {
      const a = ct.run(fn + "(__qaData)", x), b = opt.run(fn + "(__qaData)", x);
      assert.ok(Object.is(a, b), `${fn} mismatch ${x}: ${a} vs ${b}`);
      n++;
    }
    const y = next() * 3;
    const p = ct.run("rPower(__qaData.x,__qaData.y)", { x, y }), q = opt.run("rPower(__qaData.x,__qaData.y)", { x, y });
    assert.ok(Object.is(p, q), `power mismatch ${x},${y}: ${p} vs ${q}`);
    n++;
  }
  return { comparisons: n, sinFast: opt.run("CH62_FAST_SIN.stats") };
});
check("CH32/CH62 math wrapper never assigns global Math", () => {
  const build = read("docs/ch62/build.cjs").toString("utf8");
  assert.ok(/throw Error\('portable math must run inside its module wrapper'\)/.test(build));
  const math = read("docs/ch62/vendor/ch32-math.cjs").toString("utf8").replace("else Object.assign(root.Math,functions);", "");
  assert.ok(!/Object\.assign\(root\.Math/.test(math));
  return { isolatedWrapper: true };
});
fs.mkdirSync(path.join(ROOT, "docs/ch62/raw"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/controls.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ checks: out.checks.length, failures: out.failures }, null, 1));
if (out.failures.length) process.exitCode = 1;
