"use strict";
// Registry integrity: a hash chain over the event log, plus the checks a reader can run without trusting the writer.
//   Every event carries `h` = hash(previous h + the event), the registry carries `head` (the last h) and `anchor` (the h before the oldest kept event, set when old events are
//   trimmed). Removing, reordering or editing any kept event breaks the chain; an event that names a task that does not exist, or a repeated event id, is refused.
//   What this is and is not: it detects accidental and partial damage, and makes any rewrite visible. A writer who recomputes the whole chain still produces a valid
//   file, so the shared branch's history is the audit log: `appendOnly` compares two versions, and `cli.js verify --history` walks the branch.
const crypto = require("node:crypto");
const canon = v => (Array.isArray(v) ? "[" + v.map(canon).join(",") + "]" : v && typeof v === "object" ? "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}" : JSON.stringify(v === undefined ? null : v));
const link = (prev, e) => crypto.createHash("sha1").update(String(prev || "") + "|" + canon({ id: e.id, at: e.at, type: e.type, task: e.task == null ? null : e.task, actor: e.actor == null ? null : e.actor, data: e.data || {} })).digest("hex").slice(0, 20);
/** Problems found in `d.events` (empty list = intact). Chain checks apply to registries created with `chain: 1`; the id and task checks apply to every registry. */
function check(d) {
  const p = [], ev = Array.isArray(d.events) ? d.events : [], ids = new Set();
  for (const e of ev) { if (!e || typeof e !== "object") continue; if (ids.has(e.id)) { p.push(`event id ${String(e.id).slice(0, 60)} appears twice`); break; } ids.add(e.id); }
  for (const e of ev) if (e && e.task != null && !(d.tasks && d.tasks[e.task])) { p.push(`event ${String(e.id).slice(0, 60)} names a task that does not exist (${String(e.task).slice(0, 40)})`); break; }
  if (d.chain !== 1 && ev.some(e => e && e.h != null)) p.push("events carry integrity hashes but the registry does not declare a chain: the check was switched off");
  if (d.chain === 1) {
    let prev = d.anchor || "";
    for (let i = 0; i < ev.length; i++) { const e = ev[i]; if (!e || e.h !== link(prev, e)) { p.push(`the event log fails its integrity check at position ${i} (${e && String(e.id).slice(0, 60)}): an earlier record was changed, removed or reordered`); break; } prev = e.h; }
    if (!p.length && (d.head || "") !== (ev.length ? ev[ev.length - 1].h : d.anchor || "")) p.push("the registry head does not match its last event: records were added or removed at the end");
  }
  return p;
}
/** Two versions of the same registry, oldest first: the newer must continue the older one's chain (it contains the older head, as an event or as its anchor), and revisions must not go backwards. */
function appendOnly(older, newer) {
  const p = [];
  if (!(newer.rev >= older.rev)) p.push(`revision went backwards (${older.rev} -> ${newer.rev})`);
  if (older.chain === 1 && newer.chain !== 1) p.push("the integrity chain was switched off");
  if (older.chain === 1 && newer.chain === 1 && newer.rev > older.rev && older.head) { const have = new Set([newer.anchor || "", ...(newer.events || []).map(e => e.h)]); if (!have.has(older.head)) p.push(`history was rewritten: the earlier head ${older.head} is not part of the newer log`); }
  return p;
}
module.exports = { check, appendOnly, link, canon };
