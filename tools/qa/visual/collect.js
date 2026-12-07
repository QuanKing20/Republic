"use strict";
// Objective visual QA, collection half: functions that run INSIDE the page (Playwright page.evaluate) and return plain JSON facts. They decide nothing;
// core.js judges. Each is a real function (not a string) so a syntax error fails loudly in node --check.

/** Make pixel sampling meaningful: freeze motion and hide all glyphs so a screenshot shows only what is behind the text. */
function hideText() {
  const s = document.createElement("style"); s.id = "__qa_hide_text";
  s.textContent = "*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;text-decoration-color:transparent!important;transition:none!important;animation:none!important}::placeholder{color:transparent!important}";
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
  const inClosed = e => { const d = e.closest("details:not([open])"); if (!d) return false; const sm = [...d.children].find(c => c.tagName === "SUMMARY"); return !(sm && sm.contains(e)); };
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
  const out = { viewport: [W, H], scroll: [Math.round(scrollX), Math.round(scrollY)], docHeight: document.documentElement.scrollHeight, overflowX: (() => { const clipped = e => /(hidden|clip)/.test(getComputedStyle(e).overflowX); return clipped(document.documentElement) || clipped(document.body) ? 0 : Math.max(0, document.documentElement.scrollWidth - W); })(), texts: [], controls: [], clips: [], headings: [], groups: [], fixed: [] };

  // ---- text facts (line boxes of the real glyph runs, effective colour, effects pixel sampling cannot judge)
  const skip = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "OPTION", "HEAD", "TITLE", "META", "LINK"]);
  const all = scope.querySelectorAll("*");
  for (const el of all) {
    if (skip.has(el.tagName) || out.texts.length >= (opts && opts.maxTexts || 1200)) continue;
    let own = ""; const nodes = []; for (const n of el.childNodes) if (n.nodeType === 3 && norm(n.textContent)) { own += " " + n.textContent; nodes.push(n); }
    own = norm(own); if (!own) continue;
    const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || inClosed(el)) continue;
    const rects = []; for (const n of nodes) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) rects.push(r); }
    if (!rects.length) continue;
    // keep the part of each line box that is on screen
    const on = rects.map(r => ({ x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(W, r.right) - Math.max(0, r.left), h: Math.min(H, r.bottom) - Math.max(0, r.top) })).filter(r => r.w > 1 && r.h > 1);
    if (!on.length) continue;
    let alpha = 1, effects = [], bgImg = false; const fg = rgba(cs.color); if (!fg) continue;
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      const s = getComputedStyle(a); alpha *= +s.opacity;
      if (a !== el || true) { if (s.backgroundImage !== "none") bgImg = true; }
      if (s.mixBlendMode !== "normal" && !effects.includes("mix-blend-mode")) effects.push("mix-blend-mode");
      if (s.filter !== "none" && !effects.includes("filter")) effects.push("filter");
      if (s.backdropFilter && s.backdropFilter !== "none" && a !== el) { /* backdrop is in the pixels */ }
      if (a === el && (s.webkitBackgroundClip === "text" || s.backgroundClip === "text")) effects.push("background-clip:text");
    }
    const cx = on[0].x + on[0].w / 2, cy = on[0].y + on[0].h / 2, top = document.elementFromPoint(Math.min(W - 1, cx), Math.min(H - 1, cy));
    const covered = top && !rel(el, top) && getComputedStyle(top).display !== "none" && !top.closest("svg") ? cssPath(top) : null;
    const px = parseFloat(cs.fontSize), disabled = !!(el.disabled || el.closest("[disabled],[aria-disabled=true]"));
    out.texts.push({ sel: cssPath(el), text: own.slice(0, 60), rects: on.map(r => ({ x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.w * 10) / 10, h: Math.round(r.h * 10) / 10 })), color: fg.slice(0, 3), alpha: Math.max(0, Math.min(1, fg[3] * alpha)), size: px, bold: +cs.fontWeight >= 700, disabled, core: !!el.closest("main,#app,.view") && !el.closest("nav,header,footer,.rail,.top"), svg: !!el.closest("svg"), effects, bgImage: bgImg, covered });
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
    const hits = []; if (vw > 2 && vh > 2) for (const [a, b] of [[.2, .2], [.5, .2], [.8, .2], [.2, .5], [.5, .5], [.8, .5], [.2, .8], [.5, .8], [.8, .8]]) {
      const x = vx0 + vw * a, y = vy0 + vh * b, t = document.elementFromPoint(Math.min(W - 1, x), Math.min(H - 1, y));
      hits.push({ hit: !t ? "none" : rel(el, t) ? "self" : "other", by: t && !rel(el, t) ? cssPath(t) : null, centre: a === .5 && b === .5 });
    }
    let fixed = false; for (let a = el; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).position === "fixed") { fixed = true; break; }
    out.controls.push({ critical: !!(opts && opts.critical && el.matches(opts.critical)), sel: cssPath(el), name: name(el), rect: box(r), vis: frac, hits, disabled: !!(el.disabled || el.getAttribute("aria-disabled") === "true"), inline: getComputedStyle(el).display === "inline" && el.tagName === "A", scrollReach: scrollReach && frac < 0.98, fixed });
  }
  for (const f of scope.querySelectorAll("*")) { if (out.fixed.length > 8) break; const s = getComputedStyle(f); if ((s.position === "fixed" || s.position === "sticky") && vis(f)) { const r = f.getBoundingClientRect(); if (r.width > 40 && r.height > 20) out.fixed.push({ sel: cssPath(f), position: s.position, rect: box(r) }); } }

  // ---- clipping: text whose glyph boxes leave the box that clips them
  for (const t of out.texts) {
    if (out.clips.length >= 200) break;
    const el = document.querySelector(t.sel); if (!el) continue; const cs = getComputedStyle(el);
    let clipBox = null, clipper = null;
    for (let a = el; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/(hidden|clip)/.test(s.overflowX + s.overflowY) || (/(auto|scroll)/.test(s.overflowX + s.overflowY) && false)) { clipBox = a.getBoundingClientRect(); clipper = a; break; } }
    const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()].filter(r => r.width > 1);
    if (!rs.length) continue;
    const L = Math.min(...rs.map(r => r.left)), R = Math.max(...rs.map(r => r.right)), T = Math.min(...rs.map(r => r.top)), B = Math.max(...rs.map(r => r.bottom));
    let overX = 0, overY = 0;
    if (clipBox) {
      const pad = clipper === el ? 0 : 0, cl = clipBox.left + pad, cr = clipBox.right - pad, ct = clipBox.top, cb = clipBox.bottom;
      overX = Math.max(0, cl - L) + Math.max(0, R - cr); overY = Math.max(0, ct - T) + Math.max(0, B - cb);
      if (clipper && clipper.scrollHeight > clipper.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(clipper).overflowY)) overY = 0; // reachable by scrolling
    }
    const own = clipper === el || el.contains(clipper);
    const selfOver = (cs.overflowX !== "visible" || cs.overflowY !== "visible") ? Math.max(0, el.scrollWidth - el.clientWidth - 1) : 0;
    const ellipsis = cs.textOverflow === "ellipsis" && (selfOver > 0), clamp = (cs.webkitLineClamp && cs.webkitLineClamp !== "none") || (cs.display.includes("-webkit-box") && cs.overflow === "hidden");
    if (!(overX > 1 || overY > 1 || selfOver > 1 || ellipsis)) continue;
    const full = norm(el.innerText); out.clips.push({ sel: t.sel, text: t.text, overX: Math.max(overX, ellipsis || clamp ? selfOver : 0), overY, ellipsis, clamp: !!clamp, labelled: !!(el.getAttribute("title") && norm(el.getAttribute("title")).length >= full.length * 0.8) || !!(el.getAttribute("aria-label") && norm(el.getAttribute("aria-label")).length >= full.length * 0.8), clippedBy: clipper ? cssPath(clipper) : null, rect: box(el.getBoundingClientRect()), kind: own ? "own" : "ancestor" });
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

