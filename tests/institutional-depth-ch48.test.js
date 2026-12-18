// CH48: task-first institutional screens. Presentation only: rendering must not change the game.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const stage = (seed = 31) => { const g = newGame("OH", "D", seed); g.run(`render=function(){};G.intro=0;G.inbox=[];for(let i=0;i<14;i++)tick(1);G.en=null;JSUB='st';CTV='F';LAWF='all'`); return g; };

test("Justice puts the nine drafting levers before the charts, each wired to its own template", () => {
  const g = stage(), h = g.run("vJust()");
  const lev = h.indexOf("just-levers"), chart = h.indexOf("Crime, quarter by quarter");
  assert.ok(lev > 0 && chart > lev, "levers come before the crime chart");
  assert.equal((h.match(/class="lever"/g) || []).length, 9);
  for (let i = 0; i < 9; i++) assert.ok(h.includes(`onclick="jDraft(${i})"`), "lever " + i);
});

test("Courts lists the docket before the bench", () => {
  const g = stage(), h = g.run("vCt()");
  assert.ok(h.indexOf("court-docket") > 0 && h.indexOf("court-docket") < h.indexOf("judicial-bench"), "docket first");
});

test("the lawbook index counts match the laws and filtering narrows the list without touching the game", () => {
  const g = stage(), before = g.run("JSON.stringify(G.S[G.home].laws)");
  const n = +g.run("G.S[G.home].laws.length");
  const h = g.run("vLaws()");
  assert.ok(h.indexOf("law-index") < h.indexOf("law-entry") || n === 0);
  assert.equal((h.match(/class="doc law-entry"/g) || []).length, n);
  g.run("LAWF='void'");
  const k = +g.run("G.S[G.home].laws.filter(l=>lawStat(l)==='void').length");
  assert.equal((g.run("vLaws()").match(/class="doc law-entry"/g) || []).length, k || n, "unavailable filter falls back to all");
  assert.equal(g.run("JSON.stringify(G.S[G.home].laws)"), before, "rendering never writes the lawbook");
});
