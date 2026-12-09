"use strict";
// Objective visual QA, collection half: functions that run INSIDE the page (Playwright page.evaluate) and return plain JSON facts. They decide nothing;
// core.js judges. Each is a real function (not a string) so a syntax error fails loudly in node --check.

/** Make pixel sampling meaningful: freeze motion and hide all glyphs so a screenshot shows only what is behind the text.
 *  SVG text is painted by `fill`/`stroke`, which CSS `color` does not reach: without the second rule every label in the map,
 *  the seating plan and the charts stayed painted in the "no text" frame, so it was identical to the normal one and the audit
 *  could only say "not painted" about text a person reads on the screen. */
function hideText() {
  const s = document.createElement("style"); s.id = "__qa_hide_text";
  s.textContent = "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;text-decoration-color:transparent!important;transition:none!important;animation:none!important}svg text,svg tspan{fill:transparent!important;stroke:transparent!important}::placeholder{color:transparent!important}";
  document.head.appendChild(s);
}
function showText() { const s = document.getElementById("__qa_hide_text"); if (s) s.remove(); }
function freeze() {
  if (document.getElementById("__qa_freeze")) return;
  const s = document.createElement("style"); s.id = "__qa_freeze"; s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}"; document.head.appendChild(s);
}

/** Everything the judgement needs about the current view of the page. */
function collect(opts) {
  const W = innerWidth, H = innerHeight;
  const norm = s => (s || "").replace(/\s+/g, " ").trim();
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.01; };
  // every closed <details> on the way up, not only the nearest one: a card can itself be collapsed while a summary inside it
  // is the inner details' own control. A closed details keeps its content laid out (content-visibility: hidden), so those
  // boxes still report a rect and pass a nearest-ancestor test even though nothing of them is painted.
  const inClosed = e => {
    for (let d = e.closest("details:not([open])"); d; d = d.parentElement ? d.parentElement.closest("details:not([open])") : null) {
      const sm = [...d.children].find(c => c.tagName === "SUMMARY");
      if (!(sm && sm.contains(e))) return true;
    }
    return false;
  };
  const hiddenByAncestor = e => { if (inClosed(e)) return true; for (let a = e; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0 || a.hidden || a.getAttribute("aria-hidden") === "true" && false) return true; } return false; };
  const cssPath = e => {
    if (e.id && document.querySelectorAll("#" + CSS.escape(e.id)).length === 1) return "#" + CSS.escape(e.id);
    const parts = []; let n = e;
    while (n && n.nodeType === 1 && n !== document.body && parts.length < 6) {
      let p = n.tagName.toLowerCase();
      if (n.id && document.querySelectorAll("#" + CSS.escape(n.id)).length === 1) { parts.unshift("#" + CSS.escape(n.id)); break; }
      const cls = (typeof n.className === "string" ? n.className : "").trim().split(/\s+/).filter(c => c && !/^(on|sel|fx|hov|act|open|new)$/.test(c) && !/\d{3,}/.test(c)).slice(0, 2);
      if (cls.length) p += "." + cls.map(c => CSS.escape(c)).join(".");
      const par = n.parentElement; if (par) { const same = [...par.children].filter(c => c.tagName === n.tagName); if (same.length > 1) p += `:nth-of-type(${same.indexOf(n) + 1})`; }
      parts.unshift(p); n = n.parentElement;
    }
    return parts.join(" > ");
  };
  const box = r => ({ x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 });
  const rgba = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a[3] == null ? 1 : a[3]]; };
  const rel = (a, b) => a === b || a.contains(b) || b.contains(a);
  const name = e => norm(e.getAttribute("aria-label") || e.getAttribute("title") || e.innerText || e.value || e.alt || e.tagName.toLowerCase()).slice(0, 60);
  const scope = opts && opts.scope ? document.querySelector(opts.scope) || document.body : document.body;
  // The app keeps its own scroll region (the content column above the command bar), so the page can no longer scroll
  // and a clipped body must not be read as "no horizontal overflow": the column reports its own content width.
  const app = document.querySelector(".shell > .main");
  const out = { viewport: [W, H], scroll: [Math.round(scrollX), Math.round(scrollY)], docHeight: document.documentElement.scrollHeight, overflowX: (() => { const clipped = e => /(hidden|clip)/.test(getComputedStyle(e).overflowX); const fromDoc = clipped(document.documentElement) || clipped(document.body) ? 0 : Math.max(0, document.documentElement.scrollWidth - W); const fromApp = app ? Math.max(0, app.scrollWidth - app.clientWidth) : 0; return Math.max(fromDoc, fromApp); })(), texts: [], controls: [], clips: [], headings: [], groups: [], fixed: [] };

  // ---- text facts (line boxes of the real glyph runs, effective colour, effects pixel sampling cannot judge)
  const skip = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "OPTION", "HEAD", "TITLE", "META", "LINK"]);
  const all = scope.querySelectorAll("*");
  const clipTexts = [];
  // fixed and sticky bars: scrolled content passes under their border and shadow, so a line that touches one is not measured against the bar's edge (it is measured at the scroll position where it is clear)
  const bars = []; for (const f of document.querySelectorAll("body *")) { const ps = getComputedStyle(f).position; if (ps !== "fixed" && ps !== "sticky") continue; const br = f.getBoundingClientRect(); if (br.width > 40 && br.height > 20 && br.right > 0 && br.bottom > 0 && br.left < W && br.top < H) bars.push(br); }
  const nearBar = rs => rs.some(r => bars.some(b => r.x < b.right + 3 && r.x + r.w > b.left - 3 && r.y < b.bottom + 3 && r.y + r.h > b.top - 3));
  for (const el of all) {
    if (skip.has(el.tagName) || out.texts.length >= (opts && opts.maxTexts || 1200)) continue;
    let own = ""; const nodes = []; for (const n of el.childNodes) if (n.nodeType === 3 && norm(n.textContent)) { own += " " + n.textContent; nodes.push(n); }
    own = norm(own); if (!own) continue;
    const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || inClosed(el)) continue;
    const rects = []; for (const n of nodes) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) rects.push(r); }
    if (!rects.length) continue;
    // Keep structural clipping checks for intersecting text. Sample contrast only on individual lines fully inside
    // the vertical scrollport so its edge or border cannot stand in for the text background.
    let top = -Infinity, bottom = Infinity;
    for (let child = el, a = el.parentElement; a && a !== document.body; child = a, a = a.parentElement) {
      if (getComputedStyle(child).position === "fixed") break;
      const overflowY = getComputedStyle(a).overflowY;
      if (!["auto", "scroll"].includes(overflowY) || a.scrollHeight <= a.clientHeight + 1) continue;
      const start = a.getBoundingClientRect().top + a.clientTop;
      top = Math.max(top, start);
      bottom = Math.min(bottom, start + a.clientHeight);
    }
    const intersecting = rects.map(r => ({ x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(W, r.right) - Math.max(0, r.left), h: Math.min(H, r.bottom) - Math.max(0, r.top), inside: r.top >= top && r.bottom <= bottom }))
      .filter(r => r.w > 1 && r.h > 1 && Math.min(r.y + r.h, bottom) - Math.max(r.y, top) > 1);
    if (!intersecting.length) continue;
    const sel = cssPath(el), text = own.slice(0, 60);
    clipTexts.push({ el, sel, text });
    const on = intersecting.filter(r => r.inside);
    if (!on.length) continue;
    let alpha = 1, effects = [], bgImg = false;
    // SVG text paints with `fill`; its stroke is the halo behind the glyph, and CSS `color` says nothing about either. A paint
    // that is not a solid colour (a gradient or pattern reference) leaves no single ink to judge: that text goes to review.
    const ink = (v, o) => { const c = rgba(v); if (!c || c[3] < 0.01) return null; const op = parseFloat(o); return [c[0], c[1], c[2], c[3] * (isFinite(op) ? Math.max(0, Math.min(1, op)) : 1)]; };
    const inSvg = !!el.closest("svg");
    const fill = inSvg ? ink(cs.fill, cs.fillOpacity) : null;
    const stroke = inSvg ? ink(cs.stroke, cs.strokeOpacity) : null;
    const hasComplexPaint = (value, opacity) => value !== "none" && parseFloat(opacity) !== 0 && !rgba(value);
    let fg = inSvg ? fill || stroke : rgba(cs.color);
    const svgOpen = inSvg && (!fg || hasComplexPaint(cs.fill, cs.fillOpacity) || hasComplexPaint(cs.stroke, cs.strokeOpacity));
    if (!fg) { if (!inSvg) continue; fg = [0, 0, 0, 1]; }
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      const s = getComputedStyle(a); alpha *= +s.opacity;
      if (a !== el || true) { if (s.backgroundImage !== "none") bgImg = true; }
      if (s.mixBlendMode !== "normal" && !effects.includes("mix-blend-mode")) effects.push("mix-blend-mode");
      if (s.filter !== "none" && !effects.includes("filter")) effects.push("filter");
      if (s.backdropFilter && s.backdropFilter !== "none" && a !== el) { /* backdrop is in the pixels */ }
      if (a === el && (s.webkitBackgroundClip === "text" || s.backgroundClip === "text")) effects.push("background-clip:text");
    }
    // multi-point coverage: every ~6 px along each line box, at three heights; a column is covered when another painted element is on top at any of them. The measured rects are then
    // cut down to the uncovered columns, so a bar over half a line cannot lend its colour to the contrast measurement (a centre-only probe misses a line half under a bar)
    let covered = null, colsAll = 0, colsCov = 0; const clearRects = [];
    for (const r of on) {
      const n = Math.max(1, Math.ceil(r.w / 6)), cw = r.w / n; let run = null;
      for (let c = 0; c < n; c++) {
        const x = Math.min(W - 1, Math.max(0, r.x + cw * (c + .5))); let hit = null;
        for (const f of [.2, .5, .8]) { const y = Math.min(H - 1, Math.max(0, r.y + r.h * f)), top = document.elementFromPoint(x, y); if (top && !rel(el, top) && getComputedStyle(top).display !== "none" && !top.closest("svg")) { hit = cssPath(top); break; } }
        colsAll++; if (hit) { colsCov++; covered = covered || hit; if (run) { clearRects.push(run); run = null; } } else if (run) run.w += cw; else run = { x: r.x + cw * c, y: r.y, w: cw, h: r.h };
      }
      if (run) clearRects.push(run);
    }
    const coveredShare = colsAll ? colsCov / colsAll : 0;
    // The element transform includes viewBox fitting and local transforms. Use the painted vertical length for text size.
    const matrix = inSvg && typeof el.getScreenCTM === "function" ? el.getScreenCTM() : null;
    const sx = matrix ? Math.hypot(matrix.a, matrix.b) : 1;
    const sy = matrix ? Math.hypot(matrix.c, matrix.d) : 1;
    const px = parseFloat(cs.fontSize) * sy;
    // Only a solid, opaque stroke under a real fill can be used as a halo. Translucent groups still depend on the page below.
    const firstPaint = inSvg && cs.paintOrder.split(/\s+/).find(part => part === "stroke" || part === "fill");
    const strokeScale = cs.vectorEffect === "non-scaling-stroke" ? 1 : Math.min(sx, sy);
    const halo = matrix && !svgOpen && fill && stroke && alpha === 1 && stroke[3] === 1
      && firstPaint === "stroke" && parseFloat(cs.strokeWidth) * strokeScale >= 1 ? stroke.slice(0, 3) : null;
    const disabled = !!(el.disabled || el.closest("[disabled],[aria-disabled=true]"));
    out.texts.push({ sel: cssPath(el), text: own.slice(0, 60), rects: on.map(r => ({ x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.w * 10) / 10, h: Math.round(r.h * 10) / 10 })), color: fg.slice(0, 3), alpha: Math.max(0, Math.min(1, fg[3] * alpha)), size: px, bold: +cs.fontWeight >= 700, disabled, core: !!el.closest("main,#app,.view") && !el.closest("nav,header,footer,.rail,.top"), svg: svgOpen, halo, effects, bgImage: bgImg, nearBar: nearBar(on), covered, coveredShare: Math.round(coveredShare * 100) / 100, clearRects: coveredShare > 0 ? clearRects.filter(c => c.w >= 6).map(c => ({ x: Math.round(c.x * 10) / 10, y: Math.round(c.y * 10) / 10, w: Math.round(c.w * 10) / 10, h: Math.round(c.h * 10) / 10 })) : null });
  }

  // ---- controls: hit test on a 3x3 grid inside the part of the control that is inside the window and its clipping ancestors
  const CTL = "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=menuitem],[role=link],[tabindex]:not([tabindex='-1'])";
  const modal = [...document.querySelectorAll('[aria-modal="true"],dialog[open],.drawer[role="dialog"]')].filter(vis).pop() || null;
  for (const el of scope.querySelectorAll(CTL)) {
    if (out.controls.length >= (opts && opts.maxControls || 400) || !vis(el) || hiddenByAncestor(el) || el.closest("svg") || el.closest("[aria-hidden=true]")) continue;
    if (modal && !modal.contains(el)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    // visible part: window, then every ancestor that clips
    let vx0 = Math.max(0, r.left), vy0 = Math.max(0, r.top), vx1 = Math.min(W, r.right), vy1 = Math.min(H, r.bottom), scrollReach = false;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p); if (!/(hidden|clip|auto|scroll)/.test(ps.overflowX + ps.overflowY)) continue; const pr = p.getBoundingClientRect();
      vx0 = Math.max(vx0, pr.left); vy0 = Math.max(vy0, pr.top); vx1 = Math.min(vx1, pr.right); vy1 = Math.min(vy1, pr.bottom);
      if (/(auto|scroll)/.test(ps.overflowY) && p.scrollHeight > p.clientHeight + 1) scrollReach = true;
    }
    const vw = Math.max(0, vx1 - vx0), vh = Math.max(0, vy1 - vy0), frac = r.width * r.height ? (vw * vh) / (r.width * r.height) : 0;
    // dense probe: a 7x5 grid whose outer ring sits 2 px inside every edge and corner (so a bar that hides only the bottom strip or one corner is seen), plus points along the label glyph boxes
    const hits = []; if (vw > 2 && vh > 2) for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) {
      const a = i / 6, b = j / 4, x = vx0 + 2 + Math.max(0, vw - 4) * a, y = vy0 + 2 + Math.max(0, vh - 4) * b, t = document.elementFromPoint(Math.min(W - 1, x), Math.min(H - 1, y));
      hits.push({ hit: !t ? "none" : rel(el, t) ? "self" : "other", by: t && !rel(el, t) ? cssPath(t) : null, centre: i === 3 && j === 2, edge: i === 0 || i === 6 || j === 0 || j === 4, row: j, col: i });
    }
    const label = { n: 0, covered: 0, by: [] };
    // Same 1 px inset the hit grid uses (it starts 2 px inside): a point in the last fraction of a pixel before the control's own
    // clipped edge lands on whatever is painted at that device pixel, which turns a sub-pixel seam into a fake "covered label".
    const SEAM = 1;
    try { const rg = document.createRange(); rg.selectNodeContents(el); for (const lr of rg.getClientRects()) { if (lr.width < 3 || lr.height < 3) continue; for (const [a, b] of [[.1, .5], [.35, .5], [.65, .5], [.9, .5], [.5, .25], [.5, .75]]) { const x = lr.left + lr.width * a, y = lr.top + lr.height * b; if (x < vx0 + SEAM || x >= vx1 - SEAM || y < vy0 + SEAM || y >= vy1 - SEAM) continue; label.n++; const t = document.elementFromPoint(Math.min(W - 1, x), Math.min(H - 1, y)); if (t && !rel(el, t)) { label.covered++; const by = cssPath(t); if (!label.by.includes(by)) label.by.push(by); } } } } catch (e) { }
    let fixed = false; for (let a = el; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).position === "fixed") { fixed = true; break; }
    out.controls.push({ critical: !!(opts && opts.critical && el.matches(opts.critical)), sel: cssPath(el), name: name(el), rect: box(r), vis: frac, hits, label, disabled: !!(el.disabled || el.getAttribute("aria-disabled") === "true"), inline: getComputedStyle(el).display === "inline" && el.tagName === "A", scrollReach: scrollReach && frac < 0.98, fixed });
  }
  for (const f of scope.querySelectorAll("*")) { if (out.fixed.length > 8) break; const s = getComputedStyle(f); if ((s.position === "fixed" || s.position === "sticky") && vis(f)) { const r = f.getBoundingClientRect(); if (r.width > 40 && r.height > 20) out.fixed.push({ sel: cssPath(f), position: s.position, rect: box(r) }); } }

  // ---- clipping: text whose glyph boxes leave the box that clips them
  for (const t of clipTexts) {
    if (out.clips.length >= 200) break;
    const el = t.el, cs = getComputedStyle(el);
    let clipBox = null, clipper = null;
    // Every clipping ancestor, nearest first, each as its padding box (overflow clips at the padding edge). Nested
    // clipping is the intersection of these; the viewport is intersected by the judgement half. clipRect keeps the
    // nearest one for callers that predate the chain.
    const clipRects = [], clipEls = [];
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (!/(hidden|clip)/.test(s.overflowX + s.overflowY)) continue;
      if (!clipper) { clipBox = a.getBoundingClientRect(); clipper = a; }
      const b = a.getBoundingClientRect(), cw = a.clientWidth || b.width, ch = a.clientHeight || b.height;
      clipRects.push(box({ left: b.left + a.clientLeft, top: b.top + a.clientTop, width: cw, height: ch })); clipEls.push(a);
    }
    const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()].filter(r => r.width > 1);
    if (!rs.length) continue;
    const L = Math.min(...rs.map(r => r.left)), R = Math.max(...rs.map(r => r.right)), T = Math.min(...rs.map(r => r.top)), B = Math.max(...rs.map(r => r.bottom));
    let overX = 0, overY = 0;
    let cutBy = null;
    if (clipRects.length) {
      // Text is clipped by the intersection of every clipping ancestor, not only the nearest one: an inner card that is
      // narrower than the outer one still hides nothing the outer card has already cut.
      const v = clipRects.reduce((u, q) => ({ x: Math.max(u.x, q.x), y: Math.max(u.y, q.y), x1: Math.min(u.x1, q.x + q.w), y1: Math.min(u.y1, q.y + q.h) }), { x: -Infinity, y: -Infinity, x1: Infinity, y1: Infinity });
      overX = Math.max(0, v.x - L) + Math.max(0, R - v.x1); overY = Math.max(0, v.y - T) + Math.max(0, B - v.y1);
      // name the container whose edge actually cuts the text, not merely the innermost one
      const hit = clipRects.findIndex(q => L < q.x - 0.5 || R > q.x + q.w + 0.5 || T < q.y - 0.5 || B > q.y + q.h + 0.5);
      cutBy = hit >= 0 ? cssPath(clipEls[hit]) : null;
      if (clipper && clipper.scrollHeight > clipper.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(clipper).overflowY)) overY = 0; // reachable by scrolling
    }
    const own = clipper === el || el.contains(clipper);
    const selfOver = (cs.overflowX !== "visible" || cs.overflowY !== "visible") ? Math.max(0, el.scrollWidth - el.clientWidth - 1) : 0;
    const ellipsis = cs.textOverflow === "ellipsis" && (selfOver > 0), clamp = (cs.webkitLineClamp && cs.webkitLineClamp !== "none") || (cs.display.includes("-webkit-box") && cs.overflow === "hidden");
    if (!(overX > 1 || overY > 1 || selfOver > 1 || ellipsis)) continue;
    const full = norm(el.innerText); out.clips.push({ sel: t.sel, text: t.text, overX: Math.max(overX, ellipsis || clamp ? selfOver : 0), overY, ellipsis, clamp: !!clamp, labelled: !!(el.getAttribute("title") && norm(el.getAttribute("title")).length >= full.length * 0.8) || !!(el.getAttribute("aria-label") && norm(el.getAttribute("aria-label")).length >= full.length * 0.8), clippedBy: cutBy, rect: box(el.getBoundingClientRect()), kind: own ? "own" : "ancestor",
      // Line geometry (at most 60 boxes, rounded) and the clipping chain: the judgement reports the visible fragment of the
      // lines the clipper cuts instead of the whole laid-out element.
      textRects: rs.filter(r => r.width > 1 && r.height > 1).slice(0, 60).map(r => ({ x: Math.round(r.left * 10) / 10, y: Math.round(r.top * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 })),
      clipRects, clipRect: clipRects[0] || null });
  }

  // ---- headings and empty sections
  const TITLE_TAG = /^H[1-6]$/;
  const bodyPx = parseFloat(getComputedStyle(document.body).fontSize) || 16;
  const cand = [...scope.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading],legend,summary,.sh,.h,.hd,.ttl,.title,.sxh,.card-title,.case>h3,b,strong")].filter(e => vis(e) && !hiddenByAncestor(e) && (!/^(B|STRONG)$/.test(e.tagName) || (e.parentElement && norm(e.innerText).length > 3 && norm(e.parentElement.innerText).startsWith(norm(e.innerText)) && norm(e.parentElement.innerText).length - norm(e.innerText).length <= 40))); // a bold line that is the whole of its block, give or take a short note beside it, is a title
  const seenEl = new Set();
  const isContent = e => { if (!vis(e)) return false; if (/^(IMG|SVG|CANVAS|VIDEO|INPUT|SELECT|TEXTAREA|BUTTON|TABLE|UL|OL|HR)$/i.test(e.tagName)) return !/^HR$/i.test(e.tagName); return norm(e.innerText).length > 0; };
  const titleLike = e => TITLE_TAG.test(e.tagName) || e.getAttribute("role") === "heading" || (norm(e.innerText).length <= 80 && (+getComputedStyle(e).fontWeight >= 600 || parseFloat(getComputedStyle(e).fontSize) >= bodyPx * 1.15));
  let order = 0;
  for (const h of cand) {
    if (seenEl.has(h)) continue; seenEl.add(h); const text = norm(h.innerText); if (!text || text.length > 120) continue;
    const container = h.closest("section,article,.card,.case,.panel,fieldset,details,main,[role=region],.view") || h.parentElement;
    // content after: following siblings (or, for a lone heading, the parent's following siblings) up to the next title-like element
    const following = []; for (let s = h.nextElementSibling; s; s = s.nextElementSibling) { if (titleLike(s) && TITLE_TAG.test(s.tagName)) break; following.push(s); }
    let hasContent = following.some(isContent), sectionText = following.reduce((a, s) => a + norm(s.innerText).length, 0);
    // a banner title sits in a wrapper whose next sibling holds the content; a heading that is the whole of its own section/article is empty. Never look beyond the section.
    if (!hasContent) { let anc = h.parentElement, hops = 0; while (!hasContent && anc && anc !== document.body && hops < 3 && !anc.matches("section,article,main,.view,details,fieldset,[role=region]")) { for (let sb = anc.nextElementSibling; sb; sb = sb.nextElementSibling) { if (TITLE_TAG.test(sb.tagName) || (sb.querySelector && sb.querySelector("h1,h2,h3,h4,h5,h6") && !isContent(sb))) break; if (isContent(sb)) { hasContent = true; sectionText += norm(sb.innerText).length; break; } } anc = anc.parentElement; hops++; } }
    // a <details>/<summary> pair is content when the details element has more than the summary
    if (h.tagName === "SUMMARY") { hasContent = true; }
    // a heading that sits inside a header block with other siblings (icon, count, button) is not empty
    if (!hasContent && h.parentElement && [...h.parentElement.children].some(c => c !== h && isContent(c))) hasContent = true;
    out.headings.push({ sel: cssPath(h), text: text.slice(0, 80), norm: text.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim(), level: TITLE_TAG.test(h.tagName) ? +h.tagName[1] : null, rect: box(h.getBoundingClientRect()), container: container ? cssPath(container) : "", hasContentAfter: hasContent, titleLike: titleLike(h), order: order++, sectionText });
  }

  // ---- state groups: siblings that look like one control set, with selected/unselected or enabled/disabled members
  const sig = e => { const s = getComputedStyle(e); const bgc = rgba(s.backgroundColor), col = rgba(s.color); let bgv = bgc; if (bgc && bgc[3] < 1) { let p = e.parentElement, base = [255, 255, 255]; while (p) { const pb = rgba(getComputedStyle(p).backgroundColor); if (pb && pb[3] > 0.99) { base = pb; break; } p = p.parentElement; } bgv = [0, 1, 2].map(i => bgc[i] * bgc[3] + base[i] * (1 - bgc[3])); } return { bg: bgv ? bgv.slice(0, 3) : null, color: col ? col.slice(0, 3) : null, fontWeight: s.fontWeight, deco: s.textDecorationLine, border: s.borderTopWidth + " " + s.borderTopStyle + " " + s.borderTopColor, outline: s.outlineStyle + " " + s.outlineWidth, shadow: s.boxShadow, opacity: s.opacity }; };
  const stateOf = e => { if (e.disabled || e.getAttribute("aria-disabled") === "true") return "disabled"; if (e.getAttribute("aria-selected") === "true" || e.getAttribute("aria-pressed") === "true" || e.getAttribute("aria-current") && e.getAttribute("aria-current") !== "false" || e.checked || /(^|\s)(on|sel|active|selected)(\s|$)/.test(typeof e.className === "string" ? e.className : "")) return "on"; return null; };
  const seenParents = new Set();
  for (const el of scope.querySelectorAll(CTL)) {
    const par = el.parentElement; if (!par || seenParents.has(par) || !vis(el)) continue; seenParents.add(par);
    const sibs = [...par.children].filter(c => c.matches(CTL) && vis(c)); if (sibs.length < 2 || sibs.length > 30) continue;
    const cls = c => (typeof c.className === "string" ? c.className : "").split(/\s+/).filter(x => !/^(on|sel|active|selected)$/.test(x)).sort().join(".");
    const base = cls(sibs[0]); const same = sibs.filter(c => cls(c) === base || c.tagName === sibs[0].tagName && cls(c).split(".")[0] === base.split(".")[0]); if (same.length < 2) continue;
    const items = same.map(c => { const st = stateOf(c); return { sel: cssPath(c), name: name(c), state: st === "on" ? "on" : st === "disabled" ? "disabled" : "off", enabledPeer: !st, sig: sig(c), rect: box(c.getBoundingClientRect()) }; });
    for (const i of items) if (i.state === "off") i.state = "off";
    const withEn = items.map(i => ({ ...i, state: i.state === "off" ? "off" : i.state })); const en = withEn.filter(i => i.state === "off").map(i => ({ ...i, state: "enabled" }));
    out.groups.push({ sel: cssPath(par), items: [...withEn, ...en.map(e => ({ ...e }))] });
  }
  return out;
}

