"use strict";
// Read-only bridge for tools/qa/lab/dashboard.js. It reads ONE file (the coordination report), validates it and returns it. It never writes, never runs git or the network,
// and never lets an old or non-shared report look like an open gate: an expired report, or one that did not come from the shared registry, always shows release.ok = false.
const fs = require("node:fs"), path = require("node:path"), Rep = require("./report");
const ROOT = path.resolve(__dirname, "../.."), DEFAULT = path.join(ROOT, "qa-report", "coordination-report.json"), MAX = 256 * 1024;
function read(o = {}) {
  const file = o.file || process.env.REPUBLIC_COORD_REPORT || DEFAULT, now = o.now != null ? (typeof o.now === "number" ? o.now : Date.parse(o.now)) : Date.now();
  let text; try { const st = fs.statSync(file); if (st.size > MAX) return { ok: false, status: "invalid", message: "report is larger than 256 KB" }; text = fs.readFileSync(file, "utf8"); } catch (e) { return { ok: false, status: "unavailable", message: "no coordination report has been produced on this computer yet (node tools/coordination/cli.js report --out=qa-report/coordination-report.json)" }; }
  let r; try { r = JSON.parse(text); } catch (e) { return { ok: false, status: "invalid", message: "the coordination report is not valid JSON" }; }
  const p = Rep.validate(r); if (p.length) return { ok: false, status: "invalid", message: p[0], problems: p.slice(0, 5) };
  const expired = Date.parse(r.validUntil) < now, ageSec = Math.max(0, Math.round((now - Date.parse(r.generatedAt)) / 1000)), nonShared = r.authority.kind !== "remote";
  if (expired || nonShared) r.release = { ok: false, blockers: [{ task: "(report)", why: expired ? `this report expired ${Math.round((now - Date.parse(r.validUntil)) / 60e3)} min ago; refresh it before relying on any gate` : `this report is from a ${r.authority.kind} copy, not the shared registry` }, ...(r.release.blockers || [])].slice(0, 20) };
  return { ok: true, status: expired ? "expired" : nonShared ? "not-shared" : "current", ageSec, expired, report: r };
}
module.exports = { read, DEFAULT };
