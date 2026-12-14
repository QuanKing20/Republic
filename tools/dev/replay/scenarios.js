"use strict";
// Replay scenarios. Each step is a named piece of real gameplay code run inside the game's own context; `expect`
// returns null when the sequence is healthy, or a stable signature string when it fails. Modules are committed and
// reviewed; capture files store ids and signatures only, never code from a user's machine.
const { revision } = require("../replay");
const ORDER = { st: "OH", pt: "D", sd: 4, ix: -45, nm: "Replay Tester" };

const setup = {
  id: "new-game", run: `(()=>{newGame({st:"OH",pt:"D",sd:4,ix:-45,nm:"Replay Tester"});return "ok"})()`,
};
const noise = [
  { id: "advance-one-quarter", run: `(()=>{tick();return "ok"})()` },
  { id: "look-at-office", run: `(()=>{tab="Office";return "ok"})()` },
];

const scenarios = [
  {
    id: "lg-federal-overcount",
    title: "A federal statute was counted as a competing state law in the law ledger",
    class: "historical",
    history: { defect: "e496023aa", fixed: "e86f128ee", note: "Federal law binds both sides of a difference-in-differences, so counting it as competition made every law look unattributable." },
    steps: [
      setup,
      ...noise.slice(0, 1),
      { id: "enact-state-law", run: `(()=>{const q=G.n.q,h=G.S[G.home];h.laws=(h.laws||[]).filter(l=>l.id!==901&&l.id!==902&&l.id!==903).concat([{id:901,title:"Fair Wages Act",q,st:"active",items:[{p:{t:"mw",d:.5},st:"active",start:q,end:null,rt:{qa:0},out:{}}]}]);"ok";return "ok"})()` },
      { id: "enact-federal-laws", run: `(()=>{const q=G.n.q,h=G.S[G.home];h.laws.push({id:902,title:"Federal: National Wage Floor",q,st:"active",fed:1,items:[{p:{t:"mw",d:.4},st:"active",start:q,end:null,rt:{qa:0},out:{}}]},{id:903,title:"Federal: Child Credit",q,st:"active",fed:1,items:[{p:{t:"wel",d:.3},st:"active",start:q,end:null,rt:{qa:0},out:{}}]});"ok";return "ok"})()` },
    ],
    expect: `(()=>{const s={q:G.n.q,t:"Fair Wages Act",lawRef:901},c=lgContext(s,6),ov=c.ov||[],n=c.ovn!=null?c.ovn:ov.length,
      fed=ov.filter(t=>/^Federal/.test(String(t))).length;
      return fed>0?("SIG:lg-context-counts-federal("+fed+" of "+n+")"):null})()`,
  },
  {
    id: "lg-conf-overstates",
    title: "The evidence weight was computed from at most four competing laws and included federal ones",
    class: "historical",
    history: { defect: "e496023aa", fixed: "e86f128ee", note: "lgConf divided by the first four competitors, so six competitors gave the same weight as four." },
    steps: [
      setup,
      ...noise.slice(0, 1),
      { id: "enact-target-law", run: `(()=>{const q=G.n.q,h=G.S[G.home];h.laws=(h.laws||[]).filter(l=>l.id!==911&&!l.__play).concat([{id:911,title:"Fair Wages Act",q,st:"active",items:[{p:{t:"mw",d:.5},st:"active",start:q,end:null,rt:{qa:0},out:{}}]}]);"ok";return "ok"})()` },
      { id: "enact-six-competitors", run: `(()=>{const q=G.n.q,h=G.S[G.home];for(let i=0;i<6;i++)h.laws.push({id:920+i,__play:1,title:"State Measure "+(i+1),q,st:"active",items:[{p:{t:"wel",d:.1},st:"active",start:q,end:null,rt:{qa:0},out:{}}]});"ok";return "ok"})()` },
    ],
    expect: `(()=>{const s={q:G.n.q,t:"Fair Wages Act",lawRef:911},cx=lgContext(s,6),h=G.S[G.home],q=G.n.q,
      truth=h.laws.filter(l=>l.id!==911&&l.st!==\"repealed\"&&l.q>=q-1&&l.q<=q+6&&!l.fed).length,
      mine=lgConf({lg:{6:{ev:{n:3},cx}}}).w,
      want=+([0,.25,.6,1][3]/(1+truth*.5)).toFixed(2);
      return mine!==want?("SIG:lg-conf-weight("+mine+"!="+want+" for "+truth+" competitors)"):null})()`,
  },
  {
    id: "twelve-quarter-missing",
    title: "The ledger promised a second reading at twelve quarters and no mechanism made it",
    class: "historical",
    history: { defect: "cf181b79b", fixed: "6a1d08801", control: "6a1d08801", note: "Every ledger row said 'checked again at 12 quarters'; nothing read the twelve-quarter figures. The fix is on another lane, so the control is that commit, not this lane's HEAD." },
    steps: [setup],
    expect: `(()=>{const missing=[];if(typeof lgTwelve!=="function")missing.push("lgTwelve");if(typeof npcLawTwelve!=="function")missing.push("npcLawTwelve");
      return missing.length?("SIG:twelve-quarter-check-missing("+missing.join(",")+")"):null})()`,
  },
  {
    id: "governor-fixed-anchor",
    title: "Governor approval was judged against a fixed unemployment and housing anchor instead of the nation",
    class: "historical",
    history: { defect: "f96da5f1f^", fixed: "f96da5f1f", note: "The fixed 5% unemployment and 5.2 housing anchors meant that when the whole nation sat above or below them, every governor gained or lost the same points; the fix benchmarks each state against the national values." },
    steps: [
      setup,
      { id: "neutralise-governors", run: `(()=>{G.n.u=10;G.n.h=9;G.n.mood=0;for(const s of Object.values(G.S)){s.u=10;s.h=9;s.mood=0}for(const id of Object.values(G.sx.gv)){const m=who(id);if(m){m.ap=50;m.gq=9999}}return "ok"})()` },
      { id: "run-governor-quarter", run: `(()=>{govTick();return "ok"})()` },
    ],
    expect: `(()=>{const a=Object.values(G.sx.gv).map(id=>who(id).ap),mean=a.reduce((x,y)=>x+y,0)/a.length;return Math.abs(mean-50)>0.75?("SIG:gov-anchor(mean "+mean.toFixed(2)+" at national u "+G.n.u+")"):null})()`,
  },
  {
    id: "district-reload-rewrite",
    title: "Loading a save re-derived the player's district instead of keeping the stored record",
    class: "historical",
    history: { defect: "9639505b0^", fixed: "9639505b0", note: "The load path called refreshDist(), which rewrote me.dl/me.ar/me.dst and set a statewide flag. driftDist() draws one random number per non-statewide seat, so a reloaded career forked from the same career played straight through. The fix makes loading a faithful read and reconciles a stale record in the first quarter." },
    steps: [
      setup,
      { id: "stale-congressional-record", run: `(()=>{G.off=4;syncSeat();G.me.dst={...G.me.dst0};delete G.me.dst0;return "ok"})()` },
      { id: "save", run: `(()=>{__saved=saveText();return "ok"})()` },
      { id: "load-into-fresh-context", run: `(()=>{loadText(__saved);return "ok"})()` },
    ],
    expect: `(()=>{const kept=!!G.me.dst&&G.me.dst.lv===undefined;return kept?null:("SIG:load-rewrote-district(lv "+(G.me.dst&&G.me.dst.lv)+")")})()`,
  },
  {
    id: "injected-budget-crash",
    title: "A fault injected into the budget step is captured with a stable error signature",
    class: "synthetic",
    history: { defect: null, fixed: null, note: "Fault injection, used to prove the capture and minimisation path for crashes. No claim about a real defect." },
    steps: [
      setup,
      { id: "arm-fault", run: `(()=>{__budgetTick=budgetTick;budgetTick=function(){throw new Error("injected budget failure")};"ok";return "ok"})()` },
      ...noise.slice(0, 1),
      { id: "run-quarter", run: `(()=>{tick();return "ok"})()` },
    ],
    expect: `null`,
  },
];

function byId(id) { const s = scenarios.find(x => x.id === id); if (!s) throw new Error(`unknown scenario: ${id}`); return s; }

if (require.main === module) {
  const root = process.cwd();
  console.log(JSON.stringify({ revision: revision(root), scenarios: scenarios.map(s => ({ id: s.id, class: s.class, steps: s.steps.length, defect: s.history.defect })) }, null, 1));
}
module.exports = { scenarios, byId, ORDER };