/** A stable selector for an element, used by the scroll-pane pass to name the pane it walked. */
function pathOf(e) {
  if (!e || e === document.body) return "body";
  if (e.id && document.querySelectorAll("#" + CSS.escape(e.id)).length === 1) return "#" + CSS.escape(e.id);
  const parts = []; let n = e;
  while (n && n.nodeType === 1 && n !== document.body && parts.length < 6) {
    let p = n.tagName.toLowerCase();
    if (n.id && document.querySelectorAll("#" + CSS.escape(n.id)).length === 1) { parts.unshift("#" + CSS.escape(n.id)); break; }
    const cls = (typeof n.className === "string" ? n.className : "").trim().split(/\s+/).filter(c => c && !/^(on|sel|fx|hov|act|open|new)$/.test(c) && !/\d{3,}/.test(c)).slice(0, 2);
    if (cls.length) p += "." + cls.map(c => CSS.escape(c)).join(".");
    const par = n.parentElement; if (par) { const same = [...par.children].filter(c => c.tagName === n.tagName); if (same.length > 1) p += `:nth-of-type(${same.indexOf(n) + 1})`; }
    parts.unshift(p); n = n.parentElement;
  }
  return parts.join(" > ");
}

/** The panes a person can actually scroll, deepest content first. `collect()` skips text that is not fully inside a scrollable
 *  ancestor, so this is what the scroll pass needs in order to measure that text at a scroll position where it is visible. */
