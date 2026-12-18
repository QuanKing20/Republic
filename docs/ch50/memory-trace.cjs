"use strict";
// CH50 read-only memory/career trace for one preregistered case and one player arm.
// Usage: node docs/ch50/memory-trace.cjs <case> <bot|desktop> <out.json>
// Wraps remember(), prunePool() and the player's call()/file() for observation only.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies"));
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot"));
const { DesktopBot } = require(path.join(ROOT, "tools/qa/play/desktop-bot"));
const CASES = {
  OH: ["ascender", "OH", "D", 9001, 64],
  TX: ["networker", "TX", "R", 122, 64],
  FL: ["networker", "FL", "R", 174, 64],
};
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const [, , caseKey, arm, outFile, nArg] = process.argv;
if (!CASES[caseKey] || !["bot", "desktop"].includes(arm) || !outFile) {
  console.error("usage: node docs/ch50/memory-trace.cjs <OH|TX|FL> <bot|desktop> <out.json> [quarters]");
  process.exit(2);
}
const [strategy, st, pt, sd, nDefault] = CASES[caseKey];
const n = nArg == null ? nDefault : +nArg;
const S = STRATEGIES[strategy];
const Player = arm === "desktop" ? DesktopBot : Bot;
const b = new Player({ st, pt, sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "ch50-" + caseKey + "-" + arm });
if (arm === "desktop" && !(b instanceof DesktopBot)) throw Error("desktop arm is not DesktopBot");

// ---- observation hooks inside the VM context (no behaviour change) ----
b.g.ctx.__ch50 = { calls: [], prunes: [], origRemember: null, origPrune: null };
b.g.run(`(()=>{
  __ch50.origRemember = remember;
  remember = function(m,k,w,t,bid){
    const before = m && m.mem ? m.mem.length : 0;
    const st = String(new Error().stack || "").split("\\n").slice(1,5).map(s=>s.trim().replace(/^at /,""));
    let owner = null;
    try { owner = m ? {id:m.id, p:m.p, nm:m.nm, P:!!m.P} : null } catch(e) {}
    const r = __ch50.origRemember.apply(this, arguments);
    const after = m && m.mem ? m.mem.length : 0;
    __ch50.calls.push({q:G.n.q, owner, k, w, t:String(t||"").slice(0,160), bid:bid||0, before, after, trimmed:before>=100, stack:st});
    return r;
  };
  __ch50.origPrune = prunePool;
  prunePool = function(){
    const p = pool(), pre = {};
    for (const id in p) pre[id] = (p[id].mem||[]).length;
    const r = __ch50.origPrune.apply(this, arguments);
    const cleared = [];
    for (const id in pre) { const now = (p[id].mem||[]).length; if (pre[id] > 0 && now === 0) cleared.push({id:+id, had:pre[id], out:p[id].out||null, hi:p[id].hi||0, rv:!!p[id].rv}); }
    if (cleared.length) __ch50.prunes.push({q:G.n.q, cleared});
    return r;
  };
})()`);

// ---- per-quarter rows and decision log ----
const rows = [], actions = [], attempts = [];
const snap = () => {
  const s = b.g.run(`(()=>{
    let mem=0,vote=0,help=0,other=0,withMem=0,activeMem=0,retiredMem=0;
    for(const m of Object.values(G.pool||{})){
      const L=(m.mem||[]).length; if(!L) continue; mem+=L; withMem++;
      if(m.out&&!m.now) retiredMem+=L; else activeMem+=L;
      for(const e of m.mem){ if(e.k==='vote') vote++; else if(e.k==='help') help++; else other++; }
    }
    return {q:G.n.q, off:G.off, run:G.run, cash:G.cash, cap:G.cap, R:R,
      camp:G.camp?{k:G.camp.k, ph:G.camp.ph, yr:G.camp.yr, dead:!!G.camp.dead}:null,
      mem, vote, help, other, withMem, activeMem, retiredMem,
      people:Object.keys(G.pool||{}).length,
      bills:G.bills.length, done:G.done.length, arch:(G.arch||[]).length,
      inbox:G.inbox.length, openInbox:G.inbox.filter(i=>i.st==='open').length,
      laws:(G.me.acc||[]).length, deck:((G.deck||[]).length),
      calls:__ch50.calls.length, prunes:__ch50.prunes.length};
  })()`);
  const txt = b.g.run("saveText()");
  s.saveSha = sha(txt);
  return s;
};
rows.push({ phase: "start", ...snap() });

