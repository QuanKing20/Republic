"use strict";
// Shared visibility measurement for the browser runners.
//
// A control is not "visible" because its box is on the page. It is visible only if it lies inside the app's own
// scrolling column, outside the sticky chrome that covers it (the 94 px dossier ribbon), above the dock at the
// bottom, inside every ancestor that clips its overflow or its painting, and under no other painted element. Each
// runner used to answer that question for itself: some compared a box measured from the view's top with a height
// measured from the scroller's top (one ribbon too generous), some checked the window top instead of the ribbon,
// some read document.scrollWidth while the app scrolls inside `.shell > .main`. This module measures once, and
// judges once.
//
// `measure(opts)` runs inside the page and returns plain geometry (Playwright sends the function source, so it is
// self-contained). `fold()`, `classify()` and `classifyAll()` are pure Node functions: a synthetic fixture can feed
// them numbers, and a runner can feed them a real page, with the same answer.
//
// Paint versus pointer: `elementFromPoint` ignores a cover with `pointer-events:none`, so an opaque banner over a
// button was called visible. During the measurement pass the module forces `pointer-events:auto` on every element
// (one style element, removed in `finally`) and reads `elementFromPoint`; the first *painted* element above the
// target is the covering element. `clip-path: inset()` is intersected like an overflow clip; any other clip-path
// makes the box "confined", so a point that lands on an ancestor counts as covered. A clip that does not narrow the
// box is not a clip.
const DEFAULT = { scroller: ".shell > .main", dock: "#bar", selectors: "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[tabindex]:not([tabindex='-1'])", clearShare: 0.98, barMinWidth: 0.9, cols: 7, rows: 5 };

