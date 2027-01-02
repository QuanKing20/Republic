"use strict";
// Real election rules read on 2026-12-28 (docs/research/candidacy.md, primary-rules.md, state-calendars.md). Fails when the game stops matching the sources.
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const run = runtime(ROOT);
const start = (st, x) => run("render=()=>{};startFresh();newGame(" + JSON.stringify({ st, pt: "D", sd: 80, nm: "Dana", start: "office", age: 40, se: "comp", ...x }) + ");G.intro=0;MN.on=0;G.en=null");

// state: lower house, senate, governor (each constitution; statute for the Idaho and Nevada legislatures and the Kansas governor; official guide for Massachusetts)
const AGES = "AL 21 25 30,AK 21 25 30,AZ 25 25 25,AR 21 25 30,CA 18 18 18,CO 25 25 30,CT 18 18 30,DE 24 27 30,FL 21 21 30,GA 21 25 30,HI 18 18 30,ID 21 21 30,IL 21 21 25,IN 21 25 30,IA 21 25 30,KS 18 18 25,KY 24 30 30,LA 18 18 25,ME 21 25 30,MD 21 25 30,MA 18 18 18,MI 21 21 30,MN 21 21 25,MS 21 25 30,MO 24 30 30,MT 18 18 25,NE 21 21 30,NV 21 21 25,NH 18 30 30,NJ 21 30 30,NM 21 25 30,NY 18 18 30,NC 21 25 30,ND 18 18 30,OH 18 18 18,OK 21 25 31,OR 21 21 30,PA 21 25 30,RI 18 18 18,SC 21 25 30,SD 21 21 21,TN 21 30 30,TX 21 26 30,UT 25 25 30,VT 18 18 18,VA 21 21 30,WA 18 18 18,WV 18 25 30,WI 18 18 18,WY 21 25 30";

test("minimum ages for the state house, senate and governor match all fifty states", () => {
  start("OH"); const rows = AGES.split(",").map(r => r.split(" ")); assert.equal(rows.length, 50);
  for (const [st, h, s, g] of rows) { run(`G.home="${st}"`); assert.equal(run('[MINAGE.seat,MINAGE.ss,MINAGE.gov].join(" ")'), [h, s, g].join(" "), st); }
  assert.equal(run('[MINAGE.ush,MINAGE.uss,MINAGE.pres].join(" ")'), "25 30 35", "Article I and Article II");
});

test("a 19-year-old can begin in office in Ohio but starts as a citizen in Kentucky, and is told why", () => {
  start("OH", { age: 19 }); assert.equal(run("G.off"), 0); assert.doesNotMatch(String(run('eligP("seat")')), /must be/);
  start("KY", { age: 19 }); assert.ok(run("G.off") < 0); assert.equal(run('eligP("seat")'), "you must be 24 to run for legislative seat"); assert.match(run("OFC.seat.law"), /Kentucky law: minimum age 24/);
  run('NG.st="OH";NG.age=19;NG.start="office"'); assert.equal(run('ngAgeHelp()').includes("Begin as a citizen"), false);
  run('stpUp=()=>{};pvUp=()=>{};ngState("KY")'); assert.equal(run("NG.start"), "citizen", "choosing Kentucky removes a start that its law forbids"); assert.match(run("ngAgeHelp()"), /at 24/);
});

