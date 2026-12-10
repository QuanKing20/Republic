// EXECUTIVE DESK (PREVIEW) — the opt-in switch for src/exdesk.js.
//
// The shipped Executive screen is the default and stays the default. Only when the player turns on
// Settings → Display → Executive desk (preview) (`ST.ex2`) and the Executive tab is open does this draw the L2
// desk after the ordinary render. Switching the setting off calls the ordinary `render()` again and the player is
// back on the shipped screen in one frame; there is no separate "old view" to restore.
//
// It changes no game source, no saved field and no simulation. Two things it does handle, because replacing the
// page after a handler has rendered would otherwise lose them:
//   - the shipped header is not a fixed height, so the sticky queue's offset is measured into `--exl2-top`;
//   - focus and the main column's scroll position are remembered and restored after the mount.
// If the desk ever fails to draw, the exception is caught and the shipped screen that was already rendered stays.
(function () {
  // The headless test harness loads every game module without a window or a real DOM.
  if (typeof window === "undefined" || window.EXVIEW) return;
  const sigOf = el => (el ? (el.getAttribute("onclick") || "") + "|" + (el.textContent || "").trim().slice(0, 48) : "");
  const headerBottom = () => {
    const t = document.querySelector(".top");
    return t ? Math.round(t.getBoundingClientRect().bottom) : 0;
  };
  const scroller = () => document.querySelector(".shell > .main");
  const EXVIEW = {
    installed: false, mounts: 0, refusals: 0, errors: 0, focusRestored: 0, scrollRestored: 0,
    enabled() { return typeof ST !== "undefined" && !!ST.ex2; },
    install() {
      if (this.installed) return this;
      const base = window.render;
      if (typeof base !== "function") return this;
      const self = this;
      window.render = function () {
        const active = sigOf(document.activeElement), col = scroller(), top = col ? col.scrollTop : 0;
        base.apply(this, arguments);
        if (!self.enabled() || !window.EXPROTO || typeof tab === "undefined" || tab !== "Executive") {
          // Production has just drawn: there is nothing of the preview left on the page.
          document.body.removeAttribute("data-exp");
          document.documentElement.style.removeProperty("--exl2-top");
          return;
        }
        try {
          document.documentElement.style.setProperty("--exl2-top", headerBottom() + 8 + "px");
          if (!EXPROTO.render("L2")) { self.refusals++; document.body.removeAttribute("data-exp"); return; }
          self.mounts++;
          // The mount replaces the element the player was scrolling, so the column is looked up again (and once more
          // after layout) rather than written through the old reference.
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
        } catch (e) {
          // A preview must never cost the player the screen: production is already drawn underneath this.
          self.errors++;
          document.body.removeAttribute("data-exp");
          document.documentElement.style.removeProperty("--exl2-top");
          if (typeof console !== "undefined" && console.warn) console.warn("The preview executive desk could not draw; the shipped screen was kept.", e);
        }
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
        mounts: this.mounts, refusals: this.refusals, errors: this.errors,
        focusRestored: this.focusRestored, scrollRestored: this.scrollRestored,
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
