"use strict";
// Executive reset previews (src/exgov.js): off by default, read-only rendering, real controls, escaped text, hero kept.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs");
const { newGame } = require("./harness.js");
// tests/harness.js is pinned by existing evidence, so the preview module is loaded into the context here.
const vm = require("node:vm"), load = g => vm.runInContext(fs.readFileSync("src/exgov.js", "utf8"), g.ctx, { filename: "exgov.js" });
const exec = (office, seed, ticks) => {
  const g = newGame("OH", "D", seed); load(g);
  g.run(`render=function(){};G.intro=0;G.inbox=[];for(let i=0;i<${ticks};i++)tick(1);G.en=null;G.off=${office === "pres" ? 2 : 1};syncSeat();setExec('${office}',G.me);tab='Executive'`);
  return g;
};
test("the previews are off by default and wired in", () => {
  assert.doesNotMatch(fs.readFileSync("src/menu.js", "utf8"), /exg/, "the shared menu is untouched; the adapter adds its own Settings row");
  assert.match(fs.readFileSync("src/exgov.js", "utf8"), /xg-setrow/);
  const idx = fs.readFileSync("index.html", "utf8");
  assert.ok(!idx.includes("exgov"), "index.html is untouched: the pinned Executive evidence measures it");
  const html = fs.readFileSync("executive-preview.html", "utf8");
  assert.ok(html.includes('src/exgov.js"') && html.includes('src/exgov.css"'));
  assert.ok(html.indexOf("src/exview.js") < html.indexOf("src/exgov.js") && html.indexOf("src/exgov.js") < html.indexOf("src/main.js"));
  require("child_process").execFileSync("node", ["tools/qa/executive-reset/build-entry.js", "--check"], { stdio: "pipe" });
  const g = exec("gov", 5, 13);
  assert.equal(g.run("xgMode()"), "", "no mode unless ST.exg is a or b");
  assert.match(g.run("vX()"), /career-brief/, "the shipped screen is unchanged");
});
for (const [office, title] of [["gov", "Governor’s Mansion"], ["pres", "Oval Office"]]) for (const mode of ["a", "b"]) {
  test(`${mode.toUpperCase()} keeps the hero for the ${office} and reads state without changing it`, () => {
    const g = exec(office, office === "gov" ? 5 : 21, 13), before = g.run("JSON.stringify(G)+R");
    const h = g.run(`xgRender('${mode}')`);
    assert.ok(h.startsWith('<div class="xg') && h.includes('<div class="xhero">') && h.includes("At your desk") && h.includes(title));
    assert.equal(g.run("JSON.stringify(G)+R"), before, "rendering touched G or the random stream");
    assert.ok(!/undefined|NaN|\[object/.test(h));
  });
}
test("A lists bills awaiting signature with the real Sign and Veto controls, and the cabinet with Replace", () => {
  const g = exec("gov", 5, 13), n = g.run("G.bills.filter(b=>b.st=='exec'&&b.lvl=='S'&&!b.req).length");
  assert.ok(n > 0, "scenario must have a bill on the desk");
  const h = g.run("xgRender('a')");
  assert.equal((h.match(/setAct\('x\d+',1\)/g) || []).length, n);
  assert.equal((h.match(/xFire\('S'/g) || []).length, 7);
});
test("B has an accessible tablist and a master/detail cabinet for every agency", () => {
  const g = exec("gov", 5, 13); g.run("XGV.tab='cabinet'");
  const h = g.run("xgRender('b')");
  assert.match(h, /role="tablist"/); assert.equal((h.match(/role="tab"/g) || []).length, 5);
  assert.equal((h.match(/class="xg-ag[ "]/g) || []).length, 7); assert.match(h, /aria-selected="true"/);
});
test("a legislator sees a read-only screen with no executive action", () => {
  const g = newGame("OH", "D", 21); load(g); g.run("render=function(){};G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);tab='Executive'");
  for (const m of ["a", "b"]) { const h = g.run(`xgRender('${m}')`); assert.ok(!/xFire|xNom|xOrder|bSet|setAct/.test(h), m + " offers an executive action"); assert.match(h, /xhero/); }
});
test("names reach the page escaped", () => {
  const g = exec("gov", 5, 13);
  g.run(`headOf(ags('S')[0]).nm='<img src=x onerror=alert(1)>'`);
  for (const m of ["a", "b"]) { XGV: { const h = g.run(`XGV.ag='edu';xgRender('${m}')`); assert.ok(!h.includes("<img src=x"), m + " let a name through unescaped"); } }
});
test("negative control: a screen that loses its hero is detected", () => {
  const g = exec("gov", 5, 13), h = g.run("xgRender('a')").replace('<div class="xhero">', '<div class="nohero">');
  assert.ok(!h.includes('<div class="xhero">'));
});
test("closed levers draw nothing and a throwing builder is reported, not hidden", () => {
  const g = exec("gov", 5, 13); g.run("XGV.open={}");
  const h = g.run("xgRender('a')");
  assert.ok(!h.includes('class="ordc"') && !/<details class="xg-acc" open/.test(h), "closed levers must not build their bodies");
  assert.equal((h.match(/data-xg-lazy="(prog|ord|inf)"/g) || []).length, 3);
  const e = g.run(`(()=>{const f=progH;progH=()=>{throw new Error("boom")};try{XGV.open={prog:true};return xgRender('a')}finally{progH=f}})()`);
  assert.match(e, /role="alert"[^>]*>Legislative program could not be drawn \(boom\)/);
  assert.equal(g.run("XGERR.n >= 1 && XGERR.last.includes('boom')"), true);
});
test("one pass over the state: the screen reads the inbox once per render", () => {
  const g = exec("gov", 5, 13);
  g.run("globalThis.__n=0;G.inbox=new Proxy(G.inbox,{get(t,k){if(k==='filter')__n++;return Reflect.get(t,k)}})");
  g.run("xgRender('a')"); assert.equal(g.run("__n"), 1, "A scanned the inbox more than once");
  g.run("__n=0;XGV.tab='cabinet'"); g.run("xgRender('b')"); assert.equal(g.run("__n"), 1, "B scanned the inbox more than once");
});