function measure(opts) {
  const o = opts || {};
  const scroller = o.scroller === undefined ? ".shell > .main" : o.scroller;
  const dockSel = o.dock === undefined ? "#bar" : o.dock;
  const query = o.selectors || "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[tabindex]:not([tabindex='-1'])";
  const cols = o.cols || 7, rows = o.rows || 5;
  const W = innerWidth, H = innerHeight;
  const norm = s => (s || "").replace(/\s+/g, " ").trim();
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
  // Opacity is inherited multiplicatively: a child of an opacity:0 wrapper is invisible even though its own opacity is 1.
  const opacityChain = el => {
    let v = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const p = parseFloat(getComputedStyle(n).opacity); v *= Number.isFinite(p) ? p : 1; if (v < 0.001) return 0; }
    return Math.round(v * 1000) / 1000;
  };
  const painted = t => {
    if (!t || t === document.documentElement || t === document.body) return false;
    const cs = getComputedStyle(t), bg = cs.backgroundColor;
    const m = /rgba?\(([^)]+)\)/.exec(bg), parts = m ? m[1].split(",") : [];
    const alpha = parts.length > 3 ? parseFloat(parts[3]) : (bg === "transparent" ? 0 : 1);
    const bw = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderRightWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth);
    return (Number.isFinite(alpha) && alpha > 0.05) || cs.backgroundImage !== "none" || bw > 0;
  };
  // clip-path: inset(t r b l) is a rectangle like an overflow clip; any other function only makes the box confined.
  const insetOf = cs => {
    const cp = cs.clipPath; if (!cp || cp === "none") return null;
    const m = /^inset\(([^)]*)\)$/.exec(cp); if (!m) return "other";
    const v = m[1].trim().split(/\s+/).filter(Boolean).map(x => (x === "auto" ? "0" : x));
    if (!v.length) return "other";
    const [t, r = t, b = t, l = r] = v;
    const px = (x, base) => (String(x).endsWith("%") ? base * parseFloat(x) / 100 : (parseFloat(x) || 0));
    return { t, r, b, l, px };
  };
  const svgKind = el => !!(el.ownerSVGElement || el.namespaceURI === "http://www.w3.org/2000/svg" || String(el.tagName).toLowerCase() === "svg");
  // Force painted covers to take the pointer for the duration of the measurement, so elementsFromPoint can see them.
  const style = document.createElement("style");
  style.textContent = "*{pointer-events:auto !important}";
  document.head.appendChild(style);
  try {
    // The topmost painted element above the target at (x, y), or null when the target itself is the painted top.
    // With pointer-events forced on, elementFromPoint returns the painted top: the target, or the painted cover above it.
    const coverAt = (el, confining) => (x, y) => {
      const t = document.elementFromPoint(Math.min(W - 1, Math.max(0, x)), Math.min(H - 1, Math.max(0, y)));
      if (!t || t === el || el.contains(t)) return null;
      // A rounded corner samples the control's own ancestor: that is the control's background, not a cover. Inside a
      // non-rectangular clip-path the ancestor's corner is not painted, so an ancestor hit there is a cover.
      if (t.contains(el)) return confining ? t : null;
      return painted(t) ? t : null;
    };
    const items = [];
    for (const el of document.querySelectorAll(query)) {
      if (o.scope && !document.querySelector(o.scope).contains(el)) continue;
      const r = el.getBoundingClientRect(), s = getComputedStyle(el);
      const op = opacityChain(el);
      const inside = barOf(el);
      let clip = inside.length ? { left: 0, top: 0, right: W, bottom: H } : { left: content.left, top: content.top, right: content.right, bottom: content.bottom };
      let by = null, scroll = false, confine = false;
      // What the target itself would lose: an ancestor box that contains it narrows the region but not the target.
      const visArea = c => Math.max(0, Math.min(c.right, r.right) - Math.max(c.left, r.left)) * Math.max(0, Math.min(c.bottom, r.bottom) - Math.max(c.top, r.top));
      if (!inside.length) for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ps = getComputedStyle(p);
        // A clip is only a clip when it narrows the box. An SVG root's overflow:hidden contains its whole glyph, and
        // the fold edge is the scroller region, not an ancestor clip. Counting a clip that changes nothing classified
        // fold-cut seat glyphs as clipped by the SVG and invented an app defect that did not exist.
        let narrow = false;
        if (/(hidden|clip|auto|scroll)/.test(ps.overflowX + ps.overflowY)) {
          const pr = p.getBoundingClientRect();
          const nb = { left: Math.max(clip.left, pr.left), top: Math.max(clip.top, pr.top), right: Math.min(clip.right, pr.right), bottom: Math.min(clip.bottom, pr.bottom) };
          if (visArea(nb) < visArea(clip) - 0.5) { clip = nb; narrow = true; }
          if (/(auto|scroll)/.test(ps.overflowY + ps.overflowX)) scroll = true;
        }
        const ins = insetOf(ps);
        if (ins === "other") {
          // A non-rectangular clip cannot be intersected as a box. It confines the target: a point that lands on an
          // ancestor may be outside the painted shape, so `coverAt` treats that hit as a cover.
          confine = true;
          const pr = p.getBoundingClientRect();
          if (r.left < pr.left - 0.5 || r.top < pr.top - 0.5 || r.right > pr.right + 0.5 || r.bottom > pr.bottom + 0.5) narrow = true;
        } else if (ins) {
          const pr = p.getBoundingClientRect();
          const nb = {
            left: Math.max(clip.left, pr.left + ins.px(ins.l, pr.width)),
            top: Math.max(clip.top, pr.top + ins.px(ins.t, pr.height)),
            right: Math.min(clip.right, pr.right - ins.px(ins.r, pr.width)),
            bottom: Math.min(clip.bottom, pr.bottom - ins.px(ins.b, pr.height)),
          };
          if (visArea(nb) < visArea(clip) - 0.5) { clip = nb; narrow = true; }
        }
        if (narrow && !by && p !== app && !p.contains(app)) by = path(p);
      }
      const vis = { left: Math.max(r.left, clip.left), top: Math.max(r.top, clip.top), right: Math.min(r.right, clip.right), bottom: Math.min(r.bottom, clip.bottom) };
      vis.width = Math.max(0, vis.right - vis.left); vis.height = Math.max(0, vis.bottom - vis.top);
      const share = r.width * r.height ? (vis.width * vis.height) / (r.width * r.height) : 0;
      const hits = { n: 0, self: 0, other: 0, by: [] };
      const at = coverAt(el, confine);
      if (vis.width > 2 && vis.height > 2) {
        // Small controls get a 5 x 4 grid; larger ones the full 7 x 5. The result is a share, not a point count.
        const c = vis.width * vis.height < 2500 ? 5 : cols, rw = vis.width * vis.height < 2500 ? 4 : rows;
        for (let i = 0; i < c; i++) for (let j = 0; j < rw; j++) {
          const x = vis.left + 2 + Math.max(0, vis.width - 4) * i / (c - 1), y = vis.top + 2 + Math.max(0, vis.height - 4) * j / (rw - 1);
          hits.n++;
          const t = at(x, y);
          if (!t) hits.self++;
          else { hits.other++; const k = path(t); if (!hits.by.includes(k)) hits.by.push(k); }
        }
      }
      const selfShare = hits.n ? hits.self / hits.n : null;
      // Label sampling is only useful when the box itself is mostly readable.
      const label = { n: 0, covered: 0, by: [] };
      if (selfShare == null || selfShare >= (o.clearShare || 0.98)) {
        try {
          const rg = document.createRange(); rg.selectNodeContents(el);
          for (const lr of rg.getClientRects()) {
            if (lr.width < 3 || lr.height < 3) continue;
            for (const a of [0.3, 0.7]) {
              const x = lr.left + lr.width * a, y = lr.top + lr.height / 2;
              if (x < vis.left + 1 || x > vis.right - 1 || y < vis.top + 1 || y > vis.bottom - 1) continue;
              label.n++;
              const t = at(x, y);
              if (t) { label.covered++; const k = path(t); if (!label.by.includes(k)) label.by.push(k); }
            }
          }
        } catch (e) { }
      }
      items.push({
        sel: path(el), name: norm(el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("title")).slice(0, 60) || el.tagName.toLowerCase(),
        tag: el.tagName.toLowerCase(), kind: svgKind(el) ? "svg" : "html", rect: box(r), style: { display: s.display, visibility: s.visibility, opacity: +s.opacity }, opacityChain: op,
        inBar: inside.length > 0, barSel: inside.length ? inside[inside.length - 1].sel : null,
        clip: { ...clip, by, scroll, confine }, visible: box(vis), share: Math.round(share * 1000) / 1000,
        hits: { ...hits, selfShare: selfShare == null ? null : Math.round(selfShare * 1000) / 1000 }, label,
      });
    }
    return {
      viewport: [W, H], scroll: [Math.round(scrollX), Math.round(scrollY)],
      scroller: app ? { sel: scroller, rect: box(ar), scrollTop: Math.round(app.scrollTop), scrollLeft: Math.round(app.scrollLeft), scrollHeight: app.scrollHeight, scrollWidth: app.scrollWidth, clientWidth: app.clientWidth, overflowX: Math.max(0, app.scrollWidth - app.clientWidth) } : null,
      document: { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, overflowX: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth) },
      content, bars: bars.map(({ _e, ...b }) => b), items,
    };
  } finally {
    style.remove();
  }
}

