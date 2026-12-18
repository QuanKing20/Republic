"use strict";
// CH60 controls: router, legacy exactness, no global Math mutation, build manifest, candidate isolation.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), assert = require("node:assert/strict");
const ROOT = path.resolve(__dirname, "../..");
const { loadCandidate } = require(path.join(ROOT, "docs/ch60/lib/harness.cjs"));
const { ARMS } = require(path.join(ROOT, "docs/ch60/build.cjs"));
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(ROOT, f));
const out = { schema: "ch60-controls/1", at: new Date().toISOString(), checks: [], failures: [] };
function check(name, fn) {
  try { const detail = fn(); out.checks.push({ name, ok: true, detail: detail === undefined ? null : detail }); }
  catch (e) { out.checks.push({ name, ok: false, error: String(e && e.message || e) }); out.failures.push({ name, error: String(e && e.message || e) }); }
}
const MATH_NAMES = ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh", "pow"];
const mathOrig = Object.fromEntries(MATH_NAMES.map(k => [k, Math[k]]));
const mathKeysOrig = Object.getOwnPropertyNames(Math).sort().join(",");
function assertMathUntouched() {
  for (const k of MATH_NAMES) assert.equal(Math[k], mathOrig[k], "global Math." + k + " was mutated");
  assert.equal(Object.getOwnPropertyNames(Math).sort().join(","), mathKeysOrig, "global Math own keys changed");
}
function newGameOn(g, st = "OH", pt = "D", seed = 301) {
  g.el("st").value = st; g.el("pt").value = pt; g.el("sd").value = String(seed);
  g.el("nm").value = "Tester"; g.el("ix").value = pt === "D" ? "-45" : "45";
  g.run("newGame()"); g.run("render=function(){}");
}

// ---- Build manifests and candidate isolation ----
for (const arm of ["c", "ct", "p"]) {
  check(`build manifest ${arm} matches files and keeps legacy default`, () => {
    const b = JSON.parse(read(`docs/ch60/candidate/${arm}/build.json`).toString("utf8"));
    assert.equal(b.arm, arm); assert.equal(b.routeVersion, ARMS[arm].version);
    assert.equal(b.base, "f6e3bb8d64098a07c463a36106e19dc60b63e0dd");
    assert.equal(b.baseSrcTree, "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c");
    assert.equal(b.legacyDefault, true); assert.equal(b.productionUntouched, true);
    assert.equal(b.explicitOptInQuery, `?rules=${ARMS[arm].version}&seed=<seed>`);
    const files = Object.keys(b.outputHashes).sort();
    for (const f of files) assert.equal(hash(Buffer.from(read(`docs/ch60/candidate/${arm}/${f}`).toString("utf8").replace(/\r\n/g, "\n"))), b.outputHashes[f], "output hash mismatch " + f);
    for (const [f, h] of Object.entries(b.runtime || {})) assert.equal(hash(read("docs/ch60/" + f)), h, "runtime hash mismatch " + f);
    return { version: b.routeVersion, outputs: files.length, candidateTreeHash: b.candidateTreeHash, transforms: b.transforms };
  });
}
check("production src/index still equals exact #329 base manifest", () => {
  const bm = JSON.parse(read("docs/ch60/base-src-manifest.json").toString("utf8"));
  assert.equal(hash(read("index.html")), bm.indexHtml);
  const files = Object.keys(bm.src).sort();
  for (const f of files) assert.equal(hash(read("src/" + f)), bm.src[f], "production file changed " + f);
  return { files: files.length, indexHtml: bm.indexHtml, srcTree: bm.baseSrcTree };
});
check("candidate arms are isolated builds with distinct new versions", () => {
  const vs = new Set(["c", "ct", "p"].map(a => JSON.parse(read(`docs/ch60/candidate/${a}/build.json`).toString("utf8")).routeVersion));
  assert.deepEqual([...vs].sort(), ["ch60-c-1", "ch60-ct-1", "ch60-p-1"]);
  assert.ok(vs.has("ch60-ct-1") && !vs.has("ch49-deterministic-candidate-1"));
  return [...vs];
});

