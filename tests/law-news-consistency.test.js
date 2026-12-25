"use strict";
// The figures the player is told at six quarters (digest, "How is it working?" news, career page) are the review's own numbers, the same ones the Laws panel shows.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const L = previewLoader();
const TICK = `tick();try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}`;
// The six-quarter reading is checked on the first of a few seeds where the raw before-and-after poverty change really differs from the review (the scenario guard, unchanged at 0.5).
function play(sd) {
  const g = L();
  g.run(`newGame({st:"OH",pt:"D",sd:${sd},nm:"D",start:"office",age:40,se:"safe"});G.intro=0;MN.on=0;render=function(){}`);
  for (let i = 0; i < 6; i++) g.run(TICK);
  g.run(`(()=>{const s=G.S[G.home],r=parse("Raise the income tax by 1 point.",s,false),c=pch(),b=mkB("Test Act",r.P,{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);b.fin=JSON.parse(JSON.stringify(r.P));b.st="exec";b.ver[c]=b.fin;lawOf(b)})()`);
  for (let q = 0; q < 6; q++) g.run(TICK);
  const r = JSON.parse(g.run(`JSON.stringify((()=>{const s=G.snap[0],e=s.lg[6],raw={dp:h0().pov-s.pov};return {res:s.res,e:{du:e.du,dp:e.dp,dh:e.dh},bd:e.bd,rawdp:+raw.dp.toFixed(2),done:!!s.done,dig:(G.dig||[]).map(d=>typeof d=="string"?d:(d.t||d.x||JSON.stringify(d))).filter(t=>/6 quarters on/.test(t))}})())`));
  return r;
}
function scenario() { for (const sd of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) { const r = play(sd); if (r.done && Math.abs(r.rawdp - r.e.dp) > .5) return { ...r, sd }; } return null; }
test("OH, income tax +1 enacted after 6 quarters: the six-quarter record equals the review and the digest quotes it", () => {
  const r = scenario();
  assert.ok(r, "scenario: the raw before-and-after poverty change differs from the review by more than 0.5 in one of fourteen seeds");
  assert.deepEqual(r.res, r.e, "the record the career page quotes is the review's figure");
  assert.equal(r.dig.length, 1);
  const q = r.bd && Math.abs(r.e.dp) < .5 * r.bd.p;
  assert.ok(q ? /poverty within the normal swing/.test(r.dig[0]) : r.dig[0].includes(`poverty ${r.e.dp > 0 ? "+" : r.e.dp < 0 ? "−" : ""}${Math.abs(r.e.dp)}`) || /poverty [^,]*points against other states/.test(r.dig[0]), r.dig[0]);
});
