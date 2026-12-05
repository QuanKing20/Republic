"use strict";
// Shared helpers of the M14b energy tests (split from m14b.test.js so the slow simulations run as separate files, in parallel).
const { newGame } = require("./harness.js");
const idle = (g, q) => { for (let i = 0; i < q; i++) g.run("tick(1);G.inbox=[];G.cap=4"); };
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const asGov = g => g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
const SH = `(g=>{const T=Object.values(g).reduce((a,b)=>a+b,0);return{coal:g.coal/T,gas:g.gas/T,nuc:g.nuc/T,clean:(g.win+g.sol+g.hyd+g.nuc)/T,ren:(g.win+g.sol)/T,T}})`;
const snap = g => J(g, `(()=>{const s=G.S.OH,E=s.en,sh=${SH}(E.g);return{p:E.p,rm:E.rm,co2:E.co2,H:E.H,coal:sh.coal,gas:sh.gas,nuc:sh.nuc,clean:sh.clean,ren:sh.ren,cr:E.cr,cn:E.c.nuc,cap:Object.values(E.c).reduce((a,b)=>a+b,0),pj:E.pj.length,u:s.u}})()`);
// identical seeded world, one structural change, then idle; metrics are the mean of identical-seed pairs
const erun1 = (prov, seed, q, ext) => { const g = newGame("OH", "D", seed); idle(g, 4); g.run("frInit();G.fr.last=1e6"); /* isolate the power-sector experiment from foreign crises */
  if (prov) g.run(`(()=>{const s=G.S.OH;const P=${prov};enact(s,{p:P,dl:0},"Energy test law",G.n.q)})()`);
  const rm = []; for (let i = 0; i < q; i++) { idle(g, 1); rm.push(g.run("G.S.OH.en.rm")); }
  const o = snap(g); o.minrm = Math.min(...rm.slice(8)); o.rmS = rm; if (ext) Object.assign(o, ext(g)); return o; };
const erun = (prov, q = 60, seeds = [7, 8], ext) => { const R = seeds.map(sd => erun1(prov, sd, q, ext)), o = {}; for (const k of Object.keys(R[0])) if (typeof R[0][k] == "number") o[k] = R.reduce((a, r) => a + r[k], 0) / R.length; o.R = R; return o; };
module.exports = { idle, J, asGov, SH, snap, erun1, erun };
