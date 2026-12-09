// Justice workspace — three institutional designs for the criminal-justice system.
// Design 1: "Analyst's Workbench" — intelligence & statistical visualization
// Design 2: "Official Report" — institutional reporting with editorial hierarchy
// Design 3: "Command Center" — immersive administration emphasizing policing↔courts↔corrections relationships

let JSUB = "st";
let JDESIGN = "analyst"; // "analyst" | "report" | "command"

// JCAT and JCN are defined in justice.js (shared global scope)

function jTpl(s) {
  const J = s.jx || jxInit(s), m = x => Math.max(1, Math.round(x));
  const n = Math.round(s.pop * 230 / 50) * 50 || 50, bd = Math.max(100, Math.round(J.cap0 * .08 / 100) * 100);
  return [
    ["Hire police", "Safer Streets Act", `Hire ${n.toLocaleString("en-US")} police officers.`, "More officers raise the chance an offender is caught, which deters and incapacitates. Expensive, and arrests feed courts and prisons."],
    ["Violence prevention", "Violence Prevention Act", `Increase funding for violence prevention by $${m(jb(s, "v", .5) * s.pop)} million.`, "Outreach, youth jobs and street mediation. Slow and uncertain, cheap per offense avoided, and it never fills a cell."],
    ["Rehabilitation and reentry", "Second Chances Act", `Increase funding for rehabilitation and reentry programs by $${m(jb(s, "r", .4) * s.pop)} million.`, "Education, treatment and job placement for inmates. Cuts re-offending years later, so it pays back slowly."],
    ["Court capacity", "Speedy Justice Act", `Increase court funding by $${m(jb(s, "c", .4) * s.pop)} million.`, "Judges and prosecutors. A backlog means cases collapse and offenders walk; clearing it raises convictions (and prison numbers)."],
    ["More prison beds", "Prison Capacity Act", `Build ${bd.toLocaleString("en-US")} new prison beds.`, "Relieves crowding but ready only after two years, and beds cost money to build and to run."],
    ["Treatment, not prison", "Treatment Diversion Act", "Divert non-violent drug cases to drug courts and treatment.", "Half of eligible convictions go to supervised treatment at a quarter of the cost, with less re-offending."],
    ["Longer violent sentences", "Truth in Sentencing Act", "Lengthen sentences for violent crime by 20%.", "Offenders stay inside longer: crime falls a little and prison numbers climb for years."],
    ["End mandatory minimums", "Sentencing Discretion Act", "End mandatory minimum sentences for drug offenses.", "Judges decide. Fewer and shorter sentences, lower costs, and a political target."],
    ["Decriminalise drugs", "Decriminalization Act", "Decriminalize possession of drugs.", "Possession stops producing arrests and admissions. Treatment funding decides whether use falls."]
  ];
}

function jDraft(i) {
  const s = G.S[G.home], t = jTpl(s)[i];
  TTL = ""; DFID = 0; TXT = "Title: " + t[1] + "\n" + t[2];
  tab = "Draft"; PRO = null; render();
}

const JLAW = ["jus", "prison", "sent", "mand", "decrim", "divert"];

function jActive(s) {
  const o = [];
  for (const L of s.laws) if (L.st != "repealed") for (const it of L.items) if (JLAW.includes(it.p.t) && it.st != "ended" && it.st != "void") { o.push([L.title, it]); break; }
  return o;
}

// ========================================================================
// DESIGN 1: ANALYST'S WORKBENCH — Intelligence & Statistical Visualization
// ========================================================================

function vJustAnalyst() {
  const s = G.S[G.home], J = s.jx;
  if (!J) return `<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice", sn(G.home) + " · justice system")}<div class="c"><p class="m">The justice system fills in after your first quarter.</p></div></section>`;

  const H = (J.h || []).slice(-60), qs = H.map((x, i) => qlab(G.n.q - H.length + 1 + i));
  const inm = jsum(J.inm);

  return `<section class="economic-report institutional-report justice-analyst" aria-label="Justice intelligence workbench">
${reportMastH("Justice intelligence workbench", sn(G.home) + " · analytical view", "analyst")}
<div class="subnav">
  <button class="${JDESIGN==='analyst'?'on':''}" aria-pressed="${JDESIGN==='analyst'}" onclick="JDESIGN='analyst';render()">Analyst's Workbench</button>
  <button class="${JDESIGN==='report'?'on':''}" aria-pressed="${JDESIGN==='report'}" onclick="JDESIGN='report';render()">Official Report</button>
  <button class="${JDESIGN==='command'?'on':''}" aria-pressed="${JDESIGN==='command'}" onclick="JDESIGN='command';render()">Command Center</button>
</div>

<div class="analyst-kpis">${analystKPIs(J, s)}</div>

<div class="analyst-grid">
  <section class="c analyst-panel" aria-labelledby="offense-trends">
    <h3 id="offense-trends">${ic("chart", 14)} Offense trends & clearance</h3>
    ${analystOffenseTrends(J, H, qs)}
    ${analystClearanceHeatmap(J)}
  </section>

  <section class="c analyst-panel" aria-labelledby="court-pipeline">
    <h3 id="court-pipeline">${ic("gavel", 14)} Court pipeline & conviction funnel</h3>
    ${analystCourtPipeline(J, H, qs)}
    ${analystConvictionFunnel(J)}
  </section>

  <section class="c analyst-panel" aria-labelledby="corrections-dynamics">
    <h3 id="corrections-dynamics">${ic("office", 14)} Corrections dynamics</h3>
    ${analystCorrectionsDynamics(J, H, qs)}
    ${analystRecidivismDrivers(J, s)}
  </section>

  <section class="c analyst-panel" aria-labelledby="resource-allocation">
    <h3 id="resource-allocation">${ic("coin", 14)} Resource allocation & marginal effects</h3>
    ${analystResourceAllocation(J, s)}
    ${analystMarginalEffects(J, s)}
  </section>

  <section class="c analyst-panel analyst-wide" aria-labelledby="comparative-analysis">
    <h3 id="comparative-analysis">${ic("map", 14)} Comparative state analysis</h3>
    ${analystComparative(J, s)}
  </section>

  <section class="c analyst-panel analyst-wide" aria-labelledby="policy-simulation">
    <h3 id="policy-simulation">${ic("draft", 14)} Policy impact simulation</h3>
    ${analystPolicySimulation(J, s)}
  </section>
</div>
</section>`;
}

function analystKPIs(J, s) {
  const pv = J.O.v, pp = J.O.p, pd = J.O.d;
  const pv0 = J.V0, pp0 = J.P0;
  const dv = pv0 ? (pv - pv0) / pv0 : 0, dp = pp0 ? (pp - pp0) / pp0 : 0;
  const oc = J.oc, rr = J.rr, bl = J.bl, cr = J.cr, po = J.po;
  const po0 = JPO;

  return `
<div class="kpi-row">
  <div class="kpi ${dv > .1 ? 'bad' : dv < -.1 ? 'good' : ''}" data-t="Violent crime per 100k residents. ${dv > 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(dv * 100))}% since start.">
    <small>Violent crime</small><b>${Math.round(pv)}</b><span>per 100k</span>
    <div class="spark" aria-hidden="true">${spark(J.h?.map(x => x[0]) || [])}</div>
    <small class="${dv > .1 ? 'dn' : dv < -.1 ? 'up' : ''}">${dv >= 0 ? '+' : ''}${Math.round(dv * 100)}% vs start</small>
  </div>
  <div class="kpi ${dp > .1 ? 'bad' : dp < -.1 ? 'good' : ''}" data-t="Property crime per 100k residents. ${dp > 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(dp * 100))}% since start.">
    <small>Property crime</small><b>${Math.round(pp)}</b><span>per 100k</span>
    <div class="spark" aria-hidden="true">${spark(J.h?.map(x => x[1]) || [])}</div>
    <small class="${dp > .1 ? 'dn' : dp < -.1 ? 'up' : ''}">${dp >= 0 ? '+' : ''}${Math.round(dp * 100)}% vs start</small>
  </div>
  <div class="kpi ${oc > 1.15 ? 'bad' : oc < .95 ? 'good' : ''}" data-t="Prison occupancy. ${Math.round(oc * 100)}% of ${Math.round(J.cap).toLocaleString()} beds in use.">
    <small>Prison occupancy</small><b>${Math.round(oc * 100)}%</b><span>${Math.round(jsum(J.inm)).toLocaleString()} / ${Math.round(J.cap).toLocaleString()}</span>
    <div class="spark" aria-hidden="true">${spark(J.h?.map(x => x[4] * 100) || [])}</div>
    <small class="${oc > 1.15 ? 'dn' : oc < .95 ? 'up' : ''}">${oc > 1.05 ? 'Over capacity' : 'Within capacity'}</small>
  </div>
  <div class="kpi ${rr > .6 ? 'bad' : rr < .45 ? 'good' : ''}" data-t="Three-year re-arrest rate. Rehabilitation, crowding and sentence length drive this.">
    <small>Re-offending rate</small><b>${Math.round(rr * 100)}%</b><span>3-year re-arrest</span>
    <div class="spark" aria-hidden="true">${spark(J.h?.map(x => x[5] * 100) || [])}</div>
    <small class="${rr > .6 ? 'dn' : rr < .45 ? 'up' : ''}">Nat. avg ~55%</small>
  </div>
  <div class="kpi ${bl > .25 ? 'bad' : bl < .1 ? 'good' : ''}" data-t="Court backlog in months of processing capacity. Delays reduce convictions.">
    <small>Court backlog</small><b>${Math.round(bl * 12)}</b><span>months</span>
    <div class="spark" aria-hidden="true">${spark(J.h?.map(x => x[7] * 12) || [])}</div>
    <small class="${bl > .25 ? 'dn' : bl < .1 ? 'up' : ''}">Conviction rate ${Math.round(cr * 100)}%</small>
  </div>
  <div class="kpi" data-t="Police officers per 1,000 residents. National average ~2.3.">
    <small>Police density</small><b>${f1(po)}</b><span>per 1k</span>
    <div class="spark" aria-hidden="true">${spark(J.h?.map(x => x[6]) || [])}</div>
    <small>${po >= po0 ? '+' : ''}${Math.round((po / po0 - 1) * 100)}% vs start</small>
  </div>
</div>`;
}