function panes(max = 4) {
  // The selector builder is repeated here on purpose: Playwright sends this function's own source to the page, so a call to a
  // module-level helper (pathOf) would arrive undefined and throw only on pages that actually have a scrollable pane.
  const pth = e => {
    if (e.id && document.querySelectorAll("#" + CSS.escape(e.id)).length === 1) return "#" + CSS.escape(e.id);
    const parts = []; let n = e;
    while (n && n.nodeType === 1 && n !== document.body && parts.length < 6) {
      let p = n.tagName.toLowerCase();
      if (n.id && document.querySelectorAll("#" + CSS.escape(n.id)).length === 1) { parts.unshift("#" + CSS.escape(n.id)); break; }
      const cls = (typeof n.className === "string" ? n.className : "").trim().split(/\s+/).filter(c => c && !/^(on|sel|fx|hov|act|open|new)$/.test(c) && !/\d{3,}/.test(c)).slice(0, 2);
      if (cls.length) p += "." + cls.map(c => CSS.escape(c)).join(".");
      const par = n.parentElement; if (par) { const same = [...par.children].filter(c => c.tagName === n.tagName); if (same.length > 1) p += `:nth-of-type(${same.indexOf(n) + 1})`; }
      parts.unshift(p); n = n.parentElement;
    }
    return parts.join(" > ");
  };
  const out = [], root = document.querySelector(".shell > .main");
  for (const e of document.querySelectorAll("body *")) {
    // the page's own scroll region is walked by pageRoom/pageTo, so it is not measured twice as a pane
    if (e === root) continue;
    const s = getComputedStyle(e);
    if (!/(auto|scroll)/.test(s.overflowY) || !(e.scrollHeight > e.clientHeight + 4)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 60 || r.height < 60 || r.bottom < 0 || r.top > innerHeight || s.visibility === "hidden") continue;
    out.push({ sel: pth(e), hiddenPx: Math.round(e.scrollHeight - e.clientHeight), area: Math.round(r.width * r.height), rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } });
  }
  return out.sort((a, b) => b.hiddenPx - a.hiddenPx || b.area - a.area).slice(0, max);
}
/** Scroll one pane to a fraction of its range (0 = top, 1 = bottom). Returns the applied scrollTop, or null if it is gone. */
function paneTo({ sel, frac }) {
  const e = document.querySelector(sel); if (!e) return null;
  e.scrollTop = Math.round((e.scrollHeight - e.clientHeight) * Math.max(0, Math.min(1, frac)));
  return Math.round(e.scrollTop);
}
// The three page-scroll readers below repeat the same one-line lookup instead of calling a shared helper: Playwright sends a
// serialized function's own source to the page, so a module-level call inside it would arrive undefined.
/** How far the page can scroll: 0 on a page that fits one screen. The app's content column is the page region when the
 *  shell is up (the command bar takes its own space, so the document itself no longer scrolls). */
