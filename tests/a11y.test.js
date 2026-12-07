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
test("dialogs take focus when they open and give it back when they close", () => {
  const src = fs.readFileSync(__dirname + "/../src/menu.js", "utf8");
  assert.match(src, /function dwFocus\(s\)/); assert.match(src, /dwFocus\(s\)\}/, "called at the end of restore");
});

test("a data table wider than its card scrolls inside the card on a phone (enlarged text, 420px: Energy > Power plants was 490px in a 420px window)", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8"), m = /@media \(max-width:640px\)\{\.c>table\.tb\{([^}]*)\}\}/.exec(css);
  assert.ok(m, "the narrow-screen rule for card tables exists");
  assert.match(m[1], /display:block/); assert.match(m[1], /overflow-x:auto/); assert.match(m[1], /max-width:100%/);
});

test("phone-sized controls and labels meet the audit's minimums (menu labels 11px, sliders 32px tall at 500px and below)", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8");
  assert.match(css, /\.menu-section-title small\{font:600 11px/); assert.match(css, /title-chapters\{font-size:11px;gap:7px\}/);
  assert.match(css, /@media\(max-width:500px\)\{input\[type=range\]\{height:32px\}\}/);
});

test("Campaign strategy rows wrap instead of clipping their action buttons at enlarged text (Elections, text 140%, interface 125%)", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8");
  assert.match(css, /\.career-task\{flex-wrap:wrap\}/); assert.match(css, /\.career-task button\{[^}]*max-width:100%[^}]*overflow-wrap:anywhere/);
  assert.doesNotMatch(css, /\.career-task button\{[^}]*flex-shrink:0/, "a non-shrinking button is what overflowed the card");
});
test("the Office first-day briefing is readable on the dark document (4.5:1)", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8");
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
  const bg = "#0d121a"; // computed background of .view[data-screen="Office"] .doc, measured in the browser
  for (const sel of ['.step.done span', '.step small.m', '.fdd']) {
    const m = css.match(new RegExp('\\.view\\[data-screen="Office"\\] \\.doc ' + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '\\{(?:[^}]*;)?color:(#[0-9a-f]{6})'));
    assert.ok(m, sel + " has an Office-specific ink"); assert.ok(ratio(m[1], bg) >= 4.5, sel + " " + m[1] + " is " + ratio(m[1], bg).toFixed(2) + ":1");
  }
});
test("the banner folio sits on a dark scrim so it reads over any scene", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8");
  const m = css.match(/\.shell \.editorial-hero \.hero-folio\{background:rgba\(([\d, .]+)\)/);
  assert.ok(m, "folio has a scrim");
  const [r, g, b, a] = m[1].split(",").map(Number); assert.ok(a >= .7 && r < 30 && g < 30 && b < 40, "scrim is dark and mostly opaque: " + m[1]);
});
test("pill rows wrap on a narrow screen instead of widening the page", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8");
  assert.match(css, /(^|\n)\.subnav\{flex-wrap:wrap\}/);
});
test("the report-hero issue block (Economy, Energy, Courts, History) has the same dark scrim", () => {
  const css = fs.readFileSync(__dirname + "/../src/ui3.css", "utf8");
  assert.match(css, /\.report-hero \.report-issue\{background:rgba\(8,12,19,\.78\)/);
});
