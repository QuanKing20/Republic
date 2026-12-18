"use strict";
// CH61-R1 corrective helper (internal comparison package only).
// Optional bounded compact paging for CH57 People A. Default is Show all, so existing A behavior stays.
// Purely view-only: reads the already-rendered cards, never touches G/localStorage/rnd(), never creates people,
// never changes the portrait plan or hides the initials count. All cards stay in the DOM with stable portraits;
// only visual paging changes. Search/filter changes reset to page 1; opening a dossier keeps the page.
(() => {
  const html = document.documentElement;
  const PER = 24;
  let compact = false, page = 1, busy = false, lastSig = "";
  const main = () => document.querySelector("main.view[data-screen='People']");

  function maxPage(total) { return Math.max(1, Math.ceil(total / PER)); }
  function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }

  function apply() {
    if (busy) return;
    const m = main();
    if (!m || html.dataset.ch57 !== "A") { lastSig = ""; return; }
    const roster = m.querySelector(".ch57-roster");
    const cards = roster && roster.querySelector(".ch57-cards");
    if (!roster || !cards) return;
    const list = [...cards.querySelectorAll(".ch57-card")];
    const sig = list.map(c => c.dataset.person || c.getAttribute("data-ch57-card") || "").join("|");
    if (sig !== lastSig) { lastSig = sig; page = 1; }
    const total = list.length, pages = maxPage(total);
    if (page > pages) page = pages;
    if (page < 1) page = 1;
    busy = true;
    try {
      let ctl = roster.querySelector(".ch61-r1-compact");
      if (!ctl) {
        ctl = document.createElement("div");
        ctl.className = "ch61-r1-compact";
        ctl.innerHTML = '<span class="ch61-r1-range" role="status" aria-live="polite"></span>' +
          '<div class="ch61-r1-btns">' +
          '<button type="button" data-ch61-compact-toggle aria-pressed="false">Compact · 24 per page</button>' +
          '<button type="button" data-ch61-prev aria-label="Previous page">Prev</button>' +
          '<button type="button" data-ch61-next aria-label="Next page">Next</button></div>';
        cards.after(ctl);
        ctl.addEventListener("click", e => {
          const b = e.target && e.target.closest ? e.target.closest("button") : null;
          if (!b) return;
          if (b.hasAttribute("data-ch61-compact-toggle")) { compact = !compact; page = 1; }
          else if (b.hasAttribute("data-ch61-prev")) { if (page > 1) page--; }
          else if (b.hasAttribute("data-ch61-next")) { if (page < maxPage(list.length)) page++; }
          apply();
        });
      }
      list.forEach((c, i) => {
        const hide = compact && (i < (page - 1) * PER || i >= page * PER);
        if (c.hidden !== hide) c.hidden = hide;
      });
      const toggle = ctl.querySelector("[data-ch61-compact-toggle]");
      const prev = ctl.querySelector("[data-ch61-prev]");
      const next = ctl.querySelector("[data-ch61-next]");
      const range = ctl.querySelector(".ch61-r1-range");
      const pressed = compact ? "true" : "false", pressedTxt = compact ? "Compact · 24 per page ✓" : "Compact · 24 per page";
      if (toggle.getAttribute("aria-pressed") !== pressed) toggle.setAttribute("aria-pressed", pressed);
      setText(toggle, pressedTxt);
      if (prev.hidden !== !compact) prev.hidden = !compact;
      if (next.hidden !== !compact) next.hidden = !compact;
      if (prev.disabled !== (!compact || page <= 1)) prev.disabled = !compact || page <= 1;
      if (next.disabled !== (!compact || page >= pages)) next.disabled = !compact || page >= pages;
      const rangeTxt = compact
        ? (total ? `Compact view · showing ${(page - 1) * PER + 1}–${Math.min(total, page * PER)} of ${total}` : "Compact view · 0 people")
        : (total ? `Show all ${total}` : "No people to show");
      setText(range, rangeTxt);
      ctl.dataset.ch61Page = String(page);
      ctl.dataset.ch61Compact = String(compact);
    } finally { busy = false; }
  }

  if (document.body) {
    const obs = new MutationObserver(() => { if (busy) return; requestAnimationFrame(apply); });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  window.addEventListener("resize", () => apply());
  window.CH61R1 = {
    version: "1", perPage: PER, apply,
    compact: () => compact, page: () => page,
    setCompact: v => { compact = !!v; page = 1; apply(); },
    stats: () => {
      const m = main(); if (!m) return null;
      const cards = [...m.querySelectorAll(".ch57-card")];
      return { total: cards.length, visible: cards.filter(c => !c.hidden).length, compact, page, perPage: PER, pages: maxPage(cards.length) };
    }
  };
  apply();
})();
