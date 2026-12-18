"use strict";
// CH49 router and legacy-preservation controls. QA only; writes docs/ch49/raw/controls.json.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const harness = require(path.join(ROOT, "tests/harness.js"));
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
const ROUTE = { ruleset: "portable", version: "ch49-deterministic-candidate-1" };
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const out = { checks: [], failures: [] };
function check(name, fn) {
  try { const detail = fn(); out.checks.push({ name, ok: true, detail: detail === undefined ? null : detail }); }
  catch (e) { out.failures.push({ name, error: String(e && e.message || e) }); out.checks.push({ name, ok: false, error: String(e && e.message || e) }); }
}
function open(text, expected) {
  if (expected === undefined) return g.run("RepublicRouting.open(__qaData)", text);
  return g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text, expected });
}
function okOpen(d, code) { assert.equal(d.ok, false, "expected failure"); assert.equal(d.code, code, "wrong code: " + d.code + " " + d.message); return d.code; }

// Fresh game default legacy.
const g = harness.load();
g.el("st").value = "OH"; g.el("pt").value = "D"; g.el("sd").value = "301"; g.el("nm").value = "Tester"; g.el("ix").value = "-45";
g.run("newGame()"); g.run("render=function(){}");
const legacyPayload = g.run("saveText()");
let meta = g.run("RepublicRouting.save(__qaData)", legacyPayload);

