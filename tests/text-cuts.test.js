// The longest texts a player meets every quarter stay short; the facts they dropped live one click away.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const src = f => fs.readFileSync(path.join(__dirname, "..", "desktop-preview/src", f), "utf8");
const words = s => s.replace(/<[^>]+>/g, " ").trim().split(/\s+/).length;
const between = (f, a, b) => { const s = src(f), i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf(b, i + a.length)); };
test("a colleague's request names one provision, not the whole bill", () => {
  const t = between("office.js", "is sponsoring “${b.t}”", "Your own instinct");
  assert.ok(!t.includes(".join(\"; \")"), "the provisions are not all listed in the inbox item");
  assert.ok(t.includes("more provision"), "the rest is counted, not dropped silently");
});
test("explainers that repeat a screen are short", () => {
  assert.ok(words(between("stories.js", "Calling works", "\",dl:3")) <= 36, "constituent case explainer");
  assert.ok(words(between("drafting.js", "Taxes, credits, housing", "</p>")) <= 36, "drafting help");
  assert.ok(words(between("ui.js", "Not a law you passed", "</p>")) <= 28, "rules-in-force note");
  assert.ok(words(between("office.js", "Constituents remember whether you answered", "\",dl:3")) <= 20, "letter explainer");
});
test("election night does not retell each primary's withdrawals", () => {
  const s = src("career.js"); assert.ok(!s.includes("withdrew`:\"\")}"), "withdrawals are not in the summary");
  assert.ok(s.includes("Both nominees won"), "equal primaries are summarized once");
});
