"use strict";
// Desktop Chamber keyboard overlay. DOM-only: preserve game state, saves and original seat actions.
(() => {
  const html = document.documentElement;
  let obs = null, raf = 0, roving = "", seats = [], indexes = new Map(), active = -1;
  const seatsOf = () => [...document.querySelectorAll("#main-content .lgx-plan .seat")];
  const nameOf = s => (s && (s.getAttribute("aria-label") || "")).trim();
  // A mode switch changes the label (party, vote, trust) but not the politician.
  const keyOf = s => s ? (s.getAttribute("data-seat-person") !== null ? "id:" + s.getAttribute("data-seat-person") : "label:" + nameOf(s)) : "";
  const set = (el, key, value) => { if (el.getAttribute(key) !== value) el.setAttribute(key, value); };

  function activate(i) {
    if (i < 0 || i >= seats.length) return;
    if (active !== i) {
      if (active >= 0) set(seats[active], "tabindex", "-1");
      set(seats[i], "tabindex", "0");
      active = i;
    }
    roving = keyOf(seats[i]);
  }

  function decorate() {
    const main = document.getElementById("main-content");
    const next = main && main.dataset.screen === "Legislature" ? seatsOf() : [];
    // Unrelated redraws (tooltips, meters, etc.) do not rewrite the accessibility tree.
    if (next.length === seats.length && next.every((s, i) => s === seats[i])) return;
    seats = next;
    indexes = new Map(seats.map((s, i) => [s, i]));
    active = -1;
    if (!seats.length) { html.removeAttribute("data-ch73kbd"); return; }
    let chosen = seats.findIndex(s => keyOf(s) === roving);
    if (chosen < 0) chosen = seats.findIndex(s => s.classList.contains("me"));
    if (chosen < 0) chosen = 0;
    seats.forEach((s, i) => {
      set(s, "tabindex", i === chosen ? "0" : "-1");
      set(s, "role", "button");
      set(s, "aria-posinset", String(i + 1));
      set(s, "aria-setsize", String(seats.length));
      if (!nameOf(s)) set(s, "aria-label", "Seat " + (i + 1) + " of " + seats.length);
    });
    active = chosen;
    roving = keyOf(seats[active]);
    set(html, "data-ch73kbd", "1");
  }

  function seatIndex(e) {
    const s = e.target && e.target.closest && e.target.closest(".lgx-plan .seat");
    if (!s) return -1;
    // Handle a genuine replacement even if the observer's next frame has not fired yet.
    if (!indexes.has(s)) decorate();
    return indexes.get(s) ?? -1;
  }

  document.addEventListener("focusin", e => activate(seatIndex(e)));
  document.addEventListener("keydown", e => {
    const i = seatIndex(e), n = seats.length;
    if (i < 0 || !n) return;
    let j = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    else return; // Enter and Space remain with the original seat action.
    e.preventDefault();
    activate(j);
    if (seats[j].focus) seats[j].focus();
  });

  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  window.CH73 = { version: "ch73", decorate };
  if (document.body) obs.observe(document.body, { childList: true, subtree: true });
  decorate();
})();
