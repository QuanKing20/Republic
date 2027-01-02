"use strict";
// The "Your laws in practice" review is checked against a counterfactual copy of the same state stepped beside it with the same national inputs
// (the true effect of the law). It must not extrapolate the state's own pre-law drift on top of its comparison with other states, and a result smaller
// than the normal swing between states is shown as such instead of as a number.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const L = previewLoader();
const TICK = `tick();try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}`;
const LAW = { "tax+1": "Raise the income tax by 1 point.", "mw+2": "Raise the minimum wage by $2.", "mw+5": "Raise the minimum wage by $5.", "mw+8": "Raise the minimum wage by $8." };
function trial(st, pt, sd, warm, law, k) {
  const g0 = L();
  g0.run(`newGame({st:"${st}",pt:"${pt}",sd:${sd},nm:"D",start:"office",age:40,se:"safe"});G.intro=0;MN.on=0;render=function(){}`);
  for (let i = 0; i < warm; i++) g0.run(TICK);
  const save = g0.run("saveText()");
  const g = L(); g.run("render=function(){}"); assert.equal(g.run(`loadText(${JSON.stringify(save)})`),true,"counterfactual starts from the saved career");
  g.run(`(()=>{const o=stepS;window.__ctl=JSON.parse(JSON.stringify(G.S[G.home]));stepS=function(s,n){const r=o.apply(this,arguments);if(s===G.S[G.home]&&window.__ctl)o(window.__ctl,n);return r}})()`);
  g.run(`(()=>{const s=G.S[G.home],r=parse(${JSON.stringify(LAW[law])},s,false),c=pch(),b=mkB("Test Act",r.P,{id:0,p:G.me.p},h0(),G.bid++);fileBill(b,c,false);b.fin=JSON.parse(JSON.stringify(r.P));b.st="exec";b.ver[c]=b.fin;lawOf(b);procTick=function(){}})()`); // no other bill becomes law in the window, in the state or federally, so the counterfactual copy differs from the real state only by this law
  for (let q = 1; q <= k; q++) g.run(TICK);
  return JSON.parse(g.run(`JSON.stringify((()=>{const s=G.S[G.home],e=G.snap[0].lg[${k}];return {truth:s.u-window.__ctl.u,du:e.du,raw:e.raw.u}})())`));
}
// The true effect is exact because no other bill becomes law in the window (procTick is stopped in trial). Laws are chosen that move unemployment; an income tax point moves it by less than 0.35 here.
// One seed is noisy (each state opens on its own real economy, so the peers' drift differs from the state's own counterfactual), so the review is judged over twelve seeds (a median over six flipped on unrelated random-stream shifts: 0.54 vs the 0.5 limit):
// in the seeds where the law really moves unemployment (|true effect| > 0.35) the review must have the right sign in at least 70% of those where it exceeds 0.6 (smaller effects are within the review's own noise), and its median error must stay under 0.5.
function scenario(st, pt, seeds, warm, law, k, min) {
  const used = [];
  for (const sd of seeds) { const r = trial(st, pt, sd, warm, law, k); if (Math.abs(r.truth) > min) used.push({ ...r, sd }); }
  return used;
}
// TX had just three effects above 0.6 in the first twelve runs. Use four consecutive blocks of twelve, retaining every earlier seed and both error limits.
// The small law (mw+2) moves unemployment by 0.25 to 0.35 in most seeds, so its row reads those above 0.25; with 0.35 it read only one or two chance outliers of 24.
// The six-quarter row reads twenty-four: over twelve its median moved between 0.37 and 0.51 with unrelated changes, over twenty-four between 0.25 and 0.33.
for (const [st, pt, sd, warm, law, k, n = 12, min = .35] of [["TX", "R", 7, 6, "mw+8", 12, 48], ["FL", "R", 7, 6, "mw+5", 6, 24], ["FL", "R", 7, 6, "mw+2", 6, 12, .25]]) {
  test(`${st} seed ${sd}, law enacted after ${warm} quarters (${law}), review at ${k} quarters: direction and size match the counterfactual`, () => {
    const rs = scenario(st, pt, Array.from({ length: n }, (_, i) => sd + i), warm, law, k, min);
    assert.ok(rs.length >= 2, "scenario: the law really moves unemployment (|true effect| > " + min + ") in at least two of the seeds: " + rs.length);
    for (const r of rs) assert.equal(r.du, r.raw, "no pre-law trend is added on top of the comparison with other states");
    const big = rs.filter(r => Math.abs(r.truth) > .6), right = big.filter(r => Math.sign(r.du) === Math.sign(r.truth)).length;
    assert.ok(big.length || law!=="mw+8", "the large-law direction check needs observations");
    console.log(st,law,"direction",right,"of",big.length);
    assert.ok(right >= Math.ceil(big.length * .7), `where the true effect is above 0.6 the review has the right sign in at least 70% of seeds: ${right} of ${big.length}`);
    const err = rs.map(r => Math.abs(r.du - r.truth)).sort((x, y) => x - y), med = (err[Math.floor((err.length - 1) / 2)] + err[Math.floor(err.length / 2)]) / 2;
    assert.ok(med < .5, `median error ${med.toFixed(2)} over seeds ${rs.map(r => r.sd)}`);
  });
}
test("a measure smaller than the normal swing between states is shown as within the normal swing, a larger one as a number", () => {
  const g = L(); g.run("render=function(){}");
  g.run('newGame({st:"OH",pt:"D",sd:41,nm:"D",start:"office",age:40,se:"safe"});G.intro=0;MN.on=0');
  const html = JSON.parse(g.run(`JSON.stringify((()=>{const mk=(du,dp)=>({id:9001,t:"Probe Act",q:G.n.q,scope:"S",state:G.home,lg:{2:{q:2,du,dp,dh:0.01,raw:{u:du,p:dp,h:0},bd:{u:.5,p:.5,h:.2},ev:{n:2,why:[]}}}});
    return policyOutcomeH(mk(.4,.9)).replace(/<[^>]+>/g," ")})())`));
  assert.match(html, /Unemployment\s+within normal swing/);
  assert.match(html, /Poverty\s+\+?0\.9 points|Poverty\s+\+0\.9/);
  assert.match(html, /Housing cost \/ income\s+within normal swing/);
});
