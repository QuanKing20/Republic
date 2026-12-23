/* CH149 desktop interface refinement — presentation-only focus continuity.
   No game state, save data, RNG, content or game rules are read or changed.
   1. "Show more" in the voting record rebuilds #vrl; keyboard focus goes to the
      new Show more button, or to the last row when every vote is shown.
   2. A button inside the shell that switches screens (for example "Open the
      Chamber") moves focus to the new screen's main region instead of <body>.
      Rail navigation keeps focus on its own button and is not touched.
   3. The Handbook drawer and the full-screen menu return focus to the control
      that opened them when they close (the control is re-found after render). */
(function () {
  "use strict";
  if (typeof document === "undefined" || window.__ch149Focus) return;
  window.__ch149Focus = true;

  function focusQuiet(el) {
    if (!el || !el.isConnected || typeof el.focus !== "function") return false;
    try { el.focus({ preventScroll: false }); } catch (e) { el.focus(); }
    return true;
  }

  function describe(el) {
    if (!el || el === document.body || typeof el.getAttribute !== "function") return null;
    if (el.id) return { id: el.id };
    var k = el.getAttribute("data-key");
    if (k) return { key: k };
    var al = el.getAttribute("aria-label");
    if (al) return { aria: al, rail: !!el.closest(".rail") };
    var oc = el.getAttribute("onclick");
    if (oc) return { onclick: oc };
    return null;
  }
  function resolve(d) {
    if (!d) return null;
    var i, list;
    if (d.id) return document.getElementById(d.id);
    if (d.key) return document.querySelector('[data-key="' + d.key + '"]');
    if (d.aria) {
      list = document.querySelectorAll((d.rail ? ".rail " : "") + "button[aria-label]");
      for (i = 0; i < list.length; i++) if (list[i].getAttribute("aria-label") === d.aria) return list[i];
      return null;
    }
    if (d.onclick) {
      list = document.querySelectorAll("button[onclick], a[onclick]");
      for (i = 0; i < list.length; i++) if (list[i].getAttribute("onclick") === d.onclick) return list[i];
    }
    return null;
  }
  function restore(saved) {
    if (!saved) return;
    var el = saved.el && saved.el.isConnected ? saved.el : resolve(saved.desc);
    focusQuiet(el);
  }
  function remember(el) {
    var d = describe(el);
    return d ? { el: el, desc: d } : null;
  }

  /* 1. Show more keeps keyboard focus. The inline onclick rebuilds #vrl before
        the event reaches document, so mark the click on the way down and act
        on the way up, when the new button (or the last row) exists. */
  var moreClick = false;
  document.addEventListener("click", function (e) {
    moreClick = !!(e.target && e.target.closest && e.target.closest("#vrl button"));
  }, true);
  document.addEventListener("click", function () {
    if (!moreClick) return;
    moreClick = false;
    var vrl = document.getElementById("vrl");
    if (!vrl) return;
    var next = vrl.querySelector("button");
    if (next) { focusQuiet(next); return; }
    var rows = vrl.querySelectorAll(".vr");
    var last = rows[rows.length - 1];
    if (last) {
      last.setAttribute("tabindex", "-1");
      focusQuiet(last);
    }
  });

  /* 2. In-shell links that change the screen move focus to the new main view. */
  var screenBefore = null;
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("button, a[href]") : null;
    if (!el || el.closest(".rail") || el.closest("dialog") || !el.closest(".shell")) {
      screenBefore = null;
      return;
    }
    var v = document.querySelector("main.view[data-screen]");
    screenBefore = v ? v.dataset.screen : null;
  }, true);
  document.addEventListener("click", function () {
    if (screenBefore == null) return;
    var before = screenBefore;
    screenBefore = null;
    var v = document.querySelector("main.view[data-screen]");
    if (!v || v.dataset.screen === before) return;
    var a = document.activeElement;
    if (a && a !== document.body && a.isConnected) return;
    v.focus({ preventScroll: true });
  });

  /* 3. Return focus to the opener when the Handbook drawer or the menu closes. */
  var guideOpener = null, menuOpener = null;
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("button, a[href]") : null;
    if (!el || !el.closest(".shell")) return;
    var oc = el.getAttribute("onclick") || "";
    if (/openGuide\s*\(/.test(oc)) guideOpener = remember(el);
    if (/\bmnGo\s*\(|\bMNU\s*=\s*1/.test(oc)) menuOpener = remember(el);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tg = e.target && e.target.tagName;
    if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || (e.target && e.target.isContentEditable)) return;
    var a = document.activeElement;
    if (!a || a === document.body) return;
    var k = e.key;
    if (k === "h" || k === "H" || k === "?") guideOpener = remember(a);
    else if (k === "," || k === "m" || k === "M") menuOpener = remember(a);
  }, true);

  var guideWasOpen = false, menuWasOpen = false;
  function check() {
    var gdw = document.querySelector(".gdw");
    if (gdw) {
      guideWasOpen = true;
    } else if (guideWasOpen) {
      guideWasOpen = false;
      restore(guideOpener);
      guideOpener = null;
    }
    var mn = document.querySelector(".mn");
    if (mn) {
      menuWasOpen = true;
    } else if (menuWasOpen) {
      menuWasOpen = false;
      restore(menuOpener);
      menuOpener = null;
    }
  }
  if (typeof MutationObserver === "function") {
    var obs = new MutationObserver(check);
    obs.observe(document.body, { childList: true, subtree: true });
  }
})();
