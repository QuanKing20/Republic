"use strict";
// Matched natural-career benchmark (career progression ownership). Plays the real game through the scripted players in tools/qa/play (no state edits),
// samples every career at 64, 120 and 200 quarters and writes one JSON record per career, so two builds can be compared on exactly the same
// strategy x state x party x seed matrix.
//   node tools/career-bench.js run --out=bench.json [--strategies=climber,networker,statesman,strategist] [--seeds=12] [--q=200] [--workers=3] [--sd0=100]
//   node tools/career-bench.js table bench.json [other.json]     (funnel table, or a matched before/after comparison)
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path");
const HORIZONS = [64, 120, 200];
const MATRIX = [["OH", "D"], ["TX", "R"], ["NE", "D"], ["CA", "R"], ["VT", "D"], ["FL", "R"], ["NH", "R"], ["WA", "D"], ["KY", "R"], ["NY", "D"], ["PA", "R"], ["MI", "D"]];
// seniority of an office for "how high did this career get" (State House < State Senate < U.S. House < U.S. Senate < Governor < President)
const RANK = { "-1": 0, 0: 1, 3: 2, 4: 3, 5: 4, 1: 5, 2: 6 }, RNAME = ["Citizen", "State House", "State Senate", "U.S. House", "U.S. Senate", "Governor", "President"];

function one(job) {
  const { Bot } = require("./qa/play/bot"), { STRATEGIES } = require("./qa/play/strategies"), S = STRATEGIES[job.strategy];
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: S.controlled });
  const snaps = {}, t0 = Date.now(); if (S.setup) S.setup(bot);
  const snap = q => {
    const m = bot.m, top = Math.max(0, ...m.office.map(o => RANK[o.off] || 0)), first = {};
    for (const o of m.office) if (!(o.name in first)) first[o.name] = o.q;
    const won = m.elections.filter(e => e.won), lost = m.elections.filter(e => !e.won);
    const st = bot.state() || {};
    // how many offices the player holds at once (chambers by their seated flag plus the two executives). A career must
    // never hold two; the holdout gate reads this from a snapshot instead of trusting the election path.
    const held = bot.call("held", `(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0)})()`);
    // Long-career cost: the stored game is what a player saves and reloads, so its size and the people pool are measured at every horizon.
    const store = bot.call("store", `(()=>{const t=saveText();return {kb:Math.round(t.length/1024),people:Object.keys(pool()).length,bills:G.bills.length,done:G.done.length,arch:(G.arch||[]).length,news:G.news.length}})()`);
    snaps[q] = { top, topName: RNAME[top], now: m.office.length ? m.office[m.office.length - 1].name : "?", first, held, cash: Math.round(st.cash || 0), store, elections: m.elections.length, won: won.length, lost: lost.length,
      wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office), age: st.age, bills: { ...m.bills }, funnel: JSON.parse(JSON.stringify(m.funnel || {})), ladder: JSON.parse(JSON.stringify(m.ladder || {})), errors: bot.errors.length, errs: bot.errors.slice(0, 2).map(e => e.actual) };
  };
  // per-race record: the player's terms in the last quarter before each election, joined with the result (so losses can be explained by term)
  const races = [], last = {};
  const watch = () => { const c = bot.call("camp", `(()=>{const C=G.camp;if(!C||C.dead)return null;let T;try{T=termsOf(C,{poll:1})}catch(e){return null}const sh=shareOf(C,{poll:1}),me=G.me;
 // mine is false once a primary is lost: the campaign object lives until November, but the poll is then the
 // nominees' race. Without this flag a poll of someone else's general election was read as the player's own (18
 // apparent sure-thing losses, all primary losses, in the first 30-career audit).
 // An independent is not a party share: the game's own campaign card reads V.I for them, so the bench must too
 // (reading the two-party share as an independent's produced 12 more false leads in the second run).
 const ind=C.ind===me;
 // Three-way race: the game's card reads V[your party] (or V.I for you as the independent), never the two-party share.
 const share=C.ind?(ind?sh.V.I:sh.V[me.p])*100:(me.p=="D"?sh.sh:100-sh.sh);
 return {k:C.k,yr:C.yr,ph:C.ph,fl:C.fl,ind,three:!!C.ind,mine:!!(C.nom[me.p]===me||ind),cash:Math.round(G.cash),myShare:+(share||0).toFixed(1),terms:T.x.P.map(x=>[x[0],+(+x[1]*(me.p=="D"?1:-1)).toFixed(2)]),age:plAge(),yrs:+G.yrs.toFixed(1)}})()`); if (c) last[c.k + c.yr] = c; };
  for (let i = 0; i < job.q && !bot.dead && !bot.crashed; i++) {
    try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + job.strategy, e); }
    if (job.races) watch();
    const nE = bot.m.elections.length; bot.tick(); if (bot.crashed) break;
    if (job.races && bot.m.elections.length > nE) { const e = bot.m.elections[bot.m.elections.length - 1], w = last[e.office + e.yr]; races.push({ office: e.office, yr: e.yr, won: e.won, q: e.q, pre: w || null, res: bot.call("enShare", "G.en&&G.en.myShare!=null?+G.en.myShare.toFixed(1):null") }); }
    if (HORIZONS.includes(i + 1)) snap(i + 1);
  }
  // Endurance: the stored career must still save and reload identically at the last quarter, and the round trip must stay quick.
  const roundTrip = job.saveAt ? bot.call("rt", `(()=>{const t=saveText(),t0=Date.now(),ok=loadText(t);return {ok:!!ok,same:saveText()===t,ms:Date.now()-t0,kb:Math.round(t.length/1024)}})()`) : null;
  bot.finish(); if (!snaps[job.q]) snap(job.q);
  return { job, ms: Date.now() - t0, crashed: !!bot.crashed, snaps, races, roundTrip, errors: bot.errors.slice(0, 3).map(e => e.actual) };
}

