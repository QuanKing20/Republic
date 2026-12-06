// Dialog semantics and keyboard-focus styling (BL-013, BL-014). Real focus movement is checked by the Playwright audit (tools/qa gui); these tests keep the markup and styles from regressing.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs");
const { newGame } = require("./harness.js");
test("every drawer is announced as a modal dialog with a name and a labelled close button", () => {
  const g = newGame("OH", "D", 5); g.run("render=function(){}");
  const open = js => g.run(`PRO=null;HLP=0;MNU=0;${js};drawerH()`);
  const m = g.run("G.leg.find(m=>!m.P).id");
  for (const [js, name] of [[`PRO=${m}`, "Profile"], ["HLP=1", "How to Play"], ["MNU=1", "Game menu"]]) {
    const h = open(js);
    assert.match(h, /<aside class="drawer[^"]*" role="dialog" aria-modal="true" aria-label="/, name + " lacks dialog semantics: " + h.slice(0, 160));
    assert.ok(h.includes(`aria-label="${name}"`), name);
    assert.match(h, /<button class="x" onclick="closeDw\(\)" aria-label="Close">/);
  }
  assert.equal(open(""), "", "no dialog markup when nothing is open");
});
test("a visible focus outline is declared last so no control style can remove it", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8"), i = css.lastIndexOf(":focus-visible");
  assert.ok(i > 0 && /outline:2px solid #e6c878!important/.test(css.slice(i)), "outline rule present at the end of ui3.css");
  for (const sel of [".nv.on:focus-visible", "button.lnk:focus-visible", "button.s:focus-visible"]) assert.ok(css.includes(sel), sel);
});
test("a memorable moment is a modal: named, escaped, and driven by Escape and Tab", () => {
  const g = newGame("OH", "D", 5); g.run("render=function(){mmFocus()}");
  const h = g.run(`G.mm=[{k:"a11y",kicker:"A test moment",title:"<b>x</b>",lines:[["What happened","It happened."]],q:"Q1 2027"},{k:"a11y2",kicker:"Second",title:"Second",lines:[],q:"Q1 2027"}];momentH()`);
  assert.match(h, /class="mm" role="dialog" aria-modal="true"/);
  assert.match(h, /onkeydown="mmKey\(event\)"/);
  assert.match(h, /Continue \(1 more\)/);
  assert.ok(!h.includes("<b>x</b>") && h.includes("&lt;b&gt;x&lt;/b&gt;"), "moment text is escaped");
  g.run("mmKey({key:'Tab',preventDefault(){}})"); assert.equal(g.run("G.mm.length"), 2, "Tab does not dismiss the card");
  const q = g.run("G.n.q"); g.run("onKey({key:'n',preventDefault(){},target:{tagName:'BODY'}})"); assert.equal(g.run("G.n.q"), q, "quarter shortcuts are blocked while the card is open");
  g.run("mmKey({key:'Escape',preventDefault(){}})"); assert.equal(g.run("G.mm.length"), 1, "Escape dismisses exactly one card");
  g.run("onKey({key:'Escape',preventDefault(){},target:{tagName:'BODY'}})");
  assert.equal(g.run("G.mm.length"), 0, "Escape is captured by the moment");
  assert.equal(g.run("MNU"), 0, "the game menu does not open behind the card");
});
test("dialogs take focus when they open and give it back when they close", () => {
  const src = fs.readFileSync(__dirname + "/../src/menu.js", "utf8");
  assert.match(src, /function dwFocus\(s\)/); assert.match(src, /dwFocus\(s\)\}/, "called at the end of restore");
});
