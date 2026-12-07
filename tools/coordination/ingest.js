"use strict";
// Automatic evidence from GitHub. Pure with respect to I/O: every request goes through an injected `fetcher` (see github.js), so tests run offline and a real
// run is just `ghFetcher()`. Nothing here trusts a pull-request label or a branch name for acceptance: evidence is stored against the exact commit it ran on,
// and a branch whose head moved is reported as drift, never silently adopted as the task's revision.
const G = require("./gates"), Gh = require("./github"), { branchOwner } = require("./presence"), { CoordError } = require("./registry");
const OPEN = new Set(["claimed", "active", "testing", "review-ready", "integration-ready", "blocked"]);
const SHA = /^[0-9a-f]{40}$/;
/** `<!-- coord: review dev=dev-c verdict=approve rev=<40 hex> -->` in a comment. Identity inside a marker is self-asserted (the team shares one GitHub account), exactly like `--as`. */
function parseMarkers(comments, trustedLogin) {
  if (!trustedLogin) return [];
  const trusted = (Array.isArray(comments) ? comments : []).filter(c => c?.author_association === "OWNER" && c.user?.login?.toLowerCase() === trustedLogin.toLowerCase());
  const out = []; for (const c of trusted) for (const m of String((c && c.body) || "").matchAll(/<!--\s*coord:\s*review\s+([^>]*?)-->/g)) {
    const kv = Object.fromEntries(m[1].trim().split(/\s+/).map(x => x.split("=")).filter(x => x.length === 2));
    if (/^[a-z][a-z0-9_-]{1,23}$/.test(kv.dev || "") && ["approve", "changes", "comment"].includes(kv.verdict) && SHA.test(kv.rev || "")) out.push({ reviewer: kv.dev, verdict: kv.verdict, revision: kv.rev, at: c.created_at, url: c.html_url });
  } return out;
}
function syncTask(reg, t, ctx) {
  const out = { id: t.id, evidence: 0, reviews: 0, head: null, drift: false, refused: [], errors: [] }, get = p => { if (ctx.calls++ >= ctx.maxCalls) throw Object.assign(new Error("call budget used"), { code: "BUDGET" }); return Gh.get(ctx.fetcher, p, ctx.cache); };
  const guard = f => { try { f(); } catch (e) { if (e.code === "BUDGET") throw e; out.errors.push(String(e.code || e.message).slice(0, 80)); } };
  if (t.branch) guard(() => { const tip = (get(Gh.API.commits(ctx.repo, t.branch)) || [])[0]; if (!tip || !SHA.test(tip.sha || "")) return; out.head = tip.sha; reg.noteHead(t.id, tip.sha, ctx.now); out.drift = !!t.revision && t.revision !== tip.sha;
    const dev = branchOwner(reg, t.branch) || t.owner, when = Date.parse(tip.commit && tip.commit.committer && tip.commit.committer.date); if (dev && Number.isFinite(when) && when <= Date.parse(ctx.now) + 300e3) reg.signal(dev, "working", new Date(when).toISOString(), "push"); });
  if (t.revision) guard(() => { for (const e of Gh.parseChecks(get(Gh.API.checks(ctx.repo, t.revision)), t.revision, ctx.map, ctx.repo)) { const r = reg.addEvidence(t.id, e, "github", ctx.now); if (!r.duplicate) out.evidence++; } });
  if (t.pr && t.revision) {
    guard(() => { for (const rv of Gh.parseReviews(get(Gh.API.reviews(ctx.repo, t.pr)), t.revision, ctx.logins || {})) { try { if (!reg.addReview(t.id, rv, ctx.now).duplicate) out.reviews++; } catch (e) { if (e instanceof CoordError) out.refused.push(`${rv.reviewer}: ${e.code}`); else throw e; } } });
    guard(() => { for (const rv of parseMarkers(get(Gh.API.comments(ctx.repo, t.pr)), ctx.repo.split("/")[0])) { try { if (!reg.addReview(t.id, rv, ctx.now).duplicate) out.reviews++; } catch (e) { if (e instanceof CoordError) out.refused.push(`${rv.reviewer}: ${e.code}`); else throw e; } } });
  }
  return out;
}
/** Sync every open task, most important first, within a call budget (a 304 still counts as a call but not against the rate limit). */
function syncAll(reg, o) {
  const ctx = { repo: o.repo, fetcher: o.fetcher, cache: o.cache, now: o.now, map: Gh.compileMap(reg.toJSON().checkMap), logins: o.logins, calls: 0, maxCalls: o.maxCalls || 40 };
  const tasks = Object.values(reg.tasks).filter(t => OPEN.has(t.status)).sort((a, b) => (a.priority < b.priority ? -1 : a.priority > b.priority ? 1 : a.id < b.id ? -1 : 1)), res = []; let truncated = false;
  for (const t of tasks) { try { res.push(syncTask(reg, t, ctx)); } catch (e) { if (e.code === "BUDGET") { truncated = true; break; } throw e; } }
  return { tasks: res.length, evidence: res.reduce((a, r) => a + r.evidence, 0), reviews: res.reduce((a, r) => a + r.reviews, 0), drift: res.filter(r => r.drift).map(r => r.id), refused: res.flatMap(r => r.refused.map(x => `${r.id}: ${x}`)), errors: res.flatMap(r => r.errors.map(x => `${r.id}: ${x}`)), calls: ctx.calls, truncated, cache: { hits: o.cache.hits, misses: o.cache.misses } };
}
/** A `workflow_run` webhook: evidence for the tasks sitting at exactly that commit. Redelivery changes nothing (idempotent by run id and attempt). */
function ingestRun(reg, ev, now) {
  const out = { matched: [], duplicate: false }; if (!ev || !SHA.test(ev.revision || "")) return { ...out, ignored: "not a usable workflow_run event" };
  const kind = Gh.kindOf(ev.name, Gh.compileMap(reg.toJSON().checkMap)); if (!kind) return { ...out, ignored: `workflow "${ev.name}" is not a known evidence kind` };
  const result = ev.status !== "completed" ? "pending" : ({ success: "pass", failure: "fail", timed_out: "fail", startup_failure: "fail", cancelled: "skipped", skipped: "skipped" }[ev.conclusion] || "pending");
  const cands = Object.values(reg.tasks).filter(t => t.revision === ev.revision && t.status !== "accepted"), fresh = cands.filter(t => !reg.seen("obs:" + ev.eid + ":" + t.id)); if (cands.length && !fresh.length) return { ...out, duplicate: true };
  for (const t of fresh) { reg.addEvidence(t.id, { kind, result, revision: ev.revision, runId: ev.runId + "." + (ev.eid.split(":")[2] || 1), url: ev.url, at: ev.at, check: "workflow:" + ev.name }, "github", now); reg.observe(ev.eid + ":" + t.id, t.id, "github", now, "workflow_run"); out.matched.push(t.id); }
  return out;
}
/** Evidence that should exist but does not, per task at its current revision. A missed or cancelled delivery leaves exactly this footprint, so it is what reconciliation reports
 *  (and what a re-read of GitHub repairs). Tasks with no revision, or not yet in testing, have no expectation yet and are not listed. */
function gaps(reg) {
  const d = reg.toJSON ? reg.toJSON() : reg, out = [];
  for (const t of Object.values(d.tasks)) { if (!t.revision || !["testing", "review-ready", "integration-ready"].includes(t.status)) continue;
    const e = G.evidenceStatus(t, d); if (!e.ok) out.push({ id: t.id, status: t.status, revision: t.revision.slice(0, 12), missing: e.missing, failing: e.failing, pending: e.pending }); }
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}
/** Re-read GitHub for every open task (idempotent), then list what is still missing. Safe to run any number of times and after any missed event. */
function reconcile(reg, o) {
  const before = gaps(reg).length, res = syncAll(reg, o), after = gaps(reg);
  return { ...res, gapsBefore: before, gaps: after, repaired: Math.max(0, before - after.length), complete: !res.truncated && !res.errors.length };
}
module.exports = { gaps, reconcile, parseMarkers, syncTask, syncAll, ingestRun, OPEN };
