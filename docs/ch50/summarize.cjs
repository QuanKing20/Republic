"use strict";
// CH50 compact summary of trace JSON files. Usage: node docs/ch50/summarize.cjs
const fs = require("node:fs"), path = require("node:path");
const raw = path.join(__dirname, "raw");
const read = f => JSON.parse(fs.readFileSync(path.join(raw, f), "utf8"));
const sets = {
  node26: c => ({ bot: read(`trace-${c}-bot.json`), desktop: read(`trace-${c}-desktop.json`) }),
  node22: c => ({ bot: read(`trace-n22-${c}-bot.json`), desktop: read(`trace-n22-${c}-desktop.json`) }),
};
const out = { cases: {}, memory: {}, budget60: {} };
for (const [run, get] of Object.entries(sets)) {
  out.cases[run] = {};
  for (const c of ["OH", "TX", "FL"]) {
    const { bot, desktop } = get(c);
    const qDiv = bot.rows.findIndex((r, i) => r.saveSha !== desktop.rows[i].saveSha);
    const firstRow = qDiv < 0 ? null : { phase: bot.rows[qDiv].phase, botSave: bot.rows[qDiv].saveSha, desktopSave: desktop.rows[qDiv].saveSha,
      bot: (({saveSha, ...x}) => x)(bot.rows[qDiv]), desktop: (({saveSha, ...x}) => x)(desktop.rows[qDiv]) };
    const attDiv = bot.attempts.findIndex((a, i) => JSON.stringify(a) !== JSON.stringify(desktop.attempts[i]));
    const actDiv = (() => { const max = Math.max(bot.actions.length, desktop.actions.length); for (let i = 0; i < max; i++) if (JSON.stringify(bot.actions[i]) !== JSON.stringify(desktop.actions[i])) return { index: i, bot: bot.actions[i] || null, desktop: desktop.actions[i] || null }; return null; })();
    const campRow = i => ({ camp: i.camp, off: i.off, run: i.run, cash: i.cash, R: i.R, mem: i.mem, laws: i.laws });
    out.cases[run][c] = {
      bot: { poolTotal: bot.end.total, fullRosterTotal: bot.end.fullRosterTotal, vote: bot.end.poolKinds.vote, help: bot.end.poolKinds.help, saveSha: bot.end.saveSha, attempts: bot.attempts.length, ok: bot.attempts.filter(a => a.ok).length, last: bot.rows.at(-1) },
      desktop: { poolTotal: desktop.end.total, fullRosterTotal: desktop.end.fullRosterTotal, vote: desktop.end.poolKinds.vote, help: desktop.end.poolKinds.help, saveSha: desktop.end.saveSha, attempts: desktop.attempts.length, ok: desktop.attempts.filter(a => a.ok).length, last: desktop.rows.at(-1) },
      firstQuarterSaveDiff: qDiv < 0 ? null : firstRow,
      firstAttemptDiff: attDiv < 0 ? null : { index: attDiv, bot: bot.attempts[attDiv], desktop: desktop.attempts[attDiv], botPrev: bot.attempts[attDiv - 1] || null },
      firstActionDiff: actDiv,
      firstCampaignDiff: (() => { for (let i = 0; i < bot.rows.length; i++) if (JSON.stringify(bot.rows[i].camp) !== JSON.stringify(desktop.rows[i].camp)) return { phase: bot.rows[i].phase, bot: campRow(bot.rows[i]), desktop: campRow(desktop.rows[i]) }; return null; })(),
      ruling: { bot: bot.rows.filter(r => r.off >= 1).slice(-1)[0] || null, desktop: desktop.rows.filter(r => r.off >= 1).slice(-1)[0] || null },
    };
  }
}
for (const run of ["node26", "node22"]) for (const arm of ["bot", "desktop"]) {
  const o = {};
  for (const c of ["OH", "TX", "FL"]) {
    const t = read(`${run === "node22" ? "trace-n22-" : "trace-"}${c}-${arm}.json`);
    o[c] = { end: { total: t.end.total, poolKinds: t.end.poolKinds, fullRosterTotal: t.end.fullRosterTotal, fullRosterKinds: t.end.fullRosterKinds, roleCounts: t.end.roleCounts, recordCounts: t.end.recordCounts, trim: t.end.trim, prune: t.end.prune, dedup: t.end.dedup, aging: t.end.aging }, topSites: t.end.producerByKindSite.slice(0, 16) };
  }
  out.memory[run + "-" + arm] = o;
}
function summarizeBudget(file) {
  if (!fs.existsSync(path.join(raw, file))) return null;
  const t = JSON.parse(fs.readFileSync(path.join(raw, file), "utf8"));
  const last = t.rows.at(-1);
  return { poolTotal: t.end.total, fullRosterTotal: t.end.fullRosterTotal, poolKinds: t.end.poolKinds, fullRosterKinds: t.end.fullRosterKinds, recordCounts: t.end.recordCounts, dedup: t.end.dedup, aging: t.end.aging, roleCounts: t.end.roleCounts, producerTop: t.end.producerByKindSite.filter(x => x.kind === 'vote' || x.kind === 'help'), last };
}
for (const f of ["budget60-n22-bot.json", "budget60-n22-desktop.json", "budget60-n26-bot.json", "budget60-n26-desktop.json"]) out.budget60[f.replace(".json", "")] = summarizeBudget(f);
console.log(JSON.stringify(out, null, 2));
