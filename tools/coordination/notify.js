"use strict";
// Completion and blocker notifications. Event-driven means: run this after any registry change (a workflow on the registry branch, or a person's `notify`).
// It builds ONE coalesced digest of notices not yet delivered, sanitized, capped, with hidden markers so a repeat run (or a second environment) never posts the same
// notice twice. Delivery is injected; the default is "plan only". Posting claims each notice in the shared registry first (compare-and-swap), so two environments
// racing to deliver cannot both post it.
const { CoordError } = require("./registry"), H = require("./handoff"), { presence } = require("./presence"), { analyze } = require("./graph");
const MAX = 12, mark = key => `<!-- coord:${String(key).replace(/--+/g, "-_")} -->`, unmark = body => new Set([...String(body).matchAll(/<!-- coord:(.*?) -->/g)].map(m => m[1]));
/** Notices that currently apply, each addressed and worded with what is actually known about the person (active / idle / unknown). */
function plan(reg, now, opts = {}) {
  const an = analyze(reg.toJSON(), now); an.reviewers = Object.entries(reg.toJSON().developers).filter(([, v]) => v.reviewer).map(([k]) => k);
  const ns = H.build(reg, an, now, opts.sent || new Set());
  for (const n of ns) { const t = reg.tasks[n.task]; if (t && t.owner && (n.type === "lease-expired" || n.type === "stalled")) { const p = presence(reg, t.owner, now); n.summary = H.sanitize(`${n.summary} Owner presence: ${p.state} (${p.reason}).`, 400); } }
  const order = { "release-blocker": 0, "blocked": 1, "lease-expired": 2, "stalled": 3, "review-requested": 4, "integration-ready": 5, "consolidate": 6, "ready": 7 };
  return ns.sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9) || (a.task < b.task ? -1 : 1));
}
function digest(reg, notices, now, overflow = 0) {
  const a = reg.authority || { kind: "local" }, head = `**Coordination digest** — registry rev ${reg.rev}, ${a.kind === "remote" ? "shared registry" : "NOT the shared registry (" + a.kind + ")"}, ${new Date(now).toISOString().slice(0, 16)}Z`;
  const show = notices.slice(0, MAX), more = notices.length - show.length + overflow;
  const lines = show.map(n => `- **${n.title}** \`${n.task}\`: ${n.summary} ${n.action} ${mark(n.key)}`);
  for (const n of show) {
    const docs = H.brief(reg.tasks[n.task], a).sources.filter(link => link.includes("/blob/")).slice(0, 2);
    for (const link of docs) {
      const name = link.slice(link.lastIndexOf("/") + 1);
      lines.push("  - [" + name + "](" + link + ")");
    }
  }
  if (more > 0) lines.push(`- …and ${more} more (run \`cli.js notices\`).`);
  return { body: [head, "", ...lines].join("\n") + H.FOOT, keys: show.map(n => n.key), omitted: Math.max(0, more) };
}
/** Post at most one digest of notices that no environment has delivered or is delivering. `poster` = { list(): [body...], post(body) }.
 *  `ledger` = { claim(keys) -> keys this process now owns, confirm(keys), release(keys) } backed by the SHARED registry's compare-and-swap (see Registry.claimDelivery): a
 *  comment list alone cannot stop two environments that read it at the same moment, so nothing is posted without a claim, and only claimed notices are posted. */
function deliver(reg, now, poster, opts = {}) {
  const seen = new Set(reg.deliveredKeys ? reg.deliveredKeys(now) : []); for (const b of poster.list()) for (const k of unmark(b)) seen.add(k);
  const ns = plan(reg, now, { sent: seen }); if (!ns.length) return { posted: false, notices: 0 };
  const d = digest(reg, ns, now); if (opts.dryRun) return { posted: false, notices: ns.length, body: d.body, keys: d.keys };
  const ledger = opts.ledger; if (!ledger) throw new CoordError("NO_LEDGER", "delivery needs the shared registry to claim notices first; run it against the shared store");
  const mine = new Set(ledger.claim(d.keys)); if (!mine.size) return { posted: false, notices: 0, raced: true, note: "another environment has already claimed these notices" };
  const keep = ns.filter(n => mine.has(n.key)), out = digest(reg, keep, now, d.omitted);
  try { poster.post(out.body); } catch (e) { try { ledger.release([...mine]); } catch (x) { } throw e; }
  ledger.confirm(out.keys); const stray = [...mine].filter(k => !out.keys.includes(k)); if (stray.length) ledger.release(stray);
  return { posted: true, notices: out.keys.length, omitted: out.omitted, keys: out.keys };
}
/** The real poster: `gh api` with an argument array and the body on stdin. Only constructed by an explicit --deliver --online. */
function ghPoster(repo, issue, run) {
  const cp = require("node:child_process"), r = run || ((args, input) => cp.execFileSync("gh", args, { encoding: "utf8", input, maxBuffer: 32 << 20, windowsHide: true }));
  return { list() { const meta = JSON.parse(r(["api", `repos/${repo}/issues/${issue}`])), pages = Math.max(1, Math.ceil((meta.comments || 0) / 100)); return JSON.parse(r(["api", `repos/${repo}/issues/${issue}/comments?per_page=100&page=${pages}`])).filter(c => c.user?.login === "github-actions[bot]" || (c.author_association === "OWNER" && c.user?.login?.toLowerCase() === repo.split("/")[0].toLowerCase())).map(c => c.body || ""); },
    post(body) { r(["api", "--method", "POST", `repos/${repo}/issues/${issue}/comments`, "--input", "-"], JSON.stringify({ body })); } };
}
module.exports = { plan, digest, deliver, ghPoster, mark, unmark, MAX };
