"use strict";
// Planner advisor (tools/qa/lab/advisor.js): the deterministic half of hybrid playtesting. The advisor must never approve what the game refuses,
// must read the game without changing it, and must keep binding promises out of a language model's reach.
const test = require("node:test"), assert = require("node:assert/strict");
const { Bot } = require("../tools/qa/play/bot.js"), A = require("../tools/qa/lab/advisor.js");

function career(st, pt, sd, q) { const b = new Bot({ st, pt, sd, start: "office", se: "comp" }, { label: "advisor" }); for (let i = 0; i < q; i++) b.tick(); return b; }
const raw = (over = {}) => ({ q: 20, off: 0, cap: 4, max: 4, cash: 5000, yr: 2032, nx: 2032, fo: true, camp: null, live: 1, enacted: 3, rungs: {}, inbox: [], ...over });
const rung = (over = {}) => ({ ok: true, why: "", legal: true, bar: "", items: [], rd: [], elig: "", v: 0.8, ...over });

test("advisor reads the game without changing it (saved state and random stream)", () => {
  const b = career("OH", "D", 1, 14), before = b.g.run("JSON.stringify(G)"), r0 = b.g.run("R");
  const a = A.adviseWith(e => b.g.run(e));
  assert.equal(b.g.run("JSON.stringify(G)"), before, "G changed while advising"); assert.equal(b.g.run("R"), r0, "the random stream moved while advising");
  assert.equal(a.offices.length, 6); assert.ok(a.actions.some(x => x.kind === "advance"), "advancing is always an option");
});

test("a changed game changes the advice (the page expression is not a constant)", () => {
  const b = career("OH", "D", 1, 14), x = A.adviseWith(e => b.g.run(e)); b.g.run("tick(8)"); const y = A.adviseWith(e => b.g.run(e));
  assert.notEqual(x.q, y.q); assert.notEqual(A.render(x), A.render(y));
});

test("offices: age, term limit and residency are CLOSED; an election that is not open is WAIT; a missing fee is WORK; far rungs are FAR; legal and open is READY", () => {
  const o = raw({ off: 0, rungs: {
    seat: rung({ ok: true }), ss: rung({ ok: false, why: "State Senate seats are not on the ballot in 2032; the next election is 2034." }),
    ush: rung({ items: [{ t: "Filing fee", ok: false, have: "$0", need: "$3,500" }], rd: [{ t: "Laws", ok: true }] }),
    uss: rung({ elig: "you must be 30 to run for U.S. Senate", items: [{ t: "Minimum age", ok: false, have: "26", need: "30" }] }),
    gov: rung({ elig: "you have served the two terms the limit allows", ok: false }), pres: rung({ rd: [{ t: "Years in public office", ok: false, have: "1.8", need: 9 }] }) } });
  const a = A.advise(o), st = Object.fromEntries(a.offices.map(x => [x.k, x.state]));
  assert.deepEqual(st, { seat: "held", ss: "wait", ush: "work", uss: "closed", gov: "closed", pres: "far" });
  assert.equal(a.offices.find(x => x.k === "uss").blocker, "AGE"); assert.equal(a.offices.find(x => x.k === "gov").blocker, "TERM_LIMIT");
  assert.ok(a.offices.find(x => x.k === "ss").quarters >= 1, "the wait is measured in quarters");
  const ready = A.advise(raw({ off: 0, rungs: { seat: rung(), ss: rung(), ush: rung(), uss: rung(), gov: rung(), pres: rung() } }));
  assert.equal(ready.offices.find(x => x.k === "ush").state, "ready"); assert.equal(A.vet(ready, { kind: "declare", k: "ush" }).ok, true);
});

