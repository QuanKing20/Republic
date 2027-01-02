"use strict";
// Rules found wrong in a President career played by hand (2027-01-02): docs/research/sore-loser-laws.md, agency-rules.md, names.md.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const start = (st, pt, sd, extra = {}) => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame(${JSON.stringify({ st, pt, sd, nm: "Dana Whitfield", start: "office", age: 45, ...extra })});MN.on=0;G.intro=0;G.inbox=[]`); return run; };
const J = (run, s) => JSON.parse(run(`JSON.stringify(${s})`));

test("only Connecticut and New York let the loser of a primary run in November", () => {
  const run = start("MI", "D", 3);
  assert.deepEqual(J(run, `Object.keys(G.S).filter(st=>loserRuns({k:"uss",st})).sort()`), ["CT", "NY"]);
  assert.equal(run(`loserRuns({k:"pres",st:"CT"})`), false);
});
test("a beaten candidate who is bold and ambitious never comes back as an independent in Michigan, and may in Connecticut", () => {
  const back = st => { const run = start(st, "D", 3); return run(`(()=>{let n=0;const r0=rnd;rnd=()=>.01;try{for(let i=0;i<12;i++){const C={k:"uss",ch:"USS",st:"${st}",id:900+i,yr:2028,hop:{D:[],R:[]},nom:{},log:[],hid:{sd:i+1},cs:{}};
    for(let j=0;j<3;j++){const c=Object.assign(freshFor("USS",0,"D"),{rsk:.95,amb:.95});C.hop.D.push(c);regCand(C,c);cs(C,c)}const L=C.hop.D.slice();primStage(C);if(C.ind&&L.includes(C.ind))n++}}finally{rnd=r0}return n})()`); };
  assert.equal(back("MI"), 0); assert.ok(back("CT") > 0, "the rule is about the state, not switched off");
});
test("a minimum-wage bill goes to the labor committee of each chamber of Congress", () => {
  const run = start("PA", "D", 3);
  for (const [from, to, name] of [["USH", "USS", "Health, Education, Labor, and Pensions"], ["USS", "USH", "Education and Workforce"]]) {
    const r = J(run, `(()=>{const b=mkB("Better Pay Act",[{t:"mw",d:2}],members("${from}").find(m=>!m.P),h0(),G.bid++);fileBill(b,"${from}");G.bills.push(b);afterPass(b,"${from}",b.p);return{ch:b.ch,nm:cmte(b.ch,b.cm).nm,log:0}})()`);
    assert.equal(r.ch, to); assert.equal(r.nm, name);
  }
});
test("a rule in force is not proposed again, in this administration or the next, and its opposite replaces it", () => {
  const run = start("OH", "D", 5); run(`setExec('pres',{nm:G.me.nm,p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=2;exTransition()`);
  const list = ag => J(run, `exRules("F",agOf("F","${ag}")).map(r=>r[0])`);
  const approve = (ag, n) => run(`(()=>{const a=agOf("F","${ag}"),R=ruleSet("F","${ag}").find(r=>r[0]===${JSON.stringify(n)});if(!headOf(a))agFill(a);const it=post("exec",{key:"probe"+G.n.q,sub:"rule",ag:"${ag}",mid:a.head,t:"x",body:"x",rule:R,opts:[{id:"fin",l:"x"}],dl:1});inboxAct(it.id,"fin");return it.res||""})()`);
  const easy = "Easier test for hiring independent contractors", hard = "Stricter test for hiring independent contractors", reg0 = run("G.S.OH.reg");
  assert.ok(list("wel").includes(easy)); assert.match(approve("wel", easy), /Rule finalized/); const reg1 = run("G.S.OH.reg"); assert.ok(reg1 < reg0, "it has an effect");
  run("G.n.q+=40;exExpire()"); assert.ok(!list("wel").includes(easy), "ten years on it is still in force"); assert.ok(!list("wel").includes(hard), "and the same administration does not turn round");
  const L = J(run, `G.ex.ord.filter(o=>o.kind==="rule").map(o=>[o.nm,o.st])`); assert.deepEqual(L, [["Rule: " + easy, "active"]]);
  run(`G.ex.ch.F=-1;exTransition()`); // somebody else has been in the White House
  run(`G.ex.ord.forEach(o=>{if(o.kind==="rule")o.by=777})`);
  assert.ok(!list("wel").includes(easy), "a new President does not get a rule that is already law"); assert.ok(list("wel").includes(hard), "but may turn it round");
  assert.match(approve("wel", hard), /replaces the earlier rule/);
  assert.deepEqual(J(run, `G.ex.ord.filter(o=>o.kind==="rule").map(o=>o.st)`), ["revoked", "active"]); assert.ok(run("G.S.OH.reg") > reg0, "the old effect is gone, the new one counts");
});
test("nobody is called Rick Perry, Ann Richards or another real governor, justice or Cabinet member", () => {
  const run = start("TX", "R", 5); const N = J(run, `["Rick Perry","Richard Perry","Ann Richards","Clarence Thomas","Scott Walker","Elaine Chao"].map(n=>NMREAL.has(n))`);
  assert.ok(N.every(Boolean), N.join()); assert.notEqual(run(`freeName("Rick","Perry",new Set())`).split(" ").slice(-1)[0], "Perry");
});
test("a later President of the other party undoes some of your rules, after a year or more, and keeps those that suit them", () => {
  let gone = 0, kept = 0, suited = 0;
  for (const sd of [5, 6, 7, 8]) {
    const run = start("OH", "D", sd); run(`setExec('pres',{nm:G.me.nm,p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=2;exTransition()`);
    for (const [n, d] of [["A", .5], ["B", .5], ["C", .5], ["D", -.5]]) run(`mkOrder("F",{nm:"Rule: ${n}",doc:"ultra",key:"reg",P:()=>[{t:"reg",d:${d},o:1}],proc:1,ag:"wel",dir:${d > 0 ? -.5 : .5},kind:"rule",g:[]})`);
    const reg = run("G.S.OH.reg"); run(`G.off=-1;const x=G.USS.find(m=>m.p==="R");setExec("pres",x,"defeated");exTransition()`); assert.equal(run('chief("F").p'), "R");
    const st = () => J(run, `G.ex.ord.filter(o=>/^Rule: [A-D]$/.test(o.nm)).map(o=>o.st)`);
    for (let q = 1; q <= 12; q++) { run("G.n.q++;exUndoRules()"); if (q < 4) assert.ok(st().every(s => s === "active"), "not in the first year"); }
    const s = st(); gone += s.slice(0, 3).filter(x => x === "revoked").length; kept += s.slice(0, 3).filter(x => x === "active").length; suited += s[3] === "active";
    assert.ok(Math.abs(reg - run("G.S.OH.reg") - .5 * s.slice(0, 3).filter(x => x === "revoked").length) < .01, "the effect goes with the rule");
  }
  assert.ok(gone >= 3 && kept >= 1, `${gone} undone, ${kept} kept`); assert.equal(suited, 4);
});
