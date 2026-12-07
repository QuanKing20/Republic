"use strict";
// The Office casework line must read as one clean sentence for every mix of helped, waiting and disappointed residents
// ("1 resident helped  . Most letters concern housing." was found by tools/soak.js lint on seeds OH/D/700, TX/R/707, CA/D/714).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
let ISS = "", LAB = "";
const line = (g, moods) => {
  g.run(`G.off=0;G.inbox=${JSON.stringify(moods.map((m, i) => ({ k: "con", cid: 900 + i, st: "open" })))};G.con=${JSON.stringify(moods.map((m, i) => ({ id: 900 + i, mood: m, iss: ISS })))}`);
  const html = g.run("officeCaseH()"), text = html.replace(/<[^>]+>/g, " ").replace(/&middot;/g, "·");
  return (/<p class="m">([^<]*)<\/p>/.exec(html) || [])[1];
};
const g = newGame("OH", "D", 700); g.run("render=function(){}");
ISS = g.run("Object.keys(CATS)[0]"); LAB = g.run("CATS[Object.keys(CATS)[0]]");
for (const [name, moods, want] of [
  ["only helped", [1, 2], "2 residents helped. Most letters concern housing."],
  ["one helped", [1], "1 resident helped. Most letters concern housing."],
  ["only waiting", [0, 0, 0], "No case taken up yet · 3 still waiting. Most letters concern housing."],
  ["only disappointed", [-1], "No case taken up yet · 1 disappointed. Most letters concern housing."],
  ["a mix", [2, 0, -2], "1 resident helped · 1 still waiting · 1 disappointed. Most letters concern housing."],
]) test(`casework line: ${name}`, () => {
  const t = line(g, moods);
  assert.ok(t, "casework paragraph rendered");
  assert.equal(t.replace(/\s+/g, " ").trim(), want.replace("housing", LAB));
  assert.ok(!/\s{2,}| [.,;:]/.test(t), "no double spaces and no space before punctuation: " + JSON.stringify(t));
});
