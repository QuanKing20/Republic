// The painted portrait library: matching, ageing bands, determinism, prominent-people uniqueness, persistence and fallback.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const LIB = []; let n = 0;
for (const g of [0, 2]) for (const sk of [[0, 1], [2, 3], [4, 5], [6, 7]]) for (const hc of ["black", "brown", "blond", "grey"]) for (const gl of [0, 1]) LIB.push({ i: "t" + String(n++).padStart(3, "0"), g, sk, hc: ["black", "brown", "red", "blond", "grey"].indexOf(hc), fh: 0, gl, b: [0, 1, 2] });
const game = () => { const g = load(); g.run("newGame({st:'OH',pt:'D',sd:'7',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}"); g.run("G.me.app={g:2,sk:3,hairC:1,facial:0,glasses:0};G.me.age0=40;PFL=" + JSON.stringify(LIB)); return g };
test("without a library the painter is used, and nothing breaks", () => {
  const g = load(); g.run("newGame({st:'OH',pt:'D',sd:'7',se:'comp',nm:'T',ix:-40,start:'office',pri:['edu']})"); g.run("render=function(){}");
  assert.equal(g.run("pfOn()"), false); assert.match(g.run("portrait(G.me,64)"), /^<svg/);
});
test("with a library a person's portrait is an image file chosen to suit their look, and the player's look steers it", () => {
  const g = game(); assert.equal(g.run("pfOn()"), true);
  const h = g.run("portrait(G.leg.find(m=>!m.P),64)"); assert.match(h, /<img class="pt pf/); assert.match(h, /assets\/portraits\/t\d{3}[abc]\.webp/);
  g.run("G.me.app.g=0;G.me.app.sk=7;G.me.app.hairC=0;G.me.app.glasses=1;delete G.me.app.pid;pfPick.memo.clear()");
  const e = g.run("pfPick(G.me)"); assert.equal(e.g, 0); assert.ok(e.sk.includes(6) || e.sk.includes(7), JSON.stringify(e)); assert.equal(e.gl, 1); assert.equal(e.hc, 0);
});
test("the same person always gets the same face, and a chosen portrait overrides the match", () => {
  const g = game(), m = "G.leg.find(m=>!m.P&&m.id>20)";
  const a = g.run(`portrait(${m},64)`), b = g.run(`portrait(${m},64)`); assert.equal(a, b);
  g.run("G.me.app.pid='t005'"); assert.match(g.run("portrait(G.me,64)"), /t005[abc]\.webp/);
});
test("ageing keeps the identity and changes only the age band", () => {
  const g = game(); g.run("G.me.app.pid='t005';G.me.age0=30");
  const f = age => g.run(`G.me.age0=${age};pfFile(G.me)`);
  assert.equal(f(30), "t005a"); assert.equal(f(52), "t005b"); assert.equal(f(70), "t005c");
  g.run("PFL[5].b=[0,2]"); assert.equal(f(52), "t005a", "a missing band falls back to the nearest one");
});
test("prominent people get distinct faces, recorded once and never changed", () => {
  const g = game(); g.run("pfAssign()"); const A = JSON.parse(g.run("JSON.stringify(G.pf)")), ids = Object.keys(A);
  assert.ok(ids.length >= 8, "leaders, governor, president and justices are assigned: " + ids.length);
  assert.equal(new Set(Object.values(A)).size, ids.length, "no two prominent people share an identity");
  g.run("pfAssign()"); assert.equal(g.run("JSON.stringify(G.pf)"), JSON.stringify(A), "assignment is stable");
  const id = +ids[0]; assert.match(g.run(`portrait(who(${id}),64)`), new RegExp(A[id] + "[abc]\\.webp"));
});
test("assignment survives a save and load, and portrait choice uses no random numbers", () => {
  const g = game(); g.run("pfAssign()"); const A = JSON.parse(g.run("JSON.stringify(G.pf)"));
  const g1 = game(), g2 = game(); g1.run("pfAssign();pfPick(G.me);portrait(G.me,64);portrait(G.leg[3],64)");
  assert.equal(g1.run("rnd()"), g2.run("rnd()"), "portrait choice consumed random numbers");
  g.run("loadText(saveText())"); g.run("PFL=" + JSON.stringify(LIB)); assert.equal(g.run("JSON.stringify(G.pf)"), JSON.stringify(A));
});
test("the character creator can list the identities that suit a look", () => {
  const g = game(); const c = g.run("pfChoices({g:2,sk:1,hairC:0,facial:0,glasses:0},6).map(e=>e.g+':'+e.sk.join())");
  assert.equal(c.length, 6); assert.ok(c.every(x => x.startsWith("2:")), c.join());
});
test("the creator fixes a portrait for the career: what is chosen is what the game keeps", () => {
  const g = load(); g.run("PFL=" + JSON.stringify(LIB)); g.run("MN.on=1;NG=NGD();NG.app={g:2,sk:5,hairC:0,facial:0,glasses:0,hair:1,gr:.5}");
  const html = g.run("(MN.step=1,stepH())"); assert.match(html, /id="pfg"/); assert.equal((html.match(/class="pfo/g) || []).length, 12);
  const a = g.run("NG.app.pid"); assert.equal(a, undefined, "nothing is fixed until the preview asks for it");
  g.run("pvH()"); const pid = g.run("NG.app.pid"); assert.ok(pid, "the preview fixes the best match");
  g.run("ngPid('t010')"); assert.equal(g.run("NG.app.pid"), "t010"); assert.match(g.run("pvH()"), /t010[abc]\.webp/);
  g.run("ngA('sk',1);ngA('hairC',4);ngA('facial',1);ngA('glasses',1)"); assert.equal(g.run("NG.app.pid"), "t010", "a chosen face is permanent: cosmetic filters never swap it");
  assert.equal(g.run("pfGridH().includes('data-v=\"t010\"')"), true, "and it stays on offer, marked as chosen");
  g.run("ngRand()"); assert.ok(!g.run("NG.pl"), "randomizing starts over, deliberately: nothing is chosen any more");
  g.run("ngA('sk',0);pvH()"); assert.ok(g.run("NG.app.pid"), "an unchosen preview follows the look");
  assert.ok(g.run("pfIdx().get(NG.app.pid).sk.some(x=>Math.abs(x-0)<=1)"), "and the match suits the new skin tone");
  g.run("ngPid('t010')"); assert.equal(g.run("cfgOf().app.pid"), "t010");
  g.run("NG.nm='Test';"); g.run("PFL=" + JSON.stringify([]));
  assert.match(g.run("(MN.step=1,stepH())"), /Face shape/, "without a library the drawn designer is used");
});
test("a five-stage identity ages through five bands with one face, beside three-stage identities", () => {
  const g = game(); g.run("PFL.push({i:'c001',g:2,sk:[3],hc:1,fh:0,gl:0,b:[0,1,2,3,4],n:5});G.me.app.pid='c001'");
  const f = age => g.run(`G.me.age0=${age};pfFile(G.me)`);
  assert.deepEqual([28, 34, 35, 49, 50, 64, 65, 78, 79, 95].map(f), ["c001a", "c001a", "c001b", "c001b", "c001c", "c001c", "c001d", "c001d", "c001e", "c001e"]);
  g.run("PFL.find(e=>e.i=='c001').b=[0,2,4]"); assert.equal(f(42), "c001a", "a missing stage falls back to the nearest one present");
  g.run("G.me.app.pid='t005'"); assert.equal(f(52), "t005b", "three-stage identities keep their own bands");
  assert.match(g.run("pfThumb(pfIdx().get('c001'),85,64)"), /c001e\.webp/);
});

test("BL-035: missing painted files recover to a deterministic drawn face without changing identity or RNG",()=>{
 const g=game(),control=game();
 const result=JSON.parse(g.run(`JSON.stringify((()=>{
   G.me.app.pid="t005";const before=saveText();
   const data=encodeURIComponent(JSON.stringify([lookOf(G.me),{age:ageFor(G.me),sz:64,cls:"test",nm:"O'Neil <test>"}]));
   const img={isConnected:true,getAttribute:k=>k==="data-pf-fallback"?data:null,removeAttribute:()=>{},outerHTML:""};
   pfRecover(img);
   return {html:img.outerHTML,same:saveText()===before,pid:G.me.app.pid,markup:pfImg(G.me,64),thumb:pfThumb(PFL[0],42,64)};
 })())`));
 assert.match(result.html,/^<svg/);assert.match(result.html,/pf-fallback/);
 assert.match(result.html,/&lt;test&gt;/);assert.equal(result.same,true);assert.equal(result.pid,"t005");
 assert.match(result.markup,/onerror="pfRecover\(this\)"/);assert.match(result.thumb,/data-pf-fallback=/);
 assert.equal(g.run("rnd()"),control.run("rnd()"));
});
