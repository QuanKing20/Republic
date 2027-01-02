// The longest texts a player meets every quarter stay short; the facts they dropped live one click away.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const src = f => fs.readFileSync(path.join(__dirname, "..", "desktop-preview/src", f), "utf8");
const words = s => s.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length;
const between = (f, a, b) => { const s = src(f), i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf(b, i + a.length)); };
test("a colleague's request names one provision, not the whole bill", () => {
  const t = between("office.js", "is sponsoring “${b.t}”", "You lean toward it");
  assert.ok(!t.includes(".join(\"; \")"), "the provisions are not all listed in the inbox item");
  assert.ok(t.includes("more provision"), "the rest is counted, not dropped silently");
});
test("explainers that repeat a screen are short", () => {
  assert.ok(words(between("stories.js", "Calling works", "\",dl:3")) <= 36, "constituent case explainer");
  assert.ok(words(between("drafting.js", "taxes, credits, grants", "</p>")) <= 36, "drafting help");
  assert.ok(words(between("ui.js", "current tax rates, wage floor and terms of office", "</p>")) <= 28, "rules-in-force note");
  // the letter explainer is built from the situation: measured as the player reads it, plain and at its longest
  const g = require("../tools/qa/play/preview-load").previewLoader()(); g.run(`MN.on=0;newGame({st:"OH",pt:"R",sd:3,nm:"QA",start:"office",age:44});G.intro=0`);
  assert.ok(words(g.run(`plSays("hou",G.con[0])`)) <= 20, "letter explainer"); g.run(`for(const i of [0,1])mkDeal({k:"pledge",by:"me",mid:0,cid:G.con[i].id,iss:"hou",t:"x",due:G.n.q+6});closeDeal(G.dl[G.dl.length-1],false,"x")`);
  assert.ok(words(g.run(`plSays("hou",G.con[0])`)) <= 55, "letter explainer with an open and a broken pledge");
});
test("election night does not retell each primary's withdrawals", () => {
  const s = src("career.js"); assert.ok(!s.includes("withdrew`:\"\")}"), "withdrawals are not in the summary");
  assert.ok(s.includes("Both nominees won"), "equal primaries are summarized once");
});
