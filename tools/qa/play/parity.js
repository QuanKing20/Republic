"use strict";
// Career action parity: the same career (strategy, state, party, seed) played three ways.
//   direct  - the scripted player exactly as the existing gate runs it
//   shadow  - identical play, but every guarded action is also checked against the controls on screen
//   enforce - actions with no matching control are refused
//   node tools/qa/play/parity.js --strategy=chaos --st=TX --pt=R --sd=302 --q=64 [--out=file.json]
const { Bot } = require("./bot"), { STRATEGIES } = require("./strategies"), { Guard } = require("./ui-guard");

function play(job, mode) {
  const S = STRATEGIES[job.strategy];
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.sd}/${mode}`, controlled: S.controlled });
  const guard = mode === "direct" ? null : new Guard(bot, mode);
  if (S.setup) S.setup(bot);
  const rows = [];
  for (let i = 0; i < job.q && !bot.dead && !bot.crashed; i++) {
    const turn = () => { try { S.quarter(bot, i); } catch (e) { bot.exception("strategy", e); } };
    if (guard) guard.turn(turn); else turn();
    bot.tick();
    if (job.rows) rows.push(bot.call("row", "({q:G.n.q,off:G.off,run:G.run,cash:Math.round(G.cash),cap:G.cap,camp:G.camp&&!G.camp.dead?G.camp.k+':'+G.camp.ph+':'+(G.camp.out||''):null,R:R})"));
  }
  const st = bot.state(), m = bot.m;
  const held = bot.call("held", `(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0)})()`);
  return { mode, held, off: st.off, cash: Math.round(st.cash), q: st.q, won: m.elections.filter(e => e.won).length, lost: m.elections.filter(e => !e.won).length,
    lostOffices: m.elections.filter(e => !e.won).map(e => e.office + e.q), wonOffices: m.elections.filter(e => e.won).map(e => e.office + "@" + e.q),
    errors: bot.errors.length, events: guard ? guard.events : [], summary: guard ? guard.summary() : null, rows };
}
function compare(job) {
  const out = {}; for (const m of ["direct", "shadow", "enforce"]) out[m] = play({ ...job, rows: true }, m);
  const d = out.direct.rows, e = out.enforce.rows; let div = null;
  for (let i = 0; i < Math.min(d.length, e.length) && !div; i++) if (JSON.stringify(d[i]) !== JSON.stringify(e[i])) div = { q: i + 1, direct: d[i], enforce: e[i] };
  const sh = out.shadow.rows.every((r, i) => JSON.stringify(r) === JSON.stringify(d[i]));
  return { job, shadowEqualsDirect: sh, firstDivergence: div, ...out };
}
if (require.main === module) {
  const a = Object.fromEntries(process.argv.slice(2).map(s => s.replace(/^--/, "").split("=")));
  const job = { strategy: a.strategy || "chaos", st: a.st || "TX", pt: a.pt || "R", sd: +a.sd || 302, q: +a.q || 64 };
  const r = compare(job);
  const slim = JSON.parse(JSON.stringify(r)); for (const m of ["direct", "shadow", "enforce"]) { delete slim[m].rows; }
  if (a.out) require("fs").writeFileSync(a.out, JSON.stringify(slim, null, 1));
  const line = x => `${x.mode.padEnd(8)} held=${x.held} off=${x.off} cash=${x.cash} won=${x.won} lost=${x.lost} [${x.lostOffices}] err=${x.errors}`;
  console.log(`${job.strategy}/${job.st}/${job.pt}/${job.sd} q=${job.q}  shadow==direct:${r.shadowEqualsDirect}`);
  for (const m of ["direct", "shadow", "enforce"]) console.log(line(r[m]));
  console.log("unavailable (shadow):", JSON.stringify(Object.fromEntries(Object.entries(r.shadow.summary).filter(([, v]) => v.unavailable).map(([k, v]) => [k, v.unavailable + "/" + (v.unavailable + v.allowed)]))));
  console.log("first divergence:", JSON.stringify(r.firstDivergence));
}
module.exports = { play, compare };
