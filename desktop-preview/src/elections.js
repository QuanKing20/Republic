"use strict";
// GRAPHICS RECOVERY 01/05 — Elections reconstruction and refinement (isolated review candidates A/B/C).
// Three presentations of the real Elections screen. Every number comes from the live game state, and every
// control calls the shipped handler (fund, adBuy, fieldBuy, appear, outreach, prepDebate, askEnd, hqHire,
// balDrive, cdAsk, cdFile, cdOpen, openPro...). No campaign rules, save shape or artwork file are changed.
// Baseline (ST.el === 0) keeps the existing renderer; only its mismatched campaign-hq banner art is removed.
const EL_META = {
  A: { name: "A · Political management", tag: "No decorative art. A compact race desk with a calm two-column workspace." },
  B: { name: "B · Editorial dossier", tag: "Restrained editorial sheets and brass rules, in the approved L materials: walnut board, serif headings and dimmed parchment where a document belongs." },
  C: { name: "C · Campaign operations", tag: "A data-led operations room: live metrics, polling and opponents side by side, deployment console, staff and coalition ledgers." }
};
function elVariant() {
  if (typeof window !== "undefined" && window.__EL_FORCE_VARIANT__) {
    const f = String(window.__EL_FORCE_VARIANT__);
    if (f === "A" || f === "B" || f === "C") return f;
    if (f === "base" || f === "baseline") return "base";
  }
  try {
    if (typeof location !== "undefined" && location.search && typeof URLSearchParams !== "undefined") {
      const q = String(new URLSearchParams(location.search).get("el") || "").toUpperCase();
      if (q === "A" || q === "B" || q === "C") return q;
      if (q === "BASE" || q === "BASELINE" || q === "0") return "base";
    }
  } catch (e) { }
  const n = typeof ST !== "undefined" ? Number(ST.el) || 0 : 0;
  return n === 1 ? "A" : n === 2 ? "B" : n === 3 ? "C" : "base";
}
function electionsPreviewActive() { if (typeof rkOn === 'function' && rkOn() > 0) return false; return elVariant() !== 'base'; }
function electionsView() { const v = elVariant(); return v === "A" ? elDesignA() : v === "B" ? elDesignB() : v === "C" ? elDesignC() : vE(); }
function elMoney(k) { return typeof hqMoney === "function" ? hqMoney(k) : "$" + Math.round(Number(k) * 1000).toLocaleString("en-US"); }
function elOfficeName(k) { try { return officeFor(k).t; } catch (e) { return k === "seat" ? "State legislative seat" : (typeof KN !== "undefined" && KN[k]) || k; } }
function elLive(C) { return !!(C && !C.dead && typeof inRace === "function" && inRace(C)); }
function elOver(C) { return !!(C && !C.dead && typeof inRace === "function" && !inRace(C)); }
function elPartyName() { const p = G.me.p; return p === "D" ? "Democrat" : p === "R" ? "Republican" : p === "I" ? "Independent" : "Citizen"; }
function electionsBannerH() {
  const me = G.me;
  return `<header class="scene elections-masthead" data-k="elections">${scenePaintH("campaign-hq")}<div class="cap"><div class="el-mast-portrait">${portrait(me, 104, "priority")}</div><div class="scene-heading"><small>Elections · ${NEXTY()} cycle</small><h2>${esc(me.nm)} · ${esc(OFF())}</h2><p>Candidacy, campaign, polling and the count for ${esc(sn(G.home))}.</p></div><div class="hero-folio"><small>Election cycle</small><strong>${NEXTY()}</strong><span>${filingOpen() ? "Filing open" : "Filing closed"}</span></div></div></header>`;
}
function elVClass(v) { return v === "A" ? "el-v-a" : v === "B" ? "el-v-b" : "el-v-c"; }
function elPanelOpen(v, id, kicker, title, meta, tone) {
  return `<header class="el-ph"><div class="el-ph-t"><span class="el-kicker">${esc(kicker)}</span><h2 id="${id}-title">${esc(title)}</h2></div>${meta ? `<span class="el-ph-meta">${meta}</span>` : ""}${tone ? `<span class="el-chip ${tone === "ok" ? "el-ok" : tone === "warn" ? "el-warn" : "el-muted"}">${esc(tone === "ok" ? "Active" : tone === "warn" ? "Closed" : "Open")}</span>` : ""}</header>`;
}
function elStatus(C, nx) {
  const me = G.me;
  if (!C) {
    const sitting = G.me && G.me.nr && G.me.nr.yr === nx;
    const left = typeof filingLeft === "function" ? filingLeft() : null;
    return { label: sitting ? "Sitting out" : "Not filed", detail: sitting ? `No campaign in ${nx}` : (left != null && left >= 0 ? `Filing open · ${left} quarter${left === 1 ? "" : "s"} left` : (typeof seatOffCycle === "function" && seatOffCycle() && seatNextYr() ? `Seat next up in ${seatNextYr()}` : "Filing closed")), tone: sitting || left == null ? "muted" : "warn" };
  }
  if (C.dead) return { label: "Race over", detail: `${C.yr} contest settled`, tone: "muted" };
  if (!inRace(C)) return { label: "Not on the November ballot", detail: C.out === "primary" ? "Lost the primary" : "Campaign closed", tone: "muted" };
  return C.ph === "prim" ? { label: "Primary campaign", detail: `Nomination · ${C.yr}`, tone: "ok" } : { label: "General election", detail: `${elDay(C.yr)}`, tone: "ok" };
}
function elPollData(C) {
  const me = G.me;
  if (!C || !elLive(C)) return null;
  try {
    if (C.k === "pres") {
      const gp = presPoll(C);
      return { pres: true, gp, p: null, sh: gp.nat, hist: [], moe: null, opp: mainOpp(C) };
    }
    const p = pollOf(C), pe = C.ind === me;
    const sh = C.ind ? 100 * (p.V[C.ind === me ? "I" : me.p] || 0) : cl(me.p === "D" ? p.sh : 100 - p.sh, 0, 100);
    const hist = !C.ind ? (C.hist || []).map(x => [x[0], me.p === "D" ? x[1] : 100 - x[1]]) : [];
    return { pres: false, gp: null, p, sh, hist, moe: p.moe, opp: mainOpp(C), pe };
  } catch (e) { return null; }
}
function elFilingStatusLine(nx) {
  const fl = typeof filingLeft === "function" ? filingLeft() : null;
  if (fl != null && fl >= 0) return `Filing closes in ${fl} quarter${fl === 1 ? "" : "s"} (${filTxt(G.home,nx)}).`;
  if (typeof seatOffCycle === "function" && seatOffCycle() && seatNextYr()) return `Filing is open until ${filTxt(G.home,nx)} for offices on the ballot this cycle. Your state legislative seat is next up in ${seatNextYr()}.`;
  return filingOpen() ? `Filing is open until ${filTxt(G.home,nx)}.` : `The filing deadline for the ${nx} election has passed.`;
}
// ---------------------------------------------------------------------------------------------------- office picker + declaration
function elOfficeCard(v, k, nx) {
  const a = avail(k, nx), lg = legal(k), vv = viab(k), o = officeFor(k), sel = CD.sel === k;
  const over = !!(G.camp && !G.camp.dead && G.camp.k === k && !inRace(G.camp));
  const run = G.run === k && a.ok && !!(G.camp && !G.camp.dead && G.camp.k === k && inRace(G.camp));
  const bar = eligP(balKey(k)), ballot = lg.ok || bar ? null : balRoute(k);
  const reason = over ? `You lost the ${PN(G.me.p)} primary${G.camp.nom[G.me.p] ? `; ${G.camp.nom[G.me.p].nm} is the nominee` : ""}.` : ballot && ballot.b.sig && !ballot.b.fee ? `${ballot.have} of ${nn(ballot.b.sig,"signature")}. Open this office to collect them.` : lg.bar;
  const tag = over ? ["Not on the ballot", "off"] : !a.ok ? ["Not on the ballot", "off"] : ballot ? [ballot.b.sig ? (ballot.b.fee ? "Ballot access needed" : "Signatures needed") : "Filing fee needed", "sig"] : bar ? ["Barred by law", "bar"] : run ? ["Running", "run"] : [vv.lbl, vv.s >= .65 ? "run" : "off"];
  return `<button type="button" class="el-office-card${sel ? " on" : ""}" onclick="cdSel('${k}')" aria-pressed="${sel}" data-availability="${!a.ok || over ? "off-cycle" : !lg.ok ? "ineligible" : run ? "running" : "eligible"}"><span class="el-oc-top"><b>${esc(o.t)}</b><span class="el-tag st-${tag[1]}">${esc(tag[0])}</span></span><small>${esc(calTerm(G.home, k) || o.term)} · ${esc(o.el)}</small>${!a.ok || !lg.ok || over ? `<small class="el-oc-reason">${esc(!a.ok && !over ? a.why : reason)}</small>` : `<small class="el-oc-reason">${esc(vv.lbl)}${k !== "seat" ? ` · ${esc(esc(viab(k).items.length ? "build your profile before you file" : "eligible to file"))}` : " · you hold this seat"}</small>`}</button>`;
}
function elSitOutCard(v, nx) {
  const C = G.camp && !G.camp.dead ? G.camp : null, outC = elOver(C), dec = G.off >= 0 && G.me.nr;
  if (outC) return "";
  return `<button type="button" class="el-office-card el-office-none${G.run === "none" || dec ? " on" : ""}" onclick="cdAsk('none')" aria-pressed="${G.run === "none" || dec}"><span class="el-oc-top"><b>${G.off >= 0 ? "Not seeking re-election" : G.run === "none" ? "Not running" : "Withdraw from the race"}</b><span class="el-tag st-off">${G.run === "none" || dec ? "Your decision" : C ? "Withdraw" : "Sit out"}</span></span><small>${dec ? `Decided in ${esc(qlab(G.me.nr.q))}: you will not run in ${G.me.nr.yr}.` : C ? `Setting aside your filed campaign for the ${esc(kn(contestOffice(C)))}.` : "Build your record and relationships instead."}</small></button>`;
}
function elSitOutConfirm(v) {
  if (CD.ask !== "none") return "";
  const C = G.camp && !G.camp.dead ? G.camp : null;
  return `<div class="el-confirm" role="region" aria-label="Confirm sitting out"><h3>${ic("ballot", 14)} Sitting out the ${G.off >= 0 ? seatYr() : NEXTY()} election</h3><ul>${consequences("none").map(t => `<li>${esc(t)}</li>`).join("")}</ul><div class="el-act-row"><button type="button" onclick="cdFile('none')">${C ? "Withdraw and sit out" : "Confirm"}</button><button type="button" class="s" onclick="cdCancel()">Not yet</button></div></div>`;
}
function elOfficeDetail(v, k, nx) {
  const o = officeFor(k), a = avail(k, nx), lg = legal(k), vv = viab(k), inc = incOf(k, nx), fld = fieldOf(k, nx), X = G.exp && G.exp.k === k && G.exp.yr === nx ? G.exp : null, open = filingOpen();
  const live = !!(G.camp && !G.camp.dead && G.camp.k === k && inRace(G.camp)), over = !!(G.camp && !G.camp.dead && G.camp.k === k && !inRace(G.camp));
  const openSeat = !!(inc && !inc.P && k === "seat" && !willRun(inc, "seat", nx, G.home));
  const who2 = inc ? `${inc === G.me ? "You" : esc(inc.nm)} ${inc === G.me ? "" : `<small>(${esc(PN(inc.p))}${inc.yrs != null ? `, ${inc.yrs} year${inc.yrs === 1 ? "" : "s"} in office` : ""})</small>`}${openSeat ? " <small>· not seeking re-election, so the seat is open</small>" : ""}` : `<small>No sitting incumbent; ${k === "seat" ? "the seat is open or contested" : "an open race"}.</small>`;
  const nxy = calOn() && !a.ok ? calNext(k) : null;
  const dates = !a.ok && nxy ? `<div><span>Next election for this office</span><b>${esc(elDay(nxy))}</b></div>` : `<div><span>Filing</span><b>${filingOpen() ? `Open until ${filTxt(G.home,nx)}` : `Closed · ended ${filTxt(G.home,nx)}`}</b></div><div><span>Primary</span><b>${priTxt(G.home,nx)}</b></div><div><span>General election</span><b>${esc(elDay(nx))}</b></div>`;
  let act = "";
  if (over) {
    const nom = G.camp.nom[G.me.p], nxo = calOn() ? (typeof nextBallotYr === "function" ? nextBallotYr(k) : calNext(k)) : null;
    act = `<p class="el-lede"><b>Your campaign for this office is over.</b> ${G.camp.out === "primary" ? `You lost the ${PN(G.me.p)} primary, so you are not on the November ballot${nom ? `; ${esc(nom.nm)} is the party’s nominee` : ""}.` : "You are not on this election’s ballot."}</p><p class="el-note">${G.off >= 0 ? `You keep your ${esc(OFFN())} seat.` : "You hold no office."} The campaign tools are closed for this race${nxo ? `; this office is next on the ballot in ${nxo}` : ""}.</p>`;
  } else if (!a.ok) act = `<p class="el-lede">${esc(a.why)} Nothing to declare for this office this cycle.</p>`;
  else if (!lg.ok) {
    const ballot = !open || eligP(balKey(k)) ? null : balRoute(k);
    act = `<p class="el-lede"><b>${lg.perm ? "You are barred by law from running:" : "You cannot run yet:"}</b> ${esc(lg.bar)}.</p>${ballot ? `<div class="el-act-row">${ballot.b.sig ? `<button type="button" onclick="balDrive('${k}')">Collect petition signatures <small>(1 slot)</small></button>` : ""}${ballot.b.fee ? `<button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>` : ""}</div>` : ""}`;
  } else if (live) act = `<p class="el-lede"><b>${k === "seat" && G.off >= 0 ? "You are defending your seat." : "You are a declared candidate."}</b> Campaigning, ads, field work, town halls and endorsements are on this tab.</p><div class="el-act-row"><button type="button" onclick="jumpCamp()">Open the campaign</button><button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button></div>`;
  else if (!open && k !== G.run) act = `<p class="el-lede">The filing deadline has passed for this year’s election.</p>`;
  else if (CD.ask === k) act = `<div class="el-confirm"><h3>${ic("ballot", 14)} Declaring for ${esc(o.t)}</h3><ul>${consequences(k).map(t => `<li>${esc(t)}</li>`).join("")}</ul><div class="el-act-row"><button type="button" onclick="cdFile('${k}')">File as a candidate</button><button type="button" class="s" onclick="cdCancel()">Not yet</button></div></div>`;
  else act = `<div class="el-act-row"><button type="button" onclick="cdAsk('${k}')">${k === "seat" && G.off >= 0 ? "Seek re-election" : "Declare candidacy"}…</button>${k !== "seat" ? `<button type="button" class="s" onclick="sound('${k}')">Sound out party leaders <small>(1 slot)</small></button><button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>` : ""}</div>`;
  const okMark = x => `<li class="${x.ok ? "el-ok" : "el-no"}"><span aria-hidden="true">${x.ok ? "✓" : "✗"}</span><div><b>${esc(x.t)}</b><small>${x.need ? `${esc(String(x.have))} / ${esc(String(x.need))}` : esc(String(x.have))}${x.note ? " — " + esc(x.note) : ""}</small></div></li>`;
  const viabBars = vv.items.length ? vv.items.map(i => `<div class="el-vbar"><div><span>${esc(i.t)}</span><b>${i.need ? `${esc(String(i.have))} / ${esc(String(i.need))}` : esc(String(i.have))}</b></div><div class="el-meter"><i style="width:${Math.round(cl(i.fr || 0, 0, 1) * 100)}%"></i></div></div>`).join("") + `<small class="el-note">Nothing here is required. Experience, recognition, money and endorsements decide how voters see you.</small>` + viabAdviceH(k, "el-note") : `<small class="el-note">${k === "seat" ? "Incumbency and your record carry into the race." : ""}</small>`;
  const outlook = a.ok && typeof outlookOf === "function" ? (() => { const x = outlookOf(k, nx); return `<div class="el-fact"><span>Outlook</span><b>${esc(x.lbl)}</b><small>${esc(x.why.join("; "))}.</small></div>`; })() : "";
  return `<section class="el-panel el-detail" aria-labelledby="el-detail-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Office brief</span><h2 id="el-detail-title">${esc(o.t)}</h2></div><span class="el-ph-meta">${esc(calTerm(G.home, k) || o.term)}</span></header><p class="el-lede">${esc(a.why)}</p><div class="el-detail-grid"><div><h3 class="el-subhead">Powers of the office</h3><ul class="el-bullets">${o.pw.map(t => `<li>${esc(t)}</li>`).join("")}</ul><h3 class="el-subhead">Legal eligibility <small>not a measure of ability</small></h3><ul class="el-check">${lg.items.map(okMark).join("")}</ul><small class="el-note">${esc(o.law)}</small><h3 class="el-subhead">The race</h3><div class="el-facts"><div class="el-fact"><span>Constituency</span><b>${esc(distOf(k, nx))}</b></div>${outlook}<div class="el-fact"><span>Incumbent</span><b>${who2}</b></div>${inc && !inc.P && inc.p == G.me.p && G.off < 0 ? `<div class="el-fact el-wide"><span>First contest</span><b>The ${esc(PN(G.me.p))} primary</b><small>That seat is held by a member of your own party, so the incumbent is your first opponent.</small></div>` : ""}<div class="el-fact el-wide"><span>${G.camp && G.camp.k === k && G.camp.yr === nx && !G.camp.dead ? "Current opponents" : "Potential opponents"}</span><b>${fld.length ? fld.map(x => `${esc(x.nm)} <small>(${esc(x.p)})</small>`).join(", ") : `<small>${k === "gov" || k === "pres" ? "No one has said anything yet." : "No named challengers are known yet."}</small>`}</b></div></div></div><div><h3 class="el-subhead">Political viability · <b>${esc(lg.ok ? vv.lbl : (lg.perm ? "barred by law" : "cannot run yet"))}</b></h3><div class="el-vbars">${viabBars}</div><h3 class="el-subhead">Calendar</h3><div class="el-facts el-facts-3">${dates}</div></div></div>${X ? `<div class="el-leader-reply"><h3 class="el-subhead">What party leaders told you <small>(${esc(qlab(X.q))})</small></h3>${X.rep.map(r => `<div class="el-reply"><b>${esc(r.nm)}</b> ${esc(r.t)}.</div>`).join("")}</div>` : ""}<div class="el-detail-act">${act}</div></section>`;
}
function elFilingH(v, nx) {
  const C = G.camp, me = G.me, live = elLive(C), over = elOver(C);
  if (C && !C.dead && !CD.open) {
    const k = contestOffice(C);
    if (live && !C.fl) {
      const status = balRoute(C.k).ok ? "You qualify for automatic filing at the deadline." : "You still need to qualify before the filing deadline.";
      return `<section class="el-panel el-filing el-ballot-card" data-filing="pending"><h2>${esc(elOfficeName(k))} · ${C.yr}</h2><p>Filing pending. ${status}</p><div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Exploring another office</button><button type="button" class="s" onclick="cdAsk('none')">Withdraw from the race</button></div>${elSitOutConfirm(v)}</section>`;
    }
    if (!live) {
      const nom = C.nom[me.p], prim = C.out === "primary", nxo = calOn() ? (typeof nextBallotYr === "function" ? nextBallotYr(k) : calNext(k)) : null;
      return `<section class="el-panel el-filing el-ballot-card" data-filing="over"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Ballot status</span><h2>Not on the November ballot</h2></div><span class="el-chip el-muted">Closed</span></header><p class="el-lede"><b>You lost the ${PN(me.p)} primary for ${esc(elOfficeName(k))}.</b>${nom ? ` ${esc(nom.nm)} is the ${PN(me.p)} nominee.` : ""} You are not on the ballot, so the campaign tools are closed.</p><p class="el-note">${G.off >= 0 ? `You keep your ${esc(OFFN())} seat.` : "You hold no office."} Your record and relationships carry into the next campaign.${nxo ? ` This office is next on the ballot in ${nxo}.` : ""}</p><div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Explore another office</button></div></section>`;
    }
    const bal = C.how === "fee" ? "Campaign paid " + elMoney(C.fee || 0) + (C.pty ? " · Party paid " + elMoney(C.pty) : "") : C.how === "petition" ? "Qualified by petition" : "Filing complete";
    return `<section id="filing" class="el-panel el-filing el-ballot-card" data-filing="filed"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">${C.ph === "prim" ? "Primary ballot status" : "Ballot status"}</span><h2>${C.ph === "prim" ? "On the primary ballot" : "On the November ballot"}</h2></div><span class="el-chip el-ok">Filed</span></header><p class="el-ballot-line"><b>${esc(elOfficeName(k))}</b> · ${C.ph === "prim" ? `Primary · Q2 ${C.yr}` : esc(elDay(C.yr))} · ${esc(bal)}</p>${C.dead ? `<p class="el-note">The race is over; your record and relationships carry forward.</p>` : ""}<div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Exploring another office</button>${C && !C.dead ? `<button type="button" class="s" onclick="cdAsk('none')">Withdraw from the race</button>` : ""}</div>${C && !C.dead ? `<p class="el-note el-ballot-note">Setting aside your filed campaign for the ${esc(kn(k))} ends this race; petition signatures and any filing fee are not returned.</p>` : ""}${elSitOutConfirm(v)}</section>`;
  }
  const sel = CD.sel && OFC[CD.sel] ? CD.sel : G.run && G.run !== "none" && OFC[G.run] ? G.run : G.off === 2 ? "pres" : G.off === 1 ? "gov" : "seat";
  const pet = typeof grPetitionH === "function" ? grPetitionH() : "";
  return `<section class="el-panel el-filing el-filing-picker" aria-labelledby="el-filing-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Candidacy &amp; filing</span><h2 id="el-filing-title">The ${nx} election</h2></div><span class="el-chip ${filingOpen() ? "el-ok" : "el-warn"}">${filingOpen() ? "Filing open" : "Filing closed"}</span></header><p class="el-lede">Choose a path. You may explore offices freely. Eligibility, election timing and filing deadlines govern declaration; how far you get depends on the campaign you build. <b>${esc(elFilingStatusLine(nx))}</b></p>${calOn() ? `<p class="el-note">${esc(calNote(G.home))}</p>` : ""}${pet ? `<div class="el-petition">${pet}</div>` : ""}<div class="el-office-grid">${CDO.map(k => elOfficeCard(v, k, nx)).join("")}${elSitOutCard(v, nx)}</div>${C && !C.dead ? (over ? `<p class="el-note">Your campaign for the ${esc(kn(contestOffice(C)))} is over; you are not on the November ballot. Your record and relationships carry into the next race.</p>` : `<div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Back to the campaign</button><span class="el-note">Your filed campaign is still running.</span></div>`) : ""}${CD.ask === "none" ? elSitOutConfirm(v) : ""}${elOfficeDetail(v, sel, nx)}</section>`;
}
// ---------------------------------------------------------------------------------------------------- shared campaign modules
function elHeadA(C, poll) {
  const me = G.me, nx = NEXTY(), st = elStatus(C, nx), live = elLive(C);
  return `<header class="el-head el-head-a"><div class="el-head-main"><div class="el-overline">Elections · ${nx} cycle · ${esc(sn(G.home))}</div><h1>${live ? esc(elOfficeName(C.k)) : `The ${nx} election`}</h1><p class="el-sub">${esc(me.nm)} · ${live ? elPartyName() : esc(OFF())}</p></div><div class="el-head-side"><span class="el-status-pill ${st.tone === "ok" ? "is-live" : ""}"><i aria-hidden="true"></i>${esc(st.label)}</span><span class="el-head-folio">${esc(st.detail)}</span></div></header>`;
}
function elHeadB(C, poll) {
  const me = G.me, nx = NEXTY(), st = elStatus(C, nx), live = elLive(C);
  return `<header class="el-head el-head-b"><div class="el-b-titleblock"><div class="el-overline">The ballot · Elections</div><h1>${live ? esc(elOfficeName(C.k)) : `The ${nx} election`}</h1><p class="el-sub">${esc(me.nm)} · ${live ? elPartyName() : esc(OFF())} · ${esc(sn(G.home))}</p></div><div class="el-b-folio"><div><span>Cycle</span><b>${nx}</b></div><div><span>Status</span><b>${esc(st.label)}</b></div><div><span>Filing</span><b>${filingOpen() ? "Open" : "Closed"}</b></div><div><span>Schedule</span><b>${G.cap} of ${nn(slotMax(),"slot")}</b></div></div></header>`;
}
function elHeadC(C, poll) {
  const me = G.me, nx = NEXTY(), st = elStatus(C, nx), live = elLive(C), payroll = C && !C.dead ? hqPayroll(C) : 0;
  return `<header class="el-head el-head-c">${scenePaintH("campaign-hq","scene-paint el-head-art")}<div class="el-c-headline"><div><div class="el-overline">Campaign operations · ${nx} cycle · ${esc(sn(G.home))}</div><h1>${live ? esc(elOfficeName(C.k)) : `The ${nx} election`}</h1><p class="el-sub">${esc(me.nm)} · ${live ? elPartyName() : esc(OFF())}</p></div><span class="el-status-pill ${st.tone === "ok" ? "is-live" : ""}"><i aria-hidden="true"></i>${esc(st.label)}</span></div><dl class="el-c-metrics"><div><dt>Cycle</dt><dd>${nx}</dd></div><div><dt>Filing</dt><dd>${filingOpen() ? "Open" : "Closed"}</dd></div><div><dt>Schedule</dt><dd>${G.cap}/${slotMax()}</dd></div><div><dt>Campaign funds</dt><dd>${elMoney(G.cash)}</dd></div><div><dt>Quarterly payroll</dt><dd>${live || payroll ? elMoney(payroll) : "—"}</dd></div><div><dt>${C && C.ph === "prim" && C.ind !== me ? "Polling if nominated" : "Polling"}</dt><dd>${poll ? (C.k === "pres" ? `${poll.gp.ev} EV` : f1(poll.sh) + "%") : "—"}</dd></div></dl></header>`;
}
function elNavH(v, live) {
  const links = [];
  if (live) links.push(["#campaign", "Campaign desk"], ["#polling", "Polling"], ["#opponents", "Opponents"], ["#finances", "Finances"], ["#coalition", "Coalition"]);
  links.push(["#filing", "Filing"], ["#record", "Record"], ["#context", "Context"]);
  const seen = new Set(), uniq = links.filter(x => !seen.has(x[0]) && seen.add(x[0]));
  return `<nav class="el-sections" aria-label="Elections sections"><span class="el-sections-label">On this screen</span>${uniq.map(x => `<a href="${x[0]}">${esc(x[1])}</a>`).join("")}</nav>`;
}
function elPrimaryBlock(C) {
  if (!C || C.ph !== "prim" || C.ind === G.me || !elLive(C)) return "";
  const me = G.me, pst = primShares(C, C.hop[me.p], me.p), pwhy = whyPrimary(C, me.p);
  return `<div class="el-primary-block">${primH(C, me, pst, pwhy)}</div>`;
}
function elPollH(v, C, d = elPollData(C)) {
  if (!d) return "";
  const me = G.me, pr = C.ph === "prim", pe = C.ind === me;
  const mv = (C.mv || []).map(m => `${esc(m[0])} ${m[1] > 0 ? "+" : ""}${f1(m[1])}`).join(" · ");
  let big, unit, sub, meter, label;
  if (d.pres) { big = d.gp.ev; unit = "EV"; label = C.ind ? "Three-way model: your electoral votes" : pr ? "If nominated: projected electoral votes for your party" : "Projected: your party’s electoral votes"; sub = `${d.gp.tossups} in toss-up states · ${d.gp.majority} to win · ${f1(d.gp.nat)}% of decided voters nationwide`; meter = cl(d.gp.ev / d.gp.total * 100, 0, 100); }
  else { big = f1(d.sh) + "%"; unit = ""; label = C.ind ? "Three-way decided-voter model estimate" : pr ? "If you win the nomination: polling against the likely opponent" : "Polling estimate"; sub = C.ind ? "Three-way model · not a published poll" : `±${f1(d.moe)} points · two-party vote`; meter = cl(d.sh, 0, 100); }
  const win = C.k === "pres" ? d.gp.ev >= d.gp.majority : C.ind ? d.sh >= 100 * Math.max(...Object.entries(d.p.V).filter(([k]) => k !== (pe ? "I" : me.p)).map(([, x]) => x)) : d.sh >= 50;
  let extra = "";
  if (!C.ind && d.hist.filter(x => Number.isFinite(x[1])).length > 1) { const chartH = lineChart([{ n: "Polling", c: "#e1c17f", d: d.hist }], { min: 30, max: 70, h: 118, labels: d.hist.map(x => qlab(x[0])), title: "Polling trend" }); if (chartH && !/class="(onept|m viz-empty)"/.test(chartH)) extra += chartH; }
  if (C.prim && C.prim[me.p]) extra += `<div class="el-primary-result"><h3 class="el-subhead">${PN(me.p)} primary result</h3>${C.prim[me.p].rounds.map(r => `<div class="el-result-row"><small>${esc(r.n)}</small><span>${r.res.map(x => `${esc((who(x.id) || { nm: "?" }).nm)} ${f1(x.sh)}%`).join(" · ")}${r.drop ? ` <small>(${esc((who(r.drop[0]) || { nm: "" }).nm)} withdraws)</small>` : ""}</span></div>`).join("")}</div>`;
  if (C.k === "pres" && d.gp) extra += `<div class="el-battlegrounds"><h3 class="el-subhead">Battleground states</h3>${d.gp.close.map(x => `<div class="el-bg-row"><span><b>${esc(sn(x[0]))}</b> <small>${f1(C.ind ? x[1] : me.p === "D" ? x[1] : 100 - x[1])}% · ${G.S[x[0]] ? ev(G.S[x[0]]) : 3} EV</small></span><span class="el-bg-act">${campaignAdButton(C,"rec",1,d.opp,x[0],"Ads ")} ${campaignAdButton(C,"att",0,d.opp,x[0],"Attack ")}</span></div>`).join("")}</div>`;
  const whyo = C.ind ? ` See Poll Watch for all candidates and undecided voters. ${esc(why((C.k === "pres" ? shareOf(C, { st: G.home, dl: G.S[G.home].lean, poll: 1 }) : d.p).P, me.p === "D" ? 1 : -1))}` : "";
  const note = C.ind ? "" : (mv ? `Since last quarter: ${mv}.` : "Little has moved since last quarter.");
  const expn = C.k === "pres" && typeof expLine === "function" ? " " + expLine() : "";
  return `<section id="polling" class="el-panel el-poll ${elVClass(v)}" aria-labelledby="el-poll-title">${elPanelOpen(v, "el-poll", "The numbers", C.k === "pres" ? "National race" : "Polling", `${pr ? `<span class="el-live-dot">Polling if nominated</span>` : `<span class="el-live-dot ${win ? "is-up" : "is-down"}">${win ? "Ahead" : "Behind"}</span>`}`)}<div class="el-poll-top"><div><span class="el-kicker">${esc(label)}</span><div class="el-poll-figure"><b>${esc(big)}</b>${unit ? `<span>${esc(unit)}</span>` : ""}</div><small>${esc(sub)}</small></div><div class="el-poll-meter" role="img" aria-label="${esc(label)}: ${esc(big)}"><span style="width:${meter.toFixed(1)}%"></span><i style="left:50%"></i></div></div><p class="el-note el-poll-note">${note}${esc(expn)}${whyo ? " " + whyo : ""} Polls carry a margin of error and cannot see turnout or late deciders.</p>${extra}</section>`;
}
function elOppData(C, c, pst, pr) {
  const s = cs(C, c), w = weak(C, c), known = C.rev > 0 || (typeof HQ === "function" && HQ().pol) || c.P, st = strengths(C, c);
  return { s, w, known, st, style: (typeof STRAT !== "undefined" && STRAT[s.st]) || "campaign", standing: pr && Number.isFinite(pst[c.id]) ? f1(pst[c.id]) + "%" : "" };
}
function elOpponentsH(v, C) {
  if (!C || !elLive(C)) return "";
  const me = G.me, pr = C.ph === "prim", pe = C.ind === me;
  const riv = pr ? (pe ? [cand(C, "D"), cand(C, "R")].filter(Boolean) : (C.hop[me.p] || []).filter(x => x !== me)) : [C.nom.D, C.nom.R, C.ind].filter(x => x && x !== me);
  const pst = pr ? primShares(C, C.hop[me.p], me.p) : {};
  const title = pr && !pe ? "Your rivals for the nomination" : "Your opponents";
  const body = riv.length ? riv.map(c => {
    const d = elOppData(C, c, pst, pr);
    const weakTxt = d.known ? (d.w[1] ? `Weak point: ${esc(d.w[1])}` : "No obvious weakness.") : "Weak point unknown — hold town halls or hire a pollster.";
    return `<button type="button" class="el-opp ${v === "B" ? "el-opp-row" : v === "C" ? "el-opp-matrix" : "el-opp-card"}" onclick="openPro(${c.id})"><span class="el-opp-face">${portrait(c, v === "B" ? 48 : 46)}</span><span class="el-opp-main"><span class="el-opp-name">${pb2(c.p)} ${esc(c.nm)}${C.seat === c ? ` <small>incumbent</small>` : ""}</span><small>${esc([c.job, c.st && c.st !== G.home ? c.st : "", (c.hi || 0) >= 2 ? "statewide figure" : (c.yrs || 0) > 0 ? `${c.yrs} year${c.yrs === 1 ? "" : "s"} in office` : "political newcomer"].filter(Boolean).join(" · "))}</small><small>${esc(d.style)}${d.st.length ? ` · strengths: ${esc(d.st.join(", "))}` : ""} · ${weakTxt}</small></span>${d.standing ? `<span class="el-opp-standing"><b>${esc(d.standing)}</b><small>primary</small></span>` : ""}</button>`;
  }).join("") : `<p class="el-empty">No named opponent yet; the field settles after the primary.</p>`;
  return `<section id="opponents" class="el-panel el-opponents ${elVClass(v)}" aria-labelledby="el-opp-title">${elPanelOpen(v, "el-opp", "The field", title, riv.length ? `${riv.length} named` : "No rivals named")}<div class="el-opp-list">${body}</div></section>`;
}
function elActionBlocks(C) {
  const me = G.me, s = cs(C, me), opp = mainOpp(C), locks = campaignSchedule(C, s);
  const oppName = opp ? (opp.nm.split(" ")[1] || opp.nm) : "your opponent";
  return [
    { id: "fund", group: "Money", title: "Fundraise", copy: "Calls and dinners · 1 slot. "+rushHint(), buttons: `<button type="button" onclick="fund()"${locks.slot}>Raise money</button>`, meta: "1 slot" },
    { id: "rec", group: "Persuasion", title: "Record ads", copy: "Builds favorability; half fades each quarter. Each button shows the expected gain in points, now → on election day.", buttons: [0, 1, 2].map(t => campaignAdButton(C, "rec", t, opp)).join(""), meta: "Fades each quarter" },
    { id: "att", group: "Persuasion", title: "Contrast ads", copy: `Hits ${oppName}’s weak point; backfires if none.`, buttons: [0, 1, 2].map(t => campaignAdButton(C, "att", t, opp)).join(""), meta: "Target the opponent" },
    { id: "field", group: "Field", title: "Field organization", copy: "Immediate ground points; 35% fades each quarter, so late money counts most.", buttons: [0, 1, 2].map(t => fieldOfferButton(C,s,t)).join(""), meta: `${f1(s.gnd)} / 100 ground` },
    { id: "appear", group: "Schedule", title: "Appearances", copy: "A day on trail (1 slot); coverage shown.", buttons: ["u", "s", "r"].map(b => `<button type="button" class="s" onclick="appear('${b}')"${locks.slot}>${b === "u" ? "City" : b === "s" ? "Suburbs" : "Rural"} <span class="el-cov">${Math.round(s.pr[b] * 100)}%</span></button>`).join(""), meta: "Current coverage" },
    { id: "halls", group: "Schedule", title: "Town halls", copy: "1 slot: standing and concerns.", buttons: `<button type="button" class="s" onclick="outreach()"${locks.slot}>Hold town halls</button>`, meta: "Direct voter contact" },
    { id: "debate", group: "Schedule", title: "Debate preparation", copy: `${s.prep}/2 done; 1 slot each. Q3 debate.`, buttons: `<button type="button" class="s" onclick="prepDebate()"${locks.debate}>Prepare</button>`, meta: "Debates: Q3" }
  ];
}
// The campaign message chooser: one button per issue worth running on, with what it would be worth in poll points. Pure rendering; the click calls setMessage().
function elMsgH(C) {
  if (!C || C.dead) return "";
  let o; try { o = msgOpts(C); } catch (x) { return ""; }
  if (!o.length) return "";
  const lab = x => (x.sal >= .8 ? "high" : x.sal >= .5 ? "moderate" : "low") + " salience";
  const tip = x => `${ISSN[x.k]}: ${lab(x)} in this race. ${x.own > .1 ? "Your party owns the issue." : x.own < -.1 ? "The other party owns the issue." : "Neither party owns the issue."} Your record: ${x.n ? x.n + " law" + (x.n > 1 ? "s" : "") : x.e ? "effort only" : "nothing yet"}. Opponent's record: ${x.rec > .2 ? "established" : "none"}. Worth ${x.pts >= 0 ? "+" : ""}${f1(x.pts)} points of vote share${C.msg && !x.on ? "; switching costs 0.4 points of credibility, net " + (x.gain >= 0 ? "+" : "") + f1(x.gain) : ""}.`;
  return `<div class="el-note el-msg" role="group" aria-label="Campaign message" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><b>Run on</b>${o.map(x => `<button type="button" class="s${x.on ? " on" : ""}" aria-pressed="${x.on}" data-t="${esc(tip(x))}" onclick="setMessage('${x.k}')">${esc(x.l)} · ${x.pts >= 0 ? "+" : ""}${f1(x.pts)}</button>`).join("")}${C.msg ? "" : "<small>Choose the issue you want voters to hear about. It is worth more where your party owns it and you have a record.</small>"}</div>`;
}
function elActionsH(v, C) {
  const tr = theme(), blocks = elActionBlocks(C);
  const trKind = tr.kind === "delivered" ? "you delivered it" : tr.kind === "tried" ? "you only tried" : "nothing behind it";
  const intro = `<p class="el-note el-action-note">Ad money fades with time, field work builds lasting standing, and every day on the trail keeps you from your office${C.abs ? ` (${nn(C.abs, "day")} so far)` : ""}. Message: <b>${esc(tr.t)}</b> <small>(${trKind})</small>.</p>${elMsgH(C)}`;
  const meta = `${mny(Math.round(G.cash))} in hand · ${G.cap} slot${G.cap == 1 ? "" : "s"} left`;
  if (v === "C") {
    const groups = ["Money", "Persuasion", "Field", "Schedule"];
    return `<section id="campaign" class="el-panel el-c-ops el-actions el-v-c" aria-labelledby="campaign-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Deployment console</span><h2 id="campaign-title">Campaign operations</h2></div><span class="el-ph-meta">${esc(meta)}</span></header>${intro}<div class="el-ops-groups">${groups.map(g => `<div class="el-ops-group"><h3 class="el-subhead">${g}</h3><div class="el-ops-rows">${blocks.filter(b => b.group === g).map(b => `<div class="el-op-row"><div class="el-op-copy"><b>${esc(b.title)}</b><small>${esc(b.copy)}</small></div><div class="el-op-ctl">${b.buttons}</div><small class="el-op-meta">${esc(b.meta)}</small></div>`).join("")}</div></div>`).join("")}</div></section>`;
  }
  if (v === "B") {
    return `<section id="campaign" class="el-panel el-actions el-v-b" aria-labelledby="campaign-title">${elPanelOpen(v, "campaign", "Campaign desk", "Order of business", esc(meta))}${intro}<div class="el-ledger">${blocks.map(b => `<div class="el-ledger-row"><div class="el-ledger-copy"><b>${esc(b.title)}</b><small>${esc(b.copy)}</small></div><div class="el-ledger-ctl">${b.buttons}</div><small class="el-ledger-meta">${esc(b.meta)}</small></div>`).join("")}</div></section>`;
  }
  return `<section id="campaign" class="el-panel el-actions el-v-a" aria-labelledby="campaign-title">${elPanelOpen(v, "campaign", "Campaign desk", "Campaign actions", esc(meta))}${intro}<div class="el-act-grid">${blocks.map(b => `<div class="el-act-item"><div class="el-act-line"><b>${esc(b.title)}</b><span class="el-act-row">${b.buttons}</span></div><small>${esc(b.copy)}</small></div>`).join("")}</div></section>`;
}
function elBriefFoldH(v, C, pwhy) {
  const brief = typeof campaignBriefH === "function" ? campaignBriefH(C, pwhy) : "";
  if (!brief) return "";
  const q = G.n.q, primary = C.ph === "prim" && C.ind !== G.me, limit = primary ? (C.yr - 2027) * 4 + 1 : (C.yr - 2027) * 4 + 3, left = Math.max(0, limit - q);
  return `<details class="el-fold el-brief-fold"><summary><span class="el-fold-title">Suggested priorities</span><small>Campaign strategy · ${left} quarter${left === 1 ? "" : "s"} to the ${primary ? "primary" : "general election"} · suggestions, not guarantees</small></summary><div class="el-fold-body el-brief">${brief}</div></details>`;
}
function elStaffH(v, C) {
  const payroll = hqPayroll(C), funds = G.cash;
  const rows = Object.keys(HQN).map(r => {
    const q = hqQuote(r, C), on = !!HQ()[r], after = payroll + (on ? 0 : q.salary), can = funds + 1e-9 >= q.hire;
    return `<div class="el-role${on ? " on" : ""}"><div class="el-role-head"><b>${esc(HQN[r][0])}</b>${on ? `<span class="el-tag st-run">On staff</span>` : ""}</div><p>${esc(HQN[r][1])}</p>${hqStaffBio(r)}<dl><div><dt>Hire (one-time)</dt><dd>${elMoney(q.hire)}</dd></div><div><dt>Salary / quarter</dt><dd>${elMoney(q.salary)}</dd></div>${on ? "" : `<div><dt>Funds after hire</dt><dd>${can ? elMoney(funds - q.hire) : "Insufficient"}</dd></div><div><dt>New quarterly payroll</dt><dd>${elMoney(after)}</dd></div>`}</dl><div class="el-role-act"><button type="button" class="s" onclick="hqHire('${r}',${!on})" ${!on && !can ? "disabled" : ""}>${on ? "Let go" : "Hire — " + elMoney(q.hire)}</button>${!on && !can ? `<small class="el-note">Requires ${elMoney(q.hire - funds)} more.</small>` : !on && funds - q.hire < after ? `<small class="el-note el-warn-text">Funds remaining would not cover the next payroll.</small>` : ""}</div></div>`;
  }).join("");
  return `<section id="finances" class="el-panel el-staff ${elVClass(v)}" aria-labelledby="el-staff-title">${elPanelOpen(v, "el-staff", "Headquarters", "Campaign staff", `${elMoney(payroll)} / quarter`, "ok")}<div class="el-staff-sum"><div><span>Funds available</span><b>${elMoney(funds)}</b></div><div><span>Quarterly payroll</span><b>${elMoney(payroll)}</b></div><div><span>Annualized payroll</span><b>${elMoney(payroll * 4)}</b></div></div><p class="el-note">Hiring costs are one-time charges. Salaries are recurring each quarter. ${payroll ? `Current funds cover ${Math.floor(funds / payroll)} full payroll quarter${Math.floor(funds / payroll) == 1 ? "" : "s"} before other expenses.` : "No recurring staff expenses yet."} Unaffordable staff leave.</p>${hqForecastH(C)}<div class="el-roles">${rows}</div></section>`;
}
function elEndorseH(v, C) {
  const s = cs(C, G.me), targets = endTargets();
  const rows = targets.length ? targets.map(t => { const m = who(t.id); return `<div class="el-endorse-row"><div class="studio-endorser">${m?`<button class="lnk studio-endorser-face" aria-label="Open profile of ${esc(t.nm)}" onclick="openPro(${t.id})">${portrait(m,32)}</button>`:""}<span><b>${esc(t.nm)}</b><small>${esc(t.t)} · ${esc(m ? relLbl(m) : "")} · <span class="${m && endYes(m) ? "el-ok-text" : "el-warn-text"}">${m ? esc(endStatus(m)) : "Unknown"}</span></small></span></div>${endAskH(C,t.id)}</div>`; }).join("") : `<p class="el-empty">No one else to ask right now.</p>`;
  return `<section id="coalition" class="el-panel el-endorse ${elVClass(v)}" aria-labelledby="el-endorse-title">${elPanelOpen(v, "el-endorse", "Coalition", "Endorsements", `${f1(s.end)} points banked`, "ok")}<p class="el-note">Friendly leaders and colleagues can add standing. Close allies take no time. A refusal can cool the relationship.</p><div class="el-endorse-list">${rows}</div></section>`;
}
function elRecordH(v) {
  const me = G.me, acc = me.acc || [], pm = promises(), eff = Object.keys(me.eff || {}).filter(k => !acc.some(a => a.iss.includes(k))), first = G.off < 0 && !!me.cit && !me.held;
  const pmRows = pm.map(x => {
    const a = !first && typeof agendaOf === "function" ? agendaOf(x.k) : null;
    const status = x.st == "delivered" || a && a.t == "Delivered" ? "Fulfilled" : first ? "Campaign commitment" : a && a.t == "In progress" ? "In progress" : x.st == "tried" || a && a.t == "Stalled" ? "Not yet enacted" : "Not yet addressed";
    return `<div class="el-promise"><span>${esc((typeof RECORD_ISS !== "undefined" && RECORD_ISS[x.k]) || (typeof CATS !== "undefined" && CATS[x.k]) || x.k)}</span><b class="${status === "Fulfilled" ? "el-ok-text" : ""}">${esc(status)}</b></div>`;
  }).join("");
  return `<section id="record" class="el-panel el-record ${elVClass(v)}" aria-labelledby="el-record-title">${elPanelOpen(v, "el-record", "Your case", "The record you run on", `${Math.round(pwNid())}% recognition`, "ok")}<p class="el-lede">${first ? "You have not held office yet. Your platform describes what you intend to work on if elected." : "Voters judge your commitments alongside your legislative and public-service record."}</p>${acc.length ? acc.slice(-5).reverse().map(a => `<div class="el-record-row"><small>Enacted</small><span>${esc(a.t)}</span><small>${esc(qlab(a.q))}</small></div>`).join("") : `<p class="el-empty">No laws enacted yet.</p>`}${eff.length ? `<p class="el-note">Legislative efforts: bills on ${esc(eff.map(k => (typeof ISSN !== "undefined" && ISSN[k]) || k).join(", "))} that never became law.</p>` : ""}${pm.length ? `<h3 class="el-subhead">Platform promises</h3><div class="el-promises">${pmRows}</div>` : ""}<p class="el-note">Name recognition ${Math.round(pwNid())}%${typeof pwJob === "function" && pwJob() ? ` · job approval ${appr()}%` : ""}</p></section>`;
}
function elMapH(v, C) {
  let map, title, caption;
  if (G.P) {
    title = `${G.P.yr} Electoral College`;
    caption = `Democrats ${G.P.eD}, Republicans ${G.P.eR}${G.P.eI ? `, independent ${G.P.eI}` : ""}.`;
    map = usMap({ small: 1, fill: id => G.P.res[id] != null ? col((G.P.res[id] - 50) * 2, "lean") : "var(--un)", home: G.home, tip: id => G.P.res[id] != null ? `${sn(id)}: Democratic ${f1(G.P.res[id])}%` : sn(id) });
  } else {
    title = "Where the votes are"; caption = "Partisan lean by state. The outline marks your home state.";
    map = usMap({ small: 1, fill: id => col(G.S[id] ? G.S[id].lean : 0, "lean"), home: G.home, tip: id => G.S[id] ? `${sn(id)}: ${G.S[id].lean > 0 ? "D+" : "R+"}${Math.abs(Math.round(G.S[id].lean))}` : sn(id) });
  }
  return `<section class="el-map-panel ${elVClass(v)}" aria-labelledby="el-map-title"><h3 class="el-subhead" id="el-map-title">${esc(title)}</h3>${map}<p class="el-note">${esc(caption)}</p></section>`;
}
// The map sits far down the page. Render its SVG only when the reader opens it, so every ordinary re-render
// skips ~180 nodes and the full state-path markup while keeping the same map one click away.
function elMapFoldH(v) {
  const title = G.P ? `${G.P.yr} Electoral College` : "Where the votes are";
  return `<details class="el-fold el-map-fold" ontoggle="elMapFoldOpen(this,'${v}')"><summary><span class="el-fold-title">Map</span><small>${esc(title)} · load on demand</small></summary><div class="el-fold-body" data-el-map="${v}"></div></details>`;
}
function elMapFoldOpen(el, v) {
  if (!el || !el.open) return;
  const body = el.querySelector(".el-fold-body");
  if (body && !body.getAttribute("data-loaded")) { body.innerHTML = elMapH(v, G.camp); body.setAttribute("data-loaded", "1"); }
}
function elContextH(v, C) {
  const ap = (G.apH || []).slice(-24), ladder = typeof chamberLadder === "function" ? chamberLadder() : "";
  const log = C && C.log && C.log.length ? `<div class="el-log"><h3 class="el-subhead">Campaign log</h3>${C.log.slice(0, 8).map(l => `<div class="el-log-row"><small>${esc(qlab(l.q))}</small><span>${esc(l.t)}</span></div>`).join("")}</div>` : "";
  const events = (G.E || []).map(e => `<div class="el-event"><h3 class="el-subhead">${esc(e[0])}</h3><p class="el-note">${esc(e[1])}</p></div>`).join("");
  const appr = ap.length > 1 ? `<div class="el-approval"><h3 class="el-subhead">${ic("chart", 14)} Your approval <small>${typeof hp === "function" ? hp("appr") : ""}</small></h3>${lineChart([{ n: "Approval", c: "#d9bb81", d: ap }], { min: 0, max: 100, area: 1, labels: ap.map((_, i) => qlab(G.n.q - ap.length + 1 + i)), title: "Approval over time" })}</div>` : "";
  return `<section id="context" class="el-panel el-context ${elVClass(v)}" aria-labelledby="el-context-title">${elPanelOpen(v, "el-context", "Standing context", "The wider race", "", "")}${ladder ? `<div class="el-ladder">${ladder}</div>` : ""}${elMapFoldH(v)}${appr}${events}${log}</section>`;
}
function elContextNoCampH(v) {
  const ladder = typeof chamberLadder === "function" ? chamberLadder() : "";
  const ap = (G.apH || []).slice(-24);
  return `<section id="context" class="el-panel el-context ${elVClass(v)}" aria-labelledby="el-context-title">${elPanelOpen(v, "el-context", "Standing context", "The wider race", "", "")}${ladder ? `<div class="el-ladder">${ladder}</div>` : ""}${elMapFoldH(v)}${ap.length > 1 ? `<div class="el-approval"><h3 class="el-subhead">Your approval</h3>${lineChart([{ n: "Approval", c: "#d9bb81", d: ap }], { min: 0, max: 100, area: 1, labels: ap.map((_, i) => qlab(G.n.q - ap.length + 1 + i)), title: "Approval over time" })}</div>` : ""}${(G.E || []).map(e => `<div class="el-event"><h3 class="el-subhead">${esc(e[0])}</h3><p class="el-note">${esc(e[1])}</p></div>`).join("")}</section>`;
}
function elOfficialTop() { const h = typeof officialH === "function" ? officialH() : ""; return h ? `<div class="el-official">${h}</div>` : ""; }
function elFinanceC(C) {
  const live = elLive(C), payroll = C && !C.dead ? hqPayroll(C) : 0, funds = G.cash, runway = payroll > 0 ? Math.floor(funds / payroll) : null;
  return `<section class="el-panel el-c-finance el-v-c" aria-labelledby="el-finance-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Resource picture</span><h2 id="el-finance-title">Finances</h2></div></header><dl class="el-c-fin"><div><dt>Cash on hand</dt><dd>${elMoney(funds)}</dd></div><div><dt>Quarterly payroll</dt><dd>${live || payroll ? elMoney(payroll) : "—"}</dd></div><div><dt>Payroll runway</dt><dd>${runway == null ? "No staff cost" : runway + " quarter" + (runway === 1 ? "" : "s")}</dd></div><div><dt>Schedule slots</dt><dd>${G.cap} / ${slotMax()}</dd></div></dl><p class="el-note">${live ? "Staff and advertising draw on campaign funds. A paid ad buy costs from " + `${mny(adAmt(C, 0, "nat"))}.` : payroll ? "Retained staff are still paid. Release them below to reduce costs." : "Fundraising builds the campaign account before filing."}</p></section>`;
}
// ---------------------------------------------------------------------------------------------------- three compositions
function elDesignA() {
  const C = G.camp, me = G.me, nx = NEXTY(), live = elLive(C), poll = elPollData(C), openEdit = CD.open;
  const filingInMain = !live || openEdit, pwhy = live && C.ph === "prim" && C.ind !== me ? whyPrimary(C, me.p) : null;
  return `<div class="elw el-a el-v-a">
   ${elHeadA(C, poll)}
   ${elNavH("A", live)}
   <div class="el-a-grid">
    <main class="el-a-main">
     ${elOfficialTop()}
     ${filingInMain ? elFilingH("A", nx) : ""}
     ${live ? elPollH("A", C, poll) : ""}
     ${live ? elActionsH("A", C) : ""}
     ${live ? elPrimaryBlock(C) : ""}
     ${live ? elBriefFoldH("A", C, pwhy) : ""}
     ${live ? elEndorseH("A", C) : ""}
     ${live ? elStaffH("A", C) : hqRetainedH(C)}
    </main>
    <aside class="el-a-aside" aria-label="Race brief">
     ${live ? elOpponentsH("A", C) : ""}
     ${live && !openEdit ? elFilingH("A", nx) : ""}
     ${elRecordH("A")}
     ${live ? elContextH("A", C) : elContextNoCampH("A")}
    </aside>
   </div>
  </div>`;
}
function elDesignB() {
  const C = G.camp, me = G.me, nx = NEXTY(), live = elLive(C), poll = elPollData(C), openEdit = CD.open;
  const filingInMain = !live || openEdit, pwhy = live && C.ph === "prim" && C.ind !== me ? whyPrimary(C, me.p) : null;
  return `<div class="elw el-b el-v-b">
   <div class="el-b-board">
    ${elHeadB(C, poll)}
    ${elNavH("B", live)}
    <div class="el-b-body">
     <main class="el-b-reading">
      ${elOfficialTop()}
      ${filingInMain ? elFilingH("B", nx) : ""}
      ${live ? `<div class="el-b-spread">${elPollH("B", C, poll)}${elOpponentsH("B", C)}</div>` : ""}
      ${live ? elPrimaryBlock(C) : ""}
      ${live ? elActionsH("B", C) : ""}
      ${live ? elBriefFoldH("B", C, pwhy) : ""}
      ${live ? elEndorseH("B", C) : ""}
      ${live ? elStaffH("B", C) : hqRetainedH(C)}
     </main>
     <aside class="el-b-rail" aria-label="Ballot and record">
      ${live && !openEdit ? elFilingH("B", nx) : ""}
      ${elRecordH("B")}
      ${live ? elContextH("B", C) : elContextNoCampH("B")}
     </aside>
    </div>
   </div>
  </div>`;
}
function elDesignC() {
  const C = G.camp, me = G.me, nx = NEXTY(), live = elLive(C), poll = elPollData(C), openEdit = CD.open;
  const filingInMain = !live || openEdit, pwhy = live && C.ph === "prim" && C.ind !== me ? whyPrimary(C, me.p) : null;
  return `<div class="elw el-c el-v-c">
   ${elHeadC(C, poll)}
   ${elNavH("C", live)}
   <div class="el-c-grid">
    <main class="el-c-main">
     ${elOfficialTop()}
     ${filingInMain ? elFilingH("C", nx) : ""}
     ${live ? `<div class="el-c-duo">${elPollH("C", C, poll)}${elOpponentsH("C", C)}</div>` : ""}
     ${live ? elActionsH("C", C) : ""}
     ${live ? elPrimaryBlock(C) : ""}
     ${live ? elBriefFoldH("C", C, pwhy) : ""}
     ${live ? elContextH("C", C) : elContextNoCampH("C")}
    </main>
    <aside class="el-c-rail" aria-label="Operations rail">
     ${live && !openEdit ? elFilingH("C", nx) : ""}
     ${elFinanceC(C)}
     ${live ? elEndorseH("C", C) : ""}
     ${live ? elStaffH("C", C) : hqRetainedH(C)}
     ${elRecordH("C")}
    </aside>
   </div>
  </div>`;
}

