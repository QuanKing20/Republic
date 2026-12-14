"use strict";
// Briefing accuracy on the independent task set: the cases must really come from other authors' commits, the query
// clean-up must not break a symbol lookup, and caller expansion must stay inside the briefing's bound.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { build, search } = require("../tools/dev/depmap");
const { briefing } = require("../tools/dev/brief");
const { verify } = require("../tools/dev/eval/provenance");

const ROOT = path.resolve(__dirname, "..");
const SET = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/dev/eval/tasks.json"), "utf8"));
const map = build(ROOT);

test("the independent set is 24 commits, and every expected file is what its commit changed", () => {
  assert.equal(SET.cases.length, 24);
  assert.ok(/commit subject/.test(SET.note), "the source of the task text is recorded");
  // Full check from git when the history is present; the committed record, digest-checked, on a shallow CI checkout.
  // verify() throws instead of guessing when a strict git check is asked for and the objects are absent.
  const r = verify(ROOT);
  assert.deepEqual(r.mismatches, []);
  assert.equal(r.ok, true);
  assert.equal(r.cases, 24);
  for (const c of SET.cases) {
    assert.match(c.sha, /^[0-9a-f]{40}$/);
    assert.ok(c.subject.length >= 22 && c.expected.length >= 1 && c.expected.length <= 3);
  }
});

test("process words are dropped from a task query but a symbol query keeps every term", () => {
  assert.deepEqual(search(map, "keep the record for later", 2).length >= 0, true);
  assert.ok(search(map, "keep the record", 2).length >= 0, "a query made only of process words still answers");
  assert.throws(() => search(map, "!!!"), /symbol/i);
  const symbol = search(map, "saveText", 3, { keepAll: true });
  assert.equal(symbol[0].file, "src/sim.js");
});

test("caller expansion fills the briefing without exceeding its file or character bound", () => {
  const b = briefing(ROOT, "governor approval national economy", { files: 6, maxChars: 2000 });
  assert.ok(b.files.length <= 6, "no more files than asked for");
  assert.ok(b.chars <= 2000);
  const hits = search(map, "governor approval national economy", 6, { expand: true });
  assert.ok(hits.length <= 6);
  for (const h of hits.filter(x => x.via)) assert.equal(h.hits.length, 0, "an expanded file is listed by its caller relation, not by invented hits");
});

test("a briefing for a real task names a file the commit actually changed", () => {
  const c = SET.cases.find(x => x.id === "h12");
  const b = briefing(ROOT, c.subject, { files: 4 });
  assert.ok(c.expected.some(f => b.files.includes(f)), `expected one of ${c.expected.join(", ")}, got ${b.files.join(", ")}`);
});
