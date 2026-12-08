"use strict";
// Fail-closed assembly (tools/ci/assemble-shards.js, tools/ci/run-shard.js): the shards together must BE the full suite, or nothing is accepted.
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const A = require("../tools/ci/assemble-shards"), S = require("../tools/ci/shard"), R = require("../tools/ci/run-shard");
const clone = x => JSON.parse(JSON.stringify(x));

/** a synthetic suite: 10 files, file i has i%4+2 cases; planned for n shards with the real packer */
function suite(n) {
  const files = Array.from({ length: 10 }, (_, i) => `f${i}.test.js`), cost = Object.fromEntries(files.map((f, i) => [f, 1 + i * 3 % 7]));
  const shards = S.pack(files, cost, n, 1).map((s, i) => ({ index: i + 1, files: s.files })).sort((a, b) => a.index - b.index), plan = { shards };
  const mk = (s) => { const fl = s.files.map(f => { const k = 2 + files.indexOf(f) % 4; return { file: f, crashed: false, wallMs: 5, sumMs: 5, cases: Array.from({ length: k }, (_, j) => ({ file: f, name: `case ${j}`, nesting: 0, type: "test", status: "pass", ms: 1 })) }; });
    const cs = fl.flatMap(f => f.cases); return { schema: 2, kind: "shard-manifest", commit: "c".repeat(40), tree: "t".repeat(40), dirty: false, node: "v22.0.0", of: n, shard: s.index, par: 3, planDigest: R.planDigest(plan), timesDigest: "x", run: { id: "1", attempt: "1" }, started: "", wallMs: 1, files: fl,
      totals: { files: fl.length, cases: cs.length, pass: cs.length, fail: 0, skipped: 0, todo: 0, crashedFiles: 0 } }; };
  const ctx = { of: n, commit: "c".repeat(40), tree: "t".repeat(40), attempt: "1", plan, planDigest: R.planDigest(plan), timesDigest: "x", inventory: files };
  return { manifests: shards.map(mk), ctx, files };
}
const refused = (r, re) => { assert.equal(r.ok, false); assert.match(r.problems.join("\n"), re); };

test("a complete, exact set of shards is assembled for 1, 2, 4 and 8 shards and reports the same cases", () => {
  const digests = new Set(), totals = new Set();
  for (const n of [1, 2, 4, 8]) { const { manifests, ctx } = suite(n), r = A.assemble(manifests, ctx); assert.equal(r.ok, true, r.problems.join("; ")); digests.add(r.casesDigest); totals.add(JSON.stringify(r.totals, (k, v) => k === "shards" ? undefined : v)); }
  assert.equal(digests.size, 1, "the shard count must not change which cases ran"); assert.equal(totals.size, 1);
});

test("a missing, duplicated or foreign shard is refused", () => {
  const { manifests, ctx } = suite(4);
  refused(A.assemble(manifests.slice(1), ctx), /shard 1 of 4 is missing/);
  refused(A.assemble([...manifests, clone(manifests[0])], ctx), /delivered twice/);
  const wrong = clone(manifests); wrong[2].of = 8; refused(A.assemble(wrong, ctx), /planned for 8/);
  const idx = clone(manifests); idx[0].shard = 9; refused(A.assemble(idx, ctx), /outside 1\.\.4/);
  refused(A.assemble([...manifests, { schema: 1 }], ctx), /not a schema-2/);
});

test("a shard from another commit, tree, plan, times file, attempt or a dirty checkout is refused", () => {
  const base = suite(4);
  for (const [k, v, re] of [["commit", "d".repeat(40), /commit/], ["tree", "u".repeat(40), /tree/], ["planDigest", "bad", /plan digest/], ["timesDigest", "y", /times digest/], ["dirty", true, /modified checkout/], ["node", "v20.0.0", /different Node/]]) {
    const m = clone(base.manifests); m[1][k] = v; refused(A.assemble(m, base.ctx), re);
  }
  const m = clone(base.manifests); m[0].run.attempt = "2"; refused(A.assemble(m, base.ctx), /run attempt/);
});

