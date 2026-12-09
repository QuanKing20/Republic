"use strict";
// Quality-diversity archive for Art Director candidates, after MAP-Elites (Mouret & Clune): keep the best
// candidate per niche instead of one global winner, and leave the empty niches visible as work to do.
//
// The descriptor is *measured composition*, not colour: how many columns the layout reads in, how dense the
// blocks are per viewport, how many screens deep it runs, and how it opens (a masthead, a memorandum, a state
// brief, or a named person's desk). A recolour of an existing design therefore lands in the same cell and is
// reported as a recolour; a design that genuinely restructures the page lands somewhere new.
//
// Fitness is also honest: `support` counts owner evidence that names the bytes (a shortlist, a "good" component
// mark, a finalist win) and `penalty` counts rejections, "poor" marks and finalist losses. A shortlist is one
// point — kept is not approved — and no image measurement is ever treated as beauty.
//
//   node tools/qa/art-director/archive.js --bench
const fs = require("fs"), path = require("path");
const F = require("./feedback");

const ROOT = path.join(__dirname, "..", "..", "..");
const PACKS = path.join(ROOT, "qa-report", "art-director", "packs");

const COLUMNS = ["1", "2", "3", "4+"];
const DENSITY = ["sparse", "even", "dense"];
const FOLD = ["two", "four", "six+"];
const OPENING = ["masthead", "memo", "brief", "name"];

/** Measured composition of one rendered design. Buckets, because a niche is a kind of layout, not a pixel count. */
function describe(structure) {
  // An unmeasured design has no niche. Defaulting a missing structure to "one column, one screen" would file it as a
  // valid composition the owner never saw, so the archive refuses to describe it at all.
  if (!structure || !Number.isFinite(Number(structure.height)) || !Number.isFinite(Number(structure.blocks)) || !Number.isFinite(Number(structure.columns))) return null;
  const columns = Math.max(1, Number(structure.columns) || 1);
  const height = Math.max(1, Number(structure.height) || 900);
  const blocks = Math.max(0, Number(structure.blocks) || 0);
  const first = String(structure.firstHeading || "");
  const dedicated = blocks / Math.max(1, height / 900);
  const opening = /^memorandum/i.test(first) ? "memo" : /^state of/i.test(first) ? "brief"
    : (/^[A-Z][a-z]+ [A-Z][a-z]+$/.test(first) ? "name" : "masthead");
  return {
    columns: columns >= 4 ? "4+" : String(columns),
    density: dedicated < 3 ? "sparse" : dedicated < 6 ? "even" : "dense",
    fold: height <= 1800 ? "two" : height <= 3600 ? "four" : "six+",
    opening,
    measures: { columns, blocks, nodes: Number(structure.nodes) || 0, height, heads: (structure.heads || []).length, perViewport: round(dedicated) },
  };
}
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
// A niche is a composition of a particular workspace: Executive and Courts with the same shape are not comparable
// candidates, so the screen is part of the cell rather than something the archive averages across.
const cell = (d, screen = null) => [screen || "", d.columns, d.density, d.fold, d.opening].join("|");

/** How different two compositions are, 0..1, on structure only. Colour can never move this number. */
function layoutDistance(a, b) {
  const x = a.measures || a, y = b.measures || b;
  const pairs = [["columns", 8], ["blocks", 40], ["nodes", 700], ["height", 5200], ["perViewport", 12]];
  let sum = 0;
  for (const [k, scale] of pairs) sum += Math.min(1, Math.abs((Number(x[k]) || 0) - (Number(y[k]) || 0)) / scale) ** 2;
  return Math.sqrt(sum / pairs.length);
}

const shasOf = e => Array.isArray(e.sha256) ? e.sha256.filter(Boolean)
  : e.sha256 && typeof e.sha256 === "object" ? Object.values(e.sha256).filter(Boolean)
  : e.sha256 ? [e.sha256] : [];

/** Index the owner's answer kinds by the bytes they name, so a candidate is scored only by evidence about it. */
function indexMemory(mem = {}) {
  const empty = () => new Map();
  const idx = { good: empty(), poor: empty(), wins: empty(), losses: empty(), rejected: new Set(), favorite: new Set() };
  const bump = (map, value) => { for (const s of shasOf({ sha256: value })) map.set(s, (map.get(s) || 0) + 1); };
  const mark = (set, value) => { for (const s of shasOf({ sha256: value })) set.add(s); };
  for (const f of mem.favorites || []) mark(idx.favorite, f.sha256);
  for (const r of mem.rejected || []) mark(idx.rejected, r.sha256);
  for (const p of mem.preferences || []) {
    // `winner` names the side; p.a/p.b are digests, not a judgement. A missing winner is a legacy pair and is credited
    // to `a` only because that is the order the old importer wrote.
    if (p.winner === "b") { bump(idx.wins, p.b); bump(idx.losses, p.a); }
    else { bump(idx.wins, p.a); bump(idx.losses, p.b); }
  }
  for (const e of mem.componentMarks || []) if (e.sha256 && (e.mark === "good" || e.mark === "poor")) bump(e.mark === "poor" ? idx.poor : idx.good, e.sha256);
  return idx;
}

