"use strict";
// Adaptive political agent. Unlike the fixed-script strategies it reads the game, picks a career goal, works out what is missing (a plan), and spends each
// quarter's scarce schedule slots on whatever its own what-if trials say helps most. Three layers:
//   1. Strategy  - choose the target office by value / time to reach; GOAP search over prerequisites (eligible, ballot access, viability, filing window, declared).
//   2. Tactics   - for each possible action, fork the game (lab/fork.js), perform it, play one quarter, score the outcome with a utility, rewind; do the best ones.
//   3. Decisions - every open inbox or story question is answered by the same trial: try each option, keep the one that leaves the career in the best shape.
// It touches the game only through the interface functions the player uses; trials leave no trace (the game is restored exactly and the bot's counters are frozen).
// It never edits state, so its careers count as natural. Randomness: none (ties go to the first candidate), so a career is reproducible from its seed.
const F = require("./fork"), { blocker } = require("./funnel"), { BILLS, pickOpt, AFFIRM, SXPRI, storyPick } = require("../play/strategies");
const RANK = { seat: 1, ss: 2, ush: 3, uss: 4, gov: 4.6, pres: 6 }, OFFRANK = { "-1": 0, 0: 1, 3: 2, 4: 3, 5: 4, 1: 4.6, 2: 6 };
const NEXT = { "-1": ["seat"], 0: ["ss", "ush", "gov"], 3: ["uss", "ush", "gov"], 4: ["uss", "gov", "pres"], 5: ["pres"], 1: ["uss", "pres"] };
const j = x => JSON.stringify(x);

/** one in-game read of everything the agent plans with */
const OBS = ks => `(()=>{const o={q:G.n.q,off:G.off,cap:G.cap,max:slotMax(),cash:G.cash,yr:Y0(),nx:NEXTY(),fo:filingOpen(),appr:appr(),fav:G.me.fav||0,nid:G.me.nid||0,enacted:(G.me.acc||[]).length,
 camp:G.camp&&!G.camp.dead?{k:G.camp.k,ph:G.camp.ph}:null,live:G.bills.filter(x=>x.sp.id==0&&!x.req&&x.st!='dead'&&x.st!='law').length,rungs:{}};
 for(const k of ${j(ks)}){let a={},l={items:[]},e="",v=0,rd=[];try{rd=ready(k).items.map(i=>({t:i.t,ok:!!i.ok,have:i.have,need:i.need}))}catch(x){}try{a=avail(k,NEXTY())}catch(x){}try{l=legal(k)}catch(x){}try{e=eligP(k)||""}catch(x){}try{v=viab(k).s}catch(x){}o.rungs[k]={ok:!!a.ok,why:a.why||"",legal:!!l.ok,bar:l.bar||"",items:(l.items||[]).map(i=>({t:i.t,ok:!!i.ok,have:i.have,need:i.need})),rd,elig:e,v}}
 try{const b=pwBallot();o.poll=b&&b.you!=null?(b.opp>0?b.two:b.you):null}catch(x){}return o})()`;
const UTIL = (goal) => `(()=>{let u=0;const O={"-1":0,0:1,3:2,4:3,5:4,1:4.6,2:6};u+=10*(O[G.off]||0);try{u+=${goal ? `20*viab(${j(goal)}).s` : "0"}}catch(e){}
 {const W={committee:.35,floor:.8,exec:1.6};for(const b of G.bills)if(b.sp&&b.sp.id==0&&!b.req&&b.st!='dead'&&b.st!='law')u+=(W[b.st]||.6)}
 u+=.12*(G.me.fav||0)+.08*(G.me.nid||0)+2.5*Math.log10(1+Math.max(0,G.cash)/1000)+1.2*(G.me.acc||[]).length+.06*appr();
 try{if(G.camp&&!G.camp.dead){const b=pwBallot();const s=b&&b.you!=null?(b.opp>0?b.two:b.you):50;u+=.35*(s-50)}}catch(e){}return u})()`;

/** quarters until the window opens, read from the game's own sentence ("the next election is 2032") */
function windowWait(r, o) { if (r.ok) return o.fo ? 0 : 1; const m = /(\d{4})/g, ys = [...String(r.why).matchAll(m)].map(x => +x[1]).filter(y => y >= o.yr); return ys.length ? Math.max(1, (Math.max(...ys) - o.yr) * 4 - (o.q % 4)) : 8; }

