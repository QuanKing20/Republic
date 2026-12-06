"use strict";
// The monitor reports facts about real worktrees, so its parsing, lane labels, sanitization and publish cadence are tested
// without a network, a GPU or another agent's process. A throwaway git repository supplies a real worktree list.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const M = require("../tools/qa/local-agent-monitor");

test("worktree porcelain is parsed into dirs, branches and detached checkouts", () => {
  const text = [
    "worktree C:/Users/x/Republic", "HEAD " + "a".repeat(40), "branch refs/heads/main", "",
    "worktree C:/Users/x/Republic-Freebuff", "HEAD " + "b".repeat(40), "branch refs/heads/freebuff/tool", "",
    "worktree C:/Users/x/Republic-art", "HEAD " + "c".repeat(40), "detached", "",
  ].join("\n");
  const w = M.parseWorktrees(text);
  assert.equal(w.length, 3);
  assert.equal(w[0].branch, "main");
  assert.equal(w[1].branch, "freebuff/tool");
  assert.equal(w[2].detached, true);
  assert.equal(M.parseWorktrees("").length, 0);
});

test("each lane is named from its branch, and an independent checkout is not given a party or a lane", () => {
  assert.equal(M.agentOf("freebuff/alpha-automation"), "Freebuff");
  assert.equal(M.agentOf("claude/eloquent-lamport"), "Claude");
  assert.equal(M.agentOf("chatgpt/integrated-alpha"), "ChatGPT");
  assert.equal(M.agentOf("artwork/candidates-123"), "Artwork");
  assert.equal(M.agentOf("main"), "other");
  assert.equal(M.agentOf(null), "detached");
});

test("sanitization removes absolute paths and account names before anything is published", () => {
  const cases = [
    ["commit at D:\\Documents\\Republic\\Freebuff-PoliticalIntelligence", "D:\\Documents\\Republic"],
    ["/home/someone/Projects/Republic/src/ui.js", "someone"],
    ["C:/Users/a-real-person/Projects/Republic", "a-real-person"],
  ];
  for (const [input, secret] of cases) assert.ok(!M.sanitize(input).includes(secret), input + " -> " + M.sanitize(input));
  assert.equal(M.sanitize(""), "");
  assert.ok(M.sanitize("x".repeat(1000)).length <= 300);
});

test("a change publishes; a new timestamp alone does not; a quiet period eventually heartbeats", () => {
  const a = { agents: [{ label: "x", changes: 1, lastActivity: "one" }], sessions: { active: 1, total: 1 } };
  const b = { agents: [{ label: "x", changes: 2, lastActivity: "two" }], sessions: { active: 1, total: 1 } };
  assert.notEqual(M.signature(a), M.signature(b), "a changed file count is a change");
  assert.equal(M.signature({ ...a, observedAt: "later" }), M.signature(a), "time passing is not activity");
  assert.deepEqual(M.shouldPublish(null, "x", 0, 300e3, 1800e3), { publish: true, why: "first" });
  assert.equal(M.shouldPublish({ sig: "x", sentAt: 1 }, "y", 2, 300e3, 1800e3).why, "change");
  assert.equal(M.shouldPublish({ sig: "x", sentAt: 1 }, "x", 2, 300e3, 1800e3).publish, false);
  assert.equal(M.shouldPublish({ sig: "x", sentAt: 1 }, "x", 1801e3, 300e3, 1800e3).why, "heartbeat");
});

test("a real worktree is discovered with its branch, revision and dirty count", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-monitor-"));
  const wt = path.join(dir, "wt");
  const git = (...a) => cp.execFileSync("git", a, { cwd: dir, encoding: "utf8", windowsHide: true });
  git("init", "-q"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t");
  fs.writeFileSync(path.join(dir, "index.html"), "<html></html>");
  git("add", "-A"); git("commit", "-qm", "initial");
  git("worktree", "add", "-q", "-b", "freebuff/probe", wt);
  fs.writeFileSync(path.join(wt, "index.html"), "<html>changed</html>");
  const found = M.discover(dir);
  const mine = found.find(w => w.dir.replace(/\\/g, "/").endsWith("/wt"));
  assert.ok(mine, "the linked worktree is discovered");
  assert.equal(mine.branch, "freebuff/probe");
  assert.equal(mine.agent, "Freebuff");
  const rec = M.record(mine, null);
  assert.equal(rec.agent, "Freebuff");
  assert.equal(rec.changes, 1);
  assert.equal(rec.state, "available");
  assert.match(rec.lastCommit.subject, /initial/);
  assert.equal(rec.assignmentSource, "unrecorded", "no status file means no invented assignment");
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
});

test("a test report contributes counts only, never its other fields", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-monitor-report-"));
  fs.mkdirSync(path.join(dir, "qa-report", "quick"), { recursive: true });
  fs.writeFileSync(path.join(dir, "qa-report", "quick", "report.json"), JSON.stringify({ summary: { pass: 12, fail: 1, tests: 13 }, secret: "private-token" }));
  const t = M.testSummary(dir);
  assert.deepEqual({ pass: t.pass, fail: t.fail, tests: t.tests }, { pass: 12, fail: 1, tests: 13 });
  assert.ok(!JSON.stringify(t).includes("private-token"));
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
});

test("the monitor writes its own report file, so a running v1 watcher's latest.json is never clobbered", () => {
  const A = require("../tools/qa/local-agent");
  assert.throws(() => A.publish({}, "../escape.json"), /Invalid report file/);
  assert.throws(() => A.publish({}, "latest.json.bak"), /Invalid report file/);
});

test("self-test covers the same rules and completes", () => { M.selfTest(); });
