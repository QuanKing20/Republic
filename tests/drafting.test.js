// Drafting desk (drafting.js): the bill that is filed is the bill the player reviewed.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame, load } = require("./harness.js");
const fresh = (st = "OH", pt = "D", seed = 21) => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); g.run("render=function(){}"); return g };
const set = (g, ttl, txt, ch = "SH") => g.run(`TTL=${JSON.stringify(ttl)};TTLX=0;TXT=${JSON.stringify(txt)};ICH=${JSON.stringify(ch)}`);
const last = g => g.run("G.bills[G.bills.length-1]");
test("the title is its own field and becomes the bill's title", () => {
  const g = fresh(); set(g, "Classroom Capacity Act", "Spend $200 million on education."); g.run("an()");
  assert.equal(g.run("DR.title"), "Classroom Capacity Act"); assert.ok(!g.run("DR.txt").split("\n").slice(1).join("").includes("Title"));
  g.run("intro()"); assert.equal(last(g).t, "Classroom Capacity Act"); assert.equal(g.run("G.bills.length"), 1);
});
test("a Title line pasted into the text moves into the title field", () => {
  const g = fresh(); g.run('TTL="";TTLX=0;TXT="Title: Harbor Act\\nSpend $100 million on education.";ICH="SH"'); g.run("vD()");
  assert.equal(g.run("TTL"), "Harbor Act"); assert.equal(g.run("TXT"), "Spend $100 million on education.");
});
test("editing the text after analysis makes the analysis stale and blocks introduction", () => {
  const g = fresh(); set(g, "Education Act", "Spend $200 million on education."); g.run("an()"); assert.equal(g.run("dfFresh()"), true);
  g.run('TXT="Raise sales tax by 2 points."'); assert.equal(g.run("dfFresh()"), false); assert.equal(g.run("dfReady()"), false);
  g.run("intro()"); assert.equal(g.run("G.bills.length"), 0, "the previously analyzed bill must not be filed");
  assert.match(g.run("msg"), /changed the draft after analyzing/);
  g.run("an()"); g.run("intro()"); const b = last(g); assert.equal(g.run("G.bills.length"), 1); assert.ok(b.p.every(p => p.t == "tax"), "the filed provisions are the ones just analyzed");
});
test("changing the title or the chamber also invalidates the analysis", () => {
  const g = fresh("OH", "D", 21); g.run("G.off=1;syncSeat()"); set(g, "A Act", "Spend $200 million on education."); g.run("an()");
  g.run('TTL="B Act"'); assert.equal(g.run("dfFresh()"), false); g.run("an()"); assert.equal(g.run("dfFresh()"), true);
  g.run('ICH="SS"'); assert.equal(g.run("dfFresh()"), false); g.run("intro()"); assert.equal(g.run("G.bills.length"), 0);
});
test("analyzing consumes no bill number and changes nothing in the game", () => {
  const g = fresh(); set(g, "Education Act", "Spend $200 million on education."); const bid = g.run("G.bid"), r = g.run("R"), s0 = g.run("JSON.stringify(G)");
  for (let i = 0; i < 3; i++) g.run("an()");
  assert.equal(g.run("G.bid"), bid); assert.equal(g.run("R"), r); assert.equal(g.run("JSON.stringify(G)"), s0);
  g.run("intro()"); assert.equal(last(g).id, bid, "the bill takes the number that analysis previewed"); assert.equal(g.run("G.bid"), bid + 1);
});
test("rejected provisions are never filed silently under the original title", () => {
  const g = fresh(); set(g, "Mixed Act", "Spend $200 million on education. Colonize the moon."); g.run("an()");
  assert.ok(g.run("DR.bad.length") >= 1); g.run("intro()"); assert.equal(g.run("G.bills.length"), 0); assert.match(g.run("msg"), /rejected/);
  assert.equal(g.run("dfReady()"), false); g.run("dfAccept()"); assert.equal(g.run("dfReady()"), true); g.run("intro()");
  assert.equal(g.run("G.bills.length"), 1); assert.ok(last(g).drop.some(x => /moon/i.test(x)), "the dropped provision is recorded on the bill");
});
test("a federal $400 million proposal is analyzed at national scale", () => {
  const g = fresh("OH", "D", 21); g.run("G.off=4;syncSeat()"); set(g, "National Schools Act", "Spend $400 million on education.", "USH"); g.run("an()");
  const net = g.run("DR.net"); assert.ok(net > 300 && net < 500, "net cost near $400M, got " + net); assert.equal(g.run("DR.fed"), true);
  const h = g.run("rD()"); assert.match(h, /Federal law/); assert.match(h, /federal budget/); assert.ok(!/state budget/.test(h));
  set(g, "State Schools Act", "Spend $400 million on education.", "SH"); g.run("G.off=0;syncSeat()"); g.run("an()"); assert.match(g.run("rD()"), /State law/);
});
test("a private citizen sees a practice desk with no filing controls or committee claims", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:4,nm:"Pat",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); g.run("render=function(){}");
  set(g, "Practice Act", "Spend $200 million on education."); g.run("an()");
  const h = g.run("vD()"); assert.match(h, /Practice desk/); assert.ok(!/Review for introduction/.test(h) || /disabled/.test(h.slice(h.indexOf("Review for introduction") - 80, h.indexOf("Review for introduction"))));
  assert.ok(!/decide whether it clears committee/.test(h)); assert.match(h, /Only a member can file a bill/); assert.match(h, /Practice count/);
  g.run("intro()"); assert.equal(g.run("G.bills.filter(b=>b.sp.id==0).length"), 0);
});
test("saved drafts keep title and text, reopen, delete, and survive save and load", () => {
  const g = fresh(); set(g, "Saved Act", "Raise the minimum wage by $1."); g.run("dfSave()"); assert.equal(g.run("G.drafts.length"), 1);
  g.run("dfNew()"); assert.equal(g.run("TXT"), ""); const id = g.run("G.drafts[0].id"); g.run(`dfOpen(${id})`);
  assert.equal(g.run("TTL"), "Saved Act"); assert.equal(g.run("TXT"), "Raise the minimum wage by $1."); assert.equal(g.run("DR"), null, "an opened draft must be analyzed again");
  const t = load(), x = g.run("saveText()"); assert.ok(t.run(`loadText(${JSON.stringify(x)})`)); assert.equal(t.run("G.drafts[0].t"), "Saved Act"); assert.equal(t.run("G.drafts[0].x"), "Raise the minimum wage by $1.");
  g.run(`dfDel(${id})`); assert.equal(g.run("G.drafts.length"), 0);
});
test("the title survives committee, the floor and enactment", () => {
  const g = fresh(); g.run(`function align(P,party){party=party||'D';const i=bi(P);for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p=party;m.ideo=i;m.loy=1;m.rel=50}});G.gov.p=party;G.gov.ideo=i;G.prs.p=party;G.prs.ideo=i;G.n.pp=party;IX=null;CHALL.forEach(organize)}`);
  set(g, "Fair Fees Act", "Raise sales tax by 0.2 points."); g.run("an()"); g.run("align(DR.P);an();intro()"); const id = last(g).id;
  for (let i = 0; i < 16; i++) { const b = g.run(`(G.bills.concat(G.done)).find(b=>b.id==${id})`); if (b.st == "law" || b.st == "dead") break; g.run("G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});tick(1)") }
  assert.equal(g.run(`(G.bills.concat(G.done)).find(b=>b.id==${id}).t`), "Fair Fees Act"); assert.ok(g.run("G.S.OH.laws.some(l=>l.title=='Fair Fees Act')"), "the enacted law carries the title");
});
test("a title with markup is escaped where it is shown", () => {
  const g = fresh(); set(g, "<img src=x onerror=alert(1)> Act", "Spend $100 million on education."); g.run("an()"); assert.ok(!g.run("rD()").includes("<img src=x"), "the analysis escapes the title"); g.run("intro()"); assert.ok(!last(g).t.includes("<img"), "the stored title is escaped");
});
test("starting a new career clears the previous career's analysis and title", () => {
  const g = fresh(); set(g, "Old Act", "Spend $200 million on education."); g.run("an()");
  g.run('newGame({st:"OH",pt:"D",sd:5,nm:"Pat",ix:-40,start:"office",pri:["edu"],se:"comp"})');
  assert.equal(g.run("DR"), null); assert.equal(g.run("TTL"), "");
});

