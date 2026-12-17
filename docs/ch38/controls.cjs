"use strict";
// CH38 pure routing controls, actual-game fail-closed check and backend dispatch counters.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { createHash } = require("node:crypto");
const router = require("./router.cjs");
const { root } = require("../../tools/qa/ch20-lib.cjs");
const hash = x => createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(root, f), "utf8");

const payload = JSON.stringify({ app: "republic", v: 11, G: { S: {}, home: "PA", leg: [], n: { q: 0 }, me: {}, cap: 4 }, R: 123456789 });
const meta = { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 };
const savedP = router.save(payload, meta);
assert(savedP.ok, "setup portable envelope failed");
const env = savedP.text, envObj = JSON.parse(env);
const clone = x => JSON.parse(JSON.stringify(x));
const envelope = mutate => { const o = clone(envObj); mutate(o); return JSON.stringify(o); };
const payloadWith = mutate => { const o = clone(JSON.parse(payload)); mutate(o); return JSON.stringify(o); };

const cases = [
  { id: "legacy-default-open", kind: "open", text: payload, expectOk: true, route: "legacy", exactPayload: payload },
  { id: "legacy-expected-legacy", kind: "open", text: payload, expected: { ruleset: "legacy" }, expectOk: true, route: "legacy", exactPayload: payload },
  { id: "portable-open-no-expect", kind: "open", text: env, expectOk: true, route: "portable", exactPayload: payload, seed: 520219 },
  { id: "portable-open-expect", kind: "open", text: env, expected: { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 }, expectOk: true, route: "portable", exactPayload: payload, seed: 520219 },
  { id: "empty-text", kind: "open", text: "", expectOk: false, code: "INVALID_TEXT" },
  { id: "bad-json", kind: "open", text: "{", expectOk: false, code: "INVALID_JSON" },
  { id: "json-array", kind: "open", text: "[]", expectOk: false, code: "INVALID_OBJECT" },
  { id: "json-null", kind: "open", text: "null", expectOk: false, code: "INVALID_OBJECT" },
  { id: "legacy-injected-route", kind: "open", text: payloadWith(o => { o.route = { ruleset: "portable" }; }), expectOk: false, code: "LEGACY_METADATA_INJECTED" },
  { id: "legacy-injected-ruleset", kind: "open", text: payloadWith(o => { o.ruleset = "portable"; }), expectOk: false, code: "LEGACY_METADATA_INJECTED" },
  { id: "legacy-extra-unknown-key", kind: "open", text: payloadWith(o => { o.notes = "x"; }), expectOk: false, code: "UNKNOWN_METADATA" },
  { id: "legacy-missing-key", kind: "open", text: payloadWith(o => { delete o.R; }), expectOk: false, code: "UNKNOWN_METADATA" },
  { id: "legacy-expected-portable", kind: "open", text: payload, expected: { ruleset: "portable" }, expectOk: false, code: "MISSING_ROUTE_METADATA" },
  { id: "legacy-expected-version", kind: "open", text: payload, expected: { version: "ch32-experiment-1" }, expectOk: false, code: "MISSING_ROUTE_METADATA" },
  { id: "legacy-expected-seed", kind: "open", text: payload, expected: { seed: 520219 }, expectOk: false, code: "MISSING_ROUTE_METADATA" },
  { id: "expected-unknown-ruleset", kind: "open", text: payload, expected: { ruleset: "mystery" }, expectOk: false, code: "UNKNOWN_RULESET" },
  { id: "expected-bad-seed", kind: "open", text: payload, expected: { seed: 0 }, expectOk: false, code: "INVALID_SEED" },
  { id: "envelope-missing-schema", kind: "open", text: envelope(o => { delete o.schema; }), expectOk: false, code: "ENVELOPE_MISSING_FIELD" },
  { id: "envelope-missing-payload", kind: "open", text: envelope(o => { delete o.payload; }), expectOk: false, code: "ENVELOPE_MISSING_FIELD" },
  { id: "envelope-extra-field", kind: "open", text: envelope(o => { o.extra = 1; }), expectOk: false, code: "ENVELOPE_UNKNOWN_FIELD" },
  { id: "envelope-unknown-schema", kind: "open", text: envelope(o => { o.schema = "republic-route/2"; }), expectOk: false, code: "UNKNOWN_SCHEMA" },
  { id: "unknown-app", kind: "open", text: JSON.stringify({ app: "other", v: 11, G: {}, R: 1 }), expectOk: false, code: "UNKNOWN_APP" },
  { id: "route-not-object", kind: "open", text: envelope(o => { o.route = "portable"; }), expectOk: false, code: "ROUTE_METADATA_INVALID" },
  { id: "route-missing-seed", kind: "open", text: envelope(o => { delete o.route.seed; }), expectOk: false, code: "ROUTE_METADATA_UNKNOWN" },
  { id: "route-extra-key", kind: "open", text: envelope(o => { o.route.extra = 1; }), expectOk: false, code: "ROUTE_METADATA_UNKNOWN" },
  { id: "route-unknown-ruleset", kind: "open", text: envelope(o => { o.route.ruleset = "future"; }), expectOk: false, code: "UNKNOWN_RULESET" },
  { id: "route-unknown-version", kind: "open", text: envelope(o => { o.route.version = "ch32-experiment-2"; }), expectOk: false, code: "UNKNOWN_VERSION" },
  { id: "route-seed-zero", kind: "open", text: envelope(o => { o.route.seed = 0; }), expectOk: false, code: "INVALID_SEED" },
  { id: "route-seed-negative", kind: "open", text: envelope(o => { o.route.seed = -3; }), expectOk: false, code: "INVALID_SEED" },
  { id: "route-seed-fraction", kind: "open", text: envelope(o => { o.route.seed = 1.5; }), expectOk: false, code: "INVALID_SEED" },
  { id: "route-seed-string", kind: "open", text: envelope(o => { o.route.seed = "520219"; }), expectOk: false, code: "INVALID_SEED" },
  { id: "route-seed-unsafe", kind: "open", text: envelope(o => { o.route.seed = 9007199254740992; }), expectOk: false, code: "INVALID_SEED" },
  { id: "payload-nonstring", kind: "open", text: envelope(o => { o.payload = { app: "republic" }; }), expectOk: false, code: "PAYLOAD_INVALID" },
  { id: "payload-bad-json", kind: "open", text: envelope(o => { o.payload = "{"; }), expectOk: false, code: "PAYLOAD_INVALID_JSON" },
  { id: "payload-array", kind: "open", text: envelope(o => { o.payload = "[]"; }), expectOk: false, code: "PAYLOAD_INVALID_OBJECT" },
  { id: "payload-wrong-app", kind: "open", text: envelope(o => { o.payload = payloadWith(p => { p.app = "other"; }); }), expectOk: false, code: "PAYLOAD_APP_MISMATCH" },
  { id: "payload-v10", kind: "open", text: envelope(o => { o.payload = payloadWith(p => { p.v = 10; }); }), expectOk: false, code: "PAYLOAD_VERSION_MISMATCH" },
  { id: "payload-v12", kind: "open", text: envelope(o => { o.payload = payloadWith(p => { p.v = 12; }); }), expectOk: false, code: "PAYLOAD_VERSION_MISMATCH" },
  { id: "payload-injected-metadata", kind: "open", text: envelope(o => { o.payload = payloadWith(p => { p.route = { ruleset: "portable" }; }); }), expectOk: false, code: "PAYLOAD_METADATA_CONFLICT" },
  { id: "payload-unknown-key", kind: "open", text: envelope(o => { o.payload = payloadWith(p => { p.notes = "x"; }); }), expectOk: false, code: "PAYLOAD_UNKNOWN_KEYS" },
  { id: "expected-legacy-vs-portable", kind: "open", text: env, expected: { ruleset: "legacy" }, expectOk: false, code: "RULESET_MISMATCH" },
  { id: "expected-version-mismatch", kind: "open", text: env, expected: { ruleset: "portable", version: "ch33-cache-1" }, expectOk: false, code: "VERSION_MISMATCH" },
  { id: "expected-seed-mismatch", kind: "open", text: env, expected: { ruleset: "portable", version: "ch32-experiment-1", seed: 520220 }, expectOk: false, code: "SEED_MISMATCH" },
  { id: "expected-extra-key", kind: "open", text: env, expected: { ruleset: "portable", extra: 1 }, expectOk: false, code: "EXPECTED_UNKNOWN" },
  { id: "save-legacy-default", kind: "save", text: payload, expectOk: true, route: "legacy", exactPayload: payload },
  { id: "save-portable-roundtrip", kind: "save", text: payload, meta, expectOk: true, route: "portable", exactPayload: payload },
  { id: "save-explicit-legacy-rejected", kind: "save", text: payload, meta: { ruleset: "legacy" }, expectOk: false, code: "ROUTE_METADATA_UNKNOWN" },
  { id: "save-unknown-version", kind: "save", text: payload, meta: { ...meta, version: "portable-999" }, expectOk: false, code: "UNKNOWN_VERSION" },
  { id: "save-unknown-ruleset", kind: "save", text: payload, meta: { ...meta, ruleset: "future" }, expectOk: false, code: "UNKNOWN_RULESET" },
  { id: "save-extra-route-key", kind: "save", text: payload, meta: { ...meta, extra: 1 }, expectOk: false, code: "ROUTE_METADATA_UNKNOWN" },
  { id: "save-bad-seed", kind: "save", text: payload, meta: { ...meta, seed: 0 }, expectOk: false, code: "INVALID_SEED" },
  { id: "save-empty-payload", kind: "save", text: "", meta, expectOk: false, code: "PAYLOAD_INVALID" },
  { id: "save-v10-payload", kind: "save", text: payloadWith(p => { p.v = 10; }), meta, expectOk: false, code: "PAYLOAD_VERSION_MISMATCH" }
];

