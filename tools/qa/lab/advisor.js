"use strict";
// Planner advisor: the structured, deterministic half of hybrid playtesting.
//
// A vision model that plays Republic through the real interface is good at reading a screen and bad at three things the game's own rules already answer:
//   1. which offices are legally closed to this character right now (age, term limit, residency) and which are only waiting for a window or for work;
//   2. which inbox options bind the player to something they cannot deliver (a promise that is gossiped to every chamber when broken, BL-039);
//   3. whether the same action has already been tried without changing anything.
// This module answers those questions from the game's own readouts and the GOAP planner in planner.js. It owns no browser, no model and no scheduler: the local vision worker
// (owned by ChatGPT) reads one JSON observation from the page, passes it to advise(), puts render() in the prompt, and runs vet() on whatever the model proposes.
// It only READS the game (no rnd(), no people, no writes: tests/qa-advisor.test.js proves it by comparing the saved game before and after).
//
//   page side   const raw = await page.evaluate(ADVISOR_PAGE);            // or  run(ADVISOR_PAGE)  with the node harness
//   node side   const a = advise(raw, { history });                       // plain data
//               prompt += render(a);                                      // a few hundred characters
//               const v = vet(a, { kind: "declare", k: "pres" });         // { ok:false, why, instead } when the game would refuse it
//               history.record("fund", before, after)                   // ineffective-repeat guard, see History

const { blocker } = require("./funnel"), { plan, windowWait, NEXT, RANK } = require("./planner");

const OFFICES = ["seat", "ss", "ush", "uss", "gov", "pres"];
const NAME = { seat: "State House", ss: "State Senate", ush: "U.S. House", uss: "U.S. Senate", gov: "Governor", pres: "President" };
const HELD = { "-1": "no office", 0: "State legislator", 3: "State Senator", 4: "U.S. Representative", 5: "U.S. Senator", 1: "Governor", 2: "President" };
const j = x => JSON.stringify(x);
const STEP_KIND = { build: "outreach", gather: "fund", wait: "advance", declare: "declare", campaign: "fund" };

/** Page expression: one read of everything the advisor needs. Pure: every call is a readout the game's own tabs make. */
const ADVISOR_PAGE = `(()=>{const o={q:G.n.q,off:G.off,cap:G.cap,max:slotMax(),cash:G.cash,yr:Y0(),nx:NEXTY(),fo:filingOpen(),appr:(()=>{try{return appr()}catch(e){return null}})(),fav:G.me.fav||0,nid:G.me.nid||0,
 enacted:(G.me.acc||[]).length,camp:G.camp&&!G.camp.dead?{k:G.camp.k,ph:G.camp.ph}:null,live:G.bills.filter(x=>x.sp.id==0&&!x.req&&x.st!='dead'&&x.st!='law').length,rungs:{},inbox:[]};
 for(const k of ${j(OFFICES)}){let a={},l={items:[]},e="",v=0,rd=[];try{rd=ready(k).items.map(i=>({t:i.t,ok:!!i.ok,have:i.have,need:i.need}))}catch(x){}try{a=avail(k,NEXTY())}catch(x){}try{l=legal(k)}catch(x){}try{e=eligP(k)||""}catch(x){}try{v=viab(k).s}catch(x){}
  o.rungs[k]={ok:!!a.ok,why:a.why||"",legal:!!l.ok,bar:l.bar||"",items:(l.items||[]).map(i=>({t:i.t,ok:!!i.ok,have:i.have,need:i.need})),rd,elig:e,v}}
 try{const b=pwBallot();o.poll=b&&b.you!=null?(b.opp>0?b.two:b.you):null}catch(x){}
 try{o.inbox=openI().filter(i=>i.opts&&i.opts.length&&i.k!='sx').slice(0,8).map(i=>({id:i.id,k:i.k,t:String(i.t||'').slice(0,140),opts:i.opts.map(p=>({id:p.id,l:String(p.l||p.t||p.id).slice(0,90),lock:!!p.lock}))}))}catch(x){}
 return o})()`;

// ---------------------------------------------------------------- 1. offices: what is closed, what is waiting, what is work

