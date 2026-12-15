"use strict";
// GRAPHICS RECOVERY 01/05 — Elections reconstruction and refinement (isolated review candidates A/B/C).
// The default Elections banner drops the campaign-hq scene art; the three candidate compositions read the live
// state without mutating it; all controls remain the shipped handlers and the context map loads on demand.
// Browser, contrast, keyboard, above-fold, save and screenshot evidence lives in
// QA/screenshots/graphics-elections-refine (tools/qa/elections-refine-review.js).
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { load } = require("./harness");
const ROOT = path.join(__dirname, "..");
const SRC = () => fs.readFileSync(path.join(ROOT, "src", "elections.js"), "utf8");

function active() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Dana Whitfield",ix:-40,start:"citizen",pri:["edu","hlt"],se:"comp"})');
  g.run("render=function(){};G.plat=['edu','hlt'];G.me.gr={sig:10000};G.cash=60;setRun('seat')");
  assert.ok(g.run("!!(G.camp&&inRace(G.camp))"));
  g.run(SRC());
  return g;
}

test("default Elections banner is typographic and never uses campaign-hq scene art", () => {
  const g = active();
  const h = g.run("electionsBannerH()");
  assert.match(h, /class="scene elections-masthead"/);
  assert.match(h, /Elections ·/);
  assert.match(h, /Dana Whitfield/);
  assert.doesNotMatch(h, /campaign-hq|assets\/scenes|scene-paint/);
  const scenes = fs.readFileSync(path.join(ROOT, "src", "scenes.js"), "utf8");
  assert.match(scenes, /hq:"campaign-hq"/, "hq scene art stays available for election-night/moment use");
});

