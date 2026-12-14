"use strict";
// Procedural personas: a persona is a vector of genes in [0,1] that decides how a scripted player spends each quarter.
// It reuses the existing bot's interface-level actions (Bot.answerInbox / answerStories / file / negotiate / prepare / climb), so nothing is edited in the game.
// Every random choice is hash(world seed, persona id, quarter, tag): a persona replayed in the same world makes the same choices, with or without snapshots.
const { BILLS, pickOpt, AFFIRM, CAUTIOUS, SXPRI } = require("../play/strategies");
const GENES = ["file", "tax", "spend", "neg", "camp", "fund", "ambition", "jump", "yes", "ign", "scatter", "relate", "probe", "stay"];
const hash = (...a) => { let h = 2166136261; for (const c of a.join("|")) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h >>> 0) / 4294967296; };
const r2 = x => Math.round(x * 100) / 100;
/** a persona from a numeric seed (profiles are deliberately extreme as often as moderate, so rare corners of play are visited) */
function make(seed, tag = "p") {
  const g = GENES.map((n, i) => { const u = hash("gene", tag, seed, i); return r2(u < .25 ? u * .4 : u > .75 ? 1 - (1 - u) * .4 : u); });
  return { id: `${tag}${seed}`, g };
}
/** child persona: jitter most genes, push a few to an extreme */
function mutate(p, seed) {
  const g = p.g.map((v, i) => { const u = hash("mut", p.id, seed, i); if (u < .12) return hash("ext", seed, i) < .5 ? 0 : 1; if (u < .6) return r2(Math.min(1, Math.max(0, v + (hash("d", p.id, seed, i) - .5) * .6))); return v; });
  return { id: `${p.id}'${seed}`, g };
}
const G_ = (p, n) => p.g[GENES.indexOf(n)];
const SXREST = SXPRI.slice().reverse();

/** play one quarter of the persona's policy (the caller advances time) */
function quarter(b, p, q) {
  const sd = b.cfg.sd, h = (...k) => hash(sd, p.id, q, ...k), s0 = b.state(), gn = n => G_(p, n);
  // decisions: affirm / refuse / ignore / random, weighted by the persona; stories prefer a persona-specific ordering
  b.answerInbox(it => {
    const ok = it.opts.filter(o => !(it.lk || []).includes(o)); if (!ok.length) return null;
    const u = h("i", it.id), yes = gn("yes"), ign = gn("ign"), sc = gn("scatter");
    if (u < sc) return ok[Math.floor(h("r", it.id) * ok.length)];
    if (h("m", it.id) < yes) return pickOpt(it, AFFIRM);
    return pickOpt(it, h("n", it.id) < ign ? ["ign", "no", "n"] : CAUTIOUS);
  });
  b.answerStories(it => {
    const u = h("s", it.id);
    if (u < gn("scatter")) return it.opts[Math.floor(h("sr", it.id) * it.opts.length)];
    if (u < gn("scatter") + gn("ign") * .5 && it.opts.includes("ign")) return "ign";
    const order = h("so", it.k) < .5 ? SXPRI : SXREST; for (const k of order) if (it.opts.includes(k)) return k; return it.opts[0];
  });
  const s = b.state(), inOff = s.off >= 0 && s.off !== 2;
  if (s.camp) {
    const n = Math.round(gn("camp") * 3); let done = 0;
    b.call("campaign", `(()=>{let n=0;for(const f of [()=>fund(),()=>adBuy("rec",1),()=>fieldBuy(1),()=>outreach(),()=>prepDebate()]){if(G.cap<1||n>=${n})break;try{f();n++}catch(e){throw e}}})()`);
  } else if (h("f") < gn("fund") * .6 && (b.state().cap || 0) > 0) b.act("fund", "fund()");
  if (s.off < 0 && !s.camp && s.cit !== undefined) { // outside office: build a base, then declare when the persona is bold enough
    b.call("crew", `(()=>{try{const c=(G.me.crew&&G.me.crew.offer)||null;if(typeof crewHire=="function"&&c&&c.length)crewHire(0)}catch(e){throw e}})()`);
    if (s.q >= 4 + Math.round((1 - gn("jump")) * 10) && h("d") < .6) b.call("declare", "(()=>{if(legal('seat').ok&&avail('seat',NEXTY()).ok&&filingOpen())setRun('seat')})()");
  }
  if (inOff && !process.env.QA_NO_BILLS) {
    const live = b.call("live", "G.bills.filter(x=>x.sp.id==0&&!x.req&&x.st!='dead'&&x.st!='law').length") || 0;
    if (h("b") < gn("file") * .9 && live < 1 + Math.round(gn("file") * 3)) {
      // tax-minded personas draw from tax bills, spenders from spending bills, others at random
      const tax = [1, 3, 6], spend = [0, 5, 4, 7], pool = gn("tax") > .66 ? tax : gn("spend") > .66 ? spend : BILLS.map((_, i) => i);
      const [t, x] = BILLS[pool[Math.floor(h("bp") * pool.length)]]; b.file(x, t + (q % 7 ? "" : " II"));
    }
    const talks = Math.round(gn("neg") * 3); if (talks) b.negotiate(talks);
    // relationship work and probing close votes: ask for co-sponsors, find a mentor, join a colleague's bill
    if (gn("relate") > .5 || gn("probe") > .6) b.call("relationships", `(()=>{try{if(typeof wrCard!="function")return;
      const mine=G.bills.filter(x=>x.sp.id==0&&!x.req&&["committee","calendar"].includes(x.st)&&pch()==x.ch);
      for(const bl of mine){if((bl.cos||[]).length>=2)continue;const c=cosCands(bl).filter(x=>x.ok);const x=c.find(y=>y.x)||c[0];if(x&&G.cap>=1)cosAsk(bl.id,x.m.id)}
      if(!(G.me.al&&G.me.al.mt)){const c=mtCands()[0];if(c&&G.cap>=1)mtAsk(c.m.id)}else if(G.cap>=1)mtMeet();
      if(G.cap>=2&&typeof wrRound=="function"&&G.n.q%2==0)wrRound();
    }catch(e){throw e}})()`);
    if (gn("probe") > .6) b.negotiate(3);
  }
  // ambition: run for a higher rung when the game's own viability reading passes the persona's threshold (jumpy personas run regardless and often lose)
  if ((s.off >= 0 || s.off === -1 && s.held) && h("c") < .5 + gn("jump") * .5 && gn("stay") < .7) {
    const need = 0.25 + 0.7 * gn("ambition") * (1 - .7 * gn("jump"));
    const order = { "-1": ["seat"], 0: ["ss", "ush", "gov"], 3: ["uss", "ush", "gov"], 4: ["uss", "gov", "pres"], 5: ["pres"], 1: ["uss", "pres"] }[s.off] || [];
    if ((!s.camp || s.camp === "seat" && s.off >= 0) && order.length) for (const k of order) {
      const ok = b.call("cand", `(()=>{const a=avail(__qaData.k,NEXTY());return a.ok&&!eligP(__qaData.k)&&filingOpen()&&viab(__qaData.k).s>=${need}})()`, { k });
      if (!ok) continue; const r = b.prepare(k) || {}; if (r.ready) b.climb([k]); break; }
  }
}
module.exports = { GENES, make, mutate, quarter, hash };
