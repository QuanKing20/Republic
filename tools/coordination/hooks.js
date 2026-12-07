"use strict";
// Claude Code hook handlers and the opt-in settings template. NOTHING here is installed anywhere: hooks/claude-settings.example.json is a file for a person to
// copy into their own settings after approving it. Every handler is local-only, bounded in size and time, and never blocks the session.
//   SessionStart  read-only: prints a short status for the developer (stdout becomes context). No writes.
//   Stop / Notification   append one sanitized line to a local spool file. No network, no registry write, never a decision that blocks the agent.
//   ingest        (run by a person or a scheduled local job) turns spool lines into idempotent "observed" events, which only refresh lastVerified.
const fs = require("node:fs"), crypto = require("node:crypto");
const { sanitize } = require("./handoff"), { analyze } = require("./graph");
const CONTEXT_MAX = 1500, EVENTS = ["SessionStart", "Stop", "Notification"];
const hash = s => crypto.createHash("sha1").update(String(s)).digest("hex").slice(0, 12);

/** Context for a starting session: this developer's tasks, leases about to expire, and the integration-first rule. Deterministic for a given (registry, now). */
function sessionStart(reg, dev, now) {
  const an = analyze(reg.toJSON(), now), T = reg.tasks, n = Date.parse(now), L = [];
  const mine = Object.values(T).filter(t => t.owner === dev && t.status !== "accepted");
  L.push(`Coordination (${dev}) — registry rev ${reg.rev}.`);
  if (an.integrationPending) L.push(`Integration first: ${an.integrationOrder.length} task(s) await integration${an.integrationOrder[0] ? ` (next ${an.integrationOrder[0]})` : ""}; help integrate before starting new features.`);
  for (const t of mine.slice(0, 5)) { const left = t.lease ? Math.round((Date.parse(t.lease.expires) - n) / 3600e3) : null; L.push(`- ${t.id} [${t.status}] ${sanitize(t.title, 70)}${left != null ? (left < 0 ? " — LEASE EXPIRED, renew or release" : left < 6 ? ` — lease ends in ${left} h, renew` : "") : ""}`); }
  if (!mine.length && an.suggestions.length) L.push("No task held. Suggested: " + an.suggestions.filter(s => !s.owner).slice(0, 3).map(s => `${s.id}(${s.priority})`).join(", ") + ".");
  const rv = an.awaitingReview.filter(id => T[id].owner !== dev); if (rv.length) L.push("Awaiting independent review: " + rv.slice(0, 4).join(", ") + ".");
  let s = L.join("\n"); if (Buffer.byteLength(s) > CONTEXT_MAX) s = s.slice(0, CONTEXT_MAX - 1) + "…"; return s;
}
/** One spool line from a hook payload. Only the event name, a hash of the session id, the time and a short sanitized message are kept: no transcript, no cwd, no tool input. */
function spoolLine(event, input, now) {
  const i = input && typeof input === "object" ? input : {}; if (!EVENTS.includes(event)) return null;
  const rec = { v: 1, at: new Date(now).toISOString(), event, session: hash(i.session_id || "none"), msg: event === "Notification" ? sanitize(i.message || "", 160) : "" };
  rec.id = hash([rec.at, event, rec.session].join("|")); return rec;
}
function spoolAppend(file, rec) { if (!rec) return false; fs.appendFileSync(file, JSON.stringify(rec) + "\n"); return true; }
/** Turn spool lines into observed events for the developer's held tasks. Idempotent: a line seen before changes nothing. */
function ingest(reg, file, dev, now) {
  let text = ""; try { text = fs.readFileSync(file, "utf8"); } catch (e) { return { lines: 0, observed: 0, duplicates: 0, malformed: 0 }; }
  const held = Object.values(reg.tasks).filter(t => t.owner === dev && t.lease && ["claimed", "active", "testing"].includes(t.status)); let observed = 0, dup = 0, bad = 0, lines = 0;
  for (const l of text.split("\n")) { if (!l.trim()) continue; lines++; let r; try { r = JSON.parse(l); } catch (e) { bad++; continue; } if (!r || r.v !== 1 || !EVENTS.includes(r.event) || !Number.isFinite(Date.parse(r.at)) || !r.id) { bad++; continue; }
    if (r.event !== "Stop") continue; if (Date.parse(r.at) > Date.parse(now) + 60e3) { bad++; continue; }
    for (const t of held) { const x = reg.observe(`${r.id}:${t.id}`, t.id, dev, r.at, "hook-stop"); x.duplicate ? dup++ : observed++; } }
  return { lines, observed, duplicates: dup, malformed: bad };
}
const SAFE_CMD = /^node tools\/coordination\/cli\.js hook (SessionStart|Stop|Notification)$/;
/** The settings template must contain only our three local handlers: no network tool, no shell chaining, short timeouts, no permission changes. */
function checkSettings(o) {
  const p = []; if (!o || typeof o !== "object" || !o.hooks || typeof o.hooks !== "object") return ["no hooks object"];
  for (const k of Object.keys(o)) if (k !== "hooks" && !k.startsWith("_")) p.push(`unexpected top-level key ${k} (permissions, env and models are not ours to set)`);
  for (const [ev, list] of Object.entries(o.hooks)) { if (!EVENTS.includes(ev)) p.push(`event ${ev} is not one of ${EVENTS.join(", ")}`); for (const g of Array.isArray(list) ? list : []) for (const h of g.hooks || []) {
    if (h.type !== "command") p.push(`${ev}: only command hooks are allowed`); else if (!SAFE_CMD.test(String(h.command))) p.push(`${ev}: command is not the coordination handler: ${String(h.command).slice(0, 60)}`); else if (!String(h.command).endsWith(ev)) p.push(`${ev}: handler event mismatch`);
    if (!(h.timeout > 0 && h.timeout <= 10)) p.push(`${ev}: timeout must be 1-10 seconds`); } }
  const s = JSON.stringify(o); if (/curl|wget|\bgh\b|https?:|--dangerously|bypassPermissions|allow|sudo|\|\||&&|;/.test(s.replace(/"_[a-z]+":"[^"]*"/g, ""))) p.push("template contains a network tool, URL, permission override or command chaining");
  return p;
}
module.exports = { sessionStart, spoolLine, spoolAppend, ingest, checkSettings, EVENTS, CONTEXT_MAX, SAFE_CMD };
