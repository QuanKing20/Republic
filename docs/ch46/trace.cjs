"use strict";
// CH46 quarter-by-quarter trace for one frozen holdout career, using the unchanged Bot/strategy stack.
// Usage: <node> docs/ch46/trace.cjs <output.json> <strategy> <state> <party> <seed> [quarters]
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), crypto = require("node:crypto");
const { Bot } = require("../../tools/qa/play/bot.js");
const { STRATEGIES } = require("../../tools/qa/play/strategies.js");
const [out, strategy, st, pt, sdRaw, qRaw] = process.argv.slice(2);
if (!out || !strategy) throw Error("Usage: trace.cjs out strategy st pt sd [q]");
const sd = +sdRaw, q = +(qRaw || 64), S = STRATEGIES[strategy];
const bot = new Bot({ st, pt, sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `${strategy}/${st}/${pt}/${sd}`, controlled: S.controlled });
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const rows = [];
if (S.setup) S.setup(bot);
const snap = () => {
  const raw = bot.call("trace-save", "saveText()");
  const R = bot.call("trace-rng", "R");
  const st = bot.state() || {};
  const more = bot.call("trace-more", `(()=>({held:["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0),rawR:R,inbox:G.inbox.length,bills:G.bills.length,done:G.done.length,arch:(G.arch||[]).length,news:G.news.length,en:G.en?{yr:G.en.yr,pl:G.en.pl,w:G.en.w,k:G.en.k}:null}))()`) || {};
  return { q: st.q, off: st.off, run: st.run, cash: Math.round(st.cash || 0), age: st.age, yr: st.yr, nx: st.nx, camp: st.camp, ph: st.ph, R: more.rawR, held: more.held, inbox: more.inbox, bills: more.bills, done: more.done, arch: more.arch, news: more.news, en: more.en, saveLen: typeof raw === "string" ? raw.length : null, saveSha256: typeof raw === "string" ? sha(raw) : null };
};
rows.push({ i: 0, ...snap(), errors: bot.errors.length });
for (let i = 0; i < q && !bot.dead && !bot.crashed; i++) {
  try { S.quarter(bot, i); } catch (e) { bot.exception("strategy " + strategy, e); }
  bot.tick();
  rows.push({ i: i + 1, ...snap(), errors: bot.errors.length });
  if (bot.crashed || bot.dead) break;
}
const report = {
  schema: "republic-ch46-trace/1",
  runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch, os: `${os.type()} ${os.release()}` },
  job: { strategy, st, pt, sd, q },
  rows,
  errors: bot.errors.map(e => ({ check: e.check, key: e.key, actual: e.actual })),
};
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ runtime: report.runtime, job: report.job, rows: rows.length, last: rows[rows.length - 1], errors: report.errors.length }));