/** After the pass: one focus-ring measurement. Called with the element already focused. */
function focusFacts(sel) {
  const el = document.activeElement; if (!el || el === document.body) return null;
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, cs = getComputedStyle(el);
  const fully = r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1;
  let cover = null; for (const [a, b] of [[.5, .5], [.2, .5], [.8, .5]]) { const x = Math.min(W - 1, Math.max(0, r.left + r.width * a)), y = Math.min(H - 1, Math.max(0, r.top + r.height * b)); const t = document.elementFromPoint(x, y); if (t && !(t === el || el.contains(t) || t.contains(el))) { cover = t.id ? "#" + t.id : t.tagName.toLowerCase() + (typeof t.className === "string" && t.className ? "." + t.className.trim().split(/\s+/)[0] : ""); break; } }
  return { rect: { x: r.left, y: r.top, w: r.width, h: r.height }, fullyVisible: fully, coveredBy: cover, outline: cs.outlineStyle + " " + cs.outlineWidth + " " + cs.outlineColor, shadow: cs.boxShadow, name: (el.getAttribute("aria-label") || el.innerText || el.value || el.tagName).replace(/\s+/g, " ").trim().slice(0, 50), tag: el.tagName.toLowerCase() };
}

/** Can this control be brought into the clear? Tries the page's scroll range and the browser's own scrollIntoView; restores the scroll position. A control that is covered at rest but clear
 *  somewhere is merely below the fold; one that is never clear is trapped (what a person would call "I cannot press it"). */