function pageRoom() { const m = document.querySelector(".shell > .main"), e = m && m.scrollHeight > m.clientHeight + 1 ? m : (document.scrollingElement || document.documentElement); return Math.max(0, e.scrollHeight - e.clientHeight); }
/** Scroll the page region to `y` and return the offset it took. */
function pageTo(y) { const m = document.querySelector(".shell > .main"), e = m && m.scrollHeight > m.clientHeight + 1 ? m : (document.scrollingElement || document.documentElement); e.scrollTop = y; return Math.round(e.scrollTop); }
/** Scroll the page region to its end (used by the end-of-page view) and return the offset it took. */
function pageEnd() { const m = document.querySelector(".shell > .main"), e = m && m.scrollHeight > m.clientHeight + 1 ? m : (document.scrollingElement || document.documentElement); e.scrollTop = e.scrollHeight; return Math.round(e.scrollTop); }
/** Restore every scrolled pane to the top, so later views start where a person would. */
function paneReset() { for (const e of document.querySelectorAll("body *")) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowY)) e.scrollTop = 0; } }

/** After the pass: one focus-ring measurement. Called with the element already focused. */
function focusFacts(sel) {
  const el = document.activeElement; if (!el || el === document.body) return null;
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, cs = getComputedStyle(el);
  const fully = r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
  let cover = null; for (const [a, b] of [[.5, .5], [.1, .5], [.9, .5], [.5, .1], [.5, .9], [.1, .1], [.9, .1], [.1, .9], [.9, .9]]) { const x = Math.min(W - 1, Math.max(0, r.left + r.width * a)), y = Math.min(H - 1, Math.max(0, r.top + r.height * b)); const t = document.elementFromPoint(x, y); if (t && !(t === el || el.contains(t) || t.contains(el))) { cover = t.id ? "#" + t.id : t.tagName.toLowerCase() + (typeof t.className === "string" && t.className ? "." + t.className.trim().split(/\s+/)[0] : ""); break; } }
  return { rect: { x: r.left, y: r.top, w: r.width, h: r.height }, fullyVisible: fully, coveredBy: cover, outline: cs.outlineStyle + " " + cs.outlineWidth + " " + cs.outlineColor, shadow: cs.boxShadow, name: (el.getAttribute("aria-label") || el.innerText || el.value || el.tagName).replace(/\s+/g, " ").trim().slice(0, 50), tag: el.tagName.toLowerCase() };
}

