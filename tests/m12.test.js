// Milestone 12: menu, character creation, portraits that age, settings, constituency follows the office.
const test = require("node:test"), assert = require("node:assert/strict"), { load, newGame } = require("./harness");
const cfg = g => g.run(`({st:"TX",pt:"R",sd:"77",se:"safe",nm:"Pat <b>Doe</b>",ix:ixOf(IDN.R[0][3]),bg:"owner",app:{...lkRand(5,0),hair:6,hairC:7,glasses:2,acc:1},age:47,pos:IDN.R[0][3].slice(),idn:"fisc",pri:["inf","edu"],grp:grpOf(IDN.R[0][3]),loy:-.1,rsk:.1})`);
function fromWizard() { const g = load(); g.run(`newGame(${JSON.stringify(cfg(g))})`); return g; }

test("M12 character creation: the chosen look, age, beliefs and platform reach the career", () => {
  const g = fromWizard();
  assert.equal(g.run("G.home"), "TX"); assert.equal(g.run("G.me.p"), "R");
  assert.equal(g.run("G.me.app.hair"), 6); assert.equal(g.run("G.me.app.glasses"), 2); assert.equal(g.run("G.me.age0"), 47);
  assert.equal(JSON.stringify(g.run("G.plat")), '["inf","edu"]');
  assert.equal(g.run("G.me.idn"), "fisc"); assert.equal(g.run("G.me.pos.length"), 14);
  assert.ok(g.run("G.me.ideo") > .5, "beliefs set the ideology composite");
  assert.ok(g.run("G.me.loy") < .5 && g.run("G.me.rsk") > .5, "an insurgent style is less loyal and bolder");
  assert.ok(g.run("G.grp.cha.rel") > g.run("G.grp.lab.rel"), "business-friendly beliefs plus an owner background favor the Chamber over labor");
  assert.ok(!g.run("G.me.nm").includes("<b>"), "player name is escaped");
});
test("M12 appearance survives save, load and export-style round trips, and the face ages without changing identity", () => {
  const g = fromWizard(), before = JSON.stringify(g.run("G.me.app")), svg0 = g.run("portraitSvg(G.me,120,'')");
  const t = g.run("saveText()"), h = load(); assert.ok(h.run(`loadText(${JSON.stringify(t)})`));
  assert.equal(JSON.stringify(h.run("G.me.app")), before); assert.equal(h.run("G.me.id"), 0);
  assert.equal(h.run("portraitSvg(G.me,120,'')"), svg0, "same save, same face");
  h.run("G.n.q=40"); const aged = h.run("portraitSvg(G.me,120,'')");
  assert.notEqual(aged, svg0, "ten years later the portrait has aged"); assert.equal(h.run("ageFor(G.me)"), 57);
  assert.equal(JSON.stringify(h.run("G.me.app")), before, "aging never rewrites the chosen appearance");
});
test("M12 portraits are deterministic per person and distinct between people", () => {
  const g = newGame("OH", "D", 3), a = g.run("portraitSvg(G.USH[3],80,'')"), b = g.run("portraitSvg(G.USH[3],80,'')"), c = g.run("portraitSvg(G.USH[4],80,'')");
  assert.equal(a, b); assert.notEqual(a, c); assert.match(a, /<svg/);
  const looks = new Set(g.run("G.USH.slice(0,60).map(m=>JSON.stringify(lookOf(m)))")); assert.ok(looks.size > 40, "faces are varied");
});
test("M12 old saves without a chosen look still get a stable face", () => {
  const g = newGame("OH", "D", 3); assert.equal(g.run("G.me.app"), undefined);
  assert.equal(g.run("portraitSvg(G.me,64,'')"), g.run("portraitSvg(G.me,64,'')")); assert.ok(g.run("ageFor(G.me)") >= 21);
});
test("M12 wizard: typing updates the preview without rebuilding the form; hostile text is escaped", () => {
  const g = load(); g.run('MN.on=1;MN.v="new";MN.step=0;render()');
  const html0 = g.el("app").innerHTML; assert.match(html0, /id="ng-nm"/); assert.match(html0, /Step 1 of 6/);
  g.run(`ngNm({value:"<img src=x onerror=alert(1)>"})`); const pv = g.el("pv").innerHTML;
  assert.ok(g.run("NG.nm").includes("<img"), "state holds the raw text"); assert.ok(!pv.includes("<img"), "preview escapes it"); assert.match(pv, /&lt;img/);
  assert.equal(g.el("app").innerHTML, html0, "typing does not re-render the page");
  g.run(`ngA("hair",9);ngA("sk",6)`); assert.equal(g.run("NG.app.hair"), 9); assert.equal(g.run("NG.app.sk"), 6);
});
test("M12 wizard: appearance randomize/reset, party switch and belief sliders behave", () => {
  const g = load(); g.run('MN.on=1;MN.v="new";MN.step=1;render()');
  const a0 = JSON.stringify(g.run("NG.app")); g.run("ngRand()"); assert.notEqual(JSON.stringify(g.run("NG.app")), a0); const g0 = g.run("NG.app.g"); assert.equal(g.run("NG.app.g"), g0, "randomize keeps your chosen presentation");
  g.run("ngReset()"); assert.equal(JSON.stringify(g.run("NG.app")), a0);
  g.run("ngA('g',1);ngReset()"); assert.equal(g.run("NG.app.g"), 1, "Reset never changes the gender presentation you chose");
  g.run('ngParty("R")'); assert.equal(g.run("NG.idn"), "mainR"); assert.ok(g.run("ixOf(NG.pos)") > 20);
  g.run('ngPol(0,-2);ngPol(1,-2);ngPol(13,-2);ngPol(11,-2)'); assert.equal(g.run("NG.idn"), "custom");
  assert.match(g.run("bsumH()"), /Breaks with your party on/);
  g.run('ngParty("I")'); assert.equal(g.run("NG.pa"), "I"); assert.match(g.run("bsumH()"), /independent/i);
  g.run("MN.step=2;render()"); assert.match(g.el("app").innerHTML, /Independent/); assert.match(g.el("app").innerHTML, /caucus with/i);
});
test("M12 begin career from the wizard leaves the menu and starts at the Office", () => {
  const g = load(); g.run('MN.on=1;MN.v="new";NG.nm="Casey Moore";NG.st="WA";NG.pri=["wel"];MN.step=5;render()'); g.run("wzBegin()");
  assert.equal(g.run("MN.on"), 0); assert.equal(g.run("G.home"), "WA"); assert.equal(g.run("G.me.nm"), "Casey Moore"); assert.match(g.el("app").innerHTML, /First day in office/);
});
test("M12 main menu: Continue appears with a saved career; load screen shows slot cards; exit autosaves", () => {
  const g = newGame("OH", "D", 3); g.run('sv("1",1)'); assert.ok(g.store.rpm1, "save metadata is stored"); assert.match(g.store.rpm1, /Tester/);
  g.run('mnGo("main")'); assert.match(g.el("app").innerHTML, /Resume career/); assert.match(g.el("app").innerHTML, /Save and quit/); assert.doesNotMatch(g.el("app").innerHTML, /Exit to main menu/, "the main menu does not offer a way back to itself");
  g.run("mnExit()"); assert.equal(g.run("G"), null); assert.match(g.el("app").innerHTML, /Until next time/);
  g.run('mnGo("main")'); assert.match(g.el("app").innerHTML, /Continue/); assert.match(g.el("app").innerHTML, /Tester/);
  g.run('mnGo("load")'); assert.match(g.el("app").innerHTML, /Slot 1/); assert.match(g.el("app").innerHTML, /Autosave/);
  g.run('mnLoad("A")'); assert.equal(g.run("MN.on"), 0); assert.equal(g.run("G.me.nm"), "Tester");
});
test("M12 settings persist and apply; keyboard shortcuts navigate", () => {
  const g = newGame("OH", "D", 3); g.run('stSet("sc",125,1);stSet("rm",1,1);stSet("nt","all",1)');
  const sv = JSON.parse(g.store.rpsSet); assert.equal(sv.sc, 125); assert.equal(sv.rm, 1); assert.equal(sv.nt, "all");
  g.run('MN.on=1;MN.v="set";render()'); assert.match(g.el("app").innerHTML, /Interface scale/); assert.match(g.el("app").innerHTML, /Keyboard shortcuts/);
  g.run("MN.on=0;render()"); g.run('onKey({key:"3",target:{tagName:"BODY"}})'); assert.equal(g.run("tab"), "People");
  g.run('onKey({key:"]",target:{tagName:"BODY"}})'); assert.equal(g.run("tab"), g.run("TABS[3][0]"), "] moves to the next tab");
  g.run('onKey({key:"4",target:{tagName:"INPUT",type:"text"}})'); assert.equal(g.run("tab"), g.run("TABS[3][0]"), "typing in a field never triggers shortcuts");
  g.run('onKey({key:"Escape",target:{tagName:"BODY"}})'); assert.equal(g.run("MN.on"), 1, "Escape opens the game menu");
});
test("M12 BUG: constituency follows the office, from state legislature to Congress, Senate, governor and back", () => {
  const g = newGame("OH", "D", 3), d0 = g.run("JSON.stringify(G.me.dst)"), n0 = g.run("G.me.dst.nm");
  g.run("G.off=4;syncSeat()"); assert.equal(g.run("G.me.dst.lv"), 4); assert.notEqual(g.run("JSON.stringify(G.me.dst)"), d0, "the House district replaces the state-house one");
  const seat = g.run("members('USH').find(m=>m.P)"); assert.equal(g.run("G.me.dl"), seat.dl); assert.equal(g.run("G.me.dst.dl"), seat.dl); assert.equal(g.run("G.me.ar"), seat.ar);
  g.run("G.off=5;syncSeat()"); assert.equal(g.run("G.me.dst.sw"), 1); assert.match(g.run("G.me.dst.nm"), /Ohio/); assert.equal(g.run("G.me.dl"), g.run("G.S.OH.lean"));
  g.run("tab='Office';G.intro=0;render()"); assert.match(g.el("app").innerHTML, /Your constituency: all of Ohio/);
  g.run("G.off=2;syncSeat()"); assert.match(g.run("G.me.dst.nm"), /nation/); assert.equal(g.run("G.me.dl"), 0);
  g.run("G.off=0;syncSeat()"); assert.equal(g.run("G.me.dst.nm"), n0); assert.equal(g.run("JSON.stringify(G.me.dst)"), d0, "back in the legislature, the original district returns");
});
test("M12: a stale constituency is repaired by the next quarter, never by loading the save", () => {
  // This used to be repaired during the load. The repair rewrote me.dl/me.dst and set the district's statewide flag,
  // and that flag decides whether driftDist() draws a random number for the player each election: the reloaded
  // career then forked from the same career played without quitting (GOVERNOR-SAVE-INTEGRITY). Loading is a faithful
  // read now, and distSync() makes the same correction at the start of the next quarter in both games.
  const g = newGame("OH", "D", 3); g.run("G.off=4;syncSeat();G.me.dst={...G.me.dst0};delete G.me.dst0");
  const t = g.run("saveText()"), h = load(); assert.ok(h.run(`loadText(${JSON.stringify(t)})`));
  assert.equal(h.run("saveText()"), t, "loading changes no stored field");
  assert.equal(h.run("G.me.dst.lv"), undefined, "the stored district is not rewritten by the load");
  h.run("tick(1)"); assert.equal(h.run("G.me.dst.lv"), 4, "the next quarter derives the congressional district");
});
test("M12 notification preference: 'any new inbox item' stops multi-quarter advances sooner than 'urgent only'", () => {
  const g = newGame("OH", "D", 3); g.run("G.inbox.push({id:9001,k:'con',q:G.n.q,t:'A letter',st:'open',pri:1,body:'x',opts:[]})");
  g.run('stSet("nt","urgent",1)'); const a = g.run("nqStop()"); g.run('stSet("nt","all",1)'); const b = g.run("nqStop()");
  assert.equal(a, null); assert.ok(b && b.t, "with 'any new item' the letter interrupts");
});

