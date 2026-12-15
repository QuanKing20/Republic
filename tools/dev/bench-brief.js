"use strict";
// Briefing accuracy on an independent task set. The task text and the expected files come from other authors' commits
// (tools/dev/eval/tasks.json), not from this toolkit. Five systems are compared on the same tree and query:
// plain text search, the #243 locator, the dependency map, the scope-aware map and the phase-1 baseline.
// Writes qa-report/toolkit/bench-brief.{json,md}; the summary is also printed.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { build, search } = require("./depmap");
const { locate, readRepository } = require("./intel");

const ROOT = path.resolve(__dirname, "../..");
const TASKS = JSON.parse(fs.readFileSync(path.join(__dirname, "eval/tasks.json"), "utf8")).cases;

function grepRank(q, limit = 4) {
  const terms = q.toLowerCase().match(/[a-z0-9_$]{2,}/g) || [], score = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, "src")).filter(x => x.endsWith(".js")).sort()) {
    const text = fs.readFileSync(path.join(ROOT, "src", f), "utf8").toLowerCase();
    let n = 0;
    for (const t of terms) n += text.split(t).length - 1;
    if (n) score.set("src/" + f, n);
  }
  return [...score].sort((a, b) => b[1] - a[1]).map(([f]) => f).slice(0, limit);
}

const time = (fn, reps = 2) => { const t = []; for (let i = 0; i < reps; i++) { const t0 = process.hrtime.bigint(); fn(); t.push(Number(process.hrtime.bigint() - t0) / 1e6); } return +Math.min(...t).toFixed(1); };

function evaluate(label, rank) {
  const rows = TASKS.map(c => {
    const got = rank(c.subject, 4);
    const hits = c.expected.filter(w => got.includes(w)).length;
    return { id: c.id, subject: c.subject, expected: c.expected, got, empty: got.length === 0, top1: got.length > 0 && got[0] === c.expected[0], recall: hits / c.expected.length, complete: hits === c.expected.length };
  });
  const mean = key => +(rows.reduce((n, r) => n + (key === "top1" ? (r.top1 ? 1 : 0) : r.recall), 0) / rows.length).toFixed(3);
  return { label, n: rows.length, top1: mean("top1"), recallAt4: mean("recall"), complete: mean("complete"), rows };
}

// Encode every Markdown-significant, notification or autolink character in a table cell. The allowlist is ASCII
// letters, digits, space, period, comma and hyphen; everything else becomes a numeric entity. Text is clipped
// by code point before encoding, so a preview can never split an entity or a surrogate pair.
const MARKDOWN_SAFE = /^[A-Za-z0-9 .,-]$/;
function encodeMarkdown(value) {
  return Array.from(String(value == null ? "" : value), ch =>
    MARKDOWN_SAFE.test(ch) ? ch : `&#${ch.codePointAt(0)};`).join("");
}
function cell(value) { return encodeMarkdown(value); }
function taskPreview(subject) {
  const clipped = Array.from(String(subject == null ? "" : subject)).slice(0, 72)
    .map(ch => (ch === "\r" || ch === "\n") ? " " : ch).join("");
  return encodeMarkdown(clipped);
}
function taskRow(r) {
  return `| ${taskPreview(r.subject)} | ${cell((r.expected || []).join(", "))} | ${cell((r.got || []).join(", "))} | ${cell((r.recall * 100).toFixed(0) + "%")} |`;
}

function main() {
  const heap0 = process.memoryUsage().heapUsed;
  const t0 = process.hrtime.bigint();
  const map = build(ROOT);
  const mapMs = Number(process.hrtime.bigint() - t0) / 1e6;
  const heapMap = process.memoryUsage().heapUsed - heap0;
  const t1 = process.hrtime.bigint();
  const scoped = build(ROOT, { scoped: true });
  const scopedMs = Number(process.hrtime.bigint() - t1) / 1e6;
  const heapScoped = process.memoryUsage().heapUsed - heap0 - heapMap;
  const index = readRepository(ROOT).index;

  const briefMs = time(() => TASKS.forEach(c => search(map, c.subject, 4)));
  const scopedBriefMs = time(() => TASKS.forEach(c => search(scoped, c.subject, 4)));
  const grepMs = time(() => TASKS.slice(0, 6).forEach(c => grepRank(c.subject)));
  const intelMs = time(() => TASKS.forEach(c => locate(index, c.subject, 4)));

  const systems = [
    evaluate("text search", q => grepRank(q, 4)),
    evaluate("intel.js", q => locate(index, q, 4).map(r => r.file)),
    // Paired baseline: the phase-1 query path (every raw word, no caller expansion).
    evaluate("depmap before phase 2", q => search(map, q, 4, { keepAll: true }).map(r => r.file)),
    evaluate("depmap", q => search(map, q, 4).map(r => r.file)),
    evaluate("depmap scoped", q => search(scoped, q, 4).map(r => r.file)),
  ];

  const summary = {
    generatedAt: new Date().toISOString(), node: process.version, platform: process.platform,
    revision: cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(),
    corpus: TASKS.length, source: "commit subjects + files changed by the same commit (not authored by the toolkit author)",
    systems, timings: { mapMs: +mapMs.toFixed(1), scopedMapMs: +scopedMs.toFixed(1), briefAllTasksMs: briefMs, scopedBriefAllTasksMs: scopedBriefMs, grep6TasksMs: grepMs, intelAllTasksMs: intelMs },
    heap: { depmapMB: +(heapMap / 1048576).toFixed(1), scopedAddsMB: +(heapScoped / 1048576).toFixed(1) },
    limits: [
      "Commit subjects are also written to describe a change, so some name a file or symbol: this set measures realistic task descriptions, not the hardest possible wording.",
      "The expected set is the files that commit changed, which can include a file that merely had to change with the main one.",
      "24 cases; no human timing study, so 'less discovery time' is not measured.",
    ],
  };

  const out = path.join(ROOT, "qa-report/toolkit");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "bench-brief.json"), JSON.stringify(summary, null, 1) + "\n");

  const lines = [
    `# Briefing accuracy on an independent task set — ${summary.revision.slice(0, 9)} (Node ${process.version})`, "",
    `Tasks: ${summary.corpus} commits by other authors. Task text = the commit subject; expected files = the src/ files that commit changed.`, "",
    "| System | Top-1 file | Recall@4 | All expected files in top 4 |", "|---|---|---|---|",
    ...systems.map(s => `| ${cell(s.label)} | ${cell((s.top1 * 100).toFixed(1) + "%")} | ${cell((s.recallAt4 * 100).toFixed(1) + "%")} | ${cell((s.complete * 100).toFixed(1) + "%")} |`), "",
    `Build: depmap ${summary.timings.mapMs} ms, scoped ${summary.timings.scopedMapMs} ms. All ${TASKS.length} brief queries: ${briefMs} ms (depmap), ${scopedBriefMs} ms (scoped).`,
    `Heap: depmap ~${summary.heap.depmapMB} MB, scoped adds ~${summary.heap.scopedAddsMB} MB (no forced GC).`, "",
    "## Per task", "",
    "| Task | Expected | depmap top 4 | Hit |", "|---|---|---|---|",
    ...systems[2].rows.map(taskRow),
  ];
  fs.writeFileSync(path.join(out, "bench-brief.md"), lines.join("\n") + "\n");
  console.log(lines.slice(0, 12).join("\n"));
}

if (require.main === module) main();
module.exports = { encodeMarkdown, cell, taskPreview, taskRow };