const CLOSED = { AGE: "below the minimum age", TERM_LIMIT: "a term limit", ELIGIBILITY: "legally ineligible", RESIDENCY: "a residency or citizenship rule" };
/** one office -> { k, name, state, blocker, why, quarters } where state is: held | closed | wait | work | ready */
function office(o, k) {
  const r = o.rungs && o.rungs[k]; if (!r) return { k, name: NAME[k], state: "closed", blocker: "ELIGIBILITY", why: "the game gave no readout" };
  const bl = blocker(r), held = (o.off === 0 && k === "seat") || (o.off === 3 && k === "ss") || (o.off === 4 && k === "ush") || (o.off === 5 && k === "uss") || (o.off === 1 && k === "gov") || (o.off === 2 && k === "pres");
  if (held) return { k, name: NAME[k], state: "held", blocker: "NONE", why: "you hold it" };
  if (CLOSED[bl]) { const bad = (r.items || []).filter(i => !i.ok), why = (r.elig && String(r.elig)) || (bad[0] ? `${bad[0].t}: you have ${bad[0].have}, ${bad[0].need} is needed` : CLOSED[bl]); return { k, name: NAME[k], state: "closed", blocker: bl, why }; }
  const far = !(NEXT[o.off] || []).includes(k) && (r.rd || []).some(i => !i.ok);
  if (far) { const m = r.rd.find(i => !i.ok); return { k, name: NAME[k], state: "far", blocker: "READINESS", why: `beyond your next step: ${m.t} ${m.have}/${m.need}`, quarters: null }; }
  if (bl === "WINDOW") return { k, name: NAME[k], state: "wait", blocker: bl, why: String(r.why || "the election is not yet open"), quarters: windowWait(r, o) };
  if (bl === "NONE") return { k, name: NAME[k], state: "ready", blocker: bl, why: o.fo ? "you may declare now" : "legal; the filing window opens later", quarters: o.fo ? 0 : windowWait({ ok: true }, o) };
  const bad = (r.items || []).filter(i => !i.ok);
  return { k, name: NAME[k], state: "work", blocker: bl, why: bl === "VIABILITY" ? `legal, but the game rates the run ${Math.round(r.v * 100)}% viable (about 65% is needed)` : bad.map(i => i.t).join("; ") || "requirements missing", quarters: null };
}

// ---------------------------------------------------------------- 2. the goal and its plan (the planner's own choice, without an agent attached)

const RATE = { viab: 0.04, cash: 1.5, sig: 20 };
function factsOf(r, o, k) { const bad = (r.items || []).filter(i => !i.ok); return { elig: !r.elig && !bad.some(i => /age|resident|citizen/i.test(i.t)), window: r.ok && o.fo, ballot: !bad.some(i => /signature|fee/i.test(i.t)), viable: r.v >= 0.65, declared: !!(o.camp && o.camp.k === k && !(k === "seat" && o.off >= 0)) }; }
function costOf(r, o) { const bad = (r.items || []).filter(i => !i.ok), gap = bad.length ? 1 + Math.floor(bad.length * 1.5) : 0; return { build: Math.max(0, Math.ceil((0.65 - r.v) / Math.max(0.01, RATE.viab))), gather: gap, wait: windowWait(r, o) }; }
/** the same choice Planner.chooseGoal makes: cheapest route to the best office the character may still reach */
function goalOf(o) {
  const ks = NEXT[o.off] || []; let best = null;
  if (o.camp && ks.includes(o.camp.k) && o.rungs[o.camp.k]) { const k = o.camp.k, r = o.rungs[k]; return { k, pl: plan(factsOf(r, o, k), costOf(r, o)), committed: true }; }
  for (const k of ks) { const r = o.rungs[k]; if (!r) continue; const bl = blocker(r); if (CLOSED[bl]) continue;
    const pl = plan(factsOf(r, o, k), costOf(r, o)); if (!isFinite(pl.quarters)) continue;
    const score = RANK[k] * (0.3 + Math.min(1, r.v + 0.2)) / (pl.quarters + 3); if (!best || score > best.score) best = { k, pl, score }; }
  return best;
}

// ---------------------------------------------------------------- 3. inbox: what each option commits the player to

