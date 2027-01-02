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
// The shipped screen is untouched and stays the default. The adapter at the bottom replaces the Executive builder `vX`
// only while ST.exg is "a" or "b" (Settings, the footer switch, or ?exg=a|b), so the shipped Executive markup is never built
// when a layout is chosen; if a layout throws, the shipped screen is returned with a visible notice.
//
// Rules this file keeps (docs/design/executive-reset-1215): the painted hero (`heroH`, the 150 px plate with its
// "At your desk" line) is kept as is; the text masthead above it and the second statement of the same name are gone;
// a legislator keeps the chamber plate and so still sees two distinct plates; nothing here writes G, creates people or
// consumes rnd(); player-typed text goes through esc().
const XGV = { tab: null, ag: null, open: {}, focus: null }; // interface state only; never saved
// ST.exg is "a", "b" or "" (Original) once the player has chosen; before that a preview entry may set window.XG_DEFAULT.
const xgMode = () => { const v = typeof ST !== "undefined" && ST.exg !== undefined ? ST.exg : (typeof window !== "undefined" && window.XG_DEFAULT) || ""; return v === "a" || v === "b" ? v : ""; };
const xgShow = () => exLv() || "S";

// ---------- one pass over the state per render ----------
// Everything a screen needs is read once into `X` and passed down; builders never rescan the inbox, bills or states.
const xgPerfW = p => (p >= 72 ? "strong" : p >= 55 ? "adequate" : p >= 42 ? "struggling" : "failing");
const xgIdeoW = i => (i < -0.55 ? "strongly liberal" : i < -0.2 ? "liberal" : i < 0.2 ? "moderate" : i < 0.55 ? "conservative" : "strongly conservative");
const xgE = s => esc(String(s == null ? "" : s));
const XGERR = { n: 0, last: null, rendered: 0 };
function xgEffects(show) { // percent effect of each agency area on program dollars, averaged across the states for the President
  const out = {}, S = show === "F" ? Object.values(G.S) : [G.S[G.home]];
  for (const k in CATS) { let v = 0; for (const s of S) v += ((s.agf || {})[k]) || 0; out[k] = Math.round(v / S.length * 1000) / 10; }
  return out;
}
function xgCtx(l, show) {
  const E = G.ex, W = l ? officeWork() : null, cabI = W ? deskCab(W.inbox) : [], items = (W ? W.inbox.filter(i => !cabI.includes(i)) : openI()).filter(i => i.k === "exec" || i.k === "sign"), byAg = {};
  for (const it of items) if (it.ag) (byAg[it.ag] = byAg[it.ag] || []).push(it);
  const noms = l ? E.nom.filter(n => n.l === l && n.st === "pick" && !n.jud) : [];
  const probes = E.pr.filter(p => p.l === show && p.st !== "done");
  const X = { l, show, E, W, needs: l ? execNeeds(l) : [], items, byAg, noms, probes, eff: xgEffects(show), chief: chief(show),
    desk: l ? G.bills.filter(b => b.st === "exec" && b.lvl === l && !b.req) : [], em: l ? emOn(l) : null, lazy: {} };
  X.rows = ags(show).map(a => xgRow(X, a));
  X.queue = l ? xgQueue(X) : [];
  X.hot = X.queue.some(r => r.left <= 0 && r.kind !== "em");
  return X;
}
function xgRow(X, a) {
  const h = headOf(a), fl = [], pend = X.byAg[a.id] || [];
  const probe = X.probes.some(p => p.ag === a.id), al = h ? 1 - Math.min(1, Math.abs(h.ideo - X.chief.ideo) / 1.6) : null;
  if (!h) fl.push(["Acting head", 1]);
  if (a.perf < 42) fl.push(["Failing", 1]); else if (a.perf < 55) fl.push(["Struggling", 0]);
  if (ethKnown(h, X.show)) fl.push(["Ethics questions", 1]);
  if (h && (h.rel || 0) <= -15) fl.push(["Strained with you", 1]);
  if (a.stf < 50) fl.push(["Thin staffing", 0]);
  if ((a.ov || 0) > 0.5) fl.push(["Court setbacks", 0]);
  if (probe) fl.push(["Under investigation", 1]);
  return { a, h, id: a.id, dept: (AGD.find(x => x[0] === a.id) || [0, a.id])[1], title: AGT[X.show][a.id], fl, n: pend.length, al,
    eff: CATS[a.iss] ? X.eff[a.iss] : null, attn: fl.filter(f => f[1]).length * 2 + fl.length + pend.length * 3 };
}
// What anyone outside the administration can know: an official's private character is not public. An executive saw the vetting file of the people
// who serve them; for everyone else there is an ethics question only once a probe is open. (Before, a hidden trait put the label on four officials in ten.)
function ethKnown(h, l) { return !!h && (!!h.sc || h.int < 0.4 && !!(chief(l) || {}).P); }
function ethWord(h, l) { return ethKnown(h, l) ? "ethics questions" : (chief(l) || {}).P ? (h.int > 0.65 ? "clean record" : "ordinary record") : "no ethics finding against them"; }
// Ranked list of what needs the player: soonest deadline first, vacancies and emergencies ahead of routine business.
function xgQueue(X) {
  const out = [];
  for (const it of X.items) {
    const left = it.due - G.n.q;
    out.push({ kind: "item", it, left, bill: it.bill ? G.bills.find(b => b.id == it.bill) : null, w: left * 10 - (it.pri || 0) - (it.fu ? 30 : 0) });
  }
  for (const b of X.desk) out.push({ kind: "bill", b, left: 0, w: -3 });
  for (const x of X.needs) out.push({ kind: x.k, left: 2, w: x.k === "court" ? 4 : 8 }); // a court seat is one decision, the whole cabinet is one (execNeeds in screens.js)
  if (X.em) out.push({ kind: "em", em: X.em, left: Math.max(0, X.em.q1 - G.n.q), w: -1 });
  return out.sort((a, b) => a.w - b.w);
}
const xgDue = left => (left <= 1 ? "This quarter" : left + " quarters left");

