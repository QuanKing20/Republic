"use strict";
// CH66: election lifecycle and campaign honesty. A lost primary or general election ends the player's candidacy for
// that cycle: no next-cycle campaign opens automatically, old signatures do not carry over, and a former officeholder
// must qualify like any other challenger. Status, calendar and previews must say what the rules actually do.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");

const begin = (start = "citizen", seed = 101, pri = ["edu", "hlt"], st = "OH") => {
  const g = load(); g.run(`newGame({st:"${st}",pt:"D",sd:${seed},start:"${start}",se:"comp",nm:"Tester",ix:-40,pri:${JSON.stringify(pri)}})`); g.run("render=function(){}"); return g;
};
const T = (g, n = 1) => { for (let i = 0; i < n; i++) { g.run("tick(1)"); g.run("if(G.en&&!G.en.seen){enSkip();enClose()}"); } };
// Build the 2028 State House contest, file, and lose the Democratic primary (controlled weak campaign).
function losePrimary(seed = 101) {
  const g = begin("organizer", seed);
  g.run("G.n.q=4;G.me.gr=G.me.gr||{sig:0,acc:[],ev:{}};G.me.gr.sig=100;setRun('seat')");
  assert.ok(g.run("G.camp&&G.camp.k=='seat'&&G.camp.yr==2028&&inRace(G.camp)"), "fixture: filed and in the primary");
  g.run("(()=>{const C=G.camp,s=cs(C,G.me);s.nid=0;s.fav=-60;s.ad=0;s.gnd=0;s.end=0;primResolve(C)})()");
  assert.equal(g.run("G.camp.out"), "primary", "fixture: lost the primary");
  assert.equal(g.run("inRace(G.camp)"), false);
  return g;
}

test("after a primary loss, the next cycle opens no campaign and old signatures do not carry over", () => {
  for (const seed of [101, 202, 303]) {
    const g = losePrimary(seed);
    // The primary result is visible now; the election itself still happens in Q4 2028.
    assert.match(g.run("detailH('seat',NEXTY())"), /next on the ballot in 2030/);
    assert.doesNotMatch(g.run("detailH('seat',NEXTY())"), /next on the ballot in 2028/);
    assert.match(g.run("calendar()[0].t"), /Next election you can enter: State legislative seat, November 2030/);
    assert.equal(g.run("phaseH(G.camp)"), "", "phase tracker is hidden once the race is over");
    T(g, 3); // to Q4 2028: elect(2028)
    assert.equal(g.run("G.camp"), null, "no campaign object survives the election");
    assert.equal(g.run("G.run"), "none", "no automatic next-cycle run");
    assert.equal(g.run("G.me.gr.sig"), 0, "old-cycle signatures are cleared");
    assert.equal(g.run("JSON.stringify(G.me.pet)"), "{}");
    assert.equal(g.run("JSON.stringify(G.me.fld)"), "{}");
    T(g, 1); // Q1 2029: no ensureCamp should appear
    assert.equal(g.run("G.camp"), null, "no 2030 campaign appears by itself");
    const refused = g.run("(()=>{const why=setRun('seat')||'';return{why,run:G.run,camp:!!G.camp}})()");
    assert.equal(refused.run, "none"); assert.equal(refused.camp, false);
    assert.match(refused.why, /signatures/i, "a former challenger must qualify again");
    g.run("G.cap=10");
    for (let i = 0; i < 6 && g.run("legal('seat').ok") === false; i++) g.run("grPetition('walk')");
    assert.equal(g.run("legal('seat').ok"), true, "fresh signatures qualify the new cycle");
    g.run("setRun('seat')");
    assert.equal(g.run("G.run"), "seat");
    assert.ok(g.run("G.camp&&G.camp.yr==2030&&G.camp.fl==1"), "explicit declaration files the new campaign");
  }
});

test("a sitting officeholder keeps the automatic re-election campaign; a defeated legislator does not", () => {
  // Incumbent wins re-election in 2028 and has the default 2030 campaign created afterwards.
  const win = begin("office", 31);
  win.run("G.n.q=4;G.cap=8;setRun('seat');(()=>{const C=G.camp,s=cs(C,G.me);s.nid=90;s.fav=50;s.ad=50;s.gnd=50;s.end=3})()");
  T(win, 3); // Q4 2028 elect
  assert.ok(win.run("G.off") >= 0, "fixture: incumbent won re-election");
  assert.equal(win.run("G.run"), "seat", "sitting member keeps a default re-election run");
  assert.ok(win.run("G.camp&&G.camp.yr==2030&&G.camp.k=='seat'"), "the automatic next-cycle campaign exists for the sitting incumbent");
  assert.equal(win.run("G.camp.fl"), 0, "the automatic campaign is not filed before the filing deadline");
  const incView = win.run("vE()");
  assert.match(incView, /Re-election campaign open: State legislative seat/, "the unfiled automatic campaign says so");
  assert.doesNotMatch(incView, /On the ballot:|You filed for the 2030 election/, "it does not claim a filing that has not happened");
  assert.match(incView, /filing is automatic at the deadline/);
  // Defeated sitting member: elect ends the seat and clears the auto-campaign.
  const lose = begin("office", 41);
  lose.run("G.n.q=4;G.camp=null;G.run='seat';const C=buildContest('seat',2028,{npc:0});G.camp=C;(()=>{const s=cs(C,G.me);s.nid=0;s.fav=-60;s.ad=0;s.gnd=0;s.end=0})()");
  lose.run("(()=>{const C=G.camp;const settled=C.campElection||null;return null})()");
  // Resolve the general as a loss by making the incumbent's own stock weak, then run elect.
  lose.run("G.n.q=6;tick(1)");
  assert.equal(lose.run("G.off"), -1, "fixture: incumbent lost re-election");
  assert.equal(lose.run("G.run"), "none", "a defeated incumbent is not given an automatic campaign");
  assert.equal(lose.run("G.camp"), null);
  assert.equal(lose.run("balEst('seat')"), false, "a former seat does not make a challenger established");
});