/** The region a player can read without scrolling: the scroller minus the sticky chrome. Viewport coordinates. */
const fold = m => m.content;

/** Is the element wholly inside the readable region (ignoring occlusion)? */
const inFold = (item, m) => item.rect.left >= m.content.left - 0.5 && item.rect.right <= m.content.right + 0.5 && item.rect.top >= m.content.top - 0.5 && item.rect.bottom <= m.content.bottom + 0.5;

/**
 * Judge one measured item. status:
 *   hidden            no box, display/visibility/opacity off (the element or an ancestor)
 *   off-screen        the readable part is empty (below the fold, collapsed, or wholly clipped); `reachable` says a scroller can bring it back
 *   obscured          a painted element covers most of the visible box or its label
 *   clipped           an ancestor's overflow or clip-path cuts the box (reachable if that ancestor scrolls)
 *   partially-visible only part of the box is inside the readable region (the dock or the ribbon cuts it)
 *   fully-visible     all of the box is readable and nothing covers it
 */
function classify(item, m, opts) {
  const clear = opts && opts.clearShare != null ? opts.clearShare : DEFAULT.clearShare;
  const reachable = !!(item.clip && item.clip.scroll);
  const base = { sel: item.sel, name: item.name, kind: item.kind || "html", rect: item.rect, visible: item.visible, share: item.share, clearShare: item.hits && item.hits.selfShare, reachable, coveredBy: (item.hits && item.hits.by || []).slice(0, 3), clippedBy: item.clip && item.clip.by, opacityChain: item.opacityChain };
  if (item.style.display === "none" || item.style.visibility === "hidden" || item.style.opacity <= 0.01 || (item.opacityChain != null && item.opacityChain < 0.05)) return { ...base, status: "hidden" };
  if (item.visible.width <= 0.5 || item.visible.height <= 0.5) return { ...base, status: "off-screen" };
  const labelCovered = item.label && item.label.n >= 3 ? item.label.covered / item.label.n : 0;
  if ((item.hits.selfShare != null && item.hits.selfShare < clear) || labelCovered > 0) return { ...base, status: "obscured", labelCovered };
  if (item.share < 0.98) return { ...base, status: item.clip.by || item.clip.confine || item.inBar ? "clipped" : "partially-visible" };
  if (!inFold(item, m) && !item.inBar) return { ...base, status: "partially-visible" };
  return { ...base, status: "fully-visible" };
}
const classifyAll = (m, opts) => m.items.map(i => classify(i, m, opts));
const problems = (m, opts) => classifyAll(m, opts).filter(r => r.status !== "fully-visible");
const byStatus = (m, opts) => classifyAll(m, opts).reduce((a, r) => (a[r.status] = (a[r.status] || 0) + 1, a), {});

