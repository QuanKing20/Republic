/* CH149 desktop interface refinement — presentation-only focus continuity.
   No game state, save data, RNG, content or game rules are read or changed.
   1. "Show more" in the voting record rebuilds #vrl; keyboard focus goes to the
      new Show more button, or to the last row when every vote is shown.
   2. A button inside the shell that switches screens (for example "Open the
      Chamber") moves focus to the new screen's main region instead of <body>.
      Rail navigation keeps focus on its own button and is not touched.
   3. The Handbook drawer and the full-screen menu return focus to the control
      that opened them when they close (the control is re-found after render).
   4. On the other desktop screens (not Draft, Laws and Legislature, which
      CH151 covers), an in-view control that rebuilds the view through
      render() keeps keyboard focus on the equivalent control instead of
      dropping it to <body>. Overlays, dialogs and screen changes are left
      alone. */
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
      // Loading a career or resuming can already have placed focus in the new shell.
      if (!document.activeElement || document.activeElement === document.body) restore(menuOpener);
      menuOpener = null;
    }
  }
  if (typeof MutationObserver === "function") {
    var obs = new MutationObserver(check);
    obs.observe(document.body, { childList: true, subtree: true });
  }

  /* 4. Keep focus on the equivalent control when another screen's control
        rebuilds the view. Draft, Laws and Legislature are excluded because
        CH151 owns their focus recovery when that module is present. */
  var CH151_SCREENS = { Draft: true, Laws: true, Legislature: true };
  var VIEW_SEL = "main.view[data-screen]";
  function viewEl() { return document.querySelector(VIEW_SEL); }
  function normText(el) {
    return String((el && (el.getAttribute("aria-label") || el.textContent)) || "").replace(/\s+/g, " ").trim().slice(0, 90);
  }
  function onScreen(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest("[hidden]")) return false;
    var s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0;
  }
  function overlayOpen() {
    var list = document.querySelectorAll(".drawer, dialog[open], .mn, .gdw"), i;
    for (i = 0; i < list.length; i++) if (onScreen(list[i])) return true;
    return false;
  }
  function inViewDesc(el) {
    var v = viewEl();
    if (!v || !v.contains(el)) return null;
    var d = { screen: v.dataset.screen, tag: el.tagName, text: normText(el) };
    if (el.id) d.id = el.id;
    var k = el.getAttribute("data-k");
    if (k) d.k = k;
    var oc = el.getAttribute("onclick");
    if (oc) d.onclick = oc;
    var al = el.getAttribute("aria-label");
    if (al) d.aria = al;
    return (d.id || d.k || d.onclick || d.aria) ? d : null;
  }
  function resolveInView(d) {
    var v = viewEl(), e, list, i, c, best = null;
    if (!v || v.dataset.screen !== d.screen) return null;
    if (d.id) { e = document.getElementById(d.id); if (e && v.contains(e) && onScreen(e)) return e; }
    if (d.k) {
      list = v.querySelectorAll("[data-k]");
      for (i = 0; i < list.length; i++) if (list[i].getAttribute("data-k") === d.k && onScreen(list[i])) return list[i];
    }
    if (d.onclick) {
      list = v.querySelectorAll("button[onclick], a[onclick]");
      for (i = 0; i < list.length; i++) {
        c = list[i];
        if (c.getAttribute("onclick") !== d.onclick || !onScreen(c)) continue;
        if (normText(c) === d.text) return c;
        if (!best && c.tagName === d.tag) best = c;
      }
      if (best) return best;
    }
    if (d.aria) {
      list = v.querySelectorAll("button[aria-label], a[aria-label], [role=button][aria-label]");
      for (i = 0; i < list.length; i++) if (list[i].getAttribute("aria-label") === d.aria && onScreen(list[i])) return list[i];
    }
    /* A tab that is now the active view can lose its onclick handler (for
       example "Former & candidates"); accept one unique visible button with
       the same text. */
    if (d.tag === "BUTTON" && d.text) {
      list = v.querySelectorAll("button");
      var match = null, count = 0;
      for (i = 0; i < list.length; i++) if (onScreen(list[i]) && normText(list[i]) === d.text) { match = list[i]; count++; }
      if (count === 1) return match;
    }
    return null;
  }
  var pending4 = null, raf4 = 0, timer4 = null;
  function cancel4() {
    pending4 = null;
    if (timer4) { clearInterval(timer4); timer4 = null; }
    if (raf4) { cancelAnimationFrame(raf4); raf4 = 0; }
  }
  function run4() {
    if (!pending4) return;
    if (Date.now() > pending4.until) { cancel4(); return; }
    var v = viewEl();
    if (!v || v.dataset.screen !== pending4.desc.screen || overlayOpen()) { cancel4(); return; }
    var a = document.activeElement;
    if (a && a !== document.body && a.isConnected && a !== pending4.el) { cancel4(); return; }
    var t = resolveInView(pending4.desc);
    if (!t) {
      /* The control was removed by the action (a resolved choice, a closed
         panel). After a short grace for a deferred decorator, put focus on
         the rebuilt view so the next Tab starts inside it, not at app top. */
      if (!pending4.view && Date.now() - pending4.started > 120 && (!a || a === document.body || !a.isConnected)) {
        pending4.view = true;
        try { v.focus({ preventScroll: true }); } catch (e) {}
        cancel4();
      }
      return;
    }
    pending4.el = t;
    if (a === t) return;
    try { t.focus({ preventScroll: true }); } catch (e) { try { t.focus(); } catch (x) {} }
  }
  document.addEventListener("keydown", cancel4, true);
  document.addEventListener("pointerdown", cancel4, true);
  var baseRender = window.render;
  if (typeof baseRender === "function") {
    window.render = function () {
      var active = document.activeElement, desc = null, v0 = viewEl(), screen0 = v0 ? v0.dataset.screen : null;
      if (active && active !== document.body && v0 && v0.contains(active) && screen0 && !CH151_SCREENS[screen0]) desc = inViewDesc(active);
      var r = baseRender.apply(this, arguments);
      cancel4();
      if (!desc) return r;
      var v1 = viewEl();
      if (!v1 || v1.dataset.screen !== desc.screen || overlayOpen()) return r;
      pending4 = { desc: desc, el: null, view: false, started: Date.now(), until: Date.now() + 500 };
      run4();
      if (!pending4) return r;
      /* Some screens (for example the CH80 People desk) move their toolbar
         nodes on the next frame; keep checking briefly so a moved node that
         drops focus is refocused. A key press or click stops the repair. */
      raf4 = requestAnimationFrame(function () { raf4 = 0; run4(); });
      timer4 = setInterval(run4, 50);
      return r;
    };
  }
})();
