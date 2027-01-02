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
function electionsView() { const v = elVariant(), tide = typeof tideH === "function" ? tideH(G.camp, NEXTY()) : ""; return v === "C" && elLive(G.camp) ? elDesignC() : tide + (v === "A" ? elDesignA() : v === "B" ? elDesignB() : v === "C" ? elDesignC() : vE()); }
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
  return `<header class="el-ph"><div class="el-ph-t"><span class="el-kicker">${esc(kicker)}</span><h2 id="${id}-title">${esc(title)}</h2></div>${meta ? `<span class="el-ph-meta">${meta}</span>` : ""}${tone && tone !== "ok" ? `<span class="el-chip ${tone === "warn" ? "el-warn" : "el-muted"}">${esc(tone === "warn" ? "Closed" : "Open")}</span>` : ""}</header>`;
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
// The published-poll model of the player's own primary, for any office including President; null outside a contested party primary.
function elPrimPoll(C) {
  const me = G.me;
  if (C.ph !== "prim" || C.ind === me || me.aff === "I") return null;
  try { const R = pwRace(), b = pwBallot(R, pwTrue()), you = b.field.find(c => c.you), rv = b.mainOpp, smp = pwSample(R); const k = 100 / Math.max(1, 100 - b.und); return you && rv ? { you: you.sh * k, rival: rv.sh * k, und: b.und, moe: smp.moe, n: smp.n, rv: who(rv.id) || C.hop[me.p].find(x => x !== me) || null } : null; } catch (e) { return null; }
}
function elPollData(C) {
  const me = G.me;
  if (!C || !elLive(C)) return null;
  try {
    if (C.k === "pres") {
      const gp = presPoll(C);
      return { pres: true, gp, p: null, sh: gp.nat, hist: [], moe: null, opp: mainOpp(C), prim: elPrimPoll(C), genOpp: null };
    }
    const p = pollAsMe(C), pe = C.ind === me;
    const sh = C.ind ? 100 * (p.V[C.ind === me ? "I" : me.p] || 0) : cl(me.p === "D" ? p.sh : 100 - p.sh, 0, 100);
    const hist = !C.ind ? (C.hist || []).map(x => [x[0], me.p === "D" ? x[1] : 100 - x[1]]) : [];
    // In a primary the race being polled is the primary. The same published-poll model the Press tab uses (pwBallot) gives the player and the strongest
    // rival of their own party; the November matchup above is a separate, clearly labelled what-if with the player as nominee.
    const prim = elPrimPoll(C);
    const pub = C.ph === "prim" || pe ? null : pwPub(C);
    if (pub && pub.rows.length > 1) hist.splice(0, hist.length, ...pub.rows.map(x => [x.q, x.two]));
    return { pres: false, gp: null, p, sh, hist, moe: p.moe, pub, opp: mainOpp(C), genOpp: cand(C, me.p === "D" ? "R" : "D"), pe, prim };
  } catch (e) { return null; }
}
function elFilingStatusLine(nx) {
  const fl = typeof filingLeft === "function" ? filingLeft() : null;
  if (fl === 0) return `This is the last quarter to file (${filTxt(G.home,nx,filKey(kindFor(nx)))}).`;
  if (fl > 0) return `Filing closes in ${fl} quarter${fl === 1 ? "" : "s"} (${filTxt(G.home,nx,filKey(kindFor(nx)))}).`;
  if (typeof seatOffCycle === "function" && seatOffCycle() && seatNextYr()) return `Filing is open until ${filTxt(G.home,nx)} for offices on the ballot this cycle. Your state legislative seat is next up in ${seatNextYr()}.`;
  return filingOpen() ? `Filing is open until ${filTxt(G.home,nx,filKey(kindFor(nx)))}.` : `The filing deadline for the ${nx} election has passed.${filWhy(G.home,nx)}`;
}
// ---------------------------------------------------------------------------------------------------- office picker + declaration
function elOfficeCard(v, k, nx) {
  const a = avail(k, nx), lg = legal(k), vv = viab(k), o = officeFor(k), sel = CD.sel === k;
  const over = !!(G.camp && !G.camp.dead && G.camp.k === k && !inRace(G.camp));
  const run = G.run === k && a.ok && !!(G.camp && !G.camp.dead && G.camp.k === k && inRace(G.camp));
  const bar = eligP(balKey(k)), ballot = lg.ok || bar ? null : balRoute(k);
  const reason = over ? `You lost the ${PN(G.me.p)} primary${G.camp.nom[G.me.p] ? `; ${G.camp.nom[G.me.p].nm} is the nominee` : ""}.` : ballot && ballot.b.sig && !ballot.b.fee ? `${ballot.have} of ${nn(ballot.b.sig,"signature")} collected.` : lg.bar;
  const tag = over ? ["Not on the ballot", "off"] : !a.ok ? ["Not on the ballot", "off"] : ballot ? [ballot.b.sig ? (ballot.b.fee ? "Ballot access needed" : "Signatures needed") : "Filing fee needed", "sig"] : bar ? ["Barred by law", "bar"] : run ? ["Running", "run"] : [vv.lbl, vv.s >= .65 ? "run" : "off"];
  return `<button type="button" class="el-office-card${sel ? " on" : ""}" onclick="cdSel('${k}')" aria-pressed="${sel}" data-availability="${!a.ok || over ? "off-cycle" : !lg.ok ? "ineligible" : run ? "running" : "eligible"}"><span class="el-oc-top"><b>${esc(o.t)}</b>${a.ok && !over && !run && k !== "seat" ? openTag(k, nx, "el-tag st-run") : ""}<span class="el-tag st-${tag[1]}">${esc(tag[0])}</span></span><small>${esc(calTerm(G.home, k) || o.term)} · ${esc(o.el)}</small>${!a.ok || !lg.ok || over ? `<small class="el-oc-reason">${esc(!a.ok && !over ? a.why : reason)}</small>` : `<small class="el-oc-reason">${esc(vv.lbl)}${k !== "seat" ? ` · ${esc(esc(viab(k).items.length ? "build your profile before you file" : "eligible to file"))}` : " · you hold this seat"}</small>`}</button>`;
}
function elSitOutCard(v, nx) {
  const C = G.camp && !G.camp.dead ? G.camp : null, outC = elOver(C), dec = G.off >= 0 && G.me.nr;
  if (outC) return "";
  return `<button type="button" class="el-office-card el-office-none${G.run === "none" || dec ? " on" : ""}" onclick="cdAsk('none')" aria-pressed="${G.run === "none" || dec}"><span class="el-oc-top"><b>${G.off >= 0 ? "Not seeking re-election" : G.run === "none" ? "Not running" : C && !C.fl ? "End your campaign" : "Withdraw from the race"}</b><span class="el-tag st-off">${G.run === "none" || dec ? "Your decision" : C ? (C.fl ? "Withdraw" : "End campaign") : "Sit out"}</span></span><small>${dec ? `Decided in ${esc(qlab(G.me.nr.q))}: you will not run in ${G.me.nr.yr}.` : C ? (C.fl ? `Setting aside your filed campaign for the ${esc(kn(contestOffice(C)))}.` : `Ending your campaign for the ${esc(kn(contestOffice(C)))} before you file.`) : "Build your record and relationships instead."}</small></button>`;
}
function elSitOutConfirm(v) {
  if (CD.ask !== "none") return "";
  const C = G.camp && !G.camp.dead ? G.camp : null;
  return `<div class="el-confirm" role="region" aria-label="Confirm sitting out"><h3>${ic("ballot", 14)} Sitting out the ${G.off >= 0 ? seatYr() : NEXTY()} election</h3><ul>${consequences("none").map(t => `<li>${esc(t)}</li>`).join("")}</ul><div class="el-act-row"><button type="button" onclick="cdFile('none')">${C ? (C.fl ? "Withdraw and sit out" : "End campaign and sit out") : "Confirm"}</button><button type="button" class="s" onclick="cdCancel()">Not yet</button></div></div>`;
}
function elOfficeDetail(v, k, nx) {
  const o = officeFor(k), a = avail(k, nx), lg = legal(k), vv = viab(k), inc = incOf(k, nx), fld = fieldOf(k, nx), X = G.exp && G.exp.k === k && G.exp.yr === nx ? G.exp : null, open = filingOpen();
  const live = !!(G.camp && !G.camp.dead && G.camp.k === k && inRace(G.camp)), over = !!(G.camp && !G.camp.dead && G.camp.k === k && !inRace(G.camp));
  const openSeat = !!(inc && !inc.P && !willRun(inc, k, nx, G.home));
  const who2 = inc ? `${inc === G.me ? "You" : esc(inc.nm)} ${inc === G.me ? "" : `<small>(${esc(PN(inc.p))}${!(openSeat&&tlRace(inc,k,nx))&&inc.yrs != null ? `, ${servedSay(inc)} in office` : ""})</small>`}${openSeat ? ` <small>· ${tlRace(inc, k, nx) ? tlSay(inc) + ", so the seat is open" : k === "gov" || k === "pres" ? "not standing again, so the office is open" : "not seeking re-election, so the seat is open"}</small>` : ""}` : `<small>No sitting incumbent; ${k === "seat" ? "the seat is open or contested" : "an open race"}.</small>`;
  const nxy = calOn() && !a.ok ? calNext(k) : null;
  const dates = !a.ok && nxy ? `<div><span>Next election for this office</span><b>${esc(elDay(nxy))}</b></div>` : `<div><span>Filing</span><b>${filingOpen() ? `Open until ${filTxt(G.home,nx,filKey(k))}` : `Closed · ended ${filTxt(G.home,nx,filKey(k))}`}</b></div><div><span>Primary</span><b>${priTxt(G.home,nx)}</b></div><div><span>General election</span><b>${esc(elDay(nx))}</b></div>`;
  let act = "";
  if (over) {
    const nom = G.camp.nom[G.me.p], nxo = calOn() ? (typeof nextBallotYr === "function" ? nextBallotYr(k) : calNext(k)) : null;
    act = `<p class="el-lede"><b>Your campaign for this office is over.</b> ${G.camp.out === "primary" ? `You lost the ${PN(G.me.p)} primary, so you are not on the November ballot${nom ? `; ${esc(nom.nm)} is the party’s nominee` : ""}.` : "You are not on this election’s ballot."}</p><p class="el-note">${G.off >= 0 ? `You keep your ${esc(OFFN())} seat.` : noOfficeTxt()} The campaign tools are closed for this race${nxo ? `; this office is next on the ballot in ${nxo}` : ""}.</p>`;
  } else if (!a.ok) act = `<p class="el-lede">${esc(a.why)} Nothing to declare for this office this cycle.</p>`;
  else if (!lg.ok) {
    const ballot = eligP(balKey(k)) ? null : balRoute(k);
    act = `<p class="el-lede"><b>${lg.perm ? "You are barred by law from running:" : "You cannot run yet:"}</b> ${esc(lg.bar)}.</p>${ballot && balPlan(k) ? `<p class="el-note">${esc(balPlan(k))}</p>` : ""}${ballot ? `<div class="el-act-row">${ballot.b.sig ? `<button type="button" onclick="balDrive('${k}')">Collect petition signatures <small>(1 slot)</small></button>` : ""}${ballot.b.fee ? `<button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>` : ""}</div>${fundNote(k) ? `<p class="el-note">${esc(fundNote(k))}</p>` : ""}` : ""}`;
  } else if (live) act = `<p class="el-lede"><b>${k === "seat" && G.off >= 0 ? "You are defending your seat." : "You are a declared candidate."}</b> Campaigning, ads, field work, town halls and endorsements are on this tab.</p><div class="el-act-row"><button type="button" onclick="jumpCamp()">Open the campaign</button><button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button></div>`;
  else if (!open && k !== G.run) act = `<p class="el-lede">The filing deadline has passed for this year’s election.</p>`;
  else if (CD.ask === k) act = `<div class="el-confirm"><h3>${ic("ballot", 14)} Declaring for ${esc(o.t)}</h3><ul>${consequences(k).map(t => `<li>${esc(t)}</li>`).join("")}</ul><div class="el-act-row"><button type="button" onclick="cdFile('${k}')">File as a candidate</button><button type="button" class="s" onclick="cdCancel()">Not yet</button></div></div>`;
  else act = `<div class="el-act-row"><button type="button" onclick="cdAsk('${k}')">${k === "seat" && G.off >= 0 ? "Seek re-election" : "Declare candidacy"}…</button>${k !== "seat" ? `<button type="button" class="s" onclick="sound('${k}')">Sound out party leaders <small>(1 slot)</small></button><button type="button" class="s" onclick="fund()">Raise money <small>(1 slot)</small></button>` : ""}</div>${fundNote(k) ? `<p class="el-note">${esc(fundNote(k))}</p>` : ""}`;
  const okMark = x => `<li class="${x.ok ? "el-ok" : "el-no"}"><span aria-hidden="true">${x.ok ? "✓" : "✗"}</span><div><b>${esc(x.t)}</b><small>${x.need ? `${esc(String(x.have))} / ${esc(String(x.need))}` : esc(String(x.have))}${x.note ? " — " + esc(x.note) : ""}</small></div></li>`;
  const viabBars = vv.items.length ? vv.items.map(i => `<div class="el-vbar"><div><span>${esc(i.t)}</span><b>${i.need ? `${esc(String(i.have))} / ${esc(String(i.need))}` : esc(String(i.have))}</b></div><div class="el-meter"><i style="width:${Math.round(cl(i.fr || 0, 0, 1) * 100)}%"></i></div></div>`).join("") + `<small class="el-note">Nothing here is required. Experience, recognition, money and endorsements decide how voters see you.</small>` + viabAdviceH(k, "el-note") : `<small class="el-note">${k === "seat" ? "Incumbency and your record carry into the race." : ""}</small>`;
  const outlook = a.ok && typeof outlookOf === "function" ? (() => { const x = outlookOf(k, nx); return `<div class="el-fact"><span>Outlook</span><b>${esc(x.lbl)}</b><small>${esc(x.why.join("; "))}.</small></div>`; })() : "";
  return `<section class="el-panel el-detail" aria-labelledby="el-detail-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Office brief</span><h2 id="el-detail-title">${esc(o.t)}</h2></div><span class="el-ph-meta">${esc(calTerm(G.home, k) || o.term)}</span></header><p class="el-lede">${esc(a.why)}</p>${a.ok && !live && !over && open && CD.ask !== k ? sitH(k, nx, "el-lede") + foreH(k, nx, "el-lede") : ""}<div class="el-detail-grid"><div><h3 class="el-subhead">Powers of the office</h3><ul class="el-bullets">${o.pw.map(t => `<li>${esc(t)}</li>`).join("")}</ul><h3 class="el-subhead">Legal eligibility <small>not a measure of ability</small></h3><ul class="el-check">${lg.items.map(okMark).join("")}</ul><small class="el-note">${esc(o.law)}</small><h3 class="el-subhead">The race</h3><div class="el-facts"><div class="el-fact"><span>Constituency</span><b>${esc(distOf(k, nx))}</b></div>${outlook}<div class="el-fact"><span>Incumbent</span><b>${who2}</b></div>${live || over ? "" : (x => x ? `<div class="el-fact el-wide"><span>First contest</span><b>The ${esc(PN(G.me.p))} primary, about ${x.you}% to ${x.them}% if held today</b><small>${esc(x.t)}</small></div>` : "")(primAhead(k, nx))}<div class="el-fact el-wide"><span>${G.camp && G.camp.k === k && G.camp.yr === nx && !G.camp.dead ? "Current opponents" : "Potential opponents"}</span><b>${fld.length ? fld.map(x => `${esc(x.nm)} <small>(${esc(x.p)})</small>`).join(", ") : `<small>${k === "gov" || k === "pres" ? "No one has said anything yet." : "No named challengers are known yet."}</small>`}</b></div></div></div><div><h3 class="el-subhead">Political viability · <b>${esc(lg.ok ? vv.lbl : (lg.perm ? "barred by law" : "cannot run yet"))}</b></h3><div class="el-vbars">${viabBars}</div><h3 class="el-subhead">Calendar</h3><div class="el-facts el-facts-3">${dates}</div></div></div>${X ? `<div class="el-leader-reply"><h3 class="el-subhead">What party leaders told you <small>(${esc(qlab(X.q))})</small></h3>${X.rep.map(r => `<div class="el-reply"><b>${esc(r.nm)}</b> ${esc(r.t)}.</div>`).join("")}</div>` : ""}<div class="el-detail-act">${act}</div>${k === "ush" && a.ok && !live && !over && open ? houseDistrictsH(nx) : ""}</section>`;
}
function elFilingH(v, nx) {
  const C = G.camp, me = G.me, live = elLive(C), over = elOver(C);
  if (C && !C.dead && !CD.open) {
    const k = contestOffice(C);
    if (live && !C.fl) {
      const status = balRoute(C.k).ok ? "You are on course: your papers are filed for you at the deadline." : "You still need to qualify before the filing deadline.";
      return `<section class="el-panel el-filing el-ballot-card" data-filing="pending"><h2>${esc(elOfficeName(k))} · ${C.yr}</h2><p>${status}</p><div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Look at another office</button><button type="button" class="s" onclick="cdAsk('none')">End your campaign</button></div>${elSitOutConfirm(v)}</section>`;
    }
    if (!live) {
      const nom = C.nom[me.p], prim = C.out === "primary", nxo = calOn() ? (typeof nextBallotYr === "function" ? nextBallotYr(k) : calNext(k)) : null;
      return `<section class="el-panel el-filing el-ballot-card" data-filing="over"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Ballot status</span><h2>Not on the November ballot</h2></div><span class="el-chip el-muted">Closed</span></header><p class="el-lede"><b>You lost the ${PN(me.p)} primary for ${esc(elOfficeName(k))}.</b>${nom ? ` ${esc(nom.nm)} is the ${PN(me.p)} nominee.` : ""} You are not on the ballot, so the campaign tools are closed.</p><p class="el-note">${G.off >= 0 ? `You keep your ${esc(OFFN())} seat.` : noOfficeTxt()} Your record and relationships carry into the next campaign.${nxo ? ` This office is next on the ballot in ${nxo}.` : ""}</p><div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Explore another office</button></div></section>`;
    }
    const bal = C.how === "fee" ? "Campaign paid " + elMoney(C.fee || 0) + (C.pty ? " · Party paid " + elMoney(C.pty) : "") : C.how === "petition" ? "Qualified by petition" : "Filing complete";
    return `<section id="filing" class="el-panel el-filing el-ballot-card" data-filing="filed"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">${C.ph === "prim" ? "Primary ballot status" : "Ballot status"}</span><h2>${C.ph === "prim" ? "On the primary ballot" : "On the November ballot"}</h2></div><span class="el-chip el-ok">Filed</span></header><p class="el-ballot-line"><b>${esc(elOfficeName(k))}</b> · ${C.ph === "prim" ? `Primary · Q2 ${C.yr}` : esc(elDay(C.yr))} · ${esc(bal)}</p>${C.dead ? `<p class="el-note">The race is over; your record and relationships carry forward.</p>` : ""}<div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Look at another office</button>${C && !C.dead ? `<button type="button" class="s" onclick="cdAsk('none')">Withdraw from the race</button>` : ""}</div>${C && !C.dead ? `<p class="el-note el-ballot-note">${esc(setAsideTxt(k,C.fl))}</p>` : ""}${elSitOutConfirm(v)}</section>`;
  }
  const sel = CD.sel && OFC[CD.sel] ? CD.sel : G.run && G.run !== "none" && OFC[G.run] ? G.run : G.off === 2 ? "pres" : G.off === 1 ? "gov" : "seat";
  const pet = typeof grPetitionH === "function" ? grPetitionH() : "";
  return `<section class="el-panel el-filing el-filing-picker" aria-labelledby="el-filing-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Candidacy &amp; filing</span><h2 id="el-filing-title">The ${nx} election</h2></div><span class="el-chip ${filingOpen() ? "el-ok" : "el-warn"}">${filingOpen() ? "Filing open" : "Filing closed"}</span></header><p class="el-lede">Choose a path. You may explore offices freely. Eligibility, election timing and filing deadlines govern declaration; how far you get depends on the campaign you build. <b>${esc(elFilingStatusLine(nx))}</b></p>${calOn() ? `<p class="el-note">${esc(calNote(G.home))}</p>` : ""}${pet ? `<div class="el-petition">${pet}</div>` : ""}<div class="el-office-grid">${CDO.map(k => elOfficeCard(v, k, nx)).join("")}${elSitOutCard(v, nx)}</div>${C && !C.dead ? (over ? `<p class="el-note">Your campaign for the ${esc(kn(contestOffice(C)))} is over; you are not on the November ballot. Your record and relationships carry into the next race.</p>` : `<div class="el-act-row"><button type="button" class="s" onclick="cdOpen()">Back to the campaign</button><span class="el-note">${C.fl ? "Your filed campaign is still running." : "Your campaign is still running. Filing is pending."}</span></div>`) : ""}${CD.ask === "none" ? elSitOutConfirm(v) : ""}${elOfficeDetail(v, sel, nx)}</section>`;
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
const elLowAd = C => Math.min(...adTiers(C).map(t => adAmt(C, t, "nat")));
function elHeadC(C, poll) {
  const me = G.me, nx = NEXTY(), st = elStatus(C, nx), live = elLive(C), payroll = C && !C.dead ? hqPayroll(C) : 0;
  return `<header class="el-head el-head-c">${scenePaintH("campaign-hq","scene-paint el-head-art")}<button type="button" class="el-head-face" onclick="openPro(0)" aria-label="Open your own dossier">${portrait(me,150,"priority")}</button><div class="el-c-headline"><div><div class="el-overline">Campaign operations · ${nx} cycle · ${esc(sn(G.home))}</div><h1>${live ? esc(elOfficeName(C.k)) : `The ${nx} election`}</h1><p class="el-sub">${esc(me.nm)} · ${live ? elPartyName() : esc(OFF())}</p></div>${live && G.cash < elLowAd(C) ? `<div class="el-first"><p><b>First: raise money</b><small>You have ${elMoney(G.cash)}. Ads start at ${mny(elLowAd(C))}.</small></p><button type="button" onclick="fund()"${G.cap < 1 ? ' disabled data-t="Your schedule is full this quarter."' : ""}>Raise money</button></div>` : ""}<span class="el-status-pill ${st.tone === "ok" ? "is-live" : ""}"><i aria-hidden="true"></i>${esc(st.label)}</span></div>${live ? "" : `<dl class="el-c-metrics"><div><dt>Cycle</dt><dd>${nx}</dd></div><div><dt>Filing</dt><dd>${filingOpen() ? "Open" : "Closed"}</dd></div><div><dt>Schedule</dt><dd>${G.cap}/${slotMax()}</dd></div><div><dt>Campaign funds</dt><dd>${elMoney(G.cash)}</dd></div><div><dt>Quarterly payroll</dt><dd>${live || payroll ? elMoney(payroll) : "—"}</dd></div></dl>`}</header>`;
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
  const mv = (C.mv || []).map(m => `${esc(m[0])} ${sg(m[1])}`).join(" · ");
  let big, unit, sub, meter, label;
  if (d.pres) { big = d.gp.ev; unit = "EV"; label = C.ind ? "Three-way model: your electoral votes" : pr ? "If nominated: projected electoral votes for your party" : "Projected: your party’s electoral votes"; sub = `${d.gp.tossups} in toss-up states · ${d.gp.majority} to win · ${f1(d.gp.nat)}% of decided voters nationwide`; meter = cl(d.gp.ev / d.gp.total * 100, 0, 100); }
  else { big = d.pub ? `${d.pub.you}–${d.pub.opp}%` : f1(d.sh) + "%"; unit = ""; label = d.pub ? `Last published poll · ${qlab(d.pub.q)}` : C.ind ? "Three-way decided-voter model estimate" : pr ? `If you win the nomination: November polling against ${d.genOpp ? d.genOpp.nm : "the likely opponent"}` : "Polling estimate"; sub = d.pub ? `Poll of ${d.pub.n} likely voters: you ${d.pub.you}%, ${d.opp ? d.opp.nm : "your opponent"} ${d.pub.opp}%${d.pub.ind ? `, ${d.pub.indN || "the independent"} ${d.pub.ind}%` : ""}, ${d.pub.und}% undecided · ±${f1(d.pub.moe)} points per share, about ±${f1(2 * d.pub.moe)} on the lead` : C.ind ? "Three-way model · not a published poll" : `±${f1(d.moe)} points · two-party vote`; meter = cl(d.pub ? d.pub.two : d.sh, 0, 100); }
  const win = d.pub ? d.pub.lead : C.k === "pres" ? d.gp.ev >= d.gp.majority : C.ind ? d.sh >= 100 * Math.max(...Object.entries(d.p.V).filter(([k]) => k !== (pe ? "I" : me.p)).map(([, x]) => x)) : d.sh >= 50;
  let extra = "";
  if (d.pub) extra += `<p class="el-note el-est"><small><b>Campaign estimate today: ${f1(d.sh)}% of decided voters</b> (the poll works out to ${f1(d.pub.two)}%). This is the game\u2019s own model of the race now, without sampling error. It can differ from the poll because the poll was taken ${d.pub.age <= 0 ? "this quarter" : nn(d.pub.age, "quarter") + " ago"}, is a sample of ${d.pub.n} voters, and cannot see what has changed since: advertising, field work and the money each side still has to spend.</small></p>`;
  if (!C.ind && d.hist.filter(x => Number.isFinite(x[1])).length > 1) { const chartH = lineChart([{ n: "Polling", c: "#e1c17f", d: d.hist }], { min: 30, max: 70, h: 118, labels: d.hist.map(x => qlab(x[0])), title: "Polling trend" }); if (chartH && !/class="(onept|m viz-empty)"/.test(chartH)) extra += chartH; }
  if (C.prim && C.prim[me.p]) extra += `<div class="el-primary-result"><h3 class="el-subhead">${PN(me.p)} primary result</h3>${C.prim[me.p].rounds.map(r => `<div class="el-result-row"><small>${esc(r.n)}</small><span>${r.res.map(x => `${esc((who(x.id) || { nm: "?" }).nm)} ${f1(x.sh)}%`).join(" · ")}${r.drop?` <small>(${esc(dropTxt(r))})</small>`:""}</span></div>`).join("")}</div>`;
  if (C.k === "pres" && d.gp) extra += `<div class="el-battlegrounds"><h3 class="el-subhead">Battleground states</h3>${d.gp.close.map(x => `<div class="el-bg-row"><span><b>${esc(sn(x[0]))}</b> <small>${f1(C.ind ? x[1] : me.p === "D" ? x[1] : 100 - x[1])}% · ${G.S[x[0]] ? ev(G.S[x[0]]) : 3} EV</small></span><span class="el-bg-act">${campaignAdButton(C,"rec",1,d.opp,x[0],"Ads ")} ${campaignAdButton(C,"att",0,d.opp,x[0],"Attack ")}</span></div>`).join("")}</div>`;
  const whyo = C.ind ? ` See Poll Watch for all candidates and undecided voters. ${esc(why((C.k === "pres" ? shareOf(C, { st: G.home, dl: G.S[G.home].lean, poll: 1 }) : d.p).P, me.p === "D" ? 1 : -1))}` : "";
  const note = C.ind ? "" : (mv ? `Since last quarter: ${mv}${nomAsMe(C)?" (points of your primary share)":""}.` : rkStill(C));
  const expn = C.k === "pres" && typeof expLine === "function" ? " " + expLine() : "";
  return `<section id="polling" class="el-panel el-poll ${elVClass(v)}" aria-labelledby="el-poll-title">${elPanelOpen(v, "el-poll", "Where you stand", C.k === "pres" ? "National race" : "Polling", `${pr ? `<span class="el-live-dot">Polling if nominated</span>` : `<span class="el-live-dot ${win ? "is-up" : "is-down"}">${win ? "Ahead" : "Behind"}</span>`}`)}<div class="el-poll-top"><div><span class="el-kicker">${esc(label)}</span><div class="el-poll-figure"><b>${esc(big)}</b>${unit ? `<span>${esc(unit)}</span>` : ""}</div><small>${esc(sub)}</small></div><div class="el-poll-meter" role="img" aria-label="${esc(label)}: ${esc(big)}"><span style="width:${meter.toFixed(1)}%"></span><i style="left:50%"></i></div></div><p class="el-note el-poll-note">${note}${esc(expn)}${whyo ? " " + whyo : ""} Polls carry a margin of error and cannot see turnout or late deciders.</p>${extra}</section>`;
}
function elOppData(C, c, pst, pr) {
  const s = cs(C, c), w = weak(C, c), known = C.rev > 0 || (typeof HQ === "function" && HQ().pol) || c.P, st = strengths(C, c);
  return { s, w, known, st, style: (typeof STRAT !== "undefined" && STRAT[s.st]) || "campaign", standing: pr && Number.isFinite(pst[c.id]) ? f1(pst[c.id]) + "%" : "" };
}
// Head-to-head: both candidates, the gap in the polls and the time left, from numbers the game already computes. Read-only.
// The poll in one line, and the campaign estimate with its reason behind a small disclosure.
function elSureH(d, inM) {
  const p = d.pub;
  return `<small class="vs-note">Last published poll, ${qlab(p.q)}.${100 - p.you - p.opp >= 1 && 100 - p.you - p.opp < 16 ? ` ${Math.round(100 - p.you - p.opp)}% undecided.` : ""} Margin ±${f1(2 * p.moe)} on the lead.</small><details class="vs-sure" style="margin-top:6px;text-align:center"><summary style="cursor:pointer;color:#e1c17f;font-size:.8rem">How sure is this?</summary><p class="vs-note" style="margin:6px auto 0;max-width:46em;text-align:left">${inM ? "The lead is smaller than the poll\u2019s margin of error, so either side could be ahead. " : "The lead is larger than the margin of error, but about one poll in twenty still misses by more. "}Campaign estimate today: ${f1(d.sh)}% of decided voters for you (the poll works out to ${f1(p.two)}%). It can differ because it has no sampling error and counts what has happened since the poll was taken: advertising, field work and the money each side still has to spend.</p></details></div>`;
}
function elVersusH(C, d) {
  if (!C || !d || C.ind || C.dead) return "";
  const me = G.me, pr = C.ph === "prim" && C.ind !== me;
  const ph = typeof rkPhase === "function" ? rkPhase(C) : null;
  if (pr && d.prim && d.prim.rv && d.opp && d.opp !== me && Number.isFinite(d.sh)) return elPrimaryVersusH(C, d, ph);
  // Before the primary the poll is against the likely nominee of the other party, never against a rival inside the player's own party (d.opp is that rival).
  let opp = d.opp; if (pr && me.aff !== "I") { try { opp = cand(C, me.p === "D" ? "R" : "D") || null; } catch (e) { opp = null; } }
  if (!opp || opp === me || !Number.isFinite(d.sh) || (!C.ind && opp.p === me.p)) return "";
  const S = d.pub ? d.pub.two : d.sh, mine = d.pres ? d.gp.ev : d.pub ? d.pub.you : S, theirs = d.pres ? d.gp.total - d.gp.ev : d.pub ? d.pub.opp : 100 - S, tot = mine + theirs || 1, my = cl(mine / tot * 100, 0, 100);
  const r1 = x => Math.round(x * 10) / 10, /* the lead is the difference of the two figures as printed */ gap = d.pres ? Math.abs(d.gp.ev - (d.gp.total - d.gp.ev)) : d.pub ? Math.abs(d.pub.you - d.pub.opp) : Math.abs(r1(S) - r1(100 - S)), unit = d.pres ? "EV" : "points";
  const ahead = d.pres ? d.gp.ev >= d.gp.majority : S >= 50, even = gap < (d.pres ? 1 : 0.1);
  const est = !d.pub && !d.pres && Number.isFinite(d.moe) && gap <= 2 * d.moe, inM = d.pub && gap <= 2 * d.pub.moe, verdict = even ? "Dead even" : inM ? `${ahead ? "Ahead" : "Behind"} by ${f1(gap)}, but within the margin` : `${ahead ? "You lead" : esc(opp.nm.split(" ").pop()) + " leads"} by ${d.pres ? gap : f1(gap)} ${unit}`;
  const left = ph ? ph.left : null, when = ph ? `${ph.left === 0 ? "This quarter" : nn(ph.left, "quarter") + " to go"} until ${ph.target}` : "";
  const fig = (x) => d.pres ? `${x}<small> EV</small>` : `${f1(x)}<small>%</small>`;
  const side = (c, v, cls, tag) => `<button type="button" class="vs-c ${cls}" onclick="openPro(${c.id})" aria-label="Open dossier for ${esc(c.nm)}"><span class="vs-face">${portrait(c, 104)}</span><span class="vs-name">${esc(c.nm)}</span><small>${pb2(c.p)} ${esc(tag)}</small><b class="vs-fig">${fig(v)}</b></button>`;
  return `<section class="el-vs ${ahead && !even ? "is-ahead" : even ? "is-even" : "is-behind"}" aria-label="Head to head"><div class="vs-top"><span class="vs-kick">${pr ? nomSure(C) ? "The general election, as it stands" : "If you win the nomination" : "Head to head"}</span><span class="vs-when">${esc(when)}</span></div><div class="vs-row">${side(me, mine, "vs-me", "You")}<div class="vs-mid"><div class="vs-verdict${verdict.length > 24 ? " vs-long" : ""}">${verdict}</div>${d.pub && d.pub.you + d.pub.opp < 99 ? `<div class="vs-bar vs-three" role="img" aria-label="${esc(verdict)}: you ${d.pub.you}%, undecided or other ${f1(100 - d.pub.you - d.pub.opp)}%, ${esc(opp.nm)} ${d.pub.opp}%"><i class="vs-a" style="width:${d.pub.you}%"></i><i class="vs-rest" style="width:${(100 - d.pub.you - d.pub.opp).toFixed(1)}%">${100 - d.pub.you - d.pub.opp < 16 ? "" : `<em>${Math.round(100 - d.pub.you - d.pub.opp)}% undecided</em>`}</i><i class="vs-b" style="width:${d.pub.opp}%"></i><u><em>50%</em></u></div>` : `<div class="vs-bar" role="img" aria-label="${esc(verdict)}"><i class="vs-a" style="width:${my.toFixed(1)}%"></i><i class="vs-b" style="width:${(100 - my).toFixed(1)}%"></i><u></u></div>`}${d.pub ? elSureH(d, inM) : `<small class="vs-note">${d.pres ? `${d.gp.majority} electoral votes to win · ${d.gp.tossups} in toss-up states` : d.pub ? `Last published poll, ${qlab(d.pub.q)}: you ${d.pub.you}%, ${esc(opp.nm.split(" ").pop())} ${d.pub.opp}%, ${d.pub.und}% undecided; ±${f1(2 * d.pub.moe)} points on the lead. Campaign estimate today: ${f1(d.sh)}% of decided voters for you (the poll works out to ${f1(d.pub.two)}%), which can differ because it has no sampling error and counts what has happened since the poll.` : `${est ? "Close enough that either of you could be ahead. " : ""}Polling estimate, ±${f1(d.moe)} points. It cannot see turnout or late deciders.`}</small></div>`}${side(opp, theirs, "vs-opp", C.seat === opp ? "Incumbent" : pr ? "Likely rival" : "Opponent")}</div></section>`;
}
// The primary head-to-head: you and the strongest rival of your own party, from the primary poll (the model behind the Press tab and the vote),
// with its sample, margin and undecided share, and the November matchup shown below it as a conditional.
function elPrimaryVersusH(C, d, ph) {
  const me = G.me, pm = d.prim, rv = pm.rv, rest = cl(100 - pm.you - pm.rival, 0, 100), gap = Math.abs(pm.you - pm.rival), even = gap < 1;
  const ahead = pm.you >= pm.rival, last = rv.nm.split(" ").pop();
  const verdict = even ? "Too close to call" : `${ahead ? "You lead" : esc(last) + " leads"} by ${f1(gap)} points`;
  const when = ph ? `${ph.left === 0 ? "This quarter" : nn(ph.left, "quarter") + " to go"} until ${ph.target}` : "";
  const mg = 2 * pm.moe, sure = gap <= mg ? "Too close to be sure: either candidate could be ahead." : "The lead is larger than the poll’s margin of error.";
  const side = (c, v, cls, tag) => `<button type="button" class="vs-c ${cls}" onclick="openPro(${c.id})" aria-label="Open dossier for ${esc(c.nm)}"><span class="vs-face">${portrait(c, 104)}</span><span class="vs-name">${esc(c.nm)}</span><small>${pb2(c.p)} ${esc(tag)}</small><b class="vs-fig">${f1(v)}<small>%</small></b></button>`;
  const gen = d.genOpp && d.genOpp !== me ? `<p class="vs-cond">If you win the nomination, the November matchup against ${esc(d.genOpp.nm)} (${PN(d.genOpp.p)}) polls ${f1(d.sh)}% to ${f1(100 - d.sh)}% for you, ±${f1(d.moe)} points. That is a different race.</p>` : "";
  return `<section class="el-vs is-primary ${ahead && !even ? "is-ahead" : even ? "is-even" : "is-behind"}" aria-label="Primary head to head"><div class="vs-top"><span class="vs-kick">Primary standing: ${PN(me.p)} nomination</span><span class="vs-when">${esc(when)}</span></div><div class="vs-row">${side(me, pm.you, "vs-me", "You")}<div class="vs-mid"><div class="vs-verdict${verdict.length > 24 ? " vs-long" : ""}">${verdict}</div><div class="vs-bar" role="img" aria-label="${esc(verdict)}"><i class="vs-a" style="width:${pm.you.toFixed(1)}%"></i><i class="vs-rest" style="width:${rest.toFixed(1)}%"></i><i class="vs-b" style="width:${pm.rival.toFixed(1)}%"></i></div>${rest >= 1 ? `<small class="vs-note">The other candidates share ${f1(rest)}%, the dark part of the bar.</small>` : ""}<small class="vs-note">${sure}</small><details class="vs-sure"><summary>How sure is this?</summary><p class="vs-note">${pm.n} primary voters were asked. The shares count those who have decided; ${Math.round(pm.und)}% have not. The lead can be off by about ${f1(mg)} points either way, and about one poll in twenty misses by more. A poll cannot see who will turn out or decide late.</p></details></div>${side(rv, pm.rival, "vs-opp", C.seat === rv ? "Incumbent" : "Rival")}</div>${gen}</section>`;
}
function cpVersusTop() { try { const C = G.camp; return C && elLive(C) ? elVersusH(C, elPollData(C)) : ""; } catch (e) { return ""; } }
function elOpponentsH(v, C) {
  if (!C || !elLive(C)) return "";
  const me = G.me, pr = C.ph === "prim", pe = C.ind === me;
  const riv = pr ? (pe ? [cand(C, "D"), cand(C, "R")].filter(Boolean) : (C.hop[me.p] || []).filter(x => x !== me)) : [C.nom.D, C.nom.R, C.ind].filter(x => x && x !== me);
  const pst = pr ? primShares(C, C.hop[me.p], me.p) : {};
  const title = pr && !pe ? "Your rivals for the nomination" : "Your opponents";
  const body = riv.length ? riv.map(c => {
    const d = elOppData(C, c, pst, pr);
    const weakTxt = d.known ? (d.w[1] ? `Weak point: ${esc(d.w[1])}` : "No obvious weakness.") : "Weak point unknown — hold town halls or hire a pollster.";
    return `<button type="button" class="el-opp ${v === "B" ? "el-opp-row" : v === "C" ? "el-opp-matrix" : "el-opp-card"}" onclick="openPro(${c.id})"><span class="el-opp-face">${portrait(c, v === "B" ? 48 : 46)}</span><span class="el-opp-main"><span class="el-opp-name">${pb2(c.p)} ${esc(c.nm)}${C.seat === c ? ` <small>incumbent</small>` : ""}</span><small>${esc([jobSay(c), c.st && c.st !== G.home ? c.st : "", (c.hi || 0) >= 2 ? "statewide figure" : rkYears(c)].filter(Boolean).join(" · "))}</small><small>${esc(d.style)}${d.st.length ? ` · strengths: ${esc(d.st.join(", "))}` : ""} · ${weakTxt}</small></span>${d.standing ? `<span class="el-opp-standing"><b>${esc(d.standing)}</b><small>primary</small></span>` : ""}</button>`;
  }).join("") : `<p class="el-empty">${rkNoRival(pr&&!pe)}</p>`;
  return `<section id="opponents" class="el-panel el-opponents ${elVClass(v)}" aria-labelledby="el-opp-title">${elPanelOpen(v, "el-opp", "The field", title, riv.length ? `${riv.length} named` : "No rivals named")}<div class="el-opp-list">${body}</div></section>`;
}
function elActionBlocks(C) {
  const me = G.me, s = cs(C, me), opp = mainOpp(C), locks = campaignSchedule(C, s);
  const oppName = opp ? (opp.nm.split(" ")[1] || opp.nm) : "your opponent";
  const blocks = [
    { id: "push", group: "Money", title: "Final push", copy: `In election week the account goes into ads at the rush rate. Choose how much to spend; the rest stays in your campaign account for later.`, buttons: [1, .5, .25, 0].map(v => `<button type="button" class="${Math.abs(fpShare(C) - v) < .001 ? "" : "s"}" onclick="fpSet(${v})">${Math.round(v * 100)}%</button>`).join(""), meta: `${Math.round(fpShare(C) * 100)}% of funds` },
    { id: "fund", group: "Money", title: "Fundraise", copy: "Calls and dinners · 1 slot. "+rushHint()+(typeof fundViab=="function"&&fundViab(contestOffice(C))<.6?` Donors give to names they know (${Math.round(pwNid())}% know you): appearances and town halls raise recognition, and the yield follows.`:""), buttons: `<button type="button" onclick="fund()"${locks.slot}>Raise money</button>`, meta: "1 slot" },
    { id: "rec", group: "Persuasion", title: "Record ads", copy: "Builds favorability; half fades each quarter. Each button shows the expected gain in points, now → on election day.", buttons: adTiers(C).map(t => campaignAdButton(C, "rec", t, opp)).join(""), meta: "Fades each quarter" },
    { id: "att", group: "Persuasion", title: "Contrast ads", copy: `Hits ${oppName}’s weak point; backfires if none.`, buttons: adTiers(C).map(t => campaignAdButton(C, "att", t, opp)).join(""), meta: "Target the opponent" },
    { id: "field", group: "Field", title: "Field organization", copy: fieldNote(C), buttons: adTiers(C).map(t => fieldOfferButton(C,s,t)).join(""), meta: `${f1(s.gnd)} / 100 ground` },
    { id: "grass", group: "Field", title: "No-money moves", copy: "For a campaign with little money. Volunteers build ground organization; local press builds recognition. One slot each, once a quarter.", buttons: `<button type="button" class="s" onclick="volunteerDrive()"${locks.slot}>Volunteer weekend · +${f1(driveGain())} organization</button><button type="button" class="s" onclick="localPress()"${locks.slot}>Local press · +${f1(pressGain(s).dn)} recognition</button>`, meta: "1 slot each" },
    { id: "appear", group: "Schedule", title: "Appearances", copy: "A day on trail (1 slot); coverage shown.", buttons: ["u", "s", "r"].map(b => `<button type="button" class="s" onclick="appear('${b}')"${locks.slot}>${b === "u" ? "City" : b === "s" ? "Suburbs" : "Rural"} <span class="el-cov">${Math.round(s.pr[b] * 100)}%</span></button>`).join(""), meta: "Current coverage" },
    { id: "halls", group: "Schedule", title: "Town halls", copy: "1 slot: standing and concerns.", buttons: `<button type="button" class="s" onclick="outreach()"${locks.slot}>Hold town halls</button>`, meta: "Direct voter contact" },
    { id: "debate", group: "Schedule", title: "Debate preparation", copy: `${s.prep}/2 done; 1 slot each. Q3 debate.`, buttons: `<button type="button" class="s" onclick="prepDebate()"${locks.debate}>Prepare</button>`, meta: "Debates: Q3" }
  ];
  // Short on money: the moves that cost only time come first, ads last.
  if (adTiers(C)[0] === 3) { const ord = ["fund", "grass", "appear", "halls", "debate", "push", "field", "rec", "att"]; blocks.sort((x, y) => ord.indexOf(x.id) - ord.indexOf(y.id)); }
  return blocks;
}
// The campaign message chooser: one button per issue worth running on, with what it would be worth in poll points. Pure rendering; the click calls setMessage().
function elMsgH(C) {
  if (!C || C.dead) return "";
  let o; try { o = msgOpts(C); } catch (x) { return ""; }
  if (!o.length) return "";
  const lab = x => (x.sal >= .8 ? "high" : x.sal >= .5 ? "moderate" : "low") + " salience";
  const tip = x => `${ISSN[x.k]}: ${lab(x)} in this race. ${x.own > .1 ? "Your party owns the issue." : x.own < -.1 ? "The other party owns the issue." : "Neither party owns the issue."} Your record: ${x.n ? x.n + " law" + (x.n > 1 ? "s" : "") : x.e ? "effort only" : "nothing yet"}. Opponent's record: ${x.rec > .2 ? "established" : "none"}. Worth ${sg(x.pts)} points of vote share${C.msg && !x.on ? "; switching costs 0.4 points of credibility, net " + sg(x.gain) : ""}.`;
  return `<div class="el-note el-msg" role="group" aria-label="Campaign message" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><b>Run on</b>${o.map(x => `<button type="button" class="s${x.on ? " on" : ""}" aria-pressed="${x.on}" data-t="${esc(tip(x))}" onclick="setMessage('${x.k}')">${esc(x.l)} · ${sg(x.pts)} points</button>`).join("")}${C.msg ? "" : "<small>Choose the issue you want voters to hear about. It is worth more where your party owns it and you have a record.</small>"}</div>`;
}
// Re-election danger watch. Reads the same numbers the vote model uses (approval, national tide, your word, platform promises, the challenger, the published poll) and names what the player can do about each. Pure: no state changes, no random numbers.
// Basis: governors seeking re-election won 498 of 668 races, 74.6% (Rutgers Eagleton, opened 2026-12-28; 89% since 2014), so a safe incumbent has real exposure and most of it is visible.
function dangerWatch(C) {
  try {
    const me = G.me, k = contestOffice(C), def = C && (C.seat === me || (G.off >= 0 && C.seat && C.seat.P));
    if (!C || C.dead || !def) return null;
    const rows = [], add = (lv, t, a, poll, keep) => rows.push({ lv, t, a, ...(poll ? { poll: 1 } : {}), ...(keep ? { keep: 1 } : {}) });
    // The nomination comes first: a sitting officeholder can lose the primary before the general election.
    if (C.ph === "prim" && (C.hop[me.p] || []).length > 1) {
      const L = C.hop[me.p], sh = primShares(C, L, me.p), mine = sh[me.id] || 0, top = Math.max(...L.filter(x => x !== me).map(x => sh[x.id] || 0)), rv = L.filter(x => x !== me).sort((a, b) => (sh[b.id] || 0) - (sh[a.id] || 0))[0];
      add(mine >= top + 10 ? 0 : mine >= top ? 1 : 2, mine >= top ? `You lead the primary, ${f1(mine)}% to ${f1(top)}% for ${rv.nm}.` : `You trail ${rv.nm} in the primary, ${f1(mine)}% to ${f1(top)}%. Losing the nomination ends the campaign.`, mine >= top + 10 ? "" : "Win the nomination first: recognition, endorsements and appearances count in a primary.");
    }
    const ap = appr(), td = natTide(), tide = (me.p === td.pp ? -1 : 1) * td.s * (TWS[k] || .45), pr = promises().filter(x => x.st === "nothing");
    add(ap >= 55 ? 0 : ap >= 45 ? 1 : 2, `Job approval ${ap}%.`, ap >= 55 ? "" : "Laws that work and kept deals lift it; failed bills and fights pull it down.");
    if (tide <= -.6) add(tide > -1.6 ? 1 : 2, `The national tide runs against your party, about ${f1(-tide)} points in this race.`, "You cannot change it. Offset it with ground game and name recognition at home.");
    const br = (G.dl || []).filter(d => d.by === "me" && d.st === "broken" && G.n.q - (d.end != null ? d.end : d.q) <= 24);
    if (br.length) add(br.length >= 3 ? 2 : 1, `You broke your word on ${br.length} deal${br.length > 1 ? "s" : ""}, such as your promise to ${String(br[br.length - 1].t || "a colleague").replace(/[.]+$/, "")}.`, "Colleagues who were let down recruit and fund challengers. Keep the next deals you make.");
    if (pr.length) add(1, `${pr.length} platform promise${pr.length > 1 ? "s" : ""} with nothing behind ${pr.length > 1 ? "them" : "it"}: ${pr.map(x => CATS[x.k] || "an issue you named").join(", ")}.`, "A challenger can run an ad on it. "+(execOff()?"Send a request, sign an order or raise the budget":"File a bill or hold a town hall")+" on the issue before election season.");
    const op = mainOpp(C);
    if (op && C.ph !== "prim") { const so = cs(C, op), known = so.nid >= 45 || so.fav >= 8, ahead = (() => { try { return seasonStand(seasonFacts(C)).lab === "ahead"; } catch (e) { return false; } })(), strong = known && !ahead; /* a known name is a danger only when the race is close: every nominee for President is known */ add(strong ? 2 : known || so.nid >= 30 ? 1 : 0, known && ahead ? `${op.nm} is well known (${Math.round(so.nid)}%), but you are ahead.` : strong ? `${op.nm} is a strong challenger: ${Math.round(so.nid)}% know the name.` : `${op.nm} is the challenger (${Math.round(so.nid)}% know the name).`, known ? "Do not coast: fundraise, run record ads, keep the ground game up." : ""); }
    const pp = typeof pwPub === "function" ? pwPub(C) : null;
    const pre = C.ph === "prim" ? "If you win the nomination, the last November poll against the likely opponent has you " : "Last poll: ";
    if (pp) {
      const lead = pp.you - pp.rival, big = lead > 2 * pp.moe, und = pp.und > 0 ? `, ${pp.und}% undecided` : "", mg = `${pp.you}\u2013${pp.opp}${pp.ind ? `, ${pp.indN || "the independent"} ${pp.ind}%` : ""}${und}, margin \u00b1${f1(pp.moe)} on each share`;
      add(big ? 0 : lead > 0 ? 1 : 2, lead > 0 ? `${pre}ahead by ${f1(lead)} (${mg})${big ? "" : ", within the margin"}.` : `${pre}behind by ${f1(-lead)} (${mg}).`,
        !big ? "Spend where it moves the poll: ads and the ground game." : pp.und >= 5 ? `A poll is a snapshot: ${pp.und}% had not decided, and real polls in the last weeks typically miss by about 3.5 points on each candidate\u2019s share, roughly twice their stated margin, so a lead can move by about twice that.` : "A poll is a snapshot: real polls in the last weeks typically miss by about 3.5 points on each candidate\u2019s share, roughly twice their stated margin, so a lead can move by about twice that.", true);
    }
    // The debate is held as the third quarter opens, so sessions count only if they are held before then. The row says so while there is still time.
    const toDeb = (C.yr - 2027) * 4 + 2 - G.n.q, prep = cs(C, me).prep || 0;
    if (!C.sp && !C.debated && inRace(C) && !debateClosed(C) && prep < 2 && toDeb >= 1 && toDeb <= 2)
      add(1, `The debate is ${toDeb === 1 ? "next quarter" : "two quarters away"} and you have held ${prep ? "one of two" : "no"} preparation sessions.`, `${toDeb === 1 ? "This is the last quarter to prepare. " : ""}Hold ${prep ? "the second session" : "up to two sessions"} (one schedule slot each) under Debate preparation; an unprepared candidate can lose points in the poll that follows.`, false, true);
    const worst = Math.max(...rows.map(r => r.lv));
    const ranked = rows.map((r, i) => ({ ...r, i })).filter(r => r.a || r.lv || r.poll).sort((a, b) => b.lv - a.lv || a.i - b.i), must = ranked.filter(r => r.poll || r.keep);
    // The published poll is the one number the player can check the others against, and the debate has a deadline: both always stay, taking the place of the lowest-ranked other rows.
    const shown = ranked.filter(r => must.includes(r) || ranked.filter(x => !must.includes(x)).indexOf(r) < 4 - must.length);
    return { lv: worst, rows: shown, head: worst === 2 ? "In danger" : worst === 1 ? "Keep watching" : "Looking safe" };
  } catch (x) { return null; }
}
function elWatchH(C) {
  const d = dangerWatch(C); if (!d) return "";
  return `<div class="c el-watch" role="region" aria-label="Re-election watch"><h3 class="ch">${d.head === "Keep watching" ? "Re-election: what to watch" : `Re-election watch · ${esc(d.head)}`}</h3>${d.rows.length ? d.rows.map(r => `<div class="row n"><span><b>${["", "Watch", "Danger"][r.lv] || "Fine"}</b> ${esc(r.t)}${r.a ? `<br><small class="m">${esc(r.a)}</small>` : ""}</span></div>`).join("") : `<small class="m">Nothing in the numbers threatens you now. Keep the account and the schedule in order.</small>`}</div>`;
}
function elActionsH(v, C) {
  const tr = theme(), blocks = elActionBlocks(C);
  const watch = elWatchH(C);
  const trKind = tr.kind === "delivered" ? "you delivered it" : tr.kind === "tried" ? "you only tried" : "you have done nothing yet to back it up";
  const intro = `<p class="el-note el-action-note">Ad money fades with time, field work builds lasting standing, and every day on the trail keeps you from your office${C.abs ? ` (${nn(C.abs, "day")} so far)` : ""}. Message: <b>${esc(tr.t)}</b> <small>(${trKind})</small>.</p>${elMsgH(C)}`;
  const meta = `${mnyF(G.cr*1000)} in hand · ${G.cap} slot${G.cap == 1 ? "" : "s"} left`;
  if (v === "C") {
    const groups = ["Money", "Persuasion", "Field", "Schedule"], lowAd = elLowAd(C), low = G.cash < lowAd; // with no money, only what is free stands open
    const row = b => `<div class="el-op-row"><div class="el-op-copy"><b>${esc(b.title)}</b><small>${esc(b.copy)}</small></div><div class="el-op-ctl">${b.buttons}</div><small class="el-op-meta">${esc(b.meta)}</small></div>`;
    return `<section id="campaign" class="el-panel el-c-ops el-actions el-v-c" aria-labelledby="campaign-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">What you can do now</span><h2 id="campaign-title">Campaign operations</h2></div><span class="el-ph-meta">${esc(meta)}</span></header>${low ? "" : intro}<div class="el-ops-groups">${low
      ? [["fund", "halls"], ["grass", "debate"]].map(g => `<div class="el-ops-group"><div class="el-ops-rows">${g.map(id => row(blocks.find(b => b.id === id))).join("")}</div></div>`).join("")
      : groups.map(g => `<div class="el-ops-group"><h3 class="el-subhead">${g}</h3><div class="el-ops-rows">${blocks.filter(b => b.group === g && b.id !== "appear").map(row).join("")}</div></div>`).join("")}</div>${low ? elMsgH(C) + `<details class="el-fold el-money-fold"><summary><span class="el-fold-title">What money buys</span><small>Ads and paid organizers, from ${mny(lowAd)}</small></summary><div class="el-ops-rows">${["rec", "att", "field", "push"].map(id => row(blocks.find(b => b.id === id))).join("")}</div></details>` : ""}</section>`;
  }
  if (v === "B") {
    return watch + `<section id="campaign" class="el-panel el-actions el-v-b" aria-labelledby="campaign-title">${elPanelOpen(v, "campaign", "Campaign desk", "Order of business", esc(meta))}${intro}<div class="el-ledger">${blocks.map(b => `<div class="el-ledger-row"><div class="el-ledger-copy"><b>${esc(b.title)}</b><small>${esc(b.copy)}</small></div><div class="el-ledger-ctl">${b.buttons}</div><small class="el-ledger-meta">${esc(b.meta)}</small></div>`).join("")}</div></section>`;
  }
  return watch + `<section id="campaign" class="el-panel el-actions el-v-a" aria-labelledby="campaign-title">${elPanelOpen(v, "campaign", "Campaign desk", "Campaign actions", esc(meta))}${intro}<div class="el-act-grid">${blocks.map(b => `<div class="el-act-item"><div class="el-act-line"><b>${esc(b.title)}</b><span class="el-act-row">${b.buttons}</span></div><small>${esc(b.copy)}</small></div>`).join("")}</div></section>`;
}
function elBriefFoldH(v, C, pwhy, gp) {
  const brief = typeof campaignBriefH === "function" ? campaignBriefH(C, pwhy, gp) : "";
  if (!brief) return "";
  const q = G.n.q, primary = C.ph === "prim" && C.ind !== G.me, limit = primary ? (C.yr - 2027) * 4 + (typeof priQc == "function" ? priQc(C) : 1) : (C.yr - 2027) * 4 + 3, left = Math.max(0, limit - q);
  return `<details class="el-fold el-brief-fold"><summary><span class="el-fold-title">Suggested priorities</span><small>${left} quarter${left === 1 ? "" : "s"} to the ${primary ? "primary" : "general election"}</small></summary><div class="el-fold-body el-brief">${brief}</div></details>`;
}
function elStaffH(v, C) {
  const payroll = hqPayroll(C), funds = G.cash;
  const rows = Object.keys(HQN).map(r => {
    const q = hqQuote(r, C), on = !!HQ()[r], after = payroll + (on ? 0 : q.salary), can = funds + 1e-9 >= q.hire;
    return `<div class="el-role${on ? " on" : ""}"><div class="el-role-head"><b>${esc(HQN[r][0])}</b>${on ? `<span class="el-tag st-run">On staff</span>` : ""}</div><p>${esc(HQN[r][1])}</p>${hqStaffBio(r)}<dl><div><dt>Hire (one-time)</dt><dd>${elMoney(q.hire)}</dd></div><div><dt>Salary / quarter</dt><dd>${elMoney(q.salary)}</dd></div>${on ? "" : `<div><dt>Funds after hire</dt><dd>${can ? elMoney(funds - q.hire) : "Insufficient"}</dd></div><div><dt>New quarterly payroll</dt><dd>${elMoney(after)}</dd></div>`}</dl><div class="el-role-act"><button type="button" class="s" onclick="hqHire('${r}',${!on})" ${!on && !can ? "disabled" : ""}>${on ? "Let go" : "Hire — " + elMoney(q.hire)}</button>${!on && !can ? `<small class="el-note">Requires ${elMoney(q.hire - funds)} more.</small>` : !on && funds - q.hire < after ? `<small class="el-note el-warn-text">Funds remaining would not cover the next payroll.</small>` : ""}</div></div>`;
  }).join("");
  return `<section id="finances" class="el-panel el-staff ${elVClass(v)}" aria-labelledby="el-staff-title">${elPanelOpen(v, "el-staff", "Headquarters", "Campaign staff", `${elMoney(payroll)} / quarter`, payroll ? "ok" : "")}<div class="el-staff-sum"><div><span>Funds available</span><b>${elMoney(funds)}</b></div><div><span>Quarterly payroll</span><b>${elMoney(payroll)}</b></div><div><span>Annualized payroll</span><b>${elMoney(payroll * 4)}</b></div></div><p class="el-note">Hiring costs are one-time charges. Salaries are recurring each quarter. ${payroll ? `Current funds cover ${Math.floor(funds / payroll)} full payroll quarter${Math.floor(funds / payroll) == 1 ? "" : "s"} before other expenses.` : "No recurring staff expenses yet."} Unaffordable staff leave.</p>${hqForecastH(C)}<div class="el-roles">${rows}</div></section>`;
}
function elEndorseH(v, C) {
  const s = cs(C, G.me), targets = endTargets();
  const ask = targets.map(t => { const m = who(t.id); return `<div class="el-endorse-row"><div class="studio-endorser">${m?`<button class="lnk studio-endorser-face" aria-label="Open profile of ${esc(t.nm)}" onclick="openPro(${t.id})">${portrait(m,32)}</button>`:""}<span><b>${esc(t.nm)}</b><small>${esc(t.t)}${m ? "; " + esc(relLbl(m)) : ""}.</small><small><span class="${m && endYes(m) ? "el-ok-text" : "el-warn-text"}">${m ? esc(endStatus(m)) : "Unknown"}</span></small></span></div>${endAskH(C,t.id)}</div>`; }), rows = ask.length ? endFold(targets, t => ask[targets.indexOf(t)],v==="C"?2:4,v==="C"?"el-fold el-ask-fold":"") : `<p class="el-empty">No one else to ask right now.</p>`;
  return `<section id="coalition" class="el-panel el-endorse ${elVClass(v)}" aria-labelledby="el-endorse-title">${elPanelOpen(v, "el-endorse", "Coalition", "Endorsements", `${f1(s.end)} points banked`, "ok")}<p class="el-note">Friendly leaders and colleagues can add standing. ${endNote()} Close allies take no time. A refusal can cool the relationship.</p><div class="el-endorse-list">${rows}</div></section>`;
}
function elRecordH(v) {
  const me = G.me, acc = me.acc || [], pm = promises(), eff = Object.keys(me.eff || {}).filter(k => !acc.some(a => a.iss.includes(k))), first = G.off < 0 && !!me.cit && !me.held;
  const pmRows = pm.map(x => {
    const a = !first && typeof agendaOf === "function" ? agendaOf(x.k) : null;
    const status = x.st == "delivered" || a && a.t == "Delivered" ? "Fulfilled" : first ? "Campaign commitment" : a && a.t == "In progress" ? "In progress" : x.st == "tried" || a && a.t == "Stalled" ? "Not yet enacted" : "Not yet addressed";
    return `<div class="el-promise"><span>${esc((typeof RECORD_ISS !== "undefined" && RECORD_ISS[x.k]) || (typeof CATS !== "undefined" && CATS[x.k]) || x.k)}</span><b class="${status === "Fulfilled" ? "el-ok-text" : ""}">${esc(status)}</b></div>`;
  }).join("");
  return `<section id="record" class="el-panel el-record ${elVClass(v)}" aria-labelledby="el-record-title">${elPanelOpen(v, "el-record", "Your case", "The record you run on", `${Math.round(pwNid())}% recognition`, "ok")}<p class="el-lede">${first ? "You have not held office yet. Your platform describes what you intend to work on if elected." : "Voters judge your commitments alongside your legislative and public-service record."}</p>${acc.length ? acc.slice(-5).reverse().map(a => `<div class="el-record-row"><small>Enacted</small><span>${esc(a.t)}</span><small>${esc(qlab(a.q))}</small></div>`).join("") : `<p class="el-empty">No laws enacted yet.</p>`}${eff.length ? `<p class="el-note">Legislative efforts: bills on ${esc(eff.map(k => (typeof ISSN !== "undefined" && ISSN[k]) || k).join(", "))} that never became law.</p>` : ""}${pm.length ? `<h3 class="el-subhead">Platform promises</h3><div class="el-promises">${pmRows}</div>` : ""}${v === "C" ? "" : `<p class="el-note">Name recognition ${Math.round(pwNid())}%${typeof pwJob === "function" && pwJob() ? ` · job approval ${appr()}%` : ""}</p>`}</section>`;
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
  return `<section id="context" class="el-panel el-context ${elVClass(v)}" aria-labelledby="el-context-title">${elPanelOpen(v, "el-context", "Background", "The wider race", "", "")}${ladder ? `<div class="el-ladder">${ladder}</div>` : ""}${elMapFoldH(v)}${appr}${events}${log}</section>`;
}
function elContextNoCampH(v) {
  const ladder = typeof chamberLadder === "function" ? chamberLadder() : "";
  const ap = (G.apH || []).slice(-24);
  return `<section id="context" class="el-panel el-context ${elVClass(v)}" aria-labelledby="el-context-title">${elPanelOpen(v, "el-context", "Background", "The wider race", "", "")}${ladder ? `<div class="el-ladder">${ladder}</div>` : ""}${elMapFoldH(v)}${ap.length > 1 ? `<div class="el-approval"><h3 class="el-subhead">Your approval</h3>${lineChart([{ n: "Approval", c: "#d9bb81", d: ap }], { min: 0, max: 100, area: 1, labels: ap.map((_, i) => qlab(G.n.q - ap.length + 1 + i)), title: "Approval over time" })}</div>` : ""}${(G.E || []).map(e => `<div class="el-event"><h3 class="el-subhead">${esc(e[0])}</h3><p class="el-note">${esc(e[1])}</p></div>`).join("")}</section>`;
}
function elOfficialTop() { const h = typeof officialH === "function" ? officialH() : ""; return h ? `<div class="el-official">${h}</div>` : ""; }
function elFinanceC(C) {
  const live = elLive(C), payroll = C && !C.dead ? hqPayroll(C) : 0, funds = G.cash, runway = payroll > 0 ? Math.floor(funds / payroll) : null;
  return `<section class="el-panel el-c-finance el-v-c" aria-labelledby="el-finance-title"><header class="el-ph"><div class="el-ph-t"><span class="el-kicker">Your money</span><h2 id="el-finance-title">Finances</h2></div></header>${funds <= 0 && !payroll ? `<p class="el-note">You have no campaign money yet, and no staff to pay.</p>` : `<dl class="el-c-fin"><div><dt>Cash on hand</dt><dd>${elMoney(funds)}</dd></div><div><dt>Quarterly payroll</dt><dd>${live || payroll ? elMoney(payroll) : "—"}</dd></div><div><dt>Payroll runway</dt><dd>${runway == null ? "No staff cost" : runway + " quarter" + (runway === 1 ? "" : "s")}</dd></div><div><dt>Schedule slots</dt><dd>${G.cap} / ${slotMax()}</dd></div></dl>`}<p class="el-note">${live ? "Staff and advertising draw on campaign funds. A paid ad buy costs from " + `${mny(Math.min(...adTiers(C).map(t => adAmt(C, t, "nat"))))}.` : payroll ? "Retained staff are still paid. Release them below to reduce costs." : "Fundraising builds the campaign account before filing."}</p></section>`;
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
     ${live ? elBriefFoldH("A", C, pwhy, poll && poll.gp) : ""}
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
      ${live ? elBriefFoldH("B", C, pwhy, poll && poll.gp) : ""}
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
  const alone = live && C.ph === "prim" && C.ind !== me && ((C.hop || {})[me.p] || []).length < 2; // nobody to list: the primary card says so once
  return `<div class="elw el-c el-v-c">
   ${elHeadC(C, poll)}
   ${elNavH("C", live)}
   <div class="el-c-grid">
    <main class="el-c-main">
     ${elOfficialTop()}
     ${filingInMain ? elFilingH("C", nx) : ""}
     ${live && typeof rkTerrain === "function" ? `<div class="rkv el-trail">${rkTerrain(rkData())}</div>` : ""}
     ${live ? elActionsH("C", C) : ""}
     ${alone ? elWatchH(C) : ""}
     ${live ? (alone ? `<details class="el-fold el-poll-fold" id="opponents"><summary><span class="el-fold-title">The polls and the nomination</span><small>Nobody else in your party has filed</small></summary><div class="el-c-duo">${elPollH("C", C, poll)}${elPrimaryBlock(C)}</div></details>` : `<div class="el-c-duo">${elPollH("C", C, poll)}${elOpponentsH("C", C)}</div>${elPrimaryBlock(C)}`) : ""}
     ${live ? elBriefFoldH("C", C, pwhy, poll && poll.gp) : ""}
     ${live ? `<details class="el-fold el-context-fold"><summary><span class="el-fold-title">The wider race</span><small>Your caucus, the map and your approval</small></summary>${typeof tideH === "function" ? tideH(G.camp, NEXTY()) : ""}${elContextH("C", C)}</details>` : elContextNoCampH("C")}
    </main>
    <aside class="el-c-rail" aria-label="Operations rail">
     ${live && !openEdit ? elFilingH("C", nx) : ""}
     ${elFinanceC(C)}
     ${live ? elEndorseH("C", C) : ""}
     ${live ? `<details class="el-fold el-staff-fold"${typeof hqPayroll === "function" && hqPayroll(C) ? " open" : ""}><summary><span class="el-fold-title">Campaign staff</span><small>Four people you can hire</small></summary>${elStaffH("C", C)}</details>` : hqRetainedH(C)}
     ${elRecordH("C")}
     ${live && !alone ? elWatchH(C) : ""}
    </aside>
   </div>
  </div>`;
}

// ---- Centerpiece visuals (pure rendering from real state: no G changes, no rnd(), no new people) ----
function cpHeld() { return G.off == 1 ? "gov" : G.off == 2 ? "pres" : ({ 0: "seat", 3: "ss", 4: "ush", 5: "uss" })[G.off] || null; }
// ---- Shared face and place pieces (round 12). One face per person everywhere: portrait() is derived from the person's id and look,
// never from the tab. cpFace rings it with a tone; cpMapH draws the real map with the home state and the states in play marked.
// The person a line of text names, if it names anyone (earliest full name in the text); never a guess from context.
function cpNamed(text) {
  const t = String(text || ""), gv = typeof govNamed === "function" ? govNamed(t) : null; if (gv) return gv; let best = null, bi = 1e9;
  const look = m => { if (!m || !m.nm || m.nm.length <= 5) return; const i = t.indexOf(m.nm); if (i >= 0 && i < bi) { best = m; bi = i; } };
  for (const c of CHALL) for (const m of members(c)) look(m);
  const pl = G.pool || {}; for (const id in pl) look(pl[id]);
  look(G.gov); look(G.prs);
  return best;
}
// For a story or a news line: the person its title names, else (stories only) the person it is about, so the card always shows the name beside the face.
function cpTitleFace(title, fallback) { if (fallback && fallback.nm && String(title || "").includes(fallback.nm)) return { m: fallback, named: true }; const n = cpNamed(title); return n ? { m: n, named: true } : fallback ? { m: fallback, named: false } : null; }
function cpFace(m, sz, tone, label) {
  if (!m) return `<i class="cpf cpf-vac" style="width:${sz}px;height:${sz}px" title="No one yet">?</i>`;
  const t = label || m.nm || "";
  return `<span class="cpf${tone ? " cpf-" + tone : ""}" style="width:${sz}px;height:${sz}px" title="${esc(t)}" data-pid="${esc(String(m.id))}">${portrait(m, sz)}</span>`;
}
function cpMapH(play, opt) {
  opt = opt || {}; const all = play === "all", set = new Set(Array.isArray(play) ? play : []);
  const fill = id => id === G.home || all ? "#c49a3a" : set.has(id) ? "#3f8f8a" : "#223140";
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

// Where one state stands among the others, counted from the nearer end: "12th lowest of 50", never "39th highest" on one page and "12th lowest" on another. Equal values everywhere have no rank.
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
// Better or worse than the average state, with the same margin for "about average" as the Nation page (6% of the spread).
function stTone(key, me, good) { const v = Object.values(G.S).map(s => s[key]).filter(Number.isFinite), a = v.reduce((x, y) => x + y, 0) / v.length, sp = Math.max(...v) - Math.min(...v);
  return Math.abs(me - a) < sp * .06 ? "n" : (me - a) * good > 0 ? "g" : "b"; }
// The measure on which home stands furthest to the worse side of the average state, as an index; null when it is behind on none.
function stWorst(keys) { const h = G.S[G.home], g = keys.map((k, i) => { const v = Object.values(G.S).map(s => s[k]), a = v.reduce((x, y) => x + y, 0) / v.length, sp = Math.max(...v) - Math.min(...v); return [sp > 0 ? (k === "w" ? a - h[k] : h[k] - a) / sp : 0, i]; }).sort((x, y) => y[0] - x[0]);
  return g[0][0] >= .06 ? g[0][1] : null; }
function stRankSay(v, me) {
  const v2 = v.filter(Number.isFinite), up = v2.filter(x => x > me + 1e-9).length + 1, dn = v2.filter(x => x < me - 1e-9).length + 1;
  return up === 1 && dn === 1 ? "the same in every state" : `${Math.min(up, dn) === 1 ? "" : nth(Math.min(up, dn)) + " "}${dn <= up ? "lowest" : "highest"} of ${v2.length}`;
}
// A map coloured by a real per-state number (teal low, amber middle, red high), by rank, as on the Nation page, so a state never has two colors; the home state is outlined by usMap. Pure reading of G.S.
function cpValMapH(val0, fmt, label, cap, up) {
  const val = k => G.S[k] ? val0(k) : NaN;
  const ids = Object.keys(G.S).filter(k => G.S[k] && Number.isFinite(val(k))); if (ids.length < 10) return "";
  const v = ids.map(val), lo = Math.min(...v), hi = Math.max(...v), heat = rankHeat(v, !!up), col = id => heat.of(val(id));
  const svg = usMap({ fill: id => Number.isFinite(val(id)) ? col(id) : "#223140", home: G.home, small: true, labels: false, tip: id => sn(id) + (Number.isFinite(val(id)) ? ": " + fmt(val(id)) : "") });
  return `<figure class="cp-map cp-valmap" aria-label="${esc(label)}">${svg}<figcaption><strong class="cpv-t">${esc(cap.replace(/\.$/, ""))}</strong><span class="cpv-key${up ? " cpv-up" : ""}"><b>${esc(fmt(lo))}</b><i></i><b>${esc(fmt(hi))}</b></span>${esc(sn(G.home))} is ${stRankSay(v, val(G.home))}.</figcaption></figure>`;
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
// "you need 15000 valid petition signatures and have 0 signatures" becomes "First collect 15,000 petition signatures"
function cpNeed(bar) { const m = /^you need ([\d,]+) valid petition signatures/.exec(bar || ""); return m ? `First collect ${(+m[1].replace(/,/g, "")).toLocaleString("en-US")} petition signatures` : esc("First: " + String(bar || "").split(" (")[0]); }
const CPLAD = ["seat", "ss", "ush", "uss", "gov", "pres"];
const far1 = k => { try { return viab(k).s < .15; } catch (e) { return false; } };
function cpRoadH() {
  const y0 = NEXTY(), ys = Array.from({ length: 10 }, (_, i) => y0 + i), held = cpHeld(), rows = [];
  // Someone in office moves up or stays: offices below the one they hold are not their next race. A President has nowhere higher to go.
  const RK = { seat: 0, ss: 1, ush: 2, uss: 3, gov: 3, pres: 4 }, below = k => G.off >= 0 && held && RK[k] < RK[held];
  for (const k of CPLAD) {
    if (below(k)) continue;
    if (k == "ss" && G.off >= 0 && pch() != "SS" && held != "ss" && !(pch() == "SH" && G.sen.length && ltLimit())) continue; // a term-limited representative is shown the other chamber too
    if (k == "seat" && ["SS", "USH", "USS"].includes(pch())) continue;
    let o, lg, ups;
    try { o = officeFor(k); lg = legal(k); ups = ys.map(y => calNext(k, null, y) === y); } catch (e) { continue; }
    if (!o || !ups.some(Boolean)) continue;
    const exec = (G.off == 1 || G.off == 2) && k !== held && !avail(k, y0).ok && /executive office|are President|Not while you are/.test(avail(k, y0).why || ""), fixable = !exec && !lg.ok && !lg.perm && /^you need /.test(lg.bar || ""), st = k === held ? "held" : exec ? "wait" : lg.ok ? "open" : lg.perm ? "barred" : fixable ? "fix" : "wait";
    const own = k == "seat" && G.off == 0 && pch() == "SH" ? "SH" : k == "ss" && G.off == 3 ? "SS" : "", tl = st == "held" && own ? tlimOf(G.home, own) : 0;
    // years in office at each election (the same rule eligP uses): past the limit, the seat can no longer be run for
    const cap0 = tl ? ys.find(y => tlState(own, y).bar) : null, back = TLBACK[G.home] || 99;
    // barred from the first election past the limit until the state lets a former member return
    const capped = ys.map(y => cap0 != null && y >= cap0 && y < cap0 + back);
    // a governor's or President's limit counts terms won, not years: the race after the last allowed win is barred
    const wins = st == "held" && (k == "pres" || k == "gov") ? (k == "pres" ? 2 : govCap(G.home)) : 0; let had = Math.max(G.me.tm || 1, k == "pres" ? presTerms(G.me) : 0);
    if (wins) ys.forEach((y, i) => { if (!ups[i]) return; if (had >= wins) { capped[i] = true; if (k == "gov" && !govLife(G.home)) had = 0; } else had++; });
    const lim = st == "held" && (lg.perm || capped[0]);
    rows.push({ k, exec, t: o.t, ups, st, lim, capped, tl, why: st == "held" ? (lim ? "You hold this office; the law bars another term" : wins && capped.some(Boolean) ? (k == "pres" ? "You hold this office; a President can win it twice, so a second win is the last" : `You hold this office; ${esc(sn(G.home))} allows ${wins == 1 ? "one term" : "two terms"}${govLife(G.home) ? "" : " in a row"}`) : tl && capped.some(Boolean) ? `You hold this office; ${sn(G.home)} limits members to ${nn(tl,"year")}` : "You hold this office") : st == "open" ? (k === "pres" ? "Open to you: your party’s primaries decide" + (far1(k) ? ", and today it is a long shot" : "") : "Open to you") : st == "barred" ? "Barred by law" : st == "fix" ? cpNeed(lg.bar) : exec ? `Not while you are ${G.off == 2 ? "President" : "governor"}` : lg.bar ? esc("Cannot run yet: " + lg.bar.split(" (")[0]) : "Cannot run yet", full: lg.bar ? esc((st == "fix" ? "Within reach: " : "Cannot run yet: ") + lg.bar) : "" });
  }
  if (!rows.length) return "";
  // Too young today is not too young for good: from the first election the player is old enough for, the seat shows as one to qualify for.
  for (const r of rows) if (r.st == "wait" && !r.exec) try { const m = plMin(r.k) || 0, a = plAge(); if (a < m) { r.from = ys.findIndex((y, i) => r.ups[i] && (typeof ageAt == "function" && /^us[hs]$/.test(r.k) ? ageAt(r.k, y) /* Congress counts the age when the member is sworn in */ : a + (y - (filQ(G.home, y) < 0 ? 1 : 0) - Y0())) >= m); if (r.from >= 0) r.why = `From ${ys[r.from]}, when you are old enough (${m})`; } } catch (e) { /* the row keeps its plain wording */ }
  // Filing for this year's election has closed and the player is not in it: this year's races are no longer a chance, whatever the player qualifies for.
  const shut = !(G.camp && elLive(G.camp)) && !filingOpen();
  // An office far beyond what the player is known for (the Presidency needs no signatures here, so it counts as open to anybody) is not the next chance while a nearer one can be entered.
  const far = r => { if (r.st == "held") return 0; try { return viab(r.k).s < .15 ? 1 : 0; } catch (e) { return 0; } };
  const first = rows.filter(r => r.st == "open" || r.st == "fix" || (r.st == "held" && !r.lim)).map(r => ({ r, y: ys[r.ups.findIndex((u, i) => u && !(shut && i == 0) && !(r.capped && r.capped[i]))] })).filter(x => x.y).map(x => ({ ...x, far: far(x.r) })).sort((a, b) => (b.r.st == "held") - (a.r.st == "held") || a.far - b.far || a.y - b.y || CPLAD.indexOf(a.r.k) - CPLAD.indexOf(b.r.k))[0];
  const run = G.camp && elLive(G.camp) ? G.camp : null, runK = run ? contestOffice(run) : first ? first.r.k : "";
  const head = run ? `You are running for ${klObj(runK)}, ${run.yr}` : first ? `${first.r.st == "held" && first.r.ups.some((u, i) => u && ys[i] < first.y && first.r.capped && first.r.capped[i]) ? "The law bars another term now; you could run again in " + first.y : first.r.st == "held" && first.y > y0 ? "The next ten years, office by office" : `Your next ${first.r.st === "held" ? "election" : "chance"}: ${first.r.t}, ${first.y}`}` : held && rows.some(r => r.st == "held" && r.lim) ? "This is your last term: the law bars another" : "No race is open to you in the next ten years";
  const th = ys.map((y, i) => `<th scope="col" class="${i == 0 ? "now" : ""}">${y}</th>`).join("");
  const body = rows.map(r => `<tr class="cpr-${r.st}"><th scope="row">${esc(r.t)}<small>${r.why}</small></th>${r.ups.map((u, i) => `<td class="${i == 0 ? "now" : ""}">${u && shut && i == 0 && r.st != "held" ? `<i class="cp-dot cp-past" title="${esc(r.t)}, ${ys[0]}: filing has closed"></i><span class="cp-sr">Filing has closed</span>` : u ? `<i class="cp-dot cp-${r.capped && r.capped[i] ? "barred" : r.st == "held" && r.capped && r.capped.slice(0, i).some(Boolean) ? "open" : r.from >= 0 && i >= r.from ? "fix" : r.st}${r.exec ? " cp-exec" : ""}" title="${esc(r.t)}, ${ys[i]}: ${r.capped && r.capped[i] ? "term limit reached" : r.full || r.why}"></i><span class="cp-sr">${r.why}</span>` : ""}</td>`).join("")}</tr>`).join("");
  return `<section class="cp cp-road" aria-labelledby="cp-road-t"><header class="cp-road-h"><div><span class="cp-kick">The road ahead</span><h2 id="cp-road-t">${esc(head)}</h2></div>${cpMapH(runK == "pres" ? "all" : [], { zoom: runK != "pres", label: "Where your next race is held", cap: runK ? (runK == "pres" ? "A presidential race is national" : sn(G.home) + (run ? " is where you are running" : " is where you would run")) : sn(G.home) })}</header><div class="cp-scroll"><table><caption class="cp-sr">Election years for each office over the next ten years. A dot is a general election.</caption><thead><tr><td></td>${th}</tr></thead><tbody>${body}</tbody></table></div><footer class="cp-leg"><span><i class="cp-dot cp-held"></i>Your own office</span><span><i class="cp-dot cp-open"></i>Open to you</span><span><i class="cp-dot cp-fix"></i>Open once you pay or collect signatures</span>${/class="cp-dot cp-wait/.test(body) ? `<span><i class="cp-dot cp-wait"></i>Cannot run yet</span>` : ""}${/class="cp-dot cp-past/.test(body) ? `<span><i class="cp-dot cp-past"></i>Filing for ${y0} has closed</span>` : ""}<span><i class="cp-dot cp-barred"></i>Barred by law</span><small>${shut && !/class="cp-dot cp-past/.test(body) ? `Filing for ${y0} has closed. ` : ""}Money and signature rules are as of today.</small></footer></section>`;
}
function cpCareerH() {
  const ms = G.ms || [], held = cpHeld(), me = G.me, yr = x => (String(x.q).match(/\d{4}/) || [""])[0];
  // terms are grouped by office: "Governor since 2030, re-elected twice"; nominations are folded into the wins they led to
  const groups = [];
  for (const m of ms) { const w = /^Won the (.+) race$/.exec(m.t); if (!w) continue; const g = groups.find(x => x.o == w[1]); if (g) { g.n++; g.last = yr(m); } else groups.push({ o: w[1], y: yr(m), n: 1, last: yr(m) }); }
  const other = ms.filter(m => !/^Won the .+ (race|nomination)/.test(m.t) && !/nomination for/.test(m.t)).slice(-2);
  const nodes = groups.map((g, i) => `<li class="cp-past"><i class="cp-dot cp-held"></i><time>${i == 0 ? (!me.cit && +g.y > 2027 ? "Won " : "Began ") : ""}${g.y}</time> <span><b>${esc(g.o.replace(/^(?:state )?legislative(?: seat)?$/, "State legislature").replace(/^governor[’']s$/i, "Governor").replace(/^presidential$/i, "President"))}</b>${g.n > 1 ? `, re-elected ${g.n - 1 == 1 ? "once" : g.n - 1 == 2 ? "twice" : (g.n - 1) + " times"}` : ""}</span></li>`);
  for (const m of other) nodes.push(`<li class="cp-past"><i class="cp-dot cp-held"></i><time>${esc(m.q)}</time> <span>${esc(m.t)}</span></li>`);
  nodes.push(`<li class="cp-now"><span class="cp-face">${portrait(me, 44)}</span><time>Now</time> <span><b>${esc(typeof OFFN === "function" ? OFFN() : "Your office")}</b></span></li>`);
  if (nodes.length < 2) return ""; // nothing behind the player yet: the header already names the office and the next election
  let nx = "";
  if (held) { const y = calNext(held, null, NEXTY()); if (y) nx = `<li class="cp-next"><i class="cp-dot cp-open"></i><time>Election Day ${y}</time> <span>${esc(officeFor(held).t)}</span></li>`; }
  else { const y = ["seat", "gov", "ush", "uss", "pres"].map(k => { try { return calNext(k, null, NEXTY()); } catch (e) { return null; } }).filter(Boolean).sort()[0]; if (y) nx = `<li class="cp-next"><i class="cp-dot cp-open"></i><time>${y}</time> <span>The next general election</span></li>`; }
  return `<section class="cp cp-career" aria-label="Your career"><ol class="cp-tl">${nodes.join("")}${nx}</ol></section>`;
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
  const rm = Math.round(E.rm * 100), pos = Math.max(0, Math.min(100, rm / 30 * 100)), tone = rm < 8 ? "bad" : rm < 15 ? "thin" : "ok";
  const gauge = `<div class="cpe-gauge" role="img" aria-label="Spare capacity ${rm} percent of the summer peak; planners want 15 to 20 percent"><div class="cpe-band" style="left:50%;width:16.7%"></div><div class="cpe-mark cpe-${tone}" style="left:${pos}%"></div></div><div class="cpe-ticks"><span>0</span><span>15–20% wanted</span><span>30%</span></div>`;
  const mx = Math.max(4, ...pj.map(j => (j.st == "permit" ? j.tp + (j.tb || 0) : j.tb) / 4));
  const rows = pj.map(j => { const q = (j.st == "permit" ? j.tp + (j.tb || 0) : j.tb), y = Math.max(.5, Math.round(q / 4 * 10) / 10), pp = j.st == "permit" ? Math.round(j.tp / Math.max(1, q) * 100) : 0;
    return `<li><span class="cpe-nm"><i style="background:${ENC[j.src]}"></i>${esc(j.nm)}</span><span class="cpe-track"><b style="width:${Math.round(y / mx * 100)}%"><u style="width:${pp}%"></u></b></span><span class="cpe-y" style="white-space:nowrap">${nn(y,"year")}</span><small>${f1(j.gw)} GW · ${usdM(j.cost)} · ${j.st == "permit" ? "in permitting, " + en107Dur(j.tp) + " left" : "under construction"}${j.lit > 0 ? " · court delay: " + en107Dur(j.lit) : ""}${j.ov > .1 ? " · " + Math.round(j.ov * 100) + "% over budget" : ""}</small></li>`; }).join("");
  return `<section class="cp cp-energy" aria-label="The grid at a glance"><div><h3>Capacity by source · ${f1(tot)} GW with what is coming</h3><div class="cpe-cap" role="img" aria-label="${esc(have.map(([k, v]) => ENN[k] + " " + f1(v) + " GW").join(", "))}">${seg}</div><div class="cpe-leg">${leg}</div></div>
  <div class="cpe-gaugebox"><h3>Spare capacity at the summer peak</h3>${gauge}<p class="cpe-verdict"><b>${rm}% spare.</b> ${rm < 15 ? "That is under the 15 to 20 percent planners want." : rm > 20 ? "That is above the 15 to 20 percent planners want." : "That is inside the 15 to 20 percent planners want."}</p></div>
  ${cpValMapH(k => G.S[k].en && G.S[k].en.p, v => f1(v) + "¢", "Retail electricity price by state", "Retail electricity price per kWh.")}
  <div class="cpe-pipe"><h3>${pj.length ? "When new plants open" : "No plant is being permitted or built"}</h3>${pj.length ? `<ul>${rows}</ul><div class="cpe-scale" aria-hidden="true"><span></span><span class="cpe-track">${Array.from({ length: Math.floor(mx) + 1 }, (_, i) => `<u style="left:${(i / mx * 100).toFixed(1)}%">${i ? i + (i === 1 ? " year" : " years") : "Now"}</u>`).join("")}</span></div><p class="cpe-note">Each bar runs to the day the plant opens: gold is permitting, blue is construction. Delays can add to these times. Once permitted, wind and solar take one to two years, gas two to three, nuclear most of a decade.</p>` : ""}</div></section>`;
}
// ---- Drafting: the verdict on an analysed bill before you file it: what it costs, who wins and loses, who would vote for it.
const JAIM = ["jus", "prison", "sent", "mand", "decrim", "divert"];
function cpAims(P, A, B) {
  const has = ks => P.some(p => ks.includes(p.t)), pc = (a, b) => (b / Math.max(1e-9, a) - 1) * 100, o = [];
  if (has(JAIM) && A.jx && B.jx) o.push(["Violent crime", pc(A.jx.O.v, B.jx.O.v), "%", -1], ["Property crime", pc(A.jx.O.p, B.jx.O.p), "%", -1], ["People locked up", pc(jsum(A.jx.inm), jsum(B.jx.inm)), "%", 0], ["Arrested again after prison", (B.jx.rr - A.jx.rr) * 100, "points", -1]);
  if (has(["rentcap", "housing"]) && A.ec && B.ec) o.push(["Rents", pc(A.ec.hs.rt, B.ec.hs.rt), "%", -1], ["Private home building", pc(A.ec.hs.bd, B.ec.hs.bd), "%", 1]);
  return o;
}
function cpDraftH() {
  if (typeof DR == "undefined" || !DR || !DR.P || !DR.P.length || !DR.A || !DR.B) return "";
  const A = DR.A, B = DR.B, h = G.S[G.home], fed = DR.fed;
  const net = provFin(DR.P, h, fed).reduce((a, x) => a + x.v, 0);
  const grp = (A.ec && B.ec) ? B.ec.hh.map((z, c) => [QN5[c], (z.disp / Math.max(1, A.ec.hh[c].disp) - 1) * 100]) : [];
  const mx = Math.max(.5, ...grp.map(x => Math.abs(x[1])));
  const bars = grp.map(([n, v]) => { const w = Math.round(Math.abs(v) / mx * 50), up = v >= 0;
    return `<li><span>${esc(n)}</span><span class="cpd-axis"><b class="${up ? "up" : "dn"}" style="${up ? "left:50%" : "right:50%"};width:${w}%"></b></span><span class="${+v.toFixed(1) === 0 ? "m" : up ? "up" : "dn"}">${+v.toFixed(1) === 0 ? "0%" : sg(+v.toFixed(1)) + "%"}</span></li>`; }).join("");
  // A bill too small to move a statewide number says so, and never prints a signed zero ("-0.0", "+0.0k").
  const small = grp.length > 0 && grp.every(x => Math.abs(x[1]) < .05) && ["u", "w", "pov"].every(k => Math.abs(B[k] - A[k]) < .05), perRes = h.pop > 0 ? Math.abs(net) / (fed ? natPop() : h.pop) : 0;
  const V = small ? `<div class="cpd-v cpd-n"><small>Unemployment, pay, poverty</small><b>No visible change</b><small>too small to move ${fed ? "national" : "statewide"} numbers</small></div>` : [["Unemployment", "u", "pts", 1, -1], ["Average pay", "w", "k", 1, 1], ["Poverty", "pov", "pts", 1, -1]].map(([l, k, u, d, g]) => { const v = B[k] - A[k], r = +v.toFixed(d), ok = r === 0 ? "n" : (v * g > 0 ? "g" : "b");
    return `<div class="cpd-v cpd-${ok}"><small>${l}</small><b>${r === 0 ? "No change" : (r > 0 ? "+" : "−") + (u == "k" ? "$" + Math.round(Math.abs(r) * 1000).toLocaleString("en-US") : Math.abs(r).toFixed(d))}</b><small>${r === 0 ? "" : u == "pts" ? "points " : "a year "}in two years</small></div>`; }).join("");
  // What the bill itself is about: a crime bill shows crime and prisons, a housing bill rents and building, so neither ends at "No visible change".
  const aim = cpAims(DR.P, A, B), aims = aim.map(([l, v, u, g]) => { const r = +v.toFixed(1), z = Math.abs(r) < .1; return `<div class="cpd-v cpd-${z ? "n" : v * g > 0 ? "g" : g ? "b" : "n"}"><small>${l}</small><b>${z ? "No change" : (r > 0 ? "+" : "−") + Math.abs(r).toFixed(1) + (u == "%" ? "%" : "")}</b><small>${z ? "" : u == "%" ? "" : u + " "}in two years</small></div>`; }).join("");
  const mem = introOpts().length > 0, ch = DR.ch;
  let vote = "";
  if (ch) { const lean = bi(DR.P), VER = {}; VER[ch] = DR.P; const b = { id: DR.bid, p: DR.P, sp: { id: 0, p: G.me.p }, i: bi(DR.P), def: fed ? 0 : stat(h, DR.P) / rev(h), ver: VER }, w = whip(b, ch), pc = Math.round(w.yy / Math.max(1, w.tot) * 100);
    vote = `<div class="cpd-vote"><small>${mem ? "If it came to a vote today" : "Practice count: if the " + esc(CHN[ch]) + " voted today"}</small><div class="cpd-bar" role="img" aria-label="${w.yy} of ${w.tot} would vote Yea"><i style="width:${pc}%"></i><u></u></div><b>${w.yy} of ${w.tot} would vote Yea</b><small>${w.yy * 2 > w.tot ? "Enough to pass today." : "Not enough to pass today."} ${(n => n > 0 ? `${w.yy - n} look solid; the other ${n} ${n === 1 ? "is" : "are"} only leaning that way. ` : "")(w.yy - cntN(members(ch), b, DR.P).yf)}Members can still change their minds. The bill ${lean < -.25 ? "leans left" : lean > .25 ? "leans right" : "sits near the center"}.</small>${DR.P.length > 1 && typeof splitNoteH == "function" ? splitNoteH(b, ch, DR.P) : ""}</div>`; }
  return `<section class="cp cp-draft" aria-label="What this bill would do"><div class="cpd-cost ${net > 0 ? "dn" : "up"}"><small>${fed ? "Federal" : "State"} budget, each year</small><b>${net > 0 ? "Costs " : net < 0 ? "Raises " : "Neutral "}${net ? usdM(Math.abs(net)) : ""}</b>${B.cutT > A.cutT + .005 ? `<small class="dn">Unfunded: forces ${f1((B.cutT - A.cutT) * 100)}% program cuts</small>` : `<small>${DR.fund && DR.fund.reserve ? "Paid from the reserve" : (net > 0 ? `Paid from the ${fed ? "federal" : "state"} budget` : `Added to the ${fed ? "federal" : "state"} budget`)}</small>`}</div>
  <div class="cpd-win"><small>Who gains and who pays (disposable income, two years on)</small>${small ? `<p class="m">Too small to move ${fed ? "national" : "statewide"} numbers: no income group changes by as much as 0.05%.${perRes >= .005 ? ` The ${net > 0 ? "cost" : "revenue"} is about ${perRes < 1 ? "$" + perRes.toFixed(2) : "$" + Math.round(perRes)} per ${fed ? "person in the country" : "resident"} a year.` : ""} ${fed ? "It reaches only the programs and people it names." : aim.length ? "What it changes is listed below." : "Its effect is local, for the people and places it names."}</p>` : bars ? `<ul>${bars}</ul>` : `<p class="m">No household breakdown for this bill.</p>`}</div>
  <div class="cpd-side"><div class="cpd-vitals">${aims}${V}</div>${vote}</div>${dfReady() && !DRC ? `<p class="cpd-next"><button type="button" onclick="dfReview()">Continue to filing</button><small>You see one last check before it is filed.</small></p>` : ""}</section>`;
}
function cpSpark(vals, w, h) {
  const v = vals.filter(Number.isFinite); if (v.length < 2) return "";
  const lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
  const pts = v.map((x, i) => `${(i / (v.length - 1) * w).toFixed(1)},${(h - 2 - (x - lo) / sp * (h - 4)).toFixed(1)}`).join(" ");
  const last = pts.split(" ").pop().split(",");
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="3" fill="currentColor"/></svg>`;
}
// Economy: four vital signs from the model's own quarterly history, each with its direction since last quarter.
let ECI = -1, ECIS = "";
const ECT = [["Real growth", 2, 1], ["Inflation", 3, 0], ["Unemployment", 4, -1], ["Fed policy rate", 5, 0]];
const ecPct = v => f1(v).replace("-", "−") + "%";
// What the head of each Economy page shows: the state its own numbers, the budget page its two totals, the nation the four vital signs. Each measure: name, values by quarter, wording, good direction,
// the smallest span worth filling the chart with (so a change of a tenth never looks like a cliff), one plain sentence, and a goal line where there is one. Pure: it only reads.
function cpEconSrc(sub) {
  const n = G.n, F = G.F || {}, h = G.S[G.home], w = h.why || {};
  if (sub === "st") {
    const now = [h.u, h.w, h.pop, h.pov, h.h], R = (h.hist || []).slice(-60), H = R.length ? R : [now], q = H.map((_, i) => n.q - H.length + 1 + i), col = i => H.map(r => r[i]), d = h.u - n.u, same = Math.abs(d) < .1, yr = Math.max(0, R.length - 5), up = R.length > 1 && h.u - R[yr][0] >= .4; // up: at least 0.4 points within a year
    const pay = Math.abs(h.rwg || 0) < .05 ? "buys the same as a year ago" : `buys ${f1(Math.abs(h.rwg))}% ${h.rwg > 0 ? "more" : "less"} than a year ago`;
    // Headline, chart, map and button speak about the same measure: the other three get a headline of their own, against the average state.
    const av = k => { const v = Object.values(G.S).map(s => s[k]); return v.reduce((a, x) => a + x, 0) / v.length; }, aw = av("w"), ap = av("pov"), ah = av("h"), cmp = (k, a, L) => stTone(k, h[k], 1) === "n" ? L[1] : h[k] < a ? L[0] : L[2];
    const heads = [, [cmp("w", aw, ["Pay is below the average state’s", "Pay is about the average state’s", "Pay is above the average state’s"]), `The average worker earns $${f1(h.w)}k a year here, $${f1(aw)}k in the average state.`],
      [cmp("pov", ap, ["Less poverty than the average state", "Poverty is about the average state’s", "More poverty than the average state"]), `${f1(h.pov)}% of people are poor here, ${f1(ap)}% in the average state.`],
      [cmp("h", ah, ["Homes cost less than in the average state", "Homes cost about what they do elsewhere", "Homes cost more than in the average state"]), `A typical home costs ${f1(h.h)} years of income here, ${f1(ah)} in the average state.`]];
    // the same measure in the average state, quarter by quarter, where every state kept as many quarters
    const all = Object.values(G.S).map(s => (s.hist || []).slice(-60)), mean = i => R.length > 1 && all.every(x => x.length === R.length) ? R.map((_, k) => all.reduce((a, x) => a + x[k][i], 0) / all.length) : null;
    return { q, at: up ? 0 : stWorst(["u", "w", "pov", "h"]), vs: [0, 1, 3, 4].map(mean), heads, kick: sn(G.home) + "’s economy now", t: up ? "Unemployment is rising here" : same ? "Unemployment matches the nation" : (d < 0 ? "Lower" : "Higher") + " unemployment than the nation", s: `${f1(h.u)}% here${up ? `, up from ${f1(R[yr][0])}% in ${qlab(q[yr])}` : ""}. It is ${f1(n.u)}% in the whole country.`,
      T: [["Unemployment", col(0), ecPct, -1, 1, w.u || "", , "u"], ["Average pay", col(1), v => "$" + f1(v) + "k", 1, 2, `The average worker’s pay ${pay}.`, , "w"], ["Poverty", col(3), ecPct, -1, 1, `${f1(h.hd || 0)}% of households struggle to pay for basics.`, , "pov"], ["Home price", col(4), v => f1(v) + "× income", 0, .6, "How many years of income a typical home costs.", , "h"]] };
  }
  const R = (n.hist || []).slice(-60), H = R.length ? R : [[n.q, 0, n.gg, n.inf, n.u, n.r, n.mr, F.def || 0, F.dpt || 0]], q = H.map(r => r[0]), col = i => H.map(r => r[i]);
  if (sub === "fed") { const gap = F.out.tot - F.rev.tot;
    return { q, kick: "The federal budget now", t: gap > 0 ? `Washington borrows ${Math.round(gap / F.out.tot * 100)} cents of every dollar it spends` : "Washington takes in more than it spends", s: `It takes in ${bn(F.rev.tot)} a year and spends ${bn(F.out.tot)}. It owes ${bn(F.debt)} in all.`,
      T: [["Deficit", col(7), ecPct, -1, 1, "What Washington borrows in a year, as a share of everything the country produces."], ["Debt", col(8), ecPct, -1, 6, "Everything Washington owes, as a share of what the country produces in a year."]] }; }
  const vd = cpEconVerdict(H.slice(-12), n.rec);
  // the chart opens on what the headline says: a recession on growth, prices above the goal on inflation
  return { q, at: n.rec || Math.round(n.gg * 10) / 10 < 0 ? 0 : Math.round(n.inf * 10) / 10 > 2 ? 1 : undefined, kick: "The U.S. economy now", t: vd[0], s: vd[1], T: [["Real growth", col(2), ecPct, 1, 1.5, "How much more the country makes than a year ago, after prices are taken out."], ["Inflation", col(3), ecPct, 0, 1, "How fast prices are rising. The Federal Reserve aims for 2%.", 2], ["Unemployment", col(4), ecPct, -1, 1, "People who want a job and have none, out of everyone working or looking."], ["Fed policy rate", col(5), ecPct, 0, 1, `The Federal Reserve sets it. Loans follow: a mortgage now costs ${f1(n.mr)}%.`]] };
}
// The measure that moved most for its size opens the page; a flat line tells the player nothing.
const cpEconPick = (T, at) => at != null ? at : T.map((t, i) => [Math.abs(Math.max(...t[1]) - Math.min(...t[1])) / t[4], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1];
// Before the first quarter ends there is no line to draw. A state's figure is set against the lowest and highest state and the average; the national pages say what each figure is.
function cpEconFirstH(S, T, mean) {
  const soon = `<p class="cp-econ-first">The chart over time starts when this quarter ends.</p>`;
  if (!T[7]) return `<dl class="cp-econ-mean">${S.T.map(x => `<div${x === T ? ' class="on"' : ""}><dt>${esc(x[0])}</dt><dd>${esc(x[5])}</dd></div>`).join("")}</dl>${soon}`;
  const L = Object.keys(G.S).map(k => [k, G.S[k][T[7]]]).filter(x => Number.isFinite(x[1])).sort((a, b) => a[1] - b[1]), top = L[L.length - 1], avg = L.reduce((a, x) => a + x[1], 0) / L.length;
  const rows = [[`Lowest: ${sn(L[0][0])}`, L[0][1]], [sn(G.home), T[1][0], "me"], T[7] === "u" && !mean ? ["The whole country", G.n.u, "avg"] : ["Average of the 50 states", avg, "avg"], [`Highest: ${sn(top[0])}`, top[1]]].sort((a, b) => a[1] - b[1]);
  return `<figure class="cp-econ-vs"><figcaption>${esc(T[0])}: ${esc(sn(G.home))} is ${stRankSay(L.map(x => x[1]), T[1][0])}</figcaption>${rows.map(([l, x, c]) => `<div class="ev-r ${c || ""}"><span>${esc(l)}</span><i><b style="width:${Math.max(2, x / (top[1] || 1) * 100).toFixed(1)}%"></b></i><em>${T[2](x)}</em></div>`).join("")}</figure><p class="cp-econ-say">${esc(T[5])}</p>${soon}`;
}
// One large chart of the chosen measure over the stored quarters. Pure: it reads the recorded history and draws, nothing else.
function cpEconChartH(i, src) {
  const S = src || cpEconSrc(typeof ESUB === "undefined" ? "ov" : ESUB), T = S.T[i] || S.T[0], v = T[1], note = `<p class="cp-econ-say"><b>${esc(T[0])}.</b> ${esc(T[5])}</p>`;
  if (v.length < 2) return cpEconFirstH(S, T);
  const goal = T[6], vs = S.vs && S.vs[i] || null, all = [...v, ...(goal == null ? [] : [goal]), ...(vs || [])], a = Math.min(...all), b = Math.max(...all), sp = Math.max(b - a, T[4]), mid = (a + b) / 2, lo = a >= 0 && (mid - sp / 2 <= 0 || a < b * .5) ? 0 : mid - sp / 2, hi = lo + (lo ? sp : Math.max(b, T[4])), W = 680, Hh = 210, L = 74, R = 88, Tp = 16, Bt = 30;
  const X = k => L + k / (v.length - 1) * (W - L - R), Y = x => Tp + (1 - (x - lo) / (hi - lo)) * (Hh - Tp - Bt);
  const pts = v.map((x, k) => `${X(k).toFixed(1)},${Y(x).toFixed(1)}`).join(" ");
  const grid = [hi, (lo + hi) / 2, lo].map(g => `<line x1="${L}" x2="${W - R}" y1="${Y(g).toFixed(1)}" y2="${Y(g).toFixed(1)}" stroke="#ffffff30" stroke-dasharray="4 5"/><text x="${L - 8}" y="${(Y(g) + 4).toFixed(1)}" text-anchor="end" fill="#e6edf3" font-size="13">${T[2](g)}</text>`).join("");
  const xs = [...new Set(v.length < 5 ? v.map((_, k) => k) : [0, Math.floor((v.length - 1) / 2), v.length - 1])].map(k => `<text x="${X(k).toFixed(1)}" y="${Hh - 8}" text-anchor="${k == 0 ? "start" : k == v.length - 1 ? "end" : "middle"}" fill="#e6edf3" font-size="13">${esc(qlab(S.q[k]))}</text>`).join("");
  const last = v.length - 1, gl = goal == null ? "" : `<line x1="${L}" x2="${W - R}" y1="${Y(goal).toFixed(1)}" y2="${Y(goal).toFixed(1)}" stroke="#7fd0c4" stroke-width="2"/><text x="${W - R + 8}" y="${(Y(goal) + (Math.abs(Y(goal) - Y(v[last])) < 20 ? 22 : 4)).toFixed(1)}" fill="#7fd0c4" font-size="13">goal ${T[2](goal)}</text>`;
  const yv = vs && Y(vs[last]), near = vs && Math.abs(yv - Y(v[last])) < 20, vsL = vs ? `<polyline class="cp-vs" points="${vs.map((x, k) => `${X(k).toFixed(1)},${Y(x).toFixed(1)}`).join(" ")}" fill="none" stroke="#9fb4c6" stroke-width="2.5" stroke-dasharray="7 6"/><text class="cp-vs-t" x="${(X(last) + 12).toFixed(1)}" y="${(near ? yv + (yv >= Y(v[last]) ? 20 : -14) : yv + 4).toFixed(1)}" fill="#c9d6e2" font-size="12.5">average</text>` : "";
  return `<svg class="cp-bigchart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${esc(T[0])} over the last ${v.length} quarters, now ${esc(T[2](v[last]).replace("%", " percent"))}">${grid}${gl}${xs}${/* the ground under the line is filled only where it starts at zero: on a cut scale it would make a small change look like a mountain */lo === 0 ? `<polygon points="${L},${Hh - Bt} ${pts} ${X(last).toFixed(1)},${Hh - Bt}" fill="#d9b25f" opacity=".16"/>` : ""}${vsL}<polyline points="${pts}" fill="none" stroke="#f0d28a" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>${v.map((x, k) => v.length > 16 && k !== last ? "" : `<circle cx="${X(k).toFixed(1)}" cy="${Y(x).toFixed(1)}" r="${k === last ? 6 : 3.5}" fill="#f0d28a"><title>${esc(qlab(S.q[k]))} / ${esc(T[2](x))}</title></circle>`).join("")}<text x="${(X(last) + 12).toFixed(1)}" y="${(Y(v[last]) + 5).toFixed(1)}" fill="#fff" font-size="16" font-weight="700">${T[2](v[last])}</text></svg>${note}
    <details class="econ-series"><summary>Quarterly figures</summary>
      <table><caption>${esc(T[0])}</caption><tbody>${v.map((x,k) =>
        `<tr><th scope="row">${esc(qlab(S.q[k]))}</th><td>${esc(T[2](x))}</td></tr>`
      ).join("")}</tbody></table>
    </details>`;
}
// The state page's map shows the measure its chart shows.
const cpEconMapH = T => T && T[7] ? cpValMapH(k => G.S[k][T[7]], T[2], T[0] + " by state", ({ u: "Unemployment rate", w: "Average pay", pov: "Poverty rate", h: "Home price" })[T[7]] + " by state.", T[7] === "w") : "";
function cpEconSet(i) {
  ECI = i; if (typeof ESUB !== "undefined" && ESUB === "st") { const m = document.querySelector(".cp-econ .cp-econ-map"); if (m) m.innerHTML = cpEconMapH(cpEconSrc("st").T[i]); } const c = document.getElementById("cp-econ-chart"); if (c) c.innerHTML = cpEconChartH(i);
  const go = document.querySelector(".cp-econ .cp-econ-go"), SS = cpEconSrc(typeof ESUB === "undefined" ? "ov" : ESUB), gk = SS.T[i], hd = SS.heads && SS.heads[i] || [SS.t, SS.s], ht = document.getElementById("cp-econ-t"), hs = document.querySelector(".cp-econ .cp-verdict-sub"); if (ht) ht.textContent = hd[0]; if (hs) hs.textContent = hd[1]; if (go) { go.dataset.k = gk && gk[7] || ""; go.textContent = billForSay(go.dataset.k); }
  document.querySelectorAll(".cp-econ .cp-tile").forEach((b, k) => { b.setAttribute("aria-pressed", k == i ? "true" : "false"); b.classList.toggle("on", k == i); });
}
// The verdict is arithmetic on the national figures, not a rating: "In recession" while the game's own recession label is on (natRec in macro.js, the one the briefing reads), else "Growing" or "Shrinking" by the sign of growth; inflation is set against
// the Federal Reserve's stated 2 percent longer-run goal (federalreserve.gov/faqs/economy_14400.htm, read 2026-12-28), and unemployment
// against the game's own recent quarters. No other real-world threshold is used. See docs/research/economy-verdict.md.
function cpEconVerdict(H, rec) {
  const r = H[H.length - 1], g = r[2], inf = r[3], u = r[4], us = H.map(x => x[4]);
  const gw = rec ? "In recession" : Math.round(g * 10) / 10 < 0 ? "Shrinking" : "Growing", iw = Math.round(inf * 10) / 10 > 2 ? "inflation above the Fed’s 2% goal" : "inflation at or under the Fed’s 2% goal";
  const uw = us.length < 4 ? "" : u >= Math.max(...us) - 1e-9 ? `unemployment is the highest in ${us.length} quarters` : u <= Math.min(...us) + 1e-9 ? `unemployment is the lowest in ${us.length} quarters` : "";
  const low = Math.min(...H.slice(-5).map(x => x[4])), up = u - low, why = !rec || Math.round(g * 10) / 10 < 0 ? "" : up >= .5 ? ` It counts as a recession because unemployment has climbed ${f1(up)} points from its low of the past year, even though output is still growing.` : " Output is growing again, but the recession is not over until that lasts two quarters in a row.";
  return [`${gw}, ${iw}`, `Real growth ${f1(g)}%, inflation ${f1(inf)}%, unemployment ${f1(u)}%${uw ? "; " + uw : ""}.${why} National figures.`];
}
// Economy: the verdict, the measures to switch between, one large chart, and the state map (or the budget's two sides), from the model's own quarterly history.
function cpEconH() {
  const sub = typeof ESUB === "undefined" ? "ov" : ESUB, S = cpEconSrc(sub);
  const at = ECIS === sub && ECI >= 0 && ECI < S.T.length ? ECI : cpEconPick(S.T, S.at);
  const tiles = S.T.map(([l, v, say, good, span, , , key], k) => {
    const now = v[v.length - 1], d = v.length > 1 ? now - v[v.length - 2] : 0, step = say(now).replace(/[\d.]+/, f1(Math.abs(d))).replace(/^−/, "").replace("%", " points");
    const dir = Math.abs(d) < 0.05 ? "flat" : d > 0 ? "up" : "down", tone = v.length < 2 && key && sub === "st" ? stTone(key, now, good || -1) : !good || dir == "flat" ? "n" : (d * good > 0 ? "g" : "b");
    return `<button type="button" class="cp-tile cp-t-${tone}${k == at ? " on" : ""}" aria-pressed="${k == at}" onclick="ECIS='${sub}';cpEconSet(${k})"><span class="cp-tl-l">${l}</span><b>${say(now).replace(/ (income)$/,' <span class="cp-tl-u">$1</span>')}</b><span class="cp-tl-d">${sub === "fed" ? "of the economy" + (v.length < 2 ? "" : ". ") : ""}${v.length < 2 ? (key ? stRankSay(Object.values(G.S).map(s => s[key]), now).replace(/^[a-z]/, c => c.toUpperCase()) : "") : dir == "flat" ? "About the same" : `<span aria-label="${dir == "up" ? "Up" : "Down"} ${step} since last quarter">${dir == "up" ? "▲" : "▼"} ${step}</span>`}</span></button>`;
  }).join("");
  const side = sub === "st" ? cpEconMapH(S.T[at]) : sub === "fed" ? fiscalBalanceH(G.F.rev.tot, G.F.out.tot, G.F.gdp) : cpValMapH(k => G.S[k].u, v => f1(v) + "%", "Unemployment by state", "Unemployment rate by state.");
  return `<section class="cp cp-econ cp-econ-${sub}" aria-labelledby="cp-econ-t"><header><span class="cp-kick">${esc(S.kick)}${S.T[at][1].length > 1 ? " · arrows show the change from last quarter" : ""}</span><h2 id="cp-econ-t">${esc((S.heads && S.heads[at] || [S.t])[0])}</h2><p class="cp-verdict-sub">${esc((S.heads && S.heads[at] || [0, S.s])[1])}</p>${introOpts().length ? `<button type="button" class="cp-econ-go" data-k="${(S.T[at] || [])[7] || ""}" onclick="billForGo(this.dataset.k)">${esc(billForSay((S.T[at] || [])[7]))}</button>` : ""}</header><div class="cp-econ-main"><div class="cp-tiles" role="group" aria-label="Choose what the chart shows" style="--n:${S.T.length}">${tiles}</div><div id="cp-econ-chart" class="cp-econ-chart">${cpEconChartH(at, S)}</div></div><div class="cp-econ-map">${side}</div></section>`;
}
// Executive: every department on one board: its head, and how well it is performing.
function cpExecH() {
  if (!G.ex) return ""; const l = exLv() || "S", L = ags(l) || []; if (!L.length) return "";
  const avg = Math.round(L.reduce((s, a) => s + (a.perf || 0), 0) / L.length);
  const cells = L.map(a => {
    const h = headOf(a), p = Math.round(a.perf || 0), tone = p < 40 ? "b" : p < 60 ? "w" : "g", nm = agNm(l, a.id).replace("State Department of ", "").replace("Department of ", "");
    return `<div class="cp-ag" role="listitem"><span class="cp-ag-f">${h ? cpFace(h, 76, tone) : `<i class="cp-vac" title="No confirmed head">?</i>`}</span><span class="cp-ag-t"><b>${esc(nm)}</b><small>${h ? esc(h.nm) : "Acting head only"}</small></span><span class="cp-ag-bar cp-t-${tone}" role="img" aria-label="Performance ${p} of 100"><i style="width:${p}%"></i></span><span class="cp-ag-n">${p}</span></div>`;
  }).join("");
  return `<section class="cp cp-exec" aria-labelledby="cp-exec-t"><header class="cp-road-h"><div><span class="cp-kick">The administration</span><h2 id="cp-exec-t">How the departments are performing: ${avg} of 100 on average</h2></div>${l === "S" ? cpMapH([], { zoom: true, label: "The state you govern", cap: sn(G.home) }) : cpMapH("all", { label: "The nation you govern", cap: "The whole Union" })}</header><div class="cp-ags" role="list">${cells}</div></section>`;
}
// People: a constellation. You are the centre; the closer someone sits, the stronger the tie. Warm ties are teal, cold ones red.
// The same scale as the list below: 15 and up is friendly, 15 below zero is wary; the people in between are on their way there.
const cpTieW = m => { const v = trustValue(m.rel).replace(/^Trust /, ""); return (m.rel >= 15 ? "Friendly " : m.rel > 0 ? "Warming " : m.rel <= -15 ? "Wary " : "Cooling ") + v; };
function cpCircleH() {
  const all = []; for (const c of CHALL) for (const m of members(c)) if (m && m.id && !m.P && Number.isFinite(m.rel)) all.push(m);
  const close = all.filter(m => m.rel >= 5).sort((a, b) => b.rel - a.rel || a.id - b.id), strained = all.filter(m => m.rel <= -3).sort((a, b) => a.rel - b.rel || a.id - b.id);
  if (close.length + strained.length < 3) return "";
  const step = Math.max(1, Math.floor(close.length / 8)), pick = [...strained.slice(0, 6), ...close.filter((_, i) => i % step === 0).slice(0, 8)].sort((a, b) => b.rel - a.rel || a.id - b.id);
  const W = 760, H = 300, cx = W / 2, cy = H / 2;
  const dots = pick.map((m, i) => {
    // height is capped so a strained tie on the outer ring keeps its face and its name inside the chart
    const wi = pick.filter(z => z.rel > 0), k = wi.indexOf(m), r = m.rel > 0 ? 58 + (wi.length > 1 ? k / (wi.length - 1) : 0) * 62 : 150 + Math.min(10, -m.rel) * 1.2, ang = i * 2.399963 + 0.4, x = cx + Math.cos(ang) * r * 2.1, y = cy + Math.sin(ang) * Math.min(r, 118) * .98, warm = m.rel > 0;
    const last = cpShort(m);
    return `<g class="cp-n ${warm ? "w" : "c"}" tabindex="0" role="button" aria-label="${esc(m.nm)}, ${warm ? "warm" : "cold"} tie ${m.rel > 0 ? "+" : "−"}${Math.abs(Math.round(m.rel))}" onclick="openPro(${m.id})" onkeydown="if(event.key==='Enter')openPro(${m.id})"><line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/><foreignObject x="${(x - 15).toFixed(1)}" y="${(y - 15).toFixed(1)}" width="30" height="30">${cpFace(m, 30, warm ? "g" : "b", m.nm)}</foreignObject><text x="${x.toFixed(1)}" y="${(y + 23).toFixed(1)}" text-anchor="middle">${esc(last)}</text><title>${esc(m.nm)} (${m.p}): ${warm ? "warm" : "cold"} tie ${trustValue(m.rel)}</title></g>`;
  }).join("");
  return `<section class="cp cp-circle" aria-labelledby="cp-circle-t"><header><span class="cp-kick">Your circle</span><h2 id="cp-circle-t">${nn(close.length,"person leans","people lean").replace(/^1 /,"One ")} your way and ${strained.length?nn(strained.length,"leans","lean"):"nobody leans"} away.</h2></header><div class="cp-ties" role="group" aria-label="The people who stand out">${[...pick.filter(m => m.rel > 0).slice(0, strained.length ? 7 - Math.min(2, strained.length) : 7), ...pick.filter(m => m.rel <= 0).slice(-2)]/* one row; the map holds the rest */.map(m => `<button type="button" class="cp-tie ${m.rel > 0 ? "w" : "c"}" onclick="openPro(${m.id})" aria-label="${esc(m.nm)}, ${m.rel > 0 ? "warm" : "cold"} tie">${cpFace(m, 40, m.rel > 0 ? "g" : "b", m.nm)}<b>${esc(cpShort(m))}</b><small>${cpTieW(m)}</small></button>`).join("")}</div><details class="cp-ties-map"><summary>Show as a map</summary><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Relationship map"><ellipse cx="${cx}" cy="${cy}" rx="340" ry="138" class="cp-ring"/><ellipse cx="${cx}" cy="${cy}" rx="250" ry="102" class="cp-ring"/><ellipse cx="${cx}" cy="${cy}" rx="140" ry="58" class="cp-ring"/>${dots}<circle cx="${cx}" cy="${cy}" r="14" class="cp-me"/><text x="${cx}" y="${cy + 32}" text-anchor="middle" class="cp-me-t">You</text></svg><small class="cp-foot">The ${pick.length} people who stand out among legislators: the warmest and the coldest toward you. Select a name to open their profile. Teal is warm; red is cold.</small></details></section>`;
}
// The career in one sentence, from every milestone the game recorded, not only those the chart has room for.
// Careers saved before the fix hold a November loss for a race the player left in the primary. Leave that second loss out: the primary is the loss.
const msTrue = ms => ms.filter(m => { const y = /^lost[a-z]+(\d{4})$/.exec(String(m.k || "")); return !y || !ms.some(p => /^primlose/.test(String(p.k || "")) && String(p.q).endsWith(y[1])); });
// The career list and the milestones both note an election or a departure. Where a milestone already says it, the career entry is the same event and is left out.
const carTrue = car => (car || []).filter(x => { const t = String(x.t), ms = msTrue(G.ms || []), at = (re, d) => ms.some(m => { const q = /Q([1-4])\s+(\d{4})/.exec(String(m.q)); return re.test(String(m.k || "")) && q && Math.abs((+q[2] - 2027) * 4 + +q[1] - 1 - x.q) <= d; });
  if (/^Lost the .+ primary for /.test(t)) return !at(/^primlose/, 0);
  if (/^Lost the \d{4} race for /.test(t)) return !at(/^primlose/, 3) && !at(/^lost/, 0);
  if (/^Elected: /.test(t)) return !at(/^won/, 0);
  return !(/^Left office after /.test(t) && at(/^left/, 1)); });
// The last quarter in office. Leaving at a term limit writes no line in the record, so the count of service is read: it turns over with the next quarter,
// and until then a stint that is still counting means the player has only just left, whatever an older entry says.
function cprLast(s) { return !s ? null : s.run > 0 ? G.n.q : s.lq != null ? s.lq - 1 : null; }
function cprStory(ms) {
  ms = msTrue(ms);
  const say = t => /nomination/i.test(t) ? "" : /^Won\b/i.test(t) ? "w" : /^Lost\b.*primary/i.test(t) ? "p" : /^Lost\b/i.test(t) ? "l" : /^(Left|Out of) office/i.test(t) ? "o" : /became chair/i.test(t) ? "c" : "";
  const ev = ms.map(m => say(m.t)).filter(Boolean); if (!ev.length) return "No race has been won or lost yet";
  const runs = []; for (const e of ev) { const r = runs[runs.length - 1]; if (r && r.k === e) r.n++; else runs.push({ k: e, n: 1 }); }
  const W = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], num = n => W[n] || String(n);
  const part = (k, n) => k === "w" ? (n === 1 ? "one election win" : num(n) + " election wins") : k === "p" ? (n === 1 ? "a lost primary" : num(n) + " lost primaries") : k === "l" ? (n === 1 ? "a defeat" : num(n) + " defeats") : k === "o" ? "out of office" : (n === 1 ? "a committee chair" : num(n) + " committee chairs");
  const count = k => ev.filter(e => e === k).length;
  const t = runs.length <= 4 ? runs.map(r => part(r.k, r.n)).join(", then ") + (runs.length === 1 && runs[0].k === "w" ? " so far" : "") : ["w", "p", "l"].filter(count).map(k => part(k, count(k))).join(", ").replace(/, ([^,]*)$/, " and $1");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
// A name in the small space of a chip: the initial tells two people with one last name apart.
const cpShort = m => { const P = String(m.nm || "").trim().split(/\s+/), l = P.pop() || ""; return P.length ? P[0][0] + ". " + l : l; };
// History: how you have been rated, with your milestones planted on the line.
// History: the career as a timeline. The approval line runs through the stored quarters; each milestone the game recorded stands on it
// with your portrait at the age you were then (the same face, aged by the look system). Pure reading of G.apH, G.ms and the player's look.
// A new career has no wins or losses to draw yet, so the page opens on its first chapter: the first day, the promises filed, and what comes next.
const cpFresh = () => G.off >= 0 && (G.yrs || 0) < 4 && cprStory(G.ms || []) === "No race has been won or lost yet";
// Somebody who has never held office and never run: the page opens on who they are and the way in, not on an empty chart.
const cpNewcomer = () => !!(G.me.cit && !G.me.held && G.off < 0) && cprStory(G.ms || []) === "No race has been won or lost yet";
const ri = n => `<i class="cpf-ic" aria-hidden="true">${ic(n, 22)}</i>`; // a step on the road, drawn
function cpNewcomerH() {
  const me = G.me, P = G.plat || [], age = typeof ageOf == "function" ? ageOf(me) : null, nid = typeof pwNid == "function" ? Math.round(pwNid()) : null, el = calendar().find(e => e.k == "elect"); // every career opens in the first quarter of 2027
  const ny = typeof enterYr == "function" ? enterYr("seat") : null, inn = G.camp && inRace(G.camp);
  return `<section class="cp cp-first" aria-labelledby="cp-first-t"><div class="cpf-day"><button type="button" class="lnk cpf-face" onclick="openPro(0)" aria-label="Open your own dossier">${portrait(me, 168)}</button><div><span class="cp-kick">Your life so far</span><h2 id="cp-first-t">${esc(me.nm)}, ${me.cit == 2 ? "community organizer" : "private citizen"}</h2><p>${esc(sn(G.home))}${age != null ? `, age ${age}` : ""}. You have not held office yet.${nid != null ? ` ${nid}% of voters know your name.` : ""}</p></div></div>
  <div class="cpf-card"><h3>What you stand for</h3>${P.length ? `<ul>${P.map(k => `<li><b>${esc(CATS[k][0].toUpperCase() + CATS[k].slice(1))}</b></li>`).join("")}</ul><p>These become your promises on the day you take office.</p>` : `<p>You have not chosen your issues yet. You can choose up to three once you hold office.</p>`}</div>
  <div class="cpf-road"><h3>The road ahead</h3><ol><li class="done">${ri("home")}<b>You began</b><small>${esc(qlab(0))}</small></li><li class="now">${ri("star")}<b>${inn ? "You are running" : "Make your name in the district"}</b><small>Today, ${esc(qlab(G.n.q))}</small></li>${inn ? "" : `<li>${ri("draft")}<b>File to run</b><small>${ny ? `For the ${ny} election` : "When a seat is on the ballot"}</small></li>`}${el ? `<li>${ri("ballot")}<b>${ny || inn ? "Your first election day" : "General election"}</b><small>${esc(el.lab === "this quarter" ? "This quarter" : /November \d{4}/.exec(el.t) ? /November \d{4}/.exec(el.t)[0] : el.lab)}</small></li>` : ""}</ol></div></section>`;
}
// What is being written now: the player's own bill and where it stands, or the empty first page.
function cpfNowH() {
  const b = G.bills.filter(x => x.sp && x.sp.id === 0 && !x.req && CHN[x.ch] && ["committee", "calendar"].includes(x.st)).pop();
  const desk = (G.off === 1 || G.off === 2) && !b ? G.bills.filter(x => x.st === "exec" && x.lvl === exLv() && !x.req) : [];
  if (desk.length) return `<div class="cpf-now"><p>${desk.length === 1 ? "One bill is on your desk" : `${nn(desk.length, "bill")} are on your desk`}. The first one you sign starts your record.</p><button type="button" onclick="XGV.sg=true;tab='Executive';render()">Read ${desk.length === 1 ? "the bill" : "the bills"}</button></div>`;
  if (!b) return G.off >= 0 && !(G.me.laws || 0) ? `<div class="cpf-now"><p>Nothing is written here yet. The first line is yours.</p></div>` : "";
  return `<div class="cpf-now"><p>“${esc(b.t)}” is ${b.st === "calendar" ? "on the calendar of" : "in committee in"} the ${esc(CHN[b.ch])}.</p><button type="button" onclick="CHV='${b.ch}';G.foc=${b.id};tab='Legislature';render()">See who supports it</button></div>`;
}
function cpFirstH() {
  if (cpNewcomer()) return cpNewcomerH();
  if (!cpFresh()) return "";
  const me = G.me, q0 = Math.max(0, G.n.q - Math.round((G.yrs || 0) * 4)), P = G.plat || [], age = me.age0 != null ? me.age0 + Math.floor(q0 / 4) : null;
  const D = me.dst, ch = pch(), face = portrait(Object.assign(Object.create(me), { agx: age != null ? age : undefined }), 168);
  const kk = G.off == 1 ? "gov" : G.off == 2 ? "pres" : ({ 0: "seat", 3: "ss", 4: "ush", 5: "uss" })[G.off], y = kk && typeof calNext == "function" ? calNext(kk) : null, eq = y ? (y - 2027) * 4 + 3 : null, left = eq != null ? eq - G.n.q : null;
  const next = calendar().filter(e => e.k !== "elect" && e.k !== "review").slice(0, 2);
  const mine = [...G.bills, ...G.done].filter(b => b.sp && b.sp.id == 0 && !b.req), law = mine.find(b => b.st == "law");
  const step = law ? "" : mine.length ? "Get a bill of yours signed" : G.off == 1 || G.off == 2 ? (G.me.xr || []).some(x => x.k == "s" || x.k == "o") ? "Get a request of yours made law" : "Sign your first law" : "Write your first bill";
  const rd = ri, qOf = s => { const m = /^Q(\d) (\d{4})$/.exec(String(s)); return m ? (+m[2] - 2027) * 4 + (+m[1] - 1) : -1; }, past = msTrue(G.ms || []).filter(m => qOf(m.q) >= q0).slice(-2);
  // what the first quarters hold so far, each a count the game already keeps
  const votes = Object.keys(me.vr || {}).length, M = ch ? members(ch) : [], same = M.filter(m => m.p === me.p).length, sofar = G.n.q === q0 ? [ch ? ["Your chamber", `${M.length} seats`] : null, ch && me.aff !== "I" ? ["Your party", `${same}, ${same * 2 > M.length ? "the majority" : "the minority"}`] : null, D && D.nm && Number.isFinite(me.dl) ? ["Your district leans", Math.abs(me.dl) < 1 ? "Neither way" : `${me.dl > 0 ? "Democratic" : "Republican"} by ${f1(Math.abs(me.dl))}`] : null].filter(Boolean) : [["Job approval", typeof appr == "function" ? Math.round(appr()) + "%" : ""], ch ? ["Bills you filed", mine.length || "None yet"] : null, ch && votes ? ["Roll calls cast", votes] : null].filter(x => x && x[1] !== "");
  return `<section class="cp cp-first" aria-labelledby="cp-first-t"><div class="cpf-day"><button type="button" class="lnk cpf-face" onclick="openPro(0)" aria-label="Open your own dossier">${face}<span class="cpr-plate"><b>${esc(me.nm)}</b><em>${esc(G.off === 2 ? "President" : OFF())}</em></span></button><div><span class="cp-kick">${G.n.q > q0 ? "You took office in" : "Your first day ·"} ${esc(qlab(q0))}</span><h2 id="cp-first-t">${G.n.q > q0 ? `${esc(me.nm)}, ${nn(G.n.q - q0, "quarter")} in office` : `${esc(me.nm)} takes office`}</h2><p>${esc(G.off === 2 ? "President of the United States" : OFF())}${G.home && G.off !== 2 ? ", " + esc(sn(G.home)) : ""}${age != null ? G.n.q > q0 ? `, now ${me.age0 + Math.floor(G.n.q / 4)}` : `, at ${age}` : ""}.${ch && D && D.nm ? ` You speak for ${esc(D.nm)}.` : ""}</p>${sofar.length ? `<dl class="cpf-sofar">${sofar.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>` : ""}${cpfNowH()}</div></div>
  <div class="cpf-card"><h3>What you promised</h3>${P.length ? `<ul>${P.map(k => { const a = agendaOf(k); return `<li><b>${esc(CATS[k][0].toUpperCase() + CATS[k].slice(1))}</b><span class="cpf-t cpf-${a.c}">${esc(a.t)}</span></li>`; }).join("")}</ul><p>Voters judge you on these. ${G.off == 1 || G.off == 2 ? "Ask for a law" : "File a bill"} on one to start it.</p>${ch ? `<button type="button" onclick="tab='Draft';render()">Draft a bill</button>` : ""}` : `<p>You have filed no platform. The Office page lets you choose up to three promises.</p>`}</div>
  <div class="cpf-road"><h3>The road ahead</h3><ol><li class="done">${rd("office")}<b>You took office</b><small>${esc(qlab(q0))}</small></li>${past.map(m => `<li class="done">${rd(/bill|law/i.test(m.t) ? "laws" : /^Won/.test(m.t) ? "ballot" : "star")}<b>${esc(m.t)}</b><small>${esc(m.q)}</small></li>`).join("")}${G.n.q > q0 || step ? `<li class="now">${rd(step ? "quill" : "star")}<b>${step || "You are here"}</b><small>${G.n.q > q0 && step ? "Your next step" : `Today, ${esc(qlab(G.n.q))}`}</small></li>` : ""}${next.map(e => `<li>${rd("clock")}<b>${esc(e.t)}</b><small>${esc(e.lab === "this quarter" ? "This quarter" : e.lab)}</small></li>`).join("")}${left != null && left >= 0 ? `<li>${rd("ballot")}<b>Your first re-election</b><small>November ${y}, ${left === 0 ? "this quarter" : nn(left, "quarter") + " away"}</small></li>` : ""}</ol></div></section>`;
}
function cpRecordH() {
  const A = (G.apH || []).slice(-28); if (A.length < 3 || cpFresh()) return ""; // the first year is told by the road above; a line of three points says nothing yet
  const never = !!(G.me.cit && !G.me.held); // nobody rates the work of someone who never held office, so there is no approval line to draw
  const n = A.length, q0 = G.n.q - (n - 1), LO = Math.max(0, Math.floor((Math.min(...A) - 3) / 10) * 10), HI = LO + Math.max(20, Math.ceil((Math.max(...A) + 2 - LO) / 10) * 10); // at least 20 points tall: a change of two points must not look like a climb
  const held = typeof pwJob == "function" && !!pwJob(), live0 = held && typeof appr == "function" ? Math.round(appr()) : null;
  const qOf = s => { const m = /^Q(\d) (\d{4})$/.exec(String(s)); return m ? (+m[2] - 2027) * 4 + (+m[1] - 1) : null; };
  // out of office the line stops at the last quarter served: the election that was lost, or the quarter the player left
  const off = held || never ? null : msTrue(G.ms || []).filter(m => /^(Lost|Left|Out of)\b/.test(m.t)).map(m => qOf(m.q)).filter(q => q != null).pop() ?? null, lq = held || never ? null : cprLast(G.me.sv);
  const offQ = off == null ? lq : lq == null ? off : Math.max(off, lq), end = offQ == null ? n : Math.max(1, Math.min(n, offQ - q0 + 1)), out_ = new Set((G.apO || []).map(q => q - q0)), seen = i => i < end && !out_.has(i), S_ = A.slice(0, end).filter((_, i) => seen(i)), S = S_.length ? S_ : A.slice(0, end), live = live0 != null ? live0 : Math.round(S[S.length - 1]), lo = Math.min(...S), hi = Math.max(...S);
  const X = i => i / (n - 1) * 100, Y = v => (1 - (v - LO) / (HI - LO)) * 100;
  const runs = []; for (let i = 0, on = 0; i < end; i++) { if (!seen(i)) { on = 0; continue; } if (!on) runs.push([]); on = 1; runs[runs.length - 1].push(`${X(i).toFixed(2)},${Y(A[i]).toFixed(2)}`); }
  const ticks = []; for (let v = LO; v <= HI; v += HI - LO > 20 ? 10 : 5) ticks.push(v);
  const years = A.map((_, i) => i).filter(i => (q0 + i) % 4 === 0 && i < n - 1 || i === 0 && q0 % 4 < 3).map(i => `<u class="cpr-y" style="--x:${X(i).toFixed(2)}%">${2027 + Math.floor((q0 + i) / 4)}</u>`).join("") + `<u class="cpr-y cpr-now" style="--x:100%">Now</u>`;
  const grid = ticks.map(v => `<i class="cpr-g" style="--f:${(Y(v) / 100).toFixed(3)}"><b>${Math.round(v)}%</b></i>`).join("");
  const marks = [];
  for (const m of msTrue(G.ms || []).slice().sort((x, y) => qOf(x.q) - qOf(y.q))) { const q = qOf(m.q), i = q - q0; if (!(i >= 0 && i < n)) continue; const p = marks[marks.length - 1];
    if (p && p.i === i) { p.t += "; " + m.t.replace(/^(Won|Lost|Out|Left)\b/, c => c.toLowerCase()); if (/^Won|^Lost/.test(m.t) && !/^Won|^Lost/.test(p.t)) p.w = m.t; } else marks.push({ i, q, t: m.t, ql: m.q }); } // one marker per quarter
  if (marks.length > 10) marks.splice(0, marks.length - 10);
  if (!marks.some(m => m.i === 0)) marks.unshift({ i: 0, q: q0, t: (G.apH || []).length > n || (G.ms || []).some(m => qOf(m.q) < q0) ? "The chart starts here" : held && (G.apH || []).length <= n && Math.abs(q0 - Math.max(0, G.n.q - Math.round((G.yrs || 0) * 4))) <= 1 ? "After your first quarter" : "First approval reading", ql: qlab(q0) });
  const need = Math.max(2, (n - 1) * .2), ends_ = [-99, -99, -99]; let row = 0, rows = 1; // a label is about a fifth of the narrowest plot wide
  const mk = marks.map(m => {
    const gap = m === marks[marks.length - 1] ? need * 1.4 : m === marks[0] ? 0 : need, free = ends_.findIndex(e => m.i - e >= gap); row = free >= 0 ? free : ends_.indexOf(Math.min(...ends_)); ends_[row] = m === marks[0] ? m.i + need * .4 : m.i; rows = Math.max(rows, row + 1);
    const age = G.me && G.me.age0 != null ? G.me.age0 + Math.floor(m.q / 4) : null, said = m.w || m.t, tone = /^Won/i.test(said) ? "w" : /^Lost|Defeat/i.test(said) ? "l" : "n";
    const face = typeof portrait == "function" && G.me ? portrait(Object.assign(Object.create(G.me), { agx: age != null ? age : undefined }), 64) : "";
    const ends = m === marks[0] || m === marks[marks.length - 1], badge = tone == "w" ? "✓" : tone == "l" ? "✕" : /\b(bill|law|budget)\b/i.test(said) ? ic("laws", 16) : "★";
    const ek = m === marks[0] || (m === marks[marks.length - 1] && X(m.i) < 9) ? " cpr-first" : m === marks[marks.length - 1] && X(m.i) > 40 ? " cpr-last" : ""; // the last label reads to the left only where there is room to its left
    const roomy = !ek && X(m.i)>20 && X(m.i)<80 && marks.every(other=>other===m || Math.abs(X(other.i)-X(m.i))>=32);
    return `<div${roomy ? " data-roomy" : ""} class="cpr-mk cpr-${tone} cpr-r${row}${ek}" style="--x:${X(m.i).toFixed(2)}%;--yf:${(Y(A[m.i]) / 100).toFixed(3)}"><span class="cpr-face${ends ? "" : " cpr-badge"}">${ends ? face : `<i aria-hidden="true">${badge}</i>`}</span><b>${esc(m.ql)}${age != null ? " · age " + age : ""}</b><span class="cpr-t">${esc(m.t)}</span><i class="cpr-ln" aria-hidden="true"></i></div><i class="cpr-pt cpr-${tone}" style="--x:${X(m.i).toFixed(2)}%;--yf:${(Y(A[m.i]) / 100).toFixed(3)};--r:${row}"></i>`;
  }).join("");
  // what the career line does not say: the promises still open and what comes next
  const plat = held && !cpFresh() ? (G.plat || []).map(k => [k, agendaOf(k)]) : [], ahead = held && !cpFresh() ? calendar().filter(e => e.k !== "review").slice(0, 3) : [];
  const foot = plat.length || ahead.length ? `<div class="cpr-foot">${plat.length ? `<div class="cpf-card"><h3>What you promised</h3><ul>${plat.map(([k, a]) => `<li><b>${esc(CATS[k][0].toUpperCase() + CATS[k].slice(1))}</b><span class="cpf-t cpf-${a.c}">${esc(a.t)}</span></li>`).join("")}</ul>${pch() && !cpfNowH().includes("<button") && plat.some(([k, a]) => /not started/i.test(a.t)) ? `<button type="button" onclick="tab='Draft';render()">Draft a bill</button>` : ""}</div>` : ""}${ahead.length ? `<div class="cpr-next"><h3>The road ahead</h3><ul>${ahead.map(e => `<li><b>${esc(e.t)}</b><small>${esc(e.lab === "this quarter" ? "This quarter" : e.lab)}</small></li>`).join("")}</ul></div>` : ""}</div>` : "";
  return `<section class="cp cp-record${cpFresh() ? " cp-new" : ""}${never ? " cp-never" : ""}${marks.length === 1 && !never ? " cp-quiet" : ""}" aria-labelledby="cp-rec-t">${cpFresh() || never ? "" : `<button type="button" class="lnk cpr-poster" onclick="openPro(0)" aria-label="Open your own dossier">${portrait(G.me, 190, "priority")}<span class="cpr-plate"><b>${esc(G.me.nm)}</b><em>${esc(G.off === 2 ? "President" : G.off >= 0 ? OFF() : "Out of office")}</em></span></button>`}<header><h2 id="cp-rec-t">${never && cprStory(G.ms || []) === "No race has been won or lost yet" ? "You have not held office yet" : held && cprStory(G.ms || []) === "No race has been won or lost yet" ? `Your first term as ${esc(typeof OFF == "function" ? OFF().replace(/^President.*/, "President") : "an officeholder")}` : cprStory(G.ms || [])}</h2><p class="cpr-sub">${held ? `Job approval is ${live}% now; over these ${n} quarters ${Math.min(live, Math.round(lo)) === Math.max(live, Math.round(hi)) ? "it has not moved" : `it ranged from ${Math.min(live, Math.round(lo))}% to ${Math.max(live, Math.round(hi))}%`}.` : never ? `Voters rate the work of people in office, so you have no job approval yet. ${typeof pwNid == "function" ? `${Math.round(pwNid())}% of voters know your name today` : "Name recognition is what counts now"}.` : `You hold no office, so there is no job approval now. It stood at ${live}% when your service ended and ranged from ${Math.round(lo)}% to ${Math.round(hi)}% over the ${nn(end, "quarter")} shown; ${typeof pwNid == "function" ? `${Math.round(pwNid())}% of voters know your name today` : "your name recognition is what counts now"}.`}</p></header><div class="cpr-plot${rows > 2 ? " cpr-3" : ""}" style="--band:${[130, 248, 318][rows - 1]}px" role="img" aria-label="${never ? `The career so far, ${nn(marks.length, "milestone")} marked` : `Job approval over ${n} quarters, from ${Math.round(S[0])} to ${Math.round(S[end - 1])} percent at the last quarter end, with ${marks.length} milestones marked`}">${grid}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${runs.map(r => `<polyline points="${r.length > 1 ? r.join(" ") : r[0] + " " + r[0]}" class="cp-line" vector-effect="non-scaling-stroke"/>`).join("")}</svg>${never ? "" : years}${end < n ? `<span class="cpr-out" style="--x:${X(end - 1).toFixed(2)}%">Out of office</span>` : ""}${mk}</div><small class="cp-foot">Each portrait is you at the age you were then. ${never ? "" : end < n ? "The line shows job approval at the end of each quarter in office. " : "The line shows job approval at each quarter end. "}Green marks a win, red a loss.${marks.length ? "" : " No milestone falls in this window."}</small>${foot}</section>`;
}
function cpAfterFirst(html, add, tag) { tag = tag || "</section>"; const i = html.indexOf(tag); return i < 0 ? add + html : html.slice(0, i + tag.length) + add + html.slice(i + tag.length); }

// ---- Laws: the lawbook as a picture (laws per year by kind, what state they are in, the newest three). Pure reading of h.laws.
function cpLawsH() {
  const h = G.S[G.home], L = (h && h.laws) || []; if (!L.length) return "";
  const yr = q => { const m = /(\d{4})/.exec(qlab(q)); return m ? +m[1] : 0; };
  const by = {}; for (const l of L) { const y = yr(l.q), k = l.ord ? "o" : l.fed ? "f" : "s"; (by[y] = by[y] || { s: 0, f: 0, o: 0 })[k]++; }
  const ys = Object.keys(by).map(Number).sort((a, b) => a - b).slice(-10), mx = Math.max(...ys.map(y => by[y].s + by[y].f + by[y].o));
  const cols = ys.map(y => { const r = by[y], n = r.s + r.f + r.o;
    return `<div class="cpl-col" role="listitem" aria-label="${y}: state laws ${r.s}, federal laws ${r.f}, executive orders ${r.o}"><span class="cpl-n">${n}</span><div class="cpl-stack" style="height:${Math.round(n / mx * 100)}%">${["o", "f", "s"].map(k => r[k] ? `<i class="cpl-${k}" style="flex:${r[k]}"></i>` : "").join("")}</div><span class="cpl-y">${String(y).slice(2) == "" ? y : "’" + String(y).slice(2)}</span></div>`; }).join("");
  const cnt = {}; for (const l of L) for (const [k, n] of Object.entries(lawRecordCounts(l))) cnt[k] = (cnt[k] || 0) + n;
  const tot = Object.values(cnt).reduce((a, b) => a + b, 0) || 1, order = ["inforce", "sched", "susp", "struck", "repealed", "ended", "carried", "unres"].filter(k => cnt[k]);
  const bar = order.map(k => `<i class="cpl-st-${k}" style="flex:${cnt[k]}" data-t="${esc(LR_LABEL[k] + ": " + cnt[k])}"></i>`).join("");
  const leg = order.map(k => `<span><i class="cpl-st-${k}"></i>${cnt[k]} ${esc(LR_LABEL[k].toLowerCase())}</span>`).join("");
  const newest = L.slice(-3).reverse().map(l => `<li>${lawSponsorH(l, 24)}<b>${esc(l.title)}</b><small>#${l.id} · ${l.ord ? "Executive order" : l.fed ? "Federal" : "State"} · ${esc(qlab(l.q))}</small></li>`).join("");
  const kinds = [["s", "State law"], ["f", "Federal law"], ["o", "Executive order"]];
  return `<section class="cp cp-laws" aria-label="The lawbook at a glance"><div class="cpl-chart"><h3>Laws enacted per year</h3><div class="cpl-cols" role="list">${cols}</div><div class="cpl-key">${kinds.map(([k, t]) => `<span><i class="cpl-${k}"></i>${t}</span>`).join("")}</div></div>
  <div class="cpl-side"><h3>What became of the ${tot} provision${tot == 1 ? "" : "s"}</h3><div class="cpl-bar" role="img" aria-label="${esc(order.map(k => cnt[k] + " " + LR_LABEL[k].toLowerCase()).join(", "))}">${bar}</div><div class="cpl-leg">${leg}</div><h3>Newest</h3><ul class="cpl-new">${newest}</ul></div></section>`;
}
// ---- Stories: every open file as a card with its kind and a clock; the ones that need you come first.
function cpStoriesH() {
  if (!G.sx || typeof sxOpen != "function") return "";
  const ST = sxOpen().filter(s => s.sc == G.home || s.k === "frc"); if (!ST.length) return "";
  const rank = s => { const k = sxStatus(s).k; return k == "decide" ? 0 : k == "wait" ? 2 : 1; };
  const L = ST.slice().sort((a, b) => rank(a) - rank(b) || (a.due || 99) - (b.due || 99)).slice(0, 8);
  const cards = L.map(s => { const c = SXC[s.k] || SXC.gen, st = sxStatus(s), pe = Object.values(s.cast || {}).find(x => x && x.k == "p"), tf = cpTitleFace(s.t, pe ? who(pe.id) : null), pp = tf ? tf.m : null, left = st.k == "decide" ? Math.max(0, st.left) : null;
    const clock = left == null ? `<span class="cps-wait">${st.k == "wait" ? "Awaiting response" : "Watching"}</span>` : `<span class="cps-pips" aria-label="${left} quarter${left == 1 ? "" : "s"} left">${[0, 1, 2, 3].map(i => `<i class="${i < left ? "on" : ""}"></i>`).join("")}</span><span class="cps-left">${left <= 0 ? "Decide now" : left + (left == 1 ? " quarter" : " quarters") + " left"}</span>`;
    return `<li class="cps-card cps-${st.k}" style="--k:${c[0]}"><span class="cps-ic">${pp ? cpFace(pp, 34, "", pp.nm + (jobSay(pp) ? ", " + jobSay(pp) : "")) : ic(c[1], 16)}</span><span class="cps-kind">${esc(c[2])}</span><b>${esc(s.t || "")}</b>${pp ? `<small class="cps-who">${esc(pp.nm)}${jobSay(pp) ? ", " + esc(jobSay(pp)) : ""}</small>` : ""}<div class="cps-clock">${clock}</div></li>`; }).join("");
  const need = ST.filter(s => sxStatus(s).k == "decide").length;
  return `<section class="cp cp-stories" aria-label="Open files"><h3>${need ? `${need} file${need == 1 ? "" : "s"} need${need == 1 ? "s" : ""} you` : "No file needs a decision"}<small>${ST.length} open${typeof openI == "function" && openI().length ? " · decisions on your desk are listed under Office" : ""}</small></h3><ul class="cps-list">${cards}</ul></section>`;
}

// One drawn person or paper for each in a hundred, so the strained figure can be counted. Marks past 100 are the excess over the starting level or the beds.
function cpHundredH(k, J, cf) {
  const pc = x => Math.max(0, Math.min(160, Math.round(x * 100)));
  const [n, who, say, paper] = {
    "Offenses": [pc(J.O.v / Math.max(1, J.V0)), "violent crimes when the count began", "now", 1],
    "Cleared by police": [pc(J.clr.v), "violent crimes", "solved by police", 1],
    "Convicted": [pc(cf), "cases filed", "end in conviction", 1],
    "In prison": [pc(J.oc), "prison beds", "people held"]
  }[k] || [pc(J.rr), "people released", "arrested again within 3 years"];
  const N = Math.max(100, n), per = 20, W = 24, H = 34, rows = Math.ceil(N / per), at = i => `translate(${i % per * W} ${Math.floor(i / per) * H})`;
  const mark = paper ? "M5 4h10l4 4v20H5z" : "M12 3a5 5 0 1 1 0 10a5 5 0 1 1 0-10M3 30v-7c0-5 3.5-8 9-8s9 3 9 8v7z";
  const marks = Array.from({ length: N }, (_, i) => `<path class="${i >= 100 ? "over" : i < n ? "on" : "off"}" transform="${at(i)}" d="${mark}"/>`).join("");
  return `<figure class="cpj-hundred"><figcaption>${k === "Offenses" || k === "In prison" ? "For" : "Of"} every 100 ${esc(who)}</figcaption><svg viewBox="0 0 ${per * W} ${rows * H}" role="img" aria-label="${esc(n + " " + say)}">${marks}</svg><p><b>${n}</b> ${esc(say)}</p></figure>`;
}
// Which measure is under most strain, by the same limits the stages are colored with ("" when none is).
function cpJustWeak(J) {
  const L = [["Offenses", J.O.v > J.V0 * 1.1], ["Cleared by police", J.clr && J.clr.v < .4], ["Convicted", J.bl > .25], ["In prison", J.oc > 1.05], ["Arrested again", J.rr > .5]].find(x => x[1]);
  return L ? L[0] : J.oc > .92 ? "In prison" : "";
}
// ---- Justice: one violent offence's path through the system, stage by stage, from the model's own rates.
function cpJusticeH() {
  if (typeof JSUB != "undefined" && JSUB !== "st") return "";
  const st = G.S[G.home], J = st && st.jx; if (!J || !J.clr) return "";
  const cf = J.cf != null ? J.cf : J.cr, inm = jsum(J.inm), occ = J.oc, clr = J.clr.v;
  const H = (J.h || []).slice(-40), sp = (i, mul, col) => typeof jSpark == "function" ? jSpark(H.map(x => x[i] != null ? x[i] * mul : null), col) : "";
  const r0 = (J.h || [])[0], full = (J.h || []).length >= G.n.q - 1, rr0 = r0 ? Math.round(r0[5] * 100) : null, rr1 = Math.round(J.rr * 100), rrSay = rr0 == null || !full || Math.abs(rr1 - rr0) < 2 ? "The lower, the better" : `${rr1 < rr0 ? "Down" : "Up"} from ${rr0}% in ${qlab(0).slice(3)}`;
  const stg = [
    ["Offenses", String(Math.round(J.O.v)), "violent, per 100,000 residents", Math.min(100, J.O.v / Math.max(1, J.V0) * 50), J.O.v > J.V0 * 1.1 ? "bad" : "ok", `${Math.abs(J.O.v / J.V0 - 1) <= .02 ? (G.n.q < 2 ? "No change yet" : "About the same as in " + qlab(0)) : (J.O.v > J.V0 ? "Up " : "Down ") + Math.abs(Math.round((J.O.v / J.V0 - 1) * 100)) + "% since " + qlab(0)}. Property crime: ${Math.round(J.O.p).toLocaleString("en-US")}`, sp(0, 1, "#e0796f")],
    ["Cleared by police", Math.round(clr * 100) + "%", "of violent offenses", clr * 100, clr < .4 ? "bad" : "ok", f1(J.po) + " officers per 1,000 residents"],
    ["Convicted", Math.round(cf * 100) + "%", "of cases filed", cf * 100, J.bl > .25 ? "bad" : "ok", J.bl > .25 ? "Courts are backlogged" : "Courts are keeping up", sp(9, 100, "#c9a24e")],
    ["In prison", Math.round(occ * 100) + "% full", Math.round(inm).toLocaleString("en-US") + " of " + Math.round(J.cap).toLocaleString("en-US") + " beds", Math.min(100, occ * 100), occ > 1.05 ? "bad" : occ > .92 ? "warn" : "ok", occ > 1.005 ? "Over capacity" : occ >= .995 ? "No beds to spare" : Math.max(1, Math.round(J.cap - inm)).toLocaleString("en-US") + (Math.round(J.cap - inm) <= 1 ? " bed" : " beds") + " left", sp(4, 100, "#7fc79b")],
    ["Arrested again", Math.round(J.rr * 100) + "%", "of those released, within 3 years", J.rr * 100, J.rr > .5 ? "bad" : "ok", rrSay, sp(5, 100, "#e0796f")]];
  const cells = stg.map((x, i) => `<li class="cpj-s cpj-${x[4]}"><small>${esc(x[0])}</small><b>${esc(x[1])}</b><span>${esc(x[2])}</span><em>${esc(x[5])}</em>${x[6] || ""}</li>${i < stg.length - 1 ? '<li class="cpj-arr" aria-hidden="true">›</li>' : ""}`).join("");
  const bad = stg.filter(x => x[4] == "bad"), warn = stg.filter(x => x[4] == "warn"), weak = bad[0] || warn[0];
  const HEAD = { "Offenses": "Violent crime is climbing", "Cleared by police": "Most violent crimes go unsolved", "Convicted": "The courts cannot keep up", "In prison": occ > 1.005 ? "The prisons are over capacity" : occ >= .995 ? "The prisons are full" : "The prisons are nearly full", "Arrested again": J.rr >= .6 && J.rr < .665 ? "Nearly two in three people released are arrested again" : J.rr >= .665 ? "Two in three people released are arrested again" : "More than half of those released are arrested again" };
  const also = bad.concat(warn).filter(x => x !== weak).map(x => (HEAD[x[0]] || x[0])), low = t => t.charAt(0).toLowerCase() + t.slice(1);
  const call = `<header class="cpj-weak${weak ? "" : " cpj-fine"}"><span class="cp-kick">${weak ? "The biggest problem" : "How it is holding up"}</span><h2>${esc(weak ? HEAD[weak[0]] : "No part of the system is under strain")}</h2><p>${esc(weak ? (also.length ? "Also, " + also.map(low).join(", and ") + ". " : "") + (weak[0] === "Arrested again" ? "Rehabilitation, less crowding, shorter sentences and more jobs all lower repeat arrests." : weak[0] === "In prison" ? Math.round(inm).toLocaleString("en-US") + " people are held in " + Math.round(J.cap).toLocaleString("en-US") + " beds." : weak[5] + ".") : "Every step from offense to release is holding.")}</p>${cpJustDoH(weak ? weak[0] : "")}</header>${cpHundredH(weak ? weak[0] : "", J, cf)}`;
  return `<section class="cp cp-justice" data-weak="${esc(weak ? weak[0] : "")}" aria-label="How the justice system is working">${call}<ol class="cpj-row">${cells}</ol></section>`;
}
// What has become of a ready-made bill the player already took: {run: bill} while it is in motion, {law: 1} once it is in force, or null. Reading only.
function tplDone(title) {
  const same = t => { t = String(t || "").replace(/^\[Federal\] /, ""); return t === title || t.startsWith(title + " "); };
  const run = (G.bills || []).find(b => (b.req /* filed by the player as governor or President: a legislator carries it */ || b.sp && b.sp.id == 0) && b.st != "dead" && b.st != "law" && same(b.t)); if (run) return { run };
  return ((G.S[G.home] && G.S[G.home].laws) || []).concat(G.laws || []).some(L => L && L.st != "repealed" && same(L.title)) ? { law: 1 } : null;
}
const tplOpen = b => `tab='Legislature';PRO=null;CHV='${b.ch}';G.foc=${b.id};render()`;
// The bills that act on the strained part, one press from the headline. Names and order come from the page below (JHELP, jTpl).
function cpJustDoH(weak) {
  if (!weak || typeof JHELP == "undefined" || typeof jTpl != "function") return "";
  const T = jTpl(G.S[G.home]), all = (JHELP[weak] || []).filter(i => T[i]).map(i => [i, tplDone(T[i][1])]), ids = all.filter(x => !x[1]).map(x => x[0]), run = all.filter(x => x[1] && x[1].run); if (!ids.length && !run.length) return "";
  const mine = run.map(x => `<button type="button" onclick="${tplOpen(x[1].run)}">Open your ${esc(T[x[0]][1])}</button>`).join("");
  if (!ids.length) return `<div class="cpj-do" role="group" aria-label="Your bills on this"><small>${run.length > 1 ? "Your bills on this are" : "Your bill on this is"} before the legislature</small>${mine}</div>`;
  return `<div class="cpj-do" role="group" aria-label="Bills that would help"><small>${ids.length > 1 ? "Two ready-made bills" : "A ready-made bill"} that would help${jCanFile() ? "" : ". You can read " + (ids.length > 1 ? "them" : "it") + ", not file " + (ids.length > 1 ? "them" : "it")}</small>${ids.map(i => `<button type="button" onclick="jDraft(${i})">${esc(T[i][0])}</button>`).join("")}${mine}</div>`;
}
// The sentence above the tiles counts the colored dots below it (better than average or not, with the same margin for "about average"), so it can never disagree with them.
// A President's headline is the country: in how many states unemployment stands higher than a year ago (fewer quarters early on). "" before there is anything to compare.
function cpNationUSay() {
  const S = Object.values(G.S), n = Math.min(...S.map(s => (s.hist || []).length)); if (n < 2) return "";
  const back = Math.min(4, n - 1), up = S.filter(s => +f1(s.u) > +f1(s.hist[s.hist.length - 1 - back][0])).length, when = back === 4 ? "than a year ago" : back === 1 ? "than last quarter" : `than ${nn(back, "quarter")} ago`;
  return up ? `Unemployment is higher in ${up === S.length ? "all " + up : up + " of " + S.length} states ${when}` : `No state has higher unemployment ${when}`;
}
function cpNationSay(sid, M) {
  if (G.off === 2 && sid === G.home) { const t = cpNationUSay(); if (t) return t; }
  const T = M.map(([, k, , good]) => { const v = Object.keys(G.S).map(i => G.S[i][k]).filter(Number.isFinite), hi = Math.max(...v), lo = Math.min(...v), me = G.S[sid][k]; if (hi - lo < 1e-9) return null; /* no tile is shown for a measure on which all states are equal */
    const d = (me - v.reduce((a, b) => a + b, 0) / v.length) * good / (hi - lo); return Math.abs(d) < .06 ? 0 : d > 0 ? 1 : -1; }).filter(x => x !== null), up = T.filter(x => x > 0).length, dn = T.filter(x => x < 0).length, W = ["none", "one", "two", "three", "four", "five", "six"], n = T.length, name = esc(sn(sid));
  if (!n) return name + " against the other states";
  if (up === n) return `${name} does better than the average state on every measure`;
  if (dn === n) return `${name} does worse than the average state on every measure`;
  if (!up && !dn) return `${name} is close to the average state on every measure`;
  return up >= dn ? `${name} does better than the average state on ${W[up]} of ${W[n]} measures` : `${name} does worse than the average state on ${W[dn]} of ${W[n]} measures`;
}
// ---- Nation: the home state against the other forty-nine on six measures (rank and spread), pure reading of G.S.
// What home is behind on, and the bill that answers the first of those measures a bill can answer.
function cpnNextH(own, behind, weak, n) {
  const say = behind.length && behind.length < n ? `<p class="cpn-behind">${own && G.off === 2 ? esc(sn(G.home)) + " is behind" : "Behind"} on ${andList(behind)}.</p>` : "", k = weak.find(x => G.off !== 2 && billForI(x) >= 0) || "";
  return own && introOpts().length ? `<div class="cpn-next">${say}<button type="button" class="cpn-go" onclick="billForGo('${k}')">${esc(billForSay(k))}</button></div>` : say;
}
function cpNationH() {
  const ids = Object.keys(G.S).filter(k => G.S[k] && Number.isFinite(G.S[k].u)); if (ids.length < 10 || !G.S[G.home]) return "";
  const sid = typeof SSEL !== "undefined" && SSEL && G.S[SSEL] ? SSEL : G.home, own = sid === G.home;
  const M = [["Unemployment", "u", v => f1(v) + "%", -1], ["Average pay", "w", v => "$" + f1(v) + "k", 1], ["Poverty", "pov", v => f1(v) + "%", -1], ["Home price", "h", v => homeYrs(v), -1], ["Voter mood", "mood", v => moodWord(v), 1], ["Net migration", "mig", v => sg(+v.toFixed(2)) + "%", 1]];
  const behind = [], weak = [];
  const rows = M.map(([l, k, fm, good]) => { const v = ids.map(i => G.S[i][k]).filter(Number.isFinite), lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1, me = G.S[sid][k], avg = v.reduce((a, b) => a + b, 0) / v.length;
    // Counted from the nearer end, and the word says which end that is, so "2nd lowest unemployment" can never be read as "2nd worst".
    const same = hi - lo < 1e-9, pos = x => ((x - lo) / sp * 100).toFixed(1), better = (me - avg) * good > 0, near = Math.abs(me - avg) < sp * .06, say = stRankSay(v, me);
    // On the first day every state starts equal on mood and migration: nothing to compare, so no tile until they differ.
    if (same) return "";
    if (!near && !better) { behind.push(l.toLowerCase()); weak.push(k); }
    return `<li class="cpn-${near ? "n" : better ? "g" : "b"}"><span class="cpn-l">${l}</span><b>${k == "h" ? fm(me).replace(/ (years.*)$/, ' <span class="cpn-u">$1</span>') : fm(me)}</b><span class="cpn-track" role="img" aria-label="${esc(l + ": " + sn(sid) + " " + fm(me) + ", " + say + "; fifty-state average " + fm(avg))}"><i class="cpn-avg" style="left:${pos(avg)}%"></i><i class="cpn-me ${near ? "n" : better ? "g" : "b"}" style="left:${pos(me)}%"></i></span><small>${own ? `${say.charAt(0).toUpperCase() + say.slice(1)} · ${k === "mood" && fm(avg) === fm(me) ? near ? "about average" : better ? "better than average" : "worse than average" : "average " + fm(avg).replace("’ income", "")}` : `${esc(sn(G.home))}: ${fm(G.S[G.home][k])}`}</small></li>`; }).join("");
  return `<section class="cp cp-nation" aria-label="${esc(sn(sid))} against the nation"><h3>${cpNationSay(sid, M)}</h3>${cpnNextH(own, behind, weak, M.length)}<ul>${rows}</ul><p class="cpn-key"><span><i class="cpn-me g"></i> better than average</span><span><i class="cpn-me n"></i> about average</span><span><i class="cpn-me b"></i> worse</span><span><i class="cpn-avg"></i> average state</span></p></section>`;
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
  let add = "";
  // the cabinet below already shows every department, its head and its score: the board is for layouts without one
  if (tab == "Executive" && html.includes('id="xga-c"')) return html;
  // While you are in a race the ten-year calendar comes after this race's board, not before it.
  const fileAt = tab == "Elections" && /class="rk-(board|ballot-wrap|terrain)/.test(html) ? html.indexOf('<section class="rk-file"') : -1;
  if (fileAt >= 0) { try { html = html.slice(0, fileAt) + cpRoadH() + html.slice(fileAt); } catch (e) { /* the page stands without the calendar */ } }
  const lateRoad = tab == "Elections" && fileAt < 0 && html.includes('class="el-c-grid"') && typeof elLive == "function" && elLive(G.camp);
  if (lateRoad) { const k = html.lastIndexOf("</div>"); try { html = html.slice(0, k) + cpRoadH() + html.slice(k); } catch (e) { /* the page stands without the calendar */ } }
  try { add = tab == "Elections" ? (cpVersusTop() + (fileAt >= 0 || lateRoad ? "" : cpRoadH())) : tab == "Office" ? cpCareerH() : tab == "Economy" ? cpEconH() : tab == "Executive" ? cpExecH() : tab == "People" ? cpCircleH() : tab == "History" ? cpFirstH() + (cpNewcomer() ? "" : cpRecordH()) : tab == "Laws" ? cpLawsH() : tab == "Stories" ? cpStoriesH() : ""; } catch (e) { add = ""; }
  if (!add) return html;
  if (tab == "History") { if (typeof HSUB != "undefined" && HSUB !== "me") return html; const j = html.indexOf('<div class="subnav">'); return j >= 0 ? html.slice(0, j) + cpAfterFirst(html.slice(j), add, "</div>") : cpAfterFirst(html, add, "</header>"); }
  if (tab == "Economy") { const j = html.indexOf('<div class="subnav"'); if (j >= 0) return html.slice(0, j) + cpAfterFirst(html.slice(j), add, "</div>"); }
  if (tab == "Economy" || tab == "People" || tab == "Stories") return cpAfterFirst(html, add, "</header>");
  if (tab == "Executive") { const j = html.indexOf('<div class="xg-wrap'); if (j >= 0) return html.slice(0, j) + add + html.slice(j); }
  if (tab == "Executive") return cpAfterFirst(html, add);
  const m = tab == "Office" ? html.match(/<div class="office-front"/) : html.match(/<div class="(?:el-[abc]-grid)"|<section class="el-/);
  return m ? html.slice(0, m.index) + add + html.slice(m.index) : add + html;
}
