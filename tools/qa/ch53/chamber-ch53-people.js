"use strict";
// CH53 comparison-only People redesign overlay. Default off. ?ch53=A|B|C; Alt+Shift+P cycles off -> A -> B -> C -> off.
// Reads game state; never writes G/NG, never calls rnd() or Math.random, never creates people, adds no assets.
// Three distinct compositions over the same real data and handlers:
//   A · Leadership desk: leadership hierarchy rail + compact portrait roster + pinned inline dossier.
//   B · Committee and caucus workspace: real committee/caucus clusters, member relationship list + relationship rail.
//   C · Political directory: dense searchable table + sticky detail workspace.
// Painted portraits: a read-only deterministic plan reserves each legacy face once per visible view (selected member first,
// then leadership, then display order). Only presentation changes: colleagues who share a face with another visible colleague
// show dignified initials instead; saved faces (G.pf / player app / legacy pface allocation) are never modified.
(() => {
  const V = ["off", "A", "B", "C"];
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const q = params.get("ch53");
  let cluster = { kind: "all", id: null };
  let raf = 0;
  const safe = s => typeof esc === "function" ? esc(s == null ? "" : s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const partyOf = m => m && m.aff === "I" ? "I" : (m && m.p === "D" ? "D" : (m && m.p === "R" ? "R" : "I"));
  const partyWord = m => partyOf(m) === "D" ? "Democrat" : partyOf(m) === "R" ? "Republican" : "Independent";
  const partyChip = m => `<span class="ch53-party p${partyOf(m)}" data-party="${partyOf(m)}">${partyWord(m)}</span>`;
  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
  function initialsOf(nm) {
    const w = String(nm || "").trim().split(/\s+/).filter(Boolean);
    if (!w.length) return "?";
    if (w.length === 1) return w[0].slice(0, 2).toUpperCase();
    return (w[0][0] + w[w.length - 1][0]).toUpperCase();
  }
  function roleOf(m, ch) {
    const ld = (G.ld && G.ld[ch]) || {}, cats = (G.cm && G.cm[ch]) || [];
    if (m.id === ld.lead) return (typeof LEADN !== "undefined" && LEADN[ch]) || "Leader";
    if (m.id === ld.min) return "Minority leader";
    const chair = cats.find(c => c.chair === m.id); if (chair) return "Chair, " + chair.nm;
    const rank = cats.find(c => c.rank === m.id); if (rank) return "Ranking member, " + rank.nm;
    return "";
  }
  function factionOf(m) {
    try { return typeof FNAME === "function" ? FNAME(m.fac || (typeof facOf === "function" ? facOf(m) : "")) : ""; } catch (e) { return ""; }
  }
  function relSmall(m) {
    const r = Number(m.rel || 0);
    let t = typeof relLbl === "function" ? relLbl(m) : (r >= 15 ? "friendly" : r <= -15 ? "wary" : "neutral");
    if (m.mem && m.mem.length) t += ` · trust ${r > 0 ? "+" : ""}${r}`;
    if (m.rv) t += " · rival";
    return t;
  }
  function countsOf(list) {
    const c = { D: 0, R: 0, I: 0, n: 0 };
    for (const m of list || []) { const p = partyOf(m); c[p] = (c[p] || 0) + 1; c.n++; }
    return c;
  }
  function splitBar(c, label) {
    const n = c.n || 1;
    return `<span class="ch53-split" role="img" aria-label="${safe(label || `Democratic ${c.D}, Republican ${c.R}, Independent ${c.I}`)}" title="${safe(label || `Democratic ${c.D}, Republican ${c.R}, Independent ${c.I}`)}"><i class="d" style="width:${c.D / n * 100}%"></i><i class="r" style="width:${c.R / n * 100}%"></i><i class="i" style="width:${c.I / n * 100}%"></i></span>`;
  }
  function committeeListOf(m, ch) { return ((G.cm && G.cm[ch]) || []).filter(c => (c.mem || []).includes(m.id)).map(c => c.nm); }
  function leadershipIds(ch) {
    const ld = (G.ld && G.ld[ch]) || {}, cats = (G.cm && G.cm[ch]) || [];
    const out = [], seen = new Set();
    for (const id of [ld.lead, ld.min, ...cats.map(c => c.chair), ...cats.map(c => c.rank)]) { if (id != null && !seen.has(id)) { seen.add(id); out.push(id); } }
    return out;
  }
  // Deterministic read-only plan for one rendered view. No writes, no random numbers.
  function planFor(list, ch, selectedId) {
    const byId = new Map((list || []).map(m => [m.id, m]));
    const ordered = [], seen = new Set();
    const add = m => { if (!m || seen.has(m.id)) return; seen.add(m.id); ordered.push(m); };
    if (selectedId != null && typeof who === "function") { const sm = who(selectedId); if (sm) add(sm); }
    for (const id of leadershipIds(ch)) { const m = byId.get(id); if (m) add(m); }
    for (const m of list || []) add(m);
    const taken = new Set(), fallback = new Map(), owners = new Map(), pairs = [];
    if (typeof pfOn === "function" && pfOn()) {
      for (const m of ordered) {
        const e = typeof pfPick === "function" ? pfPick(m) : null; if (!e) continue;
        if (taken.has(e.i)) {
          const own = owners.get(e.i);
          fallback.set(m.id, own);
          pairs.push({ identity: e.i, keptId: own.id, keptName: own.nm, fallbackId: m.id, fallbackName: m.nm });
        } else { taken.add(e.i); owners.set(e.i, m); }
      }
    }
    return { ordered, fallback, pairs, owners, painted: owners.size, list: (list || []).length };
  }
  function faceHtml(m, sz, plan, priority) {
    const fb = plan && plan.fallback && plan.fallback.get(m.id);
    if (fb) {
      const fs = Math.max(11, Math.round(sz * 0.36));
      return `<span class="ch53-mono" data-ch53-face="initials" data-ch53-person="${m.id}" data-ch53-owner="${fb.id}" aria-hidden="true" title="Initials shown here: the painted face for this member is already shown by ${safe(fb.nm)} in this view" style="width:${sz}px;height:${Math.round(sz * 1.2)}px;font-size:${fs}px">${safe(initialsOf(m.nm))}</span>`;
    }
    const painted = typeof pfOn === "function" && pfOn() && typeof pfPick === "function" && !!pfPick(m);
    const idn = painted ? safe(pfPick(m).i) : "";
    const inner = typeof portrait === "function" ? portrait(m, sz, priority ? "priority" : "") : "";
    return `<span class="ch53-facebox" data-ch53-face="${painted ? "painted" : "drawn"}" data-ch53-person="${m.id}" data-ch53-idn="${idn}">${inner}</span>`;
  }
  function sortMatches(matches, ch) {
    const ld = (G.ld && G.ld[ch]) || {}, cats = (G.cm && G.cm[ch]) || [];
    const isRole = m => m.id === ld.lead || m.id === ld.min || cats.some(c => c.chair === m.id);
    const ps = typeof PSORT !== "undefined" ? PSORT : "role";
    const cmp = ps === "trust" ? (a, b) => (b.rel || 0) - (a.rel || 0)
      : ps === "seniority" ? (a, b) => (b.yrs || 0) - (a.yrs || 0)
      : ps === "name" ? (a, b) => a.nm.localeCompare(b.nm)
      : (a, b) => (b.id == ld.lead) - (a.id == ld.lead) || (!!isRole(b) - !!isRole(a)) || Math.abs(b.rel || 0) - Math.abs(a.rel || 0) || (b.yrs || 0) - (a.yrs || 0);
    return (matches || []).slice().sort(cmp);
  }
  function quickPicksHtml(r, ch) {
    const rows = [], seen = new Set();
    const add = (id, role) => {
      if (id == null || seen.has(id)) return; seen.add(id);
      const m = typeof who === "function" ? who(id) : null; if (!m || m.P) return;
      rows.push(`<button type="button" class="ch53-quickbtn" onclick="openPro(${Number(m.id)})"><small>${safe(role || "Member")}</small> ${partyChip(m)} <b>${safe(m.nm)}</b></button>`);
    };
    const ld = G.ld[ch] || {};
    add(ld.lead, (typeof LEADN !== "undefined" && LEADN[ch]) || "Leader");
    add(ld.min, "Minority leader");
    for (const c of G.cm[ch] || []) add(c.chair, "Chair, " + c.nm);
    return rows.join("");
  }
  function emptyDossierHtml(r, ch) {
    return `<div class="ch53-empty"><p>Select a colleague to pin their political dossier here. It is the same record the game already keeps: party, faction, office, aims, trust and the memories behind it.</p><small class="ch53-kick">Quick open</small><div class="ch53-quick">${quickPicksHtml(r, ch)}</div></div>`;
  }
  function styleInlineDrawer(drawer, m) {
    try {
      drawer.setAttribute("role", "region");
      drawer.removeAttribute("aria-modal");
      drawer.setAttribute("aria-label", "Pinned dossier: " + m.nm);
    } catch (e) {}
    tagDrawer(drawer, m.id, "pinned");
  }
  function releaseInlineInert() {
    try {
      for (const el of document.querySelectorAll("#bar, #app > .shell, #app > .skip-link")) {
        if (el && el.inert && !document.querySelector("#app > .drawer")) el.inert = false;
      }
    } catch (e) {}
  }
  function tagDrawer(drawer, personId, mode) {
    try {
      drawer.dataset.ch53Drawer = mode || "modal";
      const pi = drawer.querySelector(".profile-identity");
      if (pi) {
        pi.dataset.ch53Person = personId;
        pi.dataset.ch53Face = "dossier";
        const m = typeof who === "function" ? who(personId) : null;
        const e = m && typeof pfOn === "function" && pfOn() && typeof pfPick === "function" ? pfPick(m) : null;
        pi.dataset.ch53Idn = e ? e.i : "";
      }
    } catch (e) {}
  }
  function extProfileDrawer() {
    const ds = [...document.querySelectorAll("#app > .drawer")];
    return ds.find(d => d.querySelector(".profile-identity")) || ds.find(d => (d.getAttribute("aria-label") || "") === "Profile") || null;
  }
  function syncInlineDossier(slot, r, ch, selectedId) {
    if (!slot) return;
    if (slot.querySelector(".drawer")) { slot.dataset.mode = "drawer"; return; }
    const ext = extProfileDrawer();
    const sm = selectedId != null && typeof who === "function" ? who(selectedId) : null;
    if (ext && sm) {
      slot.innerHTML = "";
      slot.append(ext);
      styleInlineDrawer(ext, sm);
      releaseInlineInert();
      slot.dataset.mode = "drawer";
      return;
    }
    if (slot.dataset.mode !== "empty" || !slot.firstChild) {
      slot.innerHTML = emptyDossierHtml(r, ch);
      slot.dataset.mode = "empty";
    }
  }
  // ---- mount ----
  function mount(dir, variant) {
    const ws = el("div", "ch53-ws"); ws.dataset.ch53Variant = variant;
    const toolbar = el("div", "ch53-toolbar");
    const tabs = dir.querySelector(".people-tabs"), filters = dir.querySelector(".people-filters");
    if (tabs) toolbar.append(tabs);
    if (filters) toolbar.append(filters);
    const summary = el("div", "ch53-summary");
    const sum = dir.querySelector(".people-summary"); if (sum) summary.append(sum);
    const layout = dir.querySelector(".people-layout");
    const side = layout && layout.children[1] ? layout.children[1] : null;
    if (variant === "A") {
      const grid = el("div", "ch53-grid ch53-grid-a");
      const lead = el("aside", "ch53-rail ch53-lead"); lead.setAttribute("aria-label", "Chamber leadership");
      lead.innerHTML = `<div class="ch53-panelhead"><small class="ch53-kick">Leadership</small><h3>Who holds the gavel</h3></div><div class="ch53-leadership" data-ch53-dyn="lead"></div>`;
      const roster = el("section", "ch53-roster"); roster.setAttribute("aria-label", "Chamber roster");
      roster.innerHTML = `<div class="ch53-rosterhead"><p class="ch53-status" id="ch53-count" role="status"></p><p class="ch53-plan-note" data-ch53-dyn="note"></p></div><div class="ch53-cards" data-ch53-dyn="cards"></div>`;
      const dossier = el("aside", "ch53-dossier"); dossier.setAttribute("aria-label", "Pinned dossier");
      dossier.innerHTML = `<div class="ch53-panelhead"><small class="ch53-kick">Pinned dossier</small><h3>Selected member</h3></div><div class="ch53-dossierbody" data-ch53-dyn="dossier"></div>`;
      grid.append(lead, roster, dossier);
      const ctx = el("div", "ch53-context ch53-context-a"); if (side) ctx.append(side);
      ws.append(toolbar, summary, grid, ctx);
    } else if (variant === "B") {
      const grid = el("div", "ch53-grid ch53-grid-b");
      const rail = el("aside", "ch53-rail ch53-clusters"); rail.setAttribute("aria-label", "Committees and caucuses");
      rail.innerHTML = `<div class="ch53-panelhead"><small class="ch53-kick">Organize by</small><h3>Committees and caucuses</h3></div><div class="ch53-clusterlist" data-ch53-dyn="clusters"></div>`;
      const pane = el("section", "ch53-clusterpane"); pane.setAttribute("aria-label", "Cluster members");
      pane.innerHTML = `<div class="ch53-clusterhead" data-ch53-dyn="clusterhead"></div><p class="ch53-status" id="ch53-count" role="status"></p><p class="ch53-plan-note" data-ch53-dyn="note"></p><div class="ch53-mlist" data-ch53-dyn="members"></div>`;
      const ctx = el("aside", "ch53-context ch53-context-b"); ctx.setAttribute("aria-label", "Your relationships"); if (side) ctx.append(side);
      grid.append(rail, pane, ctx);
      ws.append(toolbar, summary, grid);
    } else {
      const grid = el("div", "ch53-grid ch53-grid-c");
      const dw = el("section", "ch53-dirwrap"); dw.setAttribute("aria-label", "Political directory");
      dw.innerHTML = `<div class="ch53-dirhead"><p class="ch53-status" id="ch53-count" role="status"></p><p class="ch53-plan-note" data-ch53-dyn="note"></p></div><div class="ch53-tablewrap"><table class="ch53-table"><thead><tr><th scope="col">Colleague</th><th scope="col">Party</th><th scope="col">Standing</th><th scope="col">Seniority</th><th scope="col">Relationship</th></tr></thead><tbody data-ch53-dyn="rows"></tbody></table></div>`;
      const detail = el("aside", "ch53-detail"); detail.setAttribute("aria-label", "Detail workspace");
      detail.innerHTML = `<div class="ch53-panelhead"><small class="ch53-kick">Detail workspace</small><h3>Member file</h3></div><div class="ch53-detailbody" data-ch53-dyn="dossier"></div>`;
      grid.append(dw, detail);
      const ctx = el("div", "ch53-context ch53-context-c"); if (side) ctx.append(side);
      ws.append(toolbar, summary, grid, ctx);
    }
    dir.append(ws);
    dir.dataset.ch53Mounted = variant;
    ws.addEventListener("click", e => {
      const b = e.target && e.target.closest ? e.target.closest("[data-ch53-cluster]") : null;
      if (!b) return;
      const kind = b.getAttribute("data-ch53-cluster");
      const id = kind === "all" ? null : b.getAttribute("data-cluster-id");
      cluster = { kind: kind === "all" ? "all" : kind, id };
      const d = document.querySelector(".people-directory");
      if (d) { const w = d.querySelector(".ch53-ws"); if (w) { w.dataset.ch53Sig = ""; update(d, w, html.dataset.ch53); } }
    });
    return ws;
  }
  function leadRailHtml(r, ch) {
    const ld = (G.ld && G.ld[ch]) || {}, cats = (G.cm && G.cm[ch]) || [];
    const cnt = countsOf(r.chamber), maj = ld.maj === "R" ? "R" : ld.maj === "D" ? "D" : (cnt.D >= cnt.R ? "D" : "R");
    const major = { aff: maj, p: maj };
    const leadRow = (id, role) => {
      const m = typeof who === "function" ? who(id) : null; if (!m) return "";
      return `<button type="button" class="ch53-leadrow" data-ch53-lead="${m.id}" onclick="openPro(${Number(m.id)})"><span class="ch53-leadrole">${safe(role)}</span><b class="ch53-leadname">${safe(m.nm)}</b><span class="ch53-leadmeta">${partyChip(m)} <span>${safe(relSmall(m))}</span></span></button>`;
    };
    const groups = [];
    let h = `<div class="ch53-majority">${partyChip(major)} <b>majority</b> <small>${cnt[maj]} of ${cnt.n} seats · ${cnt.D} Democrat${cnt.D === 1 ? "" : "s"}, ${cnt.R} Republican${cnt.R === 1 ? "" : "s"}${cnt.I ? `, ${cnt.I} independent${cnt.I === 1 ? "" : "s"}` : ""}</small></div><div class="ch53-leadgroup"><small class="ch53-kick">Presiding</small>${leadRow(ld.lead, (typeof LEADN !== "undefined" && LEADN[ch]) || "Leader")}${leadRow(ld.min, "Minority leader")}</div>`;
    const chairs = cats.map(c => leadRow(c.chair, "Chair, " + c.nm)).filter(Boolean);
    const ranks = cats.map(c => leadRow(c.rank, "Ranking member, " + c.nm)).filter(Boolean);
    if (chairs.length) h += `<div class="ch53-leadgroup"><small class="ch53-kick">Committee chairs</small>${chairs.join("")}</div>`;
    if (ranks.length) h += `<div class="ch53-leadgroup"><small class="ch53-kick">Ranking members</small>${ranks.join("")}</div>`;
    return h;
  }
  function clusterState(r, ch) {
    if (cluster.kind === "cm" && !(G.cm[ch] || []).some(c => String(c.id) === String(cluster.id))) cluster = { kind: "all", id: null };
    if (cluster.kind === "cau" && !(G.cau || []).some(c => String(c.id) === String(cluster.id))) cluster = { kind: "all", id: null };
    return cluster;
  }
  function clusterMembers(r, ch, sorted) {
    if (cluster.kind === "cm") { const c = (G.cm[ch] || []).find(x => String(x.id) === String(cluster.id)); const set = new Set((c && c.mem) || []); return sorted.filter(m => set.has(m.id)); }
    if (cluster.kind === "cau") { const c = (G.cau || []).find(x => String(x.id) === String(cluster.id)); const set = new Set((c && c.mem) || []); return sorted.filter(m => set.has(m.id)); }
    return sorted;
  }
  function clusterHeadHtml(r, ch) {
    const cnt = countsOf(r.chamber), ld = G.ld[ch] || {};
    if (cluster.kind === "cm") {
      const c = (G.cm[ch] || []).find(x => String(x.id) === String(cluster.id));
      if (c) {
        const chair = who(c.chair), rank = who(c.rank), cc = countsOf((c.mem || []).map(id => who(id)).filter(Boolean));
        const mine = (c.mem || []).includes(0);
        const you = typeof pch === "function" && pch() ? (mine ? "You sit on this committee." : "You are not a member of this committee.") : "You do not sit in this chamber.";
        return `<small class="ch53-kick">Committee · ${(c.mem || []).length} members</small><h3>${safe(c.nm)}</h3><div class="ch53-cheadmeta">${chair ? `${partyChip(chair)} <b>${safe(chair.nm)}</b> <small>Chair</small>` : ""}${rank ? `<span class="ch53-dot">·</span>${partyChip(rank)} <b>${safe(rank.nm)}</b> <small>Ranking member</small>` : ""}</div><div class="ch53-cheadmeta">${splitBar(cc, `Democratic ${cc.D}, Republican ${cc.R}, Independent ${cc.I} on this committee`)} <span>${cc.D} D · ${cc.R} R${cc.I ? ` · ${cc.I} I` : ""}</span> <span class="ch53-dot">·</span> <span>${safe(you)}</span></div>`;
      }
    }
    if (cluster.kind === "cau") {
      const c = (G.cau || []).find(x => String(x.id) === String(cluster.id));
      if (c) {
        const lead = who(c.lead), cc = countsOf((c.mem || []).map(id => who(id)).filter(Boolean));
        const mine = (c.mem || []).includes(0);
        const you = typeof pch === "function" && pch() ? (mine ? "You are a member of this caucus." : "You are not a member of this caucus.") : "You do not sit in this chamber.";
        return `<small class="ch53-kick">Caucus · ${c.bip ? "Bipartisan · " : ""}${(c.mem || []).length} members</small><h3>${safe(c.nm)}</h3><div class="ch53-cheadmeta">${lead ? `${partyChip(lead)} <b>${safe(lead.nm)}</b> <small>Chair</small>` : ""}${c.k ? `<span class="ch53-dot">·</span><span>Concern: ${safe(typeof CATS !== "undefined" && CATS[c.k] ? CATS[c.k] : c.k)}</span>` : ""}</div><div class="ch53-cheadmeta">${splitBar(cc, `Democratic ${cc.D}, Republican ${cc.R}, Independent ${cc.I} in this caucus`)} <span>${cc.D} D · ${cc.R} R${cc.I ? ` · ${cc.I} I` : ""}</span> <span class="ch53-dot">·</span> <span>${safe(you)}</span></div>`;
      }
    }
    const maj = ld.maj === "R" ? "R" : ld.maj === "D" ? "D" : (cnt.D >= cnt.R ? "D" : "R");
    return `<small class="ch53-kick">Whole chamber · ${cnt.n} members</small><h3>${safe(typeof CHN !== "undefined" ? CHN[ch] : ch)}</h3><div class="ch53-cheadmeta">${splitBar(cnt)} <span>${cnt.D} Democrat${cnt.D === 1 ? "" : "s"} · ${cnt.R} Republican${cnt.R === 1 ? "" : "s"}${cnt.I ? ` · ${cnt.I} independent${cnt.I === 1 ? "" : "s"}` : ""} · ${maj === "D" ? "Democratic" : "Republican"} majority</span></div><div class="ch53-cheadmeta"><span>Choose a committee or caucus on the left to see who sits there and how they stand with you.</span></div>`;
  }
  function clusterListHtml(r, ch) {
    const ld = G.ld[ch] || {}, cats = G.cm[ch] || [], caus = G.cau || [];
    let h = `<button type="button" class="ch53-clusterbtn${cluster.kind === "all" ? " on" : ""}" data-ch53-cluster="all" aria-pressed="${cluster.kind === "all"}"><span class="ch53-cbtop"><b>All chamber members</b><small>${r.chamber.length}</small></span><span class="ch53-cbmeta">${partyChip({ aff: ld.maj === "D" ? "D" : "R", p: ld.maj === "D" ? "D" : "R" })} majority</span></button><div class="ch53-clustersec"><small class="ch53-kick">Committees · ${cats.length}</small></div>`;
    for (const c of cats) {
      const ms = (c.mem || []).map(id => who(id)).filter(Boolean), cc = countsOf(ms), chair = who(c.chair);
      const active = cluster.kind === "cm" && String(cluster.id) === String(c.id);
      h += `<button type="button" class="ch53-clusterbtn${active ? " on" : ""}" data-ch53-cluster="cm" data-cluster-id="${safe(c.id)}" aria-pressed="${active}" title="${safe(`${c.nm}: ${cc.D} Democrat, ${cc.R} Republican${cc.I ? `, ${cc.I} independent` : ""}`)}"><span class="ch53-cbtop"><b>${safe(c.nm)}</b><small>${ms.length}</small></span><span class="ch53-cbmeta">${chair ? `${partyChip(chair)} <span>${safe(chair.nm)}</span>` : ""}</span><span class="ch53-cbmeta">${splitBar(cc)}${(c.mem || []).includes(0) ? `<b class="ch53-yours">Your seat</b>` : ""}</span></button>`;
    }
    h += `<div class="ch53-clustersec"><small class="ch53-kick">Caucuses · ${caus.length}</small></div>`;
    if (!caus.length) h += `<p class="ch53-empty-note">No caucuses have formed yet. They appear once enough members share a concern, usually in the second year.</p>`;
    for (const c of caus) {
      const ms = (c.mem || []).map(id => who(id)).filter(Boolean), cc = countsOf(ms), lead = who(c.lead);
      const active = cluster.kind === "cau" && String(cluster.id) === String(c.id);
      h += `<button type="button" class="ch53-clusterbtn${active ? " on" : ""}" data-ch53-cluster="cau" data-cluster-id="${safe(c.id)}" aria-pressed="${active}" title="${safe(`${c.nm}: ${cc.D} Democrat, ${cc.R} Republican${cc.I ? `, ${cc.I} independent` : ""}`)}"><span class="ch53-cbtop"><b>${safe(c.nm)}</b><small>${ms.length}</small></span><span class="ch53-cbmeta">${lead ? `${partyChip(lead)} <span>${safe(lead.nm)}</span>` : ""}${c.bip ? `<span class="ch53-bip">Bipartisan</span>` : ""}</span><span class="ch53-cbmeta">${splitBar(cc)}${(c.mem || []).includes(0) ? `<b class="ch53-yours">Member</b>` : ""}</span></button>`;
    }
    return h;
  }
  function noteHtml(list, plan) {
    const fb = list.filter(m => plan.fallback.has(m.id)).length;
    if (!fb) return `<span class="ch53-ok">No painted portrait repeats across different colleagues in this view.</span>`;
    return `<span>${fb} of ${list.length} shown as initials because another visible colleague already shows that painted face. Saved faces are unchanged.</span>`;
  }
  function cardsHtml(list, r, ch, plan, selectedId) {
    return list.map((m, i) => {
      const role = roleOf(m, ch) || "Member", fac = factionOf(m);
      return `<button type="button" class="ch53-card${selectedId === m.id ? " on" : ""}" data-person="${m.id}" data-party="${partyOf(m)}" data-ch53-card="${m.id}" aria-pressed="${selectedId === m.id}" onclick="openPro(${Number(m.id)})" title="Open dossier for ${safe(m.nm)}"><span class="ch53-cardface">${faceHtml(m, 82, plan, i < 4)}</span><span class="ch53-cardbody"><span class="ch53-cardname">${safe(m.nm)}</span><span class="ch53-cardtags">${partyChip(m)}<span class="ch53-fac">${safe(fac)}</span></span><span class="ch53-cardrole">${safe(role)}</span><span class="ch53-cardjob">${safe(m.job || "Public life")} · ${safe((m.yrs || 0) === 1 ? "1 yr" : (m.yrs || 0) + " yrs")}</span><span class="ch53-cardrel">${typeof rbar === "function" ? rbar(Number(m.rel || 0), false) : ""}<small>${safe(relSmall(m))}</small></span></span></button>`;
    }).join("") || `<p class="ch53-none">No one matches these filters. Clear or change the filters above.</p>`;
  }
  function memberRowsHtml(list, ch, plan, selectedId) {
    return list.map((m, i) => {
      const role = roleOf(m, ch) || factionOf(m) || "Member";
      return `<button type="button" class="ch53-mrow${selectedId === m.id ? " on" : ""}" data-person="${m.id}" data-ch53-mrow="${m.id}" aria-pressed="${selectedId === m.id}" onclick="openPro(${Number(m.id)})"><span class="ch53-mface">${faceHtml(m, 44, plan, i < 5)}</span><span class="ch53-mbody"><span class="ch53-mtop"><b>${safe(m.nm)}</b> ${partyChip(m)}</span><small class="ch53-msub">${safe(role)} · ${safe(m.job || "Public life")} · ${safe((m.yrs || 0) === 1 ? "1 yr" : (m.yrs || 0) + " yrs")}</small><span class="ch53-mrel">${safe(relSmall(m))}</span></span><span class="ch53-mright">${typeof rbar === "function" ? rbar(Number(m.rel || 0), false) : ""}<small>${safe(typeof relLbl === "function" ? relLbl(m) : "")}</small></span></button>`;
    }).join("") || `<p class="ch53-none">No one in this group matches the current search and filters.</p>`;
  }
  function directoryRowsHtml(list, ch, plan, selectedId) {
    return list.map((m, i) => {
      const role = roleOf(m, ch) || "Member", fac = factionOf(m), cats = committeeListOf(m, ch), yrs = Number(m.yrs || 0);
      const catTxt = cats.length ? `${cats.length} committee${cats.length === 1 ? "" : "s"}: ${cats.join(", ")}` : "No committee seat";
      return `<tr class="ch53-tr${selectedId === m.id ? " on" : ""}" data-ch53-row="${m.id}"><td class="ch53-tdcolleague"><button type="button" class="ch53-rowbtn" data-ch53-rowbtn="${m.id}" onclick="openPro(${Number(m.id)})" aria-pressed="${selectedId === m.id}" title="Open dossier for ${safe(m.nm)}"><span class="ch53-thumb">${faceHtml(m, 34, plan, i < 4)}</span><span class="ch53-rowname"><b>${safe(m.nm)}</b><small>${safe(m.job || "Public life")}</small></span></button></td><td>${partyChip(m)}</td><td><b class="ch53-role">${safe(role)}</b><small class="ch53-rowmeta" title="${safe(catTxt)}">${safe(fac)} · ${safe(cats.length ? `${cats.length} committee${cats.length === 1 ? "" : "s"}` : "no committee seat")}</small></td><td class="ch53-num">${yrs === 0 ? "New" : safe(yrs + " yr" + (yrs === 1 ? "" : "s"))}</td><td><span class="ch53-relcell">${typeof rbar === "function" ? rbar(Number(m.rel || 0), false) : ""}<small>${safe(relSmall(m))}</small></span></td></tr>`;
    }).join("") || `<tr><td colspan="5" class="ch53-none">No one matches these filters. Clear or change the filters above.</td></tr>`;
  }
  function update(dir, ws, variant) {
    const r = peopleResults(), ch = r.ch;
    clusterState(r, ch);
    const sorted = sortMatches(r.matches, ch);
    const selId = typeof PRO !== "undefined" && PRO != null && typeof who === "function" && who(PRO) ? PRO : null;
    let list;
    if (variant === "A" || variant === "C") list = sorted;
    else list = clusterMembers(r, ch, sorted);
    const plan = planFor(list, ch, selId);
    const sig = JSON.stringify([variant, ch, typeof PQ !== "undefined" ? PQ : "", typeof PPF !== "undefined" ? PPF : "", typeof PRF !== "undefined" ? PRF : "", typeof PSORT !== "undefined" ? PSORT : "", cluster.kind, cluster.id, selId, list.map(m => [m.id, m.rel || 0, (m.mem || []).length]), plan.pairs.map(p => p.fallbackId)]);
    if (ws.dataset.ch53Sig === sig) return;
    ws.dataset.ch53Sig = sig;
    const count = ws.querySelector("#ch53-count"), note = ws.querySelector('[data-ch53-dyn="note"]');
    const setNote = () => { if (note) note.innerHTML = noteHtml(list, plan); };
    const filtered = (typeof PQ !== "undefined" && String(PQ).trim()) || (typeof PPF !== "undefined" && PPF !== "all") || (typeof PRF !== "undefined" && PRF !== "all");
    if (variant === "A") {
      ws.querySelector('[data-ch53-dyn="lead"]').innerHTML = leadRailHtml(r, ch);
      if (count) count.textContent = `Showing ${list.length} of ${r.chamber.length} chamber colleagues${filtered ? ` · ${r.matches.length} match the current search and filters` : ""}. Select a colleague to pin their dossier.`;
      setNote();
      ws.querySelector('[data-ch53-dyn="cards"]').innerHTML = cardsHtml(list, r, ch, plan, selId);
      const slot = ws.querySelector('[data-ch53-dyn="dossier"]');
      syncInlineDossier(slot, r, ch, selId);
    } else if (variant === "B") {
      ws.querySelector('[data-ch53-dyn="clusters"]').innerHTML = clusterListHtml(r, ch);
      ws.querySelector('[data-ch53-dyn="clusterhead"]').innerHTML = clusterHeadHtml(r, ch);
      const cAll = clusterMembers(r, ch, r.chamber).length;
      if (count) count.textContent = `Showing ${list.length} of ${cAll} colleague${cAll === 1 ? "" : "s"}${cluster.kind === "all" ? " in the chamber" : cluster.kind === "cm" ? " in this committee" : " in this caucus"}${filtered ? ` · ${r.matches.length} chamber members match the current search and filters` : ""}. Select a colleague to open their dossier.`;
      setNote();
      ws.querySelector('[data-ch53-dyn="members"]').innerHTML = memberRowsHtml(list, ch, plan, selId);
      if (selId != null) { const ext = extProfileDrawer(); if (ext) tagDrawer(ext, selId, "modal"); }
    } else {
      if (count) count.textContent = `Showing ${list.length} of ${r.chamber.length} chamber colleagues${filtered ? ` · ${r.matches.length} match the current search and filters` : ""}. Select a row to open the member file.`;
      setNote();
      ws.querySelector('[data-ch53-dyn="rows"]').innerHTML = directoryRowsHtml(list, ch, plan, selId);
      const slot = ws.querySelector('[data-ch53-dyn="dossier"]');
      syncInlineDossier(slot, r, ch, selId);
    }
  }
  // Former & candidates is a preserved baseline subview; apply only the same portrait-collision fallback there (no layout change).
  function applyFormerFallback(main) {
    const cards = [...main.querySelectorAll(".former-grid .person-card[data-person]")];
    if (!cards.length) return;
    const list = [], seen = new Set();
    for (const c of cards) { const id = Number(c.dataset.person); if (!seen.has(id) && typeof who === "function" && who(id)) { seen.add(id); list.push(who(id)); } }
    const ch = typeof pch === "function" && pch() ? pch() : "SH";
    const selId = typeof PRO !== "undefined" && PRO != null && who(PRO) ? PRO : null;
    const plan = planFor(list, ch, selId);
    for (const c of cards) {
      const id = Number(c.dataset.person), art = c.querySelector(".person-art"); if (!art) continue;
      const owner = plan.fallback.get(id);
      if (owner) {
        if (art.dataset.ch53Face !== "initials") {
          art.dataset.ch53Face = "initials"; art.dataset.ch53Person = id; art.dataset.ch53Owner = owner.id;
          art.innerHTML = `<span class="ch53-mono ch53-mono-sm" data-ch53-face="initials" data-ch53-person="${id}" data-ch53-owner="${owner.id}" aria-hidden="true" title="Initials shown here: the painted face for this member is already shown by ${safe(owner.nm)} in this view">${safe(initialsOf((who(id) || {}).nm))}</span>`;
        }
      } else if (!art.dataset.ch53Face) {
        const e = typeof pfOn === "function" && pfOn() && typeof pfPick === "function" ? pfPick(who(id)) : null;
        art.dataset.ch53Face = e ? "painted" : "drawn"; art.dataset.ch53Person = id; if (e) art.dataset.ch53Idn = e.i;
      }
    }
  }
  function decorate() {
    const v = html.dataset.ch53;
    if (!V.includes(v) || v === "off") return;
    const main = document.querySelector("main.view[data-screen='People']");
    if (!main) return;
    const dir = main.querySelector(".people-directory");
    if (dir) {
      if (dir.dataset.ch53Mounted !== v || !dir.querySelector(".ch53-ws")) mount(dir, v);
      const ws = dir.querySelector(".ch53-ws");
      if (ws) update(dir, ws, v);
      return;
    }
    if (main.querySelector(".former-grid")) applyFormerFallback(main);
  }
  function snapshot() {
    const main = document.querySelector("main.view[data-screen='People']");
    if (!main) return { screen: null, variant: html.dataset.ch53 || "off" };
    const v = html.dataset.ch53 || "off";
    if (v === "off" || !V.includes(v)) return { screen: "People", variant: "off" };
    const r = peopleResults(), ch = r.ch, selId = typeof PRO !== "undefined" && PRO != null && typeof who === "function" && who(PRO) ? PRO : null;
    const sorted = sortMatches(r.matches, ch);
    let list = (v === "A" || v === "C") ? sorted : clusterMembers(r, ch, sorted);
    const plan = planFor(list, ch, selId);
    return { screen: "People", variant: v, chamber: ch, shown: list.length, matches: r.matches.length, chamberCount: r.chamber.length, cluster: { ...cluster }, selected: selId, plan: { paintedOwners: plan.painted, fallback: [...plan.fallback.entries()].map(([id, own]) => ({ personId: id, person: (who(id) || {}).nm, ownerId: own.id, owner: own.nm })), pairs: plan.pairs } };
  }
  function set(v) {
    if (!V.includes(v)) v = "off";
    if (v === "off") html.removeAttribute("data-ch53"); else html.dataset.ch53 = v;
    cluster = { kind: "all", id: null };
    if (typeof G !== "undefined" && G && typeof render === "function") render(); else decorate();
  }
  let obs = null;
  if (document.body) {
    obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  document.addEventListener("keydown", e => {
    if (e.altKey && e.shiftKey && e.code === "KeyP") {
      const cur = html.dataset.ch53 || "off";
      set(V[(V.indexOf(cur) + 1) % V.length]);
      e.preventDefault();
    }
  });
  window.addEventListener("resize", () => decorate());
  window.CH53 = { set, decorate, snapshot, variants: V, planFor };
  set(q || "off");
})();
