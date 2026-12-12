"use strict";
// Shared visibility measurement for the browser runners.
//
// A control is not "visible" because its box is on the page. It is visible only if it lies inside the app's own
// scrolling column, outside the sticky chrome that covers it (the 94 px dossier ribbon), above the dock at the
// bottom, inside every ancestor that clips its overflow, and under no other painted element. Each runner used to
// answer that question for itself: some compared a box measured from the view's top with a height measured from the
// scroller's top (one ribbon too generous), some checked the window top instead of the ribbon, some read
// document.scrollWidth while the app scrolls inside `.shell > .main`. This module measures once, and judges once.
//
// `measure(opts)` runs inside the page and returns plain geometry (Playwright sends the function source, so it is
// self-contained). `fold()`, `classify()` and `classifyAll()` are pure Node functions: a synthetic fixture can feed
// them numbers, and a runner can feed them a real page, with the same answer.
const DEFAULT = { scroller: ".shell > .main", dock: "#bar", selectors: "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[tabindex]:not([tabindex='-1'])", clearShare: 0.98, barMinWidth: 0.9, cols: 7, rows: 5 };

function measure(opts) {
  const o = opts || {};
  const scroller = o.scroller === undefined ? ".shell > .main" : o.scroller;
  const dockSel = o.dock === undefined ? "#bar" : o.dock;
  const query = o.selectors || "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[tabindex]:not([tabindex='-1'])";
  const cols = o.cols || 7, rows = o.rows || 5;
  const W = innerWidth, H = innerHeight;
  const norm = s => (s || "").replace(/\s+/g, " ").trim();
  const rel = (a, b) => a === b || a.contains(b) || b.contains(a);
  const path = e => {
    if (!e || e === document.body) return "body";
    if (e.id && document.querySelectorAll("#" + CSS.escape(e.id)).length === 1) return "#" + CSS.escape(e.id);
    const parts = []; let n = e;
    while (n && n.nodeType === 1 && n !== document.body && parts.length < 5) {
      let p = n.tagName.toLowerCase();
      if (n.id && document.querySelectorAll("#" + CSS.escape(n.id)).length === 1) { parts.unshift("#" + CSS.escape(n.id)); break; }
      const cls = (typeof n.className === "string" ? n.className : "").trim().split(/\s+/).filter(c => c && !/^(on|off|sel|act|open|new)$/.test(c) && !/\d{3,}/.test(c)).slice(0, 2);
      if (cls.length) p += "." + cls.map(c => CSS.escape(c)).join(".");
      parts.unshift(p); n = n.parentElement;
    }
    return parts.join(" > ");
  };
  const box = r => ({ left: Math.round(r.left * 10) / 10, top: Math.round(r.top * 10) / 10, right: Math.round(r.right * 10) / 10, bottom: Math.round(r.bottom * 10) / 10, width: Math.round(r.width * 10) / 10, height: Math.round(r.height * 10) / 10 });
  const app = scroller ? document.querySelector(scroller) : null;
  const ar = app ? app.getBoundingClientRect() : { left: 0, top: 0, right: W, bottom: H, width: W, height: H };
  // Painted chrome: fixed and sticky boxes, in paint order (later wins the hit test, as in the browser).
  const chrome = [...document.querySelectorAll("body *")].map(e => ({ e, s: getComputedStyle(e), r: e.getBoundingClientRect() }))
    .filter(x => (x.s.position === "fixed" || x.s.position === "sticky") && x.r.width > 40 && x.r.height > 20 && x.r.bottom > 0 && x.r.top < H && x.r.right > 0 && x.r.left < W);
  const spans = x => x.r.width >= ar.width * (o.barMinWidth || 0.9);
  // The content region starts as the scroller inside the window. A bar that spans the column and touches its top or
  // bottom edge is chrome, not content: it shortens the region by its own height (the ribbon), never by a whole view.
  let content = { left: Math.max(0, ar.left), top: Math.max(0, ar.top), right: Math.min(W, ar.right), bottom: Math.min(H, ar.bottom) };
  for (const x of chrome) {
    if (!spans(x)) continue;
    if (x.r.top <= content.top + 3 && x.r.bottom > content.top + 3 && x.r.bottom < content.top + Math.max(400, ar.height * 0.5)) content.top = Math.max(content.top, x.r.bottom);
    if (x.r.bottom >= content.bottom - 3 && x.r.top < content.bottom - 3 && x.r.top > content.bottom - Math.max(400, ar.height * 0.5)) content.bottom = Math.min(content.bottom, x.r.top);
  }
  const dock = dockSel ? document.querySelector(dockSel) : null;
  if (dock) { const dr = dock.getBoundingClientRect(); if (dr.height > 0 && dr.bottom > content.top && dr.top < content.bottom + 1) content.bottom = Math.min(content.bottom, dr.top); }
  const bars = chrome.map(x => ({ sel: path(x.e), position: x.s.position, rect: box(x.r), spans: spans(x), _e: x.e }));
  const barOf = el => bars.filter(b => b._e.contains(el));
  const items = [];
  for (const el of document.querySelectorAll(query)) {
    if (o.scope && !document.querySelector(o.scope).contains(el)) continue;
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (r.width < 1 && s.display !== "none") continue;
    const inside = barOf(el);
    let clip = inside.length ? { left: 0, top: 0, right: W, bottom: H } : { left: content.left, top: content.top, right: content.right, bottom: content.bottom };
    let by = null, scroll = false;
    if (!inside.length) for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p); if (!/(hidden|clip|auto|scroll)/.test(ps.overflowX + ps.overflowY)) continue;
      const pr = p.getBoundingClientRect();
      clip = { left: Math.max(clip.left, pr.left), top: Math.max(clip.top, pr.top), right: Math.min(clip.right, pr.right), bottom: Math.min(clip.bottom, pr.bottom) };
      if (/(auto|scroll)/.test(ps.overflowY + ps.overflowX)) scroll = true;
      if (!by && p !== app && !p.contains(app)) by = path(p);
    }
    const vis = { left: Math.max(r.left, clip.left), top: Math.max(r.top, clip.top), right: Math.min(r.right, clip.right), bottom: Math.min(r.bottom, clip.bottom) };
    vis.width = Math.max(0, vis.right - vis.left); vis.height = Math.max(0, vis.bottom - vis.top);
    const share = r.width * r.height ? (vis.width * vis.height) / (r.width * r.height) : 0;
    const hits = { n: 0, self: 0, other: 0, by: [] };
    if (vis.width > 2 && vis.height > 2) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const x = vis.left + 2 + Math.max(0, vis.width - 4) * i / (cols - 1), y = vis.top + 2 + Math.max(0, vis.height - 4) * j / (rows - 1);
      const t = document.elementFromPoint(Math.min(W - 1, x), Math.min(H - 1, y)); hits.n++;
      if (t && rel(el, t)) hits.self++; else if (t) { hits.other++; const k = path(t); if (!hits.by.includes(k)) hits.by.push(k); }
    }
    const label = { n: 0, covered: 0, by: [] };
    try { const rg = document.createRange(); rg.selectNodeContents(el); for (const lr of rg.getClientRects()) {
      if (lr.width < 3 || lr.height < 3) continue;
      for (const [a, b] of [[.1, .5], [.35, .5], [.65, .5], [.9, .5]]) {
        const x = lr.left + lr.width * a, y = lr.top + lr.height * b;
        if (x < vis.left + 1 || x > vis.right - 1 || y < vis.top + 1 || y > vis.bottom - 1) continue;
        label.n++; const t = document.elementFromPoint(x, y);
        if (t && !rel(el, t)) { label.covered++; const k = path(t); if (!label.by.includes(k)) label.by.push(k); }
      }
    } } catch (e) { }
    items.push({ sel: path(el), name: norm(el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("title")).slice(0, 60) || el.tagName.toLowerCase(),
      tag: el.tagName.toLowerCase(), rect: box(r), style: { display: s.display, visibility: s.visibility, opacity: +s.opacity },
      inBar: inside.length > 0, barSel: inside.length ? inside[inside.length - 1].sel : null,
      clip: { ...clip, by, scroll }, visible: box(vis), share: Math.round(share * 1000) / 1000,
      hits: { ...hits, selfShare: hits.n ? Math.round(hits.self / hits.n * 1000) / 1000 : null }, label });
  }
  return { viewport: [W, H], scroll: [Math.round(scrollX), Math.round(scrollY)], scroller: app ? { sel: scroller, rect: box(ar), scrollTop: Math.round(app.scrollTop), scrollWidth: app.scrollWidth, clientWidth: app.clientWidth, overflowX: Math.max(0, app.scrollWidth - app.clientWidth) } : null,
    document: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, overflowX: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth) },
    content, bars: bars.map(({ _e, ...b }) => b), items };
}

