"use strict";
// Read-only bridge for tools/qa/lab/dashboard.js. It reads ONE file (the coordination report), validates it and returns it with an explicit trust level. It never writes,
// never runs git or the network, and never lets an old or non-shared report look clean.
//
// Four trust levels, always shown as words (never colour alone):
//   fresh        read from the shared registry, within its 15-minute validity
//   stale        was from the shared registry (or its cached copy) but is past its validity or only a cache: may be out of date
//   unavailable  no report exists or it cannot be read: nothing is known
//   unverified   the content cannot be trusted: a local copy (including the repository seed), an unreadable or malformed report, a clock that disagrees, or an
//                identity claim stronger than "self-asserted"
// Whatever the level, the release section is advisory: identities in the registry are claims, so nothing here ever authorizes a release (`authorizes` is forced false).
const fs = require("node:fs"), path = require("node:path"), Rep = require("./report");
const ROOT = path.resolve(__dirname, "../.."), DEFAULT = path.join(ROOT, "qa-report", "coordination-report.json"), MAX = 256 * 1024, SKEW = 5 * 60e3;
const LABEL = { fresh: "Fresh", stale: "Stale", unavailable: "Unavailable", unverified: "Unverified" };
const out = (trust, reason, message, extra = {}) => ({ ok: trust === "fresh" || trust === "stale", trust, status: trust, label: LABEL[trust], reason, message, advisory: true, authorizes: false, ...extra });
function read(o = {}) {
  const file = o.file || process.env.REPUBLIC_COORD_REPORT || DEFAULT, now = o.now != null ? (typeof o.now === "number" ? o.now : Date.parse(o.now)) : Date.now();
  let text; try { const st = fs.statSync(file); if (st.size > MAX) return out("unverified", "too-large", "the report is larger than 256 KB and was not read"); text = fs.readFileSync(file, "utf8"); }
  catch (e) { return out("unavailable", "missing", "no coordination report has been produced on this computer yet (node tools/coordination/cli.js report --out=qa-report/coordination-report.json)"); }
  let r; try { r = JSON.parse(text); } catch (e) { return out("unverified", "not-json", "the coordination report is not valid JSON"); }
  const p = Rep.validate(r); if (p.length) return out("unverified", "invalid", p[0], { problems: p.slice(0, 5) });
  const gen = Date.parse(r.generatedAt), until = Date.parse(r.validUntil), expired = until < now, ageSec = Math.max(0, Math.round((now - gen) / 1000)), kind = r.authority.kind;
  let trust, reason, message;
  if (gen - now > SKEW) { trust = "unverified"; reason = "future"; message = "the report is dated in the future; this computer's clock or the report is wrong"; }
  else if (kind === "local") { trust = "unverified"; reason = "local-copy"; message = "this report was built from a local file, not the shared registry; it shows work but proves nothing"; }
  else if (kind === "cache") { trust = "stale"; reason = "cached-copy"; message = "this report was built from the last cached copy of the shared registry; it may be out of date"; }
  else if (expired) { trust = "stale"; reason = "expired"; message = `this report expired ${Math.max(0, Math.round((now - until) / 60e3))} min ago; refresh it before relying on it`; }
  else { trust = "fresh"; reason = "current"; message = "read from the shared registry within the last 15 minutes"; }
  r.release = { noRecordedBlockers: trust === "fresh" ? r.release.noRecordedBlockers : false, authorizes: false, advisory: true, assurance: "self-asserted", blockers: trust === "fresh" ? r.release.blockers || [] : [{ task: "(report)", why: message }, ...(r.release.blockers || [])].slice(0, 20) };
  return out(trust, reason, message, { ageSec, expired, report: r });
}
const PILOT = "git:https://github.com/QuanKing20/Republic.git#coordination/registry";
let refreshStarted = -Infinity, refreshing;
function refresh() {
  if (process.env.REPUBLIC_COORD_STORE !== PILOT || process.env.REPUBLIC_COORD_REPORT ||
      refreshing || Date.now() - refreshStarted < 60_000) return refreshing;
  refreshStarted = Date.now();
  refreshing = new Promise(resolve => {
    require("node:child_process").execFile(process.execPath, [path.join(__dirname, "cli.js"), "report", "--out=" + DEFAULT],
      { cwd: ROOT, timeout: 30_000, windowsHide: true }, () => resolve());
  }).finally(() => { refreshing = null; });
  return refreshing;
}
module.exports = { read, refresh, DEFAULT, LABEL, PILOT };