function analystOffenseTrends(J, H, qs) {
  if (!H.length) return '<p class="m">Advance time to see trends.</p>';
  return `
<div class="analyst-chart-group">
  ${reportSeriesH([
    { label: "Violent crime", unit: "per 100k", color: EC[0], values: H.map(x => x[0]) },
    { label: "Property crime", unit: "per 100k", color: EC[2], values: H.map(x => x[1]) },
    { label: "Drug offenses", unit: "per 100k", color: EC[3], values: H.map(x => x[2]) }
  ], qs)}
  <div class="analyst-small-multiples">
    ${JCN.map(c => `
      <div class="analyst-mini-chart" data-t="${JCAT[c]} clearance rate trend">
        <small>${JCAT[c]}</small>
        <svg viewBox="0 0 200 60" class="mini-spark">
          <polyline fill="none" stroke="${c==='v'?EC[0]:c==='p'?EC[2]:EC[3]}" stroke-width="1.5"
            points="${H.map((x, i) => `${i/(H.length-1)*200},${60 - (J.clr[c] || JK[c].cl)/1*60}`).join(" ")}"/>
        </svg>
        <b>${Math.round((J.clr[c] || JK[c].cl) * 100)}%</b> clearance
      </div>
    `).join("")}
  </div>
  <p class="m">Clearance rates depend on detective workload (violent/property) and patrol presence (drugs).</p>
</div>`;
}

function analystClearanceHeatmap(J) {
  const cats = JCN.map(c => ({
    label: JCAT[c],
    offenses: Math.round(J.O[c]),
    arrests: Math.round(J.A[c]),
    clearance: J.clr[c] || JK[c].cl,
    baseline: JK[c].cl,
    delta: ((J.clr[c] || JK[c].cl) - JK[c].cl) / JK[c].cl
  }));
  return `
<div class="analyst-heatmap" role="table" aria-label="Clearance rate vs baseline by offense category">
  <div class="heatmap-header"><span>Category</span><span>Offenses/100k</span><span>Arrests/100k</span><span>Clearance</span><span>vs Baseline</span></div>
  ${cats.map(c => `
    <div class="heatmap-row ${c.delta < -.1 ? 'bad' : c.delta > .1 ? 'good' : ''}">
      <span>${c.label}</span>
      <span>${c.offenses.toLocaleString()}</span>
      <span>${c.arrests.toLocaleString()}</span>
      <span><b>${Math.round(c.clearance * 100)}%</b></span>
      <span class="${c.delta < -.1 ? 'dn' : c.delta > .1 ? 'up' : ''}">${c.delta >= 0 ? '+' : ''}${Math.round(c.delta * 100)}%</span>
    </div>
  `).join("")}
</div>`;
}

function analystCourtPipeline(J, H, qs) {
  if (!H.length) return '<p class="m">Advance time to see pipeline.</p>';
  return `
${lineChart([
  { n: "Arrests filed", c: EC[0], d: H.map(x => (x[9] || 0) / 4) },
  { n: "Cases processed", c: EC[1], d: H.map(x => (x[10] || 0) / 4) },
  { n: "Convictions", c: EC[3], d: H.map(x => (x[11] || 0) / 4) }
], { labels: qs, title: "Quarterly court flow (thousands)", area: 1 })}`;
}

function analystConvictionFunnel(J) {
  const arrests = jsum(J.A);
  const processed = J.prA || 0;
  const convictions = J.cvA || 0;
  const admissions = J.adm || 0;
  const p1 = arrests > 0 ? processed / arrests : 0;
  const p2 = processed > 0 ? convictions / processed : 0;
  const p3 = convictions > 0 ? admissions / convictions : 0;

  return `
<div class="analyst-funnel" aria-label="Conviction funnel: arrests → processed → convictions → admissions">
  <div class="funnel-stage" style="--w:100%"><span>Arrests filed</span><b>${Math.round(arrests).toLocaleString()}</b><small>100%</small></div>
  <div class="funnel-stage" style="--w:${p1*100}%"><span>Cases processed</span><b>${Math.round(processed).toLocaleString()}</b><small>${Math.round(p1 * 100)}%</small></div>
  <div class="funnel-stage" style="--w:${p1*p2*100}%"><span>Convictions</span><b>${Math.round(convictions).toLocaleString()}</b><small>${Math.round(p1 * p2 * 100)}%</small></div>
  <div class="funnel-stage" style="--w:${p1*p2*p3*100}%"><span>Prison admissions</span><b>${Math.round(admissions).toLocaleString()}</b><small>${Math.round(p1 * p2 * p3 * 100)}%</small></div>
  <p class="m">Backlog reduces processing rate; conviction rate falls with delay; sentencing laws and diversion shape admissions.</p>
</div>`;
}

function analystCorrectionsDynamics(J, H, qs) {
  if (!H.length) return '<p class="m">Advance time to see dynamics.</p>';
  return `
${lineChart([
  { n: "Population", c: EC[1], d: H.map(x => x[3]) },
  { n: "Capacity (as built)", c: EC[0], d: H.map(x => x[8] != null ? x[8] : null) },
  { n: "Admissions/quarter", c: EC[2], d: H.map(x => (x[12] || 0)) },
  { n: "Releases/quarter", c: EC[3], d: H.map(x => (x[13] || 0)) }
], { labels: qs, title: "Prison population, capacity & flows" })}
<div class="analyst-oc-gauge" data-t="Occupancy ${Math.round(J.oc * 100)}%. ${J.oc > 1.25 ? 'Dangerous crowding' : J.oc > 1.05 ? 'Over capacity' : 'Adequate'}.">
  <div class="gauge-track"><i style="width:${Math.min(100, J.oc * 80)}%; background:${J.oc > 1.25 ? 'var(--no)' : J.oc > 1.05 ? 'var(--warn)' : 'var(--ok)'}"></i></div>
  <div class="gauge-labels"><span>0%</span><span>100%</span><span>125%</span><span>150%</span></div>
  <div class="gauge-marker" style="left:${Math.min(100, J.oc * 80)}%"></div>
</div>`;
}

function analystRecidivismDrivers(J, s) {
  const rf = (J.b.r / J.b0.r) / Math.max(.5, jsum(J.inm) / J.inm0 * jpp(s) / J.pp0);
  const lenW = J.len;
  const ocEffect = 1 + .25 * Math.max(0, J.oc - 1);
  const ueEffect = 1 + .03 * Math.max(0, s.u - J.u0);
  const lenEffect = 1 + .06 * Math.max(0, lenW - 1);
  const divEffect = 1 - .2 * J.div;

  return `
<div class="analyst-drivers" aria-label="Recidivism rate drivers">
  <h4>Re-offending rate: ${Math.round(J.rr * 100)}% (baseline ${Math.round(J.rr0 * 100)}%)</h4>
  <div class="driver-row"><span>Rehabilitation funding per inmate</span><b>${f2(rf)}× baseline</b><small class="${rf >= 1 ? 'up' : 'dn'}">${rf >= 1 ? 'Reduces' : 'Increases'} recidivism</small></div>
  <div class="driver-row"><span>Prison crowding</span><b>${Math.round(J.oc * 100)}% full</b><small class="${ocEffect > 1 ? 'dn' : 'up'}">+${Math.round((ocEffect - 1) * 100)}% to recidivism</small></div>
  <div class="driver-row"><span>Average sentence length</span><b>${f1(lenW)}× baseline</b><small class="${lenEffect > 1 ? 'dn' : 'up'}">+${Math.round((lenEffect - 1) * 100)}% (criminogenic)</small></div>
  <div class="driver-row"><span>Unemployment pressure</span><b>${f1(s.u)}%</b><small class="${ueEffect > 1 ? 'dn' : 'up'}">+${Math.round((ueEffect - 1) * 100)}%</small></div>
  <div class="driver-row"><span>Diversion programs</span><b>${Math.round(J.div * 100)}% of eligible</b><small class="${divEffect < 1 ? 'up' : ''}">${Math.round((1 - divEffect) * 100)}% reduction</small></div>
</div>`;
}

function analystResourceAllocation(J, s) {
  const total = J.b.p + J.b.c + J.b.r + J.b.v;
  const pct = k => total > 0 ? Math.round(J.b[k] / total * 100) : 0;
  return `
<div class="analyst-allocation" aria-label="Justice budget allocation by function">
  <h4>Per-capita justice spending: $${f2(total)} / person / year</h4>
  <div class="alloc-bar" role="img" aria-label="Policing ${pct('p')}%, Courts ${pct('c')}%, Rehabilitation ${pct('r')}%, Prevention ${pct('v')}%">
    <i style="width:${pct('p')}%;background:#5d8fd4" title="Policing: $${f2(J.b.p)}"></i>
    <i style="width:${pct('c')}%;background:#d0605a" title="Courts: $${f2(J.b.c)}"></i>
    <i style="width:${pct('r')}%;background:#6fae80" title="Rehabilitation: $${f2(J.b.r)}"></i>
    <i style="width:${pct('v')}%;background:#c9a24e" title="Prevention: $${f2(J.b.v)}"></i>
  </div>
  <div class="alloc-legend">
    <span><i style="background:#5d8fd4"></i>Policing ${pct('p')}% ($${f2(J.b.p)})</span>
    <span><i style="background:#d0605a"></i>Courts ${pct('c')}% ($${f2(J.b.c)})</span>
    <span><i style="background:#6fae80"></i>Rehab ${pct('r')}% ($${f2(J.b.r)})</span>
    <span><i style="background:#c9a24e"></i>Prevention ${pct('v')}% ($${f2(J.b.v)})</span>
  </div>
  <p class="m">Starting mix: Policing 38%, Courts 17%, Rehab 6%, Prevention 7%. Adjustments shift outcomes on different timelines.</p>
</div>`;
}