// ---------- shared pieces ----------
// A builder that throws must never blank the screen or fail silently: the section says so, and the failure is counted.
function xgSafe(what, fn) {
  try { return fn(); } catch (e) {
    XGERR.n++; XGERR.last = what + ": " + (e && e.message ? e.message : e);
    if (typeof console !== "undefined" && console.error) console.error("Executive preview: " + what + " could not be drawn.", e);
    return `<p class="xg-err" role="alert">${xgE(what)} could not be drawn (${xgE(e && e.message)}). Choose Original under Preview layout to use the shipped screen.</p>`;
  }
}
function xgHero(X) {
  const { l, show } = X;
  const scene = scenePaintH(show === "F" ? "president-office" : "governor-office");
  if (!l) { const act = ags(show).filter(a => !headOf(a)).length; return `<div class="xhero xm-chief">${scene}${xheroFaceH(show)}<div class="ht"><div><h2>${chN(show)} ${xgE(X.chief.nm)} ${PB(X.chief.p)}</h2><p class="xm-role">${xgRole()}</p></div>${act ? `<div class="m">${nn(act, "department")} run by acting heads</div>` : ""}</div></div>`; }
  // The status line holds only what is true now and stands nowhere else on the page: no zeros, no budget, no vice president.
  const cases = G.ct.cs.filter(x => x.st != "closed" && x.lv === l).length, ord = X.E.ord.filter(o => o.st === "active" && o.l === l).length;
  const facts = [ord ? `${ord} order${ord === 1 ? "" : "s"} in force` : "", cases ? `<button class="lnk" onclick="tab='Courts';CTV='${l}';render()">${cases} case${cases === 1 ? "" : "s"} before the courts</button>` : ""].filter(Boolean);
  return `<div class="xhero">${scene}<div class="ht"><div><h2>${l == "F" ? "The White House" : "The Governor’s Mansion"}</h2></div>${facts.length ? `<div class="m">${facts.join(" · ")}</div>` : ""}</div></div>`;
}
const xgNm = h => `<button class="lnk xg-nm" onclick="openPro(${h.id})">${xgE(h.nm)}</button>`;
const xgPf = (h, sz, priority=false) => (h ? `<button class="lnk xg-pf" onclick="openPro(${h.id})" aria-label="Open profile of ${xgE(h.nm)}">${portrait(h, sz,priority?"priority":"")}</button>` : `<span class="xg-pf xg-empty" style="width:${sz}px;height:${sz}px" aria-hidden="true">?</span>`);
const xgPfStatic = (h, sz) => (h ? `<span class="xg-pf">${portrait(h, sz)}</span>` : `<span class="xg-pf xg-empty" style="width:${sz}px;height:${sz}px" aria-hidden="true">?</span>`);
const xgFl = fl => fl.map(f => `<span class="xg-fl${f[1] ? " bad" : ""}">${xgE(f[0])}</span>`).join("");
const xgPerf = a => `<span class="xg-perf" role="img" aria-label="Performance ${Math.round(a.perf)} of 100, ${xgPerfW(a.perf)}"><span class="xg-bar"><i style="width:${cl(a.perf, 0, 100)}%" class="${a.perf < 42 ? "lo" : a.perf < 55 ? "md" : a.perf < 72 ? "ok" : ""}"></i></span><b>${Math.round(a.perf)}</b></span>`;
// A closed section stores its builder and draws nothing; opening it builds the body once. An open section (the player
// opened it earlier) is built now. `XGV.open` survives re-renders; the closures do not outlive the render that made them.
function xgAcc(X, key, label, hint, build) {
  if (!build) return `<div class="xg-acc xg-acc-off"><div class="xg-acc-s"><span>${label}</span><small>${hint}</small></div></div>`;
  // While a budget is being drafted or negotiated the Budget section starts open (until the player closes it), so "Open the budget desk" on a decision actually shows the desk.
  const open = XGV.open[key] !== undefined ? !!XGV.open[key] : (key === "bud" && xgBudgetOpen(X) && X.E.bud.st !== "done" && !X.items.some(i => i.sub === "bud")); if (!open) X.lazy[key] = build;
  return `<details class="xg-acc"${open ? " open" : ""} ontoggle="xgTog('${key}',this)"><summary><span>${label}</span><small>${hint}</small></summary><div class="xg-acc-b" data-xg-lazy="${open ? "" : key}">${open ? xgSafe(label, build) : ""}</div></details>`;
}
let XGLAZY = {};
function xgTog(key, el) {
  XGV.open[key] = !!el.open;
  const b = el.querySelector(".xg-acc-b");
  if (el.open && b && b.getAttribute("data-xg-lazy") === key && XGLAZY[key]) { b.innerHTML = xgSafe(key, XGLAZY[key]); b.setAttribute("data-xg-lazy", ""); }
}
// First in line: the vice president for a President, the lieutenant governor (or the officer who stands in for one) for a governor.
// Read-only: names come from what the game stores (G.vp, G.lt) and the rule from the office, never from rendering-time people.
// The home state's own rule for how long the first in line serves (campaign.js GVVAC, GVACT; sources in docs/research/lieutenant-governors.md).
const gvRuleH = () => {
  const st = G.home, w = { GA: "until the next general election, when voters choose someone for the rest of the term", OR: "until the next general election, when voters choose someone for the rest of the term", WY: "until the next general election, when voters choose someone for the rest of the term", NJ: "until the next November election, when voters choose someone for the rest of the term",
    ME: "until the next general election if the vacancy comes more than 90 days before that year’s primary, and otherwise for the rest of the term", NH: "until a new election, or for the rest of the term if it is already in its last year", WV: "until a new election, or for the rest of the term if three years of it have passed",
    TN: "until the next general election if the vacancy comes in the first 18 months, and otherwise for the rest of the term", UT: "until the next general election if the vacancy comes in the first year, and otherwise for the rest of the term", WA: "until the next general election if that falls in the first two years, and otherwise for the rest of the term" }[calOn() ? st : ""];
  return `${GVACT.has(st) ? "acts as governor" : "takes the oath and serves"} ${w || "for the rest of the term"}`;
};
const chief_p = l => (typeof chief == "function" && chief(l) ? chief(l).p : "");
function xgSuccH(l) {
  const f = l == "F", v = f ? (typeof vpOf == "function" && vpOf()) : (typeof ltOf == "function" && ltOf());
  if (!f && typeof ltTitle != "function") return "";
  const T = f ? "Vice President" : ltTitle();
  const rule = !v ? (f ? "" : "The game fills it about a year after it falls empty.") : f ? "If the presidency falls vacant, the Vice President takes the oath and serves out the term."
    : `If the governorship falls vacant, ${T == "Lieutenant Governor" ? "the Lieutenant Governor" : "the " + xgE(T)} ${gvRuleH()}${T == "Lieutenant Governor" && typeof ltSep == "function" && ltSep() ? (v.p !== chief_p(l) ? ", although the two belong to different parties: this state elects them separately" : ". This state elects the two separately, so they can belong to different parties") : ""}. Their old office then stands empty for about a year before someone new takes it.`;
  return `<li class="xm-card xm-next"><div class="xm-top">${xmFace(v)}<div class="xm-t"><h4>${xgE(T)}</h4>${v ? `<p class="xm-nm">${xgNm(v)} ${PB(v.p)}</p>` : `<p class="xm-nm">The office is empty</p>`}${f && v ? "" : `<p>First in line to ${f ? "the presidency" : "the governorship"}</p>`}</div></div>${f && v ? `<p class="xm-eff">${rule}</p>` : rule ? `<details class="xm-rule"><summary>How that works</summary><p>${rule}</p></details>` : ""}</li>`;
}
function xgNomH(n, l, bare) {
  // The gold button marks the strongest option only: the candidate with the best chamber margin who would likely be confirmed and has neither ethics questions nor a thin résumé. Nobody is highlighted otherwise.
  let best = -1; n.proj.forEach((r, i) => { const m = n.cands[i]; if (r.ok && m.int >= 0.4 && m.cmp >= 0.45 && (best < 0 || r.y - r.n > n.proj[best].y - n.proj[best].n)) best = i; });
  const row = (m, i) => { const r = n.proj[i];
    return `<div class="cand">${portrait(m, 44)}<div><b>${xgE(m.nm)}</b> ${PB(m.p)} <small class="m">${xgE(jobSay(m))}</small><br><small class="m">${m.cmp > 0.68 ? "highly capable" : m.cmp < 0.45 ? "thin résumé" : "capable"} · ${m.int > 0.65 ? "clean record" : m.int < 0.4 ? "ethics questions" : "ordinary record"} · ${xgIdeoW(m.ideo)}${i === 2 ? " · bipartisan pick" : ""}</small><br><small class="${r.ok ? "xg-ok" : "xg-no"}">Chamber outlook ${r.y}–${r.n}: ${r.ok ? "likely confirmed" : "likely rejected"}</small></div><button class="${i === best ? "" : "s"}" onclick="xNom(${n.id},${i})"${i === best ? ' title="Best chance of confirmation among candidates with a clean record and a sound résumé. It is not a recommendation."' : ""}>Nominate</button></div>`; };
  const rows = n.cands.map(row), rest = rows.length - 1;
  return `<div class="xg-nom">${bare ? "" : `<b>${xgE(AGT[l][n.ag])}</b>`}<div class="xg-cands" data-n="${rows.length}">${rows.join("")}</div>${rest > 0 ? `<button type="button" class="lnk xg-more" aria-expanded="false" onclick="const n=this.closest('.xg-nom');n.classList.toggle('all');this.setAttribute('aria-expanded',n.classList.contains('all'));this.textContent=n.classList.contains('all')?'Show only the first candidate':'${rest} other candidate${rest > 1 ? "s" : ""}'">${rest} other candidate${rest > 1 ? "s" : ""}</button>` : ""}</div>`;
}
const xgOpts = it => `<div class="xg-act">${it.opts.map((o, i) => `<button class="${i ? "s" : ""}" onclick="${it.sub === "bud" && o.id === "go" ? `xgBudgetGo(${it.id})` : `inboxAct(${it.id},'${o.id}')`}">${xgE(o.l)}</button>`).join("")}</div>`;
// "Open the budget desk", from any page (inboxAct calls xgBudgetShow): open the Budget section and bring it into view.
function xgBudgetGo(id) { inboxAct(id, "go"); }
function xgBudgetShow() { XGV.open.bud = true; setTimeout(() => { const e = document.querySelector(".xg-levers .xg-acc[open]") || document.querySelector(".xg-levers"); bringIn(e); }, 60); }
// Line-item veto (44 states): the governor may strike spending items; the legislature votes on putting them back. A choice here also means signing the rest.
const ilvSet = (id, i) => { const k = "i" + id, a = G.act[k] || [], j = a.indexOf(i); G.act[k] = j >= 0 ? a.filter(z => z !== i) : [...a, i].sort((p, q) => p - q); if (G.act[k].length && G.act["x" + id] === undefined) G.act["x" + id] = 1; msg = G.act[k].length ? "You will sign the bill and strike the items marked. The legislature can vote to restore them." : "No items marked: the bill will be signed as passed."; render() };
function xgIlv(b) {
  const idx = typeof ilvItems === "function" ? ilvItems(b) : []; if (!idx.length) return "";
  const sel = G.act["i" + b.id] || [], x = G.gov, nm = "Line-item veto (" + sn(G.home) + " governors may strike spending items)";
  return `<div class="xg-ilv"><small class="xg-tag">${xgE(nm)}</small>${idx.map(i => `<label class="xg-ilv-i"><input type="checkbox" ${sel.includes(i) ? "checked" : ""} onchange="ilvSet(${b.id},${i})"> Strike: ${xgE(D(b.fin[i], h0()))}</label>`).join("")}${sel.length ? `<small class="m">Signing strikes ${sel.length} item${sel.length > 1 ? "s" : ""}; the legislature votes on restoring ${sel.length > 1 ? "them" : "it"} (${xgE(ovLab(chs(false)[0]))} in each chamber).</small>` : ""}</div>`;
}
function xgBillRow(X, b) {
  const ch = G.act["x" + b.id], sp = b.sp && b.sp.id ? who(b.sp.id) : null;
  return `<li class="xg-q xg-bill hot"><div class="xg-q-h">${sp ? xgPf(sp, 40) : ""}<div><small class="xg-tag">Bill awaiting your signature${sp ? " · introduced by " + xgE(sp.nm) : ""}</small><b>${xgE(b.t)}</b></div><span class="xg-due hot">This quarter</span></div>
    ${finText(b) ? `<p class="m">${xgE(finText(b))}</p>` : ""}${finDiff(b) ? `<p class="m">${xgE(finDiff(b))}</p>` : ""}${xgIlv(b)}<div class="xg-act"><button class="${ch === 0 ? "s" : ""}" aria-pressed="${ch === 1}" onclick="setAct('x${b.id}',1)">Sign${ch === 1 ? " (chosen)" : ""}</button><button class="s" aria-pressed="${ch === 0}" onclick="setAct('x${b.id}',0)">Veto${ch === 0 ? " (chosen)" : ""}</button>${ch === undefined ? '<small class="m">' + unsgLine(b) + "</small>" : ""}</div>${xgSafe("The bill’s desk notes", () => deskH(b))}</li>`;
}
function xgItem(X, r, compact) {
  const it = r.it, m = it.mid ? who(it.mid) : null, hot = r.left <= 0, l = X.l;
  const ag = it.ag ? (AGD.find(x => x[0] === it.ag) || [0, ""])[1] : "";
  const head = `<div class="xg-q-h">${m ? xgPf(m, 40) : ""}<div><small class="xg-tag">${xgE((it.tag||KIND[it.k]) || "Note")}${ag ? " · " + xgE(ag) : ""}</small><b>${xgE(it.t)}</b></div><span class="xg-due${hot ? " hot" : ""}">${xgDue(r.left)}</span></div>`;
  const body = `<p>${xgE(it.body)}</p>${relLine(m, m && jobSay(m))}${it.why ? `<p class="xg-why"><b>Why it matters:</b> ${xgE(it.why)}</p>` : ""}${r.bill ? xgSafe("The bill’s desk notes", () => deskH(r.bill)) : ""}`;
  if (compact) return `<li class="xg-q${hot ? " hot" : ""}">${head}${xgOpts(it)}<details class="xg-more"><summary>Briefing and consequences</summary>${body}</details></li>`;
  return `<li class="xg-q${hot ? " hot" : ""}">${head}${body}${xgOpts(it)}</li>`;
}
function xgRowH(X, r, compact) {
  if (r.kind === "item") return xgItem(X, r, compact);
  if (r.kind === "bill") return compact ? xgBillRow(X, r.b) : `<li class="xg-q xg-bill">${stgPrintH(r.b.t, "On your desk", "")}${xgSafe("The bill", () => signH(r.b))}</li>`;
  if (r.kind === "cab" || r.kind === "court") { const T = officeExecTitle(r.kind); return `<li class="xg-q"><div class="xg-q-h"><div><small class="xg-tag">${T.tag}</small><b>${xgE(T.t)}</b></div><span class="xg-due">No deadline</span></div>${r.kind === "cab" ? xmCabPick(X) : xmCourtPick(X.l)}</li>`; }
  const e = r.em;
  return `<li class="xg-q hot"><div class="xg-q-h"><div><small class="xg-tag">Emergency</small><b>${xgE(e.k)}: emergency powers in force</b></div><span class="xg-due hot">Until ${qlab(e.q1)}</span></div><p>Orders issued under emergency powers end with the emergency unless the legislature extends it.</p></li>`;
}
function xgSwitch() {
  const m = xgMode(), B = [["a", "A · Briefing"], ["b", "B · Cabinet room"], ["", "Original"]];
  return `<div class="xg-switch" role="group" aria-label="Executive preview layout"><span>Preview layout</span>${B.map(x => `<button class="s${m === x[0] ? " on" : ""}" aria-pressed="${m === x[0]}" onclick="xgSet('${x[0]}')">${x[1]}</button>`).join("")}</div>`;
}
// Choosing a layout turns the older Executive desk preview off, because that one draws after the page and would cover this.
const xgSet = v => { if (typeof stSet === "function") { if (v && ST.ex2) stSet("ex2", 0, true); stSet("exg", v); } };
const xgBudgetOpen = X => { const B = X.E.bud; return !!(X.l && B && B.st && B.l === X.l && B.fy); };
const xgBudgetHint = X => { const B = X.E.bud; return !xgBudgetOpen(X) ? "No budget is open this quarter" : B.st === "done" ? `FY${B.fy} budget settled` : `FY${B.fy} · ${B.st === "talks" ? `negotiating with ${B.l === "F" ? "Congress" : "the legislature"}` : "being drafted"}`; };
function xgProgramHint(X) {
  const R = G.bills.filter(b => b.req && b.lvl === X.l && b.st !== "dead" && b.st !== "law").length;
  return R ? `${R} request${R === 1 ? "" : "s"} before ${G.off === 2 ? "Congress" : "the legislature"}` : "Nothing asked yet";
}
const xgOrdersActive = X => X.E.ord.filter(o => o.st === "active" && o.l === X.l).length;

