"use strict";
// GitHub as a source of evidence, never as an authority. Everything here is pure (descriptors and parsers) or takes an injected `fetcher`, so tests run offline.
// The one real fetcher (`ghFetcher`) shells out to the existing `gh` CLI with an argument array, only when the CLI is given --online; it uses conditional
// requests (ETag) so an unchanged resource costs a 304, which does not count against the primary rate limit for authenticated requests.
const cp = require("node:child_process");
// STATUS: the issue-dependency endpoints (blockedBy/blocking) are written from memory and are TO VERIFY against docs.github.com (unreachable from the build container).
// Reviews, check-runs and conditional requests (ETag / If-None-Match) are long-standing REST features.
const API = {
  issues: (repo, since) => `repos/${repo}/issues?state=all&per_page=100${since ? "&since=" + encodeURIComponent(since) : ""}`,
  pull: (repo, n) => `repos/${repo}/pulls/${n}`,
  reviews: (repo, n) => `repos/${repo}/pulls/${n}/reviews?per_page=100`,
  checks: (repo, sha) => `repos/${repo}/commits/${sha}/check-runs?per_page=100`,
  commits: (repo, branch) => `repos/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=1`,
  comments: (repo, n) => `repos/${repo}/issues/${n}/comments?per_page=100`,
  blockedBy: (repo, n) => `repos/${repo}/issues/${n}/dependencies/blocked_by`,
  blocking: (repo, n) => `repos/${repo}/issues/${n}/dependencies/blocking`,
  projectItems: "GraphQL: organization/user projectV2 items (one query for all fields; not needed for the prototype)",
};
/** Which check-run names count as which kind of evidence. Conservative: an unmatched name is ignored, never guessed. */
const KIND_MAP = [["security", /codeql|secret[- ]scan|dependency[- ]review/i], ["browser", /real-interface|visual-atlas|inventory|interaction|graphics|browser|playwright|career-interface|art[- ]coherence/i], ["hosted", /^windows|integration|endurance|installed|natural[- ]career|acceptance|node-\d+/i], ["tests", /^test$|^quick$|regression shard|\btests?\b/i]];
/** Which check-run names count as which kind of evidence. Names here are JOB names as GitHub reports them ("Regression shard 2/4", "windows"). A registry may override with `checkMap`. */
const kindOf = (name, map) => { for (const [k, re] of (map || KIND_MAP)) if (re.test(name)) return k; return null; };
const compileMap = m => (Array.isArray(m) ? m.map(x => [x.kind, new RegExp(x.match, "i")]) : null);
const RESULT = { success: "pass", failure: "fail", timed_out: "fail", cancelled: "skipped", skipped: "skipped", neutral: "skipped", action_required: "pending", stale: "skipped", startup_failure: "fail" };
/** check-runs payload -> evidence entries for the exact `sha` only. A run for any other commit is dropped here, so it cannot even be stored against this revision. */
function parseChecks(payload, sha, map, repo) {
  const out = [], seen = new Set(); for (const r of (payload && payload.check_runs) || []) {
    if (!r || r.head_sha !== sha) continue;
    if (repo && (!["github-actions", "github-advanced-security"].includes(r.app?.slug) ||
        !String(r.html_url || "").toLowerCase().startsWith("https://github.com/" + repo.toLowerCase() + "/"))) continue; const kind = kindOf(String(r.name || ""), map); if (!kind) continue;
    const result = r.status !== "completed" ? "pending" : (RESULT[r.conclusion] || "pending"); const k = kind + "|" + r.id; if (seen.has(k)) continue; seen.add(k);
    out.push({ kind, result, revision: sha, runId: String(r.id), url: r.html_url || undefined, at: r.completed_at || r.started_at || undefined, check: String(r.name).slice(0, 120) });
  } return out;
}
/** pull-request reviews -> review entries for the exact `sha` (commit_id). */
function parseReviews(list, sha, map = {}) {
  const out = []; for (const r of list || []) { if (!r || r.commit_id !== sha) continue; const v = r.state === "APPROVED" ? "approve" : r.state === "CHANGES_REQUESTED" ? "changes" : r.state === "COMMENTED" ? "comment" : null; if (!v) continue; const login = String((r.user && r.user.login) || "").toLowerCase(); const dev = map[login]; if (!dev) continue; out.push({ reviewer: dev, verdict: v, revision: sha, at: r.submitted_at, url: r.html_url }); }
  return out;
}
/** native issue dependencies -> task ids, via an issue-number -> task-id map */
const parseDependencies = (list, byIssue) => (Array.isArray(list) ? list : []).map(i => byIssue[i.number]).filter(Boolean).sort();
/** a workflow_run webhook payload -> a small event; the run id is the idempotency key, so a redelivered webhook changes nothing */
function fromWorkflowRun(p) { const w = p && p.workflow_run; if (!w || !/^[0-9a-f]{40}$/.test(w.head_sha || "")) return null; return { eid: "run:" + w.id + ":" + (w.run_attempt || 1), runId: String(w.id), name: String(w.name || ""), revision: w.head_sha, conclusion: w.conclusion || null, status: w.status, branch: w.head_branch || null, url: w.html_url || null, at: w.updated_at || null, prs: (w.pull_requests || []).map(x => x.number) }; }

class Cache {
  constructor(data) { this.m = new Map(Object.entries(data || {})); this.hits = 0; this.misses = 0; this.revalidated = 0; }
  toJSON() { return Object.fromEntries(this.m); }
}
/** Conditional GET through an injected fetcher: fetcher(path, {etag}) -> {status, etag, body}. 304 reuses the cached body. */
function get(fetcher, path, cache) {
  const c = cache.m.get(path), r = fetcher(path, { etag: c && c.etag });
  if (r.status === 304 && c) { cache.revalidated++; cache.hits++; return c.body; }
  if (r.status >= 200 && r.status < 300) { cache.misses++; cache.m.set(path, { etag: r.etag || null, body: r.body }); return r.body; }
  throw Object.assign(new Error(`GitHub returned ${r.status} for ${path}`), { code: "HTTP_" + r.status });
}
/** The real fetcher: `gh api --include`, argument array (no shell), explicit opt-in. Returns {status, etag, body}. */
function ghFetcher(run = (args) => cp.execFileSync("gh", args, { encoding: "utf8", maxBuffer: 32 << 20, stdio: ["ignore", "pipe", "pipe"] })) {
  return (path, o = {}) => {
    const args = ["api", "--include"]; if (o.etag) args.push("-H", `If-None-Match: ${o.etag}`); args.push(path);
    let out; try { out = run(args); } catch (e) { const so = String(e.stdout || ""); if (/^HTTP\/\S+ 304/.test(so)) return { status: 304 }; throw e; }
    const i = out.search(/\r?\n\r?\n/), head = out.slice(0, i), body = out.slice(i).trim(); const m = head.match(/^HTTP\/\S+ (\d+)/), e = head.match(/^etag:\s*(.+)$/im);
    return { status: m ? +m[1] : 0, etag: e ? e[1].trim() : null, body: body ? JSON.parse(body) : null };
  };
}
module.exports = { API, KIND_MAP, kindOf, compileMap, parseChecks, parseReviews, parseDependencies, fromWorkflowRun, Cache, get, ghFetcher };