// ---- Centerpiece visuals (pure rendering from real state: no G changes, no rnd(), no new people) ----
function cpHeld() { return G.off == 1 ? "gov" : G.off == 2 ? "pres" : pch() ? ({ SS: "ss", USH: "ush", USS: "uss" }[pch()] || "seat") : null; }
// ---- Shared face and place pieces (round 12). One face per person everywhere: portrait() is derived from the person's id and look,
// never from the tab. cpFace rings it with a tone; cpMapH draws the real map with the home state and the states in play marked.
// The person a line of text names, if it names anyone (earliest full name in the text); never a guess from context.
// Build a per-render index only when a headline is actually queried. Iterate
// candidate names in original roster order so ties still identify the same person.
function cpNameMatcher() {
  let buckets;
  return text => {
    const t=String(text||"");if(!t)return null;
    if(!buckets){
      buckets=new Map();
      const add=m=>{if(!m||typeof m.nm!=="string"||m.nm.length<=5)return;
        const k=m.nm[0];let list=buckets.get(k);if(!list)buckets.set(k,list=[]);
        list.push(m);
      };
      for(const c of CHALL)for(const m of members(c))add(m);
      const pl=G.pool||{};for(const id in pl)add(pl[id]);
      add(G.gov);add(G.prs);
    }
    for(let i=0;i<t.length;i++){
      const list=buckets.get(t[i]);if(!list)continue;
      for(const m of list)if(t.startsWith(m.nm,i))return m;
    }
    return null;
  };
}
function cpNamed(text){return cpNameMatcher()(text)}
// For a story or a news line: the person its title names, else (stories only) the person it is about, so the card always shows the name beside the face.
function cpTitleFace(title, fallback, named=cpNamed) { const n = named(title); return n ? { m: n, named: true } : fallback ? { m: fallback, named: false } : null; }
function cpFace(m, sz, tone, label) {
  if (!m) return `<i class="cpf cpf-vac" style="width:${sz}px;height:${sz}px" title="No one yet">?</i>`;
  const t = label || m.nm || "";
  return `<span class="cpf${tone ? " cpf-" + tone : ""}" style="width:${sz}px;height:${sz}px" title="${esc(t)}" data-pid="${esc(String(m.id))}">${portrait(m, sz)}</span>`;
}
function cpMapH(play, opt) {
  opt = opt || {}; const all = play === "all", set = new Set(Array.isArray(play) ? play : []);
  const fill = id => id === G.home ? "#c49a3a" : (all || set.has(id)) ? "#3f8f8a" : "#223140";
  const cap = opt.cap ? `<figcaption>${esc(opt.cap)}</figcaption>` : "";
  let svg = usMap({ fill, home: G.home, small: true, labels: false, tip: id => sn(id) });
  if (opt.zoom && typeof MAPD != "undefined" && MAPD[G.home]) {
    // frame the home state with its neighbours: the bounding box of its outline, padded, at the figure's aspect ratio
    const n = (MAPD[G.home].d.match(/-?\d+\.?\d*/g) || []).map(Number), xs = n.filter((_, i) => i % 2 == 0), ys = n.filter((_, i) => i % 2 == 1);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const w = Math.max(190, (x1 - x0) * 1.9, (y1 - y0) * 1.9 * 1.7), h = w / 1.7;
    svg = svg.replace('viewBox="0 0 975 610"', `viewBox="${(cx - w / 2).toFixed(0)} ${(cy - h / 2).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}"`);
  }
  return `<figure class="cp-map" aria-label="${esc(opt.label || "Map of the United States")}">${svg}${cap}</figure>`;
}

