"use strict";
// LEGISLATURE-INSTITUTIONAL-PILOT — two independent compositions over the shipped chamber model.
//
//   M1 "The Division Floor"  a dark chamber: the member's order of business beside the room, the division as a
//                            public record above both, committees and caucuses below.
//   M2 "The Order Paper"     a legislative paper: numbered orders of the day, chamber business, committee notices,
//                            a whip's margin with the arithmetic and an engraved plan.
//
// Neither is Executive L's reading column. Both read the same model, call the game's own `hemi()`, `bCard()`,
// `convoH()` and `stages()`, and add no state: no saved field, no `rnd()`, no person created by rendering.
const legView = (() => {
  const E = esc, X = {};
  let expanded, career, previousCh, lastFocus;

  const qn = q => { const m = String(q || "").match(/Q([1-4])\s+(\d{4})/); return m ? +m[2] * 4 + +m[1] : 0; };
  const allCh = () => (typeof CHALL !== "undefined" ? CHALL : ["SH", "SS", "USH", "USS"]).filter(c => members(c).length);
  const mineCh = () => (typeof pch === "function" ? pch() : null);
  const fed = ch => (typeof FEDQ === "function" ? FEDQ(ch) : ch === "USH" || ch === "USS");
  const nm = id => (typeof nmOf === "function" ? nmOf(id) : "Member");

  /** The chamber being read, the members in it, and its organisation. Pure: reads only. */
  function state() {
    const all = allCh(), want = CHV, my = mineCh();
    const ch = all.includes(want) ? want : (all.includes(my) ? my : all[0]);
    const M = members(ch), ld = (G.ld && G.ld[ch]) || { maj: "D", lead: null, min: null };
    return { all, ch, M, ld, d: M.filter(m => m.p === "D").length, mine: my === ch && member() };
  }
  const mode = () => { const m = HM; return typeof m === "string" && m ? m : "party"; };
  const billsIn = ch => G.bills.filter(b => b.ch === ch);
  const allBills = ch => [...G.bills, ...(G.done || [])].map(b => rclView(b, ch)).filter(Boolean);

  /** The player's own bills that are still in motion, in the order a member would work them. */
  function own(ch) {
    const order = { calendar: 0, committee: 1, conference: 2, exec: 3 };
    return billsIn(ch).filter(b => b.sp.id === 0 && !b.req && Object.hasOwn(order, b.st))
      .sort((a, b) => order[a.st] - order[b.st] || a.id - b.id);
  }
  const routine = ch => billsIn(ch).filter(b => !(b.sp.id === 0 && !b.req));
  function focus(ch) {
    const f = expanded;
    return f != null && billsIn(ch).some(b => b.id === +f) ? +f : null;
  }
  const sponsor = b => b.sp.id === 0 ? "You" : nm(b.sp.id) + " (" + b.sp.p + ")";
  const stageName = b => (typeof STG !== "undefined" && STG[b.st]) || b.st;
  /** Where a bill stands, naming the chamber it has already passed: a bill from the other side starts over in committee here. */
  const standing = b => (b.ch !== b.org && ["committee", "calendar"].includes(b.st) ? "passed the " + CHN[b.org] + ", now " : "") + stageName(b);
  const need = ch => { const M = members(ch); return Math.floor(M.length / 2) + 1; };
  const slots = () => (typeof G.cap === "number" ? G.cap : 0);
  const place = () => (typeof sn === "function" ? sn(G.home) : G.home);
  /** A lawmaking seat is the only state in which this page offers a member's pen: no office, or an executive office, gets none. */
  const member = () => !!mineCh() && members(mineCh()).some(m => m.P);

  // One projection per bill for one render. The figures panel and the chamber-business table read the same bill, so the
  // arithmetic is asked once; the map lives for the render only and writes nothing to the game.
  let PROJ = null;
  function projected(b, ch) {
    if (!PROJ) PROJ = new Map();
    const k = b.id + "|" + ch;
    if (!PROJ.has(k)) { const w = whipN(b, ch), p = { y: w.yf, n: w.nf, u: w.u, tot: w.tot, need: w.need };
      // Use the chamber text and respect an explicit vote over the player's default inclination.
      const action = G.act["v" + b.id];
      if (pch() === ch && action !== undefined) {
        const v = vote(G.me, bv(b, b.ver[ch] || b.p));
        p[Math.abs(v) < LEAN ? "u" : v > 0 ? "y" : "n"]--; p[action === 1 ? "y" : action === 0 ? "n" : "u"]++;
      }
      PROJ.set(k, p); }
    return PROJ.get(k);
  }

  function ruleOf(ch) {
    if (ch === "USS") return "Cloture needs 60 of 100; fiscal bills may use budget reconciliation (51 votes) once a year; the Vice President’s party breaks ties.";
    if (fed(ch)) return "The Speaker controls the floor; the majority usually needs most of its own caucus.";
    return "A bill needs " + passLab(ch) + ". The governor may veto; an override needs " + ovLab(ch) + ".";
  }

  /** The most recent recorded division in this chamber, read from the bills that carry one. */
  function lastDivision(ch) {
    let best = null, t = -1;
    for (const b of allBills(ch)) {
      if (!b.rcl || b.rcl.ch !== ch) continue;
      const q = qn((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q);
      if (!best || q > t || (q === t && b.id > best.id)) { t = q; best = b; }
    }
    return best;
  }
  function divisions(ch) {
    return allBills(ch).filter(b => b.rcl && b.rcl.ch === ch)
      .sort((a, b) => qn((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q) - qn((a.rc || []).slice(-1)[0] && (a.rc || []).slice(-1)[0].q))
      .slice(0, 4);
  }
  const divisionCount = ch => allBills(ch).filter(b => b.rcl && b.rcl.ch === ch).length;

  // ---------------------------------------------------------------- shared blocks
  function chamberTabs(ch, cls) {
    return allCh().map(c => `<button class="${cls}${c === ch ? " on" : ""}" aria-pressed="${c === ch}"
      aria-label="${E(CHN[c])}${mineCh() === c ? ", your chamber" : ""}" title="${E(CHN[c])}" id="lg-tab-${c}" onclick="legView.pick('lgCh','${c}')">${E(CHN[c])}${mineCh() === c ? `<span class="lg-star" aria-hidden="true">★</span>` : ""}</button>`).join("");
  }

  function filterBar(ch) {
    const m = mode(), list = billsIn(ch).filter(b => ["committee", "calendar", "conference", "exec"].includes(b.st));
    return `<label class="lg-filter"><span>Color the chamber by</span><select aria-label="Color the chamber by" onchange="legView.pick('lgMode',this.value)">
      <option value="party"${m === "party" ? " selected" : ""}>Party and wing</option>
      <option value="trust"${m === "trust" ? " selected" : ""}>Trust in you</option>
      ${list.map(b => `<option value="b${b.id}"${m === "b" + b.id ? " selected" : ""}>Likely vote: ${E(b.t.slice(0, 32))}</option>`).join("")}</select></label>`;
  }

  function legend(m, b) {
    if (b) return `<i class="lg-sw ok"></i>likely yea <i class="lg-sw un"></i>undecided <i class="lg-sw no"></i>likely nay`;
    if (m === "trust") return `<i class="lg-sw ok"></i>trusts you <i class="lg-sw un"></i>neutral <i class="lg-sw no"></i>distrusts you`;
    return `<i class="lg-sw D"></i>Democrats <i class="lg-sw R"></i>Republicans · darker is further from the center`;
  }

  function leaders(ch, ld) {
    const row = (m, t) => !m ? "" : m.id == null ? `<li class="lg-leader"><span><small>${E(t)}</small><b>${E(m.nm)}</b></span></li>` : `<li class="lg-leader"><button class="lg-face" onclick="openPro(${m.id})" aria-label="Open ${E(m.nm)}">${portrait(m, 40)}</button>
      <span><small>${E(t)}</small><b>${m.P ? "You" : E(m.nm)}</b><em>${E(m.p)}${m.fac != null ? " · " + E(typeof FNAME === "function" ? FNAME(m.fac) : "") : ""}</em></span></li>`;
    const exec = fed(ch) ? G.prs : G.gov;
    return `<ul class="lg-leaders">${row(typeof who === "function" ? who(ld.lead) : null, (typeof LEADN !== "undefined" && LEADN[ch]) || "Leader")}${row(typeof who === "function" ? who(ld.min) : null, "Minority leader")}${row(exec, fed(ch) ? "President" : "Governor")}${ch === "USS" && typeof vpOf === "function" ? row(vpOf(), "Vice President · presides, breaks ties") : ""}</ul>`;
  }

  /** The arithmetic of the chamber, from the model. `mine` adds the member's own schedule. */
  function figures(st, mine) {
    const M = st.M, n = need(st.ch);
    const live = billsIn(st.ch).find(b => "b" + b.id === mode()) || billsIn(st.ch).find(b => b.st === "calendar") || billsIn(st.ch).find(b => b.st === "committee") || null;
    const proj = live ? projected(live, st.ch) : null;
    const d = (label, big, note) => `<div><dt>${E(label)}</dt><dd><b>${E(big)}</b><small>${E(note)}</small></dd></div>`;
    return `<dl class="lg-figures${mine === false ? " no-me" : ""}">
      ${d("Seats", M.length, st.d + " D · " + (M.length - st.d) + " R")}
      ${d("Majority", n, "of " + M.length + " seats")}
      ${st.ch === "USS" ? d("Cloture", 60, "Yeas to end debate") : ""}
      ${d("Projected yea", proj ? proj.y : "—", proj ? proj.u + " undecided, on " + live.t.slice(0, 26) : "no bill ready to vote")}
      ${mine === false ? "" : d("Your schedule", slots(), "slot" + (slots() === 1 ? "" : "s") + " left this quarter")}
    </dl>`;
  }

  /** The record: totals as counts, the names behind a disclosure. A projection is never drawn here. */
  function division(ch, compact) {
    const b = lastDivision(ch);
    if (!b) return `<section class="lg-div${compact ? " compact" : ""}"><h3>Latest roll call</h3>
      <p class="lg-note">No roll call has been recorded in this chamber. The seating plan shows party, not a vote.</p></section>`;
    const r = b.rcl, p = r.p || [], nv = r.nv || [], total = r.y.length + r.n.length + p.length + nv.length;

    const tile = (k, v, l) => `<div class="lg-tile vote-${k}" data-count="${v}"><small>${l}</small><b>${v}</b></div>`;
    const groups = [["y", "Yea", r.y], ["n", "Nay", r.n], ["p", "Present", p], ["nv", "Not voting", nv]];
    return `<section class="lg-div${compact ? " compact" : ""}" aria-label="Recorded roll call">
      <header><small>Roll call · ${E(r.kind)}</small><b>${E(b.t)}</b>
        <span class="lg-verdict">Yea–nay ${r.y.length}–${r.n.length}</span></header>
      <div class="lg-tiles">${tile("y", r.y.length, "Yea")}${tile("n", r.n.length, "Nay")}${tile("p", p.length, "Present")}${tile("nv", nv.length, "Not voting")}</div>
      <p class="lg-note">${total} members recorded · ${E((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q)} · grouped by the vote, not by party.</p>
      <details class="lg-breakdown"><summary>How each member voted</summary>${groups.map(([k, l, ids]) => `<div class="lg-names vote-${k}"><small>${l} · ${ids.length}</small>${ids.map(id => { const m = typeof who === "function" ? who(id) : null; return `<span>${E(m ? m.nm : "Member " + id)}</span>`; }).join("")}</div>`).join("")}</details>
    </section>`;
  }

  function record(ch) {
    const list = divisions(ch);
    if (!list.length) return `<p class="lg-note">No roll call yet. Votes are recorded when the chamber votes on a bill, not when a bill is filed.</p>`;
    return `<ol class="lg-record">${list.map(b => { const r = b.rcl;
      return `<li><span class="lg-rec-t">${E(b.t)}</span><small class="lg-rec-q">${E((b.rc || []).slice(-1)[0] && (b.rc || []).slice(-1)[0].q)} · ${E(r.kind)}</small>
        <span class="lg-rec-v">${r.y.length}–${r.n.length}${p_(r) ? " · " + p_(r) : ""} <em>yea–nay</em></span></li>`; }).join("")}</ol>`;
  }
  const p_ = r => ((r.p || []).length + (r.nv || []).length) ? (r.p || []).length + (r.nv || []).length + " other" : "";

  /** Two named seat preferences the chair can act on. A bare «—» is not a control a member can read. */
  function seatRequest(st, surface) {
    if (!st.mine) return "";
    const pc = G.pcm || [];
    const field = i => `<label class="lg-pick ${surface}"><span>${i === 0 ? "First choice" : "Second choice"}</span>
      <select aria-label="Committee seat preference ${i + 1}" onchange="setPcm(${i},this.value)">
        <option value=""${pc[i] ? "" : " selected"}>${i === 0 ? "Choose a committee" : "No second choice"}</option>
        ${COMS.map(c => `<option value="${c[0]}"${pc[i] === c[0] ? " selected" : ""}>${E(cmName(c[0], st.ch))}</option>`).join("")}</select></label>`;
    return `<div class="lg-requests"><small>Request seats</small>${field(0)}${field(1)}</div>`;
  }

  function committees(st) {
    const rows = (G.cm[st.ch] || []).map(c => { const chair = typeof who === "function" ? who(c.chair) : null;
      return `<tr><td><b>${E(c.nm)}</b></td><td>${c.mem.length}</td><td>${chair ? `<button class="lg-lnk" onclick="openPro(${chair.id})">${E(chair.nm)}</button> <small>(${E(chair.p)})</small>` : "—"}</td></tr>`; }).join("");
    return `${hearingDesk(st.ch)}<table class="lg-table"><thead><tr><th>Committee</th><th>Seats</th><th>Chair</th></tr></thead><tbody>${rows}</tbody></table>${seatRequest(st, "dark")}`;
  }

  function caucuses(st) {
    if (!st.mine) return `<p class="lg-note">Caucus business is open to members of the chamber.</p>`;
    const cs = G.cau || [];
    if (!cs.length) return `<p class="lg-note">No caucus has formed in this chamber. They appear when members share a concern.</p>`;
    return `<ul class="lg-caucus">${cs.map(c => { const L = typeof who === "function" ? who(c.lead) : null, me = c.mem.includes(0), n = c.mem.length;
      return `<li><span><b>${E(c.nm)}</b>${c.bip ? ` <em class="lg-bip">bipartisan</em>` : ""}<small>Chair ${L ? E(nm(L.id)) : "?"} · ${n} member${n === 1 ? "" : "s"}${me ? " · you" : ""}</small></span>
        <button class="lg-btn" onclick="${me ? "cauLeave" : "cauJoin"}(${c.id})"${!me && slots() < 1 ? ` disabled title="Your schedule is full this quarter."` : ""}>${me ? "Leave" : "Ask to join"}</button></li>`; }).join("")}</ul>`;
  }

  function docket(st, slipClass) {
    const list = member() ? own(st.ch) : [], f = focus(st.ch);
    if (!list.length) return st.mine
      ? `<div class="lg-empty"><p>No bill of yours is waiting in the ${E(CHN[st.ch])}. Drafting is where a record starts: write the text, check what it costs, then file it.</p>
      ${slipClass === "on-dark" ? "" : `<button class="lg-btn" onclick="tab='Draft';render()">Draft a bill</button>`}</div>`
      : `<div class="lg-empty"><p>No bill of yours stands before this chamber: you hold no seat on it. Other members' bills are listed below.</p></div>`;
    return list.map((b, i) => `<article class="lg-order${f === b.id ? " open" : ""}">
      <div class="lg-order-head"><span class="lg-no">${String(i + 1).padStart(2, "0")}</span>
        <div class="lg-order-t"><b>${E(b.t)}</b><small>${E(standing(b))} · ${E(sponsor(b))}${b.cm ? " · " + E(typeof cmName === "function" ? cmName(b.cm, b.ch) : b.cm) : ""}</small></div>
        <div class="lg-order-actions">${b.st === "committee" || b.st === "calendar" ? `<button id="lg-campaign-${b.id}" class="lg-btn quiet campaign" title="Run the campaign for this bill" onclick="focusBill(${b.id})">${G.foc === b.id ? "Close campaign" : "Campaign"}</button>` : ""}
          <button class="lg-btn${f === b.id ? " quiet" : ""}" id="lg-open-${b.id}" aria-expanded="${f === b.id}" onclick="legView.pick('lgFocus',${f === b.id ? "null" : b.id})">${f === b.id ? "Hide details" : "Details"}</button></div></div>
      ${stages(b)}
      ${f === b.id ? `<div class="lg-slip ${slipClass}">${bCard(b)}</div>` : ""}</article>`).join("");
  }

  function routineList(ch) {
    const list = routine(ch);
    if (!list.length) return `<p class="lg-note">Nothing else is pending in this chamber.</p>`;
    return list.map(b => `<div class="lg-routine-row"><span class="lg-stamp">${E(standing(b))}</span><div><b>${E(b.t)}</b><small>${E(sponsor(b))}${b.cm ? " · " + E(typeof cmName === "function" ? cmName(b.cm, b.ch) : b.cm) : ""}</small></div>${bCard(b)}</div>`).join("");
  }

  /** Bills other members have before the chamber, with the projection the whip's office would keep. Read-only. */
  function chamberBusiness(ch, surface) {
    const list = routine(ch).filter(b => ["committee", "calendar", "conference"].includes(b.st)).slice(0, 5);
    if (!list.length) return `<p class="lg-note">No other bill is before this chamber.</p>`;

    return `<table class="lg-table lg-biz ${surface || ""}"><thead><tr><th>Bill</th><th>Stage</th><th>Yea estimate / seats</th></tr></thead><tbody>${
      list.map(b => {
        const p = projected(b, ch);

        return `<tr><td><b>${E(b.t.slice(0, 46))}</b><small>${E(sponsor(b))}</small></td><td class="lg-biz-stage">${E(standing(b))}</td>
          <td class="lg-biz-proj">${p ? p.y : "—"}<small> / ${p.tot} · ${p.u} undecided</small></td></tr>`;
      }).join("")}</tbody></table>`;
  }

  const meeting = () => (typeof convoH === "function" ? convoH() : "");
  /** A meeting takes precedence over the room: it is labelled as a record, never dropped onto the page unannounced. */
  function meetingBlock(surface) {
    const pending = G.bills.filter(b => b.st === "exec" && G.off === (b.lvl === "F" ? 2 : 1));
    const html = meeting() + (pending.length ? `<section class="c"><h3>Awaiting your signature</h3>${pending.map(bCard).join("")}</section>` : "");
    if (!html) return "";
    return `<div class="lg-meeting-wrap ${surface}"><p class="lg-meeting-cap">${surface === "paper" ? "Record of meeting" : "Live meeting in the chamber"}</p>${html}</div>`;
  }
  const gallery = () => G.off < 0
    ? `<p class="lg-gallery">Public gallery. ${noOfficeTxt()} Read the docket, the seating and the roll calls. Business is handled by the members.</p>` : "";

  // ---------------------------------------------------------------- M1 — the Division Floor
  function floorMast(st, ch, maj) {
    const live = !!G.cv;
    const plate = typeof scenePaintH === "function" ? scenePaintH("legislative-chamber", "lg1-plate") : "";
    return `<header class="lg1-mast${plate ? " has-plate" : ""}">${plate}
      <div class="lg1-mast-in"><small class="lg1-kick">The floor · ${E(place())}</small>
        <h2>${E(CHN[ch])}</h2>
        <p class="lg1-sub">${maj} majority ${Math.max(st.d, st.M.length - st.d)}–${Math.min(st.d, st.M.length - st.d)} · ${billsIn(ch).length} bill${billsIn(ch).length === 1 ? "" : "s"} before the chamber · ${divisionCount(ch)} roll call${divisionCount(ch) === 1 ? "" : "s"} recorded</p>
        ${live ? "" : `<p class="lg1-live"><i aria-hidden="true"></i>In session · ${E(dt())}${member() ? ` · ${slots()} of your slots left this quarter` : ""}</p>`}</div>
      <nav class="lg1-chambers" aria-label="Chambers">${chamberTabs(ch, "lg1-ch")}</nav>
    </header>`;
  }

  /** The visitors' gallery: the room and the record, with no member's pen. Its own composition, not the member page. */
  function floorGallery(st, m, b) {
    const ch = st.ch, maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    return `<div class="lgs lgs-M1 lg1-public" data-lg="gallery" data-ch="${ch}">
      <header class="lg1-galhead">
        <small class="lg1-kick">Visitors’ gallery · ${E(place())}</small>
        <h2>The public gallery</h2>
        <p>${noOfficeTxt()} The chamber is open to you as a member of the public: its seating, its papers and its roll calls.</p>
        <p class="lg1-sub">${E(CHN[ch])} · ${st.M.length} seats · ${maj} majority ${Math.max(st.d, st.M.length - st.d)}–${Math.min(st.d, st.M.length - st.d)} · ${nn(billsIn(ch).length,"bill")} before the chamber</p>
        <nav class="lg1-chambers" aria-label="Chambers">${chamberTabs(ch, "lg1-ch")}</nav>
      </header>
      ${meetingBlock("floor")}
      <div class="lg1-galbody">
        <section class="lg1-galroom" aria-label="${E(CHN[ch])} seating">
          <div class="lg1-planhead"><h3>The seating</h3><p class="lg1-legend">${legend(m, b)}</p></div>
          ${hemi(ch, { mode: m === "trust" ? "trust" : "party", bill: b })}
          <div class="lg1-planbar">${filterBar(ch)}<p class="lg1-note">Each mark is one member. Click a seat to read who holds it.</p></div>
        </section>
        <aside class="lg1-galside">
          ${division(ch, true)}
          <section class="lg1-panel"><h3>The chamber</h3>${figures(st, false)}<p class="lg1-rule">${E(ruleOf(ch))}</p></section>
        </aside>
      </div>
      <section class="lg1-business" aria-label="Business before the chamber">
        <header class="lg1-sec"><div class="lg1-sec-t"><h3>Business before the chamber</h3><small>${routine(ch).length} bill${routine(ch).length === 1 ? "" : "s"} the members are handling</small></div></header>
        ${routine(ch).length ? chamberBusiness(ch, "dark") : `<p class="lg-note">The chamber has no other business on its calendar.</p>`}
      </section>
      <details class="lg1-routine"><summary>Routine business · ${routine(ch).length}</summary>${routineList(ch)}</details>
      <div class="lg1-low">
        <section class="lg1-cell"><h3>Committees</h3>${committees(st)}</section>
        <section class="lg1-cell"><h3>Roll calls</h3>${record(ch)}</section>
        <section class="lg1-cell"><h3>Leadership</h3>${leaders(ch, st.ld)}<p class="lg1-rule">${E(ruleOf(ch))}</p></section>
      </div>
    </div>`;
  }

  X.M1 = function () {
    PROJ = null;
    const st = state(), ch = st.ch, m = mode(), live = !!G.cv;
    const b = m[0] === "b" ? billsIn(ch).find(x => "b" + x.id === m) || null : null;
    const maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    if (G.off < 0) return floorGallery(st, m, b);
    return `<div class="lgs lgs-M1${live ? " is-meeting" : ""}" data-lg="floor" data-ch="${ch}">
      ${floorMast(st, ch, maj)}
      ${meetingBlock("floor")}
      <div class="lg1-recordrow">
        ${division(ch)}
        <section class="lg1-figures-panel" aria-label="The chamber's arithmetic"><h3>The numbers</h3>${figures(st, member())}</section>
      </div>
      <div class="lg1-desk">
        <section class="lg1-business" aria-label="Order of business">
          <header class="lg1-sec"><div class="lg1-sec-t"><h3>Order of business</h3><small>${own(ch).length} bill${own(ch).length === 1 ? "" : "s"} of yours in the chamber${own(ch).filter(x => x.st === "calendar").length ? " · awaiting floor action" : ""}</small></div>
            ${member() ? `<button class="lg-btn" onclick="tab='Draft';render()">Draft a bill</button>` : ""}</header>
          ${docket(st, "on-dark")}
          <header class="lg1-sec lg1-bizsec"><div class="lg1-sec-t"><h3>Chamber business</h3><small>${routine(ch).length} bill${routine(ch).length === 1 ? "" : "s"} other members are handling</small></div></header>
          ${chamberBusiness(ch, "dark")}
        </section>
        <div class="lg1-room">
          <section class="lg1-plan" aria-label="${E(CHN[ch])} seating">
            <div class="lg1-planhead"><h3>The chamber</h3><p class="lg1-legend">${legend(m, b)}</p></div>
            ${hemi(ch, { mode: m === "trust" ? "trust" : "party", bill: b })}
            <div class="lg1-planbar">${filterBar(ch)}<p class="lg1-note">${st.M.length} seats · ${maj} majority</p></div>
          </section>
        </div>
      </div>
      <div class="lg1-low">
        <section class="lg1-cell"><h3>Committees</h3>${committees(st)}</section>
        <section class="lg1-cell"><h3>Caucuses ${typeof hp === "function" ? hp("cau") : ""}</h3>${caucuses(st)}</section>
        <section class="lg1-cell"><h3>Leadership</h3>${leaders(ch, st.ld)}<p class="lg1-rule">${E(ruleOf(ch))}</p></section>
        ${divisions(ch).length ? `<section class="lg1-cell"><h3>Roll calls</h3>${record(ch)}</section>` : ""}
      </div>
      <details class="lg1-routine"><summary>Routine business <small>${routine(ch).length} bill${routine(ch).length === 1 ? "" : "s"} the chamber is handling</small></summary>${routineList(ch)}</details>
    </div>`;
  };

  // ---------------------------------------------------------------- M2 — the Order Paper
  X.M2 = function () {
    PROJ = null;
    const st = state(), ch = st.ch, m = mode(), live = !!G.cv;
    const b = m[0] === "b" ? billsIn(ch).find(x => "b" + x.id === m) || null : null;
    const maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    const no = (G.n && G.n.q != null ? G.n.q : 0) + 1;
    return `<div class="lgs lgs-M2${live ? " is-meeting" : ""}" data-lg="paper" data-ch="${ch}">
      <article class="lg2-sheet">
        <header class="lg2-mast">
          <div class="lg2-rule-top"><span>Federalis · legislative record</span><span>No. ${no} · ${E(dt())}</span></div>
          <h2>Daily Calendar</h2>
          <div class="lg2-under"><span>${E(CHN[ch])} · ${E(place())}</span><span>${st.M.length} seats · ${maj} majority ${Math.max(st.d, st.M.length - st.d)}–${Math.min(st.d, st.M.length - st.d)}</span></div>
          <p class="lg2-session">In session · ${billsIn(ch).length} bill${billsIn(ch).length === 1 ? "" : "s"} pending · ${divisionCount(ch)} roll call${divisionCount(ch) === 1 ? "" : "s"} recorded · printed for the use of members</p>
          <nav class="lg2-editions" aria-label="Editions">${chamberTabs(ch, "lg2-ed")}</nav>
        </header>
        ${gallery()}${meetingBlock("paper")}
        <div class="lg2-grid">
          <section class="lg2-orders">
            <h3><span class="lg2-num">1</span>Your bills</h3>
            ${!member() || !st.mine
              ? `<p class="lg2-lede">You hold no seat on this chamber, so no bill here is yours. The calendar is printed for members; anyone may read it.</p>`
              : `<p class="lg2-lede">Your own legislation, in the order the chamber will take it.</p>
            ${own(ch).length ? `<p class="lg2-draft"><button class="lg-btn" onclick="tab='Draft';render()">Draft another bill</button></p>` : ""}`}
            ${docket(st, "on-paper")}
            <h3 class="lg2-bizhead"><span class="lg2-num">2</span>Chamber business</h3>
            <p class="lg2-lede">Bills other members have before this chamber. The chair controls the floor.</p>
            ${chamberBusiness(ch, "paper")}
            <h3><span class="lg2-num">3</span>Roll calls</h3>${record(ch)}
          </section>
          <section class="lg2-notices">
            <h3><span class="lg2-num">4</span>Committee notices</h3>
            ${committees(st)}
            <h3><span class="lg2-num">5</span>Caucuses${typeof hp === "function" ? hp("cau") : ""}</h3>
            ${caucuses(st)}
            <h3><span class="lg2-num">6</span>Leadership</h3>
            ${leaders(ch, st.ld)}
            <p class="lg2-small">${E(ruleOf(ch))}</p>
          </section>
          <aside class="lg2-margin" aria-label="Seats and counts">
            <h3>The chamber</h3>
            <figure class="lg2-figure">${hemi(ch, { mode: m === "trust" ? "trust" : "party", bill: b })}
              <figcaption>${filterBar(ch)}<span class="lg2-cap">${legend(m, b)}</span></figcaption></figure>
            <h3>The numbers</h3>${figures(st, member())}
            ${lastDivision(ch) ? division(ch, true) : ""}
          </aside>
        </div>
        <footer class="lg2-foot">
          <details class="lg2-routine"><summary>${member() && st.mine ? "Read these bills and set your vote" : "Read these bills in full"} · ${routine(ch).length} bill${routine(ch).length === 1 ? "" : "s"}</summary>${routineList(ch)}</details>
        </footer>
      </article>
    </div>`;
  };

  // Build in a detached template. The shell still owns banners, save errors, drawers and focus.
  // Pause a broken layout for this session. The preference and career stay intact.
  const paused = new Set();
  function fallback(dir, ni) {
    return `<section class="c lg-recovery" role="status">Layout ${dir} is unavailable. Showing the original Legislature.
      <button onclick="legView.retry()">Retry layout</button>
      <button onclick="stSet('lg',0)">Keep original</button></section>` + banner(ni) + vL();
  }
  function view(ni) {
    const dir = ST.lg === 1 ? "M1" : ST.lg === 2 ? "M2" : null;
    if (!dir || typeof document === "undefined") return banner(ni) + vL();
    if (paused.has(dir)) return fallback(dir, ni);
    try {
      const ch = chvSync(allCh(), pch());
      if (career !== G.me || previousCh !== ch || lastFocus !== G.foc) {
        expanded = G.foc;
        career = G.me;
        previousCh = ch;
        lastFocus = G.foc;
      }
      if (HM !== "trust" && !billsIn(ch).some(b => "b" + b.id === HM)) HM = "party";
      const template = document.createElement("template");
      template.innerHTML = X[dir]();
      const root = template.content.querySelector(".lgs-" + dir);
      const seats = root.querySelectorAll(".seat");
      if (!seats.length || seats.length !== members(ch).length) throw Error("Incomplete seating plan");
      // One native, type-ahead list exposes every seat without hundreds of tab stops.
      const picker = document.createElement("select");
      picker.id = "lg-member";
      picker.setAttribute("aria-label", "Find a member by name");
      picker.add(new Option("Find a member…", ""));
      const names = [];
      const selected = billsIn(ch).find(b => "b" + b.id === HM);
      const action = selected && G.act["v" + selected.id];
      for (const seat of seats) {
        seat.setAttribute("tabindex", "-1");
        const id = /^openPro\((\d+)\)$/.exec(seat.getAttribute("onclick"))[1];
        if (seat.classList.contains("me") && action !== undefined) {
          const label = G.me.nm + " · Your vote: " + (action === 1 ? "yea" : action === 0 ? "nay" : "present");
          seat.setAttribute("aria-label", label);
          seat.querySelector("title").textContent = label;
          seat.querySelector(".seat-tile").setAttribute("fill", action === 1 ? "#8fd6ae" : action === 0 ? "#cf5a4b" : "#26323e");
        }
        names.push([seat.getAttribute("aria-label"), id]);
      }
      for (const [name,id] of names.sort(([a],[b]) => a.localeCompare(b))) picker.add(new Option(name,id));
      const plan = root.querySelector(".chamber-plan");
      plan.insertAdjacentHTML("afterend", `<div class="lg-find">${picker.outerHTML}<button id="lg-profile" onclick="legView.profile()">Open profile</button></div>`);
      const routine = root.querySelector(".lg1-routine,.lg2-routine");
      if (routine && document.querySelector('.lgs[data-ch="' + ch + '"] details[open]:is(.lg1-routine,.lg2-routine)')) routine.open = true;
      const history = resolvedH(G.done.filter(b => b.org === ch || b.ch === ch).slice(0,8));
      // The paper carries its own roll calls, so an empty record under it would only repeat "none yet".
      return template.innerHTML + (dir === "M2" && !G.done.length && !G.arch.length ? "" : history);
    } catch (error) {
      console.warn("Legislature preview unavailable. Restoring original.", error);
      paused.add(dir);
      return fallback(dir, ni);
    } finally {
      PROJ = null;
    }
  }
  view.retry = () => { paused.delete("M" + ST.lg); render(); };
  view.profile = () => {
    const picker = document.getElementById("lg-member");
    if (!picker.value) return picker.focus();
    openPro(Number(picker.value));
  };
  view.pick = (key, value) => {
    if (key === "lgCh") { CHV = value; HM = "party"; }
    if (key === "lgFocus") expanded = value;
    if (key === "lgMode") HM = value;
    render();
  };
  return view;
})();
