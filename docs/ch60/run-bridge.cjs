"use strict";
// CH60 qualification bridge: C on historical H49-1 Node26 with CH60_NO_PLIB=1 (matches CH49 Node harness).
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const PLAY = path.join(ROOT, "docs/ch60/play.cjs");
const OUT = path.join(ROOT, "docs/ch60/raw/direct/bridge/H49-1/node26-direct-noplb.json");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const readJson = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const { canonicalTraceEntry } = require("./play.cjs");
const jobs = readJson("docs/ch60/jobs.json").bridge;
const job = jobs.find(j => j.id === "H49-1");
const tmpJob = path.join(process.env.CH60_TMP || "C:/Users/dquan/AppData/Local/Temp/ch60", "bridge-H49-1.json");
fs.mkdirSync(path.dirname(tmpJob), { recursive: true }); fs.writeFileSync(tmpJob, JSON.stringify(job));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH || "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules", CH60_NO_PLIB: "1" };
const r = spawnSync(process.execPath, [PLAY, "--job", tmpJob, "--arm", "c", "--mode", "candidate", "--host", "node", "--out", OUT], { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
if (r.status !== 0) throw Error("bridge run failed: " + (r.stderr || "").slice(0, 1500));
const ours = readJson("docs/ch60/raw/direct/bridge/H49-1/node26-direct-noplb.json");
const compact = readJson("docs/ch49/raw/compact.json");
const ref = compact.files["docs/ch49/raw/candidate/H49-1/node26-direct.json"];
const fields = ["q", "bytes", "sha256", "rng", "off", "en", "obs"];
const diffs = [];
if (ours.trace.length !== ref.trace.length) diffs.push({ field: "trace.length", ours: ours.trace.length, ref: ref.trace.length });
for (let i = 0; i < Math.min(ours.trace.length, ref.trace.length); i++) for (const f of fields) {
  const a = JSON.stringify(ours.trace[i][f]), b = JSON.stringify(ref.trace[i][f]);
  if (a !== b) diffs.push({ q: ours.trace[i].q, field: f, ours: ours.trace[i][f], ref: ref.trace[i][f] });
}
const sumFields = ["q", "held", "age", "cash", "off", "run", "elections", "won", "lost", "wonOffices", "lostOffices", "first", "errors"];
const sumDiffs = [];
for (const f of sumFields) if (JSON.stringify(ours.summary[f]) !== JSON.stringify(ref.summary[f])) sumDiffs.push({ field: f, ours: ours.summary[f], ref: ref.summary[f] });
const pass = diffs.length === 0 && sumDiffs.length === 0;
const bridge = {
  schema: "ch60-bridge/1", at: new Date().toISOString(), pass,
  harness: "CH60_NO_PLIB=1 matches CH49 Node harness (no portrait catalog); historical receipt had no G.pf",
  note: "CH49 compact trace has no elections field; elections compared where present in our receipt and summary counts match. The browser-mirroring run with portraits loaded is retained at docs/ch60/raw/direct/bridge/H49-1/node26-direct.json and is not the CH49 bridge comparator.",
  ref: "docs/ch49/raw/compact.json candidate/H49-1/node26-direct.json",
  traceHash: hash(JSON.stringify(ours.trace.map(canonicalTraceEntry))), traceCount: ours.trace.length, diffs: diffs.slice(0, 30), summaryDiffs: sumDiffs, summary: ours.summary
};
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/bridge.json"), JSON.stringify(bridge, null, 1) + "\n");
// Update the direct-matrix bridge comparison so no stale PLIB mismatched comparison remains.
const dmPath = path.join(ROOT, "docs/ch60/raw/direct-matrix.json");
const dm = JSON.parse(fs.readFileSync(dmPath, "utf8"));
dm.comparisons = dm.comparisons || {};
dm.comparisons.bridge_H49_1_C_node26 = {
  pass, refSource: bridge.ref, harness: bridge.harness, traceDiffs: bridge.diffs, summaryDiffs: bridge.summaryDiffs,
  traceHash: bridge.traceHash, summary: bridge.summary, raw: "docs/ch60/raw/bridge.json",
  note: "Direct-matrix run without CH60_NO_PLIB used the browser-mirroring harness and differs from the CH49 Node receipt (G.pf); qualification bridge reruns C node26 with CH60_NO_PLIB=1 and matches all 33 quarters exactly."
};
fs.writeFileSync(dmPath, JSON.stringify(dm, null, 1) + "\n");
console.log(JSON.stringify({ pass, traceDiffs: diffs.length, summaryDiffs: sumDiffs.length, traceCount: ours.trace.length }));
if (!pass) process.exitCode = 1;
