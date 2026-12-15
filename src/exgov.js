"use strict";
// EXECUTIVE RESET (PREVIEW) — two alternative Executive screens, off by default.
//
//   A  "Briefing"      decision-first: one ranked list of what needs the officeholder, then the cabinet as a table,
//                      then the levers (legislative program, budget, orders) folded under one-line summaries.
//   B  "Cabinet room"  relationship-first: a workspace with tabs (Desk, Cabinet, Budget, Orders, Program) where the
//                      cabinet is a master/detail pair and every pending decision sits inside the agency it concerns.
//
// Both draw from the same real state as the shipped screen (agencies, heads, memories, budget, orders, inbox) and call
// the same handlers (inboxAct, xNom, xNomAll, xFire, bSet, bSubmit, xOrder, xRevoke), so every control is the real one.
// The shipped screen is untouched and stays the default. The adapter at the bottom draws after the ordinary render
// only while ST.exg is "a" or "b" (Settings, the footer switch, or index.html?exg=a|b) and the Executive tab is open;
// if anything throws, the shipped markup that was just drawn is put back.
//
// Rules this file keeps (docs/design/executive-reset-1215): the painted hero (`heroH`, the 150 px plate with its
// "At your desk" line) is kept as is; the text masthead above it and the second statement of the same name are gone;
// a legislator keeps the chamber plate and so still sees two distinct plates; nothing here writes G, creates people or
// consumes rnd(); player-typed text goes through esc().
const XGV = { tab: null, ag: null, open: {}, focus: null }; // interface state only; never saved
// ST.exg is "a", "b" or "" (Original) once the player has chosen; before that a preview entry may set window.XG_DEFAULT.
const xgMode = () => { const v = typeof ST !== "undefined" && ST.exg !== undefined ? ST.exg : (typeof window !== "undefined" && window.XG_DEFAULT) || ""; return v === "a" || v === "b" ? v : ""; };
const xgShow = () => exLv() || "S";

// ---------- model (pure reads) ----------
const xgPerfW = p => (p >= 72 ? "strong" : p >= 55 ? "adequate" : p >= 42 ? "struggling" : "failing");
const xgIdeoW = i => (i < -0.55 ? "strongly liberal" : i < -0.2 ? "liberal" : i < 0.2 ? "moderate" : i < 0.55 ? "conservative" : "strongly conservative");
function xgPending(show) {
  const out = {};
  for (const it of openI()) if ((it.k === "exec" || it.k === "sign") && it.ag) (out[it.ag] = out[it.ag] || []).push(it);
  return out;
}
function xgEffect(show, a) {
  if (!CATS[a.iss]) return null;
  let v = 0;
  if (show === "F") { let n = 0; for (const id in G.S) { v += ((G.S[id].agf || {})[a.iss]) || 0; n++; } v /= Math.max(1, n); }
  else v = ((G.S[G.home].agf || {})[a.iss]) || 0;
  return Math.round(v * 1000) / 10;
}
function xgRow(show, a, pend) {
  const h = headOf(a), c = chief(show), fl = [];
  const probe = G.ex.pr.some(p => p.l === show && p.ag === a.id && p.st !== "done");
  if (!h) fl.push(["Acting head", 1]);
  if (a.perf < 42) fl.push(["Failing", 1]); else if (a.perf < 55) fl.push(["Struggling", 0]);
  if (h && h.int < 0.4) fl.push(["Ethics questions", 1]);
  if (h && (h.rel || 0) <= -15) fl.push(["Strained with you", 1]);
  if (a.stf < 50) fl.push(["Thin staffing", 0]);
  if ((a.ov || 0) > 0.5) fl.push(["Court setbacks", 0]);
  if (probe) fl.push(["Under investigation", 1]);
  const n = (pend[a.id] || []).length;
  return {
    a, h, id: a.id, dept: (AGD.find(x => x[0] === a.id) || [0, a.id])[1], title: AGT[show][a.id], fl, probe, n,
    al: h ? 1 - Math.min(1, Math.abs(h.ideo - c.ideo) / 1.6) : null, eff: xgEffect(show, a),
    attn: fl.filter(f => f[1]).length * 2 + fl.length + n * 3,
  };
}
function xgRows(show) { const p = xgPending(show); return ags(show).map(a => xgRow(show, a, p)); }
// Ranked list of what needs the player. Soonest deadline first; emergencies and vacancies before routine business.
function xgQueue(l) {
  const out = [], nom = G.ex.nom.filter(n => n.l === l && n.st === "pick" && !n.jud), em = emOn(l);
  let cab = false;
  for (const it of openI().filter(i => i.k === "exec" || i.k === "sign")) {
    const left = it.due - G.n.q;
    if (it.sub === "cab") cab = true;
    out.push({ kind: it.sub === "cab" ? "cab" : "item", it, left, ag: it.ag || null, bill: it.bill ? G.bills.find(b => b.id == it.bill) : null, w: left * 10 + (it.sub === "cab" ? -5 : 0) - (it.pri || 0) });
  }
  for (const b of G.bills.filter(b => b.st === "exec" && b.lvl === l && !b.req)) out.push({ kind: "bill", b, left: 0, w: -3 });
  if (!cab) for (const n of nom) out.push({ kind: "nom", n, left: 2, ag: n.ag, w: 15 });
  if (em) out.push({ kind: "em", em, left: Math.max(0, em.q1 - G.n.q), w: -1 });
  return out.sort((a, b) => a.w - b.w);
}
const xgDue = left => (left <= 0 ? "This quarter" : left === 1 ? "By next quarter" : left + " quarters left");