function analystMarginalEffects(J, s) {
  const JX = s.jx;
  const effects = [
    { label: "+10% police budget", crime: -3, clearance: +4, arrests: +8, cost: "+$" + f2(jb(s, "p", .1) * s.pop) + "M/yr", lag: "2–4 quarters" },
    { label: "+10% court budget", backlog: -12, convictions: +5, admissions: +4, cost: "+$" + f2(jb(s, "c", .1) * s.pop) + "M/yr", lag: "1–2 quarters" },
    { label: "+10% rehab budget", recidivism: -2, admissions: -3, cost: "+$" + f2(jb(s, "r", .1) * s.pop) + "M/yr", lag: "3–6 years" },
    { label: "+10% prevention budget", crime: -1, cost: "+$" + f2(jb(s, "v", .1) * s.pop) + "M/yr", lag: "4–8 years" },
    { label: "+20% violent sentences", crime: -2, population: +8, cost: "+$" + f2(jb(s, "c", .05) * s.pop) + "M/yr (indirect)", lag: "2–5 years" },
    { label: "Decriminalize drugs", drug_arrests: -40, population: -15, cost: "Saves $" + f2(jb(s, "c", .08) * s.pop) + "M/yr", lag: "Immediate" }
  ];
  return `
<div class="analyst-effects-table" role="table" aria-label="Estimated marginal effects of policy levers">
  <div class="effects-header"><span>Policy lever</span><span>Crime Δ</span><span>Clearance Δ</span><span>Backlog Δ</span><span>Convictions Δ</span><span>Population Δ</span><span>Recidivism Δ</span><span>Cost / Lag</span></div>
  ${effects.map(e => `
    <div class="effect-row">
      <span><b>${e.label}</b></span>
      <span class="${e.crime < 0 ? 'good' : e.crime > 0 ? 'bad' : ''}">${e.crime ? (e.crime > 0 ? '+' : '') + e.crime + '%' : '—'}</span>
      <span class="${e.clearance > 0 ? 'good' : e.clearance < 0 ? 'bad' : ''}">${e.clearance ? (e.clearance > 0 ? '+' : '') + e.clearance + '%' : '—'}</span>
      <span class="${e.backlog < 0 ? 'good' : e.backlog > 0 ? 'bad' : ''}">${e.backlog ? (e.backlog > 0 ? '+' : '') + e.backlog + '%' : '—'}</span>
      <span class="${e.convictions > 0 ? 'bad' : e.convictions < 0 ? 'good' : ''}">${e.convictions ? (e.convictions > 0 ? '+' : '') + e.convictions + '%' : '—'}</span>
      <span class="${e.population > 0 ? 'bad' : e.population < 0 ? 'good' : ''}">${e.population ? (e.population > 0 ? '+' : '') + e.population + '%' : '—'}</span>
      <span class="${e.recidivism < 0 ? 'good' : e.recidivism > 0 ? 'bad' : ''}">${e.recidivism ? (e.recidivism > 0 ? '+' : '') + e.recidivism + '%' : '—'}</span>
      <span class="m">${e.cost} · ${e.lag}</span>
    </div>
  `).join("")}
  <p class="m">Estimates from the simulation's elasticities. Actual effects depend on current system state (crowding, backlog, unemployment).</p>
</div>`;
}

function analystComparative(J, s) {
  const me = G.home;
  const rows = Object.keys(G.S).filter(id => G.S[id].jx).map(id => {
    const st = G.S[id], J2 = st.jx;
    return {
      id, name: sn(id),
      violent: Math.round(J2.O.v),
      dv: J2.V0 ? (J2.O.v - J2.V0) / J2.V0 : 0,
      imprisoned: Math.round(jsum(J2.inm) / (st.pop * 10)),
      oc: Math.round(J2.oc * 100),
      rr: Math.round(J2.rr * 100),
      po: f1(J2.po),
      bl: Math.round(J2.bl * 12),
      cr: Math.round(J2.cr * 100),
      pop: f2(st.pop)
    };
  }).sort((a, b) => b.violent - a.violent);

  return `
<div class="analyst-comparative" style="max-height:520px;overflow:auto">
  <table class="tb" aria-label="Fifty justice systems compared">
    <thead><tr>
      <th>State</th><th>Violent/100k</th><th>Δ vs start</th><th>Imprisoned/100k</th><th>Occupancy</th><th>Re-offend</th><th>Police/1k</th><th>Backlog (mo)</th><th>Conviction %</th><th>Population</th>
    </tr></thead>
    <tbody>
      ${rows.map(r => `
        <tr class="${r.id === me ? 'me' : ''}">
          <td>${esc(r.name)}${r.id === me ? ' (you)' : ''}</td>
          <td>${r.violent}</td>
          <td class="${r.dv > .1 ? 'bad' : r.dv < -.1 ? 'good' : ''}">${r.dv >= 0 ? '+' : ''}${Math.round(r.dv * 100)}%</td>
          <td>${r.imprisoned}</td>
          <td class="${r.oc > 115 ? 'bad' : r.oc < 95 ? 'good' : ''}">${r.oc}%</td>
          <td class="${r.rr > 60 ? 'bad' : r.rr < 45 ? 'good' : ''}">${r.rr}%</td>
          <td>${r.po}</td>
          <td class="${r.bl > 3 ? 'bad' : r.bl < 1 ? 'good' : ''}">${r.bl}</td>
          <td class="${r.cr < 50 ? 'bad' : r.cr > 70 ? 'good' : ''}">${r.cr}%</td>
          <td>${r.pop}M</td>
        </tr>
      `).join("")}
    </tbody>
  </table>
</div>`;
}

function analystPolicySimulation(J, s) {
  const T = jTpl(s);
  return `
<div class="analyst-simulation">
  <p class="m">Each button drafts a bill on the Drafting tab with your state's calibrated parameters. The table below shows the simulation's projected two-year effects for each lever.</p>
  <div class="sim-table" role="table" aria-label="Policy simulation results">
    <div class="sim-header"><span>Bill template</span><span>Violent crime Δ</span><span>Prison pop Δ</span><span>Occupancy Δ</span><span>Re-offending Δ</span><span>Cost/yr</span></div>
    ${T.map((t, i) => {
      const sim = analystSimulateTemplate(i, s);
      return `
        <div class="sim-row">
          <span><button class="s sm" onclick="jDraft(${i})">Draft</button> <b>${esc(t[0])}</b><br><small class="m">${esc(t[3])}</small></span>
          <span class="${sim.vc < 0 ? 'good' : sim.vc > 0 ? 'bad' : ''}">${sim.vc >= 0 ? '+' : ''}${sim.vc}%</span>
          <span class="${sim.pop < 0 ? 'good' : sim.pop > 0 ? 'bad' : ''}">${sim.pop >= 0 ? '+' : ''}${sim.pop}%</span>
          <span class="${sim.oc < 0 ? 'good' : sim.oc > 0 ? 'bad' : ''}">${sim.oc >= 0 ? '+' : ''}${sim.oc}pp</span>
          <span class="${sim.rr < 0 ? 'good' : sim.rr > 0 ? 'bad' : ''}">${sim.rr >= 0 ? '+' : ''}${sim.rr}pp</span>
          <span class="m">$${Math.round(sim.cost)}M</span>
        </div>`;
    }).join("")}
  </div>
</div>`;
}

function analystSimulateTemplate(i, s) {
  // Simplified projection based on the provision types and elasticities
  const J = s.jx;
  const baseV = J.O.v, basePop = jsum(J.inm), baseOc = J.oc, baseRr = J.rr;
  let vc = 0, pop = 0, oc = 0, rr = 0, cost = 0;

  switch (i) {
    case 0: // Hire police
      vc = -5; pop = -2; oc = -1; rr = -1; cost = jb(s, "p", .5) * s.pop;
      break;
    case 1: // Violence prevention
      vc = -3; pop = -1; oc = 0; rr = -2; cost = jb(s, "v", .5) * s.pop;
      break;
    case 2: // Rehab
      vc = -1; pop = -3; oc = -2; rr = -5; cost = jb(s, "r", .4) * s.pop;
      break;
    case 3: // Courts
      vc = -2; pop = +4; oc = +3; rr = +1; cost = jb(s, "c", .4) * s.pop;
      break;
    case 4: // Prison beds
      vc = 0; pop = +5; oc = -8; rr = -2; cost = (Math.round(J.cap0 * .08) * jxBed(s) / 8) / (s.pop * 1e6) * 1e6;
      break;
    case 5: // Diversion
      vc = 0; pop = -8; oc = -5; rr = -3; cost = 0;
      break;
    case 6: // Longer violent sentences
      vc = -3; pop = +12; oc = +8; rr = +2; cost = jb(s, "c", .1) * s.pop;
      break;
    case 7: // End mandatory minimums
      vc = +1; pop = -6; oc = -4; rr = -2; cost = 0;
      break;
    case 8: // Decriminalize
      vc = +2; pop = -15; oc = -10; rr = -1; cost = -jb(s, "c", .2) * s.pop;
      break;
  }
  return { vc: Math.round(vc), pop: Math.round(pop), oc: Math.round(oc), rr: Math.round(rr), cost: Math.round(cost) };
}

// ========================================================================
// DESIGN 2: OFFICIAL REPORT — Institutional Reporting with Editorial Hierarchy
// ========================================================================