const results = [];
for (const c of cases) {
  const o = c.kind === "open" ? router.open(c.text, c.expected === undefined ? undefined : { expected: c.expected }) : router.save(c.text, c.meta);
  let passed = !!o.ok === !!c.expectOk;
  if (c.expectOk) {
    if (o.route !== c.route) passed = false;
    if (c.exactPayload !== undefined && o.payload !== c.exactPayload) passed = false;
    if (c.kind === "open" && c.route === "portable" && o.metadata.seed !== c.seed) passed = false;
    if (c.kind === "save") {
      const round = router.open(o.text);
      if (!round.ok || round.payload !== c.text) passed = false;
    }
  } else if (o.code !== c.code) passed = false;
  const rec = { id: c.id, kind: c.kind, expectOk: !!c.expectOk, code: o.ok ? null : o.code, route: o.ok ? o.route : null, passed };
  if (!passed) rec.detail = c.expectOk ? { code: o.code, route: o.route, message: o.message } : { got: o.code, want: c.code, message: o.message };
  results.push(rec);
}
const failed = results.filter(r => !r.passed);
if (failed.length) { console.error(JSON.stringify(failed, null, 1)); process.exit(1); }

// Production-shaped dispatcher: rejects never reach backends, valid dispatch preserves exact payload/metadata.
const dispatch = { legacy: [], portable: [] };
const dispatcher = router.createRouter({
  loadLegacy: p => { dispatch.legacy.push(p); return { backend: "legacy", bytes: Buffer.byteLength(p), sha256: hash(Buffer.from(p)) }; },
  loadPortable: (p, m) => { dispatch.portable.push({ p, m }); return { backend: "portable", bytes: Buffer.byteLength(p), sha256: hash(Buffer.from(p)), metadata: m }; }
});
const rejectResults = [];
for (const c of cases.filter(c => !c.expectOk && c.kind === "open")) {
  const beforeL = dispatcher.calls.legacy, beforeP = dispatcher.calls.portable;
  const o = dispatcher.open(c.text, c.expected === undefined ? undefined : { expected: c.expected });
  if (o.ok || dispatcher.calls.legacy !== beforeL || dispatcher.calls.portable !== beforeP) rejectResults.push({ id: c.id, ok: o.ok, code: o.code, calls: { ...dispatcher.calls } });
}
const legacyDispatch = dispatcher.open(payload);
const portableDispatch = dispatcher.open(env, { expected: { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 } });
if (!legacyDispatch.ok || legacyDispatch.loaded.backend !== "legacy" || dispatch.legacy.length !== 1 || dispatch.legacy[0] !== payload) throw Error("legacy dispatch mismatch");
if (!portableDispatch.ok || portableDispatch.loaded.backend !== "portable" || dispatch.portable.length !== 1 || dispatch.portable[0].p !== payload ||
  dispatch.portable[0].m.ruleset !== "portable" || dispatch.portable[0].m.version !== "ch32-experiment-1" || dispatch.portable[0].m.seed !== 520219) throw Error("portable dispatch mismatch");
