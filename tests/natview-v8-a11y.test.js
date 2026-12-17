"use strict";
// CHAMBER 18: V8 accessibility regression for the transferred CH19 national metric rows (WCAG 2.5.3 label in name).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");

test("CH19 national metric buttons include their visible label, value and rank in the accessible name", () => {
  const g = newGame("OH", "D", 21);
  g.run("render=function(){};");
  g.run("ST.nat=1");
  const html = g.run("nvNation()");
  const rows = [...html.matchAll(/<button class="nv-mrow[^"]*"[^>]*aria-label="([^"]*)"[^>]*>(.*?)<\/button>/g)];
  assert.ok(rows.length >= 5, "metric rows rendered: " + rows.length);
  for (const [, aria, inner] of rows) {
    const visible = inner.replace(/<span class="nv-track"[\s\S]*?<\/span>/, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const name = aria.replace(/\s+/g, " ").trim();
    assert.ok(visible.length > 0, "visible text present: " + inner);
    assert.ok(name.startsWith(visible), "accessible name must start with visible text '" + visible + "': " + name);
    assert.match(name, /Show on the map/, "action context preserved");
  }
});

test("CH19 equal-area tile buttons include their visible state abbreviation and value in the accessible name", () => {
  const g = newGame("OH", "D", 21);
  g.run("render=function(){};");
  g.run("ST.nat=2");
  const html = g.run("nvNation()");
  const tiles = [...html.matchAll(/<g class="nv-tile[^"]*"[^>]*aria-label="([^"]+)"[^>]*>(.*?)<title>/g)];
  assert.equal(tiles.length, 50, "one tile per state");
  for (const [, aria, inner] of tiles) {
    const visible = inner.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const name = aria.replace(/\s+/g, " ").trim();
    assert.ok(visible.length > 0, "visible tile text present");
    assert.ok(name.startsWith(visible), "tile accessible name must start with visible text '" + visible + "': " + name);
    assert.match(name, /·/, "state name context preserved after the visible text");
  }
});
