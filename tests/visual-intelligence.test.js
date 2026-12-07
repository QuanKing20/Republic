// Visual intelligence pass, 2026-12-07 (base a3e304c). Each test pins one defect the deterministic audit measured
// (tools/qa/visual-audit.js, Claude 2's measurements) and the fix for it, so a later edit cannot quietly undo it.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, "src", f), "utf8");
const ui3 = read("ui3.css"), style = read("style.css"), uijs = read("ui.js");
const block = (src, sel) => (src.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}")) || [])[1] || "";

const office = () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"})');
  g.run("G.intro=0;G.inbox=[];G.cap=4");
  return g;
};

test("the dossier figure's line box holds its own glyphs, so the meter does not meet the number", () => {
  // Measured: the 22 px value at line-height 1.05 painted 30 px of glyph box into a 3 px gap, so the gold
  // meter track began under the ink (\"4 / 4\" and \"48%\" read 1.55-1.92:1 against their own meter).
  const v = block(ui3, ".dossier-value");
  const m = v.match(/22px\/([\d.]+)/);
  assert.ok(m, "the figure declares its size and leading together");
  assert.ok(+m[1] >= 1.3, `the leading must contain the glyph box, got ${m[1]}`);
  const g = office(), h = g.run("dossierRibbonH(48)");
  assert.ok(h.indexOf("dossier-value") < h.indexOf("dossier-meter"), "the meter follows the value");
  assert.ok(h.indexOf("dossier-value") < h.indexOf("dossier-slot-track"), "the slot track follows the value");
});

test("the guide glyph carries its own plate instead of pale ink over whatever card it sits in", () => {
  // Measured 1.07-4.38:1 (office cards, a blue-grey surface) with a 16 px circle whose 10 px line box reached
  // the transparent corners, so the plate has to cover the whole glyph box.
  const hp = block(ui3, ".hp");
  assert.match(hp, /background:#18212c/, "the glyph needs an opaque plate");
  assert.match(hp, /width:18px/, "the plate has to be larger than the line box it judges");
  assert.match(hp, /height:18px/, "the plate has to be larger than the line box it judges");
  assert.match(hp, /line-height:1[0-9]px/, "the glyph is centred in its own plate");
  for (const sel of [".paper .hp,.dossier .hp", ".paper .hp,.doc .hp,.dossier .hp,.memo .hp,.front .hp"]) {
    const b = block(ui3, sel);
    if (b) assert.match(b, /background:#f1e9d7/, "paper surfaces keep a light plate with dark ink: " + sel);
  }
});

test("the rail count badge is a pill that contains its ink", () => {
  // Measured 1.07:1: the 11 px digit painted 15 px of line box over a 13 px pill, so its ends sat on the rail.
  const nb = block(style, ".nv .nb");
  assert.match(nb, /inline-flex/, "the badge lays its ink out itself");
  assert.match(nb, /height:18px/, "the pill is taller than the glyph box it holds");
  assert.match(nb, /line-height:1/, "the ink is centred, not stretched past the pill");
});

test("the painted banner keeps the caption column readable at every window width", () => {
  // Measured 3.21-3.49:1 for the Elections caption at 200 % zoom, where the old scrim had fallen to 64 %.
  const cap = block(ui3, ".shell .editorial-hero:has(>.scene-paint.is-ready) .cap");
  assert.match(cap, /#101a26d9 48%/, "the scrim must still be ~85 % dark under the text column");
  const at = cap.indexOf("#101a26a8");
  assert.ok(at > 0, "and step down only after it");
});

test("the compact dossier name is not clipped by its own ellipsis", () => {
  // Measured 3.6 px cut on a 16 px name at 200 % zoom: nowrap + overflow:hidden with 1.15 leading.
  assert.match(ui3, /\.top \.who h2\{font-size:16px;line-height:1\.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\}/,
    "the compact name keeps its ellipsis but gives the glyphs their leading");
});

test("the bar's next event drops the repeated year and keeps the full wording on the tooltip", () => {
  // \"Next: General election, November 2028 · Q4 2028\" was ellipsized under the primary key at 200 % zoom.
  assert.match(uijs, /nxt\?String\(nxt\.t\)\.split\(","\)\[0\]:null/, "the quarter already carries the year");
  assert.match(uijs, /data-t="\$\{esc\(nxtFull\)\}"/, "nothing is lost: the full wording is the tooltip");
  assert.ok(uijs.includes("Next: ${esc(nxtT)} · ${esc(nxt.lab)}"), "the visible label keeps its phase and quarter");
});