test("vet refuses every blocked office with the game's own reason and names what to do instead", () => {
  const o = raw({ rungs: { seat: rung(), ss: rung({ ok: false, why: "next election is 2034." }), ush: rung({ items: [{ t: "Filing fee", ok: false }] }), uss: rung({ elig: "you must be 30 to run for U.S. Senate", items: [{ t: "Minimum age", ok: false }] }), gov: rung(), pres: rung({ rd: [{ t: "Years", ok: false, have: 1, need: 9 }] }) } });
  const a = A.advise(o);
  for (const k of ["ss", "ush", "uss", "pres"]) { const v = A.vet(a, { kind: "declare", k }); assert.equal(v.ok, false, k + " must be refused"); assert.ok(v.why.length > 10 && v.instead, k + ": " + j(v)); }
  assert.match(A.vet(a, { kind: "declare", k: "uss" }).why, /closed to you: you must be 30/); assert.equal(A.vet(a, { kind: "declare", k: "nowhere" }).ok, false);
  const camp = A.advise({ ...o, camp: { k: "gov", ph: 1 } }); assert.match(A.vet(camp, { kind: "declare", k: "gov" }).why, /already running/);
});
test("the advisor offers an eligible switch from automatic reelection before nomination only", () => {
  const rungs = { ush: rung({ v: 0.5 }) };
  const primary = A.advise(raw({ rungs, camp: { k: "seat", ph: "prim" } }));
  assert.ok(primary.actions.some(a => a.kind === "declare" && a.k === "ush"));
  assert.equal(A.vet(primary, { kind: "declare", k: "ush" }).ok, true);
  const nominated = A.advise(raw({ rungs: { ush: rung() }, camp: { k: "seat", ph: "gen" } }));
  assert.equal(nominated.actions.some(a => a.kind === "declare"), false);
  assert.match(A.vet(nominated, { kind: "declare", k: "ush" }).why, /already running/);
});
const j = x => JSON.stringify(x);

test("promise discipline: pledges to constituents and groups and unkeepable vote promises are named and avoided; locked options never recommended", () => {
  const inbox = [{ id: 1, k: "con", t: "A resident asks you to act on roads", opts: [{ id: "pledge", l: "Pledge to act", lock: false }, { id: "help", l: "Help", lock: false }, { id: "ign", l: "Ignore", lock: false }] },
    { id: 2, k: "grp", t: "A group asks for a pledge", opts: [{ id: "pledge", l: "Pledge", lock: false }, { id: "hear", l: "Hear them out", lock: false }] },
    { id: 3, k: "ask", t: "A colleague asks you to back their bill", opts: [{ id: "yes", l: "Promise your vote", lock: false }, { id: "no", l: "Decline", lock: false }] },
    { id: 4, k: "con", t: "Only binding left", opts: [{ id: "pledge", l: "Pledge", lock: false }, { id: "help", l: "Help", lock: true }] }];
  const out = A.advise(raw({ off: -1, inbox })), by = Object.fromEntries(out.inbox.map(i => [i.id, i]));
  assert.equal(by[1].recommend, "help"); assert.deepEqual(by[1].avoid.map(x => x.id), ["pledge"]);
  assert.equal(by[2].recommend, "hear"); assert.equal(by[3].recommend, "no", "without a seat a promised vote cannot be cast"); assert.equal(by[4].recommend, "pledge", "a binding option is taken only when nothing else is open");
  assert.equal(A.vet(out, { kind: "answer", id: 1, option: "pledge" }).ok, false); assert.equal(A.vet(out, { kind: "answer", id: 1, option: "help" }).ok, true); assert.equal(A.vet(out, { kind: "answer", id: 4, option: "help" }).ok, false, "locked option");
  const holder = A.advise(raw({ off: 0, inbox: [inbox[2]] })); assert.equal(holder.inbox[0].recommend, "yes", "a legislator can cast the vote they promise");
});

test("ineffective repeats are flagged after two unchanged tries and cleared by a change", () => {
  const h = new A.History(2), o = raw({ cap: 2, camp: { k: "gov", ph: 1 }, rungs: { gov: rung() } });
  assert.ok(!A.advise(o, { history: h }).actions.find(x => x.kind === "fund").stale);
  h.record("fund", "s1", "s1"); h.record("fund", "s1", "s1");
  const a = A.advise(o, { history: h }), f = a.actions.find(x => x.kind === "fund"); assert.equal(f.stale, true); assert.equal(A.vet(a, { kind: "fund" }).ok, false);
  assert.match(A.render(a), /Raise money \[skip: no effect\]/); h.record("fund", "s1", "s2"); assert.equal(h.stale("fund"), false);
});

/** what the game itself allows right now (candidacy.js and career.js setRun): the advisor is checked against this, never against its own readout */
const gameAllows = (b, k) => b.g.run(`(()=>{try{return !!(avail(__qaData.k,NEXTY()).ok&&legal(__qaData.k).ok&&!eligP(__qaData.k)&&filingOpen())}catch(e){return false}})()`, { k });

