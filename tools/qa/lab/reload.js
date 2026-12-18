"use strict";
// Does saving and loading change what happens next? One game, one snapshot, two futures.
//
// The question is not "is the save identical" (the roundtrip check answers that) but "does a player who saves, quits and loads continue the same career as
// one who never quit". The game is snapshotted (lab/fork.js, exact deep copy), continued for N quarters with nothing but "advance" (so the only difference between the
// two futures is the reload), then restored, reloaded through the real saveText -> loadText path, and continued the same way. Nothing is computed twice: the
// career is played once to the point under test.
//
// Reports (a) the first quarter where something a player can see differs (headlines, inbox, laws, approval, office, cash, cabinet, election winners) and
// (b) the first quarter where the stored state differs and which fields, with aliasing noise (a person stored once or twice) listed separately.
const FK = require("./fork");

const VISIBLE = `JSON.stringify({q:G.n.q,off:G.off,run:G.run,news:(G.news||[]).slice(0,6).map(n=>n.h),dig:(G.dig||[]).slice(0,4).map(x=>x.t),inbox:openI().map(i=>i.t),laws:(G.laws||[]).length,appr:appr(),cash:Math.round(G.cash),unemp:+G.n.u.toFixed(2),
 lead:Object.values((G.ex&&G.ex.ag&&G.ex.ag.S)||[]).concat(Object.values((G.ex&&G.ex.ag&&G.ex.ag.F)||[])).map(a=>a.head||a.lead||0),nom:Object.keys((G.ex&&G.ex.nom)||{}).length,ally:standing().ally,fame:standing().fame,win:G.en?[G.en.yr,G.en.k,G.en.w]:null})`;

function advance(bot, n) {
  const rows = [], states = [];
  for (let i = 0; i < n; i++) {
    bot.g.run("nq(1)"); if (bot.g.run("G.en&&!G.en.seen")) bot.g.run("enSkip();enClose()");
    rows.push(bot.g.run(VISIBLE)); states.push(bot.g.run("saveText()"));
  }
  return { rows, states };
}
const diffPaths = (x, y, p, out) => { if (Object.is(x, y)) return; if (!x || !y || typeof x !== "object" || typeof y !== "object" || Array.isArray(x) !== Array.isArray(y)) { out.push(p); return; } for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diffPaths(x[k], y[k], p + "." + k, out); };

/** bot: a Bot that has already played to the point under test. more: quarters to compare. Returns a plain report; the game is left as it was. */
function compare(bot, more = 16) {
  const h = FK.save(bot), q0 = bot.g.run("G.n.q");
  const saved = bot.g.run("saveText()"), first = JSON.parse(saved);
  const live = advance(bot, more); FK.restore(bot, h);
  const ok = bot.g.run(`loadText(${JSON.stringify(saved)})`);
  const state0 = JSON.parse(bot.g.run("saveText()")), d0 = []; diffPaths(first.G, state0.G, "G", d0);
  const rel = ok ? advance(bot, more) : { rows: [], states: [] }; FK.restore(bot, h); FK.drop(bot, h);
  const rep = { loaded: ok, fromQuarter: q0, quarters: more, atLoad: { paths: d0.length, sample: d0.slice(0, 12) }, visible: null, state: null };
  for (let i = 0; i < live.rows.length && ok; i++) {
    if (!rep.visible && live.rows[i] !== rel.rows[i]) { const A = JSON.parse(live.rows[i]), B = JSON.parse(rel.rows[i]), keys = Object.keys(A).filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])); rep.visible = { quarter: A.q, after: i + 1, fields: keys, live: JSON.stringify(A[keys[0]]).slice(0, 200), reloaded: JSON.stringify(B[keys[0]]).slice(0, 200) }; }
    if (!rep.state && live.states[i] !== rel.states[i]) { const d = []; diffPaths(JSON.parse(live.states[i]).G, JSON.parse(rel.states[i]).G, "G", d); if (!d.length) continue; /* the texts differ only in the order object keys were written (a loaded person gains st/dist after its other keys): the same state */ const g0 = new Set(d0); const fresh = d.filter(p => !g0.has(p)); rep.state = { quarter: q0 + i + 1, after: i + 1, paths: d.length, newSinceLoad: fresh.length, sample: fresh.slice(0, 12) }; }
  }
  return rep;
}
function lines(rep) {
  const L = [`Reload equivalence from quarter ${rep.fromQuarter}, ${rep.quarters} quarters ahead (nothing but "advance" in both futures):`];
  if (!rep.loaded) return [...L, "  the game's own save could not be loaded back."];
  L.push(`  at the moment of loading: ${rep.atLoad.paths} stored fields differ from the save just written${rep.atLoad.paths ? ` (e.g. ${rep.atLoad.sample.slice(0, 4).join(", ")}${rep.atLoad.paths > 4 ? ", ..." : ""})` : ""}`);
  L.push(rep.state ? `  stored state first diverges ${rep.state.after} quarter(s) later (Q${rep.state.quarter}): ${rep.state.newSinceLoad} new differing fields, e.g. ${rep.state.sample.slice(0, 5).join(", ")}` : "  stored state stays identical (apart from the load-time differences above)");
  L.push(rep.visible ? `  PLAYER-VISIBLE divergence ${rep.visible.after} quarter(s) later: ${rep.visible.fields.join(", ")} - live ${rep.visible.live} vs reloaded ${rep.visible.reloaded}` : "  nothing a player can see differs over this horizon");
  return L;
}
module.exports = { compare, lines, VISIBLE };
