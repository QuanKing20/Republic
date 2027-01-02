"use strict";
// The independent task set must stay tied to the commits it names. A hosted regression runner checks out one commit,
// so `git show <old sha>` fails there and used to fail the suite (tests/dev-toolkit-brief-eval.test.js:17). These tests
// keep the full check where the objects exist and prove the shallow fallback does not weaken it.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process");
const { load, verify, digestOf } = require("../tools/dev/eval/provenance");
const ROOT = path.resolve(__dirname, "..");

const tmp = t => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-evidence-")); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const git = (cwd, ...a) => cp.execFileSync("git", ["-c", "user.email=t@example.invalid", "-c", "user.name=t", ...a], { cwd, encoding: "utf8" });

test("the committed record covers every case and its digest is recomputable", () => {
  const { set, record, cases } = load(ROOT);
  assert.equal(cases.length, set.cases.length);
  assert.equal(record.digest, digestOf(record.cases));
  for (const c of cases) {
    assert.ok(c.changed.length >= c.expected.length, `${c.id}: the commit changed at least the expected files`);
    assert.ok(c.changedCount >= c.expected.length, `${c.id}: the recorded count agrees with the file list`);
    for (const f of c.expected) assert.ok(c.changed.includes(f), `${c.id} changed ${f}`);
  }
});

test("this checkout verifies every case with the strongest path it actually has", () => {
  // A developer clone has the 24 commits; a hosted runner holds one (fetch-depth 1). The check must re-read git where it
  // can and say so where it cannot; what it must never do is claim history it did not read, or fail on a shallow clone.
  const shallow = cp.execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: ROOT, encoding: "utf8" }).trim() === "true";
  const r = verify(ROOT);
  assert.deepEqual(r.mismatches, []);
  assert.equal(r.ok, true);
  assert.equal(r.cases, 24);
  assert.equal(r.mode, shallow ? "record" : "git", shallow ? "a shallow checkout verifies the record" : "a full clone re-reads git");
  assert.equal(r.shallow, shallow);
});

test("a shallow checkout verifies the record and a strict git run names the missing commits", t => {
  const d = tmp(t), repo = path.join(d, "repo");
  fs.mkdirSync(path.join(repo, "tools/dev/eval"), { recursive: true });
  for (const f of ["tasks.json", "provenance.json"]) fs.copyFileSync(path.join(ROOT, "tools/dev/eval", f), path.join(repo, "tools/dev/eval", f));
  git(repo, "init", "-q");
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", "one");
  fs.writeFileSync(path.join(repo, "later.txt"), "second commit\n");
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", "two");
  const clone = path.join(d, "shallow");
  git(d, "clone", "-q", "--depth", "1", "file:///" + repo.replace(/\\/g, "/"), clone);
  assert.equal(git(clone, "rev-parse", "--is-shallow-repository").trim(), "true");

  const auto = verify(clone);
  assert.equal(auto.mode, "record", "the shallow fallback is reported, not hidden");
  assert.equal(auto.shallow, true);
  assert.equal(auto.ok, true);
  assert.deepEqual(auto.mismatches, []);
  assert.equal(auto.cases, 24);

  assert.throws(() => verify(clone, { mode: "git" }), e => /Cannot verify 24 historical commit/.test(e.message) && /fcbb53a67/.test(e.message));
});

test("an edited record is rejected: a changed file list breaks the digest", t => {
  const d = tmp(t);
  fs.mkdirSync(path.join(d, "tools/dev/eval"), { recursive: true });
  for (const f of ["tasks.json", "provenance.json"]) fs.copyFileSync(path.join(ROOT, "tools/dev/eval", f), path.join(d, "tools/dev/eval", f));
  const p = path.join(d, "tools/dev/eval/provenance.json");
  const rec = JSON.parse(fs.readFileSync(p, "utf8"));
  const drop = rec.cases[0].changed.find(f => !["src/help.js", "src/office.js"].includes(f));
  assert.ok(drop, "the case changed a file beyond its expected files");
  rec.cases[0].changed = rec.cases[0].changed.filter(f => f !== drop);
  fs.writeFileSync(p, JSON.stringify(rec, null, 1));
  assert.throws(() => load(d), /does not match its own digest/);
});

test("a case whose expected file its commit did not change is rejected", t => {
  const d = tmp(t);
  fs.mkdirSync(path.join(d, "tools/dev/eval"), { recursive: true });
  for (const f of ["tasks.json", "provenance.json"]) fs.copyFileSync(path.join(ROOT, "tools/dev/eval", f), path.join(d, "tools/dev/eval", f));
  const p = path.join(d, "tools/dev/eval/tasks.json");
  const set = JSON.parse(fs.readFileSync(p, "utf8"));
  set.cases[0].expected = ["src/sim.js"];
  fs.writeFileSync(p, JSON.stringify(set, null, 1));
  assert.throws(() => load(d), /expects src\/sim\.js, which its commit did not change/);
});

// Targeted mutation testing (tools/dev/mutations.js) found these three checks unguarded. Each has its own test now.
const copy = (t, edit) => {
  const d = tmp(t), dir = path.join(d, "tools/dev/eval");
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ["tasks.json", "provenance.json"]) fs.copyFileSync(path.join(ROOT, "tools/dev/eval", f), path.join(dir, f));
  const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const write = (f, v) => fs.writeFileSync(path.join(dir, f), JSON.stringify(v, null, 1));
  edit({ read, write, dir });
  return d;
};

test("a case that names a different commit than its record is rejected", t => {
  const d = copy(t, ({ read, write }) => {
    const p = read("provenance.json");
    p.cases[3].sha = "0".repeat(40);
    p.digest = digestOf(p.cases);
    write("provenance.json", p);
  });
  assert.throws(() => load(d), /names a different commit for case h4/);
});

test("a record that covers only some cases is rejected even with a matching digest", t => {
  const d = copy(t, ({ read, write }) => {
    const p = read("provenance.json");
    p.cases = p.cases.slice(0, 23);
    p.digest = digestOf(p.cases);
    write("provenance.json", p);
  });
  assert.throws(() => load(d), /does not cover the task set/);
});

test("an implausible path in the record is rejected", t => {
  const d = copy(t, ({ read, write }) => {
    const p = read("provenance.json");
    p.cases[0].changed[0] = "../../etc/passwd";
    p.digest = digestOf(p.cases);
    write("provenance.json", p);
  });
  assert.throws(() => load(d), /Implausible path/);
});

test("the evidence CLI verifies the record everywhere and fails honestly without history", () => {
  const out = cp.execFileSync(process.execPath, ["tools/dev/eval/verify-tasks.js", "--record"], { cwd: ROOT, encoding: "utf8" });
  assert.match(out, /^record: ok/m);
  const shallow = cp.execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: ROOT, encoding: "utf8" }).trim() === "true";
  const strict = cp.spawnSync(process.execPath, ["tools/dev/eval/verify-tasks.js", "--git"], { cwd: ROOT, encoding: "utf8" });
  if (shallow) {
    assert.equal(strict.status, 2, "a strict check on a shallow checkout is a clear failure, not a silent pass");
    assert.match(strict.stderr, /Cannot verify 24 historical commit/);
  } else {
    assert.equal(strict.status, 0, strict.stderr);
    assert.match(strict.stdout, /^git: ok/m);
  }
});
