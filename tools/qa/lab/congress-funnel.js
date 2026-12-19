"use strict";
// Federal legislative throughput. Where do NPC bills actually die? The audit counts every stage of the funnel per chamber
// (filed -> hearing -> floor vote -> passed -> law) and buckets each death by cause, so a productivity fix can be aimed at
// the stage that is really blocking rather than at the introduction rate.
//
//   node tools/qa/lab/congress-funnel.js --sd=3,8,12 --st=OH --pt=D --q=48
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

const INSTALL = `(()=>{
 const F=globalThis.__cf={filed:{},heard:{},floor:{},passed:{},laws:{},dead:{},blocked:0};
 const bucket=w0=>{const w=String(w0||"");
  if(/Stalled in the/.test(w))return"chair-stall";
  if(/Never reached the floor/.test(w))return"leader-no-schedule";
  if(/Committee (tied|voted)/.test(w))return"committee-vote";
  if(/cloture|filibuster/i.test(w))return"filibuster";
  if(/Failed on the/.test(w))return"floor-lost";
  if(/Veto sustained/.test(w))return"veto";
  if(/Conference/.test(w))return"conference";
  if(/Set aside/.test(w))return"twin";
  if(/lost its sponsor/.test(w))return"sponsor-left";
  return"other"};
 const stage=b=>b&&b.pass&&Object.keys(b.pass).length?"2nd":"1st";
 const npc=b=>!!(b&&b.sp&&b.sp.id&&b.sp.id!=0&&!b.req);
 const wrap=(name,fn)=>{const o=globalThis[name];globalThis[name]=function(){try{fn.apply(this,arguments)}catch(e){}return o.apply(this,arguments)}};
 wrap("fileBill",function(b,ch){if(npc(b))F.filed[ch]=(F.filed[ch]||0)+1});
 wrap("holdHearing",function(b){if(npc(b))F.heard[b.ch]=(F.heard[b.ch]||0)+1});
 wrap("afterPass",function(b,ch){if(npc(b))F.passed[ch]=(F.passed[ch]||0)+1});
 wrap("lbills",function(){if(G.bills.length>60)F.blocked++});
 wrap("floor",function(b){if(npc(b))F.floor[b.ch]=(F.floor[b.ch]||0)+1});
 wrap("kill",function(b,ch,why){if(!npc(b))return;const k=stage(b)+":"+bucket(why);F.dead[ch]=F.dead[ch]||{};F.dead[ch][k]=(F.dead[ch][k]||0)+1});
 wrap("lawOf",function(b){if(npc(b))F.laws[b.org||b.ch]=(F.laws[b.org||b.ch]||0)+1});
})()`;

// the same funnel read from saved state, so a run can be checked even if a wrapper was not hit
const SAMPLE = `(()=>{const seen=new Set(),all=[];for(const b of [...(G.done||[]),...(G.arch||[]),...(G.bills||[])]){if(!b||!b.id||seen.has(b.id))continue;seen.add(b.id);all.push(b)}
 const npc=all.filter(b=>b.sp&&b.sp.id&&b.sp.id!=0&&!b.req),byCh={};for(const b of npc){const ch=b.org||b.ch,s=byCh[ch]=byCh[ch]||{f:0,law:0,dead:0,live:0};s.f++;if(b.st==="law")s.law++;else if(b.st==="dead")s.dead++;else s.live++}
 const live={};for(const b of G.bills||[]){if(!(b.sp&&b.sp.id&&b.sp.id!=0))continue;live[b.ch]=(live[b.ch]||0)+1;const k=b.ch+":"+b.st;const S2=globalThis.__cf;S2.stage=null}
 const stage={};for(const b of G.bills||[]){if(!(b.sp&&b.sp.id&&b.sp.id!=0))continue;const k=(b.org||b.ch)+":"+b.st+":"+(b.pass&&Object.keys(b.pass).length?"2nd":"1st");stage[k]=(stage[k]||0)+1}
 return {q:G.n.q,byCh,fedLaws:((G.al&&G.al.lb)||{}).length?Object.values(G.al.lb).reduce((n,x)=>n+((x||[]).filter(l=>l.fed&&l.st==="active").length),0):0,
  fedDebt:G.F?Math.round(G.F.debt):null,live,stage}})`;

