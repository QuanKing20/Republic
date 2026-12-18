"use strict";
// CH51 V8.4.1 accessibility closure (comparison overlay only). Post-render DOM/attribute work:
// reads layout, never writes G or NG, never calls rnd() or Math.random, never creates people.
// Makes a genuinely scrollable region that has no focusable content reachable by keyboard
// (axe scrollable-region-focusable). No tabindex is added while the region does not scroll,
// so ordinary desktop layouts keep the same tab stops. Default off (no switch to set).
(() => {
  const SEL = "#pv,.pane,.drawer,main.view,.mn .menu,.wz .pv,div.drawer,.night[role=dialog]";
  const FOC = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
  let raf = 0;
  function scrollable(el) {
    const cs = getComputedStyle(el);
    if (!/(auto|scroll)/.test(cs.overflowY) && !/(auto|scroll)/.test(cs.overflowX)) return false;
    return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
  }
  function sync(el) {
    if (!el || !el.isConnected) return;
    const own = el.dataset && el.dataset.a11yScroll === "1";
    const already = el.hasAttribute("tabindex") && el.tabIndex >= 0 && !own;
    const need = !already && scrollable(el) && !el.querySelector(FOC);
    if (need) {
      if (el.getAttribute("tabindex") !== "0") el.setAttribute("tabindex", "0");
      if (el.dataset) el.dataset.a11yScroll = "1";
    } else if (own) {
      el.removeAttribute("tabindex");
      delete el.dataset.a11yScroll;
    }
  }
  function scan() {
    raf = 0;
    for (const el of document.querySelectorAll(SEL)) sync(el);
  }
  function schedule() { if (!raf && typeof requestAnimationFrame === "function") raf = requestAnimationFrame(scan); }
  document.addEventListener("DOMContentLoaded", scan);
  window.addEventListener("load", scan);
  window.addEventListener("resize", schedule);
  window.addEventListener("keydown", () => setTimeout(schedule, 50), true);
  if (typeof MutationObserver === "function") {
    const start = () => {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "open", "hidden", "data-ch42", "data-ch42i", "data-look", "data-theme"] });
      schedule();
    };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  }
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(schedule);
    const attach = () => document.querySelectorAll(SEL).forEach(el => ro.observe(el));
    if (document.body) attach(); else document.addEventListener("DOMContentLoaded", attach);
  }
  window.CH51 = { scan, schedule };
})();