if (rejectResults.length) { console.error(JSON.stringify(rejectResults)); process.exit(1); }

// Actual game: rejected import leaves active legacy career untouched and never calls a backend.
const harness = require("../../tests/harness");
const g = harness.newGame("PA", "D", 520219);
const before = g.run("saveText()");
const gameCalls = { legacy: 0, portable: 0 };
const gameRouter = router.createRouter({
  loadLegacy: p => { gameCalls.legacy++; return g.run("loadText(__qaData)", p); },
  loadPortable: () => { gameCalls.portable++; throw Error("portable backend must not run for rejected metadata"); }
});
const rejectGame = [];
for (const c of cases.filter(c => !c.expectOk && c.kind === "open")) {
  const beforeL = gameCalls.legacy, beforeP = gameCalls.portable;
  const o = gameRouter.open(c.text, c.expected === undefined ? undefined : { expected: c.expected });
  if (o.ok || gameCalls.legacy !== beforeL || gameCalls.portable !== beforeP || g.run("saveText()") !== before) rejectGame.push({ id: c.id, ok: o.ok, code: o.code });
}
if (rejectGame.length) { console.error(JSON.stringify(rejectGame)); process.exit(1); }
const legacySame = gameRouter.open(before, { expected: { ruleset: "legacy" } });
if (!legacySame.ok || legacySame.loaded !== true || gameCalls.legacy !== 1 || g.run("saveText()") !== before) throw Error("legacy import failed or changed active career");