/** The region a player can read without scrolling: the scroller minus the sticky chrome. Viewport coordinates. */
const fold = m => m.content;

/** Is the element wholly inside the readable region (ignoring occlusion)? */
const inFold = (item, m) => item.rect.left >= m.content.left - 0.5 && item.rect.right <= m.content.right + 0.5 && item.rect.top >= m.content.top - 0.5 && item.rect.bottom <= m.content.bottom + 0.5;

/**
 * Judge one measured item. status:
 *   hidden            no box, display/visibility/opacity off
 *   off-screen        the readable part is empty (below the fold or wholly clipped); `reachable` says a scroller can bring it back
 *   obscured          most of the visible box is under another painted element or a bar covers the label
 *   clipped           an ancestor's overflow cuts the box (reachable if that ancestor scrolls)
 *   partially-visible only part of the box is inside the readable region (the dock or the ribbon cuts it)
 *   fully-visible     all of the box is readable and nothing covers it
 */
function classify(item, m, opts) {
  const clear = opts && opts.clearShare != null ? opts.clearShare : DEFAULT.clearShare;
  const reachable = !!(item.clip && item.clip.scroll);
  const base = { sel: item.sel, name: item.name, rect: item.rect, visible: item.visible, share: item.share, clearShare: item.hits && item.hits.selfShare, reachable, coveredBy: (item.hits && item.hits.by || []).slice(0, 3), clippedBy: item.clip && item.clip.by };
  if (item.style.display === "none" || item.style.visibility === "hidden" || item.style.opacity <= 0.01) return { ...base, status: "hidden" };
  if (item.visible.width <= 0.5 || item.visible.height <= 0.5) return { ...base, status: "off-screen" };
  const labelCovered = item.label && item.label.n >= 3 ? item.label.covered / item.label.n : 0;
  if ((item.hits.selfShare != null && item.hits.selfShare < clear) || labelCovered > 0) return { ...base, status: "obscured", labelCovered };
  if (item.share < 0.98) return { ...base, status: item.clip.by || item.inBar ? "clipped" : "partially-visible" };
  if (!inFold(item, m) && !item.inBar) return { ...base, status: "partially-visible" };
  return { ...base, status: "fully-visible" };
}
const classifyAll = (m, opts) => m.items.map(i => classify(i, m, opts));
const problems = (m, opts) => classifyAll(m, opts).filter(r => r.status !== "fully-visible");

