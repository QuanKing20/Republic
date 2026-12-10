// EXECUTIVE-L2 integration adapter — opt-in, runtime only.
//
// The mission is to prepare an integration candidate without replacing the default production renderer. This
// file is the whole of it: one wrapper around the game's own `render` that, only while `EXL2.on` is true, draws
// direction L2 into the Executive tab after the shipped screen has rendered. It changes no game source, no
// saved state and no simulation: switch it off and the next render is exactly production.
//
// Two integration problems are handled here rather than in the game:
//   - the shipped header is not a fixed height, so the sticky register's offset is measured and passed as
//     `--exl2-top` instead of trusting the prototype's 102px fallback;
//   - replacing `main.view` after a handler has rendered loses focus, so the focused control is remembered by
//     its own handler and label and focused again after the mount.
(function () {
  if (window.EXL2) return;
  const idOf = el => (el ? (el.getAttribute("onclick") || "") + "|" + (el.textContent || "").trim().slice(0, 40) : "");
  const headerBottom = () => {
    const t = document.querySelector(".top");
    return t ? Math.round(t.getBoundingClientRect().bottom) : 0;
  };
  const ADAPTER = {
    on: false,
    hooked: false,
    mounts: 0,
    refusals: 0,
    focusRestored: 0,
    install() {
      if (this.hooked) return this;
      this.hooked = true;
      const base = window.render;
      window.render = function () {
        const active = idOf(document.activeElement);
        base.apply(this, arguments);
        if (!ADAPTER.on || tab !== "Executive" || !window.EXPROTO) {
          document.body.removeAttribute("data-exp");
          return;
        }
        document.documentElement.style.setProperty("--exl2-top", headerBottom() + 8 + "px");
        if (!EXPROTO.render("L2")) { ADAPTER.refusals++; return; }
        ADAPTER.mounts++;
        // Out of office L2 hands over to the dossier; that is a refusal of the desk, not a mount of it.
        if (!document.querySelector(".xp-L2-board")) ADAPTER.refusals++;
        if (active) {
          // Queue entries are links, budget steps are buttons, and some controls carry only a handler; the
          // restore has to look at all three or a focused link is silently dropped after every render.
          const again = [...document.querySelectorAll("[onclick], a[href], button, select")].find(e => idOf(e) === active);
          if (again) { again.focus(); ADAPTER.focusRestored++; }
        }
      };
      return this;
    },
    set(value) {
      this.on = !!value;
      if (!this.on) {
        document.body.removeAttribute("data-exp");
        document.documentElement.style.removeProperty("--exl2-top");
      }
      render();
      return this.on;
    },
    off() { return this.set(false); },
    state() {
      return {
        on: this.on, hooked: this.hooked, mounts: this.mounts, refusals: this.refusals,
        focusRestored: this.focusRestored, mounted: !!document.querySelector(".xp-L2-board"),
        top: getComputedStyle(document.documentElement).getPropertyValue("--exl2-top").trim(),
      };
    },
  };
  window.EXL2 = ADAPTER;
})();
