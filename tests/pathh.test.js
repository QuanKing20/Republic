// "Where it stands / next step" on the player's bills: names the blocker, the count and the most useful move, and never changes the game.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = () => { const g = newGame("OH", "D", 21); g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}"); return g };
const text = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
test("a bill blocked in committee names the chair, a reason, a way forward and a deadline", () => {
  const g = fresh(); g.run("TXT='Raise sales tax by 0.2 points';ICH='';an();DR.acc=1;G.cap=9;G.fl=0;intro()");
  g.run("(()=>{const b=G.bills[0],C=cmte(b.ch,b.cm);const c=who(C.chair);c.p=b.sp.p=='D'?'R':'D';c.ideo=1;c.rel=-30;G.bills[0].fast=0;G.bills[0].att=1})()");
  const h = text(g.run("pathH(G.bills[0])")); assert.match(h, /Where it stands/); assert.match(h, /Next step/);
  assert.match(h, /Chair .* will not hear it/); assert.match(h, /dies in \d+ quarters?/);
});
test("on the calendar it shows the floor count and what is missing", () => {
  const g = fresh(); g.run("TXT='Raise sales tax by 0.2 points';ICH='';an();DR.acc=1;G.cap=9;G.fl=0;intro()");
  g.run("(()=>{const b=G.bills[0];b.st='calendar';b.cal=1;b.sched=0})()");
  const h = text(g.run("pathH(G.bills[0])")); assert.match(h, /Floor count: \d+ lean Yea of \d+ \(\d+ needed/);
});
test("the advice is read-only: it changes no state and consumes no random numbers", () => {
  const g = fresh(); g.run("TXT='Raise sales tax by 0.2 points';ICH='';an();DR.acc=1;G.cap=9;G.fl=0;intro()");
  const s0 = g.run("JSON.stringify(G)"), r0 = g.run("(()=>{const R=rnd;let n=0;rnd=function(){n++;return R()};try{pathH(G.bills[0]);pathOf(G.bills[0])}finally{rnd=R}return n})()");
  assert.equal(g.run("JSON.stringify(G)"), s0); assert.equal(r0, 0);
});
test("a bill that is not in progress has no advice panel; player text is escaped", () => {
  const g = fresh(); g.run("TXT='Raise sales tax by 0.2 points';ICH='';an();DR.acc=1;G.cap=9;G.fl=0;intro()");
  g.run("G.bills[0].st='law'"); assert.equal(g.run("pathH(G.bills[0])"), "");
  g.run("G.bills[0].st='calendar';G.bills[0].cal=1;who(G.ld[G.bills[0].ch].lead).nm='<b>X</b>'"); assert.doesNotMatch(g.run("pathH(G.bills[0])"), /<b>X<\/b>/);
});
