"use strict";
// CH26 behavior diagnosis probe: runs scripted careers through the unmodified game and records
// public support, campaign polls, election results and decisions without editing any game state.
const fs = require("node:fs"), path = require("node:path");
const { Bot, OFFICES } = require("../play/bot"), { STRATEGIES } = require("../play/strategies");

const HOLDOUT = [
  { strategy: "cautious", st: "OH", pt: "D", sd: 301, q: 64 },
  { strategy: "chaos", st: "TX", pt: "R", sd: 302, q: 64 },
  { strategy: "idle", st: "NE", pt: "D", sd: 303, q: 64 },
  { strategy: "statesman", st: "KY", pt: "R", sd: 304, q: 64 },
  { strategy: "grassroots", st: "VT", pt: "D", sd: 305, q: 64 },
];
const NEW_SEEDS = [
  { st: "OH", pt: "D", sd: 401 }, { st: "TX", pt: "R", sd: 402 }, { st: "NE", pt: "D", sd: 403 },
  { st: "KY", pt: "R", sd: 404 }, { st: "VT", pt: "D", sd: 405 }, { st: "CA", pt: "D", sd: 406 },
];
const NEW_JOBS = ["cautious", "chaos", "idle", "statesman", "grassroots"].flatMap(strategy =>
  NEW_SEEDS.map(s => ({ strategy, ...s, q: 64 })));
const JOBS = { holdout: HOLDOUT, new: NEW_JOBS, all: HOLDOUT.concat(NEW_JOBS) };

function snap(bot, i) {
  return bot.call("trace", `(()=>{
    const me=G.me||{},C=G.camp&&!G.camp.dead?G.camp:null;
    let poll=null,terms=null;
    try{if(C){const p=pollOf(C,{poll:1});poll=+(p.sh||0).toFixed(2);const t=termsOf(C,{poll:1});terms=(t.x.P||[]).filter(x=>x[0]!=="Campaign money").map(x=>[x[0],+x[1].toFixed(2)]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,4);}}catch(e){}
    return {q:G.n.q,off:G.off,camp:C?C.k:null,ph:C&&C.ph||null,cash:Math.round(G.cash||0),cap:G.cap,
      appr:appr(),nid:Math.round(pwNid()),fav:Math.round(pwFavAmong()),poll,terms,
      acc:(me.acc||[]).length,eff:me.eff||{},trk:+(G.trk||0).toFixed(2),held:!!me.held,
      nr:me.nr||null,car:(me.car||[]).slice(-2).map(x=>[x.q,x.t])};
  })()`);
}

function runJob(job) {
  const S = STRATEGIES[job.strategy];
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: S.controlled });
  const elx = Number(arg.elx || 0);
  if (elx) bot.g.run(`var ELX=${elx}`);
  const trace = [], elections = [];
  const t0 = Date.now();
  if (S.setup) S.setup(bot);
  let lastEn = null;
  for (let i = 0; i < job.q && !bot.dead && !bot.crashed; i++) {
    try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + job.strategy, e); }
    const beforeE = bot.m.elections.length;
    const pre = bot.call("pre", `(()=>{if(G.n.q%4!==2)return null;const C=G.camp&&!G.camp.dead?G.camp:null;if(!C)return {noCamp:true,off:G.off};let T=null,sh=null,terms=null,dirT=null;try{const t=termsOf(C,{poll:1});sh=+t.x.sh.toFixed(2);terms=(t.x.P||[]).filter(x=>x[0]!=="Campaign money").map(x=>[x[0],+x[1].toFixed(2)]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));dirT={nid:+cs(C,t.D).nid.toFixed(1),fav:+cs(C,t.D).fav.toFixed(1),gnd:+cs(C,t.D).gnd.toFixed(1),ad:+cs(C,t.D).ad.toFixed(1),end:+cs(C,t.D).end.toFixed(2)};const r=cs(C,t.R);dirT.R={nid:+r.nid.toFixed(1),fav:+r.fav.toFixed(1),gnd:+r.gnd.toFixed(1),ad:+r.ad.toFixed(1),end:+r.end.toFixed(2)}}catch(e){}return {k:C.k,yr:C.yr,ph:C.ph,sh,terms,D:T&&T.D&&{nm:T.D.nm,p:T.D.p},R:T&&T.R&&{nm:T.R.nm,p:T.R.p},seat:C.seat&&{nm:C.seat.nm,p:C.seat.p},appr:appr(),nid:Math.round(pwNid()),fav:Math.round(pwFavAmong()),stats:dirT,meOff:G.off};})()`);
    bot.tick();
    if (bot.crashed) break;
    const en = bot.call("en", `G.en ? {yr:G.en.yr,k:G.en.k,w:G.en.w,wp:G.en.wp,pl:G.en.pl,myShare:G.en.myShare,myPoll:G.en.myPoll,names:G.en.names,shares:G.en.shares,sum:G.en.sum} : null`);
    if (bot.m.elections.length > beforeE) {
      const e = bot.m.elections[bot.m.elections.length - 1];
      elections.push({ ...e, endApproval: bot.call("appr", "appr()"), en, pre });
    }
    if (i === job.q - 1 || i % 4 === 0 || (en && en.yr && (!lastEn || lastEn !== en.yr + en.k))) {
      trace.push(snap(bot, i));
      if (en && en.yr) lastEn = en.yr + en.k;
    }
  }
  bot.finish();
  const final = bot.call("final", `(()=>{const me=G.me||{};const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0);
    const pub=(G.pub||[]).map(e=>[e.q,e.k,e.w,e.t]);
    return {heldAny:c,off:G.off,appr:appr(),nid:Math.round(pwNid()),fav:Math.round(pwFavAmong()),trk:+(G.trk||0).toFixed(2),acc:(me.acc||[]).map(a=>a.t),eff:me.eff||{},car:me.car||[],nr:me.nr||null,pub:pub.slice(0,25)};})()`);
  if (final) { final.office = OFFICES[final.off]; if (final.off == null) final.off = -1; }
  for (const t of trace) t.office = OFFICES[t.off];
  return { job, ms: Date.now() - t0, crashed: !!bot.crashed, errors: bot.errors.slice(0, 3).map(e => e.actual),
    decisions: bot.m.decisions, actions: bot.m.actions, bills: bot.m.bills, snaps: bot.m.snaps || {}, final, trace, elections };
}

const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
const set = arg.set || "holdout", jobs = JOBS[set];
if (!jobs) throw Error("Unknown set: " + set);
const out = jobs.map(job => { const r = runJob(job); process.stderr.write(`done ${r.job.strategy}/${r.job.st}/${r.job.pt}/${r.job.sd} held=${r.final && r.final.heldAny} appr=${r.final && r.final.appr} won=${r.elections.filter(e => e.won).length} lost=${r.elections.filter(e => !e.won).length}\n`); return r; });
if (arg.out) fs.writeFileSync(arg.out, JSON.stringify({ when: new Date().toISOString(), node: process.version, set, results: out }, null, 1) + "\n");
else process.stdout.write(JSON.stringify({ when: new Date().toISOString(), node: process.version, set, results: out }, null, 1) + "\n");