test("withdrawal leaves no campaign, preserves funds and keeps signatures until the cycle ends", () => {
  const g = begin("organizer", 52);
  g.run("G.n.q=4;G.me.gr.sig=100;G.cash=7;setRun('seat')");
  const cash = g.run("G.cash");
  T(g, 1); // Q2 2028: filing closed, still in the race
  g.run("cdFile('none')");
  assert.equal(g.run("G.run"), "none");
  assert.equal(g.run("G.camp"), null, "withdrawal clears the campaign");
  assert.equal(g.run("G.cash"), cash, "campaign funds are preserved");
  assert.equal(g.run("G.me.gr.sig"), 100, "signatures are not returned but remain on record during the cycle");
  assert.match(g.run("calendar()[0].t"), /Next election you can enter: State legislative seat, November 2030/);
  T(g, 2); // Q4 2028 elect
  assert.equal(g.run("G.me.gr.sig"), 0, "the cycle ends; signatures expire");
  T(g, 1); // Q1 2029
  assert.equal(g.run("G.camp"), null, "a withdrawn candidate is not auto-enrolled next cycle");
});

test("next-cycle status text is truthful after elimination", () => {
  const g = losePrimary(101);
  T(g, 1); // Q2 2028
  const view = g.run("vE()");
  assert.doesNotMatch(view, /class="phase"/, "the campaign phase tracker is gone");
  assert.doesNotMatch(view, /Campaign strategy/, "no campaign brief for a race that is over");
  assert.match(view, /Not on the November ballot/);
  assert.match(view, /next on the ballot in 2030/);
  const cal = g.run("calendar()");
  assert.match(cal[0].t, /Next election you can enter/);
  assert.equal(cal[0].t.includes("2028"), false, "the calendar no longer points at the race just lost");
  g.run("G.n.q=5");
  assert.match(g.run("citSteps()"), /next election you can enter is 2030/);
});

test("Meet voters preview matches the actual town-hall outcome for newcomers", () => {
  const prep = () => {
    const g = begin("organizer", 31);
    g.run("G.n.q=4;G.me.gr.sig=100;G.plat=[];G.cap=9;setRun('seat')");
    g.run("G.bills=[];G.done=[];G.me.acc=[]");
    const k = g.run("outreachNext(G.camp).k");
    return { g, k };
  };
  // Newcomer, no record on the issue: +1 and the preview says so.
  { const { g } = prep(); const r0 = g.run("R"); const desc = g.run("outreachDesc(G.camp)");
    assert.equal(g.run("R"), r0, "preview consumes no randomness");
    assert.match(desc, /No record on it yet/); assert.match(desc, /\+1 campaign favorability/);
    const f0 = g.run("cs(G.camp,G.me).fav"); g.run("outreach()"); assert.ok(Math.abs(g.run("cs(G.camp,G.me).fav") - f0 - 1) < 1e-9, "actual gain is +1");
  }
  // Platform promise with no bill or law: -2, and the preview discloses it and names the alternatives.
  { const { g, k } = prep(); g.run(`G.plat=[${JSON.stringify(k)}]`); const desc = g.run("outreachDesc(G.camp)");
    assert.match(desc, /platform promise with no bill or law/); assert.match(desc, /−2 campaign favorability/); assert.match(desc, /Door-to-door|appearances/);
    const opp = g.run("mainOpp(G.camp)"); const o0 = opp ? g.run("cs(G.camp,mainOpp(G.camp)).fav") : null;
    const f0 = g.run("cs(G.camp,G.me).fav"); g.run("outreach()");
    assert.ok(Math.abs(g.run("cs(G.camp,G.me).fav") - f0 + 2) < 1e-9, "actual loss is -2");
    if (opp) assert.ok(Math.abs(g.run("cs(G.camp,mainOpp(G.camp)).fav") - o0 - 1.2) < 1e-9, "opponent gains 1.2 when the promise has nothing behind it");
  }
  // A bill moving but no law: +2.5; a passed law: +4.5.
  { const { g, k } = prep();
    const built = g.run(`(()=>{const k=${JSON.stringify(k)},txt="Spend $100 million on "+CATS[k]+".";const d=parse(txt,G.S[G.home],false);G.bills=[mkB("Concern Act",d.P,{id:0,p:"D"},G.S[G.home],999)];return{iss:[...bx(G.bills[0]).iss],desc:outreachDesc(G.camp)}})()`);
    assert.ok(built.iss.includes(k), "fixture: a filed bill on the concern");
    assert.match(built.desc, /\+2\.5 campaign favorability/); assert.match(built.desc, /bill moving but no law yet/);
    const f0 = g.run("cs(G.camp,G.me).fav"); g.run("outreach()"); assert.ok(Math.abs(g.run("cs(G.camp,G.me).fav") - f0 - 2.5) < 1e-9, "actual gain is +2.5");
  }
  { const { g, k } = prep(); g.run(`G.plat=[${JSON.stringify(k)}];G.me.acc=[{iss:[${JSON.stringify(k)}],t:"Concern Act",q:0,ch:"SH"}]`);
    const desc = g.run("outreachDesc(G.camp)"); assert.match(desc, /\+4\.5/); assert.match(desc, /law you passed/);
    const f0 = g.run("cs(G.camp,G.me).fav"); g.run("outreach()"); assert.ok(Math.abs(g.run("cs(G.camp,G.me).fav") - f0 - 4.5) < 1e-9);
  }
});

