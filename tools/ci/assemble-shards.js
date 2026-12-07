#!/usr/bin/env node
"use strict";
// Fail-closed assembly of the sharded regression suite. The shards run on separate machines; this decides whether, taken together, they ARE the full suite.
//   node tools/ci/assemble-shards.js DIR --of=N [--commit=SHA] [--attempt=A] [--baseline=FILE] [--out=FILE] [--record] [--strict-new]
// Accepted only when ALL hold (every violation is listed; there is no partial acceptance):
//   * exactly N manifests, shard indices 1..N once each, no other file in DIR
//   * every manifest is for the same commit, tree, plan digest, times digest and run attempt, from a clean checkout, and says it ran its own planned files and no others
//   * the union of the shards' files is exactly tests/*.test.js of that checkout: no file missing, none twice
//   * every file ran at least one case, none crashed, no case failed, and no case was skipped or marked todo unless the baseline records it
//   * no case appears twice across shards; the totals in each manifest equal a recount of its cases
//   * no file has fewer cases than the recorded baseline (a vanished test is a missing case); more cases are reported and, with --strict-new, refused until the baseline is re-recorded
// The result carries a digest of the sorted case list so a 2-, 4- and 8-shard run of the same commit can be proven to have run the same cases with the same outcomes.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const sha = t => crypto.createHash("sha256").update(t).digest("hex");
const real = c => c.type !== "suite";

