// Claude 2 QA lane (issue #65 / PR #104): evidence provenance must cover what it claims to cover, and the resumable job cache must
// never hand a result to the wrong job or to different code. Every assertion here failed against the previous provenance.js/jobstore.js.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const P = require("../tools/qa/lab/provenance"), { JobStore, canon } = require("../tools/qa/lab/jobstore");
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "prov-scope-"));

test("two binary files that differ in invalid-UTF-8 bytes do not hash the same", () => {
  // The old hash decoded every file as UTF-8, so 0xFF 0xFE and 0xFD 0xFC both became U+FFFD U+FFFD: a changed image looked unchanged.
  const d = tmp(); fs.writeFileSync(path.join(d, "portrait.webp"), Buffer.from([0xff, 0xfe, 1]));
  const a = P.hashOf([d]); fs.writeFileSync(path.join(d, "portrait.webp"), Buffer.from([0xfd, 0xfc, 1]));
  assert.notEqual(P.hashOf([d]), a);
});

test("line endings are normalised for text only: a binary file keeps its exact bytes", () => {
  const d = tmp();
  fs.writeFileSync(path.join(d, "a.js"), "a\nb\n"); const t1 = P.hashOf([d]); fs.writeFileSync(path.join(d, "a.js"), "a\r\nb\r\n");
  assert.equal(P.hashOf([d]), t1, "CRLF checkout of a script is the same source");
  const e = tmp();
  fs.writeFileSync(path.join(e, "a.webp"), Buffer.from("a\nb\n")); const b1 = P.hashOf([e]); fs.writeFileSync(path.join(e, "a.webp"), Buffer.from("a\r\nb\r\n"));
  assert.notEqual(P.hashOf([e]), b1, "a different binary is a different file even if the difference is a CR");
});

test("a missing path changes the hash instead of being skipped", () => {
  assert.notEqual(P.hashOf(["no/such/path-for-claude2"]), P.hashOf([]), "an absent scope entry is recorded");
  const d = tmp(); fs.writeFileSync(path.join(d, "x.js"), "1");
  assert.notEqual(P.hashOf([d, path.join(d, "gone.js")]), P.hashOf([d]));
});

test("a symbolic link is recorded, never followed", { skip: process.platform === "win32" }, () => {
  const d = tmp(), outside = tmp(); fs.writeFileSync(path.join(outside, "secret.txt"), "one"); fs.symlinkSync(outside, path.join(d, "link"));
  const h1 = P.hashOf([d]); fs.writeFileSync(path.join(outside, "secret.txt"), "two");
  assert.equal(P.hashOf([d]), h1, "content behind a link is outside the tree and not read");
  fs.rmSync(path.join(d, "link")); assert.notEqual(P.hashOf([d]), h1, "but removing the link is a change");
});