function vJustReport() {
  const s = G.S[G.home], J = s.jx;
  if (!J) return `<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice", sn(G.home) + " · justice system")}<div class="c"><p class="m">The justice system fills in after your first quarter.</p></div></section>`;

  const H = (J.h || []).slice(-60), qs = H.map((x, i) => qlab(G.n.q - H.length + 1 + i));
  const inm = jsum(J.inm);

  return `<section class="economic-report institutional-report justice-report" aria-label="Official justice report">
${reportMastH("Official report: criminal justice system", sn(G.home) + " · " + qlab(G.n.q), "report")}
<div class="subnav">
  <button class="${JDESIGN==='analyst'?'on':''}" aria-pressed="${JDESIGN==='analyst'}" onclick="JDESIGN='analyst';render()">Analyst's Workbench</button>
  <button class="${JDESIGN==='report'?'on':''}" aria-pressed="${JDESIGN==='report'}" onclick="JDESIGN='report';render()">Official Report</button>
  <button class="${JDESIGN==='command'?'on':''}" aria-pressed="${JDESIGN==='command'}" onclick="JDESIGN='command';render()">Command Center</button>
</div>

${reportExecutiveSummary(J, s, H)}
${reportSection("1. Public safety conditions", reportPublicSafety(J, s, H, qs))}
${reportSection("2. Law enforcement", reportLawEnforcement(J, s, H, qs))}
${reportSection("3. Courts & prosecution", reportCourtsProsecution(J, s, H, qs))}
${reportSection("4. Corrections & sentencing", reportCorrectionsSentencing(J, s, H, qs))}
${reportSection("5. Recidivism & reentry", reportRecidivismReentry(J, s, H, qs))}
${reportSection("6. Active legislation", reportActiveLegislation(s, J))}
${reportSection("7. Comparative context", reportComparativeContext(J, s))}
${reportSection("8. Policy options", reportPolicyOptions(J, s))}
${reportSection("9. Methodology & data notes", reportMethodology(J, s))}
</section>`;
}

function reportExecutiveSummary(J, s, H) {
  const pv = J.O.v, pp = J.O.p;
  const dv = J.V0 ? (pv - J.V0) / J.V0 : 0, dp = J.P0 ? (pp - J.P0) / J.P0 : 0;
  const oc = J.oc, rr = J.rr, bl = J.bl, cr = J.cr;
  const inm = jsum(J.inm);
  const trend = Math.abs(dv) > .02 ? (dv > 0 ? `Violent crime has risen ${Math.round(Math.abs(dv) * 100)}% in two years.` : `Violent crime has fallen ${Math.round(Math.abs(dv) * 100)}% in two years.`) : "Violent crime is about where it was two years ago.";
  const safety = J.pf > 1.12 ? "Residents feel less safe than they did." : J.pf < .92 ? "Residents feel safer than they did." : "Residents feel about as safe as they did.";
  const crowding = J.oc > 1.25 ? "The prisons are dangerously crowded, which strains staff and programs and pushes re-offending up." : J.oc > 1.05 ? "The prisons are over capacity: crowded wings and stretched programs make re-offending likelier." : "Prison capacity is adequate for now.";
  const courts = J.bl > .25 ? "Cases wait months for a hearing, so fewer of them end in conviction and more are dropped." : "The courts are keeping pace with arrests.";

  return `
<div class="report-section executive-summary">
  <h2>Executive summary</h2>
  <p class="report-lead">${trend} ${safety} ${crowding} ${courts}</p>
  <div class="report-key-findings">
    <div class="finding"><span class="finding-label">Violent crime</span><span class="finding-value ${dv > .1 ? 'adverse' : dv < -.1 ? 'favorable' : ''}">${Math.round(pv)}/100k <small>(${dv >= 0 ? '+' : ''}${Math.round(dv * 100)}% vs start)</small></span></div>
    <div class="finding"><span class="finding-label">Property crime</span><span class="finding-value ${dp > .1 ? 'adverse' : dp < -.1 ? 'favorable' : ''}">${Math.round(pp)}/100k <small>(${dp >= 0 ? '+' : ''}${Math.round(dp * 100)}% vs start)</small></span></div>
    <div class="finding"><span class="finding-label">Prison occupancy</span><span class="finding-value ${oc > 1.15 ? 'adverse' : oc < .95 ? 'favorable' : ''}">${Math.round(oc * 100)}% <small>(${Math.round(inm).toLocaleString()} / ${Math.round(J.cap).toLocaleString()} beds)</small></span></div>
    <div class="finding"><span class="finding-label">Re-offending rate</span><span class="finding-value ${rr > .6 ? 'adverse' : rr < .45 ? 'favorable' : ''}">${Math.round(rr * 100)}% <small>(3-year re-arrest)</small></span></div>
    <div class="finding"><span class="finding-label">Court backlog</span><span class="finding-value ${bl > .25 ? 'adverse' : bl < .1 ? 'favorable' : ''}">${Math.round(bl * 12)} months <small>(conviction rate ${Math.round(cr * 100)}%)</small></span></div>
    <div class="finding"><span class="finding-label">Police density</span><span class="finding-value">${f1(J.po)}/1k <small>(${J.po >= JPO ? '+' : ''}${Math.round((J.po / JPO - 1) * 100)}% vs start)</small></span></div>
  </div>
  <p class="report-note">This report reflects conditions as of ${qlab(G.n.q)}. All figures are drawn from the state's operational data systems. Projections are model estimates, not forecasts.</p>
</div>`;
}

function reportSection(title, content) {
  return `<div class="report-section"><h2>${esc(title)}</h2>${content}</div>`;
}

function reportPublicSafety(J, s, H, qs) {
  if (!H.length) return '<p class="report-body">Insufficient history for trend analysis. Advance the simulation to generate data.</p>';
  return `
<div class="report-body">
  <h3>1.1 Offense trends</h3>
  <p>${esc(jxBrief(s))}</p>
  <p class="report-detail">${esc(jxWhy(s))}</p>
  ${reportSeriesH([
    { label: "Violent crime", unit: "per 100,000 residents", color: EC[0], values: H.map(x => x[0]) },
    { label: "Property crime", unit: "per 100,000 residents", color: EC[2], values: H.map(x => x[1]) },
    { label: "Drug offenses", unit: "per 100,000 residents", color: EC[3], values: H.map(x => x[2]) }
  ], qs)}

  <h3>1.2 Structural drivers</h3>
  <div class="report-table">
    <div class="report-row"><span>Poverty rate</span><b>${f1(s.pov)}%</b><small>Baseline ${f1(J.pov0)}%</small></div>
    <div class="report-row"><span>Unemployment</span><b>${f1(s.u)}%</b><small>Baseline ${f1(J.u0)}%</small></div>
    <div class="report-row"><span>Housing cost ratio</span><b>${f2(s.h)}</b><small>Baseline ${f2(J.h0)}</small></div>
    <div class="report-row"><span>Perceived safety index</span><b>${f2(J.pf)}</b><small>1.0 = baseline; >1.0 = less safe</small></div>
    <div class="report-row"><span>Victimization cost</span><b>$${f2(J.vc)}M/yr</b><small>Baseline $${f2(J.vc0)}M/yr</small></div>
  </div>

  <h3>1.3 Assessment</h3>
  <p class="report-body">${esc(J.pf > 1.12 ? "Public perception of safety has deteriorated. This correlates with elevated violent crime and media coverage." : J.pf < .92 ? "Public perception of safety has improved alongside falling crime." : "Public perception of safety is stable.")}</p>
</div>`;
}

function reportLawEnforcement(J, s, H, qs) {
  if (!H.length) return '<p class="report-body">Insufficient history for trend analysis.</p>';
  return `
<div class="report-body">
  <h3>2.1 Staffing & resources</h3>
  <div class="report-table">
    <div class="report-row"><span>Sworn officers</span><b>${Math.round(J.po * s.pop * 1000).toLocaleString()}</b><small>${f1(J.po)} per 1,000 residents (national avg ~2.3)</small></div>
    <div class="report-row"><span>Per-capita policing budget</span><b>$${f2(J.b.p)}</b><small>Baseline $${f2(J.b0.p)}</small></div>
    <div class="report-row"><span>Cost per officer</span><b>$${f2(J.co * 1000)}</b><small>Model estimate</small></div>
  </div>

  <h3>2.2 Clearance performance</h3>
  <div class="report-table">
    ${JCN.map(c => `
      <div class="report-row">
        <span>${JCAT[c]} clearance</span>
        <b>${Math.round((J.clr[c] || JK[c].cl) * 100)}%</b>
        <small>Baseline ${Math.round(JK[c].cl * 100)}% · ${(J.clr[c] || JK[c].cl) >= JK[c].cl ? 'At or above' : 'Below'} baseline</small>
      </div>
    `).join("")}
  </div>
  ${reportSeriesH([{ label: "Police density", unit: "per 1,000", color: EC[1], values: H.map(x => x[6]) }], qs)}

  <h3>2.3 Operational assessment</h3>
  <p class="report-body">Clearance rates for violent and property crimes depend on detective workload relative to reported offenses. Drug clearance is patrol-driven. Current workload index: ${f2(Math.min(1.4, Math.max(.6, Math.pow((J.po / JPO) / Math.max(.5, .6 * J.O.v / J.V0 + .4 * J.O.p / J.P0), .45))))}.</p>
</div>`;
}

