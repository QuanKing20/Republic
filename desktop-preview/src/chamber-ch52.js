"use strict";
// CH63-R1: status blocks (CATS, itemCat, itemWhy) replaced by tools/qa/comparison-v8_4_4/ch52-status-patch.py; rest is the pinned CH52 file.
// CH52 comparison-only institutional overlay: Justice levers first, Courts docket first, Laws status index.
// Default OFF (exact V8.4). Switch: ?ch52=on|off, Alt+Shift+L toggles. Presentation only: it reads state, never writes G,
// never calls rnd(), never creates people, never replaces a handler. Every original node, label and onclick is kept or moved.
// Law statuses are provision-level and non-exclusive (a law is listed under every status one of its provisions has); there is no
// severity precedence, so a partly suspended or partly struck law is never labeled as wholly one thing.
(() => {
  if (typeof window === "undefined" || window.CH52) return;
  const html = document.documentElement;
  const q = new URLSearchParams(location.search).get("ch52");
  const E = s => (typeof esc === "function" ? esc(String(s)) : String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const on = () => html.dataset.ch52 === "on";
  const parse = h => { const t = document.createElement("template"); t.innerHTML = h; return t.content; };
  const ser = f => { const d = document.createElement("div"); d.append(f); return d.innerHTML; };
  const qn = n => (typeof qlab === "function" ? qlab(n) : String(n));
  let filter = "all";

  // ---- law status semantics (read-only) -------------------------------------------------------------------
  const CATS = [
    ["inforce", "In force", "at least one provision is taking effect now"],
    ["sched", "Scheduled", "at least one provision starts in a later quarter"],
    ["susp", "Suspended", "at least one provision is paused by a court"],
    ["struck", "Struck down", "at least one provision was struck by a court (a court record exists)"],
    ["repealed", "Repealed", "repealed, or canceled before it started, by a later law"],
    ["ended", "Expired or ended", "ran its term, was replaced, or ended without a recorded cause"],
    ["carried", "Carried out", "a repeal provision that has run"],
    ["unres", "Unresolved", "marked void with no court record and no repeal: the cause is not recorded"]
  ];
  const LAB = Object.fromEntries(CATS.map(c => [c[0], c[1]]));
  function itemCat(L, it) {
    const rep = L.st === "repealed" || it.rep;
    switch (it.st) {
      case "active": return "inforce";
      case "pending": return "sched";
      case "enj": return "susp";
      case "void": return rep ? "repealed" : (it.blk && it.blk.some(x => x.m === "void") ? "struck" : "unres");
      case "ended": return rep ? "repealed" : "ended";
      case "done": return "carried";
      default: return "unres";
    }
  }
  function itemWhy(L, it) {
    const rep = L.st === "repealed" || it.rep, cs = (it.blk || []).map(x => "#" + x.c).join(", ");
    switch (it.st) {
      case "void": return rep ? "canceled by repeal" : (it.blk && it.blk.some(x => x.m === "void") ? "struck down by a court (case " + cs + ")" : "marked void; no court record or repeal explains it");
      case "enj": return "paused by a court" + (cs ? " (case " + cs + ")" : "") + "; returns if the ruling is reversed";
      case "ended": return rep ? "repealed" : it.out && it.out.superseded ? "replaced by a later provision" : it.end != null && it.end <= G.n.q ? "expired " + qn(it.end) : "ended; the record gives no cause";
      case "done": return "carried out";
      case "active": case "pending": return "";
      default: return "status not recognized: " + String(it.st);
    }
  }
  function lawCats(L) {
    const set = new Set(L.items.map(it => itemCat(L, it)));
    if (L.st === "repealed") set.add("repealed");
    return CATS.map(c => c[0]).filter(k => set.has(k));
  }
  function countOf(L, cat) { return L.items.filter(it => itemCat(L, it) === cat).length; }
  function lawBadge(L, cats) {
    if (cats.length <= 1) return cats.length ? LAB[cats[0]] : "No provisions";
    return "Mixed · " + cats.map(k => countOf(L, k) + " " + LAB[k].toLowerCase()).join(", ");
  }

  // ---- Laws ---------------------------------------------------------------------------------------------
  function indexH(all, shown) {
    const n = k => all.filter(l => l.cats.includes(k)).length;
    const mixed = all.filter(l => l.cats.length > 1).length;
    const tiles = [["all", "All laws", all.length, "enacted in " + (typeof sn === "function" ? sn(G.home) : "your state")]]
      .concat(CATS.map(c => [c[0], c[1], n(c[0]), c[2]])).concat([["mixed", "Mixed", mixed, "provisions in more than one status"]]);
    return `<section class="c ch52-index" aria-label="Lawbook index"><div class="ch52-head"><h3>The lawbook by status</h3><p class="m">Pick a status to list those laws. A law with provisions in different states appears under each of them, so the counts can add up to more than the total. Every provision keeps its own status below.</p></div>
<div class="ch52-tiles" role="group" aria-label="Filter laws by status">${tiles.map(t => `<button type="button" class="ch52-tile${filter === t[0] ? " on" : ""}" aria-pressed="${filter === t[0]}" ${t[2] || t[0] === "all" ? "" : "disabled"} aria-label="${E(t[1])}: ${t[2]}" onclick="CH52.setFilter('${t[0]}')"><small>${E(t[1])}</small><b>${t[2]}</b><span>${E(t[3])}</span></button>`).join("")}</div>
<p class="m ch52-count" role="status">Showing ${shown} of ${all.length} law${all.length === 1 ? "" : "s"}${filter === "all" ? "" : " · filter: " + E(filter === "mixed" ? "Mixed" : LAB[filter])}${all.length && filter !== "all" ? ` · <button type="button" class="s sm" onclick="CH52.setFilter('all')">Show all laws</button>` : ""}</p></section>`;
  }
  function wrapLaws(orig) {
    return function () {
      const h = orig.apply(this, arguments);
      if (!on()) return h;
      try {
        const S = G.S[G.home], laws = [...(S.laws || [])].reverse();
        const f = parse(h), docs = [...f.children].filter(e => e.classList.contains("doc"));
        if (docs.length !== laws.length) return h;
        const all = laws.map((L, i) => ({ L, el: docs[i], cats: lawCats(L) }));
        if (filter !== "all" && !(filter === "mixed" ? all.some(l => l.cats.length > 1) : all.some(l => l.cats.includes(filter)))) filter = "all";
        const match = l => filter === "all" || (filter === "mixed" ? l.cats.length > 1 : l.cats.includes(filter));
        let shown = 0;
        for (const l of all) {
          const m = match(l);
          if (m) shown++; else { l.el.remove(); continue; }
          l.el.dataset.ch52Status = l.cats.join(" ");
          l.el.classList.add("ch52-law");
          const title = l.el.querySelector(":scope > h3 > small");
          if (title) title.insertAdjacentHTML("beforeend", ` <em class="ch52-chip" data-mixed="${l.cats.length > 1}">${E(lawBadge(l.L, l.cats))}</em>`);
          const ns = [...l.el.querySelectorAll(":scope > .n")];
          l.L.items.forEach((it, i) => {
            const why = itemWhy(l.L, it), n = ns[i];
            if (!n) return;
            n.dataset.ch52Item = itemCat(l.L, it);
            const sm = n.querySelector("small");
            if (why && sm) sm.insertAdjacentHTML("beforeend", ` <em class="ch52-why">· ${E(why)}</em>`);
          });
        }
        const idx = parse(indexH(all, shown)), idxEl = idx.firstElementChild;
        const scene = [...f.children].find(e => e.classList.contains("scene"));
        if (scene) scene.after(idx); else f.prepend(idx);
        // the lawbook (heading and entries) comes straight after the index; the outcome reports and other states\' laws that
        // V8.4 puts first follow it, unchanged, so a filter result is on screen next to the tiles
        const head = [...f.children].find(e => e.classList.contains("c") && /Enacted laws in/.test(e.textContent));
        if (head) { const pre = [...f.children].filter(e => e !== scene && e !== idxEl && e !== head && !e.classList.contains("doc") && e.compareDocumentPosition(head) & Node.DOCUMENT_POSITION_FOLLOWING); for (const e of pre) f.append(e); }
        if (!shown && all.length) { const m = parse(`<div class="c ch52-empty"><p class="m">No law has a provision with that status.</p></div>`); if (head) head.after(m); else f.append(m); }
        else if (!all.length) { /* original empty state is already in the markup */ }
        return ser(f);
      } catch (e) { if (console.warn) console.warn("CH52 Laws failed; V8.4 shown.", e); return h; }
    };
  }

  // ---- Justice: the drafting levers move up, every button kept --------------------------------------------
  function wrapJust(orig) {
    return function () {
      const h = orig.apply(this, arguments);
      if (!on()) return h;
      try {
        const f = parse(h), lev = f.querySelector(".just-draft"), brief = f.querySelector(".just-brief");
        if (!lev || !brief) return h;
        lev.classList.add("ch52-levers");
        lev.querySelectorAll("button").forEach(b => { const t = b.closest(".n") && b.closest(".n").querySelector("b"); if (t && !b.getAttribute("aria-label")) b.setAttribute("aria-label", "Draft: " + t.textContent.trim()); });
        brief.after(lev);
        return ser(f);
      } catch (e) { if (console.warn) console.warn("CH52 Justice failed; V8.4 shown.", e); return h; }
    };
  }

  // ---- Courts: docket before bench ----------------------------------------------------------------------
  function wrapCt(orig) {
    return function () {
      const h = orig.apply(this, arguments);
      if (!on()) return h;
      try {
        const f = parse(h), bench = f.querySelector(".judicial-bench"), dock = f.querySelector(".court-docket");
        if (!bench || !dock || bench.parentNode !== dock.parentNode) return h;
        bench.before(dock);
        dock.classList.add("ch52-docket");
        return ser(f);
      } catch (e) { if (console.warn) console.warn("CH52 Courts failed; V8.4 shown.", e); return h; }
    };
  }

  const orig = { vLaws: window.vLaws, vJust: window.vJust, vCt: window.vCt };
  if (typeof orig.vLaws === "function") window.vLaws = wrapLaws(orig.vLaws);
  if (typeof orig.vJust === "function") window.vJust = wrapJust(orig.vJust);
  if (typeof orig.vCt === "function") window.vCt = wrapCt(orig.vCt);
  function set(v) { if (v === "on") html.dataset.ch52 = "on"; else html.removeAttribute("data-ch52"); filter = "all"; if (typeof render === "function" && typeof G !== "undefined" && G) { try { render(); } catch (e) {} } }
  if (q === "on") html.dataset.ch52 = "on";
  addEventListener("keydown", e => { if (e.altKey && e.shiftKey && (e.key === "L" || e.key === "l")) { e.preventDefault(); set(on() ? "off" : "on"); } });
  window.CH52 = { version: "ch52", on, set, setFilter(k) { filter = k; render(); }, lawCats, itemCat, itemWhy, lawBadge };
})();