/** An option is binding when it creates a promise the player may not be able to keep. Mirrors planner.decide, which learned it from BL-039. */
function binding(it, optId, o) {
  const lawmaker = [0, 3, 4, 5].includes(o.off);
  if ((it.k === "con" || it.k === "grp") && optId === "pledge") return "a pledge to act that you will not follow up; a broken one is gossiped to colleagues in every chamber";
  if (it.k === "ask" && (optId === "yes" || optId === "swap") && /back/.test(it.t || "") && !lawmaker) return "a promised vote you cannot cast without a seat in the chamber";
  return "";
}
function inboxAdvice(o) {
  return (o.inbox || []).map(it => {
    const opts = (it.opts || []).map(p => ({ id: p.id, label: p.l, locked: !!p.lock, binds: binding(it, p.id, o) })), open = opts.filter(p => !p.locked), free = open.filter(p => !p.binds), pick = (free[0] || open[0]) || null;
    return { id: it.id, kind: it.k, title: it.t, options: opts, recommend: pick ? pick.id : null, why: !pick ? "every option is locked" : free.length && free.length < open.length ? "avoids a promise you cannot keep" : free.length ? "no option binds you" : "only binding options remain: take the least harmful and keep the promise", avoid: open.filter(p => p.binds).map(p => ({ id: p.id, why: p.binds })) };
  });
}

// ---------------------------------------------------------------- 4. next actions, in the words of the interface

/** UI wording is taken from the current interface (Raise money, Hold town halls, Prepare, Advance a quarter); `fn` is the game call for harness drivers. */
function actionsOf(o, goal, offices) {
  const out = [], push = (kind, ui, why, extra) => out.push({ kind, ui, why, ...extra });
  const g = goal && offices.find(x => x.k === goal.k), step = goal && goal.pl.steps[0];
  if (g && g.state === "ready" && o.fo && !o.camp) push("declare", `Run for ${g.name} (the Run tab; confirm the two-step declaration)`, `${g.name} is legal, viable and the window is open`, { k: g.k, fn: `setRun("${g.k}")` });
  if ((o.cap || 0) >= 1) {
    if (o.camp) { push("fund", "Raise money", "an open campaign needs funds for ads, field work and the filing fee", { fn: "fund()" }); push("debate", "Prepare (debate preparation)", "preparation feeds the debate and the polls", { fn: "prepDebate()" }); }
    else if (g && (g.state === "work" || step === "build" || step === "gather")) push("fund", "Raise money", `${g.name} needs ${g.blocker === "FILING_FEE" ? "the filing fee" : "money and a record"}`, { fn: "fund()" });
    if (o.off >= 0) push("outreach", "Hold town halls", "name recognition and approval move with the district", { fn: "outreach()" });
    if (o.off >= 0 && o.off !== 2 && o.live < 3) push("file", "Introduce a bill (Legislation tab)", "enacted laws are a prerequisite for higher office and the record for every later election", { fn: "file(...)" });
  }
  push("advance", "Advance a quarter", g && g.state === "wait" ? `${g.name}: ${g.why}; nothing else changes the calendar` : "when no slot is left or nothing above helps", { fn: "tick(1)" });
  return out;
}

// ---------------------------------------------------------------- the advice

/** raw: the ADVISOR_PAGE readout. opts.history: a History, to flag actions already tried without effect. */
function advise(raw, opts = {}) {
  const o = raw || {}, offices = OFFICES.map(k => office(o, k)), g = goalOf(o), actions = actionsOf(o, g, offices);
  const a = { q: o.q, year: o.yr, office: HELD[o.off] || "unknown", slots: o.cap, cash: o.cash, window: !!o.fo, campaign: o.camp,
    offices, closed: offices.filter(x => x.state === "closed"), reachable: offices.filter(x => ["wait", "work", "ready"].includes(x.state)),
    goal: g ? { k: g.k, name: NAME[g.k], steps: g.pl.steps, quarters: g.pl.quarters, committed: !!g.committed, missing: ((o.rungs[g.k] || {}).rd || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need })) } : null,
    inbox: inboxAdvice(o), actions };
  if (opts.history) a.actions = a.actions.map(x => opts.history.stale(x.kind) ? { ...x, stale: true, why: `${x.why} (tried ${opts.history.count(x.kind)} times in a row without changing the game: skip it)` } : x);
  return a;
}

