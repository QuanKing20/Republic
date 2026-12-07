// Matched-seed simulation evaluator (claude-simulation lane). Runs the same idle careers (state x party x seed) for N quarters on a source tree and prints
// per-seed and aggregate fiscal / Fed / law-title metrics as JSON, so that a change can be compared with a baseline checkout seed by seed.
//   node tools/sim-matched.js [quarters=120] [seeds=12] [rootDir=.]      e.g. compare:  node tools/sim-matched.js 120 12 /path/to/baseline-worktree
// Idle = no player decisions; only tick(). It never edits the game; it only reports. Deterministic (seeded) for a given source tree.
const path = require("path"), root = path.resolve(process.argv[4] || path.join(__dirname, ".."));
const { newGame } = require(path.join(root, "tests", "harness"));
const Q = +process.argv[2] || 120, N = +process.argv[3] || 12;
const SEED0 = +process.env.SEED0 || 101, STATES = ["OH", "TX", "CA", "NE", "VT", "AL", "FL", "NY", "WY", "MI", "GA", "WA"], rows = [];
for (let i = 0; i < N; i++) {
  const st = STATES[i % STATES.length], pt = i % 2 ? "R" : "D", sd = SEED0 + i * 13, g = newGame(st, pt, sd);
  g.run("render=function(){}");
  let err = null;
  try { for (let q = 0; q < Q; q++) g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { err = String(e && e.message || e).slice(0, 120); }
  const m = JSON.parse(g.run(`JSON.stringify((()=>{
    const S=Object.values(G.S),neg=S.filter(s=>s.res<0),h=G.S[G.home],H=h.hist||[];
    const titles={};let dupe=0;for(const s of S)for(const L of s.laws||[]){if(L.st=="repealed")continue;const k=s.id+"|"+L.title;titles[k]=(titles[k]||0)+1}for(const k in titles)if(titles[k]>1)dupe+=titles[k]-1;
    const rep=(f)=>{const c={};for(const L of h.laws||[]){if(L.st=="repealed"||!!L.fed!=f)continue;c[L.title]=(c[L.title]||0)+1}return Object.values(c).reduce((a,n)=>a+Math.max(0,n-1),0)};
    const fedMw=(h.laws||[]).filter(L=>L.fed&&L.st!="repealed"&&L.items.some(i=>i.p.t=="mw")).length;
    const withBonds=S.filter(s=>s.bd>0).length,belowA=S.filter(s=>s.cg&&s.cg!=='AA'&&s.cg!=='A').length;
    const fl=G.fed?[G.fed.nm,G.fed.hawk,G.fed.q0,G.fed.end]:null;
    return{q:G.n.q,statesNegRes:neg.length,arrearsPerCapSum:+neg.reduce((a,s)=>a+(-s.res),0).toFixed(1),meanCutT:+(S.reduce((a,s)=>a+s.cutT,0)/S.length).toFixed(3),maxCutT:+Math.max(...S.map(s=>s.cutT)).toFixed(3),
      meanRes:+(S.reduce((a,s)=>a+s.res,0)/S.length).toFixed(1),dupeLawTitles:dupe,homeFedRepeats:rep(true),homeStateRepeats:rep(false),homeFedMwLaws:fedMw,statesWithBonds:withBonds,statesBelowA:belowA,lawCount:S.reduce((a,s)=>a+(s.laws||[]).length,0),
      rate:+G.n.r.toFixed(3),infl:+G.n.inf.toFixed(3),unemp:+G.n.u.toFixed(3),debt:G.F?+G.F.dpt.toFixed(1):null,fed:fl}})())`));
  rows.push({ st, pt, sd, err, ...m });
}
const mean = k => +(rows.reduce((a, r) => a + (+r[k] || 0), 0) / rows.length).toFixed(3);
console.log(JSON.stringify({ quarters: Q, seeds: N, root, errors: rows.filter(r => r.err).length, agg: ["statesNegRes", "arrearsPerCapSum", "meanCutT", "meanRes", "dupeLawTitles", "homeFedRepeats", "homeStateRepeats", "homeFedMwLaws", "statesWithBonds", "statesBelowA", "lawCount", "rate", "infl", "unemp", "debt"].reduce((o, k) => (o[k] = mean(k), o), {}), rows }, null, 1));