test("the game hash covers shipped art, the manifest of tests, and the lock-relevant package files; the QA hash covers the tests", () => {
  const s = P.scope();
  for (const need of ["src", "index.html", "assets/portraits", "assets/scenes", "tests/harness.js", "package.json"]) assert.ok(s.game.paths.includes(need), "game scope has " + need);
  for (const need of ["tools/qa", "tools/ci", "tools/orchestrator", "tests"]) assert.ok(s.qa.paths.includes(need), "QA scope has " + need);
  assert.ok(!s.game.paths.some(p => /portraits_wip/.test(p)), "unshipped candidates are not part of the game");
  assert.deepEqual(s.game.problems, [], "every game path exists and is a regular file"); assert.deepEqual(s.qa.problems, []);
  assert.ok(s.game.files > 400, "the shipped portrait library is actually read, not an empty directory (" + s.game.files + " files)");
  const tracked = require("node:child_process").execFileSync("git", ["ls-files", "tests/*.test.js"], { cwd: P.ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  assert.ok(s.qa.files >= tracked.length, "all " + tracked.length + " test sources are in the QA hash (" + s.qa.files + " files)");
});

test("an older provenance version is stale even when the hashes still match", () => {
  const pv = P.capture("t"); assert.equal(pv.v, P.TOOL_VERSION); assert.equal(P.staleness(pv).stale, false);
  const old = P.staleness({ ...pv, v: P.TOOL_VERSION - 1 }); assert.equal(old.stale, true); assert.match(old.why, /different scope/);
});

test("capture records the browser-driver versions it can see", () => {
  const pv = P.capture("t"); assert.ok(pv.tools && "playwright" in pv.tools, "tools are part of the evidence");
  for (const v of Object.values(pv.tools)) assert.ok(v === null || /^\d+\.\d+\.\d+/.test(v));
});

test("job cache: a result copied under another job's file name is not returned", () => {
  const s = new JobStore(path.join(tmp(), "jobs"), "S"), a = { k: "a" }, b = { k: "b" };
  s.put(a, { ok: true, res: { findings: [] }, ms: 1, wall: 1 }); fs.copyFileSync(s.file(a), s.file(b));
  assert.equal(s.get(b), null, "the stored job description must equal the requested one");
  assert.ok(s.get(a), "the genuine entry is still served");
});

test("job cache: key order does not matter, content does", () => {
  const s = new JobStore(path.join(tmp(), "jobs"), "S");
  assert.equal(s.key({ a: 1, b: { c: 2, d: 3 } }), s.key({ b: { d: 3, c: 2 }, a: 1 }));
  assert.notEqual(s.key({ a: 1 }), s.key({ a: 2 })); assert.notEqual(s.key([1, 2]), s.key([2, 1]), "array order is meaningful");
  assert.equal(canon({ b: 1, a: [{ z: 1, y: 2 }] }), '{"a":[{"y":2,"z":1}],"b":1}');
  s.put({ a: 1, b: 2 }, { ok: true, res: {}, ms: 1, wall: 1 }); assert.ok(s.get({ b: 2, a: 1 }), "same job, other key order, still a hit");
});

test("job cache: concurrent writers never share a temporary file and leave none behind", async () => {
  const dir = path.join(tmp(), "jobs"), s = new JobStore(dir, "S"), job = { k: "same" };
  await Promise.all(Array.from({ length: 40 }, () => new Promise(r => setImmediate(() => { s.put(job, { ok: true, res: { findings: [] }, ms: 1, wall: 1 }); s.manifest({ n: 1 }); r(); }))));
  assert.deepEqual(fs.readdirSync(dir).filter(f => f.endsWith(".tmp")), [], "no stray temporary files");
  assert.ok(s.get(job)); assert.deepEqual(s.manifest(), { n: 1 });
});

test("job cache: a failed result is never stored, and another stamp or Node never reuses a result", () => {
  const dir = path.join(tmp(), "jobs"), job = { k: 1 }, s = new JobStore(dir, "S");
  s.put(job, { ok: false, error: "x" }); assert.equal(s.get(job), null);
  s.put(job, { ok: true, res: {}, ms: 1, wall: 1 }); assert.ok(s.get(job)); assert.equal(new JobStore(dir, "other").get(job), null);
  assert.ok(new JobStore(path.join(tmp(), "d")).stamp.endsWith("-" + process.version), "the default stamp names the Node that ran the job");
});

test("capture without git never reports a clean checkout", () => {
  const { spawnSync } = require("node:child_process"), path = require("node:path");
  const r = spawnSync(process.execPath, ["-e", `const c=require(${JSON.stringify(path.join(__dirname, "..", "tools", "qa", "lab", "provenance.js"))}).capture("x");process.stdout.write(JSON.stringify({commit:c.commit,dirty:c.dirty,gitUnavailable:c.gitUnavailable}))`], { encoding: "utf8", env: { ...process.env, PATH: "" } });
  assert.equal(r.status, 0, r.stderr);
  const c = JSON.parse(r.stdout);
  assert.equal(c.commit, "unknown");
  assert.ok(c.dirty > 0, "a run with no source control is not a clean checkout");
  assert.equal(c.gitUnavailable, true);
});
