"use strict";
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const raw = path.join(__dirname, "raw");
const read = f => JSON.parse(fs.readFileSync(path.join(raw, f), "utf8").replace(/^\uFEFF/, ""));
const readText = f => fs.readFileSync(path.join(raw, f), "utf8");
const b60 = { bot: read("budget60-n22-bot.json"), desktop: read("budget60-n22-desktop.json") };
const trace = c => ({ bot: read(`trace-n22-${c}-bot.json`), desktop: read(`trace-n22-${c}-desktop.json`) });
const perf = read("perf-summary.json"), qual = read("package-qual-v84.json"), man84 = read("package-manifest-v84.json"), man83 = read("package-manifest-v83.json");
const out = {
  schema: "republic-ch50-analysis/1",
  claim: { owner: "fb2-chamber-desktop-budget-1217", branch: "freebuff/chamber-desktop-budget-1217", base: "f6e3bb8d64098a07c463a36106e19dc60b63e0dd", claimSha: "8fedb03409b21f090aa60a110cd9991dc151ee14", earlyCheckpoint: "4519ec595ad7eaec1c677ac4ac6aa5f830b59d78" },
  host: { os: "Windows 10.0.26300 x64 (Windows 11 Home)", node26: { version: "v26.14.0", v8: "14.6.202.34-node.58" }, node22: { version: "v22.23.5", v8: "12.4.254.21-node.57", zipSha256: "4a191082e9706866830379d577d2cc8a50c776fcd9436a8d061b063ed0d9a0e3" }, browser: "Chromium 159.0.8154.6 (Playwright default)" },
  frozenTests: {
    command: "node --test --test-concurrency=1 --test-reporter=tap tests/career-progression.test.js tests/runtime-budget.test.js",
    node22: { original: { tests: 13, pass: 13, fail: 0, exit: 0 }, desktopShadow: { tests: 13, pass: 11, fail: 2, exit: 1, failures: ["natural careers are reproducible and reach higher office without any state edit", "memories stay bounded across the whole roster: 753"] } },
    node26: { original: { tests: 13, pass: 13, fail: 0, exit: 0 }, desktopShadow: { tests: 13, pass: 13, fail: 0, exit: 0 } }
  },
  budgetOH60qNode22: {
    rule: "tests/runtime-budget.test.js asserts G.pool memories < 650 (strict), not full roster",
    originalBot: { poolMemories: b60.bot.end.poolTotal, fullRosterMemories: b60.bot.end.fullRosterTotal, poolKinds: b60.bot.end.poolKinds, fullRosterKinds: b60.bot.end.fullRosterKinds, produced: b60.bot.end.recordCounts.produced, droppedByPrune: b60.bot.end.recordCounts.droppedByPrune, unmatchedCalls: b60.bot.end.recordCounts.unmatchedCalls, attempts: 24, okFilings: 8 },
    desktopBot: { poolMemories: b60.desktop.end.poolTotal, fullRosterMemories: b60.desktop.end.fullRosterTotal, poolKinds: b60.desktop.end.poolKinds, fullRosterKinds: b60.desktop.end.fullRosterKinds, produced: b60.desktop.end.recordCounts.produced, droppedByPrune: b60.desktop.end.recordCounts.droppedByPrune, unmatchedCalls: b60.desktop.end.recordCounts.unmatchedCalls, attempts: 12, okFilings: 12 },
    deltaPool: { total: 156, vote: 106, help: 67, other: -17 }, roles: b60.desktop.end.roleCounts, prune: b60.desktop.end.prune, trim: b60.desktop.end.trim,
    producerSites: b60.desktop.end.producerByKindSite.filter(x => x.kind === "vote" || x.kind === "help").slice(0, 12),
    dedup: b60.desktop.end.dedup, aging: b60.desktop.end.aging,
    activeVsPool: { original: { pool: 597, full: 1331, active: 1331 - 597 }, desktop: { pool: 753, full: 2226, active: 2226 - 753 } }
  },
  careersNode22: Object.fromEntries(["OH", "TX", "FL"].map(c => {
    const t = trace(c);
    const qDiv = t.bot.rows.findIndex((r, i) => r.saveSha !== t.desktop.rows[i].saveSha);
    const att = t.desktop.attempts.find(a => a.ok);
    const firstDiffAttempt = t.desktop.attempts.findIndex((a, i) => t.bot.attempts[i] && a.ok !== t.bot.attempts[i].ok);
    return [c, {
      poolMemories: { bot: t.bot.end.total, desktop: t.desktop.end.total }, fullRosterMemories: { bot: t.bot.end.fullRosterTotal, desktop: t.desktop.end.fullRosterTotal },
      saveSha: { bot: t.bot.end.saveSha, desktop: t.desktop.end.saveSha },
      firstSaveDifferenceAfterTick: qDiv < 0 ? null : t.bot.rows[qDiv].phase,
      firstAttemptOutcomeDifference: firstDiffAttempt < 0 ? null : { preTickQuarter: t.bot.attempts[firstDiffAttempt].q, title: t.bot.attempts[firstDiffAttempt].title, eligible: t.bot.attempts[firstDiffAttempt].eligible, botICH: t.bot.attempts[firstDiffAttempt].ICH, desktopICH: t.desktop.attempts[firstDiffAttempt].ICH, botOk: t.bot.attempts[firstDiffAttempt].ok, desktopOk: t.desktop.attempts[firstDiffAttempt].ok, R: t.bot.attempts[firstDiffAttempt].R, botReason: t.bot.attempts[firstDiffAttempt].reason, desktopAfter: t.desktop.attempts[firstDiffAttempt].after },
      finalOffices: { bot: t.bot.rows.at(-1).off, desktop: t.desktop.rows.at(-1).off },
      climbActions: t.desktop.actions.filter(a => /climb|declare/.test(a.where)).length,
      firstCampaignStateDiff: (() => { for (let i = 0; i < t.bot.rows.length; i++) if (JSON.stringify(t.bot.rows[i].camp) !== JSON.stringify(t.desktop.rows[i].camp)) return { afterTick: t.bot.rows[i].phase, bot: { camp: t.bot.rows[i].camp, off: t.bot.rows[i].off, cash: t.bot.rows[i].cash }, desktop: { camp: t.desktop.rows[i].camp, off: t.desktop.rows[i].off, cash: t.desktop.rows[i].cash } }; return null; })()
    }];
  })),
  campaignGateProbe: read("probe-campaign-n22.json"),
  packageV84: { zipBytes: 39655398, zipSha256: "a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2", zipEntries: 801, hashUnchangedAfterExtraction: true, manifestSchema: man84.manifestSchema, manifestRevision: man84.revision, manifestSha256: man84.manifestSha256, sourcesSha256: man84.sourcesSha256, hashesChecked: man84.hashesChecked, missing: man84.missing, bad: man84.bad, unlisted: man84.unlistedCount, suppliedVerifyExit: 0, suppliedVerifySummary: readText("package-verify-v84.log").trim().split(/\r?\n/).at(-1), controls: qual.controls, ok: qual.ok },
  packageV83: { zipBytes: 38307403, zipSha256: "c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5", zipEntries: 788, manifestSchema: man83.manifestSchema, manifestRevision: man83.revision, manifestSha256: man83.manifestSha256, sourcesSha256: man83.sourcesSha256, hashesChecked: man83.hashesChecked, missing: man83.missing, bad: man83.bad, unlisted: man83.unlistedCount, ok: man83.ok },
  perf: { browser: perf.paired[0].browser, node: perf.node, pairedOrder: perf.pairedOrder, isolatedOrder: perf.isolatedOrder, paired: perf.paired, pairedSummary: perf.pairedSummary, isolatedMemory: perf.isolatedMemory, identityHashes: { V83: perf.paired[0].V83.identityHash, V84: perf.paired[0].V84.identityHash }, caveats: ["Peak working set is sum of Win32_Process WorkingSetSize for launched node + Chromium process tree; shared pages may be double-counted; sampled every ~150 ms, not exact high-water; runs sequential not simultaneous.", "One Windows host; absolute timings differ from CH46/author numbers; compare V83 vs V84 on this host only.", "PS1 sampler serializes childExitCode as null; panel logs and JSON show complete output."] }
};
fs.writeFileSync(path.join(__dirname, "analysis.json"), JSON.stringify(out, null, 2) + "\n");
console.log("analysis.json written");
