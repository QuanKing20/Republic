"use strict";
// CH34 — Chamber visual coherence overlay (comparison package only; production source is untouched).
//  1. Office: "In the papers" excerpts end on a sentence, not mid-word, and the two Office columns are balanced by
//     moving trailing rail sections under the shorter main column, so neither column ends in an empty void.
//  2. National A/B: styling only (chamber-office-national.css).
// Pure rendering: creates no people, never calls rnd(), never writes G. Active only under the Chamber foundation theme.
(function () {
  const on = () => document.documentElement.getAttribute("data-ch-theme") === "foundation";
  // ---- clean excerpt: whole sentences up to ~230 characters, otherwise the full text clamped by CSS ----
  function excerpt(text) {
    const t = String(text || "").trim();
    if (t.length <= 230) return t;
    const cut = t.slice(0, 230);
    const m = cut.match(/^[\s\S]*[.!?](?=\s|$)/);
    return m && m[0].length >= 60 ? m[0] : t;
  }
  if (typeof officePressH === "function") {
    const original = officePressH;
    officePressH = function () {
      if (!on()) return original();
      const state = sn(G.home), abbr = G.home, national = G.off === 2;
      const re = new RegExp("\\b" + abbr + "\\b");
      const mine = (G.news || []).filter(n => n && (national || n.st === G.home || String(n.h + " " + n.b).includes(state) ||
        String(n.h + " " + n.b).includes(G.me && G.me.nm ? G.me.nm : "") || re.test(n.h || "")));
      const recent = mine.slice(0, 2);
      return `<section class="c office-press"><header class="office-sec-head"><h3>In the papers</h3><button class="s" onclick="tab='News';render()">Open press</button></header>${recent.length ? recent.map(n => `<article><small class="m">${esc(n.q)}</small><h4>${esc(n.h)}</h4><p>${esc(excerpt(n.b))}</p></article>`).join("") : `<p class="m">No paper has written about ${national ? "Washington" : esc(state)} yet. Advance time to see new developments.</p>`}</section>`;
    };
  }
  // ---- column balance ----
  let moved = [];
  function restore() {
    const rail = document.querySelector(".office-front > .office-rail");
    if (!rail) { moved = []; return; }
    // A re-render builds fresh DOM; only nodes still attached (resize case) are put back.
    for (const el of moved) if (el.isConnected) { el.removeAttribute("data-balanced"); rail.append(el); }
    moved = [];
  }
  function balance() {
    restore();
    const front = document.querySelector('main.view[data-screen="Office"] .office-front');
    if (!front || !on()) return;
    const main = front.querySelector(":scope > .office-main"), rail = front.querySelector(":scope > .office-rail");
    if (!main || !rail) return;
    const two = getComputedStyle(front).gridTemplateColumns.split(" ").length > 1;
    if (!two) return;
    const gap = parseFloat(getComputedStyle(main).rowGap) || 14;
    const h = el => el.getBoundingClientRect().height;
    let mh = h(main), rh = h(rail), best = 0, bestDiff = Math.abs(rh - mh), sum = 0;
    const kids = [...rail.children];
    // Try moving the last 1, 2, 3 sections; keep the split with the smallest height difference.
    for (let n = 1; n <= Math.min(3, kids.length - 3); n++) {
      sum += h(kids[kids.length - n]) + gap;
      const diff = Math.abs((rh - sum) - (mh + sum));
      if (diff < bestDiff - 24) { bestDiff = diff; best = n; }
    }
    if (!best) return;
    moved = kids.slice(kids.length - best);
    for (const el of moved) { el.setAttribute("data-balanced", "1"); main.append(el); }
  }
  const base = window.render0;
  window.render0 = function () {
    base();
    balance();
  };
  let t = 0;
  window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(balance, 150); });
})();
