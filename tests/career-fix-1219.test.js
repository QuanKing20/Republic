"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");

const make = (st = "FL", pt = "R", sd = 9105) => {
  const g = load();
  g.run("newGame(" + JSON.stringify({ st, pt, sd, start: "office", se: "safe", nm: "Tester", ix: pt === "D" ? -40 : 40, pri: ["edu", "hlt"] }) + ")");
  g.run("render=function(){}");
  return g;
};
const at = (g, q = 23) => g.run(`G.n.q=${q};G.cap=4`);
const snapshot = g => g.run("JSON.stringify((()=>{const C=G.camp;return {txt:saveText(),run:G.run,off:G.off,id:G.cid||0,nr:G.me.nr||null,fld:G.me.fld||null,cash:G.cash,pet:G.me.pet||null,gr:G.me.gr||null,cst:C?null:null,cs:JSON.stringify(G.cst||{}),camp:C?{id:C.id,k:C.k,yr:C.yr,seat:C.seat&&C.seat.id,fl:C.fl,ph:C.ph}:null}})())");

test("state senate filing targets the nearest-lean Senate seat and stays registered in every authorized trigger state/party", () => {
  for (const [st, pt] of [["FL", "R"], ["OH", "R"], ["TX", "D"], ["MN", "D"], ["MN", "R"], ["NV", "D"], ["NV", "R"]]) {
    const g = make(st, pt); at(g);
    g.run("G.me.pet={ss:2000}");
    const r = JSON.parse(g.run("JSON.stringify((()=>{const nx=NEXTY();const target=raceSeat('ss',nx);const a=avail('ss',nx);const upTarget=seatUpC(G.home,'SS',nx,target);const upMe=seatUpC(G.home,'SS',nx,G.me);const why=setRun('ss')||'';const C=G.camp;const k=kindFor(nx);return {nx,targetId:target&&target.id,cls:target&&calCls(target,G.home),avail:!!a.ok,upTarget,upMe,why,kind:k,run:G.run,camp:C&&{id:C.id,k:C.k,yr:C.yr,seat:C.seat&&C.seat.id,ch:C.ch,fl:C.fl,ph:C.ph},registered:!!(C&&G.run===C.k&&C.k==='ss'&&inRace(C)),senUp:seatUpC(G.home,'SS',nx,calSeatM('ss',nx)),senIds:G.sen.filter(m=>!m.P).map(m=>m.id)}})())"));
    assert.equal(r.avail, true, st + "/" + pt + " fixture availability");
    assert.equal(r.upTarget, true, st + "/" + pt + " target seat is on the 2034 ballot");
    assert.equal(r.upMe, false, st + "/" + pt + " old player-class trigger is present");
    assert.equal(r.why, "", st + "/" + pt + " filing accepted");
    assert.equal(r.kind, "ss", st + "/" + pt + " ensureCamp/kindFor keeps the target race");
    assert.equal(r.run, "ss");
    assert.ok(r.camp, st + "/" + pt + " campaign created");
    assert.equal(r.camp.k, "ss", "registered campaign kind matches run");
    assert.equal(r.camp.seat, r.targetId, "campaign uses the intended nearest-lean target seat");
    assert.ok(r.senIds.includes(r.camp.seat), "target is a real Senate seat member");
    assert.equal(r.camp.ch, "SS");
    assert.equal(r.camp.yr, r.nx);
    assert.equal(r.camp.fl, 1, "filing recorded");
    assert.equal(r.camp.ph, "prim");
    assert.equal(r.registered, true, "actual registration, not G.run intent only");
    assert.equal(r.senUp, true, "target seat calendar is consistent with buildContest");
    assert.equal(g.run("ensureCamp();G.run+'/'+G.camp.k+'/'+G.camp.seat.id"), "ss/ss/" + r.targetId, "ensureCamp keeps the same seat and registration");
  }
});

test("no-seat and off-cycle refusals are atomic and never create or alter a campaign", () => {
  // NE has no separate state Senate (G.sen empty); OH D 9105 has a target seat whose class is not up in 2034.
  for (const [st, pt] of [["NE", "D"], ["OH", "D"]]) {
    const g = make(st, pt); at(g);
    g.run("G.me.pet={ss:2000};G.me.fld={};G.cash=17");
    const before = snapshot(g);
    const r = JSON.parse(g.run("JSON.stringify((()=>{const a=avail('ss',NEXTY());const why=setRun('ss')||'';return {why,avail:a,run:G.run}})())"));
    assert.equal(r.why.length > 0, true, st + " refusal has a reason");
    assert.equal(r.avail.ok, 0);
    assert.equal(snapshot(g), before, st + " refusal leaves saved state byte-identical");
  }
});