/** Can this control be brought into the clear? Tries the page's scroll range and the browser's own scrollIntoView; restores the scroll position. A control that is covered at rest but clear
 *  somewhere is merely below the fold; one that is never clear is trapped (what a person would call "I cannot press it"). */
async function reach(sel) {
  const el = document.querySelector(sel); if (!el) return { best: 0, clear: false, missing: true };
  // the region a person actually scrolls: the nearest scrollable ancestor (the app's content column), else the document
  const sc = (() => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) return p; } return null; })();
  const y0 = sc ? sc.scrollTop : scrollY, x0 = sc ? sc.scrollLeft : scrollX, W = innerWidth, H = innerHeight, rel = (a, b) => a === b || a.contains(b) || b.contains(a), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const share = () => { const r = el.getBoundingClientRect(), hits = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const x = r.left + 2 + Math.max(0, r.width - 4) * i / 6, y = r.top + 2 + Math.max(0, r.height - 4) * j / 4; if (x < 0 || y < 0 || x >= W || y >= H) { hits.push(false); continue; } const t = document.elementFromPoint(x, y); hits.push(!!t && rel(el, t)); } return hits.filter(Boolean).length / hits.length; };
  // only scrolling a person can do counts: a container with overflow hidden or clip can be moved by script (scrollIntoView) but not by a hand
  const rootOk = axis => { const ov = e => getComputedStyle(e)[axis === "x" ? "overflowX" : "overflowY"]; return !/(hidden|clip)/.test(ov(document.documentElement)) && !/(hidden|clip)/.test(ov(document.body)) || (ov(document.documentElement) === "visible" && !/(hidden|clip)/.test(ov(document.body))); };
  const chain = []; for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) chain.push([p, p.scrollTop, p.scrollLeft]);
  const handsOk = () => { if (!sc && ((scrollY !== y0 && !rootOk("y")) || (scrollX !== x0 && !rootOk("x")))) return false; for (const [p, t, l] of chain) { const st = getComputedStyle(p); if (p.scrollTop !== t && !/(auto|scroll)/.test(st.overflowY)) return false; if (p.scrollLeft !== l && !/(auto|scroll)/.test(st.overflowX)) return false; } return true; };
  const reset = () => { if (sc) { sc.scrollTop = y0; sc.scrollLeft = x0; } else scrollTo(x0, y0); for (const [p, t, l] of chain) { p.scrollTop = t; p.scrollLeft = l; } };
  let best = share(); const room = sc ? Math.max(0, sc.scrollHeight - sc.clientHeight) : Math.max(0, document.documentElement.scrollHeight - H);
  const to = y => { if (sc) sc.scrollTop = y; else scrollTo(x0, y); };
  const attempts = [() => to(0), () => to(room * .25), () => to(room * .5), () => to(room * .75), () => to(room), ...["center", "start", "end", "nearest"].map(block => () => el.scrollIntoView({ block, inline: "nearest" }))];
  for (const go of attempts) { reset(); go(); await frame(); if (handsOk()) best = Math.max(best, share()); }
  reset(); await frame();
  return { best: Math.round(best * 100) / 100, clear: best >= 0.99 };
}
module.exports = { reach, hideText, showText, freeze, collect, focusFacts, panes, paneTo, paneReset, pageRoom, pageTo, pageEnd, pathOf };