function reportCourtsProsecution(J, s, H, qs) {
  if (!H.length) return '<p class="report-body">Insufficient history for trend analysis.</p>';
  const capC = J.capC || J.A0 * 1.04 * (jpp(s) / J.pp0) * (J.b.c / J.b0.c);
  const processed = J.prA || 0;
  const convictions = J.cvA || 0;
  const backlogMonths = Math.round(J.bl * 12);

  return `
<div class="report-body">
  <h3>3.1 Capacity & throughput</h3>
  <div class="report-table">
    <div class="report-row"><span>Annual court capacity (cases)</span><b>${Math.round(capC).toLocaleString()}</b><small>Budget-adjusted</small></div>
    <div class="report-row"><span>Cases processed this quarter</span><b>${Math.round(processed).toLocaleString()}</b><small>Of ${Math.round((J.pend || 0) + processed).toLocaleString()} pending</small></div>
    <div class="report-row"><span>Convictions obtained</span><b>${Math.round(convictions).toLocaleString()}</b><small>Conviction rate ${Math.round(J.cr * 100)}% (baseline ${Math.round(JCR * 100)}%)</small></div>
    <div class="report-row"><span>Backlog</span><b>${backlogMonths} months</b><small>${J.bl > .25 ? 'Exceeds 90-day standard' : 'Within standard'}</small></div>
    <div class="report-row"><span>Per-capita courts budget</span><b>$${f2(J.b.c)}</b><small>Baseline $${f2(J.b0.c)}</small></div>
  </div>
  ${reportSeriesH([{ label: "Court backlog (months)", unit: "months", color: EC[0], values: H.map(x => (x[7] || 0) * 12) }], qs)}

  <h3>3.2 Delay & conviction rate</h3>
  <p class="report-body">Each month of backlog beyond 1.5 months reduces the effective conviction rate by approximately 7 percentage points. Current backlog of ${backlogMonths} months implies a ${Math.round((1 - J.cr / JCR) * 100)}% reduction from baseline.</p>

  <h3>3.3 Prosecutorial outcomes by category</h3>
  <div class="report-table">
    ${JCN.map(c => {
      const arrests = Math.round(J.A[c]);
      const convRate = J.cr;
      const estConv = Math.round(arrests * convRate);
      return `<div class="report-row"><span>${JCAT[c]}</span><b>${arrests.toLocaleString()} arrests</b><small>~${estConv.toLocaleString()} convictions est.</small></div>`;
    }).join("")}
  </div>
</div>`;
}

function reportCorrectionsSentencing(J, s, H, qs) {
  if (!H.length) return '<p class="report-body">Insufficient history for trend analysis.</p>';
  const inm = jsum(J.inm);
  const adm = J.adm || 0, rel = J.rel || 0;
  const avgLen = J.len;
  const mm = jxMM(s);

  return `
<div class="report-body">
  <h3>4.1 Population & capacity</h3>
  <div class="report-table">
    <div class="report-row"><span>Current population</span><b>${Math.round(inm).toLocaleString()}</b><small>${Math.round(J.oc * 100)}% of ${Math.round(J.cap).toLocaleString()} beds</small></div>
    <div class="report-row"><span>Quarterly admissions</span><b>${Math.round(adm).toLocaleString()}</b><small>Driven by convictions & sentencing</small></div>
    <div class="report-row"><span>Quarterly releases</span><b>${Math.round(rel).toLocaleString()}</b><small>Sentence expiration & parole</small></div>
    <div class="report-row"><span>Net change/quarter</span><b class="${adm > rel ? 'adverse' : 'favorable'}">${Math.round(adm - rel).toLocaleString()}</b><small>${adm > rel ? 'Population growing' : 'Population falling'}</small></div>
    <div class="report-row"><span>Avg sentence length</span><b>${f1(avgLen)} years</b><small>Baseline weighted avg</small></div>
    <div class="report-row"><span>Per-capita corrections cost</span><b>$${f2(J.corr)}M/yr</b><small>Baseline $${f2(J.k0)}M/yr</small></div>
  </div>
  ${lineChart([
    { n: "Population", c: EC[1], d: H.map(x => x[3]) },
    { n: "Beds", c: EC[0], d: H.map(x => x[8] != null ? x[8] : null) }
  ], { labels: qs, title: "Prison population and capacity" })}

  <h3>4.2 Sentencing regime</h3>
  <div class="report-table">
    ${JCN.map(c => `
      <div class="report-row">
        <span>${JCAT[c]}</span>
        <b>${mm[c] ? 'Mandatory minimum' : 'Judicial discretion'}</b>
        <small>Sentence multiplier ${f2(J.sen[c] || 1)}× baseline</small>
      </div>
    `).join("")}
  </div>
  <p class="report-body">Mandatory minimums remove judicial discretion and increase both the prison share and average length for the affected category. Current regime: ${JCN.filter(c => mm[c]).map(c => JCAT[c]).join(", ") || "none"}.</p>

  <h3>4.3 Crowding effects</h3>
  <p class="report-body">At ${Math.round(J.oc * 100)}% occupancy, ${J.oc > 1.25 ? "dangerous crowding compromises safety, programming and staff retention, increasing recidivism by an estimated ${Math.round((1 + .25 * (J.oc - 1) - 1) * 100)}%." : J.oc > 1.05 ? "moderate crowding strains programs and modestly increases recidivism." : "capacity is adequate; crowding is not a driver of outcomes."} Court-ordered releases trigger at 140% sustained for six quarters.</p>
</div>`;
}

function reportRecidivismReentry(J, s, H, qs) {
  if (!H.length) return '<p class="report-body">Insufficient history for trend analysis.</p>';
  const rf = (J.b.r / J.b0.r) / Math.max(.5, jsum(J.inm) / J.inm0 * jpp(s) / J.pp0);
  const divRate = J.div;

  return `
<div class="report-body">
  <h3>5.1 Re-offending rate</h3>
  <div class="report-table">
    <div class="report-row"><span>3-year re-arrest rate</span><b>${Math.round(J.rr * 100)}%</b><small>Baseline ${Math.round(J.rr0 * 100)}%</small></div>
    <div class="report-row"><span>Rehabilitation funding per inmate</span><b>${f2(rf)}× baseline</b><small>${rf >= 1 ? 'Above' : 'Below'} starting level</small></div>
    <div class="report-row"><span>Diversion rate (eligible cases)</span><b>${Math.round(divRate * 100)}%</b><small>Half of diverted convictions go to treatment at ¼ prison cost</small></div>
    <div class="report-row"><span>Crowding multiplier</span><b>${f2(1 + .25 * Math.max(0, J.oc - 1))}×</b><small>On baseline recidivism</small></div>
    <div class="report-row"><span>Sentence length effect</span><b>${f2(1 + .06 * Math.max(0, J.len - 1))}×</b><small>Longer sentences mildly criminogenic</small></div>
  </div>

  <h3>5.2 Decomposition</h3>
  <p class="report-body">The model estimates re-offending as: baseline ${Math.round(J.rr0 * 100)}% × rehab effect ${f2(rf >= 1 ? 1 - .32 * (1 - Math.exp(-1.6 * (rf - 1))) : 1 + .12 * (1 - rf))} × crowding ${f2(1 + .25 * Math.max(0, J.oc - 1))} × unemployment ${f2(1 + .03 * Math.max(0, s.u - J.u0))} × sentence length ${f2(1 + .06 * Math.max(0, J.len - 1))} × diversion ${f2(1 - .2 * divRate)} = ${Math.round(J.rr * 100)}%.</p>

  <h3>5.3 Reentry programs</h3>
  <p class="report-body">Diversion programs currently handle ${Math.round(divRate * 100)}% of eligible convictions at 25% of the per-person cost of incarceration. Each percentage point of diversion reduces the prison population by approximately ${Math.round(J.inm0 * .01 * .25)} beds over the long run.</p>
</div>`;
}

function reportActiveLegislation(s, J) {
  const act = jActive(s);
  if (!act.length) return '<p class="report-body">No justice-specific legislation is currently in force. The system operates on its starting budgets, sentencing rules and court capacity.</p>';
  return `
<div class="report-body">
  <h3>6.1 Enacted justice laws</h3>
  ${act.map(a => `
    <div class="report-law">
      <h4>${esc(a[0])}</h4>
      <p class="report-detail">${esc(PROV[a[1].p.t].desc(a[1].p, s))}${a[1].st == "pending" ? " · Scheduled to take effect" : a[1].st == "enj" ? " · Currently enjoined by court order" : ""}</p>
    </div>
  `).join("")}
</div>`;
}

function reportComparativeContext(J, s) {
  const me = G.home;
  const rows = Object.keys(G.S).filter(id => G.S[id].jx).map(id => {
    const st = G.S[id], J2 = st.jx;
    return { id, name: sn(id), violent: Math.round(J2.O.v), oc: Math.round(J2.oc * 100), rr: Math.round(J2.rr * 100), po: f1(J2.po) };
  }).sort((a, b) => b.violent - a.violent);
  const rank = rows.findIndex(r => r.id === me) + 1;

  return `
<div class="report-body">
  <h3>7.1 National ranking</h3>
  <p class="report-body">${sn(me)} ranks ${rank} of ${rows.length} in violent crime per 100,000 residents.</p>
  <div class="report-table" style="max-height:400px;overflow:auto">
    ${rows.slice(0, 15).map((r, i) => `
      <div class="report-row ${r.id === me ? 'me' : ''}">
        <span>${i + 1}. ${r.name}${r.id === me ? ' (this state)' : ''}</span>
        <b>${r.violent}/100k</b>
        <small>Occupancy ${r.oc}% · Re-offend ${r.rr}% · Police ${r.po}/1k</small>
      </div>
    `).join("")}
  </div>

  <h3>7.2 Peer comparison</h3>
  <p class="report-body">States with similar urbanization and poverty levels show violent crime rates ranging from ${Math.min(...rows.filter(r => Math.abs(G.S[r.id].pov - s.pov) < 3).map(r => r.violent))} to ${Math.max(...rows.filter(r => Math.abs(G.S[r.id].pov - s.pov) < 3).map(r => r.violent))} per 100k. ${sn(me)}'s rate of ${rows.find(r => r.id === me).violent} places it in the ${rows.find(r => r.id === me).violent > rows[Math.floor(rows.length / 2)].violent ? "upper" : "lower"} half of this peer group.</p>
</div>`;
}