test("unqualified and no-funds refusals leave no unintended writes", () => {
  // FL first-time Senate candidate needs 150 petition signatures (or no fee for FL ss); TX ss needs 1000 signatures or $1,250.
  {
    const g = make("FL", "R"); at(g);
    g.run("G.me.pet={};G.me.fld={};G.cash=9");
    const before = snapshot(g);
    const why = g.run("setRun('ss')||''");
    assert.match(why, /you need 150 valid petition signatures/);
    assert.equal(snapshot(g), before, "unqualified filing refuses atomically");
  }
  {
    const g = make("TX", "D"); at(g);
    g.run("G.me.pet={};G.me.fld={};G.cash=0");
    const before = snapshot(g);
    const why = g.run("setRun('ss')||''");
    assert.match(why, /you need 1000 valid petition signatures or a \$1,250 filing fee/);
    assert.equal(snapshot(g), before, "no-funds TX filing refuses atomically");
    assert.equal(g.run("JSON.stringify(G.me.fld)"), "{}", "no filing flag written");
  }
});

test("filing deadline and held-nomination refusals happen before G.me.nr or campaign mutation", () => {
  // Deadline passed in Q2 2034, while the target seat is still up and ballot access is met.
  {
    const g = make("FL", "R"); at(g, 29); g.run("G.me.pet={ss:2000};G.me.fld={};G.cash=11");
    const before = snapshot(g);
    const why = g.run("setRun('ss')||''");
    assert.match(why, /filing deadline for this year’s election has passed/);
    assert.equal(snapshot(g), before, "deadline refusal atomic");
  }
  // A general-election nominee cannot switch races; setRun('none') must not write G.me.nr before refusing.
  {
    const g = make("FL", "R"); at(g, 23); g.run("G.me.pet={ss:2000};G.me.fld={};G.cash=11");
    g.run("(()=>{const C=buildContest('seat',NEXTY());C.ph='gen';C.nom[G.me.p]=G.me;G.camp=C;G.run='seat';G.me.nr={yr:2034,q:3}})()");
    const before = snapshot(g);
    const why = g.run("setRun('none')||''");
    assert.match(why, /already hold the .* nomination for .*cannot switch races now/);
    assert.equal(snapshot(g), before, "held-nomination refusal keeps existing sit-out record and campaign untouched");
    assert.equal(g.run("G.me.nr&&G.me.nr.yr"), 2034, "existing G.me.nr survives a refused switch");
    assert.deepEqual(g.run("JSON.stringify(G.me.nr)"), JSON.stringify({ yr: 2034, q: 3 }), "nr fields unchanged");
    assert.equal(g.run("G.run"), "seat");
    assert.equal(g.run("G.camp.k"), "seat");
  }
  // When no sit-out record exists, a refused withdrawal must not create one.
  {
    const g = make("FL", "R"); at(g, 23);
    g.run("G.me.pet={ss:2000};G.me.fld={};G.cash=11;delete G.me.nr;G.camp=buildContest('seat',NEXTY());G.camp.ph='gen';G.camp.nom[G.me.p]=G.me;G.run='seat'");
    const before = snapshot(g);
    const why = g.run("setRun('none')||''");
    assert.match(why, /already hold/);
    assert.equal(g.run("G.me.nr"), undefined, "refused withdrawal wrote no sit-out marker");
    assert.equal(snapshot(g), before);
  }
});

test("repeat declaration does not duplicate the campaign or charge the fee twice", () => {
  const g = make("TX", "D"); at(g);
  g.run("G.me.pet={};G.me.fld={};G.cash=100");
  assert.equal(g.run("setRun('ss')||''"), "");
  const a = JSON.parse(g.run("JSON.stringify({id:G.camp.id,k:G.camp.k,seat:G.camp.seat.id,fl:G.camp.fl,run:G.run,cid:G.cid,cash:G.cash,cst:Object.keys(G.cst||{}).sort(),fld:G.me.fld})"));
  assert.equal(a.k, "ss"); assert.equal(a.fl, 1); assert.equal(a.run, "ss"); assert.equal(a.cash, 98.75);
  const t1 = g.run("saveText()");
  assert.equal(g.run("setRun('ss')||''"), "");
  const b = JSON.parse(g.run("JSON.stringify({id:G.camp.id,k:G.camp.k,seat:G.camp.seat.id,fl:G.camp.fl,run:G.run,cid:G.cid,cash:G.cash,cst:Object.keys(G.cst||{}).sort(),fld:G.me.fld})"));
  assert.deepEqual(b, a, "repeat declaration is a side-effect-free no-op");
  assert.equal(g.run("saveText()"), t1);
});

