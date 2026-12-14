"use strict";
// NPC agency audit: what autonomous political relationships does the world actually produce, and does a player's cooperation or betrayal change how a member answers?
//   node tools/qa/political/agency.js [--seeds=6] [--seed0=1500] [--quarters=80]
const { newGame } = require("../../../tests/harness.js");
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? +a.slice(k.length + 3) : d; };
const NS = arg("seeds", 6), S0 = arg("seed0", 1500), Q = arg("quarters", 80), ST = ["OH", "TX", "CA", "NY", "FL", "WA"];
const rows = [];
for (let i = 0; i < NS; i++) {
  const g = newGame(ST[i % ST.length], i % 2 ? "R" : "D", S0 + i); g.run("render=function(){}");
  const seen = { feud: new Set(), ally: new Set(), cau: 0, fav: 0, ob: 0, buzz: {} };
  for (let q = 0; q < Q; q++) {
    g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
    const s = JSON.parse(g.run(`JSON.stringify((()=>{const M=G.USH.concat(G.USS,G.sen,G.leg).filter(x=>!x.P);return{fd:M.filter(m=>m.fd).map(m=>[Math.min(m.id,m.fd),Math.max(m.id,m.fd)].join("-")),al:M.filter(m=>m.al!=null).map(m=>m.id+">"+m.al),cau:(G.cau||[]).length,fav:(G.fav||[]).length,ob:(G.ob||[]).length,gr:M.reduce((a,m)=>a+Object.keys(m.gr||{}).length,0),mem:M.reduce((a,m)=>a+(m.mem||[]).length,0)}})())`));
    s.fd.forEach(x => seen.feud.add(x)); s.al.forEach(x => seen.ally.add(x)); seen.cau = Math.max(seen.cau, s.cau); seen.fav = Math.max(seen.fav, s.fav); seen.ob = Math.max(seen.ob, s.ob); seen.gr = s.gr; seen.mem = s.mem;
  }
  rows.push({ st: ST[i % ST.length], sd: S0 + i, feuds: seen.feud.size, allies: seen.ally.size, caucuses: seen.cau, openFavors: seen.fav, obligations: seen.ob, marks: seen.gr, memories: seen.mem });
}
console.log("autonomous relationships over", Q, "quarters (distinct, all officials, no player action)");
for (const r of rows) console.log(JSON.stringify(r));
// memory test: does a member who was betrayed answer differently from one who was helped, on the same bill and the same ask?
const g = newGame("OH", "D", S0); g.run("render=function(){}");
for (let i = 0; i < 6; i++) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
console.log("memory:", g.run(`JSON.stringify((()=>{const b=G.bills.find(x=>x.st=="committee"||x.st=="calendar");if(!b)return"no bill";const M=G.USH.filter(m=>!m.P).slice(0,40);const out={helped:[],betrayed:[],none:[]};
 for(const m of M){const v0=V(m,bv(b,b.p));remember(m,"help",3,"test",b.id);const v1=V(m,bv(b,b.p));out.helped.push(+(v1-v0).toFixed(2));m.mem=m.mem.filter(e=>e.t!="test");remember(m,"betray",-8,"test",b.id);const v2=V(m,bv(b,b.p));out.betrayed.push(+(v2-v0).toFixed(2));m.mem=m.mem.filter(e=>e.why!="test"&&e.t!="test")}
 const mean=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3);return{n:M.length,helpedDV:mean(out.helped),betrayedDV:mean(out.betrayed),helpedRange:[Math.min(...out.helped),Math.max(...out.helped)],betrayedRange:[Math.min(...out.betrayed),Math.max(...out.betrayed)]}})())`));