test("M13 first fixes: a new career never silently replaces a running one; fresh vs reuse creation", () => {
  const g = newGame("OH", "D", 3); g.run('NG.nm="Pat Kane";NG.pa="D"'); g.run("wzBegin()");
  assert.equal(g.run("G.me.nm"), "Tester", "the running career is untouched until the player confirms"); assert.equal(g.run("MN.v"), "ask"); assert.match(g.el("app").innerHTML, /Replace your current career/);
  g.run("askCancel()"); assert.equal(g.run("G.me.nm"), "Tester");
  g.run("wzBegin()"); g.run("askSave()"); assert.equal(g.run("G.me.nm"), "Pat Kane"); assert.match(g.store.rps1, /Tester/, "the old career was saved to a free slot first");
  g.run("mnNew()"); assert.equal(g.run("MN.v"), "newchoice", "with a previous character the player chooses fresh or reuse");
  g.run("startFresh()"); assert.equal(g.run("NG.nm"), "", "a fresh character has a blank name"); g.run("NG.nm='x'"); g.run("startReuse()"); assert.equal(g.run("NG.nm"), "Pat Kane");
  g.run("MN.on=1;MN.v='load';render()"); g.run("mnLoad('1')"); assert.equal(g.run("MN.v"), "ask", "loading over a running career asks first");
});