test("save/load round-trips a legitimate Senate registration and preserves refusal atomicity", () => {
  const g = make("FL", "R"); at(g);
  g.run("G.me.pet={};G.me.fld={};G.cash=14");
  g.run("G.cap=20"); for (let i = 0; i < 8; i++) g.run("balDrive('ss')");
  assert.ok(g.run("legal('ss').ok"), "fixture: petition qualifies");
  assert.equal(g.run("setRun('ss')||''"), "");
  const saved = g.run("saveText()");
  const h = load(); h.run("render=function(){}");
  assert.equal(h.run("loadText(" + JSON.stringify(saved) + ")"), true);
  assert.equal(h.run("saveText()"), saved, "byte-identical reload after legitimate registration");
  const r = JSON.parse(h.run("JSON.stringify({run:G.run,k:G.camp&&G.camp.k,ch:G.camp&&G.camp.ch,seat:G.camp&&G.camp.seat.id,fl:G.camp&&G.camp.fl,yr:G.camp&&G.camp.yr,registered:!!(G.camp&&G.run===G.camp.k&&G.camp.k==='ss'&&inRace(G.camp))})"));
  assert.equal(r.run, "ss"); assert.equal(r.k, "ss"); assert.equal(r.ch, "SS"); assert.equal(r.fl, 1); assert.equal(r.registered, true);
  assert.equal(r.seat, h.run("raceSeat('ss',G.camp.yr).id"));
  // Refusal after load stays atomic (petition removed in the loaded fixture, so re-declaring is refused).
  h.run("G.me.pet={}");
  const before = snapshot(h);
  assert.match(h.run("setRun('ss')||''"), /you need 150 valid petition signatures/);
  assert.equal(snapshot(h), before, "refusal after load leaves saved state unchanged");
  assert.equal(h.run("G.run"), "ss", "refusal did not change run");
});

test("natural Senate win advances office to State Senator and a natural loss ends the House seat, with save parity (no forced result)", () => {
  // These fixtures use a weak campaign and the real election resolver; seed 9105's world favors the player in FL and the rival in OH.
  const run = (st, pt) => {
    const g = make(st, pt); at(g);
    g.run("G.me.pet={ss:2000};G.me.fld={};G.cash=14;G.me.nid=3;G.me.fav=-50");
    return JSON.parse(g.run("JSON.stringify((()=>{const nx=NEXTY();setRun('ss');const C=G.camp;const s=cs(C,G.me);s.nid=3;s.fav=-50;s.ad=0;s.gnd=0;s.end=0;G.n.q=31;elect(nx);return {off:G.off,office:OFFN(),enWon:G.en&&G.en.w,cons:G.en&&G.en.cons,me:G.me.nm,run:G.run,camp:!!G.camp,heldSS:members('SS').some(m=>m.P),yr:nx}})())"));
  };
  const win = run("FL", "R");
  assert.equal(win.enWon, win.me, "fixture outcome is a natural win for the player");
  assert.equal(win.off, 3, "winner is seated in the State Senate");
  assert.equal(win.office, "State Senator");
  assert.match(win.cons, /You are sworn in as State Senator\./);
  assert.doesNotMatch(win.cons, /You keep your current office\./);
  assert.doesNotMatch(win.cons, /term ends and you leave office/);
  assert.equal(win.run, "seat", "after seating, default re-election run is the held seat");
  assert.equal(win.camp, false, "campaign closes after election");
  assert.equal(win.heldSS, true, "player occupies the Senate seat");
  const lose = run("OH", "R");
  assert.notEqual(lose.enWon, lose.me, "fixture outcome is a natural loss for the player");
  assert.equal(lose.off, -1, "a loser whose House seat was on the same ballot leaves office");
  assert.equal(lose.office, "Former official");
  assert.match(lose.cons, /You were eliminated before November\./);
  assert.match(lose.cons, /Your current office was also on the ballot in this election, so your term ends and you leave office\./);
  assert.doesNotMatch(lose.cons, /You keep your current office\./);
  assert.equal(lose.run, "none");
  assert.equal(lose.camp, false);
  assert.equal(lose.heldSS, false);
});