// record call results without altering them
const origCall = b.call.bind(b);
b.call = function (where, code, data) {
  let res;
  if (arguments.length === 3) res = origCall(where, code, data); else res = origCall(where, code);
  if (/^(inboxAct|sxDo|climb|declare|campaign|relationships|prepare|fund|file|draft)/.test(where)) {
    let brief = res;
    try { const j = JSON.stringify(res); brief = j && j.length > 300 ? j.slice(0, 300) : res; } catch (e) { brief = String(res); }
    actions.push({ q: b.g.run("G.n.q"), where, result: brief === undefined ? null : brief });
  }
  return res;
};
const origFile = b.file;
b.file = function (text, title) {
  const pre = this.g.run("({q:G.n.q, off:G.off, eligible:introOpts(), ICH, cap:G.cap, R})");
  const ok = origFile.call(this, text, title);
  let post = {};
  try { post = this.g.run("({after:ICH, capAfter:G.cap, analyzed:(typeof DR!=='undefined'&&DR&&DR.ch)||null, reason:String(typeof msg==='string'?msg:'').slice(0,180)})"); } catch (e) {}
  attempts.push({ ...pre, title, ok, ...post });
  return ok;
};

for (let i = 0; i < n; i++) {
  const qBefore = b.q;
  S.quarter(b, i);
  // ascender closes election night outside tick, as in CH45 trace.cjs and runtime-budget.test.js
  if (strategy === "ascender") b.call("en", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
  b.tick();
  if (strategy === "ascender") b.call("en", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
  rows.push({ phase: "q" + (qBefore + 1), ...snap() });
}
if (b.errors.length) throw Error("player errors: " + JSON.stringify(b.errors.slice(0, 2)));

// ---- end summary: people roles, records, producer sites, dedup, aging ----
const end = b.g.run(`(()=>{
  const active={}; for(const c of CHALL){ try{ for(const m of members(c)){ if(!m.P) active[m.id]=c; } }catch(e){} }
  const exec={}; try{ if(G.gov&&G.gov.id!=null&&!G.gov.P) exec[G.gov.id]='governor'; if(G.pres&&G.pres.id!=null&&!G.pres.P) exec[G.pres.id]='president'; }catch(e){}
  // Complete roster: G.pool plus current chamber/executive objects (active members need not be in G.pool).
  const map=new Map();
  for(const id in (G.pool||{})){ const m=G.pool[id]; map.set(m.id,{m, inPool:true}); }
  for(const c of CHALL){ try{ for(const m of members(c)){ if(!m.P&&!map.has(m.id)) map.set(m.id,{m, inPool:false}); } }catch(e){} }
  try{ for(const m of [G.gov,G.pres,G.me]) if(m&&m.id!=null&&!m.P&&!map.has(m.id)) map.set(m.id,{m, inPool:false}); }catch(e){}
  const people=[];
  for(const {m,inPool} of map.values()){
    const mem=m.mem||[]; if(!mem.length) continue;
    const role = m.id===0 ? 'player' : active[m.id] ? 'chamber:'+active[m.id] : exec[m.id] ? exec[m.id] : (m.out&&!m.now) ? 'retired:'+(m.out.how||'other') : inPool&&m.out ? 'retired:'+(m.out.how||'other') : 'other';
    people.push({id:m.id, nm:m.nm, p:m.p, role, inPool, hi:m.hi||0, out:m.out||null, rv:!!m.rv, mem});
  }
  const poolRows=[]; for(const id in (G.pool||{})) for(const e of (G.pool[id].mem||[])) poolRows.push({owner:+id,e});
  const kinds={}; for(const p of people) for(const e of p.mem) kinds[e.k]=(kinds[e.k]||0)+1;
  const poolKinds={}; for(const r of poolRows) poolKinds[r.e.k]=(poolKinds[r.e.k]||0)+1;
  return {q:G.n.q, R, saveBytes:saveText().length, people, kinds, total:Object.values(kinds).reduce((a,b)=>a+b,0), poolTotal:poolRows.length, poolKinds,
    hl:HL, poolCount:Object.keys(G.pool||{}).length, rosterCount:map.size, errs:b_errs};
})()`.replace("b_errs", JSON.stringify(b.errors)));
end.saveSha = sha(b.g.run("saveText()"));

// host-side producer/site analysis
const calls = b.g.ctx.__ch50.calls.map(c => {
  const frames = c.stack || [];
  const nonWrapper = frames.find(f => !/evalmachine/.test(f) && !/^remember[ (@]/.test(f) && !/^at remember/.test(f));
  const src = nonWrapper || frames[0] || "unknown";
  const m = /([a-z0-9]+\.js:\d+)/i.exec(src);
  return { q: c.q, ownerId: c.owner ? c.owner.id : null, k: c.k, w: c.w, t: c.t, bid: c.bid, trimmed: c.trimmed, dropped: c.trimmed ? Math.max(0, c.before + 1 - c.after) : 0, site: m ? m[1] : src, stackTop: frames.join(" <- ") };
});
const byKindSite = {};
for (const c of calls) {
  const key = c.k + "|" + c.site;
  (byKindSite[key] || (byKindSite[key] = { kind: c.k, site: c.site, calls: 0, droppedByTrim: 0 })).calls++;
  byKindSite[key].droppedByTrim += c.dropped;
}
const producesByKind = {};
for (const c of calls) producesByKind[c.k] = (producesByKind[c.k] || 0) + 1;

// dedup and aging on final records
// dedup/aging use the pool-only records measured by tests/runtime-budget.test.js
const recs = [];
for (const p of end.people) if (p.inPool) for (const e of p.mem) recs.push({ owner: p.id, ownerRole: p.role, ownerParty: p.p, ownerHi: p.hi, retired: p.role.startsWith("retired:"), outQ: p.out ? p.out.q : null, ...e });
const HL = { vote: 10, help: 12, slight: 12, betray: 30, kept: 20, sw: 20, end: 12, note: 8, met: 6 };
const wt = e => e.w * Math.pow(.5, (end.q - e.q) / (HL[e.k] || 10));
const exactKey = r => r.owner + "|" + JSON.stringify({ q: r.q, k: r.k, w: r.w, t: r.t, b: r.b });
const exactMap = new Map();
for (const r of recs) { const k = exactKey(r); const a = exactMap.get(k) || []; a.push(r); exactMap.set(k, a); }
const exactDuplicates = [...exactMap.values()].filter(a => a.length > 1);
const semanticMap = new Map();
for (const r of recs) {
  const k = [r.owner, r.k, r.b, r.t, r.w].join("|");
  const a = semanticMap.get(k) || []; a.push(r); semanticMap.set(k, a);
}
const sameEventGroups = [...semanticMap.values()].filter(a => a.length > 1);
const voteByBill = new Map();
for (const r of recs) if (r.k === "vote" || r.k === "help") {
  const k = [r.owner, r.k, r.b].join("|");
  const a = voteByBill.get(k) || []; a.push(r); voteByBill.set(k, a);
}
const repeatedVoteHelpBill = [...voteByBill.values()].filter(a => a.length > 1 && a[0].b !== 0);
const repeatedVoteHelpNoBill = [...voteByBill.values()].filter(a => a.length > 1 && a[0].b === 0);
const ageBuckets = { "0-3": 0, "4-11": 0, "12-27": 0, "28-59": 0, "60+": 0 };
let wtSum = 0, low05 = 0, low01 = 0, negSmall = 0, retiredOld28 = 0, retiredOld28Recs = [], noBill = 0;
for (const r of recs) {
  const age = end.q - r.q;
  if (age <= 3) ageBuckets["0-3"]++; else if (age <= 11) ageBuckets["4-11"]++; else if (age <= 27) ageBuckets["12-27"]++; else if (age <= 59) ageBuckets["28-59"]++; else ageBuckets["60+"]++;
  const w = Math.abs(wt(r)); wtSum += w;
  if (w < .05) low05++; if (w < .01) low01++; if (w < .01 && Math.abs(r.w) <= 1) negSmall++;
  if (!r.b) noBill++;
  if (r.retired && r.outQ != null && end.q - r.outQ > 28) { retiredOld28++; retiredOld28Recs.push({ owner: r.owner, k: r.k, w: r.w, q: r.q }); }
}
const roleCounts = {};
for (const p of end.people) {
  const key = p.role.startsWith("retired:") ? "retired:" + (p.out ? p.out.how || "other" : "other") : p.role;
  const o = roleCounts[key] || (roleCounts[key] = { people: 0, records: 0, vote: 0, help: 0, other: 0 });
  o.people++;
  for (const e of p.mem) { o.records++; if (e.k === "vote") o.vote++; else if (e.k === "help") o.help++; else o.other++; }
}
const trimEvents = calls.filter(c => c.trimmed);
const pruneCleared = b.g.ctx.__ch50.prunes.map(p => ({ q: p.q, people: p.cleared.length, records: p.cleared.reduce((a, x) => a + x.had, 0) }));
const produced = calls.length, droppedTrim = calls.reduce((a, c) => a + c.dropped, 0), droppedPrune = pruneCleared.reduce((a, p) => a + p.records, 0);
const out = {
  schema: "republic-ch50-memory-trace/1",
  generatedAt: new Date().toISOString(),
  node: process.version, v8: process.versions.v8, platform: process.platform, osRelease: require("node:os").release(), arch: process.arch,
  case: { key: caseKey, strategy, st, pt, sd, n, arm, player: Player.name },
  source: { remember: "src/office.js:10", prunePool: "src/campaign.js:18" },
  rows, attempts, actions: actions.filter(a => !/^fund$/.test(a.where) || a.q % 8 === 0),
  end: { q: end.q, R: end.R, saveSha: end.saveSha, saveBytes: end.saveBytes, poolCount: end.poolCount, rosterCount: end.rosterCount, total: recs.length, poolTotal: end.poolTotal, poolKinds: end.poolKinds, fullRosterTotal: end.total, fullRosterKinds: end.kinds, roleCounts,
    producerByKind: producesByKind, producerByKindSite: Object.values(byKindSite).sort((a, b) => b.calls - a.calls), recordCounts: { produced, droppedByTrim: droppedTrim, droppedByPrune: droppedPrune, retainedPool: recs.length, retainedFullRoster: end.total, producedNetOfDrops: produced - droppedTrim - droppedPrune, unmatchedCalls: produced - droppedTrim - droppedPrune - end.total },
    trim: { events: trimEvents.length, dropped: droppedTrim, people: [...new Set(trimEvents.map(t => t.ownerId))], capRule: "remember(): >100 -> keep top 70 by |wt|, then sort by q" },
    prune: { events: pruneCleared, people: pruneCleared.reduce((a, p) => a + p.people, 0), dropped: droppedPrune, rule: "prunePool(): pool person out.q < q-28 and no hi>=2/now/|w|>1/rv -> mem=[]" },
    dedup: { exactDuplicateGroups: exactDuplicates.length, exactExtraRecords: exactDuplicates.reduce((a, g) => a + g.length - 1, 0), exactExamples: exactDuplicates.slice(0, 5).map(g => ({ owner: g[0].owner, rec: { q: g[0].q, k: g[0].k, w: g[0].w, t: g[0].t, b: g[0].b }, count: g.length })),
      sameEventGroups: sameEventGroups.length, sameEventExtraRecords: sameEventGroups.reduce((a, g) => a + g.length - 1, 0),
      sameEventSameQuarterGroups: sameEventGroups.filter(g => new Set(g.map(r => r.q)).size === 1).length,
      sameEventCrossQuarterGroups: sameEventGroups.filter(g => new Set(g.map(r => r.q)).size > 1).length,
      sameEventExamples: sameEventGroups.slice().sort((a, b) => b.length - a.length).slice(0, 8).map(g => ({ owner: g[0].owner, k: g[0].k, w: g[0].w, t: g[0].t, b: g[0].b, count: g.length, quarters: g.map(r => r.q) })),
      repeatedVoteHelpSameBillGroups: repeatedVoteHelpBill.length, repeatedVoteHelpSameBillExtra: repeatedVoteHelpBill.reduce((a, g) => a + g.length - 1, 0),
      repeatedVoteHelpSameBillExamples: repeatedVoteHelpBill.slice().sort((a, b) => b.length - a.length).slice(0, 6).map(g => ({ owner: g[0].owner, k: g[0].k, t: g[0].t, b: g[0].b, count: g.length, quarters: g.map(r => r.q) })),
      repeatedVoteHelpNoBillGroups: repeatedVoteHelpNoBill.length, repeatedVoteHelpNoBillExtra: repeatedVoteHelpNoBill.reduce((a, g) => a + g.length - 1, 0) },
    aging: { ageBuckets, noBillRecords: noBill, absDecayedWeightSum: +wtSum.toFixed(2), absWtBelow005: low05, absWtBelow001: low01, absWtBelow001AndRawLE1: negSmall, retiredBeyond28qRecords: retiredOld28, retiredBeyond28qExamples: retiredOld28Recs.slice(0, 5) } }
};
fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify({ case: caseKey, arm, node: process.version, q: end.q, total: end.total, vote: end.kinds.vote || 0, help: end.kinds.help || 0, produced, droppedByTrim: droppedTrim, droppedByPrune: droppedPrune, saveSha: end.saveSha, attempts: attempts.length, okAttempts: attempts.filter(a => a.ok).length }));