const output = {
  generatedAt: new Date().toISOString(), runtime: process.version, platform: process.platform, arch: process.arch,
  routerLfSha256: hash(Buffer.from(read("docs/ch38/router.cjs").replace(/\r\n/g, "\n"))),
  routerRawSha256: hash(fs.readFileSync(path.join(root, "docs/ch38/router.cjs"))),
  cases: results, caseCount: results.length, passedCount: results.filter(r => r.passed).length,
  dispatcher: { rejectsWithoutBackendCalls: rejectResults.length === 0, legacyCalls: dispatcher.calls.legacy, portableCalls: dispatcher.calls.portable,
    legacyExactPayload: dispatch.legacy[0] === payload, portableExactPayload: dispatch.portable[0].p === payload,
    portableMetadata: dispatch.portable[0].m,
    legacySha256: legacyDispatch.loaded.sha256, portableSha256: portableDispatch.loaded.sha256, exactPayloadSha256: hash(Buffer.from(payload)) },
  activeCareer: { rejectedCases: cases.filter(c => !c.expectOk && c.kind === "open").length, allUntouched: rejectGame.length === 0,
    backendCallsOnRejects: 0, beforeSha256: hash(Buffer.from(before)), afterSha256: hash(Buffer.from(g.run("saveText()"))), legacySameImportAccepted: legacySame.ok && legacySame.loaded === true }
};
fs.mkdirSync(path.join(root, "docs/ch38"), { recursive: true });
fs.writeFileSync(path.join(root, "docs/ch38/controls.json"), JSON.stringify(output, null, 1) + "\n");
console.log(JSON.stringify({ cases: output.caseCount, passed: output.passedCount, dispatcher: output.dispatcher, activeCareer: output.activeCareer }, null, 1));
