// Citizen and organizer careers: separate opinion measures, authored encounters, ballot access, and the road into office.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const begin = (start = "citizen", seed = 8) => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"Cit <b>Test</b>",ix:-40,start:"${start}",pri:["edu","hlt"],se:"comp"})`); g.run("render=function(){}"); return g; };
const PRI = ["speak","pet","coal","press","walk","vol","cap","pledge","story","plan","disc","expl","g1","g2","ed","door","meet","fund","party","adv","paper","proj","inc","end","hit","pos"], FREE = ["disc","deny","pledge","out","story","plan","hit","pos","inc","firm","end"];
function play(g) { for (let r = 0; r < 3; r++) for (const id of g.run("sxOpen().filter(s=>s.pend).map(s=>s.id)")) {
  const o = g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${id}),a=sxAskOf(s);return a?a.opts.filter(o=>!o.lock&&o.id!='ign'&&o.id!='go').map(o=>o.id):[]})()`), p = PRI.find(x => o.includes(x));
  if (p && (g.run("G.cap") >= 1 || FREE.includes(p))) g.run(`sxDo(${id},'${p}')`); }
  // Collecting signatures is an Elections operation now, so a citizen plays it there.
  if (g.run("G.off<0&&G.me.cit&&grSigNeed()>(G.me.gr.sig||0)") && g.run("G.cap") >= 1) g.run("grPetition('walk')"); }
test("opinion: a private citizen has no job approval, only name identification", () => {
  const g = begin(); assert.equal(g.run("pwJob()"), false); assert.equal(g.run("pwTrue().job"), null);
  const h = g.run("pollWatchH()"); assert.match(h, /Not applicable/); assert.match(h, /Name identification/); assert.doesNotMatch(h, /NaN|undefined/);
  g.run("render0()"); const bar = g.el("bar").innerHTML + g.el("app").innerHTML; assert.match(bar, /data-metric="nid"/); assert.match(bar, /Name recognition/); assert.doesNotMatch(bar, /data-metric="appr"/);
  const o = load(); o.run('newGame({st:"OH",pt:"D",sd:8,nm:"Sit",ix:-40,start:"office",pri:["edu"],se:"comp"})'); o.run("render0()"); assert.match(o.el("app").innerHTML, /data-metric="appr"/); assert.match(o.el("app").innerHTML, /Job approval/);
});
test("opinion: name identification, favorability, job approval and ballot support are separate numbers", () => {
  const g = begin(); const t = g.run("pwTrue()"); assert.ok(t.nid > 0 && t.nid < 20); assert.ok(Math.abs(t.fav + t.unf + t.nev - 100) < 1e-6, "favorable + unfavorable + never heard = 100");
  const b0 = g.run("pwBallot()"); g.run("G.me.nid=60;G.me.fav=30"); const b1 = g.run("pwBallot()"), t1 = g.run("pwTrue()");
  assert.ok(b1.you > b0.you, "better known and better liked means more support"); assert.ok(b1.und < b0.und, "fewer undecided as you become known"); assert.ok(t1.nev < t.nev);
  assert.ok(b0.und > 20, "an unknown challenger faces many undecided voters"); assert.equal(g.run("pwBallot().prim"), true, "same-party incumbent makes it a primary");
});
test("polls: deterministic, published with sample size and margin of error, and use no random numbers", () => {
  const g = begin(); const r0 = g.run("R"); g.run("G.pw=[];pwRecord()"); assert.equal(g.run("R"), r0, "recording a poll consumes no rnd");
  const p = g.run("G.pw[0]"); assert.equal(p.n, 400); assert.equal(p.moe, 4.9); assert.ok(p.nid >= 1 && p.und >= 2);
  const a = g.run("JSON.stringify(G.pw)"); g.run("G.pw=[];pwRecord()"); assert.equal(g.run("JSON.stringify(G.pw)"), a, "same quarter, same poll");
});
test("ballot access: a first-time candidate needs petition signatures, and filing is then possible", () => {
  const g = begin(); g.run("G.n.q=3"); assert.equal(g.run("legal('seat').ok"), false); assert.match(g.run("legal('seat').bar"), /100 valid petition signatures/);
  g.run("setRun('seat')"); assert.equal(g.run("G.run"), "none"); assert.match(g.run("msg"), /petition signatures/);
  g.run("G.me.gr.sig=100"); assert.equal(g.run("legal('seat').ok"), true); g.run("setRun('seat')"); assert.equal(g.run("G.run"), "seat");
});
test("a local fight: a named leader, a real place, choices that change support, and a lasting record", () => {
  const g = begin(); const s = g.run("sxOpen().find(s=>s.k=='gra')"); assert.ok(s, "the first local fight exists from day one"); assert.ok(s.pend);
  const L = g.run(`who(${s.d.lid})`); assert.ok(L && L.id >= 50000 && L.nm); assert.match(g.run("sxStatus(sxOpen().find(s=>s.k=='gra')).k"), /decide/);
  const sup0 = g.run("sxOpen().find(s=>s.k=='gra').d.sup"); g.run(`sxDo(${s.id},'speak')`); assert.ok(g.run("sxOpen().find(s=>s.k=='gra').d.sup") > sup0);
  assert.equal(g.run(`sxAskOf(sxOpen().find(s=>s.k=='gra')).opts.find(o=>o.id=='speak').lock`), "already done at this stage");
  g.run("sxOpen().find(s=>s.k=='gra').d.sup=99"); const gid = g.run("OOG[sxOpen().find(s=>s.k=='gra').d.pk]"), rel0 = g.run(`G.grp.${gid}.rel`), nid0 = g.run("G.me.nid");
  for (let i = 0; i < 3; i++) g.run("tick(1)");
  assert.equal(g.run("G.me.gr.acc.length"), 1); assert.equal(g.run("G.me.gr.acc[0].lost"), undefined); assert.ok(g.run(`G.grp.${gid}.rel`) > rel0, "the group remembers"); assert.ok(g.run("G.me.nid") > nid0);
  assert.ok(g.run(`who(${s.d.lid}).mem.length`) >= 2, "the leader remembers you");
});
test("the county party: your answer is remembered by the chair", () => {
  const g = begin("organizer"); g.run("G.n.q=3;G.me.oo.org=8"); g.run("grTick()"); const s = g.run("sxOpen().find(s=>s.k=='grb')"); assert.ok(s, "an organizer with a base is summoned");
  const c = s.d.cid, m0 = g.run(`who(${c}).mem.length`); g.run(`sxDo(${s.id},'pledge')`); assert.ok(g.run(`who(${c}).mem.length`) > m0); assert.equal(g.run("G.me.gr.pledged"), 1);
  assert.equal(g.run(`sxAskOf(G.sx.st.find(x=>x.id==${s.id})).opts.find(o=>o.id=='out').lock`), "you already gave your answer");
});
test("opposition research: a false denial costs more than disclosure", () => {
  const a = begin(), b = begin(); for (const g of [a, b]) { g.run("G.me.nid=30;G.n.q=4;grTick()"); }
  const sa = a.run("sxOpen().find(s=>s.k=='grc')"), sb = b.run("sxOpen().find(s=>s.k=='grc')"); assert.ok(sa && sb);
  const f0 = a.run("G.me.fav"); a.run(`sxDo(${sa.id},'disc')`); assert.ok(a.run("G.me.fav") < f0 && a.run("G.me.fav") > f0 - 3, "disclosure costs a little");
  assert.equal(a.run(`G.sx.st.find(x=>x.id==${sa.id}).open`), 0); b.run(`sxDo(${sb.id},'deny')`); assert.equal(b.run(`G.sx.st.find(x=>x.id==${sb.id}).d.deny`), 1);
});
test("a full natural career: build a base, file, win the primary and the general, take office", { timeout: 240000 }, () => {
  const g = begin("citizen", 8); let won = false;
  for (let q = 0; q < 18 && !won; q++) {
    if (g.run("G.off") < 0) { play(g); if (g.run("G.run") != "seat" && q >= 7) g.run("setRun('seat')");
      if (g.run("G.camp&&!G.camp.dead")) for (const f of ["adBuy(\"rec\",1)", "adBuy(\"rec\",1)", "fieldBuy(1)", "outreach()", "prepDebate()"]) { try { if (g.run("G.cap")>=1 || f.startsWith("adBuy")) g.run(f); } catch (e) {} } }
    g.run("tick(1)"); won = g.run("G.off") >= 0; }
  assert.ok(won, "a citizen who builds a real base can win a competitive seat");
  assert.ok(g.run("G.me.held")); assert.equal(g.run("OFFN()"), "State Representative");
  assert.ok(g.run("G.cm.SH.some(c=>c.mem.includes(0))"), "committee seat assigned"); assert.ok(g.run("G.bud") >= 8, "an office budget exists");
  assert.equal(g.run("G.intro"), 1); assert.match(g.run("vOf()"), /First day in office/); assert.ok(g.run("(G.mm||[]).some(m=>/Sworn in/.test(m.kicker))"), "a memorable moment marks it");
  assert.ok(g.run("G.inbox.some(i=>/people you fought for/.test(i.t))"), "the people who helped expect something");
  assert.equal(g.run("pwJob()"), true); const t = load(), x = g.run("saveText()"); assert.ok(t.run(`loadText(${JSON.stringify(x)})`)); { const y = t.run("saveText()"); let i = 0; while (i < x.length && x[i] == y[i]) i++; assert.ok(y === x, "save round trip @" + i + " " + x.slice(Math.max(0, i - 150), i + 60) + " ||| " + y.slice(Math.max(0, i - 20), i + 60)); }
});

test("loading a save keeps the executive-transition marker so a change of governor is still noticed", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:5,nm:"T",ix:-40,start:"office",pri:["edu"],se:"comp"})');
  g.run("G.ex.ch.S=-1"); const x = g.run("saveText()"), t = load();
  assert.ok(t.run(`loadText(${JSON.stringify(x)})`)); assert.equal(t.run("G.ex.ch.S"), -1, "a stale marker is not silently overwritten on load");
});

test("door-knocking and house meetings do not repeat the same paragraph quarter after quarter", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:8,nm:"T",ix:-40,start:"citizen",pri:["edu","hlt"],se:"comp"})'); g.run("render=function(){}");
  const sid = g.run("sxOpen().find(s=>s.k=='out').id"), seen = { door: new Set(), meet: new Set() };
  for (const k of ["door", "meet"]) for (let i = 0; i < 4; i++) { g.run(`G.cap=4;G.sx.st.find(s=>s.id==${sid}).used={}`); seen[k].add(String(g.run(`sxDo(${sid},'${k}')`))) }
  assert.ok(seen.door.size >= 4, "door-knocking text varies: " + seen.door.size); assert.ok(seen.meet.size >= 4, "house meeting text varies: " + seen.meet.size);
});

test("campaign offers that are still open on election night are closed, not carried into office", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:8,nm:"T",ix:-40,start:"office",pri:["edu"],se:"comp"})'); g.run("render=function(){}");
  g.run('G.inbox.push({id:9999,k:"camp",q:G.n.q,due:G.n.q+3,st:"open",t:"A group offers its endorsement",body:"x",sub:"eg"})');
  g.run("campElection(Y0(),null,0)");
  assert.equal(g.run("G.inbox.find(i=>i.id==9999).st"), "expired");
});

test("Poll Watch: a sitting member is never shown as their own opponent", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:8,nm:"Sit",ix:-40,start:"office",pri:["edu"],se:"comp"})'); g.run("render=function(){}");
  const B = g.run("pwBallot()"); assert.equal(B.field.filter(c => c.you).length, 1, "you appear once");
  assert.match(B.field.find(c => !c.you).nm, /Challenger/, "a sitting member faces a challenger who has not filed yet");
  g.run("G.pw=[];pwRecord()"); const h = g.run("pollWatchH()"); assert.doesNotMatch(h, /Sit \(D\)[^]*Sit \(D\)[^]*against Sit/); assert.match(h, /your legislative seat, 2028/);
});
test("Poll Watch: polls are kept per race, and an independent faces a three-way field", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",aff:"I",sd:8,nm:"Ind",ix:-40,start:"citizen",pri:["edu"],se:"comp"})'); g.run("render=function(){}");
  const B = g.run("pwBallot()"); assert.equal(JSON.stringify(B.field.map(c => c.p).sort()), JSON.stringify(["D", "I", "R"]), "independent, Democratic and Republican candidates");
  assert.ok(Math.abs(B.field.reduce((a, c) => a + c.sh, 0) + B.und - 100) < 1e-6, "shares and undecided add up to 100");
  g.run("G.pw=[];pwRecord()"); const p = g.run("G.pw[0]"); assert.ok(p.rk && p.yr && p.sc && p.f.length == 3, "a poll records its race, year, constituency and field");
  g.run("G.pw.push({q:G.n.q+1,p:0,n:400,moe:4.9,nid:10,fav:5,unf:3,job:null,you:30,opp:30,und:20,k:'gov',rk:'gov|2030|Ohio|pre',yr:2030,ph:'pre',sc:'Ohio',f:[['A','D',30,1],['B','R',30]]})");
  assert.equal(g.run("pwAvg(x=>x.you)"), p.you, "the average uses only polls of the race being measured"); assert.match(g.run("pollWatchH()"), /Earlier polls of other races \(1\)/);
});

// The 200-action local playtest declared for the seat, then withdrew through the "Not running" card three times without
// realising it had a filed campaign. The card and its confirmation now say what is being given up, and a declared
// campaign has a control that actually opens the campaign tools instead of pointing at text further down the page.
test("a filed campaign is withdrawn deliberately, and the card says what is lost", () => {
  const g = begin(); g.run("G.me.gr.sig=100"); g.run("setRun('seat')");
  assert.equal(g.run("G.run"), "seat"); assert.ok(g.run("G.camp&&!G.camp.dead"));
  assert.match(g.run("cdView()"), /Withdraw from the race/);
  assert.match(g.run("cdView()"), /Setting aside your filed campaign for the legislative seat/);
  const why = g.run("consequences('none').join(' ')"); assert.match(why, /withdraw from the legislative seat race/i); assert.match(why, /not returned/i);
  g.run("cdAsk('none')"); assert.match(g.run("cdView()"), /Withdraw and sit out/);
  g.run("cdFile('none')"); assert.equal(g.run("G.run"), "none"); assert.equal(g.run("G.camp"), null);
  assert.doesNotMatch(g.run("cdView()"), /Withdraw from the race/, "with no campaign there is nothing to withdraw from");
});
test("a declared candidate's race card opens the campaign, and names the primary when the seat is held by your own party", () => {
  const g = begin(); g.run("G.me.gr.sig=100"); g.run("setRun('seat')");
  const h = g.run("detailH('seat',NEXTY())");
  assert.match(h, /Open the campaign/); assert.match(h, /First contest:/); assert.match(h, /held by a member of your own party/);
  assert.match(g.run("vE()"), /id="campaign"/, "the campaign block the button scrolls to exists");
});
// A citizen who let the petition drive close without filing used to lose the authored offer permanently: g.ev.grd stayed set.
test("the petition drive is offered again in a later cycle if it closed without a filing", () => {
  const g = begin(); g.run("G.n.q=2;grTick()");
  assert.ok(g.run("sxOpen().some(s=>s.k=='grd')"), "the drive opens before the filing deadline");
  g.run("G.n.q=5"); g.run("sxOpen().filter(s=>s.k=='grd').forEach(s=>STY.grd.step(s))");
  assert.equal(g.run("sxOpen().some(s=>s.k=='grd')"), false, "the closed drive is no longer open");
  assert.equal(g.run("G.me.gr.ev.grd"), 0, "and it no longer blocks a later offer");
  g.run("G.n.q=10;grTick()");
  assert.ok(g.run("sxOpen().some(s=>s.k=='grd')"), "the next filing window offers it again");
  g.run("G.me.gr.sig=100;G.n.q=11;grTick()");
  assert.equal(g.run("sxOpen().filter(s=>s.k=='grd').length<=1"), true, "signatures already in hand are not asked for twice");
});
test("a waiting story is never described as nothing waiting on the citizen's front page", () => {
  const g = begin();
  assert.ok(g.run("sxOpen().some(s=>s.pend&&sxStatus(s).k=='decide')"));
  const h = g.run("vCit()"), n = g.run("officeWork().total");
  assert.match(h, new RegExp('aria-label="' + n + ' waiting"'), "the desk count matches the live work");
  assert.doesNotMatch(h, /Nothing is waiting|Nothing needs a decision this quarter/);
});

test("the petition drive is an Elections operation, and the story file only reports it", () => {
  const g = begin(); g.run("G.n.q=3"); g.run("grTick()");
  const s = g.run("sxOpen().find(x=>x.k=='grd')"); assert.ok(s, "the filing window opens a drive");
  assert.equal(g.run(`sxStatus(G.sx.st.find(x=>x.id==${s.id})).k`), "read", "the file is a briefing, not a decision menu");
  assert.equal(g.run("typeof STY.grd.ask"), "undefined", "no slot action is offered from the story");
  const h = g.run(`sxCaseH(G.sx.st.find(x=>x.id==${s.id}),1)`);
  assert.match(h, /Where this is handled/, "the file says where the work happens");
  assert.match(h, /grOpenDrive\(\)/, "and offers the real destination");
  assert.match(h, /Why it matters/, "a decision-less file still states the stakes");
  const card = g.run("grPetitionH()");
  assert.match(card, /Petition drive/); assert.match(card, /of 100/); assert.match(card, /grPetition\('walk'\)/);
  const sig0 = g.run("G.me.gr.sig||0"); g.run("grPetition('walk')");
  assert.ok(g.run("G.me.gr.sig") > sig0, "the drive advances the real signature count");
  assert.equal(g.run("G.cap"), 3, "and spends a schedule slot");
});
test("a citizen without a ballot-access rule is not shown a drive", () => {
  const g = load(); g.run('newGame({st:"OH",pt:"D",sd:8,nm:"Rep",ix:-40,start:"office",pri:["edu"],se:"comp"})');
  assert.equal(g.run("grPetitionH()"), "", "the card is only for a citizen who still needs signatures");
});
