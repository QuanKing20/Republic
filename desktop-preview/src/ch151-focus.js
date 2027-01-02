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
  var pending = null, roomSince = 0, drawerOpener = null, mo = null, timer = null, raf = 0;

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

  /* The part of the window between the top bar and the bottom bar. */
  function band() {
    var a = document.querySelector("header.top"), b = document.querySelector("#bar");
    var top = a ? a.getBoundingClientRect().bottom : 0, foot = b ? b.getBoundingClientRect().top : innerHeight;
    return { top: Math.max(0, top) + 8, bottom: (foot > top ? foot : innerHeight) - 8 };
  }
  function showRoom(t) {
    var m = document.querySelector(".main"), z = band(), r = t.room.getBoundingClientRect(), k;
    if (!m) return;
    if (t.keep) {
      k = t.keep.getBoundingClientRect();
      /* All of the talk fits: leave it where it is if it is all showing. Otherwise show its end: the reply and the choices. */
      if (k.top >= z.top - 1 && k.bottom <= z.bottom + 1) return;
      m.scrollTop += r.height <= z.bottom - z.top ? r.top - z.top : k.bottom - z.bottom;
      return;
    }
    if (Math.abs(r.top - z.top) > 2) m.scrollTop += r.top - z.top;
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
    /* A box to tick or a list to pick from has no id and no press handler, so it is known by what it changes. */
    var ch = el.getAttribute("onchange");
    if (ch) d.onchange = ch;
    return d;
  }

  function findByOnclick(desc) {
    var v = view(), list = v.querySelectorAll("button[onclick],a[onclick],[role=button][onclick]"), best = null, i, cand;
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
    if (desc.onchange) {
      list = v.querySelectorAll("input[onchange],select[onchange]");
      for (i = 0; i < list.length; i++) if (list[i].getAttribute("onchange") === desc.onchange && visible(list[i])) return list[i];
    }
    if (desc.aria) {
      list = v.querySelectorAll("button[aria-label],a[aria-label]");
      for (i = 0; i < list.length; i++) if (visible(list[i]) && list[i].getAttribute("aria-label") === desc.aria) return list[i];
    }
    return null;
  }

  /* The target for a rebuilt view: an intentional replacement when the action
     opened or closed a panel, otherwise the same control, otherwise the view. */
  function targetFor(before, closing) {
    /* A meeting is shown above the chamber. When one opens, the page goes to it; after an answer, the reply and the next choices stay in view.
       (It used to go back to the button behind it, which left the player looking at an empty part of the page.) */
    var room = view() && view().querySelector(".meeting-room");
    if (room && before && (closing || before.room !== "on" || /^cvAct\s*\(/.test(before.onclick || ""))) {
      var next = room.querySelector(".meeting-response button, .meeting-offers button") || room.querySelector(".meeting-heading button");
      return next ? { el: next, keep: before.room === "on" ? room.querySelector(".meeting-dialogue") : null, room: room } : null;
    }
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
      /* The meeting is over: back to the bill it was about. */
      if (before.room === "on") {
        e = v.querySelector('button[onclick^="focusBill("]');
        if (e) return { el: e, scroll: true, anchor: e.closest(".bc") || e };
      }
      /* A co-sponsor said yes and left the list: focus stays with the list (not on the next Ask, which could cost a slot by accident). */
      if (/^cosAsk\s*\(/.test(oc)) {
        e = v.querySelector(".cos-list");
        if (e && visible(e)) return { el: e, scroll: false, still: true };
      }
      /* The control is gone, for instance a request that was answered. Focus is parked, and the page stays where the player was reading. */
      e = v.querySelector("#lgx-filter");
      if (e) return { el: e, scroll: false, still: true };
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

  function run(first) {
    if (!pending) return;
    if (Date.now() > pending.until) { cancel(); return; }
    if (screen() !== pending.screen) { cancel(); return; }
    var t = targetFor(pending.before, pending.closing);
    if (!t || !t.el) { if (Date.now() > pending.until - 500) cancel(); return; }
    var a = document.activeElement;
    if (a === t.el && a.isConnected) {
      if (t.room) showRoom(t);
      else if (t.still) { /* leave the page alone */ }
      else if (t.anchor) {
        if (!inViewport(t.anchor)) scrollStart(t.anchor);
      } else if (!first && !inViewport(a)) { /* on the first pass the page is still being put together, so places are not final */
        try { a.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
        if (!inViewport(a)) focusQuiet(a, true);
      }
      return;
    }
    if (a && a !== document.body && a.isConnected) { cancel(); return; }
    var scroll = !t.room && !t.still && (t.scroll || !inViewport(t.el)) && !(first && pending.closing); /* after a window closes, the page behind it is still being put together: a later pass looks again */
    pending.el = t.el;
    if (focusQuiet(t.el, scroll)) {
      pending.focused = true; pending.scrolled = true;
      if (t.room) showRoom(t);
      else if (t.top) scrollStart(t.el);
      else if (t.anchor) scrollStart(t.anchor);
    }
  }

  function schedule(before, closing) {
    cancel();
    if (!before || !before.screen || (!closing && !SCREENS[before.screen])) return;
    var t = targetFor(before, closing);
    if (!t || !t.el) return;
    pending = { before: before, closing: !!closing, screen: before.screen, el: t.el, focused: false, until: Date.now() + 700 };
    run(true);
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
  function noteOpener(e) {
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return; /* a seat on the chamber map opens its file on the key itself, without a click */
    var el = e.target && e.target.closest ? e.target.closest("button, a[href], [role=button]") : null;
    if (!el) return;
    var v = view();
    if (!v || !v.contains(el)) return; /* a person's file opens from nearly every page, so this part is not only for the three screens above */
    var oc = el.getAttribute("onclick") || "";
    if (/openPro\s*\(/.test(oc) || el.id === "lgx-profile") drawerOpener = describe(el);
  }
  document.addEventListener("click", noteOpener, true);
  document.addEventListener("keydown", noteOpener, true);

  /* Once the player presses a key or clicks, stop repairing focus. */
  document.addEventListener("keydown", function () { cancel(); }, true);
  document.addEventListener("pointerdown", function () { cancel(); }, true);
  document.addEventListener("wheel", function () { cancel(); }, { capture: true, passive: true });

  var baseRender = window.render;
  if (typeof baseRender !== "function") return;
  window.render = function () {
    var before = describe(document.activeElement);
    /* Opening a meeting draws the page twice, so for half a second it still counts as opening. */
    var inRoom = !!document.querySelector(VIEW + " .meeting-room");
    if (before && inRoom && Date.now() - roomSince > 500) before.room = "on";
    var drawerBefore = !!document.querySelector(".drawer");
    var r = baseRender.apply(this, arguments);
    try { if (typeof stgMeetFit === "function") stgMeetFit(); } catch (e) {}
    if (!inRoom && document.querySelector(VIEW + " .meeting-room")) roomSince = Date.now();
    var drawerAfter = !!document.querySelector(".drawer");
    if (drawerBefore && !drawerAfter) {
      if (drawerOpener) schedule(drawerOpener, true);
      else if (document.querySelector(VIEW + " .meeting-room")) schedule({ screen: screen() }, true);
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
    try { if (typeof stgMeetFit === "function") stgMeetFit(); } catch (e) {}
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
    var moFit = new MutationObserver(fitSoon);
    moFit.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
    if (document.body) moFit.observe(document.body, { attributes: true, attributeFilter: ["style", "class"], childList: true, subtree: true });
  }
})();
