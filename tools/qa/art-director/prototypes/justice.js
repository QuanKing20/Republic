"use strict";
// Six structural directions for the Justice workspace (Round 3, Courts/Justice lane).
//
// Injected into a real page by the workspace runner and asked to draw the Justice tab six different ways from the
// same save. Every renderer reads `s.jx` and calls the game's own handlers (`jDraft`, `tab`, `render`); nothing here
// creates people, consumes rnd() or writes to the model. Every figure is either a stored field or arithmetic on
// stored fields — no national averages, no invented projections.
//
//   A  Operations board   — instruments: alarms, gauges and the flow from offence to release.
//   B  Official report    — a document: numbered sections, prose findings, tables and annexes.
//   C  Analyst workbench  — statistics: clearance by category, the conviction funnel, drivers of re-offending.
//   D  Public safety ledger — money: what each function costs, cost per conviction, the prison inventory.
//   E  Community brief    — outcomes for residents, and the state among the other forty-nine.
//   F  Policy lab         — the nine interventions, their trade-offs, and the laws now running as tests.
//
// Recovered sources: Kilo #179 (db12cb5c) supplied the analyst / report / command framing and the conviction funnel.
// Defects corrected here are listed in docs/COURTS-JUSTICE-ROUND3.md.
(function () {
  const I = (n, s) => (typeof ic === "function" ? ic(n, s) : "");
  const N = n => Math.round(n).toLocaleString("en-US");
  const pct = n => Math.round(n * 100) + "%";
  const d2 = n => (typeof n === "number" && isFinite(n) ? n.toFixed(2) : "—");
  const delta = (a, b) => (b ? (a - b) / b : 0);
  const signedPct = x => (x >= 0 ? "+" : "") + Math.round(x * 100) + "%";
  const data = () => {
    const s = G.S[G.home];
    return { s, J: s && s.jx };
  };
  const totals = J => {
    const inmates = jsum(J.inm);
    return {
      inmates,
      capacity: J.cap,
      occupancy: J.oc,
      arrests: jsum(J.A),
      processed: J.prA || 0,
      convictions: J.cvA || 0,
      admissions: J.adm || 0,
      releases: J.rel || 0,
      victims: J.vc
    };
  };
  const keys = ["v", "p", "d"];
  const LABEL = { v: "Violent", p: "Property", d: "Drug" };
  const hist = J => (J.h || []).slice(-60);
  const qLabels = H => H.map((x, i) => qlab(G.n.q - H.length + 1 + i));
  const alarms = (s, J) => {
    const a = [];
    if (J.bl > 0.25) a.push({ k: "backlog", t: "Courts backlogged", d: `${Math.round(J.bl * 12)} months of cases wait for a hearing; ${signedPct(delta(J.cr, JCR))} convictions against the starting rate.` });
    if (J.oc > 1.15) a.push({ k: "crowding", t: "Prisons over capacity", d: `${pct(J.oc)} of ${N(J.cap)} beds in use. Crowding raises re-offending and invites a court order.` });
    if (J.rr > 0.6) a.push({ k: "recidivism", t: "Re-offending above the starting level", d: `${pct(J.rr)} of released prisoners are re-arrested within three years (start ${pct(J.rr0)}).` });
    if (J.po / JPO < 0.9) a.push({ k: "police", t: "Thin patrol presence", d: `${d2(J.po)} officers per 1,000 residents against a national benchmark of ${d2(JPO)}.` });
    if (J.O.v > J.V0 * 1.1) a.push({ k: "crime", t: "Violent crime rising", d: `${Math.round(J.O.v)} per 100,000, ${signedPct(delta(J.O.v, J.V0))} since you took office.` });
    return a;
  };
  const meter = (v, max, label, tone) => {
    const p = max > 0 ? Math.max(0, Math.min(1, v / max)) : 0;
    return `<div class="jv-meter ${tone || ""}"><div class="jv-meter-track" role="img" aria-label="${esc(label)}"><i style="width:${(p * 100).toFixed(1)}%"></i></div><small>${esc(label)}</small></div>`;
  };
  const laws = s => (typeof jActive === "function" ? jActive(s) : []);
  const leverName = t => t[0];
  const draftButton = (i, cls) => `<button class="${cls || "s"}" onclick="jDraft(${i})">Draft bill</button>`;
  const institutions = (s, J) => {
    const a = G.ex && G.ex.ag && typeof agOf === "function" ? agOf("S", "jus") : null;
    const h = a && typeof headOf === "function" ? headOf(a) : null;
    return [
      { n: "Attorney General", r: h ? h.nm : "Vacant", t: a ? `Department performance ${Math.round(a.perf)}; prosecutes the largest cases and defends the state's laws.` : "The state's chief legal officer." },
      { n: "State courts", r: `${pct(J.cr)} of processed cases end in conviction`, t: J.bl > 0.25 ? "Backlogged: delay drops charges and pushes pleas." : "Judges and prosecutors keep pace with arrests." },
      { n: "Corrections", r: `${pct(J.oc)} of ${N(J.cap)} beds`, t: J.oc > 1.15 ? "Crowding strains programs and raises re-offending." : "Capacity is adequate for now." },
      { n: "Police", r: `${d2(J.po)} officers per 1,000 residents`, t: "Local forces; their size sets the odds of an arrest." }
    ];
  };
  const stateRows = () => Object.keys(G.S).filter(id => G.S[id].jx).map(id => {
    const s = G.S[id], J = s.jx;
    return { id, name: sn(id), v: J.O.v, dv: delta(J.O.v, J.V0), im: jsum(J.inm) / Math.max(1, s.pop * 10), oc: J.oc, rr: J.rr, po: J.po };
  }).sort((a, b) => b.v - a.v);

  // ---------------------------------------------------------------- A: operations board
  function viewOps(s, J) {
    const T = totals(J), A = alarms(s, J), H = hist(J), qs = qLabels(H);
    const crimeIdx = (J.O.v / J.V0) * 0.6 + (J.O.p / J.P0) * 0.4;
    const levers = typeof jTpl === "function" ? jTpl(s) : [];
    return `<div class="jv jv-A" data-jv-view="A">
      <header class="jv-A-mast"><div><small>Operations · ${esc(sn(G.home))} · ${esc(qlab(G.n.q))}</small><h2>Public safety operations</h2>
        <p>The system as a machine: offences go in at one end, prisoners come out at the other, and every stage has a capacity. Read the alarms before the detail.</p></div>
        <div class="jv-A-clock"><small>Status</small><b>${A.length ? A.length + " open" : "Nominal"}</b><span>${A.length ? "condition" + (A.length === 1 ? "" : "s") + " need attention" : "every indicator within tolerance"}</span></div></header>
      ${A.length ? `<section class="jv-alarms" aria-label="Open conditions">${A.map(a => `<article class="jv-alarm ${a.k}"><span aria-hidden="true">${I("fire", 14)}</span><div><b>${esc(a.t)}</b><p>${esc(a.d)}</p></div></article>`).join("")}</section>`
        : `<section class="jv-alarms nominal"><p class="jv-lead">No condition is out of tolerance this quarter. The gauges below still show where the system is working hardest.</p></section>`}
      <div class="jv-A-grid"><div class="jv-A-main">
        <section class="jv-panel"><header class="jv-head"><h3>${I("chart", 14)} Instruments</h3><span>this quarter</span></header>
          <div class="jv-gauges">
            <div class="jv-gauge"><small>Crime index</small><b>${d2(crimeIdx)}×</b>${meter(crimeIdx, 1.5, "Against the starting level (1.00)", crimeIdx > 1.1 ? "bad" : crimeIdx < 0.95 ? "good" : "")}</div>
            <div class="jv-gauge"><small>Violent clearance</small><b>${pct(J.clr.v)}</b>${meter(J.clr.v, 1, `Starting rate ${pct(JK.v.cl)}`)}</div>
            <div class="jv-gauge"><small>Prison occupancy</small><b>${pct(J.oc)}</b>${meter(J.oc, 1.5, `${N(T.inmates)} of ${N(J.cap)} beds`, J.oc > 1.15 ? "bad" : "")}</div>
            <div class="jv-gauge"><small>Court backlog</small><b>${Math.round(J.bl * 12)} mo</b>${meter(J.bl, 0.5, "Months of cases waiting", J.bl > 0.25 ? "bad" : "")}</div>
            <div class="jv-gauge"><small>Re-offending</small><b>${pct(J.rr)}</b>${meter(J.rr, 1, `Start ${pct(J.rr0)}`, J.rr > 0.6 ? "bad" : "")}</div>
            <div class="jv-gauge"><small>Police</small><b>${d2(J.po)}</b>${meter(J.po, 4, "Officers per 1,000 residents")}</div>
          </div></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("laws", 14)} The line, stage by stage</h3><span>annual flows</span></header>
          <div class="jv-flow">
            <div class="jv-flow-node"><small>Offences</small><b>${N(T.arrests / Math.max(J.clr.v, 0.01))}</b><span>reported per year at today's rates</span></div>
            <div class="jv-flow-node"><small>Arrests</small><b>${N(T.arrests)}</b><span>clearance ${pct(J.clr.v)} violent · ${pct(J.clr.p)} property · ${pct(J.clr.d)} drug</span></div>
            <div class="jv-flow-node"><small>Prosecuted</small><b>${N(T.processed)}</b><span>${J.bl > 0.25 ? "courts cannot reach the rest" : "courts keep up"}</span></div>
            <div class="jv-flow-node"><small>Convictions</small><b>${N(T.convictions)}</b><span>conviction rate ${pct(J.cr)}</span></div>
            <div class="jv-flow-node"><small>Admissions</small><b>${N(T.admissions)}</b><span>to prison, per year</span></div>
            <div class="jv-flow-node"><small>Releases</small><b>${N(T.releases)}</b><span>${pct(J.rr)} re-arrested within three years</span></div>
          </div>
          <p class="jv-note">Flow is annual at this quarter's rates. Prison population is a stock, not a flow: sentences imposed years ago are still being served.</p></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("chart", 14)} Crime and prison population</h3><span>last ${H.length} quarters</span></header>
          ${H.length ? lineChart([{ n: "Violent crime (per 100k)", c: EC[0], d: H.map(x => x[0]) }, { n: "Property crime (per 100k)", c: EC[2], d: H.map(x => x[1]) }], { labels: qs, title: "Offence rates" })
          + lineChart([{ n: "Prison population", c: EC[1], d: H.map(x => x[3]) }, { n: "Beds", c: EC[0], d: H.map(x => x[8]) }], { labels: qs, title: "Prison population against beds" })
            : `<p class="jv-note">The charts fill in as quarters pass.</p>`}</section>
      </div><aside class="jv-A-side">
        <section class="jv-panel"><header class="jv-head"><h3>${I("draft", 14)} Next interventions</h3><span>${levers.length} ready bills</span></header>
          <p class="jv-note">Sized for ${esc(sn(G.home))}. Drafting writes the bill; the analysis on the Drafting tab prices it.</p>
          ${levers.slice(0, 4).map((t, i) => `<div class="jv-lever-row"><span><b>${esc(leverName(t))}</b><small>${esc(t[3])}</small></span>${draftButton(i)}</div>`).join("")}</section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("bell", 14)} Running policies</h3><span>${laws(s).length}</span></header>
          ${laws(s).length ? laws(s).map(a => `<div class="jv-law"><b>${esc(a[0])}</b><small>${esc(PROV[a[1].p.t].desc(a[1].p, s))}${a[1].st === "pending" ? " · starts later" : a[1].st === "enj" ? " · blocked by a court" : ""}</small></div>`).join("") : `<p class="jv-note">Nothing yet. The system runs on its starting budgets, sentencing rules and courts.</p>`}</section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("office", 14)} Who runs it</h3><span>institutions</span></header>
          ${institutions(s, J).map(x => `<div class="jv-inst"><b>${esc(x.n)}</b><span>${esc(x.r)}</span><small>${esc(x.t)}</small></div>`).join("")}</section>
      </aside></div></div>`;
  }

  // ---------------------------------------------------------------- B: official report
  function viewReport(s, J) {
    const T = totals(J), H = hist(J), qs = qLabels(H);
    const dv = delta(J.O.v, J.V0), dp = delta(J.O.p, J.P0), dd = delta(J.O.d, (J.h[0] || [0, 0, J.O.d])[2] || J.O.d);
    const levers = typeof jTpl === "function" ? jTpl(s) : [];
    return `<div class="jv jv-B" data-jv-view="B">
      <article class="jv-report">
        <header class="jv-B-cover"><small>${esc(sn(G.home))} · Department of Justice · ${esc(qlab(G.n.q))}</small>
          <h2>Public safety and justice</h2><p class="jv-B-sub">A report on crime, the courts, corrections and the people who pass through them. Figures are the state's own records; where a figure is a model estimate the text says so.</p>
          <dl class="jv-B-meta"><div><dt>Prepared for</dt><dd>The Governor and the Legislature</dd></div><div><dt>Period</dt><dd>${H.length ? `${esc(qlab(G.n.q - H.length + 1))} to ${esc(qlab(G.n.q))}` : "current quarter"}</dd></div><div><dt>Classification</dt><dd>Public</dd></div></dl></header>
        <section class="jv-B-sec"><h3><span>I</span> Findings</h3>
          <p class="jv-B-lede">${esc(jxBrief(s))}</p>
          <ol class="jv-findings">
            <li><b>Violent crime</b> is <b>${Math.round(J.O.v)}</b> per 100,000 residents, ${dv >= 0 ? "up" : "down"} ${Math.abs(Math.round(dv * 100))} per cent since the start of the period. Property crime is <b>${Math.round(J.O.p)}</b> (${signedPct(dp)}) and drug offences <b>${Math.round(J.O.d)}</b> (${signedPct(dd)}).</li>
            <li><b>Policing.</b> ${d2(J.po)} officers per 1,000 residents clear ${pct(J.clr.v)} of violent and ${pct(J.clr.p)} of property offences; the clearance rate moves with detectives' workload, not with the crime rate alone.</li>
            <li><b>The courts.</b> ${J.bl > 0.25 ? `A backlog of ${Math.round(J.bl * 12)} months means a share of cases are never reached; the conviction rate has fallen to ${pct(J.cr)}.` : `The courts are keeping pace with arrests; the conviction rate is ${pct(J.cr)}.`}</li>
            <li><b>Corrections.</b> ${N(T.inmates)} people are held in ${N(J.cap)} beds (${pct(J.oc)}). ${J.oc > 1.15 ? "Crowding raises re-offending and has invited a court order in comparable systems." : "Capacity is adequate for the present population."}</li>
            <li><b>Re-entry.</b> ${pct(J.rr)} of released prisoners are re-arrested within three years, against ${pct(J.rr0)} at the start of the period. Rehabilitation funding per inmate is ${d2((J.b.r / J.b0.r) / Math.max(0.5, T.inmates / J.inm0 * jpp(s) / J.pp0))}× its starting level.</li>
          </ol></section>
        <section class="jv-B-sec"><h3><span>II</span> Offence trends</h3>
          ${H.length ? reportSeriesH([{ label: "Violent crime", unit: "per 100,000 residents", color: EC[0], values: H.map(x => x[0]) }, { label: "Property crime", unit: "per 100,000 residents", color: EC[2], values: H.map(x => x[1]) }, { label: "Drug offences", unit: "per 100,000 residents", color: EC[3], values: H.map(x => x[2]) }], qs) : `<p class="jv-note">Insufficient history for a trend. Advance the simulation.</p>`}
          <table class="jv-table"><caption>Table 1. Clearance and arrests by offence category</caption><thead><tr><th scope="col">Category</th><th scope="col">Offences /100k</th><th scope="col">Clearance</th><th scope="col">Arrests</th><th scope="col">Starting clearance</th></tr></thead><tbody>
            ${keys.map(k => `<tr><th scope="row">${esc(LABEL[k])}</th><td>${N(J.O[k])}</td><td>${pct(J.clr[k])}</td><td>${N(J.A[k])}</td><td>${pct(JK[k].cl)}</td></tr>`).join("")}</tbody></table></section>
        <section class="jv-B-sec"><h3><span>III</span> Courts and corrections</h3>
          <div class="jv-B-cols"><div><h4>Court capacity</h4><dl class="jv-facts">
            <div><dt>Cases processed</dt><dd>${N(T.processed)} a year</dd></div>
            <div><dt>Conviction rate</dt><dd>${pct(J.cr)} <small>starting rate ${pct(JCR)}</small></dd></div>
            <div><dt>Backlog</dt><dd>${Math.round(J.bl * 12)} months</dd></div>
            <div><dt>Diversion</dt><dd>${pct(J.div)} of eligible convictions</dd></div></dl></div>
            <div><h4>Prison population</h4><dl class="jv-facts">
            <div><dt>Held</dt><dd>${N(T.inmates)}</dd></div>
            <div><dt>Beds</dt><dd>${N(J.cap)}</dd></div>
            <div><dt>Occupancy</dt><dd>${pct(J.oc)}</dd></div>
            <div><dt>Admissions / releases</dt><dd>${N(T.admissions)} / ${N(T.releases)} a year</dd></div></dl></div></div>
          ${H.length ? lineChart([{ n: "Prison population", c: EC[1], d: H.map(x => x[3]) }, { n: "Beds (as built)", c: EC[0], d: H.map(x => x[8]) }], { labels: qs, title: "Prison population against beds" }) : ""}
          <p class="jv-note">${esc(jxWhy(s))}</p></section>
        <section class="jv-B-sec"><h3><span>IV</span> Institutions</h3>
          <table class="jv-table"><caption>Table 2. Who runs the system</caption><thead><tr><th scope="col">Institution</th><th scope="col">Condition</th><th scope="col">Responsibility</th></tr></thead><tbody>
            ${institutions(s, J).map(x => `<tr><th scope="row">${esc(x.n)}</th><td>${esc(x.r)}</td><td>${esc(x.t)}</td></tr>`).join("")}</tbody></table>
          <h4>Laws in force</h4>
          ${laws(s).length ? `<ul class="jv-laws">${laws(s).map(a => `<li><b>${esc(a[0])}</b><small>${esc(PROV[a[1].p.t].desc(a[1].p, s))}${a[1].st === "pending" ? " · starts later" : a[1].st === "enj" ? " · blocked by a court" : ""}</small></li>`).join("")}</ul>` : `<p class="jv-note">Nothing yet. The system runs on its starting budgets, sentencing rules and courts.</p>`}</section>
        <section class="jv-B-sec"><h3><span>V</span> Recommended readings</h3>
          <p class="jv-note">Each recommendation below is an existing bill template sized for this state; none has been introduced. The Drafting tab prices any of them against the current model before it is filed.</p>
          <div class="jv-B-recs">${levers.map((t, i) => `<div class="jv-rec"><div><b>${esc(t[0])}</b><small>${esc(t[2])}</small><p>${esc(t[3])}</p></div>${draftButton(i, "s")}</div>`).join("")}</div></section>
      </article></div>`;
  }

  // ---------------------------------------------------------------- C: analyst workbench
  function viewAnalyst(s, J) {
    const T = totals(J), H = hist(J), qs = qLabels(H);
    const funnel = [
      { n: "Offences", v: T.arrests / Math.max(J.clr.v, 0.01) },
      { n: "Arrests", v: T.arrests },
      { n: "Prosecuted", v: T.processed },
      { n: "Convictions", v: T.convictions },
      { n: "Prison admissions", v: T.admissions }
    ];
    const top = funnel[0].v || 1;
    const drivers = [
      { n: "Rehabilitation funding per inmate", v: `${d2((J.b.r / J.b0.r) / Math.max(0.5, T.inmates / J.inm0 * jpp(s) / J.pp0))}× start`, d: "More funding per inmate lowers the three-year re-arrest rate, slowly." },
      { n: "Crowding", v: pct(J.oc), d: "Above 100% of capacity each extra point raises re-offending." },
      { n: "Average sentence weight", v: d2(J.len), d: "Longer terms hold people longer and are mildly criminogenic." },
      { n: "Unemployment", v: `${f1(s.u)}%`, d: `Against ${f1(J.u0)}% at the start; joblessness raises the offender pool.` },
      { n: "Poverty", v: `${f1(s.pov)}%`, d: `Against ${f1(J.pov0)}%; the strongest structural pressure on offending.` },
      { n: "Diversion", v: pct(J.div), d: "Share of eligible convictions sent to treatment instead of prison." }
    ];
    return `<div class="jv jv-C" data-jv-view="C">
      <header class="jv-C-mast"><div><small>Analysis · ${esc(sn(G.home))} · ${esc(qlab(G.n.q))}</small><h2>Justice workbench</h2>
        <p>Six measures, one funnel and the drivers behind them. Every cell is a stored field or arithmetic on stored fields; the baseline column is the state at the start.</p></div>
        <dl class="jv-C-head"><div><dt>Violent crime</dt><dd>${Math.round(J.O.v)}<small>${signedPct(delta(J.O.v, J.V0))}</small></dd></div><div><dt>Prison population</dt><dd>${N(T.inmates)}<small>${pct(J.oc)} of beds</small></dd></div><div><dt>Re-offending</dt><dd>${pct(J.rr)}<small>start ${pct(J.rr0)}</small></dd></div></dl></header>
      <section class="jv-panel jv-C-measures"><header class="jv-head"><h3>${I("chart", 14)} Measures against the baseline</h3><span>${H.length} quarters recorded</span></header>
        <table class="jv-table measures"><thead><tr><th scope="col">Measure</th><th scope="col">Now</th><th scope="col">Baseline</th><th scope="col">Change</th><th scope="col">Trend</th><th scope="col">Reading</th></tr></thead><tbody>
          ${[["Violent crime /100k", J.O.v, J.V0, 0, Math.round], ["Property crime /100k", J.O.p, J.P0, 1, Math.round], ["Prison occupancy", J.oc, 0.96, 4, pct], ["Re-offending", J.rr, J.rr0, 5, pct], ["Court backlog (months)", J.bl * 12, 0, 7, v => Math.round(v) + " mo"], ["Police /1,000", J.po, JPO, 6, d2]].map(([n, v, b, ix, fmt]) => {
            const ch = b ? (v - b) / b : 0;
            const trend = H.length > 1 ? H.map(x => x[ix]) : [];
            return `<tr><th scope="row">${esc(n)}</th><td><b>${fmt(v)}</b></td><td>${b ? fmt(b) : "—"}</td><td class="${ch > 0.02 ? "dn" : ch < -0.02 ? "up" : ""}">${b ? signedPct(ch) : "—"}</td><td class="jv-spark">${trend.length > 1 ? spark(trend) : ""}</td><td>${esc(ix === 7 ? (v > 3 ? "cases wait for a hearing" : "courts keep pace") : ix === 6 ? (J.po / JPO < 0.9 ? "below the benchmark" : "at or above the benchmark") : ch > 0.02 ? "worse than the start" : ch < -0.02 ? "better than the start" : "about the start")}</td></tr>`;
          }).join("")}</tbody></table></section>
      <div class="jv-C-grid">
        <section class="jv-panel"><header class="jv-head"><h3>${I("gavel", 14)} Conviction funnel</h3><span>annual</span></header>
          <ol class="jv-funnel">${funnel.map(f => `<li><span class="jv-funnel-name">${esc(f.n)}</span><span class="jv-funnel-bar" aria-hidden="true"><i style="width:${Math.max(1.5, f.v / top * 100).toFixed(1)}%"></i></span><b>${N(f.v)}</b><small>${Math.round(f.v / top * 100)}% of offences</small></li>`).join("")}</ol>
          <p class="jv-note">Convictions are processed cases times the conviction rate; only convictions can become prison admissions. A backlog cuts the funnel in the middle.</p></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("people", 14)} Clearance by category</h3><span>police output</span></header>
          <table class="jv-table"><thead><tr><th scope="col">Category</th><th scope="col">Offences</th><th scope="col">Arrests</th><th scope="col">Clearance</th><th scope="col">Start</th></tr></thead><tbody>
            ${keys.map(k => `<tr><th scope="row">${esc(LABEL[k])}</th><td>${N(J.O[k])}</td><td>${N(J.A[k])}</td><td><b>${pct(J.clr[k])}</b></td><td>${pct(JK[k].cl)}</td></tr>`).join("")}</tbody></table>
          <p class="jv-note">Drug clearance follows patrol presence; violent and property clearance follow detectives' workload.</p></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("target", 14)} Drivers of re-offending</h3><span>explained terms</span></header>
          <table class="jv-table drivers"><thead><tr><th scope="col">Driver</th><th scope="col">Now</th><th scope="col">Effect</th></tr></thead><tbody>
            ${drivers.map(d => `<tr><th scope="row">${esc(d.n)}</th><td><b>${esc(d.v)}</b></td><td>${esc(d.d)}</td></tr>`).join("")}</tbody></table></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("map", 14)} The fifty systems</h3><span>ranked by violent crime</span></header>
          <div class="jv-scroll"><table class="jv-table cmp"><thead><tr><th scope="col">State</th><th scope="col">Violent /100k</th><th scope="col">Since start</th><th scope="col">Imprisoned /100k</th><th scope="col">Prisons full</th><th scope="col">Re-offend</th><th scope="col">Police /1,000</th></tr></thead><tbody>
            ${stateRows().map(r => `<tr class="${r.id === G.home ? "me" : ""}"><th scope="row">${esc(r.name)}</th><td>${Math.round(r.v)}</td><td>${signedPct(r.dv)}</td><td>${Math.round(r.im)}</td><td>${pct(r.oc)}</td><td>${pct(r.rr)}</td><td>${f1(r.po)}</td></tr>`).join("")}</tbody></table></div>
          <p class="jv-note">Each state runs its own system and its own sentencing law; the same statute does different things in a crowded system and a lean one.</p></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("draft", 14)} Act on the reading</h3><span>ready bills</span></header>
          <p class="jv-note">The analysis points at a lever; drafting the bill is the only way to change the model. Each is sized for this state.</p>
          ${(typeof jTpl === "function" ? jTpl(s) : []).slice(0, 3).map((t, i) => `<div class="jv-lever-row"><span><b>${esc(t[0])}</b><small>${esc(t[2])}</small></span>${draftButton(i)}</div>`).join("")}</section>
      </div></div>`;
  }

  // ---------------------------------------------------------------- D: public safety ledger
  function viewLedger(s, J) {
    const T = totals(J), pop = s.pop, H = hist(J), qs = qLabels(H);
    const fn = [
      { k: "p", n: "Police and patrol", per: J.b.p, start: J.b0.p, note: "Officers, detectives and their equipment." },
      { k: "c", n: "Courts and prosecution", per: J.b.c, start: J.b0.c, note: "Judges, prosecutors, public defenders and courtrooms." },
      { k: "r", n: "Rehabilitation and re-entry", per: J.b.r, start: J.b0.r, note: "In-prison education, treatment and job placement." },
      { k: "v", n: "Violence prevention", per: J.b.v, start: J.b0.v, note: "Outreach, youth employment and street mediation." }
    ];
    const spend = fn.reduce((a, f) => a + f.per, 0);
    const totalDollars = spend * pop * 1e6;
    const annual = T.convictions > 0 ? totalDollars / T.convictions : 0;
    const perArrest = T.arrests > 0 ? totalDollars / T.arrests : 0;
    return `<div class="jv jv-D" data-jv-view="D">
      <header class="jv-D-mast"><div><small>Ledger · ${esc(sn(G.home))} · ${esc(qlab(G.n.q))}</small><h2>Public safety ledger</h2>
        <p>What the system costs, line by line: the four budget functions, the prison estate, and what a conviction costs the state at today's rates.</p></div>
        <div class="jv-D-total"><small>Justice spending</small><b>${usd(totalDollars)}</b><span>a year, model dollars</span></div></header>
      <div class="jv-D-grid"><div class="jv-D-main">
        <section class="jv-panel"><header class="jv-head"><h3>${I("coin", 14)} Appropriations by function</h3><span>per resident, per year</span></header>
          <table class="jv-table ledger"><thead><tr><th scope="col">Function</th><th scope="col">Per resident</th><th scope="col">Share</th><th scope="col">Against the start</th><th scope="col">Responsibility</th></tr></thead><tbody>
            ${fn.map(f => `<tr><th scope="row">${esc(f.n)}</th><td><b>$${f2(f.per)}</b></td><td class="jv-share"><span aria-hidden="true"><i style="width:${spend ? f.per / spend * 100 : 0}%"></i></span>${pct(f.per / Math.max(spend, 0.001))}</td><td>${f.start ? signedPct((f.per - f.start) / f.start) : "—"}</td><td>${esc(f.note)}</td></tr>`).join("")}</tbody>
            <tfoot><tr><th scope="row">Total</th><td><b>$${f2(spend)}</b></td><td>100%</td><td>${signedPct((spend - (J.b0.p + J.b0.c + J.b0.r + J.b0.v)) / Math.max(0.001, J.b0.p + J.b0.c + J.b0.r + J.b0.v))}</td><td>Against revenue the state must raise.</td></tr></tfoot></table>
          <p class="jv-note">Model dollars on this game's state budget. Federal grants are not counted twice here: federal taxes reach the states only through the grants line.</p></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("office", 14)} The prison estate</h3><span>${pct(J.oc)} occupied</span></header>
          <dl class="jv-bigfacts">
            <div><dt>People held</dt><dd>${N(T.inmates)}</dd></div><div><dt>Beds</dt><dd>${N(J.cap)}</dd></div>
            <div><dt>Cost per inmate</dt><dd>$${N(J.cpi0 * (1 - 0.2 * Math.min(1, Math.max(0, J.oc - 1))))}</dd></div>
            <div><dt>Corrections cost</dt><dd>$${f2(J.corr || 0)} <small>per resident</small></dd></div>
            <div><dt>Cost of a new bed</dt><dd>$${N(jxBed(s))}</dd></div>
            <div><dt>Cost of an officer</dt><dd>$${N(jxOfficer(s))}</dd></div></dl>
          ${H.length ? lineChart([{ n: "Prison population", c: EC[1], d: H.map(x => x[3]) }, { n: "Beds (as built)", c: EC[0], d: H.map(x => x[8]) }], { labels: qs, title: "Prison population against beds" }) : ""}
          <p class="jv-note">Closing beds saves construction and running cost only as the population falls; prisoners stay until sentences or admissions fall.</p></section>
      </div><aside class="jv-D-side">
        <section class="jv-panel"><header class="jv-head"><h3>${I("chart", 14)} Unit costs</h3><span>this quarter</span></header>
          <dl class="jv-unit"><div><dt>Per conviction</dt><dd>${annual ? usd(annual) : "—"}</dd><small>All four functions divided by convictions this year.</small></div>
            <div><dt>Per arrest</dt><dd>${perArrest ? usd(perArrest) : "—"}</dd><small>What the system spends for each arrest it produces.</small></div>
            <div><dt>Victimisation</dt><dd>${usd(J.vc * s.pop * 1e6)}</dd><small>${usd(J.vc)} per resident a year; model estimate.</small></div>
            <div><dt>Net ledger effect</dt><dd>${J.dc >= 0 ? "+" : "−"}$${f2(Math.abs(J.dc))}</dd><small>Change in the state's per-resident balance against the starting system.</small></div></dl></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("draft", 14)} Change the ledger</h3><span>ready bills</span></header>
          ${(typeof jTpl === "function" ? jTpl(s) : []).slice(0, 5).map((t, i) => `<div class="jv-lever-row"><span><b>${esc(t[0])}</b><small>${esc(t[2])}</small></span>${draftButton(i)}</div>`).join("")}</section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("laws", 14)} Laws in force</h3><span>${laws(s).length}</span></header>
          ${laws(s).length ? laws(s).map(a => `<div class="jv-law"><b>${esc(a[0])}</b><small>${esc(PROV[a[1].p.t].desc(a[1].p, s))}</small></div>`).join("") : `<p class="jv-note">Nothing yet.</p>`}</section>
      </aside></div></div>`;
  }

  // ---------------------------------------------------------------- E: community brief
  function viewBrief(s, J) {
    const T = totals(J), H = hist(J);
    const rows = stateRows(), rank = rows.findIndex(r => r.id === G.home) + 1;
    const mine = rows.find(r => r.id === G.home);
    const trend = H.length >= 9 ? (J.O.v - H[H.length - 9][0]) / Math.max(1, H[H.length - 9][0]) : 0;
    return `<div class="jv jv-E" data-jv-view="E">
      <header class="jv-E-mast"><div><small>Community brief · ${esc(sn(G.home))} · ${esc(qlab(G.n.q))}</small><h2>Safety, plainly</h2>
        <p>What public safety looks like from a household: the odds of victimisation, how safe people feel, what the state spends, and how ${esc(sn(G.home))} compares with the rest of the country.</p></div>
        <div class="jv-E-rank"><small>Ranked ${rank} of ${rows.length}</small><b>${Math.round(J.O.v)}</b><span>violent offences per 100,000 residents</span></div></header>
      <div class="jv-E-grid"><div class="jv-E-main">
        <section class="jv-panel"><header class="jv-head"><h3>${I("people", 14)} What residents experience</h3><span>this quarter</span></header>
          <div class="jv-E-cards">
            <article><small>Violent crime</small><b>${Math.round(J.O.v)}</b><span>per 100,000</span><p>${trend > 0.02 ? `Up ${Math.round(trend * 100)}% over two years.` : trend < -0.02 ? `Down ${Math.round(-trend * 100)}% over two years.` : "About where it was two years ago."}</p></article>
            <article><small>Property crime</small><b>${Math.round(J.O.p)}</b><span>per 100,000</span><p>${J.O.p > J.P0 ? "Above the level you inherited." : "At or below the level you inherited."}</p></article>
            <article><small>Feeling of safety</small><b>${J.pf > 1.12 ? "Worse" : J.pf < 0.92 ? "Better" : "Steady"}</b><span>index ${d2(J.pf)} (1.00 = start)</span><p>${J.pf > 1.12 ? "Residents feel less safe than they did." : J.pf < 0.92 ? "Residents feel safer than they did." : "Residents feel about as safe as they did."}</p></article>
            <article><small>Cost of crime</small><b>${usd(J.vc * s.pop * 1e6)}</b><span>a year, model estimate</span><p>${usd(J.vc)} per resident: victimisation losses and the public costs that follow them.</p></article>
          </div></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("chart", 14)} Two years of crime</h3><span>recorded quarters</span></header>
          ${H.length ? reportSeriesH([{ label: "Violent crime", unit: "per 100,000 residents", color: EC[0], values: H.map(x => x[0]) }, { label: "Property crime", unit: "per 100,000 residents", color: EC[2], values: H.map(x => x[1]) }], qLabels(H)) : `<p class="jv-note">The record fills in as quarters pass.</p>`}
          <p class="jv-note">${esc(jxBrief(s))}</p></section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("map", 14)} ${esc(sn(G.home))} among the fifty</h3><span>rank ${rank} of ${rows.length}</span></header>
          <div class="jv-E-cmp"><div class="jv-E-mine"><b>${esc(sn(G.home))}</b><dl><div><dt>Violent /100k</dt><dd>${Math.round(mine.v)}</dd></div><div><dt>Imprisoned /100k</dt><dd>${Math.round(mine.im)}</dd></div><div><dt>Prisons full</dt><dd>${pct(mine.oc)}</dd></div><div><dt>Police /1,000</dt><dd>${f1(mine.po)}</dd></div></dl></div>
            <ol class="jv-E-ladder">${rows.slice(0, 3).concat(rows.slice(-3)).map(r => `<li class="${r.id === G.home ? "me" : ""}"><span>${esc(r.name)}</span><b>${Math.round(r.v)}</b></li>`).join("")}</ol></div>
          <p class="jv-note">The ladder shows the highest and lowest of the fifty systems; the full table is on the comparison view.</p></section>
      </div><aside class="jv-E-side">
        <section class="jv-panel"><header class="jv-head"><h3>${I("office", 14)} What the state does</h3><span>institutions</span></header>
          ${institutions(s, J).map(x => `<div class="jv-inst"><b>${esc(x.n)}</b><span>${esc(x.r)}</span></div>`).join("")}</section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("laws", 14)} Policies in force</h3><span>${laws(s).length}</span></header>
          ${laws(s).length ? laws(s).map(a => `<div class="jv-law"><b>${esc(a[0])}</b><small>${esc(PROV[a[1].p.t].desc(a[1].p, s))}</small></div>`).join("") : `<p class="jv-note">No justice law is in force. The system runs on its starting budgets and sentencing rules.</p>`}</section>
        <section class="jv-panel"><header class="jv-head"><h3>${I("draft", 14)} Act on it</h3><span>ready bills</span></header>
          ${(typeof jTpl === "function" ? jTpl(s) : []).slice(0, 4).map((t, i) => `<div class="jv-lever-row"><span><b>${esc(t[0])}</b></span>${draftButton(i)}</div>`).join("")}
          <button class="s jv-compare" onclick="tab='Justice';JSUB='cmp';render()">Compare all fifty states</button></section>
      </aside></div></div>`;
  }

  // ---------------------------------------------------------------- F: policy lab
  function viewLab(s, J) {
    const T = totals(J), levers = typeof jTpl === "function" ? jTpl(s) : [];
    const family = ["Police and patrol", "Prevention", "Rehabilitation", "Courts and prosecution", "Prisons", "Treatment and diversion", "Sentencing", "Sentencing", "Drug policy"];
    const active = laws(s);
    return `<div class="jv jv-F" data-jv-view="F">
      <header class="jv-F-mast"><div><small>Policy lab · ${esc(sn(G.home))} · ${esc(qlab(G.n.q))}</small><h2>Interventions</h2>
        <p>Nine levers, each acting on a different link in the chain from offence to release. The lab states what each one changes and what it costs before any bill is filed.</p></div>
        <div class="jv-F-cond"><small>System condition</small><b>${T.inmates && J.oc > 1.15 ? "Crowded" : J.bl > 0.25 ? "Backlogged" : "Stable"}</b><span>${T.inmates ? `${pct(J.oc)} of beds · ${Math.round(J.bl * 12)} months of cases` : "no record yet"}</span></div></header>
      <div class="jv-F-grid"><section class="jv-panel jv-F-lab"><header class="jv-head"><h3>${I("draft", 14)} The levers</h3><span>${levers.length} available</span></header>
        <div class="jv-matrix">${levers.map((t, i) => `<article class="jv-lever"><header><small>${esc(family[i] || "Justice")}</small><h4>${esc(t[0])}</h4></header>
          <p class="jv-lever-text">${esc(t[2])}</p><p class="jv-lever-why">${esc(t[3])}</p>${draftButton(i, "")}</article>`).join("")}</div></section>
        <aside class="jv-F-side">
          <section class="jv-panel"><header class="jv-head"><h3>${I("laws", 14)} Running as tests</h3><span>${active.length}</span></header>
            ${active.length ? active.map(a => `<div class="jv-law"><b>${esc(a[0])}</b><small>${esc(PROV[a[1].p.t].desc(a[1].p, s))}${a[1].st === "pending" ? " · starts later" : a[1].st === "enj" ? " · blocked by a court" : ""}</small></div>`).join("") : `<p class="jv-note">Nothing is in force. Every outcome on this screen is the inherited system, not a policy you chose.</p>`}</section>
          <section class="jv-panel"><header class="jv-head"><h3>${I("chart", 14)} What the levers touch</h3><span>the chain</span></header>
            <ol class="jv-chain"><li><b>Police</b><span>clearance → arrests</span></li><li><b>Courts</b><span>processing → convictions</span></li><li><b>Sentencing</b><span>prison share and length</span></li><li><b>Prisons</b><span>capacity and crowding</span></li><li><b>Rehabilitation</b><span>re-offending</span></li></ol>
            <p class="jv-note">A lever that acts late (rehabilitation, prevention) is cheap per case and slow; a lever that acts early (police, sentencing) shows up in the next quarterly record.</p></section>
          <section class="jv-panel"><header class="jv-head"><h3>${I("bell", 14)} This quarter</h3><span>state of play</span></header>
            <dl class="jv-unit"><div><dt>Violent crime</dt><dd>${Math.round(J.O.v)}</dd><small>${signedPct(delta(J.O.v, J.V0))} since the start.</small></div><div><dt>Convictions</dt><dd>${N(T.convictions)}</dd><small>${pct(J.cr)} of processed cases.</small></div><div><dt>Admissions</dt><dd>${N(T.admissions)}</dd><small>Against ${N(T.releases)} releases a year.</small></div></dl></section>
        </aside></div></div>`;
  }

  function html(dir) {
    const { s, J } = data();
    if (!s) return `<div class="jv"><p class="jv-note">No home state.</p></div>`;
    if (!J) return `<div class="jv"><header class="jv-D-mast"><div><small>Justice · ${esc(sn(G.home))}</small><h2>Public safety and justice</h2><p>The justice system fills in after your first quarter.</p></div></header></div>`;
    if (dir === "A") return viewOps(s, J);
    if (dir === "B") return viewReport(s, J);
    if (dir === "C") return viewAnalyst(s, J);
    if (dir === "D") return viewLedger(s, J);
    if (dir === "E") return viewBrief(s, J);
    if (dir === "F") return viewLab(s, J);
    throw new Error("unknown Justice direction " + dir);
  }
  function render(dir) {
    const host = typeof document !== "undefined" && document.querySelector ? document.querySelector("main.view") : null;
    if (!host) return false;
    host.innerHTML = html(dir);
    host.setAttribute("data-jv", dir);
    return true;
  }
  const P = { render, html, dirs: ["A", "B", "C", "D", "E", "F"], screen: "Justice" };
  P.labels = {
    A: "an operations board: alarms, gauges and the flow from offence to release",
    B: "an official report with numbered findings, tables and recommended readings",
    C: "an analyst's workbench: measures against baseline, conviction funnel and drivers",
    D: "a public safety ledger: appropriations, unit costs and the prison estate",
    E: "a community brief: what residents experience, and the state among the fifty",
    F: "a policy lab: the nine levers, their trade-offs and the laws running as tests"
  };
  if (typeof window !== "undefined") window.JUSTPROTO = P;
  if (typeof module !== "undefined" && module.exports) module.exports = P;
})();