test("a public pledge adds to the platform only with disclosure; the three-issue limit is for the initial choice", () => {
  const g = begin("office", 61, ["edu", "hlt", "inf"]);
  assert.equal(g.run("G.plat.length"), 3, "creation keeps three issues");
  const s5 = begin("office", 62, ["edu", "hlt", "inf", "hou", "wel"]);
  assert.equal(s5.run("G.plat.length"), 3, "more than three creation issues are sliced to three");
  g.run("ecnPost('Housing','ten','hou',null,'Rents are up.')");
  const id = g.run("G.inbox.find(i=>i.k=='ecn').id");
  const label = g.run(`G.inbox.find(i=>i.id==${id}).opts.find(o=>o.id=='pledge').l`);
  assert.match(label, /adds housing to your platform/i, "the option says it adds an issue");
  assert.match(g.run(`G.inbox.find(i=>i.id==${id}).why`), /beyond the three chosen at the start/);
  const res = g.run(`(()=>{const it=G.inbox.find(i=>i.id==${id});let out="";ecnAns(it,'pledge',t=>out=t);return{out,plat:G.plat.slice(),html:officePlatformH()}})()`);
  assert.equal(res.plat.length, 4); assert.ok(res.plat.includes("hou"));
  assert.match(res.out, /added it to your platform/); assert.match(res.out, /now 4 issues/); assert.match(res.out, /three-issue limit applies to the initial choice/);
  assert.match(res.html, /4 issues \(3 chosen at start \+ 1 added by pledge\)/);
  assert.match(res.html, /public pledge from your inbox can add another issue/);
  const blocked = g.run("(()=>{togglePlat('jobs');return{msg,len:G.plat.length}})()");
  assert.equal(blocked.len, 4); assert.match(blocked.msg, /room for three promises at the start/);
});

test("old saves without petition fields still load, expire stale signatures and start out of the race", () => {
  const g = begin("office", 77);
  const x = JSON.parse(g.run("saveText()"));
  delete x.G.me.gr; delete x.G.me.pet; delete x.G.me.fld; delete x.G.me.held; delete x.G.me.nr;
  x.G.off = -1; x.G.run = "none"; x.G.camp = null; x.G.n.q = 6; // Q3 2028; tick reaches Q4 2028 election
  const t = load();
  assert.equal(t.run(`loadText(${JSON.stringify(JSON.stringify(x))})`), true, "old save loads");
  assert.equal(t.run("balEst('seat')"), false, "no stale filing record makes a former official established");
  assert.equal(t.run("legal('seat').ok"), false, "new-cycle ballot access is required");
  t.run("render=function(){}");
  assert.doesNotThrow(() => t.run("vE();detailH('seat',NEXTY());calendar()"));
  T(t, 1);
  assert.equal(t.run("G.run"), "none");
  assert.equal(t.run("G.camp"), null);
  assert.equal(t.run("JSON.stringify(G.me.pet)"), "{}");
});

test("previews and status readouts are pure and leave the random stream and save unchanged", () => {
  const g = begin("office", 88);
  g.run("G.n.q=4;G.camp=null;setRun('seat')");
  const r0 = g.run("R"), s0 = g.run("saveText()");
  g.run("outreachNext(G.camp);outreachDesc(G.camp);balEst('seat');calendar();detailH('seat',NEXTY());officePlatformH();phaseH(G.camp);");
  assert.equal(g.run("R"), r0, "previews consume no random numbers");
  assert.equal(g.run("saveText()"), s0, "previews mutate no saved state");
  const h = load(); assert.ok(h.run(`loadText(${JSON.stringify(g.run("saveText()"))})`));
  assert.equal(h.run("saveText()"), g.run("saveText()"), "save round trip is exact");
});
