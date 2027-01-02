"use strict";
// How a state chamber passes a bill and overrides a veto (docs/research/state-votes.md): the home state's own counting rule decides, on the floor, on the record and in the words the player reads.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const game = st => { const run = runtime(ROOT); run(`render=()=>{};startFresh();newGame({st:"${st}",pt:"D",sd:5,nm:"T",start:"office",age:40,se:"comp"});G.intro=0;MN.on=0`); return run; };
const R = (y, n, p, len) => `{y:${y},n:${n},p:${p},nv:${len - y - n - p},M:{length:${len}}}`;

test("a bill passes by the home state's own rule", () => {
  const run = game("OH"), ok = (st, r, P = "[]") => run(`(G.home="${st}",carried("SH",${r},${P}))`);
  const thin = R(50, 45, 2, 120); // 97 of 120 took part, 50 Yeas to 45 Nays, 2 Present
  for (const st of ["AL", "CT", "FL", "ME", "MA", "MS", "MT", "NH", "NC", "SC", "TX", "VT", "ID", "NM", "WI", "KY", "VA"]) assert.equal(ok(st, thin), true, st + " counts those voting or present");
  for (const st of ["OH", "CA", "NY", "PA", "GA", "RI"]) assert.equal(ok(st, thin), false, st + " needs 61 of 120");
  assert.equal(ok("FL", R(30, 20, 0, 120)), false, "no quorum");
  assert.equal(ok("FL", R(40, 40, 0, 120)), false, "a tie fails");
  // a Present vote works like a Nay only where the members present are counted
  const pres = R(50, 46, 6, 120); assert.equal(ok("FL", pres), true); assert.equal(ok("ID", pres), false);
});
test("Kentucky and Virginia ask for two fifths of all members, and a majority of them for money", () => {
  const run = game("KY"), ok = (st, r, P = "[]") => run(`(G.home="${st}",carried("SH",${r},${P}))`);
  for (const st of ["KY", "VA"]) {
    assert.equal(ok(st, R(39, 20, 0, 100)), false, st + " 39 of 100 is under two fifths"); assert.equal(ok(st, R(40, 20, 0, 100)), true, st);
    assert.equal(ok(st, R(48, 40, 0, 100), '[{t:"sp",k:"edu",d:1}]'), false, st + " spending needs 51"); assert.equal(ok(st, R(51, 40, 0, 100), '[{t:"sp",k:"edu",d:1}]'), true, st);
  }
  const tax = '[{t:"tax",k:"inc",d:.1}]'; assert.equal(ok("VA", R(48, 40, 0, 100), tax), false); assert.equal(ok("KY", R(48, 40, 0, 100), tax), true);
});
test("Massachusetts, Maine, Mississippi and South Carolina override on two thirds of those voting", () => {
  const run = game("OH"), ov = (st, r) => run(`(G.home="${st}",overrides("SH",${r}))`);
  for (const st of ["MA", "ME", "MS", "SC"]) { assert.equal(ov(st, R(60, 30, 0, 100)), true, st); assert.equal(ov(st, R(59, 30, 0, 100)), false, st); }
  assert.equal(ov("CA", R(60, 30, 0, 100)), false);
});
test("the roll call keeps the rule it was taken under, and an older record keeps the old one", () => {
  const run = game("FL");
  const r = JSON.parse(run(`JSON.stringify((()=>{const b={id:900001,t:"T",sp:{id:1,p:"D"},p:[],i:0,cmt:{},ver:{},rc:[],pass:{}};chamberVote(b,"SH",[],"passage");const pr=b.rcl.pr;const A=n=>Array.from({length:n},(_,i)=>i);b.rcl={ch:"SH",kind:"passage",y:A(55),n:A(50),p:[],nv:A(15),pr};const now=rclWon(b,"SH"),need=rcNeed("SH",b.rcl);delete b.rcl.pr;return{pr,now,need,old:rclWon(b,"SH")}})())`));
  assert.deepEqual(r, { pr: { b: "v" }, now: true, need: 53, old: false });
});
test("every page states the home state's rule", () => {
  for (const [st, re] of [["FL", /a majority of those voting/], ["ID", /a majority of the members present/], ["OH", /a majority of all members elected/], ["VA", /two fifths of all members.*spending or tax bill needs a majority of all members elected/]]) assert.match(game(st)('passLab("SH")'), re, st);
  const enc = fs.readFileSync(path.join(ROOT, "src", "encyc.js"), "utf8"), row = enc.slice(enc.indexOf("<b>State chambers</b>"), enc.indexOf("Suspension of the rules (U.S. House)")), run = game("OH"), names = JSON.parse(run("JSON.stringify(Object.keys(PASSP).map(s=>sn(s)))"));
  for (const n of names) assert.ok(row.includes(n), "the guide names " + n);
});
test("North Carolina's constitution caps the tax on incomes at 3.5%", () => {
  const run = game("NC");
  assert.match(run('banWhy(G.S.NC,{t:"tax",k:"inc",d:.5})'), /caps the rate of tax on incomes at 3\.5%/); assert.equal(run('banWhy(G.S.NC,{t:"tax",k:"inc",d:-1})'), null); assert.equal(run('banWhy(G.S.NC,{t:"tax",k:"sal",d:1})'), null); assert.equal(run('banWhy(G.S.OH,{t:"tax",k:"inc",d:.5})'), null);
});
test("the Chamber page draws with a vote coming, and says when the number needed assumes everyone votes", () => {
  for (const [st, re] of [["OH", /<b>50<\/b> needed</], ["FL", /<b>61<\/b> needed if everyone votes</]]) {
    const run = game(st); // drawn directly, so that an error is not hidden by the older layout that stands in for a broken one
    const n = run(`(()=>{for(let i=0;i<20&&!G.bills.some(b=>b.ch===pch()&&b.st==="calendar");i++){if(G.en)enClose();tick(1)}G.mm=[];tab="Legislature";return G.bills.filter(b=>b.ch===pch()&&b.st==="calendar").length})()`);
    assert.ok(n >= 1, st + ": a vote is coming"); assert.match(run('LGX.render("A")'), re, st);
  }
});
test("the undecided members who are not named are counted in good English, one or many", () => {
  const run = game("OH");
  run('for(let i=0;i<20&&!G.bills.some(b=>b.ch===pch()&&b.st==="calendar");i++){if(G.en)enClose();tick(1)}G.mm=[];tab="Legislature"');
  const row = n => run(`(()=>{const old=V,four=new Set(members("SH").filter(m=>!m.P).slice(0,${n}).map(m=>m.id));V=m=>four.has(m.id)?.05:.9;try{return LGX.render("A")}finally{V=old}})()`);
  assert.match(row(4), /The other one sits in a hollow seat\./); assert.match(row(5), /The other 2 sit in the hollow seats\./);
});
