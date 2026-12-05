// Career hub main menu (issue #55): everything shown comes from stored data, with honest empty and error states.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness.js");
const start = (o = "") => { const g = load(); g.run("render=function(){}"); g.run(`newGame({st:'OH',pt:'D',sd:41,se:'comp',nm:'Ada <b>X</b>',ix:-20,bg:'teacher',start:'office',pri:['edu']${o}})`); return g };
test("empty state: no careers, no invented card", () => {
  const g = load(); g.run("render=function(){}"); g.run("MN.on=1;MN.v='main';G=null");
  const h = g.run("mainH()"); assert.match(h, /No careers are saved in this browser yet/); assert.doesNotMatch(h, /class="hc"/); assert.match(h, /New career/);
});
test("a running career is the latest card, from the live game", () => {
  const g = start(); g.run("MN.on=1;MN.v='main'"); const h = g.run("mainH()");
  assert.match(h, /Running now/); assert.match(h, /Resume career/); assert.doesNotMatch(h, /<b>X<\/b>/); assert.match(h, /Ada &lt;b&gt;X&lt;\/b&gt;/);
  assert.match(h, /Next election<\/dt><dd>November \d+, 2028/); assert.match(h, /Job approval|Name recognition/); assert.match(h, /Party<\/dt><dd>Democrat/);
  assert.equal(g.run("G.n.q"), 0, "drawing the menu does not move the game");
});
test("with no running career the newest save leads and the others are listed with their own data", () => {
  const g = start(); const m1 = g.run("metaOf()");
  g.run("localStorage.setItem('rps1',saveText());localStorage.setItem('rpm1',JSON.stringify(metaOf()))");
  g.run("tick(1);tick(1)"); g.run("localStorage.setItem('rpsA',saveText());localStorage.setItem('rpmA',JSON.stringify(Object.assign(metaOf(),{ts:Date.now()+5000})))");
  g.run("G=null;MN.on=1;MN.v='main'"); const h = g.run("mainH()");
  assert.match(h, /Latest career · Autosave/); assert.match(h, /Continue career/); assert.match(h, /Other careers/); assert.match(h, /mnLoad\('1'\)/); assert.match(h, /Q3 2027/);
});
test("an unreadable save is reported, not hidden or faked", () => {
  const g = start(); g.run("localStorage.setItem('rps2','{broken');localStorage.setItem('rpm2','');localStorage.setItem('rps1',saveText());localStorage.setItem('rpm1',JSON.stringify(metaOf()));G=null;MN.on=1;MN.v='main'");
  const h = g.run("mainH()"); assert.match(h, /This save could not be read/); assert.match(h, /Continue career/);
});
test("old saves without the new fields still draw, and say nothing they do not know", () => {
  const g = start(); g.run("const o=metaOf();delete o.nx;delete o.pl;delete o.nid;o.ap=null;localStorage.setItem('rps1',saveText());localStorage.setItem('rpm1',JSON.stringify(o));G=null;MN.on=1;MN.v='main'");
  const h = g.run("mainH()"); assert.doesNotMatch(h, /Next election/); assert.doesNotMatch(h, /Party<\/dt>/); assert.doesNotMatch(h, /Job approval/);
});
test("a citizen is never shown a job approval", () => {
  const g = start(", start:'citizen'".replace(", start:'citizen'", "")); g.run("newGame({st:'OH',pt:'D',sd:41,se:'comp',nm:'Cy',ix:-20,bg:'teacher',start:'citizen',pri:['edu']})");
  const m = JSON.parse(g.run("JSON.stringify(metaOf())")); assert.equal(m.ap, null); assert.ok(m.nid >= 0);
  g.run("MN.on=1;MN.v='main'"); assert.match(g.run("mainH()"), /Name recognition/); assert.doesNotMatch(g.run("mainH()"), /Job approval/);
});
test("saving over an existing slot asks first, and an empty slot does not", () => {
  const g = start(); g.run("localStorage.setItem('rps1',saveText());localStorage.setItem('rpm1',JSON.stringify(metaOf()));MN.on=1;MN.v='load'");
  assert.match(g.run("loadH()"), /onclick="MN\.ovr='1';render\(\)">Save here/); assert.match(g.run("loadH()"), /onclick="sv\('2'\)">Save here/);
  g.run("MN.ovr='1'"); const h = g.run("loadH()"); assert.match(h, />Overwrite</); assert.match(h, />Keep it</);
});
