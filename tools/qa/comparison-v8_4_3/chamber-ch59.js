"use strict";
// CH59 comparison-only overlay. ?ch59=on|off (default off = exact V8.4.2). Alt+Shift+G toggles.
// Post-render DOM work only: reads G and the rendered page, never writes G or NG, never calls rnd() or Math.random,
// never creates people, never touches saves or storage. Text is set with textContent only.
(() => {
  const html = document.documentElement, q = new URLSearchParams(location.search).get("ch59");
  let obs = null, raf = 0;
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const LEAD = { Justice: /crime, quarter/i, Economy: /growth, prices/i, Energy: /power comes from/i, History: /career timeline/i };
  function tagLead(main, tab) {
    for (const c of main.querySelectorAll(".cols .c")) { const h = c.querySelector("h3"); if (h && LEAD[tab].test(h.textContent)) { c.dataset.ch59Lead = "1"; return; } }
  }
  function tagWide(main) { for (const c of main.querySelectorAll(".cols .c")) { const h = c.querySelector("h3"); if (h && /briefing/i.test(h.textContent)) c.dataset.ch59Wide = "1"; } }
  function dateline(main, tab) {
    const hero = main.querySelector(".report-hero"); if (!hero || hero.dataset.ch59) return;
    const k = hero.querySelector("small"), t = hero.querySelector("time"), h = hero.querySelector("h2");
    const bar = el("div", "ch59-dateline");
    bar.setAttribute("aria-hidden", "true");
    bar.append(el("b", "", (k ? k.textContent : "")), el("span", "", h ? h.textContent : ""), el("i", "", t ? t.textContent : ""));
    hero.dataset.ch59 = "1"; hero.after(bar);
  }
  function energyDedupe(main) {
    const card = [...main.querySelectorAll(".cols .c")].find(c => /pipeline/i.test((c.querySelector("h3") || {}).textContent || ""));
    if (!card || card.dataset.ch59) return;
    const notes = [...card.querySelectorAll(".n")].map(n => { const s = n.querySelectorAll("small.m"); return s.length >= 2 ? s[s.length - 1] : null; });
    const seen = new Map();
    for (const s of notes) if (s) seen.set(s.textContent, (seen.get(s.textContent) || 0) + 1);
    for (const [txt, n] of seen) if (n >= 2) {
      const h = card.querySelector("h3"), lead = el("p", "ch59-shared", n + " projects share one constraint: " + txt + ".");
      h.after(lead);
      for (const s of notes) if (s && s.textContent === txt) { s.hidden = true; if (s.previousSibling && s.previousSibling.tagName === "BR") s.previousSibling.hidden = true; }
    }
    card.dataset.ch59 = "1";
  }
  const goBtn = (label, to) => { const b = el("button", "s ch59-go", label); b.type = "button"; b.addEventListener("click", () => { try { tab = to; render(); } catch (e) {} }); return b; };
  const slots = () => { const e = document.querySelector(".dossier-slots"), m = e && /(\d+)\s*\/\s*(\d+)/.exec(e.textContent); return m ? m[1] + " of " + m[2] + " actions available this quarter" : ""; };
  const nextE = () => { for (const e of document.querySelectorAll("body *")) if (!e.children.length && /^Next:/.test(e.textContent.trim())) return e.textContent.trim().replace(/^Next:\s*/, ""); return ""; };
  function sparseStories(main) {
    const quiet = main.querySelector(".story-columns > div:first-child > .c"); if (!quiet || quiet.dataset.ch59 || !/No situation/.test(quiet.textContent)) return;
    quiet.dataset.ch59 = "1"; quiet.classList.add("ch59-quiet");
    const n = (G.bills || []).length, panel = el("div", "ch59-agenda");
    panel.append(el("h3", "", "While the file is quiet"));
    const ul = el("ul");
    ul.append(el("li", "", n + (n === 1 ? " bill is" : " bills are") + " before the legislature. Your vote and your relationships move them."));
    const s = slots(); if (s) ul.append(el("li", "", s.charAt(0).toUpperCase() + s.slice(1) + "."));
    const e = nextE(); if (e) ul.append(el("li", "", "Next election: " + e + "."));
    panel.append(ul);
    const row = el("div", "ch59-actions"); row.append(goBtn("Open the Chamber", "Legislature"), goBtn("Draft a bill", "Draft"), goBtn("Meet colleagues", "People"));
    panel.append(row); quiet.append(panel);
    const front = main.querySelector(".front.ch40-allnone");
    if (front && !front.dataset.ch59) {
      front.dataset.ch59 = "1";
      const names = [...front.querySelectorAll(".mast")].map(m => m.textContent);
      const note = el("p", "ch59-papers", "Three papers cover your state (" + names.join(", ") + "). None has printed a story about you yet.");
      front.before(note); front.classList.add("ch59-collapsed");
    }
  }
  function sparseLaws(main) {
    const cs = [...main.children].filter(c => c.classList.contains("c"));
    const empty = cs.find(c => /No laws enacted yet/.test(c.textContent)); if (!empty || empty.dataset.ch59) return;
    empty.dataset.ch59 = "1"; empty.classList.add("ch59-lawbook-empty");
    const legend = cs.find(c => /fully supported/.test(c.textContent)); if (legend) legend.hidden = true;
    const n = (G.bills || []).length;
    empty.textContent = "";
    empty.append(el("h3", "", "The lawbook is empty"));
    empty.append(el("p", "m", "No law is in force in your state under this career. " + n + (n === 1 ? " bill is" : " bills are") + " in the legislature now; a law appears here once one is enacted, with its provisions, measured effects and court challenges."));
    const row = el("div", "ch59-actions"); row.append(goBtn("Draft a bill", "Draft"), goBtn("See bills in the Chamber", "Legislature"));
    empty.append(row);
  }
  function decorate() {
    if (obs) obs.disconnect();
    try {
      if (html.dataset.ch59 === "on") {
        const main = document.getElementById("main-content"), tab = main && main.dataset.screen;
        if (main && LEAD[tab]) { tagLead(main, tab); tagWide(main); dateline(main, tab); if (tab === "Energy") energyDedupe(main); }
        if (main && tab === "Stories") sparseStories(main);
        if (main && tab === "Laws") sparseLaws(main);
      }
    } finally { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  }
  function set(on) { if (on) html.dataset.ch59 = "on"; else html.removeAttribute("data-ch59"); decorate(); }
  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && e.code === "KeyG") { set(html.dataset.ch59 !== "on"); e.preventDefault(); } });
  window.CH59 = { set, decorate };
  set(q === "on");
})();
