"use strict";
// GRAPHICS RECOVERY 04 — Legislature reconstruction (isolated review candidates A/B).
//
//   A · Institutional Chamber : the room, its committees, its arithmetic and its record.
//   B · Floor Operations      : next actions, pipeline, floor count, coalition blocs and seats.
//
// Both compositions read the real chamber model. Every control calls the shipped handler
// (bCard / focusBill / talk / setAct / setPcm / cauJoin / cauLeave / openPro ...). Rendering
// creates no person, consumes no random number and writes nothing to saved state. The original
// screen (ST.lg=0) and the existing M1/M2 previews are untouched.
const LGX_META = {
  A: { id: "A", name: "A · Institutional Chamber", tag: "A dark civic register: the seating, committee balance, chamber arithmetic, leadership and roll calls, with your legislation beside them." },
  B: { id: "B", name: "B · Floor Operations", tag: "A legislative operations room: next actions, pipeline, floor count with coalition blocs, and the seating plan coloured by the bill in focus." }
};
function lgxVariant() {
  if (typeof window !== "undefined" && window.__LG_FORCE_VARIANT__) {
    const f = String(window.__LG_FORCE_VARIANT__);
    if (f === "A" || f === "B") return f;
    if (f === "base" || f === "baseline" || f === "0") return "base";
  }
  // In the integrated design shell, Preview owns the live selection. A URL
  // initializes Preview; it must not lock the user out of subsequent choices.
  if (typeof Preview !== "undefined" && Preview &&
      ["original", "M1", "M2", "A", "B"].includes(Preview.legislature)) {
    return ["A", "B"].includes(Preview.legislature) ? Preview.legislature : "base";
  }
  try {
    if (typeof location !== "undefined" && location.search && typeof URLSearchParams !== "undefined") {
      const q = String(new URLSearchParams(location.search).get("lg") || new URLSearchParams(location.search).get("leg") || "").toUpperCase();
      if (q === "A" || q === "B") return q;
      if (q === "BASE" || q === "BASELINE" || q === "0") return "base";
    }
  } catch (e) { }
  const n = typeof ST !== "undefined" ? Number(ST.lg) || 0 : 0;
  return n === 3 ? "A" : n === 4 ? "B" : "base";
}
function lgxPreviewActive() { return lgxVariant() !== "base"; }

