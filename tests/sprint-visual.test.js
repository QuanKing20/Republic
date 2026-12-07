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
  assert.ok(!/candidacy-status st-run/.test(card), "no live campaign, so no RUNNING status");
});

test("a live campaign is still shown as RUNNING", () => {
  // the control for the test above: the tag must not be removed for candidates who are in fact running
  const g = boot();
  g.run("setRun('seat')");
  assert.ok(g.run("!!(G.camp&&!G.camp.dead)"), "a campaign exists");
  assert.match(g.run('candCard("seat",G.camp.yr)'), /candidacy-status st-run/);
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

test("the collector does not measure text parked outside a scroll pane", () => {
  // A single rule, tested at the collector: text not fully inside a scrollable ancestor is neither clipped text nor a
  // contrast sample; genuine clipping by a non-scrollable fixed box is still reported.
  const collect = fs.readFileSync(path.join(root, "tools/qa/visual/collect.js"), "utf8");
  assert.match(collect, /let parked = false;/);
  assert.match(collect, /if \(!\/\(auto\|scroll\)\/\.test\(as\.overflowY\) \|\| a\.scrollHeight <= a\.clientHeight \+ 1\) continue;/);
  assert.match(collect, /if \(er\.top < ar\.top \+ 1 \|\| er\.bottom > ar\.bottom - 1\) \{ parked = true; break; \}/);
  assert.match(collect, /if \(parked\) continue;/);
});
