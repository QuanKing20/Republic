"use strict";
// Where a long career's save size comes from. Plays a career for N quarters, then reports the biggest contributors to the
// saved JSON and the size of every bounded list, so growth can be attributed to a system rather than guessed at.
//
//   node tools/qa/lab/save-anatomy.js --q=160 --st=OH --pt=D --sd=8 --strategy=idle
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const Q = +(opt.q || 120), st = opt.st || "OH", pt = opt.pt || "D", sd = +(opt.sd || 8), name = opt.strategy || "idle";
const S = STRATEGIES[name] || STRATEGIES.idle;

const b = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp" }, { label: "anatomy" });
if (S.setup) S.setup(b);
for (let i = 0; i < Q && !b.crashed; i++) { try { if (S.quarter) S.quarter(b, i); } catch (e) { b.exception("strategy", e); } b.tick(); }
// the Advance button autosaves after every quarter; write that slot now so the stored (packed) size is real
b.g.run("try{sv(1,1)}catch(e){}");

const r = b.call("anatomy", `(()=>{const o={};for(const k of Object.keys(G)){let n=0;try{n=JSON.stringify(G[k]).length}catch(e){}o[k]=Math.round(n/1024)}
  const top=Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,12),len=v=>Array.isArray(v)?v.length:null;
  return{saveKB:Math.round(saveText().length/1024),quarter:G.n.q,office:G.off,top,
    arch:len(G.arch),done:len(G.done),news:len(G.news),snap:len(G.snap),hist:len(G.hist),inbox:len(G.inbox),dig:len(G.dig),buzz:len(G.buzz),
    pool:Object.keys(G.pool||{}).length,alLog:len(G.al&&G.al.log),alArc:len(G.al&&G.al.arc),alLb:G.al&&G.al.lb?Object.keys(G.al.lb).length:0,
    sx:len(G.sx&&G.sx.st),dl:len(G.dl),fav:len(G.fav),bills:len(G.bills),leg:len(G.leg),sen:len(G.sen),ush:len(G.USH),uss:len(G.USS)}})()`);

if (!r) { console.log("the career crashed:", (b.errors[0] || {}).actual || "unknown"); process.exit(1); }
const stKey = opt.state;
if (stKey) {
  const s = b.call("stateanat", `(()=>{const s=G.S[${JSON.stringify(String(stKey))}];if(!s)return null;const o={};for(const k of Object.keys(s)){let n=0;try{n=JSON.stringify(s[k]).length}catch(e){}o[k]=Math.round(n/1024)}
    return Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,12)})()`);
  console.log(`largest parts of ${stKey} (KB): ` + (s ? s.map(([k, v]) => `${k} ${v}`).join(", ") : "no such state"));
}
const stored = b.call("stored", `(()=>{try{const t=localStorage.getItem("rps1");return t==null?null:Math.round(t.length/1024)}catch(e){return null}})()`);
console.log(`stored by the browser (packed): ${stored == null ? "not written" : stored + " KB"}`);
console.log(`${st}/${pt}/${sd} "${name}" after ${r.quarter} quarters (${new Date().getUTCFullYear() - 0} quarters of game time): ${r.saveKB} KB on disk`);
console.log("largest top-level parts (KB):");
for (const [k, v] of r.top) console.log(`  ${String(k).padEnd(12)} ${String(v).padStart(7)}`);
const lists = ["arch", "done", "news", "snap", "hist", "inbox", "dig", "buzz", "fav", "dl", "bills", "pool", "leg", "sen", "ush", "uss", "alLog", "alArc", "sx"];
console.log("list sizes: " + lists.map(k => `${k} ${r[k]}`).join(", "));