// ---------- A · Briefing ----------
function xgCabTable(X) {
  const { l, show, rows } = X;
  return `<ul class="xm-cab">${xgSafe("First in line", () => xgSuccH(show))}${rows.map(r => {
    const nom = r.h ? null : X.E.nom.find(n => n.l === show && n.ag === r.id && n.st === "vote"), m = nom && nom.cands ? nom.cands[nom.pick] : null, fl = r.fl.filter(f => f[0] !== "Acting head" && !/^(Failing|Struggling)$/.test(f[0])).slice(0, 2);
    const rel = r.h && (r.h.mem || []).length ? relLbl(r.h) : "", eff = r.eff != null && Math.abs(r.eff) >= 1 ? `Each ${CATS[r.a.iss]} dollar does ${Math.abs(r.eff)}% ${r.eff >= 0 ? "more" : "less"} than usual` : "";
    const say = r.h ? `${xmSkill(r.h)}${l && r.h.int > 0.65 ? ", clean record" : ""}` : m ? `Waits for the ${upN(show)} vote` : "";
    return `<li class="xm-card${r.h || m ? "" : " xm-open"}" data-ag="${r.id}"><div class="xm-top">${xmFace(r.h || m, r.id)}<div class="xm-t"><h4>${xgE(r.dept)}</h4><p class="xm-nm">${r.h ? `${xgNm(r.h)} ${PB(r.h.p)}` : m ? `${xgE(m.nm)} ${PB(m.p)}` : "Acting head"}</p>${say ? `<p>${say}</p>` : ""}${ownAG(show, r.a) ? `<p>${agTag()}</p>` : ""}</div></div>
      ${eff ? `<p class="xm-eff">${eff}</p>` : ""}${rel || fl.length ? `<p class="xm-fl">${rel ? `<span class="xg-fl">${xgE(rel)}</span>` : ""}${xgFl(fl)}</p>` : ""}<div class="xm-perf"><span>Performance</span>${xgPerf(r.a)}<em>${xgPerfW(r.a.perf)}</em></div>
      ${!l || ownAG(show, r.a) ? "" : r.h ? `<button class="s xm-go" onclick="xFire('${show}','${r.id}')" aria-label="Replace ${xgE(r.h.nm)}">Replace</button>` : m ? "" : `<button class="s xm-go xm-pickgo" onclick="xmPick('${r.id}',1)" aria-label="Choose a nominee for ${xgE(r.title)}">Choose a nominee</button>`}</li>`; }).join("")}</ul>`;
}
// What a legislator's desk really covers: state legislators pass the state budget; the Senate alone confirms federal nominees; the House does not.
function xgRole() { const o = G.off; return o < 0 ? "You hold no office. You can read how the government is run, but you decide nothing here." : o == 4 ? "As a member of the House you pass the federal budget, can investigate and can impeach; the Senate confirms nominees." : o == 5 ? "As a senator you confirm nominees, pass the federal budget and can investigate." : "As a legislator you vote on the budget that pays for these departments. In some states senators also confirm their heads." }
// Layout A: bills to sign first, side by side, then every other matter as a row that opens. The most urgent one is open until the player opens another.
// A matter with a single way forward shows its button in the row. The rows use the same decision cards as the Office and Courts screens.
const xgKey0 = r => r.kind + (r.it ? r.it.id : "");
const xgOneWay = r => r.kind === "item" && r.it.opts.length === 1 && !r.bill;
function xgMatters(X) {
  const bills = X.queue.filter(r => r.kind === "bill"), rest = X.queue.filter(r => r.kind !== "bill" && r.kind !== "em"), first = rest.find(r => !xgOneWay(r)), l = X.l;
  const cur = XGV.row !== undefined && rest.some(r => xgKey0(r) === XGV.row) ? XGV.row : first ? xgKey0(first) : "";
  // Together with the undecided bills this is part of the count on the Office page; the rest of that count is named beside it, so the two pages always add up.
  const mine = rest.length + bills.filter(r => !sigDone(r.b)).length, more = Math.max(0, X.W.total - mine);
  const link = more ? `<button class="lnk xm-more" onclick="tab='Office';render()">${more} more ${more === 1 ? "decision waits" : "decisions wait"} on your Office desk</button>` : "";
  const em = X.em ? `<p class="xm-em"><b>${xgE(X.em.k)}: emergency powers in force until ${qlab(X.em.q1)}.</b> Orders issued under them end then, unless the legislature extends the emergency.</p>` : "";
  const meta = r => {
    const it = r.it, m = it && it.mid ? who(it.mid) : null, ag = it ? it.ag : "", T = it ? null : officeExecTitle(r.kind);
    const own = it ? it.tag || ({ bud: "Budget" })[it.sub] || (it.k === "exec" ? (ag ? "" : /^Lawsuit/.test(it.t) ? "Court case" : /^Clemency/.test(it.t) ? "Clemency" : /address/i.test(it.t) ? "Speech" : "Your office") : KIND[it.k]) || (ag ? "" : "Note") : T.tag;
    return { it, k: xgKey0(r), m, t: it ? it.t : T.t, tag: `${own}${ag ? (own ? " · " : "") + ((AGD.find(x => x[0] === ag) || [0, ""])[1]) : ""}`, hot: r.left <= 0, due: it ? xgDue(r.left) : "No deadline" };
  };
  // Every matter has a tab; one stands on the stage at a time (stage.js).
  const now = rest.find(r => xgKey0(r) === cur) || rest[0];
  const tabOf = r => { const M = meta(r), on = r === now; return `<button type="button" role="tab" class="xg-t${on ? " on" : ""}" data-k="${M.k}" aria-selected="${on}" tabindex="${on ? 0 : -1}" onclick="xgMat('${M.k}')" onkeydown="xgMatKey(event)"><span class="xg-r-f">${M.m ? portrait(M.m, 40) : `<i>${ic(!M.it ? "people" : M.it.sub === "bud" ? "laws" : "draft", 20)}</i>`}</span><span class="xg-t-t"><b>${xgE(M.t)}</b><small>${xgE(M.tag)}${M.it ? ` · <em${M.hot ? ' class="hot"' : ""}>${M.due}</em>` : ""}</small></span></button>`; };
  const stage = r => { const M = meta(r), it = M.it, kick = `${xgE(M.tag)} · ${M.due}`;
    if (r.kind === "cab") return xmCabPick(X);
    const poster = M.m ? stgPosterH(M.m, [postSay(M.m)]) : r.kind === "court" ? "" : stgPrintH(M.t, M.tag.split(" · ")[0], "", stgDeskKind({ tag: "executive", t: M.t }));
    if (xgOneWay(r)) { const [lead, more] = stgLead(it.body, 2); return stgH({ k: "item", scene: X.show === "F" ? "president-office" : "governor-office", poster, kick, h: xgE(it.t), say: `<p class="bst-lead">${xgE(lead)}</p>${more || it.why ? `<details class="bst-more"><summary>More on this</summary><p>${xgE([more, it.why].filter(Boolean).join(" "))}</p></details>` : ""}`,
      acts: it.opts.map((o, i) => ({ main: !i, t: xgE(o.l), on: it.sub === "bud" && o.id === "go" ? `xgBudgetGo(${it.id})` : `inboxAct(${it.id},'${o.id}')` })) }); }
    return stgH({ k: "item", poster, kick, h: xgE(M.t), say: `<div class="xg-r-b">${r.kind === "court" ? xmCourtPick(l) : it.sub === "bud" ? `<ol class="xg-plain">${xgItem(X, r, false)}</ol>` : itemH(it)}</div>` });
  };
  const n = bills.filter(r => !sigDone(r.b)).length;
  const sheets = `<ol class="xg-list xg-sheets" data-n="${bills.length}">${bills.map(r => xgRowH(X, r, false)).join("")}</ol>`, said = n ? `${n} ${n === 1 ? "bill waits" : "bills wait"} for your signature` : "You have decided these bills";
  // A bill is decided this quarter or goes its own way, so undecided bills stand open and first; once decided they fold to one line and the other matters lead.
  const sign = !bills.length ? "" : rest.length && !n ? `<details class="xg-sec xg-sign bill-fold"${XGV.sg ? " open" : ""} ontoggle="XGV.sg=this.open"><summary><b id="xga-b">${said}</b><span>${bills.map(r => xgE(r.b.t)).join(" · ")}</span><em>Read again</em></summary>${sheets}</details>`
    : `<section class="xg-sec xg-sign" aria-labelledby="xga-b"><div class="xg-sh"><h3 id="xga-b">${n ? `Waiting for your signature <b>${n}</b>` : said}</h3>${rest.length ? "" : link}</div>${sheets}</section>`;
  return em + sign
    + (rest.length ? `<section class="xg-sec xg-rows xg-desk" aria-labelledby="xga-q"><div class="xg-sh"><h3 id="xga-q">Needs your decision <b>${rest.length}</b></h3>${link}</div>${rest.length > 1 ? `<div class="xg-tl" role="tablist" aria-labelledby="xga-q">${rest.map(tabOf).join("")}</div>` : ""}<div class="xg-now" data-k="${xgKey0(now)}"${rest.length > 1 ? ` role="tabpanel" aria-label="${xgE(meta(now).t)}"` : ""}>${xgSafe("This matter", () => stage(now))}</div></section>` : bills.length ? "" : `<section class="xg-sec xg-rows xg-quiet" aria-labelledby="xga-q"><div class="xg-sh"><h3 id="xga-q">Nothing here needs an answer</h3>${link}</div><p class="xg-none">Department heads come to you when they need a decision. Until then you can ask for a law, plan the budget or sign an order below.</p></section>`);
}
// ---- filling a post ----
// A post run by an acting official shows the department’s own sign, not a person who is not there.
const XMIC = { edu: "book", hlt: "shield", inf: "map", wel: "people", hou: "home", com: "coin", jus: "gavel" };
const xmFace = (h, dep) => (h ? `<button class="lnk xm-face" onclick="openPro(${h.id})" aria-label="Open profile of ${xgE(h.nm)}">${portrait(h, 96)}</button>` : `<span class="xm-face xm-none${dep ? " xm-dep" : ""}" aria-hidden="true">${dep ? ic(XMIC[dep] || "office", 34) : ""}</span>`);
const xmSkill = m => (m.cmp > 0.68 ? "Highly capable" : m.cmp < 0.45 ? "Thin résumé" : "Capable");
const xmVoteH = (r, l) => (r ? `${upN(l)} about ${r.y} to ${r.n}: ${r.tie ? "the Vice President can break the tie" : r.ok ? "likely confirmed" : "likely rejected"}` : "");
const xmPost = l => { const v = cabOpen(l), p = deskPick(l, "cab"); return v.some(a => a.id === XGV.post) ? XGV.post : v[0] ? v[0].id : p ? p.ag : null; };
function xmCabPick(X) {
  const l = X.l, V = cabOpen(l), id = xmPost(l), n = X.noms.find(z => z.ag === id), a = agOf(l, id), ready = X.noms.length;
  const nm = z => xgE((AGD.find(q => q[0] === z) || [0, z])[1]);
  const chips = V.length > 1 ? `<div class="xm-posts" role="group" aria-label="Empty posts">${V.map(z => `<button class="s${z.id === id ? " on" : ""}" aria-pressed="${z.id === id}" onclick="xmPick('${z.id}')">${nm(z.id)}</button>`).join("")}</div>` : "";
  const view = m => xgIdeoW(m.ideo) + (Math.abs(m.ideo - G.me.ideo) < 0.28 ? ", close to yours" : (m.ideo > 0) !== (G.me.ideo > 0) ? ", from the other side" : m.ideo > G.me.ideo ? ", to your right" : ", to your left");
  const card = (m, i) => { const r = n.proj && n.proj[i], best = i === nomBest(n), all = r ? Math.max(1, r.y + r.n) : 1;
    return `<article class="bst-cand">${stgPosterH(m, [stgPn(stgPc(m)) + " · " + jobSay(m)])}<div class="bst-cb"><p>${xmSkill(m)}, ${m.int > 0.65 ? "clean record" : m.int < 0.4 ? "ethics questions" : "ordinary record"}<br>${xgE(stgUp(view(m)))}</p>${r ? `<div class="bst-vote ${r.ok ? "ok" : "no"}" role="img" aria-label="${xgE(xmVoteH(r, l))}"><i style="width:${Math.round(r.y / all * 100)}%"></i></div><p class="bst-vl"><b>${r.y} to ${r.n}</b> ${r.tie ? "The Vice President breaks a tie" : r.ok ? "Likely confirmed" : r.y === r.n ? "Likely rejected: a tie is not enough" : "Likely rejected"}</p>` : ""}<button type="button" class="${best ? "best" : ""}" onclick="xNom(${n.id},${i})" aria-label="Nominate ${xgE(m.nm)}">Nominate</button></div></article>`; };
  return stgH({ k: "cab", scene: X.show === "F" ? "president-office" : "governor-office", lab: "Fill your cabinet", kick: `${xgE(AGT[l][id])} · an acting official runs it now, at ${Math.round(a.perf)} of 100 (${xgPerfW(a.perf)})`, h: `Who should run ${nm(id)}?`,
    say: n ? `<div class="bst-cands">${n.cands.slice(0, 4).map(card).join("")}</div><p class="bst-vn">The bar is the ${upN(l)} vote you can expect today. The line marks half.</p>` : "", acts: n ? [] : [{ main: 1, t: "Ask your staff for three names", n: `Your choice needs a vote of the ${upN(l)}.`, on: `officeNameHead('${l}','${id}')` }],
    foot: chips || ready > 1 ? `<div class="bst-next">${chips ? `<em>Empty posts</em>${chips}` : ""}${ready > 1 ? `<button class="s" onclick="xNomAll('${l}')" data-t="They send only names that have the votes today, and leave the other posts to you.">Let staff choose for all ${ready} posts</button>` : ""}</div>` : "" });
}
function xmCourtPick(l) {
  const n = deskPick(l, "court"), it = n && G.inbox.find(i => i.sub === "nom" && i.nid === n.id && i.st === "open");
  if (it) return itemH(it);
  return `<div class="it xm-pick"><p>A justice shapes every ruling that reaches the bench, often for decades.</p>${n ? `<div class="xg-act"><button onclick="tab='Courts';CTV='${l}';render()">See the names</button></div>` : `<div class="xg-act"><button onclick="officeCourtNom('${l}',${(courtOpen(l)[0] || {}).i})">Ask your staff for three names</button></div>`}</div>`;
}
// Put the cabinet on the stage at one post, from a button under the stage or from the empty card in the cabinet.
function xmPick(id, go) { XGV.post = id; XGV.row = "cab"; render(); if (go) bringIn(document.querySelector(".xg-desk")); }
function xgMat(k) { XGV.row = k; render(); const t = document.querySelector(`.xg-t[data-k="${k}"]`); if (t) t.focus({ preventScroll: true }); }
function xgMatKey(e) {
  const T = [...document.querySelectorAll(".xg-t")], i = T.indexOf(e.currentTarget), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: T.length - 1 }[e.key]; if (j === undefined || i < 0) return;
  e.preventDefault(); xgMat(T[(j + T.length) % T.length].dataset.k);
}
function xgA(X) {
  const { l, show, rows } = X, E = X.E;
  const avg = Math.round(rows.reduce((s, r) => s + r.a.perf, 0) / rows.length), low = rows.reduce((m, r) => r.a.perf < m.a.perf ? r : m, rows[0]);
  const queue = l ? xgMatters(X) : "";
  const cab = `<section class="xg-sec" aria-labelledby="xga-c"><div class="xg-sh"><h3 id="xga-c">${l ? "Your cabinet" : "The cabinet"}</h3><small>Average performance ${avg} of 100</small></div>${xgCabTable(X)}</section>`;
  const nOrd = xgOrdersActive(X), nPr = X.probes.length;
  const levers = l ? `<section class="xg-sec xg-levers" aria-labelledby="xga-l"><div class="xg-sh"><h3 id="xga-l">What you can start yourself</h3><small>${G.cap} schedule slot${G.cap === 1 ? "" : "s"} left</small></div>
    ${xgAcc(X, "prog", `Ask ${l === "F" ? "Congress" : "the legislature"} for a law`, xgProgramHint(X), () => progH(l))}
    ${xgAcc(X, "bud", "Plan the budget", xgBudgetHint(X), xgBudgetOpen(X) ? budH : null)}
    ${xgAcc(X, "ord", "Sign an executive order", `Takes 1 slot${nOrd ? ` · ${nOrd} in force` : ""}`, () => ordCatH(l) + (X.E.ord.length ? `<h4 class="xm-sub">Orders in force and recent ones</h4>` + ordsH() : ""))}
    ${nPr ? xgAcc(X, "prb", "Under investigation", `${nPr} inquir${nPr === 1 ? "y" : "ies"}`, () => probesH()) : ""}</section>`
    : `<section class="xg-sec xg-levers"><div class="xg-sh"><h3>Executive orders</h3></div>${xgSafe("Orders in force", ordsH)}${nPr ? xgSafe("Investigations", probesH) : ""}</section>${G.off === 0 || G.off > 2 ? `<section class="xg-sec xg-from"><div class="xg-sh"><h3>${low.a.perf<avg-1?`${xgE(low.dept)} is the weakest department, at ${Math.round(low.a.perf)} of 100.`:"The departments are doing about equally well."}</h3><p>${low.a.perf<avg-1&&ownAG(show,low.a)?`${agWho()}. You vote on its money.`:`${show==="F"?"The President":"The governor"} ${low.a.perf<avg-1?"picks its head. You vote on its money.":ags(show).some(a=>ownAG(show,a))?"picks most of their heads. You vote on their money.":"picks their heads. You vote on their money."}`}</p></div><div class="xg-from-b"><button type="button" onclick="tab='Draft';render()">Draft a bill for a department</button><button type="button" class="s" onclick="openPro(${+X.chief.id})">Open ${show === "F" ? "the President" : "the governor"}’s file</button></div></section>` : ""}`;
  return `<div class="xg xg-a" data-xg="a">${xgHero(X)}<div class="xg-wrap"><div class="xg-main">${queue}${cab}</div><div class="xg-side">${levers}</div></div>${xgSwitch()}</div>`;
}

