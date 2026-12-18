"use strict";
// Scope-aware reading: bindings, shadowing, and the effect on caller attribution. The fixture expectations are written
// by hand from JavaScript scoping rules, not produced by the analyser.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const { analyze } = require("../tools/dev/scope");
const { build, search } = require("../tools/dev/depmap");

const ROOT = path.resolve(__dirname, "..");
const FIXTURE = `
globalThing();
function alpha(a, {b: c}) {
  const mem = 1;
  mem(1, 2);
  if (a) { let inner = 3; inner(); }
  function deep(d) { return d(), globalThing(); }
  return c();
}
const arrow = (x, y = 2) => { x(); y(); };
class K { m(p) { return p(); } }
try { alpha(); } catch (e) { e(); }
globalThing();
`;

test("a call to a name bound in an enclosing scope is not a call to the global symbol", () => {
  const r = analyze(FIXTURE);
  const local = r.localCalls.map(c => c.name);
  for (const name of ["mem", "inner", "d", "x", "y", "p", "e"]) assert.ok(local.includes(name), `${name} is a local call`);
  const global = r.calls.map(c => c.name);
  for (const name of ["globalThing", "alpha"]) assert.ok(global.includes(name), `${name} is a global call`);
  assert.ok(!global.includes("c"), "c is bound by the destructuring parameter, so its call is local");
  assert.equal(local.filter(n => n === "mem").length, 1, "the one call in the function that declares mem is local");
  assert.equal(global.filter(n => n === "globalThing").length, 3, "all three globalThing calls stay global");
});

test("a destructuring parameter binds the target name, not the property key", () => {
  const r = analyze(FIXTURE);
  const local = r.localCalls.map(c => c.name);
  // `{b: c}` binds c, so c() is local and b() would be a missing global.
  assert.ok(local.includes("c"), "c is the bound name");
  assert.ok(!local.includes("b"), "b is a property key, not a binding");
});

test("a parameter declared for one arrow does not leak into the surrounding scope", () => {
  const r = analyze("const f = (x) => { x(); };\nx();");
  assert.equal(r.localCalls.length, 1, "only the call inside the arrow is local");
  assert.equal(r.calls.filter(c => c.name === "x").length, 1, "the call after the arrow is global");
});

test("the repository map drops shadowed call sites without changing symbol ranking", () => {
  const plain = build(ROOT), scoped = build(ROOT, { scoped: true });
  const addPlain = plain.callers("add", { limit: 400 }), addScoped = scoped.callers("add", { limit: 400 });
  assert.ok(addPlain.length - addScoped.length > 50, `add loses many false callers (${addPlain.length} -> ${addScoped.length})`);
  assert.ok(!addScoped.some(c => c.file === "src/beliefs.js"), "beliefs.js declares add locally and no longer appears as a caller");
  assert.equal(scoped.callers("who", { limit: 400 }).length, plain.callers("who", { limit: 400 }).length, "a symbol with no shadowing keeps every caller");
  for (const name of ["lgConf", "saveText", "seatIn"]) {
    assert.deepEqual(search(scoped, name, 3, { keepAll: true }).map(r => r.file), search(plain, name, 3, { keepAll: true }).map(r => r.file), `${name} ranks the same`);
  }
});

test("scope analysis is bounded: every repository file parses and call counts cannot exceed the lexical map", () => {
  const plain = build(ROOT), scoped = build(ROOT, { scoped: true });
  assert.equal(scoped.files.length, plain.files.length);
  for (let i = 0; i < plain.files.length; i++) assert.ok(scoped.files[i].calls.length <= plain.files[i].calls.length, `${plain.files[i].file} has no invented calls`);
});