// ---- No global Math mutation ----
check("loading and running all candidate arms never mutates global Math", () => {
  assertMathUntouched();
  const detail = {};
  for (const arm of ["c", "ct", "p"]) {
    const g = loadCandidate(arm);
    g.run("ch60OptInFromUrl(__qaData)", `?rules=${ARMS[arm].version}&seed=301`);
    assert.equal(g.run("RepublicRouting.current().ruleset"), "candidate");
    newGameOn(g, "OH", "D", 301);
    g.run("tick(1)");
    assertMathUntouched();
    detail[arm] = { mathUntouched: true, route: g.run("RepublicRouting.current()") };
  }
  return detail;
});
check("wrapped CH32/CH60 math is isolated (no root.Math assignment; wrapper throws outside module)", () => {
  const math = read("docs/ch60/vendor/ch32-math.cjs").toString("utf8");
  assert.ok(/throw Error\('portable math must run inside its module wrapper'\)/.test(fs.readFileSync(path.join(ROOT, "docs/ch60/build.cjs"), "utf8")));
  assert.ok(!/Object\.assign\(root\.Math/.test(math.replace("else Object.assign(root.Math,functions);", "")));
  return { buildReplacesRootAssignment: true };
});

// ---- Legacy exactness (production #329 harness vs candidate default branch) ----
check("candidate default legacy mode reproduces production #329 saves byte-identically", () => {
  const prev = process.env.CH60_NO_PLIB; process.env.CH60_NO_PLIB = "1";
  try {
    const prodHarness = require(path.join(ROOT, "tests/harness.js"));
    const p = prodHarness.load();
    newGameOn(p, "OH", "D", 301);
    const c = loadCandidate("ct");
    assert.deepEqual(JSON.parse(JSON.stringify(c.run("RepublicRouting.current()"))), { ruleset: "legacy", version: "legacy", seed: null });
    newGameOn(c, "OH", "D", 301);
    assert.equal(c.run("saveText()"), p.run("saveText()"));
    const trace = [];
    for (let q = 0; q <= 8; q++) {
      const a = p.run("saveText()"), b = c.run("saveText()");
      assert.equal(b, a, "legacy save differs at q" + q);
      trace.push({ q, bytes: Buffer.byteLength(a, "utf8"), sha256: hash(a) });
      if (q < 8) { p.run("G.intro=0"); c.run("G.intro=0"); p.run("tick(1)"); c.run("tick(1)"); }
    }
    const pass = c.run("ch60PersistText(__qaData)", p.run("saveText()"));
    assert.equal(pass, p.run("saveText()"), "legacy persistence wrapper changed bytes");
    return { exactQuarters: trace.length, trace };
  } finally { if (prev === undefined) delete process.env.CH60_NO_PLIB; else process.env.CH60_NO_PLIB = prev; }
});

// ---- Router controls ----
const ROUTE = { ruleset: "portable", version: "ch60-ct-1" };
const g = loadCandidate("ct");
newGameOn(g, "OH", "D", 301);
const legacyPayload = g.run("saveText()");
function open(text, expected) {
  if (expected === undefined) return g.run("RepublicRouting.open(__qaData)", text);
  return g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text, expected });
}
function okOpen(d, code) { assert.equal(d.ok, false, "expected failure"); assert.equal(d.code, code, "wrong code: " + d.code + " " + d.message); return d.code; }
check("default mode is legacy and legacy route save/open is exact passthrough", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(g.run("RepublicRouting.current()"))), { ruleset: "legacy", version: "legacy", seed: null });
  const o = JSON.parse(legacyPayload);
  assert.equal(o.app, "republic"); assert.equal(o.v, 11); assert.deepEqual(Object.keys(o).sort(), ["G", "R", "app", "v"]);
  const meta = g.run("RepublicRouting.save(__qaData)", legacyPayload);
  assert.equal(meta.ok, true); assert.equal(meta.route, "legacy"); assert.equal(meta.text, legacyPayload); assert.equal(meta.payload, legacyPayload);
  const d = open(legacyPayload, { ruleset: "legacy" });
  assert.equal(d.ok, true); assert.equal(d.route, "legacy"); assert.equal(d.payload, legacyPayload); assert.equal(d.envelope, false);
  return { bytes: Buffer.byteLength(legacyPayload), sha256: hash(legacyPayload) };
});
check("candidate enable valid metadata; saveText stays plain v11; route save adds explicit version", () => {
  const cur = g.run("RepublicRouting.enable(__qaData)", { ...ROUTE, seed: 301 });
  assert.equal(cur.ruleset, "candidate"); assert.equal(cur.version, "ch60-ct-1"); assert.equal(cur.seed, 301);
  const candPayload = g.run("saveText()");
  const o = JSON.parse(candPayload); assert.equal(o.app, "republic"); assert.equal(o.v, 11); assert.deepEqual(Object.keys(o).sort(), ["G", "R", "app", "v"]);
  const saved = g.run("RepublicRouting.save(__qaData.payload,__qaData.meta)", { payload: candPayload, meta: { ...ROUTE, seed: 301 } });
  assert.equal(saved.ok, true); assert.equal(saved.route, "candidate");
  const e = JSON.parse(saved.text);
  assert.equal(e.app, "republic-route"); assert.equal(e.schema, "republic-route/1"); assert.deepEqual(e.route, { ...ROUTE, seed: 301 }); assert.equal(e.payload, candPayload);
  assert.deepEqual(Object.keys(e), ["app", "schema", "route", "payload"]);
  const d = open(saved.text, { ...ROUTE, seed: 301 });
  assert.equal(d.ok, true); assert.equal(d.route, "candidate"); assert.equal(d.payload, candPayload); assert.equal(d.seed, 301); assert.equal(d.version, "ch60-ct-1");
  return { envelopeBytes: Buffer.byteLength(saved.text), payloadSha256: hash(candPayload), envelopeSha256: hash(saved.text) };
});
let env;
{
  const candPayload = g.run("saveText()");
  env = g.run("RepublicRouting.save(__qaData.payload,__qaData.meta)", { payload: candPayload, meta: { ...ROUTE, seed: 301 } }).text;
}
check("router rejects mixed/unversioned/unknown states with exact historical codes", () => {
  const codes = {};
  codes.legacyWithExpectedCandidate = okOpen(g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: legacyPayload, expected: { ...ROUTE, seed: 301 } }), "MISSING_ROUTE_METADATA");
  codes.envelopeWithExpectedLegacy = okOpen(open(env, { ruleset: "legacy" }), "RULESET_MISMATCH");
  { const o = JSON.parse(env); o.route.version = "ch60-ct-2"; codes.unknownVersion = okOpen(open(JSON.stringify(o)), "UNKNOWN_VERSION"); }
  { const o = JSON.parse(env); o.route.version = "ch60-c-1"; codes.otherVersion = okOpen(open(JSON.stringify(o)), "UNKNOWN_VERSION"); }
  { const o = JSON.parse(env); o.route.ruleset = "other"; codes.unknownRuleset = okOpen(open(JSON.stringify(o)), "UNKNOWN_RULESET"); }
  codes.wrongSeed = okOpen(g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: env, expected: { ...ROUTE, seed: 999 } }), "SEED_MISMATCH");
  { const o = JSON.parse(legacyPayload); o.route = { ...ROUTE, seed: 301 }; codes.legacyMetadataInjected = okOpen(open(JSON.stringify(o)), "LEGACY_METADATA_INJECTED"); }
  { const o = JSON.parse(env); o.extra = 1; codes.envelopeExtra = okOpen(open(JSON.stringify(o)), "ENVELOPE_UNKNOWN_FIELD"); }
  { const o = JSON.parse(env); delete o.route; codes.missingRoute = okOpen(open(JSON.stringify(o)), "ENVELOPE_MISSING_FIELD"); }
  { const o = JSON.parse(env); o.payload = JSON.stringify({ ...JSON.parse(o.payload), route: { ...ROUTE, seed: 301 } }); codes.payloadMetadata = okOpen(open(JSON.stringify(o)), "PAYLOAD_METADATA_CONFLICT"); }
  { const o = JSON.parse(env); const p = JSON.parse(o.payload); p.v = 10; o.payload = JSON.stringify(p); codes.payloadVersion = okOpen(open(JSON.stringify(o)), "PAYLOAD_VERSION_MISMATCH"); }
  codes.invalidJson = okOpen(open("not json"), "INVALID_JSON");
  codes.unknownApp = okOpen(open(JSON.stringify({ app: "other" })), "UNKNOWN_APP");
  { const o = JSON.parse(env); o.route.seed = 1.5; codes.invalidSeed = okOpen(open(JSON.stringify(o)), "INVALID_SEED"); }
  { const o = JSON.parse(env); o.route.extra = 1; codes.routeExtra = okOpen(open(JSON.stringify(o)), "ROUTE_METADATA_UNKNOWN"); }
  return codes;
});
check("createRouter dispatches and counts calls", () => {
  const r = g.run("RepublicRouting.createRouter({loadLegacy:p=>'L:'+p.length,loadCandidate:(p,m)=>'C:'+p.length+':'+m.seed})");
  const a = r.open(legacyPayload, { expected: { ruleset: "legacy" } });
  const b = r.open(env, { expected: { ...ROUTE, seed: 301 } });
  assert.equal(a.ok, true); assert.equal(b.ok, true); assert.equal(a.route, "legacy"); assert.equal(b.route, "candidate");
  assert.equal(a.loaded, "L:" + legacyPayload.length); assert.equal(b.loaded, "C:" + JSON.parse(env).payload.length + ":301");
  assert.deepEqual(JSON.parse(JSON.stringify(r.calls)), { legacy: 1, candidate: 1 });
  return { calls: r.calls };
});
check("invalid enable metadata leaves mode unchanged", () => {
  assert.throws(() => g.run("RepublicRouting.enable(__qaData)", { ...ROUTE, version: "bad" }));
  assert.equal(g.run("RepublicRouting.current()").version, "ch60-ct-1");
});

