"use strict";
// CH80 People desk: opt-in compact political roster (?ch80=1). Without the switch this file does nothing at all (no listeners, no DOM change).
// Presentation only: it reads people, committees, caucuses, memories and trust through the production functions (peopleResults, who, FNAME, relLbl,
// portrait) and never calls rnd(), creates people, assigns portraits or writes G. The production controls (tabs, search, party, relationship, sort,
// Clear filters, openPro/closeDw, dossier buttons) stay and keep working: the original card grid is only hidden, never removed, so peopleRefresh() still runs.
// Portraits use the shared painted image.
(() => {
  const params = new URLSearchParams(location.search);
  if (!/^(1|on|desk)$/i.test(params.get("ch80") || "")) return;
  const html = document.documentElement;
  // An explicit CH57 layout (?ch57=A|B|C) owns the People tab; the desk yields instead of fighting it for the same DOM.
  if (params.get("ch57") || params.get("ch53")) { html.dataset.ch80Yield = "ch57"; return; }
  html.dataset.ch80 = "1";
  const S = { grp: { k: "all", id: null }, hist: "all", flt: false, refocus: null, scrollY: null, sig: "", all: "" };
  let raf = 0;
  const safe = s => esc(s == null ? "" : s);
  const party = m => m && m.aff === "I" ? "I" : (m && m.p === "R" ? "R" : "D");
  const partyWord = p => p === "D" ? "Democrat" : p === "R" ? "Republican" : "Independent";
  const el = (t, c) => { const n = document.createElement(t); if (c) n.className = c; return n; };
  const real = e => e && e.t;
  const lastQ = m => (m.mem || []).filter(real).reduce((a, e) => Math.max(a, e.q == null ? -1 : e.q), -1);
  const history = m => (m.mem || []).filter(real).length;
  function leadIds(ch) {
    const ld = G.ld[ch] || {}, cats = G.cm[ch] || [];
    return { lead: ld.lead, min: ld.min, chairs: cats.map(c => [c.chair, c.nm]) };
  }
  function roleOf(m, ch) {
    const ld = G.ld[ch] || {}, cats = G.cm[ch] || [];
    if (m.id == ld.lead) return { k: "lead", t: (LEADN[ch] || "Leader").replace("Majority Leader", "Majority leader") };
    if (m.id == ld.min) return { k: "min", t: "Minority leader" };
    const c = cats.find(x => x.chair == m.id); if (c) return { k: "chair", t: "Chair, " + c.nm };
    return null;
  }
  // The list has room for about 17 letters of a committee's name. Longer ones give their first subject ("Agriculture, Nutrition, and Forestry" is "Agriculture"); the full name is in the tip, the committee list and the file.
  const shortRole = t => { const n = /^Chair, (.{17,})/.exec(t); return n ? "Chair, " + n[1].split(/ & |, | and /)[0].replace("Financial", "Fin.") : t.replace("Ways and Means", "Ways & Means"); };
  const facName = m => { try { return FNAME(m.fac || facOf(m)); } catch (e) { return ""; } };
  const facKey = m => String(m.fac || (typeof facOf === "function" ? facOf(m) : ""));
  const seatsOf = (m, ch) => (G.cm[ch] || []).filter(c => (c.mem || []).includes(m.id)).map(c => c.nm);
  function face(m, sz) {
    const painted = typeof pfOn === "function" ? pfOn() && typeof pfPick === "function" && !!pfPick(m) : true;
    return `<span class="r80-face" data-r80-face="${painted ? "painted" : "unavailable"}">${portrait(m, sz)}</span>`;
  }
  // Relationship: written by what actually happened, never by a flat number alone.
  function relCell(m) {
    const n = history(m), r = Number(m.rel || 0), tr = personTrust(m), w = Math.min(50, Math.abs(r) / 2);
    if (!n && !m.rv) { const met = typeof chTagH === "function" ? chTagH(m) : ""; return `<span class="r80-rel r80-norec" data-trust="none"><i class="r80-track" aria-hidden="true"></i><span>${met || (typeof relMet === "function" && relMet(m)) ? "You have met" : `<span aria-label="No dealings yet" title="No dealings yet">–</span>`}</span>${met}</span>`; }
    const lab = m.rv ? "Rival" : tr === "friendly" ? "Friendly" : tr === "wary" ? "Wary" : ({ cordial: "Cordial", "cool toward you": "Cool" })[relLbl(m)] || "Neutral";
    const fill = r >= 0 ? `left:50%;width:${w}%` : `right:50%;width:${w}%`;
    return `<span class="r80-rel" data-trust="${m.rv ? "rival" : tr}"><i class="r80-track" aria-hidden="true"><b style="${fill}"></b></i><span><b>${lab}</b>${r ? ` ${r > 0 ? "+" : ""}${r}` : ""}<br><small class="nw">${n} dealing${n === 1 ? "" : "s"}</small></span>${typeof chTagH === "function" ? chTagH(m) : ""}</span>`;
  }
  function results() {
    const r = peopleResults(), ch = r.ch, q = String(PQ || "").trim().toLowerCase();
    let L = r.chamber.filter(m => (PPF === "all" || party(m) === PPF) && (PRF === "all" || personTrust(m) === PRF) &&
      (!q || m.nm.toLowerCase().includes(q) || (jobSay(m) || "").toLowerCase().includes(q) || facName(m).toLowerCase().includes(q)));
    if (S.hist === "rec") L = L.filter(m => history(m) > 0);
    else if (S.hist === "none") L = L.filter(m => history(m) === 0 && !m.rv);
    else if (S.hist === "rival") L = L.filter(m => m.rv);
    const g = S.grp;
    if (g.k === "cm") { const c = (G.cm[ch] || []).find(x => String(x.id) === String(g.id)); const s = new Set(c ? c.mem : []); L = L.filter(m => s.has(m.id)); }
    else if (g.k === "cau") { const c = (G.cau || []).find(x => String(x.id) === String(g.id)); const s = new Set(c ? c.mem : []); L = L.filter(m => s.has(m.id)); }
    else if (g.k === "fac") L = L.filter(m => facKey(m) === String(g.id));
    else if (g.k === "lead") L = L.filter(m => roleOf(m, ch));
    const ld = G.ld[ch] || {}, rk = m => { const o = roleOf(m, ch); return o ? (o.k === "lead" ? 3 : o.k === "min" ? 2 : 1 - Math.max(0, (G.cm[ch] || []).findIndex(c => c.chair == m.id)) / 100) : 0; };
    const cmp = PSORT === "trust" ? (a, b) => (b.rel || 0) - (a.rel || 0)
      : PSORT === "cool" ? (a, b) => (a.rel || 0) - (b.rel || 0)
      : PSORT === "recent" ? (a, b) => lastQ(b) - lastQ(a) || Math.abs(b.rel || 0) - Math.abs(a.rel || 0)
      : PSORT === "seniority" ? (a, b) => (b.yrs || 0) - (a.yrs || 0)
      : PSORT === "name" ? (a, b) => a.nm.localeCompare(b.nm)
      : (a, b) => rk(b) - rk(a) || Math.abs(b.rel || 0) - Math.abs(a.rel || 0) || (b.yrs || 0) - (a.yrs || 0) || a.id - b.id;
    return { r, ch, all: r.chamber, L: L.slice().sort(cmp), ld };
  }
  const filtersOn = () => (PQ || "").trim() || PPF !== "all" || PRF !== "all" || S.hist !== "all" || S.grp.k !== "all";
  /* A long chamber (435 names) shows its first 60 rows and one button for the rest; a search, a filter or a
     sort looks through everyone, and the open person's row is always among the rows on the page. */
  const CAP = 60, capKey = d => JSON.stringify([d.ch, PQ, PPF, PRF, S.hist, S.grp]);
  const capN = (d, sel) => { const n = d.L.length; if (n <= CAP + 15 || S.all === capKey(d)) return n; const i = sel == null ? -1 : d.L.findIndex(m => m.id === sel); return Math.max(CAP, i + 1); };
  function sigOf(d, sel) {
    // Use the selected person, not the transient drawer location: update() moves the drawer out of #app,
    // so a location flag made the next tick see a new signature and rebuild the roster a second time.
    return JSON.stringify([d.ch, PQ, PPF, PRF, PSORT, S.hist, S.grp, S.all === capKey(d), sel, G.q == null ? "" : G.q, d.L.map(m => m.id + ":" + (m.rel || 0) + ":" + history(m) + (m.mt || (m.chk ? "k" : ""))).join(","), sel != null ? 1 : 0]);
  }
  // where the player and this member stand closest, or, when nothing is shared, where they stand furthest apart (positions both hold in public; reads only)
  const near = []; // the subjects of the last three rows
  const brief = t => String(t).replace("energy and the environment", "energy"); // the list has a narrow column; the file says it in full
  function ground(m) {
    if (typeof chShared !== "function") return "";
    const c = typeof PCSAY !== "undefined" && PCSAY[m.id]; if (c) { if (!c[0]) near.push(c[1]), near.splice(0, near.length - 3); return `<i class="g-${c[0] ? "n" : "y"}"></i>${c[0] ? "Differ" : "Agree"} on ${safe(brief(c[1]))}`; } // the card above names this subject: say the same here
    try { const a = /agree on (.+?)\. /.exec(chShared(m, 0, new Set(near))); const stale = a && near.includes(a[1]); if (a && !stale) { near.push(a[1]); near.splice(0, near.length - 3); return `<i class="g-y"></i>Agree on ${safe(brief(a[1]))}`; } const b = /furthest apart on (.+?)\. /.exec(chShared(m, 1)); /* where the only shared cause was just named three times, the quarrel says more */ if (!b && a) return `<i class="g-y"></i>Agree on ${safe(brief(a[1]))}`; return b ? `<i class="g-n"></i>Differ on ${safe(brief(b[1]))}` : ""; } catch (e) { return ""; }
  }
  function rowHtml(m, ch, sel, i) {
    const ro = roleOf(m, ch), st = seatsOf(m, ch), p = party(m); if (!i) near.length = 0;
    const line = lvCardH(m, { row: 1 }), short = String(line).replace(/<[^>]+>/g, "").trim(), inCell = short && short.length <= 30;
    return `<li><button type="button" class="r80-row${sel === m.id ? " on" : ""}${ro ? " r80-lead-" + ro.k : ""}" data-r80-row="${m.id}" data-person="${m.id}" data-party="${p}" data-trust="${m.rv ? "rival" : personTrust(m)}" aria-pressed="${sel === m.id}" tabindex="${i === 0 ? 0 : -1}" onclick="S80open(${Number(m.id)})">` +
      `${face(m, 40)}<span class="r80-who"><b>${safe(m.nm)}</b><small>${m.st && /^US/.test(ch) ? `<span class="r80-stc"><abbr aria-label="${safe(typeof sn === "function" ? sn(m.st) : m.st)}">${safe(m.st)}</abbr> · </span>` : ""}${safe(jobRow(m) || "Public life")}${PSORT === "seniority" || !servedYrs(m) ? " · " + servedSay(m) : ""}</small></span>` +
      `<span class="r80-party" data-party="${p}"><i>${p}</i>${partyWord(p)}</span>` +
      `<span class="r80-role">${ro ? `<em class="r80-badge r80-b-${ro.k}" title="${safe(ro.t)}">${safe(shortRole(ro.t))}</em>` : `<span class="r80-dim" title="${safe(st.join(", ") || "No committee seat")}">${CATS[m.cat] ? "Works on " + safe(CATS[m.cat]) : "Member"}</span>`}</span>` +
      `<span class="r80-fac" title="${safe(st.join(", "))}"><i class="r80-dot" style="--h:${(Number(facKey(m).replace(/\D/g, "")) * 47 + 20) % 360}"></i>${safe(facName(m)).replace(/ (Democrats|Republicans)$/, (x, w) => `<span class="fw"> ${w}</span><span class="fwl"> ${w[0]}</span>`)}</span>` +
      `${relCell(m)}<span class="r80-gnd">${inCell ? `<i class="g-y g-mem"></i>${safe(short.replace(/\.$/, ""))}` : ground(m)}</span>${inCell ? "" : line}</button></li>`;
  }
  const cnt = list => { const c = { D: 0, R: 0, I: 0 }; list.forEach(m => c[party(m)]++); return c; };
  function splitBar(c) { const n = (c.D + c.R + c.I) || 1; return `<span class="r80-split" role="img" aria-label="Democratic ${c.D}, Republican ${c.R}, Independent ${c.I}"><i class="d" style="width:${c.D / n * 100}%"></i><i class="i" style="width:${c.I / n * 100}%"></i><i class="r" style="width:${c.R / n * 100}%"></i></span>`; }
  function railHtml(d) {
    const { ch, all, ld } = d, cats = G.cm[ch] || [], g = S.grp;
    const person = (id, role) => { const m = who(id); if (!m || m.P) return ""; return `<button type="button" class="r80-bench" data-r80-lead="${m.id}" onclick="S80open(${m.id})">${face(m, 46)}<span><small>${safe(role)}</small><b>${safe(m.nm)}</b><small>${partyWord(party(m))} · ${safe(facName(m))}</small></span></button>`; };
    const maj = cnt(all);
    let h = `<section class="r80-sec" aria-label="Leadership"><h3 class="r80-h">Leadership</h3><div class="r80-chamber">${splitBar(maj)}<small>${maj.D} D · ${maj.R} R${maj.I ? " · " + maj.I + " I" : ""} · ${all.length} seats</small></div>` +
      // the two leaders and the chairs are pictured in the band above the list; the rail repeats them only when the band has no pictures
      (document.querySelector("header.scene .people-strip") ? "" : person(ld.lead, LEADN[ch] || "Leader") + person(ld.min, "Minority leader")) +
      `<button type="button" class="r80-grp${g.k === "lead" ? " on" : ""}" data-r80-grp="lead" aria-pressed="${g.k === "lead"}"><span>All leaders and chairs</span><b>${all.filter(m => roleOf(m, ch)).length}</b></button></section>`;
    // every committee the same size: the number is said once
    const even = cats.length > 1 && cats.every(c => (c.mem || []).length === (cats[0].mem || []).length);
    h += `<section class="r80-sec" aria-label="Committees"><h3 class="r80-h">Committees <small>${cats.length}</small></h3>` + (cats.length ? cats.map(c => {
      const ch0 = who(c.chair), on = g.k === "cm" && String(g.id) === String(c.id), mine = (c.mem || []).includes(0);
      return `<button type="button" class="r80-grp${on ? " on" : ""}" data-r80-grp="cm" data-gid="${safe(c.id)}" aria-pressed="${on}"><span>${safe(c.nm)}${mine ? ' <em class="r80-you">your seat</em>' : ""}<small>${ch0 ? "Chair " + safe(ch0.nm) : "No chair"}</small></span>${even ? "" : `<b>${(c.mem || []).length}</b>`}</button>`;
    }).join("") : `<p class="r80-note">This chamber has no standing committees.</p>`) + `</section>`;
    const facs = new Map(); all.forEach(m => { const k = facKey(m); const e = facs.get(k) || { k, n: facName(m), c: 0 }; e.c++; facs.set(k, e); });
    h += `<section class="r80-sec" aria-label="Wings and factions"><h3 class="r80-h">Wings <small>${facs.size}</small></h3>` + [...facs.values()].sort((a, b) => b.c - a.c).map(f => { const on = g.k === "fac" && g.id === f.k; return `<button type="button" class="r80-grp${on ? " on" : ""}" data-r80-grp="fac" data-gid="${safe(f.k)}" aria-pressed="${on}"><span>${safe(f.n)}</span><b>${f.c}</b></button>`; }).join("") + `</section>`;
    const caus = G.cau || [];
    if (caus.length) h += `<section class="r80-sec" aria-label="Caucuses"><h3 class="r80-h">Caucuses <small>${caus.length}</small></h3>` + (caus.length ? caus.map(c => { const on = g.k === "cau" && String(g.id) === String(c.id); return `<button type="button" class="r80-grp${on ? " on" : ""}" data-r80-grp="cau" data-gid="${safe(c.id)}" aria-pressed="${on}"><span>${safe(c.nm)}${c.bip ? "<small>Bipartisan</small>" : ""}</span><b>${(c.mem || []).length}</b></button>`; }).join("") : `<p class="r80-note">No caucuses have formed yet. They appear as members share concerns.</p>`) + `</section>`;
    return h;
  }
  // Honest empty states, each says why the list is empty and what to do.
  function emptyHtml(d) {
    if (!d.all.length) return `<div class="r80-empty" data-r80-empty="chamber"><b>Nobody to show here</b><p>This chamber has no sitting members in the current game state.</p></div>`;
    const why = [];
    if ((PQ || "").trim()) why.push(`search “${safe(PQ.trim())}”`);
    if (PPF !== "all") why.push("party " + partyWord(PPF));
    if (PRF !== "all") why.push("relationship " + PRF);
    if (S.hist !== "all") why.push({ rec: "dealings on record", none: "no dealings yet", rival: "rivals" }[S.hist]);
    if (S.grp.k !== "all") why.push("a committee, wing or caucus");
    if (S.hist === "rival" && !why.slice(1).length) return `<div class="r80-empty" data-r80-empty="rival"><b>You have no rivals</b><p>A colleague becomes a rival only after they work against your bills. Nobody has.</p><button type="button" class="s" data-r80-clear>Show everyone</button></div>`;
    if (S.hist === "rec" && !why.slice(1).length) return `<div class="r80-empty" data-r80-empty="norecord"><b>Nobody has a record with you yet</b><p>Relationships start blank. A bill, a promise or a favor puts a colleague on the record.</p><button type="button" class="s" data-r80-clear>Show everyone</button></div>`;
    return `<div class="r80-empty" data-r80-empty="filters"><b>Nobody matches</b><p>Filters in force: ${why.join(", ") || "none"}. Out of ${d.all.length} members.</p><button type="button" class="s" data-r80-clear>Clear filters</button></div>`;
  }
  function attachGlance(slot, dr, m, ch) {
    const gl = slot.querySelector(".r80-glance");
    if (gl) gl.remove();
    // Keep committee assignments available when the selected profile tab changes.
    if (dr.querySelector('[data-slot="personality"]')) dr.insertAdjacentHTML("beforebegin", glanceHtml(m, ch, true));
    else {
      const idn = dr.querySelector(".profile-identity");
      if (idn) idn.insertAdjacentHTML("afterend", glanceHtml(m, ch, false));
      else dr.insertAdjacentHTML("afterbegin", glanceHtml(m, ch, false));
    }
  }
  function glanceHtml(m, ch, slim) {
    const ro = roleOf(m, ch), st = seatsOf(m, ch), mem = (m.mem || []).filter(real).slice(-1)[0];
    // The new dossier already shows age, standing, wing, relationship and dealings; only the committees are not in it, so it keeps that one row.
    if (slim) return st.length ? `<details class="r80-glance r80-slim" data-r80-glance="${m.id}"><summary>Committees (${st.length})</summary><div class="r80-assignments">${st.map(s => `<em class="r80-pill">${safe(s)}</em>`).join("")}</div></details>` : `<div class="r80-glance r80-slim" data-r80-glance="${m.id}">Committees · No current assignments</div>`;
    return `<div class="r80-glance" data-r80-glance="${m.id}"><div class="r80-g-row"><span class="r80-g-k">Age</span><span>${ageOf(m)} · Born ${careerYear()-ageOf(m)}${m.rising&&ageOf(m)<35?" · Rising star":""}</span></div><div class="r80-g-row"><span class="r80-g-k">Standing</span><span>${ro ? `<em class="r80-badge r80-b-${ro.k}">${safe(ro.t)}</em>` : "Rank-and-file member"} · ${servedSay(m)}</span></div>` +
      `<div class="r80-g-row"><span class="r80-g-k">Wing</span><span>${safe(facName(m))}</span></div>` +
      `<div class="r80-g-row"><span class="r80-g-k">Committees</span><span>${st.length ? st.map(s => `<em class="r80-pill">${safe(s)}</em>`).join("") : '<span class="r80-dim">None</span>'}</span></div>` +
      `<div class="r80-g-row"><span class="r80-g-k">Toward you</span>${relCell(m)}</div>` +
      `<div class="r80-g-row"><span class="r80-g-k">${mem ? "Last dealing" : "Record"}</span><span>${mem ? `${safe(mem.t)} <small>· ${safe(qlab(mem.q))}</small>` : '<span class="r80-dim">Nothing on record. Trust stays neutral until a bill, promise or favor.</span>'}</span></div></div>`;
  }
  function emptyDossier(d) {
    const top = d.L.filter(m => roleOf(m, d.ch)).slice(0, 3);
    return `<div class="r80-nodoss"><b>Choose a person</b><p>Pick a name to open their dossier here. Roles, committees and the dealings on record appear above the full file.</p>${top.length ? `<small class="r80-kick">Start with</small>` + top.map(m => `<button type="button" class="r80-quick" onclick="S80open(${m.id})">${safe(roleOf(m, d.ch).t)} <b>${safe(m.nm)}</b></button>`).join("") : ""}</div>`;
  }
  const extDrawer = () => [...document.querySelectorAll("#app > .drawer")].find(d => d.querySelector(".profile-identity")) || null;
  function release() { for (const e of document.querySelectorAll("#bar, #app > .shell, #app > .skip-link")) if (e && e.inert && !document.querySelector("#app > .drawer")) e.inert = false; }
  function mount(dir) {
    const ws = el("div", "r80-ws");
    const bar = el("div", "r80-bar");
    const tabs = dir.querySelector(".people-tabs"), filt = dir.querySelector(".people-filters");
    const nx = el("div", "r80-next"); nx.dataset.r80Dyn = "next"; // the two first steps share the row of the chamber tabs, so the list starts higher
    const fb = el("button", "s r80-flt"); fb.textContent = "Filters"; fb.type = "button"; fb.addEventListener("click", () => { S.flt = !S.flt; fltOn(ws); }); // on a short window the second row opens on request, so the list starts higher
    const hd = document.querySelector("#main-content header.scene"); // the first steps stand in the page title, where every window has room for both
    for (const o of document.querySelectorAll(".r80-next")) o.remove();
    if (hd) {
      // Place the visible first steps before the alternate directory's
      // leadership strip in reading order. The grid sets the visual position.
      const band=hd.querySelector(":scope > .people-band");
      hd.insertBefore(nx,band);
    }
    if (tabs) { bar.append(tabs); if (!hd) tabs.append(nx); tabs.append(fb); } else if (!hd) bar.append(nx); if (filt) bar.append(filt);
    const ex = el("div", "r80-extra");
    ex.innerHTML = `<div class="r80-seg" role="group" aria-label="Dealings with you"><span class="r80-seg-l">Your history</span>` + [["all", "All"], ["rec", "On record"], ["none", "None yet"], ["rival", "Rivals"]].map(([v, t]) => `<button type="button" data-r80-hist="${v}" aria-pressed="false">${t}</button>`).join("") + `</div><div class="r80-dist" data-r80-dyn="dist"></div>`;
    bar.append(ex);
    const sel = bar.querySelector("#people-sort");
    if (sel && !sel.querySelector('option[value="cool"]')) { for (const [v, t] of [["cool", "Coolest first"], ["recent", "Most recent dealing"]]) { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.append(o); } }
    const grid = el("div", "r80-grid");
    grid.innerHTML = `<aside class="r80-rail" aria-label="Leadership, committees and wings" data-r80-dyn="rail"></aside><section class="r80-main" aria-label="Colleagues"><div class="r80-head"><p class="r80-status" id="r80-status" role="status"></p><div class="r80-cols" role="group" aria-label="Sort the roster"></div></div><ul class="r80-list" role="list" data-r80-dyn="rows" aria-label="Roster"></ul></section><aside class="r80-doss" aria-label="Pinned dossier"><div class="r80-dossbody" data-r80-dyn="doss"></div></aside>`;
    const layout = dir.querySelector(".people-layout"), side = layout && layout.children[1];
    const start = el("section", "r80-start"), co = dir.querySelector(".people-coalition"), coH = dir.querySelector(".pc-h"); start.setAttribute("aria-label", "People to start with"); if (co) start.append(...[dir.querySelector(".bst-people"), coH, co].filter(Boolean));
    const ledger = el("section", "r80-ledger"); ledger.setAttribute("aria-label", "Relationship ledger"); if (side) ledger.append(side);
    ws.append(...(co ? [start] : []), bar, grid, ledger); dir.append(ws); dir.dataset.r80Mounted = "1"; ws.dataset.r80Fresh = "1";
    /* The production Clear filters button sits in the bar and calls render() inline, which rebuilds the whole
       screen, the hidden legacy card grid and all 435 rows. Clear the same filters in place and refill the
       roster over the next frames, as a sort or filter change already does. Runs in capture so the inline
       onclick does not fire; focus stays on the button. */
    ws.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest(".people-filters button.s");
      if (!b || !/^\s*Clear filters\s*$/.test(b.textContent || "")) return;
      e.preventDefault(); e.stopPropagation(); clearDesk(ws); tick(true);
    }, true);
    /* Closing the pinned dossier with its close button stays on the desk: remove the drawer in place so
       the roster keeps its scroll position, rows and focus instead of rebuilding all 435 rows. */
    ws.addEventListener("click", e => {
      const x = e.target.closest && e.target.closest(".r80-doss .drawer .x");
      if (!x) return;
      e.preventDefault(); e.stopPropagation();
      closeDesk(ws);
    }, true);
    ws.addEventListener("keydown", e => {
      const slot = ws.querySelector('[data-r80-dyn="doss"]');
      if (e.key !== "Escape" || !slot || slot.dataset.mode !== "drawer") return;
      e.preventDefault(); e.stopPropagation();
      closeDesk(ws);
    }, true);
    /* Profile links inside the pinned dossier (View ally, View feud) change the dossier in place
       instead of rebuilding the screen. */
    ws.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest(".r80-doss .drawer [onclick]");
      if (!b) return;
      const mm = /^\s*openPro\((\d+)\)\s*;?\s*$/.exec(b.getAttribute("onclick") || "");
      if (!mm) return;
      e.preventDefault(); e.stopPropagation();
      openDesk(ws, Number(mm[1]));
    }, true);
    /* Chamber tabs switch the roster in place: focus stays on the tab button, the choice applies
       without rebuilding the whole screen, and the roster returns to the top. */
    ws.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest(".people-tabs button");
      if (!b) return;
      const c = (typeof CHALL !== "undefined" ? CHALL : []).find(x => CHN[x] === (b.textContent || "").trim());
      if (!c) return;
      e.preventDefault(); e.stopPropagation();
      if (PCH === c) return;
      PCH = c;
      tick(true);
      const am = typeof appMain === "function" ? appMain() : document.querySelector(".shell > .main");
      if (am) am.scrollTop = 0;
    }, true);
    ws.addEventListener("click", e => {
      const g = e.target.closest && e.target.closest("[data-r80-grp]");
      if (g) { const k = g.dataset.r80Grp, id = g.dataset.gid == null ? null : g.dataset.gid; S.grp = (S.grp.k === k && String(S.grp.id) === String(id)) || (k === "lead" && S.grp.k === "lead") ? { k: "all", id: null } : { k, id }; return tick(true); }
      const h = e.target.closest && e.target.closest("[data-r80-hist]"); if (h) { S.hist = h.dataset.r80Hist; return tick(true); }
      if (e.target.closest && e.target.closest("[data-r80-clear]")) { clearDesk(ws); const f = results().L[0]; S.refocus = f ? f.id : null; tick(true); return; }
      if (e.target.closest && e.target.closest("[data-r80-all]")) { const d = results(), nxt = d.L[capN(d, null)]; S.all = capKey(d); S.refocus = nxt ? nxt.id : null; return tick(true); }
      const c = e.target.closest && e.target.closest("[data-r80-col]");
      if (c) { PSORT = c.dataset.r80Col; const s = ws.querySelector("#people-sort"); if (s) s.value = PSORT; return tick(true); }
    });
    ws.addEventListener("keydown", e => {
      const row = e.target.closest && e.target.closest(".r80-row"); if (!row) return;
      const rows = [...ws.querySelectorAll(".r80-row")], i = rows.indexOf(row); let n = -1;
      if (e.key === "ArrowDown") n = Math.min(rows.length - 1, i + 1); else if (e.key === "ArrowUp") n = Math.max(0, i - 1); else if (e.key === "Home") n = 0; else if (e.key === "End") n = rows.length - 1;
      if (n < 0) return; e.preventDefault(); rows.forEach(r => r.tabIndex = -1); rows[n].tabIndex = 0; rows[n].focus();
    });
    return ws;
  }
  const COLS = [["name", "Name"], ["", "Party"], ["role", "Role"], ["", "Wing"], ["trust", "Relationship"], ["", "You and them"]];
  /* Interactive rebuilds (filter, sort, clear, search result) on a long roster show the first rows
     at once and append the rest over the next frames, so the click paints before the whole list is
     built. A fresh mount still renders in one pass (the off-screen skip in ch80.css handles it). */
  const FIRST_ROWS = 40, NEXT_ROWS = 200;
  let fillSeq = 0, fillRaf = 0, fillTimer = 0;
  function stopFill() { fillSeq++; if (fillRaf) cancelAnimationFrame(fillRaf); fillRaf = 0; clearTimeout(fillTimer); fillTimer = 0; }
  // the row stays open while something in it is chosen
  function fltOn(ws) { const bar = ws.querySelector(".r80-bar"), b = bar && bar.querySelector(".r80-flt"); if (!b) return; const on = S.flt || PPF !== "all" || PRF !== "all" || PSORT !== "role" || S.hist !== "all"; bar.classList.toggle("flt-on", on); b.setAttribute("aria-expanded", String(on)); }
  function update(dir, ws) {
    fltOn(ws);
    const d = results(), sel = typeof PRO !== "undefined" && PRO != null && who(PRO) && !who(PRO).P ? PRO : null;
    // Use the selected person, not the transient drawer location: update() moves the drawer out of #app,
    // so a location flag made the next tick see a new signature and rebuild the roster a second time.
    const sig = sigOf(d, sel);
    if (ws.dataset.r80Sig === sig) return; ws.dataset.r80Sig = sig;
    if (S.grp.k === "cm" && !(G.cm[d.ch] || []).some(c => String(c.id) === String(S.grp.id))) S.grp = { k: "all", id: null };
    const fresh = ws.dataset.r80Fresh === "1"; if (fresh) delete ws.dataset.r80Fresh;
    const ae = document.activeElement, keep = ae && ae.closest && ae.closest(".r80-ws") ? (ae.dataset.r80Row ? ["row", ae.dataset.r80Row] : ae.dataset.r80Col ? ["col", ae.dataset.r80Col] : ae.dataset.r80Grp ? ["grp", ae.dataset.r80Grp, ae.dataset.gid] : ae.dataset.r80Hist ? ["hist", ae.dataset.r80Hist] : null) : null;
    // Only rewrite a region when its markup actually changed: on a long roster every DOM write
    // costs a style/layout pass, so a filter or sort must not rebuild the rail or dossier needlessly.
    const cache = ws._r80Cache || (ws._r80Cache = {});
    const set = (k, v) => { const n = ws.querySelector(`[data-r80-dyn="${k}"]`) || (k === "next" ? document.querySelector('[data-r80-dyn="next"]') : null); if (n && cache[k] !== v) { n.innerHTML = v; cache[k] = v; } return n; };
    // the band above the list belongs to the chamber that is open, also after a tab switch that keeps the page
    const band = document.querySelector("header.scene > .people-band"); if (band && band.dataset.band !== d.ch && typeof peopleBandH === "function") { const h = peopleBandH(d.ch); if (h) band.outerHTML = h; }
    set("rail", railHtml(d));
    // what to do here: open a file, and the two first people worth it
    const mine = chOf(G.me) === d.ch, met = d.all.filter(m => history(m) > 0 || m.rv).length >= 4 || PSORT === "trust" || S.hist === "rec", lead = who(d.ld.lead), cands = mine && !(G.me.al && G.me.al.mt) && typeof mtCands === "function" && G.n.q - (((G.me.al || {}).mq) == null ? -9 : G.me.al.mq) >= 4 ? mtCands() : [];
    ws.dataset.norel = String(!met);
    const why = G.off === 1 || G.off === 2 ? "The chairs decide if your requests are heard." : G.me.cit && !G.me.held ? "Allies in your own party make you a stronger candidate." : "Open a row to read a file or ask to meet.";
    // a private citizen begins with their own side: that party's leader, whichever chair they hold
    const first = G.me.cit && !G.me.held ? [lead, who(d.ld.min)].find(m => m && !m.P && m.p === G.me.p) || lead : lead;
    set("next", `<span>${why}</span>` + (first && !first.P && !history(first) ? `<button type="button" class="s" onclick="S80open(${first.id})">${first === lead ? "Start with the " + safe(String(LEADN[d.ch] || "leader").replace(/^Majority Leader$/, "majority leader")) : "Your party’s leader"}</button>` : "") + (G.off === 1 || G.off === 2 ? `<button type="button" class="s" onclick="tab='Executive';render()">See your cabinet</button>` : "") + (G.me.cit && !G.me.held && typeof bringIn === "function" ? `<button type="button" class="s" onclick="bringIn(document.querySelector('.r80-ledger'))">Groups to win over</button>` : "") + (cands.length ? `<button type="button" class="s" onclick="document.getElementById('wr-card').scrollIntoView({block:'center'})">Find a mentor</button>` : ""));
    const c = cnt(d.L);
    set("dist", `<small>Showing</small>${splitBar(c)}<small>${c.D} D · ${c.R} R${c.I ? " · " + c.I + " I" : ""}</small>`);
    ws.querySelectorAll("[data-r80-hist]").forEach(b => { const v = String(b.dataset.r80Hist === S.hist); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); });
    ws.querySelectorAll(".people-tabs button").forEach(b => {
      const on = (typeof CHALL !== "undefined" ? CHALL : []).find(x => CHN[x] === (b.textContent || "").trim()) === d.ch;
      if (b.classList.contains("on") !== on) b.classList.toggle("on", on);
    });
    const st = ws.querySelector("#r80-status"), stTxt = `${d.L.length} of ${d.all.length} ${chOf(G.me) === d.ch ? "colleagues" : "members"}${filtersOn() ? " match" : ""} · ${(CHN[d.ch] || "")}`;
    if (st.textContent !== stTxt) st.textContent = stTxt;
    const cols = ws.querySelector(".r80-cols");
    if (!cols.children.length) cols.innerHTML = COLS.map(([k, t]) => k ? `<button type="button" data-r80-col="${k}" class="${PSORT === k ? "on" : ""}" aria-pressed="${PSORT === k}">${t}<i class="r80-dir" aria-hidden="true"></i></button>` : `<span>${t}</span>`).join("");
    else COLS.forEach(([k], idx) => { if (!k) return; const b = cols.children[idx]; const on = PSORT === k; if (b.className !== (on ? "on" : "")) b.className = on ? "on" : ""; if (b.getAttribute("aria-pressed") !== String(on)) b.setAttribute("aria-pressed", String(on)); });
    const rows = ws.querySelector('[data-r80-dyn="rows"]');
    const focusRow = b => { ws.querySelectorAll(".r80-row").forEach(r => r.tabIndex = -1); b.tabIndex = 0; b.focus({ preventScroll: true }); };
    // Fast mode turns off the #645 off-screen skip only while a long list is being refilled; when
    // the fill ends, restore the skip so off-screen rows stay cheap for later scrolling.
    const setFast = on => { if (on) { if (rows.dataset.r80Fast !== "1") rows.dataset.r80Fast = "1"; } else if (rows.dataset.r80Fast) delete rows.dataset.r80Fast; };
    stopFill(); const tok = fillSeq;
    let pendingFocus = null;
    const shown = d.L.slice(0, capN(d, sel)), rest = d.L.length - shown.length;
    const moreH = rest ? `<li class="r80-more"><button type="button" data-r80-all>Show the other ${rest}</button><small>Or search by name above.</small></li>` : "";
    if (!d.L.length) { setFast(false); rows.innerHTML = `<li>${emptyHtml(d)}</li>`; }
    else if (fresh) { setFast(false); rows.innerHTML = shown.map((m, i) => rowHtml(m, d.ch, sel, i)).join("") + moreH; }
    else {
      const L = shown, make = (from, to) => { let h = ""; for (let i = from; i < to; i++) h += rowHtml(L[i], d.ch, sel, i); return h; };
      if (L.length <= FIRST_ROWS) { setFast(false); rows.innerHTML = make(0, L.length) + moreH; }
      else {
        setFast(true);
        rows.innerHTML = make(0, FIRST_ROWS);
        let next = FIRST_ROWS;
        // Append the rest after the first painted frame so the first rows show at once.
        const later = () => { fillRaf = 0; fillTimer = setTimeout(more, 0); };
        const more = () => {
          fillTimer = 0; if (tok !== fillSeq || !rows.isConnected) return;
          const end = Math.min(L.length, next + NEXT_ROWS);
          rows.insertAdjacentHTML("beforeend", make(next, end));
          next = end;
          if (pendingFocus) { const f = rows.querySelector(pendingFocus); if (f) { focusRow(f); pendingFocus = null; } }
          if (next < L.length) fillRaf = requestAnimationFrame(later);
          else { setFast(false); if (moreH) rows.insertAdjacentHTML("beforeend", moreH); }
        };
        fillRaf = requestAnimationFrame(later);
      }
    }
    /* The dossier slot keeps the empty hint (hidden while a dossier is open) next to the drawer.
       Closing toggles the hidden attribute and parks the drawer instead of removing nodes, so the
       close stays off the childList observers and the roster is never rebuilt. */
    const slot = ws.querySelector('[data-r80-dyn="doss"]'), ext = extDrawer(), sm = sel != null ? who(sel) : null;
    const eh = emptyDossier(d);
    let hint = slot.querySelector(".r80-nodoss");
    if (!hint) { slot.insertAdjacentHTML("afterbegin", eh); cache.doss = eh; hint = slot.querySelector(".r80-nodoss"); }
    else if (cache.doss !== eh) { hint.outerHTML = eh; cache.doss = eh; hint = slot.querySelector(".r80-nodoss"); }
    let dr = slot.querySelector(".drawer"), bring = null;
    if (sm && (ext || dr)) {
      if (ext || !(dr && slot.dataset.r80Sel === String(sm.id))) {
        const parked = slot.querySelector(".r80-drawer-parked"); if (parked) parked.remove();
        if (dr) { dr.remove(); dr = null; }
        if (ext) { slot.append(ext); dr = slot.querySelector(".drawer"); }
        if (dr) {
          dr.hidden = false; dr.setAttribute("role", "region"); dr.removeAttribute("aria-modal"); dr.setAttribute("aria-label", "Pinned dossier: " + sm.nm);
          attachGlance(slot, dr, sm, d.ch);
        }
      }
      if (dr) {
        dr.hidden = false;
        if (hint) hint.hidden = true;
        slot.dataset.mode = "drawer"; slot.dataset.r80Sel = String(sm.id); release();
        // A press that redrew the page (a card, a leader) lands here: once the page has settled, bring the file into view.
        if (S.seen !== sm.id) { const id3 = sm.id, /* the page is short while it is redrawn, so the place is the one at the press */ from = pressedAt && Date.now() - pressedAt.t < 10000 ? pressedAt.y : S.scrollY != null ? S.scrollY : placeNow(); bring = () => { const w = document.querySelector("main.view[data-screen='People'] .r80-ws"), sl = w && w.querySelector('[data-r80-dyn="doss"]'); if (sl && sl.dataset.r80Sel === String(id3) && sl.querySelector(".drawer")) showFile(w, sl, from); }; /* at once, below, and again a frame later when the page has its height: on a slow computer that frame took a second and more, with the file out of sight */ requestAnimationFrame(bring); }
        S.seen = sm.id;
      } else {
        if (hint) hint.hidden = false;
        slot.dataset.mode = "empty"; delete slot.dataset.r80Sel;
      }
    } else {
      const gl=slot.querySelector(":scope > .r80-glance");
      if(gl)gl.remove();
      if (dr) { dr.classList.remove("drawer"); dr.classList.add("r80-drawer-parked"); dr.hidden = true; }
      if (hint) hint.hidden = false;
      slot.dataset.mode = "empty"; delete slot.dataset.r80Sel; S.seen = null; S.back = null;
    }
    // Put the roster back where the player opened the dossier once the rows exist; restoring the
    // scroll before the fresh mount clamps it to the short empty view.
    if (S.scrollY != null) {
      const am = typeof appMain === "function" ? appMain() : document.querySelector(".shell > .main");
      if (am) am.scrollTop = S.scrollY;
      S.scrollY = null;
    }
    if (S.refocus != null) {
      const q = `[data-r80-row="${S.refocus}"]`, b = ws.querySelector(q);
      if (b) focusRow(b); else if (fillRaf) pendingFocus = q;
      S.refocus = null;
    } else if (keep) {
      const q = keep[0] === "col" ? `[data-r80-col="${keep[1]}"]` : keep[0] === "row" ? `[data-r80-row="${keep[1]}"]` : keep[0] === "grp" ? `[data-r80-grp="${keep[1]}"]${keep[2] != null ? `[data-gid="${keep[2]}"]` : ""}` : `[data-r80-hist="${keep[1]}"]`;
      const b = ws.querySelector(q);
      if (b && b.dataset.r80Row) focusRow(b); else if (b) b.focus({ preventScroll: true }); else if (keep[0] === "row" && fillRaf) pendingFocus = q;
    }
    if (bring) bring();
  }
  function clearDesk(ws) {
    PPF = "all"; PRF = "all"; PSORT = "role"; PQ = ""; S.hist = "all"; S.grp = { k: "all", id: null };
    for (const [sel, v] of [["#people-search", ""], ["#people-party", "all"], ["#people-trust", "all"], ["#people-sort", "role"]]) { const c = ws.querySelector(sel); if (c && c.value !== v) c.value = v; }
  }
  const pageBox = () => typeof appMain === "function" ? appMain() : document.querySelector(".shell > .main");
  const placeNow = () => { const am = pageBox(); return am ? am.scrollTop : 0; };
  // What the player pressed last, so that closing a file can give the keyboard back to a card or a leader as well as to a row.
  let pressed = "", pressedAt = null;
  document.addEventListener("click", e => { const b = e.target && e.target.closest && e.target.closest("main.view[data-screen='People'] button"); if (b && !b.closest(".drawer")) { pressed = b.getAttribute("onclick") || ""; pressedAt = { y: placeNow(), t: Date.now(), row: b.dataset.r80Row || "", top: b.getBoundingClientRect().top }; } }, true);
  /* Every way of opening a file (a row, a card, the coalition circle, a leader, "Read ...'s file") ends here: the file must start in view.
     Beside the list it sticks under the top bar (ui4.css), so the page moves only when the file starts too low to be read, or above the bar.
     The place the player came from is kept until the file is closed. */
  function showFile(ws, slot, from) {
    const am = pageBox(), side = slot.closest(".r80-doss") || slot, bar = document.querySelector(".top.dossier-ribbon");
    if (S.back == null) { S.back = from; S.op = pressed; S.from = pressedAt && Date.now() - pressedAt.t < 10000 /* a slow computer needs seconds to open a file */ ? pressedAt : null; pressedAt = null; }
    side.scrollTop = 0;
    const box = side.getBoundingClientRect(), top = (bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0) + 10;
    if (am && box.height && (box.top < top - 2 || box.top > top + (am.clientHeight < 780 ? 60 : am.clientHeight * .3))) am.scrollTop += box.top - top;
    S.at = am ? am.scrollTop : 0;
  }
  // Closing goes back to where the file was opened, unless the player has moved along the list beside it since then. Answers whether it moved.
  function goBack(ws) {
    const am = pageBox(), back = S.back, at = S.at, op = S.op; S.back = null; S.op = "";
    if (!am || back == null) return false;
    const list = ws.querySelector(".r80-main"), side = ws.querySelector(".r80-doss"), one = list && side && list.getBoundingClientRect().left < side.getBoundingClientRect().left + 20 && list.getBoundingClientRect().right > side.getBoundingClientRect().left + 20;
    if (!one && Math.abs(am.scrollTop - at) > 4) return false;
    // The page may have become shorter or longer meanwhile (far rows get their true height only when they are seen), so what was pressed
    // goes back to the height on the screen where it was pressed.
    const f = S.from, /* the name that was pressed is found first and only then measured: asking every row far down the list for its width made the browser lay out each one, two to four seconds in a small window */
      same = () => [...document.querySelectorAll("main.view[data-screen='People'] button")].filter(e => e.getAttribute("onclick") === op && !e.closest(".drawer") && e.offsetWidth);
    const it = () => f && (f.row ? ws.querySelector(`[data-r80-row="${f.row}"]`) : op && same().sort((x, y) => Math.abs(x.getBoundingClientRect().top - f.top) - Math.abs(y.getBoundingClientRect().top - f.top))[0]);
    const put = e => { if (e && e.isConnected) am.scrollTop += e.getBoundingClientRect().top - f.top; };
    am.scrollTop = back; const e0 = it(); put(e0);
    if (e0) {
      e0.focus({ preventScroll: true });
      // Rows above settle over the next moments; hold the place until then, or until the player moves.
      let own = 0; const mine = () => { own = 1; }, EV = ["wheel", "keydown", "pointerdown", "touchstart"]; EV.forEach(t => window.addEventListener(t, mine, { passive: true, once: true }));
      const again = () => { if (!own && PRO == null) put(e0); }; /* Held until nothing has moved for a third of a second, counted in time and in frames, so a slow computer gives the place back too; four seconds at most. */
      const t0 = Date.now(); let still = 0, last = t0;
      const hold = () => { const y = am.scrollTop, now = Date.now(), off = Math.abs(e0.getBoundingClientRect().top - f.top); again(); if (off > 1 && am.scrollTop !== y) { still = 0; last = now; } else still++; if (!own && PRO == null && e0.isConnected && now - t0 < 4000 && (still < 12 || now - last < 330)) requestAnimationFrame(hold); else EV.forEach(t => window.removeEventListener(t, mine)); }; requestAnimationFrame(hold);
    }
    return true;
  }
  /* Close the pinned dossier in place: clear PRO and remove the drawer without render(), so the
     roster keeps its scroll position, rows and focus. Sync the desk signature so the next tick
     is a no-op instead of rebuilding the list. */
  function closeDesk(ws) {
    const slot = ws.querySelector('[data-r80-dyn="doss"]'), dr = slot && slot.querySelector(".drawer"), hint = slot && slot.querySelector(".r80-nodoss");
    if (!dr || !hint) { if (typeof closeDw === "function") closeDw(); return; }
    const id = slot.dataset.r80Sel;
    // Focus the row before changing the DOM: focus() flushes pending layout, so do it while the
    // layout is clean; then the drawer and selection updates do not block the next paint.
    const b = id != null ? ws.querySelector(`[data-r80-row="${id}"]`) : null;
    if (b) {
      const tabbable = ws.querySelectorAll('.r80-row[tabindex="0"]');
      for (const r of tabbable) if (r !== b) r.tabIndex = -1;
      b.tabIndex = 0; b.focus({ preventScroll: true });
    }
    PRO = null;
    // Attribute-only changes: hide and park the drawer, show the hint, so no childList observer runs.
    dr.classList.remove("drawer"); dr.classList.add("r80-drawer-parked"); dr.hidden = true;
    const gl = slot.querySelector(":scope > .r80-glance");
    if (gl) gl.hidden = true;
    hint.hidden = false;
    delete slot.dataset.r80Sel; slot.dataset.mode = "empty"; S.seen = null;
    const d = results();
    ws.querySelectorAll(".r80-row.on").forEach(r => { r.classList.remove("on"); r.setAttribute("aria-pressed", "false"); });
    release();
    ws.dataset.r80Sig = sigOf(d, null);
    // Closing gives the player their place back.
    if (!goBack(ws) && b) { const r = b.getBoundingClientRect(), am = typeof appMain === "function" ? appMain() : null; if (am && (r.bottom < 60 || r.top > am.clientHeight - 60)) b.scrollIntoView({ block: "center" }); }
  }
  /* Open or change the pinned dossier in place: build the same drawer and glance, mark the row
     and focus it without rebuilding the screen or the roster. */
  function openDesk(ws, id) {
    const id2 = Number(id), m = who(id2);
    const slot = ws && ws.querySelector('[data-r80-dyn="doss"]'), hint = slot && slot.querySelector(".r80-nodoss");
    if (!m || !slot || !hint) { openPro(id); return; }
    const from = placeNow();
    if (slot.dataset.r80Sel === String(id2) && slot.querySelector(".drawer")) { showFile(ws, slot, from); return; }
    const d = results(), rb = ws.querySelector(`[data-r80-row="${id2}"]`);
    // Focus the row while layout is clean, before the drawer changes the DOM.
    if (rb) {
      ws.querySelectorAll(".r80-row").forEach(r => { if (r !== rb) r.tabIndex = -1; });
      rb.tabIndex = 0; rb.focus({ preventScroll: true });
    }
    ws.querySelectorAll(".r80-row.on").forEach(r => { if (r !== rb) { r.classList.remove("on"); r.setAttribute("aria-pressed", "false"); } });
    if (rb) { rb.classList.add("on"); rb.setAttribute("aria-pressed", "true"); }
    const tpl = document.createElement("template");
    tpl.innerHTML = `<div class="drawer" role="region" aria-label="Pinned dossier: ${safe(m.nm)}"><button type="button" class="x" aria-label="Close">×</button>${proH(m)}</div>`;
    const dr = tpl.content.firstElementChild;
    const old = slot.querySelector(".drawer, .r80-drawer-parked"); if (old) old.remove();
    PRO = id2; HLP = 0; MNU = 0; S.seen = id2;
    hint.hidden = true; slot.append(dr);
    attachGlance(slot, dr, m, d.ch);
    slot.dataset.mode = "drawer"; slot.dataset.r80Sel = String(id2);
    showFile(ws, slot, from);
    release();
    ws.dataset.r80Sig = sigOf(d, id2);
  }
  function tick(force) {
    const dir = document.querySelector("main.view[data-screen='People'] .people-directory"); if (!dir) return;
    if (!dir.querySelector(".r80-ws")) mount(dir);
    const ws = dir.querySelector(".r80-ws"); if (force) ws.dataset.r80Sig = ""; update(dir, ws);
  }
  /* On the People page every name opens the file beside the list at once, without drawing the whole page again: on a slow computer the redraw took
     half a second and more, and the file stood off the screen until it was done. Answers false where the page has to be drawn (another page, help or a menu open, nobody by that number). */
  window.S80quick = id => {
    const ws = typeof tab !== "undefined" && tab === "People" && !HLP && !MNU && document.querySelector("main.view[data-screen='People'] .r80-ws");
    if (!ws || !who(Number(id)) || who(Number(id)).P /* your own file opens over the page: the list beside it holds other people only */ || !ws.querySelector('[data-r80-dyn="doss"] .r80-nodoss')) return false;
    openDesk(ws, id); return true;
  };
  window.S80open = id => {
    const ws = document.querySelector("main.view[data-screen='People'] .r80-ws");
    if (ws && typeof tab !== "undefined" && tab === "People" && ws.querySelector('[data-r80-dyn="doss"] .r80-nodoss')) { openDesk(ws, id); return; }
    const am = typeof appMain === "function" ? appMain() : document.querySelector(".shell > .main");
    S.scrollY = am ? am.scrollTop : 0;
    S.refocus = id; openPro(id);
  };
  window.S80snap = () => { const d = results(); return { shown: d.L.length, all: d.all.length, grp: S.grp, hist: S.hist, sort: PSORT }; };
  /* When the desk is mounted, the production peopleRefresh() also rebuilds the
     hidden legacy card grid (#people-cards, one card and portrait per member).
     On the 435-member U.S. House roster that doubled the DOM work for every
     search or filter keystroke while the hidden grid is never displayed. Keep
     the visible roster in sync directly and skip the hidden rebuild. Search
     typing is coalesced for 110 ms so each key stays responsive on a long
     roster; filter and sort changes still update at once. */
  let searchTyping = false, searchTimer = 0;
  document.addEventListener("input", e => {
    if (e.target && e.target.id === "people-search") {
      searchTyping = true;
      setTimeout(() => { searchTyping = false; }, 0);
    }
  }, true);
  const legacyRefresh = window.peopleRefresh;
  if (typeof legacyRefresh === "function") {
    window.peopleRefresh = function () {
      if (typeof tab !== "undefined" && tab === "People" && document.querySelector("main.view[data-screen='People'] .r80-ws")) {
        const inp = searchTyping ? document.querySelector("#people-search") : null;
        if (inp && inp.value !== "") {
          clearTimeout(searchTimer);
          searchTimer = setTimeout(() => {
            searchTyping = false;
            if (typeof tab !== "undefined" && tab === "People" && document.querySelector("main.view[data-screen='People'] .r80-ws")) tick(true);
          }, 110);
        } else {
          clearTimeout(searchTimer); searchTyping = false; tick(false);
        }
        return;
      }
      return legacyRefresh.apply(this, arguments);
    };
  }
  new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; tick(false); }); }).observe(document.body, { childList: true, subtree: true });
})();