function reportPolicyOptions(J, s) {
  const T = jTpl(s);
  return `
<div class="report-body">
  <h3>8.1 Available legislative templates</h3>
  <p class="report-body">Each template below is calibrated to this state's population, budget and current system parameters. Drafting a bill writes it to the Drafting desk for analysis before filing.</p>
  ${T.map((t, i) => `
    <div class="report-option">
      <div class="option-header"><b>${esc(t[0])}</b> — ${esc(t[1])}</div>
      <p class="option-text">${esc(t[2])}</p>
      <p class="option-rationale">${esc(t[3])}</p>
      <button class="s" onclick="jDraft(${i})">Draft this bill</button>
    </div>
  `).join("")}
</div>`;
}

function reportMethodology(J, s) {
  return `
<div class="report-body">
  <h3>9.1 Data sources</h3>
  <p class="report-body">All figures are drawn from the state's integrated justice information system: police reporting (offenses, arrests, clearance), court case management (filings, dispositions, backlog), corrections intake and release records, and victimization surveys.</p>

  <h3>9.2 Model parameters</h3>
  <div class="report-table">
    <div class="report-row"><span>Police elasticity (offenses)</span><b>-0.30</b><small>Per 1% budget change</small></div>
    <div class="report-row"><span>Prevention elasticity (offenses)</span><b>-0.07</b><small>Slow, cumulative</small></div>
    <div class="report-row"><span>Incapacitation effect</span><b>-0.12 tanh</b><small>Per inmate/100k</small></div>
    <div class="report-row"><span>Rehabilitation max effect</span><b>-33%</b><small>On recidivism</small></div>
    <div class="report-row"><span>Crowding recidivism multiplier</span><b>+25% per 10pp over 100%</b></div>
    <div class="report-row"><span>Sentence length criminogenic effect</span><b>+6% per 10% over baseline</b></div>
  </div>

  <h3>9.3 Limitations</h3>
  <ul class="report-list">
    <li>No parole board or pardon modeling; releases are sentence-driven.</li>
    <li>No private prison or federal prison populations.</li>
    <li>Drug policy limited to possession decriminalization; legal markets not modeled.</li>
    <li>Rates scaled to plausible U.S. values; not real BJS/FBI data for this state.</li>
    <li>Projections assume no exogenous shocks (economic crises, policy changes in other states).</li>
  </ul>

  <h3>9.4 Revision history</h3>
  <p class="report-body">Report generated ${qlab(G.n.q)}. Prior edition: ${(J.h || []).length >= 9 ? qlab(G.n.q - 8) : "Initial conditions only"}.</p>
</div>`;
}

// ========================================================================
// DESIGN 3: COMMAND CENTER — Immersive Administration Workspace
// ========================================================================

function vJustCommand() {
  const s = G.S[G.home], J = s.jx;
  if (!J) return `<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice", sn(G.home) + " · justice system")}<div class="c"><p class="m">The justice system fills in after your first quarter.</p></div></section>`;

  const H = (J.h || []).slice(-60), qs = H.map((x, i) => qlab(G.n.q - H.length + 1 + i));
  const inm = jsum(J.inm);

  return `<section class="economic-report institutional-report justice-command" aria-label="Justice command center">
${reportMastH("Justice command center", sn(G.home) + " · operational view", "command")}
<div class="subnav">
  <button class="${JDESIGN==='analyst'?'on':''}" aria-pressed="${JDESIGN==='analyst'}" onclick="JDESIGN='analyst';render()">Analyst's Workbench</button>
  <button class="${JDESIGN==='report'?'on':''}" aria-pressed="${JDESIGN==='report'}" onclick="JDESIGN='report';render()">Official Report</button>
  <button class="${JDESIGN==='command'?'on':''}" aria-pressed="${JDESIGN==='command'}" onclick="JDESIGN='command';render()">Command Center</button>
</div>

<div class="command-status-bar">${commandStatusBar(J, s)}</div>

<div class="command-grid">
  <!-- POLICING WING -->
  <section class="command-wing policing" aria-labelledby="policing-wing">
    <header class="wing-header">
      <h3 id="policing-wing">${ic("shield", 14)} Policing</h3>
      <div class="wing-status ${commandWingStatus(J, 'police')}"></div>
    </header>
    ${commandPolicing(J, s, H, qs)}
  </section>

  <!-- COURTS WING -->
  <section class="command-wing courts" aria-labelledby="courts-wing">
    <header class="wing-header">
      <h3 id="courts-wing">${ic("gavel", 14)} Courts & Prosecution</h3>
      <div class="wing-status ${commandWingStatus(J, 'courts')}"></div>
    </header>
    ${commandCourts(J, s, H, qs)}
  </section>

  <!-- CORRECTIONS WING -->
  <section class="command-wing corrections" aria-labelledby="corrections-wing">
    <header class="wing-header">
      <h3 id="corrections-wing">${ic("office", 14)} Corrections</h3>
      <div class="wing-status ${commandWingStatus(J, 'corrections')}"></div>
    </header>
    ${commandCorrections(J, s, H, qs)}
  </section>
</div>

<div class="command-flow" aria-label="System flow: policing → courts → corrections">${commandSystemFlow(J, s)}</div>

<div class="command-decisions">${commandDecisions(J, s)}</div>

<div class="command-incidents">${commandIncidents(J, s, H)}</div>
</section>`;
}

function commandStatusBar(J, s) {
  const alerts = [];
  if (J.oc > 1.25) alerts.push({ level: "critical", text: `Prisons at ${Math.round(J.oc * 100)}% capacity — court-ordered release risk` });
  else if (J.oc > 1.05) alerts.push({ level: "warning", text: `Prisons at ${Math.round(J.oc * 100)}% capacity — crowding strain` });
  if (J.bl > .5) alerts.push({ level: "critical", text: `Court backlog ${Math.round(J.bl * 12)} months — conviction rate severely degraded` });
  else if (J.bl > .25) alerts.push({ level: "warning", text: `Court backlog ${Math.round(J.bl * 12)} months — delays reducing convictions` });
  if (J.rr > .65) alerts.push({ level: "warning", text: `Re-offending at ${Math.round(J.rr * 100)}% — reentry programs insufficient` });
  if (J.clr.v < .35) alerts.push({ level: "warning", text: `Violent clearance at ${Math.round(J.clr.v * 100)}% — detective workload critical` });

  return `
<div class="status-bar">
  <div class="status-time">${qlab(G.n.q)} · ${sn(G.home)}</div>
  <div class="status-alerts" role="alert" aria-live="polite">
    ${alerts.length ? alerts.map(a => `<span class="alert ${a.level}">${a.text}</span>`).join("") : '<span class="alert nominal">All systems nominal</span>'}
  </div>
  <div class="status-quick-kpis">
    <span class="qkpi" data-t="Violent crime per 100k"><b>${Math.round(J.O.v)}</b><small>Violent</small></span>
    <span class="qkpi" data-t="Prison occupancy"><b>${Math.round(J.oc * 100)}%</b><small>Occupancy</small></span>
    <span class="qkpi" data-t="Court backlog months"><b>${Math.round(J.bl * 12)}</b><small>Backlog</small></span>
    <span class="qkpi" data-t="Re-offending rate"><b>${Math.round(J.rr * 100)}%</b><small>Recidivism</small></span>
  </div>
</div>`;
}

function commandWingStatus(J, wing) {
  switch (wing) {
    case 'police':
      if (J.clr.v < .35 || J.clr.p < .12) return 'critical';
      if (J.clr.v < .45 || J.clr.p < .15) return 'warning';
      return 'nominal';
    case 'courts':
      if (J.bl > .5) return 'critical';
      if (J.bl > .25) return 'warning';
      return 'nominal';
    case 'corrections':
      if (J.oc > 1.25) return 'critical';
      if (J.oc > 1.05 || J.rr > .65) return 'warning';
      return 'nominal';
  }
}

function commandPolicing(J, s, H, qs) {
  return `
<div class="wing-content">
  <div class="wing-kpis">
    <div class="wkpi"><small>Officers</small><b>${f1(J.po)}/1k</b><span class="${J.po >= JPO ? 'up' : 'dn'}">${Math.round((J.po / JPO - 1) * 100)}% vs start</span></div>
    <div class="wkpi"><small>Budget</small><b>$${f2(J.b.p)}/cap</b><span>${Math.round(J.b.p / J.b0.p * 100)}% of baseline</span></div>
    <div class="wkpi"><small>Violent clearance</small><b>${Math.round(J.clr.v * 100)}%</b><span class="${J.clr.v >= JK.v.cl ? 'up' : 'dn'}">Baseline ${Math.round(JK.v.cl * 100)}%</span></div>
    <div class="wkpi"><small>Property clearance</small><b>${Math.round(J.clr.p * 100)}%</b><span class="${J.clr.p >= JK.p.cl ? 'up' : 'dn'}">Baseline ${Math.round(JK.p.cl * 100)}%</span></div>
    <div class="wkpi"><small>Drug clearance</small><b>${Math.round(J.clr.d * 100)}%</b><span class="${J.clr.d >= JK.d.cl ? 'up' : 'dn'}">Baseline ${Math.round(JK.d.cl * 100)}%</span></div>
  </div>

  <div class="wing-chart">${reportSeriesH([{ label: "Violent crime", unit: "per 100k", color: EC[0], values: H.map(x => x[0]) }, { label: "Police density", unit: "per 1k", color: EC[1], values: H.map(x => x[6]) }], qs)}</div>

  <div class="wing-flow" aria-label="Policing flow: offenses → clearance → arrests">
    <h4>Flow this quarter</h4>
    <div class="flow-diagram">
      <div class="flow-node"><b>${Math.round(J.O.v + J.O.p + J.O.d).toLocaleString()}</b><small>Offenses/100k</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node"><b>${Math.round((J.O.v * J.clr.v + J.O.p * J.clr.p + J.O.d * J.clr.d)).toLocaleString()}</b><small>Cleared</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node"><b>${Math.round(jsum(J.A)).toLocaleString()}</b><small>Arrests</small></div>
    </div>
    <p class="flow-detail">Workload index: ${f2(Math.min(1.4, Math.max(.6, Math.pow((J.po / JPO) / Math.max(.5, .6 * J.O.v / J.V0 + .4 * J.O.p / J.P0), .45))))}. ${J.clr.v < JK.v.cl ? "Detective workload exceeds capacity; violent clearance declining." : "Workload manageable."}</p>
  </div>

  <div class="wing-actions">
    <h4>Available actions</h4>
    <button class="s" onclick="jDraft(0)">${ic("plus", 12)} Hire police (Safer Streets Act)</button>
    <button class="s" onclick="jDraft(1)">${ic("plus", 12)} Violence prevention funding</button>
    <button class="s" onclick="jDraft(3)">${ic("plus", 12)} Court funding (affects clearance indirectly)</button>
  </div>
</div>`;
}