function run(spec) {
  const S = STRATEGIES[spec.strategy] || STRATEGIES.idle;
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp" }, { label: spec.strategy, controlled: S.controlled });
  if (S.setup) S.setup(bot);
  bot.g.run(INSTALL);
  const startQuarter=bot.q;
  for (let i = 0; i < spec.q && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { bot.exception("strategy", e); } bot.tick(); }
  const cf = JSON.parse(bot.g.run("JSON.stringify(globalThis.__cf)"));
  const encoded=bot.call("cf.sample", "JSON.stringify(("+SAMPLE+")())");
  if(typeof encoded!=="string")throw Error("Missing legislative state evidence");
  const state=JSON.parse(encoded),quartersCompleted=bot.q-startQuarter;
  if(quartersCompleted!==spec.q||state.q!==bot.q||bot.errors.length)throw Error("Incomplete legislative simulation");
  return {spec,cf,state,startQuarter,quartersCompleted,errors:bot.errors.length};
}

const pct = (a, b) => (!b ? "0%" : Math.round(100 * a / b) + "%");
function report(rows) {
  const tot = { filed: {}, heard: {}, floor: {}, laws: {}, dead: {} };
  for (const r of rows) {
    console.log(`\n=== ${r.spec.st} ${r.spec.pt} seed ${r.spec.sd}, ${r.spec.q} quarters ===`);
    for (const ch of ["SH", "SS", "USH", "USS"]) {
      const f = r.cf.filed[ch] || 0, h = r.cf.heard[ch] || 0, fl = r.cf.floor[ch] || 0, lw = r.cf.laws[ch] || 0, d = r.cf.dead[ch] || {};
      if (!f) continue;
      tot.filed[ch] = (tot.filed[ch] || 0) + f; tot.heard[ch] = (tot.heard[ch] || 0) + h;
      tot.floor[ch] = (tot.floor[ch] || 0) + fl; tot.laws[ch] = (tot.laws[ch] || 0) + lw;
      for (const k in d) tot.dead[ch] = Object.assign(tot.dead[ch] || {}, { [k]: ((tot.dead[ch] || {})[k] || 0) + d[k] });
      const causes = Object.entries(d).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ");
      console.log(`  ${ch}: filed ${f} -> hearing ${h} (${pct(h, f)}) -> floor ${fl} (${pct(fl, h)}) -> law ${lw} (${pct(lw, fl)}) | died: ${causes || "-"}`);
    }
    console.log(`  passed (by chamber voted): ${Object.entries(r.cf.passed).map(([c, n]) => c + " " + n).join(", ")}; queue blocked ${r.cf.blocked} quarters`);
    console.log(`  live NPC bills: ${JSON.stringify(r.state.live || {})}; by stage ${JSON.stringify(r.state.stage || {})}`);
    console.log(`  state read: debt ${r.state.fedDebt}x GDP, ${r.errors} errors`);
  }
  console.log(`\n=== Aggregate across ${rows.length} careers ===`);
  for (const ch of ["SH", "SS", "USH", "USS"]) {
    const f = tot.filed[ch] || 0, h = tot.heard[ch] || 0, fl = tot.floor[ch] || 0, lw = tot.laws[ch] || 0, d = tot.dead[ch] || {};
    const causes = Object.entries(d).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n} (${pct(n, f)})`).join(", ");
    console.log(`${ch}: filed ${f} -> hearing ${h} (${pct(h, f)}) -> floor ${fl} (${pct(fl, h)}) -> law ${lw} (${pct(lw, fl)}) | deaths: ${causes || "-"}`);
  }
}

const rows = [];
for (const sd of list(opt.sd, "3").map(Number)) for (const st of list(opt.st, "OH")) for (const pt of list(opt.pt, "D")) rows.push(run({ strategy: opt.strategy || "idle", st, pt, sd, q: +(opt.q || 48) }));
if (opt.json) console.log(JSON.stringify(rows, null, 2)); else report(rows);