// A map coloured by a real per-state number (teal low, amber middle, red high); the home state is outlined by usMap. Pure reading of G.S.
function cpValMapH(val0, fmt, label, cap) {
  const val = k => G.S[k] ? val0(k) : NaN;
  const ids = Object.keys(G.S).filter(k => G.S[k] && Number.isFinite(val(k))); if (ids.length < 10) return "";
  const v = ids.map(val), lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1, mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t)), A = [63, 143, 138], B = [216, 195, 122], C = [200, 88, 77];
  const col = id => { const t = (val(id) - lo) / sp, c = t < .5 ? mix(A, B, t * 2) : mix(B, C, (t - .5) * 2); return `rgb(${c})`; };
  const svg = usMap({ fill: id => Number.isFinite(val(id)) ? col(id) : "#223140", home: G.home, small: true, labels: false, tip: id => sn(id) + (Number.isFinite(val(id)) ? ": " + fmt(val(id)) : "") });
  const rank = ids.filter(i => val(i) > val(G.home)).length + 1;
  return `<figure class="cp-map cp-valmap" aria-label="${esc(label)}">${svg}<figcaption><span class="cpv-key"><b>${esc(fmt(lo))}</b><i></i><b>${esc(fmt(hi))}</b></span>${esc(cap)} ${esc(sn(G.home))} is ${rank}${rank % 10 == 1 && rank != 11 ? "st" : rank % 10 == 2 && rank != 12 ? "nd" : rank % 10 == 3 && rank != 13 ? "rd" : "th"} highest of ${ids.length}.</figcaption></figure>`;
}
// Who carried a law: the player for their own bills, the recorded sponsor for state bills others carried; nobody is named where the game did not keep it.
function lawSponsorOf(l) {
  if (!l || l.ord) return null;
  const n = (G.nlaws || []).find(x => x.lawRef === l.id && x.state === G.home); if (n && n.sp) { const m = n.sp.id ? who(n.sp.id) : null; return m ? { m, you: false } : { m: null, nm: n.sp.nm, you: false }; }
  const a = (G.snap || []).find(x => x.lawRef === l.id && x.state === G.home); if (a) return { m: G.me, you: true };
  return null;
}
function lawSponsorH(l, sz) {
  const o = lawSponsorOf(l); if (!o || typeof cpFace != "function") return "";
  const nm = o.you ? "You" : o.m ? o.m.nm : o.nm; if (!nm) return "";
  return `<span class="law-sponsor">${o.m ? cpFace(o.m, sz || 26, o.you ? "g" : "", nm) : ""}<small>${o.you ? "Your bill" : "Sponsored by " + esc(nm)}</small></span>`;
}
// The roadmap describes a calendar, not a second candidacy simulator.
// Reuse the player's office and the game's calendar predicates. In particular
// raceSeat("uss") excludes the player and therefore cannot date a re-election.
function cpRoadSchedule(k, ys, held) {
  const home = G.home, chamber = pch(), executive = G.off === 1 || G.off === 2;
  if (k === "seat") {
    if (executive || (chamber && chamber !== "SH")) return [];
    if (chamber === "SH") return ys.map(y => seatUpC(home, "SH", y, G.me));
    // recruitSeat ranks on-cycle vacancies before all other districts.
    // Existence is enough here. Do not sort the whole chamber for each year.
    return ys.map(y => chUpC(home,"SH",y) && G.leg.some(m => !m.P && seatUpC(home, "SH", y, m)));
  }
  if (k === "ss") {
    if (executive || !G.sen.length || (chamber && !["SH", "SS"].includes(chamber))) return [];
    // A held Senate seat stays on its own class. A challenger follows the
    // district actually on the ballot for each year, never a cached first year.
    if (held === "ss") return ys.map(y => seatUpC(home,"SS",y,G.me));
    return ys.map(y => G.sen.some(m => !m.P && seatUpC(home,"SS",y,m)));
  }
  if (k === "ush") return executive || chamber === "USS" ? [] : ys.map(y => y % 2 === 0);
  if (k === "uss") {
    if (G.off === 2) return [];
    const classes = new Set(G.USS.filter(m => m.st === home && !!m.P === (held === "uss")).map(m => m.cls));
    return ys.map(y => y % 2 === 0 && classes.has(clsOf(y)));
  }
  return ys.map(y => k === "gov" ? govUpC(home,y) : y % 4 === 0);
}
// The calendar uses only a home-state or national map. Retain one static
// figure, never the live eligibility, year or district information.
let cpRoadFigure;
function cpRoadMap(first) {
  const national = first?.r.k === "pres";
  const cap = national ? "A presidential race is national" : sn(G.home) + (first ? " is where you would run" : "");
  if (cpRoadFigure?.home !== G.home || cpRoadFigure.cap !== cap) {
    const html = cpMapH(national ? "all" : [], {zoom: !national, label: "Where your next race is held", cap});
    cpRoadFigure = {home:G.home,cap,html};
  }
  return cpRoadFigure.html;
}
function cpElectionPlan() {
  const y0 = NEXTY(), ys = Array.from({ length: 10 }, (_, i) => y0 + i), held = cpHeld(), rows = [];
  for (const k of ["seat", "ss", "ush", "uss", "gov", "pres"]) {
    const ups = cpRoadSchedule(k,ys,held);
    if (!ups.some(Boolean)) continue;
    const o = officeFor(k), lg = legal(k);
    if (!o) continue;
    const fixable = !lg.ok && !lg.perm && /^you need /.test(lg.bar || "");
    // A sitting governor may be unable to succeed themselves without a
    // lifetime ban. The next ballot is barred. Future runs depend on leaving
    // office, so the calendar cannot promise one as today's next chance.
    const succession = k === "gov" && k === held && !lg.ok && !lg.perm && !fixable && (G.me.tm || 1) >= govCap(G.home);
    const st = succession ? "wait" : k === held ? "held" : lg.ok ? "open" : lg.perm ? "barred" : fixable ? "fix" : "wait";
    const own = k == "seat" && G.off == 0 && pch() == "SH" ? "SH" : k == "ss" && G.off == 3 ? "SS" : "", tl = st == "held" && own ? tlimOf(G.home, own) : 0;
    // years in office at each election (the same rule eligP uses): past the limit, the seat can no longer be run for
    const capped = ys.map(y => !!tl && !!chamberLimit(k,y));
    const lim = st == "held" && (lg.perm || capped[ups.indexOf(true)]);
    const key = k === held && ["ss","ush","uss"].includes(k) ? "seat" : k;
    const campaign = G.camp?.yr === y0 && G.camp.k === key ? G.camp : null;
    const active = campaign && inRace(campaign);
    const closed = !ups[0] || active ? "" : campaign?.out === "primary" ? "Lost primary" :
      campaign?.out || campaign?.dead ? "Campaign over" : !filingOpen() ? "Filing closed" : "";
    rows.push({ k, t: o.t, ups, st, lim, closed, active, capped, tl, succession, why: succession ? "You hold this office and cannot run for an immediate new term" : st == "held" ? (lim ? (tl ? `${esc(sn(G.home))} limits members to ${nn(tl,"year")}. You cannot serve another term.` : "You hold this office and cannot serve another term") : tl && capped.some(Boolean) ? `You hold this office; ${sn(G.home)} limits members to ${nn(tl,"year")}` : "You hold this office") : st == "open" ? "Open to you" : st == "barred" ? "Barred by law" : st == "fix" ? esc("Open once you have it: " + lg.bar.split(" (")[0]) : lg.bar ? esc("Cannot run yet: " + lg.bar.split(" (")[0]) : "Cannot run yet", full: lg.bar ? esc((st == "fix" ? (lg.sig ? "Petition required: " : "Open once you have it: ") : "Cannot run yet: ") + lg.bar) : "" });
  }
  const first = rows.filter(r => r.st == "open" || r.st == "fix" || (r.st == "held" && !r.lim)).map(r => ({ r, y: ys[r.ups.findIndex((u, i) => u && (i > 0 || !r.closed) && !(r.capped && r.capped[i]))] })).filter(x => x.y).sort((a, b) => a.y - b.y || ({ held: 0, open: 1, fix: 2 }[a.r.st] - { held: 0, open: 1, fix: 2 }[b.r.st]))[0];
  return {ys,held,rows,first};
}
function cpWait(year) {
  const q = (year - 2027) * 4 + 3 - G.n.q;
  return q <= 0 ? "This quarter" : q === 1 ? "Next quarter" : q + " quarters away";
}
function cpRoadH(briefs=false) {
  const {ys,rows,first,held} = cpElectionPlan();
  if (!rows.length) return "";
  const head = first ? `Your next chance: ${first.r.t}, ${first.y}` : "No race is open to you in the next ten years";
  const th = ys.map((y, i) => `<th scope="col" class="${i == 0 ? "now" : ""}">${y}</th>`).join("");
  const body = rows.map(r => {
    const cells = r.ups.map((up,i) => {
      const immediate = r.succession && i === r.ups.indexOf(true);
      const capped = immediate || r.capped[i] || r.lim;
      const closed = i === 0 && !capped && r.closed;
      const label = closed || (i === 0 && !capped && r.active ? "In the race" : "") || (immediate ? r.full : r.succession ? "Recheck eligibility after leaving office" :
        capped ? "term limit reached" : r.full || r.why);
      const mark = up ? `<i class="cp-dot cp-${closed ? "wait" : capped ? "barred" : r.st}" title="${esc(r.t)}, ${ys[i]}: ${label}"></i><span class="cp-sr">${label}</span>` : "";
      return `<td class="${i === 0 ? "now" : ""}">${mark}</td>`;
    }).join("");
    const note = r.closed && !r.lim && !r.succession ? ys[0]+" · "+r.closed : r.st === "fix" ? r.why.replace("Open once you have it: you need ", "Requires ") : r.why;
    // Only link to an actual current ballot. cdSel opens a brief without filing.
    const key = r.k === held && ["ss","ush","uss"].includes(held) ? "seat" : r.k;
    const review = briefs && r.ups[0] ? `<button class="road-brief" type="button" aria-label="Review ${esc(r.t)} for ${ys[0]}" onclick="cdSel('${key}')">Brief →</button>` : "";
    return `<tr class="cpr-${r.st}"><th scope="row">${esc(r.t)}<small>${note}</small>${review}</th>${cells}</tr>`;
  }).join("");
  return `<section class="cp cp-road" aria-labelledby="cp-road-t"><header class="cp-road-h"><div><span class="cp-kick">The road ahead</span><h2 id="cp-road-t">${esc(head)}</h2>${first ? `<div class="road-time"><b>${elDay(first.y)}</b> · ${cpWait(first.y)} · ${first.y===ys[0]&&first.r.active ? "In the race" : first.r.st==="fix" ? first.r.why.replace("Open once you have it: you need ", "Requires ") : first.r.st==="held" ? "Your seat" : first.y>ys[0] ? "Eligible under current rules" : "Eligible today"}</div>` : ""}</div>${cpRoadMap(first)}</header><div class="cp-scroll" tabindex="0" role="region" aria-label="Ten-year election calendar"><table><caption class="cp-sr">Election years for each office over the next ten years. A dot is a general election.</caption><thead><tr><td></td>${th}</tr></thead><tbody>${body}</tbody></table></div><footer class="cp-leg"><span><i class="cp-dot cp-held"></i>You hold it</span><span><i class="cp-dot cp-open"></i>Open to you</span><span><i class="cp-dot cp-fix"></i>Open once you pay or collect signatures</span><span><i class="cp-dot cp-wait"></i>Cannot run yet</span><span><i class="cp-dot cp-barred"></i>Barred by law</span><small>Eligibility is shown as of today.</small></footer></section>`;
}
function cpCareerH() {
  const ms = G.ms || [], held = cpHeld(), me = G.me, yr = x => (String(x.q).match(/\d{4}/) || [""])[0];
  // terms are grouped by office: "Governor since 2030, re-elected twice"; nominations are folded into the wins they led to
  const groups = [];
  for (const m of ms) { const w = /^Won the (.+) race$/.exec(m.t); if (!w) continue; const g = groups.find(x => x.o == w[1]); if (g) { g.n++; g.last = yr(m); } else groups.push({ o: w[1], y: yr(m), n: 1, last: yr(m) }); }
  const other = ms.filter(m => !/^Won the .+ (race|nomination)/.test(m.t) && !/nomination for/.test(m.t)).slice(-2);
  const nodes = groups.map((g, i) => `<li class="cp-past"><i class="cp-dot cp-held"></i><time>${i == 0 ? "Began " : ""}${g.y}</time><span><b>${esc(g.o.replace(/^legislative seat$/, "Legislature"))}</b>${g.n > 1 ? `, re-elected ${g.n - 1 == 1 ? "once" : g.n - 1 == 2 ? "twice" : (g.n - 1) + " times"}` : ""}</span></li>`);
  for (const m of other) nodes.push(`<li class="cp-past"><i class="cp-dot cp-held"></i><time>${esc(m.q)}</time><span>${esc(m.t)}</span></li>`);
  nodes.push(`<li class="cp-now"><span class="cp-face">${portrait(me, 44)}</span><time>Now</time><span><b>${esc(typeof OFFN === "function" ? OFFN() : "Your office")}</b></span></li>`);
  const {ys, rows, first} = cpElectionPlan();
  const incumbent = rows.find(r=>r.k===held);
  const year = incumbent ? ys[incumbent.ups.indexOf(true)] : first?.y;
  const blocked = incumbent && (incumbent.lim || incumbent.succession);
  let nx = "";
  if (year) {
    const detail = incumbent ? (blocked ? "Term limit · cannot run again this cycle" : incumbent.t + (incumbent.closed ? " · "+incumbent.closed : "")) : first.r.t;
    nx = `<li class="cp-next"><i class="cp-dot cp-${blocked?"barred":incumbent?.closed?"wait":"open"}"></i><time>Election Day · Q4 ${year}</time><span>${esc(detail)}</span></li>`;
  }
  const link = `<button type="button" class="cp-calendar-link" onclick="tab='Elections';render()"><b>${year ? cpWait(year) : "Election calendar"}</b><span>View races →</span></button>`;
  return `<section class="cp cp-career" aria-label="Your career"><ol class="cp-tl">${nodes.join("")}${nx}</ol>${link}</section>`;
}

