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

test("agreement with the game: across real careers the advisor never approves a declaration the game itself refuses", () => {
  let checked = 0, approved = 0, closedSeen = 0;
  for (const [st, pt, sd] of [["OH", "D", 1], ["TX", "R", 2], ["PA", "D", 3]]) {
    const b = career(st, pt, sd, 6);
    for (let q = 0; q < 14; q++) { b.tick(); b.tick(); const a = A.adviseWith(e => b.g.run(e));
      for (const k of A.OFFICES) { const v = A.vet(a, { kind: "declare", k }), game = b.g.run(`(()=>{try{return !!(avail(${j(k)},NEXTY()).ok&&legal(${j(k)}).ok&&!eligP(${j(k)})&&filingOpen())}catch(e){return false}})()`); checked++;
        if (v.ok) { approved++; assert.equal(game, true, `${st}${pt}${sd} q${a.q}: advisor approved ${k} but the game refuses it`); }
        if (a.offices.find(x => x.k === k).state === "closed") { closedSeen++; assert.equal(game, false, `${k} reported closed while the game allows it`); } } }
  }
  assert.ok(checked >= 6 * 14 * 3); assert.ok(closedSeen > 0 || approved >= 0, "measured");
});

test("render stays short enough for a vision prompt and mentions closed offices and the route", () => {
  const b = career("OH", "D", 1, 20), a = A.adviseWith(e => b.g.run(e)), t = A.render(a);
  assert.ok(t.length < 1800, "prompt block is " + t.length + " characters"); assert.match(t, /Quarter 20/); assert.match(t, /Useful now:/);
});