// ---------- shared pieces ----------
const xgHero = (l, show) => {
  if (l) return heroH();
  const c = chief(show);
  return `<div class="xhero">${scenePaintH(show === "F" ? "president-office" : "governor-office")}<div class="ht"><div><small>${lvName(show)}</small><h2>${chN(show)} ${xgE(c.nm)}</h2></div><div class="m">${ags(show).filter(a => !headOf(a)).length} departments run by acting heads</div></div></div>`;
};
const xgE = s => esc(String(s == null ? "" : s));
const xgNm = h => `<button class="lnk xg-nm" onclick="openPro(${h.id})">${xgE(h.nm)}</button>`;
const xgPf = (h, sz) => (h ? `<button class="lnk xg-pf" onclick="openPro(${h.id})" aria-label="Open profile of ${xgE(h.nm)}">${portrait(h, sz)}</button>` : `<span class="xg-pf xg-empty" style="width:${sz}px;height:${sz}px" aria-hidden="true">?</span>`);
const xgFl = fl => fl.map(f => `<span class="xg-fl${f[1] ? " bad" : ""}">${xgE(f[0])}</span>`).join("");
const xgPerf = a => `<span class="xg-perf" role="img" aria-label="Performance ${Math.round(a.perf)} of 100, ${xgPerfW(a.perf)}"><span class="xg-bar"><i style="width:${cl(a.perf, 0, 100)}%" class="${a.perf < 45 ? "lo" : a.perf < 62 ? "md" : ""}"></i></span><b>${Math.round(a.perf)}</b></span>`;
const xgAcc = (key, label, hint, body) => body
  ? `<details class="xg-acc"${XGV.open[key] ? " open" : ""} ontoggle="xgTog('${key}',this.open)"><summary><span>${label}</span><small>${hint}</small></summary><div class="xg-acc-b">${body}</div></details>`
  : `<div class="xg-acc xg-acc-off"><div class="xg-acc-s"><span>${label}</span><small>${hint}</small></div></div>`;
