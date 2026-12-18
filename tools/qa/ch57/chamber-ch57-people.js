"use strict";
// CH57 People + versioned portrait catalog pilot overlay. Default off.
// Layout: ?ch57=A|B|C (or ?ch53=A|B|C); Alt+Shift+P cycles off -> A -> B -> C -> off.
// Catalog pilot: ?ch57cat=1 opts a NEW career into catalog v2 (base 100 + CH57 additions).
// Existing saves without G.catV===2 stay on catalog v1 (old pool/picks frozen); recorded G.pf / player app.pid always win.
// No network, no localStorage, no Math.random/rnd, no image creation; the layout code only changes presentation.
// Painted portraits: one stable plan per chamber over the unfiltered roster reserves each painted face once.
// Layout, filter, sort and selection never change who owns a painted face; non-owners show dignified initials,
// and the selected dossier honors the same initials fallback. Saved faces (G.pf / player app.pid) are never modified.
(() => {
  const V = ["off", "A", "B", "C"];
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const q = params.get("ch57") || params.get("ch53");
  const catQuery = params.get("ch57cat");
  const catOpt = /^(1|2|pilot|on)$/i.test(catQuery || "");
  const CAT57 = (typeof CH57_CATALOG !== "undefined" && CH57_CATALOG && CH57_CATALOG.version === 2 && Array.isArray(CH57_CATALOG.added)) ? CH57_CATALOG : null;
  const BASE_PFL = PFL.slice();
  const FULL_PFL = CAT57 ? BASE_PFL.concat(CAT57.added.map(e => Object.assign({}, e))) : BASE_PFL;
  let catalogVersion = 1;
  function setCatalog(ver, why) {
    const want = ver === 2 && CAT57 ? 2 : 1;
    const desired = want === 2 ? FULL_PFL : BASE_PFL;
    if (PFL !== desired) {
      PFL = desired;
      try { if (typeof pfIdx === "function") pfIdx.src = null; } catch (e) {}
      try { if (typeof pfPick === "function" && pfPick.memo) pfPick.memo.clear(); } catch (e) {}
    }
    catalogVersion = want;
    if (catOpt || want === 2) html.dataset.ch57Cat = String(want); else html.removeAttribute("data-ch57Cat");
    return catalogVersion;
  }
  setCatalog(catOpt ? 2 : 1, "boot");
  if (typeof newGame === "function" && !newGame._ch57) {
    const origNewGame = newGame;
    const wrapped = function (cfg) {
      const want = catOpt ? 2 : 1;
      setCatalog(want, "newGame-pre");
      const out = origNewGame.apply(this, arguments);
      if (want === 2 && typeof G !== "undefined" && G && G.me) { G.catV = 2; html.dataset.ch57Cat = "2"; }
      return out;
    };
    wrapped._ch57 = true;
    newGame = wrapped;
  }
  if (typeof loadText === "function" && !loadText._ch57) {
    const origLoadText = loadText;
    const wrapped = function (txt) {
      const prev = catalogVersion;
      let want = 1;
      if (typeof txt === "string" && /"catV"\s*:\s*2\b/.test(txt)) want = 2;
      setCatalog(want, "load-pre");
      let ok;
      try { ok = origLoadText.apply(this, arguments); }
      catch (e) { setCatalog(prev, "load-error"); throw e; }
      const saved = (ok && typeof G !== "undefined" && G) ? (G.catV === 2 ? 2 : 1) : null;
      setCatalog(saved === null ? prev : saved, "load-post");
      return ok;
    };
    wrapped._ch57 = true;
    loadText = wrapped;
  }
  let cluster = { kind: "all", id: null };
  let raf = 0;
  const safe = s => typeof esc === "function" ? esc(s == null ? "" : s) : String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const partyOf = m => m && m.aff === "I" ? "I" : (m && m.p === "D" ? "D" : (m && m.p === "R" ? "R" : "I"));
  const partyWord = m => partyOf(m) === "D" ? "Democrat" : partyOf(m) === "R" ? "Republican" : "Independent";
  const partyChip = m => `<span class="ch57-party p${partyOf(m)}" data-party="${partyOf(m)}">${partyWord(m)}</span>`;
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
    return `<span class="ch57-split" role="img" aria-label="${safe(label || `Democratic ${c.D}, Republican ${c.R}, Independent ${c.I}`)}" title="${safe(label || `Democratic ${c.D}, Republican ${c.R}, Independent ${c.I}`)}"><i class="d" style="width:${c.D / n * 100}%"></i><i class="r" style="width:${c.R / n * 100}%"></i><i class="i" style="width:${c.I / n * 100}%"></i></span>`;
  }
  function committeeListOf(m, ch) { return ((G.cm && G.cm[ch]) || []).filter(c => (c.mem || []).includes(m.id)).map(c => c.nm); }
  function leadershipIds(ch) {
    const ld = (G.ld && G.ld[ch]) || {}, cats = (G.cm && G.cm[ch]) || [];
    const out = [], seen = new Set();
    for (const id of [ld.lead, ld.min, ...cats.map(c => c.chair), ...cats.map(c => c.rank)]) { if (id != null && !seen.has(id)) { seen.add(id); out.push(id); } }
    return out;
  }
  // Deterministic read-only plan for one chamber roster. Order is leadership, then member id; it never depends on
  // layout, sort, filters or the selected member. No writes, no random numbers.
  function planFor(list, ch) {
    const byId = new Map((list || []).map(m => [m.id, m]));
    const ordered = [], seen = new Set();
    const add = m => { if (!m || seen.has(m.id)) return; seen.add(m.id); ordered.push(m); };
    for (const id of leadershipIds(ch)) { const m = byId.get(id); if (m) add(m); }
    for (const m of (list || []).slice().sort((a, b) => (a.id || 0) - (b.id || 0))) add(m);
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
    return { ordered, fallback, pairs, owners, painted: owners.size, list: (list || []).length, chamber: ch };
  }
  function chamberPlan(r, ch) { return planFor(r && r.chamber ? r.chamber : [], ch); }
  function faceHtml(m, sz, plan, priority) {
    const fb = plan && plan.fallback && plan.fallback.get(m.id);
    if (fb) {
      const fs = Math.max(11, Math.round(sz * 0.36));
      return `<span class="ch57-mono" data-ch57-face="initials" data-ch57-person="${m.id}" data-ch57-owner="${fb.id}" aria-hidden="true" title="Initials shown here: the unique painted face for this member is reserved for ${safe(fb.nm)} in this chamber" style="width:${sz}px;height:${Math.round(sz * 1.2)}px;font-size:${fs}px">${safe(initialsOf(m.nm))}</span>`;
    }
    const painted = typeof pfOn === "function" && pfOn() && typeof pfPick === "function" && !!pfPick(m);
    const idn = painted ? safe(pfPick(m).i) : "";
    const inner = typeof portrait === "function" ? portrait(m, sz, priority ? "priority" : "") : "";
    return `<span class="ch57-facebox" data-ch57-face="${painted ? "painted" : "drawn"}" data-ch57-person="${m.id}" data-ch57-idn="${idn}">${inner}</span>`;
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
      rows.push(`<button type="button" class="ch57-quickbtn" onclick="openPro(${Number(m.id)})"><small>${safe(role || "Member")}</small> ${partyChip(m)} <b>${safe(m.nm)}</b></button>`);
    };
    const ld = G.ld[ch] || {};
    add(ld.lead, (typeof LEADN !== "undefined" && LEADN[ch]) || "Leader");
    add(ld.min, "Minority leader");
    for (const c of G.cm[ch] || []) add(c.chair, "Chair, " + c.nm);
    return rows.join("");
  }
  function emptyDossierHtml(r, ch) {
    return `<div class="ch57-empty"><p>Select a colleague to pin their political dossier here. It is the same record the game already keeps: party, faction, office, aims, trust and the memories behind it.</p><small class="ch57-kick">Quick open</small><div class="ch57-quick">${quickPicksHtml(r, ch)}</div></div>`;
  }
  function styleInlineDrawer(drawer, m, plan) {
    try {
      drawer.setAttribute("role", "region");
      drawer.removeAttribute("aria-modal");
      drawer.setAttribute("aria-label", "Pinned dossier: " + m.nm);
    } catch (e) {}
    tagDrawer(drawer, m.id, "pinned", plan);
  }
  function releaseInlineInert() {
    try {
      for (const el of document.querySelectorAll("#bar, #app > .shell, #app > .skip-link")) {
        if (el && el.inert && !document.querySelector("#app > .drawer")) el.inert = false;
      }
    } catch (e) {}
  }
  function tagDrawer(drawer, personId, mode, plan) {
    try {
      drawer.dataset.ch57Drawer = mode || "modal";
      const pi = drawer.querySelector(".profile-identity");
      if (!pi) return;
      pi.dataset.ch57Person = personId;
      const m = typeof who === "function" ? who(personId) : null;
      const e = m && typeof pfOn === "function" && pfOn() && typeof pfPick === "function" ? pfPick(m) : null;
      const fb = plan && plan.fallback ? plan.fallback.get(personId) : null;
      pi.dataset.ch57Face = fb ? "initials" : "dossier";
      pi.dataset.ch57Idn = e ? e.i : "";
      pi.dataset.ch57Owner = fb ? String(fb.id) : "";
      const box = pi.querySelector(".profile-portrait");
      if (box) {
        box.classList.toggle("ch57-has-initials", !!fb);
        let mono = box.querySelector(".ch57-dossier-mono");
        if (fb) {
          if (!mono) { mono = document.createElement("span"); mono.className = "ch57-dossier-mono"; box.append(mono); }
          mono.dataset.ch57Face = "initials";
          mono.dataset.ch57Person = String(personId);
          mono.dataset.ch57Owner = String(fb.id);
          mono.setAttribute("aria-hidden", "true");
          mono.title = "Initials shown because the unique painted portrait for this member is reserved for " + fb.nm + " in this chamber.";
          mono.textContent = initialsOf(m ? m.nm : "");
        } else if (mono) mono.remove();
      }
    } catch (e) {}
  }
  function extProfileDrawer() {
    const ds = [...document.querySelectorAll("#app > .drawer")];
    return ds.find(d => d.querySelector(".profile-identity")) || ds.find(d => (d.getAttribute("aria-label") || "") === "Profile") || null;
  }
  function syncInlineDossier(slot, r, ch, selectedId, plan) {
    if (!slot) return;
    if (slot.querySelector(".drawer")) {
      const extNow = slot.querySelector(".drawer");
      if (extNow && selectedId != null) tagDrawer(extNow, selectedId, "pinned", plan);
      slot.dataset.mode = "drawer";
      return;
    }
    const ext = extProfileDrawer();
    const sm = selectedId != null && typeof who === "function" ? who(selectedId) : null;
    if (ext && sm) {
      slot.innerHTML = "";
      slot.append(ext);
      styleInlineDrawer(ext, sm, plan);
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
    const ws = el("div", "ch57-ws"); ws.dataset.ch57Variant = variant;
    const toolbar = el("div", "ch57-toolbar");
    const tabs = dir.querySelector(".people-tabs"), filters = dir.querySelector(".people-filters");
    if (tabs) toolbar.append(tabs);
    if (filters) toolbar.append(filters);
    const summary = el("div", "ch57-summary");
    const sum = dir.querySelector(".people-summary"); if (sum) summary.append(sum);
    const layout = dir.querySelector(".people-layout");
    const side = layout && layout.children[1] ? layout.children[1] : null;
    if (variant === "A") {
      const grid = el("div", "ch57-grid ch57-grid-a");
      const lead = el("aside", "ch57-rail ch57-lead"); lead.setAttribute("aria-label", "Chamber leadership");
      lead.innerHTML = `<div class="ch57-panelhead"><small class="ch57-kick">Leadership</small><h3>Who holds the gavel</h3></div><div class="ch57-leadership" data-ch57-dyn="lead"></div>`;
      const roster = el("section", "ch57-roster"); roster.setAttribute("aria-label", "Chamber roster");
      roster.innerHTML = `<div class="ch57-rosterhead"><p class="ch57-status" id="ch57-count" role="status"></p><p class="ch57-plan-note" data-ch57-dyn="note"></p></div><div class="ch57-cards" data-ch57-dyn="cards"></div>`;
      const dossier = el("aside", "ch57-dossier"); dossier.setAttribute("aria-label", "Pinned dossier");
      dossier.innerHTML = `<div class="ch57-panelhead"><small class="ch57-kick">Pinned dossier</small><h3>Selected member</h3></div><div class="ch57-dossierbody" data-ch57-dyn="dossier"></div>`;
      grid.append(lead, roster, dossier);
      const ctx = el("div", "ch57-context ch57-context-a"); if (side) ctx.append(side);
      ws.append(toolbar, summary, grid, ctx);
    } else if (variant === "B") {
      const grid = el("div", "ch57-grid ch57-grid-b");
      const rail = el("aside", "ch57-rail ch57-clusters"); rail.setAttribute("aria-label", "Committees and caucuses");
      rail.innerHTML = `<div class="ch57-panelhead"><small class="ch57-kick">Organize by</small><h3>Committees and caucuses</h3></div><div class="ch57-clusterlist" data-ch57-dyn="clusters"></div>`;
      const pane = el("section", "ch57-clusterpane"); pane.setAttribute("aria-label", "Cluster members");
      pane.innerHTML = `<div class="ch57-clusterhead" data-ch57-dyn="clusterhead"></div><p class="ch57-status" id="ch57-count" role="status"></p><p class="ch57-plan-note" data-ch57-dyn="note"></p><div class="ch57-mlist" data-ch57-dyn="members"></div>`;
      const ctx = el("aside", "ch57-context ch57-context-b"); ctx.setAttribute("aria-label", "Your relationships"); if (side) ctx.append(side);
      grid.append(rail, pane, ctx);
      ws.append(toolbar, summary, grid);
    } else {
      const grid = el("div", "ch57-grid ch57-grid-c");
      const dw = el("section", "ch57-dirwrap"); dw.setAttribute("aria-label", "Political directory");
      dw.innerHTML = `<div class="ch57-dirhead"><p class="ch57-status" id="ch57-count" role="status"></p><p class="ch57-plan-note" data-ch57-dyn="note"></p></div><div class="ch57-tablewrap"><table class="ch57-table"><thead><tr><th scope="col">Colleague</th><th scope="col">Party</th><th scope="col">Standing</th><th scope="col">Seniority</th><th scope="col">Relationship</th></tr></thead><tbody data-ch57-dyn="rows"></tbody></table></div>`;
      const detail = el("aside", "ch57-detail"); detail.setAttribute("aria-label", "Detail workspace");
      detail.innerHTML = `<div class="ch57-panelhead"><small class="ch57-kick">Detail workspace</small><h3>Member file</h3></div><div class="ch57-detailbody" data-ch57-dyn="dossier"></div>`;
      grid.append(dw, detail);
      const ctx = el("div", "ch57-context ch57-context-c"); if (side) ctx.append(side);
      ws.append(toolbar, summary, grid, ctx);
    }
    dir.append(ws);
    dir.dataset.ch57Mounted = variant;
    ws.addEventListener("click", e => {
      const b = e.target && e.target.closest ? e.target.closest("[data-ch57-cluster]") : null;
      if (!b) return;
      const kind = b.getAttribute("data-ch57-cluster");
      const id = kind === "all" ? null : b.getAttribute("data-cluster-id");
      cluster = { kind: kind === "all" ? "all" : kind, id };
      const d = document.querySelector(".people-directory");
      if (d) { const w = d.querySelector(".ch57-ws"); if (w) { w.dataset.ch57Sig = ""; update(d, w, html.dataset.ch57); } }
    });
    return ws;
  }
  function leadRailHtml(r, ch) {
    const ld = (G.ld && G.ld[ch]) || {}, cats = (G.cm && G.cm[ch]) || [];
    const cnt = countsOf(r.chamber), maj = ld.maj === "R" ? "R" : ld.maj === "D" ? "D" : (cnt.D >= cnt.R ? "D" : "R");
    const major = { aff: maj, p: maj };
    const leadRow = (id, role) => {
      const m = typeof who === "function" ? who(id) : null; if (!m) return "";
      return `<button type="button" class="ch57-leadrow" data-ch57-lead="${m.id}" onclick="openPro(${Number(m.id)})"><span class="ch57-leadrole">${safe(role)}</span><b class="ch57-leadname">${safe(m.nm)}</b><span class="ch57-leadmeta">${partyChip(m)} <span>${safe(relSmall(m))}</span></span></button>`;
    };
    const groups = [];
    let h = `<div class="ch57-majority">${partyChip(major)} <b>majority</b> <small>${cnt[maj]} of ${cnt.n} seats · ${cnt.D} Democrat${cnt.D === 1 ? "" : "s"}, ${cnt.R} Republican${cnt.R === 1 ? "" : "s"}${cnt.I ? `, ${cnt.I} independent${cnt.I === 1 ? "" : "s"}` : ""}</small></div><div class="ch57-leadgroup"><small class="ch57-kick">Presiding</small>${leadRow(ld.lead, (typeof LEADN !== "undefined" && LEADN[ch]) || "Leader")}${leadRow(ld.min, "Minority leader")}</div>`;
    const chairs = cats.map(c => leadRow(c.chair, "Chair, " + c.nm)).filter(Boolean);
    const ranks = cats.map(c => leadRow(c.rank, "Ranking member, " + c.nm)).filter(Boolean);
    if (chairs.length) h += `<div class="ch57-leadgroup"><small class="ch57-kick">Committee chairs</small>${chairs.join("")}</div>`;
    if (ranks.length) h += `<div class="ch57-leadgroup"><small class="ch57-kick">Ranking members</small>${ranks.join("")}</div>`;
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
        return `<small class="ch57-kick">Committee · ${(c.mem || []).length} members</small><h3>${safe(c.nm)}</h3><div class="ch57-cheadmeta">${chair ? `${partyChip(chair)} <b>${safe(chair.nm)}</b> <small>Chair</small>` : ""}${rank ? `<span class="ch57-dot">·</span>${partyChip(rank)} <b>${safe(rank.nm)}</b> <small>Ranking member</small>` : ""}</div><div class="ch57-cheadmeta">${splitBar(cc, `Democratic ${cc.D}, Republican ${cc.R}, Independent ${cc.I} on this committee`)} <span>${cc.D} D · ${cc.R} R${cc.I ? ` · ${cc.I} I` : ""}</span> <span class="ch57-dot">·</span> <span>${safe(you)}</span></div>`;
      }
    }
    if (cluster.kind === "cau") {
      const c = (G.cau || []).find(x => String(x.id) === String(cluster.id));
      if (c) {
        const lead = who(c.lead), cc = countsOf((c.mem || []).map(id => who(id)).filter(Boolean));
        const mine = (c.mem || []).includes(0);
        const you = typeof pch === "function" && pch() ? (mine ? "You are a member of this caucus." : "You are not a member of this caucus.") : "You do not sit in this chamber.";
        return `<small class="ch57-kick">Caucus · ${c.bip ? "Bipartisan · " : ""}${(c.mem || []).length} members</small><h3>${safe(c.nm)}</h3><div class="ch57-cheadmeta">${lead ? `${partyChip(lead)} <b>${safe(lead.nm)}</b> <small>Chair</small>` : ""}${c.k ? `<span class="ch57-dot">·</span><span>Concern: ${safe(typeof CATS !== "undefined" && CATS[c.k] ? CATS[c.k] : c.k)}</span>` : ""}</div><div class="ch57-cheadmeta">${splitBar(cc, `Democratic ${cc.D}, Republican ${cc.R}, Independent ${cc.I} in this caucus`)} <span>${cc.D} D · ${cc.R} R${cc.I ? ` · ${cc.I} I` : ""}</span> <span class="ch57-dot">·</span> <span>${safe(you)}</span></div>`;
      }
    }
    const maj = ld.maj === "R" ? "R" : ld.maj === "D" ? "D" : (cnt.D >= cnt.R ? "D" : "R");
    return `<small class="ch57-kick">Whole chamber · ${cnt.n} members</small><h3>${safe(typeof CHN !== "undefined" ? CHN[ch] : ch)}</h3><div class="ch57-cheadmeta">${splitBar(cnt)} <span>${cnt.D} Democrat${cnt.D === 1 ? "" : "s"} · ${cnt.R} Republican${cnt.R === 1 ? "" : "s"}${cnt.I ? ` · ${cnt.I} independent${cnt.I === 1 ? "" : "s"}` : ""} · ${maj === "D" ? "Democratic" : "Republican"} majority</span></div><div class="ch57-cheadmeta"><span>Choose a committee or caucus on the left to see who sits there and how they stand with you.</span></div>`;
  }
  function clusterListHtml(r, ch) {
    const ld = G.ld[ch] || {}, cats = G.cm[ch] || [], caus = G.cau || [];
    let h = `<button type="button" class="ch57-clusterbtn${cluster.kind === "all" ? " on" : ""}" data-ch57-cluster="all" aria-pressed="${cluster.kind === "all"}"><span class="ch57-cbtop"><b>All chamber members</b><small>${r.chamber.length}</small></span><span class="ch57-cbmeta">${partyChip({ aff: ld.maj === "D" ? "D" : "R", p: ld.maj === "D" ? "D" : "R" })} majority</span></button><div class="ch57-clustersec"><small class="ch57-kick">Committees · ${cats.length}</small></div>`;
    for (const c of cats) {
      const ms = (c.mem || []).map(id => who(id)).filter(Boolean), cc = countsOf(ms), chair = who(c.chair);
      const active = cluster.kind === "cm" && String(cluster.id) === String(c.id);
      h += `<button type="button" class="ch57-clusterbtn${active ? " on" : ""}" data-ch57-cluster="cm" data-cluster-id="${safe(c.id)}" aria-pressed="${active}" title="${safe(`${c.nm}: ${cc.D} Democrat, ${cc.R} Republican${cc.I ? `, ${cc.I} independent` : ""}`)}"><span class="ch57-cbtop"><b>${safe(c.nm)}</b><small>${ms.length}</small></span><span class="ch57-cbmeta">${chair ? `${partyChip(chair)} <span>${safe(chair.nm)}</span>` : ""}</span><span class="ch57-cbmeta">${splitBar(cc)}${(c.mem || []).includes(0) ? `<b class="ch57-yours">Your seat</b>` : ""}</span></button>`;
    }
    h += `<div class="ch57-clustersec"><small class="ch57-kick">Caucuses · ${caus.length}</small></div>`;
    if (!caus.length) h += `<p class="ch57-empty-note">No caucuses have formed yet. They appear once enough members share a concern, usually in the second year.</p>`;
    for (const c of caus) {
      const ms = (c.mem || []).map(id => who(id)).filter(Boolean), cc = countsOf(ms), lead = who(c.lead);
      const active = cluster.kind === "cau" && String(cluster.id) === String(c.id);
      h += `<button type="button" class="ch57-clusterbtn${active ? " on" : ""}" data-ch57-cluster="cau" data-cluster-id="${safe(c.id)}" aria-pressed="${active}" title="${safe(`${c.nm}: ${cc.D} Democrat, ${cc.R} Republican${cc.I ? `, ${cc.I} independent` : ""}`)}"><span class="ch57-cbtop"><b>${safe(c.nm)}</b><small>${ms.length}</small></span><span class="ch57-cbmeta">${lead ? `${partyChip(lead)} <span>${safe(lead.nm)}</span>` : ""}${c.bip ? `<span class="ch57-bip">Bipartisan</span>` : ""}</span><span class="ch57-cbmeta">${splitBar(cc)}${(c.mem || []).includes(0) ? `<b class="ch57-yours">Member</b>` : ""}</span></button>`;
    }
    return h;
  }
  function noteHtml(list, r, plan) {
    const fbHere = list.filter(m => plan.fallback.has(m.id)).length;
    const fbAll = plan.fallback.size, painted = plan.painted, total = plan.list;
    const tail = `Chamber plan: ${painted} of ${total} colleagues show their own unique painted portrait and ${fbAll} use initials. The same reservation holds in every layout, filter, sort and selection; saved faces are unchanged.`;
    if (!fbHere) return `<span class="ch57-ok">All ${list.length} colleagues shown here have their own unique painted portrait.</span> <span>${tail}</span>`;
    return `<span>${fbHere} of ${list.length} shown here use initials because their unique painted portrait is reserved for another colleague in this chamber. ${tail}</span>`;
  }
  function cardsHtml(list, r, ch, plan, selectedId) {
    return list.map((m, i) => {
      const role = roleOf(m, ch) || "Member", fac = factionOf(m);
      return `<button type="button" class="ch57-card${selectedId === m.id ? " on" : ""}" data-person="${m.id}" data-party="${partyOf(m)}" data-ch57-card="${m.id}" aria-pressed="${selectedId === m.id}" onclick="openPro(${Number(m.id)})" title="Open dossier for ${safe(m.nm)}"><span class="ch57-cardface">${faceHtml(m, 82, plan, i < 4)}</span><span class="ch57-cardbody"><span class="ch57-cardname">${safe(m.nm)}</span><span class="ch57-cardtags">${partyChip(m)}<span class="ch57-fac">${safe(fac)}</span></span><span class="ch57-cardrole">${safe(role)}</span><span class="ch57-cardjob">${safe(m.job || "Public life")} · ${safe((m.yrs || 0) === 1 ? "1 yr" : (m.yrs || 0) + " yrs")}</span><span class="ch57-cardrel">${typeof rbar === "function" ? rbar(Number(m.rel || 0), false) : ""}<small>${safe(relSmall(m))}</small></span></span></button>`;
    }).join("") || `<p class="ch57-none">No one matches these filters. Clear or change the filters above.</p>`;
  }
  function memberRowsHtml(list, ch, plan, selectedId) {
    return list.map((m, i) => {
      const role = roleOf(m, ch) || factionOf(m) || "Member";
      return `<button type="button" class="ch57-mrow${selectedId === m.id ? " on" : ""}" data-person="${m.id}" data-ch57-mrow="${m.id}" aria-pressed="${selectedId === m.id}" onclick="openPro(${Number(m.id)})"><span class="ch57-mface">${faceHtml(m, 48, plan, i < 5)}</span><span class="ch57-mbody"><span class="ch57-mtop"><b>${safe(m.nm)}</b> ${partyChip(m)}</span><small class="ch57-msub">${safe(role)} · ${safe(m.job || "Public life")} · ${safe((m.yrs || 0) === 1 ? "1 yr" : (m.yrs || 0) + " yrs")}</small><span class="ch57-mrel">${safe(relSmall(m))}</span></span><span class="ch57-mright">${typeof rbar === "function" ? rbar(Number(m.rel || 0), false) : ""}<small>${safe(typeof relLbl === "function" ? relLbl(m) : "")}</small></span></button>`;
    }).join("") || `<p class="ch57-none">No one in this group matches the current search and filters.</p>`;
  }
  function directoryRowsHtml(list, ch, plan, selectedId) {
    return list.map((m, i) => {
      const role = roleOf(m, ch) || "Member", fac = factionOf(m), cats = committeeListOf(m, ch), yrs = Number(m.yrs || 0);
      const catTxt = cats.length ? `${cats.length} committee${cats.length === 1 ? "" : "s"}: ${cats.join(", ")}` : "No committee seat";
      return `<tr class="ch57-tr${selectedId === m.id ? " on" : ""}" data-ch57-row="${m.id}"><td class="ch57-tdcolleague"><button type="button" class="ch57-rowbtn" data-ch57-rowbtn="${m.id}" onclick="openPro(${Number(m.id)})" aria-pressed="${selectedId === m.id}" title="Open dossier for ${safe(m.nm)}"><span class="ch57-thumb">${faceHtml(m, 40, plan, i < 4)}</span><span class="ch57-rowname"><b>${safe(m.nm)}</b><small>${safe(m.job || "Public life")}</small></span></button></td><td>${partyChip(m)}</td><td><b class="ch57-role">${safe(role)}</b><small class="ch57-rowmeta" title="${safe(catTxt)}">${safe(fac)} · ${safe(cats.length ? `${cats.length} committee${cats.length === 1 ? "" : "s"}` : "no committee seat")}</small></td><td class="ch57-num">${yrs === 0 ? "New" : safe(yrs + " yr" + (yrs === 1 ? "" : "s"))}</td><td><span class="ch57-relcell">${typeof rbar === "function" ? rbar(Number(m.rel || 0), false) : ""}<small>${safe(relSmall(m))}</small></span></td></tr>`;
    }).join("") || `<tr><td colspan="5" class="ch57-none">No one matches these filters. Clear or change the filters above.</td></tr>`;
  }
  function syncHeroMeta(variant, r, ch, plan) {
    const main = document.querySelector("main.view[data-screen='People']");
    if (!main) return;
    const cap = main.querySelector(":scope > header.scene > .cap");
    if (!cap) return;
    let meta = cap.querySelector(".ch57-hero-meta");
    if (variant !== "A" && variant !== "C") { if (meta) meta.remove(); return; }
    if (!meta) { meta = document.createElement("span"); meta.className = "ch57-hero-meta"; cap.append(meta); }
    const title = variant === "A" ? "Leadership desk" : "Political directory";
    const cat = catalogVersion === 2 ? ` · Catalog v2 (+${CAT57 ? CAT57.added.length : 0} new identities)` : "";
    const txt = `${title} · ${(typeof CHN !== "undefined" && CHN[ch]) || ch} · ${r.chamber.length} colleagues · ${plan.painted} painted, ${plan.fallback.size} initials${cat}`;
    if (meta.textContent !== txt) meta.textContent = txt;
  }
  function syncCatalogBar() {
    const main = document.querySelector("main.view[data-screen='People']");
    if (!main) return;
    const existing = main.querySelector(":scope > .ch57-catbar");
    const show = catOpt || catalogVersion === 2;
    if (!show) { if (existing) existing.remove(); return; }
    const txt = catalogVersion === 2
      ? `Catalog v2 pilot · ${CAT57 ? CAT57.added.length : 0} new identities in the pool · new career opt-in; recorded G.pf, character pid and saved faces are kept`
      : `Catalog v1 preserved · existing save keeps the original ${BASE_PFL.length}-identity pool (no recasting)`;
    let bar = existing;
    if (!bar) { bar = document.createElement("div"); bar.className = "ch57-catbar"; bar.setAttribute("role", "status"); const anchor = main.querySelector(".people-directory"); if (anchor) main.insertBefore(bar, anchor); else main.append(bar); }
    if (bar.textContent !== txt) bar.textContent = txt;
    bar.dataset.ch57Catalog = String(catalogVersion);
  }
  function update(dir, ws, variant) {
    const r = peopleResults(), ch = r.ch;
    clusterState(r, ch);
    const sorted = sortMatches(r.matches, ch);
    const selId = typeof PRO !== "undefined" && PRO != null && typeof who === "function" && who(PRO) ? PRO : null;
    let list;
    if (variant === "A" || variant === "C") list = sorted;
    else list = clusterMembers(r, ch, sorted);
    const plan = chamberPlan(r, ch);
    const sig = JSON.stringify([catalogVersion, variant, ch, typeof PQ !== "undefined" ? PQ : "", typeof PPF !== "undefined" ? PPF : "", typeof PRF !== "undefined" ? PRF : "", typeof PSORT !== "undefined" ? PSORT : "", cluster.kind, cluster.id, selId, list.map(m => [m.id, m.rel || 0, (m.mem || []).length]), plan.fallback.size]);
    if (ws.dataset.ch57Sig === sig) { syncHeroMeta(variant, r, ch, plan); syncCatalogBar(); return; }
    ws.dataset.ch57Sig = sig;
    syncHeroMeta(variant, r, ch, plan);
    syncCatalogBar();
    const count = ws.querySelector("#ch57-count"), note = ws.querySelector('[data-ch57-dyn="note"]');
    const setNote = () => { if (note) note.innerHTML = noteHtml(list, r, plan); };
    const filtered = (typeof PQ !== "undefined" && String(PQ).trim()) || (typeof PPF !== "undefined" && PPF !== "all") || (typeof PRF !== "undefined" && PRF !== "all");
    if (variant === "A") {
      ws.querySelector('[data-ch57-dyn="lead"]').innerHTML = leadRailHtml(r, ch);
      if (count) count.textContent = `Showing ${list.length} of ${r.chamber.length} chamber colleagues${filtered ? ` · ${r.matches.length} match the current search and filters` : ""}. Select a colleague to pin their dossier.`;
      setNote();
      ws.querySelector('[data-ch57-dyn="cards"]').innerHTML = cardsHtml(list, r, ch, plan, selId);
      const slot = ws.querySelector('[data-ch57-dyn="dossier"]');
      syncInlineDossier(slot, r, ch, selId, plan);
    } else if (variant === "B") {
      ws.querySelector('[data-ch57-dyn="clusters"]').innerHTML = clusterListHtml(r, ch);
      ws.querySelector('[data-ch57-dyn="clusterhead"]').innerHTML = clusterHeadHtml(r, ch);
      const cAll = clusterMembers(r, ch, r.chamber).length;
      if (count) count.textContent = `Showing ${list.length} of ${cAll} colleague${cAll === 1 ? "" : "s"}${cluster.kind === "all" ? " in the chamber" : cluster.kind === "cm" ? " in this committee" : " in this caucus"}${filtered ? ` · ${r.matches.length} chamber members match the current search and filters` : ""}. Select a colleague to open their dossier.`;
      setNote();
      ws.querySelector('[data-ch57-dyn="members"]').innerHTML = memberRowsHtml(list, ch, plan, selId);
      if (selId != null) { const ext = extProfileDrawer(); if (ext) tagDrawer(ext, selId, "modal", plan); }
    } else {
      if (count) count.textContent = `Showing ${list.length} of ${r.chamber.length} chamber colleagues${filtered ? ` · ${r.matches.length} match the current search and filters` : ""}. Select a row to open the member file.`;
      setNote();
      ws.querySelector('[data-ch57-dyn="rows"]').innerHTML = directoryRowsHtml(list, ch, plan, selId);
      const slot = ws.querySelector('[data-ch57-dyn="dossier"]');
      syncInlineDossier(slot, r, ch, selId, plan);
    }
  }
  // Former & candidates is a preserved baseline subview; apply only the same portrait-collision fallback there (no layout change).
  function applyFormerFallback(main) {
    const cards = [...main.querySelectorAll(".former-grid .person-card[data-person]")];
    if (!cards.length) return;
    const list = [], seen = new Set();
    for (const c of cards) { const id = Number(c.dataset.person); if (!seen.has(id) && typeof who === "function" && who(id)) { seen.add(id); list.push(who(id)); } }
    const ch = typeof pch === "function" && pch() ? pch() : "SH";
    const plan = planFor(list, ch);
    for (const c of cards) {
      const id = Number(c.dataset.person), art = c.querySelector(".person-art"); if (!art) continue;
      const owner = plan.fallback.get(id);
      if (owner) {
        if (art.dataset.ch57Face !== "initials") {
          art.dataset.ch57Face = "initials"; art.dataset.ch57Person = id; art.dataset.ch57Owner = owner.id;
          art.innerHTML = `<span class="ch57-mono ch57-mono-sm" data-ch57-face="initials" data-ch57-person="${id}" data-ch57-owner="${owner.id}" aria-hidden="true" title="Initials shown here: the unique painted face for this member is reserved for ${safe(owner.nm)} in this list">${safe(initialsOf((who(id) || {}).nm))}</span>`;
        }
      } else if (!art.dataset.ch57Face) {
        const e = typeof pfOn === "function" && pfOn() && typeof pfPick === "function" ? pfPick(who(id)) : null;
        art.dataset.ch57Face = e ? "painted" : "drawn"; art.dataset.ch57Person = id; if (e) art.dataset.ch57Idn = e.i;
      }
    }
  }
  function decorate() {
    const v = html.dataset.ch57;
    const main = document.querySelector("main.view[data-screen='People']");
    if (!main) return;
    syncCatalogBar();
    if (!V.includes(v) || v === "off") {
      const hm = main.querySelector(".ch57-hero-meta"); if (hm) hm.remove();
      return;
    }
    const dir = main.querySelector(".people-directory");
    if (dir) {
      if (dir.dataset.ch57Mounted !== v || !dir.querySelector(".ch57-ws")) mount(dir, v);
      const ws = dir.querySelector(".ch57-ws");
      if (ws) update(dir, ws, v);
      return;
    }
    const hm = main.querySelector(".ch57-hero-meta"); if (hm) hm.remove();
    if (main.querySelector(".former-grid")) applyFormerFallback(main);
  }
  function snapshot() {
    const main = document.querySelector("main.view[data-screen='People']");
    if (!main) return { screen: null, variant: html.dataset.ch57 || "off" };
    const v = html.dataset.ch57 || "off";
    const cat = { version: catalogVersion, optIn: catOpt, baseCount: BASE_PFL.length, addedCount: CAT57 ? CAT57.added.length : 0, poolSize: PFL.length, saveCatalog: (typeof G !== "undefined" && G && G.catV === 2) ? 2 : 1 };
    if (v === "off" || !V.includes(v)) return { screen: "People", variant: "off", catalog: cat };
    const r = peopleResults(), ch = r.ch, selId = typeof PRO !== "undefined" && PRO != null && typeof who === "function" && who(PRO) ? PRO : null;
    const sorted = sortMatches(r.matches, ch);
    let list = (v === "A" || v === "C") ? sorted : clusterMembers(r, ch, sorted);
    const plan = chamberPlan(r, ch);
    const selFb = selId != null ? plan.fallback.get(selId) : null;
    return { screen: "People", variant: v, chamber: ch, shown: list.length, matches: r.matches.length, chamberCount: r.chamber.length, cluster: { ...cluster }, selected: selId, catalog: cat,
      plan: { paintedOwners: plan.painted, chamberCount: plan.list, fallback: [...plan.fallback.entries()].map(([id, own]) => ({ personId: id, person: (who(id) || {}).nm, ownerId: own.id, owner: own.nm })), pairs: plan.pairs },
      view: { fallbackPersons: list.filter(m => plan.fallback.has(m.id)).map(m => m.id), fallbackInView: list.filter(m => plan.fallback.has(m.id)).length, paintedInView: list.filter(m => !plan.fallback.has(m.id)).length },
      selectedDossier: selId == null ? null : { personId: selId, face: selFb ? "initials" : "painted", ownerId: selFb ? selFb.id : null } };
  }
  function set(v) {
    if (!V.includes(v)) v = "off";
    if (v === "off") html.removeAttribute("data-ch57"); else html.dataset.ch57 = v;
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
      const cur = html.dataset.ch57 || "off";
      set(V[(V.indexOf(cur) + 1) % V.length]);
      e.preventDefault();
    }
  });
  window.addEventListener("resize", () => decorate());
  window.CH57 = { set, decorate, snapshot, variants: V, planFor, chamberPlan, catalog: { version: () => catalogVersion, set: v => setCatalog(v, "api"), baseCount: BASE_PFL.length, addedCount: CAT57 ? CAT57.added.length : 0, optIn: catOpt, poolSize: () => PFL.length } };
  set(q || "off");
})();
