"use strict";
// Dependency graph over the registry: what is ready, what is blocked and why, cycles, missing dependencies, integration order, overlapping file ownership,
// work awaiting review or consolidation, and the next actions in integration-first order. Pure: takes the registry data and `now` (ms), never reads a clock.
const PRI = { P0: 0, P1: 1, P2: 2, P3: 3 };
const cmp = (a, b) => PRI[a.priority] - PRI[b.priority] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const OPEN = new Set(["claimed", "active", "blocked", "testing", "review-ready", "integration-ready"]);

// Two path patterns overlap when one's literal part (up to the first wildcard) is a path-prefix of the other's. Conservative on purpose: a false overlap only asks two
// people to talk; a missed one costs a merge conflict. "src/" and "src/a.js" overlap; "src/a.js" and "src/b.js" do not; "src/*.js" overlaps "src/a.js".
function literal(p) { const i = p.search(/[*?[]/); return i < 0 ? p : p.slice(0, i); }
function overlap(a, b) {
  if (a === b) return true;
  const la = literal(a), lb = literal(b), wa = la !== a, wb = lb !== b;
  const under = (x, y) => x === y || y === "" || x.startsWith(y.endsWith("/") ? y : y + "/") || (y.endsWith("/") && x.startsWith(y));
  if (!wa && !wb) return under(a, b) || under(b, a);
  const pa = wa ? la.replace(/[^/]*$/, "") : la, pb = wb ? lb.replace(/[^/]*$/, "") : lb; // a wildcard in the file name still covers its folder
  if (wa && wb) return under(pa, pb) || under(pb, pa);
  const [lit, wild, wl] = wa ? [b, a, la] : [a, b, lb];
  if (!lit.startsWith(wl.replace(/[^/]*$/, ""))) return false;
  const re = new RegExp("^" + wild.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*\*/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, ".*").replace(/\?/g, "[^/]") + "$");
  return re.test(lit) || under(lit, wl.replace(/[^/]*$/, "")) && wl.endsWith("/");
}
const filesOverlap = (A, B) => { const hits = []; for (const a of A) for (const b of B) if (overlap(a, b)) hits.push([a, b]); return hits; };

/** Strongly connected components with more than one task (or a self loop); iterative Tarjan so a long chain cannot overflow the stack. */
function cycles(tasks) {
  const ids = Object.keys(tasks).sort(), idx = new Map(), low = new Map(), on = new Set(), stack = [], out = [];
  let n = 0;
  for (const root of ids) {
    if (idx.has(root)) continue;
    const work = [[root, 0]];
    while (work.length) {
      const top = work[work.length - 1], [v] = top;
      if (top[1] === 0) { idx.set(v, n); low.set(v, n); n++; stack.push(v); on.add(v); }
      const deps = (tasks[v].deps || []).filter(d => tasks[d]);
      if (top[1] < deps.length) { const w = deps[top[1]++]; if (!idx.has(w)) work.push([w, 0]); else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w))); continue; }
      if (low.get(v) === idx.get(v)) { const comp = []; let w; do { w = stack.pop(); on.delete(w); comp.push(w); } while (w !== v); if (comp.length > 1 || (tasks[v].deps || []).includes(v)) out.push(comp.sort()); }
      work.pop();
      if (work.length) { const p = work[work.length - 1][0]; low.set(p, Math.min(low.get(p), low.get(v))); }
    }
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/** Topological order of the given task ids by dependencies (only edges inside the set), ties by priority then id. Tasks inside a cycle are appended last, sorted. */
function order(tasks, ids) {
  const set = new Set(ids), indeg = new Map(), out = new Map();
  for (const id of ids) { indeg.set(id, 0); out.set(id, []); }
  for (const id of ids) for (const d of tasks[id].deps || []) if (set.has(d)) { indeg.set(id, indeg.get(id) + 1); out.get(d).push(id); }
  const ready = ids.filter(i => indeg.get(i) === 0).map(i => tasks[i]).sort(cmp), res = [];
  while (ready.length) { const t = ready.shift(); res.push(t.id); for (const nx of out.get(t.id)) { indeg.set(nx, indeg.get(nx) - 1); if (indeg.get(nx) === 0) { ready.push(tasks[nx]); ready.sort(cmp); } } }
  const left = ids.filter(i => !res.includes(i)).sort(); return res.concat(left);
}