const xgTog = (k, o) => { XGV.open[k] = !!o; };
function xgNomH(n, l) {
  return `<div class="xg-nom"><b>${xgE(AGT[l][n.ag])}</b>${n.cands.map((m, i) => { const r = n.proj[i];
    return `<div class="cand">${portrait(m, 44)}<div><b>${xgE(m.nm)}</b> ${PB(m.p)} <small class="m">${xgE(m.job)}</small><br><small class="m">${m.cmp > 0.68 ? "highly capable" : m.cmp < 0.45 ? "thin résumé" : "capable"} · ${m.int > 0.65 ? "clean record" : m.int < 0.4 ? "ethics questions" : "ordinary record"} · ${xgIdeoW(m.ideo)}${i === 2 ? " · bipartisan pick" : ""}</small><br><small class="${r.ok ? "xg-ok" : "xg-no"}">Chamber outlook ${r.y}–${r.n}: ${r.ok ? "likely confirmed" : "likely rejected"}</small></div><button class="${i ? "s" : ""}" onclick="xNom(${n.id},${i})">Nominate</button></div>`; }).join("")}</div>`;
}
function xgOpts(it) { return `<div class="xg-act">${it.opts.map((o, i) => `<button class="${i ? "s" : ""}" onclick="inboxAct(${it.id},'${o.id}')">${xgE(o.l)}</button>`).join("")}</div>`; }
function xgItem(r, compact) {
  const it = r.it, m = it.mid ? who(it.mid) : null, hot = r.left <= 0, l = exLv();
  const ag = it.ag ? (AGD.find(x => x[0] === it.ag) || [0, ""])[1] : "";
  const noms = r.kind === "cab" ? G.ex.nom.filter(n => n.l === l && n.st === "pick" && !n.jud) : [];
  const head = `<div class="xg-q-h">${m ? xgPf(m, 40) : ""}<div><small class="xg-tag">${xgE(KIND[it.k] || "Note")}${ag ? " · " + xgE(ag) : ""}</small><b>${xgE(it.t)}</b></div><span class="xg-due${hot ? " hot" : ""}">${xgDue(r.left)}</span></div>`;
  const body = `<p>${xgE(it.body)}</p>${m ? `<small class="m">${xgE(m.job)} · ${relLbl(m)}${m.rv ? " · your rival" : ""}</small>` : ""}${it.why ? `<p class="xg-why"><b>Why it matters:</b> ${xgE(it.why)}</p>` : ""}${r.bill ? deskH(r.bill) : ""}`;
  const cands = noms.length ? noms.map(n => xgNomH(n, l)).join("") + `<div class="xg-act"><button class="s" onclick="xNomAll('${l}')">Staff nominate for every vacancy</button></div>` : "";
  if (compact) return `<li class="xg-q${hot ? " hot" : ""}">${head}${xgOpts(it)}<details class="xg-more"><summary>Briefing and consequences</summary>${body}</details>${cands}</li>`;
  return `<li class="xg-q${hot ? " hot" : ""}">${head}${body}${cands}${xgOpts(it)}</li>`;
}
function xgRowH(r, compact) {
  if (r.kind === "item" || r.kind === "cab") return xgItem(r, compact);
  if (r.kind === "bill") {
    const b = r.b, ch = G.act["x" + b.id], sp = b.sp && b.sp.id ? who(b.sp.id) : null;
    return `<li class="xg-q hot"><div class="xg-q-h">${sp ? xgPf(sp, 40) : ""}<div><small class="xg-tag">Bill awaiting your signature${sp ? " · carried by " + xgE(sp.nm) : ""}</small><b>${xgE(b.t)}</b></div><span class="xg-due hot">This quarter</span></div>${deskH(b)}<div class="xg-act"><button class="${ch === 0 ? "s" : ""}" aria-pressed="${ch === 1}" onclick="setAct('x${b.id}',1)">Sign${ch === 1 ? " (chosen)" : ""}</button><button class="s" aria-pressed="${ch === 0}" onclick="setAct('x${b.id}',0)">Veto${ch === 0 ? " (chosen)" : ""}</button></div>${ch === undefined ? '<small class="m">If you do not choose, your own judgment of the bill decides when the quarter ends.</small>' : ""}</li>`;
  }
  if (r.kind === "nom") return `<li class="xg-q"><div class="xg-q-h"><div><small class="xg-tag">Cabinet · ${xgE((AGD.find(x => x[0] === r.n.ag) || [0, ""])[1])}</small><b>${xgE(AGT[exLv()][r.n.ag])} needs a nominee</b></div><span class="xg-due">Open</span></div>${xgNomH(r.n, exLv())}</li>`;
  const e = r.em;
  return `<li class="xg-q hot"><div class="xg-q-h"><div><small class="xg-tag">Emergency</small><b>${xgE(e.k)}: emergency powers in force</b></div><span class="xg-due hot">Until ${qlab(e.q1)}</span></div><p>Orders issued under emergency powers end with the emergency unless the legislature extends it.</p></li>`;
}
function xgSwitch() {
  const m = xgMode(), B = [["a", "A · Briefing"], ["b", "B · Cabinet room"], ["", "Original"]];
  return `<div class="xg-switch" role="group" aria-label="Executive preview layout"><span>Preview layout</span>${B.map(x => `<button class="s${m === x[0] ? " on" : ""}" aria-pressed="${m === x[0]}" onclick="xgSet('${x[0]}')">${x[1]}</button>`).join("")}</div>`;
}
const xgSet = v => { if (typeof stSet === "function") stSet("exg", v); };
// Levers shared by both screens, in the shipped builders' own markup so every handler is the real one.
const xgBudgetHint = () => { const B = G.ex.bud; return !B || !B.st ? "No budget is open this quarter" : B.st === "done" ? `FY${B.fy} budget settled` : `FY${B.fy} · ${B.st === "talks" ? "negotiating with the legislature" : "being drafted"}`; };
const xgLevBody = fn => { try { return fn(); } catch (e) { return ""; } };
function xgProgramHint(l) {
  const R = G.bills.filter(b => b.req && b.lvl === l && b.st !== "dead" && b.st !== "law").length, D = G.bills.filter(b => b.st === "exec" && b.lvl === l && !b.req).length;
  return `${R} request${R === 1 ? "" : "s"} in the legislature · ${D} bill${D === 1 ? "" : "s"} awaiting signature`;
}
const xgOrdersActive = l => G.ex.ord.filter(o => o.st === "active" && o.l === l).length;