// ---- Energy: capacity by source with what is coming, the reserve margin against the planners' band, and the pipeline on a clock.
function cpEnergyH() {
  if (typeof ENSUB != "undefined" && ENSUB !== "st") return "";
  const st = G.S[G.home], E = st && st.en; if (!E || !E.c) return "";
  const pj = (E.pj || []).filter(j => j.st == "permit" || j.st == "build");
  const have = ENS.map(k => [k, E.c[k] || 0]).filter(x => x[1] > .005), add = {}; pj.forEach(j => { add[j.src] = (add[j.src] || 0) + j.gw; });
  const tot = have.reduce((a, x) => a + x[1], 0) + Object.values(add).reduce((a, b) => a + b, 0) || 1;
  const seg = have.map(([k, v]) => `<i style="flex:${v};background:${ENC[k]}" data-t="${esc(ENN[k] + ": " + f1(v) + " GW")}"></i>`).join("") + Object.entries(add).map(([k, v]) => `<i class="cpe-new" style="flex:${v};--c:${ENC[k]}" data-t="${esc("Coming: " + ENN[k] + " " + f1(v) + " GW")}"></i>`).join("");
  const leg = have.map(([k, v]) => `<span><i style="background:${ENC[k]}"></i>${esc(ENN[k])} ${f1(v)} GW</span>`).join("") + (pj.length ? `<span><i class="cpe-new" style="--c:#aaa"></i>hatched = coming</span>` : "");
  const rm = Math.round(E.rm * 100), pos = Math.max(0, Math.min(100, E.rm / .3 * 100)), tone = E.rm < .08 ? "bad" : E.rm < .15 ? "thin" : "ok";
  const gauge = `<div class="cpe-gauge" role="img" aria-label="Spare capacity ${rm} percent of the summer peak; planners want 15 to 20 percent"><div class="cpe-band" style="left:50%;width:16.7%"></div><div class="cpe-mark cpe-${tone}" style="left:${pos}%"><b>${rm}%</b></div></div><div class="cpe-ticks"><span>0</span><span>15–20% wanted</span><span>30%</span></div>`;
  const mx = Math.max(4, ...pj.map(j => (j.st == "permit" ? j.tp + (j.tb || 0) : j.tb) / 4));
  const rows = pj.slice(0, 6).map(j => { const q = (j.st == "permit" ? j.tp + (j.tb || 0) : j.tb), y = Math.max(.5, Math.round(q / 4 * 10) / 10), pp = j.st == "permit" ? Math.round(j.tp / Math.max(1, q) * 100) : 0;
    return `<li><span class="cpe-nm"><i style="background:${ENC[j.src]}"></i>${esc(j.nm)}</span><span class="cpe-track"><b style="width:${Math.round(y / mx * 100)}%"><u style="width:${pp}%"></u></b></span><span class="cpe-y">${y} yr${y == 1 ? "" : "s"}</span><small>${f1(j.gw)} GW · ${j.st == "permit" ? (j.lit > 0 ? "in court" : "permitting") : "building"}</small></li>`; }).join("");
  return `<section class="cp cp-energy" aria-label="The grid at a glance"><div><h3>Capacity by source · ${f1(tot)} GW with what is coming</h3><div class="cpe-cap" role="img" aria-label="${esc(have.map(([k, v]) => ENN[k] + " " + f1(v) + " GW").join(", "))}">${seg}</div><div class="cpe-leg">${leg}</div></div>
  <div><h3>Spare capacity at the summer peak</h3>${gauge}</div>
  ${cpValMapH(k => G.S[k].en && G.S[k].en.p, v => f1(v) + "¢", "Retail electricity price by state", "Retail electricity price per kWh.")}
  <div class="cpe-pipe"><h3>${pj.length ? "When new plants come online" : "No plant is being permitted or built"}</h3>${pj.length ? `<ul>${rows}</ul><p class="cpe-note">Gold is time in permitting; blue is construction.</p>` : ""}</div></section>`;
}
// ---- Drafting: the verdict on an analysed bill before you file it: what it costs, who wins and loses, who would vote for it.
function cpDraftH() {
  if (typeof DR == "undefined" || !DR || !DR.P || !DR.P.length || !dfFresh() || !DR.A || !DR.B) return "";
  const A = DR.A, B = DR.B, h = G.S[G.home], fed = DR.fed;
  const net = provFin(DR.P, h, fed).reduce((a, x) => a + x.v, 0);
  const grp = (A.ec && B.ec) ? B.ec.hh.map((z, c) => [QN5[c], (z.disp / Math.max(1, A.ec.hh[c].disp) - 1) * 100]) : [];
  const mx = Math.max(.5, ...grp.map(x => Math.abs(x[1])));
  const bars = grp.map(([n, v]) => { const w = Math.round(Math.abs(v) / mx * 50), up = v >= 0;
    return `<li><span>${esc(n)}</span><span class="cpd-axis"><b class="${up ? "up" : "dn"}" style="${up ? "left:50%" : "right:50%"};width:${w}%"></b></span><span class="${up ? "up" : "dn"}">${sg(+v.toFixed(1))}%</span></li>`; }).join("");
  const V = [["Unemployment", "u", "pts", 1, -1], ["Average pay", "w", "k", 1, 1], ["Poverty", "pov", "pts", 1, -1]].map(([l, k, u, d, g]) => { const v = B[k] - A[k], ok = Math.abs(v) < .05 ? "n" : (v * g > 0 ? "g" : "b");
    return `<div class="cpd-v cpd-${ok}"><small>${l}</small><b>${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(d)}${u == "k" ? "k" : ""}</b><small>${u == "pts" ? "points" : "a year"} in two years</small></div>`; }).join("");
  const o = introOpts().length > 0, ch = DR.ch, mem = o && ch;
  let vote = "";
  if (mem) { const VER = {}; VER[ch] = DR.P; const b = { id: DR.bid, p: DR.P, sp: { id: 0, p: G.me.p }, i: bi(DR.P), def: fed ? 0 : stat(h, DR.P) / rev(h), ver: VER }, w = whip(b, ch), pc = Math.round(w.yy / Math.max(1, w.tot) * 100);
    vote = `<div class="cpd-vote"><small>If it came to a vote today</small><div class="cpd-bar" role="img" aria-label="${w.yy} of ${w.tot} would vote Yea"><i style="width:${pc}%"></i><u></u></div><b>${w.yy} of ${w.tot} would vote Yea</b><small>${w.yy * 2 > w.tot ? "A majority, on today’s members." : "Short of a majority, on today’s members."} A practice count, not a promise.</small></div>`; }
  return `<section class="cp cp-draft" aria-label="What this bill would do"><div class="cpd-cost ${net > 0 ? "dn" : "up"}"><small>${fed ? "Federal" : "State"} budget, each year</small><b>${net > 0 ? "Costs " : net < 0 ? "Raises " : "Neutral "}${net ? usdM(Math.abs(net)) : ""}</b>${B.cutT > A.cutT + .005 ? `<small class="dn">Unfunded: forces ${f1((B.cutT - A.cutT) * 100)}% program cuts</small>` : `<small>${DR.fund && DR.fund.reserve ? "Paid from the reserve" : "Funded as written"}</small>`}</div>
  <div class="cpd-win"><small>Who gains and who pays (disposable income, two years on)</small>${bars ? `<ul>${bars}</ul>` : `<p class="m">No household breakdown for this bill.</p>`}</div>
  <div class="cpd-side"><div class="cpd-vitals">${V}</div>${vote}</div></section>`;
}
function cpSpark(vals, w, h) {
  const v = vals.filter(Number.isFinite); if (v.length < 2) return "";
  const lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
  const pts = v.map((x, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(h - 2 - (x - lo) / sp * (h - 4)).toFixed(1)}`).join(" ");
  const last = pts.split(" ").pop().split(",");
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="3" fill="currentColor"/></svg>`;
}
// Economy: four vital signs from the model's own quarterly history, each with its direction since last quarter.
function cpEconH() {
  const H = (G.n.hist || []).slice(-12); if (H.length < 2) return "";
  const T = [["Real growth", 2, 1, "A quarter earlier"], ["Inflation", 3, 0, ""], ["Unemployment", 4, -1, ""], ["Federal policy rate", 5, 0, ""]];
  const tiles = T.map(([l, i, good]) => {
    const v = H.map(r => r[i]), now = v[v.length - 1], d = now - v[v.length - 2];
    const dir = Math.abs(d) < 0.05 ? "flat" : d > 0 ? "up" : "down", tone = !good || dir == "flat" ? "n" : (d * good > 0 ? "g" : "b");
    return `<div class="cp-tile cp-t-${tone}" role="listitem"><span class="cp-tl-l">${l}</span><b>${f1(now)}%</b><span class="cp-tl-d">${dir == "flat" ? "Unchanged" : (dir == "up" ? "Up " : "Down ") + f1(Math.abs(d)) + " points"} since last quarter</span>${cpSpark(v, 150, 36)}</div>`;
  }).join("");
  return `<section class="cp cp-econ" aria-labelledby="cp-econ-t"><header><span class="cp-kick">Vital signs</span><h2 id="cp-econ-t">Where the economy stands</h2></header><div class="cp-tiles" role="list">${tiles}</div>${cpValMapH(k => G.S[k].u, v => f1(v) + "%", "Unemployment by state", "Unemployment rate by state.")}<small class="cp-foot">Latest ${H.length} quarters. Amber marks a change people would not want.</small></section>`;
}
// Executive: every department on one board: its head, and how well it is performing.
function cpExecH() {
  if (!G.ex) return ""; const l = exLv() || "S", L = ags(l) || []; if (!L.length) return "";
  const avg = Math.round(L.reduce((s, a) => s + (a.perf || 0), 0) / L.length);
  const cells = L.map(a => {
    const h = headOf(a), p = Math.round(a.perf || 0), tone = p < 40 ? "b" : p < 60 ? "w" : "g", nm = agNm(l, a.id).replace("State Department of ", "").replace("Department of ", "");
    return `<div class="cp-ag" role="listitem"><span class="cp-ag-f">${h ? cpFace(h, 40, tone) : `<i class="cp-vac" title="No confirmed head">?</i>`}</span><span class="cp-ag-t"><b>${esc(nm)}</b><small>${h ? esc(h.nm) : "Acting head only"}</small></span><span class="cp-ag-bar cp-t-${tone}" role="img" aria-label="Performance ${p} of 100"><i style="width:${p}%"></i></span><span class="cp-ag-n">${p}</span></div>`;
  }).join("");
  return `<section class="cp cp-exec" aria-labelledby="cp-exec-t"><header class="cp-road-h"><div><span class="cp-kick">The administration</span><h2 id="cp-exec-t">How the departments are performing: ${avg} of 100 on average</h2></div>${l === "S" ? cpMapH([], { zoom: true, label: "The state you govern", cap: sn(G.home) }) : cpMapH("all", { label: "The nation you govern", cap: "The whole Union" })}</header><div class="cp-ags" role="list">${cells}</div></section>`;
}
// Courts: the bench's balance and where the docket stands, for the level the Courts tab is showing.
// Courts: the justices as seated faces, ringed by where they sit on the bench (blue liberal, amber moderate, red conservative).
function cpBenchFaces(lv) {
  const B = (G.ct.sc[lv] || []).map(i => i ? who(i) : null); if (!B.length) return "";
  const tone = j => { const b = phBand(j.ph); return b == "lib" ? "d" : b == "con" ? "r" : "w"; };
  return `<div class="cp-bench-faces" role="list" aria-label="The bench, seat by seat">${B.map(j => `<div class="cp-bf" role="listitem">${j ? cpFace(j, 46, tone(j), j.nm) : cpFace(null, 46)}<small>${j ? esc(String(j.nm).split(" ").pop()) : "Vacant"}</small></div>`).join("")}</div>`;
}
function cpCourtsH() {
  if (!G.ct) return ""; const lv = (typeof CTV !== "undefined" && CTV) || (G.off == 0 || G.off == 1 ? "S" : "F"), cs = (G.ct.cs || []).filter(c => c.lv == lv);
  let m; try { m = benchMix(lv); } catch (e) { return ""; }
  const seats = (G.ct.sc[lv] || []).length, vac = seats - m.n;
  const bands = [[m.lib,"lib","liberal"],[m.mid,"mid","moderate"],[m.con,"con","conservative"],[vac,"vac2","vacant"]].filter(([n])=>n>0);
  // Keep even a one-justice segment proportional. Put its full label below
  // the bar so a long word cannot be clipped or inflate a small minority.
  const bar = bands.map(([n,c,t])=>`<span class="cp-seg cp-${c}" style="flex:${n}" title="${t}: ${n}"></span>`).join("");
  const key = bands.map(([n,c,t])=>`<span><i class="cp-${c}"></i><b>${n}</b> ${t}</span>`).join("");
  const ST = [["inj", "Injunction"], ["trial", "Trial"], ["appeal", "Appeal"], ["sc", "Supreme Court"]];
  const stages = ST.map(([k, t]) => { const n = cs.filter(c => c.st == k).length; return `<li class="${n ? "on" : ""}"><b>${n}</b><span>${t}</span></li>`; }).join("");
  const closed = cs.filter(c => c.st == "closed").length;
  return `<section class="cp cp-courts" aria-labelledby="cp-courts-t"><header><span class="cp-kick">The judiciary</span><h2 id="cp-courts-t">${lv == "F" ? "The Supreme Court" : "The state’s high court"}: ${m.n} of ${seats} seats filled</h2></header>${cpBenchFaces(lv)}<div class="cp-court-grid"><div><h3>The bench</h3><div class="cp-bench" role="img" aria-label="${m.lib} liberal, ${m.mid} moderate, ${m.con} conservative, ${vac} vacant">${bar}</div><div class="cp-bench-key" aria-hidden="true">${key}</div><small class="cp-foot">Alignment of sitting justices, not predicted votes.</small></div><div><h3>The docket</h3><ol class="cp-stages">${stages}</ol><small class="cp-foot">${cs.filter(c => c.st != "closed").length} case${cs.filter(c => c.st != "closed").length == 1 ? "" : "s"} pending${closed ? `, ${closed} decided` : ""}. Each case moves left to right.</small></div></div></section>`;
}
// People: a constellation. You are the centre; the closer someone sits, the stronger the tie. Warm ties are teal, cold ones red.
function cpCircleH() {
  const all = []; for (const c of CHALL) for (const m of members(c)) if (m && m.id && !m.P && Number.isFinite(m.rel)) all.push(m);
  const close = all.filter(m => m.rel >= 5).sort((a, b) => b.rel - a.rel || a.id - b.id), strained = all.filter(m => m.rel <= -3).sort((a, b) => a.rel - b.rel || a.id - b.id);
  if (close.length + strained.length < 3) return "";
  const step = Math.max(1, Math.floor(close.length / 8)), pick = [...strained.slice(0, 6), ...close.filter((_, i) => i % step === 0).slice(0, 8)].sort((a, b) => b.rel - a.rel || a.id - b.id);
  const W = 760, H = 300, cx = W / 2, cy = H / 2;
  const dots = pick.map((m, i) => {
    const wi = pick.filter(z => z.rel > 0), k = wi.indexOf(m), r = m.rel > 0 ? 58 + (wi.length > 1 ? k / (wi.length - 1) : 0) * 62 : 150 + Math.min(10, -m.rel) * 1.2, ang = i * 2.399963 + 0.4, x = cx + Math.cos(ang) * r * 2.1, y = cy + Math.sin(ang) * r * .98, warm = m.rel > 0;
    const last = String(m.nm || "").split(" ").pop();
    return `<g class="cp-n ${warm ? "w" : "c"}" tabindex="0" role="button" aria-label="${esc(m.nm)}, ${warm ? "close" : "strained"} tie ${m.rel > 0 ? "+" : "−"}${Math.abs(Math.round(m.rel))}" onclick="openPro(${m.id})" onkeydown="if(event.key==='Enter')openPro(${m.id})"><line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><foreignObject x="${(x - 15).toFixed(1)}" y="${(y - 15).toFixed(1)}" width="30" height="30">${cpFace(m, 30, warm ? "g" : "b", m.nm)}</foreignObject><text x="${x.toFixed(1)}" y="${(y + 23).toFixed(1)}" text-anchor="middle">${esc(last)}</text><title>${esc(m.nm)} (${m.p}): ${warm ? "close" : "strained"} tie, ${Math.abs(Math.round(m.rel))} of 10</title></g>`;
  }).join("");
  return `<section class="cp cp-circle" aria-labelledby="cp-circle-t"><header><span class="cp-kick">Your circle</span><h2 id="cp-circle-t">${close.length} close ties and ${strained.length} strained. The warmer the tie, the nearer to you.</h2></header><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Relationship map"><ellipse cx="${cx}" cy="${cy}" rx="340" ry="138" class="cp-ring"/><ellipse cx="${cx}" cy="${cy}" rx="250" ry="102" class="cp-ring"/><ellipse cx="${cx}" cy="${cy}" rx="140" ry="58" class="cp-ring"/>${dots}<circle cx="${cx}" cy="${cy}" r="14" class="cp-me"/><text x="${cx}" y="${cy + 32}" text-anchor="middle" class="cp-me-t">You</text></svg><small class="cp-foot">The ${pick.length} people who stand out among legislators: the closest and the most strained. Select a name to open their profile. Teal is close; red is strained.</small></section>`;
}
// History: how you have been rated, with your milestones planted on the line.
function cpRecordH() {
  const A = (G.apH || []).slice(-28); if (A.length < 3) return "";
  const W = 760, H = 190, L = 34, R = 12, T = 14, B = 26, q0 = G.n.q - (A.length - 1), X = i => L + i / (A.length - 1) * (W - L - R), LO = Math.max(0, Math.floor((Math.min(...A) - 5) / 5) * 5), HI = Math.min(100, Math.max(LO + 20, Math.ceil((Math.max(...A) + 5) / 5) * 5)), Y = v => T + (1 - (v - LO) / (HI - LO)) * (H - T - B);
  const qOf = s => { const m = /^Q(\d) (\d{4})$/.exec(String(s)); return m ? (+m[2] - 2027) * 4 + (+m[1] - 1) : null; };
  const pts = A.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" "), area = `${L},${H - B} ${pts} ${X(A.length - 1).toFixed(1)},${H - B}`;
  const marks = (G.ms || []).map(m => ({ i: qOf(m.q) - q0, t: m.t, q: m.q })).filter(m => m.i >= 0 && m.i < A.length);
  const mk = marks.map(m => { const x = X(m.i).toFixed(1), y = Y(A[m.i]).toFixed(1); return `<g class="cp-m"><line x1="${x}" y1="${y}" x2="${x}" y2="${H - B}"/><path d="M${x} ${(+y - 7).toFixed(1)} l6 7 l-6 7 l-6 -7z"/><title>${esc(m.q)}: ${esc(m.t)}</title></g>`; }).join("");
  const grid = [0, 1, 2, 3, 4].map(k => LO + (HI - LO) * k / 4).map(v => `<line class="cp-g" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`).join("");
  const now = A[A.length - 1], lo = Math.min(...A), hi = Math.max(...A);
  return `<section class="cp cp-record" aria-labelledby="cp-rec-t"><header><span class="cp-kick">Your record</span><h2 id="cp-rec-t">Job approval is ${Math.round(now)}%, between ${Math.round(lo)}% and ${Math.round(hi)}% over these ${A.length} quarters</h2></header><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Job approval over ${A.length} quarters, from ${Math.round(A[0])} to ${Math.round(now)} percent, with ${marks.length} milestones marked">${grid}<polygon points="${area}" class="cp-area"/><polyline points="${pts}" class="cp-line"/>${mk}</svg><small class="cp-foot">Diamonds are milestones in your career; hover one to read it.${marks.length ? "" : " None fall in this window."}</small></section>`;
}
function cpAfterFirst(html, add, tag) { tag = tag || "</section>"; const i = html.indexOf(tag); return i < 0 ? add + html : html.slice(0, i + tag.length) + add + html.slice(i + tag.length); }