test("a career begun before the state ages were corrected never bars a player who could run the day before", () => {
  start("KY"); run("G.off=-1;G.me.age0=22"); assert.equal(run('eligP("seat")'), "you must be 24 to run for legislative seat", "a new career follows Kentucky's 24");
  assert.equal(run('(/asks for (\\d+)/.exec(legal("seat").items[0].t)||[])[1]'), "24"); assert.doesNotMatch(run("OFC.seat.law"), /earlier rule/);
  run("G.cal=2"); assert.doesNotMatch(String(run('eligP("seat")')), /must be/, "22 was old enough when this career began"); assert.equal(run('(/asks for (\\d+)/.exec(legal("seat").items[0].t)||[])[1]'), "21");
  assert.equal(run('eligP("ss")'), "you must be 25 to run for " + run('kn("ss")')); assert.match(run("OFC.seat.law"), /Kentucky law: minimum age 24;.*You may run at 21/);
  run("G.me.age0=20"); assert.match(String(run('eligP("seat")')), /must be 21/, "the earlier rule still holds");
  run('G.cal=undefined;G.me.age0=26'); assert.doesNotMatch(String(run('eligP("ss")')), /must be/, "careers with no calendar mark too");
  start("OH"); run("G.off=-1;G.cal=2;G.me.age0=19"); assert.doesNotMatch(String(run('eligP("seat")')), /must be/, "where the law asks for less, the law counts at once"); assert.doesNotMatch(run("OFC.seat.law"), /earlier rule/);
});

test("nobody is put out of a seat by the corrected ages, and newcomers in new careers are old enough", () => {
  start("KY"); run("G.me.age0=22;G.me.birthYear=careerYear()-22"); assert.equal(run("G.off"), 0);
  assert.doesNotMatch(String(run('eligP("seat")')), /must be/, "a sitting 22-year-old member may run again"); assert.match(run('eligP("ss")'), /must be 30/);
  assert.equal(run("G.sen.filter(m=>!m.P&&ageOf(m)<30).length"), 0); assert.ok(run("G.sen.length") > 30);
  run("var mSS=G.sen.find(m=>!m.P);mSS.birthYear=careerYear()-26"); assert.equal(run('eligible(mSS,"ss")'), true); run("var mSH=G.leg.find(m=>!m.P);mSH.birthYear=careerYear()-26"); assert.equal(run('eligible(mSH,"ss")'), false);
});

test("Kansas, New Mexico, Minnesota and New Jersey elect the whole senate in the right years", () => {
  const Y = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2036, 2037, 2040, 2042];
  const want = { KS: [2028, 2032, 2036, 2040], NM: [2028, 2032, 2036, 2040], MN: [2030, 2032, 2036, 2040, 2042], NJ: [2027, 2031, 2033, 2037] };
  for (const [st, ys] of Object.entries(want)) { start(st);
    assert.equal(run("G.cal"), 3);
    for (const id of [0, 1, 2, 3]) assert.deepEqual(Y.filter(y => run(`seatUpC("${st}","SS",${y},{id:${id}})`)), ys, `${st}, seat ${id}`);
    assert.match(run(`calNote("${st}")`), /elected (in presidential years|all at once)/); }
  start("KS"); run("G.cal=2"); assert.equal([0, 1, 2, 3].filter(id => run(`seatUpC("KS","SS",2028,{id:${id}})`)).length, 2, "a career begun earlier keeps its schedule");
});

test("primary runoffs cover the offices the law names", () => {
  const th = (st, k) => run(`runTh({st:"${st}",k:"${k}"})`);
  for (const st of ["AL", "AR", "GA", "MS", "OK", "SC", "TX"]) for (const k of ["ush", "uss", "gov"]) assert.equal(th(st, k), 50, st + k);
  assert.equal(th("NC", "ush"), 30); for (const k of ["ush", "uss", "gov"]) assert.equal(th("SD", k), 35);
  assert.equal(run('runTh({st:"SD",k:"seat",ch:"SH"})'), 0, "SDCL 12-6-51.1 leaves out the legislature");
  assert.equal(th("LA", "uss"), 50); assert.equal(th("LA", "gov"), 0); assert.equal(th("OH", "gov"), 0);
});

