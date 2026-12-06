"use strict";
// Career audit: play whole careers with a chosen strategy and report what actually happened — not test verdicts.
// Usage:
//   node tools/qa/lab/career-audit.js --strategies=legislator,statesman,strategist --st=OH --pt=D --seeds=3,8,12 --q=40
//   node tools/qa/lab/career-audit.js --json > audit.json
// Every number comes from the real game after real (simulated) play through the interface functions. Nothing is injected
// and no outcome is forced; a career that loses its seat is reported as lost.
const { Bot } = require("../play/bot");
const { STRATEGIES } = require("../play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const list = (x, d) => String(x || d).split(",").filter(Boolean);

function snapshot(bot) {
  return bot.call("audit.state", `(()=>{
    const st={};
    for(const b of G.bills) if(b.sp&&b.sp.id==0&&!b.req) st[b.id]={st:b.st,att:+(b.att||0).toFixed(2),cm:b.cm||"",am:b.am||0,att2:Math.round((b.att||0)*10)};
    const dead=G.done.concat(G.arch||[]).filter(b=>b.sp&&b.sp.id==0&&!b.req);
    return {q:G.n.q,off:G.off,cap:G.cap,max:slotMax(),cash:G.cash,live:st,
      filed:G.done.concat(G.arch||[],G.bills).filter(b=>b.sp&&b.sp.id==0&&!b.req).length,
      dead:dead.length, laws:(G.me.acc||[]).length,
      deals:G.dl.map(d=>({st:d.st,k:d.k,by:d.by})),
      openInbox:openI().length,decisions:(G.dig||[]).length,
      camp:G.camp&&!G.camp.dead?{k:G.camp.k,ph:G.camp.ph}:null, run:G.run,
      enactedNames:(G.me.acc||[]).map(a=>a.t)}})()`);
}

function failures(bot) {
  return bot.call("audit.dead", `(()=>G.done.concat(G.arch||[]).filter(b=>b.sp&&b.sp.id==0&&!b.req&&b.st=="dead").map(b=>({t:b.t,why:b.why||"",p:(b.p||[]).map(x=>x.t).join("+"),def:b.def||0})))()`) || [];
}

function run(spec) {
  const S = STRATEGIES[spec.strategy];
  if (!S) throw new Error("unknown strategy " + spec.strategy);
  const bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${spec.strategy}/${spec.st}/${spec.pt}/${spec.sd}`, controlled: S.controlled });
  const Q = spec.q || 40;
  const m = { strategy: spec.strategy, st: spec.st, pt: spec.pt, sd: spec.sd, quarters: 0, cash: [], cashInYear: [], laws: 0, filed: 0, dead: 0, elections: [], won: 0, lost: 0, deals: {}, actions: {}, slotUse: 0, idleSlots: 0, slotQuarters: 0, unproductive: 0, billTransitions: 0, failureCauses: {}, repeatedFiling: 0, offices: [], lessons: [] };
  if (S.setup) S.setup(bot);
  let prev = snapshot(bot) || {};
  let prevLive = prev.live || {};
  let prevDead = 0, prevFiled = 0, prevLaws = 0;
  const sigSeen = new Set();
  for (let i = 0; i < Q && !bot.crashed; i++) {
    try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + spec.strategy, e); }
    bot.tick();
    const s = snapshot(bot);
    if (!s) break;
    m.quarters++;
    m.cash.push(+s.cash.toFixed(1));
    m.slotQuarters++; m.idleSlots += Math.max(0, s.cap || 0) / Math.max(1, s.max || 1);
    // bill stage changes are the real "progress" signal
    let transp = 0;
    for (const id in s.live) { const a = prevLive[id], n = s.live[id]; if (!a || a.st !== n.st) transp++; }
    m.billTransitions += transp;
    if (s.filed > prevFiled) {
      const sig = bot.call("audit.sig", `(()=>G.done.concat(G.arch||[],G.bills).filter(b=>b.sp&&b.sp.id==0&&!b.req).map(b=>provSig(b.p)))()`) || [];
      for (const x of sig.slice(Math.max(0, sig.length - (s.filed - prevFiled)))) { if (sigSeen.has(x)) m.repeatedFiling++; sigSeen.add(x); }
    }
    if (s.dead > prevDead) m.dead = s.dead;
    if (s.filed > prevFiled) m.filed = s.filed;
    if (s.laws > prevLaws) m.laws = s.laws;
    if (!transp && s.decisions === (prev.decisions || 0) && (s.cap || 0) > 0 && !s.camp) m.unproductive++;
    prevLive = s.live; prevDead = s.dead; prevFiled = s.filed; prevLaws = s.laws; prev = s;
    const en = bot.call("en", "G.en&&{yr:G.en.yr,k:G.en.k,pl:G.en.pl,w:G.en.w,seen:G.en.seen}");
    if (en && en.yr && en.pl) {
      if (!m.elections.some(e => e.yr === en.yr && e.k === en.k)) {
        const won = en.w === bot.cfg.nm;
        m.elections.push({ yr: en.yr, k: en.k, won });
        if (won) m.won++; else m.lost++;
        m.cashInYear.push({ yr: en.yr, won, cash: s.cash });
      }
      if (!en.seen) bot.call("enClose", "(()=>{try{enSkip();enClose()}catch(e){}})()");
    }
  }
  if (!bot.crashed) {
    const f = failures(bot);
    for (const x of f) {
      const w = String(x.why);
      const cause = /Stalled in the|Never reached the floor/.test(w) ? "stall" : /Committee (tied|voted)/.test(w) ? "committee" :
        /cloture|filibuster/i.test(w) ? "filibuster" : /Veto sustained/.test(w) ? "veto" : /floor/.test(w) ? "floor" : "other";
      m.failureCauses[cause] = (m.failureCauses[cause] || 0) + 1;
    }
    const de = bot.call("audit.deals", `(()=>{const o={};for(const d of G.dl)o[d.st]=(o[d.st]||0)+1;return o})()`) || {};
    m.deals = de;
    m.actions = bot.m.actions; m.neg = bot.m.neg || null;
    m.idleSlots = bot.m.idleSlots; m.slotQuarters = bot.m.slotQuarters;
    m.slotUse = +(1 - bot.m.idleSlots / Math.max(1, bot.m.slotQuarters)).toFixed(2);
    m.finalOffice = bot.lastOff; m.officeNames = (bot.m.office || []).map(o => o.name);
    m.finalCash = +bot.call("cash", "G.cash") || 0;
    m.lessons = bot.m.lessons || [];
    m.decisionsTotal = bot.m.decisions.n;
    m.errors = bot.errors.map(e => e.actual.slice(0, 160));
  }
  m.crashed = !!bot.crashed;
  return m;
}

function report(rows) {
  const pct = (a, b) => b ? Math.round(100 * a / b) + "%" : "-";
  const line = (a, w) => String(a).padEnd(w).slice(0, w);
  const head = ["strategy", "seed", "office", "laws", "filed", "dead", "deals(kept/open)", "cash", "wins", "actions", "slots", "idleQ", "causes"];
  const out = [head.map((h, i) => line(h, [16, 5, 12, 4, 6, 4, 17, 6, 5, 7, 6, 6, 26][i])).join(" ")];
  for (const r of rows) {
    const kept = r.deals.kept || 0, open = r.deals.open || 0;
    out.push([
      line(r.strategy, 16), line(r.sd, 5), line(r.officeNames && r.officeNames.length ? r.officeNames[r.officeNames.length - 1] : "-", 12),
      line(r.laws, 4), line(r.filed, 6), line(r.dead, 4), line(`${kept}/${open}`, 17),
      line(r.finalCash, 6), line(`${r.won}/${r.won + r.lost}`, 5), line(Object.values(r.actions || {}).reduce((a, b) => a + b, 0), 7),
      line(pct(1 - r.slotUse, 1) === "-" ? "-" : Math.round(r.slotUse * 100) + "%", 6), line(r.unproductive, 6),
      line(Object.entries(r.failureCauses || {}).map(([k, v]) => `${k}:${v}`).join(","), 26),
    ].join(" "));
  }
  return out.join("\n");
}

const seeds = list(opt.seeds, "3,8,12").map(Number);
const states = list(opt.st, "OH");
const parties = list(opt.pt, "D");
const strategies = list(opt.strategies, "legislator,statesman,strategist");
const rows = [];
for (const strategy of strategies) for (const st of states) for (const pt of parties) for (const sd of seeds) {
  if (opt.verbose) console.error(`running ${strategy} ${st} ${pt} ${sd}...`);
  rows.push(run({ strategy, st, pt, sd, q: +(opt.q || 40) }));
}
if (opt.json) console.log(JSON.stringify(rows, null, 2));
else {
  console.log(report(rows));
  const by = {};
  for (const r of rows) (by[r.strategy] = by[r.strategy] || []).push(r);
  console.log("\nsummary");
  for (const [k, rs] of Object.entries(by)) {
    const laws = rs.reduce((a, r) => a + r.laws, 0), filed = rs.reduce((a, r) => a + r.filed, 0), dead = rs.reduce((a, r) => a + r.dead, 0);
    const de = rs.reduce((a, r) => a + (r.deals.kept || 0) + (r.deals.open || 0) + (r.deals.broken || 0), 0);
    const won = rs.reduce((a, r) => a + r.won, 0), el = rs.reduce((a, r) => a + r.won + r.lost, 0);
    const act = rs.reduce((a, r) => a + Object.values(r.actions || {}).reduce((x, y) => x + y, 0), 0);
    console.log(`${k.padEnd(18)} laws ${laws}/${filed} filed, ${dead} dead, deals ${de}, elections ${won}/${el}, actions ${act}, repeat-filings ${rs.reduce((a, r) => a + r.repeatedFiling, 0)}`);
  }
}