/** Owner support and penalty for one candidate. Nothing here is a beauty score; it is a count of statements. */
function score(entry, idx) {
  let support = 0, penalty = 0, rejected = false;
  for (const sha of shasOf(entry)) {
    support += idx.favorite.has(sha) ? 1 : 0;
    support += 1 * (idx.good.get(sha) || 0);
    support += 2 * (idx.wins.get(sha) || 0);
    if (idx.rejected.has(sha)) { rejected = true; penalty += 3; }
    penalty += 1 * (idx.poor.get(sha) || 0);
    penalty += 2 * (idx.losses.get(sha) || 0);
  }
  return { support, penalty, rejected };
}

// A rejected design is never an elite, however much component support it gathered elsewhere. Only then does
// support outrank penalty; an exhausted niche says so instead of promoting something the owner refused.
const better = (a, b) => {
  if (a.rejected) return false;
  if (!b) return true;
  return a.support > b.support || (a.support === b.support && (a.penalty < b.penalty
    || (a.penalty === b.penalty && String(a.id) < String(b.id))));
};

/** Keep one elite per composition niche, and keep every member so a recolour inside a cell is visible. */
function build(entries, mem = {}) {
  const idx = indexMemory(mem);
  const cells = {}, skipped = [];
  for (const e of entries) {
    const d = describe(e.structure);
    if (!d) { skipped.push({ id: e.id, reason: "no measured structure: the design has no composition to file" }); continue; }
    const key = cell(d, e.screen || null);
    const row = { id: e.id, screen: e.screen || null, dir: e.dir || null, sha256: e.sha256 || null, cell: key, descriptor: d, ...score(e, idx) };
    const c = cells[key] || (cells[key] = { key, screen: e.screen || null, descriptor: d, elite: null, members: [] });
    c.members.push(row);
    if (better(row, c.elite)) c.elite = row;
  }
  const list = Object.values(cells).sort((a, b) => (a.key < b.key ? -1 : 1));
  for (const c of list) {
    c.members.sort((a, b) => (a.id < b.id ? -1 : 1));
    // Members of one niche that barely differ are recolours of each other: the same composition, restyled.
    c.recolors = c.members.filter((m, i) => c.members.some((n, j) => i !== j && layoutDistance(m.descriptor, n.descriptor) < 0.05)).length;
    c.span = c.members.length > 1 ? Math.max(...c.members.flatMap(m => c.members.map(n => layoutDistance(m.descriptor, n.descriptor)))) : 0;
  }
  return { cells: list, filled: list.length, entries: entries.length, skipped,
    exhausted: list.filter(c => !c.elite).map(c => c.key),
    coverage: COLUMNS.length * DENSITY.length * FOLD.length * OPENING.length, elites: list.filter(c => c.elite).map(c => c.elite) };
}

/** Empty niches one bucket away from a filled one: the next compositions worth building, not arbitrary slots. */
function nextNiches(arch, limit = 12) {
  const seen = new Set(arch.cells.map(c => c.key));
  const out = [];
  for (const c of arch.cells) for (const [dim, values] of [["columns", COLUMNS], ["density", DENSITY], ["fold", FOLD], ["opening", OPENING]]) {
    for (const v of values) {
      if (c.descriptor[dim] === v) continue;
      const d = Object.assign({}, c.descriptor, { [dim]: v });
      const k = cell(d, c.screen);
      if (seen.has(k) || out.some(o => o.cell === k)) continue;
      out.push({ cell: k, changed: dim, from: c.elite ? c.elite.id : null, descriptor: d });
    }
  }
  return out.slice(0, limit);
}

/**
 * Component-level synthesis, only where evidence exists. A component may be taken from a design the owner kept
 * (or marked good on that component) and never from a design the owner rejected or marked poor there. With no
 * such evidence the answer is an explicit refusal: inventing a "best layout" would be a review nobody gave.
 */
