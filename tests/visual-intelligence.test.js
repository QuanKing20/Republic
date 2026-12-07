// Visual intelligence pass, 2026-12-07 (base a3e304c). Each test pins one defect the deterministic audit measured
// (tools/qa/visual-audit.js, Claude 2's measurements) and the fix for it, so a later edit cannot quietly undo it.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, "src", f), "utf8");
const ui3 = read("ui3.css"), style = read("style.css"), uijs = read("ui.js"), artts = read("art.js"), hqts = read("hq.js"), govts = read("govui.js"), energyts = read("energyui.js");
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

// ------------------------------------------------------------------------------------------------ second pass, Dec 7:
// the ten workspaces the 44-view audit did not cover (tools/qa/probe-visual-sweep.js) plus the 105 SVG review items
// (tools/qa/probe-svg-labels.js). Each assertion is a measured defect, not a preference.

test("map labels pick the ink the fill under them can carry", () => {
  // Measured: white state abbreviations on the pale-red election fill read 1.88-2.2:1 (OK, NM, AR, TN; 4 classes).
  const g = office();
  assert.equal(g.run('mapInk("#f2eee1")'), " dk", "a cream fill takes near-black ink");
  assert.equal(g.run('mapInk("#141e29")'), "", "a dark fill keeps light ink");
  assert.equal(g.run('mapInk("hsl(10 30% 47%)")'), "", "a mid red keeps light ink (4.6:1)");
  assert.match(ui3, /\.atlas-map \.sl\.dk\{fill:#000;stroke:#f2eee1\}/, "the dark ink and its cream halo");
  const map = g.run('usMap({fill:function(){return "#f2eee1"}})');
  assert.ok(map.includes('class="sl dk"'), "the label markup carries the chosen ink");
  assert.match(ui3, /\.atlas-map \.sl\{font:600 12\.5px[^}]*paint-order:stroke;stroke:#192934;stroke-width:2\.4/,
    "the contrasting outline stays on every label");
});

test("a map in a narrow card does not paint its labels at 5 px", () => {
  // Measured in the Electoral College card: the 975-unit viewBox scaled to 410 px, so a 12.5-unit label painted 5.4 px.
  assert.match(ui3, /\.atlas-map\.sm-map \.sl\{font-size:19px;stroke-width:3\.2\}/, "small cards get a 19-unit label (~8 px)");
  const small = hqts.match(/usMap\(\{small:1,/g) || [];
  assert.ok(small.length >= 2, "both Electoral College maps declare themselves small, got " + small.length);
  const g = office(), map = g.run('usMap({small:1,fill:function(){return "#141e29"}})');
  assert.ok(map.includes("usmap atlas-map sm-map"), "the class reaches the SVG");
});

test("budget legend keys are swatches, not coloured text glyphs", () => {
  // Measured 2.75:1 and 3.37:1 for the "■" glyph painted in the series colour on the panel.
  assert.match(uijs, /class="seg-sw" style="background:\$\{c\(i\)\}"/, "the key is an element painted with the colour");
  assert.ok(!uijs.includes('">■</span>'), "no coloured square glyph is left as text");
  assert.match(ui3, /\.seg-sw\{[^}]*width:9px;height:9px[^}]*box-shadow:0 0 0 1px #0b121a99\}/, "and it keeps a dark edge for 3:1");
});

test("keyboard focus on the state atlas is measurable", () => {
  // Measured 2.28:1 for the old 1.8 px #f2e0b8 ring on Colorado's fill; WCAG 2.2 1.4.11 needs 3:1.
  assert.match(ui3, /\.shell \.view \.atlas-map \.st:focus[^{]*\{filter:none;stroke:#fff;stroke-width:5;paint-order:normal;outline:3px solid #fff;outline-offset:2px\}/,
    "focus draws an outline outside the shape and a stroke on top of the fill (paint-order:stroke hid it behind neighbours)");
  assert.match(ui3, /\.atlas-map \.st:focus,/, "and the unscoped rule is kept for maps outside the shell");
});

test("the energy chart's caption is not clipped by its own viewBox", () => {
  // Measured: "TWh a year" was cut by 3.2 px at the top of the chart.
  assert.ok(energyts.includes('<text x="${L}" y="13" class="ax">TWh a year</text>'), "the caption sits inside the box");
  assert.ok(!energyts.includes('y="9" class="ax">TWh a year'), "the old baseline is gone");
});

test("a bench card does not repeat the report masthead title", () => {
  // Measured: "U.S. Supreme Court" appeared twice within 211 px (masthead h2 and bench h3).
  assert.ok(!govts.includes('${esc(CTN(lv))}</h3>'), "the bench heading is no longer the masthead title");
  assert.match(govts, /\$\{lv==="F"\?"The justices":"The judges"\}<\/h3>/, "it names what the card actually lists");
});

test("the bar's shortened next-event line keeps a full accessible label", () => {
  // Measured: 21 clipped-text advisories at 720 px where the visible line is ellipsized and only data-t carried the full text.
  assert.match(uijs, /class="nx" data-t="\$\{esc\(nxtFull\)\}" title="\$\{esc\(nxtFull\)\}"/, "title carries the full wording for assistive use");
});

test("a selected tab is not told apart by colour alone below the desktop stylesheet", () => {
  // Measured: 4 state.colour-only advisories at 720 px on the News, People and Legislature tab sets.
  assert.match(ui3, /\.tabs button\.on\{font-weight:700;box-shadow:inset 0 -2px 0 currentColor\}/, "weight and an underline mark the current page");
});
