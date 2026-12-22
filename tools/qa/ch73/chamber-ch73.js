"use strict";
// CH73 package-only Chamber keyboard overlay (internal comparison candidate).
// Loads after CH70 and before CH61-R1/CH65-R1. It does not modify pinned layers or production files.
// Post-render DOM work only: it gives the seating plan a roving tab stop, moves between seats with the arrow keys
// (Home/End jump to the ends), keeps the original Enter/Space and click handlers, and leaves every production
// button/select action unchanged. It never writes G, never calls rnd() or Math.random, never creates people,
// and never touches storage or saves.
(() => {
  const html = document.documentElement;
  let obs = null, raf = 0, roving = "";
  const seatsOf = () => [...document.querySelectorAll("#main-content .lgx-plan .seat")];
  const nameOf = s => (s && (s.getAttribute("aria-label") || "")).trim();

  function seatTab(seats, active) {
    seats.forEach((s, i) => {
      s.setAttribute("tabindex", i === active ? "0" : "-1");
      s.setAttribute("role", "button");
      s.setAttribute("aria-posinset", String(i + 1));
      s.setAttribute("aria-setsize", String(seats.length));
      if (!nameOf(s)) s.setAttribute("aria-label", "Seat " + (i + 1) + " of " + seats.length);
    });
  }

  function decorate() {
    if (obs) obs.disconnect();
    try {
      const main = document.getElementById("main-content");
      if (main && main.dataset.screen === "Legislature" && seatsOf().length) {
        const seats = seatsOf();
        let active = seats.findIndex(s => nameOf(s) === roving);
        if (active < 0) active = seats.findIndex(s => s.classList.contains("me"));
        if (active < 0) active = 0;
        seatTab(seats, active);
        html.setAttribute("data-ch73kbd", "1");
      } else html.removeAttribute("data-ch73kbd");
    } finally { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  }

  // Keep one roving stop and remember the focused seat across a redraw of the same chamber.
  document.addEventListener("focusin", e => {
    const s = e.target && e.target.closest && e.target.closest(".lgx-plan .seat");
    if (!s) return;
    const seats = seatsOf(), i = seats.indexOf(s);
    if (i < 0) return;
    roving = nameOf(s);
    seatTab(seats, i);
  });

  // Arrow keys, Home and End move between seats without leaving the single tab stop. Enter and Space are left to
  // the original inline handler (openPro), so the real seat action and every button action remain unchanged.
  document.addEventListener("keydown", e => {
    const s = e.target && e.target.closest && e.target.closest(".lgx-plan .seat");
    if (!s) return;
    const seats = seatsOf(), i = seats.indexOf(s), n = seats.length;
    if (i < 0 || !n) return;
    let j = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + n) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    else return;
    e.preventDefault();
    roving = nameOf(seats[j]);
    seatTab(seats, j);
    if (seats[j].focus) seats[j].focus();
  });

  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  window.CH73 = { version: "ch73", decorate };
  decorate();
})();