test("real elect() consequence matches final office for expiring/unexpired primary and general loss, win, and no contest", () => {
  const setup = (st, pt, sd) => {
    const g = make(st, pt, sd); at(g);
    g.run("G.me.pet={ss:2000};G.me.fld={};G.cash=14");
    assert.equal(g.run("setRun('ss')||''"), "", st + "/" + pt + " filed");
    return g;
  };
  const primaryLoss = (st, pt, sd) => {
    const g = setup(st, pt, sd);
    return JSON.parse(g.run("JSON.stringify((()=>{const nx=NEXTY();const s=cs(G.camp,G.me);s.nid=3;s.fav=-50;s.ad=0;s.gnd=0;s.end=0;G.n.q=31;elect(nx);const en=G.en||{};return {houseUp:seatUpC(G.home,'SH',nx,G.me),off:G.off,office:OFFN(),mine:en.mine,won:en.w===G.me.nm,cons:en.cons||''}})())"));
  };
  const generalLoss = (st, pt, sd) => {
    const g = setup(st, pt, sd);
    return JSON.parse(g.run("JSON.stringify((()=>{const nx=NEXTY(),C=G.camp,me=G.me,s=cs(C,me);C.ph='gen';C.nom[me.p]=me;const op=me.p==='D'?'R':'D';if(!C.nom[op]){const o=freshFor('SS',C.dl,op);C.nom[op]=o;regCand(C,o)}const o2=cs(C,C.nom[op]);s.nid=3;s.fav=-50;s.ad=0;s.gnd=0;s.end=0;o2.nid=90;o2.fav=50;o2.ad=30;o2.gnd=80;o2.end=3;G.n.q=31;elect(nx);const en=G.en||{};return {houseUp:seatUpC(G.home,'SH',nx,me),off:G.off,office:OFFN(),mine:en.mine,won:en.w===me.nm,cons:en.cons||''}})())"));
  };
  const EXP = /Your current office was also on the ballot in this election, so your term ends and you leave office\./;
  const KEEP = /You keep your current office\./;
  const ep = primaryLoss("OH", "R", 9105);
  assert.equal(ep.houseUp, true); assert.equal(ep.off, -1); assert.equal(ep.office, "Former official"); assert.equal(ep.mine, true); assert.equal(ep.won, false);
  assert.match(ep.cons, /You were eliminated before November\./); assert.match(ep.cons, EXP); assert.doesNotMatch(ep.cons, KEEP);
  const up = primaryLoss("ND", "D", 42);
  assert.equal(up.houseUp, false); assert.equal(up.off, 0); assert.equal(up.office, "State Representative"); assert.equal(up.mine, true); assert.equal(up.won, false);
  assert.match(up.cons, /You were eliminated before November\./); assert.match(up.cons, KEEP); assert.doesNotMatch(up.cons, EXP);
  const eg = generalLoss("OH", "R", 9105);
  assert.equal(eg.houseUp, true); assert.equal(eg.off, -1); assert.equal(eg.office, "Former official"); assert.equal(eg.mine, true); assert.equal(eg.won, false);
  assert.match(eg.cons, /^You lost\./); assert.match(eg.cons, EXP); assert.doesNotMatch(eg.cons, KEEP);
  const ug = generalLoss("ND", "R", 9105);
  assert.equal(ug.houseUp, false); assert.equal(ug.off, 0); assert.equal(ug.office, "State Representative"); assert.equal(ug.mine, true); assert.equal(ug.won, false);
  assert.match(ug.cons, /^You lost\./); assert.match(ug.cons, KEEP); assert.doesNotMatch(ug.cons, EXP);
  const win = primaryLoss("FL", "R", 9105);
  assert.equal(win.won, true); assert.equal(win.off, 3); assert.equal(win.office, "State Senator");
  assert.match(win.cons, /You are sworn in as State Senator\./); assert.doesNotMatch(win.cons, KEEP); assert.doesNotMatch(win.cons, EXP);
  // Withdrawal/no player contest: player sits out, so election night has no player campaign and no false keep-office text.
  const g = make("FL", "R", 9105); at(g); g.run("G.me.pet={ss:2000};G.me.fld={};G.cash=14");
  assert.equal(g.run("setRun('none')||''"), "");
  const nc = JSON.parse(g.run("JSON.stringify((()=>{const nx=NEXTY();G.n.q=31;elect(nx);const en=G.en||{};return {off:G.off,office:OFFN(),mine:en.mine===true,cons:en.cons||'',camp:!!G.camp}})())"));
  assert.equal(nc.mine, false); assert.equal(nc.off, -1); assert.equal(nc.office, "Former official"); assert.equal(nc.cons, ""); assert.equal(nc.camp, false);
});
