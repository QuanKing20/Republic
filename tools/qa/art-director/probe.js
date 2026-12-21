"use strict";
// What the studio measures inside a rendered page, in one place: accessibility of the prototype's own controls, the
// layout signature used to tell directions apart, and whether the design can actually act on the simulation.
//
// These are plain functions rather than strings: Playwright serialises them into the page, so they cannot capture
// Node values and cannot quietly pass because a selector returned null.

/** Accessibility of the design currently in main.view — names, alt text, handlers, contrast, keyboard reach. */
function a11y() {
  const view = document.querySelector("main.view");
  if (!view) return { error: "no main.view" };
  const lum = c => {
    const [r, g, b] = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(v => {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // A translucent surface is a tint over what is behind it, not a colour of its own. Treating rgba(255,255,255,.03) as
  // white once reported light text on a dark panel as 1.5:1, so only effectively opaque surfaces count.
  const bgOf = el => {
    let n = el;
    while (n && n !== document.documentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const m = c && c.match(/^rgba?\(([^)]+)\)$/);
      const parts = m ? m[1].split(",").map(v => parseFloat(v)) : null;
      const alpha = parts && parts.length === 4 ? parts[3] : 1;
      if (parts && alpha >= 0.85) return c;
      n = n.parentElement;
    }
    return "rgb(11,16,21)";
  };
  const controls = [...view.querySelectorAll("button, a[href], select, input, [tabindex]")];
  const unnamed = controls.filter(el => {
    const text = (el.textContent || "").trim() || (el.value || "").trim();
    const label = el.getAttribute("aria-label") || el.getAttribute("title") || "";
    const labelled = el.id && view.querySelector('label[for="' + el.id + '"]');
    return !text && !label && !labelled;
  }).map(el => el.tagName.toLowerCase() + "." + (el.className || "").toString().slice(0, 26));
  const noAlt = [...view.querySelectorAll("img")].filter(i => i.alt === null).length;
  const missingHandlers = [...view.querySelectorAll("[onclick]")].map(e => (e.getAttribute("onclick").match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1])
    .filter(Boolean).filter(fn => { try { return eval("typeof " + fn) === "undefined"; } catch (e) { return true; } });
  const low = [];
  for (const el of view.querySelectorAll("h1,h2,h3,h4,p,small,b,span,td,li,dt,dd,figcaption,em,strong")) {
    const t = (el.textContent || "").trim();
    if (t.length < 3 || el.children.length) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity < 0.4) continue;
    const a = lum(cs.color), b = lum(bgOf(el));
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.7 && Number(cs.fontWeight) >= 700);
    if (ratio < (big ? 3 : 4.5)) low.push({ text: t.slice(0, 40), ratio: +ratio.toFixed(2) });
  }
  return {
    controls: view.querySelectorAll("button").length,
    focusable: controls.filter(e => e.tabIndex >= 0).length,
    unnamed: unnamed.length, unnamedSample: unnamed.slice(0, 4),
    images: view.querySelectorAll("img").length, noAlt,
    missingHandlers: [...new Set(missingHandlers)],
    lowContrast: low.slice(0, 6), lowContrastTotal: low.length,
    overflowX: Math.max(0, view.scrollWidth - view.clientWidth),
  };
}

/** How the screen is built, so two designs cannot claim to differ while reading the same. */
function signature() {
  const view = document.querySelector("main.view");
  const blocks = [...view.querySelectorAll("section, article, table, header, main, aside, nav, figure")].filter(e => e.offsetHeight > 24);
  const heads = [...view.querySelectorAll("h2, h3, h4")].map(h => h.textContent.trim().replace(/\s+/g, " ").slice(0, 48));
  const roots = new Set(blocks.map(e => Math.round(e.getBoundingClientRect().left / 40) * 40));
  return {
    nodes: view.querySelectorAll("*").length,
    blocks: blocks.length,
    columns: roots.size,
    heads: heads.slice(0, 12),
    firstHeading: heads[0] || "",
    preview: (view.innerText || "").replace(/\s+/g, " ").trim().slice(0, 240),
    height: view.scrollHeight,
    width: view.clientWidth,
  };
}

/**
 * Draw one direction and prove it acts through the game's own handler.
 *
 * The action is described by the screen's contract — `selector`, optional `reset`, and `read` — instead of a
 * hard-coded budget step, so a Courts or Justice direction set can supply its own real control and the check
 * keeps its meaning. The contract is data because this function is serialised into the page.
 */
function act(dir, contract) {
  const view = document.querySelector("main.view");
  if (!window.EXPROTO || !window.EXPROTO.render(dir)) return { dir, rendered: false };
  const c = contract || {};
  // Each direction is measured on its own: a previous direction may have moved the value, and a control
  // already at its ceiling proves nothing about whether this design can act.
  if (c.reset) { try { eval(c.reset); } catch (e) { return { dir, rendered: true, clicked: false, error: "contract reset failed: " + e.message }; } }
  const read = c.read || "JSON.stringify(G.ex && G.ex.bud && G.ex.bud.req)";
  const before = eval(read);
  const sel = c.selector || "[onclick^=\"bSet('edu',1)\"]";
  const btn = view.querySelector(sel);
  if (!btn) return { dir, rendered: true, clicked: false, selector: sel };
  btn.click();
  const after = eval(read);
  return { dir, rendered: true, clicked: true, changed: after !== before, value: after };
}

module.exports = { a11y, signature, act };
