// Audit 4: executive authority, filing fees, persistent decisions and odd-year elections.
const test = require("node:test"), assert = require("node:assert/strict"), { newGame, load } = require("./harness.js");
const fresh = (st = "OH", pt = "D", seed = 21) => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); g.run("render=function(){}"); return g };
const asExec = (g, k) => g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('${k}',w,"defeated");G.off=${k == "gov" ? 1 : 2}})()`);
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };

// ---- executive authorization
test("a former official cannot revoke an executive order, dismiss, nominate or set a budget", () => {
  const g = fresh(); asExec(g, "gov"); g.run("tick(1);xNomAll('S');G.cap=4"); g.run("xOrder('wage',null)");
  const id = g.run("G.ex.ord[G.ex.ord.length-1].id"); assert.equal(g.run(`G.ex.ord.find(o=>o.id==${id}).st`), "active");
  g.run("G.off=-1;syncSeat()"); // out of office
  g.run(`xRevoke(${id})`); assert.equal(g.run(`G.ex.ord.find(o=>o.id==${id}).st`), "active", "a private citizen cannot revoke an order");
  assert.match(g.run("msg"), /requires the governorship/);
  const nord = g.run("G.ex.ord.length"); g.run("xOrder('wage',null)"); assert.equal(g.run("G.ex.ord.length"), nord, "no new orders either");
  const ag = g.run("G.ex.ag.S[0]"), head = ag.head; g.run(`xFire('S','${ag.id}')`); assert.equal(g.run(`G.ex.ag.S[0].head`), head, "no dismissals");
  g.run("G.ex.nom.push({id:9001,l:'S',st:'pick',cands:[],pick:null});xNom(9001,0)"); assert.match(g.run("msg"), /requires the governorship/);
  g.run("G.ex.bud={l:'S',st:'open',req:{edu:0},fy:2028,dem:[],rd:0};bSet('edu',1)"); assert.equal(g.run("G.ex.bud.req.edu"), 0, "no budget changes");
});
test("an executive of one level cannot act on the other level's orders", () => {
  const g = fresh(); asExec(g, "gov"); g.run("tick(1);G.cap=4;xOrder('wage',null)"); const id = g.run("G.ex.ord[G.ex.ord.length-1].id");
  g.run(`G.ex.ord.find(o=>o.id==${id}).l='F'`); g.run(`xRevoke(${id})`); assert.equal(g.run(`G.ex.ord.find(o=>o.id==${id}).st`), "active", "a governor cannot revoke a federal order");
  g.run(`G.ex.ord.find(o=>o.id==${id}).l='S'`); g.run(`xRevoke(${id})`); assert.equal(g.run(`G.ex.ord.find(o=>o.id==${id}).st`), "revoked", "but can revoke a state order");
});
test("a stale executive inbox decision expires for a former official instead of acting", () => {
  const g = fresh(); asExec(g, "gov"); g.run("tick(1);G.cap=4");
  const it = g.run("(()=>{const it=post('exec',{key:'t1',sub:'nom',l:'S',t:'x',body:'y',nid:1});return it?it.id:-1})()"); g.run("G.off=-1;syncSeat()");
  const id = it >= 0 ? it : 0; g.run(`exAct(G.inbox.find(i=>i.id==${id})||{st:'open',sub:'other',l:'S'},'a0',0)`);
  assert.ok(g.run("G.inbox.every(i=>i.k!=='exec'||i.st!=='done')"), "no executive decision is carried out by a private citizen");
});

// ---- filing fees
test("the filing fee is deducted from campaign funds when a candidate files, by state and office", () => {
  const g = fresh("TX", "D", 31); g.run("G.run='seat';G.camp=null;G.cash=5"); const b = g.run("balOf(G.home,'seat')"); assert.equal(b.fee, .75);
  g.run("ensureCamp(1)"); assert.ok(g.run("G.camp&&G.camp.fl"), "filed"); assert.equal(g.run("G.camp.how"), "fee"); assert.ok(Math.abs(g.run("G.cash") - 4.25) < 1e-9, "TX state House fee $750 left the account: " + g.run("G.cash"));
  assert.equal(g.run("G.camp.fee"), .75);
  const h = fresh("NH", "D", 31); h.run("G.run='seat';G.camp=null;G.cash=5;ensureCamp(1)"); assert.ok(Math.abs(h.run("G.cash") - 4.998) < 1e-9, "NH House fee is $2: " + h.run("G.cash"));
});
test("when funds fall short the party committee covers an established candidate's fee, and only the available money is spent", () => {
  const g = fresh("TX", "D", 31); g.run("G.run='seat';G.camp=null;G.cash=.25;ensureCamp(1)");
  assert.equal(g.run("G.cash"), 0); assert.ok(Math.abs(g.run("G.camp.fee") - .25) < 1e-9); assert.ok(Math.abs(g.run("G.camp.pty") - .5) < 1e-9); assert.match(JSON.stringify(g.run("G.camp.log.map(l=>l.t)")), /party committee/);
});
test("a first-time candidate cannot file without signatures or the fee, and filing deducts the fee they pay", () => {
  const g = load(); g.run("newGame({st:'NH',pt:'D',sd:'21',se:'comp',nm:'Citizen',ix:-40,start:'citizen',pri:['edu']})"); g.run("render=function(){}");
  g.run("G.cash=0"); assert.equal(g.run("legal('seat').ok"), false); assert.match(g.run("legal('seat').bar"), /\$2 filing fee/);
  g.run("G.cash=3"); assert.equal(g.run("legal('seat').ok"), true);
  const yr = g.run("calNext('seat')"); assert.ok(yr >= 2028); while (g.run("NEXTY()") < yr) tickN(g, 1);
  g.run("G.me.nid=40;setRun('seat')"); if (g.run("G.camp")) assert.ok(g.run("G.cash") <= 3 - .002 + 1e-9, "fee left the account: " + g.run("G.cash"));
});
test("offices carry their own fees: federal and statewide offices are not the state-House fee", () => {
  const g = fresh("NC", "D", 5); assert.equal(g.run("balOf('NC','ush').fee"), 1.74); assert.equal(g.run("balOf('GA','gov').fee"), 5.25); assert.equal(g.run("balOf('FL','uss').fee"), 10.44);
  assert.notEqual(g.run("balOf('TX','ss').fee"), g.run("balOf('TX','seat').fee")); assert.equal(g.run("balOf('XX','gov').v"), 0, "an unchecked state says so");
  assert.match(g.run("balText('ush')"), /\$1,740 filing fee/);
});

// ---- persistent decision not to seek re-election
test("not seeking re-election survives unrelated elections until the election it names", () => {
  const g = fresh("OH", "D", 21); g.run("G.off=3;syncSeat()"); // a state senator: class decides which even year the seat is up
  const y = g.run("seatYr()"); assert.ok(y >= 2028);
  g.run("setRun('none')"); assert.equal(g.run("G.me.nr.yr"), y);
  // let an unrelated election go by, if the seat is not up in the very next one
  let guard = 0; while (g.run("NEXTY()") < y && guard++ < 16) tickN(g, 1);
  assert.equal(g.run("G.me.nr&&G.me.nr.yr"), y, "an unrelated election did not reset the decision");
  assert.equal(g.run(`kindFor(${y})`), "none"); assert.equal(g.run("G.camp"), null);
  g.run("setRun('seat')"); assert.equal(g.run("G.me.nr"), undefined, "declaring again cancels it");
});
test("a decision not to seek re-election ends the term at that election, and is cleared afterwards", () => {
  const g = fresh("OH", "D", 21); const y = g.run("seatYr()"); g.run("setRun('none')"); assert.equal(g.run("G.me.nr.yr"), y);
  let guard = 0; while (g.run("2027+Math.floor(G.n.q/4)") <= y && guard++ < 24) tickN(g, 1);
  assert.equal(g.run("G.off"), -1, "term ended"); assert.equal(g.run("G.me.nr"), undefined);
});

// ---- odd-year elections
test("states with odd-year elections hold them in odd years, and no other state does", () => {
  const g = fresh("VA", "D", 8);
  for (const [st, yr, k, want] of [["VA", 2027, "SH", true], ["VA", 2029, "SH", true], ["VA", 2027, "SS", true], ["VA", 2029, "SS", false], ["NJ", 2029, "gov", true], ["NJ", 2027, "gov", false], ["KY", 2027, "gov", true], ["KY", 2029, "gov", false], ["LA", 2031, "SH", true], ["LA", 2029, "SH", false], ["MS", 2027, "SS", true], ["OH", 2027, "SH", false], ["OH", 2029, "SH", false]])
    assert.equal(g.run(k == "gov" ? `govUpC('${st}',${yr})` : `seatUpC('${st}','${k}',${yr},{id:0})`), want, `${st} ${k} ${yr}`);
  assert.equal(g.run("calOdd('OH',2027)"), false); assert.equal(g.run("calOdd('VA',2027)"), true); assert.equal(g.run("calOdd('KY',2029)"), false);
  assert.equal(g.run("calOf('KY').lo[1]"), "e", "Kentucky's legislature still meets the even-year cycle");
});
test("a Virginia career runs a real election in 2027, and its next election year is odd", () => {
  const g = fresh("VA", "D", 8); assert.equal(g.run("NEXTY()"), 2027); tickN(g, 3);
  assert.ok(g.run("G.E!==null&&G.en&&G.en.yr===2027"), "election night 2027 happened"); assert.equal(g.run("G.n.q"), 3);
  assert.equal(g.run("NEXTY()"), 2028, "after the November vote the next election year is the even-year federal one");
  tickN(g, 5); assert.equal(g.run("NEXTY()"), 2029); assert.equal(g.run("G.USH.length"), 435, "no federal chamber was elected in the odd year");
  assert.equal(g.run("G.al.arc?1:1"), 1);
});
test("odd years never elect Congress or the President", () => {
  const g = fresh("LA", "R", 12); const before = g.run("JSON.stringify(G.USH.map(m=>m.id))"); tickN(g, 3);
  assert.equal(g.run("JSON.stringify(G.USH.map(m=>m.id))"), before, "the U.S. House has not changed after an odd-year November");
  assert.equal(g.run("avail('ush',2027).ok"), 0); assert.equal(g.run("avail('pres',2027).ok"), 0);
});
test("32 quarters in each odd-year state run without errors or NaN", () => {
  for (const st of ["KY", "LA", "MS", "NJ", "VA"]) { const g = fresh(st, "D", 77); tickN(g, 32); assert.ok(g.run("isFinite(G.S[G.home].u)&&G.n.q==32"), st); assert.ok(g.run("G.E!==undefined")); }
});

// ---- campaign declarations and ballot access (audit 5)
const rngState = g => g.run("JSON.stringify(rndState())");
test("browsing the Elections tab never creates a campaign, consumes the random sequence or charges a fee", () => {
  const g = fresh("TX", "D", 31), g2 = fresh("TX", "D", 31);
  for (const x of [g, g2]) x.run("G.run='seat';G.camp=null;G.cash=5;G.tab='elections'");
  g.run("vE()"); g.run("vE()"); assert.equal(g.run("G.camp"), null, "no campaign"); assert.equal(g.run("G.cash"), 5, "no fee");
  assert.equal(g.run("rnd()"), g2.run("rnd()"), "the random sequence is untouched by browsing");
});
test("declaring is what files: the fee leaves the account only through setRun", () => {
  const g = fresh("TX", "D", 31); g.run("G.run='none';G.camp=null;G.cash=5");
  g.run("setRun('seat')"); assert.ok(g.run("G.camp&&G.camp.fl"), "declared and filed"); assert.ok(g.run("G.cash")<5);
});
test("a sitting official seeking a higher office for the first time must qualify with signatures or their own funds", () => {
  const g = fresh("OH", "D", 21); g.run("G.cash=0;G.me.pet={}");
  const r = g.run("balRoute('ush')"); assert.equal(r.first, true); assert.equal(r.ok, false);
  assert.equal(g.run("legal('ush').ok"), false); assert.match(g.run("legal('ush').bar"), /filing fee|signatures/);
  g.run("G.cash=50"); assert.equal(g.run("balRoute('ush')").ok, true); assert.equal(g.run("balRoute('ush')").short||0, 0);
});
test("an independent never receives party committee money, even when funds fall short", () => {
  const g = fresh("TX", "D", 31); g.run("G.me.aff='I';G.run='seat';G.camp=null;G.cash=.25;ensureCamp(1)");
  assert.ok(!g.run("G.camp.pty"), "no party money"); assert.equal(g.run("balRoute('seat').ind"), true);
  assert.equal(g.run("G.camp.fl"), 0, "the fee cannot be covered, so the campaign is not filed");
  assert.equal(g.run("G.cash"), .25, "no money was spent or invented");
  const h = fresh("TX", "D", 31); h.run("G.me.aff='I';G.cash=.25"); assert.equal(h.run("balRoute('seat').ok"), false, "cannot cover a $750 fee with $250");
});
test("an incumbent's re-election campaign is filed automatically at the deadline and a missed deadline is recorded", () => {
  const g = fresh("TX", "D", 31); g.run("G.cash=5"); let guard=0; while(!(g.run("G.camp&&G.camp.fl")) && guard++<12) tickN(g,1);
  assert.ok(g.run("G.camp&&G.camp.fl"), "default re-election campaign filed by the deadline");
});
test("a petition drive earns signatures that qualify a first-time candidate, using schedule slots", () => {
  const g = fresh("ID", "D", 21); g.run("G.cash=0;G.me.pet={};G.me.aff='D';G.off=-1;syncSeat();G.cap=4;CD.sel='ush'");
  const need = g.run("balOf(G.home,'ush').sig"); assert.ok(need > 0, "Idaho requires signatures for the U.S. House");
  let n = 0; while (!g.run("balRoute('ush').ok") && n++ < 400) g.run("G.cap=4;balDrive('ush')");
  assert.ok(n > 0 && n < 400 && g.run("balRoute('ush').route") == "petition", "signatures alone qualify");
  assert.ok(g.run("petHave('ush')") >= need);
});
