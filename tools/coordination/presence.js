"use strict";
// Who is active, idle or unknown, and WHY. A signal proves only that something happened at a time; silence proves nothing. So:
//   active   a "working" signal (commit seen, registry action, hook start) within activeMs, and no later "stopped"/"waiting" signal
//   idle     the latest signal is "stopped" (a session finished its turn) or "waiting" (it asked for input), recent enough to still mean something
//   unknown  everything else: never heard from, or the last sign of work is old and nothing says the session ended. Never read as "idle" or "abandoned".
// Signals come from: registry actions made as that developer (claims, evidence, transitions...), hook signals (spool ingestion), pushes to a task branch.
const DEFAULTS = { activeMs: 90 * 60e3, knownMs: 12 * 3600e3 };
const fmt = ms => { const m = Math.round(ms / 60e3); return m < 90 ? `${m} min` : m < 36 * 60 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };
/** Latest signal of each kind for a developer, including the registry's own record of what they did. */
function latest(reg, dev) {
  const d = reg.toJSON ? reg.toJSON() : reg, s = (d.signals && d.signals[dev]) || {}, out = {};
  for (const k of ["working", "stopped", "waiting"]) if (s[k]) out[k] = { kind: k, at: s[k].at, source: s[k].source || "signal" };
  for (let i = d.events.length - 1; i >= 0; i--) { const e = d.events[i]; if (e.actor === dev && !["observed", "head-seen", "notice"].includes(e.type)) { if (!out.working || Date.parse(e.at) > Date.parse(out.working.at)) out.working = { kind: "working", at: e.at, source: "registry:" + e.type }; break; } }
  return out;
}
function presence(reg, dev, now, o = {}) {
  const n = typeof now === "number" ? now : Date.parse(now), { activeMs, knownMs } = { ...DEFAULTS, ...o }, L = latest(reg, dev), t = k => (L[k] ? Date.parse(L[k].at) : -Infinity);
  const any = Object.values(L).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] || null;
  if (!any) return { state: "unknown", reason: "no signal has ever been recorded for this developer (no hooks, no registry activity)", lastSignal: null };
  const w = t("working"), st = Math.max(t("stopped"), t("waiting")), stopKind = t("stopped") >= t("waiting") ? "stopped" : "waiting", last = { kind: any.kind, at: any.at, source: any.source };
  if (w >= st && n - w <= activeMs) return { state: "active", reason: `work seen ${fmt(n - w)} ago (${L.working.source})`, lastSignal: last };
  if (st > w && n - st <= knownMs) return { state: "idle", reason: stopKind === "stopped" ? `session finished its turn ${fmt(n - st)} ago` : `waiting for input since ${fmt(n - st)} ago`, lastSignal: last };
  if (w >= st) return { state: "unknown", reason: `last work seen ${fmt(n - w)} ago and nothing says the session ended; cannot tell whether they are still working`, lastSignal: last };
  return { state: "unknown", reason: `last signal is ${fmt(n - st)} old; too old to say`, lastSignal: last };
}
/** Developers whose branch name matches one of their patterns (`*` and `**` wildcards). Used to attribute a push to a person, never a GitHub login (the team shares one). */
const globRe = g => new RegExp("^" + g.split("*").map(x => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$");
function branchOwner(reg, branch) { const d = reg.toJSON ? reg.toJSON() : reg, hit = []; for (const [id, v] of Object.entries(d.developers)) if ((v.branches || []).some(g => globRe(g).test(branch))) hit.push(id); return hit.length === 1 ? hit[0] : null; }
module.exports = { presence, latest, branchOwner, DEFAULTS, fmt };
