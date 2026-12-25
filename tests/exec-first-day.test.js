"use strict";
// A governor and a President open on a briefing written for them (found in a first-time-player read: "You represent the whole nation,
// an outer suburbs district in Ohio", and a first step that said to draft a bill and take it through committee), and a department head's
// card names the post, not the job they held before.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const text = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const exec = off => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:50,se:"comp"});MN.on=0;G.inbox=[];setExec('${off === 1 ? "gov" : "pres"}',{nm:G.me.nm,p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=${off};G.intro=1`); return run; };
test("the governor's first day talks about the state and the legislature, not a district or a first bill", () => {
  const run = exec(1), h = text(run("firstDay()"));
  assert.match(h, /You are Governor of Ohio, a state of [\d.]+ million/); assert.doesNotMatch(h, /district|You represent/);
  assert.match(h, /State House is held by the (Democrats|Republicans), \d+ to \d+ and the State Senate is held by/);
  assert.doesNotMatch(h, /write your first bill|Drafting desk/); assert.match(h, /Open the Executive tab/);
});
test("the President's first day is national", () => {
  const run = exec(2), h = text(run("firstDay()"));
  assert.match(h, /You are President of the United States\. Nationally, unemployment is [\d.]+%/); assert.doesNotMatch(h, /district|You represent/);
  assert.match(h, /U\.S\. House is held by the (Democrats|Republicans), \d+ to \d+ and the U\.S\. Senate is held by/);
  assert.doesNotMatch(h, /write your first bill/);
});
test("a legislator's first day is unchanged", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:40,se:"comp"});MN.on=0`);
  const h = text(run("firstDay()")); assert.match(h, /You represent/); assert.match(h, /write your first bill/);
});
test("a department head's rule card names the post, and the staff note speaks of requests for an executive", () => {
  const run = exec(1);
  const r = run(`(()=>{const a=agOf("S","inf"),h=headOf(a);const it={k:"exec",ag:"inf",mid:h.id};return JSON.stringify({role:itemRole(it,h),job:h.job,legis:itemRole({k:"con",mid:h.id},h)})})()`);
  const o = JSON.parse(r); assert.equal(o.role, "Transportation Director"); assert.equal(o.legis, o.job, "other cards keep the person's own job");
  assert.match(text(run("officeStaffH()")), /one more request to the legislature a quarter/);
});
test("an executive's briefing names both chambers and says what that means for requests", () => {
  for (const off of [1, 2]) {
    const run = exec(off), h = run("briefing().join(' ')");
    const names = off === 1 ? /State House is (Democratic|Republican)-controlled, \d+ to \d+; the State Senate is/ : /U\.S\. House is (Democratic|Republican)-controlled, \d+ to \d+; the U\.S\. Senate is/;
    assert.match(h.replace(/^.*?(The )/, "$1"), names, "office " + off + ": " + h.slice(0, 300));
    assert.match(h, /Your party holds (both chambers|only one chamber)|The other party holds both chambers/);
  }
});
test("a governor of a one-chamber legislature (Nebraska) is not told about a second chamber", () => {
  const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"NE",pt:"D",sd:5,nm:"Dana Whitfield",start:"office",age:50,se:"comp"});MN.on=0;G.inbox=[];setExec('gov',{nm:G.me.nm,p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=1;G.intro=1`);
  assert.equal(+run('members("SS").length'), 0, "Nebraska has no State Senate");
  const day = text(run("firstDay()")), brief = JSON.stringify(JSON.parse(run("JSON.stringify(briefing())")));
  assert.match(day, /State House is held by the (Democrats|Republicans), \d+ to \d+\./); assert.doesNotMatch(day, /State Senate|both chambers|one chamber is held/);
  assert.match(day, /(The other party holds|The legislature is held by your party)/);
  assert.match(brief, /State House is (Democratic|Republican)-controlled/); assert.doesNotMatch(brief, /State Senate|both chambers/);
});