test("Georgia, and Mississippi for governor, need a majority in November", () => {
  const on = (st, k) => run(`genRunOn({st:"${st}",k:"${k}"})`);
  for (const k of ["ush", "uss", "gov"]) assert.equal(on("GA", k), true); assert.equal(on("MS", "gov"), true); assert.equal(on("MS", "uss"), false); assert.equal(on("TX", "gov"), false);
  start("GA"); run('var C=buildContest("uss",2028,{npc:1});C.hop.D=C.hop.D.slice(0,1);C.hop.R=C.hop.R.slice(0,1);primStage(C);if(!C.ind){C.ind=Object.assign(freshFor("USS",0,"D"),{p:"I",ideo:0});C.indN="Independent";cs(C,C.ind)}');
  run("var i0=indT;indT=function(){const z=i0.apply(null,arguments);return z};var iv=indV;indV=()=>({D:.42,R:.45,I:.13});C.nom.D.ideo=-.1;C.nom.R.ideo=.9;C.ind.ideo=-.1;var r=resolve(C);indV=iv");
  assert.ok(["D", "R"].includes(run("r.V.w")), "the top two meet again and one of them wins");
  assert.match(run("raceStory(C,r,false,false)"), /in a runoff on December 5 with 5\d\.\d% of the vote, ahead of .+ at 4\d\.\d%\. Nobody passed half on November 7: .*Georgia requires a majority, so the top two met again/);
});

test("Mississippi charges each party's own fee", () => {
  start("MS"); assert.equal(run('balText("gov")'), "a $1,000 filing fee"); start("MS", { pt: "R" }); assert.equal(run('balText("gov")'), "a $5,000 filing fee"); assert.equal(run('balText("ush")'), "a $2,500 filing fee");
});

test("fees and signatures read on 2026-12-28: Alabama, Illinois, South Carolina, Tennessee, Texas; Arizona and Arkansas stay marked as estimates", () => {
  const want = { AL: [[0, 1333.18], [0, 1333.18], [0, 3480], [0, 3480], [0, 2695.6]], IL: [[500, 0], [1000, 0], [825, 0], [5000, 0], [5000, 0]], SC: [[0, 208], [0, 416], [0, 3480], [0, 10440], [0, 4243.12]],
    TN: [[25, 0], [25, 0], [25, 0], [25, 0], [25, 0]], TX: [[500, 750], [500, 1250], [500, 3125], [5000, 5000], [5000, 3750]] };
  for (const [st, L] of Object.entries(want)) { start(st);
    ["seat", "ss", "ush", "uss", "gov"].forEach((k, i) => { const b = JSON.parse(run(`JSON.stringify(balOf("${st}","${k}"))`)); assert.deepEqual([b.sig, Math.round(b.fee * 1e5) / 100, b.v], [...L[i], 1], st + " " + k); }); }
  start("AZ"); for (const k of ["seat", "ss", "ush", "uss", "gov"]) { const b = JSON.parse(run(`JSON.stringify(balOf("AZ","${k}"))`)); assert.equal(b.v, 0); assert.equal(b.fee, 0, "A.R.S. 16-322: signatures, no fee"); }
  // Arizona: voters who may sign are the party's members and voters with no party (A.R.S. 16-321(F)). State counts of October 2026 as printed by Fox 10 Phoenix, October 20, 2026; 9 U.S. House and 30 legislative districts, averaged, so the game rounds and says "about".
  const reg = { D: 1239489, R: 1522925, other: 1527483 }, share = { seat: .005 / 30, ss: .005 / 30, ush: .005 / 9, uss: .0025, gov: .0025 };
  for (const p of ["D", "R"]) { start("AZ", { pt: p }); for (const k in share) { const real = (reg[p] + reg.other) * share[k], got = run(`balOf("AZ","${k}").sig`); assert.ok(Math.abs(got / real - 1) < .03, `${p} ${k}: ${got}, law gives ${Math.round(real)}`); } }
  assert.equal(run('balText("gov")'), "about 7,600 valid petition signatures");
  start("AR"); assert.equal(run('balText("ss")'), "a filing fee of about $2,500", "Democratic Party of Arkansas, July 31, 2023"); assert.equal(run('balText("gov")'), "a filing fee of about $5,000"); start("AR", { pt: "R" }); assert.equal(run('balText("gov")'), "a filing fee of about $40,000");
});