// ---- Laws: the lawbook as a picture (laws per year by kind, what state they are in, the newest three). Pure reading of h.laws.
function cpLawsH() {
  const h = G.S[G.home], L = (h && h.laws) || []; if (!L.length) return "";
  const yr = q => { const m = /(\d{4})/.exec(qlab(q)); return m ? +m[1] : 0; };
  const by = {}; for (const l of L) { const y = yr(l.q), k = l.ord ? "o" : l.fed ? "f" : "s"; (by[y] = by[y] || { s: 0, f: 0, o: 0 })[k]++; }
  const ys = Object.keys(by).map(Number).sort((a, b) => a - b).slice(-10), mx = Math.max(...ys.map(y => by[y].s + by[y].f + by[y].o));
  // Scale against the usable plot height (after reserving 38px for labels), not the entire column.
  const cols = ys.map(y => { const r = by[y], n = r.s + r.f + r.o;
    return `<div class="cpl-col" role="listitem" aria-label="${y}: ${r.s} state, ${r.f} federal, ${r.o} executive orders"><span class="cpl-n">${n}</span><div class="cpl-stack" style="height:calc(${(n / mx * 100).toFixed(4)}% - ${(n / mx * 38).toFixed(4)}px)">${["o", "f", "s"].map(k => r[k] ? `<i class="cpl-${k}" style="flex:${r[k]}"></i>` : "").join("")}</div><span class="cpl-y">${String(y).slice(2) == "" ? y : "’" + String(y).slice(2)}</span></div>`; }).join("");
  const cnt = {}; for (const l of L) for (const [k, n] of Object.entries(lawRecordCounts(l))) cnt[k] = (cnt[k] || 0) + n;
  const tot = Object.values(cnt).reduce((a, b) => a + b, 0) || 1, order = ["inforce", "sched", "susp", "struck", "repealed", "ended", "carried", "unres"].filter(k => cnt[k]);
  const bar = order.map(k => `<i class="cpl-st-${k}" style="flex:${cnt[k]}" data-t="${esc(LR_LABEL[k] + ": " + cnt[k])}"></i>`).join("");
  const leg = order.map(k => `<span><i class="cpl-st-${k}"></i>${cnt[k]} ${esc(LR_LABEL[k].toLowerCase())}</span>`).join("");
  const newest = L.slice(-3).reverse().map(l => `<li>${lawSponsorH(l, 24)}<b>${esc(l.title)}</b><small>#${l.id} · ${l.ord ? "Executive order" : l.fed ? "Federal" : "State"} · ${esc(qlab(l.q))}</small></li>`).join("");
  const kinds = [["s", "State law"], ["f", "Federal law"], ["o", "Executive order"]];
  return `<section class="cp cp-laws" aria-label="The lawbook at a glance"><div class="cpl-chart"><h3>Laws enacted per year</h3><div class="cpl-cols" role="list">${cols}</div><div class="cpl-key">${kinds.map(([k, t]) => `<span><i class="cpl-${k}"></i>${t}</span>`).join("")}</div></div>
  <div class="cpl-side"><h3>What became of the ${tot} provisions</h3><div class="cpl-bar" role="img" aria-label="${esc(order.map(k => cnt[k] + " " + LR_LABEL[k].toLowerCase()).join(", "))}">${bar}</div><div class="cpl-leg">${leg}</div><h3>Newest</h3><ul class="cpl-new">${newest}</ul></div></section>`;
}
// ---- Stories: every open file as a card with its kind and a clock; the ones that need you come first.
function cpStoriesH() {
  if (!G.sx || typeof sxOpen != "function") return "";
  const ST = sxOpen().filter(s => s.sc == G.home || s.k === "frc"); if (!ST.length) return "";
  // Asking for status can rebuild all choices. Resolve once per file per render.
  const rows = ST.map(s => {
    const st = sxStatus(s);
    return {s, st, rank: st.k === "decide" ? 0 : st.k === "wait" ? 2 : 1};
  });
  const L = rows.sort((a,b) => a.rank-b.rank || (a.s.due ?? Infinity)-(b.s.due ?? Infinity)).slice(0,8);
  const named=cpNameMatcher();
  const cards = L.map(({s,st}) => { const c = SXC[s.k] || SXC.gen, pe = Object.values(s.cast || {}).find(x => x && x.k == "p"), tf = cpTitleFace(s.t, pe ? who(pe.id) : null, named), pp = tf ? tf.m : null, left = st.k == "decide" ? Math.max(0, st.left) : null;
    const clock = left == null ? `<span class="cps-wait">${st.k == "wait" ? "Awaiting response" : "Watching"}</span>` : `<span class="cps-pips" aria-label="${left} quarter${left == 1 ? "" : "s"} left">${[0, 1, 2, 3].map(i => `<i class="${i < left ? "on" : ""}"></i>`).join("")}</span><span class="cps-left">${left <= 0 ? "Decide now" : left + (left == 1 ? " quarter" : " quarters") + " left"}</span>`;
    return `<li class="cps-card cps-${st.k}" data-story-id="${esc(String(s.id))}" style="--k:${c[0]}"><span class="cps-ic">${pp ? cpFace(pp, 34, "", pp.nm + (pp.job ? ", " + pp.job : "")) : ic(c[1], 16)}</span><span class="cps-kind">${esc(c[2])}</span><b>${esc(s.t || "")}</b>${pp ? `<small class="cps-who">${esc(pp.nm)}${pp.job ? ", " + esc(pp.job) : ""}</small>` : ""}<div class="cps-clock">${clock}</div></li>`; }).join("");
  const need = rows.filter(row => row.rank === 0).length;
  return `<section class="cp cp-stories" aria-label="Open files"><h3>${need ? `${need} file${need == 1 ? "" : "s"} need${need == 1 ? "s" : ""} you` : "Nothing is waiting on you"}<small>${ST.length} open</small></h3><ul class="cps-list">${cards}</ul></section>`;
}

