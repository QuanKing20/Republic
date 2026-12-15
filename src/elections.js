"use strict";
// GRAPHICS RECOVERY 01 — Elections reconstruction (isolated review candidates A/B/C).
// Three presentations of the real Elections screen. Every number comes from the live game state, and every
// control calls the shipped handler (fund, adBuy, fieldBuy, appear, outreach, prepDebate, askEnd, hqHire,
// balDrive, cdAsk, cdFile, cdOpen, openPro...). No campaign rules, save shape or artwork file are changed.
// Baseline (ST.el === 0) keeps the existing renderer; only its mismatched campaign-hq banner art is removed.
const EL_META = {
  A: { name: "A · Political management", tag: "No decorative art. A typographic masthead, a at-a-glance register and a calm two-column campaign desk." },
  B: { name: "B · Editorial dossier", tag: "Restrained editorial sheets and brass rules, in the approved L materials: walnut board, serif headings and parchment where a document belongs." },
  C: { name: "C · Campaign operations", tag: "A data-led operations room: live metrics, the environment map, deployment console, staff and coalition ledgers." }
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
function electionsPreviewActive() { return elVariant() !== "base"; }
function electionsView() { const v = elVariant(); return v === "A" ? elDesignA() : v === "B" ? elDesignB() : v === "C" ? elDesignC() : vE(); }
function elMoney(k) { return typeof hqMoney === "function" ? hqMoney(k) : "$" + Math.round(Number(k) * 1000).toLocaleString("en-US"); }
function elOfficeName(k) { try { return officeFor(k).t; } catch (e) { return k === "seat" ? "State legislative seat" : (typeof KN !== "undefined" && KN[k]) || k; } }
function elLive(C) { return !!(C && !C.dead && typeof inRace === "function" && inRace(C)); }
function elOver(C) { return !!(C && !C.dead && typeof inRace === "function" && !inRace(C)); }
function electionsBannerH() {
  const me = G.me;
  return `<header class="scene elections-masthead" data-k="elections"><div class="cap"><div class="el-mast-portrait">${portrait(me, 104, "priority")}</div><div class="scene-heading"><small>Elections · ${NEXTY()} cycle</small><h2>${esc(me.nm)} · ${esc(OFF())}</h2><p>Candidacy, campaign, polling and the count for ${esc(sn(G.home))}.</p></div><div class="hero-folio"><small>Election cycle</small><strong>${NEXTY()}</strong><span>${filingOpen() ? "Filing open" : "Filing closed"}</span></div></div></header>`;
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
    return { label: sitting ? "Sitting out" : "Not filed", detail: sitting ? `No campaign in ${nx}` : (left != null && left >= 0 ? `Filing open · ${left} quarter${left === 1 ? "" : "s"} left` : "Filing closed"), tone: sitting || left == null ? "muted" : "warn" };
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
  if (fl != null && fl >= 0) return `Filing closes in ${fl} quarter${fl === 1 ? "" : "s"} (end of March ${nx}).`;
  return filingOpen() ? `Filing is open until the end of March ${nx}.` : `The filing deadline for the ${nx} election has passed.`;
}
// ---------------------------------------------------------------------------------------------------- office picker + declaration
function elOfficeCard(v, k, nx) {
  const a = avail(k, nx), lg = legal(k), vv = viab(k), o = officeFor(k), sel = CD.sel === k;
  const over = !!(G.camp && !G.camp.dead && G.camp.k === k && !inRace(G.camp));
  const run = G.run === k && a.ok && !!(G.camp && !G.camp.dead && G.camp.k === k && inRace(G.camp));
  const bar = eligP(balKey(k)), ballot = lg.ok || bar ? null : balRoute(k);
  const reason = over ? `You lost the ${PN(G.me.p)} primary${G.camp.nom[G.me.p] ? `; ${G.camp.nom[G.me.p].nm} is the nominee` : ""}.` : ballot && ballot.b.sig && !ballot.b.fee ? `${ballot.have} of ${ballot.b.sig} signatures. Open this office to collect them.` : lg.bar;
  const tag = over ? ["Not on the ballot", "off"] : !a.ok ? ["Not on the ballot", "off"] : ballot ? [ballot.b.sig ? (ballot.b.fee ? "Ballot access needed" : "Signatures needed") : "Filing fee needed", "sig"] : bar ? ["Barred by law", "bar"] : run ? ["Running", "run"] : [vv.lbl, vv.s >= .65 ? "run" : "off"];
  return `<button type="button" class="el-office-card${sel ? " on" : ""}" onclick="cdSel('${k}')" aria-pressed="${sel}" data-availability="${!a.ok || over ? "off-cycle" : !lg.ok ? "ineligible" : run ? "running" : "eligible"}"><span class="el-oc-top"><b>${esc(o.t)}</b><span class="el-tag st-${tag[1]}">${esc(tag[0])}</span></span><small>${esc(calTerm(G.home, k) || o.term)} · ${esc(o.el)}</small>${!a.ok || !lg.ok || over ? `<small class="el-oc-reason">${esc(!a.ok && !over ? a.why : reason)}</small>` : `<small class="el-oc-reason">${esc(vv.lbl)}${k !== "seat" ? ` · ${esc(esc(viab(k).items.length ? "build your profile before you file" : "eligible to file"))}` : " · you hold this seat"}</small>`}</button>`;
}
function elSitOutCard(v, nx) {
  const C = G.camp && !G.camp.dead ? G.camp : null, outC = elOver(C), dec = G.off >= 0 && G.me.nr;
  if (outC) return "";
  return `<button type="button" class="el-office-card el-office-none${G.run === "none" || dec ? " on" : ""}" onclick="cdAsk('none')" aria-pressed="${G.run === "none" || dec}"><span class="el-oc-top"><b>${G.off >= 0 ? "Not seeking re-election" : G.run === "none" ? "Not running" : "Withdraw from the race"}</b><span class="el-tag st-off">${G.run === "none" || dec ? "Your decision" : C ? "Withdraw" : "Sit out"}</span></span><small>${dec ? `Decided in ${esc(qlab(G.me.nr.q))}: you will not run in ${G.me.nr.yr}.` : C ? `Setting aside your filed campaign for the ${esc(kn(C.k))}.` : "Build your record and relationships instead."}</small></button>`;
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
  const dates = !a.ok && nxy ? `<div><span>Next election for this office</span><b>${esc(elDay(nxy))}</b></div>` : `<div><span>Filing</span><b>${filingOpen() ? `Open until end of March ${nx}` : `Closed · ended March ${nx}`}</b></div><div><span>Primary</span><b>Q2 ${nx}</b></div><div><span>General election</span><b>${esc(elDay(nx))}</b></div>`;
  let act = "";
  if (over) {
    const nom = G.camp.nom[G.me.p], nxo = calOn() ? calNext(k) : null;
    act = `<p class="el-lede"><b>Your campaign for this office is over.</b> ${G.camp.out === "primary" ? `You lost the ${PN(G.me.p)} primary, so you are not on the November ballot${nom ? `; ${esc(nom.nm)} is the party’s nominee` : ""}.` : "You are not on this election’s ballot."}</p><p class="el-note">${G.off >= 0 ? `You keep your ${esc(OFFN())} seat.` : "You hold no office."} The campaign tools are closed for this race${nxo ? `; this office is next on the ballot in ${nxo}` : ""}.</p>`;
  } else if (!a.ok) act = `<p class="el-lede">${esc(a.why)} Nothing to declare for this office this cycle.</p>`;
  else if (!lg.ok) {
    const ballot = eligP(balKey(k)) ? null : balRoute(k);
    act = `<p class="el-lede"><b>You cannot run yet:</b> ${esc(lg.bar)}.</p>${ballot ? `<div class="el-act-row">${ballot.b.sig ? `<button type="button" onclick="balDrive('${k}')">Collect petition signatures <small>(1 slot)</small></button>` : ""}${ballot.b.fee ? `<button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>` : ""}</div>` : ""}`;
  } else if (live) act = `<p class="el-lede"><b>${k === "seat" && G.off >= 0 ? "You are defending your seat." : "You are a declared candidate."}</b> Campaigning, ads, field work, town halls and endorsements are on this tab.</p><div class="el-act-row"><button type="button" onclick="jumpCamp()">Open the campaign</button><button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button></div>`;
  else if (!open && k !== G.run) act = `<p class="el-lede">The filing deadline has passed for this year’s election.</p>`;
  else if (CD.ask === k) act = `<div class="el-confirm"><h3>${ic("ballot", 14)} Declaring for ${esc(o.t)}</h3><ul>${consequences(k).map(t => `<li>${esc(t)}</li>`).join("")}</ul><div class="el-act-row"><button type="button" onclick="cdFile('${k}')">File as a candidate</button><button type="button" class="s" onclick="cdCancel()">Not yet</button></div></div>`;
  else act = `<div class="el-act-row"><button type="button" onclick="cdAsk('${k}')">${k === "seat" && G.off >= 0 ? "Seek re-election" : "Declare candidacy"}…</button>${k !== "seat" ? `<button type="button" class="s" onclick="sound('${k}')">Sound out party leaders <small>(1 slot)</small></button><button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>` : ""}</div>`;
  const okMark = x => `<li class="${x.ok ? "el-ok" : "el-no"}"><span aria-hidden="true">${x.ok ? "✓" : "✗"}</span><div><b>${esc(x.t)}</b><small>${x.need ? `${esc(String(x.have))} / ${esc(String(x.need))}` : esc(String(x.have))}${x.note ? " — " + esc(x.note) : ""}</small></div></li>`;
  const viabBars = vv.items.length ? vv.items.map(i => `<div class="el-vbar"><div><span>${esc(i.t)}</span><b>${i.need ? `${esc(String(i.have))} / ${esc(String(i.need))}` : esc(String(i.have))}</b></div><div class="el-meter"><i style="width:${Math.round(cl(i.fr || 0, 0, 1) * 100)}%"></i></div></div>`).join("") + `<small class="el-note">Nothing here is required. Experience, recognition, money and endorsements decide how voters see you.</small>` : `<small class="el-note">${k === "seat" ? "Incumbency and your record carry into the race." : ""}</small>`;
  const outlook = a.ok && typeof outlookOf === "function" ? (() => { const x = outlookOf(k, nx); return `<div class="el-fact"><span>Outlook</span><b>${esc(x.lbl)}</b><small>${esc(x.why.join("; "))}.</small></div>`; })() : "";
  return `<section class="el-panel el-detail" aria-labelledby="el-detail-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Office brief</span><h2 id="el-detail-title">${esc(o.t)}</h2></div><span class="el-ph-meta">${esc(calTerm(G.home, k) || o.term)}</span></header><p class="el-lede">${esc(a.why)}</p><div class="el-detail-grid"><div><h3 class="el-subhead">Powers of the office</h3><ul class="el-bullets">${o.pw.map(t => `<li>${esc(t)}</li>`).join("")}</ul><h3 class="el-subhead">Legal eligibility <small>not a measure of ability</small></h3><ul class="el-check">${lg.items.map(okMark).join("")}</ul><small class="el-note">${esc(o.law)}</small></div><div><h3 class="el-subhead">Political viability · <b>${esc(vv.lbl)}</b></h3><div class="el-vbars">${viabBars}</div><h3 class="el-subhead">The race</h3><div class="el-facts"><div class="el-fact"><span>Constituency</span><b>${esc(distOf(k, nx))}</b></div>${outlook}<div class="el-fact"><span>Incumbent</span><b>${who2}</b></div>${inc && !inc.P && inc.p == G.me.p && G.off < 0 ? `<div class="el-fact el-wide"><span>First contest</span><b>The ${esc(PN(G.me.p))} primary</b><small>That seat is held by a member of your own party, so the incumbent is your first opponent.</small></div>` : ""}<div class="el-fact el-wide"><span>${G.camp && G.camp.k === k && G.camp.yr === nx && !G.camp.dead ? "Current opponents" : "Potential opponents"}</span><b>${fld.length ? fld.map(x => `${esc(x.nm)} <small>(${esc(x.p)})</small>`).join(", ") : `<small>${k === "gov" || k === "pres" ? "No one has said anything yet." : "No named challengers are known yet."}</small>`}</b></div></div><h3 class="el-subhead">Calendar</h3><div class="el-facts el-facts-3">${dates}</div></div></div>${X ? `<div class="el-leader-reply"><h3 class="el-subhead">What party leaders told you <small>(${esc(qlab(X.q))})</small></h3>${X.rep.map(r => `<div class="el-reply"><b>${esc(r.nm)}</b> ${esc(r.t)}.</div>`).join("")}</div>` : ""}<div class="el-detail-act">${act}</div></section>`;
}
function elFilingH(v, nx) {
  const C = G.camp, me = G.me, live = elLive(C), over = elOver(C);
  if (C && !C.dead && !CD.open) {
    const k = C.k;
    if (!live) {
      const nom = C.nom[me.p], prim = C.out === "primary", nxo = calOn() ? calNext(k) : null;
      return `<section class="el-panel el-filing el-ballot-card" data-filing="over"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Ballot status</span><h2>Not on the November ballot</h2></div><span class="el-chip el-muted">Closed</span></header><p class="el-lede"><b>You lost the ${PN(me.p)} primary for ${esc(elOfficeName(k))}.</b>${nom ? ` ${esc(nom.nm)} is the ${PN(me.p)} nominee.` : ""} You are not on the ballot, so the campaign tools are closed.</p><p class="el-note">${G.off >= 0 ? `You keep your ${esc(OFFN())} seat.` : "You hold no office."} Your record and relationships carry into the next campaign.${nxo ? ` This office is next on the ballot in ${nxo}.` : ""}</p><div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Explore another office</button></div></section>`;
    }
    const bal = (() => { const r = balRoute(k); return r && r.route === "fee" && r.fee ? `Filing fee paid: ${elMoney(r.fee)}` : r && r.route === "petition" ? "Qualified by petition" : "Filing complete"; })();
    return `<section id="filing" class="el-panel el-filing el-ballot-card" data-filing="filed"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Ballot status</span><h2>On the ballot</h2></div><span class="el-chip el-ok">Filed</span></header><p class="el-lede"><b>${esc(OFC[k].t)}</b> · ${esc(elDay(C.yr))}. You filed for the ${C.yr} election. ${C.dead ? "The race is over; your record and relationships carry forward." : "Filing is behind you; the campaign below decides the result."}</p><div class="el-facts el-facts-3"><div class="el-fact"><span>Office</span><b>${esc(elOfficeName(k))}</b></div><div class="el-fact"><span>Election</span><b>${esc(elDay(C.yr))}</b></div><div class="el-fact"><span>Qualification</span><b>${esc(bal)}</b></div></div><div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Exploring another office</button>${C && !C.dead ? `<button type="button" class="s" onclick="cdAsk('none')">Withdraw from the race</button>` : ""}</div>${C && !C.dead ? `<p class="el-note">Setting aside your filed campaign for the ${esc(kn(k))} ends this race; petition signatures and any filing fee are not returned.</p>` : ""}${elSitOutConfirm(v)}</section>`;
  }
  const sel = CD.sel && OFC[CD.sel] ? CD.sel : G.run && G.run !== "none" && OFC[G.run] ? G.run : "seat";
  const pet = typeof grPetitionH === "function" ? grPetitionH() : "";
  return `<section class="el-panel el-filing el-filing-picker" aria-labelledby="el-filing-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Candidacy &amp; filing</span><h2 id="el-filing-title">The ${nx} election</h2></div><span class="el-chip ${filingOpen() ? "el-ok" : "el-warn"}">${filingOpen() ? "Filing open" : "Filing closed"}</span></header><p class="el-lede">Choose a path. You may explore offices freely. Eligibility, election timing and filing deadlines govern declaration; how far you get depends on the campaign you build. <b>${esc(elFilingStatusLine(nx))}</b></p>${calOn() ? `<p class="el-note">${esc(calNote(G.home))}</p>` : ""}${pet ? `<div class="el-petition">${pet}</div>` : ""}<div class="el-office-grid">${CDO.map(k => elOfficeCard(v, k, nx)).join("")}${elSitOutCard(v, nx)}</div>${C && !C.dead ? (over ? `<p class="el-note">Your campaign for the ${esc(kn(C.k))} is over; you are not on the November ballot. Your record and relationships carry into the next race.</p>` : `<div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Back to the campaign</button><span class="el-note">Your filed campaign is still running.</span></div>`) : ""}${CD.ask === "none" ? elSitOutConfirm(v) : ""}${elOfficeDetail(v, sel, nx)}</section>`;
}
// ---------------------------------------------------------------------------------------------------- shared campaign modules
function elHeadA(C, poll) {
  const me = G.me, nx = NEXTY(), st = elStatus(C, nx), live = elLive(C);
  const title = live ? `${me.nm} for ${elOfficeName(C.k)}` : `${nx} Elections`;
  return `<header class="el-head el-head-a"><div class="el-head-id"><div class="el-head-portrait">${portrait(me, 86, "priority")}</div><div><div class="el-overline">Elections · ${nx} cycle · ${esc(sn(G.home))}</div><h1>${esc(title)}</h1><p class="el-sub">${esc(me.nm)} · ${esc(OFF())} · ${esc(dt())}</p></div></div><div class="el-head-side"><span class="el-status-pill ${st.tone === "ok" ? "is-live" : ""}"><i aria-hidden="true"></i>${esc(st.label)}</span><span class="el-head-folio">${esc(st.detail)}</span></div></header>`;
}
function elHeadB(C, poll) {
  const me = G.me, nx = NEXTY(), st = elStatus(C, nx), live = elLive(C);
  return `<header class="el-head el-head-b"><div class="el-b-topline"><span>The ballot</span><span>${nx} cycle · ${esc(sn(G.home))}</span></div><div class="el-b-titlerow"><div><div class="el-overline">Elections</div><h1>${live ? `${esc(me.nm)} for ${esc(elOfficeName(C.k))}` : `The ${nx} election`}</h1><p class="el-sub">${esc(me.nm)} · ${esc(OFF())} · ${esc(sn(G.home))} · ${esc(dt())}</p></div><div class="el-b-seal">${portrait(me, 92, "priority")}</div></div><div class="el-b-folio"><div><span>Election cycle</span><b>${nx}</b></div><div><span>Status</span><b>${esc(st.label)}</b></div><div><span>Filing</span><b>${filingOpen() ? "Open" : "Closed"}</b></div><div><span>Schedule</span><b>${G.cap} of ${slotMax()} slots</b></div></div></header>`;
}
function elHeadC(C, poll) {
  const me = G.me, nx = NEXTY(), st = elStatus(C, nx), live = elLive(C), payroll = live ? hqPayroll(C) : 0;
  return `<header class="el-head el-head-c"><div class="el-c-headline"><div><div class="el-overline">Campaign operations · ${nx} cycle</div><h1>${live ? `${esc(me.nm)} · ${esc(elOfficeName(C.k))}` : `${nx} election control`}</h1><p class="el-sub">${esc(me.nm)} · ${esc(OFF())} · ${esc(sn(G.home))} · ${esc(dt())}</p></div><span class="el-status-pill ${st.tone === "ok" ? "is-live" : ""}"><i aria-hidden="true"></i>${esc(st.label)}</span></div><dl class="el-c-metrics"><div><dt>Cycle</dt><dd>${nx}</dd></div><div><dt>Filing</dt><dd>${filingOpen() ? "Open" : "Closed"}</dd></div><div><dt>Schedule</dt><dd>${G.cap}/${slotMax()}</dd></div><div><dt>Campaign funds</dt><dd>${elMoney(G.cash)}</dd></div><div><dt>Quarterly payroll</dt><dd>${live ? elMoney(payroll) : "—"}</dd></div><div><dt>Polling</dt><dd>${poll ? (C.k === "pres" ? `${poll.gp.ev} EV` : f1(poll.sh) + "%") : "—"}</dd></div></dl></header>`;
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
function elPollH(v, C) {
  const d = elPollData(C);
  if (!d) return "";
  const me = G.me, pr = C.ph === "prim", pe = C.ind === me;
  const mv = (C.mv || []).map(m => `${esc(m[0])} ${m[1] > 0 ? "+" : ""}${f1(m[1])}`).join(" · ");
  let big, unit, sub, meter, label;
  if (d.pres) { big = d.gp.ev; unit = "EV"; label = C.ind ? "Three-way model: your electoral votes" : "Projected: your party’s electoral votes"; sub = `${d.gp.tossups} in toss-up states · 270 to win`; meter = cl(d.gp.ev / 538 * 100, 0, 100); }
  else { big = f1(d.sh) + "%"; unit = ""; label = C.ind ? "Three-way decided-voter model estimate" : pr ? "If you win the nomination: polling against the likely opponent" : "Polling estimate"; sub = C.ind ? "Three-way model · not a published poll" : `±${f1(d.moe)} points · two-party vote`; meter = cl(d.sh, 0, 100); }
  const win = C.k === "pres" ? d.gp.ev >= 270 : C.ind ? d.sh >= 100 * Math.max(...Object.entries(d.p.V).filter(([k]) => k !== (pe ? "I" : me.p)).map(([, x]) => x)) : d.sh >= 50;
  let extra = "";
  if (!C.ind && d.hist.length > 1) extra += lineChart([{ n: "Polling", c: "#e1c17f", d: d.hist }], { min: 30, max: 70, h: 118, labels: d.hist.map(x => qlab(x[0])), title: "Polling trend" });
  if (C.prim && C.prim[me.p]) extra += `<div class="el-primary-result"><h3 class="el-subhead">${PN(me.p)} primary result</h3>${C.prim[me.p].rounds.map(r => `<div class="el-result-row"><small>${esc(r.n)}</small><span>${r.res.map(x => `${esc((who(x.id) || { nm: "?" }).nm)} ${f1(x.sh)}%`).join(" · ")}${r.drop ? ` <small>(${esc((who(r.drop[0]) || { nm: "" }).nm)} withdraws)</small>` : ""}</span></div>`).join("")}</div>`;
  if (C.k === "pres" && d.gp) extra += `<div class="el-battlegrounds"><h3 class="el-subhead">Battleground states</h3>${d.gp.close.map(x => `<div class="el-bg-row"><span><b>${esc(sn(x[0]))}</b> <small>${f1(C.ind ? x[1] : me.p === "D" ? x[1] : 100 - x[1])}% · ${G.S[x[0]] ? ev(G.S[x[0]]) : 3} EV</small></span><span class="el-bg-act"><button type="button" class="s" onclick="adBuy('rec',1,'${x[0]}')">Ads $${adAmt(C, 1, x[0])}k</button> <button type="button" class="s" onclick="adBuy('att',0,'${x[0]}')">Attack $${adAmt(C, 0, x[0])}k</button></span></div>`).join("")}</div>`;
  const whyo = C.ind ? ` See Poll Watch for all candidates and undecided voters. ${esc(why((C.k === "pres" ? shareOf(C, { st: G.home, dl: G.S[G.home].lean, poll: 1 }) : d.p).P, me.p === "D" ? 1 : -1))}` : "";
  const note = C.ind ? "" : (mv ? `Since last quarter: ${mv}.` : "Little has moved since last quarter.");
  return `<section id="polling" class="el-panel el-poll ${elVClass(v)}" aria-labelledby="el-poll-title">${elPanelOpen(v, "el-poll", C.k === "pres" ? "National race" : "Polling", C.k === "pres" ? "National race" : "The polling picture", `<span class="el-live-dot ${win ? "is-up" : "is-down"}">${win ? "Ahead" : "Behind"}</span>`)}<div class="el-poll-top"><div><span class="el-kicker">${esc(label)}</span><div class="el-poll-figure"><b>${esc(big)}</b>${unit ? `<span>${esc(unit)}</span>` : ""}</div><small>${esc(sub)}</small></div><div class="el-poll-meter" role="img" aria-label="${esc(label)}: ${esc(big)}"><span style="width:${meter.toFixed(1)}%"></span><i style="left:50%"></i></div></div><p class="el-note">${note}${mv ? "" : ""}${whyo}</p><p class="el-note"><small>Polls carry a margin of error and cannot see everything: turnout and late deciders only show on election night.</small></p>${extra}</section>`;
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
    return `<button type="button" class="el-opp ${v === "B" ? "el-opp-row" : v === "C" ? "el-opp-matrix" : "el-opp-card"}" onclick="openPro(${c.id})"><span class="el-opp-face">${portrait(c, v === "B" ? 62 : 56)}</span><span class="el-opp-main"><span class="el-opp-name">${pb2(c.p)} ${esc(c.nm)}${C.seat === c ? ` <small>incumbent</small>` : ""}</span><small>${esc([c.job, c.st && c.st !== G.home ? c.st : "", (c.hi || 0) >= 2 ? "statewide figure" : (c.yrs || 0) > 0 ? `${c.yrs} year${c.yrs === 1 ? "" : "s"} in office` : "political newcomer"].filter(Boolean).join(" · "))}</small><small>${esc(d.style)}${d.st.length ? ` · strengths: ${esc(d.st.join(", "))}` : ""}</small><small>${d.known ? (d.w[1] ? `Weak point: ${esc(d.w[1])}` : "No obvious weakness.") : "Weak point: unknown (hold town halls or hire a pollster)."}${d.standing ? ` · ${esc(d.standing)}` : ""}</small></span>${d.standing ? `<span class="el-opp-standing"><b>${esc(d.standing)}</b><small>primary</small></span>` : ""}</button>`;
  }).join("") : `<p class="el-empty">No named opponent yet; the field settles after the primary.</p>`;
  return `<section id="opponents" class="el-panel el-opponents ${elVClass(v)}" aria-labelledby="el-opp-title">${elPanelOpen(v, "el-opp", "The field", title, riv.length ? `${riv.length} named` : "No rivals named", "ok")}<div class="el-opp-list">${body}</div></section>`;
}
function elActionBlocks(C) {
  const me = G.me, s = cs(C, me), opp = mainOpp(C), A = t => `$${adAmt(C, t, "nat")}k`;
  const oppName = opp ? esc(opp.nm.split(" ")[1] || opp.nm) : "your opponent";
  return [
    { id: "fund", group: "Money", title: "Fundraise", copy: "A slot of calls and dinners.", buttons: `<button type="button" onclick="fund()">Raise money</button>`, meta: `1 slot` },
    { id: "rec", group: "Persuasion", title: "Record ads", copy: "Build favorability on your record.", buttons: [0, 1, 2].map(t => `<button type="button" class="s" onclick="adBuy('rec',${t})">${A(t)}</button>`).join(""), meta: "Exposure fades each quarter" },
    { id: "att", group: "Persuasion", title: "Contrast ads", copy: `Hit ${oppName}’s weak point; backfires if there is none.`, buttons: [0, 1, 2].map(t => `<button type="button" class="s" onclick="adBuy('att',${t})">${A(t)}</button>`).join(""), meta: "Target the opponent" },
    { id: "field", group: "Field", title: "Field organization", copy: "Canvassers and phone banks; turnout.", buttons: [0, 1, 2].map(t => `<button type="button" class="s" onclick="fieldBuy(${t})">${A(t)}</button>`).join(""), meta: "Ground game fades unless kept up" },
    { id: "appear", group: "Schedule", title: "Appearances", copy: "A day on the trail (1 slot).", buttons: ["u", "s", "r"].map(b => `<button type="button" class="s" onclick="appear('${b}')">${b === "u" ? "City" : b === "s" ? "Suburbs" : "Rural"} <span class="el-cov">${Math.round(s.pr[b] * 100)}%</span></button>`).join(""), meta: "Current coverage" },
    { id: "halls", group: "Schedule", title: "Town halls", copy: "Listen to voters (1 slot): standing, and what they care about.", buttons: `<button type="button" class="s" onclick="outreach()">Hold town halls</button>`, meta: "Direct voter contact" },
    { id: "debate", group: "Schedule", title: "Debate preparation", copy: `${s.prep}/2 sessions done (1 slot each).`, buttons: `<button type="button" class="s" onclick="prepDebate()">Prepare</button>`, meta: "Debates: Q3" }
  ];
}
function elActionsH(v, C) {
  const s = cs(C, G.me), tr = theme(), blocks = elActionBlocks(C);
  const trKind = tr.kind === "delivered" ? "you delivered it" : tr.kind === "tried" ? "you only tried" : "nothing behind it";
  const intro = `<p class="el-lede">Money buys exposure that fades each quarter; time in the field builds lasting standing but takes you away from your office${C.abs ? ` (${C.abs} campaign day${C.abs > 1 ? "s" : ""} so far)` : ""}. Your message: <b>${esc(tr.t)}</b> <small>(${trKind})</small>.</p>`;
  const meta = `$${Math.round(G.cash)}k in hand · ${G.cap} slot${G.cap == 1 ? "" : "s"} left`;
  if (v === "C") {
    const groups = ["Money", "Persuasion", "Field", "Schedule"];
    return `<section id="campaign" class="el-panel el-c-ops el-actions el-v-c" aria-labelledby="campaign-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Deployment console</span><h2 id="campaign-title">Campaign operations</h2></div><span class="el-ph-meta">${esc(meta)}</span></header>${intro}<div class="el-ops-groups">${groups.map(g => `<div class="el-ops-group"><h3 class="el-subhead">${g}</h3><div class="el-ops-rows">${blocks.filter(b => b.group === g).map(b => `<div class="el-op-row"><div class="el-op-copy"><b>${esc(b.title)}</b><small>${esc(b.copy)}</small></div><div class="el-op-ctl">${b.buttons}</div><small class="el-op-meta">${esc(b.meta)}</small></div>`).join("")}</div></div>`).join("")}</div></section>`;
  }
  if (v === "B") {
    return `<section id="campaign" class="el-panel el-actions el-v-b" aria-labelledby="campaign-title">${elPanelOpen(v, "campaign", "Campaign desk", "Order of business", esc(meta), "ok")}${intro}<div class="el-ledger">${blocks.map(b => `<div class="el-ledger-row"><div class="el-ledger-copy"><b>${esc(b.title)}</b><small>${esc(b.copy)}</small></div><div class="el-ledger-ctl">${b.buttons}</div><small class="el-ledger-meta">${esc(b.meta)}</small></div>`).join("")}</div></section>`;
  }
  return `<section id="campaign" class="el-panel el-actions el-v-a" aria-labelledby="campaign-title">${elPanelOpen(v, "campaign", "Campaign desk", "Campaign activities", esc(meta), "ok")}${intro}<div class="el-act-grid">${blocks.map(b => `<article class="el-act-card"><div class="el-act-head"><h3>${esc(b.title)}</h3><small>${esc(b.meta)}</small></div><p>${esc(b.copy)}</p><div class="el-act-row">${b.buttons}</div></article>`).join("")}</div></section>`;
}
function elStaffH(v, C) {
  const payroll = hqPayroll(C), funds = G.cash;
  const rows = Object.keys(HQN).map(r => {
    const q = hqQuote(r, C), on = !!HQ()[r], after = payroll + (on ? 0 : q.salary), can = funds + 1e-9 >= q.hire;
    return `<div class="el-role${on ? " on" : ""}"><div class="el-role-head"><b>${esc(HQN[r][0])}</b>${on ? `<span class="el-tag st-run">On staff</span>` : ""}</div><p>${esc(HQN[r][1])}</p><dl><div><dt>Hire (one-time)</dt><dd>${elMoney(q.hire)}</dd></div><div><dt>Salary / quarter</dt><dd>${elMoney(q.salary)}</dd></div>${on ? "" : `<div><dt>Funds after hire</dt><dd>${can ? elMoney(funds - q.hire) : "Insufficient"}</dd></div><div><dt>New quarterly payroll</dt><dd>${elMoney(after)}</dd></div>`}</dl><div class="el-role-act"><button type="button" class="s" onclick="hqHire('${r}',${!on})" ${!on && !can ? "disabled" : ""}>${on ? "Let go" : "Hire — " + elMoney(q.hire)}</button>${!on && !can ? `<small class="el-note">Requires ${elMoney(q.hire - funds)} more.</small>` : !on && funds - q.hire < after ? `<small class="el-note el-warn-text">Funds remaining would not cover the next payroll.</small>` : ""}</div></div>`;
  }).join("");
  return `<section id="finances" class="el-panel el-staff ${elVClass(v)}" aria-labelledby="el-staff-title">${elPanelOpen(v, "el-staff", "Headquarters", "Campaign staff", `${elMoney(payroll)} / quarter`, "ok")}<div class="el-staff-sum"><div><span>Funds available</span><b>${elMoney(funds)}</b></div><div><span>Quarterly payroll</span><b>${elMoney(payroll)}</b></div><div><span>Annualized payroll</span><b>${elMoney(payroll * 4)}</b></div></div><p class="el-note">Hiring costs are one-time charges. Salaries are recurring each quarter. ${payroll ? `Current funds cover ${Math.floor(funds / payroll)} full payroll quarter${Math.floor(funds / payroll) == 1 ? "" : "s"} before other expenses.` : "No recurring staff expenses yet."} Unaffordable staff leave.</p><div class="el-roles">${rows}</div></section>`;
}
function elEndorseH(v, C) {
  const s = cs(C, G.me), targets = endTargets();
  const rows = targets.length ? targets.map(t => { const m = who(t.id); return `<div class="el-endorse-row"><div><b>${esc(t.nm)}</b><small>${esc(t.t)} · ${esc(m ? relLbl(m) : "")} · <span class="${m && endYes(m) ? "el-ok-text" : "el-warn-text"}">${m && endYes(m) ? "would say yes" : "unlikely to say yes yet"}</span></small></div><button type="button" class="s" onclick="askEnd(${t.id})" title="Endorsements add standing with a political network.">Ask</button></div>`; }).join("") : `<p class="el-empty">No one else to ask right now.</p>`;
  return `<section id="coalition" class="el-panel el-endorse ${elVClass(v)}" aria-labelledby="el-endorse-title">${elPanelOpen(v, "el-endorse", "Coalition", "Endorsements", `${f1(s.end)} points banked`, "ok")}<p class="el-note">Friendly leaders and colleagues can add standing. Ask adds a political network; a refusal can cool the relationship.</p><div class="el-endorse-list">${rows}</div></section>`;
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
function elContextH(v, C) {
  const ap = (G.apH || []).slice(-24), ladder = typeof chamberLadder === "function" ? chamberLadder() : "";
  const log = C && C.log && C.log.length ? `<div class="el-log"><h3 class="el-subhead">Campaign log</h3>${C.log.slice(0, 8).map(l => `<div class="el-log-row"><small>${esc(qlab(l.q))}</small><span>${esc(l.t)}</span></div>`).join("")}</div>` : "";
  const events = (G.E || []).map(e => `<div class="el-event"><h3 class="el-subhead">${esc(e[0])}</h3><p class="el-note">${esc(e[1])}</p></div>`).join("");
  const appr = ap.length > 1 ? `<div class="el-approval"><h3 class="el-subhead">${ic("chart", 14)} Your approval <small>${typeof hp === "function" ? hp("appr") : ""}</small></h3>${lineChart([{ n: "Approval", c: "#d9bb81", d: ap }], { min: 0, max: 100, area: 1, labels: ap.map((_, i) => qlab(G.n.q - ap.length + 1 + i)), title: "Approval over time" })}</div>` : "";
  return `<section id="context" class="el-panel el-context ${elVClass(v)}" aria-labelledby="el-context-title">${elPanelOpen(v, "el-context", "Standing context", "The wider race", "", "")}${ladder ? `<div class="el-ladder">${ladder}</div>` : ""}${elMapH(v, C)}${appr}${events}${log}</section>`;
}
function elContextNoCampH(v) {
  const ladder = typeof chamberLadder === "function" ? chamberLadder() : "";
  const ap = (G.apH || []).slice(-24);
  return `<section id="context" class="el-panel el-context ${elVClass(v)}" aria-labelledby="el-context-title">${elPanelOpen(v, "el-context", "Standing context", "The wider race", "", "")}${ladder ? `<div class="el-ladder">${ladder}</div>` : ""}${elMapH(v, G.camp)}${ap.length > 1 ? `<div class="el-approval"><h3 class="el-subhead">Your approval</h3>${lineChart([{ n: "Approval", c: "#d9bb81", d: ap }], { min: 0, max: 100, area: 1, labels: ap.map((_, i) => qlab(G.n.q - ap.length + 1 + i)), title: "Approval over time" })}</div>` : ""}${(G.E || []).map(e => `<div class="el-event"><h3 class="el-subhead">${esc(e[0])}</h3><p class="el-note">${esc(e[1])}</p></div>`).join("")}</section>`;
}
function elOfficialTop() { const h = typeof officialH === "function" ? officialH() : ""; return h ? `<div class="el-official">${h}</div>` : ""; }
function elKpiA(C, poll) {
  const st = elStatus(C, NEXTY()), live = elLive(C), me = G.me, payroll = live ? hqPayroll(C) : 0;
  const rec = live ? Math.round(cs(C, me).nid) : Math.round(pwNid());
  const items = [
    ["Race", st.label, live ? st.detail : (C && !C.dead && CD.open ? "Building a candidacy" : (C && !C.dead ? "Ballot status" : "Choose a path below"))],
    ["Campaign funds", elMoney(G.cash), live ? `Payroll ${elMoney(payroll)} / quarter` : "Campaign cash on hand"],
    [live ? (C.k === "pres" ? "Electoral estimate" : "Polling estimate") : "Recognition", live && poll ? (C.k === "pres" ? `${poll.gp.ev} EV` : f1(poll.sh) + "%") : `${rec}%`, live && poll ? (C.k === "pres" ? `${poll.gp.tossups} in toss-up states` : `±${f1(poll.moe)} points · two-party vote`) : "Name recognition"],
    ["Schedule", `${G.cap} / ${slotMax()}`, "slots available this quarter"],
    ["Approval", `${appr()}%`, typeof pwJob === "function" && pwJob() ? "Job approval" : "Public standing"]
  ];
  return `<section class="el-kpis" aria-label="Elections at a glance">${items.map(x => `<div class="el-kpi"><span>${esc(x[0])}</span><b>${esc(x[1])}</b><small>${esc(x[2])}</small></div>`).join("")}</section>`;
}
function elSnapshotB(C, poll) {
  const st = elStatus(C, NEXTY()), live = elLive(C), rows = [["Status", st.label], ["Cycle", String(NEXTY())], ["Schedule", `${G.cap} of ${slotMax()} slots`], ["Campaign funds", elMoney(G.cash)]];
  if (live) rows.push(["Quarterly payroll", elMoney(hqPayroll(C))], ["Polling", poll ? (C.k === "pres" ? `${poll.gp.ev} EV` : f1(poll.sh) + "%") : "—"], ["Name recognition", `${Math.round(cs(C, G.me).nid)}%`]);
  rows.push(["Approval", `${appr()}%`]);
  return `<section class="el-b-register" aria-label="Campaign register"><div class="el-b-register-head"><span class="el-kicker">At a glance</span><span>${esc(dt())}</span></div><dl>${rows.map(x => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join("")}</dl></section>`;
}
function elFinanceC(C) {
  const live = elLive(C), payroll = live ? hqPayroll(C) : 0, funds = G.cash, runway = payroll > 0 ? Math.floor(funds / payroll) : null;
  return `<section class="el-panel el-c-finance el-v-c" aria-labelledby="el-finance-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Resource picture</span><h2 id="el-finance-title">Finances</h2></div></header><dl class="el-c-fin"><div><dt>Cash on hand</dt><dd>${elMoney(funds)}</dd></div><div><dt>Quarterly payroll</dt><dd>${live ? elMoney(payroll) : "—"}</dd></div><div><dt>Payroll runway</dt><dd>${runway == null ? "No staff cost" : runway + " quarter" + (runway === 1 ? "" : "s")}</dd></div><div><dt>Schedule slots</dt><dd>${G.cap} / ${slotMax()}</dd></div></dl><p class="el-note">${live ? "Staff and advertising draw on campaign funds. A paid ad buy costs from " + `$${adAmt(C, 0, "nat")}k.` : "Fundraising builds the campaign account before filing."}</p></section>`;
}
// ---------------------------------------------------------------------------------------------------- three compositions
function elDesignA() {
  const C = G.camp, me = G.me, nx = NEXTY(), live = elLive(C), poll = elPollData(C), openEdit = CD.open;
  const filingInMain = !live || openEdit;
  return `<div class="elw el-a el-v-a">
   ${elHeadA(C, poll)}
   ${elKpiA(C, poll)}
   ${elNavH("A", live)}
   <div class="el-a-grid">
    <main class="el-a-main">
     ${elOfficialTop()}
     ${filingInMain ? elFilingH("A", nx) : ""}
     ${live ? (() => { const pwhy = C.ph === "prim" && C.ind !== me ? whyPrimary(C, me.p) : null; return `<div class="el-brief">${campaignBriefH(C, pwhy)}</div>`; })() : ""}
     ${live ? elPrimaryBlock(C) : ""}
     ${live ? elPollH("A", C) : ""}
     ${live ? elActionsH("A", C) : ""}
     ${live ? elEndorseH("A", C) : ""}
     ${live ? elStaffH("A", C) : ""}
    </main>
    <aside class="el-a-aside" aria-label="Race brief">
     ${live && !openEdit ? elFilingH("A", nx) : ""}
     ${live ? elOpponentsH("A", C) : ""}
     ${elRecordH("A")}
     ${live ? elContextH("A", C) : elContextNoCampH("A")}
    </aside>
   </div>
  </div>`;
}
function elDesignB() {
  const C = G.camp, me = G.me, nx = NEXTY(), live = elLive(C), poll = elPollData(C), openEdit = CD.open;
  const filingInMain = !live || openEdit;
  return `<div class="elw el-b el-v-b">
   <div class="el-b-board">
    ${elHeadB(C, poll)}
    ${elNavH("B", live)}
    <div class="el-b-body">
     <main class="el-b-reading">
      ${elOfficialTop()}
      ${filingInMain ? elFilingH("B", nx) : ""}
      ${live ? (() => { const pwhy = C.ph === "prim" && C.ind !== me ? whyPrimary(C, me.p) : null; return `<div class="el-b-section el-b-brief"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Campaign desk</span><h2>Strategy brief</h2></div></header><div class="el-brief">${campaignBriefH(C, pwhy)}</div></div>`; })() : ""}
      ${live ? elPrimaryBlock(C) : ""}
      ${live ? elPollH("B", C) : ""}
      ${live ? elOpponentsH("B", C) : ""}
      ${live ? elActionsH("B", C) : ""}
      ${live ? elEndorseH("B", C) : ""}
      ${live ? elStaffH("B", C) : ""}
     </main>
     <aside class="el-b-rail" aria-label="Campaign register">
      ${live && !openEdit ? elFilingH("B", nx) : ""}
      ${elSnapshotB(C, poll)}
      ${elRecordH("B")}
      ${live ? elContextH("B", C) : elContextNoCampH("B")}
     </aside>
    </div>
   </div>
  </div>`;
}
function elDesignC() {
  const C = G.camp, me = G.me, nx = NEXTY(), live = elLive(C), poll = elPollData(C), openEdit = CD.open;
  const filingInMain = !live || openEdit;
  return `<div class="elw el-c el-v-c">
   ${elHeadC(C, poll)}
   ${elNavH("C", live)}
   <div class="el-c-grid">
    <main class="el-c-main">
     ${elOfficialTop()}
     ${filingInMain ? elFilingH("C", nx) : ""}
     ${live ? (() => { const pwhy = C.ph === "prim" && C.ind !== me ? whyPrimary(C, me.p) : null; return `<div class="el-c-brief">${campaignBriefH(C, pwhy)}</div>`; })() : ""}
     ${live ? elPrimaryBlock(C) : ""}
     ${live ? elPollH("C", C) : ""}
     ${live ? elActionsH("C", C) : ""}
     ${live ? elOpponentsH("C", C) : ""}
     ${live ? elContextH("C", C) : elContextNoCampH("C")}
    </main>
    <aside class="el-c-rail" aria-label="Operations rail">
     ${live && !openEdit ? elFilingH("C", nx) : ""}
     ${elFinanceC(C)}
     ${live ? elEndorseH("C", C) : ""}
     ${live ? elStaffH("C", C) : ""}
     ${elRecordH("C")}
    </aside>
   </div>
  </div>`;
}
