"use strict";
// The local advance sequence (tools/qa/advance-local.js) needs ComfyUI, Ollama and a GPU, so only its two machine-independent parts run here:
// the public status summary (the privacy rule: only names, states, times and counts leave the machine) and the active-worker check.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const { statusSummary, activeQA } = require("../tools/qa/advance-local");
const SHA = "a".repeat(40);

test("advance-local: the public status carries names, states, times and counts, never error text, paths or model notes", () => {
  const report = { schema: 1, revision: SHA, startedAt: "2026-01-01T00:00:00Z", endedAt: "2026-01-01T01:00:00Z", state: "failed",
    secretField: "C:\\Users\\owner\\secret",
    stages: [
      { name: "preflight", state: "complete", startedAt: "t0", endedAt: "t1" },
      { name: "private-experience", state: "complete", startedAt: "t1", endedAt: "t2", error: "D:\\Documents\\Republic failed: token=abc" },
      { name: "game-visual-qa", state: "failed", startedAt: "t2", endedAt: "t3", error: "Error at C:\\Users\\owner\\x.js" }] };
  const files = {
    "reviews-game.json": { results: [{ revision: SHA, status: "reviewed", note: "private model words" }, { revision: SHA, status: "error", note: "private" }, { revision: "b".repeat(40), status: "reviewed" }] },
    "reviews-artwork.json": { results: [{ revision: SHA, status: "reviewed" }] },
    "next-goal.json": { newRecords: "3", goal: "private goal text", notes: ["private note one", "private note two"] } };
  const seen = [];
  const s = statusSummary(report, f => { seen.push(path.basename(f)); const v = files[path.basename(f)]; if (!v) throw Error("missing"); return JSON.parse(JSON.stringify(v)); });
  assert.deepEqual(Object.keys(s).sort(), ["artworkReview", "endedAt", "experience", "gameReview", "revision", "schema", "stages", "startedAt", "state"]);
  assert.deepEqual(s.gameReview, { reviewed: 1, errors: 1 }, "only reviews of this revision are counted");
  assert.deepEqual(s.artworkReview, { reviewed: 1, errors: 0 });
  assert.deepEqual(s.experience, { newRecords: 3, retrieved: 2 });
  for (const st of s.stages) assert.deepEqual(Object.keys(st).sort(), ["endedAt", "name", "startedAt", "state"], "a stage carries no error text");
  const text = JSON.stringify(s);
  for (const leak of ["secret", "C:\\", "D:\\", "token", "private model", "private goal", "private note", "x.js"]) assert.ok(!text.includes(leak), "the public status must not contain " + leak);
});

test("advance-local: missing review files and a stage that did not complete leave those counts out instead of failing", () => {
  const report = { schema: 1, revision: SHA, startedAt: "a", endedAt: "b", state: "complete", stages: [{ name: "private-experience", state: "failed", startedAt: "a", endedAt: "b" }] };
  const s = statusSummary(report, () => { throw Error("no file"); });
  assert.equal(s.gameReview, undefined); assert.equal(s.artworkReview, undefined); assert.equal(s.experience, undefined);
  assert.equal(s.stages.length, 1);
});

test("advance-local: activeQA is true only for a live worker pid", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "adv-qa-")), old = process.env.REPUBLIC_LOCAL_QA_HOME; process.env.REPUBLIC_LOCAL_QA_HOME = home;
  try {
    assert.equal(activeQA(), false, "no latest.json: no worker");
    const put = o => fs.writeFileSync(path.join(home, "latest.json"), JSON.stringify(o));
    put({ pid: process.pid }); assert.equal(activeQA(), true, "this process is alive");
    put({ pid: "123" }); assert.equal(activeQA(), false, "a pid that is not an integer is ignored");
    const dead = cp.spawnSync(process.execPath, ["-e", "0"]); put({ pid: dead.pid ?? 2 ** 22 - 1 });
    assert.equal(activeQA(), false, "an exited worker is not active");
    fs.writeFileSync(path.join(home, "latest.json"), "{not json"); assert.throws(() => activeQA(), "a corrupt record stops the launch rather than being treated as idle");
  } finally { if (old === undefined) delete process.env.REPUBLIC_LOCAL_QA_HOME; else process.env.REPUBLIC_LOCAL_QA_HOME = old; fs.rmSync(home, { recursive: true, force: true }); }
});