function run(opt) {
  const strategies = (opt.strategies || "climber,networker,statesman,strategist").split(","), n = +opt.seeds || 12, q = +opt.q || 200, sd0 = +opt.sd0 || 100, W = +opt.workers || 3, jobs = [];
  for (const s of strategies) for (let i = 0; i < n; i++) { const [st, pt] = MATRIX[i % MATRIX.length]; jobs.push({ strategy: s, st, pt, sd: sd0 + i * 13 + s.length, q, races: !!opt.races }); }
  const out = [], queue = jobs.slice(); let active = 0, done = 0;
  return new Promise(res => {
    const next = () => {
      while (active < W && queue.length) { const j = queue.shift(); active++;
        const c = cp.spawn(process.execPath, [__filename, "--job=" + JSON.stringify(j)], { stdio: ["ignore", "pipe", "inherit"] }); let buf = "";
        c.stdout.on("data", d => buf += d);
        c.on("close", code => { active--; done++; try { out.push(JSON.parse(buf.split("\n").filter(Boolean).pop())); } catch (e) { out.push({ job: j, failed: true, code }); }
          process.stderr.write(`\r${done}/${jobs.length} careers `); next(); }); }
      if (!active && !queue.length) res(out);
    }; next();
  }).then(r => { fs.writeFileSync(opt.out || "bench.json", JSON.stringify({ when: new Date().toISOString(), commit: (() => { try { return cp.execSync("git rev-parse HEAD", { cwd: __dirname }).toString().trim(); } catch (e) { return "?"; } })(), args: opt, results: r }, null, 1)); process.stderr.write("\n"); return r; });
}

/** summary lines per horizon: share of careers that held each office, plus won/lost counts */
function summarize(results, hz) {
  const ok = results.filter(r => r.snaps && r.snaps[hz]), by = {}; const N = ok.length;
  const held = k => ok.filter(r => r.snaps[hz].first[k] != null).length;
  for (const s of new Set(ok.map(r => r.job.strategy))) { const sub = ok.filter(r => r.job.strategy === s); by[s] = { n: sub.length, top: RNAME.map((nm, i) => [nm, sub.filter(r => r.snaps[hz].top >= i).length]) }; }
  return { hz, N, offices: ["State House", "State Senate", "U.S. House", "U.S. Senate", "Governor", "President"].map(k => [k, held(k)]), by,
    higher: ok.filter(r => r.snaps[hz].top >= 2).length, exec: ok.filter(r => r.snaps[hz].first["Governor"] != null).length, pres: ok.filter(r => r.snaps[hz].first["President"] != null).length,
    won: ok.reduce((a, r) => a + r.snaps[hz].won, 0), lost: ok.reduce((a, r) => a + r.snaps[hz].lost, 0), medianAge: (() => { const a = ok.map(r => r.snaps[hz].age).filter(Boolean).sort((x, y) => x - y); return a[a.length >> 1]; })() };
}
function table(file, file2) {
  const A = JSON.parse(fs.readFileSync(file, "utf8")), B = file2 && JSON.parse(fs.readFileSync(file2, "utf8")), L = [];
  for (const hz of HORIZONS) { const a = summarize(A.results, hz), b = B && summarize(B.results, hz);
    L.push(`\n== ${hz} quarters (${a.N} careers${b ? " vs " + b.N : ""}) ==`);
    L.push("office held at least once: " + a.offices.map((o, i) => `${o[0]} ${o[1]}${b ? " / " + b.offices[i][1] : ""}`).join(" | "));
    L.push(`races won/lost: ${a.won}/${a.lost}${b ? " vs " + b.won + "/" + b.lost : ""}; median age ${a.medianAge}${b ? " vs " + b.medianAge : ""}`);
    for (const [s, v] of Object.entries(a.by)) L.push(`  ${s} (n=${v.n}): ` + v.top.slice(1).map(t => `${t[0]} ${t[1]}`).join(", ")); }
  return L.join("\n");
}

const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
if (arg.job) { const r = one(JSON.parse(arg.job)); process.stdout.write(JSON.stringify(r) + "\n"); }
else if (process.argv[2] === "run") run(arg).then(r => console.log(table(arg.out || "bench.json")));
else if (process.argv[2] === "table") console.log(table(process.argv[3], process.argv[4]));
module.exports = { one, summarize, MATRIX, RANK, RNAME, HORIZONS };