test("a planned file that did not run, an unplanned file, a file in two shards and a file nobody ran are all refused", () => {
  const { manifests, ctx } = suite(4);
  const lost = clone(manifests); const dropped = lost[0].files.pop().file; refused(A.assemble(lost, ctx), new RegExp(`did not run its planned file ${dropped.replace(".", "\\.")}`));
  const extra = clone(manifests); extra[0].files.push(clone(extra[1].files[0])); refused(A.assemble(extra, ctx), /not in its plan|ran in shard/);
  const twice = clone(manifests); twice[0].files.push(clone(twice[0].files[0])); refused(A.assemble(twice, ctx), /lists a file twice/);
  const inv = { ...ctx, inventory: [...ctx.inventory, "new.test.js"] }; refused(A.assemble(manifests, inv), /new\.test\.js is in the checkout but ran in no shard/);
  const ghost = { ...ctx, inventory: ctx.inventory.slice(1) }; refused(A.assemble(manifests, ghost), /not a test file of this checkout/);
});

test("a crashed file, a file with no cases, a failed case and an unknown status are refused", () => {
  const { manifests, ctx } = suite(2);
  const c = clone(manifests); c[0].files[0].crashed = true; refused(A.assemble(c, ctx), /crashed/);
  const z = clone(manifests); z[0].files[0].cases = []; z[0].totals.cases = z[0].files.flatMap(f => f.cases).length; z[0].totals.pass = z[0].totals.cases; refused(A.assemble(z, ctx), /ran no cases/);
  const f = clone(manifests); f[1].files[0].cases[0].status = "fail"; refused(A.assemble(f, ctx), /FAILED/);
  const u = clone(manifests); u[1].files[0].cases[0].status = "weird"; refused(A.assemble(u, ctx), /unknown status/);
});

test("a skipped or todo case is refused unless the baseline records it; totals must match a recount", () => {
  const { manifests, ctx } = suite(2);
  const s = clone(manifests); s[0].files[0].cases[0].status = "skipped"; s[0].totals.pass--; s[0].totals.skipped++;
  refused(A.assemble(s, ctx), /skips 1 case/);
  const base = { files: Object.fromEntries(manifests.flatMap(m => m.files).map(f => [f.file, { cases: f.cases.length, skipped: 0, todo: 0 }])) };
  const f0 = s[0].files[0].file; base.files[f0].skipped = 1; assert.equal(A.assemble(s, { ...ctx, baseline: base }).ok, true);
  const lie = clone(manifests); lie[0].totals.cases += 1; refused(A.assemble(lie, ctx), /differ from a recount/);
});

test("duplicate cases across shards are refused (a case run twice is as wrong as one never run)", () => {
  const { manifests, ctx } = suite(2), m = clone(manifests);
  // the same file, same case, claimed by both shards: caught by the file check AND by the case check
  m[1].files.push(clone(m[0].files[0])); const r = A.assemble(m, ctx); refused(r, /appears in shard/);
  // duplicate case NAMES inside one file are legitimate (counted by occurrence) and must not be refused
  const d = clone(manifests); d[0].files[0].cases.push({ ...d[0].files[0].cases[0] }); d[0].totals.cases++; d[0].totals.pass++; assert.equal(A.assemble(d, ctx).ok, true);
});

test("baseline: a vanished case is a missing case; new cases are reported, or refused with --strict-new; a deleted file must be re-recorded", () => {
  const { manifests, ctx } = suite(4), per = A.assemble(manifests, ctx).perFile, base = { files: clone(per) };
  assert.equal(A.assemble(manifests, { ...ctx, baseline: base }).ok, true);
  base.files["f0.test.js"].cases += 2; refused(A.assemble(manifests, { ...ctx, baseline: base }), /f0\.test\.js has \d+ cases, baseline \d+: 2 case\(s\) missing/);
  const more = { files: clone(per) }; more.files["f1.test.js"].cases -= 1; const ok = A.assemble(manifests, { ...ctx, baseline: more }); assert.equal(ok.ok, true); assert.match(ok.notes.join(), /1 case\(s\) more/);
  refused(A.assemble(manifests, { ...ctx, baseline: more, strictNew: true }), /more than the baseline/);
  const gone = { files: { ...clone(per), "deleted.test.js": { cases: 3 } } }; refused(A.assemble(manifests, { ...ctx, baseline: gone }), /deleted\.test\.js no longer exists/);
});

