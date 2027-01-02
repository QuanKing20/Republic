"use strict";
// Federalis QA: diagnostic engine.
// A check is a pure reader of the live game (it never mutates G, never calls rnd(), never creates people).
// It receives a probe `P` (the game's own globals, read through the vm context) and reports problems with `R(key, actual, extra)`.
// Findings are de-duplicated by check id + key, carry reproduction data, and resolve their source location from the repository.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../../..");

const SEV = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
const REGISTRY = [];
/** Test seams: `load()` returns a fresh game context for the save checks (tests substitute a defective loader to prove the check can fail). */
const hooks = { load: () => require("../../../tests/harness.js").load() };

/** define({id, system, sev, title, src:["src/x.js:fnName"], expect, fix, when, run(P, R)}) */
function define(c) {
  for (const k of ["id", "system", "sev", "title", "expect", "run"]) if (!c[k]) throw new Error("check missing " + k + ": " + JSON.stringify(c.id));
  if (!(c.sev in SEV)) throw new Error("bad severity " + c.sev);
  if (REGISTRY.some(x => x.id === c.id)) throw new Error("duplicate check id " + c.id);
  REGISTRY.push(Object.assign({ src: [], fix: "", when: () => true }, c));
  return c;
}

// -- source location: "src/file.js:name" -> "src/file.js:LINE" by finding `function name` / `name=` / `const name` in the file
const srcCache = new Map();
function locate(ref) {
  const [file, name] = ref.split(":");
  if (!name) return ref;
  let text = srcCache.get(file);
  if (text === undefined) { try { text = fs.readFileSync(path.join(ROOT, file), "utf8").split("\n"); } catch (e) { text = null; } srcCache.set(file, text); }
  if (!text) return ref;
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("(function\\s+" + esc + "\\b|(^|[;,{\\s])(const|let|var)\\s+" + esc + "\\s*=|[;,\\s]" + esc + "\\s*=\\s*(\\(|\\w+\\s*=>|function)|[,;\\s]" + esc + "\\s*:)");
  for (let i = 0; i < text.length; i++) if (re.test(text[i])) return file + ":" + (i + 1);
  return file;
}

/** The probe exposes the live game through the vm context. Rebuilt for every sweep because load/new game replaces G. */
const PROBE_SRC = `({G:G,R:R,
 who:typeof who=="function"?who:null, provNear:typeof provNear=="function"?provNear:null, members:typeof members=="function"?members:null, CHALL:typeof CHALL!="undefined"?CHALL:["SH","SS","USH","USS"],
 NEXTY:typeof NEXTY=="function"?NEXTY:null, SAVE_VER:typeof SAVE_VER!="undefined"?SAVE_VER:null,
 saveText:typeof saveText=="function"?saveText:null, saveStored:typeof saveStored=="function"?saveStored:null, loadText:typeof loadText=="function"?loadText:null,
 relOf:typeof relOf=="function"?relOf:null, ev_:typeof ev_=="function"?ev_:null, ev:typeof ev=="function"?ev:null,
 seatUp:typeof seatUp=="function"?seatUp:null, TABS:typeof TABS!="undefined"?TABS:[], cmte:typeof cmte=="function"?cmte:null,
 tally:typeof tally=="function"?tally:null, carried:typeof carried=="function"?carried:null, exCan:typeof exCan=="function"?exCan:null,
 Y0:typeof Y0=="function"?Y0:null, appr:typeof appr=="function"?appr:null, FEDQ:typeof FEDQ=="function"?FEDQ:null, CHN:typeof CHN!="undefined"?CHN:null,
 SIZES:typeof SIZES!="undefined"?SIZES:null, STATES:typeof STATES!="undefined"?STATES:null, ids:Object.keys(G.S)})`;
function probe(g) { return g.run(PROBE_SRC); }

/**
 * Run every applicable check against game `g`. `ctx` = {cfg, q, label, only, skip} is attached to each finding for reproduction.
 * A check that throws becomes a finding of its own (system "diagnostics"): the engine never hides its own failures, and
 * the game throwing inside a check is itself reported as an unhandled exception in the game.
 */
function sweep(g, ctx = {}, out = []) {
  let P;
  try { P = probe(g); P._g = g; } catch (e) { out.push(mk({ id: "engine.probe", system: "diagnostics", sev: "critical", title: "Game state could not be read", src: [], expect: "G exists and is readable", fix: "" }, "probe", String(e && e.message), ctx)); return out; }
  for (const c of REGISTRY) {
    if (ctx.only && !ctx.only.some(p => c.id.startsWith(p))) continue;
    if (ctx.skip && ctx.skip.some(p => c.id.startsWith(p))) continue;
    if (c.heavy && ctx.light) continue;
    let ok = true; try { ok = c.when(P); } catch (e) { ok = false; }
    if (!ok) continue;
    let n = 0;
    const R = (key, actual, extra) => { if (n++ < 20) out.push(mk(c, key, actual, ctx, extra)); };
    try { c.run(P, R); }
    catch (e) { out.push(mk({ ...c, system: c.system, sev: "high", title: "Check crashed while reading game state: " + c.title }, "throw:" + String(e && e.message).slice(0, 80), String(e && e.stack || e).split("\n").slice(0, 4).join(" | "), ctx)); }
  }
  return out;
}

function mk(c, key, actual, ctx, extra) {
  return { check: c.id, key: String(key), system: c.system, sev: extra && extra.sev ? extra.sev : c.sev, title: c.title, expect: c.expect, actual: typeof actual === "string" ? actual : JSON.stringify(actual),
    src: (c.src || []).map(locate), fix: c.fix || "", cfg: ctx.cfg || null, q: ctx.q == null ? null : ctx.q, label: ctx.label || "", extra: extra || null };
}

/** Collect findings from many sweeps; the same check+key in many games becomes one finding with a list of occurrences (first repro kept). */
class Collector {
  constructor() { this.map = new Map(); this.sweeps = 0; }
  add(list) {
    this.sweeps++;
    for (const f of list) {
      // keys that contain per-game ids (people, bills) would never merge: strip digits for the merge key but keep the first example
      const k = f.check + "|" + f.key.replace(/\d+/g, "#");
      const e = this.map.get(k);
      if (!e) this.map.set(k, { ...f, count: 1, examples: [{ cfg: f.cfg, q: f.q, actual: f.actual, label: f.label }] });
      else { e.count++; if (e.examples.length < 3 && !e.examples.some(x => JSON.stringify(x.cfg) === JSON.stringify(f.cfg))) e.examples.push({ cfg: f.cfg, q: f.q, actual: f.actual, label: f.label }); }
    }
  }
  list() { return [...this.map.values()].sort((a, b) => SEV[a.sev] - SEV[b.sev] || a.system.localeCompare(b.system) || a.check.localeCompare(b.check)); }
}

module.exports = { define, sweep, probe, Collector, REGISTRY, SEV, ROOT, locate, hooks };