test("agreement with the game, approvals: across guided citizen careers the advisor never approves a declaration the game refuses, and it does approve some", () => {
  const { AdvisorAgent } = require("../tools/qa/lab/advisor-agent.js"); let checked = 0, approved = 0; const bad = [];
  const cohort = [["OH", "R", 314], ["TX", "R", 2], ["PA", "D", 3], ["OH", "D", 8], ["CA", "D", 12], ["WI", "R", 17]];
  for (const [st, pt, sd] of cohort) {
    const b = new Bot({ st, pt, sd, start: "citizen", se: "comp" }, { label: "advisor-citizen" }), ag = new AdvisorAgent(b);
    for (let q = 0; q < 40; q++) { const a = A.adviseWith(e => b.g.run(e));
      for (const k of A.OFFICES) { const v = A.vet(a, { kind: "declare", k }); checked++; if (v.ok) { approved++; if (!gameAllows(b, k)) bad.push(`${st}${pt}${sd} q${a.q} ${k}`); } }
      ag.quarter(q); b.tick(); }
  }
  assert.deepEqual(bad, [], "approved but refused by the game"); assert.equal(checked, cohort.length * 40 * A.OFFICES.length);
  assert.ok(approved >= 3, "the check is not vacuous: the advisor approved " + approved + " declarations (measured 7)");
});

test("agreement with the game, closed offices: a 22-year-old's closed offices are refused by the game, and the advisor does report some", () => {
  const b = new Bot({ st: "OH", pt: "D", sd: 5, start: "office", se: "comp", age: 22 }, { label: "advisor-young" }); for (let i = 0; i < 4; i++) b.tick();
  let closed = 0; const bad = [];
  for (let q = 0; q < 10; q++) { b.tick(); const a = A.adviseWith(e => b.g.run(e));
    for (const k of A.OFFICES) if (a.offices.find(x => x.k === k).state === "closed") { closed++; if (gameAllows(b, k)) bad.push(`q${a.q} ${k}`); } }
  assert.deepEqual(bad, [], "reported closed while the game allows it"); assert.ok(closed >= 20, "the check is not vacuous: " + closed + " closed offices seen (measured 44)");
});