test("the digest changes when any case, status or file changes (identical coverage is provable, not assumed)", () => {
  const { manifests, ctx } = suite(2), d0 = A.assemble(manifests, ctx).casesDigest;
  const r = clone(manifests); r[0].files[0].cases[0].name = "renamed"; assert.notEqual(A.assemble(r, ctx).casesDigest, d0);
  const x = clone(manifests); x[0].files[0].cases[1].status = "todo"; assert.notEqual(A.assemble(x, { ...ctx, baseline: { files: {} }, strictNew: false }).casesDigest, d0);
});

test("readManifests refuses stray files, links and unreadable manifests", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "asm-")); fs.writeFileSync(path.join(d, "shard-1-of-2.json"), "{}"); fs.writeFileSync(path.join(d, "notes.txt"), "x"); fs.writeFileSync(path.join(d, "shard-2-of-2.json"), "nope");
  try { fs.symlinkSync(path.join(d, "notes.txt"), path.join(d, "shard-3-of-2.json")); } catch (e) { /* no symlinks on this platform */ }
  const r = A.readManifests(d); assert.equal(r.manifests.length, 1); assert.match(r.problems.join("\n"), /unexpected file.*notes\.txt/); assert.match(r.problems.join("\n"), /unreadable manifest shard-2-of-2/);
  fs.rmSync(d, { recursive: true, force: true });
});

test("run-shard writes a manifest of what really ran and exits non-zero when a case fails", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "rs-")), out = path.join(d, "m.json");
  const ok = cp.spawnSync(process.execPath, ["tools/ci/run-shard.js", "--shard=1", "--of=1", "--files=integration-shards.test.js,ci-shard.test.js", "--out=" + out], { cwd: path.join(__dirname, ".."), encoding: "utf8", env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("NODE_TEST"))) });
  assert.equal(ok.status, 0, ok.stdout + ok.stderr); const m = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.equal(m.schema, 2); assert.equal(m.totals.cases, 8); assert.equal(m.totals.fail, 0); assert.deepEqual(m.files.map(f => f.file).sort(), ["ci-shard.test.js", "integration-shards.test.js"]); assert.match(m.commit, /^[0-9a-f]{40}$/); assert.match(m.planDigest, /^[0-9a-f]{64}$/);
  fs.rmSync(d, { recursive: true, force: true });
});

test("run-shard marks a file that cannot load as crashed and a failing case as failed (exit 1), and the manifest is still written", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "rs2-")), td = path.join(d, "t"), out = path.join(d, "m.json"); fs.mkdirSync(td);
  fs.writeFileSync(path.join(td, "a-crash.test.js"), 'throw new Error("boom")'); fs.writeFileSync(path.join(td, "b-fail.test.js"), 'require("node:test").test("f",()=>{throw Error("x")})'); fs.writeFileSync(path.join(td, "c-ok.test.js"), 'require("node:test").test("g",()=>{})');
  const r = cp.spawnSync(process.execPath, ["tools/ci/run-shard.js", "--shard=1", "--of=1", "--dir=" + td, "--files=a-crash.test.js,b-fail.test.js,c-ok.test.js", "--out=" + out], { cwd: path.join(__dirname, ".."), encoding: "utf8", env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("NODE_TEST"))) });
  assert.equal(r.status, 1); const m = JSON.parse(fs.readFileSync(out, "utf8")), by = Object.fromEntries(m.files.map(f => [f.file, f]));
  assert.equal(by["a-crash.test.js"].crashed, true); assert.equal(by["b-fail.test.js"].cases[0].status, "fail"); assert.equal(by["c-ok.test.js"].cases[0].status, "pass"); assert.equal(m.totals.crashedFiles, 1); assert.equal(m.totals.fail, 1);
  fs.rmSync(d, { recursive: true, force: true });
});