// A Mississippi primary for governor with three candidates; the player's strength is set so that the first ballot is known. Strengths 0 to 2 give 12 or more runoffs since 2027-01-02 (momentum from an earlier race no longer counts); 2 to 4 gave three.
const runoff = (sd, b) => { start("MS", { pt: "R", sd, nm: "Pat Vale", age: 44 }); run(`G.cash=900;G.me.nid=80;cdFile("gov");var rs=cs(G.camp,G.me);rs.nid=80;rs.end=${b};rs.gnd=60;rs.mo=${b};G.mm=[];tick(1);G.camp.log=G.camp.log.map(e=>({...e}))`); return JSON.parse(run("JSON.stringify(G.camp.prim.R)")); };
const seen = () => run("JSON.stringify([G.mm,G.inbox.map(i=>[i.t,i.body]),G.camp.log,qrCamp({q:0})])");

test("a runoff is told as a runoff, to the leader and to the second candidate", () => {
  let lead = 0, second = 0;
  for (let sd = 1; sd <= 25; sd++) for (const b of [0, 1, 2]) {
    const pr = runoff(sd, b), id = run("G.me.id"); if (pr.rounds.length < 2) continue;
    const at = pr.rounds[0].res.findIndex(x => x.id === id); if (at > 1) continue;
    assert.ok(pr.rounds[0].res[0].sh < 50, "a majority needs no runoff"); assert.equal(pr.rounds[1].res.length, 2);
    const t = seen(), won = pr.win === id; at ? second++ : lead++;
    assert.match(t, /Nobody won a majority on the first ballot/); assert.match(t, /Mississippi law sent the top two to a runoff/);
    assert.match(t, at ? /You came second on the first ballot/ : /You led the first ballot/); assert.match(t, won ? /You won the Republican runoff/ : /Lost the runoff/);
    run("G.camp.log=G.camp.log.map(e=>({...e}))"); assert.match(run("qrCamp({q:0})"), won ? /^You won the Republican nomination in a runoff/ : /^You lost the Republican runoff/, "the quarter report leads with it");
  }
  assert.ok(lead >= 3 && second >= 1, `both seats were tried: leader ${lead}, second ${second}`);
});

test("someone running in the race does not endorse a rival in it", () => {
  let n = 0;
  for (let sd = 1; sd <= 25; sd++) { start("MS", { pt: "R", sd, nm: "Pat Vale", age: 44 }); run('G.cash=900;cdFile("gov");tick(1)');
    const [en, ids] = JSON.parse(run("JSON.stringify([Object.keys(G.camp.en||{}),[...G.camp.hop.D,...G.camp.hop.R].map(c=>String(c.id))])")); n += en.length; for (const e of en) assert.ok(!ids.includes(e), "seed " + sd); }
  assert.ok(n > 20, "endorsements were made: " + n);
});

test("a senate card gives one next election, not two", () => {
  let n = 0;
  for (const st of ["AR", "TN", "MN", "OH", "PA", "FL"]) for (const sd of [21, 22, 23, 24, 25, 26]) { start(st, { sd, age: 40 });
    const why = run('avail("ss",NEXTY()).why||""'), m = /the next election is (\d{4})/.exec(why); if (!m) continue; n++; assert.equal(run('calNext("ss")'), +m[1], st + " " + sd); }
  assert.ok(n >= 4, "off-year senate seats were seen: " + n);
});

