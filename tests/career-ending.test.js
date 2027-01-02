"use strict";
// A career has an ending (desktop-preview/src/ending.js, docs/research/career-ending.md).
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load.js");
const load = previewLoader();
const start = (o = {}) => { const g = load(); g.run(`newGame(${JSON.stringify({ st: "OH", pt: "D", sd: 14, nm: "D W", start: "office", age: 40, se: "safe", ...o, age: Math.min(70, o.age || 40) })})`); if (o.age > 70) g.run(`G.me.age0=${o.age}`); return g; };
// one quarter with the player's own button, past the "matters are waiting" question
const step = g => g.run(`(()=>{if(G.en)G.en.seen=1;G.mm=[];nq(1);if(ADV)advGo();return epOver()})()`);
const play = (g, n, stop = "epOver()") => { let i = 0; while (i < n && !g.run(stop)) { step(g); i++; } return i; };

// National Vital Statistics Reports vol. 74 no. 2, United States Life Tables 2022, table 1, total population: chance of dying within the year at 70 to 99.
// https://www.cdc.gov/nchs/data/nvsr/nvsr74/nvsr74-02.pdf, read 2027-01-02. Life expectancy in the same table: 12.0 years at 75, 8.9 at 80, 6.4 at 85, 4.4 at 90.
const TABLE = { 70: .020179, 75: .030467, 80: .050833, 85: .086054, 90: .148104, 95: .240942, 99: .329650 };
test("life table: the game holds the published figures and gives back the published years of life", () => {
  const g = load();
  assert.equal(g.run("EPQX.length"), 30);
  for (const [a, q] of Object.entries(TABLE)) assert.ok(Math.abs(g.run(`epQx(${a})`) - q) < .00002, "age " + a);
  for (const [a, e] of [[75, 12], [80, 8.9], [85, 6.4], [90, 4.4]]) {
    const mean = g.run(`(()=>{let s=0;for(let i=0;i<1000;i++)s+=epYears(${a},(i+.5)/1000);return s/1000})()`);
    assert.ok(Math.abs(mean - e) < .35, `years left at ${a}: ${mean} against ${e}`);
  }
});

test("retire now from office: the seat is given up, the career is over and time stops", () => {
  const g = start(); play(g, 6);
  const before = g.run("JSON.stringify(G)");
  g.run("epOpen();epScreen()"); g.run("EPV=''");
  assert.equal(g.run("JSON.stringify(G)"), before, "looking at the page changes nothing");
  g.run("epOpen('now');epGo()");
  assert.deepEqual(JSON.parse(g.run("JSON.stringify([G.epi.how,G.off,G.run,G.camp,G.inbox.some(i=>i.st=='open')])")), ["now", -1, "none", null, false]);
  const q = g.run("G.n.q"); g.run("nq(4)"); assert.equal(g.run("G.n.q"), q, "the calendar stands still");
  const h = g.run("epScreen()"); assert.match(h, /<h1[^>]*>W resigns after one year in the State House|<h1[^>]*>W goes home after one year in the State House/); assert.match(h, /W resigned as State Representative/); assert.match(h, /Begin a new career/);
});

test("last term: the player keeps the desk until the successor is sworn in, then the career ends", () => {
  const g = start(); play(g, 2); assert.equal(g.run("epTerm()"), ""); const yr = g.run("seatYr()");
  play(g, 20); assert.equal(g.run("G.epi&&G.epi.how"), "term"); assert.equal(g.run("G.off"), -1);
  const end = g.run("G.n.q"), ey = (yr - 2027) * 4 + 3; assert.ok(end > ey && end <= ey + 2, `ended ${end}, election ${ey}`);
  assert.equal(g.run("epRaces().lost"), 0, "leaving is not a defeat");
});

test("last term: can be taken back, and running again cancels it", () => {
  const g = start(); play(g, 1); g.run("epTerm()"); assert.ok(g.run("!!G.epx.rt")); g.run("epTermOff()");
  assert.equal(g.run("!!G.epx.rt||!!G.me.nr"), false); play(g, 12); assert.equal(g.run("epOver()"), false);
});