/** Check one proposal from a language model against the advice. { kind: "declare"|"fund"|"outreach"|"file"|"advance"|"answer", k?, id?, option? } -> { ok, why?, instead? } */
function vet(a, p) {
  if (!p) return { ok: false, why: "no proposal" };
  if (p.kind === "declare" || p.kind === "run") { const x = a.offices.find(o => o.k === p.k); if (!x) return { ok: false, why: `unknown office ${p.k}`, instead: a.goal && a.goal.k };
    if (x.state === "closed") return { ok: false, why: `${x.name} is closed to you: ${x.why}`, instead: a.goal ? a.goal.k : "advance" };
    if (x.state === "held") return { ok: false, why: `you already hold ${x.name}`, instead: a.goal ? a.goal.k : "advance" };
    if (x.state === "wait") return { ok: false, why: `${x.name}: ${x.why} (about ${x.quarters} quarters)`, instead: "advance" };
    if (x.state === "work") return { ok: false, why: `${x.name} is not yet fileable: ${x.why}`, instead: a.goal ? STEP_KIND[a.goal.steps[0]] || "advance" : "advance" };
    if (x.state === "far") return { ok: false, why: `${x.name} is ${x.why}`, instead: a.goal ? a.goal.k : "advance" };
    if (a.campaign && !(a.campaign.k === "seat" && a.office !== "no office")) return { ok: false, why: "a campaign is already running", instead: "fund" }; return { ok: true }; }
  if (p.kind === "answer") { const it = a.inbox.find(i => i.id === p.id); if (!it) return { ok: false, why: `no open item ${p.id}` };
    const op = it.options.find(x => x.id === p.option); if (!op) return { ok: false, why: `item ${p.id} has no option ${p.option}` }; if (op.locked) return { ok: false, why: `option ${p.option} is locked`, instead: it.recommend };
    if (op.binds && it.recommend !== p.option) return { ok: false, why: op.binds, instead: it.recommend }; return { ok: true }; }
  const x = a.actions.find(y => y.kind === p.kind); if (!x) return { ok: false, why: `${p.kind} is not available now`, instead: "advance" };
  if (x.stale) return { ok: false, why: "already tried repeatedly without effect", instead: "advance" }; return { ok: true };
}

/** Compact prompt block. Stable wording, no markdown tables, a few hundred characters. */
function render(a, max = 12) {
  const L = [`Quarter ${a.q} (${a.year}). You are: ${a.office}. Schedule slots left: ${a.slots}. Campaign funds: $${Math.round(a.cash || 0).toLocaleString("en-US")}.`];
  const nope = a.offices.filter(x => x.state === "closed" || x.state === "far"); if (nope.length) L.push("Not available (do not try): " + nope.map(x => `${x.name} (${x.why})`).join("; ") + ".");
  const w = a.offices.filter(x => ["wait", "work", "ready"].includes(x.state)); if (w.length) L.push("Reachable: " + w.map(x => `${x.name} [${x.state}${x.quarters ? ` ~${x.quarters}q` : ""}: ${x.why}]`).join("; ") + ".");
  if (a.goal) L.push(`Best route: ${a.goal.name} via ${a.goal.steps.join(" > ") || "declare now"} (about ${a.goal.quarters} quarters)${a.goal.missing.length ? "; missing: " + a.goal.missing.map(i => `${i.t} ${i.have}/${i.need}`).join(", ") : ""}.`);
  for (const it of a.inbox) L.push(`Open item ${it.id} (${it.kind}) "${it.title}": choose ${it.recommend}` + (it.avoid.length ? `; avoid ${it.avoid.map(x => x.id).join(", ")} (${it.avoid[0].why})` : "") + ".");
  L.push("Useful now: " + a.actions.slice(0, max).map(x => x.stale ? `${x.ui} [skip: no effect]` : x.ui).join("; ") + ".");
  return L.join("\n");
}

/** Ineffective-repeat guard. record(kind, fingerprintBefore, fingerprintAfter) after each action; stale(kind) when the last `n` tries of that kind left the game unchanged. */
class History {
  constructor(n = 2) { this.n = n; this.log = []; }
  record(kind, before, after) { this.log.push({ kind, same: before === after }); if (this.log.length > 40) this.log.shift(); }
  count(kind) { let c = 0; for (let i = this.log.length - 1; i >= 0 && this.log[i].kind === kind && this.log[i].same; i--) c++; return c; }
  stale(kind) { return this.count(kind) >= this.n; }
}

/** harness helper: node-side `run` (g.run) -> advice */
function adviseWith(run, opts) { return advise(run(ADVISOR_PAGE), opts); }

module.exports = { ADVISOR_PAGE, advise, adviseWith, vet, render, History, office, goalOf, inboxAdvice, binding, OFFICES, NAME };
