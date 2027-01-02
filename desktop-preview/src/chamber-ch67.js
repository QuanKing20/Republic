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
  const big = n => n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(n >= 10 ? Math.round(n) : Math.round(n * 100) / 100);

  // =============================================== STORIES =====================================================
  const kc = s => (typeof sxKc === "function" ? sxKc(s) : "#8a96a8");
  const cat = s => s.k === "out" && G.me.cit && !G.me.held ? "Getting started" : (SXC[s.k] || SXC.gen)[2];
  // the room behind a story is the kind of room it happens in; the radio studio stands only behind an interview
  const STAGE_ROOM = { int: "news-room", crt: "judicial-chamber", frc: "president-office", fed: "national-atlas", con: "citizen-office", site: "economic-office", clo: "economic-office", hou: "economic-office", agf: "economic-office", chr: "campaign-hq", ele: "campaign-hq", spe: "campaign-hq", out: "campaign-hq", rvl: "legislative-office", ald: "legislative-office", gen: "archives" };
  const where = s => s.k === "out" && G.me.cit && !G.me.held ? "Your district" : s.k === "vpa" && G.off === 2 ? "The White House" : (s.k === "frc" || (["pgv", "pcl", "pcn", "pag", "pcb", "pvs", "pnf", "pns"].includes(s.k) && G.off === 2)) ? "National" : s.d && s.d.l === "F" ? "National" : s.sc === G.home ? ([2, 4, 5].includes(G.off) ? "Your home state" : "Your state") : sn(s.sc);
  const dueTxt = st => st.k !== "decide" ? "" : st.left <= 0 ? "Decide this quarter" : st.left === 1 ? "Decide by next quarter" : "Decide within " + st.left + " quarters";
  // A file saved before its story kept a headline still gets the one its kind gives it.
  const tt = s => s.t || (typeof STY === "object" && STY[s.k] && STY[s.k].title ? STY[s.k].title(s) : "") || "";
  const last = s => s.log[s.log.length - 1] || {};
  // A story that waits for no answer leads with what happened last, when one short sentence about the same people or place says it: "Heritage Systems chooses South Dakota", not the question it opened with.
  const told = s => s.k !== "grd" && s.log.length > 1 && !sxStatus(s).a && ["read", "outcome"].includes(sxStatus(s).k);
  const now = s => { if (!told(s)) return tt(s); const e = last(s), t = histT(e.t || "").replace(/\.$/, ""), N = tt(s).match(/[A-Z][\w’'-]{3,}/g) || []; return !e.y && t && t.length <= 90 && !/[:;]|[a-z]\. /.test(t) && N.some(w => t.includes(w)) ? t : tt(s); };
  globalThis.sxNow = now; // the Office list uses the same words
  // Kinds of stories that have a picture of their own.
  const PIC = { site: "factory", clo: "factory", inf: "bridge", con: "porch", hou: "porch" }; // a dam or a levee holds back water, so it never gets the bridge
  const picOf = s => s.k === "inf" && s.d && typeof infWet === "function" && infWet(s.d.nm) ? /Dam$/.test(s.d.nm) ? "dam" : "levee" : PIC[s.k];
  const newest = L => L.slice().sort((a, b) => (last(b).q ?? b.t0 ?? 0) - (last(a).q ?? a.t0 ?? 0))[0];
  const slotsTxt = () => { const e = document.querySelector(".dossier-slots"), m = e && /(\d+)\s*\/\s*(\d+)/.exec(e.textContent); return m ? m[1] + " of " + m[2] : String(G.cap); };
  function groups() {
    const open = sxOpen(), home = open.filter(s => s.sc === G.home), els = open.filter(s => s.sc !== G.home), closed = G.sx.st.filter(s => !s.open).slice(-4).reverse();
    const stt = s => sxStatus(s);
    return { home, els, closed, decide: home.filter(s => stt(s).k === "decide").sort((a, b) => stt(a).left - stt(b).left), wait: home.filter(s => stt(s).k === "wait"), read: home.filter(s => stt(s).k === "read") };
  }
  function counts(g) {
    const n = g.decide.length, pet = g.read.some(s => s.k === "grd"), own = g.read.filter(s => sxStatus(s).a || s.k === "grd").length, any = n + own + g.wait.length + g.read.length + g.els.length;
    return `<div class="ch67-counts" role="group" aria-label="Situation summary">${n ? desk(n)/* the list beside the story counts the stories */ : own ? `<span><b>${own}</b> open to you${pet && filingLeft() === 0 ? "; the petition closes this quarter" : ", nothing due"}</span>` : any ? `<span>Nothing here needs an answer</span>` : ""}</div>`;
  }
  function cast(s) { const c = sxCastH(s); return c ? `<div class="ch67-sec"><div class="ch67-h">People and institutions</div><div class="cast cast-strip">${c}</div></div>` : ""; }
  function weigh(s) {
    if (!(s.open && s.sc !== G.home && G.off >= 0)) return "";
    return s.oth ? `<p class="m"><small>You have weighed in.</small></p>` : `<div class="dec" style="--k:${kc(s)}"><b>${G.off===2?"A state matter, but a President can weigh in":"Not your state, but you can weigh in"}</b><div class="opts"><button class="s" onclick="sxOther(${s.id},'call')">Call the governor (1 slot)</button> <button class="s" onclick="sxOther(${s.id},'say')">Make a statement</button></div></div>`;
  }
  // what a line adds to the headline or line before it: "X is cleared" over "X was cleared. You took no action." keeps only the second sentence
  const fresh = (h, t) => { t = String(t); const bare = z => z.replace(/\.$/, "").replace(/\b(is|was) cleared$/, "cleared"), i = t.indexOf(". "), first = i > 0 ? t.slice(0, i) : t; return bare(first) !== bare(h) ? t : i > 0 ? t.slice(i + 2) : ""; };
  // the bottom bar counts the desk as well as the stories, so say where the others are
  const desk = n => { const k = Math.max(0, officeWork().total - n), b = n - 1; return b > 0 ? `<span><b>${b}</b> more ${b === 1 ? "decision" : "decisions"} below${k > 0 ? `, <b>${k}</b> on your Office desk` : ""}</span>` : k > 0 ? `<span><b>${k}</b> more ${k === 1 ? "decision" : "decisions"} on your Office desk</span>` : ""; };
  // The post somebody holds now says more than the work they came from: "National Security Adviser", "Speaker of the State House".
  const postNow = m => { try { if (!m || m.P) return ""; if (G.off === 2) { const r = pcRole(m); if (r !== "Adviser") return r; } for (const ch of CHALL) { const L = G.ld[ch] || {}, w = L.lead === m.id ? LEADN[ch] || "Leader" : L.min === m.id ? "Minority Leader" : ""; if (w) return `${w} of the ${CHN[ch]}`; } } catch (e) { } return ""; };
  globalThis.sxPost = postNow;
  function chron(s) {
    const rows = s.log.slice().reverse().map(e => `<li class="${e.y ? "you" : ""}"><time>${E(e.d || Q(e.q))}</time><span>${E(histT(e.t))}</span></li>`).join("");
    return `<ol class="ch67-chron">${rows}<li class="origin"><time>${E(Q(s.q))}</time><span>Opened: ${E(sxWhy0(s))}</span></li></ol>`;
  }
  function brief(s) {
    const st = sxStatus(s), l = last(s), a = st.a;
    const happened = l.t ? `<div class="ch67-sec"><div class="ch67-h">What happened</div><p><small class="m">${E(l.d || Q(G.n.q))}</small> ${E(l.t)}</p></div>` : "";
    const stake = a ? `<div class="ch67-sec"><div class="ch67-h">What is at stake</div><p>${E(a.why)}</p></div>` : s.stakes ? `<div class="ch67-sec"><div class="ch67-h">Why it matters</div><p>${E(s.stakes)}</p></div>` : "";
    const prior = s.prior ? `<aside class="ch67-sec"><div class="ch67-h">Earlier case, same participants</div><p><b>${E(s.prior.t)}</b> <small class="m">${E(Q(s.prior.end))} · ${E(s.prior.out)}</small></p></aside>` : "";
    return happened + stake + cast(s) + prior;
  }
  function empty(g) {
    const nb = billsNow(), nx = (() => { try { const e = calendar().find(x => x.k === "elect"); return e ? e.t + " · " + e.lab : ""; } catch (err) { return ""; } })();
    const box = el("div", "ch67-empty");
    box.innerHTML = `<h3>No situation in ${E(sn(G.home))} is open</h3><p>Nothing is waiting on you and no file is being tracked. New files open when the economy, courts, agencies or other people create them; advance a quarter to see what develops.</p><ul><li>${plural(nb, "bill is", "bills are")} before ${billsFed() ? "Congress" : "the legislature"}.</li><li>${E(slotsTxt())} actions are available this quarter.</li>${nx ? `<li>Next election: ${E(nx)}.</li>` : ""}<li>${plural(g.els.length, "file is", "files are")} open elsewhere in the country; ${plural(g.closed.length, "file closed", "files closed")} recently.</li></ul>`;
    const row = el("div", "ch67-actions"); row.append(go("Open the Chamber", "Legislature"), ...(G.off >= 0 && !(G.off === 1 || G.off === 2) ? [go("Draft a bill", "Draft")] : []), go("Meet colleagues", "People")); box.append(row);
    return box;
  }
  const moved = (orig, sel) => { const n = orig.querySelector(sel); return n || null; };

  // ---- Stories A: case workbench (list of files on the left, the selected file worked on the right)
  function storiesA(main, orig) {
    const g = groups(), ws = el("div", "ch67-ws ch67-sa");
    const all = [...g.decide, ...g.wait, ...g.read, ...g.els, ...g.closed];
    let sel = SXV != null ? G.sx.st.find(s => s.id === SXV) : null;
    if (!sel) sel = g.decide[0] || g.home[0] || null;
    ws.innerHTML = `<div class="ch67-bar"><div><small class="ch67-kick">Briefing room · ${E(Q(G.n.q))}</small></div>${counts(g)}</div>`;
    const body = el("div", "ch67-sa-body"), list = el("nav", "ch67-list"); list.setAttribute("aria-label", "Files");
    const row = (s, st) => { const stt = sxStatus(s), b = el("button", "ch67-file" + (sel && sel.id === s.id ? " on" : ""));
      b.type = "button"; b.dataset.sid = s.id; b.style.setProperty("--k", kc(s)); if (sel && sel.id === s.id) b.setAttribute("aria-current", "true");
      b.innerHTML = `<small>${E(cat(s))} · ${E(where(s))}</small><b>${E(tt(s))}</b><span class="${stt.k}">${E(stt.k === "decide" ? dueTxt(stt) : stt.k === "wait" ? "Awaiting response" : stt.k === "outcome" ? "Closed " + Q(s.end) : s.sc === G.home ? "Briefing" : "Following")}</span>`;
      b.addEventListener("click", () => { SXV = s.id; render(); }); return b; };
    const sect = (title, arr) => { if (!arr.length) return; const h = el("h3", "", E(title) + " <i>" + arr.length + "</i>"); list.append(h); arr.forEach(s => list.append(row(s))); };
    sect("Needs your decision", g.decide); sect("Open in " + sn(G.home), [...g.wait, ...g.read]); sect("Elsewhere", g.els); sect("Recently closed", g.closed);
    if (!all.length) list.append(el("p", "m", "No files yet."));
    const pane = el("section", "ch67-pane"); pane.setAttribute("aria-label", "Selected file");
    if (typeof chxReceiptH === "function" && chxHas()) pane.append(el("div", "ch67-receipt", chxReceiptH()));
    if (!g.home.length) pane.append(empty(g));
    if (sel) {
      const st = sxStatus(sel), c = el("article", "ch67-case"); c.style.setProperty("--k", kc(sel));
      c.innerHTML = `<header><small>${E(cat(sel))} · ${E(where(sel))} · opened ${E(Q(sel.q))}${sel.open ? "" : " · closed " + E(Q(sel.end))}</small><h2>${E(tt(sel))}</h2><span class="stamp ${sel.open ? "" : "res"}">${E(st.stamp)}</span></header>
        <div class="ch67-decide">${sel.open ? sxDecH(sel) : `<p class="m">This file is closed. The record is below.</p>`}${weigh(sel)}${typeof sxHomeH === "function" ? sxHomeH(sel) : ""}</div>
        <div class="ch67-two"><div class="ch67-brief">${brief(sel)}${sxPartH(sel)}</div><div class="ch67-time"><h3>Chronology</h3>${chron(sel)}</div></div>`;
      pane.append(c);
    }
    body.append(list, pane); ws.append(body);
    const more = el("details", "ch67-more"); more.append(el("summary", "", "In the papers, elsewhere, and who remembers you"));
    const papers = moved(orig, ".story-columns > div:last-child"); if (papers) more.append(papers);
    ws.append(more); return ws;
  }

  // ---- Stories B: one story at a time, like the Office. The list stands on the left; the chosen story is told on the right: what happened, who is in it, what is at stake.
  // A decision that waits on the Office desk is answered there (or here, behind one press), so the two pages do not show the same answers twice.
  let pickQ = null, lastSx = null;
  const lead = s => { const pc = Object.values(s.cast || {}).find(c => c.k === "p" && who(c.id) && (who(c.id) !== G.me || ["out", "gre", "spe", "sig"].includes(s.k))); return pc ? who(pc.id) : null; };
  const onDesk = s => G.off >= 0 && officeWork().dec.includes(s);
  const relSay = e => { const r = e.o && !(e.o.out !== undefined && e.o.beat && !e.o.met && G.off < 0 && !(G.me.held)) ? relLbl(e.o) : ""; return !r || /^has not dealt/.test(r) ? "" : "Toward you: " + r.replace(/ (to|toward|of|by) you$/, ""); };
  // Everybody in the story except the person already shown large, and not an office beside the person who holds it.
  const castCards = (s, big) => { const C = Object.values(s.cast || {}), E1 = C.map(c => [c, sxEnt(c)]).filter(x => x[1]), subs = new Set(E1.filter(([c]) => c.k === "p").map(([, e]) => e.sub));
    return E1.filter(([c, e]) => !(big && c.k === "p" && c.id === big.id) && !(c.k !== "p" && subs.has(e.nm)) && !(s.k === "out" && c.k === "j" && !relSay(e))).map(([c, e]) => { const m = c.k === "p" ? who(c.id) : null, rel = c.k === "g" ? "Toward you: " + (e.rel >= 20 ? "friendly" : e.rel <= -20 ? "hostile" : "neutral") : relSay(e);
    const in1 = `${m ? portrait(m, 72) : sxBdg(c.k, kc(s))}<span><b>${E(e.nm)}</b><small>${E(cap(e.sub))}</small>${rel ? `<small>${E(rel)}</small>` : ""}</span>`;
    return m ? `<button class="lnk sty-p" onclick="openPro(${m.id})" aria-label="Open ${E(e.nm)}’s file">${in1}</button>` : `<div class="sty-p">${in1}</div>`; }).join(""); };
  const cap = t => String(t || "").replace(/^[a-z]/, c => c.toUpperCase());
  // Before the first story: what comes here, and what there is to do meanwhile. The count of the desk is the shared one.
  // The three pictures name kinds of stories that this office really gets (constituents, employers, public works; for a President also governors and Congress).
  function firstDay() {
    const box = el("section", "sty-first"), n = officeWork().total, nb = billsNow(), fed = billsFed(), pres = G.off === 2, art = typeof paArt === "function" ? paArt : () => "", vars = typeof paVars === "function" ? E(paVars(G.me && G.me.p)) : "";
    const go = (lab, to, main) => `<button type="button" class="${main ? "sty-go" : "s sty-go2"}" data-to="${to}">${E(lab)}</button>`, desk = G.off >= 0 && n > 0;
    // Three colleagues worth meeting first, the same three as at the top of People, one press from their file.
    let meet = ""; try { const M = CHALL.map(c => members(c)).find(X => X.some(m => m && m.P)); if (M) { peopleCoalitionH(M);
      const C = STGT.slice(0, 3).map(x => ({ x, m: who(x.id) })).filter(c => c.m && !c.m.P);
      if (C.length === 3) meet = `<div class="bst-cands sty-meet">${C.map(({ x, m }) => `<article class="bst-cand">${stgPosterH(m, [stgPn(stgPc(m)) + " · " + jobSay(m)])}<div class="bst-cb"><small class="bst-k">${E(x.k)}</small><p><b>${E(x.t)}</b></p>${x.q && /^We should/.test(x.q) ? `<p class="bst-q">“${E(x.q)}”</p>` : ""}<button type="button" onclick="openPro(${m.id})">Meet ${E(m.nm.split(" ")[0])}</button></div></article>`).join("")}</div>`; } } catch (e) { meet = ""; }
    box.innerHTML = `<div class="bst bst-first"><div class="bst-t"><div class="sty-first-top"><div><h3>${desk ? "No story yet, but your desk has work" : meet ? "Who will you meet first?" : "Your first story has not opened yet"}</h3><p>Stories are people and problems that reach you. The first usually comes next quarter.${desk ? "" : " Until then, get to know the people whose votes you will need."}</p></div>
      <div class="sty-first-go">${!desk ? go("See everyone", "People", 1) : go(n === 1 ? "Answer the decision on your desk" : `Answer the ${n} decisions on your desk`, "Office", 1)}<span>${desk ? go("Meet people", "People") : ""}${go("See " + plural(nb, "bill", "bills") + " before " + (fed ? "Congress" : "the legislature"), "Legislature")}</span></div></div>
      ${meet}</div></div><h4>What may reach you next</h4><div class="sty-first-row" style="${vars}">` + (pres ? [["office", "A governor wants an answer", "So may Congress. You decide, and they remember it."], ["factory", "A big employer may close", "Jobs and a whole town hang on what happens next."], ["bridge", "A bridge or tunnel is failing", "Repair costs money now. Waiting can cost more."]]
        : [["porch", "Somebody’s case is stuck", "A benefit, a permit, a renewal. They wrote to you."], ["factory", "An employer is about to leave", "Jobs and a whole town hang on what happens next."], ["bridge", "A bridge or tunnel is failing", "Repair costs money now. Waiting can cost more."]])
        .map(([k, h, t]) => `<div class="sty-first-c"><span class="sty-first-art">${art(k)}</span><b>${E(h)}</b><span>${E(t)}</span></div>`).join("") + `</div>`;
    box.addEventListener("click", e => { const b = e.target.closest("[data-to]"); if (b) { tab = b.dataset.to; render(); } });
    return box;
  }
  /* A story picked from the list opens above it. The page is filled in a frame or two after render(), so this waits for the story itself, brings it into view and puts the keyboard on its headline. A player who scrolls or presses something meanwhile is left alone. */
  let showing = 0;
  function showStory(id) {
    const me = ++showing, t0 = performance.now(), moved = () => { if (me === showing) showing++; }, EV = ["wheel", "touchstart", "pointerdown", "keydown"]; let seen = 0, given = 0;
    EV.forEach(e => window.addEventListener(e, moved, { once: true, passive: true, capture: true }));
    const done = () => EV.forEach(e => window.removeEventListener(e, moved, { capture: true }));
    const look = () => { if (me !== showing || tab !== "Stories") return done();
      const c = document.querySelector(`main.view .sty-pane [data-sid="${id}"]`), h = c && c.querySelector("h3");
      if (h && h.offsetWidth) { const m = (typeof appMain === "function" && appMain() || document.documentElement).getBoundingClientRect(), r = h.getBoundingClientRect(), bar = document.querySelector("header.top"), b = bar ? bar.getBoundingClientRect() : null, /* the top bar covers the start of the page */ top = Math.max(0, m.top, b && b.top <= m.top + 2 ? b.bottom : 0); if (r.top < top || r.bottom > Math.min(m.bottom, innerHeight) - 80) bringIn(c.closest(".sty-pane")); /* once; again only when a redraw took the headline away, never from something else that has the keyboard */ const at = document.activeElement; if (at !== h && (!given || !at || at === document.body || at === document.documentElement || at.matches("main"))) { given = 1; h.tabIndex = -1; h.focus({ preventScroll: true }); } if (++seen > 8) return done(); } /* a few frames more: the page can still be drawn again */
      if (performance.now() - t0 < 4000) requestAnimationFrame(look); else done(); };
    requestAnimationFrame(look);
  }
  function storiesB(main, orig) {
    const g = groups(), ws = el("div", "ch67-ws ch67-sb sty"), all = [...g.decide, ...g.wait, ...g.read, ...g.els, ...g.closed];
    if (pickQ !== G.n.q) { pickQ = G.n.q; if (SXV != null && SXV === lastSx && !all.some(s => s.id === SXV && s.open)) SXV = null; } // a closed story left open last quarter gives way; one just opened from the report or History stays
    let sel = SXV != null ? G.sx.st.find(s => s.id === SXV) : null; if (!sel) sel = g.decide[0] || g.home.find(s => sxStatus(s).a || s.k === "grd") || (h => h && G.n.q - (last(h).q ?? h.q) > 2 && newest(g.els) || h)(newest(g.home)) || newest(g.els) || null; // home news older than half a year gives way to news from elsewhere
    lastSx = SXV;
    ws.innerHTML = `<div class="ch67-bar">${counts(g)}</div>`;
    if (!all.length && SXV == null) { ws.classList.add("sty-none"); ws.innerHTML = ""; ws.append(firstDay()); const pp = moved(orig, ".story-columns > div:last-child"); if (pp && /remember/i.test(pp.textContent) && (G.me.mem || []).length) { const d = el("details", "sty-fold"); d.append(el("summary", "", "In the papers and who remembers you"), pp); ws.append(d); } return ws; }
    const body = el("div", "sty-body"), list = el("nav", "sty-list"); list.setAttribute("aria-label", "Stories");
    const pet0 = s => s.open && s.k === "grd" && sxStatus(s).k === "read"; // the petition is work the player can do, with a deadline, though it is done on the Elections page
    const say = s => { const st = sxStatus(s); if (pet0(s)) return grRowSay(); return st.k === "decide" ? dueTxt(st) : st.k === "wait" ? "You answered; they reply next" : st.k === "outcome" ? "Closed " + Q(s.end) : st.a ? "Open to you, no deadline" : s.sc === G.home ? Q(last(s).q ?? s.q) : where(s); };
    const row = s => { const on = sel && sel.id === s.id, m = lead(s) || (["out", "gre", "spe", "vac", "chr"].includes(s.k) ? G.me : null), bi = ic((SXC[s.k] || SXC.gen)[1], 22), b = el("button", "sty-row" + (on ? " on" : "") + (sxStatus(s).k === "decide" ? " due" : "")); b.type = "button"; b.dataset.file = s.id; if (on) b.setAttribute("aria-current", "true");
      b.innerHTML = `<span class="sty-ic" style="--k:${kc(s)}">${m && !(picOf(s) && /pf-plate/.test(portrait(m, 48))) ? portrait(m, 48) : picOf(s) && typeof paArt === "function" ? `<i class="sty-ip" style="${E(paVars(G.me && G.me.p))}">${typeof paTall === "function" ? paTall(picOf(s)) : paArt(picOf(s))}</i>` : bi}</span><span><small>${E(cat(s))}</small><b>${E(now(s))}</b><em>${E(say(s))}</em></span>`;
      b.addEventListener("click", () => { SXV = s.id; render(); showStory(s.id); }); return b; };
    const sect = (t, arr, fold) => { if (!arr.length) return; const n = arr.filter(s => !(sel && sel.id === s.id)).length; /* the story that stands open above is not listed a second time */ const box = el(fold ? "details" : "div", "sty-sec"); if (fold && sel && arr.includes(sel)) box.open = true; if (!n) box.classList.add("sty-open1"); box.append(el(fold ? "summary" : "h3", "", `${E(t)} <i>${n}</i>`));
      const done = new Set(); for (const s of arr) { if (done.has(s)) continue; const like = arr.filter(x => x.k === s.k).sort((a, b) => b.t0 - a.t0 || b.id - a.id), many = !fold && like.length > 2 && s.sc !== G.home ? like : [s]; many.forEach(x => done.add(x)); box.append(row(many[0]));
        if (many.length > 1) { const d = el("details", "ch67-same"); d.open = many.slice(1).includes(sel); d.append(el("summary", "", `${many.length - 1} more like it: ${E(many.slice(1).map(x => sn(x.sc)).join(", "))}`)); many.slice(1).forEach(x => d.append(row(x))); box.append(d); } } // three or more of one kind: the newest in full, the rest folded by state
      list.append(box); };
    sect("Need your answer", g.decide); sect("Open to you", g.read.filter(s => sxStatus(s).a || pet0(s))); { const on = [...g.wait, ...g.read.filter(s => !sxStatus(s).a && !pet0(s))], suc = s => G.off < 0 && s.suc; sect("Going on now", on.filter(s => !suc(s))); sect("Passed to your successor", on.filter(suc)); } sect("Elsewhere", g.els); sect("Recently closed", g.closed, 1);
    if (all.length < 2) list.hidden = true; // nothing else to choose
    // the other stories stand below the open one, so the top of the page says so and leads there
    { const more = all.filter(s => s !== sel && s.open).length; if (more && sel) { const b = el("button", "lnk sty-below", `${more} more ${more === 1 ? "story" : "stories"} below`); b.type = "button"; b.addEventListener("click", () => { list.scrollIntoView({ block: "start" }); const r = list.querySelector(".sty-row:not(.on)"); if (r) r.focus({ preventScroll: true }); }); (ws.querySelector(".ch67-bar>*") || ws.querySelector(".ch67-bar")).append(b); } }
    if (all.length <= 3 && list.children.length === 1) ws.classList.add("sty-few"); // two or three stories stand in a row above the page, so no empty column is left beside a long story
    if (!all.length) list.append(el("p", "m", "No story has opened yet."));
    const agenda = el("section", "sty-pane"); agenda.setAttribute("aria-label", "The story");
    if (typeof chxReceiptH === "function" && chxHas()) agenda.append(el("div", "ch67-receipt", chxReceiptH()));
    if (!g.home.length && SXV == null) agenda.append(empty(g));
    const card = s => { const st = sxStatus(s), a = el("article", "ch67-card " + st.k); a.style.setProperty("--k", kc(s)); a.dataset.sid = s.id; a.dataset.sk = s.k;
      const L = s.log.slice().reverse().filter(e => e.t), ask = st.k === "decide" ? sxDecH(s) : "", nA = st.a && st.a.opts ? st.a.opts.length : 0;
      const act = st.k === "decide" ? ask
        : st.k === "read" && st.a ? `<details class="ch67-rec ch67-extra"${typeof OODESK !== "undefined" && OODESK ? " open" : ""} ontoggle="OODESK=this.open"><summary>${s.plan ? "Your plan is running. Do something else too, or change it" : "Choose what to do this quarter"} · ${G.cap} slot${G.cap === 1 ? "" : "s"} free</summary>${sxDecH(s)}</details>`
        : st.k === "wait" && !(s.k === "vac" && s.d.run) ? `<p class="sty-note">You have answered. The people involved reply in the coming quarters.</p>` : "";
      const stake = st.a && st.a.why ? st.a.why : s.stakes, face = s.k === "out" ? G.me : s.k !== "pns" && s.k !== "site" ? (m => m && picOf(s) && /pf-plate/.test(portrait(m, 48)) ? null/* a picture of the matter says more than a plate with initials */ : m)(lead(s)) : null, pair = ["pcl", "pcn"].includes(s.k), people = castCards(s, pair ? null : face);
      // Nothing to answer: the steps that led here stand on the stage with their dates, and the page says where the work is.
      const quiet = told(s), head = now(s), moved1 = head !== tt(s), steps = !quiet ? [] : L.filter((e, i) => !(i === 0 && histT(e.t).replace(/\.$/, "") === head)).slice(0, 3);
      const [why1, why2] = quiet && steps.length ? ["", sxWhy(s)] : (P => /Changed on the way here\.$/.test(P[0]) ? stgLead(sxWhy(s), 1) : P)(stgLead(sxWhy(s), 2)); // "Changed on the way here" says nothing without the sentence after it
      const nd = s.open && !act ? officeWork().total : 0, desk1 = nd ? `<p class="sty-to"><button type="button" class="sty-desk" data-desk="1">${nd === 1 ? "Answer the decision on your desk" : `Answer the ${nd} decisions on your desk`}</button></p>` : "";
      a.innerHTML = `<div class="bst bst-story"><div class="bst-t"><header><small class="bst-k">${E(cat(s))} · ${E(where(s))}${st.k === "decide" ? ` · ${st.left <= 0 ? "answer this quarter" : `answer by ${E(Q(G.n.q + st.left))}`}` : ""}</small><span class="stamp ${s.open ? "" : "res"}">${E(st.stamp)}</span></header><h3>${E(head)}</h3>${why1 ? `<p class="sty-why bst-lead">${E(why1)}</p>` : ""}${steps.length ? `<ol class="sty-steps" aria-label="How it got here">${steps.map(e => `<li><time>${E(e.d || Q(e.q))}</time><span>${e.y && !/^You\b/.test(e.t) ? "You: " : ""}${E(histT(e.t))}</span></li>`).join("")}</ol>` : ""}${why2 ? `<details class="bst-more"><summary>${moved1 ? "How it began" : "More on this"}</summary><p>${E(why2)}</p></details>` : ""}${act}${weigh(s)}${desk1}</div></div>
        <div class="sty-file"><div class="sty-two"><section${quiet && L.length <= 4 && !s.prior ? " hidden" : ""}><h4>The story so far</h4><ol class="sty-line">${L.map(e => `<li class="${e.y ? "you" : ""}"><time>${E(e.d || Q(e.q))}</time><p>${e.y && !/^You\b/.test(e.t) ? "<b>You:</b> " : ""}${E(histT(e.t))}</p></li>`).join("") || `<li><time>${E(Q(s.q))}</time><p>The file was opened.</p></li>`}</ol>${s.prior ? `<div class="sty-prior"><h4>The same people, earlier</h4><p>${E(s.prior.t)}. ${E(Q(s.prior.end))}: ${E(s.prior.out)}</p></div>` : ""}</section>
        <section>${people ? `<h4>${face && !pair ? "Also in it" : "Who is in it"}</h4><div class="sty-cast">${people}</div>` : stake ? `<h4>What is at stake</h4><p>${E(stake)}</p>` : ""}</section></div>${people && stake ? `<section class="sty-stake"><h4>What is at stake</h4><p>${E(stake)}</p></section>` : ""}${sxPartH(s)}</div>${typeof sxHomeH === "function" ? sxHomeH(s) : ""}`;
      // the question often opens with the words the card already begins with: said once
      const why0 = String(sxWhy(s) || "").replace(/\s+/g, " ").trim();
      { const L = [...a.querySelectorAll("p.decision-body")]; if (why0 && L.map(q => q.textContent.trim()).join(" ").replace(/\s+/g, " ").includes(why0)) for (const q of L) { let t = q.textContent; for (const z of why0.split(/(?<=[.!?])\s+/)) t = t.replace(z, ""); t = t.replace(/\s+/g, " ").trim(); if (t) q.textContent = t; else q.remove(); } } // it can also stand in the middle of the text, spread over two paragraphs
      if (why0) for (const q of a.querySelectorAll("p:not(.sty-why):not(.bst-more p)")) { const t = q.textContent.replace(/\s+/g, " ").trim(); if (t.length > 30 && why0.includes(t)) q.remove(); else if (t.length > why0.length && t.startsWith(why0)) q.textContent = t.slice(why0.length).trim(); }
      // the headline already says what the first question is about
      const dh = a.querySelector(".decision-heading"); if (dh && s.log.length < 2) dh.remove();
      { const d = a.querySelector("[data-desk]"); if (d) d.addEventListener("click", () => { tab = "Office"; render(); }); }
      const box = a.querySelector(".bst");
      // two advisers who disagree stand side by side
      { const S = [...a.querySelectorAll(".bst-t .dec p.decision-body")].filter(p => /^[^“”.]{4,60}: “/.test(p.textContent.trim()) && !/^Attorney General/.test(p.textContent.trim())); if (S.length === 2) { const w = el("div", "sty-says"); S[0].before(w); for (const p of S) { const t = p.textContent.trim(), i = t.indexOf(": “"); p.innerHTML = `<b>${E(t.slice(0, i))}</b>${E(t.slice(i + 2))}`; w.append(p); } } }
      // what the law says is read on request, after the answers, as on the Office desk
      { const D = a.querySelector(".bst-t .dec"), L = D ? [...D.querySelectorAll(":scope p.decision-body")].filter(p => /^(The law: |Attorney General [^“”]{2,50}: “)/.test(p.textContent.trim())) : []; if (L.length) { const d = el("details", "bst-more sty-law", `<summary>${L.some(p => /^The law: /.test(p.textContent.trim())) ? "What the law says" : "What your lawyer says"}</summary>`); for (const p of L) d.append(p); const O = D.querySelector(".opts"); if (O) O.after(d); else D.append(d); } }
      // what the player weighs stands under the picture, beside the answers
      { const T = a.querySelector(".bst-t"), D = T.querySelector(".dec"), side = el("div", "bst-side"); if (D && st.k === "decide") { for (const p of [...D.querySelectorAll(":scope > p.decision-body")].filter(p => /^Where it stands:/.test(p.textContent))) side.append(p); const w = D.querySelector(":scope > .chx-e"), n = D.querySelector(":scope > .chx-f"); if (w) side.append(w); if (n) side.append(n); } if (side.children.length) box.append(side); }
      try { const pm = face; /* the adviser card shows its people as choices, not as a plate */ if (pm) { a.classList.add("has-face"); const fb = el("button", "lnk ch67-face bst-p p-" + stgTone(pm)); fb.setAttribute("aria-label", "Open " + (pm.nm || "profile")); fb.setAttribute("onclick", "openPro(" + pm.id + ")"); const pm2 = ["pcl", "pcn"].includes(s.k) ? Object.values(s.cast || {}).filter(c => c.k == "p" && who(c.id) && c.id != pm.id).map(c => who(c.id))[0] : null; /* a fight between two people shows both faces */ fb.innerHTML = pm2 ? `<span class="ch67-pair">${portrait(pm, 96)}${portrait(pm2, 96)}</span>` : `<span class="bst-pic">${portrait(pm, 190, "priority")}</span><span class="sty-cap bst-n"><b>${E(pm.nm)}</b><em>${postNow(pm) ? E(postNow(pm)) : E(cap((sxEnt(Object.values(s.cast).find(c => c.k === "p" && c.id === pm.id)) || {}).sub || "").replace(/ of ([A-Z]{2})$/, (x, c) => { try { return " of " + sn(c) + (s.k === "site" && c !== G.home ? ", a rival bidder" : ""); } catch (e) { return x; } }))}</em></span>`; if (pm.out && pm.out.how === "died") { fb.classList.add("dead"); fb.insertAdjacentHTML("beforeend", "<em class=\"ch67-dead\">Died</em>"); fb.setAttribute("aria-label", "Open " + (pm.nm || "profile") + " (deceased)"); } if (s.k === "out" && pm === G.me && !G.me.held && typeof paArt === "function") { fb.disabled = true; fb.classList.add("sty-pic"); fb.setAttribute("aria-label", "A campaign table with volunteers"); fb.innerHTML = `<span class="sty-print" style="${E(paVars(G.me.p))}">${paArt("stump")}</span>`; } /* the player knows their own face, which stands beside their name above */ box.prepend(fb); } else { const pic = picOf(s); if (pic && typeof paArt === "function") { const f = el("aside", "bst-p bst-print"); f.setAttribute("aria-hidden", "true"); f.setAttribute("style", paVars(G.me && G.me.p)); f.innerHTML = `<span class="bst-pic">${paArt(pic)}</span>${s.k === "site" ? `<span class="bst-n"><b>${E(STG_JOBS(s))}</b>${(c => { const e = c && sxEnt(c), m = e && who(c.id), z = /of ([A-Z]{2})$/.exec(e && e.sub || ""); return m && z && z[1] !== G.home ? `<em>${E(m.nm)}, governor of ${E(sn(z[1]))}, ${quiet ? "wanted" : "wants"} them too</em>` : ""; })(Object.values(s.cast || {}).find(c => c.k === "p"))}</span>` : ""}`; box.prepend(f); } } box.insertAdjacentHTML("afterbegin", scenePaintH(STAGE_ROOM[s.k] || (where(s) === "National" ? "president-office" : s.sc === G.home ? (G.off < 0 ? "citizen-office" : "legislative-office") : "national-atlas"), "bst-art")); } catch (e) { /* the card still shows without a face */ }
      return a; };
    let file = null; if (sel) { const c = card(sel); agenda.append(c); file = c.querySelector(".sty-file"); }
    // world chronology: every stored log entry of every file, newest first (stored quarter numbers only)
    const ev = []; for (const s of G.sx.st) for (const e of s.log) ev.push({ q: e.q, s, e });
    ev.sort((a, b) => b.q - a.q || b.s.id - a.s.id); const feed = el("details", "ch67-feed sty-fold"); feed.setAttribute("aria-label", "All stories by date");
    feed.append(el("summary", "", "Everything that happened, newest first"));
    // one file, one quarter: a story that opened and was handed over or closed in the same quarter is one entry with its ending as the last line
    const mg = []; for (const x of ev) { const p = mg.find(y => y.s === x.s && y.q === x.q); if (p) p.t.push({ t: histT(x.e.t), y: x.e.y }); else mg.push({ q: x.q, s: x.s, e: x.e, t: [{ t: histT(x.e.t), y: x.e.y }] }); }
    // the same kind of news from other states is one entry with the rest folded under it, not four look-alikes in a row
    const home = s => s.sc === G.home, shown = []; for (const x of mg) { const same = !home(x.s) && !x.t.some(z => z.y) && shown.find(y => !home(y.s) && y.s.k === x.s.k && !y.t.some(z => z.y)); if (same) (same.more = same.more || []).push(x); else shown.push(x); }
    const ol = el("ol"); shown.slice(0, 14).forEach(x => { const li = el("li", x.t.some(z => z.y && !/^You let/.test(z.t)) ? "you" : ""); li.style.setProperty("--k", kc(x.s)); li.innerHTML = `<time>${E(x.e.d || Q(x.q))}${last(x.s) === x.s.log[x.s.log.length - 1] && x.q === last(x.s).q ? "" : " · earlier"}</time>${last(x.s) === x.s.log[x.s.log.length - 1] && x.q === last(x.s).q ? `<b>${E(tt(x.s))}</b>` : `<b class="was">${E(tt(x.s))}</b>`}${x.t.filter(z => z.t).map((z, i, L) => fresh(i ? L[i - 1].t : tt(x.s), fresh(tt(x.s), z.t))).filter(Boolean).map(z => `<span>${E(z.replace(/^You let the moment pass: (.+)$/, "$1").replace(/^[a-z]/, c => c.toUpperCase()))}</span>`).join("")}${x.more ? `<details class="ch67-alike"><summary>${x.more.length} more like it</summary>${x.more.map(y => `<span>${E(y.e.d || Q(y.q))}: ${E(tt(y.s))}</span>`).join("")}</details>` : ""}`; ol.append(li); });
    feed.append(ol); if (!ev.length) feed.append(el("p", "m", "No development has been recorded yet."));
    const more = el("details", "ch67-more sty-fold"); more.append(el("summary", "", "In the papers and who remembers you")); const papers = moved(orig, ".story-columns > div:last-child"); if (papers) more.append(papers);
    const foot = el("div", "sty-foot"); foot.append(feed, more); body.append(agenda, list); if (file) { const f = el("section", "sty-under"); f.setAttribute("aria-label", "The file"); f.append(file); body.append(f); } ws.append(body, foot); return ws;
  }

  // =============================================== LAWS ========================================================
  const KS = ["inforce", "sched", "susp", "struck", "repealed", "ended", "carried", "unres"];
  const lab = k => k === "mixed" ? "Mixed" : k === "court" ? "Challenged in court" : k === "all" ? "All laws" : CH52.lawBadge(null, [k]);
  const DESC = { inforce: "taking effect now", sched: "starts in a later quarter", susp: "paused by a court", struck: "struck by a court", repealed: "repealed or canceled", ended: "expired or ended", carried: "repeal that has run", unres: "cause not recorded" };
  function lawsData() {
    const h = G.S[G.home]; return [...(h.laws || [])].reverse().map(L => { const cats = CH52.lawCats(L); return { L, cats, badge: CH52.lawBadge(L, cats) }; });
  }
  const chip = (k, txt) => `<em class="ch67-chip" data-k="${E(k)}">${E(txt)}</em>`;
  const lvl = L => L.fed || /^\[Federal\]/.test(L.title) ? "Federal law" : "State law";
  const cap1 = s => String(s).replace(/^((?:<[^>]*>)*)([a-z])/, (m, a, c) => a + c.toUpperCase());
  function provs(l) {
    const h = G.S[G.home], L = l.L;
    return L.items.map(it => { const c = CH52.itemCat(L, it), why = CH52.itemWhy(L, it);
      const when = [it.st === "pending" && it.start != null ? "starts " + Q(it.start) : "", it.end != null && it.st !== "ended" ? "until " + Q(it.end) : ""].filter(Boolean).join(" · ");
      const applied = lawRecordBoundedNote(it), out = outsOf(it).join(" · ");
      const cases = (it.blk || []).map(x => "case #" + x.c + (x.m === "void" ? " (struck)" : " (paused)")).join(", ");
      return `<li class="ch67-prov" data-k="${c}"><div class="ch67-ptop">${l.cats.length > 1 ? chip(c, lab(c)) : ""}${it.p.sup === "partial" ? `<span class="ch67-kind">${badge(it.p)} simplified in this game</span>` : ""}${when ? `<small class="ch67-when">${E(when)}</small>` : ""}</div><p>${cap1(D(it.p, h, it.fed))}</p>${why ? `<small class="ch67-why">${E(why)}</small>` : ""}${applied ? `<small class="law-record-applied">${E(applied)}</small>` : ""}${out ? `<small class="ch67-out">${E(cap1(out))}</small>` : ""}${cases ? `<small class="ch67-out">Court record: ${E(cases)}</small>` : ""}</li>`; }).join("");
  }
  function history(l) {
    const L = l.L, ev = [`<li><time>${E(Q(L.q))}</time><span>Enacted as a ${E(lvl(L).toLowerCase())}${L.ord ? "; created by executive order" : ""}.</span></li>`];
    L.items.forEach((it, i) => { const nm = "Provision " + (i + 1);
      if (it.start != null && it.start > L.q) ev.push(`<li><time>${E(Q(it.start))}</time><span>${nm} ${it.st === "pending" ? "is scheduled to start" : "was scheduled to start"}.</span></li>`);
      if (it.end != null) ev.push(`<li><time>${E(Q(it.end))}</time><span>${nm} ${it.end <= G.n.q ? "ended or was due to end" : "is due to end"}.</span></li>`);
      (it.blk || []).forEach(x => ev.push(`<li><time>court</time><span>${nm}: case #${E(x.c)} ${x.m === "void" ? "struck it down" : "paused it"}. The record keeps no ruling date.</span></li>`)); });
    if (!(ev.length === 1 && l.badge === lab("inforce"))) /* a law simply in force has no second event */ ev.push(`<li class="ch67-now"><time>${E(Q(G.n.q))}</time><span>Now: ${E(l.badge)}.</span></li>`);
    return `<ol class="ch67-hist">${ev.join("")}</ol>`;
  }
  // The lawsuits about this law, from the docket (newest first), in the Courts page's own words.
  const suits = L => ((G.ct && G.ct.cs) || []).filter(c => (c.refs || []).some(r => r[0] === G.home && r[1] === L.id)).reverse();
  const suing = L => suits(L).some(c => c.st !== "closed");
  const courtH = L => { const S = suits(L); return S.length && typeof ctEffectH === "function" ? `<h3>In court</h3>${S.map(c => `<div class="ch67-suit"><b>${E(c.nm)}</b>${ctEffectH(c)}<small>${c.st === "closed" ? "Decided " + E(Q(c.end)) : "Next ruling " + E(Q(Math.max(c.due, G.n.q)))}</small></div>`).join("")}` : ""; };
  // What a law comes to for one household: plain multiplication of the rate or the per-resident sum in the law, on round example amounts. It says nothing about who pays in the end.
  const felt = L => { const out = []; for (const it of L.items) { const p = it.p, d = it.rt && it.rt.taxDelta != null ? it.rt.taxDelta : p.d, n = Math.abs(d), up = d > 0; if (!n || it.st && it.st !== "active" || p.lvl != null) continue;
    const m = p.t === "tax" ? ({ prop: ["tax a year on a home taxed at $300,000", 3000], sal: [it.fed ? "tax on $10,000 of goods it covers" : "tax on $10,000 of taxed shopping", 100], inc: ["tax on each $10,000 taxed at the top rate", 100] })[p.k] : p.t === "sp" ? [`a year for every resident on ${CATS[p.k]}`, 1] : null; if (!m) continue;
    const v = p.t === "sp" && it.rt && it.rt.boundedDelta != null ? Math.abs(it.rt.boundedDelta) : n * m[1]; if (v < 1) { if (p.t === "sp" && n >= 1 && it.rt && it.rt.boundedDelta != null) out.push(`the ${CATS[p.k]} money changed nothing, because it was already at its limit`); continue; } const short = p.t === "sp" && it.rt && it.rt.boundedDelta != null && Math.round(v) < Math.round(n);
      out.push(`$${Math.round(v).toLocaleString("en-US")} ${up ? "more" : "less"} ${m[0]}${short ? ` (the law asked for $${Math.round(n).toLocaleString("en-US")}, but one law can move this only so far)` : ""}`); }
    return cap1(out.slice(0, 2).join("; ")); };
  const gist = L => { const h = G.S[G.home], P = L.items.map(it => D(it.p, h, it.fed)); return cap1(E(P.length > 2 ? P.slice(0, 2).join("; ") + "; and " + (P.length - 2) + " more" : P.join("; "))); };
  function lawDetail(l) {
    const d = el("section", "ch67-detail"); d.dataset.id = l.L.id; d.hidden = true; d.setAttribute("aria-label", l.L.title);
    d.innerHTML = `<header><small>${E(lvl(l.L))} · enacted ${E(Q(l.L.q))}${l.L.ord ? " · executive order" : ""}</small><h2>${E(l.L.title.replace(/^\[Federal\]\s*/, ""))}</h2><div>${l.cats.length ? l.cats.map(k => chip(k, lab(k))).join(" ") : chip("none", "No provisions")}</div></header><h3>Provisions (${l.L.items.length})</h3><ul class="ch67-provs">${provs(l)}</ul>${courtH(l.L)}${typeof lawChangedH === "function" ? `<h3>What happened since</h3>${lawChangedH(l.L)}` : ""}<h3>History in the record</h3>${history(l)}`;
    const row = el("div", "ch67-actions"); row.append(go("Draft a repeal or amendment", "Draft"), go("Open the Legislature", "Legislature")); if (suits(l.L).length || l.cats.some(k => k === "susp" || k === "struck")) row.append(go("Open the Courts", "Courts")); d.append(row);
    return d;
  }
  // One sentence for the page: how many laws bind the state now, and how many a court could still change.
  function leadH(data) {
    const live = l => l.cats.includes("inforce"), on = data.filter(live).length, sue = data.filter(l => live(l) && suing(l.L)).length, dead = data.filter(l => !live(l) && suing(l.L)).length, off = data.length - on, fed = data.filter(l => l.cats.includes("inforce") && lvl(l.L) === "Federal law").length;
    return `<h3 class="ch67-lead">${on ? plural(on, "law is", "laws are") : "No law is"} in force in ${E(sn(G.home))}${fed && fed < on ? `: ${on - fed} state and ${fed} federal` : ""}${sue ? `; <button type="button" class="bk-suit" onclick="const b=[...document.querySelectorAll('.ch67-fc')].find(x=>/Challenged/.test(x.textContent));if(b)b.click()">${sue === 1 ? "one is" : sue + " are"} being challenged in court</button>` : ""}</h3>${off ? `<p class="m">${plural(off, "more is", "more are")} in the book but not in force now${dead ? off === 1 ? ", and its case is still in court" : `, and ${dead === off ? "their cases are" : dead === 1 ? "one of them is" : dead + " of them are"} still in court` : ""}.</p>` : ""}`;
  }
  function controls(data) {
    const n = k => data.filter(l => l.cats.includes(k)).length, mixed = data.filter(l => l.cats.length > 1).length, w = el("div", "ch67-controls");
    const chips = [["all", data.length]].concat(KS.map(k => [k, n(k)])).concat([["mixed", mixed], ["court", data.filter(l => suing(l.L)).length]]).filter(([k, c]) => c || k === "all" || k === LF).filter(([k, c]) => c !== data.length || k === "all" || k === LF); // a status no law has is not offered
    w.innerHTML = `<label class="ch67-search"><span>Search the lawbook</span><input id="ch67-q" type="search" data-k="ch67-q" autocomplete="off" placeholder="Search by title, provision, status or case number" value="${E(LQ)}"></label><div class="ch67-chips" role="group" aria-label="Filter laws by status">${chips.map(([k, c]) => `<button type="button" class="ch67-fc" data-f="${k}" aria-pressed="${LF === k}" ${c || k === "all" ? "" : "disabled"} data-t="${E(lab(k) + (DESC[k] ? ": " + DESC[k] : ""))}"><span>${E(lab(k))}</span><b>${c}</b></button>`).join("")}</div><p class="m ch67-count" role="status" aria-live="polite"></p>`;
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
    // In a narrow window there is no second column: the law opens under its own row, not below the whole list.
    const narrow = matchMedia("(min-width: 1px)")/* the list has the whole page at every size, so a law always opens under its own row */, home = detailWrap && detailWrap.parentNode;
    // Beside a long list the open law stays in view. One taller than the window can still be scrolled to its end, with no scroll bar of its own.
    function stick() { const sc = ws.closest(".main"), bar = sc && sc.querySelector(":scope > header.top"); if (detailWrap) detailWrap.style.top = Math.min((bar ? bar.offsetHeight : 0) + 8, (sc ? sc.clientHeight : innerHeight) - detailWrap.offsetHeight - 8) + "px"; }
    if (detailWrap) detailWrap.addEventListener("toggle", stick, true);
    function place() {
      if (!detailWrap || !home) return; const r = narrow.matches && selL != null ? rowById.get(String(selL)) : null;
      if (r && !r.hidden) { if (r.nextSibling !== detailWrap) r.after(detailWrap); } else if (detailWrap.parentNode !== home) home.append(detailWrap);
      stick();
    }
    narrow.addEventListener("change", function moved() { if (ws.isConnected) place(); else narrow.removeEventListener("change", moved); });
    const reg = ws.querySelector(".ch67-reg"), count = ws.querySelector(".ch67-count"), sub = ws.querySelectorAll(".ch67-group");
    function apply() {
      const q = LQ.trim().toLowerCase(); if (reg) reg.classList.toggle("ch67-whole", !q && LF === "all"); let shown = 0, firstId = null;
      for (const r of rows) { const l = byId.get(r.dataset.law), ok = (LF === "all" || (LF === "mixed" ? l.cats.length > 1 : LF === "court" ? suing(l.L) : l.cats.includes(LF))) && (!q || hs.get(r.dataset.law).includes(q)); r.hidden = !ok; if (ok) { shown++; if (!firstId) firstId = r.dataset.law; } }
      for (const g of sub) g.hidden = ![...g.querySelectorAll("[data-law]")].some(r => !r.hidden);
      if (selL == null || !rows.some(r => r.dataset.law === String(selL) && !r.hidden)) selL = !ws.classList.contains("ch67-la") || shown === 1 ? firstId : null; /* the list opens closed; the only match of a search opens by itself */
      for (const r of rows) { const on = String(selL) === r.dataset.law; r.classList.toggle("on", on); if (r.matches("button")) r.setAttribute(ws.classList.contains("ch67-la") ? "aria-expanded" : "aria-pressed", on); if (r.matches("details.ch67-law") && ws.classList.contains("ch67-lb") && q && !r.hidden && shown <= 6) r.open = true; }
      if(detailWrap){
        const id=selL==null?null:String(selL);
        if(id!==mountedId){
          const l=id==null?null:byId.get(id);
          if(l){const d=lawDetail(l);d.hidden=false;detailWrap.replaceChildren(d)}
          else detailWrap.replaceChildren();
          mountedId=id;
        }
      }else dets.forEach((d, id) => { d.hidden = String(selL) !== id; });
      place();
      for (const b of ws.querySelectorAll(".ch67-fc")) b.setAttribute("aria-pressed", b.dataset.f === LF);
       if (count) count.textContent = shown === data.length ? "" : "Showing " + shown + " of " + data.length + " law" + (data.length === 1 ? "" : "s") + (LF === "all" ? "" : " · status: " + lab(LF)) + (q ? " · search: “" + LQ.trim() + "”" : "");
      const none = ws.querySelector(".ch67-none"); if (none) none.hidden = shown > 0;
    }
    ws.querySelector("#ch67-q").addEventListener("input", e => { LQ = e.target.value; apply(); });
    for (const b of ws.querySelectorAll(".ch67-fc")) b.addEventListener("click", () => { LF = LF === b.dataset.f && b.dataset.f !== "all" ? "all" : b.dataset.f; apply(); });
    for (const r of rows) if (r.matches("button")) r.addEventListener("click", () => { selL = ws.classList.contains("ch67-la") && String(selL) === r.dataset.law ? null : r.dataset.law; const y0 = r.getBoundingClientRect().top; apply(); { const v = r.closest(".main"), dy = r.getBoundingClientRect().top - y0; if (v && Math.abs(dy) > 1) v.scrollTop += dy; } /* the law closed above this row must not pull the row away */ if (selL != null && typeof bringIn === "function" && ws.classList.contains("ch67-la") && r.getBoundingClientRect().bottom > innerHeight - 260) bringIn(r); /* a law low on the page opens where it can be read */ });
    for (const r of rows) if (r.matches("details")) r.addEventListener("toggle", () => { if (r.open) { selL = r.dataset.law; for (const x of rows) if (x !== r && x.matches("details") && x.open) x.open = false; } });
    apply();
  }
  // The bills now before the legislature, from lawPendingH() (ui.js, pure): the lawbook of a new player is empty, so show where law is being made.
  function pendEl() { if (typeof lawPendingH !== "function") return null; const h = lawPendingH(); if (!h) return null; const t = document.createElement("template"); t.innerHTML = h; return t.content.firstElementChild; }
  function outcomes(orig) {
    const secs = [...orig.querySelectorAll(":scope > section.policy-portfolio")]; if (!secs.length) return null;
    const d = el("details", "ch67-more"); d.append(el("summary", "", "Measured outcomes and laws passed without you")); secs.forEach(s => d.append(s)); return d;
  }
  // Whose laws this page holds: a President and members of Congress work on the nation's laws, everybody else on the state's.
  const lawFed = () => G.off === 2 || G.off === 4 || G.off === 5, lawPlace = () => lawFed() ? "United States" : sn(G.home);
  /* The national counterpart of the state's rules list. Terms and the override: U.S. Constitution, Art. I secs. 2, 3 and 7, Art. II sec. 1. The two money figures are this game's own. */
  function fedRules() {
    const F = G.F || {}, w = el("div", "c law-baseline"), R = [["U.S. House term", "Two years"], ["U.S. Senate term", "Six years"], ["President’s term", "Four years"], ["Votes to override a veto", "Two thirds of each chamber"]];
    if (Number.isFinite(F.dpt)) R.push(["Federal debt", Math.round(F.dpt) + "% of the economy"]);
    if (Number.isFinite(F.def)) R.push([F.def < 0 ? "Yearly surplus" : "Yearly deficit", f1(Math.abs(F.def)) + "% of the economy"]);
    w.innerHTML = `<h3>Where the nation stands today</h3><p class="m">What was already in place before any new law.</p><div class="law-register-summary">${R.map(r => `<div><b>${E(r[1])}</b><small>${E(r[0])}</small></div>`).join("")}</div>`; return w;
  }
  // The first weeks: no new law is in the book yet. The page offers three first bills already checked with the chamber, the bills closest to becoming law, and the rules everybody lives under today.
  const lwStep = b => b.st === "exec" ? 3 : b.st === "conference" || b.org && b.ch !== b.org ? 2 : b.st === "calendar" ? 1 : 0;
  function lwNear(top) {
    const f = lawFed(), one = !f && G.home === "NE", names = ["Committee", "Floor vote", ...(one ? [] : ["Second chamber"]), f ? "President" : "Governor"];
    const L = (G.bills || []).filter(b => ["exec", "conference", "calendar", "committee"].includes(b.st) && (b.lvl ? b.lvl === "F" : !!isFedCh(b.ch)) === f).sort((x, y) => lwStep(y) - lwStep(x) || (y.sp && y.sp.id === 0) - (x.sp && x.sp.id === 0) || x.id - y.id);
    if (top) L.splice(0, L.length, ...L.filter(b => b.sp && b.sp.id === 0)); if (!L.length) return null;
    const lead = !top && L.find(b => b.sp && b.sp.id === 0); if (lead) L.splice(L.indexOf(lead), 1); if (!L.length) return null; /* the player's own bill stands on the stage above */
    const row = b => { const sp = b.sp && b.sp.id === 0 ? G.me : b.sp && b.sp.id ? who(b.sp.id) : null, at = Math.min(names.length - 1, one && lwStep(b) === 3 ? 2 : lwStep(b));
      const next = b.st === "exec" ? (G.off === 1 || G.off === 2 ? "Waiting for your signature" : `The ${f ? "President" : "governor"} signs or vetoes it next`) : b.st === "conference" ? "The two chambers are settling one text" : b.st === "calendar" ? `The ${CHN[b.ch] || "chamber"} votes on it next` : b.hn ? `The ${CHN[b.ch] || ""} committee has held its hearing and votes on it next` : `A ${CHN[b.ch] || ""} committee has to hear it`;
      return `<li class="law-pending-row lw-row"><span class="lw-face">${sp ? portrait(sp, 48) : ic("laws", 22)}</span><span class="lw-b"><b>${E(b.t)}</b><small>${b.sp && b.sp.id === 0 ? "Your bill" : sp ? E(sp.nm) + " (" + E(sp.p) + ")" : "From the leadership"}. ${E(next)}.</small></span><span class="lw-track" role="img" aria-label="Step ${at + 1} of ${names.length}: ${E(names[at])}">${names.map((n, i) => `<i class="${i < at ? "done" : i === at ? "at" : ""}"><u></u>${E(n)}</i>`).join("")}</span><button class="s" aria-label="Open ${E(b.t)}" onclick="tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()">Open</button></li>`; };
    if (top) { const b = L[0], at = Math.min(names.length - 1, one && lwStep(b) === 3 ? 2 : lwStep(b)), t = el("template"), chn = CHN[b.ch] || "chamber";
      const say = b.st === "exec" ? `It passed. The ${f ? "President" : "governor"} signs or vetoes it next.` : b.st === "conference" ? "The two chambers passed different versions and are settling one text." : b.st === "calendar" ? `The committee sent it on. The ${chn} votes on it next.` : b.hn ? `The ${chn} committee has held its hearing. It votes on the bill next.` : lwStep(b) === 2 ? `It passed its first chamber. A ${chn} committee has to hear it next.` : `A ${chn} committee has to hear it before anything else happens.`;
      t.innerHTML = stgH({ k: "law", scene: "law-library", poster: stgPrintH(b.t, "Your bill", b.st === "exec" ? `On the ${f ? "President" : "governor"}’s desk` : `Now in the ${chn}`), kick: "Closest to carrying your name", h: E(b.t),
        say: `<p class="bst-lead">${E(say)}</p><ol class="bst-steps" aria-label="Step ${at + 1} of ${names.length}: ${E(names[at])}">${names.map((n, i) => `<li class="${i < at ? "done" : i === at ? "at" : ""}">${E(n)}</li>`).join("")}</ol>`,
        acts: [{ main: 1, t: "Work on this bill", n: "See who would vote for it and who to talk to.", on: `tab='Legislature';CHV='${b.ch}';G.foc=${b.id};render()` }, { t: "Write another bill", n: "Nothing stops you from having two before the chamber.", on: "tab='Draft';render()" }] }); return t.content.firstElementChild; }
    const w = el("section", "law-pending lw-near"); w.setAttribute("aria-label", "Bills not yet law");
    w.innerHTML = `<h3>${lead ? "Also on the way" : "Closest to becoming law"}</h3><p class="lw-sub">${plural(L.length, lead ? "other bill is" : "bill is", lead ? "other bills are" : "bills are")} before ${f ? "Congress" : "the legislature"}. Gold marks the step each one is at.</p><ul>${L.slice(0, 5).map(row).join("")}</ul>${L.length > 5 ? `<p class="lw-sub"><button class="lnk" onclick="tab='Legislature';render()">See the other ${L.length - 5} in the Chamber</button></p>` : ""}`;
    return w;
  }
  function emptyLaws(orig) {
    const ex = G.off === 1 || G.off === 2, out = G.off < 0, f = lawFed(), house = f ? "Congress" : "the legislature", w = el("section", "ch67-empty ch67-empty2 lw-first");
    let ideas = []; try { ideas = typeof starterIdeas === "function" ? starterIdeas() : []; } catch (e) { ideas = []; }
    const t = out ? "No new law has passed yet" : ex ? "Put your name on a law" : "Write your first law", say = out ? "Laws are made by the people in office. You can practice on a bill now, so you know the work before you run." : G.off === 1 ? "A bill becomes law when you sign it. You can also ask your party’s leader in the legislature to file one for you." : G.off === 2 ? "A bill becomes law when Congress passes it and you sign it. You can also ask your party’s leader in Congress to file one for you." : "It will be listed on this page, with what it costs and what it changes.";
    w.innerHTML = `<small class="ch67-kick">${E(lawPlace())}</small><h3>${t}</h3><p>${E(say)}${ideas.length ? ` ${ideas.length === 1 ? "Here is a first bill" : `Here are ${ideas.length === 2 ? "two" : "three"} first bills`}, checked with ${ex ? "that" : "your"} chamber today.` : ""}</p>`;
    if (ideas.length && typeof DeskTools !== "undefined") w.insertAdjacentHTML("beforeend", DeskTools.bills(ideas));
    if (ideas.length) { const g = el("ul", "lw-cards"); g.innerHTML = ideas.map((x, i) => { const win = x.yy * 2 > x.tot; return `<li><button type="button" class="lw-card" onclick="tab='Draft';starterUse(${i})"><span class="lw-art" style="${paVars(G.me && G.me.p)}">${paArt(x.area === "housing" ? "porch" : BILL_ART[x.area] || "office", "")}</span><b>${E(x.text.replace(/\.$/, ""))}</b><span class="lw-vote"><span class="lw-bar"><i class="${win ? "win" : "lose"}" style="width:${Math.round(x.yy / x.tot * 100)}%"></i><u></u></span><small>${x.yy} of ${x.tot} would vote Yea today</small></span><em>Start with this bill</em></button></li>`; }).join(""); w.append(g); }
    const row = el("div", "ch67-actions"), a = go(out ? "Practice writing a bill" : ideas.length ? "Write my own bill" : "Draft a bill", "Draft"), c = go("See the bills", "Legislature");
    /* a governor or President signs bills, so the bills come first for them; a lawmaker writes one */
    (ex ? c : a).classList.remove("s"); row.append(...(ex ? [c, a] : [a, c])); w.append(row);
    return w;
  }
  function firstLaws(ws, orig) {
    const left = el("div", "lw-left"), side = el("aside", "lw-side"), near = lwNear(), bs = lawFed() ? fedRules() : orig.querySelector(".law-baseline"), o = outcomes(orig);
    const mine = lwNear(1), lead = mine || emptyLaws(orig); if (!mine) lead.classList.add("bst"); if (near) left.append(near); if (o) left.append(o); if (bs) side.append(bs);
    const d = el("details", "ch67-legend"); d.innerHTML = `<summary>What the labels on a law mean</summary><dl>${KS.map(k => `<dt>${chip(k, lab(k))}</dt><dd>${E(DESC[k])}</dd>`).join("")}</dl>`; side.append(d);
    ws.classList.add("lw"); ws.replaceChildren(lead, left, side); return ws;
  }

  // ---- Laws A: register (table with compact status controls; the selected law's provisions and history alongside)
  function lawsA(main, orig) {
    // a law under challenge can still be lost, so it is read first; the rest stay newest first, and what binds nobody now comes last
    const rank = l => !l.cats.includes("inforce") ? 0 : suing(l.L) ? 2 : 1, data = lawsData().slice().sort((a, b) => rank(b) - rank(a)), ws = el("div", "ch67-ws ch67-la");
    ws.innerHTML = `<div class="ch67-bar"><div>${data.length ? leadH(data) : `<small class="ch67-kick">The lawbook · ${E(lawPlace())}</small>`}</div></div>`;
    if (!data.length) return firstLaws(ws, orig);
    // The law to know first: your own newest, otherwise one a court could still strike down, otherwise the newest.
    let firstId = null;
    const words = t => new Set(String(t).toLowerCase().replace(/<[^>]*>/g, "").match(/[a-z]{3,}|\d+/g) || []), same = (a, b) => { const A = words(a), B = [...words(b)]; return B.length > 0 && B.filter(w => A.has(w) || A.has(w.replace(/s$/, ""))).length / B.length >= .6; }; // a title that already says what the law does is not said twice
    { const sinceOf = L => { try { const s = (G.snap || []).concat(G.nlaws || []).find(x => (!x.state || x.state === G.home) && policyLaw(x, G.S[G.home]) === L), v = s && typeof lgStory === "function" ? lgStory(s).v : null; return v && !/^(Inconclusive|Too early)/i.test(v.l) ? E(v.l.replace(/^One favorable signal, not yet convincing$/, "Early signs are good").replace(/^One troubling signal, not yet convincing$/, "Early signs are bad")) : ""; } catch (e) { return ""; } };
      const voteOf = L => { const b = (G.done || []).find(x => x && x.t === L.title.replace(/^\[Federal\]\s*/, "") && x.st === "law" && x.rcl && x.rcl.y && x.rcl.n); return b ? `${b.rcl.y.length} to ${b.rcl.n.length} in the ${E(CHN[b.rcl.ch] || "chamber")}` : ""; };
      const reach = L => { const o = L.items.flatMap(outsOf)[0]; return o ? E(cap1(o)) : ""; };
      const own = l => l.L.by === 0 || l.L.sp === 0 || (G.me.acc || []).some(a => a.t === l.L.title), f = data.find(own) || data[0], L = (firstId = f.L.id, f.L), sue = suing(L), c = sue && suits(L).find(x => x.st !== "closed"), nm = L.title.replace(/^\[Federal\]\s*/, ""), t = el("template");
      t.innerHTML = stgH({ k: "law", scene: "law-library", poster: stgPrintH(nm + " " + gist(L), own(f) ? "Your law" : lvl(L), "Since " + Q(L.q), stgArtOf(L.title, gist(L))), kick: own(f) ? "Your name is on this one" : f.cats.includes("struck") ? (sue ? "A court struck this down; the case goes on" : "A court struck this down") : sue ? "A court could still strike this down" : "The newest law", h: E(nm), say: same(nm, gist(L)) ? "" : `<p class="bst-lead">${gist(L)}.</p>`,
        facts: [["What it has done", reach(L)], ["What it comes to", E(felt(L))], ["Who uses it", (o => o ? big(o[1]) + (o[0] === "homesCompleted" ? " homes finished" : " people") : "")(L.items.flatMap(it => Object.entries(it.out || {})).find(x => ["claims", "enrolled", "homesCompleted"].includes(x[0]) && x[1] > 0))], ["Since it passed", sinceOf(L)], ["Final vote", voteOf(L)], ["Now", f.cats.length === 1 && f.cats[0] === "inforce" ? "" : f.cats.map(k => E(lab(k))).join(", ")], ["In court", c ? `${E(c.nm)}<br>Next ruling ${E(Q(Math.max(c.due, G.n.q)))}` : ""]],
        acts: [{ main: 1, t: "Read this law", n: "Every provision, and what has changed since.", on: `const r=document.querySelector('.ch67-row[data-law=&quot;${L.id}&quot;]');if(r.getAttribute('aria-expanded')!=='true')r.click();bringIn(r)` }, { t: "Write a bill", n: "Add to the lawbook, or change what is in it.", on: "tab='Draft';render()" }] }); ws.append(t.content.firstElementChild); }
    ws.append(controls(data));
    const body = el("div", "ch67-la-body"), reg = el("div", "ch67-reg"); reg.setAttribute("role", "group"); reg.setAttribute("aria-label", "Laws");
    reg.append(el("div", "ch67-reg-head", "<span>Law</span><span>Enacted</span><span>Level</span><span>Status</span>"));
    data.forEach(l => { const b = el("button", "ch67-row"); b.type = "button"; b.dataset.law = l.L.id;
      b.innerHTML = `<i class="ch67-art" data-subject="${stgArtOf(l.L.title, gist(l.L))}" aria-hidden="true" style="${E(paVars(G.me && G.me.p))}">${paTall(stgArtOf(l.L.title, gist(l.L)))}</i><span class="ch67-t">${E(l.L.title.replace(/^\[Federal\]\s*/, ""))}${l.L.ord ? " <small>(order)</small>" : ""}<small class="ch67-gist">${gist(l.L).replace(/(?:regulation|rules) by [\d.]+ points?/, "$& on a scale of 10")}</small>${felt(l.L) ? `<small class="ch67-felt">${E(felt(l.L))}</small>` : ""}</span><span>${E(Q(l.L.q))}</span><span>${E(lvl(l.L).replace(" law", ""))}</span><span>${l.cats.length ? l.cats.map(k => chip(k, lab(k))).join(" ") : chip("none", "No provisions")}${suing(l.L) ? " " + chip("susp", "In court") : ""}</span>`; reg.append(b); });
    reg.append(el("p", "m ch67-none", "No law matches. Clear the search or choose All laws.")); reg.querySelector(".ch67-none").hidden = true;
    // the law at the head of the page is not listed again under it, until the list is searched or the law is opened
    if (data.length > 2 && firstId != null) { const r = [...reg.querySelectorAll(".ch67-row")].find(r => r.dataset.law === String(firstId)); if (r) { r.classList.add("ch67-first"); reg.prepend(el("p", "ch67-restk", "The rest of the lawbook")); } }
    const det = el("div", "ch67-detail-wrap");
    // The eager path is retained only as a paired browser benchmark control.
    const lazyDetails=!window.__ch152EagerLawbook;
    if(!lazyDetails)data.forEach(l => det.append(lawDetail(l)));
    { const pn = pendEl(); if (pn) { const left = el("div", "ch67-left"); left.append(reg, pn); body.append(left, det); } else body.append(reg, det); } ws.append(body); const o = outcomes(orig); if (o) ws.append(o); queueMicrotask(() => wire(ws, data, lazyDetails)); return ws;
  }

  // ---- Laws B: statute book (chapters by year, each law an expandable entry; provisions in place)
  function lawsB(main, orig) {
    const data = lawsData(), ws = el("div", "ch67-ws ch67-lb");
    ws.innerHTML = `<div class="ch67-bar"><div><small class="ch67-kick">The lawbook · ${E(lawPlace())}</small></div></div>`;
    if (!data.length) return firstLaws(ws, orig);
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
    // Save warnings are not part of the replaced layout: they stay visible above it (a hidden "not saved" warning loses careers).
    const notice = c => c.matches(".c[role=alert], .c[role=status]:not(#sb-status)");
    for (const c of [...main.children]) if (c !== scene && !c.classList.contains("rec-Stories") && !notice(c)) orig.append(c);
    let ws; try { ws = fn(main, orig); } catch (e) { if (console.warn) console.warn("CH67 failed; V8.4.4 shown.", e); for (const c of [...orig.children]) main.append(c); return; }
    main.append(ws, orig);
    const files = main.querySelector(":scope > .rec-Stories"); if (files) main.append(files); // the register of all stories stands after the stories themselves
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
