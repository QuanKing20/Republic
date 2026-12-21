"use strict";
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../../..");
const LEDGER = "docs/MASTER-AUDIT-IMPLEMENTATION.md";
const ids = Object.entries({ R: 8, A: 48, D: 12 })
  .flatMap(([prefix, count]) => Array.from({ length: count }, (_, i) => prefix + String(i + 1).padStart(2, "0")));

function parseLedger(markdown) {
  const rows = new Map();
  let section = "";
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("## ")) section = line.slice(3);
    const match = /^\| ([RAD]\d{2})(?=\s|\|)/.exec(line);
    if (!match) continue;
    const cells = line.split(/(?<!\\)\|/).slice(1, -1).map(cell => cell.trim().replace(/\\\|/g, "|"));
    const assignment = cells.findIndex(cell => /^P[0-3] \/ /.test(cell));
    if (assignment < 0 || !ids.includes(match[1]) || rows.has(match[1])) throw Error("Invalid audit row " + match[1]);
    const [priority, owner] = cells[assignment].split(" / ", 2);
    const status = cells[assignment === 2 && cells.length === 6 ? 4 : assignment + 1];
    if (!cells[1] || !owner || !status) throw Error("Incomplete audit row " + match[1]);
    rows.set(match[1], { id: match[1], section, title: cells[1], priority, owner, status });
  }
  const missing = ids.filter(id => !rows.has(id));
  if (missing.length) throw Error("Missing audit rows " + missing.join(", "));
  const scoreLine = markdown.split(/\r?\n/).find(line => line.includes("baseline, out of 100")) || "";
  const baselineScores = [...scoreLine.matchAll(/([a-z][a-z ]*?) \*\*(\d{1,3})\*\*/gi)]
    .map(([, label, score]) => ({ label: label.trim(), score: +score }));
  return { requirements: [...rows.values()], baselineScores };
}

function readAudit(root = ROOT) {
  const audit = parseLedger(fs.readFileSync(path.join(root, LEDGER), "utf8"));
  const filename = path.join(root, "qa-report", "audit-evidence.json");
  let evidence = null;
  try { evidence = JSON.parse(fs.readFileSync(filename, "utf8")); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  return { ...audit, evidence };
}

module.exports = { parseLedger, readAudit };
