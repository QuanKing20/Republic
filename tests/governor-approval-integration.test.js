"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { newGame } = require("./harness.js");
// Narrow reproduction of #112 f96da5f1; retain the existing M14 pooled calibration threshold.
function approval(u,h,d=0){const g=newGame("OH","D",5);g.run(`G.n.u=${u};G.n.h=${h};G.n.mood=0;for(const s of Object.values(G.S)){s.u=${u};s.h=${h};s.mood=0}G.S.TX.u+=${d};for(const id of Object.values(G.sx.gv)){const m=who(id);if(m){m.ap=50;m.gq=9999}}govTick()`);return g.run("(()=>{const a=Object.values(G.sx.gv).map(id=>who(id).ap);return {mean:a.reduce((x,y)=>x+y,0)/a.length,tx:who(G.sx.gv.TX).ap}})()");}
test("national economic level alone does not inflate all governor approvals",()=>{const lo=approval(3,3.5),hi=approval(8,7);assert.ok(Math.abs(lo.mean-50)<1.5&&Math.abs(hi.mean-50)<1.5,JSON.stringify({lo,hi}));assert.equal(lo.mean,hi.mean);});
test("governors are rewarded for outperforming the national economy",()=>{const worse=approval(5,5,3),better=approval(5,5,-3);assert.ok(better.tx-worse.tx>2.5,JSON.stringify({worse,better}));});