// ---------- B · Cabinet room ----------
function xgB(X) {
  const { l, show } = X;
  const nOrd = xgOrdersActive(X);
  const T = l ? [["desk", "Desk", X.queue.filter(r => r.kind !== "em" && !(r.b && sigDone(r.b))).length, X.hot], ["cabinet", "Cabinet", 0], ["budget", "Budget", 0], ["orders", "Orders", nOrd], ["program", "Program", 0]] : [["cabinet", "Cabinet", 0], ["orders", "Orders", nOrd]];
  const auto = X.hot ? "desk" : "cabinet";
  const cur = XGV.tab && T.some(t => t[0] === XGV.tab) ? XGV.tab : T.some(t => t[0] === auto) ? auto : T[0][0];
  const tabs = `<div class="xg-tabs" role="tablist" aria-label="Executive workspace">${T.map(t => `<button role="tab" id="xgt-${t[0]}" class="${cur === t[0] ? "on" : ""}${t[3] ? " hot" : ""}" aria-selected="${cur === t[0]}" aria-controls="xg-panel" tabindex="${cur === t[0] ? 0 : -1}" onclick="xgGo('${t[0]}')" onkeydown="xgKey(event)">${t[1]}${t[2] ? ` <b>${t[2]}</b>` : ""}</button>`).join("")}</div>`;
  let body = "";
  if (cur === "desk") body = X.queue.length ? `<ol class="xg-list compact">${X.queue.map(r => xgRowH(X, r, true)).join("")}</ol>` : `<p class="xg-none">Nothing is waiting. Department heads bring matters to you when they need a decision.</p>`;
  else if (cur === "cabinet") body = xgBCabinet(X);
  else if (cur === "budget") body = `<div class="xg-flat">${xgBudgetOpen(X) ? xgSafe("The budget desk", budH) : `<p class="xg-none">${xgE(xgBudgetHint(X))}. The budget desk opens when the fiscal year’s cycle begins.</p>`}</div>`;
  else if (cur === "orders") body = `<div class="xg-flat">${l ? xgSafe("Executive orders", () => ordCatH(l)) : ""}${xgSafe("Orders in force", ordsH)}${X.probes.length ? xgSafe("Investigations", probesH) : ""}</div>`;
  else body = `<div class="xg-flat">${xgSafe("The legislative program", () => progH(l))}</div>`;
  return `<div class="xg xg-b" data-xg="b">${xgHero(X)}${tabs}<section class="xg-panel" id="xg-panel" role="tabpanel" aria-labelledby="xgt-${cur}">${body}</section>${xgSwitch()}</div>`;
}
function xgBCabinet(X) {
  const rows = X.rows, sel = rows.find(r => r.id === XGV.ag) || rows.slice().sort((a, b) => b.attn - a.attn)[0];
  const list = rows.map(r => `<li><button class="xg-ag${r.id === sel.id ? " on" : ""}" aria-pressed="${r.id === sel.id}" onclick="xgPick('${r.id}')">${xgPfStatic(r.h, 36)}<span class="xg-ag-t"><b>${xgE(r.dept)}</b><small>${r.h ? xgE(r.h.nm) : "Acting head"}</small></span>${xgPerf(r.a)}${r.n ? `<span class="xg-n" aria-label="${r.n} decision${r.n === 1 ? "" : "s"} waiting">${r.n}</span>` : r.attn >= 3 ? '<span class="xg-n warn" aria-label="Needs attention">!</span>' : ""}</button></li>`).join("");
  return `<div class="xg-ms"><nav aria-label="Departments"><ul class="xg-aglist">${list}</ul></nav><section class="xg-detail" aria-label="${xgE(sel.dept)} department">${xgSafe("The department file", () => xgBDetail(X, sel))}</section></div>`;
}
function xgBDetail(X, r) {
  const { l, show, E } = X, a = r.a, h = r.h;
  const mem = h ? (h.mem || []).slice().sort((x, y) => y.q - x.q).slice(0, 3) : [];
  const pend = X.byAg[r.id] || [], nom = X.noms.filter(n => n.ag === r.id), probes = X.probes.filter(p => p.ag === r.id);
  const B = E.bud, bud = xgBudgetOpen(X) && B.st !== "done" && B.req && CATS[a.iss] && B.req[a.iss] != null;
  const stat = (k, v, s) => `<div class="xg-stat"><small>${k}</small><b>${v}</b>${s ? `<span>${s}</span>` : ""}</div>`;
  return `<header class="xg-dh">${xgPf(h, 64,true)}<div><h3>${xgE(r.dept)}</h3><p>${h ? `${xgE(r.title)} ${xgNm(h)} ${PB(h.p)}` : `${xgE(r.title)}: vacant, run by an acting official`}</p>${r.fl.length ? `<p>${xgFl(r.fl)}</p>` : ""}</div>
    <div class="xg-dact">${ownAG(show, a) ? `<span class="xg-fl">${agTag()}</span>` : l && h ? `<button class="s" onclick="xFire('${show}','${r.id}')">Replace</button>` : ""}${l && CATS[a.iss] ? `<button class="s" onclick="XSEL='${a.iss}';xgGo('orders')">Order on ${CATS[a.iss]}</button>` : ""}</div></header>
    ${pend.length ? `<div class="xg-dsec"><h4>Waiting on you</h4><ol class="xg-list compact">${pend.map(i => xgItem(X, { kind: "item", it: i, left: i.due - G.n.q, bill: i.bill ? G.bills.find(b => b.id == i.bill) : null }, true)).join("")}</ol></div>` : ""}
    ${nom.length ? `<div class="xg-dsec"><h4>Nominees</h4>${nom.map(n => xgNomH(n, l)).join("")}</div>` : ""}
    <div class="xg-dsec"><h4>How the department is doing</h4><div class="xg-stats">${stat("Performance", Math.round(a.perf) + "/100", xgPerfW(a.perf))}${stat("Staffing", Math.round(a.stf) + "%", a.stf < 50 ? "thin" : "adequate")}${stat("Morale", Math.round(a.mor), a.mor < 35 ? "collapsing" : a.mor < 55 ? "low" : "steady")}${stat("Budget", (a.bud >= 1 ? "+" : "") + Math.round((a.bud - 1) * 100) + "%", "against baseline")}${stat("Backlog", Math.round(a.bk * 12), "unresolved cases")}</div>
      ${r.eff != null ? `<p class="xg-fx">${xgE(r.dept)} performance makes ${CATS[a.iss]} programs about <b>${Math.abs(r.eff)}% ${r.eff >= 0 ? "more" : "less"} effective</b> than par${show === "F" ? " across the states" : ""}. It moves slowly: staffing, morale and the head’s competence all feed it.</p>` : `<p class="xg-fx">This department does not change a program area directly; it enforces and administers.</p>`}</div>
    ${h ? `<div class="xg-dsec"><h4>Your standing with ${xgE(h.nm)}</h4>${mem.length ? `<p>${xgE(relLbl(h))}; ${r.al > 0.75 ? "close to your politics" : r.al > 0.5 ? "broadly aligned with you" : "independent of you"} (${xgIdeoW(h.ideo)}); ${h.cmp > 0.68 ? "highly capable" : h.cmp < 0.45 ? "inexperienced" : "capable"}, ${ethWord(h, show)}.</p><ul class="xg-mem">${mem.map(e => `<li><small>${xgE(qlab(e.q))}</small> ${xgE(e.t)}</li>`).join("")}</ul>` : `<p>No history yet. ${r.al > 0.75 ? "Close to your politics" : r.al > 0.5 ? "Broadly aligned with you" : "Independent of you"} (${xgIdeoW(h.ideo)}); ${h.cmp > 0.68 ? "highly capable" : h.cmp < 0.45 ? "inexperienced" : "capable"}, ${h.int > 0.65 ? "clean record" : h.int < 0.4 ? "ethics questions" : "ordinary record"}.</p>`}</div>` : ""}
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
function xgRender(mode) {
  const l = exLv(), X = xgCtx(l, xgShow());
  const html = mode === "b" ? xgB(X) : xgA(X);
  XGLAZY = X.lazy; XGERR.rendered++;
  return html;
}

// The Settings screen belongs to the shared shell, so the preview adds its own row beside "Executive desk (preview)".
function xgSettingsRow() {
  if (typeof document === "undefined" || document.getElementById("xg-setrow")) return;
  const rows = [...document.querySelectorAll(".setr")], at = rows.find(r => /Older Executive desk/.test(r.textContent));
  if (!at) return;
  const cur = xgMode(), O = [["", "Original layout"], ["a", "Decisions first (standard)"], ["b", "Cabinet room"]];
  const d = document.createElement("div");
  d.className = "setr"; d.id = "xg-setrow";
  d.innerHTML = `<div><b>Executive</b><small>How decisions and your cabinet are shown.</small></div><div class="ctl"><select aria-label="Executive screen layout" onchange="xgSet(this.value)">${O.map(x => `<option value="${x[0]}"${cur === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select></div>`;
  at.parentNode.insertBefore(d, at);
}

// ---------- adapter ----------
// The page is not drawn twice. The Executive builder `vX` (the shell maps the tab to it on every render) and the shell's `banner` are wrapped, so with a layout
// chosen the shipped Executive markup is never built. A governor's or president's banner is a text masthead that repeats the
// hero and the top bar, so it goes; a legislator's banner carries the chamber's own painting, which the design lock keeps.
// If a layout throws, the shipped screen is returned in its place with a visible notice and the failure is counted.
(function () {
  if (typeof window === "undefined" || window.XGVIEW || typeof vX !== "function") return;
  try { const q = /[?&]exg=([a-z]*)/.exec(location.search); if (q && typeof ST !== "undefined") ST.exg = q[1] === "a" || q[1] === "b" ? q[1] : ""; } catch (e) { /* the page keeps the saved setting */ }
  const V0 = vX, banner0 = window.banner, base = window.render;
  const XGVIEW = {
    installed: true, fallbacks: 0,
    state() { return { mode: xgMode(), renders: XGERR.rendered, errors: XGERR.n, fallbacks: this.fallbacks, lastFailure: XGERR.last }; },
  };
  window.vX = function () {
    const m = xgMode();
    if (!m) return V0.apply(this, arguments);
    if (typeof ST !== "undefined" && ST.ex2) ST.ex2 = 0; // the older desk preview would draw over this layout (in memory only)
    try { return xgRender(m); } catch (e) {
      XGERR.n++; XGVIEW.fallbacks++; XGERR.last = "layout: " + (e && e.message ? e.message : e);
      if (console && console.error) console.error("Executive preview failed; the shipped screen is shown instead.", e);
      return `<p class="xg-err" role="alert">The preview Executive layout failed (${xgE(e && e.message)}), so the original screen is shown. Switch the layout off under Settings.</p>` + V0.apply(this, arguments);
    }
  };
  if (typeof banner0 === "function") window.banner = function (ni) {
    if (typeof tab !== "undefined" && tab === "Executive" && xgMode() && exLv()) return "";
    return banner0.apply(this, arguments);
  };
  if (typeof base === "function") window.render = function () {
    base.apply(this, arguments);
    xgSettingsRow();
    if (typeof tab !== "undefined" && tab === "Executive" && xgMode()) document.body.setAttribute("data-xg", xgMode()); else document.body.removeAttribute("data-xg");
    const f = XGV.focus && document.getElementById(XGV.focus);
    if (f) { f.focus({ preventScroll: true }); XGV.focus = null; }
  };
  window.XGVIEW = XGVIEW;
})();