test("A, B and C render the real campaign state without scene art or state mutation", () => {
  const g = active();
  const before = g.run("saveText()");
  g.run("ST.el=1");
  const a = g.run("electionsView()");
  g.run("ST.el=2");
  const b = g.run("electionsView()");
  g.run("ST.el=3");
  const c = g.run("electionsView()");
  for (const [name, h, cls] of [["A", a, "el-v-a"], ["B", b, "el-v-b"], ["C", c, "el-v-c"]]) {
    assert.ok(h.includes(cls), name + " class missing");
    assert.match(h, new RegExp("Dana Whitfield"), name + " candidate missing");
    assert.match(h, /55\.\d%|polling/i, name + " polling missing");
    assert.match(h, /onclick="fund\(\)"/, name + " fund control missing");
    assert.match(h, /onclick="openPro\(/, name + " opponent drawer handler missing");
    assert.doesNotMatch(h, /campaign-hq|assets\/scenes|scene-paint/, name + " must not draw scene art");
    assert.match(h, /<h1>/, name + " needs a view heading");
  }
  assert.doesNotMatch(a, /el-v-b|el-v-c/);
  assert.doesNotMatch(b, /el-v-a|el-v-c/);
  assert.doesNotMatch(c, /el-v-a|el-v-b/);
  assert.notEqual(a, b);
  assert.notEqual(b, c);
  assert.equal(g.run("saveText()"), before, "rendering alternatives must not mutate the game state");
});

test("open candidacy state keeps real filing gates and office selection controls", () => {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Dana Whitfield",ix:-40,start:"citizen",pri:["edu","hlt"],se:"comp"})');
  g.run("render=function(){};G.plat=['edu','hlt'];G.cap=4");
  g.run(SRC());
  for (const n of [1, 2, 3]) {
    g.run("ST.el=" + n);
    const h = g.run("electionsView()");
    assert.match(h, /Candidacy &amp; filing/);
    assert.match(h, /onclick="cdSel\('ush'\)"/);
    assert.match(h, /onclick="balDrive\('seat'\)"/);
    assert.match(h, /<h1>[^<]*2028[^<]*<\/h1>/);
    assert.doesNotMatch(h, /campaign-hq|assets\/scenes|scene-paint/);
  }
  g.run("ST.el=0");
  assert.equal(g.run("electionsPreviewActive()"), false);
  const def = g.run("electionsView()");
  assert.doesNotMatch(def, /campaign-hq|assets\/scenes|scene-paint/);
});

test("refinement keeps compact headers, one name line and no second portrait", () => {
  const g = active();
  const office = g.run("elOfficeName(G.camp.k)");
  for (const [n, v] of [[1, "A"], [2, "B"], [3, "C"]]) {
    g.run("ST.el=" + n);
    const h = g.run("electionsView()");
    const head = h.match(/<header class="el-head[^>]*>[\s\S]*?<\/header>/)[0];
    assert.equal((head.match(/Dana Whitfield/g) || []).length, 1, v + " header repeats the candidate name");
    assert.equal((head.split(office).length - 1), 1, v + " header repeats the office");
    assert.doesNotMatch(head, /el-head-portrait|el-b-seal|class="pt"/, v + " header duplicates the top-bar portrait");
    assert.ok(h.includes(`<h1>${office}</h1>`), v + " compact office heading missing");
  }
});

test("polling, opponents and real action controls lead each presentation; the brief and map stay available", () => {
  const g = active();
  const srcCss = fs.readFileSync(path.join(ROOT, "src", "elections.css"), "utf8");
  assert.match(srcCss, /#c7b89c,#b7a789/, "B ballot paper is dimmed from the old pale cream");
  for (const n of [1, 2, 3]) {
    g.run("ST.el=" + n);
    const h = g.run("electionsView()");
    const poll = h.indexOf('id="polling"'), opp = h.indexOf('id="opponents"'), act = h.indexOf('id="campaign"'), fin = h.indexOf('id="finances"'), ctx = h.indexOf('id="context"');
    assert.ok(poll > 0 && opp > 0 && act > 0, "primary gameplay panels missing");
    if (n !== 2) assert.ok(poll < act && act < fin && poll < ctx && opp < ctx && act < ctx, "A/C source order must put primary panels before staff and context");
    assert.doesNotMatch(h, /el-kpi|el-b-register|el-act-card/, "repetitive KPI/register/action cards must stay removed");
    for (const handler of ["onclick=\"fund()\"", "adBuy('rec',0)", "adBuy('rec',2)", "adBuy('att',0)", "adBuy('att',2)", "fieldBuy(0)", "fieldBuy(2)", "appear('u')", "appear('s')", "appear('r')", "onclick=\"outreach()\"", "onclick=\"prepDebate()\"", "onclick=\"openPro(", "onclick=\"cdOpen()\"", "onclick=\"cdAsk('none')\"", "onclick=\"hqHire(", "onclick=\"askEnd(", "onclick=\"jumpCamp()\""]) {
      assert.ok(h.includes(handler), handler + " missing from design " + n);
    }
    assert.match(h, /<details class="el-fold el-brief-fold">[\s\S]*Suggested priorities/, "priorities brief fold missing");
    assert.match(h, /<details class="el-fold el-map-fold"[\s\S]*data-el-map=/, "lazy map fold missing");
    assert.doesNotMatch(h, /class="usmap|atlas-map/, "map SVG must not be built on every initial render");
    assert.match(h, /<button[^>]*onclick="adBuy\('rec',0\)"[^>]*>/, "record ad control missing");
  }
  assert.match(g.run("elMapFoldOpen.toString()"), /body\.innerHTML = elMapH\(v, G\.camp\)/, "opening the map must render the real map on demand");
});

test("on-demand map still builds the real state map with the existing data", () => {
  const g = active();
  const map = g.run("elMapH('A', G.camp)");
  assert.match(map, /class="usmap atlas-map/);
  assert.match(map, /Where the votes are/);
  assert.ok(g.run("MAPD && Object.keys(MAPD).length") > 40, "existing state map data must stay intact");
  assert.equal(g.run("elMapFoldOpen({open:false,querySelector:()=>{throw new Error('must not load while closed')}},'A')"), undefined);
});
