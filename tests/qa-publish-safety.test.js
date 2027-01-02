"use strict";
// Claude 2 QA lane (issue #65, security): tools/qa/publish.js pushes QA output to a results branch. It must never push to a source branch, never hand git an option as a
// branch or remote name, and never print or record a token that is part of a remote URL.
const test = require("node:test"), assert = require("node:assert/strict"), cp = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { redact } = require("../tools/qa/lab/redact");
const PUBLISH = path.join(__dirname, "../tools/qa/publish.js");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "rpub-"));
const report = d => { const dir = path.join(d, "rep"); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "report.json"), JSON.stringify({ findings: [], summary: { new: 0 } })); return dir; };
const run = (cwd, args) => cp.spawnSync(process.execPath, [PUBLISH, ...args], { cwd, encoding: "utf8", timeout: 60000 });

test("a branch that is not a results branch, or looks like a git option, is refused before git runs", () => {
  const d = tmp(), dir = report(d);
  for (const b of ["main", "claude/elegant-johnson-wlx0tc", "qa-results/../main", "qa-resultsX/..", "--upload-pack=touch /tmp/x", "-f", "qa-results/", "qa-results.lock", "refs/heads/main", ""]) {
    const r = run(d, [`--dir=${dir}`, `--branch=${b}`, "--dry-run"]); assert.equal(r.status, 2, "refused: " + JSON.stringify(b)); assert.match(r.stderr, /results branch/, "says why: " + JSON.stringify(b));
  }
  fs.rmSync(d, { recursive: true, force: true });
});
test("a remote name that starts with a dash or holds a URL or path is refused", () => {
  const d = tmp(), dir = report(d);
  for (const rm of ["-evil", "--upload-pack=x", "https://example.com/x.git", "../x", "a b"]) { const r = run(d, [`--dir=${dir}`, `--remote=${rm}`, "--dry-run"]); assert.equal(r.status, 2, JSON.stringify(rm)); assert.match(r.stderr, /remote/, JSON.stringify(rm)); }
  fs.rmSync(d, { recursive: true, force: true });
});
test("a correct branch and remote pass the guard (the next refusal is about the repository, not the name)", () => {
  const d = tmp(), dir = report(d); const r = run(d, [`--dir=${dir}`, "--branch=qa-results", "--remote=origin", "--dry-run"]);
  assert.equal(r.status, 2); assert.doesNotMatch(r.stderr, /results branch|the remote must/); assert.match(r.stderr, /git repository/); fs.rmSync(d, { recursive: true, force: true });
});
test("redact removes URL credentials, GitHub tokens, Authorization headers and key=value secrets, and leaves ordinary text alone", () => {
  /* the fixtures are assembled at run time: a literal credential-shaped string would trip the repository's own secret scan (tests/qa-secret-scan.test.js) */
  const cred = ["ci-user", "SECRETTOKEN123"].join(":"), ghp = ["gh", "p_", "abcdefghijklmnopqrstuvwxyz0123456789"].join(""), pat = ["github", "_pat_", "11ABCDEFG0123456789_abcdefghijklmnop"].join("");
  assert.equal(redact(`fatal: unable to access 'https://${cred}@github.com/o/r.git/'`), "fatal: unable to access 'https://***@github.com/o/r.git/'");
  assert.equal(redact("ssh://git:pw@host/x and http://u@h/"), "ssh://***@host/x and http://***@h/");
  assert.equal(redact(`token ${ghp} and ${pat}`), "token *** and ***");
  assert.equal(redact("curl -H 'Authorization: Bearer abc.def-123' x"), "curl -H 'Authorization: Bearer ***' x");
  assert.equal(redact("api_key=XYZ123&x=1 password: hunter2"), "api_key=*** &x=1 password: ***".replace("*** &","***&"));
  for (const plain of ["push failed after 3 tries: connection reset", "https://github.com/QuanKing20/Federalis/pull/110", "a@b is an email, not a URL credential", 12, null]) assert.equal(redact(plain), String(plain));
});
test("a token in a remote URL never reaches the output or the status file (end to end; current git already hides it, the redactor covers the rest)", () => {
  const d = tmp(), dir = report(d), g = a => cp.execFileSync("git", a, { cwd: d, encoding: "utf8" });
  g(["init", "-q"]); g(["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x"]); g(["remote", "add", "origin", "https://ci-user:SECRETTOKEN123@127.0.0.1:9/none.git"]);
  const r = run(d, [`--dir=${dir}`, "--allow-stale"]); assert.notEqual(r.status, 0, "the push cannot work");
  const status = fs.readFileSync(path.join(d, "qa-report", "publish-status.json"), "utf8");
  assert.doesNotMatch(r.stdout + r.stderr, /SECRETTOKEN123/, "not printed"); assert.doesNotMatch(status, /SECRETTOKEN123/, "not recorded"); assert.match(status, /"ok": false/, "the failure was recorded");
  fs.rmSync(d, { recursive: true, force: true });
});
