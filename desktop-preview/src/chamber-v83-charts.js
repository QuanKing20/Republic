"use strict";
// CH43 — V8.3 national chart and accessibility corrections (comparison package only; production source untouched).
// Every correction is a pure post-render DOM/attribute adjustment after the existing render pipeline:
//   1. National A rank-strip buttons: the visible label is the state abbreviation ("OH"), so the accessible name
//      must contain it (WCAG 2.5.3). Prefix the abbreviation only when the visible label is not already present.
//   2. Energy "Where the power comes from" chart: the right-hand source legend sits in a 76-unit gutter while
//      "■ Natural gas" measures about 79.6 units, clipping 3.4-7.5px at every desktop size. Widen the viewBox right
//      gutter (560 -> 584) so the existing labels fit, and move the "Generation" heading baseline off the top edge.
//   3. History timeline: quarter labels sit on the viewBox bottom and clipped their descenders by 3-6px. Extend
//      the viewBox height by 6 units, keeping every plotted element and its data unchanged.
//   4. Nation rank strip: the selected/home abbreviation sat 1.3-2px below the viewBox. Extend its height by 4 units.
// No people are created, rnd() is never called, G is never written, and the data values and units are unchanged.
(function () {
  function fixNational() {
    const root = document.querySelector("main.view");
    if (!root) return;
    // 1. Rank-strip accessible names include the visible state abbreviation.
    for (const g of root.querySelectorAll(".nv-rk[role='button']")) {
      const vis = g.querySelector(".nv-rkl");
      if (!vis) continue;
      const label = vis.textContent.trim();
      const aria = g.getAttribute("aria-label") || "";
      if (label && !aria.includes(label)) g.setAttribute("aria-label", label + " — " + aria);
    }
    // 2. Energy generation/price chart: room for the source legend and the heading.
    for (const svg of root.querySelectorAll(".nv-energy svg.nv-stack")) {
      const vb = (svg.getAttribute("viewBox") || "").split(/\s+/).map(Number);
      if (vb.length === 4 && vb[2] === 560) svg.setAttribute("viewBox", "0 0 584 " + vb[3]);
      for (const t of svg.querySelectorAll("text.nv-pl")) {
        if (t.getAttribute("y") === "12") t.setAttribute("y", "16");
      }
    }
    // 3. History timeline: keep the bottom quarter labels inside the viewBox.
    for (const svg of root.querySelectorAll(".nv-hist svg.nv-tl")) {
      const vb = (svg.getAttribute("viewBox") || "").split(/\s+/).map(Number);
      if (vb.length === 4) svg.setAttribute("viewBox", "0 0 " + vb[2] + " " + (vb[3] + 6));
    }
    // 4. Nation rank strip: keep the selected/home abbreviation inside the viewBox.
    for (const svg of root.querySelectorAll(".nv-nation svg.nv-rkstrip")) {
      const vb = (svg.getAttribute("viewBox") || "").split(/\s+/).map(Number);
      if (vb.length === 4) svg.setAttribute("viewBox", "0 0 " + vb[2] + " " + (vb[3] + 4));
    }
  }
  const prev = window.render0;
  if (typeof prev === "function") {
    window.render0 = function () {
      prev();
      fixNational();
    };
  }
})();