function caseKey(c, occ) { return c.file + "\u0000" + c.name + "\u0000" + occ; }
/** manifests: parsed objects. ctx: {of, commit, tree?, attempt?, plan:{shards:[{index,files}]}, planDigest, timesDigest?, inventory:[test files], baseline?, strictNew?} */
function assemble(manifests, ctx) {
  const bad = [], note = [], of = ctx.of;
  if (!Number.isSafeInteger(of) || of < 1) return { ok: false, problems: ["invalid shard count"], notes: [] };
  const byShard = new Map();
  for (const m of manifests) {
    if (!m || m.schema !== 2 || m.kind !== "shard-manifest") { bad.push("a file is not a schema-2 shard manifest"); continue; }
    if (m.of !== of) bad.push(`shard ${m.shard} was planned for ${m.of} shards, expected ${of}`);
    if (!Number.isInteger(m.shard) || m.shard < 1 || m.shard > of) { bad.push(`shard index ${m.shard} is outside 1..${of}`); continue; }
    if (byShard.has(m.shard)) bad.push(`shard ${m.shard} was delivered twice`); else byShard.set(m.shard, m);
  }
  for (let k = 1; k <= of; k++) if (!byShard.has(k)) bad.push(`shard ${k} of ${of} is missing`);
  const ms = [...byShard.values()];
  const same = (name, get, want) => { for (const m of ms) if (get(m) !== want) bad.push(`shard ${m.shard} ${name} is ${JSON.stringify(get(m))}, expected ${JSON.stringify(want)}`); };
  if (ctx.commit) same("commit", m => m.commit, ctx.commit);
  if (ctx.tree) same("tree", m => m.tree, ctx.tree);
  if (ctx.planDigest) same("plan digest", m => m.planDigest, ctx.planDigest);
  if (ctx.timesDigest) same("times digest", m => m.timesDigest, ctx.timesDigest);
  if (ctx.attempt !== undefined && ctx.attempt !== null) same("run attempt", m => String(m.run && m.run.attempt), String(ctx.attempt));
  for (const m of ms) if (m.dirty) bad.push(`shard ${m.shard} ran from a modified checkout`);
  if (new Set(ms.map(m => m.node)).size > 1) bad.push("shards ran on different Node versions: " + [...new Set(ms.map(m => m.node))].join(", "));
  if (new Set(ms.map(m => m.commit)).size > 1) bad.push("shards are from different commits");
  // files: exactly the plan, exactly the inventory
  const planned = new Map(ctx.plan.shards.map(s => [s.index, s.files])), seenFile = new Map();
  for (const m of ms) {
    const want = planned.get(m.shard) || [], got = (m.files || []).map(f => f.file);
    if (new Set(got).size !== got.length) bad.push(`shard ${m.shard} lists a file twice`);
    for (const f of want) if (!got.includes(f)) bad.push(`shard ${m.shard} did not run its planned file ${f}`);
    for (const f of got) { if (!want.includes(f)) bad.push(`shard ${m.shard} ran ${f}, which is not in its plan`); if (seenFile.has(f)) bad.push(`${f} ran in shard ${seenFile.get(f)} and shard ${m.shard}`); seenFile.set(f, m.shard); }
  }
  for (const f of ctx.inventory) if (!seenFile.has(f)) bad.push(`${f} is in the checkout but ran in no shard`);
  for (const f of seenFile.keys()) if (!ctx.inventory.includes(f)) bad.push(`${f} ran but is not a test file of this checkout`);
  // cases
  const base = (ctx.baseline && ctx.baseline.files) || null, keys = new Map(), lines = [], per = {}; let cases = 0, pass = 0, skipped = 0, todo = 0, fail = 0;
  for (const m of ms) {
    let tp = 0, tf = 0, ts = 0, tt = 0, tc = 0;
    for (const f of m.files || []) {
      const rs = (f.cases || []).filter(real), occ = new Map(); let sk = 0, td = 0;
      if (f.crashed) bad.push(`${f.file} crashed (the file failed to load or exited non-zero)`);
      if (!rs.length && !f.crashed) bad.push(`${f.file} ran no cases`);
      for (const c of rs) {
        if (c.file !== f.file) bad.push(`a case of ${c.file} is recorded under ${f.file}`);
        const n = (occ.get(c.name) || 0) + 1; occ.set(c.name, n); const k = caseKey({ file: f.file, name: c.name }, n);
        if (keys.has(k)) bad.push(`case "${c.name}" of ${f.file} appears in shard ${keys.get(k)} and shard ${m.shard}`); keys.set(k, m.shard);
        if (c.status === "fail") { fail++; tf++; bad.push(`FAILED ${f.file}: ${c.name}`); } else if (c.status === "pass") { pass++; tp++; } else if (c.status === "skipped") { skipped++; ts++; sk++; } else if (c.status === "todo") { todo++; tt++; td++; } else bad.push(`${f.file}: case "${c.name}" has unknown status ${c.status}`);
        cases++; tc++; lines.push(f.file + "\t" + c.name + "\t" + n + "\t" + c.status);
      }
      per[f.file] = { cases: rs.length, skipped: sk, todo: td };
    }
    const t = m.totals || {};
    if (t.cases !== tc || t.pass !== tp || t.fail !== tf || t.skipped !== ts || t.todo !== tt) bad.push(`shard ${m.shard}'s totals (${JSON.stringify({ cases: t.cases, pass: t.pass, fail: t.fail })}) differ from a recount of its cases (${JSON.stringify({ cases: tc, pass: tp, fail: tf })})`);
  }
  if (base) {
    for (const [f, b] of Object.entries(base)) {
      const p = per[f]; if (!p) { if (!ctx.inventory.includes(f)) bad.push(`baseline file ${f} no longer exists: its ${b.cases} cases are gone (re-record the baseline deliberately)`); continue; }
      if (p.cases < b.cases) bad.push(`${f} has ${p.cases} cases, baseline ${b.cases}: ${b.cases - p.cases} case(s) missing`);
      if (p.skipped > (b.skipped || 0)) bad.push(`${f} skips ${p.skipped} case(s), baseline allows ${b.skipped || 0}`);
      if (p.todo > (b.todo || 0)) bad.push(`${f} marks ${p.todo} case(s) todo, baseline allows ${b.todo || 0}`);
      if (p.cases > b.cases) { const msg = `${f} has ${p.cases - b.cases} case(s) more than the baseline`; (ctx.strictNew ? bad : note).push(msg); }
    }
    for (const f of Object.keys(per)) if (!base[f]) (ctx.strictNew ? bad : note).push(`${f} (${per[f].cases} cases) is not in the baseline`);
  } else note.push("no baseline: vanished cases cannot be detected, only missing files, crashes, failures and duplicates");
  for (const [f, p] of Object.entries(per)) if (!base || !base[f]) { if (p.skipped) bad.push(`${f} skips ${p.skipped} case(s) and no baseline allows it`); if (p.todo) bad.push(`${f} marks ${p.todo} case(s) todo and no baseline allows it`); }
  lines.sort();
  return { ok: bad.length === 0, problems: bad, notes: note, totals: { shards: ms.length, files: seenFile.size, cases, pass, fail, skipped, todo }, casesDigest: sha(lines.join("\n")), perFile: per, commit: ms[0] && ms[0].commit, of };
}
function readManifests(dir) {
  const out = [], problems = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name);
    if (e.isSymbolicLink()) { problems.push("symbolic link in the shard directory: " + e.name); continue; }
    if (e.isDirectory()) { walk(p); continue; }
    if (!/^shard-\d+-of-\d+\.json$/.test(e.name)) { problems.push("unexpected file in the shard directory: " + path.relative(dir, p)); continue; }
    if (fs.statSync(p).size > 64 * 1024 * 1024) { problems.push("manifest too large: " + e.name); continue; }
    try { out.push(JSON.parse(fs.readFileSync(p, "utf8"))); } catch (x) { problems.push("unreadable manifest " + e.name); } } };
  walk(dir); return { manifests: out, problems };
}
function main() {
  const a = process.argv.slice(2), dir = a.find(x => !x.startsWith("--")), opt = Object.fromEntries(a.filter(x => x.startsWith("--")).map(x => { const [k, v] = x.slice(2).split("="); return [k, v === undefined ? true : v]; }));
  if (!dir || !opt.of) { console.error("usage: assemble-shards.js DIR --of=N [--commit=SHA] [--attempt=A] [--baseline=FILE] [--out=FILE] [--record] [--strict-new]"); process.exit(2); }
  const S = require("./shard.js"), R = require("./run-shard.js"), cp = require("node:child_process"), ROOT = path.resolve(__dirname, "../..");
  const git = (...x) => cp.execFileSync("git", x, { cwd: ROOT, encoding: "utf8" }).trim(), of = +opt.of, plan = S.plan(of);
  const { manifests, problems } = readManifests(dir), baseFile = opt.baseline || path.join(__dirname, "case-baseline.json");
  const ctx = { of, commit: opt.commit || git("rev-parse", "HEAD"), tree: git("rev-parse", "HEAD^{tree}"), attempt: opt.attempt, plan, planDigest: R.planDigest(plan), timesDigest: crypto.createHash("sha256").update(fs.readFileSync(path.join(__dirname, "test-times.json"), "utf8")).digest("hex"),
    inventory: S.listFiles(), baseline: fs.existsSync(baseFile) ? JSON.parse(fs.readFileSync(baseFile, "utf8")) : null, strictNew: !!opt["strict-new"] };
  const r = assemble(manifests, ctx); r.problems.unshift(...problems); r.ok = r.problems.length === 0;
  if (opt.out) fs.writeFileSync(opt.out, JSON.stringify({ schema: 1, kind: "suite-assembly", ...r }, null, 1));
  if (opt.record && r.ok) { fs.writeFileSync(baseFile, JSON.stringify({ schema: 1, recordedAt: new Date().toISOString().slice(0, 10), commit: r.commit, files: r.perFile }, null, 1) + "\n"); console.log("recorded case baseline: " + path.relative(ROOT, baseFile)); }
  console.log(`${r.ok ? "ASSEMBLED" : "REFUSED"}: ${r.totals ? `${r.totals.shards}/${of} shards, ${r.totals.files} files, ${r.totals.cases} cases (${r.totals.pass} pass, ${r.totals.fail} fail, ${r.totals.skipped} skipped, ${r.totals.todo} todo)` : ""}  digest ${r.casesDigest ? r.casesDigest.slice(0, 16) : "-"}`);
  for (const p of r.problems) console.log("  x " + p); for (const n of r.notes) console.log("  - " + n);
  process.exit(r.ok ? 0 : 1);
}
if (require.main === module) main();
module.exports = { assemble, readManifests };