// ---- Justice: one violent offence's path through the system, stage by stage, from the model's own rates.
function cpJusticeH() {
  if (typeof JSUB != "undefined" && JSUB !== "st") return "";
  const st = G.S[G.home], J = st && st.jx; if (!J || !J.clr) return "";
  const cf = J.cf != null ? J.cf : J.cr, inm = jsum(J.inm), occ = J.oc, clr = J.clr.v;
  const H = (J.h || []).slice(-40), sp = (i, mul, col) => typeof jSpark == "function" ? jSpark(H.map(x => x[i] != null ? x[i] * mul : null), col) : "";
  const change=J.V0>0?Math.round((J.O.v/J.V0-1)*100):null;
  const trend=change===null?"No baseline":!change?"Unchanged at whole percent precision":(change>0?"Up ":"Down ")+Math.abs(change)+"%";
  const stg = [
    ["Offenses", f1(J.O.v), "violent, per 100,000 residents", Math.min(100, J.O.v / Math.max(1, J.V0) * 50), J.O.v > J.V0 * 1.1 ? "bad" : "ok", `${trend} since the start · property crime ${Math.round(J.O.p)}`, sp(0, 1, "#e0796f")],
    ["Cleared by police", Math.round(clr * 100) + "%", "of violent offenses", clr * 100, clr < .4 ? "bad" : "ok", f1(J.po) + " officers per 1,000 residents"],
    ["Convicted", Math.round(cf * 100) + "%", "of cases filed", cf * 100, J.bl > .25 ? "bad" : "ok", J.bl > .25 ? "Courts are backlogged" : "Courts are keeping up", sp(9, 100, "#c9a24e")],
    ["In prison", Math.round(occ * 100) + "% full", Math.round(inm).toLocaleString("en-US") + " of " + Math.round(J.cap).toLocaleString("en-US") + " beds", Math.min(100, occ * 100), occ > 1.05 ? "bad" : occ > .92 ? "warn" : "ok", occ > 1 ? "Over capacity" : "Room to spare: " + Math.round((1 - occ) * 100) + "%", sp(4, 100, "#7fc79b")],
    ["Back within 3 years", Math.round(J.rr * 100) + "%", "of those released are re-arrested", J.rr * 100, J.rr > .5 ? "bad" : "ok", "Rehabilitation, crowding, sentence length and joblessness all move this", sp(5, 100, "#e0796f")]];
  const cells = stg.map(x => `<li class="cpj-s cpj-${x[4]}"><small>${esc(x[0])}</small><b>${esc(x[1])}</b><span>${esc(x[2])}</span><div class="cpj-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.min(100, x[3]))}%"></i></div><em>${esc(x[5])}</em>${x[6] || ""}</li>`).join("");
  return `<section class="cp cp-justice" aria-label="How the justice system is working"><h3>Where the system holds and where it strains</h3><ol class="cpj-row">${cells}</ol></section>`;
}
// ---- Nation: the home state against the other forty-nine on six measures (rank and spread), pure reading of G.S.
function cpNationH() {
  const ids = Object.keys(G.S).filter(k => G.S[k] && Number.isFinite(G.S[k].u)); if (ids.length < 10 || !G.S[G.home]) return "";
  const M = [["Unemployment", "u", v => f1(v) + "%", -1], ["Average pay", "w", v => "$" + f1(v) + "k", 1], ["Poverty", "pov", v => f1(v) + "%", -1], ["Housing costs", "h", v => f2(v), -1], ["Voter mood", "mood", v => f1(v), 1], ["Net migration", "mig", v => sg(+v.toFixed(2)) + "%", 1]];
  const rows = M.map(([l, k, fm, good]) => { const v = ids.map(i => G.S[i][k]).filter(Number.isFinite), lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1, me = G.S[G.home][k], avg = v.reduce((a, b) => a + b, 0) / v.length;
    const rank = v.filter(x => x > me).length + 1, pos = x => hi===lo ? "50.0" : ((x - lo) / sp * 100).toFixed(1), better = (me - avg) * good > 0, near = Math.abs(me - avg) < sp * .06;
    const ordinal = rank + (rank % 10 == 1 && rank != 11 ? "st" : rank % 10 == 2 && rank != 12 ? "nd" : rank % 10 == 3 && rank != 13 ? "rd" : "th");
    const standing = hi===lo ? "All states tied" : (v.filter(x=>x===me).length>1?"Tied ":"")+ordinal+" of "+v.length;
    return `<li><span class="cpn-l">${l}</span><span class="cpn-track" role="img" aria-label="${esc(l + ": " + sn(G.home) + " " + fm(me) + ", " + standing + ", state average " + fm(avg))}"><i class="cpn-avg" style="left:${pos(avg)}%"></i><i class="cpn-me ${near ? "n" : better ? "g" : "b"}" style="left:${pos(me)}%"></i></span><b>${fm(me)}</b><small>${standing} · avg ${fm(avg)}</small></li>`; }).join("");
  return `<section class="cp cp-nation" aria-label="${esc(sn(G.home))} against the nation"><h3>${esc(sn(G.home))} against the other states</h3><ul>${rows}</ul><p class="cpn-key"><i class="cpn-avg"></i> fifty-state average <i class="cpn-me g"></i> better than average <i class="cpn-me b"></i> worse <i class="cpn-me n"></i> about average · rank 1 is the highest value</p></section>`;
}
// ---- Press: what the papers have been covering, by kind and quarter (G.news only; reading creates nothing).
function cpPressH() {
  const N = (G.news || []).filter(x => x && x.q && x.h); if (N.length < 6) return "";
  const K = [["law", "Laws"], ["fail", "Bills that failed"], ["politics", "Elections and parties"], ["econ", "Economy and budget"], ["scandal", "Scandals"], ["disaster", "Disasters"]];
  const qs = [...new Set(N.map(x => x.q))].slice(0, 8).reverse(); if (qs.length < 2) return "";
  const cnt = {}; for (const x of N) { const k = nkind(x), key = k + "|" + x.q; cnt[key] = (cnt[key] || 0) + 1; }
  const mx = Math.max(1, ...Object.values(cnt)), tot = k => qs.reduce((a, q) => a + (cnt[k + "|" + q] || 0), 0);
  const rows = K.filter(([k]) => tot(k)).map(([k, l]) => `<li><span class="cpp-l">${l}</span><span class="cpp-cells">${qs.map(q => { const n = cnt[k + "|" + q] || 0; return `<i class="cpp-c" style="--a:${(n / mx).toFixed(2)}" data-t="${esc(l + ", " + q + ": " + n)}">${n || ""}</i>`; }).join("")}</span><b>${tot(k)}</b></li>`).join("");
  if (!rows) return "";
  return `<section class="cp cp-press" aria-label="What the papers covered"><h3>What the papers have covered</h3><div class="cpp-grid"><span></span><span class="cpp-qs">${qs.map(q => `<small>${esc(q.replace(/ 20(\d\d)$/, " ’$1"))}</small>`).join("")}</span><span></span></div><ul>${rows}</ul></section>`;
}
function cpInsert(tab, html) {
  if (tab == "Justice") { let e = ""; try { e = cpJusticeH(); } catch (x) { e = ""; } const j = html.indexOf('<div class="kpis justice-kpis">'); return e && j >= 0 ? html.slice(0, j) + e + html.slice(j) : html; }
  if (tab == "State") { let e = ""; try { e = cpNationH(); } catch (x) { e = ""; } const j = html.indexOf('<div class="nv-metrics"'); return !e ? html : j >= 0 ? html.slice(0, j) + e + html.slice(j) : e + html; }
  if (tab == "News") { let e = ""; try { e = cpPressH(); } catch (x) { e = ""; } const j = html.indexOf('<div class="mp-spread"'); return e && j >= 0 ? html.slice(0, j) + e + html.slice(j) : html; }
  if (tab == "Energy") { let e = ""; try { e = cpEnergyH(); } catch (x) { e = ""; } const j = html.indexOf('<div class="kpis">'); return e && j >= 0 ? html.slice(0, j) + e + html.slice(j) : html; }
  if (tab == "Elections") {
    let e = ""; try { e = cpRoadH(html.includes('id="el-detail-title"')); } catch (x) { e = ""; } if (!e) return html;
    // CH160A: while a race is live, the current campaign comes first. Keep the ten-year roadmap below the campaign board (still on the tab, before the campaign file) instead of pushing the campaign actions off the first screens.
    if (/<div class="rkv /.test(html) && !/class="rk-none"/.test(html)) {
      const j = html.search(/<(?:section|details) class="rk-file"/);
      if (j >= 0) return html.slice(0, j) + e + html.slice(j);
    }
    return e + html;
  }
  let add = "";
  try { add = tab == "Elections" ? cpRoadH() : tab == "Office" ? cpCareerH() : tab == "Economy" ? cpEconH() : tab == "Executive" ? cpExecH() : tab == "Courts" ? cpCourtsH() : tab == "People" ? cpCircleH() : tab == "History" ? cpRecordH() : tab == "Laws" ? cpLawsH() : tab == "Stories" ? cpStoriesH() : ""; } catch (e) { add = ""; }
  if (!add) return html;
  if (tab == "Economy" || tab == "People" || tab == "History" || tab == "Stories") return cpAfterFirst(html, add, "</header>");
  if (tab == "Executive") { const j = html.indexOf('<div class="xg-wrap'); if (j >= 0) return html.slice(0, j) + add + html.slice(j); }
  if (tab == "Courts" || tab == "Executive") return cpAfterFirst(html, add);
  const m = tab == "Office" ? html.match(/<div class="office-front"/) : html.match(/<div class="(?:el-[abc]-grid)"|<section class="el-/);
  return m ? html.slice(0, m.index) + add + html.slice(m.index) : add + html;
}
