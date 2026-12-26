/* CH151 — Draft, Laws and Legislature keyboard focus continuity (presentation only).
   No game state, save data, RNG, content or rules are read or changed.
   Render() rebuilds the view and the chamber decorator (CH70) rebuilds its
   nodes one frame later. When an action on one of these three screens leaves
   focus on <body>, or the rebuilt node drops it, this script puts focus back
   on the same control (or the control that replaced it), and returns focus to
   the opener when a profile drawer closes. Tests disable it by setting
   window.__ch151Focus before the page loads. */
(function () {
  "use strict";
  if (typeof document === "undefined" || window.__ch151Focus) return;
  window.__ch151Focus = true;

  var SCREENS = { Draft: true, Laws: true, Legislature: true };
  var VIEW = 'main.view[data-screen]';
  var pending = null, drawerOpener = null, mo = null, timer = null, raf = 0;

  function view() { return document.querySelector(VIEW); }
  function screen() { var v = view(); return v ? v.dataset.screen : null; }
  function norm(t) { return String(t || "").replace(/\s+/g, " ").trim(); }
  function label(el) { return norm(el.getAttribute("aria-label") || el.textContent).slice(0, 90); }
  function visible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest("[hidden]")) return false;
    var s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0;
  }
  function focusQuiet(el, scroll) {
    if (!el || !el.isConnected || typeof el.focus !== "function") return false;
    try { el.focus({ preventScroll: !scroll }); } catch (e) { try { el.focus(); } catch (x) { return false; } }
    return document.activeElement === el;
  }
  function inViewport(el) {
    var r = el.getBoundingClientRect(), m = document.querySelector(".main");
    var top = m ? m.getBoundingClientRect().top : 0, bottom = m ? Math.min(m.getBoundingClientRect().bottom, innerHeight) : innerHeight;
    return r.top >= top - 1 && r.bottom <= bottom + 1 && r.left >= -1 && r.right <= innerWidth + 1;
  }
  function scrollStart(el) {
    try { el.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" }); }
    catch (e) { try { el.scrollIntoView({ block: "start" }); } catch (x) {} }
  }

  /* A control is described the way it can be found again after render. */
  function describe(el) {
    if (!el || el === document.body || el.nodeType !== 1) return null;
    var v = view();
    if (!v || !v.contains(el)) return null;
    var d = { screen: v.dataset.screen, tag: el.tagName, aria: el.getAttribute("aria-label") || "", text: label(el) };
    if (el.id) d.id = el.id;
    var oc = el.getAttribute("onclick");
    if (oc) d.onclick = oc;
    return d;
  }

  function findByOnclick(desc) {
    var v = view(), list = v.querySelectorAll("button[onclick],a[onclick]"), best = null, i, cand;
    for (i = 0; i < list.length; i++) {
      cand = list[i];
      if (cand.getAttribute("onclick") !== desc.onclick || !visible(cand)) continue;
      if (label(cand) === desc.text) return cand;
      if (!best && (!desc.tag || cand.tagName === desc.tag)) best = cand;
    }
    return best;
  }

  function find(desc) {
    if (!desc) return null;
    var v = view(), e, i, list;
    if (!v || v.dataset.screen !== desc.screen) return null;
    if (desc.id) { e = document.getElementById(desc.id); if (e && v.contains(e) && visible(e)) return e; }
    if (desc.onclick) { e = findByOnclick(desc); if (e) return e; }
    if (desc.aria) {
      list = v.querySelectorAll("button[aria-label],a[aria-label]");
      for (i = 0; i < list.length; i++) if (visible(list[i]) && list[i].getAttribute("aria-label") === desc.aria) return list[i];
    }
    return null;
  }

  /* The target for a rebuilt view: an intentional replacement when the action
     opened or closed a panel, otherwise the same control, otherwise the view. */
  function targetFor(before, closing) {
    if (closing) {
      var opener = find(before);
      return opener ? { el: opener, scroll: true } : null;
    }
    var s = before && before.screen;
    if (!SCREENS[s]) return null;
    var v = view();
    if (!v || v.dataset.screen !== s) return null;
    var oc = before.onclick || "", e, row;
    if (s === "Draft") {
      /* Analyze bill appends the analysis below the editor. On short windows it
         is off screen, so move focus and the view to the analysis heading. */
      if (/^an\s*\(/.test(oc)) {
        e = v.querySelector(".draft-analysis-title");
        if (e) {
          if (!e.hasAttribute("tabindex")) e.setAttribute("tabindex", "-1");
          return { el: e, scroll: true, top: true };
        }
      }
      if (before.id === "dbtn" || /dfReview\s*\(/.test(oc)) {
        e = v.querySelector(".dfconf button.big");
        /* Focus stays on File this bill, and the view lands on the final-check
           heading so the player reads the check before the buttons. */
        if (e) return { el: e, scroll: true, anchor: v.querySelector(".dfconf > h3") || v.querySelector(".dfconf") };
      } else if (/DRC\s*=\s*0/.test(oc) || /dfAccept\s*\(/.test(oc)) {
        e = v.querySelector("#dbtn");
        if (e && !e.disabled) return { el: e, scroll: false };
        e = v.querySelector(".dfconf button.big");
        if (e) return { el: e, scroll: false };
      } else if (/dfSave\s*\(/.test(oc)) {
        row = Array.prototype.slice.call(v.querySelectorAll(".row.n")).filter(function (r) { return /open now/.test(r.textContent || ""); })[0];
        e = row && row.querySelector('button[onclick^="dfOpen("]');
        if (e) return { el: e, scroll: false };
      } else if (/dfNew\s*\(/.test(oc)) {
        e = v.querySelector("#ttl");
        if (e) return { el: e, scroll: false };
      } else if (/dfDel\s*\(/.test(oc)) {
        e = v.querySelector('.row.n button[onclick^="dfOpen("]');
        if (e) return { el: e, scroll: false };
        e = Array.prototype.slice.call(v.querySelectorAll("button[onclick]")).filter(function (b) { return /dfNew\s*\(/.test(b.getAttribute("onclick") || ""); })[0];
        if (e) return { el: e, scroll: false };
      }
    }
    e = find(before);
    if (e) return { el: e, scroll: false };
    if (s === "Legislature") {
      /* A bill campaign toggle changes its label between open and close. */
      if (/focusBill\s*\(/.test(oc)) {
        e = Array.prototype.slice.call(v.querySelectorAll("button[onclick]")).filter(function (b) {
          return /focusBill\s*\(/.test(b.getAttribute("onclick") || "") && visible(b);
        })[0];
        if (e) return { el: e, scroll: false };
      }
      e = v.querySelector("#lgx-filter");
      if (e) return { el: e, scroll: false };
    }
    if (s === "Draft") {
      e = v.querySelector("#dbtn, #ttl");
      if (e) return { el: e, scroll: false };
    }
    return { el: v, scroll: false, view: true };
  }

  function cancel() {
    pending = null;
    if (mo) { try { mo.disconnect(); } catch (e) {} mo = null; }
    if (timer) { clearInterval(timer); timer = null; }
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function run() {
    if (!pending) return;
    if (Date.now() > pending.until) { cancel(); return; }
    if (screen() !== pending.screen) { cancel(); return; }
    var t = targetFor(pending.before, pending.closing);
    if (!t || !t.el) { if (Date.now() > pending.until - 500) cancel(); return; }
    var a = document.activeElement;
    if (a === t.el && a.isConnected) {
      if (t.anchor) {
        if (!inViewport(t.anchor)) scrollStart(t.anchor);
      } else if (!inViewport(a)) {
        try { a.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
        if (!inViewport(a)) focusQuiet(a, true);
      }
      return;
    }
    if (a && a !== document.body && a.isConnected) { cancel(); return; }
    var scroll = t.scroll || !inViewport(t.el);
    pending.el = t.el;
    if (focusQuiet(t.el, scroll)) {
      pending.focused = true; pending.scrolled = true;
      if (t.top) scrollStart(t.el);
      else if (t.anchor) scrollStart(t.anchor);
    }
  }

  function schedule(before, closing) {
    cancel();
    if (!before || !before.screen || !SCREENS[before.screen]) return;
    var t = targetFor(before, closing);
    if (!t || !t.el) return;
    pending = { before: before, closing: !!closing, screen: before.screen, el: t.el, focused: false, until: Date.now() + 700 };
    run();
    if (!pending) return;
    if (typeof MutationObserver === "function") {
      mo = new MutationObserver(function () {
        if (!pending || raf) return;
        raf = requestAnimationFrame(function () { raf = 0; run(); });
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    timer = setInterval(run, 40);
  }

  /* The profile drawer returns focus to the control that opened it. */
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("button, a[href], [role=button]") : null;
    if (!el) return;
    var v = view();
    if (!v || !SCREENS[v.dataset.screen] || !v.contains(el)) return;
    var oc = el.getAttribute("onclick") || "";
    if (/openPro\s*\(/.test(oc) || el.id === "lgx-profile") drawerOpener = describe(el);
  }, true);

  /* Once the player presses a key or clicks, stop repairing focus. */
  document.addEventListener("keydown", function () { cancel(); }, true);
  document.addEventListener("pointerdown", function () { cancel(); }, true);

  var baseRender = window.render;
  if (typeof baseRender !== "function") return;
  window.render = function () {
    var before = describe(document.activeElement);
    var drawerBefore = !!document.querySelector(".drawer");
    var r = baseRender.apply(this, arguments);
    var drawerAfter = !!document.querySelector(".drawer");
    if (drawerBefore && !drawerAfter) {
      if (drawerOpener) schedule(drawerOpener, true);
      drawerOpener = null;
    } else {
      if (!drawerAfter) drawerOpener = null;
      if (before && SCREENS[before.screen] && screen() === before.screen) schedule(before, false);
    }
    fitSoon();
    return r;
  };

  /* CH153 settings-aware layout markers (presentation only). Settings writes
     the interface scale as body zoom and the text size as --ts on the root.
     Media queries cannot see that zoom, so the short-height and narrow-width
     layouts read these markers instead. Only window size and the zoom scale
     are read: no game state, save data, RNG or content. */
  var fitRaf = 0;
  function fitFlag(name, on) {
    var r = document.documentElement;
    if (!r || typeof r.setAttribute !== "function" || typeof r.removeAttribute !== "function") return;
    if (on) { if (typeof r.getAttribute !== "function" || r.getAttribute(name) !== "1") r.setAttribute(name, "1"); }
    else if (typeof r.getAttribute === "function" && r.getAttribute(name) != null) r.removeAttribute(name);
  }
  function fit() {
    fitRaf = 0;
    try { fitNow(); } catch (e) {}
  }
  function fitNow() {
    var r = document.documentElement, b = document.body;
    if (!r || !b || !b.style || typeof getComputedStyle !== "function" || typeof document.getElementById !== "function") return;
    var z = 1;
    try {
      var cz = parseFloat(b.style.zoom);
      if (!(cz > 0.1) || !isFinite(cz)) cz = parseFloat(getComputedStyle(b).zoom);
      if (cz > 0.1 && isFinite(cz)) z = cz;
    } catch (e) {}
    var w = window.innerWidth || r.clientWidth || 0, h = window.innerHeight || r.clientHeight || 0;
    if (!w || !h) return;
    var ew = w / z, eh = h / z;
    var ts = 1;
    try { ts = parseFloat(getComputedStyle(r).getPropertyValue("--ts")) || 1; } catch (e2) {}
    var wide = w >= 1000, grown = z > 1.05 || ts > 1.28;
    var compact = wide && (eh <= 820 || (eh <= 900 && grown));
    var short = wide && (eh <= 900 || (eh <= 1010 && grown));
    var narrow = wide && ew <= 1400;
    var mainEl = document.getElementById("main-content");
    var mw = mainEl ? mainEl.clientWidth : 0;
    var tight = wide && mw > 0 && mw < 1120 && grown;
    var stack = wide && mw > 0 && mw < 900 && grown;
    var snug = wide && mw >= 900 && mw < 1060 && grown;
    var five = wide && mw > 0 && mw < 1320;
    fitFlag("data-ch151-compact", compact);
    fitFlag("data-ch151-short", short);
    fitFlag("data-ch151-narrow", narrow);
    fitFlag("data-ch151-tight", tight);
    fitFlag("data-ch151-stack", stack);
    fitFlag("data-ch151-snug", snug);
    fitFlag("data-ch151-five", five);
    fitFlag("data-ch151-tiny", wide && eh <= 640);
  }
  function fitSoon() { if (!fitRaf && typeof requestAnimationFrame === "function") fitRaf = requestAnimationFrame(function () { fit(); }); }
  fit();
  fitSoon();
  window.addEventListener("resize", fitSoon);
  window.addEventListener("load", fitSoon);
  if (typeof MutationObserver === "function") {
    // A roster refill cannot change the shell breakpoints. Avoid forcing
    // a layout for each portrait, filter result or dossier focus change.
    var moFit = new MutationObserver(function (records) {
      if (records.every(function (r) { return r.target.closest && r.target.closest(".r80-ws"); })) return;
      fitSoon();
    });
    moFit.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
    if (document.body) moFit.observe(document.body, { attributes: true, attributeFilter: ["style", "class"], childList: true, subtree: true });
  }
})();
