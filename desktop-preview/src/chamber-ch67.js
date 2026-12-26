"use strict";
// CH67 comparison-only desktop workspaces for Stories and Laws (V8.4.5). Default OFF: with no switch the page is exactly V8.4.4.
// Switches (independent of ?ch52, ?ch59, ?ch63): ?ch67s=A|B|off (Alt+Shift+J cycles off/A/B) for Stories,
//                                                ?ch67l=A|B|off (Alt+Shift+M cycles off/A/B) for Laws.
// Post-render DOM work only. It reads G and the production helpers (sxStatus, sxOptsH, sxCastH, sxPartH, D, badge, CH52 classifier);
// it never writes G, never calls rnd() or Math.random, never creates people, never touches storage or saves. Every action button is a
// production button (sxDo, sxOther, openPro, tab links) or a moved original node. Every dynamic string goes through esc().
// Law status is the CH52 (CH63-R1) classifier verbatim: CH52.lawCats / itemCat / itemWhy / lawBadge. Nothing is invented: a quarter
// shown is a stored field, and the record keeps no ruling dates, so none are shown.
(() => {
  const html = document.documentElement, qs = new URLSearchParams(location.search);
  const VARS = ["", "A", "B"], KEY = { s: "ch67s", l: "ch67l" };
  let obs = null, raf = 0, selL = null, LF = "all", LQ = "", selS = null;
  const have = () => !!(window.CH52 && typeof CH52.lawCats === "function" && typeof CH52.itemCat === "function" && typeof esc === "function");
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const E = s => esc(String(s == null ? "" : s));
  const Q = n => (typeof qlab === "function" ? qlab(n) : String(n));
  const go = (label, to) => { const b = el("button", "s ch67-go"); b.type = "button"; b.textContent = label; b.addEventListener("click", () => { try { tab = to; render(); } catch (e) {} }); return b; };
  const plural = (n, a, b) => n + " " + (n === 1 ? a : (b || a + "s"));
  const big = n => n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n * 100) / 100);

  // =============================================== STORIES =====================================================
  const kc = s => (typeof sxKc === "function" ? sxKc(s) : "#8a96a8");
  const cat = s => (SXC[s.k] || SXC.gen)[2];
  const where = s => s.k === "frc" ? "National" : s.sc === G.home ? "Your state" : sn(s.sc);
  const dueTxt = st => st.k !== "decide" ? "" : st.left <= 0 ? "Decide this quarter" : st.left === 1 ? "Decide by next quarter" : "Decide within " + st.left + " quarters";
  const last = s => s.log[s.log.length - 1] || {};
  const slotsTxt = () => { const e = document.querySelector(".dossier-slots"), m = e && /(\d+)\s*\/\s*(\d+)/.exec(e.textContent); return m ? m[1] + " of " + m[2] : String(G.cap); };
  function groups() {
    const open = sxOpen(), home = open.filter(s => s.sc === G.home), els = open.filter(s => s.sc !== G.home), closed = G.sx.st.filter(s => !s.open).slice(-4).reverse();
    const states = new Map(home.map(s => [s, sxStatus(s)]));
    const stt = s => states.get(s);
    return { states, home, els, closed, decide: home.filter(s => stt(s).k === "decide").sort((a, b) => stt(a).left - stt(b).left), wait: home.filter(s => stt(s).k === "wait"), read: home.filter(s => stt(s).k === "read") };
  }
  function counts(g) {
    return `<div class="ch67-counts" role="group" aria-label="Situation summary"><span><b>${g.decide.length}</b> need${g.decide.length === 1 ? "s" : ""} a decision</span><span><b>${g.home.length}</b> local</span><span><b>${g.els.length}</b> elsewhere</span><span><b>${E(slotsTxt())}</b> actions left this quarter</span></div>`;
  }
  function cast(s) { const c = sxCastH(s); return c ? `<div class="ch67-sec"><div class="ch67-h">People and institutions</div><div class="cast cast-strip">${c}</div></div>` : ""; }
  function weigh(s) {
    if (!(s.open && s.sc !== G.home && G.off >= 0)) return "";
    return s.oth ? `<p class="m"><small>You have weighed in.</small></p>` : `<div class="dec" style="--k:${kc(s)}"><b>Not your state, but you can weigh in</b><div class="opts"><button class="s" onclick="sxOther(${s.id},'call')">Call the governor (1 slot)</button> <button class="s" onclick="sxOther(${s.id},'say')">Make a statement</button></div></div>`;
  }
  function chron(s) {
    const rows = s.log.slice().reverse().map(e => `<li class="${e.y ? "you" : ""}"><time>${E(e.d || Q(e.q))}</time><span>${E(e.t)}${e.y ? " <em>(your move)</em>" : ""}</span></li>`).join("");
    return `<ol class="ch67-chron">${rows}<li class="origin"><time>${E(Q(s.q))}</time><span>Opened: ${E(s.why)}</span></li></ol>`;
  }
  function brief(s) {
    const st = sxStatus(s), l = last(s), a = st.a;
    const happened = l.t ? `<div class="ch67-sec"><div class="ch67-h">What happened</div><p><small class="m">${E(l.d || Q(G.n.q))}</small> ${E(l.t)}</p></div>` : "";
    const stake = a ? `<div class="ch67-sec"><div class="ch67-h">What is at stake</div><p>${E(a.why)}</p></div>` : s.stakes ? `<div class="ch67-sec"><div class="ch67-h">Why it matters</div><p>${E(s.stakes)}</p></div>` : "";
    const prior = s.prior ? `<aside class="ch67-sec"><div class="ch67-h">Earlier case, same participants</div><p><b>${E(s.prior.t)}</b> <small class="m">${E(Q(s.prior.end))} · ${E(s.prior.out)}</small></p></aside>` : "";
    return happened + stake + cast(s) + prior;
  }
  function empty(g) {
    const nb = (G.bills || []).length, nx = (() => { try { const e = calendar().find(x => x.k === "elect"); return e ? e.t + " · " + e.lab : ""; } catch (err) { return ""; } })();
    const box = el("div", "ch67-empty");
    box.innerHTML = `<h3>No situation in ${E(sn(G.home))} is open</h3><p>Nothing is waiting on you and no file is being tracked. New files open when the economy, courts, agencies or other people create them; advance a quarter to see what develops.</p><ul><li>${plural(nb, "bill is", "bills are")} before the legislature.</li><li>${E(slotsTxt())} actions are available this quarter.</li>${nx ? `<li>Next election: ${E(nx)}.</li>` : ""}<li>${plural(g.els.length, "file is", "files are")} open elsewhere in the country; ${plural(g.closed.length, "file closed", "files closed")} recently.</li></ul>`;
    const row = el("div", "ch67-actions"); row.append(go("Open the Chamber", "Legislature"), go("Draft a bill", "Draft"), go("Meet colleagues", "People")); box.append(row);
    return box;
  }
  const moved = (orig, sel) => { const n = orig.querySelector(sel); return n || null; };

  // ---- Stories A: case workbench (list of files on the left, the selected file worked on the right)
  function projectTrack(s) {
    if (s.k !== "prj" || !s.open) return "";
    const labels = ["Permits","Funding","Opposition","Opening"];
    return `<ol class="ch67-progress" aria-label="Community project progress">${labels.map((label,i) =>
      `<li ${i===s.stg?'aria-current="step"':""} class="${i<s.stg?"past":""}">${i<s.stg?"✓":i+1} ${label}</li>`).join("")}</ol>`;
  }

  function storiesA(main, orig) {
    const g = groups(), ws = el("div", "ch67-ws ch67-sa");
    const all = [...g.decide, ...g.wait, ...g.read, ...g.els, ...g.closed];
    let sel = SXV != null ? G.sx.st.find(s => s.id === SXV) : null;
    if (!sel) sel = g.decide[0] || g.home[0] || null;
    ws.innerHTML = `<div class="ch67-bar"><div><small class="ch67-kick">Briefing room · ${E(Q(G.n.q))}</small></div>${counts(g)}</div>`;
    const body = el("div", "ch67-sa-body"), list = el("nav", "ch67-list"); list.setAttribute("aria-label", "Files");
    const row = (s, st) => { const stt = g.states.get(s) || sxStatus(s), b = el("button", "ch67-file" + (sel && sel.id === s.id ? " on" : ""));
      b.type = "button"; b.style.setProperty("--k", kc(s)); if (sel && sel.id === s.id) b.setAttribute("aria-current", "true");
      b.innerHTML = `<small>${E(cat(s))} · ${E(where(s))}</small><b>${E(s.t || "")}</b><span class="${stt.k}">${E(stt.k === "decide" ? dueTxt(stt) : stt.k === "wait" ? "Awaiting response" : stt.k === "outcome" ? "Closed " + Q(s.end) : s.sc === G.home ? "Briefing" : "Following")}</span>`;
      b.addEventListener("click", () => { SXV = s.id; render(); }); return b; };
    const sect = (title, arr) => { if (!arr.length) return; const h = el("h3", "", E(title) + " <i>" + arr.length + "</i>"); list.append(h); arr.forEach(s => list.append(row(s))); };
    sect("Needs your decision", g.decide); sect("Open in " + sn(G.home), [...g.wait, ...g.read]); sect("Elsewhere", g.els); sect("Recently closed", g.closed);
    if (!all.length) list.append(el("p", "m", "No files yet."));
    const pane = el("section", "ch67-pane"); pane.setAttribute("aria-label", "Selected file");
    if (!g.home.length) pane.append(empty(g));
    if (sel) {
      const st = g.states.get(sel) || sxStatus(sel), c = el("article", "ch67-case"); c.style.setProperty("--k", kc(sel));
      c.innerHTML = `<header><small>${E(cat(sel))} · ${E(where(sel))} · opened ${E(Q(sel.q))}${sel.open ? "" : " · closed " + E(Q(sel.end))}</small><h2>${E(sel.t || "")}</h2><span class="stamp ${sel.open ? "" : "res"}">${E(st.stamp)}</span></header>
        ${projectTrack(sel)}<div class="ch67-decide">${sel.open ? sxDecH(sel) : `<p class="m">This file is closed. The record is below.</p>`}${weigh(sel)}${typeof sxHomeH === "function" ? sxHomeH(sel) : ""}</div>
        <div class="ch67-two"><div class="ch67-brief">${brief(sel)}${sxPartH(sel)}</div><div class="ch67-time"><h3>Chronology</h3>${chron(sel)}</div></div>`;
      pane.append(c);
    }
    body.append(list, pane); ws.append(body);
    const more = el("details", "ch67-more"); more.append(el("summary", "", "In the papers, elsewhere, and who remembers you"));
    const papers = moved(orig, ".story-columns > div:last-child"); if (papers) more.append(papers);
    ws.append(more); return ws;
  }

  // ---- Stories B: agenda (what is due, with the decision options on the card; world chronology alongside)
  function storiesB(main, orig) {
    const g = groups(), ws = el("div", "ch67-ws ch67-sb");
    ws.innerHTML = `<div class="ch67-bar"><div><small class="ch67-kick">Agenda · ${E(Q(G.n.q))}</small></div>${counts(g)}</div>`;
    const body = el("div", "ch67-sb-body"), agenda = el("section", "ch67-agenda"); agenda.setAttribute("aria-label", "Agenda");
    const card = (s, open) => { const st = g.states.get(s) || sxStatus(s), a = el("article", "ch67-card " + st.k); a.dataset.caseId = s.id; a.style.setProperty("--k", kc(s));
      a.innerHTML = `<header><small>${E(cat(s))} · ${E(where(s))}</small><span class="stamp ${s.open ? "" : "res"}">${E(st.stamp)}</span></header><h3>${E(s.t || "")}</h3>${projectTrack(s)}${last(s).t ? `<p class="ch67-now"><small class="m">${E(last(s).d || "")}</small> ${E(last(s).t)}</p>` : ""}${st.k === "decide" ? `<div class="ch67-due">${E(dueTxt(st))}</div>` + sxDecH(s) : ""}${st.k === "wait" ? `<p class="m">You have made your move. The people involved will respond.</p>` : ""}${weigh(s)}`;
      const d = el("details", "ch67-rec"); if (open) d.open = true; d.innerHTML = `<summary>The file: people, stakes, record</summary>${brief(s)}${sxPartH(s)}<h4>Chronology</h4>${chron(s)}`; a.append(d); return a; };
    const lane = (title, note, arr, open) => { if (!arr.length) return; const l = el("div", "ch67-lane"); l.append(el("h3", "", E(title) + " <small>" + E(note) + "</small>")); arr.forEach(s => l.append(card(s, open))); agenda.append(l); };
    lane("Decide", "a live choice with a real cost", g.decide, false); lane("Awaiting response", "you have acted", g.wait, false); lane("Briefings", "nothing to decide now", g.read, false);
    if (!g.home.length) agenda.append(empty(g));
    if (g.els.length) { const l = el("div", "ch67-lane"); l.append(el("h3", "", "Elsewhere <small>other states and the nation</small>")); g.els.forEach(s => l.append(card(s, false))); agenda.append(l); }
    if (g.closed.length) { const l = el("details", "ch67-lane ch67-closed"); l.append(el("summary", "", "Recently closed (" + g.closed.length + ")")); g.closed.forEach(s => l.append(card(s, false))); agenda.append(l); }
    // world chronology: every stored log entry of every file, newest first (stored quarter numbers only)
    const ev = []; for (const s of G.sx.st) for (const e of s.log) ev.push({ q: e.q, s, e });
    ev.sort((a, b) => b.q - a.q || b.s.id - a.s.id); const feed = el("aside", "ch67-feed"); feed.setAttribute("aria-label", "Chronology of all files");
    feed.append(el("h3", "", "Chronology <small>all files, newest first</small>"));
    const ol = el("ol"); ev.slice(0, 14).forEach(x => { const li = el("li", x.e.y ? "you" : ""); li.style.setProperty("--k", kc(x.s)); li.innerHTML = `<time>${E(x.e.d || Q(x.q))}</time><b>${E(x.s.t || "")}</b><span>${E(x.e.t)}</span>`; ol.append(li); });
    feed.append(ol); if (!ev.length) feed.append(el("p", "m", "No development has been recorded yet."));
    const more = el("details", "ch67-more"); more.append(el("summary", "", "In the papers and who remembers you")); const papers = moved(orig, ".story-columns > div:last-child"); if (papers) more.append(papers);
    feed.append(more);
    body.append(agenda, feed); ws.append(body); return ws;
  }

  // =============================================== LAWS ========================================================
  const KS = ["inforce", "sched", "susp", "struck", "repealed", "ended", "carried", "unres"];
  const lab = k => k === "mixed" ? "Mixed" : k === "all" ? "All laws" : CH52.lawBadge(null, [k]);
  const DESC = { inforce: "taking effect now", sched: "starts in a later quarter", susp: "paused by a court", struck: "struck by a court", repealed: "repealed or canceled", ended: "expired or ended", carried: "repeal that has run", unres: "cause not recorded" };
  function lawsData() {
    const h = G.S[G.home]; return [...(h.laws || [])].reverse().map(L => { const cats = CH52.lawCats(L); return { L, cats, badge: CH52.lawBadge(L, cats) }; });
  }
  const chip = (k, txt) => `<em class="ch67-chip" data-k="${E(k)}">${E(txt)}</em>`;
  const lvl = L => L.fed || /^\[Federal\]/.test(L.title) ? "Federal law" : "State law";
  function provs(l) {
    const h = G.S[G.home], L = l.L;
    return L.items.map(it => { const c = CH52.itemCat(L, it), why = CH52.itemWhy(L, it);
      const when = [it.st === "pending" && it.start != null ? "starts " + Q(it.start) : "", it.end != null && it.st !== "ended" ? "until " + Q(it.end) : ""].filter(Boolean).join(" · ");
      const applied = lawRecordBoundedNote(it), out = Object.keys(it.out || {}).map(k => (OUTL[k] || k) + " " + big(it.out[k])).join(" · ") || (applied ? "no other outcomes recorded" : "no measurable outcomes yet");
      const cases = (it.blk || []).map(x => "case #" + x.c + (x.m === "void" ? " (struck)" : " (paused)")).join(", ");
      return `<li class="ch67-prov" data-k="${c}"><div class="ch67-ptop">${chip(c, lab(c))}<span class="ch67-kind">${badge(it.p)}</span>${when ? `<small class="ch67-when">${E(when)}</small>` : ""}</div><p>${D(it.p, h, it.fed)}</p>${why ? `<small class="ch67-why">${E(why)}</small>` : ""}${applied ? `<small class="law-record-applied">${E(applied)}</small>` : ""}<small class="ch67-out">${E(out)}${cases ? " · court record: " + E(cases) : ""}</small></li>`; }).join("");
  }
  function history(l) {
    const L = l.L, ev = [`<li><time>${E(Q(L.q))}</time><span>Enacted as a ${E(lvl(L).toLowerCase())}${L.ord ? "; created by executive order" : ""}.</span></li>`];
    L.items.forEach((it, i) => { const nm = "Provision " + (i + 1);
      if (it.start != null && it.start > L.q) ev.push(`<li><time>${E(Q(it.start))}</time><span>${nm} ${it.st === "pending" ? "is scheduled to start" : "was scheduled to start"}.</span></li>`);
      if (it.end != null) ev.push(`<li><time>${E(Q(it.end))}</time><span>${nm} ${it.end <= G.n.q ? "ended or was due to end" : "is due to end"}.</span></li>`);
      (it.blk || []).forEach(x => ev.push(`<li><time>court</time><span>${nm}: case #${E(x.c)} ${x.m === "void" ? "struck it down" : "paused it"}. The record keeps no ruling date.</span></li>`)); });
    ev.push(`<li class="ch67-now"><time>${E(Q(G.n.q))}</time><span>Now: ${E(l.badge)}.</span></li>`);
    return `<ol class="ch67-hist">${ev.join("")}</ol>`;
  }
  function lawDetail(l) {
    const d = el("section", "ch67-detail"); d.dataset.id = l.L.id; d.hidden = true; d.setAttribute("aria-label", l.L.title);
    d.innerHTML = `<header><small>${E(lvl(l.L))} · enacted ${E(Q(l.L.q))}${l.L.ord ? " · executive order" : ""}</small><h2>${E(l.L.title)}</h2><div>${l.cats.length ? l.cats.map(k => chip(k, lab(k))).join(" ") : chip("none", "No provisions")}</div></header><h3>Provisions (${l.L.items.length})</h3><ul class="ch67-provs">${provs(l)}</ul><h3>History in the record</h3>${history(l)}`;
    const row = el("div", "ch67-actions"); row.append(go("Draft a repeal or amendment", "Draft"), go("Open the Legislature", "Legislature")); if (l.cats.some(k => k === "susp" || k === "struck")) row.append(go("Open the Courts", "Courts")); d.append(row);
    return d;
  }
  function controls(data) {
    const n = k => data.filter(l => l.cats.includes(k)).length, mixed = data.filter(l => l.cats.length > 1).length, w = el("div", "ch67-controls");
    const chips = [["all", data.length]].concat(KS.map(k => [k, n(k)])).concat([["mixed", mixed]]);
    w.innerHTML = `<label class="ch67-search"><span>Search the lawbook</span><input id="ch67-q" type="search" data-k="ch67-q" autocomplete="off" placeholder="Title, provision, status, case no." value="${E(LQ)}"></label><div class="ch67-chips" role="group" aria-label="Filter laws by status">${chips.map(([k, c]) => `<button type="button" class="ch67-fc" data-f="${k}" aria-pressed="${LF === k}" ${c || k === "all" ? "" : "disabled"} data-t="${E(lab(k) + (DESC[k] ? ": " + DESC[k] : ""))}"><span>${E(lab(k))}</span><b>${c}</b></button>`).join("")}</div><p class="m ch67-count" role="status" aria-live="polite"></p>`;
    return w;
  }
  const hay = (l, d) => (l.L.title + " " + l.badge + " " + Q(l.L.q) + " " + lvl(l.L) + " " + d.textContent).toLowerCase();
  function wire(ws, data, lazyDetails = false) {
    const rows = [...ws.querySelectorAll("[data-law]")], dets = new Map([...ws.querySelectorAll(".ch67-detail")].map(d => [d.dataset.id, d]));
    const byId = new Map(data.map(l => [String(l.L.id), l])), rowById = new Map(rows.map(r => [r.dataset.law,r]));
    // Search indexes the exact same detail text, but inactive details never
    // need to be attached to the live document or retained between selections.
    const hs = new Map();
    for (const l of data) {
      const id=String(l.L.id), detail=dets.get(id)||(lazyDetails?lawDetail(l):rowById.get(id));
      hs.set(id, hay(l, detail));
    }
    const detailWrap=lazyDetails?ws.querySelector(".ch67-detail-wrap"):null;
    let mountedId=null;
    const count = ws.querySelector(".ch67-count"), sub = ws.querySelectorAll(".ch67-group");
    function apply() {
      const q = LQ.trim().toLowerCase(); let shown = 0, firstId = null;
      for (const r of rows) { const l = byId.get(r.dataset.law), ok = (LF === "all" || (LF === "mixed" ? l.cats.length > 1 : l.cats.includes(LF))) && (!q || hs.get(r.dataset.law).includes(q)); r.hidden = !ok; if (ok) { shown++; if (!firstId) firstId = r.dataset.law; } }
      for (const g of sub) g.hidden = ![...g.querySelectorAll("[data-law]")].some(r => !r.hidden);
      if (selL == null || !rows.some(r => r.dataset.law === String(selL) && !r.hidden)) selL = firstId;
      for (const r of rows) { const on = String(selL) === r.dataset.law; r.classList.toggle("on", on); if (r.matches("button")) r.setAttribute("aria-pressed", on); if (r.matches("details.ch67-law") && ws.classList.contains("ch67-lb") && q && !r.hidden && shown <= 6) r.open = true; }
      if(detailWrap){
        const id=selL==null?null:String(selL);
        if(id!==mountedId){
          const l=id==null?null:byId.get(id);
          if(l){const d=lawDetail(l);d.hidden=false;detailWrap.replaceChildren(d)}
          else detailWrap.replaceChildren();
          mountedId=id;
        }
      }else dets.forEach((d, id) => { d.hidden = String(selL) !== id; });
      for (const b of ws.querySelectorAll(".ch67-fc")) b.setAttribute("aria-pressed", b.dataset.f === LF);
      if (count) count.textContent = "Showing " + shown + " of " + data.length + " law" + (data.length === 1 ? "" : "s") + (LF === "all" ? "" : " · status: " + lab(LF)) + (q ? " · search: “" + LQ.trim() + "”" : "");
      const none = ws.querySelector(".ch67-none"); if (none) none.hidden = shown > 0;
    }
    ws.querySelector("#ch67-q").addEventListener("input", e => { LQ = e.target.value; apply(); });
    for (const b of ws.querySelectorAll(".ch67-fc")) b.addEventListener("click", () => { LF = LF === b.dataset.f && b.dataset.f !== "all" ? "all" : b.dataset.f; apply(); });
    for (const r of rows) if (r.matches("button")) r.addEventListener("click", () => { selL = r.dataset.law; apply(); });
    for (const r of rows) if (r.matches("details")) r.addEventListener("toggle", () => { if (r.open) { selL = r.dataset.law; for (const x of rows) if (x !== r && x.matches("details") && x.open) x.open = false; } });
    apply();
  }
  function outcomes(orig) {
    const secs = [...orig.querySelectorAll(":scope > section.policy-portfolio")]; if (!secs.length) return null;
    const d = el("details", "ch67-more"); d.append(el("summary", "", "Measured outcomes and laws passed without you")); secs.forEach(s => d.append(s)); return d;
  }
  function emptyLaws(orig) {
    const nb = (G.bills || []).length, w = el("div", "ch67-empty");
    w.innerHTML = `<h3>The lawbook is empty</h3><p>No law is in force in ${E(sn(G.home))} under this career. ${plural(nb, "bill is", "bills are")} before the legislature now. A law appears here once one is enacted, with each provision, its measured effects and any court challenge.</p><h4>How a provision is labeled</h4><dl>${KS.map(k => `<dt>${chip(k, lab(k))}</dt><dd>${E(DESC[k])}</dd>`).join("")}</dl>`;
    const row = el("div", "ch67-actions"); row.append(go("Draft a bill", "Draft"), go("See bills in the Chamber", "Legislature")); w.append(row); return w;
  }

  // ---- Laws A: register (table with compact status controls; the selected law's provisions and history alongside)
  function lawsA(main, orig) {
    const data = lawsData(), ws = el("div", "ch67-ws ch67-la");
    ws.innerHTML = `<div class="ch67-bar"><div><small class="ch67-kick">The lawbook · ${E(sn(G.home))}</small></div></div>`;
    if (!data.length) { ws.append(emptyLaws(orig)); const o = outcomes(orig); if (o) ws.append(o); return ws; }
    ws.append(controls(data));
    const body = el("div", "ch67-la-body"), reg = el("div", "ch67-reg"); reg.setAttribute("role", "group"); reg.setAttribute("aria-label", "Laws");
    reg.append(el("div", "ch67-reg-head", "<span>Law</span><span>Enacted</span><span>Level</span><span>Status</span>"));
    data.forEach(l => { const b = el("button", "ch67-row"); b.type = "button"; b.dataset.law = l.L.id;
      b.innerHTML = `<span class="ch67-t">${E(l.L.title)}${l.L.ord ? " <small>(order)</small>" : ""}</span><span>${E(Q(l.L.q))}</span><span>${E(lvl(l.L).replace(" law", ""))}</span><span>${l.cats.length ? l.cats.map(k => chip(k, lab(k))).join(" ") : chip("none", "No provisions")}${l.cats.length > 1 ? "" : ""}</span>`; reg.append(b); });
    reg.append(el("p", "m ch67-none", "No law matches. Clear the search or choose All laws.")); reg.querySelector(".ch67-none").hidden = true;
    const det = el("div", "ch67-detail-wrap");
    // The eager path is retained only as a paired browser benchmark control.
    const lazyDetails=!window.__ch152EagerLawbook;
    if(!lazyDetails)data.forEach(l => det.append(lawDetail(l)));
    body.append(reg, det); ws.append(body); const o = outcomes(orig); if (o) ws.append(o); queueMicrotask(() => wire(ws, data, lazyDetails)); return ws;
  }

  // ---- Laws B: statute book (chapters by year, each law an expandable entry; provisions in place)
  function lawsB(main, orig) {
    const data = lawsData(), ws = el("div", "ch67-ws ch67-lb");
    ws.innerHTML = `<div class="ch67-bar"><div><small class="ch67-kick">The lawbook · ${E(sn(G.home))}</small></div></div>`;
    if (!data.length) { ws.append(emptyLaws(orig)); const o = outcomes(orig); if (o) ws.append(o); return ws; }
    const ctl = controls(data), body = el("div", "ch67-lb-body"), rail = el("nav", "ch67-rail"); rail.setAttribute("aria-label", "Statute book");
    const book = el("div", "ch67-book"), yr = L => (Q(L.q).match(/\d{4}/) || ["Undated"])[0], ys = [...new Set(data.map(l => yr(l.L)))];
    for (const y of ys) { const g = el("section", "ch67-group"); g.append(el("h3", "", "Enacted " + E(y)));
      data.filter(l => yr(l.L) === y).forEach(l => { const d = el("details", "ch67-law"); d.dataset.law = l.L.id;
        d.innerHTML = `<summary><span class="ch67-t">${E(l.L.title)}</span><span class="ch67-meta">${E(Q(l.L.q))} · ${E(lvl(l.L))}</span><span class="ch67-st">${l.cats.length ? l.cats.map(k => chip(k, lab(k))).join(" ") : chip("none", "No provisions")}</span></summary><ul class="ch67-provs">${provs(l)}</ul><h4>History in the record</h4>${history(l)}`;
        const row = el("div", "ch67-actions"); row.append(go("Draft a repeal or amendment", "Draft"), go("Open the Legislature", "Legislature")); if (l.cats.some(k => k === "susp" || k === "struck")) row.append(go("Open the Courts", "Courts")); d.append(row);
        g.append(d); }); book.append(g); }
    book.append(el("p", "m ch67-none", "No law matches. Clear the search or choose All laws.")); book.querySelector(".ch67-none").hidden = true;
    // the rail carries the controls; the chips stay a vertical list of the same buttons
    ctl.classList.add("ch67-rail-controls"); rail.append(ctl);
    const o = outcomes(orig); if (o) rail.append(o);
    body.append(rail, book); ws.append(body);
    // wire() looks for .ch67-detail panels; B has none, so give it an empty set via a hidden holder
    queueMicrotask(() => wire(ws, data)); return ws;
  }

  // =============================================== mount =======================================================
  function mount(main, fn) {
    if (main.querySelector(":scope > .ch67-ws")) return;
    const scene = main.querySelector(":scope > header.scene"), orig = el("div", "ch67-orig"); orig.hidden = true;
    for (const c of [...main.children]) if (c !== scene) orig.append(c);
    let ws; try { ws = fn(main, orig); } catch (e) { if (console.warn) console.warn("CH67 failed; V8.4.4 shown.", e); for (const c of [...orig.children]) main.append(c); return; }
    // The Laws and Stories overviews (cpLawsH, cpStoriesH) are drawn into the tab HTML before CH67 mounts.
    // They must show in the active workspace, not stay hidden inside the original view. Move the one node;
    // it leaves .ch67-orig after the move, so later decoration passes cannot mount it twice.
    const overview = orig.querySelector(".cp-laws, .cp-stories");
    if (overview) {
      for (const tile of overview.querySelectorAll(".cps-card[data-story-id]")) {
        const id = Number(tile.dataset.storyId);
        const link = el("button","ch67-open-file");
        link.type = "button";
        link.setAttribute("aria-label","Open file: " + tile.querySelector("b").textContent);
        link.addEventListener("click", () => {
          if (tab !== "Stories" || !G.sx.st.some(s => s.id === id && s.open)) return;
          if (fn === storiesA) { link.blur(); SXV = id; render(); decorate(); }
          requestAnimationFrame(() => {
            if (tab !== "Stories") return;
            const target = document.querySelector(fn === storiesA ? ".ch67-sa .ch67-case" : `.ch67-sb [data-case-id="${id}"]`);
            if (target) {
              target.tabIndex = -1;
              target.focus({preventScroll:true});
              target.scrollIntoView({block:"nearest"});
            }
          });
        });
        tile.append(link);
      }
      const bar = ws.querySelector(".ch67-bar");
      if (bar) bar.after(overview); else ws.prepend(overview);
    }
    main.append(ws, orig);
  }
  function decorate() {
    if (obs) obs.disconnect();
    try {
      const main = document.getElementById("main-content"), t = main && main.dataset.screen;
      if (main && typeof G !== "undefined" && G && G.me && have()) {
        const vs = html.dataset.ch67s, vl = html.dataset.ch67l;
        if (t === "Stories" && G.sx && vs) { html.dataset.ch67on = "1"; mount(main, vs === "B" ? storiesB : storiesA); }
        else if (t === "Laws" && vl) { html.dataset.ch67on = "1"; mount(main, vl === "B" ? lawsB : lawsA); }
        else html.removeAttribute("data-ch67on");
      }
    } finally { if (obs && document.body) obs.observe(document.body, { childList: true, subtree: true }); }
  }
  function setV(k, v) {
    const a = "data-" + KEY[k]; if (v === "A" || v === "B") html.setAttribute(a, v); else html.removeAttribute(a);
    try { if (typeof render === "function" && typeof G !== "undefined" && G && G.me) render(); } catch (e) {} decorate();
  }
  obs = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; decorate(); }); });
  const cyc = k => setV(k, VARS[(VARS.indexOf(html.getAttribute("data-" + KEY[k]) || "") + 1) % 3]);
  addEventListener("keydown", e => { if (!(e.altKey && e.shiftKey)) return; if (e.code === "KeyJ") { cyc("s"); e.preventDefault(); } if (e.code === "KeyM") { cyc("l"); e.preventDefault(); } });
  window.CH67 = { version: "ch67", setStories: v => setV("s", v), setLaws: v => setV("l", v), decorate, selectLaw: id => { selL = id; }, reset() { selL = null; LF = "all"; LQ = ""; } };
  for (const k of ["s", "l"]) { const v = (qs.get(KEY[k]) || "").toUpperCase(); if (v === "A" || v === "B") html.setAttribute("data-" + KEY[k], v); }
  decorate();
})();