async function reach(sel) {
  const el = document.querySelector(sel); if (!el) return { best: 0, clear: false, missing: true };
  const y0 = scrollY, x0 = scrollX, W = innerWidth, H = innerHeight, rel = (a, b) => a === b || a.contains(b) || b.contains(a), frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const share = () => { const r = el.getBoundingClientRect(), hits = []; for (const [a, b] of [[.2, .2], [.5, .2], [.8, .2], [.2, .5], [.5, .5], [.8, .5], [.2, .8], [.5, .8], [.8, .8]]) { const x = r.left + r.width * a, y = r.top + r.height * b; if (x < 0 || y < 0 || x >= W || y >= H) { hits.push(false); continue; } const t = document.elementFromPoint(x, y); hits.push(!!t && rel(el, t)); } return hits.filter(Boolean).length / hits.length; };
  // only scrolling a person can do counts: a container with overflow hidden or clip can be moved by script (scrollIntoView) but not by a hand
  const rootOk = axis => { const ov = e => getComputedStyle(e)[axis === "x" ? "overflowX" : "overflowY"]; return !/(hidden|clip)/.test(ov(document.documentElement)) && !/(hidden|clip)/.test(ov(document.body)) || (ov(document.documentElement) === "visible" && !/(hidden|clip)/.test(ov(document.body))); };
  const chain = []; for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) chain.push([p, p.scrollTop, p.scrollLeft]);
  const handsOk = () => { if ((scrollY !== y0 && !rootOk("y")) || (scrollX !== x0 && !rootOk("x"))) return false; for (const [p, t, l] of chain) { const st = getComputedStyle(p); if (p.scrollTop !== t && !/(auto|scroll)/.test(st.overflowY)) return false; if (p.scrollLeft !== l && !/(auto|scroll)/.test(st.overflowX)) return false; } return true; };
  const reset = () => { scrollTo(x0, y0); for (const [p, t, l] of chain) { p.scrollTop = t; p.scrollLeft = l; } };
  let best = share(); const room = Math.max(0, document.documentElement.scrollHeight - H);
  const attempts = [() => scrollTo(x0, 0), () => scrollTo(x0, room * .25), () => scrollTo(x0, room * .5), () => scrollTo(x0, room * .75), () => scrollTo(x0, room), ...["center", "start", "end", "nearest"].map(block => () => el.scrollIntoView({ block, inline: "nearest" }))];
  for (const go of attempts) { reset(); go(); await frame(); if (handsOk()) best = Math.max(best, share()); }
  reset(); await frame();
  return { best: Math.round(best * 100) / 100, clear: best >= 0.99 };
}
module.exports = { reach, hideText, showText, freeze, collect, focusFacts };
