"use strict";
// Chamber 11: dependency-free checks for the shared shell hardening. They always run (no browser needed); the
// geometry, hit-testing and zoom checks live in tests/shell-1216.test.js and need Playwright.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { load } = require("./harness");
const src = f => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8").replace(/\r\n/g, "\n");

const governor = (extra = "") => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[];G.cap=4;G.off=1;syncSeat();setExec('gov',G.me);G.me.held=1;G.ex.nom=[]");
  g.run("G.sx.st=(G.sx.st||[]).filter(s=>s.sc!==G.home)");
  if (extra) g.run(extra);
  return g;
};
// Direct-child `<section class="c office-desk` openings of an HTML string, counting only the top nesting level.
const topSections = h => { let depth = 0, n = 0; for (const m of h.matchAll(/<(\/?)(section|div)\b([^>]*)>/g)) { if (m[1]) { depth--; continue } if (depth === 0 && /\boffice-desk\b/.test(m[3])) n++; depth++ } return n };

test("the desk sections are rendered inside one wrapper, so a two-column layout places them once", () => {
  // a bill awaiting the governor's signature puts the decisions list beneath the optional orders: two desk sections
  const g = governor("const b=mkB('Road Safety Act',[{t:'sp',k:'inf',d:44,o:1}],G.me,h0(),G.bid++);fileBill(b,'SH',false);b.st='exec';b.lvl='S'");
  const raw = g.run("officeDeskH(officeWork())"), wrapped = g.run("officeDeskColH(officeWork())");
  assert.ok(topSections(raw) >= 2, "the fixture must produce at least two desk sections (orders and files to read), the case that overlapped");
  assert.equal(topSections(wrapped), 0, "no desk section is a direct child of the grid any more");
  assert.match(wrapped, /^<div class="office-deskcol">/); assert.match(wrapped, /<\/section><\/div>$/);
  assert.equal((wrapped.match(/office-deskcol/g) || []).length, 1, "exactly one wrapper");
});

test("the Office view uses the wrapper for officeholders and for citizens", () => {
  const s = src("screens.js");
  assert.equal((s.match(/\$\{officeDeskColH\(W\)\}/g) || []).length, 2, "vOf and vCit");
  assert.doesNotMatch(s.replace(/function officeDeskColH\(W\)\{[^\n]*\n/, ""), /\$\{officeDeskH\(W\)\}/, "no view calls the unwrapped desk directly");
});

test("the stylesheet pins the wrapper, never an individual desk section, to the shared grid area", () => {
  const css = src("ui3.css"); assert.match(css, /\.office-deskcol\{grid-column:1;grid-row:1 \/ span 6\}/);
  assert.doesNotMatch(css, /\.office-desk\{grid-column:1;grid-row:1 \/ span 6\}/, "pinning every desk section to one area stacks them");
  assert.match(css, /\.office-main > :not\(\.office-deskcol\)\{grid-column:2\}/);
});

test("optional orders are not counted as waiting decisions, so the chip, the badge and the desk agree", () => {
  const g = governor();
  assert.equal(g.run("officeWork().total"), 0, "nothing awaits an answer in this fixture");
  const h = g.run("officeExecDeskH()");
  assert.match(h, /What only you can sign/); assert.doesNotMatch(h, /decisions waiting/, "the badge must not claim waiting decisions");
  assert.match(h, /class="office-count office-avail"[^>]*aria-label="\d+ orders available to sign; none is required"/, "the count (read by the art preview gate) is labelled as optional");
});

test("shell chrome: the zoom gate, the pin button and the accent overrides exist", () => {
  const css = src("lg-paper.css"), ui = src("ui.js");
  assert.match(css, /@media \(min-width: 620px\) \{\n\/\* Shared interface shell/, "the shells apply down to 200 percent zoom on a 1280 px window");
  assert.doesNotMatch(css, /@media \(min-width: 760px\) \{\n\/\* Shared interface shell/);
  assert.match(css, /body\[data-shell="b"\] \.shell \.rail \.nv\.on \{ background: var\(--sh-acc\)/);
  assert.match(css, /body\[data-shell\] #bar\.cmd > button\.big:not\(:disabled\) \{ background: var\(--sh-acc\)/);
  assert.match(ui, /function shellPinH\(\)\{if\(\+ST\.shell!==2\)return""/, "only Dispatch has the pin");
  assert.match(ui, /aria-pressed=/); assert.match(ui, /ic\("mail",16\)\}<b>\$\{ni\}<\/b>/, "the chip carries an icon and the real count");
});
