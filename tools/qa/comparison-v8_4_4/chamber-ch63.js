"use strict";
// CH63 compatibility layer between the CH52 institutional overlay and the CH59-R2 analytic overlay (comparison only).
// Switches: ?ch52=on|off (Alt+Shift+L), ?ch59=on|off (Alt+Shift+G), ?ch63=on|off sets both (Alt+Shift+K). Independent otherwise.
// Post-render DOM work only: reads G and the page, never writes G or NG, never calls rnd() or Math.random, never creates people,
// never touches saves or storage; text is set with textContent only. Fails closed: if either overlay is missing, ?ch63=on does nothing.
(() => {
  const html = document.documentElement, qs = new URLSearchParams(location.search);
  let obs = null, raf = 0;
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const have = () => !!(window.CH52 && window.CH52.version === "ch52" && window.CH59 && typeof CH59.set === "function");
  const ch52 = () => html.dataset.ch52 === "on", ch59 = () => html.dataset.ch59 === "on";
  const go = (label, to) => { const b = el("button", "s ch63-go", label); b.type = "button"; b.addEventListener("click", () => { try { tab = to; render(); } catch (e) {} }); return b; };

  // 1. Laws: CH59 owns the empty lawbook, so CH52's index of zero-count tiles is hidden there; CH52 owns every lawbook that has laws.
  // A law whose every provision was carried out (a repeal that has run) is "carried out", not "expired or ended".
  function laws(main) {
    const idx = main.querySelector(".ch52-index");
    if (idx && ch59() && main.querySelector(".ch59-lawbook-empty")) { idx.hidden = true; idx.dataset.ch63 = "empty"; }
    else if (idx && idx.dataset.ch63 === "empty") { idx.hidden = false; delete idx.dataset.ch63; }
    if (ch52()) tiles(main);
    if (!ch52() || !window.CH52 || typeof G === "undefined" || !G || !G.S || !G.S[G.home]) return;
    const L = [...(G.S[G.home].laws || [])].reverse(), docs = [...main.querySelectorAll(".doc.ch52-law")];
    if (L.length < docs.length) return;
    // docs are the shown subset in lawbook order; match by order against laws that still have a chip
    let j = 0;
    for (const d of docs) {
      const chip = d.querySelector(".ch52-chip"); if (!chip) continue;
      const title = (d.querySelector(":scope > h3") || {}).firstChild; const t = title && title.textContent ? title.textContent.trim() : "";
      while (j < L.length && L[j].title !== t) j++;
      const law = L[j]; if (!law) { j = 0; continue; }
      j++;
      if (law.items.length && law.items.every(it => it.st === "done") && chip.dataset.ch63 !== "1") { chip.textContent = "Carried out"; chip.dataset.ch63 = "1"; }
    }
  }

  // CH52 gives each status tile an aria-label ("In force: 18") that omits the visible description, which axe reports as
  // label-content-name-mismatch. The visible text (label, count, description) is the accessible name instead.
  function tiles(main) { for (const t of main.querySelectorAll("button.ch52-tile[aria-label]")) { t.removeAttribute("aria-label"); t.dataset.ch63 = "name"; } }

  // 2. Courts: an empty docket states what produces cases and routes to the places the player can act (all real tabs).
  function courts(main) {
    const dock = main.querySelector(".court-docket"); if (!dock) return;
    const empty = [...dock.children].find(c => c.tagName === "P" && /No cases pending/.test(c.textContent));
    const old = dock.querySelector(".ch63-docket-empty");
    if (!empty) { if (old) old.remove(); return; }
    if (old) return;
    const fed = typeof CTV !== "undefined" && CTV === "F", n = ((G.S[G.home] || {}).laws || []).length, bills = (G.bills || []).length;
    const box = el("div", "ch63-docket-empty");
    box.append(el("h4", "", "What can reach this court"));
    const ul = el("ul");
    if (fed) ul.append(el("li", "", "Federal cases arise from federal laws and executive orders. None has been challenged yet."));
    else ul.append(el("li", "", n ? n + (n === 1 ? " enacted state law" : " enacted state laws") + " could be challenged; none has been yet." : "No state law has been enacted, so the state courts have nothing to hear."));
    ul.append(el("li", "", bills + (bills === 1 ? " bill is" : " bills are") + " before the legislature. A contested law is usually sued within a few quarters of enactment."));
    box.append(ul);
    const row = el("div", "ch63-actions"); row.append(go("Review the lawbook", "Laws"), go("Draft a bill", "Draft"));
    const ex = document.querySelector('[data-tab="Executive"], [data-nav="Executive"]'); if (ex || (window.exLv && exLv())) row.append(go("Open the Executive desk", "Executive"));
    box.append(row); dock.append(box);
    html.dataset.ch63Courts = "1";
  }

  function decorate() {
    if (obs) obs.disconnect();
    try {
      const main = document.getElementById("main-content"), tab_ = main && main.dataset.screen;
      if (main && (ch52() || ch59())) {
        if (tab_ === "Laws") laws(main);
        if (tab_ === "Courts") courts(main);
      }
    } finally { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  }
  function setBoth(on) {
    if (!have()) return false;
    CH52.set(on ? "on" : "off"); CH59.set(!!on); decorate(); return true;
  }
  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && e.code === "KeyK") { setBoth(!(ch52() && ch59())); e.preventDefault(); } });
  // runtime precedence report used by tests: which overlay owns which composition right now
  function status() {
    const m = document.getElementById("main-content") || document.body, s = { ch52: ch52(), ch59: ch59(), have: have() };
    s.justiceLeversParent = (m.querySelector(".just-draft") || {}).parentElement ? m.querySelector(".just-draft").parentElement.className : null;
    s.lawsIndexHidden = !!(m.querySelector(".ch52-index") || {}).hidden;
    s.conflicts = [];
    if (ch52() && ch59() && m.querySelector(".just-draft.ch52-levers") && !m.querySelector(".ch59-top > .just-draft")) s.conflicts.push("justice levers not in CH59 board");
    if (ch52() && ch59() && m.querySelector(".ch52-index:not([hidden])") && m.querySelector(".ch59-lawbook-empty")) s.conflicts.push("empty lawbook shows the status index");
    return s;
  }
  window.CH63 = { setBoth, status, decorate, have };
  if (qs.get("ch63") === "on") {
    // CH52 reads ?ch52 itself at load; CH59 reads ?ch59. ch63 turns on whichever is not already.
    if (have()) { html.dataset.ch52 = "on"; CH59.set(true); } else if (console.warn) console.warn("CH63: CH52 or CH59 overlay missing; nothing enabled.");
  }
  decorate();
})();
