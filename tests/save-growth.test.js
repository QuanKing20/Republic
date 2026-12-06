"use strict";
// The save a browser actually holds is the packed slot, not the plain JSON. Thirty years of world history must still fit
// comfortably inside the roughly 5 MB an origin is given, and must load again from that packed text.
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");

test("a thirty-year career's stored save fits the browser budget and loads again", () => {
  const g = newGame("OH", "D", 8); g.run("render=function(){}");
  for (let i = 0; i < 116; i++) g.run("tick(1)");
  g.run("try{sv(1,1)}catch(e){}");
  // the stored slot is packed; slotText() is what the Load button reads, and loadText() takes its output
  const r = g.run(`(()=>{const t=localStorage.getItem("rps1"),plain=saveText().length,q=G.n.q;
    const ok=loadText(slotText("1"));return{stored:t?t.length:0,plain,q,ok,back:G.n.q}})()`);
  assert.ok(r.q >= 116, "the career advanced");
  assert.ok(r.stored > 0, "the autosave wrote a slot");
  assert.ok(r.stored < r.plain, `the stored form is the packed one (${r.stored} < ${r.plain})`);
  assert.ok(r.stored < 2.5 * 1024 * 1024, `thirty years of history stays well inside the browser budget (${Math.round(r.stored / 1024)} KB)`);
  assert.equal(r.ok, true, "the packed save loads");
  assert.equal(r.back, r.q, "and restores the quarter it was made in");
});