test("the Office agenda shows where legislation on each platform promise stands, and updates as a bill moves", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:8,nm:"A",ix:-40,start:"office",pri:["edu","hlt"],se:"comp"})'); g.run("render=function(){}"); g.run("G.intro=0;G.plat=['edu','hlt']");
  // The drafting action now lives once, in "Your legislation"; the agenda links to the
  // work instead of repeating the same key (independent Office review, #65).
  let h = g.run("agendaH()"); assert.equal((h.match(/Not started/g) || []).length, 2); assert.doesNotMatch(h, /tab='Draft'/); assert.match(g.run("officeBillsH([])"), /tab='Draft'/);
  g.run("TTL='Education Act';TXT='Spend $50 million on education.';an();intro()"); h = g.run("agendaH()"); assert.match(h, /In progress/); assert.match(h, /Education Act/); assert.equal((h.match(/Not started/g) || []).length, 1);
  g.run("G.bills.find(b=>b.sp.id==0).st='law'"); assert.match(g.run("agendaH()"), /Delivered/);
  const c = load(); c.run('newGame({st:"OH",pt:"D",sd:8,nm:"C",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); assert.equal(c.run("agendaH()"), "", "a citizen has no legislative agenda");
});

// ---- audit 3: pasted titles, analyses that outlive the quarter, drafts that leak between careers
test("a pasted Title line survives repeated splitting, analysis and rendering", () => {
  const g = fresh(); g.run('TTL="";TXT="Title: Harbor Act\\nSpend $100 million on education.";ICH="SH"');
  for (let i = 0; i < 3; i++) g.run("dfSplit()");
  assert.equal(g.run("TTL"), "Harbor Act", "later calls must not erase the extracted title");
  g.run("an()"); assert.equal(g.run("DR.title"), "Harbor Act"); g.run("vD()"); g.run("an()");
  assert.equal(g.run("TTL"), "Harbor Act"); assert.equal(g.run("DR.title"), "Harbor Act"); assert.equal(g.run("dfFresh()"), true);
  g.run("G.off=1;syncSeat()"); g.run("an()"); g.run("intro()"); assert.equal(last(g).t, "Harbor Act");
});
test("an analysis expires when time passes, even though the draft is unchanged", () => {
  const g = fresh(); g.run("G.off=1;syncSeat()"); set(g, "Education Act", "Spend $200 million on education."); g.run("an()");
  assert.equal(g.run("dfFresh()"), true); const net0 = g.run("DR.net");
  g.run("tick(1)"); assert.equal(g.run("dfFresh()"), false, "a quarter later the analysis is out of date");
  assert.equal(g.run("dfReady()"), false); assert.match(g.run("dfStatus()[1]"), /Time has passed/); assert.match(g.run("rD()"), /out of date/);
  const n = g.run("G.bills.length"); g.run("intro()"); assert.equal(g.run("G.bills.length"), n, "the stale bill is not filed");
  assert.match(g.run("msg"), /Time has passed/);
  g.run("an()"); assert.equal(g.run("dfFresh()"), true); assert.equal(typeof g.run("DR.net"), "number"); assert.ok(net0 !== undefined);
});
test("an analysis also expires when the bill numbering or the laws in force change", () => {
  const g = fresh(); g.run("G.off=1;syncSeat()"); set(g, "Education Act", "Spend $200 million on education."); g.run("an()");
  g.run("G.bid++"); assert.equal(g.run("dfFresh()"), false, "another bill took the next number");
  g.run("an()"); assert.equal(g.run("dfFresh()"), true);
  g.run("G.S[G.home].laws.push({id:99,title:'Test',items:[]})"); assert.equal(g.run("dfFresh()"), false, "a new law changes the baseline");
});
test("unsaved drafting state never leaks between careers or into a loaded save", () => {
  const g = fresh("OH", "D", 21); set(g, "Secret Act", "Spend $999 million on education."); g.run("an()"); g.run("DFID=7;DRC=1");
  g.run("newGame({st:'GA',pt:'R',sd:'33',nm:'Second',ix:30,start:'office',pri:['edu']})");
  assert.equal(g.run("TTL"), ""); assert.ok(!/999/.test(g.run("TXT")), g.run("TXT")); assert.equal(g.run("DR"), null); assert.equal(g.run("DFID"), 0); assert.equal(g.run("DRC"), 0);
  assert.deepEqual(JSON.parse(g.run("JSON.stringify(G.drafts||[])")), []);
  set(g, "Third Act", "Raise sales tax by 2 points."); g.run("an()"); const t = g.run("saveText()"); g.run("TTL='Leftover';TXT='Leftover text'");
  assert.equal(g.run(`loadText(${JSON.stringify(t)})`), true); assert.equal(g.run("TTL"), ""); assert.ok(!/Leftover/.test(g.run("TXT"))); assert.equal(g.run("DR"), null);
});


test("automatic repeated increase/reduction titles remain unique beyond five bills",()=>{
 const {newGame}=require("./harness");const g=newGame("OH","D",5);
 const titles=JSON.parse(g.run(`JSON.stringify((()=>{G.bills=[];const out=[];for(let i=0;i<12;i++){const t=autoTitle("Raise the sales tax by 0.5 points");G.bills.push({t,sp:{id:0}});out.push(t)}return out})())`));
 assert.equal(new Set(titles).size,12);assert.equal(titles[0],"Sales Tax Increase Act");assert.equal(titles[5],"Sales Tax Increase Act VI");assert.equal(titles[10],"Sales Tax Increase Act 11");
});