// ---- Explicit opt-in / route wrapper controls ----
check("URL opt-in requires explicit valid rules and seed; no query stays legacy", () => {
  const cases = [
    { q: "", ok: false, attempted: false, error: null, ruleset: "legacy" },
    { q: "?rules=ch60-ct-1", ok: false, attempted: true, error: "ROUTE_OPTIN_INVALID", ruleset: "legacy" },
    { q: "?rules=ch60-ct-1&seed=0", ok: false, attempted: true, error: "ROUTE_OPTIN_INVALID", ruleset: "legacy" },
    { q: "?rules=ch60-ct-2&seed=301", ok: false, attempted: true, error: "UNKNOWN_VERSION", ruleset: "legacy" },
    { q: "?rules=ch60-c-1&seed=301", ok: false, attempted: true, error: "UNKNOWN_VERSION", ruleset: "legacy" },
    { q: "?rules=ch60-ct-1&seed=301", ok: true, attempted: true, error: null, ruleset: "candidate" }
  ];
  const detail = {};
  for (const cs of cases) {
    const h = loadCandidate("ct");
    const opt = h.run("ch60OptInFromUrl(__qaData)", cs.q);
    const cur = h.run("RepublicRouting.current()");
    assert.equal(opt.ok, cs.ok, "opt-in ok mismatch " + cs.q); assert.equal(opt.attempted, cs.attempted); assert.equal(opt.error, cs.error); assert.equal(cur.ruleset, cs.ruleset);
    if (cs.ok) { assert.equal(cur.version, "ch60-ct-1"); assert.equal(cur.seed, 301); }
    detail[cs.q || "(none)"] = { ok: opt.ok, error: opt.error, current: cur };
  }
  return detail;
});
check("candidate route load fails closed on legacy save and valid envelope round-trips", () => {
  const h = loadCandidate("ct");
  h.run("ch60OptInFromUrl(__qaData)", "?rules=ch60-ct-1&seed=301");
  newGameOn(h, "OH", "D", 301);
  const before = h.run("saveText()");
  const r1 = h.run("ch60RouteLoad(__qaData)", legacyPayload);
  assert.equal(r1, false); assert.ok(/no rules version/i.test(h.run("msg")) && /untouched/i.test(h.run("msg")));
  assert.equal(h.run("saveText()"), before, "active candidate career was modified by rejected load");
  const envSame = h.run("RepublicRouting.save(__qaData.payload,__qaData.meta)", { payload: before, meta: { ruleset: "portable", version: "ch60-ct-1", seed: 301 } }).text;
  const r2 = h.run("ch60RouteLoad(__qaData)", envSame);
  assert.equal(r2, true);
  assert.equal(h.run("saveText()"), before);
  return { rejectedLegacyCode: h.run("msg"), validRoundtrip: true };
});
check("legacy mode route load rejects candidate envelope and leaves active career untouched", () => {
  const h = loadCandidate("ct");
  newGameOn(h, "OH", "D", 301);
  const before = h.run("saveText()");
  const r = h.run("ch60RouteLoad(__qaData)", env);
  assert.equal(r, false); assert.ok(/different rules version/i.test(h.run("msg")) && /untouched/i.test(h.run("msg")));
  assert.equal(h.run("saveText()"), before);
  assert.equal(h.run("ch60PersistText(__qaData)", before), before);
  return { rejectedMessage: h.run("msg") };
});
check("new legacy game contexts do not auto-activate candidate", () => {
  const h = loadCandidate("ct");
  newGameOn(h, "OH", "D", 42);
  assert.equal(h.run("RepublicRouting.current()").ruleset, "legacy");
  assert.equal(h.run("saveText()").slice(0, 25), '{"app":"republic","v":11,');
  assertMathUntouched();
});

fs.mkdirSync(path.join(ROOT, "docs/ch60/raw"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/controls.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ checks: out.checks.length, failures: out.failures }, null, 1));
process.exit(out.failures.length ? 1 : 0);