function analyze(reg, nowIn, opts = {}) {
  const now = typeof nowIn === "number" ? nowIn : Date.parse(nowIn); if (!Number.isFinite(now)) throw new Error("analyze needs a valid time");
  const T = reg.tasks, ids = Object.keys(T).sort(), D = reg.developers || {}, staleMs = opts.staleMs || 24 * 3600e3, wipDefault = opts.wip || 3;
  const cyc = cycles(T), inCycle = new Set(cyc.flat()), missing = [];
  for (const id of ids) for (const d of T[id].deps || []) if (!T[d]) missing.push({ task: id, dep: d });
  const missingBy = new Set(missing.map(m => m.task));
  const unmet = id => (T[id].deps || []).filter(d => T[d] && T[d].status !== "accepted");
  // ---- readiness
  const ready = [], blocked = [];
  for (const id of ids) {
    const t = T[id], why = [];
    if (t.status === "accepted") continue;
    if (inCycle.has(id)) why.push({ kind: "cycle", text: "part of a dependency cycle" });
    if (missingBy.has(id)) why.push({ kind: "missing", text: "depends on " + missing.filter(m => m.task === id).map(m => m.dep).join(", ") + " which is not in the registry" });
    const u = unmet(id); if (u.length) why.push({ kind: "dependency", text: "waiting for " + u.join(", ") });
    if (t.status === "blocked" || (t.blockers || []).length) why.push({ kind: "blocker", text: (t.blockers || []).map(b => b.text).join("; ") || "marked blocked" });
    if (why.length) blocked.push({ id, status: t.status, why });
    else if (t.status === "queued" || t.status === "ready") ready.push(id);
  }
  ready.sort((a, b) => cmp(T[a], T[b]));
  // ---- ownership overlap among work in flight (claimed or beyond, not accepted)
  const inflight = ids.filter(i => OPEN.has(T[i].status)), overlaps = [];
  for (let i = 0; i < inflight.length; i++) for (let j = i + 1; j < inflight.length; j++) {
    const a = T[inflight[i]], b = T[inflight[j]], hits = filesOverlap(a.files || [], b.files || []);
    if (hits.length) overlaps.push({ a: a.id, b: b.id, sameOwner: !!a.owner && a.owner === b.owner, files: hits.slice(0, 5).map(h => h[0] === h[1] ? h[0] : h.join(" ~ ")) });
  }
  // ---- queues
  const awaitingReview = ids.filter(i => T[i].status === "review-ready").sort((a, b) => cmp(T[a], T[b]));
  const integrationReady = order(T, ids.filter(i => T[i].status === "integration-ready"));
  const awaitingConsolidation = ids.filter(i => T[i].status === "integration-ready" || (T[i].status === "accepted" && T[i].consolidated === false));
  const integrationOrder = order(T, ids.filter(i => ["review-ready", "integration-ready"].includes(T[i].status) || (T[i].status === "accepted" && T[i].consolidated === false)));
  // ---- stalled: an open task whose last verified activity is old, or whose lease ran out. Never "abandoned": the report asks, it does not reassign.
  const stalled = [];
  for (const id of inflight) { const t = T[id]; if (!t.owner) continue; const seen = t.lastVerified ? Date.parse(t.lastVerified) : null, expired = t.lease && Date.parse(t.lease.expires) <= now;
    if (expired || seen == null || now - seen > staleMs) stalled.push({ id, owner: t.owner, leaseExpired: !!expired, idleMs: seen == null ? null : now - seen }); }
  // ---- load and next actions
  const load = {}; for (const d of Object.keys(D)) load[d] = inflight.filter(i => T[i].owner === d && ["claimed", "active", "testing"].includes(T[i].status)).length;
  const integrationPending = integrationReady.length + awaitingReview.length + ids.filter(i => T[i].kind === "integration" && T[i].status !== "accepted" && !blocked.some(b => b.id === i)).length > 0;
  const held = [], suggestions = [];
  for (const id of ready) { const t = T[id];
    if (integrationPending && t.kind === "feature" && !opts.allowFeatures) { held.push({ id, reason: "integration-first: finish and consolidate completed work before new feature work" }); continue; }
    const clash = inflight.filter(o => T[o].owner !== t.owner && filesOverlap(t.files || [], T[o].files || []).length).map(o => o);
    suggestions.push({ id, priority: t.priority, kind: t.kind, owner: t.owner || null, conflictsWith: clash }); }
  const actions = [];
  for (const id of integrationReady) actions.push({ type: "consolidate", task: id, owner: T[id].owner, why: "completed and verified; integrate before starting new feature work" });
  for (const id of awaitingReview) { const rv = Object.keys(D).filter(d => d !== T[id].owner && (D[d].reviewer || /review|qa/.test(D[d].role))).sort((a, b) => (load[a] || 0) - (load[b] || 0) || (a < b ? -1 : 1)); actions.push({ type: "review", task: id, suggestedReviewers: rv.slice(0, 2), why: "needs an independent reviewer (not the owner)" }); }
  for (const s of stalled) actions.push({ type: s.leaseExpired ? "lease-notice" : "ask-status", task: s.id, owner: s.owner, why: s.leaseExpired ? "lease expired: send a notice and wait; the owner may still be working" : "no verified activity recently: ask for status; do not reassign" });
  for (const b of blocked) if (b.why.some(w => w.kind === "cycle" || w.kind === "missing")) actions.push({ type: "fix-registry", task: b.id, why: b.why.map(w => w.text).join("; ") });
  for (const sgt of suggestions.slice(0, opts.maxSuggestions || 10)) actions.push({ type: "start", task: sgt.id, owner: sgt.owner, conflictsWith: sgt.conflictsWith, why: "ready; dependencies accepted" });
  return { ready, blocked, cycles: cyc, missing, overlaps, awaitingReview, integrationReady, awaitingConsolidation, integrationOrder, stalled, load, held, suggestions, integrationPending, actions };
}
module.exports = { analyze, cycles, order, overlap, filesOverlap, literal, cmp };
