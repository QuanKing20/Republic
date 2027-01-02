"use strict";
// CHAMBER ADAPTER BOUNDARY — one explicit contract for the shared Chamber theme and alternative scene views.
// A theme adapter owns html-level tokens/components; a view adapter owns one screen host (elections, press, poll,
// legislature, executive, night...). Every mount has a matching unmount. The boundary snapshots and restores the
// scoped attributes/classes it owns, so switching a design back to Original is exact and reversible.
// Rendering and adapter hooks must not touch game state or draw random numbers (checked in browser evidence).
const Chamber = (() => {
  const SCHEMA = "federalis.chamber-adapter/1";
  // Tokens derived from the approved Opening C (Chamber) reference at exact #266. Future shared theme adapters
  // may override --ch-* tokens in their own namespace; they must not recolor Opening C (.op/.op-C).
  const TOKENS = Object.freeze({
    paper: "#10151c", panel: "#1b2128", ink: "#fff4d9", soft: "#d3cabb", line: "#59554e",
    accent: "#f4cd85", inverse: "#261a10", serif: 'Georgia,"Times New Roman",serif', sans: '"Segoe UI",Arial,sans-serif'
  });
  const HOSTS = Object.freeze(["office", "elections", "press", "poll", "legislature", "executive", "night"]);
  const HOST_SELECTORS = Object.freeze({
    office: '.view[data-screen="Office"]', elections: '.view[data-screen="Elections"]',
    press: '.view[data-screen="News"]', poll: '.view[data-screen="News"]',
    legislature: '.view[data-screen="Legislature"]', executive: '.view[data-screen="Executive"]',
    night: '.night[role="dialog"]'
  });
  const ID_RE = /^[a-z][a-z0-9-]{1,39}$/;
  const NS_RE = /^ch-[a-z0-9-]{1,40}$/;
  const themeReg = new Map(), viewReg = new Map();
  const active = { theme: null, views: {} };
  const doc = () => typeof document !== "undefined" ? document : null;

  function snapshot(node) {
    const attrs = {};
    for (const a of Array.from(node.attributes || [])) if (a.name.indexOf("data-ch-") === 0) attrs[a.name] = a.value;
    return { attrs, classes: Array.from(node.classList || []) };
  }
  function restore(node, snap) {
    const saved = snap || { attrs: {}, classes: null };
    for (const a of Array.from(node.attributes || [])) if (a.name.indexOf("data-ch-") === 0) node.removeAttribute(a.name);
    for (const [k, v] of Object.entries(saved.attrs || {})) node.setAttribute(k, v);
    if (saved.classes) {
      // Only restore namespaced adapter classes; unrelated runtime classes (for example proto/proto-a shell
      // switches toggled by the preview renderer) may have changed since the snapshot and must not be re-added.
      const keep = new Set(saved.classes);
      for (const c of Array.from(node.classList || [])) if ((c.indexOf("ch-") === 0 || c.indexOf("chv-") === 0) && !keep.has(c)) node.classList.remove(c);
      for (const c of keep) if ((c.indexOf("ch-") === 0 || c.indexOf("chv-") === 0) && node.classList && !node.classList.contains(c)) node.classList.add(c);
    }
  }
  function validate(kind, a) {
    if (!a || typeof a !== "object") throw new Error("Chamber adapter must be an object");
    if (!ID_RE.test(String(a.id || ""))) throw new Error("Chamber adapter id must use lowercase letters, digits and hyphens");
    if (a.schema !== SCHEMA) throw new Error("Chamber adapter schema must be " + SCHEMA);
    if (typeof a.version !== "string" || !a.version) throw new Error("Chamber adapter needs a version");
    if (typeof a.mount !== "function" || typeof a.unmount !== "function") throw new Error("Chamber adapter needs mount and unmount");
    const ns = String(a.namespace || "");
    if (kind === "theme" ? !NS_RE.test(ns) : !/^chv-[a-z0-9-]{1,40}$/.test(ns)) throw new Error("Chamber adapter namespace must use ch- for themes and chv- for views");
    if (kind === "view" && !HOSTS.includes(a.host)) throw new Error("Chamber view host is not supported: " + a.host);
    return a;
  }
  function registerTheme(a) {
    validate("theme", a);
    if (themeReg.has(a.id)) throw new Error("Theme adapter already registered: " + a.id);
    themeReg.set(a.id, a);
    return () => { if (active.theme && active.theme.id === a.id) restoreTheme(); themeReg.delete(a.id); };
  }
  function registerView(a) {
    validate("view", a);
    const key = a.host + "/" + a.id;
    if (viewReg.has(key)) throw new Error("View adapter already registered: " + key);
    viewReg.set(key, a);
    return () => { if (active.views[a.host] && active.views[a.host].id === a.id) restoreView(a.host); viewReg.delete(key); };
  }
  function restoreTheme(root) {
    const r = root || (doc() && doc().documentElement);
    const t = active.theme;
    if (!t || !r) return false;
    active.theme = null;
    try { t.adapter.unmount(r, { tokens: TOKENS, id: t.id, namespace: t.adapter.namespace, kind: "theme" }); }
    finally { restore(r, t.prev); }
    return true;
  }
  function applyTheme(id, root) {
    const r = root || (doc() && doc().documentElement);
    if (!r) return null;
    const want = id && String(id) !== "original" ? String(id) : null;
    if (active.theme && active.theme.id === want) return want;
    if (active.theme) restoreTheme(r);
    if (!want) return null;
    const a = themeReg.get(want);
    if (!a) throw new Error("Unknown theme adapter: " + want);
    const prev = snapshot(r);
    try { a.mount(r, { tokens: TOKENS, id: a.id, namespace: a.namespace, kind: "theme" }); }
    catch (e) { restore(r, prev); throw e; }
    r.setAttribute("data-ch-theme", a.id);
    r.setAttribute("data-ch-lane", "theme:" + a.id);
    active.theme = { id: a.id, adapter: a, prev };
    return a.id;
  }
  function restoreView(host, root) {
    const r = root || doc();
    const rec = active.views[host];
    if (!rec) return false;
    delete active.views[host];
    if (rec.pending || !rec.target) return false;
    try { rec.adapter.unmount(rec.target, { tokens: TOKENS, host, id: rec.id, namespace: rec.adapter.namespace, kind: "view" }); }
    finally { restore(rec.target, rec.prev); }
    return true;
  }
  function mountView(host, id, root) {
    if (!HOSTS.includes(host)) throw new Error("Chamber view host is not supported: " + host);
    const r = root || doc();
    if (!r) return null;
    const want = id && String(id) !== "original" ? String(id) : null;
    if (active.views[host] && active.views[host].id === want) return want;
    if (active.views[host]) restoreView(host, r);
    if (!want) return null;
    const a = viewReg.get(host + "/" + want);
    if (!a) throw new Error("Unknown view adapter: " + host + "/" + want);
    const target = r.querySelector ? r.querySelector(HOST_SELECTORS[host]) : null;
    if (!target) { active.views[host] = { id: want, adapter: a, pending: true, prev: null, target: null }; return want; }
    const prev = snapshot(target);
    try { a.mount(target, { tokens: TOKENS, host, id: a.id, namespace: a.namespace, kind: "view" }); }
    catch (e) { restore(target, prev); throw e; }
    target.setAttribute("data-ch-view", host + ":" + a.id);
    target.setAttribute("data-ch-lane", "view:" + a.id);
    active.views[host] = { id: a.id, adapter: a, prev, target };
    return a.id;
  }
  function restoreViews(root) {
    const keys = Object.keys(active.views);
    for (const h of keys) restoreView(h, root);
    return keys.length;
  }
  function syncViews(choices, root) {
    const want = choices || {};
    for (const h of HOSTS) mountView(h, want[h] || null, root);
    for (const h of Object.keys(active.views)) if (!HOSTS.includes(h)) restoreView(h, root);
    return Object.fromEntries(HOSTS.map(h => [h, active.views[h] ? active.views[h].id : null]));
  }
  function restoreAll(root) {
    const r = root || doc();
    const n = restoreViews(r);
    if (restoreTheme(r && r.documentElement ? r.documentElement : r)) return n + 1;
    return n;
  }
  // The foundation theme is an adapter like any future lane: styles live in scoped CSS and the adapter only owns
  // its root attribute, so switching back to Original removes every foundation attribute and restores the DOM.
  registerTheme({
    schema: SCHEMA, id: "foundation", label: "Chamber foundation", version: "1.0.0", namespace: "ch-foundation",
    mount(root) { root.setAttribute("data-ch-theme", "foundation"); },
    unmount(root) { if (root.getAttribute("data-ch-theme") === "foundation") root.removeAttribute("data-ch-theme"); }
  });
  // CHAMBER 01 (#287 529e9109): FB1 transfer through the same boundary. CSS is byte-exact from #287 and scoped to
  // body.chm; the standalone pill and federalis.chamber01.mode storage are not loaded (Designs owns switching and
  // preview storage stays federalis.compare09). Both Office alternatives stay selectable; no owner choice is inferred.
  for (const [id, mode, label] of [["chamber-a", "a", "Chamber 01 · A · Institutional"], ["chamber-b", "b", "Chamber 01 · B · Command desk"]]) {
    registerTheme({
      schema: SCHEMA, id, label, version: "1.0.0", namespace: "ch-chamber01",
      mount(root) { const b = doc() && doc().body; if (b) { b.classList.add("chm"); b.setAttribute("data-chm", mode); } },
      unmount(root) { const b = doc() && doc().body; if (b) { b.classList.remove("chm"); if (b.getAttribute("data-chm") === mode) b.removeAttribute("data-chm"); } }
    });
  }
  function listThemes() { return [...themeReg.values()].map(a => ({ id: a.id, label: a.label || a.id, version: a.version })); }
  function listViews(host) {
    return [...viewReg.values()].filter(a => !host || a.host === host).map(a => ({ host: a.host, id: a.id, label: a.label || a.id, version: a.version }));
  }
  function status() {
    return {
      schema: SCHEMA, theme: active.theme ? active.theme.id : null,
      views: Object.fromEntries(HOSTS.map(h => [h, active.views[h] ? active.views[h].id : null])),
      tokens: TOKENS, hosts: [...HOSTS], themes: listThemes(), viewsRegistered: listViews()
    };
  }
  return Object.freeze({
    SCHEMA, TOKENS, HOSTS, HOST_SELECTORS, registerTheme, registerView, applyTheme, restoreTheme,
    mountView, restoreView, restoreViews, restoreAll, syncViews, listThemes, listViews, status
  });
})();
if (typeof window !== "undefined") window.Chamber = Chamber;
