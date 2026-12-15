"use strict";
// GRAPHICS RECOVERY 01 — Elections reconstruction (isolated review candidates A/B/C).
// The default Elections banner drops the campaign-hq scene art; the three candidate compositions read the live
// state without mutating it; all controls remain the shipped handlers. Browser, contrast, keyboard, save and
// screenshot evidence lives in QA/screenshots/graphics-elections-reset (tools/qa/elections-review.js).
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
