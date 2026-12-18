"use strict";
// NPC autonomy audit. Measures what the politicians in the world do when the player is not touching them, and separates it
// from what they do because of the player. This is evidence for the Phase 3 question — "do NPCs act, or only react?" — not
// a verdict; the numbers are read from the real simulation.
//
//   node tools/qa/lab/npc-audit.js --strategy=idle --st=OH --pt=D --sd=3 --q=60
//   node tools/qa/lab/npc-audit.js --strategies=idle,legislator --json
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

// A pure read of the world: NPC legislative output, autonomous politics, and the actions aimed at the player.
const SAMPLE = `(()=>{
 const seen=new Set(),all=[];
 for(const b of [...(G.done||[]),...(G.arch||[]),...(G.bills||[])]){if(!b||!b.id||seen.has(b.id))continue;seen.add(b.id);all.push(b)}
 const npc=all.filter(b=>b.sp&&b.sp.id&&b.sp.id!=0&&!b.req),mine=all.filter(b=>b.sp&&b.sp.id==0&&!b.req);
 const out={npc:{filed:npc.length,law:0,dead:0,live:0,sponsors:new Set(),byCh:{}},mine:{filed:mine.length,law:0,dead:0}};
 for(const b of npc){out.npc.sponsors.add(b.sp.id);const ch=b.org||b.ch;/* archived bills keep org, live ones ch: bucketing on b.ch alone produced an undefined chamber */const s=out.npc.byCh[ch]=out.npc.byCh[ch]||{f:0,l:0,d:0};s.f++;if(b.st=="law"){out.npc.law++;s.l++}else if(b.st=="dead"){out.npc.dead++;s.d++}else out.npc.live++}
 for(const b of mine){if(b.st=="law")out.mine.law++;else if(b.st=="dead")out.mine.dead++}
 const buzz={};for(const x of G.buzz||[])buzz[x.k]=(buzz[x.k]||0)+1;
 const deals=(G.buzz||[]).filter(x=>x.k=="deal").length,favors=(G.buzz||[]).filter(x=>x.k=="favor").length;
 // who holds office: the player's chamber plus the others; NPC careers move between chambers across elections
 const holders={};for(const c of ["SH","SS","USH","USS"]){const M=members(c);holders[c]={n:M.length,npc:M.filter(m=>!m.P).length,chairs:(G.cm[c]||[]).map(x=>x.chair).filter(id=>id!=null&&id!=0).length}}
 const asks=(G.inbox||[]).filter(i=>i.k=="ask").length,wh=(G.inbox||[]).filter(i=>i.key&&/^wh/.test(i.key)).length;
 return {q:G.n.q,npc:{filed:out.npc.filed,law:out.npc.law,dead:out.npc.dead,live:out.npc.live,sponsors:out.npc.sponsors.size,byCh:out.npc.byCh},
  mine:out.mine,buzz,deals,favors,feuds:(G.fd||[]).length,caucuses:(G.cau||[]).length,caucusMembers:(G.cau||[]).reduce((n,c)=>n+c.mem.length,0),
  stories:(G.sx&&G.sx.st?G.sx.st.length:0),storyKinds:[...new Set((G.sx&&G.sx.st||[]).map(s=>s.k))],
  holders,asks,whipped:wh,pool:Object.keys(G.pool||{}).length,otherStateLaws:Object.keys(G.S).reduce((n,id)=>n+((G.S[id].laws||[]).filter(l=>l.st=="active").length),0),
  news:(G.news||[]).length,leadChanges:(G.news||[]).filter(x=>/challenge|leader|ousts/i.test(x.h)).length};
})()`;

function run(spec) {
  const S = STRATEGIES[spec.strategy], bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: spec.strategy, controlled: S.controlled });
  if (S.setup) S.setup(bot);
  const first = bot.call("npc.sample", SAMPLE) || {};
  const Q = spec.q || 60;
  for (let i = 0; i < Q && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { bot.exception("strategy", e); } bot.tick(); }
  const last = bot.call("npc.sample", SAMPLE) || {};
  return { spec, first, last, quarters: Q, errors: bot.errors.length };
}

function report(rows) {
  for (const r of rows) {
    const a = r.first, b = r.last, d = (k) => (b && b.npc ? b.npc[k] - (a && a.npc ? a.npc[k] : 0) : 0);
    console.log(`\n=== ${r.spec.strategy} ${r.spec.st} ${r.spec.pt} seed ${r.spec.sd}, ${r.quarters} quarters (${(r.quarters / 4).toFixed(0)} years) ===`);
    console.log(`NPC bills: filed ${a.npc.filed} -> ${b.npc.filed} (${d("filed")} new), became law ${b.npc.law} (${b.npc.dead} died, ${b.npc.live} live), ${b.npc.sponsors} distinct NPC sponsors`);
    console.log(`NPC output by chamber: ${Object.entries(b.npc.byCh).map(([c, v]) => `${c} ${v.l}/${v.f} laws`).join(", ")}`);
    console.log(`Player: ${b.mine.filed} filed, ${b.mine.law} laws, ${b.mine.dead} dead`);
    console.log(`Autonomous politics: ${b.deals} NPC-to-NPC deals, ${b.favors} favors repaid, ${b.feuds} feuds, ${b.caucuses} caucuses (${b.caucusMembers} members), ${b.stories} open stories (${b.storyKinds.join(",")})`);
    console.log(`Aimed at the player: ${b.asks} inbox requests from colleagues, ${b.whipped} whipping campaigns against the player's bills`);
    console.log(`World: ${b.pool} people out of office (pool), ${b.otherStateLaws} active laws in all states, ${b.news} news items, ${b.leadChanges} leadership contests`);
    console.log(`Errors: ${r.errors}`);
  }
  const sum = rows.reduce((x, r) => ({ npcLaw: x.npcLaw + r.last.npc.law, npcFiled: x.npcFiled + r.last.npc.filed, deals: x.deals + r.last.deals, feuds: x.feuds + r.last.feuds, caucus: x.caucus + r.last.caucuses, asks: x.asks + r.last.asks, whip: x.whip + r.last.whipped }), { npcLaw: 0, npcFiled: 0, deals: 0, feuds: 0, caucus: 0, asks: 0, whip: 0 });
  console.log(`\nAcross ${rows.length} careers: ${sum.npcLaw} NPC-sponsored laws of ${sum.npcFiled} NPC bills; autonomous deal/favor events ${sum.deals}; feuds ${sum.feuds}; caucuses ${sum.caucus}; requests to the player ${sum.asks}; whipping against the player ${sum.whip}.`);
}

if (opt.json) {
  const rows = [];
  for (const strategy of list(opt.strategies, opt.strategy || "idle")) for (const st of list(opt.st, "OH")) for (const pt of list(opt.pt, "D")) for (const sd of list(opt.sd, "3").map(Number)) rows.push(run({ strategy, st, pt, sd, q: +(opt.q || 60) }));
  console.log(JSON.stringify(rows, null, 2));
} else {
  const rows = [];
  for (const strategy of list(opt.strategies, opt.strategy || "idle")) for (const st of list(opt.st, "OH")) for (const pt of list(opt.pt, "D")) for (const sd of list(opt.sd, "3").map(Number)) rows.push(run({ strategy, st, pt, sd, q: +(opt.q || 60) }));
  report(rows);
}