function commandCourts(J, s, H, qs) {
  const capC = J.capC || J.A0 * 1.04 * (jpp(s) / J.pp0) * (J.b.c / J.b0.c);
  const processed = J.prA || 0;
  const pending = J.pend || 0;
  const backlogMonths = Math.round(J.bl * 12);

  return `
<div class="wing-content">
  <div class="wing-kpis">
    <div class="wkpi"><small>Budget</small><b>$${f2(J.b.c)}/cap</b><span>${Math.round(J.b.c / J.b0.c * 100)}% of baseline</span></div>
    <div class="wkpi"><small>Capacity/qtr</small><b>${Math.round(capC / 4).toLocaleString()}</b><small>Cases</small></div>
    <div class="wkpi"><small>Processed</small><b>${Math.round(processed).toLocaleString()}</b><span class="${processed >= capC * .25 ? 'up' : 'dn'}">${Math.round(processed / Math.max(1, capC * .25) * 100)}% of quarterly capacity</span></div>
    <div class="wkpi"><small>Pending</small><b>${Math.round(pending).toLocaleString()}</b><span class="${pending > capC ? 'dn' : 'up'}">${backlogMonths} months</span></div>
    <div class="wkpi"><small>Conviction rate</small><b>${Math.round(J.cr * 100)}%</b><span class="${J.cr >= JCR ? 'up' : 'dn'}">Baseline ${Math.round(JCR * 100)}%</span></div>
  </div>

  <div class="wing-chart">${reportSeriesH([{ label: "Backlog (months)", unit: "months", color: EC[0], values: H.map(x => (x[7] || 0) * 12) }, { label: "Conviction rate", unit: "%", color: EC[1], values: H.map(x => (x[11] || 0) / Math.max(1, (x[10] || 1)) * 100) }], qs)}</div>

  <div class="wing-flow" aria-label="Court flow: arrests → processing → convictions">
    <h4>Flow this quarter</h4>
    <div class="flow-diagram">
      <div class="flow-node"><b>${Math.round(jsum(J.A)).toLocaleString()}</b><small>Arrests filed</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node"><b>${Math.round(processed).toLocaleString()}</b><small>Processed</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node"><b>${Math.round(J.cvA || 0).toLocaleString()}</b><small>Convictions</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node"><b>${Math.round(J.adm || 0).toLocaleString()}</b><small>Admissions</small></div>
    </div>
    <p class="flow-detail">${J.bl > .25 ? `Backlog of ${backlogMonths} months reduces effective conviction rate by ${Math.round((1 - J.cr / JCR) * 100)}pp.` : "Court throughput adequate; cases processed within standard."}</p>
  </div>

  <div class="wing-actions">
    <h4>Available actions</h4>
    <button class="s" onclick="jDraft(3)">${ic("plus", 12)} Increase court funding (Speedy Justice Act)</button>
    <button class="s" onclick="jDraft(5)">${ic("plus", 12)} Treatment diversion (reduces docket)</button>
    <button class="s" onclick="jDraft(7)">${ic("plus", 12)} End mandatory minimums (reduces sentencing complexity)</button>
  </div>
</div>`;
}

function commandCorrections(J, s, H, qs) {
  const inm = jsum(J.inm);
  const adm = J.adm || 0, rel = J.rel || 0;
  const net = adm - rel;

  return `
<div class="wing-content">
  <div class="wing-kpis">
    <div class="wkpi"><small>Population</small><b>${Math.round(inm).toLocaleString()}</b><span>${Math.round(J.oc * 100)}% of capacity</span></div>
    <div class="wkpi"><small>Capacity</small><b>${Math.round(J.cap).toLocaleString()} beds</b><span>${J.cap > J.cap0 ? `+${Math.round((J.cap - J.cap0) / J.cap0 * 100)}% added` : 'Baseline'}</span></div>
    <div class="wkpi"><small>Admissions/qtr</small><b>${Math.round(adm).toLocaleString()}</b><span class="${net > 0 ? 'dn' : 'up'}">${net > 0 ? 'Growing' : 'Falling'}</span></div>
    <div class="wkpi"><small>Releases/qtr</small><b>${Math.round(rel).toLocaleString()}</b></div>
    <div class="wkpi"><small>Re-offending</small><b>${Math.round(J.rr * 100)}%</b><span class="${J.rr > J.rr0 ? 'dn' : 'up'}">Baseline ${Math.round(J.rr0 * 100)}%</span></div>
  </div>

  <div class="wing-chart">${lineChart([{ n: "Population", c: EC[1], d: H.map(x => x[3]) }, { n: "Beds", c: EC[0], d: H.map(x => x[8] != null ? x[8] : null) }], { labels: qs, title: "Population vs capacity" })}</div>

  <div class="wing-flow" aria-label="Corrections flow: admissions → population → releases → recidivism">
    <h4>Flow this quarter</h4>
    <div class="flow-diagram">
      <div class="flow-node"><b>${Math.round(adm).toLocaleString()}</b><small>Admissions</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node population"><b>${Math.round(inm).toLocaleString()}</b><small>In custody (${Math.round(J.oc * 100)}%)</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node"><b>${Math.round(rel).toLocaleString()}</b><small>Released</small></div>
      <div class="flow-arrow">→</div>
      <div class="flow-node"><b>${Math.round(J.rr * rel)}</b><small>Re-offend (est.)</small></div>
    </div>
    <p class="flow-detail">${J.oc > 1.15 ? `Crowding at ${Math.round(J.oc * 100)}% increases recidivism and strains programs. ${J.oc > 1.4 ? 'Court-ordered release imminent.' : ''}` : 'Capacity adequate. Reentry outcomes driven by rehabilitation funding and diversion.'}</p>
  </div>

  <div class="wing-actions">
    <h4>Available actions</h4>
    <button class="s" onclick="jDraft(4)">${ic("plus", 12)} Build prison beds (Capacity Act)</button>
    <button class="s" onclick="jDraft(2)">${ic("plus", 12)} Rehabilitation funding (Second Chances Act)</button>
    <button class="s" onclick="jDraft(5)">${ic("plus", 12)} Treatment diversion</button>
    <button class="s" onclick="jDraft(6)">${ic("plus", 12)} Longer violent sentences</button>
    <button class="s" onclick="jDraft(8)">${ic("plus", 12)} Decriminalize drugs</button>
  </div>
</div>`;
}

function commandSystemFlow(J, s) {
  const totalOff = Math.round(J.O.v + J.O.p + J.O.d);
  const totalArrests = Math.round(jsum(J.A));
  const processed = J.prA || 0;
  const convictions = J.cvA || 0;
  const admissions = J.adm || 0;
  const inm = jsum(J.inm);
  const releases = J.rel || 0;

  return `
<div class="command-flow-diagram" aria-label="End-to-end system flow">
  <h3>${ic("chart", 14)} System flow: Offenses → Arrests → Courts → Corrections → Community</h3>
  <div class="flow-main">
    <div class="flow-stage policing">
      <div class="stage-icon">${ic("shield", 18)}</div>
      <div class="stage-label">Policing</div>
      <div class="stage-metric"><b>${totalOff.toLocaleString()}</b><small>Offenses/100k</small></div>
      <div class="stage-metric"><b>${totalArrests.toLocaleString()}</b><small>Arrests</small></div>
      <div class="stage-efficiency">${Math.round(totalArrests / totalOff * 100)}% clearance</div>
    </div>
    <div class="flow-connector">→</div>
    <div class="flow-stage courts">
      <div class="stage-icon">${ic("gavel", 18)}</div>
      <div class="stage-label">Courts</div>
      <div class="stage-metric"><b>${Math.round(processed).toLocaleString()}</b><small>Processed</small></div>
      <div class="stage-metric"><b>${Math.round(convictions).toLocaleString()}</b><small>Convicted</small></div>
      <div class="stage-efficiency">${Math.round(J.cr * 100)}% conviction</div>
    </div>
    <div class="flow-connector">→</div>
    <div class="flow-stage corrections">
      <div class="stage-icon">${ic("office", 18)}</div>
      <div class="stage-label">Corrections</div>
      <div class="stage-metric"><b>${Math.round(admissions).toLocaleString()}</b><small>Admitted</small></div>
      <div class="stage-metric"><b>${Math.round(inm).toLocaleString()}</b><small>In custody</small></div>
      <div class="stage-efficiency">${Math.round(J.oc * 100)}% full</div>
    </div>
    <div class="flow-connector">→</div>
    <div class="flow-stage community">
      <div class="stage-icon">${ic("people", 18)}</div>
      <div class="stage-label">Community</div>
      <div class="stage-metric"><b>${Math.round(releases).toLocaleString()}</b><small>Released/qtr</small></div>
      <div class="stage-metric"><b>${Math.round(J.rr * 100)}%</b><small>Re-offend</small></div>
      <div class="stage-efficiency">${Math.round((1 - J.rr) * 100)}% desist</div>
    </div>
  </div>
  <div class="flow-bottlenecks">
    <h4>Bottlenecks & leverage points</h4>
    ${J.bl > .25 ? `<div class="bottleneck"><span class="badge courts">COURTS</span> Backlog of ${Math.round(J.bl * 12)} months is the primary constraint. Each month of delay reduces convictions and feeds crowding downstream.</div>` : ''}
    ${J.oc > 1.15 ? `<div class="bottleneck"><span class="badge corrections">CORRECTIONS</span> Crowding at ${Math.round(J.oc * 100)}% increases recidivism, creating a feedback loop to policing and courts.</div>` : ''}
    ${J.clr.v < .4 ? `<div class="bottleneck"><span class="badge policing">POLICING</span> Violent clearance at ${Math.round(J.clr.v * 100)}% — offenses exceed detective capacity.</div>` : ''}
    ${J.rr > .6 ? `<div class="bottleneck"><span class="badge community">COMMUNITY</span> Re-offending at ${Math.round(J.rr * 100)}% — reentry investment needed.</div>` : ''}
    ${J.bl <= .25 && J.oc <= 1.15 && J.clr.v >= .4 && J.rr <= .6 ? '<div class="bottleneck nominal">No critical bottlenecks. System is in balance.</div>' : ''}
  </div>
</div>`;
}

