// Polish pass: varied, direction-aware objections; crew panel facts.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
test("members who object on ideology give varied, direction-aware reasons", () => {
  const g = load(); g.run("newGame({st:'AL',pt:'R',sd:'21',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  g.run("TXT='Title: Road Act\\nSpend $150 million on roads. Raise sales tax by 0.2 points.';dfSplit();G.cap=3;an();intro()");
  const T = g.run("(()=>{const b=G.bills.find(x=>x.sp.id==0);const P=b.ver[b.ch]||b.p;return members('SH').filter(m=>!m.P).map(m=>({t:objOf(m,b,P).txt,k:objOf(m,b,P).k,l:bv(b,P).i<m.ideo}))})()");
  const ideo = T.filter(x => x.k == "ideo"); assert.ok(ideo.length >= 8, "plenty of ideological objections: " + ideo.length);
  assert.ok(new Set(ideo.map(x => x.t)).size >= 4, "at least four distinct phrasings");
  assert.ok(ideo.every(x => !/simply goes further/.test(x.t)), "the old canned line is gone");
  assert.ok(ideo.filter(x => !x.l).every(x => !/goes further|expand government|more than my district/.test(x.t)), "a member to the left of the bill never says it goes too far");
});
test("the crew panel offers named candidates with a button that hires them", () => {
  const g = load(); g.run("newGame({st:'OH',pt:'D',sd:21,nm:'T',ix:-40,start:'organizer',pri:['edu'],se:'comp'});render=function(){};oo().org=9;tick(1)");
  const h = g.run("crewH()"); assert.match(h, /Offers to lead a program/); assert.match(h, /crewHire\(\d+\)/); assert.doesNotMatch(h, /Opens when your volunteer organization/);
  const id = g.run("G.me.crew.cd.l[0].m.id"); g.run(`G.cap=3;crewHire(${id})`); assert.equal(g.run("G.me.crew.ld.length"), 1); assert.equal(g.run("G.me.crew.ld[0].m.id"), id);
});
test("the first-day briefing closes once the player advances a quarter", () => {
  const g = load(); g.run("newGame({st:'AL',pt:'R',sd:'21',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  assert.equal(g.run("G.intro"), 1, "a new office career opens with the briefing");
  g.run("nq(1)");
  assert.ok(!g.run("G.intro"), "advancing a quarter closes the briefing");
});
test("a missed filing deadline leaves a notice the player can read and dismiss", () => {
  const g = load(); g.run("newGame({st:'KY',pt:'R',sd:'41',se:'comp',nm:'F',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  g.run("post('camp',{key:'zz',sub:'info',t:'Test notice',body:'Body'})");
  const it = g.run("openI().find(i=>i.t=='Test notice')"); assert.ok(it && it.opts.length >= 1, "every inbox item has at least one action");
  assert.doesNotThrow(() => g.run("tab='Office';render0()"));
  g.run(`inboxAct(${it.id},'ok')`); assert.ok(!g.run("openI().some(i=>i.t=='Test notice')"), "the notice is dismissed");
});
test("executives are not handed the legislator's first-term checklist, and national income is not compared with a state", () => {
  const g = load(); g.run("newGame({st:'OH',pt:'D',sd:'21',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  assert.match(g.run("guideH()"), /first term/i, "a legislator gets the checklist");
  g.run("G.off=2;G.prs=G.me;G.me.P=1;syncSeat()");
  assert.equal(g.run("guideH()"), "", "a President does not");
  const h = g.run("distH()"); assert.ok(!/state average/.test(h), "the nation has no state average: " + h.slice(-400));
});
test("stubble is drawn on the jaw only, and faces differ in more than their outline", () => {
  const g = load(); const a = g.run("(()=>{for(let s=1;s<500;s++){const a=lkRand(s,2);if(a.facial==1)return a}})()");
  const svg = g.run(`lkPaint(${JSON.stringify(a)},{age:45,sz:200})`);
  assert.ok(/id="st[^"]*"[^>]*>.*?<feComposite in2="SourceGraphic" operator="in"\/><\/filter>/.test(svg), "the stubble noise is cut to the stubble shape");
  const eyes = new Set(); for (let s = 1; s <= 12; s++) eyes.add(g.run(`(lkPaint(lkRand(${s},2),{age:45,sz:200}).match(/<ellipse[^>]*>/g)||[]).slice(0,40).join("").length`));
  assert.ok(eyes.size >= 6, "twelve faces give at least six distinct feature layouts: " + eyes.size);
});
test("a member's goal reads as a goal, not as 'Wants: wants to'", () => {
  const g = load(); g.run("newGame({st:'OH',pt:'D',sd:'12',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  g.run("TXT='Title: School Act\\nSpend $300 million on education.';dfSplit();G.cap=4;an();intro()");
  const out = ["wants to chair the Finance Committee", "is determined to pass housing reform", "hopes to move up to higher office"].map(t =>
    g.run(`(()=>{const b=G.bills[G.bills.length-1],m=members(b.ch).find(x=>!x.P);m.obj={k:'x',t:${JSON.stringify(t)}};G.cv={bid:b.id,mid:m.id,opts:[],lines:[]};return convoH()})()`));
  for (const [i,h] of out.entries()) { const goal=h.match(/<small>Political goal<\/small><span>([^<]+)<\/span>/); assert.ok(goal, "goal field present"); assert.equal(goal[1],["chair the Finance Committee","pass housing reform","move up to higher office"][i]); assert.doesNotMatch(goal[1], /^(wants|is determined|hopes)/); }
});