// One test for each career, so they can be run side by side (--test-name-pattern="age .* 15").
for (const sd of [14, 15, 16, 17]) test(`age: nothing before 75, two warnings, at least ten quarters, and an end, career ${sd}`, () => {
  const g = start({ age: 74, sd }); let first = null, second = null, ended = null, n = 0;
  while (ended === null && n++ < 160) {
    step(g); const q = g.run("G.n.q");
    if (first === null && g.run("!!(G.epx.hp&&G.epx.hp.s>=1)")) { first = q; assert.ok(g.run("ageOf(G.me)") >= 75); }
    if (second === null && g.run("!!(G.epx.hp&&G.epx.hp.s>=2)")) second = q;
    if (g.run("epOver()")) ended = q;
  }
  assert.ok(first !== null && second !== null && ended !== null, [first, second, ended].join()); assert.ok(ended - first >= 9 && second - first >= 5 && ended - second >= 3, [first, second, ended].join());
  assert.equal(g.run("G.epi.how"), "health"); assert.ok(g.run("G.epi.age") < 112);
});

test("age: careers do not all end in the same quarter", () => {
  const g = start({ age: 75 }), e = []; for (let i = 1; i < 300; i++) e.push(g.run(`G.sx.ps=${i * 7};delete G.epx;epHealth(epx(),0);G.epx.hp.e`));
  assert.ok(new Set(e).size > 30); const mean = e.reduce((a, b) => a + b) / e.length / 4;
  assert.ok(mean > 9 && mean < 12, "about the table's 12 years at 75, less the last two at home: " + mean);
});

test("rest costs one slot and buys six quarters, once", () => {
  const g = start({ age: 75 }); play(g, 1); const e = g.run("G.epx.hp.e"), m = g.run("slotMax()");
  g.run("epiAct({sub:'ephealth'},'eprest');epiAct({sub:'ephealth'},'eprest')");
  assert.equal(g.run("G.epx.hp.e") - e, 6); assert.equal(g.run("slotMax()"), m - 1);
});

test("staying on against advice can end at the desk; only then does the page say so", () => {
  let died = 0, n = 0;
  for (let sd = 1; sd <= 24; sd++) { const g = start({ sd: 3, age: 76 }); g.run(`G.sx.ps=${sd*11};`+"G.n.q=8;G.epx={hp:{e:8,s:2,stay:1}}"); g.run("epiAfter()"); n++; if (g.run("G.epi.how") == "died") { died++; assert.match(g.run("epScreen()"), /<h1[^>]*>W dies in office at \d+/); } else assert.doesNotMatch(g.run("epScreen()"), /died|\bdies\b/); }
  assert.ok(died >= 3 && died <= 15, died + " of " + n);
  const g = start({ age: 76 }); g.run("G.epx={hp:{e:0,s:2}};epiAfter()"); assert.equal(g.run("G.epi.how"), "health", "somebody who did not insist is never killed at the desk");
});

test("an older career, player aged 100 and no record of any of this, still gets ten quarters", () => {
  const g = start({ age: 75 }); play(g, 4); const raw = JSON.parse(g.run("JSON.stringify({v:SAVE_VER,G})")); g.run("delete G.epx;G.me.age0=100");
  step(g); const e = g.run("G.epx.hp.e") - g.run("G.n.q"); assert.ok(e >= 10, e); assert.equal(g.run("epOver()"), false); assert.ok(raw.G);
  play(g, 40); assert.ok(g.run("epOver()")); const h = g.run("epScreen()"); assert.doesNotMatch(h, /undefined|NaN|null/); assert.doesNotMatch(h, /then and now/, "no day-one figures, so none are shown");
});

