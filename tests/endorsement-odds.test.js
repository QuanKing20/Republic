"use strict";
// Natural browser careers asked for 45 endorsements in a row in Georgia and were refused every time: each refusal costs a campaign slot and leaves a slight in the
// person's memory, and the Ask buttons said nothing about the odds. The Elections tab now shows the same rule askEnd applies.
const test = require("node:test"), assert = require("node:assert"), { newGame } = require("./harness.js");
const fs = require("node:fs");

test("endYes is the rule askEnd uses: friendly people agree, strangers of another outlook do not", () => {
  const g = newGame("OH", "D", 8); g.run("render=function(){}");
  const r = g.run(`(()=>{const me=G.me,mk=(rel,p,ideo,fd)=>({rel,p,ideo,fd:fd==null?1:fd});
   return{friend:endYes(mk(20,"R",90)),sameParty:endYes(mk(5,me.p,me.ideo)),sameFar:endYes(mk(5,me.p,me.ideo+80)),stranger:endYes(mk(0,me.p,me.ideo)),other:endYes(mk(5,me.p=="D"?"R":"D",me.ideo)),noFd:endYes(mk(5,me.p,me.ideo,0))}})()`);
  assert.equal(r.friend, true); assert.equal(r.sameParty, true); assert.equal(r.sameFar, false); assert.equal(r.stranger, false); assert.equal(r.other, false); assert.equal(r.noFd, false);
});

test("askEnd and the Elections row both go through endYes", () => {
  const c = fs.readFileSync(__dirname + "/../src/career.js", "utf8"), h = fs.readFileSync(__dirname + "/../src/hq.js", "utf8");
  assert.match(c, /const yes=endYes\(m\);if\(yes\)/); assert.doesNotMatch(c, /const yes=m\.rel>=15\|\|/);
  assert.match(h, /endYes\(m\)\?"would say yes":"unlikely to say yes yet"/);
});