// ---------- A · Briefing ----------
function xgA(l, show) {
  const rows = xgRows(show), Q = l ? xgQueue(l) : [], E = G.ex;
  const avg = Math.round(rows.reduce((s, r) => s + r.a.perf, 0) / rows.length), acting = rows.filter(r => !r.h).length;
  const queue = l ? `<section class="xg-sec" aria-labelledby="xga-q"><div class="xg-sh"><h3 id="xga-q">${Q.length ? `Needs your decision <b>${Q.length}</b>` : "Nothing is waiting"}</h3><small>${G.cap} of 4 schedule slots left this quarter</small></div>
    ${Q.length ? `<ol class="xg-list">${Q.map(r => xgRowH(r, false)).join("")}</ol>` : `<p class="xg-none">Department heads bring matters to you when they need a decision. Use the quarter on the levers below.</p>`}</section>`
    : `<section class="xg-sec"><div class="xg-sh"><h3>Your role</h3></div><p class="xg-none">${xgE(chN(show))} ${xgE(chief(show).nm)} (${chief(show).p}) runs the ${lvN(show)} government. As a legislator you confirm nominees, pass budgets and can investigate. Higher office puts these decisions on your desk.</p></section>`;
  const cab = `<section class="xg-sec" aria-labelledby="xga-c"><div class="xg-sh"><h3 id="xga-c">${l ? "Your cabinet" : "The cabinet"}</h3><small>Average performance ${avg} · ${acting} acting head${acting === 1 ? "" : "s"}</small></div>
    <table class="xg-tbl"><caption class="sr">Cabinet departments, their heads, standing with you and performance</caption><thead><tr><th scope="col">Department</th><th scope="col">Head</th><th scope="col">Standing with you</th><th scope="col">Performance</th><th scope="col">Watch</th>${l ? '<th scope="col"><span class="sr">Action</span></th>' : ""}</tr></thead><tbody>
    ${rows.map(r => `<tr class="${r.attn >= 3 ? "attn" : ""}"><th scope="row"><b>${xgE(r.dept)}</b><small>${xgE(r.title)}</small></th>
      <td>${r.h ? `<div class="xg-who">${xgPf(r.h, 36)}<div>${xgNm(r.h)} ${PB(r.h.p)}<small>${r.h.cmp > 0.68 ? "highly capable" : r.h.cmp < 0.45 ? "inexperienced" : "capable"}${r.h.int > 0.65 ? ", clean record" : r.h.int < 0.4 ? ", ethics questions" : ""}</small></div></div>` : `<div class="xg-who">${xgPf(null, 36)}<div>Acting head<small>No confirmed ${xgE(r.title.toLowerCase())}</small></div></div>`}</td>
      <td>${r.h ? `${xgE(relLbl(r.h))}<small>${r.al > 0.75 ? "close to your politics" : r.al > 0.5 ? "broadly aligned" : "independent of you"}</small>` : "—"}</td>
      <td>${xgPerf(r.a)}<small>${xgPerfW(r.a.perf)}${r.eff != null ? ` · ${r.eff >= 0 ? "+" : "−"}${Math.abs(r.eff)}% on ${CATS[r.a.iss]} programs` : ""}</small></td>
      <td>${xgFl(r.fl) || '<span class="xg-calm">Steady</span>'}</td>
      ${l ? `<td>${r.h ? `<button class="s" onclick="xFire('${show}','${r.id}')" aria-label="Replace ${xgE(r.h.nm)}">Replace</button>` : ""}</td>` : ""}</tr>`).join("")}
    </tbody></table></section>`;
  const nOrd = xgOrdersActive(show), inForce = xgLevBody(ordsH), probes = xgLevBody(probesH);
  const levers = l ? `<section class="xg-sec" aria-labelledby="xga-l"><div class="xg-sh"><h3 id="xga-l">Levers of office</h3><small>Open one to act</small></div>
    ${xgAcc("prog", "Legislative program", xgProgramHint(l), xgLevBody(() => progH(l)))}
    ${xgAcc("bud", "Budget", xgBudgetHint(), xgLevBody(budH))}
    ${xgAcc("ord", "Executive orders", `${G.cap} slot${G.cap === 1 ? "" : "s"} left · each order costs 1`, xgLevBody(() => ordCatH(l)))}
    ${xgAcc("inf", "Orders in force", `${nOrd} active`, inForce)}
    ${probes ? xgAcc("prb", "Under investigation", `${E.pr.filter(p => p.st !== "done").length} inquir${E.pr.filter(p => p.st !== "done").length === 1 ? "y" : "ies"}`, probes) : ""}</section>`
    : `<section class="xg-sec"><div class="xg-sh"><h3>Orders and inquiries</h3></div>${inForce}${probes}</section>`;
  return `<div class="xg xg-a" data-xg="a">${xgHero(l, show)}${queue}${cab}${levers}${xgSwitch()}</div>`;
}

