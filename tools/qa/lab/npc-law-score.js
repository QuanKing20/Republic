"use strict";
// What the evidence score would be if federal laws were not counted as competing state laws: a federal statute
// binds the comparison states too, so it cancels in a difference-in-differences. Paired, same careers, same laws.
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

const READ = `(()=>{const h=h0(),out=[];
 for(const r of (G.nlaws||[]).filter(x=>x.lg&&x.lg[6])){const L=(h.laws||[]).find(l=>l.id===r.lawRef),
  ov=(h.laws||[]).filter(l=>l!==L&&l.st!="repealed"&&l.q>=r.q-1&&l.q<=r.q+6),
  fed=l=>!!(l.fed||/^\\[Federal\\]/.test(l.title||"")),
  st=ov.filter(l=>!fed(l)),cur=(r.lg[6].cx&&r.lg[6].cx.ov||[]).length;
  out.push({t:r.t,v:(()=>{try{return lgStory(r).v.k}catch(e){return null}})(),n:r.lg[6].ev.n,all:ov.length,st:st.length,fed:ov.length-st.length,
   own:(L&&L.items||[]).length,bundle:ov.reduce((a,l)=>a+((l.items||[]).length),0)})}
 return JSON.stringify(out)})()`;
function run(spec) {
  const S = STRATEGIES[spec.strategy];
  const bot = new Bot({ st: "OH", pt: "D", sd: spec.sd, start: S.start, se: S.se || "comp" }, { label: spec.strategy });
  if (S.setup) S.setup(bot);
  for (let i = 0; i < spec.q && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { bot.exception("s", e); } bot.tick(); }
  return JSON.parse(bot.call("npc", READ) || "[]");
}
const rows = [];
for (const strategy of list(opt.strategies, "legislator,cautious,statesman")) for (const sd of list(opt.seeds, "3,8,12").map(Number)) rows.push(...run({ strategy, sd, q: +(opt.q || 40) }));
const score = n => 3 - (n >= 3 ? 2 : n ? 1 : 0);
const dist = a => a.reduce((m, x) => { m[x] = (m[x] || 0) + 1; return m }, {});
console.log(`laws ${rows.length}`);
console.log("state-law overlaps in the window:", JSON.stringify(dist(rows.map(r => r.st))));
console.log("federal laws counted today:", JSON.stringify(dist(rows.map(r => r.fed))));
console.log("evidence now:", JSON.stringify(dist(rows.map(r => r.n))), "| evidence if federal excluded:", JSON.stringify(dist(rows.map(r => score(r.st)))));
console.log("median own provisions", rows.map(r => r.own).sort((a, b) => a - b)[Math.floor(rows.length / 2)], "median bundle provisions", rows.map(r => r.bundle).sort((a, b) => a - b)[Math.floor(rows.length / 2)]);
console.log("share of the window's provisions that are this law's, deciles:", [0.1, 0.25, 0.5, 0.75, 0.9].map(q => { const a = rows.map(r => r.own / Math.max(1, r.own + r.bundle)).sort((x, y) => x - y); return a[Math.floor(a.length * q)].toFixed(2) }).join(" "));
