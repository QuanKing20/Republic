// Long-career simulation profile (BL-034): one seeded career, measured at several ages, with a CPU profile of
// the quarters at each checkpoint and a count of the vote-model calls those quarters make.
//   node tools/perf-careers.js [quarters=400] [state=OH] [party=D] [seed=42] [window=20]
// Simulation only: tick(1) with render() disabled and no autosave (the browser tool tools/qa/gui/profile.js
// measures render and save for the player). Output is JSON on stdout plus a short table on stderr.
const { newGame } = require("../tests/harness");
const { startProfile, stopProfile } = require("./qa/lab/perf");

const Q = +process.argv[2] || 400, ST = process.argv[3] || "OH", PT = process.argv[4] || "D", SD = +process.argv[5] || 42, W = +process.argv[6] || 20;
const marks = [20, 100, 200, 400].filter(x => x <= Q);

const g = newGame(ST, PT, SD);
g.run("render=function(){}");
// count the vote model and the bill-summary cache without changing what they compute
g.run("var __c={V:0,bx:0,proj:0};var __V=V,__bx=bx,__proj=proj;V=function(m,b,o){__c.V++;return __V(m,b,o)};bx=function(b){__c.bx++;return __bx(b)};proj=function(){__c.proj++;return __proj.apply(null,arguments)}");
// An inbox action or a tick that throws must never be silently skipped: it would make a career look faster or
// different from the one a player would get. Count them and report them beside the timings.
g.run("var __err={act:0,tick:0,msg:''};var __IA=inboxAct;inboxAct=function(){try{return __IA.apply(null,arguments)}catch(e){__err.act++;__err.msg=String(e.message).slice(0,160);throw e}}");

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1); };
const out = { cfg: { Q, ST, PT, SD, W }, marks: [], node: process.version };
let done = 0;
for (const mark of marks) {
  // play (unmeasured) up to the checkpoint
  while (done < mark - W) {
    try { g.run("G.inbox.filter(i=>i.st=='open').slice(0,3).forEach(i=>{try{inboxAct(i.id,i.opts[0].id)}catch(e){}})"); } catch (e) { }
    try { g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { out.errors = [...(out.errors || []), `tick failed while warming to q${mark}: ${String(e.message).slice(0, 160)}`]; break; }
    done++;
  }
  g.run("__c={V:0,bx:0,proj:0};__err={act:0,tick:0,msg:''}");
  const ses = startProfile(), ticks = [];
  for (let i = 0; i < W; i++) {
    try { g.run("G.inbox.filter(i=>i.st=='open').slice(0,3).forEach(i=>{try{inboxAct(i.id,i.opts[0].id)}catch(e){}})"); } catch (e) { }
    const t0 = process.hrtime.bigint();
    try { g.run("tick(1);if(G.en)G.en.seen=1"); } catch (e) { out.errors = [...(out.errors || []), `tick failed in the q${mark} window: ${String(e.message).slice(0, 160)}`]; break; }
    ticks.push(Number(process.hrtime.bigint() - t0) / 1e6);
    done++;
  }
  const errs = g.run("__err");
  if (errs.act || errs.tick) out.errors = [...(out.errors || []), `${errs.act} inbox action(s) and ${errs.tick} tick(s) failed in the q${mark} window (last: ${errs.msg})`];
  const prof = stopProfile(ses, 10);
  const st = g.run("({q:G.n.q,kb:Math.round(saveText().length/1024),pool:Object.keys(G.pool||{}).length,bills:G.bills.length,done:G.done.length,laws:G.laws.length,alog:((G.al||{}).log||[]).length,news:G.news.length,mem:(G.me.mem||[]).length})");
  // inspector frames are the profiler talking to itself (a V8 Session.post call), not game work: they show up as
  // "post node:inspector" and must not be reported as a game hotspot
  out.marks.push({ mark, ...st, tick: { p50: pct(ticks, .5), p95: pct(ticks, .95), max: +Math.max(0, ...ticks).toFixed(1) }, calls: g.run("__c"), perQuarter: Object.fromEntries(Object.entries(g.run("__c")).map(([k, v]) => [k, +(v / Math.max(1, ticks.length)).toFixed(0)])), top: prof.filter(x => !/node:inspector/.test(x.fn)).slice(0, 6), _ticks: ticks.map(x => +x.toFixed(1)) });
}
console.log(JSON.stringify(out, null, 1));
for (const m of out.marks) process.stderr.write(`q${m.mark}: ${m.tick.p50} ms p50 / ${m.tick.p95} p95, ${m.kb} KB, pool ${m.pool}, V ${m.perQuarter.V}/quarter, bx ${m.perQuarter.bx}, proj ${m.perQuarter.proj}\n`);
for (const e of out.errors || []) process.stderr.write("ERROR: " + e + "\n");
if (out.errors) process.exitCode = 1;