/**
 * Which judged items no scroll can bring wholly into the readable region, starting from the page as it stands.
 * A control that peeks from under the dock is not a defect: it is scrollable content. A control that stays cut
 * (or covered) after the scroller centres it is, and that is what the runners report. Every scroller moved is
 * restored before the promise settles.
 */
async function trapped(page, m, opts) {
  const o = opts || {};
  const scrollerSel = o.scroller === undefined ? ".shell > .main" : o.scroller;
  const list = o.only || problems(m, o);
  const keep = await page.evaluate(sel => { const a = document.querySelector(sel), d = document.scrollingElement; return { sel, main: a ? a.scrollTop : null, y: d ? d.scrollTop : scrollY }; }, scrollerSel);
  const out = [];
  try {
    for (const r of list) {
      // The previous item's scroll must be undone, or this item's measured box no longer matches where it now stands.
      await page.evaluate(k => { const a = document.querySelector(k.sel); if (a && k.main != null) a.scrollTop = k.main; if (document.scrollingElement) document.scrollingElement.scrollTop = k.y; }, keep);
      const clear = await page.evaluate(({ item, fold }) => {
        const same = e => { const q = e.getBoundingClientRect(); return Math.abs(q.left - item.rect.left) < 2 && Math.abs(q.top - item.rect.top) < 2 && Math.abs(q.width - item.rect.width) < 2; };
        const el = [...document.querySelectorAll(item.sel)].find(same) || [...document.querySelectorAll("button,a,input,select,summary,[role=button]")].find(e => (e.innerText || e.value || "").replace(/\s+/g, " ").trim().slice(0, 60) === item.name && same(e));
        if (!el) return false;
        // A container with overflow hidden moves under scrollIntoView but not under the user's wheel, so it cannot
        // rescue a control. Only auto/scroll ancestors (and a scrollable document) count as reachable.
        const anc = [];
        for (let n = el.parentElement; n; n = n.parentElement) anc.push(n);
        const at = anc.map(n => n.scrollTop);
        el.scrollIntoView({ block: "center", inline: "nearest" });
        const moved = anc.filter((n, i) => n.scrollTop !== at[i]);
        const blocked = moved.filter(n => !/^(auto|scroll)$/.test(getComputedStyle(n).overflowY) && !(n === document.documentElement && /^(auto|scroll|visible)$/.test(getComputedStyle(document.body).overflowY)));
        if (blocked.length) return false;
        const q = el.getBoundingClientRect();
        if (q.top < fold.top - 1 || q.bottom > fold.bottom + 1 || q.left < fold.left - 1 || q.right > fold.right + 1) return false;
        const px = [[.5, .5], [.15, .5], [.85, .5], [.5, .2], [.5, .8]].map(([a, b]) => [q.left + q.width * a, q.top + q.height * b]);
        const hit = px.map(([x, y]) => document.elementFromPoint(x, y));
        return hit.filter(h => h && !(h === el || el.contains(h) || h.contains(el))).length < 3;
      }, { item: { sel: r.sel, name: r.name, rect: r.rect }, fold: m.content });
      if (!clear) out.push({ sel: r.sel, name: r.name, status: r.status });
    }
  } finally {
    await page.evaluate(k => { const a = document.querySelector(k.sel); if (a && k.main != null) a.scrollTop = k.main; if (document.scrollingElement) document.scrollingElement.scrollTop = k.y; }, keep);
  }
  return out;
}

module.exports = { measure, fold, inFold, classify, classifyAll, problems, trapped, DEFAULT };
