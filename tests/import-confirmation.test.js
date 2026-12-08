"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { load, newGame } = require("./harness");

test("failed import closes stale confirmation, retains career and exposes error", () => {
  const game = newGame();
  const before = game.run("saveText()");
  game.run('MN.on=1;MN.v="ask";MN.ask="imp";MN.txt="invalid JSON";MN.fname="bad.json";impDo()');

  assert.equal(game.run("saveText()"), before);
  assert.equal(game.run("MN.v"), "load");
  assert.equal(game.run("MN.ask"), null);
  assert.equal(game.run("MN.txt"), null);
  assert.match(game.el("app").innerHTML, /could not be read/);
  assert.doesNotMatch(game.el("app").innerHTML, /Replace your current career/);
});

test("failed import from empty menu permits retry", () => {
  const game = load();
  game.run('MN.on=1;MN.v="load";MN.txt="invalid JSON";MN.fname="bad.json";impDo()');

  assert.equal(game.run("MN.v"), "load");
  assert.equal(game.run("MN.ask"), null);
  assert.match(game.el("app").innerHTML, /could not be read/);
  assert.match(game.el("app").innerHTML, /<input id="imp" type="file"/);
});

test("import failure survives a subsequent menu render and clears when navigating", () => {
  const game = newGame();
  game.run('MN.on=1;MN.v="ask";MN.ask="imp";MN.txt="invalid JSON";impDo();render()');
  assert.match(game.el("app").innerHTML, /could not be read/);

  game.run('mnGo("main");mnGo("load")');
  assert.doesNotMatch(game.el("app").innerHTML, /could not be read/);
});