const LGX = (() => {
  const E = esc, X = {};
  let PROJ = null;

  const allCh = () => (typeof CHALL !== "undefined" ? CHALL : ["SH", "SS", "USH", "USS"]).filter(c => members(c).length);
  const myCh = () => (typeof pch === "function" ? pch() : null);
  const fed = ch => (typeof FEDQ === "function" ? FEDQ(ch) : ch === "USH" || ch === "USS");
  const place = () => (typeof sn === "function" ? sn(G.home) : G.home);
  const qlabSafe = q => (typeof qlab === "function" ? qlab(q) : String(q));
  const dtSafe = () => (typeof dt === "function" ? dt() : "");
  const slots = () => (typeof G.cap === "number" ? G.cap : 0);
  const stageName = b => (typeof STG !== "undefined" && STG[b.st]) || b.st;
  const ruleOf = ch => {
    if (ch === "USS") return "Cloture needs 60 of 100; fiscal bills may use budget reconciliation (51 votes) once a year; the Vice President’s party breaks ties.";
    if (fed(ch)) return "The Speaker controls the floor; the majority usually needs most of its own caucus.";
    const ov = typeof ovLab === "function" ? ovLab(ch) : "two-thirds of each chamber";
    return "A bill needs " + passLab(ch) + ". The governor may veto; an override needs " + ov + ".";
  };
  const sponsor = b => {
    if (b.sp.id === 0 && !b.req) return "You";
    const m = who(b.sp.id);
    const nm = m && m.nm ? m.nm : (typeof nmOf === "function" ? nmOf(b.sp.id) : "Member " + b.sp.id);
    return nm + " (" + (b.sp.p || (m && m.p) || "") + ")" + (b.req ? " · executive request" : "");
  };
  const cmLabel = b => {
    if (!b.cm) return "";
    try { return typeof cmName === "function" ? cmName(b.cm, b.ch) : String(b.cm); } catch (e) { return String(b.cm); }
  };
  const qOfLast = b => String(b.rc?.at(-1)?.q || "");
  const qNum = q => { const m = String(q || "").match(/Q([1-4])\s+(\d{4})/); return m ? +m[2] * 4 + +m[1] : 0; };
  const nmOfId = id => { const m = who(id); return m && m.nm ? m.nm : "Member " + id; };

  /** The chamber on screen, its members and its organisation. Reads only. */
  function state() {
    const all = allCh(), my = myCh();
    const ch = typeof chvSync === "function" ? chvSync(all, my) : (all.includes(CHV) ? CHV : (all.includes(my) ? my : all[0]));
    const M = members(ch);
    const ld = (G.ld && G.ld[ch]) || { maj: "D", lead: null, min: null };
    return { all, ch, M, my, ld, records: divisions(ch), d: M.filter(m => m.p === "D").length, mine: my === ch && M.some(m => m.P) };
  }
  function modeOf() {
    const m = (typeof HM !== "undefined" && HM) ? HM : "party";
    if (m === "auto") { const b = nextVote(shownCh()); return b ? "b" + b.id : "party"; }
    return m === "trust" ? "trust" : (String(m).startsWith("b") ? String(m) : "party");
  }
  // The question before the chamber: a bill ready for the floor, the player's own first, then the one nearest to the line.
  const shownCh = () => { try { return state().ch; } catch (e) { return null; } };
  function nextVote(ch) {
    const L = ch ? (G.bills || []).filter(b => b.ch === ch && b.st === "calendar") : []; if (!L.length) return null;
    const own = b => b.sp && b.sp.id === 0 && !b.req ? 0 : 1, far = b => { const p = projected(b, ch); return Math.abs(p.need - p.y); };
    return L.slice().sort((x, y) => own(x) - own(y) || far(x) - far(y) || x.id - y.id)[0];
  }
  const billsIn = ch => (G.bills || []).filter(b => b.ch === ch);
  const ownBills = st => billsIn(st.ch).filter(b => b.sp.id === 0 && !b.req);
  // What the governor or the President asked for stands first: it is the bill they came to see.
  const askedFor = b => !!b.req && (G.off === 1 || G.off === 2) && b.lvl === (G.off === 1 ? "S" : "F");
  const otherBills = st => billsIn(st.ch).filter(b => !(b.sp.id === 0 && !b.req)).sort((a, b) => askedFor(b) - askedFor(a));
  const doneBills = ch => (G.done || []).filter(b => b.org === ch || b.ch === ch);
  const selectedBill = st => {
    const m = modeOf();
    if (!m.startsWith("b")) return null;
    return billsIn(st.ch).find(b => "b" + b.id === m) || null;
  };
  const priorityBill = st => {
    const sel = selectedBill(st);
    if (sel) return sel;
    const ord = { calendar: 0, committee: 1 };
    const pick = l => l.slice().sort((a, b) => ord[a.st] - ord[b.st] || a.id - b.id)[0];
    const live = list => list.filter(b => Object.hasOwn(ord, b.st));
    return pick(live(ownBills(st))) || pick(live(billsIn(st.ch))) || null;
  };
  const need = ch => Math.floor(members(ch).length / 2) + 1;
  const membershipLine = st => {
    if (st.my && st.my !== st.ch) return "You serve in the " + CHN[st.my] + ", so here you can watch but not vote.";
    if (G.off === 1 || G.off === 2) return "As " + (G.off === 2 ? "President" : "Governor") + ", you sign or veto what both chambers pass. " + (() => { const n = (G.bills || []).filter(b => b.st === "exec" && (b.lvl === "F" ? 2 : 1) === G.off).length; return n ? (n === 1 ? "One bill is" : n + " bills are") + " waiting for you below." : "No bill is waiting for you now."; })();
    return "You hold no seat here, but you can watch, open any member’s page and practice writing a bill.";
  };
  const votingText = (y, n, p, nv) => `${y} Yea, ${n} Nay` + (p ? `, ${p} Present` : "") + (nv ? `, ${nv} Not Voting` : "");

  /** Projection for one bill, from the same V() model the chamber uses. Pure. Uses committee when a bill is still there. */
  function projected(b, ch) {
    if (!PROJ) PROJ = new Map();
    const key = ch + "|" + b.id + "|" + b.st;
    if (!PROJ.has(key)) {
      const C = b.st === "committee" && b.cm && G.cm && G.cm[ch] && typeof cmte === "function" ? cmte(ch, b.cm) : null;
      const M = C ? C.mem.map(who).filter(Boolean) : members(ch);
      const bb = bv(b, b.ver[ch] || b.p);
      let y = 0, n = 0, u = 0;
      for (const m of M) {
        let v;
        if (m.P) {
          const a = G.act && G.act["v" + b.id];
          v = a === 1 ? 1 : a === 0 ? -1 : vote(G.me, bb);
        } else v = vote(m, bb);
        if (Math.abs(v) < LEAN) u++; // the undecided are their own group, so the three figures add up to the chamber
        else if (v > 0) y++; else n++;
      }
      PROJ.set(key, { y, n, u, tot: M.length, need: Math.floor(M.length / 2) + 1, committee: !!C, group: C ? C.nm : CHN[ch] });
    }
    return PROJ.get(key);
  }

  function divisions(ch) {
    const list = [...(G.bills || []), ...(G.done || [])].map(b => rclView(b, ch)).filter(b => b && Array.isArray(b.rcl.y) && Array.isArray(b.rcl.n));
    // Snapshot once per chamber render. Never keep bill references across turns or loads.
    return list.map(bill => {
      const date = qOfLast(bill);
      return { bill, date, quarter: qNum(date) };
    })
      .sort((a, b) => b.quarter - a.quarter || b.bill.id - a.bill.id);
  }

  const voteGroups = r => [["y", "Yea", r.y], ["n", "Nay", r.n], ["p", "Present", r.p], ["nv", "Not voting", r.nv]]
    .map(([key, label, ids]) => [key, label, Array.isArray(ids) ? ids : []]);
  function personalVote(groups) {
    const vote = groups.find(([, , ids]) => ids.some(id => id === 0 || id === "0"));
    return vote ? `<p class="lgx-my-vote">Your vote · <b>${vote[1]}</b></p>` : "";
  }
  function recordedBill(el) {
    const id = el.dataset.bill ?? el.value;
    const match = x => String(x.id) === id && rclView(x, el.dataset.ch);
    return rclView((G.bills || []).find(match) || (G.done || []).find(match), el.dataset.ch);
  }
  function voteDetails(b) {
    return `<details class="lgx-breakdown" data-bill="${E(String(b.id))}" data-ch="${E(b.rcl.ch)}" ontoggle="LGX.openBreakdown(this)"><summary>Names by recorded vote</summary><div data-lgx-body></div></details>`;
  }

  function chamberTabs(st) {
    return `<nav class="lgx-chambers" aria-label="Chambers">${st.all.map(c => {
      const mine = st.my === c, cur = c === st.ch;
      return `<button type="button" id="lgx-tab-${c}" class="lgx-chamber${cur ? " on" : ""}" aria-pressed="${cur}" aria-label="${E(CHN[c])}${mine ? " · your chamber" : ""}" onclick="CHV='${c}';HM='auto';render()">${E(CHN[c])}${mine ? ` <span class="lgx-star" aria-hidden="true">★</span>` : ""}</button>`;
    }).join("")}</nav>`;
  }

  function legend(st, mode, b) {
    if (b) return `<i class="lgx-sw ok"></i>Likely Yea <i class="lgx-sw un"></i>Undecided <i class="lgx-sw no"></i>Likely Nay`;
    if (mode === "trust") return `<i class="lgx-sw ok"></i>Trusts you <i class="lgx-sw un"></i>Neutral <i class="lgx-sw no"></i>Distrusts you`;
    return `<i class="lgx-sw D"></i>Democrats (${st.d}) <i class="lgx-sw R"></i>Republicans (${st.M.length - st.d}) <span class="lgx-legend-note">darker seats are further from the center</span>${G.me && chOf(G.me) === st.ch ? ` <i class="lgx-sw lgx-you"></i>your seat` : ""}`;
  }

  function filterSelect(st, mode) {
    const BL = billsIn(st.ch).slice(0, 12);
    const sel = mode.startsWith("b") ? billsIn(st.ch).find(x => "b" + x.id === mode) : null;
    const list = sel && !BL.includes(sel) ? [...BL, sel] : BL;
    return `<label class="lgx-filter"><span>Color seats by</span><select id="lgx-filter" aria-label="Color the chamber by" onchange="HM=this.value;render()">
      <option value="party"${mode === "party" ? " selected" : ""}>Party and wing</option>
      <option value="trust"${mode === "trust" ? " selected" : ""}>Trust in you</option>
      ${list.map(b => `<option value="b${b.id}"${mode === "b" + b.id ? " selected" : ""}>Vote: ${E(b.t.slice(0, 40))}</option>`).join("")}
    </select></label>`;
  }

  function memberFinder(st) {
    const M = members(st.ch).slice().sort((a, b) => String(a.nm).localeCompare(String(b.nm)));
    const fname = m => (typeof FNAME === "function" && m.fac != null ? FNAME(m.fac) : "");
    return `<div class="lgx-finder"><label for="lgx-member">Find a member</label><select id="lgx-member" aria-label="Find a member by name" onchange="LGX.memberPicked(this)"><option value="">Find a member…</option>${M.map(m => `<option value="${m.id}">${E(m.nm)} · ${E(m.p)}${fname(m) ? " · " + E(fname(m)) : ""}${m.st ? " · " + E(m.st) : ""}</option>`).join("")}</select><button type="button" id="lgx-profile" class="lgx-btn secondary small" onclick="LGX.openMember()" aria-disabled="true" title="Choose a member first">Open profile</button></div>`;
  }

  function seatingMarkup(st, mode, b) {
    let html = hemi(st.ch, { mode: mode === "trust" ? "trust" : "party", bill: b });
    // The count stands above the seats, so the well says how many seats there are.
    if (b) html = html.replace(/(class="hc">)\d+(<)/, "$1" + st.M.length + "$2").replace(/(class="hs">)likely Yea(<)/, "$1seats$2");
    const action = b && st.my === st.ch ? G.act && G.act["v" + b.id] : undefined;
    if (b && action !== undefined) {
      const label = G.me.nm + " · Your vote: " + (action === 1 ? "yea" : action === 0 ? "nay" : "present");
      const fill = action === 0 ? "#cf5a4b" : action === 2 ? "#26323e" : "#8fd6ae";
      html = html.replace(/<g class="seat[^"]*\bme\b[^"]*"[^>]*>[\s\S]*?<\/g>/, m => m
        .replace(/aria-label="[^"]*"/, 'aria-label="' + E(label) + '"')
        .replace(/<title>[^<]*<\/title>/, '<title>' + E(label) + '</title>')
        .replace(/(<rect class="seat-tile"[^>]*?)fill="[^"]*"/, '$1fill="' + fill + '"'));
    }
    // A local view preference. Do not store a change to the bill or the career.
    const zoom=st.M.length>300 ? '<label class="floor-zoom"><input type="checkbox"> Enlarge seats</label>' : "";
    return `<div class="lgx-plan"${zoom?" data-large":""}>${zoom}${html}</div>`;
  }

  // The whole chamber, not the committee, because every seat on the plan is colored.
  function countLine(b, ch) {
    const p = projected(Object.assign({}, b, { st: "calendar" }), ch), gate = ch === "USS" && !b.clo, short = p.need - p.y;
    return `<div class="lgx-count" role="status"><span class="y"><b>${p.y}</b> likely Yea</span><span class="u"><b>${p.u}</b> undecided</span><span class="n"><b>${p.n}</b> likely Nay</span><span><b>${p.need}</b> ${gate ? "to pass" : "needed"}${!fed(ch) && passRule(ch, b.ver && b.ver[ch] || b.p).b !== "e" ? " if everyone votes" : ""}</span><p>${short > p.u ? p.u ? `Even all ${p.u} undecided would not pass it.` : "" : short > 0 ? "" : gate && p.y < 60 ? "A majority backs it." : "Enough to pass if nobody switches."}${gate ? " Most bills also need 60 Yeas to end debate." : ""}${short > 0 && short <= p.u || gate ? " An estimate, not a vote." : ""}</p></div>`;
  }
  // The question of the day in one line, from the same count as the seats.
  function headlineOf(b, ch) {
    const p = projected(b, ch), short = p.need - p.y;
    return `<small class="lgx-next">The next vote</small>${E(b.t)} ${short > 0 ? `is ${short} vote${short === 1 ? "" : "s"} short` : ch === "USS" && !b.clo && p.y < 60 ? `is ${60 - p.y} vote${60 - p.y === 1 ? "" : "s"} short of ending debate` : "has the votes today"}`;
  }
  // Up to three members who have not made up their minds on this bill, the closest first: the people worth a talk before the vote.
  function swingRow(b, st) {
    if (b.st !== "calendar") return "";
    const x = bv(b, b.ver[st.ch] || b.p), seen = m => { try { return pfOn() && !!pfPick(m); } catch (e) { return false; } };
    const all = members(st.ch).filter(m => !m.P).map(m => [m, Math.abs(V(m, x))]).filter(z => z[1] <= .12), more = all.length - 3, L = all.sort((p, q) => seen(q[0]) - seen(p[0]) || p[1] - q[1] || p[0].id - q[0].id).slice(0, 3);
    return L.length ? `<div class="lgx-swing"><b>Undecided</b>${L.map(([m], i) => `<button type="button" onclick="openPro(${m.id})" aria-label="Meet ${E(m.nm)}, undecided on ${E(b.t)}">${portrait(m, 48)}<span>${E(m.nm)}<small>${FNAME(m.fac) ? E(FNAME(m.fac)) : m.aff === "I" ? "Independent" : m.p === "D" ? "Democrat" : "Republican"}</small></span></button>`).join("")}${more > 0 ? `<span>The other ${more === 1 ? "one sits in a hollow seat" : more + " sit in the hollow seats"}.</span>` : ""}</div>` : "";
  }
  function seatingPanel(st, mode, b) {
    return `<section class="lgx-panel lgx-seating" aria-labelledby="lgx-seating-title">
      <header class="lgx-panel-head"><h2 id="lgx-seating-title">${b ? (b.st === "calendar" ? headlineOf(b, st.ch) : "How they would vote: " + E(b.t)) : mode === "trust" ? "Who trusts you" : "Who sits here"}</h2><p class="lgx-legend">${legend(st, mode, b)}</p></header>${b ? countLine(b, st.ch) + swingRow(b, st) : ""}
      ${!b && mode === "party" && typeof DeskTools !== "undefined" ? DeskTools.seats(st) : ""}
      ${seatingMarkup(st, mode, b)}
      <div class="lgx-plan-bar">${filterSelect(st, mode)}<p class="lgx-note">Click a seat to read about that member.</p></div>
      ${memberFinder(st)}
    </section>`;
  }

  function ldrCard(m, title) {
    if (!m) return `<div class="lgx-leader"><span class="lgx-leader-face" aria-hidden="true">—</span><span class="lgx-leader-t"><small>${E(title)}</small><b>—</b></span></div>`;
    const hasId = m.id != null, self = m.id === 0 || !!m.P;
    const face = portrait(hasId ? m : { ...m, id: String(m.nm || "Member").length * 7 + 3 }, 96);
    const nm = self ? `<b>You</b>` : hasId ? `<button type="button" class="lgx-link" onclick="openPro(${m.id})">${E(m.nm)}</button>` : `<b>${E(m.nm)}</b>`;
    const fac = m.fac != null && typeof FNAME === "function" ? FNAME(m.fac) : "";
    return `<div class="lgx-leader"><span class="lgx-leader-face">${face}</span><span class="lgx-leader-t"><small>${E(title)}</small>${nm}<em>${m.p ? E(m.p) : ""}${fac ? " · " + E(fac) : ""}</em>${hasId && !self ? lvCardH(m, { want: 0 }) : ""}</span></div>`;
  }
  function leadershipPanel(st) {
    const exec = fed(st.ch) ? G.prs : G.gov;
    const myCs = ((G.cm && G.cm[st.ch]) || []).filter(c => (c.mem || []).includes(0));
    return `<section class="lgx-panel lgx-leaders" aria-label="Leadership">
      <h2>Who leads</h2>
      <div class="lgx-leader-list">${ldrCard(who(st.ld.lead), (typeof LEADN !== "undefined" && LEADN[st.ch]) || "Leader")}${ldrCard(who(st.ld.min), "Minority leader")}${ldrCard(exec, fed(st.ch) ? "President" : "Governor")}${st.ch === "USS" && typeof vpOf === "function" && vpOf() ? ldrCard(vpOf(), "Vice President · presides, breaks ties") : ""}</div>
      <p class="lgx-rule">${E(ruleOf(st.ch))}</p>
      ${st.mine && !myCs.length ? `<p class="lgx-note">You hold no committee seat in this chamber.</p>` : ""}
    </section>`;
  }

  function balanceBar(st) {
    const total = st.M.length || 1, d = st.d, r = total - d;
    const maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    return `<div class="lgx-balance">
      <div class="lgx-balance-bar" role="img" aria-label="${d} Democrats and ${r} Republicans in ${total} seats">${d ? `<span class="d" style="width:${d / total * 100}%"></span>` : ""}${r ? `<span class="r" style="width:${r / total * 100}%"></span>` : ""}</div>
      <div class="lgx-balance-legend"><span>${E(maj)} majority · ${Math.max(d, r)}–${Math.min(d, r)}</span><span>${need(st.ch)} needed for a majority</span></div>
    </div>`;
  }

  function figuresA(st, b) {
    const p = b ? projected(b, st.ch) : null;
    /* Presentation: a long bill title ends on a word boundary with an ellipsis
       instead of being cut mid-word ("... Act of th"). Same 28-character cap. */
    const tn = b ? (b.t.length > 26 ? b.t.slice(0, 26).replace(/\s+\S*$/, "").replace(/\s+(of|and|the|to|for|in|on|a|an)$/, "") + "…" : b.t) : "";
    return `<dl class="lgx-figures"><!-- seats and free slots stand in the page header and the top bar -->
      <div><dt>Majority</dt><dd><b>${need(st.ch)}</b><small>of ${st.M.length} seats</small></dd></div>
      ${st.ch === "USS" ? `<div><dt>To end debate</dt><dd><b>60</b><small>Yeas, called cloture</small></dd></div>` : ""}
      <div><dt>${p && p.committee ? "Next committee vote" : "Next floor vote"}</dt><dd><b>${p ? p.y : "—"}</b><small>${p ? `likely Yea on ${b.sp && b.sp.id === 0 && !b.req ? "your bill" : "the " + E(tn)}. It needs ${p.need}.` : "no bill in focus"}</small></dd></div>
    </dl>`;
  }

  function divisionPanel(st, full) {
    const ch = st.ch, b = st.records[0]?.bill;
    if (!b) return `<section class="lgx-panel lgx-division" aria-label="Last roll call"><h2>Last roll call</h2><p class="lgx-note">No roll call has been recorded in the ${E(CHN[ch])} yet. The seating plan shows current alignment, not a recorded vote.</p></section>`;
    const r = b.rcl, y = Array.isArray(r.y) ? r.y : [], n = Array.isArray(r.n) ? r.n : [], p = Array.isArray(r.p) ? r.p : [], nv = Array.isArray(r.nv) ? r.nv : [];
    const total = y.length + n.length + p.length + nv.length;
    const groups = voteGroups(r), prev = st.records.slice(1), won = rclWon(b, ch), rule = rclRule(b, ch);
    const again = !won && (G.bills || []).some(x => x.id !== b.id && x.ch === ch && x.t === b.t);
    return `<section class="lgx-panel lgx-division" aria-label="Last roll call">
      <header class="lgx-panel-head"><h2>Last roll call</h2><span class="lgx-stamp ${won ? "won" : "lost"}">${rclStamp(b, ch)} ${y.length} to ${n.length}</span></header>
      <h3 class="lgx-div-title">${E(b.t)}</h3>
      <p class="lgx-sub">${E(st.records[0].date)} · ${E(r.kind || "Roll call")}${rule ? ` · ${E(rule)}` : won || fed(ch) ? "" : ` · ${rcNeed(ch, r)} Yeas were needed`}.${again ? " A new bill with the same name is before the chamber now." : ""}</p>
      <div class="lgx-vote-totals">${groups.map(([k, label, ids]) => `<div class="lgx-vote-total v-${k}"><small>${label}</small><b>${ids.length}</b></div>`).join("")}</div>
      ${personalVote(groups)}${full ? voteDetails(b) : ""}
      ${prev.length ? `<div class="lgx-div-recent">
        <label>Earlier roll calls
          <select class="lgx-previous" data-ch="${E(ch)}" onchange="LGX.previous(this)">
            <option value="">Choose a bill (${prev.length})</option>
            ${prev.map(({ bill: x, date }) => `<option value="${E(String(x.id))}">${E(date)} · ${E(x.t)} · ${x.rcl.y.length}–${x.rcl.n.length}</option>`).join("")}
          </select>
        </label>
        <small>The last vote on each bill in this chamber.</small>
        <div data-previous-result></div>
      </div>` : ""}
    </section>`;
  }

  function committeePanel(st) {
    const list = (G.cm && G.cm[st.ch]) || [];
    const myCs = list.filter(c => (c.mem || []).includes(0));
    const fname = m => (typeof FNAME === "function" && m.fac != null ? FNAME(m.fac) : "");
    const cards = list.map(c => {
      const mem = (c.mem || []).map(who).filter(Boolean);
      const d = mem.filter(m => m.p === "D").length, r = mem.filter(m => m.p === "R").length, o = mem.length - d - r;
      const chair = who(c.chair);
      const you = st.mine && (c.mem || []).includes(0), youChair = you && c.chair === 0;
      const chairFace = chair ? `<span class="lgx-chair-face">${portrait(chair, 28)}</span>` : "";
      const chairName = chair ? (chair.id > 0 ? `<button type="button" class="lgx-link" onclick="openPro(${chair.id})">${E(chair.nm)}</button>` : `<b>${chair.P ? "You" : E(chair.nm)}</b>`) : `<span>Chair not named</span>`;
      const chairMeta = chair ? ` <small>(${E(chair.p)}${fname(chair) ? " · " + E(fname(chair)) : ""})</small>` : "";
      return `<article class="lgx-committee" data-committee="${E(c.id || "")}">
        <h3>${E(c.nm)}</h3>
        <div class="lgx-comp" role="img" aria-label="${E(c.nm)}: ${d} Democrats, ${r} Republicans${o ? `, ${o} other` : ""}; ${mem.length} members">${d ? `<span class="d" style="width:${d / Math.max(1, mem.length) * 100}%"></span>` : ""}${r ? `<span class="r" style="width:${r / Math.max(1, mem.length) * 100}%"></span>` : ""}${o ? `<span class="o" style="width:${o / Math.max(1, mem.length) * 100}%"></span>` : ""}</div>
        <p class="lgx-comp-leg"><span>D ${d} · R ${r}${o ? " · other " + o : ""}</span><span>${mem.length} members</span></p>
        <div class="lgx-chair">${chairFace}<span>Chair ${chairName}${chairMeta}</span></div>
        ${you ? `<span class="lgx-badge ok">${youChair ? "You chair this committee" : "You sit on this committee"}</span>` : ""}
        ${mem.length ? `<details class="lgx-member-list"><summary>Members (${mem.length})</summary><p>${mem.map(m => E(m.nm + " (" + m.p + ")").replace(/ /g, "&nbsp;")).join(", ")}</p></details>` : ""}
      </article>`;
    }).join("");
    const big = isFedCh(st.ch);
    const req = st.mine ? `<div class="lgx-seat-req"><label class="lgx-pick"><span>The committee you want</span><select aria-label="Committee seat preference 1" onchange="setPcm(0,this.value)"><option value=""${(G.pcm || [])[0] ? "" : " selected"}>Choose a committee</option>${COMS.map(c => `<option value="${c[0]}"${(G.pcm || [])[0] === c[0] ? " selected" : ""}>${E(cmName(c[0], st.ch))}</option>`).join("")}</select></label><label class="lgx-pick"><span>Second choice</span><select aria-label="Committee seat preference 2" onchange="setPcm(1,this.value)"><option value=""${(G.pcm || [])[1] ? "" : " selected"}>No second choice</option>${COMS.map(c => `<option value="${c[0]}"${(G.pcm || [])[1] === c[0] ? " selected" : ""}>${E(cmName(c[0], st.ch))}</option>`).join("")}</select></label></div>` : "";
    const myLine = st.mine ? `<p class="lgx-sub">${myCs.length ? `Your committees: ${myCs.map(c => E(c.nm) + (c.chair === 0 ? " (chair)" : "")).join(", ")}.` : "You hold no committee seat yet. Requests below are weighed with seniority and party quotas."}</p>` : "";
    return `<section class="lgx-panel lgx-committees" aria-label="Committees">
      <header class="lgx-panel-head"><div><h2>Committees of the ${E(CHN[st.ch])}</h2>${myLine}</div></header>
      ${hearingDesk(st.ch)}<details class="lgx-rosters"><summary>Committee membership and chairs</summary><div class="lgx-comm-grid">${cards || `<p class="lgx-note">No committees are organized in this chamber.</p>`}</div></details>
      ${big ? `<p class="lgx-note">The game shows six of the committees here, each as large as the real one. The other members sit on committees it does not show.</p>` : ""}
      ${req}
    </section>`;
  }

  function caucusPanel(st) {
    if (!st.mine) return `<section class="lgx-panel lgx-caucus"><h2>Caucuses</h2><p class="lgx-note">Caucus business is open to members of the chamber.</p></section>`;
    const cs = G.cau || [];
    if (!cs.length) return `<section class="lgx-panel lgx-caucus"><h2>Caucuses</h2><p class="lgx-note">No caucus has formed in this chamber. They appear when enough members share a concern.</p></section>`;
    const rows = cs.map(c => {
      const lead = who(c.lead), me = (c.mem || []).includes(0), n = (c.mem || []).length;
      const mem = (c.mem || []).map(who).filter(Boolean);
      const d = mem.filter(m => m.p === "D").length, r = mem.filter(m => m.p === "R").length, o = n - d - r;
      const live = (G.bills || []).filter(b => b.cau && b.cau[c.id] && ["committee", "calendar", "floor"].includes(b.st)).slice(0, 3);
      return `<div class="lgx-caucus-row"><span class="lgx-caucus-t"><b>${E(c.nm)}</b>${c.bip ? ` <span class="lgx-badge">bipartisan</span>` : ""}<small>Chair ${lead ? E(nmOfId(lead.id)) : "—"} · ${n} members (${d} D, ${r} R${o ? ", " + o + " other" : ""}${me ? ", you" : ""})${live.length ? " · " + live.map(b => (b.cau[c.id] > 0 ? "backs " : "opposes ") + "“" + E(b.t) + "”").join("; ") : ""}</small></span><button type="button" class="lgx-btn secondary small" onclick="${me ? "cauLeave" : "cauJoin"}(${c.id})"${!me && slots() < 1 ? ` disabled title="Your schedule is full this quarter."` : ""}>${me ? "Leave" : "Ask to join (1 slot)"}</button></div>`;
    }).join("");
    return `<section class="lgx-panel lgx-caucus" aria-label="Caucuses"><h2>Caucuses</h2><div class="lgx-caucus-list">${rows}</div></section>`;
  }

  /**
   * Who decides this bill next: the committee chair, the committee, the floor, then the other chamber. Every step that has
   * not happened yet is a likelihood and is worded as one. The chair step reuses chairOutlook() from the drafting desk, so the
   * two screens can never disagree. Pure: reads state, creates nothing, consumes no random numbers.
   */
  /**
   * The U.S. Senate needs 60 Yeas to end a filibuster (congress.js floor()); 51 only passes a bill that is a budget vehicle
   * the majority party can take through reconciliation, or one where cloture has already been invoked. Returns null elsewhere.
   */
  function senateGate(b, ch, p) {
    if (ch !== "USS") return null;
    if (b.clo) return { state: p.y >= p.need ? "next" : "risk", line: "Cloture has already been invoked, so a simple majority decides it." };
    const ld = G.ld && G.ld[ch], recon = !!ld && reconOK(b);
    if (p.y >= 60 && p.y <= 63) return { state: "risk", line: `Right at the 60-vote line: ${p.y} are projected Yea and 60 are needed to end a filibuster. The projection runs a few Yeas high because Not Voting and Present are left out, so this could fall short.` };
    if (p.y >= 60) return { state: "next", line: `Likely, not counted: ${p.y} are projected Yea, and 60 are needed to end a filibuster.` };
    if (recon) return { state: p.y >= p.need ? "next" : "risk", line: `Likely, not counted: 51 would pass it, and 60 are needed to end a filibuster. As a budget bill from the majority party it could go through reconciliation, which needs only 51.` };
    return { state: "risk", line: `Likely, not counted: 51 would pass it, but 60 are needed to end a filibuster. ${p.y} are projected Yea.` };
  }

  /** The members who could still go either way on this bill, closest to the line first. Pure: reads votes, creates nothing. */
  function swingOf(b, ch, committee, n) {
    const C = committee && b.cm && G.cm && G.cm[ch] && typeof cmte === "function" ? cmte(ch, b.cm) : null;
    const M = (C ? C.mem.map(who) : members(ch)).filter(m => m && !m.P), bb = bv(b, (b.ver && b.ver[ch]) || b.p);
    return M.map(m => [m, Math.abs(vote(m, bb))]).sort((x, y) => x[1] - y[1] || x[0].id - y[0].id).slice(0, n).map(x => x[0]);
  }

  function billPath(b) {
    if (!b || !["committee", "calendar", "conference"].includes(b.st)) return null;
    const ch = b.ch, steps = [];
    const C = b.cm && G.cm && G.cm[ch] && typeof cmte === "function" ? cmte(ch, b.cm) : null;
    const chair = C ? who(C.chair) : null;
    const yeaWord = p => `${p.y} of ${p.tot} likely Yea${p.u ? `, ${p.u} undecided` : ""}` + (p.y * 2 > p.tot ? "" : ", short of a majority");
    if (b.st === "committee" && C) {
      let cs;
      if (b.hn) cs = { state: "done", head: "Chair has held the hearing", line: `${E(C.nm)} Committee, Chair ${E(chair ? chair.nm : "")}.` };
      else if (b.hd) cs = { state: "next", head: "Hearing scheduled", line: `Chair ${E(chair ? chair.nm : "")} set a hearing for ${E(typeof qlab === "function" ? qlab(b.hd) : "next quarter")}.` };
      else {
        const o = typeof chairFiled === "function" ? chairFiled(b) : null;
        cs = o ? { state: o.ok ? "next" : "risk", head: o.head, line: E(o.line), p: o.p }
          : { state: "next", head: "Committee chair", line: `${E(C.nm)} Committee decides whether to hear it.` };
      }
      cs.faces = chair ? [chair] : [];
      steps.push(Object.assign({ who: "Committee chair" }, cs));
      const cp = projected(b, ch);
      steps.push({ who: "Committee vote", faces: swingOf(b, ch, true, 4), state: cp.y >= cp.need ? "next" : "risk", head: yeaWord(cp), line: `Likely, not counted: the ${E(C.nm)} Committee needs ${cp.need} of ${cp.tot}. Members can still change their minds.` });
    }
    if (b.st !== "conference") {
      const fp = projected(Object.assign({}, b, { st: "calendar" }), ch), sv = senateGate(b, ch, fp);
      steps.push({ who: `${CHN[ch]} floor`, faces: swingOf(b, ch, false, 4), state: sv ? sv.state : fp.y >= fp.need ? "next" : "risk", head: yeaWord(fp), line: sv ? sv.line : `Likely, not counted: needs ${fp.need} of ${fp.tot}.` });
    }
    const o = typeof oth === "function" ? oth(ch) : null;
    if (o && !(b.pass && b.pass[o]) && (b.org === ch || b.st === "conference")) {
      const op = projected(Object.assign({}, b, { st: "calendar", ch: o, ver: Object.assign({}, b.ver, { [o]: b.ver[o] || b.ver[ch] || b.p }) }), o);
      const ov = senateGate(b, o, op);
      steps.push({ who: `${CHN[o]}`, state: ov ? (ov.state == "next" ? "later" : ov.state) : op.y >= op.need ? "later" : "risk", head: yeaWord(op), line: (ov ? ov.line + " " : "") + "Only matters if this chamber passes it first." });
    }
    return steps;
  }

  function billPathH(b) {
    const steps = billPath(b);
    if (!steps || !steps.length) return "";
    return `<ol class="lgx-path" aria-label="Who decides this bill next, as likelihoods">${steps.map(s => `<li class="lgx-path-${s.state}"><small>${E(s.who)}</small><b>${E(s.head)}</b><span>${s.line}</span>${s.faces && s.faces.length && typeof cpFace === "function" ? `<div class="lgx-path-faces" aria-label="${s.who === "Committee chair" ? "The chair" : "Closest to the line"}">${s.faces.map(m => cpFace(m, 34, m.p === "D" ? "d" : m.p === "R" ? "r" : "", `${m.nm} (${m.p})`)).join("")}<small>${s.who === "Committee chair" ? E(s.faces[0].nm) : "Closest to the line"}</small></div>` : ""}</li>`).join("")}</ol>`;
  }

  /* A bill of the player's that left this chamber has not vanished: it is named here, with where it stands and the way to it. */
  function awayBills(st) { return G.bills.filter(b => b.sp && b.sp.id === 0 && !b.req && b.org === st.ch && b.ch !== st.ch && ["committee", "calendar", "conference"].includes(b.st)); }
  function awayBillsH(L) {
    return L.map(b => `<div class="lgx-away"><p><b>${E(b.t)}</b> passed here and is now in the ${E(CHN[b.ch])}. ${E(statusOf(b))}</p><button type="button" class="lgx-btn" onclick="CHV='${b.ch}';G.foc=${b.id};render()">See it in the ${E(CHN[b.ch])}</button></div>`).join("");
  }

  function ownBillsPanel(st, variant) {
    if (!st.mine) return "";
    const mine = ownBills(st);
    const open = G.foc && mine.some(b => b.id === G.foc), gone = awayBills(st);
    const head = `<header class="lgx-panel-head"><div><h2>${variant === "A" ? "Your legislation" : "Your desk"}</h2><p class="lgx-sub">Bills you have filed in the ${E(CHN[st.ch])}.</p></div><div class="lgx-head-acts">${variant === "A" ? "" : `<span class="lgx-chip">${slots()} slot${slots() === 1 ? "" : "s"} left</span>`}${mine.length || gone.length ? `<button type="button" class="lgx-btn${mine.length ? " lgx-quiet" : ""}" onclick="tab='Draft';render()">${mine.length ? "Draft another" : "Draft a bill"}</button>` : ""}</div></header>`;
    if (!mine.length && gone.length) return `<section class="lgx-panel lgx-own" aria-label="Your legislation">${head}<div class="lgx-empty">${awayBillsH(gone)}</div></section>`;
    if (!mine.length) return `<section class="lgx-panel lgx-own" aria-label="Your legislation">${head}<div class="lgx-empty"><p>No bill of yours is before the ${E(CHN[st.ch])} yet. Write a proposal, check what it costs, then file it.</p><button type="button" class="lgx-btn" onclick="tab='Draft';render()">Draft a bill</button></div></section>`;
    return `<section class="lgx-panel lgx-own" aria-label="Your legislation">${head}<div class="lgx-cards">${mine.map(b => `<article class="lgx-bill-card${open && G.foc === b.id ? " focused" : ""}" id="lgx-bill-${b.id}" data-bill="${b.id}">${bCard(b)}${billPathH(b)}</article>`).join("")}</div>${gone.length ? `<div class="lgx-empty">${awayBillsH(gone)}</div>` : ""}</section>`;
  }

  // One line on what the bill does: signing on costs a slot, so the title alone is not enough to decide.
  const billSummary = (b, ch) => { const P = ((b.ver && b.ver[ch]) || b.p || []).map(p => D(p, h0(), b.lvl === "F")).filter(Boolean), t = P.slice(0, 2).join("; "); return t ? t[0].toUpperCase() + t.slice(1).replace(/\.$/, "") + (P.length > 2 ? `; and ${P.length - 2} more` : "") + "." : ""; };

  // A sponsor can follow the bill after passage without becoming a member here.
  function visitorBills(st) {
    if (st.mine) return "";
    const bills = ownBills(st);
    if (!bills.length) return "";
    bills.sort((a, b) => Number(b.id === G.foc) - Number(a.id === G.foc));
    return `<section class="lgx-panel lgx-own" aria-label="Bills you sponsored">
      <h2>Your bills before the ${E(CHN[st.ch])}</h2>
      <div class="lgx-cards">${bills.map(b => {
        const last = b.hist[b.hist.length - 1];
        return `<article class="lgx-bill-card${b.id === G.foc ? " focused" : ""}" data-sponsored="${b.id}">
          <div><div class="bc"><b>${E(b.t)}</b>
          <p class="m">${E(stageName(b))}${b.cm ? " · " + E(cmLabel(b)) : ""}${b.carry ? " · Carried by " + E(nmOfId(b.carry)) : ""}</p>
          <p class="lgx-does">${E(billSummary(b, st.ch))}</p>
          ${last ? `<p><b>${E(last.q)}</b> · ${E(histT(last.t))}</p>` : ""}
          ${histH(b)}</div></div></article>`;
      }).join("")}</div></section>`;
  }

  // An executive wins votes by calling members (presidency.js lobbyInfo): the calls most likely to move this bill, offered where the count stands. Pure.
  function callsH(b) {
    if (typeof lobbyInfo !== "function" || !["committee", "calendar"].includes(b.st)) return "";
    const L = swingOf(b, b.ch, b.st === "committee", 12).filter(m => !(G.met && G.met[m.id] === G.n.q)).map(m => ({ m, i: lobbyInfo(m, b) })).filter(x => x.i && x.i.gain > 0).sort((x, y) => y.i.gain - x.i.gain).slice(0, 3);
    return L.length ? `<div class="lgx-calls"><p class="lgx-note">A call from you could win a vote. Members closest to the line:</p>${L.map(({ m }) => { const free = (m.rel || 0) >= 30; return `<button type="button" class="lgx-btn secondary small" ${!free && G.cap < 1 ? `disabled title="Your schedule is full this quarter."` : ""} onclick="talk(${m.id},${b.id});proMeet(${m.id})">Call ${E(m.nm)} (${E(m.p)})${free ? "" : " · 1 slot"}</button>`; }).join(" ")}</div>` : "";
  }
  function businessList(st, limit) {
    const all = otherBills(st), list = all.filter(b => ["committee", "calendar", "conference"].includes(b.st)).sort((a, b) => (b.st === "calendar") - (a.st === "calendar"))/* the bills coming to a vote first */.slice(0, limit || 5), more = all.length - list.length;
    // Each chamber may write its own bill under the same name, as in life: say whose version a row is.
    const twin = b => all.some(x => x !== b && x.t === b.t) && b.org ? `${CHN[b.org]} version · ` : "";
    if (!list.length) return `<p class="lgx-note">No other member’s bill is before this chamber.</p>`;
    return `<div class="lgx-biz-list">${list.map(b => {
      const p = b.st === "calendar" ? projected(b, st.ch) : null;
      return `<article class="lgx-biz-row${modeOf() === "b" + b.id ? " shown" : ""}">
        <div class="lgx-biz-main"><b>${E(b.t)}</b><small>${askedFor(b) ? `<strong>You asked for this.</strong> Carried by ` : ""}${E((twin(b) + sponsor(b)).replace(askedFor(b) ? " · executive request" : /^$/, ""))}${b.cm ? " · " + E(cmLabel(b)) : ""}</small>${(t => t ? `<p class="lgx-does">${E(t)}</p>` : "")(billSummary(b, st.ch))}</div>
        <span class="lgx-stage s-${E(b.st)}">${E(stageName(b))}</span>
        <div class="lgx-biz-proj">${/* the count of the bill on the seats already stands above them */p && modeOf() !== "b" + b.id ? `<small><b>${p.y}</b> likely Yea, ${p.need} needed${p.u ? ` · ${p.u} undecided` : ""}</small>` : ""}</div>
        <div class="lgx-biz-acts"><button type="button" class="lgx-btn secondary small" onclick="HM='${modeOf() === "b" + b.id ? "party" : "b" + b.id}';render()" aria-pressed="${modeOf() === "b" + b.id}" aria-label="${modeOf() === "b" + b.id ? "Stop showing the likely votes" : "Show the likely votes"} on ${E(b.t)} in the seating plan">${modeOf() === "b" + b.id ? "Shown on the seats ✓" : "Show likely votes"}</button>${typeof coSignBtn === "function" ? coSignBtn(b) : ""}</div>${askedFor(b) ? billPathH(b) + callsH(b) : ""}
      </article>`;
    }).join("")}</div>${more > 0 ? `<p class="lgx-note lgx-more">${more} more ${more === 1 ? "is" : "are"} in the full list under “Routine business” below.</p>` : ""}`;
  }

  function routinePanel(st, variant) {
    const other = otherBills(st);
    return `<details class="lgx-routine" data-ch="${E(st.ch)}" ontoggle="LGX.openRoutine(this)">
      <summary><span>Routine business in the ${E(CHN[st.ch])}</span><small>${other.length} bill${other.length === 1 ? "" : "s"} handled by the chamber · ${st.mine ? "open to vote, amend or read the record" : "open to read the record"}</small></summary>
      <div class="lgx-cards" data-lgx-body></div>
    </details>`;
  }

  function resolvedPanel(st) {
    const all = (G.done || []).length + (G.arch || []).length;
    return `<details class="lgx-panel lgx-record-all" data-ch="${E(st.ch)}" ontoggle="LGX.openRecord(this)">
      <summary>Recently resolved and the legislative record (${all} bill${all === 1 ? "" : "s"})</summary>
      <div data-lgx-body><details class="lgx-full-record"><summary>Full legislative record</summary></details></div>
    </details>`;
  }

  function meetingBlock() {
    const html = typeof convoH === "function" ? convoH() : "";
    if (!html) return "";
    return `<div class="lgx-meeting"><p class="lgx-meeting-cap">Private legislative meeting in progress</p>${html}</div>`;
  }
  function signatureBlock() {
    // the bill the player just opened from the desk comes first; the rest keep their order
    const pending = (G.bills || []).filter(b => b.st === "exec" && G.off === (b.lvl === "F" ? 2 : 1)).sort((a, b) => (b.id === G.foc) - (a.id === G.foc));
    if (!pending.length) return "";
    // One line above the seats, so the page still opens on the chamber. A bill the player just opened from the desk stands open.
    const n = pending.filter(b => G.act["x" + b.id] === undefined).length, open = pending.some(b => b.id === G.foc) || X.sg;
    return `<details class="lgx-panel lgx-sign bill-fold" aria-label="Awaiting your signature"${open ? " open" : ""} ontoggle="LGX.sg=this.open"><summary><b>${n ? `${n} ${n === 1 ? "bill waits" : "bills wait"} for your signature` : "You have decided these bills"}</b><span>${pending.map(b => E(b.t)).join(" · ")}</span><em>Read and decide</em></summary><div class="lgx-sheets" data-n="${pending.length}">${pending.map(b => signH(b, histH(b))).join("")}</div></details>`;
  }

  function mastheadA(st) {
    const hi = Math.max(st.d, st.M.length - st.d), lo = Math.min(st.d, st.M.length - st.d);
    const maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    const icH = typeof ic === "function" ? ic("chamber", 30) : "";
    return `<header class="lgx-a-mast">
      <div class="lgx-a-top"><span>${fed(st.ch) ? "Congress · Washington, D.C." : "Legislature · " + E(place())}</span><span>${E(qlabSafe(G.n.q))}</span></div>
      <div class="lgx-a-head"><div><h1>${E(CHN[st.ch])}</h1><p class="lgx-a-desc">${st.M.length} seats · ${E(maj)} majority ${hi}–${lo} · ${billsIn(st.ch).length} bill${billsIn(st.ch).length === 1 ? "" : "s"} before the chamber · ${st.records.length ? `<button type="button" class="lnk lgx-tolast" onclick="document.querySelector('.lgx-division')?.scrollIntoView({block:'center'})">${st.records.length} roll call${st.records.length === 1 ? "" : "s"}: see the last vote</button>` : "no roll calls yet"}</p></div><div class="lgx-a-seal" aria-hidden="true">${icH}</div></div>
      ${chamberTabs(st)}
      ${st.mine ? "" : `<p class="lgx-visitor">${E(membershipLine(st))}</p>`}
    </header>`;
  }

  function mastheadB(st) {
    const hi = Math.max(st.d, st.M.length - st.d), lo = Math.min(st.d, st.M.length - st.d);
    const maj = st.ld.maj === "D" ? "Democratic" : "Republican";
    return `<header class="lgx-b-mast">
      <div class="lgx-b-top"><span>Legislature · Floor operations</span><span>${E(place())} · ${E(qlabSafe(G.n.q))}</span></div>
      <div class="lgx-b-head"><div><h1>${E(CHN[st.ch])} <small>${E(maj)} majority ${hi}–${lo} · ${st.M.length} seats</small></h1><p>Bills, upcoming votes, coalitions and next actions before the chamber.</p></div>${chamberTabs(st)}</div>
      ${st.mine ? "" : `<p class="lgx-visitor">${E(membershipLine(st))}</p>`}
    </header>`;
  }

  function kpisB(st) {
    const own = ownBills(st), cal = own.filter(b => b.st === "calendar").length, com = own.filter(b => b.st === "committee").length;
    const last = st.records[0];
    const hi = Math.max(st.d, st.M.length - st.d), lo = Math.min(st.d, st.M.length - st.d);
    return `<section class="lgx-b-kpis" aria-label="Chamber at a glance">
      <div class="lgx-b-kpi"><small>Seats</small><b>${st.M.length}</b><span>${st.d} D · ${st.M.length - st.d} R · ${hi}–${lo} split</span></div>
      <div class="lgx-b-kpi"><small>${st.ch === "USS" ? "Cloture" : "Majority needs"}</small><b>${st.ch === "USS" ? 60 : need(st.ch)}</b><span>${st.ch === "USS" ? "Yeas to end debate" : `${need(st.ch)} of ${st.M.length} seats`}</span></div>
      <div class="lgx-b-kpi"><small>Your bills in motion</small><b>${st.mine ? own.length : "—"}</b><span>${st.mine ? `${cal} on the calendar · ${com} in committee` : "no seat in this chamber"}</span></div>
      <div class="lgx-b-kpi"><small>Your schedule</small><b>${slots()}</b><span>${st.mine ? "slot" + (slots() === 1 ? "" : "s") + " left this quarter" : "not a member here"}</span></div>
      <div class="lgx-b-kpi"><small>Roll calls</small><b>${st.records.length}</b><span>${last ? "Latest " + E(last.date) : "No roll call recorded"}</span></div>
    </section>`;
  }

  function nextActionsB(st, own) {
    if (!st.mine) return `<p class="lgx-note">${E(membershipLine(st))} ${E(ruleOf(st.ch))}</p>`;
    const ord = { calendar: 0, committee: 1, conference: 2, exec: 3 };
    const list = own.filter(b => Object.hasOwn(ord, b.st)).slice().sort((a, b) => ord[a.st] - ord[b.st] || a.id - b.id).slice(0, 3);
    if (!list.length) return `<div class="lgx-empty"><p>No bill of yours is moving in the ${E(CHN[st.ch])} yet. Write a proposal, check what it costs, then file it.</p><button type="button" class="lgx-btn" onclick="tab='Draft';render()">Draft a bill</button></div>`;
    return `<div class="lgx-actions">${list.map(b => {
      let step = "";
      try { const r = pathOf(b); step = (r.nx || [])[0] || ""; } catch (e) { }
      if (!step) step = statusOf(b);
      const p = ["committee", "calendar"].includes(b.st) ? projected(b, st.ch) : null;
      const open = G.foc === b.id;
      return `<article class="lgx-action-card">
        <div class="lgx-action-top"><span class="lgx-stage s-${E(b.st)}">${E(stageName(b))}</span>${p ? `<small>${p.y}/${p.tot} likely yea, ${p.u} undecided</small>` : ""}</div>
        <h3>${E(b.t)}</h3>
        <p>${E(step)}</p>
        <div class="lgx-action-foot"><button type="button" class="lgx-btn small" onclick="focusBill(${b.id})">${open ? "Close campaign" : "Open campaign"}</button></div>
      </article>`;
    }).join("")}</div>`;
  }

  function pipeRow(b, st, mode) {
    const mine = b.sp.id === 0 && !b.req;
    const p = b.st === "calendar" ? projected(b, st.ch) : null;
    const focused = mode === "b" + b.id;
    return `<article class="lgx-pipe-bill${mine ? " mine" : ""}${focused ? " focused" : ""}" data-bill="${b.id}">
      <b>${E(b.t)}</b>
      <small>${mine ? "Yours" : E(sponsor(b))}${p ? ` · ${p.y}/${p.tot} likely yea, ${p.u} undecided` : ""}${b.cm ? " · " + E(cmLabel(b)) : ""}</small>
      <div class="lgx-pipe-acts"><button type="button" class="lgx-btn xsmall secondary" onclick="HM='b${b.id}';render()">Whip</button>${mine ? `<button type="button" class="lgx-btn xsmall" onclick="focusBill(${b.id})">${G.foc === b.id ? "Close" : "Work"}</button>` : ""}</div>
    </article>`;
  }
  function pipelineB(st, mode) {
    const groups = [["committee", "In committee"], ["calendar", "On the calendar"], ["conference", "In conference"], ["exec", "Awaiting signature"]];
    const list = billsIn(st.ch);
    return `<section class="lgx-panel lgx-b-pipeline" aria-label="Legislative pipeline">
      <header class="lgx-panel-head"><div><h2>Legislative pipeline</h2><p class="lgx-sub">Where every live bill stands. Choose Whip to put a bill’s likely vote on the seating plan.</p></div></header>
      <div class="lgx-pipe">${groups.map(([key, label]) => {
        const items = list.filter(b => b.st === key).slice().sort((a, b) => (a.sp.id === 0 ? -1 : 1) - (b.sp.id === 0 ? -1 : 1) || a.id - b.id);
        return `<div class="lgx-pipe-col"><h3><span>${label}</span><span class="lgx-pipe-count">${items.length}</span></h3>${items.length ? items.slice(0, 4).map(b => pipeRow(b, st, mode)).join("") + (items.length > 4 ? `<p class="lgx-note">+${items.length - 4} more in routine business</p>` : "") : `<p class="lgx-pipe-empty">None.</p>`}</div>`;
      }).join("")}</div>
    </section>`;
  }

  function floorPanelB(st, b) {
    if (!b) return `<section class="lgx-panel lgx-floor" aria-label="Floor count"><h2>Floor count</h2><p class="lgx-note">No bill is pending before the chamber. Draft a bill to start one.</p></section>`;
    const p = projected(b, st.ch);
    const total = Math.max(1, p.tot), yp = p.y / total * 100, up = p.u / total * 100, np = p.n / total * 100;
    const short = p.need - p.y;
    const blocs = (() => { try { return typeof coalOf === "function" ? coalOf(b,true) : []; } catch (e) { return []; } })();
    const fm = f => (typeof FNAME === "function" ? FNAME(f) : String(f));
    return `<section class="lgx-panel lgx-floor" aria-label="${p.committee ? "Committee count" : "Floor count"}">
      <header class="lgx-panel-head"><h2>${p.committee ? "Committee count" : "Floor count"}</h2><span class="lgx-stage s-${E(b.st)}">${E(stageName(b))}</span></header>
      <h3 class="lgx-div-title">${E(b.t)}</h3>
      <p class="lgx-sub">${E(sponsor(b))}${b.cm ? " · " + E(cmLabel(b)) : ""} · ${E(p.group)}</p>
      <div class="lgx-b-whip" role="img" aria-label="${p.y} likely yea, ${p.u} undecided, ${p.n} likely nay of ${p.tot} seats">${p.y ? `<span class="y" style="width:${yp}%"></span>` : ""}${p.u ? `<span class="u" style="width:${up}%"></span>` : ""}${p.n ? `<span class="n" style="width:${np}%"></span>` : ""}</div>
      <dl class="lgx-b-counts"><div><dt>Likely yea</dt><dd>${p.y}</dd></div><div><dt>Undecided</dt><dd>${p.u}</dd></div><div><dt>Likely nay</dt><dd>${p.n}</dd></div><div><dt>Needed</dt><dd>${p.need}</dd></div></dl>
      <p class="lgx-b-verdict ${short <= 0 ? "ok" : "warn"}">${short <= 0 ? `Projected to pass with ${p.y - p.need} to spare.` : `Short by ${short} vote${short === 1 ? "" : "s"}${p.u ? `, with ${p.u} undecided` : ""}.`} <small>Projection from current positions, not a recorded result.</small></p>
      ${blocs.length ? `<div class="lgx-b-blocs"><h4>Coalition blocs</h4>${blocs.map(x => `<div class="lgx-b-bloc"><div class="lgx-b-bloc-t"><b>${x.f?E(fm(x.f)):"Everyone else"}</b><small>${x.y} Yea · ${x.u} undecided · ${x.n} Nay</small>${x.con ? `<p>Most cited concern (${x.cn}): “${E(x.con)}”</p>` : ""}</div>${st.mine && x.w ? `<button type="button" class="lgx-btn secondary small" onclick="talk(${x.w.m.id},${b.id})" title="Talk to the member of this bloc closest to yes">Talk</button>` : ""}</div>`).join("")}</div>` : ""}
      <div class="lgx-floor-acts"><button type="button" class="lgx-btn secondary small" onclick="HM='b${b.id}';render()">Show likely vote on seats</button>${st.mine && G.foc !== b.id && ["committee", "calendar"].includes(b.st) ? `<button type="button" class="lgx-btn small" onclick="focusBill(${b.id})">Open campaign</button>` : ""}</div>
    </section>`;
  }

  X.A = function () {
    PROJ = null;
    const st = state(), mode = modeOf(), sel = selectedBill(st), fig = priorityBill(st);
    return `<div class="lgx lgx-a" data-lg="institutional">
      ${mastheadA(st)}
      ${typeof congressionalDesk==="function"?congressionalDesk(st):""}
      ${meetingBlock()}
      ${signatureBlock()}
      ${visitorBills(st)}
      <div class="lgx-a-hero">
        ${seatingPanel(st, mode, sel)}
        <div class="lgx-a-side">
          <section class="lgx-panel lgx-figures-panel" aria-label="The chamber’s numbers"><h2>The chamber</h2>${balanceBar(st)}${figuresA(st, fig)}</section>
          ${leadershipPanel(st)}
        </div>
      </div>
      ${committeePanel(st)}
      ${st.mine ? ownBillsPanel(st, "A") : ""}
      <div class="lgx-a-grid">
        <section class="lgx-panel lgx-biz" aria-label="Chamber business"><header class="lgx-panel-head"><div><h2>Bills in this chamber</h2><p class="lgx-sub">${st.mine ? "Bills other members have filed." : "What the members are working on now."}</p></div></header>${businessList(st, 5)}</section>
        ${divisionPanel(st, true)}
      </div>
      <div class="lgx-a-grid">
        ${caucusPanel(st)}
        ${resolvedPanel(st)}
      </div>
      ${routinePanel(st, "A")}
    </div>`;
  };

  X.B = function () {
    PROJ = null;
    const st = state(), mode = modeOf(), sel = selectedBill(st), focus = priorityBill(st), own = ownBills(st);
    return `<div class="lgx lgx-b" data-lg="operations">
      ${mastheadB(st)}
      ${typeof congressionalDesk==="function"?congressionalDesk(st):""}
      ${meetingBlock()}
      ${signatureBlock()}
      ${visitorBills(st)}
      ${kpisB(st)}
      <section class="lgx-panel lgx-b-next" aria-label="Next actions">
        <header class="lgx-panel-head"><div><h2>${st.mine ? "Your next actions" : "Observe the chamber"}</h2><p class="lgx-sub">${st.mine ? "Your bills in motion, in the order the chamber will take them, with the next step." : "The floor is open to read: bills, committees and roll calls."}</p></div>${st.mine ? `<button type="button" class="lgx-btn" onclick="tab='Draft';render()">Draft a bill</button>` : ""}</header>
        ${nextActionsB(st, own)}
      </section>
      ${pipelineB(st, mode)}
      <div class="lgx-b-cols">
        <div class="lgx-b-main">
          ${st.mine ? ownBillsPanel(st, "B") : `<section class="lgx-panel lgx-gallery-b"><h2>Visitors’ gallery</h2><p class="lgx-note">${E(membershipLine(st))}</p></section>`}
          ${routinePanel(st, "B")}
          ${caucusPanel(st)}
        </div>
        <aside class="lgx-b-side">
          ${floorPanelB(st, sel || focus)}
          ${seatingPanel(st, mode, sel)}
          ${leadershipPanel(st)}
        </aside>
      </div>
      ${committeePanel(st)}
      <div class="lgx-b-low2">
        ${divisionPanel(st, true)}
        ${resolvedPanel(st)}
      </div>
    </div>`;
  };

  return {
    render(variant) { return variant === "A" ? X.A() : X.B(); },
    memberPicked(sel) {
      const b = typeof document !== "undefined" ? document.getElementById("lgx-profile") : null;
      if (b) { b.setAttribute("aria-disabled", sel.value ? "false" : "true"); b.title = sel.value ? "" : "Choose a member first"; }
    },
    openMember() {
      const el = typeof document !== "undefined" ? document.getElementById("lgx-member") : null;
      if (!el) return;
      if (!el.value) { if (el.focus) el.focus(); return; }
      const id = Number(el.value);
      if (Number.isFinite(id)) openPro(id);
    },
    previous(el) {
      const box = el.closest(".lgx-div-recent").querySelector("[data-previous-result]");
      if (!el.value) { box.replaceChildren(); return; }
      const b = recordedBill(el);
      if (!b) { box.textContent = "This vote is no longer available."; return; }
      const groups = voteGroups(b.rcl);
      box.innerHTML = `<div role="status"><h3 class="lgx-div-title">${E(b.t)}</h3>
        <p class="lgx-sub">${E(qOfLast(b))} · ${E(b.rcl.kind || "Roll call")}</p>
        <p class="lgx-sub">${groups.map(([, label, ids]) => label + " " + ids.length).join(" · ")}</p>
        ${personalVote(groups)}</div>${voteDetails(b)}`;
    },
    filterVotes(el) {
      const body = el.closest("[data-lgx-body]"), query = el.value.trim().toLowerCase();
      let count = 0;
      for (const group of body.querySelectorAll(".lgx-names")) {
        let hits = 0;
        for (const name of group.querySelectorAll("span")) {
          name.hidden = !name.textContent.toLowerCase().includes(query);
          if (!name.hidden) hits++;
        }
        group.hidden = query !== "" && !hits;
        count += hits;
      }
      body.querySelector("[role=status]").textContent = !query ? "" : count ? count + (count === 1 ? " match" : " matches") : "No matching members.";
    },
    openBreakdown(el) {
      if (!el || !el.open || el.dataset.loaded) return;
      const body = el.querySelector("[data-lgx-body]");
      if (!body) return;
      const b = recordedBill(el);
      if (!b) { body.textContent = "That roll call is no longer available."; return; }
      el.dataset.loaded = "1";
      body.innerHTML = `<input class="lgx-vote-search" type="search" aria-label="Find a member in this vote" placeholder="Find a member" oninput="LGX.filterVotes(this)"><small role="status"></small>` +
        voteGroups(b.rcl).map(([, label, ids]) => `<div class="lgx-names"><small>${label} · ${ids.length} total</small><div>${ids.map(id => `<span>${E(nmOfId(id))}</span>`).join("")}</div></div>`).join("");
    },
    openRoutine(el) {
      if (!el || !el.open || el.dataset.loaded) return;
      const body = el.querySelector("[data-lgx-body]");
      if (!body) return;
      el.dataset.loaded = "1";
      const ch = el.dataset.ch;
      const list = (G.bills || []).filter(b => b.ch === ch && !(b.sp.id === 0 && !b.req));
      body.innerHTML = list.length ? list.map(b => `<article class="lgx-bill-card">${bCard(b)}</article>`).join("") : `<p class="lgx-note">Nothing else is pending in this chamber.</p>`;
    },
    openRecord(el) {
      if (!el || !el.open || el.dataset.loaded) return;
      const body = el.querySelector("[data-lgx-body]");
      if (!body) return;
      el.dataset.loaded = "1";
      const DN = doneBills(el.dataset.ch).slice(0, 8);
      body.innerHTML = (DN.length ? DN.map(b => `<article class="lgx-res"><b>${E(b.t)}</b> <small>${E(stageName(b))} · ${b.sp.id === 0 ? "yours" : E(nmOfId(b.sp.id)) + " (" + E(b.sp.p) + ")"}</small><p>${E(b.why || "")}</p>${typeof histH === "function" ? histH(b) : ""}</article>`).join("") : `<p class="lgx-note">No resolved bills yet.</p>`) +
        `<details class="lgx-full-record"><summary>Full legislative record</summary>${((G.done || []).slice(8).concat(G.arch || []).slice(0, 200)).map(b => `<article class="lgx-res"><b>${E(b.t)}</b> <small>${E(b.q0 || "")} · ${E(stageName(b))} · ${b.sp.id === 0 ? "yours" : E(nmOfId(b.sp.id))}</small><br><small>${E(b.why || "")}</small>${b.slim || typeof histH !== "function" ? "" : histH(b)}</article>`).join("") || `<p class="lgx-note">No earlier bills on file.</p>`}</details>`;
    },
    reset() { PROJ = null; },
    billPath, billPathH, senateGate, swingOf, projected,
    meta: LGX_META
  };
})();

function legRecoveryView(ni) {
  const v = lgxVariant();
  if (v === "A" || v === "B") {
    try { return LGX.render(v); }
    catch (error) {
      console.warn("Legislature review layout unavailable. Restoring original.", error);
      return `<section class="c lgx-recovery" role="status">Layout ${esc(v)} is unavailable. Showing the original Legislature. <button type="button" onclick="stSet('lg',0)">Keep original</button></section>` + banner(ni) + vL();
    } finally { LGX.reset(); }
  }
  if (typeof legView === "function") return legView(ni);
  return banner(ni) + vL();
}
