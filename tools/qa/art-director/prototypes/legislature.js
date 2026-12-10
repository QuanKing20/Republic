"use strict";
// LEGISLATURE-INSTITUTIONAL-PILOT — two independent compositions over the shipped chamber model.
//
//   M1 "The Division Floor"  a dark chamber: the seating plan as the room, the division board as the record,
//                            the order of business and the committees below it.
//   M2 "The Order Paper"     a legislative paper: numbered orders of the day, committee notices, a whip's margin
//                            with the arithmetic and an engraved plan.
//
// Neither is Executive L's reading column. Both read the same model, call the game's own `hemi()`, `bCard()`,
// `convoH()` and `stages()`, and add no state: no saved field, no `rnd()`, no person created by rendering.
// `XPSEL` holds the only local choice (which chamber, how the plan is coloured, which bill is open) and is not saved.
(function () {
  const E = typeof esc === "function" ? esc : s => String(s);
  const X = {};
  const SEL = () => (window.XPSEL || {});
  const pick = (k, v) => window.LGPROTO.pick(k, v);

  const qn = q => { const m = String(q || "").match(/Q([1-4])\s+(\d{4})/); return m ? +m[2] * 4 + +m[1] : 0; };
  const allCh = () => (typeof CHALL !== "undefined" ? CHALL : ["SH", "SS", "USH", "USS"]).filter(c => members(c).length);
  const mineCh = () => (typeof pch === "function" ? pch() : null);
  const fed = ch => (typeof FEDQ === "function" ? FEDQ(ch) : ch === "USH" || ch === "USS");
  const nm = id => (typeof nmOf === "function" ? nmOf(id) : "Member");

  /** The chamber being read, the members in it, and its organisation. Pure: reads only. */
  function state() {
    const all = allCh(), want = SEL().lgCh, my = mineCh();
    const ch = all.includes(want) ? want : (all.includes(my) ? my : all[0]);
    const M = members(ch), ld = (G.ld && G.ld[ch]) || { maj: "D", lead: null, min: null };
    return { all, ch, M, ld, d: M.filter(m => m.p === "D").length, mine: my === ch };
  }
  const mode = () => { const m = SEL().lgMode; return typeof m === "string" && m ? m : "party"; };
  const billsIn = ch => G.bills.filter(b => b.ch === ch);
  const allBills = ch => [...G.bills, ...(G.done || [])].filter(b => b.ch === ch);

  /** The player's own bills that are still in motion, in the order a member would work them. */
  function own(ch) {
    const order = { calendar: 0, committee: 1, conference: 2, exec: 3 };
    return billsIn(ch).filter(b => b.sp.id === 0 && !b.req && Object.hasOwn(order, b.st))
      .sort((a, b) => order[a.st] - order[b.st] || a.id - b.id);
  }
  const routine = ch => billsIn(ch).filter(b => !(b.sp.id === 0 && !b.req));
  function focus(ch) {
    const f = SEL().lgFocus;
    return f != null && billsIn(ch).some(b => b.id === +f) ? +f : null;
  }
  const sponsor = b => b.sp.id === 0 ? "You" : nm(b.sp.id) + " (" + b.sp.p + ")";
  const stageName = b => (typeof STG !== "undefined" && STG[b.st]) || b.st;
  const need = ch => { const M = members(ch); return Math.floor(M.length / 2) + 1; };
  const slots = () => (typeof G.cap === "number" ? G.cap : 0);

  function ruleOf(ch) {
    if (ch === "USS") return "Cloture needs 60 of 100; fiscal bills may use budget reconciliation (51 votes) once a year; the Vice President’s party breaks ties.";
    if (fed(ch)) return "The Speaker controls the floor; the majority usually needs most of its own caucus.";
    return "Simple majority; the governor may veto and two-thirds of each chamber overrides.";
  }

  /** The most recent recorded division in this chamber, read from the bills that carry one. */
  function lastDivision(ch) {
    let best = null, t = -1;
    for (const b of allBills(ch)) {
      if (!b.rcl || b.rcl.ch !== ch) continue;
      const q = qn((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q);
      if (q >= t) { t = q; best = b; }
    }
    return best;
  }
  function divisions(ch) {
    return allBills(ch).filter(b => b.rcl && b.rcl.ch === ch)
      .sort((a, b) => qn((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q) - qn((a.rc || []).slice(-1)[0] && (a.rc || []).slice(-1)[0].q))
      .slice(0, 4);
  }

  // ---------------------------------------------------------------- shared blocks
  function chamberTabs(ch, cls) {
    return allCh().map(c => `<button class="${cls}${c === ch ? " on" : ""}" aria-pressed="${c === ch}"
      title="${E(CHN[c])}" onclick="LGPROTO.pick('lgCh','${c}')">${E(CHN[c])}${mineCh() === c ? `<span class="lg-star" aria-label="your chamber">★</span>` : ""}</button>`).join("");
  }

  function filterBar(ch) {
    const m = mode(), list = billsIn(ch).filter(b => ["committee", "calendar", "conference", "exec"].includes(b.st)).slice(0, 10);
    return `<label class="lg-filter"><span>Colour the chamber by</span><select aria-label="Colour the chamber by" onchange="LGPROTO.pick('lgMode',this.value)">
      <option value="party"${m === "party" ? " selected" : ""}>Party and wing</option>
      <option value="trust"${m === "trust" ? " selected" : ""}>Trust in you</option>
      ${list.map(b => `<option value="b${b.id}"${m === "b" + b.id ? " selected" : ""}>Likely vote: ${E(b.t.slice(0, 32))}</option>`).join("")}</select></label>`;
  }

  function legend(m, b) {
    if (b) return `<i class="lg-sw ok"></i>likely yea <i class="lg-sw un"></i>undecided <i class="lg-sw no"></i>likely nay`;
    if (m === "trust") return `<i class="lg-sw ok"></i>trusts you <i class="lg-sw un"></i>neutral <i class="lg-sw no"></i>distrusts you`;
    return `<i class="lg-sw D"></i>Democrats <i class="lg-sw R"></i>Republicans · darker is further from the centre`;
  }

  function leaders(ch, ld) {
    const row = (m, t) => !m ? "" : `<li class="lg-leader"><button class="lg-face" onclick="openPro(${m.id})" aria-label="Open ${E(m.nm)}">${portrait(m, 40)}</button>
      <span><small>${E(t)}</small><b>${m.P ? "You" : E(m.nm)}</b><em>${E(m.p)}${m.fac != null ? " · " + E(typeof FNAME === "function" ? FNAME(m.fac) : "") : ""}</em></span></li>`;
    const exec = fed(ch) ? G.prs : G.gov;
    return `<ul class="lg-leaders">${row(typeof who === "function" ? who(ld.lead) : null, (typeof LEADN !== "undefined" && LEADN[ch]) || "Leader")}${row(typeof who === "function" ? who(ld.min) : null, "Minority leader")}${row(exec, fed(ch) ? "President" : "Governor")}</ul>`;
  }

  function figures(st) {
    const M = st.M, n = need(st.ch);
    const live = billsIn(st.ch).find(b => b.st === "calendar") || billsIn(st.ch).find(b => b.st === "committee") || null;
    let proj = null; try { if (live) proj = whip(live, st.ch); } catch (e) { proj = null; }
    const d = (label, big, note) => `<div><dt>${E(label)}</dt><dd><b>${E(big)}</b><small>${E(note)}</small></dd></div>`;
    return `<dl class="lg-figures">
      ${d("Seats", M.length, st.d + " D · " + (M.length - st.d) + " R")}
      ${d("Majority", n, "of " + M.length + " needed to pass")}
      ${st.ch === "USS" ? d("Cloture", 60, "Yeas to end debate") : ""}
      ${d("Projected yea", proj ? proj.yy : "—", proj ? "projection on " + live.t.slice(0, 40) : "no bill on the calendar or in committee")}
      ${d("Your schedule", slots(), "slot" + (slots() === 1 ? "" : "s") + " left this quarter")}
    </dl>`;
  }

  /** The record: totals as counts, the names behind a disclosure. A projection is never drawn here. */
  function division(ch, compact) {
    const b = lastDivision(ch);
    if (!b) return `<section class="lg-div${compact ? " compact" : ""}"><h3>Division</h3>
      <p class="lg-note">No division has been recorded in this chamber. The seating plan shows alignment, not a vote.</p></section>`;
    const r = b.rcl, p = r.p || [], nv = r.nv || [], total = r.y.length + r.n.length + p.length + nv.length;
    const tile = (k, v, l) => `<div class="lg-tile vote-${k}" data-count="${v}"><small>${l}</small><b>${v}</b></div>`;
    const groups = [["y", "Yea", r.y], ["n", "Nay", r.n], ["p", "Present", p], ["nv", "Not voting", nv]];
    return `<section class="lg-div${compact ? " compact" : ""}" aria-label="Recorded division">
      <header><small>Recorded division · ${E(r.kind)}</small><b>${E(b.t)}</b></header>
      <div class="lg-tiles">${tile("y", r.y.length, "Yea")}${tile("n", r.n.length, "Nay")}${tile("p", p.length, "Present")}${tile("nv", nv.length, "Not voting")}</div>
      <p class="lg-note">${total} members recorded · ${E((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q)} · grouped by the vote, not by party.</p>
      <details class="lg-breakdown"><summary>Names by division</summary>${groups.map(([k, l, ids]) => `<div class="lg-names vote-${k}"><small>${l} · ${ids.length}</small>${ids.map(id => { const m = typeof who === "function" ? who(id) : null; return `<span>${E(m ? m.nm : "Member " + id)}</span>`; }).join("")}</div>`).join("")}</details>
    </section>`;
  }

  function record(ch) {
    const list = divisions(ch);
    if (!list.length) return `<p class="lg-note">No recorded division yet. Votes are recorded when the chamber divides, not when a bill is filed.</p>`;
    return `<ol class="lg-record">${list.map(b => { const r = b.rcl; const ok = r.y.length > r.n.length;
      return `<li><span class="lg-rec-t">${E(b.t)}</span><small class="lg-rec-q">${E((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q)} · ${E(r.kind)}</small>
        <span class="lg-rec-v${ok ? " carried" : ""}">${r.y.length}–${r.n.length}${p_(r) ? " · " + p_(r) : ""} <em>${ok ? "carried" : "not carried"}</em></span></li>`; }).join("")}</ol>`;
  }
  const p_ = r => ((r.p || []).length + (r.nv || []).length) ? (r.p || []).length + (r.nv || []).length + " other" : "";

  function committees(st) {
    const rows = (G.cm[st.ch] || []).map(c => { const chair = typeof who === "function" ? who(c.chair) : null;
      return `<tr><td><b>${E(c.nm)}</b></td><td>${c.mem.length}</td><td>${chair ? `<button class="lg-lnk" onclick="openPro(${chair.id})">${E(chair.nm)}</button> <small>(${E(chair.p)})</small>` : "—"}</td></tr>`; }).join("");
    const pc = G.pcm || [];
    const ask = st.mine ? `<div class="lg-requests"><small>Request seats</small>${[0, 1].map(i => `<select aria-label="Committee seat preference ${i + 1}" onchange="setPcm(${i},this.value)">
      <option value="">—</option>${COMS.map(c => `<option value="${c[0]}"${pc[i] === c[0] ? " selected" : ""}>${E(c[1])}</option>`).join("")}</select>`).join("")}</div>` : "";
    return `<table class="lg-table"><thead><tr><th>Committee</th><th>Members</th><th>Chair</th></tr></thead><tbody>${rows}</tbody></table>${ask}`;
  }

  function caucuses(st) {
    if (!st.mine) return `<p class="lg-note">Caucus business is open to members of the chamber.</p>`;
    const cs = G.cau || [];
    if (!cs.length) return `<p class="lg-note">No caucus has formed in this chamber. They appear when members share a concern.</p>`;
    return `<ul class="lg-caucus">${cs.map(c => { const L = typeof who === "function" ? who(c.lead) : null, me = c.mem.includes(0), n = c.mem.length;
      return `<li><span><b>${E(c.nm)}</b>${c.bip ? ` <em class="lg-bip">bipartisan</em>` : ""}<small>Chair ${L ? E(nm(L.id)) : "?"} · ${n} member${n === 1 ? "" : "s"}${me ? " · you" : ""}</small></span>
        <button class="lg-btn" onclick="${me ? "cauLeave" : "cauJoin"}(${c.id})"${!me && slots() < 1 ? ` disabled title="Your schedule is full this quarter."` : ""}>${me ? "Leave" : "Ask to join"}</button></li>`; }).join("")}</ul>`;
  }

  /** A bill's progression, from the model's own status. */
  function steps(b) {
    const S = ["Committee", "Calendar", "Floor", "Signature"];
    const i = ({ committee: 0, calendar: 1, conference: 2, exec: 2, law: 3 })[b.st];
    return `<ol class="lg-steps" aria-label="Progression">${S.map((s, k) => `<li class="${k < i ? "done" : k === i ? "here" : ""}">${s}</li>`).join("")}</ol>`;
  }

  function docket(st, slipClass) {
    const list = own(st.ch), f = focus(st.ch);
    if (!list.length) return `<div class="lg-empty"><p>No bill of yours is waiting in the ${E(CHN[st.ch])}. Drafting is where a record starts: write the text, check what it costs, then file it.</p>
      <button class="lg-btn" onclick="tab='Draft';render()">Draft a bill</button></div>`;
    return list.map((b, i) => `<article class="lg-order${f === b.id ? " open" : ""}">
      <div class="lg-order-head"><span class="lg-no">${String(i + 1).padStart(2, "0")}</span>
        <div class="lg-order-t"><b>${E(b.t)}</b><small>${E(stageName(b))} · ${E(sponsor(b))}${b.cm ? " · " + E(typeof cmName === "function" ? cmName(b.cm) : b.cm) : ""}</small></div>
        <button class="lg-btn${f === b.id ? " quiet" : ""}" aria-expanded="${f === b.id}" onclick="LGPROTO.pick('lgFocus',${f === b.id ? "null" : b.id})">${f === b.id ? "Close" : "Open"}</button></div>
      ${steps(b)}
      <div class="lg-order-act">${b.st === "committee" || b.st === "calendar" ? `<button class="lg-btn quiet" onclick="focusBill(${b.id})">Run the campaign</button>` : ""}</div>
      ${f === b.id ? `<div class="lg-slip ${slipClass}">${bCard(b)}</div>` : ""}</article>`).join("");
  }

  function routineList(ch) {
    const list = routine(ch).slice(0, 12);
    if (!list.length) return `<p class="lg-note">Nothing else is pending in this chamber.</p>`;
    return list.map(b => `<div class="lg-routine-row"><span class="lg-stamp">${E(stageName(b))}</span><div><b>${E(b.t)}</b><small>${E(sponsor(b))}${b.cm ? " · " + E(typeof cmName === "function" ? cmName(b.cm) : b.cm) : ""}</small></div>${bCard(b)}</div>`).join("");
  }

  const meeting = () => (typeof convoH === "function" ? convoH() : "");
  const gallery = () => G.off < 0
    ? `<p class="lg-gallery">Public gallery. You hold no office: read the docket, the seating and the recorded divisions. Business is handled by the members.</p>` : "";

  // ---------------------------------------------------------------- M1 — the Division Floor
  X.M1 = function () {
    const st = state(), ch = st.ch, m = mode();
    const b = m[0] === "b" ? billsIn(ch).find(x => "b" + x.id === m) || null : null;
    const plate = typeof scenePaintH === "function" ? scenePaintH("legislative-chamber", "lg1-plate") : "";
    const maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    return `<div class="lgs lgs-M1" data-lg="floor" data-ch="${ch}">
      <header class="lg1-mast${plate ? " has-plate" : ""}">${plate}
        <div class="lg1-mast-in"><small class="lg1-kick">The floor · ${E(typeof sn === "function" ? sn(G.home) : G.home)}</small>
          <h2>${E(CHN[ch])}</h2>
          <p>${st.M.length} seats · ${maj} majority ${Math.max(st.d, st.M.length - st.d)}–${Math.min(st.d, st.M.length - st.d)} · ${E(dt())}</p></div>
        <nav class="lg1-chambers" aria-label="Chambers">${chamberTabs(ch, "lg1-ch")}</nav>
      </header>
      ${gallery()}${meeting()}
      ${division(ch)}
      <div class="lg1-stage">
        <section class="lg1-plan" aria-label="${E(CHN[ch])} seating">${hemi(ch, { mode: m === "trust" ? "trust" : "party", bill: b })}
          <div class="lg1-planbar">${filterBar(ch)}<p class="lg1-legend">${legend(m, b)}</p></div></section>
        <aside class="lg1-side">
          <section class="lg1-panel"><h3>The numbers</h3>${figures(st)}</section>
          <section class="lg1-panel"><h3>Leadership</h3>${leaders(ch, st.ld)}<p class="lg1-rule">${E(ruleOf(ch))}</p></section>
        </aside>
      </div>
      <section class="lg1-business" aria-label="Order of business">
        <header class="lg1-sec"><h3>Order of business</h3><small>${own(ch).length} bill${own(ch).length === 1 ? "" : "s"} of yours in the chamber</small><button class="lg-btn" onclick="tab='Draft';render()">Draft a bill</button></header>
        ${docket(st, "on-dark")}
      </section>
      <div class="lg1-low">
        <section class="lg1-cell"><h3>Committees</h3>${committees(st)}</section>
        <section class="lg1-cell"><h3>Caucuses ${typeof hp === "function" ? hp("cau") : ""}</h3>${caucuses(st)}</section>
        <section class="lg1-cell"><h3>Recorded divisions</h3>${record(ch)}</section>
      </div>
      <details class="lg1-routine"><summary>Routine business <small>${routine(ch).length} bill${routine(ch).length === 1 ? "" : "s"} the chamber is handling</small></summary>${routineList(ch)}</details>
    </div>`;
  };

  // ---------------------------------------------------------------- M2 — the Order Paper
  X.M2 = function () {
    const st = state(), ch = st.ch, m = mode();
    const b = m[0] === "b" ? billsIn(ch).find(x => "b" + x.id === m) || null : null;
    const maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    const no = (G.n && G.n.q != null ? G.n.q : 0) + 1;
    return `<div class="lgs lgs-M2" data-lg="paper" data-ch="${ch}">
      <article class="lg2-sheet">
        <header class="lg2-mast">
          <div class="lg2-rule-top"><span>Republic · legislative record</span><span>No. ${no} · ${E(dt())}</span></div>
          <h2>Order Paper</h2>
          <div class="lg2-under"><span>${E(CHN[ch])} · ${E(typeof sn === "function" ? sn(G.home) : G.home)}</span><span>${st.M.length} seats · ${maj} majority ${Math.max(st.d, st.M.length - st.d)}–${Math.min(st.d, st.M.length - st.d)}</span></div>
          <nav class="lg2-editions" aria-label="Editions">${chamberTabs(ch, "lg2-ed")}</nav>
        </header>
        ${gallery()}${meeting()}
        <div class="lg2-grid">
          <section class="lg2-orders">
            <h3><span class="lg2-num">1</span>Orders of the day</h3>
            <p class="lg2-lede">Your own legislation, in the order the chamber will take it.</p>
            <p class="lg2-draft"><button class="lg-btn" onclick="tab='Draft';render()">Draft a bill</button></p>
            ${docket(st, "on-paper")}
          </section>
          <section class="lg2-notices">
            <h3><span class="lg2-num">2</span>Committee notices</h3>
            ${committees(st)}
            <h3><span class="lg2-num">3</span>Members’ notices${typeof hp === "function" ? hp("cau") : ""}</h3>
            ${caucuses(st)}
            <h3><span class="lg2-num">4</span>Leadership</h3>
            ${leaders(ch, st.ld)}
            <p class="lg2-small">${E(ruleOf(ch))}</p>
          </section>
          <aside class="lg2-margin" aria-label="The whip's margin">
            <h3>The numbers</h3>${figures(st)}
            ${division(ch, true)}
            <figure class="lg2-figure">${hemi(ch, { mode: m === "trust" ? "trust" : "party", bill: b })}
              <figcaption>${filterBar(ch)}<span class="lg2-cap">${legend(m, b)}</span></figcaption></figure>
          </aside>
        </div>
        <footer class="lg2-foot">
          <h3>Recorded divisions</h3>${record(ch)}
          <details class="lg2-routine"><summary>Routine business · ${routine(ch).length} bill${routine(ch).length === 1 ? "" : "s"} handled by the chamber</summary>${routineList(ch)}</details>
        </footer>
      </article>
    </div>`;
  };

  // A deterministic restore for the evidence runner: the same saved game, the player's own chamber, the default
  // filter, and no leftover selection from a previous probe. Reads no random numbers and writes no game state.
  window.LGRESET = function (snap) {
    if (!loadText(snap)) return false;
    window.XPSEL = {};
    tab = "Legislature";
    CHV = (typeof pch === "function" && pch()) || (allCh()[0] || "SH");
    HM = "party";
    render();
    return true;
  };

  window.LGPROTO = {
    render(dir) {
      const view = document.querySelector("main.view");
      if (!view || !X[dir]) return false;
      view.innerHTML = X[dir]();
      view.setAttribute("data-lgproto", dir);
      document.body.setAttribute("data-lg", dir);
      this.dir = dir;
      return true;
    },
    renderString(dir) { return X[dir] ? X[dir]() : null; },
    pick(key, value) {
      window.XPSEL = Object.assign({}, window.XPSEL, { [key]: value });
      return this.dir ? this.render(this.dir) : false;
    },
    dirs: Object.keys(X),
  };
})();
