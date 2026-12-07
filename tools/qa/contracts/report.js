"use strict";
// Human-readable report of a contract run (issue #53). Reads out/ledger.json (+ mutation.json) and writes REPORT.md. Per-feature denominators are explicit:
// "verified 5 of 7 contracts" never turns into a single pass percentage, controls the contracts actually executed are listed per feature, and failed contracts carry
// the first lines of the real error plus links to their screenshots. Execution (controls clicked), semantics (expected vs actual) and visual quality are separate columns.
const fs = require("fs"), path = require("path"), G = require("./gate");
function build(ledger, mutation, o = {}) {
  const L = [], rows = ledger.rows || [], feats = [...new Set(rows.map(r => r.feature))].sort(), cnt = (rs, s) => rs.filter(r => r.status === s).length;
  const v = G.evaluate(ledger, { mutation, requireMutation: !!mutation, allowRed: o.allowRed });
  L.push("# Interaction contract report", "", `Run ${ledger.when || ""} on \`${ledger.root || "?"}\` · gate **${v.pass ? "PASS" : "FAIL"}**`, "");
  L.push(`Contracts ${ledger.total}: **${ledger.verified} verified**, **${ledger.failed} failed**, **${ledger.blocked} blocked**. A contract is verified only when its expected outcome was compared with the actual game state or screen and matched; clicking alone verifies nothing.`, "");
  L.push("## Per feature", "", "| Feature | Contracts | Verified | Failed | Blocked | Controls executed |", "|---|---:|---:|---:|---:|---|");
  for (const f of feats) { const rs = rows.filter(r => r.feature === f), ctl = [...new Set(rs.flatMap(r => r.executed || []))]; L.push(`| ${f} | ${rs.length} | ${cnt(rs, "verified")} | ${cnt(rs, "failed")} | ${cnt(rs, "blocked")} | ${ctl.length} (${ctl.slice(0, 6).join(", ")}${ctl.length > 6 ? ", …" : ""}) |`); }
  L.push("", "## By axis", "", "| Axis | Contracts | Verified | Failed | Blocked |", "|---|---:|---:|---:|---:|");
  for (const ax of ["semantic", "visual", "layout", "execution"]) { const rs = rows.filter(r => r.axis === ax); if (rs.length) L.push(`| ${ax} | ${rs.length} | ${cnt(rs, "verified")} | ${cnt(rs, "failed")} | ${cnt(rs, "blocked")} |`); }
  const vis = rows.filter(r => r.axis === "visual"); if (!vis.length) L.push("", "_No visual-regression contracts ran: screenshots in this run are evidence only, not compared with an approved baseline._");
  const bad = rows.filter(r => r.status !== "verified");
  L.push("", "## Failed and blocked", ""); if (!bad.length) L.push("None."); for (const r of bad) { L.push(`### ${r.id} · ${r.feature} · ${r.status}`, "", `Expected: ${r.expectation}`, ""); if (r.error) L.push("```", r.error, "```", ""); if (r.blocked) L.push(`Blocked because: ${r.blocked}`, ""); for (const e of r.evidence || []) L.push(`- evidence: \`${e}\``); L.push(""); }
  if (mutation) { L.push("## Injected defects (do the contracts notice a broken game?)", "", `${mutation.killed} of ${mutation.total} detected on \`${mutation.root}\`.`, "", "| Defect | Result | Detected by | What it breaks |", "|---|---|---|---|"); for (const m of mutation.results || []) L.push(`| ${m.id} | ${m.status} | ${(m.killedBy || []).join(", ") || "-"} | ${m.why || ""} |`); L.push(""); }
  L.push("## Gate", "", "```", G.format(v), "```", ""); return L.join("\n");
}
module.exports = { build };
if (require.main === module) {
  const a = process.argv.slice(2), arg = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, out = path.resolve(arg("--out", path.join(__dirname, "out")));
  const ledger = G.load(path.join(out, "ledger.json")); if (!ledger) { console.error("no ledger.json in " + out); process.exit(2); }
  const md = build(ledger, G.load(path.join(out, "mutation", "mutation.json")), { allowRed: (arg("--allow-red", "") || "").split(",").filter(Boolean) }); fs.writeFileSync(path.join(out, "REPORT.md"), md); console.log("wrote " + path.join(out, "REPORT.md"));
}
