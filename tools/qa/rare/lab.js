"use strict";
// Rare-state lab: three ways of spending the same number of simulated quarters on one "island" (state, party, start type, base seed).
//   bots      the existing scripted strategies (tools/qa/play/strategies.js), one career each on distinct world seeds
//   personas  procedural personas (persona.js), one career each on distinct world seeds, no memory between careers
//   engine    quality-diversity archive: snapshots of reachable game states, branched with mutated personas (Go-Explore / MAP-Elites style)
// Budget = quarters simulated (calls of tick, including every branch that is later discarded). Everything is deterministic for a given spec.
const crypto = require("node:crypto");
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies"), F = require("../lab/fork");
const S = require("./situations"), P = require("./persona");

const QMAX = 60;
const OFFICE_BOTS = ["legislator", "climber", "networker", "statesman", "strategist", "cautious", "chaos", "idle"];
const CITIZEN_BOTS = ["grassroots", "strategist-citizen"];
const hash = P.hash;

/** re-roll the luck of the future: a different draw of events and election noise from the same position (the player's timing would do the same); recorded in the genome */
const nudge = (b, n) => b.call("nudge", "(()=>{R=(R^__qaData)|0;if(G.sx&&G.sx.r!=null)G.sx.r=(G.sx.r^(__qaData*7))|0})()", n);
/** advance one quarter and read the situation (before the election-night view is closed); returns facts or null when the game threw */
function step(b) {
  b.call("tick", "tick(1)"); if (b.errors.length > (b.__ne || 0)) { b.__ne = b.errors.length; b.crashed = true; return null; }
  const f = S.read(b); b.after(); return f;
}
const newBot = (spec, k, strat) => {
  const st = strat ? STRATEGIES[strat] : null;
  const cfg = { st: spec.st, pt: spec.pt, sd: spec.sd + k * 101, start: st ? st.start : spec.start, se: "comp", ...(st && st.age ? { age: st.age } : {}) };
  return new Bot(cfg, { label: `rare/${spec.arm}`, controlled: false });
};
/** collects what one island saw */
class Acc {
  constructor() { this.tok = new Map(); this.careers = []; this.elections = []; this.ticks = 0; this.findings = new Map(); this.reach = {}; }
  seen(tokens, who) { for (const t of tokens) { const e = this.tok.get(t); if (!e) this.tok.set(t, { n: 1, who }); else e.n++; } }
  election(f, who, prev) { const e = f.en, p = prev && prev.en; if (e && e.mine && e.pl && !(p && p.yr === e.yr && p.k === e.k)) this.elections.push({ k: e.k, w: e.w ? 1 : 0, sh: e.sh, who, q: f.q }); }
  find(b) { for (const x of b.errors) if (!this.findings.has(x.key)) this.findings.set(x.key, { key: x.key, actual: x.actual.slice(0, 200), cfg: x.cfg, q: x.q }); }
  out(extra) { return { ticks: this.ticks, tokens: Object.fromEntries([...this.tok].map(([k, v]) => [k, v.n])), careers: this.careers, elections: this.elections, findings: [...this.findings.values()], ...extra }; }
}
/** a whole career played with a policy; returns the token set it produced */
function career(spec, acc, k, who, strat, policy) {
  const b = newBot(spec, k, strat); if (b.dead) return;
  const toks = new Set(), t0 = acc.ticks; let prev = null;
  for (let i = 0; i < QMAX && acc.ticks < spec.budget && !b.crashed; i++) {
    try { policy(b, i); } catch (e) { b.exception("policy " + who, e); }
    const f = step(b); acc.ticks++; if (!f) break;
    for (const t of S.tokens(f, prev)) toks.add(t); acc.election(f, who, prev); prev = f;
  }
  b.finish(); acc.seen(toks, who); acc.find(b);
  acc.careers.push({ who, st: b.cfg.st, sd: b.cfg.sd, q: acc.ticks - t0, off: prev ? prev.off : null, top: Math.max(-1, ...(b.m.office || []).map(z => z.off), -1), laws: prev ? prev.laws : 0, ap: prev ? prev.ap : null, repeat: b.m.repeat ? b.m.repeat.ratio : null, tokens: toks.size, toks: spec.keepToks ? [...toks] : undefined });
  return { b, last: prev };
}
function runBots(spec) {
  const acc = new Acc(), L = spec.start === "citizen" ? CITIZEN_BOTS : OFFICE_BOTS;
  for (let k = 0; acc.ticks < spec.budget; k++) {
    const name = L[(spec.ix + k) % L.length], S0 = STRATEGIES[name];
    career(spec, acc, k, name, name, (b, i) => S0.quarter(b, i));
  }
  return acc.out({});
}
function runPersonas(spec) {
  const acc = new Acc(), prior = spec.prior || [];
  for (let k = 0; acc.ticks < spec.budget; k++) {
    // with a prior (an archive of persona genomes that found rare situations elsewhere) most careers start from a mutated elite, the rest stay fresh
    let p = P.make(spec.ix * 1000 + k, "x");
    if (prior.length && hash("pri", spec.sd, spec.ix, k) < (spec.priorShare == null ? .6 : spec.priorShare)) {
      const w = prior.map(e => e.score), tot = w.reduce((a, c) => a + c, 0); let u = hash("pick", spec.sd, spec.ix, k) * tot, e = prior[prior.length - 1];
      for (let i = 0; i < prior.length; i++) { u -= w[i]; if (u <= 0) { e = prior[i]; break; } }
      p = P.mutate({ id: e.id, g: e.g }, spec.ix * 1000 + k);
    }
    career(spec, acc, k, p.id, null, (b, i) => P.quarter(b, p, b.q));
    acc.careers[acc.careers.length - 1].genes = p.g;
  }
  return acc.out({});
}

