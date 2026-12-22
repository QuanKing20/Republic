/* CH65-R1 package-only corrective overlay (loaded last, after every comparison layer).
   Fixes a keyboard conflict found in CH65 verification: V8.4 install.js listens in capture phase on document for
   Alt+G (any shift state) to open its "Compare designs" preview and calls stopImmediatePropagation. That swallowed
   the documented Alt+Shift+G shortcut of the pinned CH59-R2 overlay (and, once the preview dialog was open, every
   later key, so Alt+Shift+L/K also appeared dead). This window-capture listener runs before document capture and
   routes Alt+Shift+G to CH59.set; plain Alt+G still opens the design preview. No state, storage, layout or save change. */
(() => {
  "use strict";
  const html = document.documentElement;
  window.addEventListener("keydown", e => {
    if (!(e.altKey && e.shiftKey && e.code === "KeyG")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    e.stopPropagation();
    if (window.CH59 && typeof window.CH59.set === "function") window.CH59.set(html.dataset.ch59 !== "on");
  }, true);
  window.CH65R1 = {
    version: "ch65-r1",
    keyboard: "Alt+Shift+G toggles CH59 even when the V8.4 design-preview shortcut (Alt+G) is installed"
  };
})();