// ---------- B · Cabinet room ----------
function xgBTabs(l, show, Q) {
  const nOrd = xgOrdersActive(show), hot = Q.some(r => r.left <= 0 && r.kind !== "em");
  const T = l ? [["desk", "Desk", Q.length, hot], ["cabinet", "Cabinet", 0], ["budget", "Budget", 0], ["orders", "Orders", nOrd], ["program", "Program", 0]] : [["cabinet", "Cabinet", 0], ["orders", "Orders", nOrd]];
  return T;
}
function xgB(l, show) {
  const rows = xgRows(show), Q = l ? xgQueue(l) : [], T = xgBTabs(l, show, Q);
  const auto = l && Q.some(r => r.left <= 0 && r.kind !== "em") ? "desk" : "cabinet";
  let cur = XGV.tab && T.some(t => t[0] === XGV.tab) ? XGV.tab : T.some(t => t[0] === auto) ? auto : T[0][0];
  const tabs = `<div class="xg-tabs" role="tablist" aria-label="Executive workspace">${T.map(t => `<button role="tab" id="xgt-${t[0]}" class="${cur === t[0] ? "on" : ""}${t[3] ? " hot" : ""}" aria-selected="${cur === t[0]}" aria-controls="xg-panel" tabindex="${cur === t[0] ? 0 : -1}" onclick="xgGo('${t[0]}')" onkeydown="xgKey(event)">${t[1]}${t[2] ? ` <b>${t[2]}</b>` : ""}</button>`).join("")}</div>`;
  let body = "";
  if (cur === "desk") body = Q.length ? `<ol class="xg-list compact">${Q.map(r => xgRowH(r, true)).join("")}</ol>` : `<p class="xg-none">Nothing is waiting. Department heads bring matters to you when they need a decision.</p>`;
  else if (cur === "cabinet") body = xgBCabinet(l, show, rows);
  else if (cur === "budget") body = `<div class="xg-flat">${xgLevBody(budH) || `<p class="xg-none">${xgE(xgBudgetHint())}. The budget desk opens when the fiscal year’s cycle begins.</p>`}</div>`;
  else if (cur === "orders") body = `<div class="xg-flat">${l ? xgLevBody(() => ordCatH(l)) : ""}${xgLevBody(ordsH)}${xgLevBody(probesH)}</div>`;
  else body = `<div class="xg-flat">${xgLevBody(() => progH(l))}</div>`;
  return `<div class="xg xg-b" data-xg="b">${xgHero(l, show)}${tabs}<section class="xg-panel" id="xg-panel" role="tabpanel" aria-labelledby="xgt-${cur}">${body}</section>${xgSwitch()}</div>`;
}
function xgBCabinet(l, show, rows) {
  const sel = rows.find(r => r.id === XGV.ag) || rows.slice().sort((a, b) => b.attn - a.attn)[0];
  const list = rows.map(r => `<li><button class="xg-ag${r.id === sel.id ? " on" : ""}" aria-pressed="${r.id === sel.id}" onclick="xgPick('${r.id}')">${xgPf(r.h, 36).replace("<button", "<span").replace("</button>", "</span>").replace(/ onclick="[^"]*"/, "")}<span class="xg-ag-t"><b>${xgE(r.dept)}</b><small>${r.h ? xgE(r.h.nm) : "Acting head"}</small></span>${xgPerf(r.a)}${r.n ? `<span class="xg-n" aria-label="${r.n} decision${r.n === 1 ? "" : "s"} waiting">${r.n}</span>` : r.attn >= 3 ? '<span class="xg-n warn" aria-label="Needs attention">!</span>' : ""}</button></li>`).join("");
  return `<div class="xg-ms"><nav aria-label="Departments"><ul class="xg-aglist">${list}</ul></nav><section class="xg-detail" aria-label="${xgE(sel.dept)} department">${xgBDetail(l, show, sel)}</section></div>`;
}
function xgBDetail(l, show, r) {
  const a = r.a, h = r.h, c = chief(show), E = G.ex;
  const mem = h ? (h.mem || []).slice().sort((x, y) => y.q - x.q).slice(0, 3) : [];
  const pend = openI().filter(i => (i.k === "exec" || i.k === "sign") && i.ag === r.id);
  const nom = l ? E.nom.filter(n => n.l === l && n.ag === r.id && n.st === "pick" && !n.jud) : [];
  const probes = E.pr.filter(p => p.l === show && p.ag === r.id && p.st !== "done");
  const B = E.bud, bud = l && B && B.l === l && B.st !== "done" && B.req && CATS[a.iss] && B.req[a.iss] != null;
  const stat = (k, v, s) => `<div class="xg-stat"><small>${k}</small><b>${v}</b>${s ? `<span>${s}</span>` : ""}</div>`;
  return `<header class="xg-dh">${xgPf(h, 64)}<div><h3>${xgE(r.dept)}</h3><p>${h ? `${xgE(r.title)} ${xgNm(h)} ${PB(h.p)}` : `${xgE(r.title)}: vacant, run by an acting official`}</p>${r.fl.length ? `<p>${xgFl(r.fl)}</p>` : ""}</div>
    <div class="xg-dact">${l && h ? `<button class="s" onclick="xFire('${show}','${r.id}')">Replace</button>` : ""}${l && CATS[a.iss] ? `<button class="s" onclick="XSEL='${a.iss}';xgGo('orders')">Order on ${CATS[a.iss]}</button>` : ""}</div></header>
    ${pend.length ? `<div class="xg-dsec"><h4>Waiting on you</h4><ol class="xg-list compact">${pend.map(i => xgRowH({ kind: "item", it: i, left: i.due - G.n.q, bill: i.bill ? G.bills.find(b => b.id == i.bill) : null }, true)).join("")}</ol></div>` : ""}
    ${nom.length ? `<div class="xg-dsec"><h4>Nominees</h4>${nom.map(n => xgNomH(n, l)).join("")}</div>` : ""}
    <div class="xg-dsec"><h4>How the department is doing</h4><div class="xg-stats">${stat("Performance", Math.round(a.perf) + "/100", xgPerfW(a.perf))}${stat("Staffing", Math.round(a.stf) + "%", a.stf < 50 ? "thin" : "adequate")}${stat("Morale", Math.round(a.mor), a.mor < 35 ? "collapsing" : a.mor < 55 ? "low" : "steady")}${stat("Budget", (a.bud >= 1 ? "+" : "") + Math.round((a.bud - 1) * 100) + "%", "against baseline")}${stat("Backlog", Math.round(a.bk * 12), "unresolved cases")}</div>
      ${r.eff != null ? `<p class="xg-fx">${xgE(r.dept)} performance makes ${CATS[a.iss]} programs about <b>${Math.abs(r.eff)}% ${r.eff >= 0 ? "more" : "less"} effective</b> than par${show === "F" ? " across the states" : ""}. It moves slowly: staffing, morale and the head’s competence all feed it.</p>` : `<p class="xg-fx">This department does not change a program area directly; it enforces and administers.</p>`}</div>
    ${h ? `<div class="xg-dsec"><h4>Your standing with ${xgE(h.nm)}</h4><p>${xgE(relLbl(h))}. ${r.al > 0.75 ? "Close to your politics" : r.al > 0.5 ? "Broadly aligned with you" : "Independent of you"} (${xgIdeoW(h.ideo)}); ${h.cmp > 0.68 ? "highly capable" : h.cmp < 0.45 ? "inexperienced" : "capable"}, ${h.int > 0.65 ? "clean record" : h.int < 0.4 ? "ethics questions" : "ordinary record"}.</p>
      ${mem.length ? `<ul class="xg-mem">${mem.map(e => `<li><small>${xgE(qlab(e.q))}</small> ${xgE(e.t)}</li>`).join("")}</ul>` : `<p class="m">You have not yet dealt with each other in a way either remembers.</p>`}</div>` : ""}
    ${probes.length ? `<div class="xg-dsec"><h4>Under investigation</h4>${probes.map(p => `<p>${CHN[lowerOf(p.l)]} inquiry since ${qlab(p.q)}.</p>`).join("")}</div>` : ""}
    ${bud ? `<div class="xg-dsec"><h4>Budget request for ${CATS[a.iss]}</h4><div class="stp"><button class="s" onclick="bSet('${a.iss}',-1)" aria-label="Request less for ${CATS[a.iss]}">−</button><b>${B.req[a.iss] > 0 ? "+" : ""}${B.req[a.iss] * 4}%</b><button class="s" onclick="bSet('${a.iss}',1)" aria-label="Request more for ${CATS[a.iss]}">+</button></div><p class="m">Each step is about 4% of the area’s spending. Submit from the Budget tab.</p></div>` : ""}`;
}
const xgGo = k => { XGV.tab = k; XGV.focus = "xgt-" + k; render(); };
const xgPick = k => { XGV.ag = k; render(); };
function xgKey(e) {
  const k = e.key; if (k !== "ArrowRight" && k !== "ArrowLeft" && k !== "Home" && k !== "End") return;
  const t = [...e.currentTarget.parentNode.children], i = t.indexOf(e.currentTarget);
  const n = k === "Home" ? t[0] : k === "End" ? t[t.length - 1] : t[(i + (k === "ArrowRight" ? 1 : t.length - 1)) % t.length];
  e.preventDefault(); n.click();
}
function xgRender(mode) { const l = exLv(), show = xgShow(); return mode === "b" ? xgB(l, show) : xgA(l, show); }

