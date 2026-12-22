"use strict";
// CH59 comparison-only overlay. ?ch59=on|off (default off = exact V8.4.2). Alt+Shift+G toggles.
// Post-render DOM work only: reads G and the rendered page, never writes G or NG, never calls rnd() or Math.random,
// never creates people, never touches saves or storage. Text is set with textContent only.
(() => {
  const html = document.documentElement, qs = new URLSearchParams(location.search), q = qs.get("ch59"), VARS = ["", "A", "B"];
  let obs = null, raf = 0;
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const LEAD = { Justice: /crime, quarter/i, Economy: /growth, prices/i, Energy: /power comes from/i, History: /career timeline/i };
  function tagLead(main, tab) {
    for (const c of main.querySelectorAll(".cols .c")) { const h = c.querySelector("h3"); if (h && LEAD[tab].test(h.textContent)) { c.dataset.ch59Lead = "1"; return; } }
  }
  function tagWide(main) { for (const c of main.querySelectorAll(".cols .c")) { const h = c.querySelector("h3"); if (h && /briefing/i.test(h.textContent)) c.dataset.ch59Wide = "1"; } }
  function history(main) {
    const sec = main.querySelector(".history-report"); if (!sec || sec.dataset.ch59) return;
    const sheet = [...sec.children].find(c => c.classList.contains("c")); if (sheet) sheet.classList.add("ch59-sheet");
    const lead = main.querySelector("[data-ch59-lead]"), first = sec.querySelector(".cols > div");
    if (lead && first && lead.parentNode !== first || (lead && first && first.firstElementChild !== lead)) first.prepend(lead);
    sec.dataset.ch59 = "1";
  }
  const card = (main, re) => [...main.querySelectorAll(".c")].find(c => { const h = c.querySelector(":scope > h3"); return h && re.test(h.textContent); });
  function wrap(main, tab) { if (tab === "History" && main.querySelector(".c104-controls")) return;
    // variants A and B only: gather the first-screen cards into one wrapper (same members for both variants; CSS places them)
    const sec = main.querySelector(".economic-report"); if (!sec || sec.dataset.ch59w || !html.dataset.ch59v) return;
    const lead = main.querySelector("[data-ch59-lead]"), kp = sec.querySelector(":scope > .kpis, :scope .ch59-etop > .kpis") || sec.querySelector(".kpis");
    let members = [];
    if (tab === "Economy") members = html.dataset.ch59v === "B" ? [card(main, /briefing/i), lead, kp] : [lead, kp];
    else if (tab === "Energy") members = [lead, kp, card(main, /power plants/i), card(main, /pipeline/i)];
    else if (tab === "History") {
      const stack = el("div", "ch59-stack"), laws = card(main, /laws you sponsored/i), allies = card(main, /allies and rivals/i);
      const sheet = sec.querySelector(".ch59-sheet");
      if (laws) stack.append(laws); if (allies) stack.append(allies);
      members = [sheet, lead, card(main, /voting record/i), stack];
    }
    members = members.filter(Boolean); if (members.length < 2) return;
    const top = el("div", "ch59-etop"); (kp && kp.parentNode === sec ? kp : members[0]).before(top);
    for (const m of members) top.append(m);
    sec.dataset.ch59w = "1";
  }
  function mergeYear(main) {
    const ey = main.querySelector(".economic-year"); if (!ey || ey.dataset.ch59) return;
    const kps = [...main.querySelectorAll(".ch59-etop > .kpis .kp")], tiles = [...ey.querySelectorAll(".economic-year-grid > div")];
    if (!kps.length || !tiles.length) return;
    for (const t of tiles) {
      const kids = [...t.children], label = (kids[0] || {}).textContent, change = (kids[kids.length - 1] || {}).textContent; if (!label || !change) continue;
      const k = kps.find(x => { const l = ((x.querySelector("small") || {}).textContent || "").toLowerCase(); return l && (l.includes(label.toLowerCase()) || label.toLowerCase().includes(l)); });
      if (k && !k.querySelector(".ch59-yr")) k.append(el("small", "ch59-yr", "Year: " + change.trim()));
    }
    ey.classList.add("ch59-merged"); ey.dataset.ch59 = "1";
  }
  function groupQuarters(main) {
    const ol = main.querySelector("ol.career-timeline"); if (!ol) return;
    let prev = "";
    for (const li of ol.children) { const t = (li.querySelector("time") || {}).textContent || ""; li.classList.toggle("ch59-same", t === prev && t !== ""); prev = t; }
  }
  function justice(main) {
    const sec = main.querySelector(".economic-report"); if (!sec || sec.dataset.ch59) return;
    const k = sec.querySelector(":scope > .justice-kpis"), br = sec.querySelector(":scope > .just-brief"), dr = sec.querySelector(".just-draft");
    if (!k || !br || !dr) return;
    const top = el("div", "ch59-top"); k.before(top); top.append(k, br, dr); sec.dataset.ch59 = "1";
  }
  function shell() {
    const dec = document.querySelector("button.dec");
    if (dec && !dec.dataset.ch59) {
      const t = (dec.querySelector("span") || {}).textContent;
      const b = dec.querySelector("b"); if (b && b.textContent) { b.dataset.n = b.textContent; b.textContent = ""; }
      if (t) dec.setAttribute("aria-label", t.trim() + ", open your desk");
      dec.dataset.ch59 = "1";
    }
    const rail = document.querySelector("aside.rail"); if (rail && !rail.getAttribute("aria-label")) rail.setAttribute("aria-label", "Republic sidebar");
    const bar = document.getElementById("bar"); if (bar && !bar.getAttribute("role")) { bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Quarter controls"); }
  }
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
        // The career ledger needs the original columns intact until it mounts.
        const dedicatedHistory = tab === "History" && html.dataset.ch70h && window.CH70 && main.querySelector(".history-report") && !main.querySelector(".c104-controls");
        if (main && LEAD[tab] && !dedicatedHistory) { tagLead(main, tab); tagWide(main); dateline(main, tab); if (tab === "Energy") energyDedupe(main); if (tab === "History") { history(main); groupQuarters(main); } if (tab === "Justice") justice(main); if (tab === "Economy" || tab === "Energy" || tab === "History") wrap(main, tab); if (tab === "Economy" && html.dataset.ch59v) mergeYear(main); }
        shell();
        if (main && tab === "Stories") sparseStories(main);
        if (main && tab === "Laws") sparseLaws(main);
      }
    } finally { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  }
  function setV(v) { if (v) html.dataset.ch59v = v; else html.removeAttribute("data-ch59v"); }
  function set(on) { if (on) html.dataset.ch59 = "on"; else { html.removeAttribute("data-ch59"); setV(""); } decorate(); }
  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && e.code === "KeyG") { set(html.dataset.ch59 !== "on"); e.preventDefault(); } });
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && e.code === "KeyH" && html.dataset.ch59 === "on") { setV(VARS[(VARS.indexOf(html.dataset.ch59v || "") + 1) % 3]); try { render(); } catch (x) {} decorate(); e.preventDefault(); } });
  window.CH59 = { set, setV, decorate };
  setV(VARS.includes(qs.get("ch59v")) ? qs.get("ch59v") : "");
  set(q === "on");
})();
