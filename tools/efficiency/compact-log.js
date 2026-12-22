"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const rules = [
  ["test-failure", /^\s*not ok\b/i],
  ["job-error", /(?:##\[error\]|^\s*(?:error|fatal|failed|failure)\b|\b(?:AssertionError|TypeError|RangeError|SyntaxError)\b)/i],
  ["timeout", /timed?\s*out|timeout/i],
  ["retry", /\bretr(?:y|ying|ied)\b/i],
  ["warning", /(?:##\[warning\]|^\s*warn(?:ing)?\b)/i],
  ["qa-finding",/^INTEGRATION_FINDING \{/],
  ["test-totals", /^\s*#\s*(?:tests|pass|fail|skipped|todo|cancelled|suites)\s+\d+\s*$/i]
];

function extract(bytes, provenance, max = 60) {
  if (!provenance || !/^[a-f0-9]{40}$/.test(provenance.commit ?? "") || !/^[a-f0-9]{40}$/.test(provenance.tree ?? "") ||
      !Number.isSafeInteger(provenance.exitCode) || !Number.isSafeInteger(max) || max < 0 || max > 1000) throw Error("Exact commit, tree and exit code required");
  const decoded = new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
  const lines = decoded === "" ? [] : decoded.split(/\r\n|\n|\r/);
  if (lines.at(-1) === "") lines.pop();
  const matches = [];
  const counts = {};
  for (const [i,line] of lines.entries()) {
    const clean = line.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,"").replace(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\s+/,"");
    const rule = rules.find(([,re]) => re.test(clean));
    if (!rule) continue;
    const [kind] = rule;
    counts[kind] = (counts[kind] ?? 0) + 1;
    const totals = kind === "test-totals" ? /^\s*#\s*(\w+)\s+(\d+)/.exec(clean) : null;
    const tap = kind === "test-failure" ? /^\s*not ok\s+(\d+)/.exec(clean) : null;
    const exception = kind === "job-error" ? /\b(AssertionError|TypeError|RangeError|SyntaxError)\b/.exec(clean)?.[1] : undefined;
    let detail;
    if (kind === "qa-finding") {
      try {
        const value = JSON.parse(clean.slice("INTEGRATION_FINDING ".length));
        if (["critical","high","medium","low","info"].includes(value.severity) && typeof value.known==="boolean") detail = {severity:value.severity,known:value.known};
      } catch { /* The raw line remains available and parsing failure is marked. */ }
      detail ??= {malformed:true};
    }
    matches.push({line:i+1,kind,...(exception ? {exception} : {}),...detail,...(totals ? {counter:totals[1].toLowerCase(),value:totals[2]} : {}),
      ...(tap ? {caseNumber:tap[1]} : {})});
  }
  const kept = matches.sort((a,b) => rules.findIndex(([k])=>k===a.kind) - rules.findIndex(([k])=>k===b.kind) || a.line-b.line).slice(0,max);
  return {schema:1,commit:provenance.commit,tree:provenance.tree,exitCode:provenance.exitCode,
    raw:{file:"raw.log",sha256:sha(bytes),bytes:bytes.length,lines:lines.length},counts,details:kept,
    omittedMatchingLines:matches.length-kept.length,unclassifiedLines:lines.length-matches.length,
    textPolicy:"Raw output is retained locally. Refer to the numbered raw lines for failure messages and stack traces."};
}
function extractReport(bytes,provenance,max=60) {
  const meta = extract(bytes,provenance,0);
  const report = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  if (report.provenance?.commit!==meta.commit || report.provenance.dirty!==0 ||
      !Array.isArray(report.findings) || report.summary?.total!==report.findings.length ||
      !Number.isSafeInteger(max) || max<0 || max>1000) throw Error("Expected a complete report for the exact commit");
  const severities = ["critical","high","medium","low","info"];
  const details = report.findings.map((f,i)=>{
    if (!severities.includes(f?.sev)) throw Error("Unknown severity at raw finding index "+i);
    return {index:i,severity:f.sev,known:!!f.known,...(Number.isSafeInteger(f.q) ? {quarter:f.q} : {})};
  });
  const counts = Object.fromEntries(severities.map(s=>[s,details.filter(d=>d.severity===s).length]));
  return {schema:1,format:"qa-report",commit:meta.commit,tree:meta.tree,exitCode:meta.exitCode,
    raw:{...meta.raw,file:"raw.json"},counts,findings:details.length,known:details.filter(d=>d.known).length,
    details:details.sort((a,b)=>severities.indexOf(a.severity)-severities.indexOf(b.severity)||a.index-b.index).slice(0,max),
    omittedFindings:Math.max(0,details.length-max),textPolicy:"Use raw.json findings[index] for exact messages, paths and examples."};
}
function main([file,dest,commit,tree,exitCode,mode]) {
  if (!file || !dest || !/^\d+$/.test(exitCode ?? "") || (mode!==undefined && mode!=="--report")) throw Error("Use SOURCE NEW_DIRECTORY COMMIT TREE EXIT_CODE [--report]");
  const bytes = fs.readFileSync(file);
  fs.mkdirSync(dest,{mode:0o700});
  const report = mode==="--report";
  fs.writeFileSync(path.join(dest,report ? "raw.json":"raw.log"),bytes,{flag:"wx",mode:0o600});
  const summary = (report ? extractReport:extract)(bytes,{commit,tree,exitCode:Number(exitCode)});
  fs.writeFileSync(path.join(dest,"compact.json"),JSON.stringify(summary,null,2)+"\n",{flag:"wx",mode:0o600});
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {extract,extractReport};