function synthesize(entries, mem = {}) {
  // Only "good" marks count as support for a component, and a poor mark on the same bytes disqualifies it.
  const marks = [];
  for (const m of mem.componentMarks || []) {
    if (!m.sha256 || (m.mark !== "good" && m.mark !== "poor")) continue;
    for (const sha of shasOf({ sha256: m.sha256 })) marks.push(Object.assign({}, m, { sha }));
  }
  const poor = new Set(marks.filter(m => m.mark === "poor").map(m => m.sha + "|" + m.component));
  // A whole-design rejection disqualifies every component of that design, even one marked good in another session:
  // the owner did not keep the design, so no part of it is owner-approved for re-use.
  const rejected = new Set((mem.rejected || []).flatMap(r => shasOf({ sha256: r.sha256 })));
  const good = marks.filter(m => m.mark === "good" && !poor.has(m.sha + "|" + m.component) && !rejected.has(m.sha));
  const byComponent = {};
  for (const m of good) {
    const entry = entries.find(e => shasOf(e).includes(m.sha));
    if (!entry) continue; // an observation with no candidate in this archive cannot be synthesized from
    const count = good.filter(g => g.component === m.component && g.sha === m.sha).length;
    const cur = byComponent[m.component];
    if (!cur || count > cur.evidence.good) byComponent[m.component] = { component: m.component,
      from: { id: entry.id, dir: entry.dir || null, sha256: m.sha },
      evidence: { good: count, screen: entry.screen || m.screen || null, session: m.session || null } };
  }
  const components = Object.values(byComponent).sort((a, b) => (a.component < b.component ? -1 : 1));
  if (!components.length) return { components: [], reason: "no component has positive owner evidence; synthesis would invent an owner judgement" };
  return { components, basis: "each component is taken only from a design the owner marked good on that component; no whole design is transplanted" };
}

/** Read every local pack, describe its designs, and report what the archive covers. Local builds are gitignored. */
function bench(dir = PACKS) {
  const t0 = process.hrtime.bigint();
  if (!fs.existsSync(dir)) return { available: false, reason: "no local packs at " + path.relative(ROOT, dir), ms: 0 };
  const versions = fs.readdirSync(dir).flatMap(g => fs.readdirSync(path.join(dir, g)).filter(v => /^v\d+$/.test(v)).map(v => ({ screen: g, version: +v.slice(1), dir: path.join(dir, g, v) })));
  versions.sort((a, b) => (a.screen < b.screen ? -1 : a.screen > b.screen ? 1 : a.version - b.version));
  const entries = [];
  const skipped = [];
  for (const v of versions) {
    const pf = path.join(v.dir, "pack.json"), gf = path.join(v.dir, "gallery.json");
    if (!fs.existsSync(pf) || !fs.existsSync(gf)) continue;
    const pack = JSON.parse(fs.readFileSync(pf, "utf8")), gal = JSON.parse(fs.readFileSync(gf, "utf8"));
    for (const c of gal.candidates || []) {
      const structure = (pack.structure || {})[c.dir];
      if (!structure) { skipped.push(v.screen + " v" + v.version + " " + c.id); continue; }
      entries.push({ id: v.screen + "-v" + v.version + "-" + c.id, screen: v.screen, dir: c.dir, version: v.version, structure, sha256: c.sha256 });
    }
  }
  const mem = F.memory();
  const arch = build(entries, mem);
  let sameCell = 0, recolor = 0, structural = 0, total = 0, sum = 0;
  for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
    if (entries[i].version !== entries[j].version) continue;
    const a = describe(entries[i].structure), b = describe(entries[j].structure);
    const d = layoutDistance(a, b); total++; sum += d;
    if (cell(a) === cell(b)) { sameCell++; if (d < 0.05) recolor++; } else structural++;
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { available: true, packs: versions.length, entries: entries.length, skipped: skipped.length, cells: arch.filled, coverage: arch.coverage,
    nicheShare: round(arch.filled / Math.max(1, arch.entries)), meanLayoutDistance: round(total ? sum / total : 0),
    sameCellPairs: sameCell, recolorPairs: recolor, structuralPairs: structural, ms: round(ms),
    nextNiches: nextNiches(arch, 6).map(n => n.cell) };
}

const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
if (require.main === module) {
  try {
    if (process.argv.includes("--bench")) { console.log(JSON.stringify(bench(arg("packs") || PACKS), null, 1)); }
    else console.log("Art Director quality-diversity archive\n  --bench [--packs=<dir>]   cover the local packs and report niches, recolours and timings");
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}

module.exports = { describe, cell, layoutDistance, indexMemory, score, build, nextNiches, synthesize, bench, PACKS };