// North Dakota elects half its House at a time. A newcomer is recruited for a seat on this year's ballot (PR 1100); a sitting member keeps the year of the seat they hold.
test("a citizen in North Dakota is told one year for the House seat, and it is a seat on that year's ballot", () => {
  for (let sd = 1; sd <= 12; sd++) { start("ND", { sd, start: "citizen" }); const y = run('calNext("seat")');
    assert.equal(y, run('calNext("seat",calSeatM("seat",NEXTY()))'), "seed " + sd); assert.equal(y, 2028, "seed " + sd); assert.equal(run("seatOffCycle()"), false, "seed " + sd);
    assert.equal(run('seatUpC("ND","SH",2028,incOf("seat",2028))'), true, "the seat is up in 2028, seed " + sd);
    assert.equal(run('seatUpC("ND","SH",2030,incOf("seat",2030))'), true, "a run in 2030 is for a seat up in 2030, seed " + sd); }
});
test("a sitting North Dakota representative is told the year of their own seat, in both halves of the House", () => {
  start("ND"); assert.equal(run("G.off"), 0);
  for (const [half, y] of [[0, 2028], [1, 2030]]) { run(`G.me.calClass=${half};G.leg.find(m=>m.P).calClass=${half}`); assert.equal(run('calNext("seat")'), y); assert.equal(run("seatOffCycle()"), y !== 2028); }
});

test("November runoffs are held on the day the law sets: four weeks later in Georgia, three in Mississippi", () => {
  // O.C.G.A. 21-2-501(a)(1): the twenty-eighth day after the election. Miss. Code 23-15-193(2): three weeks later. Real dates: Georgia voted on 6 December 2022, 28 days after 8 November.
  assert.equal(run('JSON.stringify(RODAYS)'), '{"GA":28,"MS":21}'); assert.equal(run("elDay(2022,28)"), "December 6, 2022"); assert.equal(run("elDay(2027,21)"), "November 23, 2027"); assert.equal(run("elDay(2028)"), "November 7, 2028");
  for (const st of run("Object.keys(GENRUN).join()").split(",")) assert.ok(run(`RODAYS.${st}`), st);
});