/** GOAP over the prerequisites of one goal. Facts: elig, window, ballot, viable, declared. Returns the cheapest ordered plan and its quarter cost. */
function plan(facts, cost) {
  const A = [{ n: "build", pre: ["elig"], eff: "viable", c: cost.build }, { n: "gather", pre: ["elig"], eff: "ballot", c: cost.gather }, { n: "wait", pre: [], eff: "window", c: cost.wait },
    { n: "declare", pre: ["elig", "window", "ballot", "viable"], eff: "declared", c: 0 }, { n: "campaign", pre: ["declared"], eff: "won", c: 2 }];
  const key = s => [...s].sort().join(","), start = new Set(Object.keys(facts).filter(k => facts[k])), open = [{ s: start, g: 0, path: [] }], seen = new Map();
  while (open.length) { open.sort((a, b) => a.g - b.g); const x = open.shift(); if (x.s.has("won")) return { steps: x.path, quarters: x.g };
    const k = key(x.s); if (seen.has(k) && seen.get(k) <= x.g) continue; seen.set(k, x.g);
    for (const a of A) if (!x.s.has(a.eff) && a.pre.every(p => x.s.has(p))) { const s = new Set(x.s); s.add(a.eff); open.push({ s, g: x.g + a.c, path: [...x.path, a.n] }); } }
  return { steps: [], quarters: Infinity };
}

