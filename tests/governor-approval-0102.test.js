"use strict";
// A governor's approval follows jobs and budget cuts, and a string of small laws does not lift it (docs/research/governor-approval.md, sources opened 2027-01-02).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./desktop-hourly-harness.js");
const gov = (st = "OH", off = 1) => { const g = newGame(st, "D", 41); g.run(`render=function(){};G.off=${off};syncSeat();setExec('${off === 2 ? "pres" : "gov"}',G.me);G.pub=[];G.plat=["edu"];G.ms=[]`); return g.run; };
// California, January 2007 to January 2010: unemployment 4.9% to 12.4%, approval 61% to 32%.
const CAL = (61 - 32) / (12.4 - 4.9);
// unemployment rises by `up` points over `n` quarters; the sentiment index is moved by the game's own formula with flat pay
const slump = (run, up, n) => run(`(()=>{const s=h0();s.mood=0;s.rwg=.5;for(let i=0;i<${n};i++){G.n.q++;s.du=${up / n};s.u+=s.du;s.mood=.5*s.mood+.5*(-.6*s.du*4);econAppr()}for(let i=0;i<4;i++){s.du=0;s.mood*=.5;econAppr()}return 50-(50+G.pub.reduce((a,e)=>a+e.w,0))})()`);
test("a point of unemployment costs a governor about what it cost California's", () => {
  const per = slump(gov(), 2.8, 8) / 2.8;
  assert.ok(per > CAL * .7 && per < CAL * 1.15, `${per.toFixed(2)} points for each point, California ${CAL.toFixed(2)}`);
});
test("a governor who keeps jobs growing gains, and a legislator is not judged on jobs", () => {
  assert.ok(slump(gov(), -1, 4) < -2.5);
  const run = gov("OH", 0); assert.equal(slump(run, 2, 4), 0);
});
test("forced cuts cost approval in step with their size, and the reason is written", () => {
  const cut = q => { const run = gov(); return JSON.parse(run(`(()=>{const h=h0();h.cutq=${q};h.cutn=1;cutAppr(h);return JSON.stringify(G.pub)})()`)); };
  assert.equal(cut(0).length, 0);
  const a = cut(.04)[0], b = cut(.25)[0];
  assert.equal(a.w, -1.4); assert.equal(b.w, -3); assert.equal(a.k, "budget"); assert.match(a.t, /reserve ran out/);
});
test("the cuts the game really makes reach the governor's approval", () => {
  const run = gov();
  const r = JSON.parse(run(`(()=>{const h=h0();for(let i=0;i<4&&!(h.cutq>.01);i++){h.res=-rev(h)*.5;G.mm=[];G.cap=4;tick(1)}return JSON.stringify({cut:h.cutq,pub:G.pub.filter(e=>e.k==="budget"&&/reserve ran out/.test(e.t))})})()`));
  assert.ok(r.cut > .01, "programs were cut"); assert.equal(r.pub.length, 1); assert.ok(r.pub[0].w <= -.35);
});
const law = (run, text) => run(`(()=>{const r=parse(${JSON.stringify(text)},h0()),b={id:G.bid++,t:"Test Act",lvl:"S",ch:"SH",org:"SH",p:r.P,fin:r.P,sp:{id:0,p:"D"},ver:{SH:r.P},cmt:{},rc:[],hist:[],pass:{},st:"exec",i:bi(r.P)},x=G.pub.length;lawOf(b,false);return G.pub.slice(0,G.pub.length-x).reduce((a,e)=>a+e.w,0)})()`);
test("a small law earns little, a big one counts in full", () => {
  const small = law(gov(), "Spend $20 million a year on education."), big = law(gov(), "Spend $500 million a year on education.");
  assert.ok(small > 0 && small <= 1, "small " + small); assert.ok(big >= 4, "big " + big);
});
test("each further law of a governor within a year counts half of the one before; a year later it counts in full again", () => {
  const run = gov(), T = "Spend $500 million a year on education.", a = law(run, T), b = law(run, T), c = law(run, T);
  assert.ok(Math.abs(b - a / 2) < .03 && Math.abs(c - a / 4) < .03, [a, b, c].join());
  run("G.n.q+=4"); assert.ok(Math.abs(law(run, T) - a) < .6);
  const m = gov("OH", 0), x = law(m, T), y = law(m, T); assert.ok(y > x * .8, "a member's laws are not halved");
});
test("one company's closing takes a few thousand jobs at most, in every state and industry", () => {
  const run = gov();
  const J = JSON.parse(run(`JSON.stringify(["CA","TX","NY","OH","VT"].flatMap(st=>[0,1,3,5,7].map(i=>STY.clo.mk(st,i,0).d.jobs)))`));
  assert.equal(J.length, 25); assert.ok(Math.max(...J) <= 5000 && Math.min(...J) >= 150, J.join()); assert.ok(new Set(J).size > 4, "the sizes differ");
});
test("the yearly line names the change in jobs when there was one", () => {
  const say = u0 => { const run = gov(); return run(`(()=>{const s=h0();G.n.q=8;s.u=5.6;s.du=.35;s.mood=0;s.hist=[${u0},${u0},4.9,5.2,5.6].map(u=>[u]);econAppr();return G.pub[0].t})()`); };
  assert.equal(say(4.2), "Unemployment in Ohio rose from 4.2% to 5.6% in a year");
  assert.equal(say(6.4), "Unemployment in Ohio fell from 6.4% to 5.6% in a year");
  assert.match(say(5.4), /^The economy of Ohio is steady/);
});
test("everything that can move approval has plain words on Poll Watch", () => {
  const fs = require("node:fs"), path = require("node:path"), dir = path.join(__dirname, "..", "desktop-preview", "src"), run = gov();
  const kinds = new Set(fs.readdirSync(dir).filter(f => f.endsWith(".js")).flatMap(f => [...fs.readFileSync(path.join(dir, f), "utf8").matchAll(/\bpub\("([a-z]+)"/g)].map(m => m[1])));
  assert.ok(kinds.size > 25, "the kinds were found");
  const raw = [...kinds].filter(k => run(`pwKind("${k}")==="${k}"`));
  assert.deepEqual(raw, []);
});