/**
 * Which judged items no scroll can bring wholly into the readable region, starting from the page as it stands.
 * A control that peeks from under the dock is not a defect: it is scrollable content. A control that stays cut
 * (or covered) after the scroller centres it is, and that is what the runners report. Every scroller the rescue
 * moves — the column, an inner pane, the document — is restored before the promise settles, so the page after a
 * `trapped` pass is the page before it.
 */
async function trapped(page, m, opts) {
  const o = opts || {};
  const scrollerSel = o.scroller === undefined ? ".shell > .main" : o.scroller;
  const list = o.only || problems(m, o);
  const out = [];
  for (const r of list) {
    const clear = await page.evaluate(({ item, fold, sel }) => {
      const style = document.createElement("style");
      style.textContent = "*{pointer-events:auto !important}";
      document.head.appendChild(style);
      const painted = t => {
        if (!t || t === document.documentElement || t === document.body) return false;
        const cs = getComputedStyle(t), bg = cs.backgroundColor, m = /rgba?\(([^)]+)\)/.exec(bg), p = m ? m[1].split(",") : [];
        const alpha = p.length > 3 ? parseFloat(p[3]) : (bg === "transparent" ? 0 : 1);
        return (Number.isFinite(alpha) && alpha > 0.05) || cs.backgroundImage !== "none";
      };
      const same = e => { const q = e.getBoundingClientRect(); return Math.abs(q.left - item.rect.left) < 2 && Math.abs(q.top - item.rect.top) < 2 && Math.abs(q.width - item.rect.width) < 2; };
      const el = [...document.querySelectorAll(item.sel)].find(same) || [...document.querySelectorAll("button,a,input,select,summary,[role=button]")].find(e => (e.innerText || e.value || "").replace(/\s+/g, " ").trim().slice(0, 60) === item.name && same(e));
      if (!el) { style.remove(); return false; }
      const anc = []; for (let n = el; n; n = n.parentElement) anc.push(n);
      const at = anc.map(n => [n.scrollTop, n.scrollLeft]);
      const doc = document.scrollingElement, dx = doc ? doc.scrollLeft : 0, dy = doc ? doc.scrollTop : 0;
      const restore = () => { for (let i = 0; i < anc.length; i++) { anc[i].scrollTop = at[i][0]; anc[i].scrollLeft = at[i][1]; } if (doc) { doc.scrollLeft = dx; doc.scrollTop = dy; } };
      try {
        el.scrollIntoView({ block: "center", inline: "nearest" });
        // A container with overflow hidden moves under scrollIntoView but not under the user's wheel, so it cannot
        // rescue a control. Only auto/scroll ancestors (and a scrollable document) count as reachable.
        const moved = anc.filter((n, i) => n.scrollTop !== at[i][0] || n.scrollLeft !== at[i][1]);
        const blocked = moved.filter(n => !/^(auto|scroll)$/.test(getComputedStyle(n).overflowY) && !(n === document.documentElement && /^(auto|scroll|visible)$/.test(getComputedStyle(document.body).overflowY)));
        if (blocked.length) return false;
        const q = el.getBoundingClientRect();
        if (q.top < fold.top - 1 || q.bottom > fold.bottom + 1 || q.left < fold.left - 1 || q.right > fold.right + 1) return false;
        const px = [[.5, .5], [.15, .5], [.85, .5], [.5, .2], [.5, .8]].map(([a, b]) => [q.left + q.width * a, q.top + q.height * b]);
        const bad = px.filter(([x, y]) => {
          const t = document.elementFromPoint(Math.min(innerWidth - 1, x), Math.min(innerHeight - 1, y));
          return !!t && t !== el && !el.contains(t) && !t.contains(el) && painted(t);
        });
        return bad.length < 3;
      } finally { restore(); style.remove(); }
    }, { item: { sel: r.sel, name: r.name, rect: r.rect }, fold: m.content, sel: scrollerSel });
    if (!clear) out.push({ sel: r.sel, name: r.name, kind: r.kind || "html", status: r.status });
  }
  return out;
}

/**
 * Pixels of a control that the dock and the ribbon hide. A control cannot lose more pixels than its own height:
 * `bottom - (barTop - 1)` alone printed 84 px for a 75 px box, a number that cannot exist.
 */
function hiddenPx(rect, barTop, ribBottom) {
  const below = Math.max(0, Math.round(rect.bottom - (barTop - 1)));
  const above = Math.max(0, Math.round(ribBottom - (rect.top + 1)));
  return Math.min(Math.round(rect.height), below + above);
}

module.exports = { measure, fold, inFold, classify, classifyAll, problems, byStatus, trapped, hiddenPx, DEFAULT };