test("vet refuses a new race after this year's filing deadline, as the game does; a sitting member's own seat is exempt (found by the batch 027 read of qa-advisor.test.js)", () => {
  const rungs = { seat: rung(), ss: rung(), ush: rung(), uss: rung(), gov: rung(), pres: rung() };
  const late = A.advise(raw({ off: 0, fo: false, rungs })), v = A.vet(late, { kind: "declare", k: "ush" });
  assert.equal(v.ok, false); assert.match(v.why, /filing deadline for this year's election has passed/); assert.equal(v.instead, "advance");
  assert.equal(A.vet(A.advise(raw({ off: 0, fo: true, rungs })), { kind: "declare", k: "ush" }).ok, true, "open window: approved");
  assert.equal(A.vet(late, { kind: "declare", k: "seat" }).ok, false, "holding the seat: held, not declarable");
  const cit = A.advise(raw({ off: -1, cit: true, fo: false, rungs: { seat: rung({ v: 0.5 }) } })); assert.equal(A.vet(cit, { kind: "declare", k: "seat" }).ok, false, "a citizen cannot declare after the deadline either");
  const citOpen = A.advise(raw({ off: -1, cit: true, fo: true, rungs: { seat: rung({ v: 0.5 }) } })); assert.equal(A.vet(citOpen, { kind: "declare", k: "seat" }).ok, true);
});

test("render stays short enough for a vision prompt and mentions closed offices and the route", () => {
  const b = career("OH", "D", 1, 20), a = A.adviseWith(e => b.g.run(e)), t = A.render(a);
  assert.ok(t.length < 1800, "prompt block is " + t.length + " characters"); assert.match(t, /Quarter 20/); assert.match(t, /Useful now:/);
});

test("the prompt states a repeated caution once and leaves out requirements already shown with their control", () => {
  const a = { q: 1, year: 2032, office: "State legislator", slots: 1, cash: 0, offices: [], actions: [], filing: null,
    goal: { name: "U.S. House", steps: ["gather"], quarters: 2, missing: [{ t: "Laws", have: 0, need: 1 }, { t: "Allies", have: 0, need: 4 }] },
    requirements: [{ t: "Laws", have: 0, need: 1, how: { ui: "Introduce a bill" } }],
    inbox: [{ id: 1, kind: "ask", title: "A", recommend: "yes", avoid: [{ id: "pledge", why: "a pledge you cannot keep is remembered" }] },
      { id: 2, kind: "ask", title: "B", recommend: "no", avoid: [{ id: "pledge", why: "a pledge you cannot keep is remembered" }] }] };
  const t = A.render(a);
  assert.equal((t.match(/a pledge you cannot keep is remembered/g) || []).length, 1, "the reason is stated once: " + t);
  assert.match(t, /same reason as above/);
  assert.doesNotMatch(t, /missing: Laws/, "the item already appears in the Unmet line with the control that fixes it");
  assert.match(t, /missing: Allies 0\/4/, "an item the Unmet line does not show is still named");
  assert.match(t, /Unmet for U\.S\. House: Laws 0\/1 -> Introduce a bill/);
});

// ---------------------------------------------------------------- round 9: citizens, requirements, filing, the guided agent, the scorecard
const { AdvisorAgent } = require("../tools/qa/lab/advisor-agent.js"), H = require("../tools/qa/lab/hybrid-bench.js");
function citizen(st, pt, sd) { return new Bot({ st, pt, sd, start: "citizen", se: "comp" }, { label: "advisor-citizen" }); }

test("a private citizen gets the weakest requirement, the control that works on it, the filing window and an engaging story choice", () => {
  const b = citizen("OH", "R", 314); for (let i = 0; i < 6; i++) b.tick();
  const a = A.adviseWith(e => b.g.run(e)); assert.equal(a.citizen, true); assert.equal(a.office, "no office");
  assert.ok(a.requirements.length >= 1 && a.requirements.every(r => r.fr >= 0 && r.fr < 1), "only unmet requirements are listed"); assert.ok(a.requirements.some(r => r.lever === "funds" && /Raise money/.test(r.how.ui)), "funds map to the Raise money control");
  assert.ok(a.requirements.find(r => r.lever === "allies").how.kind === "story", "a citizen's allies come from Stories, not from a chamber they do not sit in");
  assert.equal(a.filing.office, "State House"); assert.ok(a.filing.quartersToWindow >= 0 && Number.isFinite(a.filing.quartersToWindow), "the window is counted in quarters: " + a.filing.quartersToWindow); assert.equal(a.filing.steps.length, 2);
  for (const x of a.actions) if (x.match) assert.doesNotThrow(() => new RegExp(x.match), x.kind + " has a usable control matcher");
  const sx = a.inbox.filter(i => i.kind === "sx"); assert.ok(sx.length >= 1, "story decisions are listed"); for (const i of sx) assert.notEqual(i.recommend, "ign", "the advisor never recommends skipping a story that can be opened");
  assert.ok(a.priorities.length >= 1 && a.priorities[0].do === "decide", "open decisions come first"); assert.match(A.render(a), /Unmet for State House/);
});

test("a viable but unfinished run may be declared with a warning, a long shot may not; nothing is a lock but the law", () => {
  const rungs = { seat: rung({ v: 0.5, vi: [{ t: "Name recognition (% of voters)", have: 10, need: 25, fr: 0.4 }] }) }, cit = raw({ off: -1, cit: true, rungs, fo: true });
  const a = A.advise(cit), v = A.vet(a, { kind: "declare", k: "seat" }); assert.equal(v.ok, true); assert.match(v.warn, /50% viable/);
  const low = A.advise(raw({ off: -1, cit: true, fo: true, rungs: { seat: rung({ v: 0.2 }) } })); assert.equal(A.vet(low, { kind: "declare", k: "seat" }).ok, false);
});

test("following the recommendations is actionable: a citizen reaches a seat and one who only advances does not", () => {
  const guided = citizen("OH", "R", 314), idle = citizen("OH", "R", 314), ag = new AdvisorAgent(guided); let first = null;
  for (let i = 0; i < 24; i++) { ag.quarter(i); guided.tick(); idle.tick(); if (first === null && guided.g.run("G.off") >= 0) first = i + 1; }
  assert.ok(first !== null && first <= 24, "the guided citizen holds a seat by quarter 24: " + first); assert.equal(idle.g.run("G.off") < 0, true, "advancing alone does not produce a seat");
  assert.equal(guided.m.advisor.vetoes, 0, "the agent only does what vet() allows"); assert.equal(guided.errors.length, 0, "no exception: " + JSON.stringify(guided.errors.slice(0, 1)).slice(0, 200)); assert.ok(guided.m.advisor.kinds.declare >= 1);
});

test("the stored reference careers are current: re-measuring one reproduces its first-office quarter", () => {
  const refs = require("../tools/qa/lab/hybrid-refs.json"), i = refs.careers.indexOf("OH/R/314"), b = citizen("OH", "R", 314), ag = new AdvisorAgent(b); let first = null;
  for (let q = 0; q < refs.citizen.advisor[i] + 2 && first === null; q++) { ag.quarter(q); b.tick(); if (b.g.run("G.off") >= 0) first = q + 1; }
  assert.equal(first, refs.citizen.advisor[i], "hybrid-refs.json is stale: regenerate with node tools/qa/qa.js hybrid --refs"); assert.equal(refs.citizen.idle.filter(x => x != null).length, 0, "idle citizens never reach office in the reference set");
});

test("scorecard separates autonomous decisions, scripted assistance, outcome, interface coverage and visual defects", () => {
  const rep = { schema: 1, revision: "abcdef1234", model: "m", state: "step-budget-reached", actions: 100, changedActions: 60, novelActions: 40, distinctObservedStates: 50, assistedActions: 5, recoveryActions: 10, modelErrors: 2, actionFailures: 1, medianInferenceMs: 900, browserErrors: 3, quarterAdvances: 20, scrollActions: 4,
    career: { quarter: 20, office: "Private citizen", filing: true, campaign: null, home: "OH" }, handlerCounts: { fund: 5, cdAsk: 0, tab: 9, nq: 20, outreach: 0, sxDo: 1 }, recentActions: [{ source: "model", changed: true }, { source: "model", changed: false }, { source: "recovery", changed: true }], recentFailures: [{ category: "invalid-action-value" }] };
  const s = H.score(rep, { citizen: { idle: [null, null], grassroots: [15, 23], advisor: [15, 31] } }, { file: "g.json", findings: 4 });
  assert.equal(s.autonomous.actions, 85); assert.equal(s.autonomous.changedRate, 60); assert.equal(s.assistance.sharePct, 15); assert.equal(s.outcome.office, "Private citizen"); assert.equal(s.outcome.vsReference.behind, true, "20 quarters as a citizen is behind a reference that held a seat at 15");
  assert.deepEqual(s.coverage.never.sort(), ["cdAsk", "outreach"]); assert.equal(s.coverage.areas.campaign.used, 1); assert.equal(s.visual.browserErrors, 3); assert.equal(s.visual.graphicalAudit.findings, 4); assert.equal(s.autonomous.bySource.model.n, 2);
  const text = H.lines(s).join("\n"); for (const k of ["1 AUTONOMOUS", "2 SCRIPTED", "3 GAMEPLAY", "4 INTERFACE", "5 VISUAL"]) assert.match(text, new RegExp(k));
  const held = H.score({ ...rep, career: { ...rep.career, office: "State Representative" } }, { citizen: { idle: [], grassroots: [], advisor: [15] } }); assert.match(held.outcome.vsReference.note, /holds an office/);
});

test("recommendations map onto the controls a browser observer lists, skipping covered and stale ones", () => {
  const o = raw({ off: -1, cit: true, cap: 2, fo: true, camp: { k: "seat", ph: 1 }, rungs: { seat: rung({ v: 0.7 }) }, inbox: [{ id: 5, k: "con", t: "Resident asks", opts: [{ id: "pledge", l: "Pledge to act on roads", lock: false }, { id: "help", l: "Help with the case", lock: false }] }] });
  const a = A.advise(o), ctl = [{ id: 1, tag: "button", name: "Pledge to act on roads" }, { id: 2, tag: "button", name: "Help with the case" }, { id: 3, tag: "button", name: "Raise money" }, { id: 4, tag: "button", name: "Advance a quarter", obstructed: true }, { id: 5, tag: "input", name: "Raise money" }];
  const s = A.suggestControls(a, ctl); assert.deepEqual(s.map(x => x.id).slice(0, 2), [2, 3], JSON.stringify(s)); assert.equal(s[0].kind, "answer"); assert.ok(!s.some(x => x.id === 1 || x.id === 4 || x.id === 5), "never the binding pledge, a covered control or a non-button");
  const h = new A.History(1); h.record("fund", "a", "a"); assert.ok(!A.suggestControls(A.advise(o, { history: h }), ctl).some(x => x.kind === "fund"), "a stale action is not suggested");
});
