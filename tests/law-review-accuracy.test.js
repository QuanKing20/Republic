"use strict";
// The "Your laws in practice" review is checked against a counterfactual copy of the same state stepped beside it with the same national inputs
// (the true effect of the law). It must not extrapolate the state's own pre-law drift on top of its comparison with other states, and a result smaller
// than the normal swing between states is shown as such instead of as a number.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const L = previewLoader();
const TICK = `tick();try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}`;
const LAW = { "tax+1": "Raise the income tax by 1 point.", "mw+2": "Raise the minimum wage by $2." };
function trial(st, pt, sd, warm, law, k) {
  const g0 = L();
  g0.run(`newGame({st:"${st}",pt:"${pt}",sd:${sd},nm:"D",start:"office",age:40,se:"safe"});G.intro=0;MN.on=0;render=function(){}`);
  for (let i = 0; i < warm; i++) g0.run(TICK);
  const save = g0.run("saveText()");
  const g = L(); g.run("render=function(){}"); g.run(`loadText(${JSON.stringify(save)})`);
  g.run(`(()=>{const o=stepS;window.__ctl=JSON.parse(JSON.stringify(G.S[G.home]));stepS=function(s,n){const r=o.apply(this,arguments);if(s===G.S[G.home]&&window.__ctl)o(window.__ctl,n);return r}})()`);
  g.run(`(()=>{const s=G.S[G.home],r=parse(${JSON.stringify(LAW[law])},s,false),c=pch(),b=mkB("Test Act",r.P,{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);b.fin=JSON.parse(JSON.stringify(r.P));b.st="exec";b.ver[c]=b.fin;lawOf(b)})()`);
  for (let q = 1; q <= k; q++) g.run(TICK);
  return JSON.parse(g.run(`JSON.stringify((()=>{const s=G.S[G.home],e=G.snap[0].lg[${k}];return {truth:s.u-window.__ctl.u,du:e.du,raw:e.raw.u}})())`));
}
for (const [st, pt, sd, warm, law, k] of [["FL", "R", 41, 16, "tax+1", 12], ["TX", "R", 7, 6, "tax+1", 12], ["FL", "R", 7, 6, "mw+2", 6]]) {
  test(`${st} seed ${sd}, law enacted after ${warm} quarters (${law}), review at ${k} quarters: direction and size match the counterfactual`, () => {
    const r = trial(st, pt, sd, warm, law, k);
    assert.ok(Math.abs(r.truth) > .35, "scenario: the law really moves unemployment (" + r.truth.toFixed(2) + ")");
    assert.equal(Math.sign(r.du), Math.sign(r.truth), `review ${r.du} against true effect ${r.truth.toFixed(2)}`);
    assert.ok(Math.abs(r.du - r.truth) < .4, `review ${r.du} against true effect ${r.truth.toFixed(2)}`);
    assert.equal(r.du, r.raw, "no pre-law trend is added on top of the comparison with other states");
  });
}
test("a measure smaller than half the normal swing between states is shown as within the normal swing, a larger one as a number", () => {
  const g = L(); g.run("render=function(){}");
  g.run('newGame({st:"OH",pt:"D",sd:41,nm:"D",start:"office",age:40,se:"safe"});G.intro=0;MN.on=0');
  const html = JSON.parse(g.run(`JSON.stringify((()=>{const mk=(du,dp)=>({id:9001,t:"Probe Act",q:G.n.q,scope:"S",state:G.home,lg:{2:{q:2,du,dp,dh:0.01,raw:{u:du,p:dp,h:0},bd:{u:.5,p:.5,h:.2},ev:{n:2,why:[]}}}});
    return policyOutcomeH(mk(.1,.9)).replace(/<[^>]+>/g," ")})())`));
  assert.match(html, /Unemployment\s+within normal swing/);
  assert.match(html, /Poverty\s+\+?0\.9 pts|Poverty\s+\+0\.9/);
  assert.match(html, /Housing cost \/ income\s+within normal swing/);
});
