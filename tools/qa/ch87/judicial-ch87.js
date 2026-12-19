"use strict";
// CH87 package-only judicial workspaces (internal comparison candidate). Opt-in: nothing changes unless the page URL
// carries ?ch87=1 (both screens), ?ch87=courts or ?ch87=justice. Production files are not edited.
// Read-only: it only reads the live model. It never writes G, never calls rnd() or Math.random, never creates people,
// never touches storage. Every button calls the same production handler as before (CTV, CTC, JSUB, openPro, xNom,
// jDraft, itemH decisions). Courts and Justice only; every other screen keeps its production renderer.
(() => {
  const q = (() => { try { return new URLSearchParams(location.search).get("ch87"); } catch (e) { return null; } })();
  const MODE = { courts: q === "1" || q === "both" || q === "courts", justice: q === "1" || q === "both" || q === "justice" };
  if (!MODE.courts && !MODE.justice) return;
  document.documentElement.setAttribute("data-ch87", MODE.courts && MODE.justice ? "both" : MODE.courts ? "courts" : "justice");
  const plural = (n, a, b) => n + " " + (n === 1 ? a : b);
  const STG = { inj: "Injunction", trial: "Trial", appeal: "Appeal", sc: "Supreme Court", closed: "Closed" };
  const RES = { upheld: "Measure upheld", struck: "Struck down", partial: "Partly struck down", moot: "Moot" };

  // ---------------- Courts ----------------
  function caseDetail(c) {
    const last = c.hist && c.hist.length ? c.hist[c.hist.length - 1] : null;
    const prov = (c.provs || []).map(p => `<li>${(c.inv || []).includes(p.i) ? '<span class="pill bad">struck</span>' : c.st == "closed" ? '<span class="pill good">stands</span>' : '<span class="pill">at issue</span>'} ${esc(p.desc)}</li>`).join("");
    const hist = (c.hist || []).map(h => `<div class="c87-hist"><b>${esc(h.k)}</b>${h.vt.map(v => `<div>${esc(v.d.slice(0, 90))}: <b>${h.tier > 0 ? v.y + "–" + v.n + " " : ""}${v.y > v.n ? "invalid" : "valid"}${h.tier > 0 ? "" : " (one judge)"}</b></div>`).join("")}${h.vt[0] && h.vt[0].j ? `<details><summary>How each justice voted and why</summary>${h.vt[0].j.map(z => `<div><small><b>${esc(z.nm)}</b> ${z.inv ? "would strike" : "would uphold"}: ${z.T.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(t => `${esc(t[0])} ${t[1] > 0 ? "+" : ""}${t[1]}`).join("; ")}</small></div>`).join("")}</details>` : ""}</div>`).join("");
    return `<div class="c87-detail"><ul class="c87-prov">${prov}</ul>${c.arg ? `<p class="m">Defense argument: ${esc(ARGN[c.arg])}.</p>` : ""}${hist || '<p class="m">No ruling yet.</p>'}</div>`;
  }
  function caseRow(c, lv) {
    const open = CTC == c.id, closed = c.st == "closed", last = c.hist && c.hist.length ? c.hist[c.hist.length - 1] : null, vote = last && last.vt && last.vt[0];
    const mine = c.own || c.sp === 0 || (exLv() && (c.src == "order" ? (G.ex.ord.find(o => o.id == c.ord) || {}).l == exLv() : c.lv == exLv()));
    const ix = stIx(c);
    const status = closed ? `${RES[c.res] || "Closed"}${vote && last.tier > 0 && c.res !== "moot" ? (vote.y > vote.n ? ` · ${vote.y}–${vote.n} to strike` : ` · ${vote.n}–${vote.y} to uphold`) : last && last.tier === 0 && c.judge ? " · " + esc(c.judge.nm) : ""}` : `Next step in ${plural(Math.max(0, c.due - G.n.q), "quarter", "quarters")}`;
    return `<tr class="${open ? "open" : ""}"><th scope="row"><button class="lnk c87-case" id="c87-case-${c.id}" aria-expanded="${open}" onclick="CTC=${open ? "null" : c.id};render()">${esc(c.nm)}</button>${mine ? ' <span class="pill good">your case</span>' : ""}<small class="m">${esc(c.sub)}</small></th>
      <td>${esc(CLAIM[c.claim][0])}</td><td><span class="c87-pips" aria-label="Stage ${STG[c.st]}">${CSTG.map((s, i) => `<i class="${i < ix ? "dn" : i == ix ? "on" : ""}" title="${s}"></i>`).join("")}</span> ${STG[c.st]}</td><td class="stat">${status}<small class="m">filed ${qlab(c.q)}</small></td></tr>${open ? `<tr class="c87-open"><td colspan="4">${caseDetail(c)}</td></tr>` : ""}`;
  }
  function docketTable(list, lv, cap) {
    return `<table class="tb c87-tb"><caption class="sr">${esc(cap)}</caption><thead><tr><th scope="col">Case</th><th scope="col">Legal question</th><th scope="col">Stage</th><th scope="col">Status</th></tr></thead><tbody>${list.map(c => caseRow(c, lv)).join("")}</tbody></table>`;
  }
  function benchRoster(lv) {
    const B = benchOf(lv), L = B.filter(Boolean), m = benchMix(lv);
    const rows = B.map((j, i) => j ? `<li class="c87-j" data-philosophy="${phBand(j.ph)}" title="${esc(ph(j.ph) + ", " + METH[j.me] + ". Appointed " + qlab(j.apt.q) + " by " + j.apt.by + " (" + j.apt.p + ")")}"><span class="c87-pf">${portrait(j, 26)}</span><button class="lnk" id="c87-j-${j.id}" onclick="openPro(${j.id})">${i == 0 ? (lv === "F" ? "Chief Justice " : "Chief Judge ") : (lv === "F" ? "Justice " : "Judge ")}${esc(j.nm)}</button><small class="m">${esc(ph(j.ph))} · age ${jAge(j)} · since ${esc(qlab(j.apt.q).replace(/^Q\d\s*/, ""))}</small></li>`
      : `<li class="c87-j vac"><span class="c87-pf" aria-hidden="true">–</span><b>Vacant seat ${i + 1}</b><small class="m">${G.ex.nom.some(n => n.jud && n.l == lv && n.seat == i && n.st != "done") ? "nomination pending" : "awaiting a nominee"}</small></li>`).join("");
    return `<div class="c c87-block" data-c87="bench"><div class="c87-h"><h3>${ic("gavel", 14)} ${lv === "F" ? "The justices" : "The judges"}</h3><small class="m">${L.length} of ${B.length} seats filled</small></div>
      <p class="c87-align">Liberal ${m.lib} · Centrist ${m.mid} · Conservative ${m.con}. Alignment, not predicted votes.</p><ol class="c87-bench">${rows}</ol></div>`;
  }
  function nominees(lv, nom, I) {
    const free = nom.filter(n => !I.some(i => i.nid === n.id));
    const vac = G.ct.vac.filter(v => v.lv == lv);
    if (!free.length && (I.some(i => i.sub == "nom") || !vac.length)) return "";
    if (!free.length) return `<div class="c c87-block" data-c87="nominees"><h3>${ic("people", 14)} Vacancy and nominations</h3><p class="m">${vac.length ? `${plural(vac.length, "seat is", "seats are")} vacant. The ${lv === "F" ? "Senate" : "State Senate"} confirms every ${lv === "F" ? "justice" : "judge"}; the bench sits short until the ${lv === "F" ? "president" : "governor"} names someone the chamber will accept.` : "Every seat is filled. A nomination appears here when a seat opens."}</p></div>`;
    return `<div class="c c87-block" data-c87="nominees"><h3>${ic("people", 14)} Nominees awaiting the chamber</h3><p class="m">Confirmation is a vote. The outlook is how the chamber would vote today.</p>${free.map(n => n.cands.map((m, i) => { const r = n.proj && n.proj[i]; return `<div class="cand nom-cand">${portrait(m, 44)}<div><b>${esc(m.nm)}</b> ${PB(m.p)} <small class="m">${esc(m.job)}</small><br><small class="m">${esc(ph(m.ph))} · ${esc(METH[m.me])} · integrity ${m.int > .65 ? "clean" : m.int < .4 ? "questioned" : "ordinary"}</small><br><small class="m" style="color:${r && r.ok ? "var(--ok)" : "var(--no)"}">${r ? `Outlook ${r.y}–${r.n}: ${r.ok ? "likely confirmed" : "likely rejected"}` : "Outlook not projected"}</small></div><button class="${i ? "s" : ""}" id="c87-nom-${n.id}-${i}" onclick="xNom(${n.id},${i})">Nominate</button></div>`; }).join("")).join("")}</div>`;
  }
  function precedent(lv) {
    const P = G.ct.pr.filter(p => p.lv == lv);
    if (!P.length) return `<div class="c c87-block" data-c87="precedent"><h3>${ic("laws", 14)} Precedent</h3><p class="m">None yet. An appeals or Supreme Court ruling binds later cases on the same question.</p></div>`;
    const by = {}; for (const p of P) (by[p.claim] = by[p.claim] || []).push(p);
    return `<div class="c c87-block" data-c87="precedent"><h3>${ic("laws", 14)} Precedent</h3>${Object.keys(by).map(k => { const L = by[k], up = L.filter(p => p.dir === "upheld").length, last = L[L.length - 1]; return `<div class="c87-prec"><b>${esc(CLAIM[k][0])}</b> <span class="pill good">${up} upheld</span> <span class="pill ${L.length - up ? "bad" : ""}">${L.length - up} struck</span><small class="m">Latest: ${last.tier === 2 ? "Supreme Court" : "appeals court"} ${esc(last.v || "")}, ${esc(qlab(last.q))}. ${esc(last.t)}.</small></div>`; }).join("")}</div>`;
  }
  function vCt87() {
    const lv = CTV, C = G.ct, cs = C.cs.filter(c => c.lv == lv), open = cs.filter(c => c.st != "closed").sort((a, b) => a.due - b.due), done = cs.filter(c => c.st == "closed").reverse();
    const vac = C.vac.filter(v => v.lv == lv), nom = G.ex.nom.filter(n => n.jud && n.l == lv && n.st == "pick");
    const I = openI().filter(i => i.k == "exec" && (i.sub == "nom" ? nom.some(n => n.id == i.nid) : /^ct|^Lawsuit|^Appeal/.test(i.sub || "") ? (C.cs.find(c => c.id == i.cid) || {}).lv === lv : false));
    const seats = (C.sc[lv] || []).length, filled = (C.sc[lv] || []).filter(Boolean).length, pr = C.pr.filter(p => p.lv == lv), next = open[0];
    const aw = I.length + nom.filter(n => !I.some(i => i.nid === n.id)).length;
    const nx = next ? Math.max(0, next.due - G.n.q) : null;
    const st = (l, v, s) => `<div class="c87-stat"><small>${l}</small><b>${esc(String(v))}</b><span>${s}</span></div>`;
    return `<section class="c87 c87-court" aria-label="Judicial workspace" data-c87-screen="courts">
 <header class="c87-head" data-c87="head"><div><small class="command-kicker">Judicial branch · ${esc(qlab(G.n.q))}</small><h2>${esc(lv === "F" ? CTN(lv) : sn(G.home) + " Supreme Court")}</h2></div>
  <div class="subnav" role="group" aria-label="Court level">${[["F", "Federal courts"], ["S", sn(G.home) + " courts"]].map(x => `<button id="c87-lv-${x[0]}" class="${CTV == x[0] ? "on" : ""}" aria-pressed="${CTV === x[0]}" onclick="CTV='${x[0]}';CTC=null;render()">${esc(x[1])}</button>`).join("")}</div></header>
 <div class="c87-strip" data-c87="strip">${st("Seats", filled + " / " + seats, "confirmed")}${st("Docket", open.length, "cases pending")}${st("Decided", done.length, "cases closed")}${st("Precedent", pr.length, "binding rulings")}${st("Next ruling", nx == null ? "—" : nx, nx == null ? "nothing scheduled" : nx === 1 ? "quarter away" : "quarters away")}${st("Awaiting you", aw, aw === 1 ? "decision" : "decisions")}</div>
 <p class="c87-note m">Courts hear only cases that arise from laws and orders actually enacted. A ruling can strike a single provision and keep the rest standing.</p>
 <div class="c87-cols"><div class="c87-main">
  ${I.length ? `<div class="c c87-block" data-c87="decisions"><h3>${ic("bell", 14)} Your decisions</h3>${I.map(itemH).join("")}</div>` : ""}
  ${nominees(lv, nom, I)}
  <div class="c c87-block" data-c87="docket"><div class="c87-h"><h3>${ic("gavel", 14)} Docket</h3><small class="m">${open.length} pending${vac.length ? ` · ${plural(vac.length, "seat", "seats")} vacant` : ""}</small></div>${open.length ? docketTable(open, lv, "Pending cases") : `<p class="m">No cases pending${cs.length ? "" : " and none decided yet"}. Lawsuits follow controversial laws and orders, usually within a few quarters of enactment.</p>`}</div>
  <div class="c c87-block" data-c87="decided"><div class="c87-h"><h3>${ic("clock", 14)} Decided cases</h3><small class="m">${done.length ? "Most recent first" : ""}</small></div>${done.length ? docketTable(done.slice(0, 8), lv, "Decided cases") + (done.length > 8 ? `<p class="m">Showing 8 of ${done.length}.</p>` : "") : `<p class="m">No decisions on record at this level yet.</p>`}</div>
 </div><div class="c87-side">${benchRoster(lv)}${precedent(lv)}
  <details class="court-route c87-route"><summary>How a case moves through the courts</summary><ol><li><b>Injunction.</b> One judge decides whether to pause the measure while the case proceeds.</li><li><b>Trial.</b> The merits are heard; each provision is scored separately.</li><li><b>Appeal.</b> A three-judge panel reviews the ruling.</li><li><b>Supreme Court.</b> The full bench decides and its ruling becomes precedent.</li></ol></details></div></div></section>`;
  }

  // ---------------- Justice ----------------
  const fmt = n => Math.round(n).toLocaleString("en-US");
  function jChart(pts, labels, unit, color, name, pct, rec) {
    const n = pts.length; if (!n) return `<p class="m c87-empty">No quarters recorded yet. The chart shows only quarters the model has recorded; the first point appears after the first quarter is advanced.</p>`;
    const W = 520, H = 150, L = 46, R = 12, T = 12, B = 24, mn0 = Math.min(...pts), mx0 = Math.max(...pts), pad = (mx0 - mn0) * .15 || Math.abs(mx0) * .05 || 1, mn = mn0 - pad, mx = mx0 + pad;
    const X = i => n === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (n - 1), Y = v => T + (1 - (v - mn) / (mx - mn)) * (H - T - B);
    const fy = v => pct ? Math.round(v) + "%" : v >= 100 ? fmt(v) : (Math.round(v * 10) / 10) + "";
    const line = n > 1 ? `<polyline points="${pts.map((v, i) => X(i).toFixed(1) + "," + Y(v).toFixed(1)).join(" ")}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>` : "";
    const dots = pts.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${n > 24 ? 2 : 3.5}" fill="${color}"><title>${esc(labels[i])}: ${fy(v)}</title></circle>`).join("");
    const lab = n === 1 ? `<text x="${X(0)}" y="${H - 6}" text-anchor="middle">${esc(labels[0])}</text>` : `<text x="${L}" y="${H - 6}">${esc(labels[0])}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(labels[n - 1])}</text>`;
    return `<figure class="c87-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name + ", " + unit + ": " + pts.map((v, i) => labels[i] + " " + fy(v)).join(", "))}"><g stroke="#3a4a5e" stroke-width="1"><line x1="${L}" y1="${Y(mx0).toFixed(1)}" x2="${W - R}" y2="${Y(mx0).toFixed(1)}" stroke-dasharray="2 4"/><line x1="${L}" y1="${Y(mn0).toFixed(1)}" x2="${W - R}" y2="${Y(mn0).toFixed(1)}" stroke-dasharray="2 4"/></g><g fill="#c8d2e0" font-size="11"><text x="${L - 6}" y="${(Y(mx0) + 4).toFixed(1)}" text-anchor="end">${fy(mx0)}</text><text x="${L - 6}" y="${(Y(mn0) + 4).toFixed(1)}" text-anchor="end">${fy(mn0)}</text>${lab}</g>${line}${dots}</svg><figcaption class="m">${esc(name)} · ${esc(unit)} · ${rec === false ? "current quarter" : plural(n, "recorded quarter", "recorded quarters")}${rec === false ? ": the current value only, because no quarter has been recorded yet. No trend is drawn." : n === 1 ? ". One observation: no trend is drawn." : ". Only recorded quarters are plotted."}</figcaption></figure>`;
  }
  globalThis.J87M = globalThis.J87M || "v";
  function measures(s, J) {
    const H = (J.h || []).slice(-60), nq = H.length, qs = H.map((x, i) => qlab(G.n.q - nq + 1 + i)), inm = jsum(J.inm), cf = J.cf != null ? J.cf : J.cr;
    const col = (i, k = 1) => H.map(x => x[i] != null ? x[i] * k : null).filter(v => v != null);
    const M = [
      { k: "v", n: "Violent crime", nv: J.O.v, now: Math.round(J.O.v), u: "offenses per 100,000 residents", start: J.V0 != null ? Math.round(J.V0) : null, ser: col(0), c: "#e0796f", bad: J.V0 && J.O.v > J.V0 * 1.1 },
      { k: "p", n: "Property crime", nv: J.O.p, now: Math.round(J.O.p), u: "offenses per 100,000 residents", start: J.P0 != null ? Math.round(J.P0) : null, ser: col(1), c: "#e6b45c", bad: J.P0 && J.O.p > J.P0 * 1.1 },
      { k: "o", n: "Prison occupancy", nv: J.oc * 100, now: Math.round(J.oc * 100) + "%", u: `${fmt(inm)} held in ${fmt(J.cap)} beds`, start: null, ser: col(4, 100), c: "#7fc79b", pct: 1, bad: J.oc > 1.15 },
      { k: "r", n: "Re-offending", nv: J.rr * 100, now: Math.round(J.rr * 100) + "%", u: "of released prisoners re-arrested within 3 years", start: J.rr0 != null ? Math.round(J.rr0 * 100) + "%" : null, ser: col(5, 100), c: "#e0796f", pct: 1, bad: J.rr > .6 },
      { k: "n", n: "Police", nv: J.po, now: f1(J.po), u: "officers per 1,000 residents", start: null, ser: col(6), c: "#8fb7d6" },
      { k: "c", n: "Convictions", nv: cf * 100, now: Math.round(cf * 100) + "%", u: "of cases filed end in conviction; courts " + (J.bl > .25 ? "backlogged" : "keeping up"), start: null, ser: col(9, 100), c: "#c9a24e", pct: 1, bad: J.bl > .25 }
    ];
    const cur = M.find(m => m.k === globalThis.J87M) || M[0];
    const rec = cur.ser.length > 0, ser = rec ? cur.ser : [cur.nv], sel = rec ? (cur.ser.length < nq ? qs.slice(nq - cur.ser.length) : qs) : [qlab(G.n.q)];
    const rows = M.map(m => `<tr class="${m.bad ? "bad" : ""}"><th scope="row"><button class="lnk" id="c87-m-${m.k}" aria-pressed="${m.k === globalThis.J87M}" onclick="J87M='${m.k}';render()">${m.n}</button></th><td class="num"><b>${esc(String(m.now))}</b></td><td>${esc(m.u)}</td><td>${m.start != null ? esc(String(m.start)) + " <small class='m'><span class='sr'>(starting level)</span></small>" : '<small class="m">not recorded</small>'}</td><td>${m.ser.length ? plural(m.ser.length, "quarter", "quarters") : '<small class="m">none yet</small>'}</td></tr>`).join("");
    return `<div class="c c87-block" data-c87="measures"><div class="c87-h"><h3>${ic("chart", 14)} Measures</h3><small class="m">Select a measure to chart it</small></div>
      <table class="tb c87-tb"><caption class="sr">Justice measures for ${esc(sn(G.home))}</caption><thead><tr><th scope="col">Measure</th><th scope="col">Now</th><th scope="col">Unit</th><th scope="col">At start</th><th scope="col">History</th></tr></thead><tbody>${rows}</tbody></table>
      ${jChart(ser, sel, cur.u, cur.c, cur.n, cur.pct, rec)}</div>`;
  }
  function coverage() {
    const ids = Object.keys(G.S).filter(id => G.S[id] && G.S[id].jx), total = Object.keys(G.S).length;
    return { ids, total };
  }
  function standing(s) {
    const { ids, total } = coverage(), mine = s.id;
    const rows = [["Violent crime", "per 100,000 residents", id => G.S[id].jx.O.v, v => fmt(v)], ["Prison population", "per 100,000 residents", id => jsum(G.S[id].jx.inm) / Math.max(1, G.S[id].pop * 10), v => fmt(v)], ["Re-offending", "re-arrested within 3 years", id => G.S[id].jx.rr * 100, v => Math.round(v) + "%"]];
    const head = `<h3>${ic("map", 14)} Comparison with other states</h3>`;
    if (ids.length < 2) return `<div class="c c87-block" data-c87="standing">${head}<p class="c87-cov"><b>${ids.length} of ${total} states</b> have justice data so far: only ${esc(sn(mine))}. No rank is shown because there is nothing to rank against. Other states' records appear once quarters have been advanced.</p>${rows.map(([nm, unit, f, fm]) => `<div class="c87-solo"><b>${nm}</b> <span>${fm(f(mine))}</span> <small class="m">${unit}</small></div>`).join("")}</div>`;
    return `<div class="c c87-block" data-c87="standing">${head}<p class="c87-cov"><b>${ids.length} of ${total} states</b> report justice data${ids.length < total ? " (the rest are not yet modeled)" : ""}. Ranked lowest first among those ${ids.length}; yours is marked.</p>${rows.map(([nm, unit, f, fm]) => { const V = ids.map(f), mn = Math.min(...V), mx = Math.max(...V), rng = mx - mn || 1, me = f(mine), rank = 1 + ids.filter(id => f(id) < me).length; return `<figure class="stand-row c87-stand"><figcaption><b>${nm}</b> <span>${fm(me)}</span> <small class="m">${ord(rank)} lowest of ${ids.length} · ${unit}</small></figcaption><div class="c87-track" role="img" aria-label="${esc(nm + ": " + fm(me) + ", " + ord(rank) + " lowest of " + ids.length + " reporting states")}">${ids.map(id => `<i style="left:${((f(id) - mn) / rng * 100).toFixed(1)}%"${id === mine ? ' class="me"' : ""}></i>`).join("")}</div></figure>`; }).join("")}</div>`;
  }
  function drafts(s) {
    const T = jTpl(s);
    return `<div class="c c87-block" data-c87="drafts"><div class="c87-h"><h3>${ic("draft", 14)} Draft a justice bill</h3><small class="m">Opens the Drafting tab; read the analysis before filing</small></div><ul class="c87-drafts">${T.map((t, i) => `<li><span><b>${esc(t[0])}</b><small class="m">${esc(t[3])}</small></span><button class="s sm" id="c87-draft-${i}" onclick="jDraft(${i})">Draft</button></li>`).join("")}</ul></div>`;
  }
  function vJust87() {
    const s = G.S[G.home], J = s.jx;
    const head = (sub, tabs) => `<header class="c87-head" data-c87="head"><div><small class="command-kicker">Public safety and justice · ${esc(qlab(G.n.q))}</small><h2>${esc(sn(G.home))} · ${sub}</h2></div>${tabs}</header>`;
    if (!J) return `<section class="c87 c87-just" aria-label="Justice workspace" data-c87-screen="justice">${head("justice system", "")}<div class="c"><p class="m">The justice system fills in after your first quarter.</p></div></section>`;
    const tabs = `<div class="subnav" role="group" aria-label="Justice view">${[["st", "Your state"], ["cmp", "Compare states"]].map(t => `<button id="c87-jt-${t[0]}" class="${t[0] == JSUB ? "on" : ""}" aria-pressed="${t[0] === JSUB}" onclick="JSUB='${t[0]}';render()">${t[1]}</button>`).join("")}</div>`;
    if (JSUB === "cmp") { const { ids, total } = coverage(); return `<section class="c87 c87-just" aria-label="Justice workspace" data-c87-screen="justice">${head("state comparison", tabs)}<p class="c87-cov c87-note"><b>${ids.length} of ${total} states</b> report justice data${ids.length < 2 ? ": only " + esc(sn(G.home)) + ", so there is nothing to compare yet" : ""}.</p><div data-c87="compare">${jCmp()}</div></section>`; }
    const act = jActive(s);
    return `<section class="c87 c87-just" aria-label="Justice workspace" data-c87-screen="justice">${head("justice system", tabs)}
 <div class="c87-brief" data-c87="brief"><p>${esc(jxBrief(s))}</p><p class="m">${esc(jxWhy(s))}</p></div>
 <div class="c87-cols"><div class="c87-main">${measures(s, J)}${drafts(s)}</div>
 <div class="c87-side">${standing(s)}
  <div class="c c87-block" data-c87="who"><h3>${ic("people", 14)} Who runs it</h3>${jInst(s, J)}</div>
  <div class="c c87-block" data-c87="laws"><h3>${ic("laws", 14)} Justice laws in force</h3>${act.length ? act.map(a => `<div class="n"><b>${esc(a[0])}</b><br><small class="m">${esc(PROV[a[1].p.t].desc(a[1].p, s))}${a[1].st == "pending" ? " · starts later" : a[1].st == "enj" ? " · blocked by a court" : ""}</small></div>`).join("") : `<p class="m">None yet. The system runs on its starting budgets, sentencing rules and courts. Police, prosecutors, courts and prisons are state and local.</p>`}</div></div></div></section>`;
  }

  // Wrap the renderers; unchanged production renderers answer whenever a screen is not opted in.
  if (MODE.courts) { const o = vCt; vCt = function () { return vCt87(); }; vCt.original = o; }
  if (MODE.justice) {
    const o = vJust; vJust = function () { return vJust87(); }; vJust.original = o;
    if (typeof nvJust === "function") nvJust = function () { return vJust87(); };
  }
})();