check("default mode is legacy", () => assert.deepEqual(JSON.parse(JSON.stringify(g.run("RepublicRouting.current()"))), { ruleset: "legacy", version: "legacy", seed: null }));
check("legacy saveText is plain exact save v11", () => {
  const o = JSON.parse(legacyPayload);
  assert.equal(o.app, "republic"); assert.equal(o.v, 11); assert.deepEqual(Object.keys(o).sort(), ["G", "R", "app", "v"]);
  return { bytes: Buffer.byteLength(legacyPayload), sha256: hash(legacyPayload) };
});
check("legacy route save passthrough exact", () => { assert.equal(meta.ok, true); assert.equal(meta.route, "legacy"); assert.equal(meta.text, legacyPayload); assert.equal(meta.payload, legacyPayload); });
check("legacy route open expected legacy exact", () => {
  const d = open(legacyPayload, { ruleset: "legacy" });
  assert.equal(d.ok, true); assert.equal(d.route, "legacy"); assert.equal(d.payload, legacyPayload); assert.equal(d.envelope, false);
});
check("candidate enable valid metadata", () => {
  const cur = g.run("RepublicRouting.enable(__qaData)", { ...ROUTE, seed: 301 });
  assert.equal(cur.ruleset, "candidate"); assert.equal(cur.version, ROUTE.version); assert.equal(cur.seed, 301);
  return cur;
});
const candPayload = g.run("saveText()");
check("candidate saveText remains plain payload format (route layer adds envelope)", () => {
  const o = JSON.parse(candPayload); assert.equal(o.app, "republic"); assert.equal(o.v, 11); assert.deepEqual(Object.keys(o).sort(), ["G", "R", "app", "v"]);
});
const candMeta = { ...ROUTE, seed: 301 };
const saved = g.run("RepublicRouting.save(__qaData.payload,__qaData.meta)", { payload: candPayload, meta: candMeta });
check("candidate route save envelope explicit version", () => {
  assert.equal(saved.ok, true); assert.equal(saved.route, "candidate");
  const o = JSON.parse(saved.text);
  assert.equal(o.app, "republic-route"); assert.equal(o.schema, "republic-route/1"); assert.deepEqual(o.route, candMeta); assert.equal(o.payload, candPayload);
  assert.deepEqual(Object.keys(o), ["app", "schema", "route", "payload"]);
  return { bytes: Buffer.byteLength(saved.text), sha256: hash(saved.text), payloadSha256: hash(candPayload) };
});
const env = saved.text;
check("candidate envelope open expected candidate roundtrip exact", () => {
  const d = open(env, { ...ROUTE, seed: 301 });
  assert.equal(d.ok, true); assert.equal(d.route, "candidate"); assert.equal(d.payload, candPayload); assert.equal(d.seed, 301); assert.equal(d.version, ROUTE.version);
});
check("legacy save with expected candidate fails closed (no migration)", () => okOpen(g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: legacyPayload, expected: { ...ROUTE, seed: 301 } }), "MISSING_ROUTE_METADATA"));
check("candidate envelope with expected legacy fails closed", () => okOpen(open(env, { ruleset: "legacy" }), "RULESET_MISMATCH"));
check("unknown version fails closed", () => {
  const o = JSON.parse(env); o.route.version = "ch32-experiment-1";
  okOpen(open(JSON.stringify(o)), "UNKNOWN_VERSION");
});
check("unknown ruleset fails closed", () => {
  const o = JSON.parse(env); o.route.ruleset = "other";
  okOpen(open(JSON.stringify(o)), "UNKNOWN_RULESET");
});
check("wrong expected seed fails closed", () => okOpen(g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: env, expected: { ...ROUTE, seed: 999 } }), "SEED_MISMATCH"));
check("legacy save with injected route metadata fails closed", () => {
  const o = JSON.parse(legacyPayload); o.route = { ...ROUTE, seed: 301 };
  okOpen(open(JSON.stringify(o)), "LEGACY_METADATA_INJECTED");
});
check("envelope with extra top-level field fails closed", () => {
  const o = JSON.parse(env); o.extra = 1;
  okOpen(open(JSON.stringify(o)), "ENVELOPE_UNKNOWN_FIELD");
});
check("routed payload with injected metadata fails closed", () => {
  const o = JSON.parse(env); const p = JSON.parse(o.payload); p.route = { ...ROUTE, seed: 301 }; o.payload = JSON.stringify(p);
  okOpen(open(JSON.stringify(o)), "PAYLOAD_METADATA_CONFLICT");
});
check("routed payload wrong save version fails closed", () => {
  const o = JSON.parse(env); const p = JSON.parse(o.payload); p.v = 10; o.payload = JSON.stringify(p);
  okOpen(open(JSON.stringify(o)), "PAYLOAD_VERSION_MISMATCH");
});
check("invalid seed / metadata / json / app fail closed", () => {
  okOpen(open("not json"), "INVALID_JSON");
  okOpen(open(JSON.stringify({ app: "other" })), "UNKNOWN_APP");
  const o = JSON.parse(env); o.route.seed = 1.5;
  okOpen(open(JSON.stringify(o)), "INVALID_SEED");
  const q = JSON.parse(env); q.route.extra = 1;
  okOpen(open(JSON.stringify(q)), "ROUTE_METADATA_UNKNOWN");
});
check("createRouter dispatches and counts calls", () => {
  const r = g.run("RepublicRouting.createRouter({loadLegacy:p=>'L:'+p.length,loadCandidate:(p,m)=>'C:'+p.length+':'+m.seed})");
  const a = r.open(legacyPayload, { expected: { ruleset: "legacy" } });
  const b = r.open(env, { expected: { ...ROUTE, seed: 301 } });
  assert.equal(a.ok, true); assert.equal(b.ok, true); assert.equal(a.route, "legacy"); assert.equal(b.route, "candidate");
  assert.equal(a.loaded, "L:" + legacyPayload.length); assert.equal(b.loaded, "C:" + candPayload.length + ":301");
  assert.deepEqual(JSON.parse(JSON.stringify(r.calls)), { legacy: 1, candidate: 1 });
});
check("invalid enable metadata leaves mode unchanged", () => {
  assert.throws(() => g.run("RepublicRouting.enable(__qaData)", { ...ROUTE, version: "bad" }));
  assert.equal(g.run("RepublicRouting.current()").version, ROUTE.version);
});
check("candidate mode does not auto-activate legacy game contexts", () => {
  const h = harness.newGame("OH", "D", 42);
  assert.equal(h.run("RepublicRouting.current()").ruleset, "legacy");
  assert.equal(h.run("saveText()").slice(0, 25), '{"app":"republic","v":11,');
});

fs.mkdirSync(path.join(ROOT, "docs/ch49/raw"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs/ch49/raw/controls.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({ checks: out.checks.length, failures: out.failures }, null, 1));
process.exit(out.failures.length ? 1 : 0);