// ------------------------------------------------------------------ engine
const dig = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);
function runEngine(spec) {
  const acc = new Acc(), W = spec.weights || {}, PR = { roots: 4, fresh: .3, depth: 2, expo: 1.3, hmin: 3, hspan: 7, cap: 10, warm: 60, chunk: 6, nudge: 0, ...(spec.params || {}) }, nr = PR.roots, CAP = PR.cap, cells = new Map(), all = [], known = new Set(), wOf = t => (W[t] == null ? 1 : W[t]);
  let nid = 0;
  const roll = (ent, persona, H, nd) => {
    const b = ent.bot; if (nd) nudge(b, nd); let prev = ent.facts, toks = new Set(ent.tokens), nov = 0, nw = 0; const q0 = b.q;
    for (let i = 0; i < H && !b.crashed && acc.ticks < spec.budget && b.q < QMAX; i++) {
      try { P.quarter(b, persona, b.q); } catch (e) { b.exception("persona", e); }
      const f = step(b); acc.ticks++; if (!f) break;
      for (const t of S.tokens(f, prev)) { toks.add(t); if (!known.has(t)) { known.add(t); nov++; nw += wOf(t); } acc.seen([t], "engine"); }
      acc.election(f, persona.id, prev); prev = f;
    }
    return { prev, toks, nov, nw, q0 };
  };
  // roots: the same first worlds the baselines play. A persona plays the first `warm` quarters in chunks, and every chunk that found something new becomes an archive entry;
  // from then on the archive decides where quarters are spent.
  for (let k = 0; k < nr; k++) {
    const b = newBot(spec, k, null); if (b.dead) continue;
    const p0 = P.make(spec.ix * 1000 + k, "r"), root = { id: nid++, parent: -1, bot: b, q: 0, genome: [], tokens: new Set(), facts: null, visits: 0, yield: 0, handle: null, persona: p0, root: k };
    let cur = root, r = roll(root, p0, Math.min(PR.chunk, PR.warm));
    root.q = b.q; root.facts = r.prev; root.tokens = r.toks; root.genome = [{ q0: 0, q1: b.q, p: p0.id, g: p0.g }]; root.cell = S.cell(r.prev);
    root.handle = F.save(b); if (spec.fp) root.fp = dig(F.fingerprint(b)); all.push(root); cells.set(k + root.cell, root);
    while (b.q < PR.warm && !b.crashed && acc.ticks < spec.budget) {
      r = roll(cur, p0, Math.min(PR.chunk, PR.warm - b.q)); if (!r.prev) break;
      const c = k + S.cell(r.prev), isNew = r.nov > 0 || !cells.has(c);
      const e = { id: nid++, parent: cur.id, bot: b, root: k, q: b.q, genome: [...cur.genome, { q0: r.q0, q1: b.q, p: p0.id, g: p0.g }], tokens: r.toks, facts: r.prev, visits: 0, yield: r.nw, handle: null, cell: S.cell(r.prev), persona: p0 };
      if (isNew) { e.handle = F.save(b); if (spec.fp) e.fp = dig(F.fingerprint(b)); cells.set(c, e); } else e.handle = null;
      all.push(e); cur = e;
    }
  }
  let rounds = 0;
  while (acc.ticks < spec.budget) {
    const live = all.filter(e => e.handle != null && e.q < QMAX - 2 && !e.bot.dead);
    if (!live.length) break;
    // selection: favour entries whose children keep finding new (rarity-weighted) situations, and states that have been expanded little
    const wt = live.map(e => (1 + e.yield) / Math.pow(1 + e.visits, PR.expo) * (1 + 0.15 * Math.log(1 + e.tokens.size)) * (1 + PR.depth * e.q / QMAX));
    let u = hash("sel", spec.sd, spec.ix, rounds) * wt.reduce((a, c) => a + c, 0), ent = live[live.length - 1];
    for (let i = 0; i < live.length; i++) { u -= wt[i]; if (u <= 0) { ent = live[i]; break; } }
    const b = ent.bot; ent.visits++; rounds++; F.restore(b, ent.handle); b.crashed = false;
    const fresh = hash("fresh", spec.sd, spec.ix, rounds) < PR.fresh, persona = fresh ? P.make(spec.ix * 1000 + 500 + rounds, "e") : P.mutate(ent.persona, rounds);
    const H = PR.hmin + Math.floor(hash("H", spec.sd, spec.ix, rounds) * PR.hspan), nd = hash("nd", spec.sd, spec.ix, rounds) < PR.nudge ? 1 + Math.floor(hash("ndv", spec.sd, spec.ix, rounds) * 1e6) : 0, res = roll(ent, persona, H, nd);
    if (b.crashed) { acc.find(b); b.crashed = false; continue; }
    const f = res.prev; if (!f) continue; const c = ent.root + S.cell(f), old = cells.get(c);
    ent.yield += res.nw * 0.5;
    if (res.nov > 0 || !old) {
      const child = { id: nid++, parent: ent.id, bot: b, root: ent.root, q: b.q, genome: [...ent.genome, { q0: res.q0, q1: b.q, p: persona.id, g: persona.g, nd }], tokens: res.toks, facts: f, visits: 0, yield: res.nw, handle: null, cell: S.cell(f), persona };
      child.handle = F.save(b); if (spec.fp) child.fp = dig(F.fingerprint(b)); all.push(child); cells.set(c, child); ent.yield += 1;
      const held = all.filter(e => e.handle != null && e.bot === b);
      if (held.length > CAP) { // evict the least promising snapshot of this world (its genome stays in the archive and can still be replayed)
        const worst = held.filter(e => e.parent !== -1 && e !== child).sort((x, y) => (x.yield / (1 + x.visits)) - (y.yield / (1 + y.visits)))[0]; if (worst) { F.drop(b, worst.handle); worst.handle = null; } }
    }
  }
  for (const b of new Set(all.map(e => e.bot))) { b.finish(); acc.find(b); }
  const archive = all.map(e => ({ id: e.id, parent: e.parent, root: e.root, q: e.q, cell: e.cell, tokens: e.tokens.size, genome: e.genome, cfg: e.bot.cfg, fp: e.fp }));
  const leaves = all.filter(e => !all.some(x => x.parent === e.id));
  for (const e of leaves) acc.careers.push({ who: "engine#" + e.id, st: spec.st, q: e.q, off: e.facts.off, top: e.facts.off, laws: e.facts.laws, ap: e.facts.ap, tokens: e.tokens.size });
  return acc.out({ archive, cells: cells.size, entries: all.length, rounds, cfgs: all.filter(e => e.parent === -1).map(e => e.bot.cfg) });
}
/** play a stored genome from scratch and return the situation fingerprint at its end (reproducibility check) */
function replay(spec, genome, cfg) {
  const b = new Bot(cfg, { label: "rare/replay", controlled: false }); let prev = null, toks = new Set();
  for (const seg of genome) { const p = { id: seg.p, g: seg.g }; if (seg.nd) nudge(b, seg.nd); while (b.q < seg.q1 && !b.crashed) { try { P.quarter(b, p, b.q); } catch (e) { b.exception("persona", e); } const f = step(b); if (!f) break; for (const t of S.tokens(f, prev)) toks.add(t); prev = f; } }
  return { q: b.q, toks: dig([...toks].sort().join("|")), state: dig(F.fingerprint(b)), cell: prev ? S.cell(prev) : null, crashed: !!b.crashed, bot: b };
}
const ARMS = { bots: runBots, personas: runPersonas, qd: runPersonas, engine: runEngine };
function runIsland(spec) { const t = Date.now(); const out = ARMS[spec.arm](spec); out.ms = Date.now() - t; out.spec = { ...spec, weights: undefined }; return out; }
module.exports = { runIsland, replay, step, newBot, ARMS, QMAX, dig };
