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
 enacted:(G.me.acc||[]).length,cit:!!(G.me.cit&&!G.me.held),run:G.run,camp:G.camp&&!G.camp.dead?{k:G.camp.k,ph:G.camp.ph,fl:!!G.camp.fl}:null,live:G.bills.filter(x=>x.sp.id==0&&!x.req&&x.st!='dead'&&x.st!='law').length,rungs:{},inbox:[]};
 for(const k of ${j(OFFICES)}){let a={},l={items:[]},e="",v=0,rd=[];try{rd=ready(k).items.map(i=>({t:i.t,ok:!!i.ok,have:i.have,need:i.need}))}catch(x){}try{a=avail(k,NEXTY())}catch(x){}try{l=legal(k)}catch(x){}try{e=eligP(k)||""}catch(x){}let vi=[];try{const w=viab(k);v=w.s;vi=(w.items||[]).map(i=>({t:i.t,have:i.have,need:i.need,fr:i.fr}))}catch(x){}
  o.rungs[k]={ok:!!a.ok,why:a.why||"",legal:!!l.ok,bar:l.bar||"",items:(l.items||[]).map(i=>({t:i.t,ok:!!i.ok,have:i.have,need:i.need})),rd,vi,elig:e,v}}
 try{const b=pwBallot();o.poll=b&&b.you!=null?(b.opp>0?b.two:b.you):null}catch(x){}
 try{o.inbox=openI().filter(i=>i.opts&&i.opts.length).slice(0,10).map(i=>({id:i.id,k:i.k,t:String(i.t||'').slice(0,140),opts:i.opts.map(p=>({id:p.id,l:String(p.l||p.t||p.id).slice(0,90),lock:!!p.lock}))}))}catch(x){}
 return o})()`;

// ---------------------------------------------------------------- 1. offices: what is closed, what is waiting, what is work

/** quarters until filing reopens: the window is the first quarter of an election year, or any time before one (candidacy.js filingOpen) */
const reopen = o => 4 - ((o.q || 0) % 4);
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
  if (bl === "NONE") return { k, name: NAME[k], state: "ready", blocker: bl, why: o.fo ? "you may declare now" : "legal; the filing window opens later", quarters: o.fo ? 0 : reopen(o) };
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
// Story decisions (k "sx", e.g. the out-of-office menu) have option ids the game never ranks. A lever table, read off the option labels, says which measure of a candidacy
// an option feeds; it is a heuristic and is reported as such (`ranked`), never as the game's own answer.
const LEVER = { party: "allies", camp: "allies", adv: "org", door: "org", vol: "org", paper: "nid", speak: "nid", press: "nid", walk: "nid", fund: "funds" };
const leverOf = id => LEVER[id] || (/^proj/.test(id) ? "nid" : null);
const VI_LEVER = [[/name recognition/i, "nid"], [/volunteer/i, "org"], [/party colleagues|colleagues who back/i, "allies"], [/campaign funds|funds/i, "funds"], [/signature/i, "sig"], [/filing fee/i, "funds"]];
const lever = t => { for (const [re, l] of VI_LEVER) if (re.test(t)) return l; return null; };

function inboxAdvice(o, goalRung) {
  const need = {}; for (const i of (goalRung && goalRung.vi) || []) { const l = lever(i.t); if (l && i.fr != null) need[l] = Math.min(need[l] == null ? 9 : need[l], i.fr); }
  return (o.inbox || []).map(it => {
    const opts = (it.opts || []).map(p => ({ id: p.id, label: p.l, locked: !!p.lock, binds: binding(it, p.id, o), lever: it.k === "sx" ? leverOf(p.id) : null })), open = opts.filter(p => !p.locked), free = open.filter(p => !p.binds);
    let pool = free.length ? free : open, ranked = false, why;
    if (it.k === "sx") { const work = pool.filter(p => p.id !== "ign"); if (work.length) pool = work;
      const lv = pool.filter(p => p.lever && need[p.lever] != null && need[p.lever] < 1).sort((a, b) => need[a.lever] - need[b.lever]);
      if (lv.length) { pool = lv; ranked = true; why = `feeds your weakest requirement (${lv[0].lever}: ${Math.round(need[lv[0].lever] * 100)}% of the way)`; } else why = "the game does not rank these options; the first one that is not 'skip' is offered"; }
    const pick = pool[0] || null;
    return { id: it.id, kind: it.k, title: it.t, options: opts, recommend: pick ? pick.id : null, ranked, why: !pick ? "every option is locked" : why || (free.length && free.length < open.length ? "avoids a promise you cannot keep" : free.length ? "no option binds you" : "only binding options remain: take the least harmful and keep the promise"), avoid: open.filter(p => p.binds).map(p => ({ id: p.id, why: p.binds })) };
  });
}

// ---------------------------------------------------------------- 4. requirements, filing, next actions, in the words of the interface

// what each unmet requirement is worked on with: the interface's own button text, a regular expression for the control name (for observe()), and where it lives
const HOW = {
  sig: { kind: "sign", ui: "Collect petition signatures", match: "^Collect petition signatures", tab: "Run", fn: "balDrive(k)", why: "each slot gathers valid signatures; staff and name recognition make a slot go further" },
  funds: { kind: "fund", ui: "Raise money", match: "^(Raise money|Fundraise)", tab: "Run", fn: "fund()", why: "campaign funds pay the filing fee and the campaign" },
  nid: { kind: "outreach", ui: "Hold town halls", match: "^Hold town halls", tab: "Office", fn: "outreach()", why: "name recognition rises with visible work in the district" },
  org: { kind: "story", ui: "an out-of-office option that builds a volunteer organization (advocacy coalition, door-to-door)", match: "", tab: "Stories", why: "volunteers come from organizing work, not from money" },
  allies: { kind: "negotiate", ui: "Talk to colleagues about a live bill (Legislature tab) or work the county party (Stories)", match: "", tab: "Legislature", why: "allies are made by working with colleagues of your party" },
  laws: { kind: "file", ui: "Introduce a bill (Legislation tab)", match: "^(Introduce|File) ", tab: "Legislation", fn: "file(...)", why: "enacted laws are a prerequisite and the record for every later election" },
  years: { kind: "advance", ui: "Advance a quarter", match: "^Advance a quarter", tab: "Office", fn: "tick(1)", why: "time in office only passes" },
  standing: { kind: "negotiate", ui: "Talk to colleagues about a live bill (Legislature tab)", match: "", tab: "Legislature", why: "standing with party leaders comes from supporting and passing party business" },
  age: { kind: "advance", ui: "Advance a quarter", match: "^Advance a quarter", tab: "Office", fn: "tick(1)", why: "age cannot be changed, only waited out" } };
const REQ_LEVER = [[/signature/i, "sig"], [/filing fee|campaign funds|funds/i, "funds"], [/name recognition|national name/i, "nid"], [/volunteer/i, "org"], [/party colleagues|colleagues who back|allies/i, "allies"], [/laws/i, "laws"],
  [/years in public office|years/i, "years"], [/standing with/i, "standing"], [/minimum age|age/i, "age"]];
const reqLever = t => { for (const [re, l] of REQ_LEVER) if (re.test(t)) return l; return null; };

/** the goal's unmet requirements, most behind first, each with the control that works on it */
function requirementsOf(o, k) {
  const r = (o.rungs && o.rungs[k]) || {}, rows = [];
  for (const i of r.items || []) rows.push({ source: "legal", t: i.t, have: i.have, need: i.need, ok: !!i.ok, fr: i.ok ? 1 : 0 });
  for (const i of r.vi || []) rows.push({ source: "viability", t: i.t, have: i.have, need: i.need, ok: i.fr == null ? true : i.fr >= 1, fr: i.fr == null ? 1 : i.fr });
  if (!(r.vi || []).length) for (const i of r.rd || []) rows.push({ source: "readiness", t: i.t, have: i.have, need: i.need, ok: !!i.ok, fr: i.ok ? 1 : (Number(i.need) > 0 ? Math.min(1, Number(i.have) / Number(i.need) || 0) : 0) });
  const out = o.off < 0 ? { allies: { kind: "story", ui: "In Stories, work the county party committees or a colleague's race", tab: "Stories", why: "allies are made by working for your party before you hold a seat" },
    nid: { kind: "story", ui: "In Stories, write for the local paper or start a community project", tab: "Stories", why: "name recognition comes from visible local work" } } : {};
  return rows.filter(x => !x.ok).sort((a, b) => a.fr - b.fr).map(x => { const l = reqLever(x.t), h = l && (out[l] || HOW[l]); return { ...x, lever: l, how: h ? { kind: h.kind, ui: h.ui, tab: h.tab, why: h.why } : null }; });
}

/** where the filing stands for the goal office: window, route, and the two-step declaration the interface asks for */
function filingOf(o, g, goal) {
  if (!g) return null; const r = (o.rungs && o.rungs[g.k]) || {}, sig = (r.items || []).find(i => /signature|petition/i.test(i.t)), fee = (r.items || []).find(i => /filing fee|ballot access/i.test(i.t));
  return { office: g.name, open: !!o.fo, nextElectionYear: o.nx, quartersToWindow: o.fo ? 0 : g.state === "wait" ? g.quarters : reopen(o), declared: !!(o.camp && o.camp.k === g.k), filed: !!(o.camp && o.camp.fl),
    route: sig && !sig.ok ? "petition" : fee && !fee.ok ? "fee" : sig || fee ? "met" : "none", needs: [sig, fee].filter(Boolean).map(i => ({ t: i.t, have: i.have, need: i.need, ok: !!i.ok })),
    steps: [{ ui: "Declare candidacy…", match: "^(Declare candidacy|Seek re-election)" }, { ui: "File as a candidate", match: "^File as a candidate" }] };
}

/** `fn` is the game call for harness drivers; `match` is a regular expression source for the control's visible name. */
function actionsOf(o, goal, offices, reqs) {
  const out = [], push = (kind, ui, why, extra) => out.push({ kind, ui, why, ...extra });
  const g = goal && offices.find(x => x.k === goal.k), r = g && o.rungs[g.k], step = goal && goal.pl.steps[0];
  const canSwitch = !o.camp || o.camp.k === "seat" && o.off >= 0 && o.camp.ph !== "gen";
  const sigNeed = reqs.find(x => x.lever === "sig"), declareOk = g && canSwitch && o.fo && (g.state === "ready" || (g.blocker === "VIABILITY" && r && r.v >= 0.4));
  if (declareOk) push("declare", `Declare candidacy for ${g.name} (Run tab), then File as a candidate`, g.state === "ready" ? `${g.name} is legal and the window is open` : `${g.name} is legal and the window is open, but the game rates the run ${Math.round(r.v * 100)}% viable; it can be filed now and is likelier to lose`, { k: g.k, match: "^(Declare candidacy|Seek re-election)", tab: "Run", fn: `setRun("${g.k}")` });
  if ((o.cap || 0) >= 1) {
    if (sigNeed && g && (g.state !== "closed")) push("sign", HOW.sig.ui, `${g.name} needs ${sigNeed.need} (have ${sigNeed.have}); ${HOW.sig.why}`, { k: g.k, match: HOW.sig.match, tab: "Run", fn: `balDrive("${g.k}")` });
    if (o.camp) { push("fund", "Raise money", "an open campaign needs funds for ads, field work and the filing fee", { match: HOW.funds.match, tab: "Run", fn: "fund()" }); push("debate", "Prepare (debate preparation)", "preparation feeds the debate and the polls", { match: "^Prepare", tab: "Office", fn: "prepDebate()" }); }
    else if (g && (g.state === "work" || step === "build" || step === "gather") && !(sigNeed && !reqs.some(x => x.lever === "funds"))) push("fund", "Raise money", `${g.name} needs ${g.blocker === "FILING_FEE" ? "the filing fee" : "money and a record"}`, { match: HOW.funds.match, tab: "Run", fn: "fund()" });
    if (o.off >= 0) push("outreach", "Hold town halls", HOW.nid.why, { match: HOW.nid.match, tab: "Office", fn: "outreach()" });
    if (o.off >= 0 && o.off !== 2 && o.live < 3) push("file", HOW.laws.ui, HOW.laws.why, { match: HOW.laws.match, tab: "Legislation", fn: "file(...)" });
  }
  push("advance", "Advance a quarter", g && g.state === "wait" ? `${g.name}: ${g.why}; nothing else changes the calendar` : "when no slot is left or nothing above helps", { match: HOW.years.match, tab: "Office", fn: "tick(1)" });
  return out;
}

/** a short ordered list a person (or a model) can follow: what matters first, and why */
function prioritiesOf(a) {
  const P = [], open = a.inbox.filter(i => i.recommend && i.options.some(x => x.id !== "ign")); if (open.length) P.push({ do: "decide", what: `${open.length} open decision(s)`, why: "they expire and some commit you to promises" });
  if (!a.goal) { P.push({ do: "advance", what: "no office is reachable yet", why: a.closed.length ? `${a.closed[0].name}: ${a.closed[0].why}` : "wait for the calendar" }); return P; }
  const f = a.filing, req = a.requirements[0];
  if (f && f.declared && !f.filed) P.push({ do: "file", what: `file for ${a.goal.name}`, why: "a declared candidate who misses the filing period loses the election" });
  else if (f && f.quartersToWindow > 0) P.push({ do: "prepare", what: `the ${a.goal.name} window opens in about ${f.quartersToWindow} quarter(s)`, why: "build the weakest requirement now" });
  if (req) P.push({ do: req.how ? req.how.kind : "advance", what: `${req.t}: ${req.have} of ${req.need}`, why: req.how ? req.how.ui : "only time changes this" });
  if (a.actions.some(x => x.kind === "declare")) P.push({ do: "declare", what: `declare for ${a.goal.name}`, why: "the window is open and the run is legal" });
  return P;
}

// ---------------------------------------------------------------- the advice

/** raw: the ADVISOR_PAGE readout. opts.history: a History, to flag actions already tried without effect. */
function advise(raw, opts = {}) {
  const o = raw || {}, offices = OFFICES.map(k => office(o, k)), g = goalOf(o), gr = g && o.rungs && o.rungs[g.k], reqs = g ? requirementsOf(o, g.k) : [], actions = actionsOf(o, g, offices, reqs);
  const a = { q: o.q, year: o.yr, office: HELD[o.off] || "unknown", citizen: !!o.cit, slots: o.cap, cash: o.cash, window: !!o.fo, campaign: o.camp,
    offices, closed: offices.filter(x => x.state === "closed"), reachable: offices.filter(x => ["wait", "work", "ready"].includes(x.state)),
    goal: g ? { k: g.k, name: NAME[g.k], steps: g.pl.steps, quarters: g.pl.quarters, committed: !!g.committed, viability: gr ? gr.v : null, missing: ((o.rungs[g.k] || {}).rd || []).filter(i => !i.ok).map(i => ({ t: i.t, have: i.have, need: i.need })) } : null,
    requirements: reqs, filing: filingOf(o, g && offices.find(x => x.k === g.k), g), inbox: inboxAdvice(o, gr), actions };
  a.priorities = prioritiesOf(a);
  if (opts.history) a.actions = a.actions.map(x => opts.history.stale(x.kind) ? { ...x, stale: true, why: `${x.why} (tried ${opts.history.count(x.kind)} times in a row without changing the game: skip it)` } : x);
  return a;
}

/** Check one proposal from a language model against the advice. { kind: "declare"|"fund"|"outreach"|"file"|"advance"|"answer", k?, id?, option? } -> { ok, why?, instead? } */
/** the game's setRun refuses a different race once this year's filing deadline has passed (candidacy.js filingOpen); only a sitting member's own seat is exempt, because it is already their running office */
const qs = n => n + " quarter" + (n === 1 ? "" : "s");
function late(a, x) { if (a.window || (x.k === "seat" && a.office !== "no office")) return null; return { ok: false, why: `${x.name}: the filing deadline for this year's election has passed${x.quarters ? ` (the window reopens in about ${qs(x.quarters)})` : ""}`, instead: "advance" }; }
function vet(a, p) {
  if (!p) return { ok: false, why: "no proposal" };
  if (p.kind === "declare" || p.kind === "run") { const x = a.offices.find(o => o.k === p.k); if (!x) return { ok: false, why: `unknown office ${p.k}`, instead: a.goal && a.goal.k };
    if (x.state === "closed") return { ok: false, why: `${x.name} is closed to you: ${x.why}`, instead: a.goal ? a.goal.k : "advance" };
    if (x.state === "held") return { ok: false, why: `you already hold ${x.name}`, instead: a.goal ? a.goal.k : "advance" };
    if (x.state === "wait") return { ok: false, why: `${x.name}: ${x.why} (about ${qs(x.quarters)})`, instead: "advance" };
    if (x.state === "work" && x.blocker === "VIABILITY" && a.actions.some(y => y.kind === "declare" && y.k === x.k)) return a.campaign && !(a.campaign.k === "seat" && a.office !== "no office" && a.campaign.ph !== "gen") ? { ok: false, why: "a campaign is already running", instead: "fund" } : late(a, x) || { ok: true, warn: x.why };
    if (x.state === "work") return { ok: false, why: `${x.name} is not yet fileable: ${x.why}`, instead: a.goal ? STEP_KIND[a.goal.steps[0]] || "advance" : "advance" };
    if (x.state === "far") return { ok: false, why: `${x.name} is ${x.why}`, instead: a.goal ? a.goal.k : "advance" };
    if (a.campaign && !(a.campaign.k === "seat" && a.office !== "no office" && a.campaign.ph !== "gen")) return { ok: false, why: "a campaign is already running", instead: "fund" }; return late(a, x) || { ok: true }; }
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
  const shown = a.requirements.slice(0, 4);
  if (a.goal) {
    // The Unmet line names the missing items again with the control that fixes each one; do not make the
    // prompt carry the same figures twice. Anything the Unmet line does not show is still listed here.
    const miss = shown.length ? a.goal.missing.filter(i => !shown.some(x => x.t === i.t)) : a.goal.missing;
    L.push(`Best route: ${a.goal.name} via ${a.goal.steps.join(" > ") || "declare now"} (about ${a.goal.quarters} quarters)${miss.length ? "; missing: " + miss.map(i => `${i.t} ${i.have}/${i.need}`).join(", ") : ""}.`);
  }
  if (shown.length) L.push("Unmet for " + a.goal.name + ": " + shown.map(x => `${x.t} ${x.have}/${x.need}${x.how ? ` -> ${x.how.ui}` : ""}`).join("; ") + ".");
  if (a.filing) L.push(`Filing for ${a.filing.office}: window ${a.filing.open ? "OPEN" : `closed (about ${a.filing.quartersToWindow} quarters; next election ${a.filing.nextElectionYear})`}${a.filing.declared ? "; you have declared" + (a.filing.filed ? " and filed" : " but not yet filed") : ""}${a.filing.route !== "none" ? `; route: ${a.filing.route}` : ""}.`);
  const whySeen = new Set();
  for (const it of a.inbox) {
    let caution = "";
    if (it.avoid.length) { const why = it.avoid[0].why, once = whySeen.has(why); whySeen.add(why); caution = `; avoid ${it.avoid.map(x => x.id).join(", ")} (${once ? "same reason as above" : why})` }
    L.push(`Open item ${it.id} (${it.kind}) "${it.title}": ${it.ranked ? "choose" : it.kind === "sx" ? "suggested" : "choose"} ${it.recommend}` + caution + ".");
  }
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

/** Map the advice onto the controls ChatGPT's observe() lists ({id,name,tag,visible,obstructed}): which control to click for each recommendation, best first. */
function suggestControls(a, controls) {
  const esc = t => String(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), live = (controls || []).filter(c => c.tag === "button" || c.tag === "a" || !c.tag), out = [];
  const find = re => live.find(c => re.test(String(c.name || "").trim()) && !c.obstructed);
  for (const it of a.inbox) { if (!it.recommend) continue; const o = it.options.find(x => x.id === it.recommend), c = o && find(new RegExp("^" + esc(String(o.label).slice(0, 40)))); if (c) out.push({ kind: "answer", item: it.id, option: it.recommend, id: c.id, name: c.name, why: it.why }); }
  for (const x of a.actions) { if (x.stale || !x.match) continue; const c = find(new RegExp(x.match, "i")); if (c) out.push({ kind: x.kind, id: c.id, name: c.name, why: x.why, tab: x.tab }); }
  return out;
}

/** harness helper: node-side `run` (g.run) -> advice */
function adviseWith(run, opts) { return advise(run(ADVISOR_PAGE), opts); }

module.exports = { ADVISOR_PAGE, suggestControls, leverOf, HOW, requirementsOf, filingOf, advise, adviseWith, vet, render, History, office, goalOf, inboxAdvice, binding, OFFICES, NAME };
