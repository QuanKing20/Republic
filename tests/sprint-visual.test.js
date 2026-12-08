// Desktop visual sprint (2026-12-07): each test pins one defect measured on the career scenarios
// (governor, House, President, a real defeat, settings/save overlays) with tools/qa/probe-visual-sprint.js.
const test = require("node:test"), assert = require("node:assert/strict"), { load } = require("./harness");
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, "src", f), "utf8");
const screens = read("screens.js"), ui3 = read("ui3.css"), menu = read("menu.js"), ui4 = read("ui4.css");

const boot = () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"up",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"})');
  g.run("G.intro=0;G.en=null;G.me.gr={sig:10000};G.cash=20");
  return g;
};

test("a campaign that has been counted is no longer shown as RUNNING", () => {
  // Measured on the result screen of a real loss: the office card still read RUNNING, in a 1.68:1 gold-on-gold tag.
  const g = boot();
  g.run("render=function(){};setRun('seat');campElection(G.camp.yr,[],0);render=function(){}");
  assert.ok(!g.run("G.camp&&!G.camp.dead"), "the counted campaign is closed");
  const card = g.run('candCard("seat",2028)');
  assert.doesNotMatch(card, />Running<|data-availability="running"/, "no live campaign, so no RUNNING status");
});

test("a live campaign is still shown as RUNNING", () => {
  // the control for the test above: the tag must not be removed for candidates who are in fact running
  const g = boot();
  g.run("setRun('seat')");
  assert.ok(g.run("!!(G.camp&&!G.camp.dead)"), "a campaign exists");
  assert.match(g.run('candCard("seat",G.camp.yr)'), /candidacy-status st-run">Running</);
  g.run("G.camp.k='gov'");
  assert.doesNotMatch(g.run('candCard("seat",G.camp.yr)'), />Running<|data-availability="running"/);
});

test("candidacy status colour is a class, with a dark ink on the selected gold card", () => {
  const candid = read("candidacy.js");
  assert.ok(!/candidacy-status" style="color:/.test(candid), "no inline colour that the selected card cannot override");
  assert.match(ui3, /\.cdc\.on \.candidacy-status\{color:#241d10\}/, "the selected gold card gets a dark status ink");
  for (const c of ["run", "off", "sig", "bar"]) assert.match(ui3, new RegExp(`\\.candidacy-status\\.st-${c}\\{color:#[0-9a-f]{6}\\}`));
});

test("the governor's order buttons name the order without clipped hidden text", () => {
  // Measured: two highs per executive Office, a 318-338 px hidden label read as cut-off text.
  assert.ok(!/<span class="sr-only">/.test(screens), "no visually hidden label inside the button");
  assert.match(screens, /aria-label="Sign: \$\{esc\(O\.nm\(null\)\)\}"/);
});

test("empty save slots keep their text readable instead of dimming the whole card", () => {
  // Measured: "Empty" at 3.67-3.79:1 because the card was painted at opacity .55.
  assert.match(menu, /class="slotc empty"/);
  assert.ok(!/style="opacity:\.55"/.test(menu));
  assert.match(ui3, /\.slotc\.empty \.m\{color:#a9b6c3\}/);
});

test("pointer targets on inline help and name links reach 24 px", () => {
  // Measured: 18 px help plates and 20-21 px dossier links.
  assert.match(ui3, /\.hp\{width:24px;height:24px;line-height:22px/);
  assert.match(ui3, /\.view button\.lnk\{padding:3px 0;line-height:1\.4\}/);
});

test("the settings pane says it scrolls and fits its rows at 1440x900", () => {
  // Measured: rows sliced at the panel edge, no scrollbar, 1237 px of content in an 826 px pane.
  assert.match(ui3, /\.mn \.pane\.menu-pane\{overflow-y:auto;scrollbar-width:thin;scrollbar-color:#8d7c5c #0f1720/);
  assert.match(ui3, /\.setr\{padding:9px 0\}/);
});

test("the scrolled-pane pass measures content below the first viewport", () => {
  // Measured before this pass existed: the desktop views judged only the first screenful, and collect() deliberately skips
  // text parked outside a scrollable box, so nothing under either fold was ever read. 120 views now cover 39 scroll positions.
  const audit = fs.readFileSync(path.join(root, "tools/qa/visual-audit.js"), "utf8");
  assert.match(audit, /\{ label: "panes", w: 1440, h: 900, panes: true \}/, "the desktop set walks the panes");
  assert.match(audit, /async function panePass/, "the pane pass exists");
  assert.match(audit, /const room = await page\.evaluate\(COL\.pageRoom\);/, "the whole document is walked, not only its panes");
  assert.match(audit, /for \(const frac of \[0, 0\.5, 1\]\)/, "each pane is read at three scroll positions");
  assert.match(audit, /const view = await auditView\(page, ctx, \{ scope: p\.sel, noTrial: true, noControls: true \}\)/, "pane content is measured scoped to the pane");
  assert.match(audit, /v === "panes" \? DESKTOP_VIEWS\.filter\(x => x\.panes\)/, "--views=panes runs only the scroll pass");
});

test("a misspelled scenario is an error, not an empty document that claims complete coverage", () => {
  const audit = fs.readFileSync(path.join(root, "tools/qa/visual-audit.js"), "utf8");
  assert.match(audit, /if \(only\.length && !list\.length\) \{ console\.error\(`no scenario matched/);
  assert.ok(/process\.exit\(2\)/.test(audit));
});

test("the pane walker survives being serialised into the page", () => {
  // Playwright sends the function's own source, so a call to a module-level helper arrives undefined and throws only on the
  // pages that have a scrollable pane (it threw on the settings overlay and nowhere else).
  const collect = fs.readFileSync(path.join(root, "tools/qa/visual/collect.js"), "utf8");
  const body = collect.slice(collect.indexOf("function panes("), collect.indexOf("/** Scroll one pane to"));
  assert.match(body, /const pth = e => \{/, "the selector builder is inlined in the page function");
  assert.ok(!/pathOf\(e\)/.test(body), "the page function does not call a module-level helper");
  assert.match(collect, /function paneTo\(\{ sel, frac \}\)/, "paneTo takes one argument object, as page.evaluate requires");
  assert.match(collect, /function pageRoom\(\)/);
});

test("secondary inks and party badges meet the 7:1 reading target", () => {
  // Measured at 100 views: 63 readings below the project's comfort target, worst 5.14:1. The badges were 24 of them
  // (white on #35629f / #a8403a, 6.07-6.18:1); the candidacy reason line read 5.19:1 on its card.
  for (const rule of [
    /\.pb\.pD\{background:#2f5891\}/, /\.pb\.pR\{background:#963630\}/,
    /\.view \.vr b\.nn\{color:#f29a91\}/, /\.view \.vr b\.y\{color:#86c39a\}/,
    /\.view \.career-timeline time,\.view \.vrtiles small\{color:#a9b7c8\}/,
    /\.title-kicker,\.pane-eyebrow\{color:#e3cb9d\}/,
    /\.xhero:after\{height:86px;background:linear-gradient\(transparent,rgba\(8,12,18,\.93\)\)\}/,
    /\.xhero \.ht \.m\{color:#e4dcc5\}/, /\.view\[data-screen="Draft"\] \.doc \.ch\{color:#efd7a6\}/,
  ]) assert.match(ui4, rule, "missing readability rule " + rule);
  // hierarchy is kept: the primary Office ink is unchanged
  assert.ok(!/office-desk \.it b\{color:#a9b7c8/.test(ui4), "the primary ink stays above the secondary ramp");
});

test("the neutral secondary-button plate no longer paints the candidacy cards", () => {
  // The card carries four ink levels; the clarity rule in ui3 painted every secondary button at #39434e, where the card's
  // muted inks measured 5.19-6.15:1. Scoping the rule away from .cdc restores the card's own #19242e plate.
  assert.match(ui3, /\.shell \.view button\.s:not\(:disabled\):not\(\.on\):not\(\.active\):not\(\.lnk\):not\(\.nv\):not\(\.cdc\)/);
  assert.match(ui3, /\.candidacy-grid \.cdc\{[^}]*background:#19242e/);
  assert.ok(!/\.candidacy-grid \.cdc\{background:#141d26\}/.test(ui4), "the card is not darkened to escape the plate");
});

test("the \"You\" name link reaches the 24 px target size", () => {
  // Measured 23.8 x 26 px on the governor's legislature: the height was already 24, the width was 0.2 short.
  assert.match(ui4, /\.shell \.view span\.pf button\.lnk\{padding:3px 2px;min-width:24px\}/);
});

test("the collector samples contrast only on lines fully inside the scroll pane, and still checks clipping of every intersecting line", () => {
  // One rule (the reconciled one, #148): a line partly under the pane edge is never a contrast sample (its background would be the
  // edge or border), but it stays in the clip check; genuine clipping by a non-scrollable fixed box is still reported. The browser
  // controls for this are `visual-audit.js --calibrate` (scrollChecks: visible line measured, edge does not clip, nested permanent
  // clip detected, lower text measured after scrolling).
  const collect = fs.readFileSync(path.join(root, "tools/qa/visual/collect.js"), "utf8");
  assert.match(collect, /inside: r\.top >= top && r\.bottom <= bottom/);
  assert.match(collect, /clipTexts\.push\(\{ el, sel, text \}\)/);
  assert.match(collect, /const on = intersecting\.filter\(r => r\.inside\)/);
  assert.match(collect, /for \(const t of clipTexts\)/);
  assert.ok(!/let parked = false;/.test(collect), "the older skip-everything-parked rule is gone, not kept beside the new one");
});
