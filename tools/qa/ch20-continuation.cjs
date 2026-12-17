"use strict";
// CH20 continuation and detached provenance fixture. QA only; writes disposable fixtures.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { hash, candidate, writeJson } = require("./ch20-lib.cjs");
const candidateMod = candidate();
const { rules } = candidateMod.rules, { create } = candidateMod.adapter, { metadata, resolve } = candidateMod.contract;
const load = require("../../tests/harness").load;
const [mode, dir, ...rest] = process.argv.slice(2);
const receiptFile = mode === "make" ? undefined : rest[0], out = mode === "make" ? rest[0] : rest[1];
if (!mode || !dir || !out) throw Error("usage: node ch20-continuation.cjs make DIR OUT | resume DIR MAKE_JSON OUT | tamper DIR MAKE_JSON OUT");
const seed = 91733, RULES = ["native", "portable", "schedule", "weighted"], Q = 14;
function game(rule) {
  const g = create(rule, seed, load);
  g.run("newGame(__qaData)", { st: "OH", pt: "D", sd: seed, start: "office", nm: "Lab" });
  g.run("render=()=>{}");
  return g;
}
function next(g) {
  const trace = [];
  for (let i = 0; i < 3; i++) {
    g.run("tick(1)");
    const t = g.run("saveText()");
    trace.push({ q: g.run("G.n.q"), hash: hash(t), main: g.run("R"), story: g.run("G.sx.r"), length: t.length });
  }
  return trace;
}
function attempt(fn) { try { return { ok: true, value: fn() }; } catch (e) { return { ok: false, error: e.name, message: String(e.message || e).replace(/\s+/g, " ").slice(0, 300) }; } }
if (mode === "make") {
  fs.mkdirSync(dir);
  const rows = [];
  for (const rule of RULES) {
    const g = game(rule);
    g.run("for(let n=0;n<14;n++)tick(1)");
    assert.equal(g.run("G.n.q"), Q);
    const bytes = g.run("saveText()"), meta = metadata(rule, seed, bytes);
    fs.writeFileSync(path.join(dir, rule + ".json"), bytes, { flag: "wx" });
    fs.writeFileSync(path.join(dir, rule + ".meta"), meta, { flag: "wx" });
    const direct = next(g);
    assert.equal(fs.readFileSync(path.join(dir, rule + ".json"), "utf8"), bytes);
    rows.push({ rule, saveHash: hash(bytes), saveLength: bytes.length, receipt: hash(meta), meta: JSON.parse(meta), direct });
  }
  writeJson(out, { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch, seed, q: Q, rows });
} else if (mode === "resume") {
  const source = JSON.parse(fs.readFileSync(receiptFile, "utf8"));
  const rows = source.rows.map(row => {
    const file = path.join(dir, row.rule + ".json"), metaFile = path.join(dir, row.rule + ".meta");
    const bytes = fs.readFileSync(file, "utf8"), meta = fs.readFileSync(metaFile, "utf8");
    const originalHash = hash(bytes), beforeHash = hash(bytes);
    assert.equal(originalHash, row.saveHash, "fixture bytes changed before resume");
    const resolved = attempt(() => resolve(bytes, meta, row.receipt));
    if (!resolved.ok) {
      assert.equal(hash(fs.readFileSync(file)), row.saveHash);
      return { rule: row.rule, sourceNode: source.node, receiverNode: process.version, refused: true, error: resolved.error, message: resolved.message, saveHash: row.saveHash };
    }
    const spec = resolved.value;
    const g = create(spec.rule, spec.seed, load);
    g.run("render=()=>{}");
    assert(g.run("loadText(__qaData)", bytes));
    assert.equal(g.run("saveText()"), bytes);
    g.run("sv(1,1)");
    assert(g.run("slotRaw(1)!==saveText()"));
    assert(g.run("loadText(slotText(1))"));
    assert.equal(g.run("saveText()"), bytes);
    const continued = next(g);
    assert.equal(hash(fs.readFileSync(file)), beforeHash);
    return { rule: row.rule, sourceNode: source.node, receiverNode: process.version, refused: false, packed: true, bytesExact: true, matchesDirect: JSON.stringify(continued) === JSON.stringify(row.direct), continued, direct: row.direct, saveHash: row.saveHash };
  });
  writeJson(out, { node: process.version, from: source.node, rows });
} else if (mode === "tamper") {
  const source = JSON.parse(fs.readFileSync(receiptFile, "utf8"));
  const row = source.rows.find(r => r.rule === "portable");
  const file = path.join(dir, "portable.json"), metaFile = path.join(dir, "portable.meta");
  const bytes = fs.readFileSync(file, "utf8"), meta = fs.readFileSync(metaFile, "utf8"), trusted = row.receipt;
  const hashBefore = hash(bytes), metaHashBefore = hash(meta);
  const parsed = JSON.parse(meta);
  const variants = {
    valid: attempt(() => resolve(bytes, meta, trusted)),
    bytesTampered: attempt(() => resolve(bytes + " ", meta, trusted)),
    sidecarTamperedOldReceipt: attempt(() => resolve(bytes, meta.replace("portable", "unknown"), trusted)),
    futureVersionOldReceipt: attempt(() => resolve(bytes, meta.replace("/1", "/2"), trusted)),
    missingReceipt: attempt(() => resolve(bytes, meta)),
    missingSidecar: attempt(() => resolve(bytes, null, trusted)),
    invalidJsonSidecar: attempt(() => resolve(bytes, "{bad", hash("{bad}"))),
    unknownRuleNewReceipt: (() => { const s = meta.replace("\"id\":\"portable/1\"", "\"id\":\"unknown/1\""); return attempt(() => resolve(bytes, s, hash(s))); })(),
    futureVersionNewReceipt: (() => { const s = meta.replace("\"id\":\"portable/1\"", "\"id\":\"portable/2\""); return attempt(() => resolve(bytes, s, hash(s))); })(),
    wrongSeedTrustedReceipt: (() => { const s = meta.replace("\"seed\":91733", "\"seed\":42"); return attempt(() => resolve(bytes, s, trusted)); })(),
    forgedSelfConsistentPair: (() => { const s = meta.replace("\"seed\":91733", "\"seed\":42"); return attempt(() => resolve(bytes, s, hash(s))); })(),
    changedReceipt: attempt(() => resolve(bytes, meta, hash("different")))
  };
  const metaCases = {
    validPortable: attempt(() => metadata("portable", 91733, bytes)),
    validSchedule: attempt(() => metadata("schedule", 91733, bytes)),
    validNative: attempt(() => metadata("native", 91733, bytes)),
    validWeighted: attempt(() => metadata("weighted", 91733, bytes)),
    zeroSeed: attempt(() => metadata("portable", 0, bytes)),
    negativeSeed: attempt(() => metadata("portable", -1, bytes)),
    floatSeed: attempt(() => metadata("portable", 1.5, bytes)),
    stringSeed: attempt(() => metadata("portable", "91733", bytes)),
    unknownRule: attempt(() => metadata("unknown", 91733, bytes)),
    nullBytes: attempt(() => metadata("portable", 91733, null))
  };
  const before = fs.readFileSync(file, "utf8"), beforeMeta = fs.readFileSync(metaFile, "utf8");
  assert.equal(hashBefore, row.saveHash);
  assert.equal(hash(meta), metaHashBefore);
  writeJson(out, {
    node: process.version, from: source.node, portable: { saveHash: row.saveHash, receipt: trusted, meta: parsed, receiptMatches: hash(meta) === trusted, implementationMatchesSource: parsed.implementation === hash(JSON.stringify(["rules.cjs", "adapter.cjs", "contract.cjs"].map(f => fs.readFileSync(path.join(__dirname, "ch14", f), "utf8").replaceAll("\r\n", "\n")))) },
    variants, metaCases, immutable: before === fs.readFileSync(file, "utf8") && beforeMeta === fs.readFileSync(metaFile, "utf8"), runtimeFields: { portable: parsed.runtime, native: source.rows.find(r => r.rule === "native").meta.runtime, weighted: source.rows.find(r => r.rule === "weighted").meta.runtime, schedule: source.rows.find(r => r.rule === "schedule").meta.runtime }
  });
} else throw Error("mode must be make|resume|tamper");
console.error("continuation", mode, process.version, out);