class Planner {
  constructor(bot, opts = {}) { this.b = bot; this.goal = null; this.rate = { viab: 0.04, cash: 1.5, sig: 20 }; this.opts = { rollouts: true, ...opts }; this.m = bot.m.plan = { goals: {}, steps: {}, trials: 0, trialMs: 0, decisions: 0, replans: 0, quarters: 0, lastPlan: "" }; this.exact = null; }
  obs(ks) { return this.b.call("observe", OBS(ks)) || {}; }
  /** score a what-if: do `doIt`, play one quarter, read the utility, rewind. Returns the utility. */
  trial(snap, doIt, goal) {
    const b = this.b, t0 = Date.now(), m0 = j(b.m), prev = b.quiet; b.quiet = true; this.m.trials++;
    try { doIt(); try { b.g.run("tick(1)"); } catch (e) { return -1e9; } const u = b.g.run(UTIL(goal)); return Number.isFinite(u) ? u : -1e9; }
    catch (e) { return -1e9; } finally { F.restore(b, snap); b.m = JSON.parse(m0); b.m.plan = this.m; b.quiet = prev; this.m.trialMs += Date.now() - t0; }
  }
  // ---------------------------------------------------------------- layer 1: strategy
  chooseGoal(o) {
    const ks = NEXT[o.off] || []; let best = null;
    if (o.camp && ks.includes(o.camp.k) && o.rungs[o.camp.k]) { const k = o.camp.k, r = o.rungs[k], pl = plan(this.facts(r, o, k), this.cost(r, o)); return { k, score: 99, pl, bl: blocker(r), committed: true }; } // a declared candidate keeps running
    for (const k of ks) { const r = o.rungs[k]; if (!r) continue; const bl = blocker(r);
      if (bl === "AGE" || bl === "TERM_LIMIT" || bl === "ELIGIBILITY" || bl === "RESIDENCY") continue; // cannot be fixed by effort
      const facts = this.facts(r, o, k), pl = plan(facts, this.cost(r, o)); if (!isFinite(pl.quarters)) continue;
      const value = RANK[k] * (0.3 + Math.min(1, r.v + 0.2)), score = value / (pl.quarters + 3) + (this.goal === k ? 0.08 : 0); // persistence: switching goals must be clearly better
      if (!best || score > best.score) best = { k, score, pl, bl }; }
    return best;
  }
  facts(r, o, k) { const bad = r.items.filter(i => !i.ok); return { elig: !r.elig && !bad.some(i => /age|resident|citizen/i.test(i.t)), window: r.ok && o.fo, ballot: !bad.some(i => /signature|fee/i.test(i.t)), viable: r.v >= 0.65, declared: !!(o.camp && o.camp.k === k && !(k === "seat" && o.off >= 0)) }; }
  cost(r, o) { const bad = r.items.filter(i => !i.ok), gap = bad.length ? 1 + Math.floor(bad.length * 1.5) : 0; return { build: Math.max(0, Math.ceil((0.65 - r.v) / Math.max(0.01, this.rate.viab))), gather: gap, wait: windowWait(r, o) }; }
  // ---------------------------------------------------------------- layer 2: tactics
  candidates(o, goal) {
    const b = this.b, c = [];
    c.push({ n: "fund", run: () => b.act("fund", "fund()") });
    if (o.off >= 0) c.push({ n: "outreach", run: () => b.act("outreach", "outreach()") });
    if (o.camp) { c.push({ n: "ad", run: () => b.act("adBuy", 'adBuy("rec",1)') }, { n: "field", run: () => b.act("fieldBuy", "fieldBuy(1)") }, { n: "debate", run: () => b.act("prepDebate", "prepDebate()") }); }
    if (o.off >= 0 && o.off !== 2) { c.push({ n: "negotiate", run: () => b.negotiate(1) }); if (o.live < 3) { const fed = o.off === 4 || o.off === 5; c.push({ n: "file", run: () => { const [t, x] = BILLS[((this.m.filed || 0) + b.cfg.sd) % BILLS.length]; b.file(fed ? "Federal. " + x : x, fed ? "[Federal] " + t : t); } }); } }
    if (goal && !(o.camp && !(o.camp.k === "seat" && o.off >= 0))) c.push({ n: "gather", run: () => b.prepare(goal) });
    return c;
  }
  /** spend the quarter's slots: rank candidates by what a rewound trial says they do, then do the best while it helps */
  spend(o, goal) {
    const b = this.b; let rounds = 0;
    this.invest(o, goal);
    while (rounds++ < 2 && (b.g.run("G.cap") || 0) >= 1) {
      const cands = this.candidates(this.obs(goal ? [goal] : []), goal).filter(c => c.n !== "gather" || goal); if (!cands.length) break;
      const snap = F.save(b); let base, scored = [];
      try { base = this.trial(snap, () => { }, goal); for (const c of cands) scored.push({ c, u: this.trial(snap, c.run, goal) - base }); } finally { F.drop(b, snap); }
      scored.sort((a, z) => z.u - a.u); const top = scored[0]; if (!top || top.u <= 0.02) break;
      const cap0 = b.g.run("G.cap"); top.c.run(); if (top.c.n === "file") this.m.filed = (this.m.filed || 0) + 1; this.m.steps[top.c.n] = (this.m.steps[top.c.n] || 0) + 1;
      if (b.g.run("G.cap") >= cap0) break; // the action cost nothing: do not loop on it
    }
  }
  /** long-horizon preparation: a rung's readiness items (laws enacted, allied colleagues, standing with party leaders) move over years, so a one-quarter trial never
   *  sees them pay off. When the goal's own checklist says one is missing, reserve one slot a quarter for the work that builds it - talking to colleagues about live
   *  bills (allies, standing, and the votes the bills need). It is the same action a player would take; nothing is edited. */
  invest(o, goal) {
    const b = this.b, r = goal && o.rungs[goal]; if (!r || o.off < 0 || o.off === 2) return;
    const need = (r.rd || []).filter(i => !i.ok && /laws|colleagues|leaders/i.test(i.t)); if (!need.length || (b.g.run("G.cap") || 0) < 2) return;
    const n = b.negotiate(1); if (n) { this.m.steps.invest = (this.m.steps.invest || 0) + 1; this.m.invest = need.map(i => i.t.split(" ")[0] + (i.have != null ? " " + i.have + "/" + i.need : "")).join("; "); }
  }
  // ---------------------------------------------------------------- layer 3: decisions
  decide(goal) {
    const b = this.b; let n = 0;
    const items = b.call("openI", "openI().filter(i=>i.opts&&i.opts.length&&i.k!='sx').map(i=>({id:i.id,k:i.k,t:i.t||'',opts:i.opts.map(o=>o.id),lk:i.opts.filter(o=>o.lock).map(o=>o.id)}))") || [], lawmaker = [0, 3, 4, 5].includes(b.state().off);
    for (const it of items.slice(0, 5)) { let ok = it.opts.filter(o => !it.lk.includes(o)); if (!ok.length) continue;
      // Promise discipline. A one-quarter trial cannot see what a promise costs: it pays at once (a favour, a group's goodwill) and is collected six quarters later, when a promise
      // that was not kept is gossiped to colleagues in every chamber (BL-039). A careful player does not promise what they cannot deliver: a vote when they hold no vote, an
      // act-on-it pledge to a constituent or a group they will not follow up. Binding options stay only when nothing else is open.
      const binding = o => (it.k === "con" || it.k === "grp") && o === "pledge" || it.k === "ask" && (o === "yes" || o === "swap") && /back/.test(it.t) && !lawmaker;
      const free = ok.filter(o => !binding(o)); if (free.length) ok = free; let pick = ok[0];
      if (ok.length > 1 && this.opts.rollouts) { const snap = F.save(b); try { let bu = -1e18; for (const o of ok) { const u = this.trial(snap, () => b.g.run("inboxAct(__qaData.id,__qaData.pick)",{id:it.id,pick:o}), goal); if (u > bu) { bu = u; pick = o; } } } finally { F.drop(b, snap); } this.m.decisions++; }
      b.call("inboxAct " + it.k, "inboxAct(__qaData.id,__qaData.pick)",{id:it.id,pick}); b.decided(it.k, ok.length); n++; }
    for (let round = 0; round < 3; round++) { let any = 0;
      const ids = b.call("sxOpen", "sxOpen().filter(s=>s.pend&&s.sc==G.home).map(s=>s.id)") || [];
      for (const id of ids) { const ask = b.call("sxLiveAsk", `(()=>{const s=G.sx.st.find(x=>x.id==${id});const a=s&&sxLiveAsk(s);return a?{k:s.k,opts:a.opts.filter(o=>!o.lock).map(o=>o.id)}:null})()`); if (!ask || !ask.opts.length) continue; let pick = ask.opts[0];
        if (ask.opts.length > 1 && this.opts.rollouts) { const snap = F.save(b); try { let bu = -1e18; for (const o of ask.opts) { const u = this.trial(snap, () => b.g.run("sxDo(__qaData.id,__qaData.pick)",{id,pick:o}), goal); if (u > bu) { bu = u; pick = o; } } } finally { F.drop(b, snap); } this.m.decisions++; }
        b.call("sxDo " + ask.k, "sxDo(__qaData.id,__qaData.pick)",{id,pick}); b.decided("sx." + ask.k, ask.opts.length); any++; n++; }
      if (!any) break; }
    return n;
  }
  // ---------------------------------------------------------------- one quarter
  quarter(i) {
    const b = this.b; if (this.exact === null) { this.exact = F.selfTest(b); if (!this.exact.ok) { b.exception("lab fork", new Error("what-if rewind is not exact: " + this.exact.why)); this.opts.rollouts = false; } }
    this.m.quarters++; let o = this.obs(NEXT[b.g.run("G.off")] || []); const g0 = this.chooseGoal(o);
    const goal = g0 ? g0.k : null; if (goal !== this.goal) { if (this.goal) this.m.replans++; this.goal = goal; if (goal) this.m.goals[goal] = (this.m.goals[goal] || 0) + 1; }
    this.decide(goal); o = this.obs(goal ? [goal] : []);
    const step = g0 ? g0.pl.steps[0] : "none"; this.m.lastPlan = g0 ? `${goal}: ${g0.pl.steps.join(" > ")} (~${g0.pl.quarters}q)` : "no reachable goal";
    const racing = o.camp && !(o.camp.k === "seat" && o.off >= 0); // a campaign for the seat already held does not stop a bid for higher office
    if (goal && !racing && o.rungs[goal] && o.rungs[goal].ok && o.fo && o.rungs[goal].v >= 0.65) { const r = b.prepare(goal) || {}; if (r.ready) { const c = b.climb([goal]); if (c && c.ok) this.m.steps.declare = (this.m.steps.declare || 0) + 1; } }
    else if (step === "gather" && goal) b.prepare(goal);
    this.spend(o, goal);
  }
}
module.exports = { Planner, windowWait, plan, NEXT, RANK };
