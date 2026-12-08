"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
test("native UTF-8 pack path is byte-identical to the legacy encoder",()=>{const g=newGame();const samples=[JSON.stringify({a:"José — 東京 😀".repeat(4000),b:"\\ud800"}),g.run("saveText()"),JSON.stringify({a:"界".repeat(20000)})];for(const s of samples){delete g.ctx.TextEncoder;const ref=g.run("packText")(s);g.ctx.TextEncoder=TextEncoder;const actual=g.run("packText")(s);assert.equal(actual,ref);assert.equal(g.run("unpackText")(actual),s)}});
