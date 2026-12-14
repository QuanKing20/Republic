"use strict";
// Print a CodeQL SARIF result set as a compact, readable table in the job log (the sandboxed review sessions cannot read Code scanning alerts through the API,
// but can read job logs). Groups by rule, shows severity and the first locations. Usage: node tools/qa/sarif-summary.js DIR [--max=8]
const fs = require("node:fs"), path = require("node:path");
function load(dir) {
  const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith(".sarif")) files.push(p); } })(dir);
  return files.map(f => JSON.parse(fs.readFileSync(f, "utf8")));
}
function summarize(sarifs) {
  const rules = new Map(), out = { runs: 0, results: 0, byRule: [] };
  for (const s of sarifs) for (const run of s.runs || []) {
    out.runs++;
    const meta = new Map(((run.tool && run.tool.driver && run.tool.driver.rules) || []).map(r => [r.id, r]));
    for (const res of run.results || []) {
      const m = meta.get(res.ruleId) || {}, loc = (res.locations && res.locations[0] && res.locations[0].physicalLocation) || {};
      const e = rules.get(res.ruleId) || { rule: res.ruleId, level: (m.defaultConfiguration && m.defaultConfiguration.level) || res.level || "?", severity: m.properties && m.properties["security-severity"] || "", name: m.shortDescription && m.shortDescription.text || "", locations: [] };
      e.locations.push((loc.artifactLocation && loc.artifactLocation.uri || "?") + ":" + (loc.region && loc.region.startLine || "?")); rules.set(res.ruleId, e); out.results++;
    }
  }
  out.byRule = [...rules.values()].sort((a, b) => b.locations.length - a.locations.length); return out;
}
function requireClean(files) {
  if (!files.length) throw Error("No SARIF reports");
  for (const file of files) {
    if (!Array.isArray(file.runs) || !file.runs.length) throw Error("Missing SARIF runs");
    for (const run of file.runs) {
      if (run.tool?.driver?.name !== "CodeQL" || !Array.isArray(run.results))
        throw Error("Incomplete CodeQL report");
      if (run.invocations?.some(i => i.executionSuccessful === false))
        throw Error("CodeQL invocation failed");
      if (run.results.length) throw Error("Review CodeQL findings before acceptance");
    }
  }
}
if (require.main === module) {
  const dir = process.argv[2], max = +((process.argv.find(a => a.startsWith("--max=")) || "--max=8").slice(6)), files = load(dir), r = summarize(files);
  if(!r.runs)throw Error("No CodeQL SARIF runs were found; security result is unavailable");
  console.log(`CODEQL SUMMARY runs=${r.runs} results=${r.results} rules=${r.byRule.length}`);
  for (const e of r.byRule) console.log(`CODEQL RULE ${e.rule} level=${e.level} sev=${e.severity} n=${e.locations.length} :: ${e.name} :: ${e.locations.slice(0, max).join(" ")}`);
  if (process.argv.includes("--require-clean")) requireClean(files);
}
module.exports = { load, summarize, requireClean };