// The Settings screen belongs to the shared shell, so the preview adds its own row beside "Executive desk (preview)".
function xgSettingsRow() {
  if (typeof document === "undefined" || document.getElementById("xg-setrow")) return;
  const rows = [...document.querySelectorAll(".setr")], at = rows.find(r => /Executive desk \(preview\)/.test(r.textContent));
  if (!at) return;
  const cur = xgMode(), O = [["", "Original"], ["a", "A · Briefing"], ["b", "B · Cabinet room"]];
  const d = document.createElement("div");
  d.className = "setr"; d.id = "xg-setrow";
  d.innerHTML = `<div><b>Executive screen (preview)</b><small>Two alternative Executive screens: A puts decisions first, B is a cabinet workspace. Original restores the current screen.</small></div><div class="ctl"><select aria-label="Executive screen layout" onchange="stSet('exg',this.value)">${O.map(x => `<option value="${x[0]}"${cur === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select></div>`;
  at.parentNode.insertBefore(d, at);
}

// ---------- adapter ----------
(function () {
  if (typeof window === "undefined" || window.XGVIEW) return;
  try { const q = /[?&]exg=([a-z]*)/.exec(location.search); if (q && typeof ST !== "undefined") ST.exg = q[1] === "a" || q[1] === "b" ? q[1] : ""; } catch (e) { /* the page keeps the saved setting */ }
  const sigOf = el => (el ? (el.getAttribute("onclick") || "") + "|" + (el.textContent || "").trim().slice(0, 48) : "");
  const scroller = () => document.querySelector(".shell > .main");
  const XGVIEW = {
    installed: false, mounts: 0, restores: 0, errors: 0, lastFailure: null,
    restore(view, backup, why) {
      try { if (view && typeof backup === "string") view.innerHTML = backup; } catch (e) { /* the next render draws the shipped screen */ }
      document.body.removeAttribute("data-xg");
      this.restores++; this.lastFailure = why && why.message ? why.message : String(why || "unknown");
      if (typeof console !== "undefined" && console.warn) console.warn("The preview Executive screen failed; the shipped screen was restored.", why);
    },
    install() {
      if (this.installed) return this;
      const base = window.render;
      if (typeof base !== "function") return this;
      const self = this;
      window.render = function () {
        const active = sigOf(document.activeElement), col = scroller(), top = col ? col.scrollTop : 0;
        base.apply(this, arguments);
        xgSettingsRow();
        const mode = xgMode(), view = document.querySelector("main.view");
        if (!mode || typeof tab === "undefined" || tab !== "Executive" || !view) { document.body.removeAttribute("data-xg"); return; }
        const backup = view.innerHTML;
        try {
          // A governor's or president's banner is a text masthead that repeats the hero and the top bar, so it goes.
          // A legislator's banner carries the chamber's own painting, which the design lock keeps as a second plate.
          const banner = exLv() ? null : view.querySelector("header.scene");
          const html = xgRender(mode);
          if (typeof html !== "string" || !html.length) throw new Error("the preview produced no markup");
          view.innerHTML = (banner ? banner.outerHTML : "") + html;
          if (!view.querySelector(".xg")) throw new Error("the preview root is missing after the swap");
          document.body.setAttribute("data-xg", mode);
        } catch (e) { self.errors++; self.restore(view, backup, e); return; }
        self.mounts++;
        const f = XGV.focus && document.getElementById(XGV.focus);
        if (f) { f.focus({ preventScroll: true }); XGV.focus = null; }
        else if (active) {
          const again = [...document.querySelectorAll("[onclick], a[href], button, select, summary")].find(e => sigOf(e) === active);
          if (again) again.focus({ preventScroll: true });
        }
        const restoreScroll = () => { if (!top) return; const now = scroller(); if (now && now.scrollTop !== top) now.scrollTop = top; };
        restoreScroll();
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(restoreScroll);
      };
      this.installed = true;
      return this;
    },
    state() { return { mode: xgMode(), installed: this.installed, mounts: this.mounts, restores: this.restores, errors: this.errors, lastFailure: this.lastFailure }; },
  };
  window.XGVIEW = XGVIEW;
  XGVIEW.install();
})();