test("an ended career survives saving and loading, byte for byte, on its closing page", () => {
  const g = start(); play(g, 9); g.run("epDo('now')"); const page = g.run("epScreen()"), a = g.run("JSON.stringify(G)"), save = g.run("saveText?saveText():''".replace("saveText?saveText():''", "typeof saveText=='function'?saveText():JSON.stringify({v:SAVE_VER,G})"));
  const h = load(); assert.equal(h.ctx.__x = undefined, undefined); h.ctx.__s = save; assert.ok(h.run("loadText(__s)")); assert.equal(h.run("epOver()"), true); assert.equal(h.run("epScreen()"), page); assert.ok(a.length > 1000);
  assert.match(h.run("epLabel()"), /^Retired/); assert.equal(h.run("metaOf().off"), h.run("epLabel()"));
});

test("every start can end on day one with a complete page", () => {
  for (const st of ["office", "citizen", "organizer"]) { const g = start({ start: st }); g.run("epDo('now')"); const h = g.run("epScreen()"); assert.doesNotMatch(h, /undefined|NaN|\bnull\b|\$\{/, st); assert.match(h, /<h1/); }
  const g = start({ start: "citizen" }); g.run("epDo('now')"); assert.match(g.run("epScreen()"), /<h1[^>]*>W never ran for office/);
  const m = start(); m.run("epDo('now')"); const h = m.run("epScreen()"); assert.match(h, /<h1[^>]*>[^<]*less than one year in the State House/i); assert.match(h, /W resigned as State Representative/); assert.doesNotMatch(h, /never ran|Citizen/); assert.match(m.run("epLabel()"), /once State Representative/);
});

test("the way in and the second warning: looking at retirement answers nothing", () => {
  const g = start({ age: 76 }); assert.match(g.run("HSUB='me';vHist()"), /class="ep-link"/); assert.doesNotMatch(g.run("HSUB='world';vHist()"), /ep-link/);
  g.run("G.epx={hp:{e:4,s:1}};epiAfter()"); const id = g.run("G.inbox.find(i=>i.sub=='eplast').id");
  g.run(`inboxAct(${id},'epask')`); assert.match(g.run("epScreen()"), /Leave public life/); assert.equal(g.run(`G.inbox.find(i=>i.id==${id}).st`), "open");
  g.run(`epClose();inboxAct(${id},'epterm')`); assert.ok(g.run("!!G.epx.rt")); assert.ok(g.run("G.epx.hp.e>=(seatYr()-2027)*4+5"), "the doctor lets the term be finished");
  g.run("epOpen()"); assert.match(g.run("epScreen()"), /This is your last term/); g.run("epOpen('back');epGo()"); assert.equal(g.run("!!G.epx.rt"), false);
});

test("a race is kept as it was decided: who, and by how much", () => {
  const g = start({ sd: 21 }); play(g, 12, "!!(G.epx&&G.epx.rc&&G.epx.rc.length)"); const r = JSON.parse(g.run("JSON.stringify(G.epx.rc[0])"));
  assert.equal(r.y, 2028); assert.equal(r.k, "seat"); assert.ok(r.n && r.a > 0 && r.b > 0 && r.a + r.b <= 100.2, JSON.stringify(r)); assert.equal(r.w === 1, r.a > r.b);
  assert.equal(r.w, g.run("G.ms.some(m=>m.k=='wonseat2028')?1:0"));
});

test("names typed by the player are escaped on both pages", () => {
  const g = start({ nm: "<img src=x onerror=1>" }); g.run("G.me.acc=[{q:0,t:'<b id=evil>',iss:['jobs'],ch:'SH'}]");
  for (const s of ["epOpen('now')", "epDo('now')"]) { g.run(s); const h = g.run("epScreen()"); assert.doesNotMatch(h, /<img src=x|<b id=evil/); }
});

test("worlds run by tick() alone never end, and drawing the pages changes nothing", () => {
  const g = start({ age: 90 }); g.run("for(let i=0;i<60;i++)tick(1)"); assert.equal(g.run("epOver()"), false); assert.equal(g.run("!!(G.epx&&G.epx.hp)"), false);
  g.run("epDo('now')"); const a = g.run("JSON.stringify(G)"); g.run("epScreen();epScreen()"); assert.equal(g.run("JSON.stringify(G)"), a);
});

test("serving out a term: a member keeps a vote, a governor and a President have powers and no vote", () => {
  const g = start(); assert.match(g.run("epAskH()"), /your staff and your vote stay yours/);
  for (const o of [1, 2]) { const h = g.run(`(()=>{const was=G.off;G.off=${o};try{return epAskH()}finally{G.off=was}})()`); assert.match(h, /your staff and your powers stay yours/); assert.doesNotMatch(h, /your vote stay/); }
});

test("a last term offers no next race: Elections, the calendar, the petition and the money all know it", () => {
  const g = start({ st: "PA" }); play(g, 2);
  g.run(`G.inbox.push({id:G.iid++,k:"camp",key:"open2028",sub:"info",q:G.n.q,due:G.n.q+3,st:"open",t:"An open seat in 2028",body:"",opts:[]})`);
  g.run(`G.cr=50;fundsClose({id:900,st:"PA",yr:2028},"seat",0)`);
  const keep = () => g.run(`G.inbox.find(i=>i.sub=="left"&&i.st=="open").opts.map(o=>o.id).join()`);
  assert.equal(keep(), "keep,party,charity");
  assert.match(g.run("cpRoadH()"), /cp-road/);
  assert.equal(g.run("epTerm()"), "");
  assert.equal(keep(), "party,charity", "nobody holds money for a campaign that cannot come");
  assert.equal(g.run(`G.inbox.find(i=>i.key=="open2028").st`), "expired");
  assert.equal(g.run("cpRoadH()"), ""); assert.equal(g.run("cdView()"), "");
  const h = g.run("rkNext()"); assert.match(h, /This is your last term/); assert.doesNotMatch(h, /Raise money/);
  g.run(`G.me.ptk="gov";G.me.pet={gov:5}`); g.run("balVolTick()"); assert.equal(g.run("G.me.pet.gov"), 5, "volunteers stop collecting names");
  g.run("epTermOff()"); assert.equal(keep(), "keep,party,charity", "changing your mind brings the choice back");
  assert.match(g.run("cpRoadH()"), /cp-road/);
});

test("sitting out an election is not a term won: a first-term governor may run again four years later", () => {
  const g = start({ st: "PA" }); g.run(`G.off=1;G.me.tm=1;G.run="none";G.camp=null;G.me.nr={yr:2030,q:G.n.q};G.n.q=10`);
  const h = g.run("cpRoadH()"), row = /<tr class="cpr-held">.*?<\/tr>/.exec(h)[0];
  assert.doesNotMatch(h, /The law bars another term now/); assert.doesNotMatch(row, /Governor, 2034: term limit reached/);
});

test("the last weeks: no card promises more time than is left before the election", () => {
  const g = start(); play(g, 2); g.run("epTerm()"); play(g, 20, "G.inbox.some(i=>i.sub=='ltfare')");
  const [due, eq] = JSON.parse(g.run("JSON.stringify([G.inbox.find(i=>i.sub=='ltfare').due,(seatYr()-2027)*4+3])")); assert.ok(due <= eq, `due ${due}, election ${eq}`);
  const q = g.run("G.n.q"); g.run("G.mm=[];nq(4);if(ADV)advGo()"); assert.equal(g.run("G.n.q"), q, "a year's skip stops at the goodbye");
});

test("who remembers you: a protégé, the successor and a rival come before people who only voted along", () => {
  const g = start(); play(g, 9);
  g.run(`(()=>{for(const c of CHALL)for(const m of members(c))m.rv=0;for(const i in G.pool)G.pool[i].rv=0;const M=CHALL.flatMap(members).filter(m=>!m.P).slice(0,9);for(const m of M){m.mem=[];m.rel=0;m.rv=0}
   for(const m of M.slice(0,5)){m.mem=[{q:1,k:"help",w:6,t:"you voted for their Clean Water Act"}];m.rel=60}
   globalThis.PR=M[5];PR.mem=[{q:8,k:"help",w:3,t:"you took them under your wing"}];PR.rel=5;(G.me.al=G.me.al||{}).pr=[PR.id];
   globalThis.RV=M[6];RV.rv=1;RV.rel=-40;RV.mem=[{q:3,k:"slight",w:-2,t:"you voted against their Farm Roads Act"}];
   M[7].rel=-50;M[7].mem=[{q:2,k:"slight",w:-7,t:"you voted against their Parks Act"}]})()`);
  g.run("epOpen('now');epGo()");
  const L = JSON.parse(g.run("JSON.stringify(epPeople().map(o=>[o.m.id,o.tie,o.neg||0]))")), ids = JSON.parse(g.run("JSON.stringify([PR.id,RV.id])"));
  assert.deepEqual(L.find(x => x[0] === ids[0]).slice(1), ["Your protégé", 0]); assert.deepEqual(L.find(x => x[2]), [ids[1], "Your rival", 1]);
});

test("a finished career is not asked about as if it were still running", () => {
  const g = start(); play(g, 2); g.run("epOpen('now');epGo()"); g.run("MN.ask='replace'");
  const h = g.run("askH()"); assert.doesNotMatch(h, /Replace your current career/); assert.match(h, /closing page/);
});

test("three ways to begin the story, one office without a bar, and no holes beside the promises", () => {
  const seen = new Set();
  for (let sd = 5; sd < 30 && seen.size < 3; sd++) { const g = start({ sd }); play(g, 1); g.run("epOpen('now');epGo()"); const s = g.run("epStory()[0]"); assert.match(s, /Ohio/); assert.match(s, /2027/); assert.match(s, /40/); seen.add(s.slice(0, 8)); assert.equal(g.run("epRoadH()"), ""); }
  assert.equal(seen.size, 3);
});

test("the inside pages: parts are shared over as few pages as fit, in order, none lost, and the most even way wins", () => {
  // the height of parts i to j-1 on one page: one below the other, 30 between them
  const g = load(), sh = (h, room) => JSON.parse(g.run(`(()=>{const h=${JSON.stringify(h)};return JSON.stringify(epShare(h.length,(i,j)=>h.slice(i,j).reduce((a,x)=>a+x,30*(j-i-1)),${room}))})()`));
  assert.deepEqual(sh([300, 200, 100], 700), [[0, 3]]);
  assert.deepEqual(sh([300, 300, 300, 100], 700), [[0, 2], [2, 4]]);
  assert.deepEqual(sh([300, 900, 100], 700), [[0, 1], [1, 2], [2, 3]], "a part taller than the window stands alone");
  for (const room of [250, 400, 538, 818, 1400]) { const h = [380, 340, 310, 200, 130], A = sh(h, room); assert.deepEqual(A.flatMap(([i, j]) => h.map((_, k) => k).slice(i, j)), [0, 1, 2, 3, 4]); for (const [i, j] of A) assert.ok(j - i === 1 || h.slice(i, j).reduce((a, x) => a + x, 30 * (j - i - 1)) <= room); }
});

test("a law says what it does, and an act passed again and again is added up", () => {
  const g = start(); g.run(`(()=>{const s=h0();G.me.acc=[];for(let i=0;i<3;i++){const P=[{t:"sp",k:"inf",d:2}],L=enact(s,{p:P,t:"Roads and Bridges Act"},"Roads and Bridges Act",G.n.q);G.me.acc.push({q:G.n.q,t:"Roads and Bridges Act",iss:["inf"],ch:"SH"})}})()`);
  const h = g.run("epLawsH()"); assert.match(h, /Three times in 20\d\d/); assert.equal(g.run(`epYrs([2028,2030,2054])`), "Three times, 2028 to 2054"); assert.equal(g.run(`epNth(22)`), "22nd"); assert.match(h, /<small>About \$[\d.]+ (million|billion) more a year for infrastructure, all three together\.<\/small>/);
  const one = g.run("D({t:'sp',k:'inf',d:6},h0())").match(/\$[\d.]+ \w+/)[0]; assert.ok(h.includes(one), "three times two points is six points");
});

test("the paper's two pictures are ones the game ships, with a caption, and each calling goes home to its own place", () => {
  const g = start(); g.run("epDo('now')"); const draws = k => g.run(`scenePaintH(${JSON.stringify(k)})`).includes(k + ".webp"), h = () => g.run("epPageH()"), last = () => g.run("epLastRoom()");
  const both = () => { const a = g.run("epRoom()"), b = last(), x = h(); assert.notEqual(a, b); for (const k of [a, b]) assert.ok(draws(k) && x.includes(k + ".webp"), k + " draws nothing"); assert.match(g.run(`epCap(${JSON.stringify(a)})`), /^[A-Z][^$]+\.$/, a + " has no caption"); for (const k of [a, b]) assert.ok(g.run(`!!EPSEE[${JSON.stringify(k)}]`), k + " has no crop"); };
  both(); const bg = JSON.parse(g.run("JSON.stringify(Object.keys(EPAFT))")), home = bg.map(b => { g.run(`G.me.bg='${b}'`); both(); assert.ok(h().includes("Where W is now")); return last(); });
  assert.equal(bg.length, 7); assert.equal(new Set(home).size, 7, home.join());
  g.run("G.epi.how='health'"); assert.equal(last(), "wide-window"); both(); g.run("G.epi.how='died'"); assert.equal(last(), "wide-flag"); both(); assert.match(h(), /Flags at half-staff/);
  g.run("G.epi.how='now'"); for (const o of [0, 1, 2, 3, 4, 5]) { g.run(`G.me.hy={${o}:4};G.epi.off=${o}`); both(); }
});

test("the paper speaks of the player by name: the word you is left to the people who write letters", () => {
  const plain = h => h.replace(/<section class="ep-mail">.*?<\/section>/gs, "").replace(/<footer.*$/s, "").replace(/<[^>]+>/g, " ");
  for (const how of ["now", "term", "health", "died"]) for (const st of ["office", "citizen"]) { const g = start({ start: st, sd: 21 }); play(g, st == "office" ? 9 : 2); g.run("epDo('now')"); g.run(`G.epi.how='${how}'`); const t = plain(g.run("epPageH()")); assert.ok(t.length > 200); assert.doesNotMatch(t, /\b(you|your|yours|yourself)\b/i, how + " " + st); assert.doesNotMatch(t, /\$S|undefined|\b(he|she|his|hers?|him)\b/i, how + " " + st); }
});

test("a President who finished the last term left office, and was not simply out of it", () => {
  const g = start(); play(g, 3); g.run(`G.n.q=88;G.off=-1;epx().op=[[0,0],[15,5],[55,2],[87,-1]];G.me.hy={0:4,5:10,2:8}`); g.run("epDo('now')");
  const s = g.run("epStory().join(' ')"); assert.match(s, /left office in 2049/); assert.doesNotMatch(s, /was out of office when/); assert.match(g.run("epTitle()"), /^W goes home after eight years as President$/);
});

test("two raises of the minimum wage read as one sum", () => {
  const g = start(); g.run(`(()=>{const s=h0();G.me.acc=[];for(let i=0;i<2;i++){enact(s,{p:[{t:"mw",d:1}],t:"Living Wage Act"},"Living Wage Act",G.n.q);G.me.acc.push({q:G.n.q,t:"Living Wage Act",iss:["wel"],ch:"SH"})}})()`);
  assert.match(g.run("epLawsH()"), /Raised the minimum wage by \$2\.00 in all, to \$[\d.]+\./);
});

// Found by playing a President's whole career by hand on 2027-01-02 (2027 to 2049).
test("a President's last weeks: the farewell waits until the oath, the President is not called an official, and the report does not promise a next chance", () => {
  const g = start(); play(g, 2);
  g.run(`G.off=2;G.run="none";G.camp=null;G.me.tm=2;G.me.pt=2;G.me.hy={0:.5,2:6.25};epx().op=[[0,0],[1,2]];G.prs=G.me`);
  assert.match(g.run('eligP("pres")'), /./, "the law bars a third term");
  let left = 0; for (let i = 0; i < 12 && !left; i++) { step(g); left = g.run("G.off<0&&ltWaits()") ? 1 : 0; }
  assert.ok(left, "the term ran out at the election");
  assert.equal(g.run("OFFN()"), "Outgoing President"); assert.match(g.run('officeSceneH(G.off,"",1)'), /president-office/);
  const it = JSON.parse(g.run(`JSON.stringify(G.inbox.find(i=>i.sub=="ltfare")||null)`));
  assert.ok(it, "the farewell card came"); assert.equal(it.st, "open", "and can still be answered: " + it.res);
  assert.match(g.run(`ltAct(G.inbox.find(i=>i.sub=="ltfare"),"ltspeech")`), /networks/, "it is a President's address, not a speech in the chamber");
  step(g); step(g);
  assert.equal(g.run("OFFN()"), "Former President"); assert.match(g.run('officeSceneH(G.off,"",1)'), /citizen-office/);
  const s = g.run(`(()=>{const s=sxOpen().find(x=>x.k=="out")||STY.out.mk();return s.t+" | "+s.why+" | "+s.log.map(l=>l.t).join(" ")+" | "+sxAskOf(s).body})()`);
  assert.match(s, /After the White House/); assert.doesNotMatch(s, /next chance|belongs to someone else|comeback/);
  g.run("epOpen()"); assert.match(g.run("epScreen()"), /<span>Former President<\/span>/);
});

test("the closing page counts every gap, and names the opponent who won one and lost one", () => {
  const g = start(); play(g, 9);
  g.run(`(()=>{G.n.q=88;epx().op=[[0,0],[15,-1],[23,0],[31,-1],[39,5],[55,2],[87,-1]];G.me.hy={0:6,5:4,2:8};G.off=-1;
    globalThis.SA=CHALL.flatMap(members).filter(m=>!m.P)[3];epx().rc=[{y:2034,k:"gov",w:0,n:SA.nm,a:47,b:53},{y:2040,k:"pres",w:1,n:SA.nm}]})()`);
  g.run("epOpen('now');epGo()"); const s = g.run("epStory().join(' ')"), nm = g.run("SA.nm");
  assert.match(s, /There were two stretches out of office, four years in all, and a way back from both/); assert.doesNotMatch(s, /years once/);
  assert.ok(s.includes(`${nm} beat W for governor in 2034. In 2040 the two ran against each other for President, and W won.`), s);
  const P = JSON.parse(g.run("JSON.stringify(epPeople().map(o=>[o.m.nm,o.tie,o.q]))")), x = P.find(p => p[0] === nm);
  assert.equal(P.filter(p => p[0] === nm).length, 1); assert.equal(x[1], "Ran against you in 2034 and 2040"); assert.match(x[2], /2034|2040/);
});

// Named by two reviewers on 2027-01-02.
test("when a President resigns, the paper knows who is President now", () => {
  const g = start(); play(g, 9); g.run(`globalThis.VP=CHALL.flatMap(members).filter(m=>!m.P)[5];VP.now="Vice President";VP.rel=80;VP.mem=[{q:2,k:"help",w:9,t:"you gave them a real portfolio"}];G.vp=VP.id;G.off=2;G.prs=G.me;G.me.hy={0:2,2:1};epx().op=[[0,0],[5,2]];epx().rc=[{y:2028,k:"pres",w:1,n:"Julius Boyd"}];h0().laws=h0().laws.filter(l=>!l.fed);enact(h0(),{p:[{t:"sp",k:"inf",d:2}],t:"Bridge Repair Act"},"[Federal] Bridge Repair Act",6);h0().laws.at(-1).fed=1;h0().laws.at(-1).q=6`);
  g.run("epDo('health')"); const h = g.run("epPageH()"), s = g.run("epStory().join(' ')"), nm = g.run("VP.nm");
  assert.equal(g.run("epNow(VP)"), "the new President"); assert.doesNotMatch(h.match(/<section class="ep-mail">.*?<\/section>/s)[0], /Vice President/);
  assert.ok(s.includes(`resigned as President, and Vice President ${nm} was sworn in`), s); assert.match(s, /In 2028 W beat Julius Boyd for President\./); assert.match(s, /As President, W signed the Bridge Repair Act\./);
  g.run("G.epi.how='term'"); assert.equal(g.run("epNow(VP)"), "Vice President", "a finished term is another matter: the voters chose");
});

test("the election that began the career is counted, and a letter after a death is about the player, not to them", () => {
  const g = start({ sd: 21 }); play(g, 9); g.run(`(()=>{for(const c of CHALL)for(const m of members(c)){m.mem=[];m.rel=0;m.rv=0}const M=CHALL.flatMap(members).filter(m=>!m.P).slice(0,3);M.forEach((m,i)=>{m.rel=i<2?60:-50;m.mem=[{q:1+i,k:i<2?"help":"slight",w:i<2?14:-16,t:i<2?"you voted for their "+(i?"Clean Water":"Farm Roads")+" Act":"you voted against their Parks Act"}]})})()`);
  g.run("epDo('now')"); const won = g.run("epRaces().won"), s = g.run("epStory().join(' ')"), n = g.run(`epNum(${won + 1})`);
  assert.ok(s.includes(`won ${n} election`), s);
  const alive = JSON.parse(g.run("JSON.stringify(epPeople().map(o=>o.q))")); assert.equal(alive.length, 3); assert.match(alive.join(" "), /\byou\b/i); assert.match(g.run(`(()=>{const m=CHALL.flatMap(members).filter(m=>!m.P)[9];epx().rc=[{y:2028,k:"seat",w:1,n:m.nm}];return epFoe(m,{t:"you defeated me for the legislative seat"})})()`), /^You took that race from me in 2028\./);
  g.run("G.epi.how='died'"); const dead = JSON.parse(g.run("JSON.stringify(epPeople().map(o=>o.q))")); assert.equal(dead.length, 3); assert.equal(new Set(dead).size, 3);
  for (const q of dead) { assert.doesNotMatch(q, /\byou(r|rs)?\b|[%$]/i, q); assert.match(q, /\bW\b/); assert.ok(!alive.includes(q)); } assert.match(g.run("epPeopleH()"), /Remembering D W/);
});

test("a picture is cropped around its subject: the box stays whole in any frame that can hold it, and never past the edge", () => {
  const g = load(), C = (b, w, h) => JSON.parse(g.run(`JSON.stringify(epCrop(${JSON.stringify(b)},${w},${h}))`));
  for (const b of Object.values(JSON.parse(g.run("JSON.stringify(EPSEE)")))) for (const [w, h] of [[676, 400], [500, 550], [535, 470], [900, 400], [300, 600]]) {
    const [x, y, cw, ch] = C(b, w, h); assert.ok(x >= 0 && y >= 0 && x + cw <= 1.0001 && y + ch <= 1.0001, [b, w, h].join()); assert.ok(Math.abs(cw * 16 / 9 / ch - w / h) < .001, "no stretching");
    if (cw >= b[2] - b[0] && ch >= b[3] - b[1]) assert.ok(x <= b[0] + .001 && x + cw >= b[2] - .001 && y <= b[1] + .001 && y + ch >= b[3] - .001, `${b} in ${w}x${h}: ${[x, y, cw, ch]}`);
  }
});
