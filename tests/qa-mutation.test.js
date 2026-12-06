"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const M = require("../tools/qa/mutation.js");
test("config: the named files only, relative paths only, big directories excluded", () => {
  const c = M.config("tools/a.js, tools/b.js", "tests/a.test.js", "/tmp/o.json");
  assert.deepEqual(c.mutate, ["tools/a.js", "tools/b.js"]);
  assert.equal(c.commandRunner.command, "node --test tests/a.test.js");
  assert.equal(c.jsonReporter.fileName, "/tmp/o.json");
  assert.ok(c.ignorePatterns.includes("/assets") && c.ignorePatterns.includes("/qa"), "the screenshot and asset trees are not copied");
  assert.ok(!c.ignorePatterns.includes("qa"), "an unanchored 'qa' would also drop tools/qa (the sandbox then cannot find the module)");
});
test("config refuses missing inputs and paths that leave the repository", () => {
  assert.throws(() => M.config("", "tests/a.test.js", "o"), /required/);
  assert.throws(() => M.config("tools/a.js", "", "o"), /required/);
  assert.throws(() => M.config("../x.js", "tests/a.test.js", "o"), /plain relative/);
  assert.throws(() => M.config("/etc/passwd", "tests/a.test.js", "o"), /plain relative/);
  for (const bad of ["tests/a.test.js; rm -rf /", "tests/a.test.js && id", "$(id).js", "a b.js", "x`id`.js"]) assert.throws(() => M.config("tools/a.js", bad, "o"), /plain relative/, bad);
});
test("score: killed and timeout kill, survived and uncovered do not, errors are ignored", () => {
  const mk = status => ({ status, mutatorName: "X", location: { start: { line: 3 } }, replacement: "r" });
  const s = M.score({ files: { "a.js": { mutants: [mk("Killed"), mk("Timeout"), mk("Survived"), mk("NoCoverage"), mk("CompileError"), mk("Ignored")] } } });
  assert.equal(s.total, 4); assert.equal(s.killed, 2); assert.equal(s.score, 50); assert.equal(s.survivors.length, 2);
  assert.equal(M.score({ files: {} }).score, 0);
});
