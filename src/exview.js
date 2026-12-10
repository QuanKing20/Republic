// EXECUTIVE DESK (PREVIEW) — the opt-in switch for src/exdesk.js.
//
// The shipped Executive screen is the default and stays the default. Only when the player turns on
// Settings → Display → Executive desk (preview) (`ST.ex2`) and the Executive tab is open does this draw the L2
// desk after the ordinary render. Switching the setting off calls the ordinary `render()` again and the player is
// back on the shipped screen in one frame; there is no separate "old view" to restore.
//
// The preview is built off the page first and put on it second. If anything fails — the desk cannot be built, the
// markup has no preview root, or a step after the swap throws — the shipped markup that was just rendered is put
// back exactly as it was, the preview's stylesheet flag is cleared, and the failure is counted. A player never keeps
// half a preview: either the desk draws whole, or the screen they had stays.
//
// Two things it handles, because replacing the page after a handler has rendered would otherwise lose them:
//   - the shipped header is not a fixed height, so the sticky queue's offset is measured into `--exl2-top`;
//   - focus and the main column's scroll position are remembered and restored after the mount.
(function () {
  // The headless test harness loads every game module without a window or a real DOM.
  if (typeof window === "undefined" || window.EXVIEW) return;
  const sigOf = el => (el ? (el.getAttribute("onclick") || "") + "|" + (el.textContent || "").trim().slice(0, 48) : "");
  const headerBottom = () => {
    const t = document.querySelector(".top");
    return t ? Math.round(t.getBoundingClientRect().bottom) : 0;
  };
  const scroller = () => document.querySelector(".shell > .main");
  const clearFlags = () => {
    document.body.removeAttribute("data-exp");
    document.documentElement.style.removeProperty("--exl2-top");
  };
  const EXVIEW = {
    installed: false, mounts: 0, refusals: 0, restores: 0, errors: 0, focusRestored: 0, scrollRestored: 0,
    lastFailure: null,
    // Instrumentation seams, called inside the mount's try block. They do nothing in the game.
    hooks: { before() {}, after() {} },
    enabled() { return typeof ST !== "undefined" && !!ST.ex2; },
    /** Put the shipped markup back and leave nothing of the preview behind. */
    restore(view, backup, why) {
      try {
        if (view && typeof backup === "string") view.innerHTML = backup;
      } catch (e) {
        // Nothing more can be done to this node; the next render draws production again anyway.
      }
      clearFlags();
      this.restores++;
      this.lastFailure = why && why.message ? why.message : String(why || "unknown");
      if (typeof console !== "undefined" && console.warn) console.warn("The preview executive desk failed; the shipped screen was restored.", why);
    },
    install() {
      if (this.installed) return this;
      const base = window.render;
      if (typeof base !== "function") return this;
      const self = this;
      window.render = function () {
        const active = sigOf(document.activeElement), col = scroller(), top = col ? col.scrollTop : 0;
        base.apply(this, arguments);
        const view = document.querySelector("main.view");
        if (!self.enabled() || typeof tab === "undefined" || tab !== "Executive" || !view) {
          // Production has just drawn: there is nothing of the preview left on the page.
          clearFlags();
          return;
        }
        if (!window.EXPROTO || typeof EXPROTO.renderString !== "function") {
          self.refusals++;
          clearFlags();
          return;
        }
        const backup = view.innerHTML;
        let html;
        try {
          self.hooks.before();
          html = EXPROTO.renderString("L2");
        } catch (e) {
          self.errors++;
          self.restore(view, backup, e);
          return;
        }
        if (typeof html !== "string" || !html.length) {
          self.errors++;
          self.restore(view, backup, new Error("the desk produced no markup"));
          return;
        }
        try {
          view.innerHTML = html;
          // A preview without its own root is a half-drawn page: it goes back before the player sees it used.
          if (!view.querySelector(".xp-L2-board") && !view.querySelector(".xp-LO")) throw new Error("the preview root is missing after the swap");
          document.body.setAttribute("data-exp", view.querySelector(".xp-LO") ? "LO" : "L2");
          document.documentElement.style.setProperty("--exl2-top", headerBottom() + 8 + "px");
          self.hooks.after();
        } catch (e) {
          self.errors++;
          self.restore(view, backup, e);
          return;
        }
        self.mounts++;
        if (active) {
          // Queue entries are links, budget steps are buttons, and some controls carry only a handler. Focusing
          // without preventing the scroll matters: the browser would otherwise jump the column to the control.
          const again = [...document.querySelectorAll("[onclick], a[href], button, select")].find(e => sigOf(e) === active);
          if (again) { again.focus({ preventScroll: true }); self.focusRestored++; }
        }
        const restoreScroll = () => {
          if (!top) return;
          const now = scroller();
          if (now && now.scrollTop !== top) { now.scrollTop = top; self.scrollRestored++; }
        };
        restoreScroll();
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(restoreScroll);
      };
      this.installed = true;
      return this;
    },
    /** Turn the preview on or off through the ordinary settings writer, so it persists like every other setting. */
    set(value) {
      const v = value ? 1 : 0;
      if (typeof stSet === "function") stSet("ex2", v);
      return this.enabled();
    },
    state() {
      return {
        enabled: this.enabled(), installed: this.installed,
        mounts: this.mounts, refusals: this.refusals, restores: this.restores, errors: this.errors,
        focusRestored: this.focusRestored, scrollRestored: this.scrollRestored, lastFailure: this.lastFailure,
        dir: document.body.getAttribute("data-exp"),
        mounted: !!document.querySelector(".xp-L2-board"),
        observer: !!document.querySelector(".xp-LO"),
        top: getComputedStyle(document.documentElement).getPropertyValue("--exl2-top").trim(),
      };
    },
  };
  window.EXVIEW = EXVIEW;
  EXVIEW.install();
})();