// Whole Mississippi campaigns for governor that nobody wins outright, one winning the runoff and one losing it. Try known full campaigns first, then search again if a simulation change shifts their results.
const played = (sd, weak) => { run('window.__NIGHT_VARIANT__="A"'); start("MS", { pt: "R", sd, nm: "Pat Vale", age: 44 }); run('G.mm=[];G.cash='+(weak?250:900)+';G.me.nid='+(weak?42:60)+';cdFile("gov");G.camp.hop.R=[G.me];cs(G.camp,G.me).nid='+(weak?42:60)+';var k9=0;while(!G.en&&k9++<9)tick()'); /* a little-known candidate with a thin fund loses more often: only 1 lost runoff in 80 otherwise */ };
const inRunoff = want => { for (const sd of new Set([want === false ? 21 : 126, ...Array.from({length:160},(_,i)=>i+1)])) { played(sd, want === false); if (run("!!(G.en&&G.en.ro&&G.en.ro.k===\"run\")") && (want == null || run("G.en.w===\"Pat Vale\"") === want)) return; } assert.fail("no matching runoff in 160 careers"); };
for (const won of [true, false]) test(`a governor's race settled in a runoff is told as one on election night, in the papers and in History (${won ? "won" : "lost"})`, () => {
  inRunoff(won); const en = JSON.parse(run("JSON.stringify(G.en)")), ro = en.ro; assert.ok(ro, "nobody passed half"); assert.equal(ro.k, "run"); assert.equal(ro.day, "November 23, 2027");
  assert.ok(Object.values(en.shares).every(x => x <= .5)); assert.ok(Math.abs(ro.ws + ro.ls - 100) < 1e-6 && ro.ws > 50); assert.equal(en.w === "Pat Vale", won);
  const at = t => { run(`G.en.t=${t}`); return run("nightH()").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "); }, n = en.fr.length;
  const hold = at(n - 1), fin = at(n), f = x => x.toFixed(1) + "%";
  assert.match(hold, /Nobody reached half/i); assert.match(hold, /Mississippi requires a majority, so the top two meet again on November 23/); assert.match(hold, /finished third and is out/); assert.match(hold, /Go to the runoff, November 23/); assert.doesNotMatch(hold, /wins the runoff/, "the result is not given away");
  assert.ok(fin.includes(en.w + " wins the runoff")); assert.ok(fin.includes(f(ro.ws)) && fin.includes(f(ro.ls))); assert.match(fin, /First vote, November 2/); assert.match(fin, won ? /You won the runoff/ : /You lost the runoff/); assert.doesNotMatch(fin, /leads by/);
  run(`G.en.t=${n - 1}`); assert.equal(run("enHeld(G.en)"), true, "the night waits for the player before the runoff");
  const x = `G.news.find(x=>/^You (win|lose) the .+ race in a runoff$/.test(x.h))`, heads = run(`JSON.stringify(PDO.map(o=>{const w=pdWrite(${x},o);return [w.h,w.b]}))`), T = JSON.parse(heads);
  for (const [h, b] of T) assert.match(h + " " + b, /runoff|second vote/i); assert.equal(new Set(T.map(t => t[0])).size, 3); assert.doesNotMatch(heads, /\byou\b/i, "papers name the player");
  const g = run(`pdShareG(pdRead(${x}).x)[0]`); assert.ok(g.includes(f(ro.ws)) && g.includes(f(ro.ls)) && !g.includes(f(en.shares.I * 100)), "the drawing shows the runoff");
  const h = JSON.parse(run('JSON.stringify(G.al.ev.filter(e=>/in a runoff on November 23/.test(e.t)))')); assert.equal(h.length, 1); assert.ok(h[0].ids.includes(0), "in the player's own history");
  if (!won) { const mm = run('JSON.stringify(G.mm)'); assert.equal(run("G.me.loss.ws>G.me.loss.sh"), true); assert.doesNotMatch(mm, /You remain State Representative/, "the seat was up too, so the term ends"); }
});

// A runoff can end 50.0% to 50.0% once rounded. Nothing may then say "0.0 points" or leave two equal figures unexplained.
test("a runoff decided by less than a tenth of a point says so on election night, in the papers and in History", () => {
  start("MS", { nm: "Pat Vale" });
  for (const [won, k] of [[true, "gov"], [false, "gov"]]) {
    const r = JSON.parse(run(`(()=>{const me=G.me,O={id:1,nm:"Noor Rossi",p:"D",ideo:-.5},C={st:"MS",k:"${k}",yr:2027,nom:{D:O,R:me},ind:{id:3,nm:"Avery Novak",p:"I",ideo:.2}},w="${won ? "R" : "D"}",l="${won ? "D" : "R"}",V={D:.485,R:.485,I:.03,w,ro:{w,l,o:"I",ws:50.02,ls:49.98}};me.p="R";const res={V,w,P:[]},b=raceStory(C,res,${won},true),ro=roOf(C,res);if(G.al)G.al.ev=[];roLog(C,res,ro);
      const x={h:"You ${won ? "win" : "lose"} the governor’s race in a runoff",b,rk:9},c=pdRead(x),t=c.R.tell(c.e,c.x,a=>a[0]),g={h:"Noor Rossi (D) wins the governorship in a runoff",b:pdThird(b),rk:9},d=${won}?null:pdRead(g),u=d&&d.R.tell(d.e,d.x,a=>a[0]);return JSON.stringify({b,log:G.al.ev.map(e=>e.t),t:[t.led,t.her,t.dis],u:u&&[u.led,u.her,u.dis]})})()`));
    assert.match(r.b, /50\.0% of the vote, ahead of .+ at 50\.0%/, r.b); assert.match(r.b, /won by less than a tenth of a point\./); assert.match(r.log[0], /less than a tenth of a point/);
    for (const [h, b] of [...r.t, ...(r.u || [])]) { assert.match(b, /less than a tenth of a point/, b); assert.doesNotMatch(h + b, /\b0\.0 points|undefined|with 50\.0%/, h + b); }
  }
  inRunoff(); run("G.en.ro.ws=50.02;G.en.ro.ls=49.98;G.en.t=G.en.fr.length"); const s = run("nightH()").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "); assert.match(s, /wins by less than a tenth of a point/); assert.doesNotMatch(s, /\b0\.0 points/);
});

// The papers read the story the campaign writes. These use the real raceStory() text, so a change of wording on either side fails here.
test("the papers recognise a ranked-choice count as the game writes it, and as older careers wrote it", () => {
  start("ME", { nm: "Dana Whitfield" });
  const mk = (who, wD) => run(`(()=>{const me=G.me,P=(id,nm,p,ideo)=>({id,nm,p,ideo}),C={st:"ME",k:"uss",ch:"USS",yr:2030,nom:{D:${who === "D" ? "Object.assign(me,{ideo:-.5})" : 'P(1,"Dee Dunn","D",-.5)'},R:P(2,"Ray Ames","R",.5)},ind:P(3,"Ivy Lowe","I",.2)},V={D:.40,R:.38,I:.22};me.p="D";V.w=rcvWin(V,{wD:${wD}},C);return raceStory(C,{V,w:V.w,P:[]},V.w=="D",${who === "D"})})()`);
  const read = b => JSON.parse(run(`(()=>{const x={b:pdThird(${JSON.stringify(b)})};return JSON.stringify([pfRanked(x.b),pfRace(x.b),pdShareG({b:${JSON.stringify(b)}})])})()`));
  for (const [who, wD, w, o, ws, os] of [["", .15, "Ray Ames", "Dee Dunn", "56.7", "43.3"], ["", .85, "Dee Dunn", "Ray Ames", "58.7", "41.3"], ["D", .85, "Dana Whitfield", "Ray Ames", "58.7", "41.3"], ["D", .15, "Ray Ames", "Dana Whitfield", "56.7", "43.3"]]) {
    const b = mk(who, wD), [k, r, g] = read(b); assert.ok(k, b); assert.deepEqual([k.w, k.o, k.ws, k.os], [w, o, ws, os], b); assert.equal(r.t, k.t); assert.match(k.t, /ranked-choice/); assert.doesNotMatch(k.t, /undefined|\b[Yy]ou\b/, k.t);
    assert.ok(g[0].includes(`${w} ${+ws}%, ${o} ${+os}%`), g[0]); assert.match(g[1], /last count/);
  }
  const old = "Ann Lee (D) won the U.S. Senate race on ranked-choice transfers. Bob Roe (R) led the first count with 44.0% but fell short of a majority, and once the last-place candidate's ballots were redistributed, Ann Lee (D) finished ahead. First-round results: Bob Roe (R) 44.0%, Ann Lee (D) 41.0% and Cy Poe (independent) 15.0%.";
  const [k, , g] = read(old); assert.equal(k.w, "Ann Lee"); assert.match(g[1], /First count/);
});

test("the papers recognise every runoff the game writes, and a third-place finish reads properly", () => {
  start("GA", { nm: "Rae Alder" });
  const b = run(`(()=>{const me=G.me,P=(id,nm,p,ideo)=>({id,nm,p,ideo}),C={st:"GA",k:"uss",ch:"USS",yr:2028,nom:{D:P(1,"Dee Dunn","D",-.5),R:P(2,"Ray Ames","R",.5)},ind:Object.assign(me,{ideo:.2})},V={D:.40,R:.38,I:.22};V.w=rcvWin(V,{wD:.15},C);return raceStory(C,{V,w:V.w,P:[]},false,true)})()`);
  const t = run(`pdThird(${JSON.stringify(b)})`); assert.match(t, /Rae Alder finished third and missed the runoff\./); assert.doesNotMatch(t, /Alder were|\b[Yy]ou\b/);
  assert.equal(run(`pdRo(${JSON.stringify(b)}).d`), "December 5"); assert.equal(run(`pfRace(${JSON.stringify(b)}).ws`), "56.7");
});
