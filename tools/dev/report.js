"use strict";
// Aggregate hardware performance and job timings into one shareable page.
//   node tools/dev/report.js [--out=<file>]
// Reads <resources>/reports/bench-*.json and <resources>/logs/jobs.jsonl, writes summary.md. Machine identity is limited
// to CPU thread count, memory size and GPU model; account names, serial numbers, UUIDs and absolute paths are removed
// (tools/dev/paths.js redact), so the result can be pasted into an issue.
const fs = require("fs"), path = require("path"), os = require("os");
const { DIRS, ensure, redact } = require("./paths");
const { PER_WORKER_MB, RESERVE_MB } = require("./plan");
const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v] }));
ensure();
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")) } catch (e) { return null } };
const benches = fs.readdirSync(DIRS.reports).filter(f => /^bench-.*\.json$/.test(f)).map(f => readJson(path.join(DIRS.reports, f))).filter(Boolean).sort((a, b) => (a.at < b.at ? 1 : -1));
const jobs = (() => { try { return fs.readFileSync(path.join(DIRS.logs, "jobs.jsonl"), "utf8").trim().split(/\r?\n/).filter(Boolean).map(l => { try { return JSON.parse(l) } catch (e) { return null } }).filter(Boolean) } catch (e) { return [] } })();
const fmt = n => n == null ? "-" : Math.round(n).toLocaleString("en-US");
const lines = [];
lines.push("# Federalis development performance", "", `Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")}. Machine: ${os.cpus().length} threads, ${Math.round(os.totalmem() / 2 ** 30)} GB, ${os.platform()} ${os.arch()}.`, "");
if (benches.length) {
  const b = benches[0];
  lines.push("## Test worker benchmark", "", `${b.files} files (\`${b.suite}\`), ${b.host.threads} threads, ${b.host.totalMB} MB${b.plan && b.plan.art ? ", artwork generation running during the run" : ""}.`, "", "| workers | wall s | peak private MB | peak commit MB | peak paging/s | pass/tests |", "|---:|---:|---:|---:|---:|---|");
  for (const a of b.arms) lines.push(`| ${a.workers} | ${(a.wallMs / 1000).toFixed(1)} | ${fmt(a.peak.privMB)} | ${fmt(a.peak.commitMB)} | ${fmt(a.peak.pagesPerS)} | ${a.tap.pass == null ? "?" : a.tap.pass}/${a.tap.tests == null ? "?" : a.tap.tests} |`);
  lines.push("", `Raw: \`${path.basename(b.stamp ? "bench-" + b.stamp + ".json" : "bench.json")}\`${benches.length > 1 ? ` (and ${benches.length - 1} older run${benches.length > 2 ? "s" : ""})` : ""}.`, "");
}
if (jobs.length) {
  const recent = jobs.slice(-24).reverse();
  lines.push("## Recent jobs", "", "| when | job | workers | wall s | peak private MB | exit |", "|---|---|---:|---:|---:|---:|");
  for (const j of recent) lines.push(`| ${j.at.slice(5, 16).replace("T", " ")} | ${String(j.cmd).slice(0, 28)} | ${j.workers || "-"} | ${j.wallMs ? (j.wallMs / 1000).toFixed(1) : j.skipped ? "skipped" : "-"} | ${fmt(j.peakMB)} | ${j.exit} |`);
  lines.push("");
  const tests = jobs.filter(j => j.cmd === "test" && j.exit === 0 && !j.skipped);
  if (tests.length) {
    const avg = tests.reduce((a, j) => a + j.wallMs, 0) / tests.length;
    lines.push(`Passing suite runs recorded: ${tests.length}; mean ${(avg / 1000).toFixed(1)} s; peak private ${fmt(Math.max(...tests.map(j => j.peakMB || 0)))} MB.`, "");
  }
}
lines.push("## Notes", "", `- Test workers are chosen from free memory: (free - ${RESERVE_MB} MB reserve) / ${PER_WORKER_MB} MB per worker, capped at 4 while artwork generation is running, 2 above 92% memory use and 1 above 96%.`, "- A cached pass is reused only for the identical command on an identical working tree, and only when the caller asks for it; CI never caches.", "- Nothing here publishes account names, serial numbers or paths outside the project.");
const text = redact(lines.join("\n"));
const out = opt.out ? path.resolve(opt.out) : path.join(DIRS.reports, "summary.md");
fs.writeFileSync(out, text + "\n");
console.log(text);
console.error("\nwritten to " + redact(out));
