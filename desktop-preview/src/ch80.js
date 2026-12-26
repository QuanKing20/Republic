"use strict";
// CH80 People desk: opt-in compact political roster (?ch80=1). Without the switch this file does nothing at all (no listeners, no DOM change).
// Presentation only: it reads people, committees, caucuses, memories and trust through the production functions (peopleResults, who, FNAME, relLbl,
// portrait) and never calls rnd(), creates people, assigns portraits or writes G. The production controls (tabs, search, party, relationship, sort,
// Clear filters, openPro/closeDw, dossier buttons) stay and keep working: the original grid remains available whenever the enhanced desk is off.
// Portraits use the shared painted image.
(() => {
  const params = new URLSearchParams(location.search);
  if (!/^(1|on|desk)$/i.test(params.get("ch80") || "")) return;
  const html = document.documentElement;
  // An explicit CH57 layout (?ch57=A|B|C) owns the People tab; the desk yields instead of fighting it for the same DOM.
  if (params.get("ch57") || params.get("ch53")) { html.dataset.ch80Yield = "ch57"; return; }
  html.dataset.ch80 = "1";
  const S = { grp: { k: "all", id: null }, hist: "all", refocus: null, scrollY: null, sig: "" };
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
    if (m.id == ld.lead) return { k: "lead", t: LEADN[ch] || "Leader" };
    if (m.id == ld.min) return { k: "min", t: "Minority leader" };
    const c = cats.find(x => x.chair == m.id); if (c) return { k: "chair", t: "Chair, " + c.nm };
    return null;
  }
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
    if (!n && !m.rv) return `<span class="r80-rel r80-norec" data-trust="none"><i class="r80-track" aria-hidden="true"></i><span>No dealings yet</span></span>`;
    const lab = m.rv ? "Rival" : tr === "friendly" ? "Friendly" : tr === "wary" ? "Wary" : "Neutral";
    const fill = r >= 0 ? `left:50%;width:${w}%` : `right:50%;width:${w}%`;
    return `<span class="r80-rel" data-trust="${m.rv ? "rival" : tr}"><i class="r80-track" aria-hidden="true"><b style="${fill}"></b></i><span><b>${lab}</b> ${r > 0 ? "+" : ""}${r}<small> · ${n} on record</small></span></span>`;
  }
  // Chamber data belongs to the mounted desk. A new render starts a new
  // cache, including after loading a save or advancing the clock.
  function chamberIndex(ws, ch, chamber) {
    const cats = G.cm[ch] || [], cauc = G.cau || [];
    const key = JSON.stringify([ch,chamber.map(m=>m.id),cats.map(c=>[c.id,c.nm,c.mem]),cauc.map(c=>[c.id,c.nm,c.mem])]);
    if (ws && ws._groups?.key === key) return ws._groups;
    const ids = new Set(chamber.map(m=>m.id));
    const group = c => ({ c, ids:new Set((c.mem || []).filter(id=>ids.has(id))) });
    const committees = cats.map(group);
    const caucuses = cauc.map(group).filter(x=>x.ids.size);
    const peers = new Set();
    for (const x of committees) if (x.c.mem?.includes(G.me.id)) for (const id of x.ids) peers.add(id);
    // Index each assignment once instead of scanning every committee for
    // every hidden colleague's accessible description.
    const seats = new Map();
    for (const {c,ids} of committees) for (const id of ids) {
      if (!seats.has(id)) seats.set(id,[]);
      seats.get(id).push(c.nm);
    }
    const index = { key, committees, caucuses, peers, seats };
    if (ws) ws._groups = index;
    return index;
  }
  // A single SVG path per party. The chart includes the player's seat.
  function seatArc(counts) {
    const total = counts.D + counts.R + counts.I;
    if (!total) return "";
    const bands = Math.min(9, Math.max(2, Math.round(Math.sqrt(total / 5))));
    const radii = Array.from({length:bands},(_,i)=>38+58*i/(bands-1));
    const sum = radii.reduce((a,b)=>a+b,0), points=[];
    let cumulative = 0;
    for (const r of radii) {
      cumulative += r;
      const n = Math.round(total*cumulative/sum)-points.length;
      for (let i=0;i<n;i++) {
        const angle = Math.PI*(i+.5)/n;
        points.push({angle,x:100-r*Math.cos(angle),y:99-r*Math.sin(angle)});
      }
    }
    points.sort((a,b)=>a.angle-b.angle);
    const paths = {D:"",I:"",R:""};
    const size = Math.min(4.3,64/(bands-1),Math.sqrt(2600/total));
    points.forEach(({x,y},i)=>{
      paths[i<counts.D?"D":i<counts.D+counts.I?"I":"R"] += "M"+x.toFixed(1)+" "+y.toFixed(1)+"h.01";
    });
    return '<svg viewBox="0 0 200 104" aria-hidden="true" stroke-width="'+(size*1.55).toFixed(1)+'" stroke-linecap="round">'+
      Object.keys(paths).map(k=>'<path class="bench-'+k+'" d="'+paths[k]+'"/>').join("")+'</svg>';
  }
  function chamberBanner(ws,d) {
    const header = ws.closest("main.view")?.querySelector("header.scene");
    if (!header) return;
    const roster = members(d.ch), c = cnt(roster), total = roster.length;
    const leaders = [d.ld.lead,d.ld.min,...d.committees.map(x=>x.c.chair)];
    const key = [d.ch,c.D,c.R,c.I,...leaders].join("|");
    if (ws._banner !== key) {
      ws._banner = key;
      let box = header.querySelector(".r80-seats");
      if (!box) {box=el("div","r80-seats");header.append(box)}
      const byId = new Map(d.all.map(m=>[m.id,m]));
      const ms = [...new Set(leaders)].map(id=>byId.get(id)).filter(Boolean).slice(0,6);
      const strip = header.querySelector(".people-strip");
      if (strip) strip.innerHTML=ms.map(m=>'<span class="ps" data-t="'+safe(m.nm)+'" title="'+safe(m.nm)+'">'+portrait(m,58)+'</span>').join("");
      const threshold = Math.floor(total/2)+1;
      const label = c.D>=threshold?"Democratic majority":c.R>=threshold?"Republican majority":c.I>=threshold?"Independent majority":"No single-party majority";
      box.innerHTML = seatArc(c)+'<div><strong>'+label+'</strong><span>'+total+' seats · '+threshold+' for a majority</span></div>';
      box.setAttribute("role","img");
      box.setAttribute("aria-label",CHN[d.ch]+", "+label+", "+c.D+" Democrats, "+c.R+" Republicans, "+c.I+" Independents. "+threshold+" for a majority.");
    }
    const shared=ws.querySelector('[data-r80-hist="shared"]');
    if(shared) {
      shared.hidden = !d.peers.size;
      const text = "My committees · "+d.peers.size;
      if(shared.textContent!==text)shared.textContent=text;
    }
  }
  function results(ws) {
    // The enhanced roster has its own filters and ordering. Skip the discarded
    // legacy portrait-grid sort, which also walks committees for each comparison.
    const r = peopleChamber(), ch = r.ch, q = String(PQ || "").trim().toLowerCase();
    let L = r.chamber.filter(m => (PPF === "all" || party(m) === PPF) && (PRF === "all" || personTrust(m) === PRF) &&
      (!q || m.nm.toLowerCase().includes(q) || (m.job || "").toLowerCase().includes(q) || facName(m).toLowerCase().includes(q)));
    if (S.hist === "rec") L = L.filter(m => history(m) > 0);
    else if (S.hist === "none") L = L.filter(m => history(m) === 0 && !m.rv);
    else if (S.hist === "rival") L = L.filter(m => m.rv);
    // Membership is chamber-specific. Resolve against the unfiltered roster:
    // a search that happens to return zero must preserve the selected group.
    const {committees, caucuses, peers, seats, key} = chamberIndex(ws,ch,r.chamber);
    if(S.hist==="shared") { if(peers.size)L=L.filter(m=>peers.has(m.id));else S.hist="all"; }
    const group = S.grp.k === "cm" ? committees : S.grp.k === "cau" ? caucuses : null;
    const selected = group?.find(x => String(x.c.id) === String(S.grp.id));
    if ((group && !selected) || (S.grp.k === "fac" && !r.chamber.some(m => facKey(m) === String(S.grp.id)))) {
      S.grp = { k: "all", id: null };
    }
    const g = S.grp;
    if (selected) L = L.filter(m => selected.ids.has(m.id));
    else if (g.k === "fac") L = L.filter(m => facKey(m) === String(g.id));
    else if (g.k === "lead") L = L.filter(m => roleOf(m, ch));
    const ld = G.ld[ch] || {}, ranks = new Map();
    // Compute history once per member, not twice per sort comparison.
    const recent = PSORT === "recent" ? new Map(L.map(m=>[m,lastQ(m)])) : null;
    const rk = m => {
      if (!ranks.has(m)) {
        const o = roleOf(m, ch);
        ranks.set(m, o ? (o.k === "lead" ? 3 : o.k === "min" ? 2 : 1) : 0);
      }
      return ranks.get(m);
    };
    const cmp = PSORT === "trust" ? (a, b) => (b.rel || 0) - (a.rel || 0)
      : PSORT === "cool" ? (a, b) => (a.rel || 0) - (b.rel || 0)
      : PSORT === "recent" ? (a, b) => recent.get(b) - recent.get(a) || Math.abs(b.rel || 0) - Math.abs(a.rel || 0)
      : PSORT === "seniority" ? (a, b) => (b.yrs || 0) - (a.yrs || 0)
      : PSORT === "name" ? (a, b) => a.nm.localeCompare(b.nm)
      : (a, b) => rk(b) - rk(a) || Math.abs(b.rel || 0) - Math.abs(a.rel || 0) || (b.yrs || 0) - (a.yrs || 0) || a.id - b.id;
    return { r, ch, key, selected, all: r.chamber, committees, caucuses, peers, seats, L: L.sort(cmp), ld };
  }
  const filtersOn = () => (PQ || "").trim() || PPF !== "all" || PRF !== "all" || S.hist !== "all" || S.grp.k !== "all";
  function sigOf(d) {
    return JSON.stringify([d.ch, PQ, PPF, PRF, PSORT, S.hist, S.grp, G.n?.q ?? "", d.L.map(m => m.id + ":" + (m.rel || 0) + ":" + history(m)).join(",")]);
  }
  function rowHtml(m, ch, sel, i, deferDetails=false, seats) {
    const ro = roleOf(m, ch), p = party(m);
    // Unseen buttons still expose the full identity to assistive technology.
    // Avoid building several thousand extra hidden nodes on every filter.
    const lazy = deferDetails ? ' data-r80-lazy aria-label="' + safe([
      m.nm, m.job || "Public life", (Number(m.yrs) || 0) + " years", partyWord(p),
      ro ? ro.t : (seats.get(m.id)||[]).join(", "), facName(m), m.rv ? "Rival" : personTrust(m), m.rel || 0
    ].join(" · ")) + '"' : "";
    return `<li><button type="button" class="r80-row${sel === m.id ? " on" : ""}${ro ? " r80-lead-" + ro.k : ""}" data-r80-row="${m.id}" data-person="${m.id}" data-party="${p}" data-trust="${m.rv ? "rival" : personTrust(m)}" aria-pressed="${sel === m.id}" tabindex="${i === 0 ? 0 : -1}"${lazy}>` +
      (deferDetails ? `<span class="r80-who"><b>${safe(m.nm)}</b></span>` : rowContent(m,ch,ro)) + "</button></li>";
  }
  function rowContent(m,ch,ro=roleOf(m,ch)) {
    const name = `<span class="r80-who"><b>${safe(m.nm)}</b><small>${safe(m.job || "Public life")} · ${Number(m.yrs || 0)} yr${(m.yrs || 0) == 1 ? "" : "s"}</small></span>`;
    const p = party(m);
    const st = seatsOf(m,ch);
    return face(m,40) + name +
      `<span class="r80-party" data-party="${p}"><i>${p}</i>${partyWord(p)}</span>` +
      `<span class="r80-role">${ro ? `<em class="r80-badge r80-b-${ro.k}">${safe(ro.t)}</em>` : `<span class="r80-dim">${st.length ? st.length + " committee" + (st.length === 1 ? "" : "s") : "No committee seat"}</span>`}</span>` +
      `<span class="r80-fac" title="${safe(st.join(", "))}"><i class="r80-dot" style="--h:${(Number(facKey(m).replace(/\D/g, "")) * 47 + 20) % 360}"></i>${safe(facName(m))}</span>` +
      `${relCell(m)}`;
  }
  const cnt = list => { const c = { D: 0, R: 0, I: 0 }; list.forEach(m => c[party(m)]++); return c; };
  function splitBar(c) { const n = (c.D + c.R + c.I) || 1; return `<span class="r80-split" role="img" aria-label="Democratic ${c.D}, Republican ${c.R}, Independent ${c.I}"><i class="d" style="width:${c.D / n * 100}%"></i><i class="i" style="width:${c.I / n * 100}%"></i><i class="r" style="width:${c.R / n * 100}%"></i></span>`; }
  // Committee composition includes the player even though the directory
  // lists only colleagues. Party alignment is not a vote prediction.
  function committeeBrief(d) {
    if (S.grp.k !== "cm" || !d.selected) return "";
    const {c} = d.selected, ids = new Set(c.mem || []);
    const panel = members(d.ch).filter(m => ids.has(m.id));
    if (!panel.length) return "";
    const count = cnt(panel), chair = panel.find(m => m.id === c.chair);
    const seats = panel.length, threshold = Math.floor(seats / 2) + 1;
    const own = count[party(G.me)], gap = threshold - own;
    const balance = gap > 0 ? gap + " short of a majority" : "holds a majority";
    return `<div class="r80-panel"><strong>${safe(c.nm)}</strong><span>${chair ? "Chair " + safe(chair.nm) : "No sitting chair"}${ids.has(G.me.id) && panel.some(m=>m.id===G.me.id) ? " · Your seat included" : ""}</span>
      ${splitBar(count)}<span class="r80-tally">${count.D} D · ${count.R} R${count.I ? " · " + count.I + " I" : ""} · ${threshold} for a majority</span>
      <span>${gap > 0 ? "Your party is " : "Your party "}${balance} · ${own} of ${seats} seats</span></div>`;
  }
  function railHtml(d) {
    const { ch, all, ld, committees: cats, caucuses: caus } = d, g = S.grp;
    const person = (id, role) => { const m = who(id); if (!m || m.P) return ""; return `<button type="button" class="r80-bench" data-r80-lead="${m.id}" onclick="S80open(${m.id})">${face(m, 46)}<span><small>${safe(role)}</small><b>${safe(m.nm)}</b><small>${partyWord(party(m))} · ${safe(facName(m))}</small></span></button>`; };
    // The chamber total includes the player's seat. Filter counts show
    // colleagues only, matching the people available to open in the list.
    const chamber = members(ch), maj = cnt(chamber);
    let h = `<section class="r80-sec" aria-label="Leadership"><h3 class="r80-h">Leadership</h3><div class="r80-chamber">${splitBar(maj)}<small>${maj.D} D · ${maj.R} R${maj.I ? " · " + maj.I + " I" : ""} · ${chamber.length} seats</small></div>` +
      person(ld.lead, LEADN[ch] || "Leader") + person(ld.min, "Minority leader") +
      `<button type="button" class="r80-grp${g.k === "lead" ? " on" : ""}" data-r80-grp="lead" aria-pressed="${g.k === "lead"}"><span>All leaders and chairs</span><b>${all.filter(m => roleOf(m, ch)).length}</b></button></section>`;
    h += `<section class="r80-sec" aria-label="Committees"><h3 class="r80-h">Committees <small>${cats.length}</small></h3>` + (cats.length ? cats.map(({ c, ids }) => {
      const ch0 = who(c.chair), on = g.k === "cm" && String(g.id) === String(c.id), mine = (c.mem || []).includes(0);
      return `<button type="button" class="r80-grp${on ? " on" : ""}" data-r80-grp="cm" data-gid="${safe(c.id)}" aria-pressed="${on}"><span>${safe(c.nm)}${mine ? ' <em class="r80-you">your seat</em>' : ""}<small>${ch0 ? "Chair " + safe(ch0.nm) : "No chair"}</small></span><b>${ids.size}</b></button>`;
    }).join("") : `<p class="r80-note">This chamber has no standing committees.</p>`) + `</section>`;
    const facs = new Map(); all.forEach(m => { const k = facKey(m); const e = facs.get(k) || { k, n: facName(m), c: 0 }; e.c++; facs.set(k, e); });
    h += `<section class="r80-sec" aria-label="Wings and factions"><h3 class="r80-h">Wings <small>${facs.size}</small></h3>` + [...facs.values()].sort((a, b) => b.c - a.c).map(f => { const on = g.k === "fac" && g.id === f.k; return `<button type="button" class="r80-grp${on ? " on" : ""}" data-r80-grp="fac" data-gid="${safe(f.k)}" aria-pressed="${on}"><span>${safe(f.n)}</span><b>${f.c}</b></button>`; }).join("") + `</section>`;
    h += `<section class="r80-sec" aria-label="Caucuses"><h3 class="r80-h">Caucuses <small>${caus.length}</small></h3>` + (caus.length ? caus.map(({ c, ids }) => { const on = g.k === "cau" && String(g.id) === String(c.id); return `<button type="button" class="r80-grp${on ? " on" : ""}" data-r80-grp="cau" data-gid="${safe(c.id)}" aria-pressed="${on}"><span>${safe(c.nm)}${c.bip ? "<small>Bipartisan</small>" : ""}</span><b>${ids.size}</b></button>`; }).join("") : `<p class="r80-note">No colleagues in this chamber belong to a caucus yet.</p>`) + `</section>`;
    return h;
  }
  // Honest empty states, each says why the list is empty and what to do.
  function emptyHtml(d) {
    if (!d.all.length) return `<div class="r80-empty" data-r80-empty="chamber"><b>No colleagues to show here</b><p>This chamber has no sitting members in the current game state.</p></div>`;
    const why = [];
    if ((PQ || "").trim()) why.push(`search “${safe(PQ.trim())}”`);
    if (PPF !== "all") why.push("party " + partyWord(PPF));
    if (PRF !== "all") why.push("relationship " + PRF);
    if (S.hist !== "all") why.push({ rec: "dealings on record", none: "no dealings yet", rival: "rivals", shared:"shared committees" }[S.hist]);
    if (S.grp.k !== "all") why.push(d.selected ? safe(d.selected.c.nm) : S.grp.k === "lead" ? "leaders and chairs" : "a wing");
    if (S.hist === "rival" && !why.slice(1).length) return `<div class="r80-empty" data-r80-empty="rival"><b>You have no rivals</b><p>A colleague becomes a rival only after they work against your bills. Nobody has.</p><button type="button" class="s" data-r80-clear>Show everyone</button></div>`;
    if (S.hist === "rec" && !why.slice(1).length) return `<div class="r80-empty" data-r80-empty="norecord"><b>Nobody has dealt with you yet</b><p>Relationships start blank. A bill, a promise or a favor puts a colleague on the record.</p><button type="button" class="s" data-r80-clear>Show everyone</button></div>`;
    return `<div class="r80-empty" data-r80-empty="filters"><b>No colleague matches</b><p>Filters in force: ${why.join(", ") || "none"}. Out of ${d.all.length} colleagues.</p><button type="button" class="s" data-r80-clear>Clear filters</button></div>`;
  }
  function glanceHtml(m, ch) {
    const ro = roleOf(m, ch), st = seatsOf(m, ch), mem = (m.mem || []).filter(real).slice(-1)[0];
    return `<div class="r80-glance" data-r80-glance="${m.id}"><div class="r80-g-row"><span class="r80-g-k">Age</span><span>${ageOf(m)} · Born ${careerYear()-ageOf(m)}${m.rising&&ageOf(m)<35?" · Rising star":""}</span></div><div class="r80-g-row"><span class="r80-g-k">Standing</span><span>${ro ? `<em class="r80-badge r80-b-${ro.k}">${safe(ro.t)}</em>` : "Rank-and-file member"} · ${Number(m.yrs || 0)} yr${(m.yrs || 0) == 1 ? "" : "s"}</span></div>` +
      `<div class="r80-g-row"><span class="r80-g-k">Wing</span><span>${safe(facName(m))}</span></div>` +
      `<div class="r80-g-row"><span class="r80-g-k">Committees</span><span>${st.length ? st.map(s => `<em class="r80-pill">${safe(s)}</em>`).join("") : '<span class="r80-dim">None</span>'}</span></div>` +
      `<div class="r80-g-row"><span class="r80-g-k">Toward you</span>${relCell(m)}</div>` +
      `<div class="r80-g-row"><span class="r80-g-k">${mem ? "Last dealing" : "Record"}</span><span>${mem ? `${safe(mem.t)} <small>· ${safe(qlab(mem.q))}</small>` : '<span class="r80-dim">Nothing on record. Trust stays neutral until a bill, promise or favor.</span>'}</span></div></div>`;
  }
  function emptyDossier(d) {
    const top = [];
    for (const m of d.L) {
      if (roleOf(m, d.ch)) top.push(m);
      if (top.length === 3) break;
    }
    return `<div class="r80-nodoss"><b>Nobody selected</b><p>Pick a colleague to open their dossier here. Roles, committees and the dealings on record appear above the full file.</p>${top.length ? `<small class="r80-kick">Start with</small>` + top.map(m => `<button type="button" class="r80-quick" onclick="S80open(${m.id})">${safe(roleOf(m, d.ch).t)} <b>${safe(m.nm)}</b></button>`).join("") : ""}</div>`;
  }
  const extDrawer = () => [...document.querySelectorAll("#app > .drawer")].find(d => d.querySelector(".profile-identity")) || null;
  function release() { for (const e of document.querySelectorAll("#bar, #app > .shell, #app > .skip-link")) if (e && e.inert && !document.querySelector("#app > .drawer")) e.inert = false; }
  function mount(dir) {
    const ws = el("div", "r80-ws");
    const bar = el("div", "r80-bar");
    const tabs = dir.querySelector(".people-tabs"), filt = dir.querySelector(".people-filters");
    if (tabs) bar.append(tabs); if (filt) bar.append(filt);
    const ex = el("div", "r80-extra");
    ex.innerHTML = `<div class="r80-seg" role="group" aria-label="Dealings with you"><span class="r80-seg-l">Dealings</span>` + [["all", "All"], ["rec", "On record"], ["none", "None yet"], ["rival", "Rivals"], ["shared", "My committees"]].map(([v, t]) => `<button type="button" data-r80-hist="${v}" aria-pressed="false">${t}</button>`).join("") + `</div><div class="r80-dist" data-r80-dyn="dist"></div>`;
    bar.append(ex);
    const sel = bar.querySelector("#people-sort");
    if (sel && !sel.querySelector('option[value="cool"]')) { for (const [v, t] of [["cool", "Coolest first"], ["recent", "Most recent dealing"]]) { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.append(o); } }
    const grid = el("div", "r80-grid");
    grid.innerHTML = `<aside class="r80-rail" aria-label="Leadership, committees and wings" data-r80-dyn="rail"></aside><section class="r80-main" aria-label="Colleagues"><div class="r80-head"><div data-r80-dyn="panel"></div><p class="r80-status" id="r80-status" role="status"></p><div class="r80-cols" role="group" aria-label="Sort the roster"></div></div><ul class="r80-list" role="list" data-r80-dyn="rows" aria-label="Roster"></ul></section><aside class="r80-doss" aria-label="Pinned dossier"><div class="r80-dossbody" data-r80-dyn="doss"></div></aside>`;
    const layout = dir.querySelector(".people-layout"), side = layout && layout.children[1];
    const ledger = el("section", "r80-ledger"); ledger.setAttribute("aria-label", "Relationship ledger"); if (side) ledger.append(side);
    ws.append(bar, grid, ledger); dir.append(ws); dir.dataset.r80Mounted = "1"; ws.dataset.r80Fresh = "1";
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
      const am = typeof appMain === "function" ? appMain() : document.querySelector(".shell > .main");
      if (am && am.scrollTop) am.scrollTop = 0;
      if (["cm","cau","fac"].includes(S.grp.k)) S.grp = { k: "all", id: null };
      if (S.hist === "shared") S.hist = "all";
      PCH = c;
      tick(true);
    }, true);
    ws.addEventListener("click", e => {
      const member = e.target.closest?.("button.r80-row[data-r80-row]");
      if (member) { window.S80open(Number(member.dataset.r80Row)); return; }
      const g = e.target.closest && e.target.closest("[data-r80-grp]");
      if (g) { const k = g.dataset.r80Grp, id = g.dataset.gid == null ? null : g.dataset.gid; S.grp = (S.grp.k === k && String(S.grp.id) === String(id)) || (k === "lead" && S.grp.k === "lead") ? { k: "all", id: null } : { k, id }; return tick(true); }
      const h = e.target.closest && e.target.closest("[data-r80-hist]"); if (h) { S.hist = h.dataset.r80Hist; return tick(true); }
      if (e.target.closest && e.target.closest("[data-r80-clear]")) { clearDesk(ws); const f = results().L[0]; S.refocus = f ? f.id : null; tick(true); return; }
      const c = e.target.closest && e.target.closest("[data-r80-col]");
      if (c) { PSORT = c.dataset.r80Col; const s = ws.querySelector("#people-sort"); if (s) s.value = PSORT; return tick(true); }
    });
    ws.addEventListener("focusin", e => {
      if (ws._details && e.target.matches(".r80-row")) ws._details.reveal(e.target);
    });
    ws.addEventListener("keydown", e => {
      const row = e.target.closest && e.target.closest(".r80-row"); if (!row) return;
      if (ws._finishRows && (e.key === "End" || (e.key === "ArrowDown" && !row.parentElement.nextElementSibling))) ws._finishRows();
      const li = row.parentElement, list = li.parentElement;
      const target = {ArrowDown:li.nextElementSibling,ArrowUp:li.previousElementSibling,Home:list.firstElementChild,End:list.lastElementChild};
      if (!Object.hasOwn(target,e.key)) return;
      e.preventDefault();
      const next = target[e.key]?.firstElementChild || row;
      const active = list.querySelector('.r80-row[tabindex="0"]');
      if (active && active !== next) active.tabIndex = -1;
      next.tabIndex = 0; next.focus();
      // Native focus scrolling ignores content covered by the sticky roster header.
      const head = ws.querySelector(".r80-head");
      if (head && next.getBoundingClientRect().top < head.getBoundingClientRect().bottom) {
        next.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
      }
    });
    return ws;
  }
  const COLS = [["name", "Colleague"], ["", "Party"], ["role", "Standing"], ["", "Wing"], ["trust", "Relationship"]];
  /* Interactive rebuilds (filter, sort, clear, search result) on a long roster show the first rows
     at once and append the rest over the next frames, so the click paints before the whole list is
     built. A fresh mount still renders in one pass (the off-screen skip in ch80.css handles it). */
  const NEXT_ROWS = 435;
  function detailObserver(rows, list, ch) {
    if (list.length < 32 || typeof IntersectionObserver !== "function") return null;
    const people = new Map(list.map(m => [String(m.id),m]));
    // Preserve every name and accessible description in the list. Materialize
    // the full visual columns before scrolling into view, or immediately on keyboard focus.
    const reveal = row => {
      if (!row || !rows.contains(row) || !row.hasAttribute("data-r80-lazy")) return;
      const m = people.get(row.dataset.r80Row);
      if (!m) return;
      observer.unobserve(row.parentElement);
      row.removeAttribute("data-r80-lazy");
      row.removeAttribute("aria-label");
      row.innerHTML = rowContent(m,ch);
    };
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) reveal(e.target.firstElementChild);
    }, {rootMargin:"224px 0px"});
    return {observer, reveal};
  }
  let fillSeq = 0, fillRaf = 0;
  function stopFill() { fillSeq++; if (fillRaf) cancelAnimationFrame(fillRaf); fillRaf = 0; }
  function update(dir, ws) {
    const d = results(ws), sel = typeof PRO !== "undefined" && PRO != null && who(PRO) && !who(PRO).P ? PRO : null;
    // A dossier change leaves the filters, membership and order intact.
    // Track it separately so opening or closing never sorts the chamber.
    const sig = sigOf(d);
    if (ws._r80Sig === sig && ws._r80Selected === sel) return;
    // results() already includes the current search. A sort or filter can
    // beat the debounce timer. Rebuilding again would detach the focused row.
    clearTimeout(searchTimer);
    const FIRST_ROWS = html.dataset.graphicsSprint === "1" ? Math.max(8, Math.ceil(window.innerHeight / 112)) : 12;
    ws._r80Sig = sig;
    ws._r80Selected = sel;
    ws._r80Ch = d.ch;
    const fresh = ws.dataset.r80Fresh === "1"; if (fresh) delete ws.dataset.r80Fresh;
    const ae = document.activeElement, keep = ae && ae.closest && ae.closest(".r80-ws") ? (ae.dataset.r80Row ? ["row", ae.dataset.r80Row] : ae.dataset.r80Col ? ["col", ae.dataset.r80Col] : ae.dataset.r80Grp ? ["grp", ae.dataset.r80Grp, ae.dataset.gid] : ae.dataset.r80Hist ? ["hist", ae.dataset.r80Hist] : null) : null;
    // Only rewrite a region when its markup actually changed: on a long roster every DOM write
    // costs a style/layout pass, so a filter or sort must not rebuild the rail or dossier needlessly.
    const cache = ws._r80Cache || (ws._r80Cache = {});
    const set = (k, v) => { const n = ws.querySelector(`[data-r80-dyn="${k}"]`); if (n && cache[k] !== v) { n.innerHTML = v; cache[k] = v; } return n; };
    chamberBanner(ws,d);
    // The left rail describes the whole chamber, independent of the
    // directory search, party, history and sort. Rebuild only on group changes
    // or a different membership/leadership snapshot within this mount.
    const railKey = JSON.stringify([d.key,S.grp,leadIds(d.ch),G.n.q]);
    if (cache.railKey !== railKey) {
      set("rail", railHtml(d));
      set("panel", committeeBrief(d));
      cache.railKey = railKey;
    }
    const c = cnt(d.L);
    set("dist", `<small>Showing</small>${splitBar(c)}<small>${c.D} D · ${c.R} R${c.I ? " · " + c.I + " I" : ""}</small>`);
    ws.querySelectorAll("[data-r80-hist]").forEach(b => { const v = String(b.dataset.r80Hist === S.hist); if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v); });
    ws.querySelectorAll(".people-tabs button").forEach(b => {
      const on = (typeof CHALL !== "undefined" ? CHALL : []).find(x => CHN[x] === (b.textContent || "").trim()) === d.ch;
      if (b.classList.contains("on") !== on) b.classList.toggle("on", on);
    });
    const st = ws.querySelector("#r80-status"), stTxt = `${d.L.length} of ${d.all.length} colleagues${filtersOn() ? " match" : ""} · ${(CHN[d.ch] || "")}`;
    if (st.textContent !== stTxt) st.textContent = stTxt;
    const cols = ws.querySelector(".r80-cols");
    if (!cols.children.length) cols.innerHTML = COLS.map(([k, t]) => k ? `<button type="button" data-r80-col="${k}" class="${PSORT === k ? "on" : ""}" aria-pressed="${PSORT === k}">${t}</button>` : `<span>${t}</span>`).join("");
    else COLS.forEach(([k], idx) => { if (!k) return; const b = cols.children[idx]; const on = PSORT === k; if (b.className !== (on ? "on" : "")) b.className = on ? "on" : ""; if (b.getAttribute("aria-pressed") !== String(on)) b.setAttribute("aria-pressed", String(on)); });
    // Build the replacement while detached. Discard the old siblings as
    // one subtree instead of tearing down each connected list item.

    const previousRows = ws.querySelector('[data-r80-dyn="rows"]');
    const rows = previousRows.cloneNode(false);
    rows.style.minHeight = "";
    const focusRow = b => { ws.querySelectorAll('.r80-row[tabindex="0"]').forEach(r => r.tabIndex = -1); b.tabIndex = 0; b.focus({ preventScroll: true }); };
    stopFill(); const tok = fillSeq;
    ws._finishRows = null;
    if (ws._details) ws._details.observer.disconnect();
    ws._details = detailObserver(rows,d.L,d.ch);
    const observer = ws._details && ws._details.observer;
    const observeDetails = () => {
      if (observer) for (const slot of rows.querySelectorAll("[data-r80-lazy]")) observer.observe(slot.parentElement);
    };
    let pendingFocus = null;
    if (!d.L.length) { rows.innerHTML = `<li>${emptyHtml(d)}</li>`; }
    else if (fresh) { rows.innerHTML = d.L.map((m, i) => rowHtml(m, d.ch, sel, i, !!observer && i>=FIRST_ROWS, d.seats)).join(""); observeDetails(); }
    else {
      const L = d.L, make = (from, to, selected = sel) => { let h = ""; for (let i = from; i < to; i++) h += rowHtml(L[i], d.ch, selected, i, !!observer && i>=FIRST_ROWS, d.seats); return h; };
      if (L.length <= FIRST_ROWS) { rows.innerHTML = make(0, L.length); }
      else {
        // Keep the scroll range stable while the tail is being inserted.
        if (html.dataset.ch92 && L.length>=32) rows.style.minHeight = L.length*112+"px";
        rows.innerHTML = make(0, FIRST_ROWS);
        let next = FIRST_ROWS;
        // Append the rest after the first painted frame so the first rows show at once.
        const later = () => { fillRaf = requestAnimationFrame(more); };
        const more = () => {
          fillRaf = 0; if (tok !== fillSeq || !rows.isConnected) return;
          const end = Math.min(L.length, next + NEXT_ROWS);
          rows.insertAdjacentHTML("beforeend", make(next, end, ws._r80Selected));
          observeDetails();
          next = end;
          if (pendingFocus) { const f = rows.querySelector(pendingFocus); if (f) { focusRow(f); pendingFocus = null; } }
          if (next < L.length) fillRaf = requestAnimationFrame(later);
          else {ws._finishRows = null; rows.style.minHeight="";}
        };
        ws._finishRows = () => {
          if (fillRaf) cancelAnimationFrame(fillRaf);
          more();
        };
        fillRaf = requestAnimationFrame(later);
      }
    }
    previousRows.replaceWith(rows);
    /* The dossier slot keeps the empty hint (hidden while a dossier is open) next to the drawer.
       Closing toggles the hidden attribute and parks the drawer instead of removing nodes, so the
       close stays off the childList observers and the roster is never rebuilt. */
    const slot = ws.querySelector('[data-r80-dyn="doss"]'), ext = extDrawer(), sm = sel != null ? who(sel) : null;
    const eh = emptyDossier(d);
    let hint = slot.querySelector(".r80-nodoss");
    if (!hint) { slot.insertAdjacentHTML("afterbegin", eh); cache.doss = eh; hint = slot.querySelector(".r80-nodoss"); }
    else if (cache.doss !== eh) { hint.outerHTML = eh; cache.doss = eh; hint = slot.querySelector(".r80-nodoss"); }
    let dr = slot.querySelector(".drawer");
    if (sm && (ext || dr)) {
      if (ext || !(dr && slot.dataset.r80Sel === String(sm.id))) {
        const parked = slot.querySelector(".r80-drawer-parked"); if (parked) parked.remove();
        if (dr) { dr.remove(); dr = null; }
        if (ext) { slot.append(ext); dr = slot.querySelector(".drawer"); }
        if (dr) {
          dr.hidden = false; dr.setAttribute("role", "region"); dr.removeAttribute("aria-modal"); dr.setAttribute("aria-label", "Pinned dossier: " + sm.nm);
          let gl = slot.querySelector(".r80-glance"); if (gl) gl.remove(); const idn = dr.querySelector(".profile-identity"); if (idn) idn.insertAdjacentHTML("afterend", glanceHtml(sm, d.ch)); else dr.insertAdjacentHTML("afterbegin", glanceHtml(sm, d.ch));
        }
      }
      if (dr) {
        dr.hidden = false;
        if (hint) hint.hidden = true;
        setPinned(slot, true); slot.dataset.r80Sel = String(sm.id); release();
      } else {
        if (hint) hint.hidden = false;
        setPinned(slot, false); delete slot.dataset.r80Sel;
      }
    } else {
      if (dr) { dr.classList.remove("drawer"); dr.classList.add("r80-drawer-parked"); dr.hidden = true; }
      if (hint) hint.hidden = false;
      setPinned(slot, false); delete slot.dataset.r80Sel;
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
      if (b && b.dataset.r80Row) focusRow(b); else if (b && b !== document.activeElement) b.focus({ preventScroll: true }); else if (keep[0] === "row" && fillRaf) pendingFocus = q;
    }
  }
  function clearDesk(ws) {
    PPF = "all"; PRF = "all"; PSORT = "role"; PQ = ""; S.hist = "all"; S.grp = { k: "all", id: null };
    for (const [sel, v] of [["#people-search", ""], ["#people-party", "all"], ["#people-trust", "all"], ["#people-sort", "role"]]) { const c = ws.querySelector(sel); if (c && c.value !== v) c.value = v; }
  }
  /* Close the pinned dossier in place: clear PRO and remove the drawer without render(), so the
     roster keeps its scroll position, rows and focus. Sync the desk signature so the next tick
     is a no-op instead of rebuilding the list. */
  function setPinned(slot, pinned) {
    slot.dataset.mode = pinned ? "drawer" : "empty";
    slot.closest(".r80-grid").toggleAttribute("data-r80-pinned", pinned);
  }
  function closeDesk(ws) {
    const slot = ws.querySelector('[data-r80-dyn="doss"]'), dr = slot && slot.querySelector(".drawer"), hint = slot && slot.querySelector(".r80-nodoss");
    if (!dr || !hint) { if (typeof closeDw === "function") closeDw(); return; }
    const id = slot.dataset.r80Sel;
    // Focus the row before changing the DOM: focus() flushes pending layout, so do it while the
    // layout is clean; then the drawer and selection updates do not block the next paint.
    const b = id != null ? ws.querySelector(`[data-r80-row="${id}"]`) : null;
    if (b) {
      if (b.tabIndex !== 0) {
        const tabbable = ws.querySelectorAll('.r80-row[tabindex="0"]');
        for (const r of tabbable) if (r !== b) r.tabIndex = -1;
        b.tabIndex = 0;
      }
      if (document.activeElement !== b) b.focus({ preventScroll: true });
    } else if (dr.contains(document.activeElement)) {
      // The selected row may not exist yet after a sort, or may be filtered out.
      // Return focus to the active sort control, not the body when the drawer hides.
      const fallback = ws.querySelector('.r80-cols button.on, .r80-row[tabindex="0"], [data-r80-clear]');
      if (fallback) fallback.focus({ preventScroll: true });
    }
    PRO = null;
    // Attribute-only changes: hide and park the drawer, show the hint, so no childList observer runs.
    dr.classList.remove("drawer"); dr.classList.add("r80-drawer-parked"); dr.hidden = true;
    hint.hidden = false;
    delete slot.dataset.r80Sel; setPinned(slot, false);
    ws.querySelectorAll(".r80-row.on").forEach(r => { r.classList.remove("on"); r.setAttribute("aria-pressed", "false"); });
    release();
    ws._r80Selected = null;
  }
  /* Open or change the pinned dossier in place: build the same drawer and glance, mark the row
     and focus it without rebuilding the screen or the roster. */
  function openDesk(ws, id) {
    const id2 = Number(id), m = who(id2);
    const slot = ws && ws.querySelector('[data-r80-dyn="doss"]'), hint = slot && slot.querySelector(".r80-nodoss");
    if (!m || !slot || !hint) { openPro(id); return; }
    if (slot.dataset.r80Sel === String(id2) && slot.querySelector(".drawer")) return;
    const rb = ws.querySelector(`[data-r80-row="${id2}"]`);
    // Focus the row while layout is clean, before the drawer changes the DOM.
    if (rb) {
      if (rb.tabIndex !== 0) {
        ws.querySelectorAll('.r80-row[tabindex="0"]').forEach(r => { if (r !== rb) r.tabIndex = -1; });
        rb.tabIndex = 0;
      }
      if (document.activeElement !== rb) rb.focus({ preventScroll: true });
    }
    ws.querySelectorAll(".r80-row.on").forEach(r => { if (r !== rb) { r.classList.remove("on"); r.setAttribute("aria-pressed", "false"); } });
    if (rb) { rb.classList.add("on"); rb.setAttribute("aria-pressed", "true"); }
    const tpl = document.createElement("template");
    tpl.innerHTML = `<div class="drawer" role="region" aria-label="Pinned dossier: ${safe(m.nm)}"><button type="button" class="x" aria-label="Close">×</button>${proH(m)}</div>`;
    const dr = tpl.content.firstElementChild, idn = dr.querySelector(".profile-identity");
    if (idn) idn.insertAdjacentHTML("afterend", glanceHtml(m, ws._r80Ch)); else dr.insertAdjacentHTML("afterbegin", glanceHtml(m, ws._r80Ch));
    const old = slot.querySelector(".drawer, .r80-drawer-parked"); if (old) old.remove();
    PRO = id2; HLP = 0; MNU = 0;
    hint.hidden = true; slot.append(dr);
    setPinned(slot, true); slot.dataset.r80Sel = String(id2);
    release();
    ws._r80Selected = id2;
  }
  function tick(force) {
    const dir = document.querySelector("main.view[data-screen='People'] .people-directory"); if (!dir) return;
    if (!dir.querySelector(".r80-ws")) mount(dir);
    const ws = dir.querySelector(".r80-ws"); if (force) ws._r80Sig = null; update(dir, ws);
  }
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
            if (typeof tab !== "undefined" && tab === "People" && document.querySelector("main.view[data-screen='People'] .r80-ws")) tick(false);
          }, 110);
        } else {
          clearTimeout(searchTimer); searchTyping = false; tick(false);
        }
        return;
      }
      return legacyRefresh.apply(this, arguments);
    };
  }
  // The desk owns these mutations. Re-sorting the chamber after each lazy
  // portrait or roster insertion competes with the next interaction.
  new MutationObserver(records => {
    if (raf || records.every(r => r.target.closest?.(".r80-ws"))) return;
    raf = requestAnimationFrame(() => { raf = 0; tick(false); });
  }).observe(document.body, { childList: true, subtree: true });
})();
