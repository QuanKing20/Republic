"use strict";
// Portrait library quality: asset integrity, preserved identities/files, 36 reviewed additions,
// observed #420 gap coverage, and saved character/recorded identity stability.
const { test } = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), vm = require("node:vm");
const ROOT = path.resolve(__dirname, ".."), DIR = path.join(ROOT, "assets/portraits"), EVID = path.join(ROOT, "docs/portrait-quality-1220");
const catalogSource = fs.readFileSync(path.join(DIR, "index.js"), "utf8");
const catalog = JSON.parse(catalogSource.match(/\[.*\]/s)[0]);
const before = JSON.parse(fs.readFileSync(path.join(EVID, "catalog-before.json"), "utf8"));
const additionsMeta = JSON.parse(fs.readFileSync(path.join(EVID, "new-identities.json"), "utf8"));
const demand = JSON.parse(fs.readFileSync(path.join(EVID, "demand-observed.json"), "utf8"));
const baselineHashes = new Map(fs.readFileSync(path.join(EVID, "existing-assets.sha256"), "utf8").trim().split(/\r?\n/).map(line => { const [h, f] = line.split(/\s+/); return [f, h]; }));
const STAGES = ["a", "b", "c", "d", "e"];
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
function webpSize(buf) {
  if (buf.length < 30 || buf.slice(0, 4).toString() !== "RIFF" || buf.slice(8, 12).toString() !== "WEBP") return null;
  const tag = buf.slice(12, 16).toString();
  if (tag === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (tag === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (tag === "VP8L") { const b = buf.readUIntLE(21, 4); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
  return null;
}
function pfaceContext() {
  const ctx = vm.createContext({ G: { pf: {} }, lookOf: m => m.app, ageFor: m => m.agx });
  vm.runInContext(catalogSource + "\n" + fs.readFileSync(path.join(ROOT, "src/pface.js"), "utf8"), ctx);
  return s => vm.runInContext(s, ctx);
}
function matchingSize(gaps, pool) {
  const compatible = (e, g) => e.g === g.g && e.sk.some(x => Math.abs(x - g.sk) <= 1);
  const adj = gaps.map(g => pool.map((e, j) => compatible(e, g) ? j : -1).filter(j => j >= 0));
  const owner = new Array(pool.length).fill(-1);
  function dfs(i, seen) {
    for (const j of adj[i]) {
      if (seen[j]) continue; seen[j] = true;
      if (owner[j] === -1 || dfs(owner[j], seen)) { owner[j] = i; return true; }
    }
    return false;
  }
  let n = 0;
  for (let i = 0; i < gaps.length; i++) if (dfs(i, new Array(pool.length).fill(false))) n++;
  return n;
}

test("the original 100 catalog identities and every existing asset are preserved unchanged", () => {
  assert.equal(before.length, 100);
  assert.deepEqual(catalog.slice(0, before.length), before, "baseline catalog entries must not be reordered or edited");
  assert.equal(baselineHashes.size, 500, "baseline fixture must contain the 500 existing webp files");
  for (const [f, h] of baselineHashes) {
    const p = path.join(DIR, f);
    assert.ok(fs.existsSync(p), `existing asset missing: ${f}`);
    assert.equal(sha(fs.readFileSync(p)), h, `existing asset changed: ${f}`);
  }
});

test("the catalog adds at least 36 reviewed identities with five valid 640x800 stages and no duplicate payloads", () => {
  const additions = catalog.slice(before.length);
  assert.ok(additions.length >= 36, "at least 36 new identities are required");
  assert.equal(new Set(catalog.map(e => e.i)).size, catalog.length, "catalog ids must be unique");
  assert.equal(additionsMeta.count, additions.length, "new-identities.json must document every addition");
  assert.deepEqual(additionsMeta.identities.map(x => x.id).sort(), additions.map(e => e.i).sort());
  const actual = fs.readdirSync(DIR).filter(f => /\.webp$/i.test(f));
  const referenced = new Set(), seen = new Map();
  let totalBytes = 0;
  for (const e of catalog) {
    assert.match(e.i, /^[A-Za-z0-9_-]+$/);
    assert.ok([0, 1, 2].includes(e.g), `bad presentation ${e.i}`);
    assert.ok(Array.isArray(e.sk) && e.sk.length && e.sk.every(x => Number.isInteger(x) && x >= 0 && x <= 7), `bad skin ${e.i}`);
    assert.ok(Number.isInteger(e.hc) && e.hc >= 0 && e.hc <= 4, `bad hair ${e.i}`);
    assert.ok(e.fh === 0 || e.fh === 1, `bad facial hair ${e.i}`);
    assert.ok(e.gl === 0 || e.gl === 1, `bad glasses ${e.i}`);
    assert.ok(Array.isArray(e.b) && e.b.length && e.b.every(x => Number.isInteger(x) && x >= 0 && x <= 4), `bad bands ${e.i}`);
    for (const k of e.b) {
      const f = `${e.i}${STAGES[k]}.webp`, p = path.join(DIR, f);
      assert.ok(fs.existsSync(p), `missing portrait asset ${f}`);
      const buf = fs.readFileSync(p), sz = webpSize(buf);
      assert.ok(sz && buf.length > 4000, `invalid webp ${f}`);
      const h = sha(buf);
      assert.ok(!seen.has(h), `duplicate payload: ${f} duplicates ${seen.get(h)}`);
      seen.set(h, f); referenced.add(f); totalBytes += buf.length;
    }
  }
  for (const e of additions) {
    assert.ok([0, 2].includes(e.g), `new identity must be presentation 0 or 2: ${e.i}`);
    assert.deepEqual(e.b, [0, 1, 2, 3, 4], `new identity needs all five stages: ${e.i}`);
    assert.equal(e.n, 5, `new identity n must be 5: ${e.i}`);
    for (const st of STAGES) {
      const buf = fs.readFileSync(path.join(DIR, `${e.i}${st}.webp`)), sz = webpSize(buf);
      assert.deepEqual(sz, { w: 640, h: 800 }, `new identity asset must be 640x800: ${e.i}${st}`);
    }
  }
  assert.deepEqual(actual.filter(f => !referenced.has(f)), [], "orphan webp files must not remain");
  assert.equal(referenced.size, actual.length);
  assert.equal(seen.size, actual.length);
  const audit = JSON.parse(fs.readFileSync(path.join(EVID, "audit.json"), "utf8"));
  assert.equal(audit.catalog.identities, catalog.length);
  assert.equal(audit.catalog.files, actual.length);
  assert.equal(audit.catalog.bytes, totalBytes);
  assert.equal(audit.catalog.uniquePayloads, actual.length);
  assert.equal(audit.decode.ok, actual.length);
  assert.deepEqual(audit.issues, []);
});

test("reviewed additions cover both presentations, every skin tone, and all 104 observed Texas gaps", () => {
  const additions = catalog.slice(before.length);
  const byG = additions.reduce((a, e) => { a[e.g] = (a[e.g] || 0) + 1; return a; }, {});
  assert.ok(byG[0] >= 22, `expected at least 22 women additions, got ${byG[0]}`);
  assert.ok(byG[2] >= 12, `expected at least 12 men additions, got ${byG[2]}`);
  const tones = new Set(additions.flatMap(e => e.sk));
  for (let sk = 0; sk <= 7; sk++) assert.ok(tones.has(sk), `skin tone ${sk} missing from additions`);
  assert.ok(additions.filter(e => e.gl === 1).length >= 12, "glasses diversity");
  assert.ok(additions.filter(e => e.fh === 1).length >= 5, "facial-hair diversity");
  assert.equal(demand.rows.length, 4);
  let totalGaps = 0;
  for (const r of demand.rows) {
    const gaps = r.visibleGapDemand;
    totalGaps += gaps.length;
    assert.equal(gaps.length, 26);
    assert.equal(matchingSize(gaps, additions), gaps.length, `${r.st} ${r.pt} ${r.sd}: new additions must match every gap with a distinct compatible identity`);
  }
  assert.equal(totalGaps, 104);
  const capacity = JSON.parse(fs.readFileSync(path.join(EVID, "capacity.json"), "utf8"));
  assert.equal(capacity.additions, additions.length);
  assert.equal(capacity.rowsMatchAllGapsWithNewAdditions, true);
  assert.equal(capacity.beforeGaps, 104);
  assert.equal(capacity.afterGaps, 0);
});

test("saved player looks and recorded NPC identities resolve to the same file after the catalog grows", () => {
  const run = pfaceContext();
  // Every baseline identity remains indexed and a recorded assignment is never displaced by a new identity.
  for (const e of before) {
    run(`G.pf[9]=${JSON.stringify(e.i)}`);
    assert.equal(run(`pfFile({id:9,app:{g:0,sk:0},agx:42})`), e.i + "b", `recorded identity changed for ${e.i}`);
    assert.equal(run(`pfFile({id:9,app:{g:0,sk:0},agx:85})`), e.i + "e", `recorded stage changed for ${e.i}`);
  }
  // A saved player look keeps its pid even when a new catalog identity might score better.
  assert.equal(run(`pfFile({P:1,app:{pid:"unique05",g:0,sk:[2,3]},agx:72})`), "unique05d");
  assert.equal(run(`pfFile({P:1,app:{pid:"cast109",g:0,sk:[4,5]},agx:57})`), "cast109c");
  assert.equal(run(`pfPick({P:1,app:{pid:"cast025",g:0,sk:[0,1]},agx:28}).i`), "cast025");
  // Unassigned people still get a compatible new identity when it fits their look.
  const picked = run(`pfPick({id:77,app:{g:2,sk:7,hairC:0,facial:0,glasses:0},agx:57})`);
  assert.equal(picked.g, 2);
  assert.ok(picked.sk.some(x => Math.abs(x - 7) <= 1));
  assert.ok(catalog.some(e => e.i === picked.i));
});