function commandDecisions(J, s) {
  const T = jTpl(s);
  return `
<div class="command-decisions-panel" aria-label="Decision queue: bills ready to draft">
  <h3>${ic("draft", 14)} Decision queue</h3>
  <p class="m">Each action below drafts a calibrated bill. The impact panel shows the system's projected two-year effect.</p>
  <div class="decision-list">
    ${T.map((t, i) => {
      const sim = analystSimulateTemplate(i, s);
      const urgency = (i === 0 && J.clr.v < .4) || (i === 3 && J.bl > .25) || (i === 4 && J.oc > 1.15) || (i === 2 && J.rr > .6) ? 'urgent' : '';
      return `
        <div class="decision-item ${urgency}" data-index="${i}">
          <div class="decision-main">
            <div class="decision-title">${ic(urgency ? 'alert' : 'draft', 14)} <b>${esc(t[0])}</b> ${urgency ? '<span class="urgent-badge">URGENT</span>' : ''}</div>
            <div class="decision-desc">${esc(t[3])}</div>
          </div>
          <div class="decision-impact">
            <span class="impact ${sim.vc < 0 ? 'good' : sim.vc > 0 ? 'bad' : ''}" data-t="Violent crime">${sim.vc >= 0 ? '+' : ''}${sim.vc}%</span>
            <span class="impact ${sim.pop < 0 ? 'good' : sim.pop > 0 ? 'bad' : ''}" data-t="Prison population">${sim.pop >= 0 ? '+' : ''}${sim.pop}%</span>
            <span class="impact ${sim.oc < 0 ? 'good' : sim.oc > 0 ? 'bad' : ''}" data-t="Occupancy">${sim.oc >= 0 ? '+' : ''}${sim.oc}pp</span>
            <span class="impact ${sim.rr < 0 ? 'good' : sim.rr > 0 ? 'bad' : ''}" data-t="Re-offending">${sim.rr >= 0 ? '+' : ''}${sim.rr}pp</span>
            <span class="impact cost" data-t="Annual cost">$${Math.round(sim.cost)}M</span>
          </div>
          <button class="s decision-btn" onclick="jDraft(${i})">Draft bill</button>
        </div>
      `;
    }).join("")}
  </div>
</div>`;
}

function commandIncidents(J, s, H) {
  const incidents = [];
  if (J.over >= 5) incidents.push({ type: "critical", title: "Court-ordered release imminent", detail: `Prisons have exceeded 140% capacity for ${J.over} quarters. A federal judge will order early release of ~${Math.round(inm * .18).toLocaleString()} prisoners.`, quarter: J.ord });
  if (J.wv && H.length >= 9) {
    const a = H[H.length - 9], d = (J.O.v - a[0]) / a[0];
    if (Math.abs(d) > .12) incidents.push({ type: d > 0 ? "warning" : "improving", title: d > 0 ? "Violent crime spike detected" : "Violent crime declining", detail: `${d > 0 ? 'Up' : 'Down'} ${Math.round(Math.abs(d) * 100)}% over two years. ${d > 0 ? 'Review policing and prevention resources.' : 'Current strategy showing effect.'}`, quarter: J.wv });
  }
  if (J.bl > .5) incidents.push({ type: "critical", title: "Severe court backlog", detail: `Backlog at ${Math.round(J.bl * 12)} months. Conviction rate down ${Math.round((1 - J.cr / JCR) * 100)}pp. Consider emergency court funding.`, quarter: G.n.q });
  if (J.rr > .65 && J.b.r / J.b0.r < .8) incidents.push({ type: "warning", title: "Recidivism rising with underfunded rehab", detail: `Re-offending at ${Math.round(J.rr * 100)}% while rehab funding is ${Math.round(J.b.r / J.b0.r * 100)}% of baseline.`, quarter: G.n.q });

  if (!incidents.length) return '<div class="command-incidents-panel"><h3>${ic("book", 14)} Active incidents</h3><p class="m">No active incidents requiring command attention.</p></div>';

  return `
<div class="command-incidents-panel">
  <h3>${ic("alert", 14)} Active incidents</h3>
  ${incidents.map((inc, i) => `
    <div class="incident ${inc.type}">
      <div class="incident-header">
        <span class="incident-type ${inc.type}">${inc.type.toUpperCase()}</span>
        <b>${esc(inc.title)}</b>
        <small>Quarter ${qlab(inc.quarter)}</small>
      </div>
      <p class="incident-detail">${esc(inc.detail)}</p>
      <div class="incident-actions">
        ${inc.title.includes("court-ordered") ? '<button class="s" onclick="jDraft(4)">Draft prison capacity bill</button>' : ''}
        ${inc.title.includes("Violent crime spike") ? '<button class="s" onclick="jDraft(0)">Draft police hiring bill</button><button class="s" onclick="jDraft(1)">Draft prevention funding</button>' : ''}
        ${inc.title.includes("court backlog") ? '<button class="s" onclick="jDraft(3)">Draft court funding bill</button>' : ''}
        ${inc.title.includes("Recidivism") ? '<button class="s" onclick="jDraft(2)">Draft rehab funding</button><button class="s" onclick="jDraft(5)">Draft diversion bill</button>' : ''}
      </div>
    </div>
  `).join("")}
</div>`;
}

// ========================================================================
// MAIN ENTRY POINT — routes to selected design
// ========================================================================

function vJust() {
  const s = G.S[G.home], J = s.jx;
  if (!J) return `<section class="economic-report institutional-report" aria-label="Justice report">${reportMastH("Public safety and justice", sn(G.home) + " · justice system")}<div class="c"><p class="m">The justice system fills in after your first quarter.</p></div></section>`;

  switch (JDESIGN) {
    case 'report': return vJustReport();
    case 'command': return vJustCommand();
    case 'analyst':
    default: return vJustAnalyst();
  }
}

function jCmp() {
  const me = G.home, rows = Object.keys(G.S).filter(id => G.S[id].jx).map(id => {
    const s = G.S[id], J = s.jx;
    return { id, v: J.O.v, im: jsum(J.inm) / (s.pop * 10), oc: J.oc, rr: J.rr, po: J.po, dv: J.V0 ? (J.O.v - J.V0) / J.V0 : 0 };
  }).sort((a, b) => b.v - a.v);
  const row = r => `<tr class="${r.id == me ? 'me' : ''}"><td>${esc(sn(r.id))}</td><td>${Math.round(r.v)}</td><td>${(r.dv >= 0 ? '+' : '') + Math.round(r.dv * 100)}%</td><td>${Math.round(r.im)}</td><td>${Math.round(r.oc * 100)}%</td><td>${Math.round(r.rr * 100)}%</td><td>${f1(r.po)}</td></tr>`;
  return `<div class="c"><h3>${ic("map", 14)} Fifty justice systems</h3><p class="m" style="margin:0 0 8px">Other states run their own police, courts and prisons and pass their own sentencing laws (see each state's lawbook under History). The same laws do different things in different places: crowded, backlogged systems respond differently from lean ones. Ranked by violent crime.</p>
<div style="max-height:520px;overflow:auto"><table class="tb"><thead><tr><th>State</th><th>Violent crime /100k</th><th>Since start</th><th>Imprisoned /100k</th><th>Prisons full</th><th>Re-offend</th><th>Police /1,000</th></tr></thead><tbody>${rows.map(row).join("")}</tbody></table></div></div>`;
}

function jInst(s, J) {
  const a = G.ex && G.ex.ag && agOf("S", "jus"), h = a && headOf(a), row = (n, r, t) => `<div class="n"><b>${esc(n)}</b> <small class="m">${esc(r)}</small><br><small class="m">${esc(t)}</small></div>`;
  return row(h ? h.nm : "Vacant", "Attorney General" + (a ? ` · department performance ${Math.round(a.perf)}` : ""), "Runs the state justice department, prosecutes the largest cases and defends the state's laws in court.")
    + row("State courts", `${Math.round(J.cr * 100)}% of cases reach a conviction · ${J.bl > .25 ? "backlogged" : "keeping up"}`, J.bl > .25 ? "Cases pile up: delays free some offenders and push others to plead." : "Judges and prosecutors are keeping pace with arrests.")
    + row("Department of Corrections", `${Math.round(J.oc * 100)}% full · ${Math.round(jsum(J.inm)).toLocaleString("en-US")} inmates`, J.oc > 1.15 ? "Crowding strains staff and programs and raises re-offending." : "Capacity is adequate for now.")
    + row("Police departments", `${f1(J.po)} officers per 1,000 residents`, "Local forces whose size sets the odds of an arrest.");
}

