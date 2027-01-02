// EXECUTIVE DESK (PREVIEW) — the accepted L2 direction, shipped as an opt-in.
//
// Derived from `tools/qa/art-director/prototypes/executive.js` at the independently accepted L2 revision
// (`8cb41169`). That file is unchanged and remains the design of record; this copy exists because the integration
// branch has to (a) run inside the shipped page without the prototype runner, (b) carry the four presentation
// refinements the independent critic listed, and (c) reconcile helpers that only exist in the L2 lineage.
// Nothing here draws unless the player turns on Settings → Display → Executive desk (preview) (see src/exview.js),
// and nothing here changes the simulation: every renderer only reads state and reuses the game's own action
// handlers (`inboxAct`, `openPro`, `xFire`, `revealWorkspaceSection`, `tab`).
//
// The three directions differ in information architecture, not in colour:
//   A  Situation board  — triage first: what needs a decision, then the cabinet as a working grid, a narrow rail of
//                         legal authority, money and litigation. The screen answers "what do I do next".
//   B  Briefing book    — a document: one measure, numbered sections I–V, decisions as memoranda, the cabinet as a
//                         roster, orders as directives, the budget as an annex. It answers "what is the state of the
//                         administration", in reading order.
//   C  Operations console — instruments: a band of gauges, a cabinet occupancy ring, an order queue on a legal-axis,
//                         a budget waterfall and a docket ticker. It answers "where is the machine under strain".
(function () {
  const X = {};
  const money = n => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)) + "k";
  const pct = n => Math.round(n) + "%";

  function data() {
    const l = "F";
    const A = ags(l), heads = A.map(a => headOf(a)), acting = A.filter(a => !headOf(a)).length;
    const orders = G.ex.ord.filter(o => o.l === l && o.st === "active");
    const decisions = openI().filter(i => i.k === "exec");
    const docket = G.ct.cs.filter(c => c.lv === l && c.st !== "closed");
    const bills = G.bills.filter(b => b.st === "exec" && b.lvl === l);
    const perf = A.reduce((s, a) => s + a.perf, 0) / Math.max(A.length, 1);
    const B = G.ex.bud;
    return { l, A, heads, acting, orders, decisions, docket, bills, perf, B, me: chief("F") };
  }
  const perfWord = p => (p >= 72 ? "strong" : p >= 55 ? "adequate" : p >= 42 ? "struggling" : "failing");
  const perfClass = p => (p >= 72 ? "ok" : p >= 55 ? "mid" : "bad");
  // Production panels (budget desk, order desk, program) are written for the dark report surface. Dropped into a paper
  // page or a custom container they must keep that surface, or their light text lands on cream.
  const dark = h => (h && String(h).trim() ? '<div class="prod-dark">' + h + '</div>' : '');

  // ---------- shared pieces (each direction composes them differently) ----------
  function face(m, sz) {
    return m
      ? `<button class="lnk" onclick="openPro(${m.id})" aria-label="Open profile">${portrait(m, sz)}</button>`
      : `<span class="xp-vac" style="width:${sz}px;height:${Math.round(sz * 1.2)}px" aria-hidden="true">?</span>`;
  }
  function agencyRow(a, sz) {
    const h = headOf(a), job = AGT.F[a.id];
    return { a, h, job, nm: agNm("F", a.id).replace("Department", "Dept.") };
  }
  function orderLine(o) {
    const c = G.ct.cs.find(x => x.ord === o.id && x.st !== "closed");
    return `<span class="xp-order-line"><b>${esc(o.nm)}</b><small>${esc(qlab(o.q))}${c ? " · in court" : ""}</small></span>`;
  }

  // =====================================================================================
  // A — Situation board
  // =====================================================================================
  X.A = function () {
    const d = data();
    const order = d.decisions.length ? d.decisions.map(itemH).join("") :
      `<p class="xp-empty">No decision is waiting. Department heads bring matters to you when they need one.</p>`;
    const tiles = d.A.map(a => {
      const r = agencyRow(a);
      return `<article class="xp-ag ${perfClass(a.perf)}">
        <header>${face(r.h, 40)}<div><b>${esc(r.nm)}</b><small>${r.h ? esc(r.job) + " " + esc(r.h.nm) : "Acting head only"}</small></div>
          <span class="xp-ag-score">${Math.round(a.perf)}<small>${perfWord(a.perf)}</small></span></header>
        <div class="xp-ag-bars"><i style="width:${cl(a.perf, 0, 100)}%"></i></div>
        <footer><span>Staff ${pct(a.stf)}</span><span>Morale ${pct(a.mor)}</span><span>Money ${a.bud >= 1 ? "+" : ""}${Math.round((a.bud - 1) * 100)}%</span>
          ${r.h ? `<button class="s" onclick="xFire('F','${a.id}')">Replace</button>` : ""}</footer></article>`;
    }).join("");
    const rail = `
      <section class="xp-rail-block">
        <h4>Legal authority</h4>
        ${d.orders.length ? d.orders.slice(0, 6).map(o => orderLine(o)).join("") : `<p class="xp-empty-sm">No orders in force.</p>`}
      </section>
      <section class="xp-rail-block">
        <h4>Money</h4>
        ${d.B && d.B.st !== "done"
          ? `<p class="xp-rail-big">FY${d.B.fy} desk</p><p class="xp-empty-sm">Each step moves an area by 4%. The chamber decides the rest.</p><button class="s" onclick="revealWorkspaceSection('exec-budget')">Read the budget desk</button>`
          : `<p class="xp-rail-big">FY${d.B ? d.B.fy : fyOf()}</p><p class="xp-empty-sm">Settled for this year.</p>`}
      </section>
      <section class="xp-rail-block">
        <h4>Litigation</h4>
        <p class="xp-rail-big">${d.docket.length}</p>
        <p class="xp-empty-sm">${d.docket.length ? "case" + (d.docket.length === 1 ? "" : "s") + " before the court involving this administration" : "No case touches an order or statute of this administration."}</p>
        <button class="s" onclick="tab='Courts';render()">Courts</button>
      </section>
      <section class="xp-rail-block">
        <h4>Legislature</h4>
        <p class="xp-rail-big">${d.bills.length}</p>
        <p class="xp-empty-sm">bill${d.bills.length === 1 ? "" : "s"} awaiting your signature</p>
        ${d.orders.length ? `<p class="xp-empty-sm">${d.orders.length} order${d.orders.length === 1 ? "" : "s"} in force</p>` : ""}
      </section>`;
    return `<div class="xp xp-A">
      <header class="xp-A-head">
        <div><small>THE WHITE HOUSE · ${esc(qlab(G.n.q))}</small><h2>${esc(d.me ? d.me.nm : "This administration")}</h2>
          <p>${d.acting} department${d.acting === 1 ? "" : "s"} without confirmed leadership · ${nn(d.orders.length,"order")} in force · government performance ${Math.round(d.perf)}</p></div>
        <div class="xp-A-slots"><b>${G.cap}<span>/${slotMax()}</span></b><small>slots this quarter</small></div>
      </header>
      <div class="xp-A-grid">
        <main>
          <section class="xp-A-block xp-A-decisions" id="exec-decisions">
            <h3><span class="xp-num">01</span> What needs your decision <small>${d.decisions.length}</small></h3>
            ${order}
          </section>
          <section class="xp-A-block" id="exec-cabinet">
            <h3><span class="xp-num">02</span> The cabinet <small>${d.A.length - d.acting} of ${d.A.length} confirmed</small></h3>
            <div class="xp-A-agencies">${tiles}</div>
          </section>
          <section class="xp-A-block" id="exec-program">
            <h3><span class="xp-num">03</span> Your legislative program</h3>
            ${dark(progH("F"))}
          </section>
          <section class="xp-A-block" id="exec-budget">
            <h3><span class="xp-num">04</span> The budget desk</h3>
            ${dark(budH()) || `<p class="xp-empty">No budget is open this quarter.</p>`}
          </section>
          <section class="xp-A-block" id="exec-orders">
            <h3><span class="xp-num">05</span> Executive orders</h3>
            ${dark(ordCatH("F") + ordsH())}
          </section>
        </main>
        <aside class="xp-A-rail">${rail}</aside>
      </div>
    </div>`;
  };

  // =====================================================================================
  // B — Briefing book
  // =====================================================================================
  X.B = function () {
    const d = data();
    const sec = (n, title, sub, body) => `<section class="xp-B-sec"><h3><span>${n}</span>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ""}</h3>${body}</section>`;
    const memoranda = d.decisions.length
      ? d.decisions.map((it, i) => `<article class="xp-B-memo"><h4>Memorandum ${String(i + 1).padStart(2, "0")} — ${esc(it.t)}</h4>
          <p class="xp-B-due">Decision ${it.due - G.n.q <= 0 ? "due this quarter" : "due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s")}</p>
          <p>${esc(it.body)}</p>${it.why ? `<p class="xp-B-why">${esc(it.why)}</p>` : ""}${whyPastH(it)}
          <div class="xp-B-actions">${it.opts.map((o, k) => `<button class="${k ? "s" : ""}" onclick="inboxAct(${it.id},'${o.id}')">${esc(optL(it,o))}</button>`).join(" ")}</div></article>`).join("")
      : `<p class="xp-empty">Nothing requires your decision. The departments are running.</p>`;
    const roster = d.A.map(a => {
      const r = agencyRow(a);
      return `<tr><td class="xp-B-face">${face(r.h, 30)}</td><td><b>${esc(r.nm)}</b><br><small>${r.h ? esc(r.job) + " " + esc(r.h.nm) : "Acting head only"}</small></td>
        <td class="n">${Math.round(a.perf)}</td><td class="n">${pct(a.stf)}</td><td class="n">${pct(a.mor)}</td>
        <td class="n">${a.bud >= 1 ? "+" : ""}${Math.round((a.bud - 1) * 100)}%</td></tr>`;
    }).join("");
    const directives = d.orders.length
      ? `<ol class="xp-B-orders">${d.orders.map(o => `<li><b>${esc(o.nm)}</b><small>signed ${esc(qlab(o.q))}${o.end ? " · ends " + esc(qlab(o.end)) : ""}${G.ct.cs.some(x => x.ord === o.id && x.st !== "closed") ? " · before the court" : ""}</small></li>`).join("")}</ol>`
      : `<p class="xp-empty">No order of this administration is in force.</p>`;
    const budget = d.B
      ? `<table class="xp-B-annex"><thead><tr><th>Area</th><th>Requested</th></tr></thead><tbody>${BAREA.map(k => `<tr><td>${esc(CATS[k])}</td><td class="n">${d.B.req[k] > 0 ? "+" : ""}${d.B.req[k] * 4}%</td></tr>`).join("")}</tbody></table>
         <p class="xp-B-note">${d.B.st === "done" ? "The FY" + d.B.fy + " budget is settled." : "The FY" + d.B.fy + " desk is open: " + (d.B.tally || bTally()).ok ? "the chamber would pass the current numbers." : "the chamber would reject the current numbers."}</p>`
      : `<p class="xp-empty">No budget is open this quarter.</p>`;
    return `<div class="xp xp-B">
      <header class="xp-B-cover">
        <small>THE PRESIDENT'S DAILY BRIEF · ${esc(dt())}</small>
        <h2>State of the administration</h2>
        <p>${esc(d.me ? d.me.nm : "The President")} · ${esc(qlab(G.n.q))}</p>
        <dl><div><dt>Decisions</dt><dd>${d.decisions.length}</dd></div><div><dt>Confirmed</dt><dd>${d.A.length - d.acting}/${d.A.length}</dd></div>
          <div><dt>Orders</dt><dd>${d.orders.length}</dd></div><div><dt>Cases</dt><dd>${d.docket.length}</dd></div><div><dt>Signatures</dt><dd>${d.bills.length}</dd></div></dl>
      </header>
      ${sec("I", "Decisions on your desk", d.decisions.length + " awaiting", memoranda)}
      ${sec("II", "The cabinet", d.A.length + " departments", `<table class="xp-B-roster"><thead><tr><th></th><th>Department and head</th><th>Perf.</th><th>Staff</th><th>Morale</th><th>Money</th></tr></thead><tbody>${roster}</tbody></table>`)}
      ${sec("III", "Directives", d.orders.length + " in force", directives + dark(ordCatH("F")))}
      ${sec("IV", "Budget annex", d.B ? "FY" + d.B.fy : "none open", budget + dark(budH()))}
      ${sec("V", "Litigation", d.docket.length + " open", d.docket.length
        ? `<ul class="xp-B-cases">${d.docket.map(c => `<li><b>${esc(c.nm)}</b><small>${esc(CLAIM[c.claim][0])} · filed ${esc(qlab(c.q))}</small></li>`).join("")}</ul>`
        : `<p class="xp-empty">No case is pending against an order or statute of this administration.</p>`)}
      <footer class="xp-B-foot"><button onclick="revealWorkspaceSection('exec-program')">Program</button><button class="s" onclick="tab='Courts';render()">Courts</button></footer>
    </div>`;
  };

  // =====================================================================================
  // C — Operations console
  // =====================================================================================
  X.C = function () {
    const d = data();
    const gauge = (label, v, note, cls) => `<div class="xp-C-gauge ${cls || ""}"><small>${esc(label)}</small><b>${v}</b><span>${esc(note)}</span></div>`;
    const ring = d.A.map(a => {
      const r = Math.round(a.perf), c = 2 * Math.PI * 26, on = (cl(a.perf, 0, 100) / 100) * c;
      const h = headOf(a);
      return `<figure class="xp-C-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="bg"/>
        <circle cx="32" cy="32" r="26" class="fg ${perfClass(a.perf)}" stroke-dasharray="${on.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>
        <figcaption><b>${AGD.find(x => x[0] === a.id)[1]}</b><small>${h ? esc(h.nm) : "acting"}</small><span>${r}</span></figcaption></figure>`;
    }).join("");
    const queue = d.orders.length ? d.orders.slice(0, 8).map(o => {
      const c = G.ct.cs.find(x => x.ord === o.id && x.st !== "closed");
      return `<li><b>${esc(o.nm)}</b><span class="pill ${c ? "bad" : "good"}">${c ? "in court" : "in force"}</span><small>${esc(qlab(o.q))}</small></li>`;
    }).join("") : `<li class="xp-C-none">No active order.</li>`;
    const water = BAREA.map(k => {
      const v = d.B ? d.B.req[k] * 4 : 0, w = Math.min(100, Math.abs(v) * 6);
      return `<div class="xp-C-wf"><span>${esc(CATS[k])}</span><i class="${v < 0 ? "down" : "up"}" style="width:${w}%"></i><b>${v > 0 ? "+" : ""}${v}%</b></div>`;
    }).join("");
    return `<div class="xp xp-C">
      <header class="xp-C-head"><small>OVAL OFFICE · OPERATIONS</small><h2>${esc(d.me ? d.me.nm : "The administration")}</h2><span class="xp-C-clock">${esc(qlab(G.n.q))}</span></header>
      <section class="xp-C-gauges">
        ${gauge("Decisions", d.decisions.length, "waiting", d.decisions.length ? "warn" : "")}
        ${gauge("Confirmed heads", (d.A.length - d.acting) + "/" + d.A.length, "cabinet", d.acting ? "warn" : "")}
        ${gauge("Performance", Math.round(d.perf), perfWord(d.perf), perfClass(d.perf))}
        ${gauge("Orders", d.orders.length, "in force")}
        ${gauge("Cases", d.docket.length, "before the court", d.docket.length ? "warn" : "")}
        ${gauge("Signatures", d.bills.length, "awaiting")}
      </section>
      <div class="xp-C-main">
        <section class="xp-C-panel xp-C-queue">
          <h3>Queue <small>${d.decisions.length}</small></h3>
          <div class="xp-C-scroll">${d.decisions.length ? d.decisions.map(itemH).join("") : `<p class="xp-empty">Queue empty.</p>`}</div>
        </section>
        <section class="xp-C-panel xp-C-cab">
          <h3>Cabinet occupancy <small>${Math.round(d.perf)}</small></h3>
          <div class="xp-C-rings">${ring}</div>
        </section>
        <section class="xp-C-panel xp-C-orders">
          <h3>Directives <small>${d.orders.length}</small></h3>
          <ul class="xp-C-queue">${queue}</ul>
          ${dark(ordCatH("F"))}
        </section>
        <section class="xp-C-panel xp-C-budget">
          <h3>Budget waterfall <small>${d.B ? "FY" + d.B.fy : "none"}</small></h3>
          <div class="xp-C-water">${water}</div>
          ${dark(budH())}
        </section>
      </div>
    </div>`;
  };

  // =====================================================================================
  // Shared pieces for the second set of directions (D–I). Each composes the same real data
  // in a different institution: a newspaper, a cabinet table, a building, a ledger, a
  // calendar and the desk itself. None of them invents a number or a control.
  // =====================================================================================
  const budgetOpen = d => !!(d.B && d.B.st !== "done");
  const budgetStrip = d => {
    if (!d.B) return `<p class="xq-note">No budget is open this quarter.</p>`;
    return `<div class="xq-budget">${BAREA.map(k => `<div class="xq-budget-row">
      <span>${esc(CATS[k])}</span>
      <b>${d.B.req[k] > 0 ? "+" : ""}${d.B.req[k] * 4}%</b>
      ${budgetOpen(d) ? `<span class="xq-budget-set"><button class="s" onclick="bSet('${k}',-1)" aria-label="Cut ${esc(CATS[k])} by four percent">−</button><button class="s" onclick="bSet('${k}',1)" aria-label="Raise ${esc(CATS[k])} by four percent">+</button></span>` : ""}
    </div>`).join("")}</div>
    <p class="xq-note">${budgetOpen(d) ? "Each step moves the area by 4%. " + (bTally().ok ? "The chamber would pass these numbers." : "The chamber would reject these numbers.") : "FY" + d.B.fy + " is settled."}</p>`;
  };
  const decisionList = (d, cls) => d.decisions.length
    ? d.decisions.map(it => `<article class="${cls}"><header><h4>${esc(it.t)}</h4><small>${it.due - G.n.q <= 0 ? "due this quarter" : "due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s")}</small></header>
        <p>${esc(it.body)}</p>${it.why ? `<p class="xq-why">${esc(it.why)}</p>` : ""}${whyPastH(it)}
        <div class="xq-acts">${it.opts.map((o, k) => `<button class="${k ? "s" : ""}" onclick="inboxAct(${it.id},'${o.id}')">${esc(optL(it,o))}</button>`).join(" ")}</div></article>`).join("")
    : `<p class="xq-note">Nothing is waiting for a decision.</p>`;

  // =====================================================================================
  // D — Front page
  // The administration as a newspaper: one lead story (the decision that matters most),
  // then the standing record in columns. Reading order is editorial, not administrative.
  // =====================================================================================
  X.D = function () {
    const d = data(), lead = d.decisions[0], rest = d.decisions.slice(1);
    const story = lead
      ? `<article class="xp-D-lead"><p class="xp-D-kicker">From the president’s desk</p><h3>${esc(lead.t)}</h3>
          <p class="xp-D-deck">${esc(lead.body)}</p>${lead.why ? `<p class="xp-D-why">${esc(lead.why)}</p>` : ""}
          <p class="xp-D-deadline">${lead.due - G.n.q <= 0 ? "The decision falls this quarter" : "The decision falls in " + (lead.due - G.n.q) + " quarter" + (lead.due - G.n.q === 1 ? "" : "s")}</p>
          <div class="xp-D-choices">${lead.opts.map((o, k) => `<button class="${k ? "s" : ""}" onclick="inboxAct(${lead.id},'${o.id}')">${esc(optL(it,o))}</button>`).join(" ")}</div></article>`
      : `<article class="xp-D-lead"><p class="xp-D-kicker">From the president’s desk</p><h3>A quiet desk, a government still moving</h3>
          <p class="xp-D-deck">No department has brought the president a matter that needs a decision this quarter. What is in force below is doing the work.</p></article>`;
    const also = rest.length ? `<section class="xp-D-also"><h4>Also on the desk</h4>${rest.map(it => `<div><b>${esc(it.t)}</b><small>${it.due - G.n.q <= 0 ? "due now" : "due in " + (it.due - G.n.q) + "q"}</small></div>`).join("")}</section>` : "";
    const cab = d.A.map(a => { const r = agencyRow(a); return `<tr><td>${r.h ? portrait(r.h, 26) : "—"}</td><td><b>${esc(r.nm)}</b><small>${r.h ? esc(r.h.nm) : "acting"}</small></td><td class="n">${Math.round(a.perf)}</td></tr>`; }).join("");
    const orders = d.orders.length ? d.orders.slice(0, 5).map(o => `<li><b>${esc(o.nm)}</b><small>signed ${esc(qlab(o.q))}${G.ct.cs.some(x => x.ord === o.id && x.st !== "closed") ? " · contested" : ""}</small></li>`).join("") : `<li class="xq-note">No order in force.</li>`;
    const cases = d.docket.length ? d.docket.slice(0, 4).map(c => `<li><b>${esc(c.nm)}</b><small>${esc(CLAIM[c.claim][0])} · ${esc(qlab(c.q))}</small></li>`).join("") : `<li class="xq-note">No case against this administration.</li>`;
    return `<div class="xp xp-D">
      <header class="xp-D-mast">
        <div class="xp-D-top"><span>Vol. ${G.n.y || "—"} · No. ${G.n.q + 1}</span><span>Washington · Federal edition</span><span>${esc(dt())}</span></div>
        <h2 class="xp-D-name">Federalis</h2>
        <div class="xp-D-sub"><span>${esc(qlab(G.n.q))}</span><span>${esc(d.me ? d.me.nm : "The administration")} holds the office</span><span>${d.A.length - d.acting} of ${nn(d.A.length,"department")} confirmed</span></div>
      </header>
      <div class="xp-D-body">
        <div class="xp-D-main">${story}${also}
          <section class="xp-D-facts"><h4>The quarter in numbers</h4>
            <div><small>Government performance</small><b>${Math.round(d.perf)}</b><span>${perfWord(d.perf)}</span></div>
            <div><small>Budget position</small><b>${d.B ? (bTally().ok ? "passes" : "short") : "settled"}</b><span>${d.B ? "FY" + d.B.fy + " request" : "no request open"}</span></div>
            <div><small>Schedule</small><b>${G.cap}<span>/${slotMax()}</span></b><span>slots this quarter</span></div>
            <div><small>Departments confirmed</small><b>${d.A.length - d.acting}<span>/${d.A.length}</span></b><span>${d.acting ? d.acting + " acting" : "all confirmed"}</span></div>
          </section>
        </div>
        <div class="xp-D-side">
          <section class="xp-D-box"><h4>The cabinet, standing by</h4><table class="xp-D-cab"><tbody>${cab}</tbody></table></section>
          <section class="xp-D-box"><h4>Orders signed</h4><ul class="xp-D-list">${orders}</ul></section>
          <section class="xp-D-box"><h4>Before the court</h4><ul class="xp-D-list">${cases}</ul></section>
        </div>
      </div>
      <div class="xp-D-bottom">
        <section class="xp-D-box"><h4>The money desk <small>${d.B ? "FY" + d.B.fy : "closed"}</small></h4>${budgetStrip(d)}</section>
        <section class="xp-D-box"><h4>Awaiting signature <small>${d.bills.length}</small></h4>${d.bills.length ? `<ul class="xp-D-list">${d.bills.slice(0, 4).map(b => `<li><b>${esc(b.nm)}</b><small>${esc(b.ch || "")}</small></li>`).join("")}</ul>` : `<p class="xq-note">Nothing on the president’s desk from the chamber.</p>`}</section>
      </div>
    </div>`;
  };

  // =====================================================================================
  // E — Cabinet table
  // A room, not a list: the departments sit around one table, the selected department opens
  // in the middle, and the papers waiting for the president lie at the side.
  // =====================================================================================
  X.E = function () {
    const d = data(), n = Math.max(d.A.length, 1);
    const selId = (window.XPSEL && window.XPSEL.E) || (d.A[0] && d.A[0].id);
    const sel = d.A.find(a => a.id === selId) || d.A[0];
    const seats = d.A.map((a, i) => {
      const ang = (-90 + (360 / n) * i) * Math.PI / 180, x = 50 + 43 * Math.cos(ang), y = 50 + 41 * Math.sin(ang);
      const h = headOf(a), on = sel && a.id === sel.id;
      return `<button class="xp-E-seat${on ? " on" : ""}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%" onclick="EXPROTO.select('E','${a.id}')" aria-pressed="${on}" aria-label="${esc(AGD.find(x => x[0] === a.id)[1])} — performance ${Math.round(a.perf)}">
        <span class="xp-E-face">${h ? portrait(h, 44) : `<span class="xp-vac" aria-hidden="true">?</span>`}</span>
        <b>${esc(AGD.find(x => x[0] === a.id)[1])}</b><small>${Math.round(a.perf)}</small></button>`;
    }).join("");
    const h = sel && headOf(sel), job = sel ? AGT.F[sel.id] : "";
    const middle = sel ? `<div class="xp-E-card ${perfClass(sel.perf)}">
        <div class="xp-E-card-h">${h ? `<button class="lnk" onclick="openPro(${h.id})" aria-label="Open the secretary’s profile">${portrait(h, 76)}</button>` : `<span class="xp-vac big" aria-hidden="true">?</span>`}
          <div><small>${esc(agNm("F", sel.id))}</small><h3>${h ? esc(h.nm) : "No confirmed secretary"}</h3><p>${h ? esc(job) : "The department is run by an acting head."}</p></div></div>
        <div class="xp-E-stats">
          <div><small>Performance</small><b>${Math.round(sel.perf)}</b><i><u style="width:${cl(sel.perf, 0, 100)}%"></u></i></div>
          <div><small>Staffing</small><b>${pct(sel.stf)}</b></div><div><small>Morale</small><b>${pct(sel.mor)}</b></div><div><small>Money</small><b>${sel.bud >= 1 ? "+" : ""}${Math.round((sel.bud - 1) * 100)}%</b></div>
        </div>
        <div class="xp-E-card-f">${BAREA.includes(sel.id) && budgetOpen(d) ? `<span class="xp-E-ask">Ask for ${d.B.req[sel.id] > 0 ? "+" : ""}${d.B.req[sel.id] * 4}%</span><button class="s" onclick="bSet('${sel.id}',-1)">− 4%</button><button class="s" onclick="bSet('${sel.id}',1)">+ 4%</button>` : ""}
          ${h ? `<button class="s" onclick="xFire('F','${sel.id}')">Replace the secretary</button>` : `<button class="s" onclick="revealWorkspaceSection('exec-cabinet')">Fill the vacancy</button>`}</div></div>`
      : `<p class="xq-note">No department is staffed yet.</p>`;
    return `<div class="xp xp-E">
      <header class="xp-E-head"><small>THE CABINET ROOM</small><h2>${esc(d.me ? d.me.nm : "The administration")}</h2><span>${esc(qlab(G.n.q))} · ${d.acting} acting ${d.acting === 1 ? "head" : "heads"}</span></header>
      <div class="xp-E-wrap">
        <div class="xp-E-table"><div class="xp-E-felt"></div>${seats}<div class="xp-E-middle">${middle}</div></div>
        <aside class="xp-E-side">
          <section class="xp-E-side-box"><h4>Papers on the table <small>${d.decisions.length}</small></h4>${decisionList(d, "xq-paper")}</section>
          <section class="xp-E-side-box"><h4>In force <small>${d.orders.length}</small></h4>${d.orders.length ? d.orders.slice(0, 5).map(orderLine).join("") : `<p class="xq-note">No order in force.</p>`}${dark(ordCatH("F"))}</section>
          <section class="xp-E-side-box"><h4>The budget <small>${d.B ? "FY" + d.B.fy : "closed"}</small></h4>${budgetStrip(d)}</section>
        </aside>
      </div>
    </div>`;
  };

  // =====================================================================================
  // F — The building
  // A floor plan: rooms instead of sections, each room holding the work that belongs to it,
  // under the painted view from the office window.
  // =====================================================================================
  X.F = function () {
    const d = data();
    const room = (id, kicker, name, body, sub) => `<section class="xp-F-room" id="xp-F-${id}"><div class="xp-F-plan" aria-hidden="true"><svg viewBox="0 0 48 34"><path d="M2 2h44v30H2z"/><path d="M2 20h18V2M26 2v12h20M26 22h20v10"/></svg><span>${esc(kicker)}</span></div>
      <div class="xp-F-roombody"><h3>${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ""}</h3>${body}</div></section>`;
    const cab = d.A.map(a => { const r = agencyRow(a); return `<div class="xp-F-ag ${perfClass(a.perf)}"><span class="xp-F-agface">${r.h ? portrait(r.h, 34) : `<span class="xp-vac" aria-hidden="true">?</span>`}</span><div><b>${esc(r.nm)}</b><small>${r.h ? esc(r.h.nm) : "acting"}</small></div><span class="xp-F-agperf">${Math.round(a.perf)}</span>${r.h ? `<button class="s" onclick="xFire('F','${a.id}')">Replace</button>` : ""}</div>`; }).join("");
    return `<div class="xp xp-F">
      <header class="xp-F-hero">${scenePaintH("president-office")}
        <div class="xp-F-hero-t"><small>THE WHITE HOUSE · ${esc(qlab(G.n.q))}</small><h2>${esc(d.me ? d.me.nm : "The administration")}</h2><p>${d.decisions.length} decision${d.decisions.length === 1 ? "" : "s"} waiting · ${d.orders.length} order${d.orders.length === 1 ? "" : "s"} in force · ${d.docket.length} case${d.docket.length === 1 ? "" : "s"} before the court</p></div>
      </header>
      <div class="xp-F-wrap">
        <nav class="xp-F-nav" aria-label="Rooms"><h4>Floor plan</h4>
          <a href="#xp-F-oval"><b>The Oval Office</b><small>${d.decisions.length} waiting</small></a>
          <a href="#xp-F-cabinet"><b>The Cabinet Room</b><small>${d.A.length - d.acting} of ${d.A.length}</small></a>
          <a href="#xp-F-budget"><b>The Budget Office</b><small>${d.B ? "FY" + d.B.fy : "closed"}</small></a>
          <a href="#xp-F-counsel"><b>The Counsel’s Office</b><small>${nn(d.orders.length + d.docket.length,"matter")}</small></a>
          <a href="#xp-F-roosevelt"><b>The Roosevelt Room</b><small>${d.bills.length} signature${d.bills.length === 1 ? "" : "s"}</small></a>
        </nav>
        <div class="xp-F-rooms">
          ${room("oval", "Oval Office", "What the president decides", decisionList(d, "xq-paper"), d.decisions.length + " waiting")}
          ${room("cabinet", "Cabinet Room", "Who runs the departments", cab, d.A.length + " departments")}
          ${room("budget", "Budget Office", "What the government asks for", budgetStrip(d), d.B ? "FY" + d.B.fy : "closed")}
          ${room("counsel", "Counsel’s Office", "Orders signed and cases pending", (d.orders.length ? `<ul class="xp-F-orders">${d.orders.slice(0, 6).map(o => `<li><b>${esc(o.nm)}</b><small>${esc(qlab(o.q))}${G.ct.cs.some(x => x.ord === o.id && x.st !== "closed") ? " · in court" : ""}</small></li>`).join("")}</ul>` : `<p class="xq-note">No order in force.</p>`) + (d.docket.length ? `<ul class="xp-F-orders">${d.docket.map(c => `<li><b>${esc(c.nm)}</b><small>${esc(CLAIM[c.claim][0])} · filed ${esc(qlab(c.q))}</small></li>`).join("")}</ul>` : ""), d.orders.length + d.docket.length + " matters")}
          ${room("roosevelt", "Roosevelt Room", "Your legislative program", `${dark(progH("F"))}${d.bills.length ? `<p class="xq-note">${d.bills.length} bill${d.bills.length === 1 ? "" : "s"} from the chamber await a signature.</p>` : ""}`, d.bills.length + " signatures")}
        </div>
      </div>
    </div>`;
  };

  // =====================================================================================
  // G — The ledger
  // A two-page spread in the institutional book: the record on the left, the administration
  // on the right, with running heads, ruled paper and stamps. Reading is page by page.
  // =====================================================================================
  X.G = function () {
    const d = data();
    const stamp = t => `<span class="xp-G-stamp">${esc(t)}</span>`;
    const ledger = (rows) => `<table class="xp-G-ledger"><tbody>${rows}</tbody></table>`;
    const orderRows = d.orders.length ? d.orders.map(o => { const c = G.ct.cs.find(x => x.ord === o.id && x.st !== "closed"); return `<tr><td class="xp-G-d">${esc(qlab(o.q))}</td><td><b>${esc(o.nm)}</b><small>${esc(qlab(o.q))}${o.end ? " – " + esc(qlab(o.end)) : ""}</small></td><td class="r">${stamp(c ? "Before the court" : "In force")}</td></tr>`; }).join("") : `<tr><td colspan="3" class="xq-note">No order in force.</td></tr>`;
    const caseRows = d.docket.length ? d.docket.map(c => `<tr><td class="xp-G-d">${esc(qlab(c.q))}</td><td><b>${esc(c.nm)}</b><small>${esc(CLAIM[c.claim][0])}</small></td><td class="r">${stamp("Pending")}</td></tr>`).join("") : `<tr><td colspan="3" class="xq-note">No case pending.</td></tr>`;
    const sigRows = d.bills.length ? d.bills.map(b => `<tr><td class="xp-G-d">${esc(b.ch || "—")}</td><td><b>${esc(b.nm)}</b></td><td class="r">${stamp("For signature")}</td></tr>`).join("") : `<tr><td colspan="3" class="xq-note">Nothing from the chamber.</td></tr>`;
    const cabRows = d.A.map(a => { const r = agencyRow(a); return `<tr><td class="xp-G-face">${r.h ? portrait(r.h, 30) : `<span class="xp-vac" aria-hidden="true">?</span>`}</td><td><b>${esc(r.nm)}</b><small>${r.h ? esc(r.h.nm) : "acting head"}</small></td><td class="n">${Math.round(a.perf)}</td><td class="n">${pct(a.stf)}</td><td class="n">${pct(a.mor)}</td></tr>`; }).join("");
    return `<div class="xp xp-G">
      <div class="xp-G-spread">
        <section class="xp-G-page xp-G-left">
          <header class="xp-G-run"><span>The Record</span><span>${esc(qlab(G.n.q))}</span></header>
          <h3 class="xp-G-h">What this administration has signed</h3>
          ${ledger(orderRows)}
          <h3 class="xp-G-h">Before the court</h3>
          ${ledger(caseRows)}
          <h3 class="xp-G-h">From the chamber</h3>
          ${ledger(sigRows)}
          <h3 class="xp-G-h">Standing facts</h3>
          <table class="xp-G-ledger"><tbody>
            <tr><td class="xp-G-d">Q${G.n.q % 4 + 1}</td><td><b>Schedule</b><small>${G.cap} of ${nn(slotMax(),"slot")} left this quarter</small></td><td class="r"><b>${G.cap}/${slotMax()}</b></td></tr>
            <tr><td class="xp-G-d">ADM</td><td><b>Government performance</b><small>${perfWord(d.perf)}</small></td><td class="r"><b>${Math.round(d.perf)}</b></td></tr>
            <tr><td class="xp-G-d">CAB</td><td><b>Departments confirmed</b><small>${d.acting ? d.acting + " run by acting heads" : "every head confirmed"}</small></td><td class="r"><b>${d.A.length - d.acting}/${d.A.length}</b></td></tr>
            <tr><td class="xp-G-d">FY</td><td><b>Appropriations</b><small>${d.B ? (bTally().ok ? "the chamber would pass these numbers" : "the chamber would reject these numbers") : "settled for the year"}</small></td><td class="r"><b>${d.B ? "open" : "done"}</b></td></tr>
          </tbody></table>
          <p class="xp-G-note">The record is kept by the clerk of the administration. An order entered here is law until a court says otherwise.</p>
          <footer class="xp-G-foot"><span>1</span></footer>
        </section>
        <div class="xp-G-gutter" aria-hidden="true"></div>
        <section class="xp-G-page xp-G-right">
          <header class="xp-G-run"><span>The Administration</span><span>${esc(dt())}</span></header>
          <h3 class="xp-G-h">Decisions entered</h3>
          ${decisionList(d, "xq-memo")}
          <h3 class="xp-G-h">Cabinet ledger</h3>
          ${ledger(cabRows)}
          <h3 class="xp-G-h">Appropriations, FY${d.B ? d.B.fy : "—"}</h3>
          ${budgetStrip(d)}
          <footer class="xp-G-foot"><span>2</span></footer>
        </section>
      </div>
    </div>`;
  };

  // =====================================================================================
  // H — The calendar
  // The term as time: a quarter axis with decisions due, orders running and cases filed,
  // and the standing detail underneath. Answers "when does this administration act".
  // =====================================================================================
  X.H = function () {
    const d = data(), now = G.n.q, from = now - 3, to = now + 5, span = to - from;
    const at = q => cl(((q - from) / span) * 100, 0, 100);
    const ticks = [];
    const at2 = q => cl(at(q), 4, 96);
    for (let q = from; q <= to; q++) ticks.push(`<div class="xp-H-tick${q === now ? " now" : ""}" style="left:${at(q)}%"><span>Q${q % 4 + 1}</span><small>${2027 + Math.floor(q / 4)}</small></div>`);
    const pins = d.decisions.map((it, i) => `<button class="xp-H-pin dec" style="left:${at2(it.due)}%;top:${(i % 3) * 62}px" onclick="inboxAct(${it.id},'${it.opts[0].id}')" aria-label="${esc(it.t)} — ${esc(it.opts[0].l)}"><b>${esc(it.t.slice(0, 26))}${it.t.length > 26 ? "…" : ""}</b><small>${esc(it.opts[0].l)}</small></button>`).join("");
    const bars = d.orders.map((o, i) => { const a = at2(o.q), b = at2(o.end || to); return `<div class="xp-H-bar" style="left:${a}%;width:${Math.max(b - a, 2)}%;top:${14 + (i % 5) * 26}px" title="${esc(o.nm)}"><b>${esc(o.nm)}</b></div>`; }).join("");
    const dots = d.docket.map(c => `<div class="xp-H-dot" style="left:${at2(c.q)}%" title="${esc(c.nm)}"><i></i></div>`).join("");
    return `<div class="xp xp-H">
      <header class="xp-H-head"><div><small>THE PRESIDENT’S CALENDAR</small><h2>${esc(d.me ? d.me.nm : "The administration")}</h2></div><div class="xp-H-stats"><span><b>${d.decisions.length}</b> to decide</span><span><b>${d.orders.length}</b> in force</span><span><b>${d.docket.length}</b> in court</span><span><b>${G.cap}</b>/${nn(slotMax(),"slot")}</span></div></header>
      <div class="xp-H-band">
        <div class="xp-H-axis">${ticks.join("")}<div class="xp-H-now" style="left:${at2(now)}%" aria-hidden="true"></div></div>
        <div class="xp-H-lane xp-H-decisions"><h4>Decisions</h4><div class="xp-H-track pins">${pins}</div></div>
        <div class="xp-H-lane"><h4>Orders in force</h4><div class="xp-H-track tall">${bars || `<span class="xq-note">No order in force.</span>`}</div></div>
        <div class="xp-H-lane"><h4>Cases</h4><div class="xp-H-track short">${dots || `<span class="xq-note">No case pending.</span>`}</div></div>
        <div class="xp-H-legend"><span class="k dec">decision due</span><span class="k ord">order in force</span><span class="k cas">case filed</span></div>
      </div>
      <div class="xp-H-cols">
        <section><h3>On the desk</h3>${decisionList(d, "xq-paper")}</section>
        <section><h3>The cabinet</h3><div class="xp-H-cab">${d.A.map(a => { const r = agencyRow(a); return `<div><span>${r.h ? portrait(r.h, 30) : `<span class="xp-vac" aria-hidden="true">?</span>`}</span><b>${esc(r.nm)}</b><em class="${perfClass(a.perf)}">${Math.round(a.perf)}</em></div>`; }).join("")}</div>${dark(progH("F"))}</section>
        <section><h3>The money</h3>${budgetStrip(d)}${dark(ordCatH("F"))}</section>
      </div>
    </div>`;
  };

  // =====================================================================================
  // I — The desk
  // The screen is the office: the painted room, and on the desk four objects that open the
  // administration. The institution is entered through its things, not through a menu.
  // =====================================================================================
  X.I = function () {
    const d = data(), open = (window.XPSEL && window.XPSEL.I) || "phone";
    const obj = (id, name, count) => `<button class="xp-I-obj ${id}${open === id ? " on" : ""}" onclick="EXPROTO.select('I','${id}')" aria-pressed="${open === id}"><span class="xp-I-shape" aria-hidden="true"></span><b>${esc(name)}</b><small>${esc(count)}</small></button>`;
    const panel = {
      phone: `<h3>The telephone <small>${d.decisions.length}</small></h3>${decisionList(d, "xq-paper")}`,
      folder: `<h3>The cabinet folder <small>${d.A.length - d.acting}/${d.A.length}</small></h3><div class="xp-I-cab">${d.A.map(a => { const r = agencyRow(a); return `<div class="xp-I-row"><span>${r.h ? portrait(r.h, 34) : `<span class="xp-vac" aria-hidden="true">?</span>`}</span><div><b>${esc(r.nm)}</b><small>${r.h ? esc(r.h.nm) : "acting"}</small></div><em class="${perfClass(a.perf)}">${Math.round(a.perf)}</em>${r.h ? `<button class="s" onclick="xFire('F','${a.id}')">Replace</button>` : ""}</div>`; }).join("")}</div>`,
      pen: `<h3>The pen <small>${d.orders.length}</small></h3><p class="xq-note">Orders this administration has signed remain law until a court rules otherwise.</p>${d.orders.length ? `<ul class="xp-F-orders">${d.orders.map(o => `<li><b>${esc(o.nm)}</b><small>${esc(qlab(o.q))}${o.end ? " – ends " + esc(qlab(o.end)) : ""}</small></li>`).join("")}</ul>` : ""}${dark(ordCatH("F"))}`,
      clock: `<h3>The clock <small>${G.cap}/${slotMax()}</small></h3><p class="xq-note">Each quarter gives a fixed number of schedule slots; the budget and the chamber decide the rest.</p>${budgetStrip(d)}${d.bills.length ? `<p class="xq-note">${d.bills.length} bill${d.bills.length === 1 ? "" : "s"} await signature.</p>` : ""}`,
    }[open] || "";
    return `<div class="xp xp-I">
      <div class="xp-I-room">${scenePaintH("president-office")}<div class="xp-I-vig" aria-hidden="true"></div>
        <header class="xp-I-head"><small>THE OVAL OFFICE</small><h2>${esc(d.me ? d.me.nm : "The President")}</h2><p>${esc(qlab(G.n.q))} · ${esc(dt())}</p></header>
        <div class="xp-I-desk">
          ${obj("phone", "Telephone", d.decisions.length + " waiting")}
          ${obj("folder", "Cabinet folder", (d.A.length - d.acting) + " of " + d.A.length)}
          ${obj("pen", "Signing pen", d.orders.length + " in force")}
          ${obj("clock", "Clock", G.cap + " of " + slotMax() + " slots")}
        </div>
      </div>
      <section class="xp-I-panel">${panel}</section>
      <section class="xp-I-money" aria-label="Appropriations"><h4>Appropriations, FY${d.B ? d.B.fy : "—"}</h4>${budgetStrip(d)}</section>
    </div>`;
  };

  // =====================================================================================
  // J — The morning brief
  // One screen, two columns: the decisions on the left, the people who carry them on the right. The
  // owner-approved elements are kept — the painted portraits as the page's artwork, and the paper ledger
  // typography of direction G — but the composition is new: a portrait-led brief that fits one screen,
  // with the cabinet as a standing portrait ribbon rather than a table below the fold.
  // =====================================================================================
  X.J = function () {
    const d = data();
    const dept = a => agNm("F", a.id).replace(/^Department of /, "");
    // A department without a confirmed head gets its docket code, not the same two letters seven times: the plate
    // has to say which department is unled, and EDU/HLT/TRA/… is how the rest of the screen refers to it.
    const code = a => ({ inf: "TRA", wel: "LAB" }[a.id] || a.id.slice(0, 3)).toUpperCase();
    const lead = d.decisions.slice(0, 2), late = d.decisions.slice(2, 3), more = d.decisions.slice(3);
    const memos = lead.map((it, i) => `<article class="xp-J-memo">
      <span class="xp-J-num">${String(i + 1).padStart(2, "0")}</span>
      <div class="xp-J-memo-body"><h4>${esc(it.t)}</h4>
        <p class="xp-J-due">${it.due - G.n.q <= 0 ? "Decision due this quarter" : "Decision due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s")}</p>
        <p class="xp-J-copy">${esc(String(it.body || "").slice(0, 180))}${String(it.body || "").length > 180 ? "…" : ""}</p>
        <div class="xp-J-act">${it.opts.map((o, k) => `<button class="${k ? "s" : ""}" onclick="inboxAct(${it.id},'${o.id}')">${esc(optL(it, o))}</button>`).join("")}</div>
      </div></article>`).join("");
    // The third matter is one line, not another full memo: the brief stays within one screen, and the queue beyond is
    // named rather than hidden. Its first choice is still the real handler.
    const third = late.length ? late.map(it => `<article class="xp-J-late"><span class="xp-J-num">03</span>
      <div><b>${esc(it.t)}</b><small>${it.due - G.n.q <= 0 ? "due this quarter" : "due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s")} · ${esc(it.opts[0].l)}</small></div>
      <button class="s" onclick="inboxAct(${it.id},'${it.opts[0].id}')">Decide</button></article>`).join("") : "";
    const also = more.length ? `<p class="xp-J-also">Also on the desk: ${more.map(it => esc(it.t)).join(" · ")}</p>` : "";
    const seats = d.A.map(a => {
      const r = agencyRow(a);
      return `<li class="xp-J-seat"><span class="xp-J-face"${r.h ? ` role="button" tabindex="0" onclick="openPro(${r.h.id})" onkeydown="if(event.key==='Enter'||event.key===' ')openPro(${r.h.id})" aria-label="Open the profile of ${esc(r.h.nm)}, ${esc(r.job)}"` : ` aria-hidden="true"`}>${r.h ? portrait(r.h, 38) : `<span class="xp-J-vac">${esc(code(a))}</span>`}</span>
        <span class="xp-J-who"><b>${esc(dept(a))}</b><small>${r.h ? esc(r.h.nm) + " · " + esc(r.job) : "acting head only"}</small></span>
        <span class="xp-J-perf ${perfClass(a.perf)}" aria-label="performance ${Math.round(a.perf)}"><i style="width:${cl(a.perf, 0, 100)}%"></i><b>${Math.round(a.perf)}</b></span></li>`;
    }).join("");
    const record = [
      d.orders.length ? d.orders.length + " order" + (d.orders.length === 1 ? "" : "s") + " in force" : "No order in force",
      d.docket.length ? d.docket.length + " case" + (d.docket.length === 1 ? "" : "s") + " before the court" : "No case pending",
      d.bills.length ? d.bills.length + " bill" + (d.bills.length === 1 ? "" : "s") + " awaiting signature" : "Nothing from the chamber",
    ].map(t => `<li>${esc(t)}</li>`).join("");
    return `<div class="xp xp-J">
      <header class="xp-J-mast">
        <span class="xp-J-portrait">${d.me ? portrait(d.me, 96) : ""}</span>
        <div class="xp-J-titles"><small>THE PRESIDENT’S MORNING BRIEF · ${esc(qlab(G.n.q))}</small>
          <h2>State of the administration</h2>
          <p>${esc(d.me ? d.me.nm : "This administration")} · ${d.A.length - d.acting} of ${nn(d.A.length,"department")} confirmed · government performance ${Math.round(d.perf)} (${perfWord(d.perf)})</p></div>
        <dl class="xp-J-figures">
          <div><dt>Decisions</dt><dd>${d.decisions.length}</dd></div>
          <div><dt>Orders</dt><dd>${d.orders.length}</dd></div>
          <div><dt>In court</dt><dd>${d.docket.length}</dd></div>
          <div><dt>Slots</dt><dd>${G.cap}<span>/${slotMax()}</span></dd></div>
        </dl>
      </header>
      <div class="xp-J-body">
        <section class="xp-J-desk"><h3>Decisions on your desk <small>${d.decisions.length} awaiting</small></h3>
          ${memos || `<p class="xp-J-empty">No decision is waiting. Department heads bring matters here when they need one.</p>`}${third}${also}
          <h3 class="xp-J-sub">On the record</h3><ul class="xp-J-record">${record}</ul>
          <div class="xp-J-money">
            <div><small>APPROPRIATIONS</small><p>${d.B ? "FY" + d.B.fy + " request open · the chamber " + (bTally().ok ? "would pass these numbers" : "would reject these numbers") : "Settled for the year"}</p></div>
            <div class="xp-J-budget">${d.B ? `<button onclick="bSet('edu',1)">Education +4%</button>` : ""}<button class="s" onclick="revealWorkspaceSection('exec-budget')">Open the budget desk</button></div>
          </div></section>
        <aside class="xp-J-cab"><h3>The cabinet <small>${d.A.length - d.acting} of ${d.A.length} confirmed</small></h3>
          <ul class="xp-J-seats">${seats}</ul></aside>
      </div>
    </div>`;
  };

  // =====================================================================================
  // K — The morning brief, revised
  // The rejected direction J, rebuilt against the independent critique rather than restyled.
  // What changes is not a colour: every queued matter keeps its full body, its reasons and every
  // option with its own label; the page is a framed paper sheet on the dark desk instead of a cream
  // expanse butted against the shell; the president's face appears once, in the shell, not twice; the
  // cabinet is a ruled roster that fills its column, and the appropriations ledger is adjustable in
  // place, so no control depends on a desk that does not exist in the injected page.
  // =====================================================================================
  X.K = function () {
    const d = data();
    const dept = a => agNm("F", a.id).replace(/^Department of /, "");
    const code = a => ({ inf: "TRA", wel: "LAB" }[a.id] || a.id.slice(0, 3)).toUpperCase();
    const pad = n => String(n).padStart(2, "0");
    const due = it => it.due - G.n.q <= 0 ? "Due this quarter" : "Due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s");

    // Every matter is rendered in full. The rejected version replaced the third one with one generic
    // "Decide" button that silently took its first option; here the count on the desk and the count in
    // the document are the same number, by construction.
    const matter = (it, i) => `<article class="xp-K-matter" data-matter="${it.id}">
      <header class="xp-K-mhead"><span class="xp-K-idx">${pad(i + 1)}</span>
        <div><h3>${esc(it.t)}</h3><p class="xp-K-due">${esc(due(it))}</p></div></header>
      <p class="xp-K-copy">${esc(it.body)}</p>
      ${it.why ? `<p class="xp-K-why"><span>Why it matters</span>${esc(it.why)}</p>` : ""}${whyPastH(it)}
      <div class="xp-K-choice" role="group" aria-label="Decision: ${esc(it.t)}">
        ${it.opts.map(o => `<button type="button" class="xp-K-opt" onclick="inboxAct(${it.id},'${o.id}')">${esc(optL(it, o))}</button>`).join("")}
      </div></article>`;
    const matters = d.decisions.length
      ? d.decisions.map(matter).join("")
      : `<p class="xp-K-quiet">No department has brought a matter that needs a decision this quarter. What is in force below is doing the work.</p>`;

    // A settled year is a sentence, not a table of zeros: the request fields are empty once the chamber
    // has appropriated, and printing seven 0% rows would look like an instrument that is broken.
    const budget = d.B ? `<section class="xp-K-ledger" id="exec-budget" aria-label="Appropriations, fiscal year ${d.B.fy}">
      <header class="xp-K-lhead"><h3>Appropriations <small>FY${d.B.fy}</small></h3>
        <span class="xp-K-stamp">${d.B.st === "done" ? "Settled" : (bTally().ok ? "Would pass" : "Would fail")}</span></header>
      ${d.B.st === "done"
        ? `<p class="xp-K-note">The fiscal year is settled: the chamber has appropriated the money, and the next request opens with the new year.</p>`
        : `<table class="xp-K-tab"><thead><tr><th scope="col">Area</th><th scope="col">Request</th><th scope="col" class="xp-K-adjust">Adjust</th></tr></thead><tbody>
        ${BAREA.map(k => `<tr><td>${esc(CATS[k])}</td><td class="xp-K-num">${d.B.req[k] > 0 ? "+" : ""}${d.B.req[k] * 4}%</td>
          <td class="xp-K-adjust"><button type="button" class="xp-K-step" onclick="bSet('${k}',-1)" aria-label="Reduce ${esc(CATS[k])} by four percent">−</button><button type="button" class="xp-K-step" onclick="bSet('${k}',1)" aria-label="Raise ${esc(CATS[k])} by four percent">+</button></td></tr>`).join("")}
      </tbody></table>
      <p class="xp-K-note">Each step moves an area by 4% of its spending. The chamber decides the rest.</p>`}
    </section>` : `<section class="xp-K-ledger" aria-label="Appropriations"><header class="xp-K-lhead"><h3>Appropriations</h3><span class="xp-K-stamp">Settled</span></header><p class="xp-K-note">No budget is open this quarter.</p></section>`;

    // The departments are not only faces: staffing, morale and the money they actually hold belong on the
    // brief. This is the block that keeps an empty decision desk from becoming an empty page.
    const review = `<section class="xp-K-review" aria-label="Department review">
      <h3 class="xp-K-rubric">Department review <small>staffing, morale, money</small></h3>
      <table class="xp-K-tab xp-K-review-tab"><thead><tr><th scope="col">Department</th><th scope="col">Head</th><th scope="col">Staff</th><th scope="col">Morale</th><th scope="col">Money</th></tr></thead><tbody>
        ${d.A.map(a => { const r = agencyRow(a); return `<tr><td>${esc(dept(a))}</td><td>${r.h ? esc(r.h.nm) : "Acting"}</td><td class="xp-K-num">${pct(a.stf)}</td><td class="xp-K-num">${pct(a.mor)}</td><td class="xp-K-num">${a.bud >= 1 ? "+" : ""}${Math.round((a.bud - 1) * 100)}%</td></tr>`; }).join("")}
      </tbody></table>
      <p class="xp-K-note">Staffing and morale are each department's own. Money is how far its budget has moved from the baseline.</p>
    </section>`;

    const seats = d.A.map(a => {
      const r = agencyRow(a);
      return `<li class="xp-K-seat">${r.h ? `<button type="button" class="xp-K-face" onclick="openPro(${r.h.id})" aria-label="Open the profile of ${esc(r.h.nm)}, ${esc(r.job)}">${portrait(r.h, 42)}</button>` : `<span class="xp-K-vac" aria-hidden="true">${esc(code(a))}</span>`}
        <span class="xp-K-who"><b>${esc(dept(a))}</b><small>${r.h ? esc(r.h.nm) + " · " + esc(r.job) : "Acting head only"}</small></span>
        <span class="xp-K-perf ${perfClass(a.perf)}" aria-label="Department performance ${Math.round(a.perf)} out of 100"><b>${Math.round(a.perf)}</b><i aria-hidden="true"></i></span></li>`;
    }).join("");

    const record = (label, n, what) => `<div class="xp-K-rec"><dt>${esc(label)}</dt><dd><b>${n}</b><small>${esc(what)}</small></dd></div>`;
    const facts = record("Executive orders", d.orders.length, d.orders.length ? d.orders[0].nm : "None in force") +
      record("Before the court", d.docket.length, d.docket.length ? d.docket[0].nm : "No case pending") +
      record("Awaiting signature", d.bills.length, d.bills.length ? d.bills[0].nm : "Nothing from the chamber");

    const band = scenePaintH("president-office", "xp-K-photo");
    return `<div class="xp xp-K">
      <div class="xp-K-mat">
        <article class="xp-K-sheet" aria-label="The president's morning brief">
          <div class="xp-K-band${band ? " has-photo" : ""}">${band}<div class="xp-K-band-t"><small>THE PRESIDENT’S MORNING BRIEF</small><span>${esc(dt())}</span></div></div>
          <header class="xp-K-mast">
            <div class="xp-K-titles"><p class="xp-K-kicker">Office of the President</p>
              <h2>State of the administration</h2>
              <p class="xp-K-byline"><b>${esc(d.me ? d.me.nm : "This administration")}</b> · President of the United States${d.acting ? " · " + d.acting + " department" + (d.acting === 1 ? "" : "s") + " run by an acting head" : ""}</p></div>
            <dl class="xp-K-figures">
              <div><dt>Decisions</dt><dd>${d.decisions.length}</dd></div>
              <div><dt>Confirmed</dt><dd>${d.A.length - d.acting}<span>/${d.A.length}</span></dd></div>
              <div><dt>Orders</dt><dd>${d.orders.length}</dd></div>
              <div><dt>In court</dt><dd>${d.docket.length}</dd></div>
            </dl>
          </header>
          <div class="xp-K-body">
            <main class="xp-K-desk">
              <h3 class="xp-K-rubric">Decisions on your desk <small>${d.decisions.length} awaiting</small></h3>
              ${matters}
              ${budget}
              ${review}
            </main>
            <aside class="xp-K-rail">
              <section class="xp-K-cab" aria-label="The cabinet"><h3 class="xp-K-rubric">The cabinet <small>${d.A.length - d.acting} of ${d.A.length} confirmed</small></h3>
                <ul class="xp-K-seats">${seats}</ul></section>
              <section class="xp-K-record"><h3 class="xp-K-rubric">On the record</h3><dl>${facts}</dl></section>
              <p class="xp-K-foot"><span>${G.cap} of ${slotMax()} schedule slots remain</span><span>Government performance ${Math.round(d.perf)} · ${perfWord(d.perf)}</span></p>
            </aside>
          </div>
        </article>
      </div>
    </div>`;
  };

  // =====================================================================================
  // L — The desk at night
  // K's composition, refined after the owner's note that the page-wide cream sheet is the one
  // element they are unsure about. The information architecture is untouched: every queued matter
  // in full, every option, the same appropriations ledger and the same cabinet. What changes is
  // material and reading order. The workspace is a dark desk; parchment is now reserved for the one
  // thing that is actually a document — the decision memorandum — and the instruments (budget,
  // department review, cabinet, context) are dark, engraved panels. Matters are laid out in deadline
  // order with the first one flagged, the rail is sticky and repeats the queue as jump links, and
  // each memorandum carries its reasons in the margin instead of a full-width tinted band.
  // =====================================================================================
  X.L = function () {
    const d = data();
    const dept = a => agNm("F", a.id).replace(/^Department of /, "");
    const code = a => ({ inf: "TRA", wel: "LAB" }[a.id] || a.id.slice(0, 3)).toUpperCase();
    const pad = n => String(n).padStart(2, "0");
    const due = it => it.due - G.n.q <= 0 ? "Due this quarter" : "Due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s");
    const dueShort = it => it.due - G.n.q <= 0 ? "this quarter" : "in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s");

    // Reading order is priority, not insertion order: the earliest deadline is the first document on
    // the desk and carries the flag. The queue itself is untouched — every matter keeps its id, its
    // full body, its reasons and every production option.
    const ordered = d.decisions.map((it, i) => ({ it, i }))
      .sort((a, b) => (a.it.due - b.it.due) || ((b.it.fu || 0) - (a.it.fu || 0)) || (a.i - b.i));
    const memo = (row, k) => {
      const it = row.it, first = k === 0 && ordered.length > 1;
      return `<article class="xp-L-memo${first ? " is-first" : ""}" id="xp-L-matter-${it.id}" data-matter="${it.id}">
        <div class="xp-L-folio"><span>Memorandum for the President</span><span>${pad(k + 1)} of ${pad(ordered.length)}</span></div>
        <header class="xp-L-mhead"><h3>${esc(it.t)}</h3>
          <p class="xp-L-due">${first ? `<b class="xp-L-flag">Priority</b>` : ""}${esc(due(it))}</p></header>
        <div class="xp-L-doc${it.why ? "" : " solo"}">
          <div class="xp-L-briefcol"><p class="xp-L-copy">${esc(it.body)}</p>
            <div class="xp-L-choice" role="group" aria-label="Decision: ${esc(it.t)}">
              ${it.opts.map(o => `<button type="button" class="xp-L-opt" onclick="inboxAct(${it.id},'${o.id}')">${esc(optL(it, o))}</button>`).join("")}
            </div></div>
          ${it.why ? `<aside class="xp-L-why"><span>Why it matters</span>${esc(it.why)}</aside>` : ""}${whyPastH(it)}
        </div></article>`;
    };
    const matterList = ordered.length
      ? `<div class="xp-L-stack">${ordered.map(memo).join("")}</div>`
      : `<p class="xp-L-quiet">No department has brought a matter that needs a decision this quarter. What is in force below is doing the work.</p>`;

    const budget = d.B ? `<section class="xp-L-panel xp-L-ledger" id="exec-budget" aria-label="Appropriations, fiscal year ${d.B.fy}">
      <header class="xp-L-phead"><div><small class="xp-L-overline">Office of Management and Budget</small><h3>Appropriations <small>FY${d.B.fy}</small></h3></div>
        <span class="xp-L-stamp">${d.B.st === "done" ? "Settled" : (bTally().ok ? "Would pass" : "Would fail")}</span></header>
      ${d.B.st === "done"
        ? `<p class="xp-L-note">The fiscal year is settled: the chamber has appropriated the money, and the next request opens with the new year.</p>`
        : `<table class="xp-L-tab"><thead><tr><th scope="col">Area</th><th scope="col">Request</th><th scope="col" class="xp-L-adjust">Adjust</th></tr></thead><tbody>
        ${BAREA.map(k => `<tr><td>${esc(CATS[k])}</td><td class="xp-L-num">${d.B.req[k] > 0 ? "+" : ""}${d.B.req[k] * 4}%</td>
          <td class="xp-L-adjust"><button type="button" class="xp-L-step" onclick="bSet('${k}',-1)" aria-label="Reduce ${esc(CATS[k])} by four percent">−</button><button type="button" class="xp-L-step" onclick="bSet('${k}',1)" aria-label="Raise ${esc(CATS[k])} by four percent">+</button></td></tr>`).join("")}
      </tbody></table>
      <p class="xp-L-note">Each step moves an area by 4% of its spending. The chamber decides the rest.</p>`}
    </section>` : `<section class="xp-L-panel xp-L-ledger" aria-label="Appropriations"><header class="xp-L-phead"><div><small class="xp-L-overline">Office of Management and Budget</small><h3>Appropriations</h3></div><span class="xp-L-stamp">Settled</span></header><p class="xp-L-note">No budget is open this quarter.</p></section>`;

    const review = `<section class="xp-L-panel xp-L-review" aria-label="Department review">
      <header class="xp-L-phead"><div><small class="xp-L-overline">The administration</small><h3>Department review</h3></div>
        <span class="xp-L-meta">staffing · morale · money</span></header>
      <table class="xp-L-tab xp-L-review-tab"><thead><tr><th scope="col">Department</th><th scope="col">Head</th><th scope="col">Perf.</th><th scope="col">Staff</th><th scope="col">Morale</th><th scope="col">Money</th></tr></thead><tbody>
        ${d.A.map(a => { const r = agencyRow(a); return `<tr><td>${esc(dept(a))}</td><td class="xp-L-headcell">${r.h ? esc(r.h.nm) : "Acting"}</td>
          <td class="xp-L-num"><span class="xp-L-perf ${perfClass(a.perf)}"><b>${Math.round(a.perf)}</b><i aria-hidden="true" style="width:${cl(a.perf, 0, 100)}%"></i></span></td>
          <td class="xp-L-num">${pct(a.stf)}</td><td class="xp-L-num">${pct(a.mor)}</td><td class="xp-L-num">${a.bud >= 1 ? "+" : ""}${Math.round((a.bud - 1) * 100)}%</td></tr>`; }).join("")}
      </tbody></table>
      <p class="xp-L-note">Staffing and morale are each department's own. Money is how far its budget has moved from the baseline.</p>
    </section>`;

    const seats = d.A.map(a => {
      const r = agencyRow(a);
      return `<li class="xp-L-seat">${r.h ? `<button type="button" class="xp-L-face" onclick="openPro(${r.h.id})" aria-label="Open the profile of ${esc(r.h.nm)}, ${esc(r.job)}">${portrait(r.h, 40)}</button>` : `<span class="xp-L-vac" aria-hidden="true">${esc(code(a))}</span>`}
        <span class="xp-L-who"><b>${esc(dept(a))}</b><small>${r.h ? esc(r.h.nm) + " · " + esc(r.job) : "Acting head only"}</small></span>
        <span class="xp-L-perf sm ${perfClass(a.perf)}" aria-label="Department performance ${Math.round(a.perf)} out of 100"><b>${Math.round(a.perf)}</b><i aria-hidden="true" style="width:${cl(a.perf, 0, 100)}%"></i></span></li>`;
    }).join("");

    const jumps = ordered.length
      ? `<ol class="xp-L-jumps">${ordered.map((row, k) => `<li><a href="#xp-L-matter-${row.it.id}" class="xp-L-jump" title="${esc(row.it.t)}"><span>${pad(k + 1)}</span><b>${esc(row.it.t)}</b><small>${esc(dueShort(row.it))}</small></a></li>`).join("")}</ol>`
      : `<p class="xp-L-note">The desk is clear.</p>`;

    const record = (label, n, what) => `<div class="xp-L-rec"><dt>${esc(label)}</dt><dd><b>${n}</b><small>${esc(what)}</small></dd></div>`;
    const facts = record("Executive orders", d.orders.length, d.orders.length ? d.orders[0].nm : "None in force") +
      record("Before the court", d.docket.length, d.docket.length ? d.docket[0].nm : "No case pending") +
      record("Awaiting signature", d.bills.length, d.bills.length ? d.bills[0].nm : "Nothing from the chamber");

    const band = scenePaintH("president-office", "xp-L-plate");
    return `<div class="xp xp-L">
      <div class="xp-L-mat">
        <article class="xp-L-board" aria-label="The president's morning brief">
          <div class="xp-L-band${band ? " has-photo" : ""}">${band}
            <div class="xp-L-plate-t"><small>THE PRESIDENT’S MORNING BRIEF</small><span>${esc(dt())}</span></div>
            <div class="xp-L-slots"><b>${G.cap}</b><small>of ${nn(slotMax(),"slot")}</small></div>
          </div>
          <header class="xp-L-mast">
            <div class="xp-L-titles"><p class="xp-L-kicker">Office of the President · ${esc(qlab(G.n.q))}</p>
              <h2>State of the administration</h2>
              <p class="xp-L-byline"><b>${esc(d.me ? d.me.nm : "This administration")}</b> · President of the United States${d.acting ? " · " + d.acting + " department" + (d.acting === 1 ? "" : "s") + " run by an acting head" : ""}</p></div>
            <dl class="xp-L-figures">
              <div><dt>Decisions</dt><dd>${d.decisions.length}</dd></div>
              <div><dt>Confirmed</dt><dd>${d.A.length - d.acting}<span>/${d.A.length}</span></dd></div>
              <div><dt>Orders</dt><dd>${d.orders.length}</dd></div>
              <div><dt>In court</dt><dd>${d.docket.length}</dd></div>
            </dl>
          </header>
          <div class="xp-L-body">
            <main class="xp-L-desk">
              <header class="xp-L-deskhead"><div><small class="xp-L-overline">01 · On the desk</small><h3>Decisions on your desk</h3></div>
                <p>${ordered.length ? ordered.length + " matter" + (ordered.length === 1 ? "" : "s") + " · first due " + esc(dueShort(ordered[0].it)) : "desk clear"}</p></header>
              ${matterList}
              <div class="xp-L-instruments">${budget}${review}</div>
            </main>
            <aside class="xp-L-rail" aria-label="Standing context">
              <nav class="xp-L-jumpwrap" aria-label="Decisions on the desk"><h3 class="xp-L-rubric">The queue <small>${ordered.length}</small></h3>${jumps}</nav>
              <section class="xp-L-cab" aria-label="The cabinet"><h3 class="xp-L-rubric">The cabinet <small>${d.A.length - d.acting} of ${d.A.length} confirmed</small></h3>
                <ul class="xp-L-seats">${seats}</ul></section>
              <section class="xp-L-record"><h3 class="xp-L-rubric">On the record</h3><dl>${facts}</dl></section>
              <p class="xp-L-foot"><span>${G.cap} of ${slotMax()} schedule slots remain</span><span>Government performance ${Math.round(d.perf)} · ${perfWord(d.perf)}</span></p>
            </aside>
          </div>
        </article>
      </div>
    </div>`;
  };

  // =====================================================================================
  // L2 — the desk at night, at production parity
  // The owner approved L's materials and composition. L2 keeps both and adds only what the shipped
  // Executive workspace can already do, through the shipped handlers: sign or veto, nominate and dismiss,
  // issue and revoke orders with their legal authority, submit and negotiate the budget, work the program.
  // The level is read from the office the player holds, so the same direction serves a President and a
  // Governor, and the composition is not the same screen twice: a President's desk is a reading column
  // with a sticky register; a Governor's is a two-sheet spread over a wide register band.
  // =====================================================================================
  function dataL2(l) {
    const A = ags(l), heads = A.map(a => headOf(a)), acting = A.filter(a => !headOf(a)).length;
    return {
      l, A, heads, acting,
      orders: G.ex.ord.filter(o => o.l === l && o.st === "active"),
      decisions: openI().filter(i => i.k === "exec" && (!i.l || i.l === l)),
      docket: G.ct.cs.filter(c => c.lv === l && c.st !== "closed"),
      bills: G.bills.filter(b => b.st === "exec" && b.lvl === l),
      noms: G.ex.nom.filter(n => n.l === l && n.st === "pick" && !n.jud),
      probes: G.ex.pr.filter(p => p.l === l && p.st !== "done"),
      perf: A.reduce((s, a) => s + a.perf, 0) / Math.max(A.length, 1),
      B: G.ex.bud, me: chief(l), em: emOn(l), mine: (typeof exLv === "function" && exLv()) === l,
    };
  }
  const l2Code = a => ({ inf: "TRA", wel: "LAB" }[a.id] || a.id.slice(0, 3)).toUpperCase();
  const l2Dept = (l, a) => agNm(l, a.id).replace(/^(Department|State Department) of /, "");
  const l2Due = it => it.due - G.n.q <= 0 ? "Due this quarter" : "Due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s");
  const l2DueShort = it => it.due - G.n.q <= 0 ? "this quarter" : "in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s");
  const l2Pad = n => String(n).padStart(2, "0");

  // A decision is still the only thing on the page that is a document: same memo, same full body, every
  // option, its reasons in the margin.
  function l2Memos(d) {
    const ordered = d.decisions.map((it, i) => ({ it, i })).sort((a, b) => (a.it.due - b.it.due) || ((b.it.fu || 0) - (a.it.fu || 0)) || (a.i - b.i));
    if (!ordered.length) return `<p class="xp-L2-quiet">No department has brought a matter that needs a decision this quarter. What is in force below is doing the work.</p>`;
    return `<div class="xp-L2-stack">${ordered.map((row, k) => {
      const it = row.it, first = k === 0 && ordered.length > 1;
      return `<article class="xp-L2-memo${first ? " is-first" : ""}" id="xp-L2-matter-${it.id}" data-matter="${it.id}" data-sub="${esc(it.sub || "")}" data-due="${it.due}">
        <div class="xp-L2-folio"><span>Memorandum for the ${d.l === "F" ? "President" : "Governor"}</span><span>${l2Pad(k + 1)} of ${l2Pad(ordered.length)}</span></div>
        <header class="xp-L2-mhead"><h3>${esc(it.t)}</h3><p class="xp-L2-due">${first ? `<b class="xp-L2-flag">Priority</b>` : ""}${esc(l2Due(it))}</p></header>
        <div class="xp-L2-doc${it.why ? "" : " solo"}">
          <div class="xp-L2-briefcol"><p class="xp-L2-copy">${esc(it.body)}</p>
            <div class="xp-L2-choice" role="group" aria-label="Decision: ${esc(it.t)}">
              ${it.opts.map(o => `<button type="button" class="xp-L2-opt" onclick="inboxAct(${it.id},'${o.id}')">${esc(optL(it, o))}</button>`).join("")}
            </div></div>
          ${it.why ? `<aside class="xp-L2-why"><span>Why it matters</span>${esc(it.why)}</aside>` : ""}${whyPastH(it)}
        </div></article>`;
    }).join("")}</div>`;
  }

  // A bill on the desk is a paper with a pen: the shipped signature row (title, what it does, who carried
  // it, the override margin) plus the shipped Sign and Veto handlers.
  // A bill that went through a conference committee reaches this desk as the compromise, and the desk has to
  // say so: the version signed is not the version either chamber first passed. The history is the bill's own.
  const l2Conference = b => !!(b.hist && b.hist.some(e => e.ev === "conference vote"));
  // Reconciling change: the shipped signature row (`sigRowH`) exists only in the L2 lineage, not in the integrated
  // game this branch is built on. The markup is the shipped row's own — title, what the bill would do, the side
  // panel of consequences, and the real Sign/Veto handlers — so the sheet's stylesheet and its behaviour are kept.
  function xpSigRow(b) {
    const f = b.lvl === "F", prov = finText(b), diff = finDiff(b), side = typeof deskH === "function" ? deskH(b) : "";
    return `<div class="sig-row" data-bill="${b.id}"><div class="sig-main"><div class="sig-title"><b>${esc(b.t)}</b> <small class="m">${f ? "Federal" : "State"}</small></div>${prov ? `<p class="sig-provisions">${esc(prov)}</p>` : ""}${diff ? `<p class="m">${esc(diff)}</p>` : ""}<div class="sig-actions"><button class="${G.act["x" + b.id] === 1 ? "on" : ""}" aria-pressed="${G.act["x" + b.id] === 1}" onclick="setAct('x${b.id}',1)">Sign${G.act["x" + b.id] === 1 ? " ✓" : ""}</button> <button class="s${G.act["x" + b.id] === 0 ? " on" : ""}" aria-pressed="${G.act["x" + b.id] === 0}" onclick="setAct('x${b.id}',0)">Veto${G.act["x" + b.id] === 0 ? " ✓" : ""}</button></div>${G.act["x" + b.id] === 1 || G.act["x" + b.id] === 0 ? `<p class="sig-decided" role="status">${G.act["x" + b.id] === 1 ? "You will sign this when the quarter ends." : "You will veto this when the quarter ends."} You can change it until then.</p>` : `<p class="m">${esc(unsgLine(b))}</p>`}</div>${side ? `<div class="sig-side">${side}</div>` : ""}</div>`;
  }
  function l2Signature(d) {
    if (!d.mine) return `<p class="xp-L2-quiet">The signature belongs to whoever holds the office.</p>`;
    if (!d.bills.length) return `<p class="xp-L2-quiet">Nothing from the chamber is waiting for a signature.</p>`;
    return `<div class="xp-L2-sheets">${d.bills.map(b => {
      const conf = l2Conference(b);
      return `<article class="xp-L2-sheet" data-bill="${b.id}" data-conf="${conf ? 1 : 0}">
      <div class="xp-L2-folio"><span>For signature</span><span>${conf ? "Conference report" : esc(qlab(G.n.q))}</span></div>
      ${conf ? `<p class="xp-L2-provenance">Both chambers passed different versions and settled this one in conference. Signing adopts the compromise; a veto returns it to the chambers.</p>` : ""}
      ${xpSigRow(b)}</article>`;
    }).join("")}</div>`;
  }

  // The cabinet is a working roster, not a portrait wall: each seat names its department, its head, the
  // department's performance, and the two real doors out of it — the person's dossier and dismissal.
  // The roster carries the measurements the shipped cabinet tile carries, because they are what a head of
  // department is actually judged on: how far the budget has moved, how much work is stuck (the backlog is
  // kept in tenths of a case-month, and 12 is the shipped cabinet's own unit), and whether a court has ruled
  // against the department. Staffing and morale are the head's own instruments. Nothing here is derived from
  // anything but the agency record, and no figure is shown when it is zero.
  const l2Backlog = a => Math.round(a.bk * 12);
  // "budget +0% · staffing 60 · morale 56" on every row of a seven-row cabinet is a value repeated seven times,
  // not seven facts. The unchanged budget is dropped, and what is genuinely unusual about a seat (stuck work, a
  // court setback) is what the second line spends its width on.
  function l2SeatNote(a) {
    const bits = [`staffing ${Math.round(a.stf)}`, `morale ${Math.round(a.mor)}`];
    const money = Math.round((a.bud - 1) * 100);
    if (money) bits.push(`budget ${money > 0 ? "+" : ""}${money}%`);
    if (l2Backlog(a) >= 6) bits.push(`${l2Backlog(a)} unresolved cases`);
    if (a.ov >= .5) bits.push(Math.round(a.ov) >= 1 ? `${Math.round(a.ov)} court setback${Math.round(a.ov) === 1 ? "" : "s"}` : "a court setback");
    return bits.join(" · ");
  }
  function l2Cabinet(d) {
    return `<ul class="xp-L2-seats">${d.A.map(a => {
      const h = headOf(a), job = AGT[d.l][a.id];
      return `<li class="xp-L2-seat" data-bk="${l2Backlog(a)}" data-ov="${+(a.ov || 0).toFixed(1)}">${h ? `<button type="button" class="xp-L2-face" onclick="openPro(${h.id})" aria-label="Open the profile of ${esc(h.nm)}, ${esc(job)}">${portrait(h, 40)}</button>` : `<span class="xp-L2-vac" aria-hidden="true">${esc(l2Code(a))}</span>`}
        <span class="xp-L2-who"><b>${esc(l2Dept(d.l, a))}</b><small>${h ? esc(h.nm) + " · " + esc(job) : "Acting head only"}</small></span>
        <span class="xp-L2-perf sm ${perfClass(a.perf)}" aria-label="Department performance ${Math.round(a.perf)} out of 100"><b>${Math.round(a.perf)}</b><i aria-hidden="true" style="width:${cl(a.perf, 0, 100)}%"></i></span>
        ${d.mine && h ? `<button type="button" class="xp-L2-small" onclick="xFire('${d.l}','${a.id}')" aria-label="Dismiss ${esc(h.nm)} as ${esc(job)}">Replace</button>` : ""}
        <span class="xp-L2-seatnote">${esc(l2SeatNote(a))}</span></li>`;
    }).join("")}</ul>`;
  }

  // Orders carry their legal authority, because that is what decides whether they survive a court. The
  // sign control is the shipped one-slot handler; the list below it is the shipped desk with Revoke.
  function l2Orders(d) {
    const area = (window.XPSEL && window.XPSEL.L2area) || "edu";
    const keys = ["surge", "permit", "stand", "wage"].concat(d.l === "F" ? ["tariff", "opentrade"] : []);
    const card = k => {
      const O = ORD[k], a = k === "surge" ? area : null, au = ordAuth(d.l, O.key(a), O.proc, O.doc, O.own), pc = Math.round(au.v * 100);
      return `<div class="xp-L2-ord"><h4>${esc(O.nm(a))}</h4>
        <span class="xp-L2-auth${pc >= 65 ? " ok" : pc >= 40 ? " mid" : " bad"}"><i style="width:${cl(pc, 2, 100)}%"></i><b>${pc}%</b><small>legal authority</small></span>
        <p class="xp-L2-note">${esc(au.t.charAt(0).toUpperCase() + au.t.slice(1))}${O.proc ? "; issued through notice and comment" : ""}.</p>
        ${(no => no ? `<button type="button" class="xp-L2-small" disabled>${ordInForce(k, a) ? "In force" : "Not available"}</button><p class="xp-L2-note">${esc(no)}</p>` : `<button type="button" class="xp-L2-small" onclick="xOrder('${k}',${a ? `'${a}'` : "null"})">Sign (1 slot)</button>`)(ordShut(k, a))}</div>`;
    };
    return `<div class="xp-L2-ordgrid">
      <div class="xp-L2-ord xp-L2-surge"><h4>Surge funding</h4>
        <label class="xp-L2-field"><span>Area</span><select onchange="EXPROTO.pick('L2area',this.value)" aria-label="Area for surge funding">${Object.keys(CATS).map(k => `<option value="${k}" ${k === area ? "selected" : ""}>${esc(CATS[k])}</option>`).join("")}</select></label>
        ${card("surge")}</div>
      ${keys.filter(k => k !== "surge").map(card).join("")}
    </div>${dark(ordsH())}`;
  }

  // A section head is the number on the rule, then the section's own name. The page used to print a second
  // label above every title ("02 · The pen" over "Bills awaiting your signature"), which cost a line per section
  // and, twice, printed the same label for two different instruments.
  const l2SecHead = (no, title, meta) => `<header class="xp-L2-shead"><span class="xp-L2-overline xp-L2-no">${no}</span><h3>${esc(title)}</h3>${meta ? `<span class="xp-L2-meta">${esc(meta)}</span>` : ""}</header>`;

  X.L2 = function () {
    // The desk belongs to whoever holds the office. Rendering it for somebody else would offer a member of the
    // legislature a pen that is not theirs (production's `vX` branches on exactly this), so it refuses and shows
    // the observer's page instead of a disabled copy of the desk.
    const held = typeof exLv === "function" ? exLv() : "S";
    if (!held) return X.LO();
    const l = held, d = dataL2(l), gov = l === "S";
    const band = scenePaintH(gov ? "governor-office" : "president-office", "xp-L2-plate");
    const ordered = d.decisions.map((it, i) => ({ it, i })).sort((a, b) => (a.it.due - b.it.due) || ((b.it.fu || 0) - (a.it.fu || 0)) || (a.i - b.i));
    const budget = d.mine ? (dark(budH()) || `<p class="xp-L2-note">No budget desk is open this quarter.</p>`)
      : `<p class="xp-L2-note">The budget belongs to the ${gov ? "Governor" : "President"} and the legislature.</p>`;
    // Defined before the record row and the strip use it: a const read before its declaration is a dead desk.
    const emKind = d.em ? String(d.em.k || "Emergency") : "";
    const noms = d.noms.length ? dark(nomH(l)) : `<p class="xp-L2-note">${d.acting ? "A vacancy is waiting for a name; the desk shows nominees once one is put forward." : "Every department has a confirmed head."}</p>`;
    const jumps = ordered.length
      ? `<ol class="xp-L2-jumps">${ordered.map((row, k) => `<li><a href="#xp-L2-matter-${row.it.id}" class="xp-L2-jump" title="${esc(row.it.t)}" aria-label="Decision ${k + 1} of ${ordered.length}: ${esc(row.it.t)} — due ${esc(l2DueShort(row.it))}"><span>${l2Pad(k + 1)}</span><b>${esc(row.it.t)}</b><small>${esc(l2DueShort(row.it))}</small></a></li>`).join("")}</ol>`
      : `<p class="xp-L2-note">The desk is clear.</p>`;
    const rec = (label, n, what) => `<div class="xp-L2-rec"><dt>${esc(label)}</dt><dd><b>${n}</b><small>${esc(what)}</small></dd></div>`;
    const facts = (d.em ? rec("Emergency powers", esc(emKind), "in force until " + qlab(d.em.q1)) : "") +
      rec("Bills for signature", d.bills.length, d.bills.length ? d.bills[0].t : "Nothing from the chamber") +
      rec("Nominations waiting", d.noms.length, d.noms.length ? AGT[l][d.noms[0].ag] : "No vacancy awaiting a name") +
      rec("Before the court", d.docket.length, d.docket.length ? d.docket[0].nm : "No case pending");
    // Emergency powers change which orders the desk may issue and expire with the declaration, so they are stated
    // where the reader arrives, not after section 08: a strip under the masthead, the declaration itself as the
    // first block of the desk, and a row in the record. (Independent review F-1: it was at y≈2,700 of a 2,825px
    // board and named nowhere at the top.)
    // One block, not a banner and a panel saying the same sentence: the strip names the powers, the emergency, the
    // quarter it runs to and what that changes about the pen, and it is the anchor the record and the review point
    // at. It sits above the desk, so an emergency is the first thing read and costs no separate section.
    const emBanner = d.em ? `<div class="xp-L2-emerg" id="xp-L2-emergency" role="status" aria-label="Emergency powers in force">
              <span class="xp-L2-emerg-tag">Emergency powers</span>
              <div class="xp-L2-emerg-t"><b>${esc(emKind)} emergency</b><span>In force until ${esc(qlab(d.em.q1))} · orders issued under it end with the emergency unless the legislature extends it</span></div>
              <a href="#xp-L2-orders">The orders it governs</a></div>` : "";
    // The rail's section list and the sections themselves are one array, so a section can never be in the document
    // and missing from its index.
    const secs = [
      { no: "02", t: "Bills awaiting your signature", c: d.bills.length ? d.bills.length + " bill" + (d.bills.length === 1 ? "" : "s") : "none", id: "xp-L2-signature", body: l2Signature(d) },
      { no: "03", t: "The cabinet", c: (d.A.length - d.acting) + " of " + d.A.length, id: "xp-L2-cabinet", body: l2Cabinet(d) },
      { no: "04", t: "Vacancies and nominees", c: d.acting ? d.acting + " acting" : "none acting", id: "xp-L2-appointments", body: noms },
      { no: "05", t: "Appropriations", c: d.B?.fy && d.B.l === d.l ? "FY" + d.B.fy : "no request", id: "xp-L2-budget", body: budget },
      { no: "06", t: "Executive orders", c: d.orders.length + " in force", id: "xp-L2-orders", body: l2Orders(d) },
      { no: "07", t: "Your legislative program", c: "requests", id: "xp-L2-program", body: dark(progH(l)) },
    ];
    if (d.probes.length) secs.push({ no: "08", t: "Under investigation", c: d.probes.length + " open", id: "xp-L2-oversight", body: dark(probesH()) });
    return `<div class="xp xp-L2 role-${gov ? "gov" : "pres"}">
      <div class="xp-L2-mat">
        <article class="xp-L2-board" aria-label="The ${gov ? "governor's working papers" : "president's morning brief"}">
          <header class="xp-L2-head">
            <div class="xp-L2-band${band ? " has-photo" : ""}">${band}
              <div class="xp-L2-plate-t"><small>${gov ? `THE GOVERNOR’S WORKING PAPERS · ${esc(sn(G.home))}` : "THE PRESIDENT’S MORNING BRIEF"}</small>
                <h2>${gov ? `State of ${esc(sn(G.home))}` : "State of the administration"}</h2>
                <span>${esc(d.me ? d.me.nm : "This administration")} · ${gov ? "Governor" : "President of the United States"} · ${esc(dt())}</span></div>
              <div class="xp-L2-slots"><b>${G.cap}</b><small>of ${nn(slotMax(),"slot")}</small></div>
            </div>
            <div class="xp-L2-mast">
              <div class="xp-L2-titles"><p class="xp-L2-kicker">${gov ? "Office of the Governor" : "Office of the President"} · ${esc(qlab(G.n.q))}</p>
                <p class="xp-L2-byline">${d.acting ? d.acting + " department" + (d.acting === 1 ? "" : "s") + " run by an acting head" : "Every department has a confirmed head"} · ${d.bills.length} bill${d.bills.length === 1 ? "" : "s"} awaiting signature</p></div>
              <dl class="xp-L2-figures">
                <div><dt>Decisions</dt><dd>${d.decisions.length}</dd></div>
                <div><dt>Confirmed</dt><dd>${d.A.length - d.acting}<span>/${d.A.length}</span></dd></div>
                <div><dt>Orders</dt><dd>${d.orders.length}</dd></div>
                <div><dt>For signature</dt><dd>${d.bills.length}</dd></div>
                <div><dt>In court</dt><dd>${d.docket.length}</dd></div>
              </dl>
            </div>
          </header>
          ${emBanner}
          <div class="xp-L2-body">
            <main class="xp-L2-desk">
              <section class="xp-L2-block xp-L2-open">
                ${l2SecHead("01", "Decisions on your desk", ordered.length ? ordered.length + " matter" + (ordered.length === 1 ? "" : "s") + " · first due " + l2DueShort(ordered[0].it) : "desk clear")}
                ${l2Memos(d)}
              </section>
              ${secs.map(s => `<section class="xp-L2-block" id="${s.id}">${l2SecHead(s.no, s.t, s.c)}${s.body}</section>`).join("")}
            </main>
            <aside class="xp-L2-rail" aria-label="Standing context">
              <nav class="xp-L2-jumpwrap" aria-label="Decisions on the desk"><h3 class="xp-L2-rubric">The queue <small>${ordered.length}</small></h3>${jumps}</nav>
              <nav class="xp-L2-desknav" aria-label="Sections of this page"><h3 class="xp-L2-rubric">Sections</h3>
                <ol class="xp-L2-jumps xp-L2-desklinks">
                  ${secs.map(s => `<li><a href="#${s.id}" class="xp-L2-jump"><span>${s.no}</span><b>${esc(s.t)}</b><small>${esc(s.c)}</small></a></li>`).join("")}
                </ol></nav>
              <section class="xp-L2-record"><h3 class="xp-L2-rubric">On the record</h3><dl>${facts}</dl></section>
              <section class="xp-L2-links"><h3 class="xp-L2-rubric">Elsewhere</h3>
                <button type="button" class="xp-L2-small" onclick="tab='Courts';render()">The courts</button>
                <button type="button" class="xp-L2-small" onclick="tab='Legislature';render()">The legislature</button></section>
              <p class="xp-L2-foot"><span>${G.cap} of ${slotMax()} schedule slots remain</span><span>Government performance ${Math.round(d.perf)} · ${perfWord(d.perf)}</span></p>
            </aside>
          </div>
        </article>
      </div>
    </div>`;
  };

  // =====================================================================================
  // LO — the observer's dossier
  // Out of office the Executive tab is a read-only briefing on somebody else's administration. It must not
  // look like the player's desk (no memoranda, no parchment, no pen), and it must contain no executive action:
  // what it offers is the work a legislator can actually do about that administration.
  // The dossier keeps its slate, not the desk's walnut, but it gets the same painted room behind its masthead:
  // a page about an institution should show the institution.
  // =====================================================================================
  X.LO = function () {
    const l = "S", A = ags(l), c = chief(l), acting = A.filter(a => !headOf(a)).length;
    const orders = G.ex.ord.filter(o => o.l === l && o.st === "active");
    const cases = G.ct.cs.filter(x => x.lv === l && x.st !== "closed");
    const perf = A.reduce((s, a) => s + a.perf, 0) / Math.max(A.length, 1);
    const noms = G.ex.nom.filter(n => n.l === l && n.st === "pick");
    const band = scenePaintH("governor-office", "xp-LO-plate");
    const seats = A.map(a => {
      const h = headOf(a), job = AGT[l][a.id];
      return `<li class="xp-LO-seat">${h ? `<button type="button" class="xp-LO-face" onclick="openPro(${h.id})" aria-label="Open the profile of ${esc(h.nm)}, ${esc(job)}">${portrait(h, 54)}</button>` : `<span class="xp-LO-vac" aria-hidden="true">${esc(l2Code(a))}</span>`}
        <b>${esc(l2Dept(l, a))}</b><small>${h ? esc(h.nm) : "Acting head only"}</small><span class="xp-LO-perf ${perfClass(a.perf)}">${Math.round(a.perf)}</span></li>`;
    }).join("");
    const orderRows = orders.length ? orders.map(o => `<li><b>${esc(o.nm)}</b><small>${esc(qlab(o.q))} · authority ${Math.round(o.au * 100)}%</small></li>`).join("")
      : `<li class="xp-LO-none">No order of this administration is in force.</li>`;
    const caseRows = cases.length ? cases.map(x => `<li><b>${esc(x.nm)}</b><small>${esc(CLAIM[x.claim] ? CLAIM[x.claim][0] : "Case")} · filed ${esc(qlab(x.q))}</small></li>`).join("")
      : `<li class="xp-LO-none">No case against this administration is before the court.</li>`;
    return `<div class="xp xp-LO">
      <article class="xp-LO-folio" aria-label="The state administration, observed">
        <div class="xp-LO-band${band ? " has-photo" : ""}">${band}
          <div class="xp-LO-band-t"><small>THE EXECUTIVE BRANCH · ${esc(sn(G.home))} · ${esc(qlab(G.n.q))}</small><span>Observed from the legislature</span></div>
          <span class="xp-LO-stamp">Observed</span>
        </div>
        <header class="xp-LO-head">
          <div class="xp-LO-ident">${c && c.id ? `<span class="xp-LO-portrait">${portrait(c, 92)}</span>` : ""}
            <div><small class="xp-LO-kicker">THE ${esc(chN(l).toUpperCase())}</small>
              <h2>${esc(c ? c.nm : "The state administration")}</h2>
              <p>${esc(c && c.p ? (c.p === "D" ? "Democratic" : "Republican") : "")} administration · ${A.length - acting} of ${nn(A.length,"department")} confirmed</p></div></div>
          <p class="xp-LO-standing">You are not in the executive branch. This page reports what the administration is doing; the decisions on it belong to the ${esc(chN(l).toLowerCase())}.</p>
        </header>
        <dl class="xp-LO-figures">
          <div><dt>Confirmed</dt><dd>${A.length - acting}<span>/${A.length}</span></dd></div>
          <div><dt>Performance</dt><dd>${Math.round(perf)}</dd></div>
          <div><dt>Orders</dt><dd>${orders.length}</dd></div>
          <div><dt>In court</dt><dd>${cases.length}</dd></div>
          <div><dt>Nominations</dt><dd>${noms.length}</dd></div>
        </dl>
        <section class="xp-LO-block"><h3>The cabinet</h3><ul class="xp-LO-seats">${seats}</ul></section>
        <div class="xp-LO-cols">
          <section class="xp-LO-block"><h3>Orders in force</h3><ul class="xp-LO-list">${orderRows}</ul></section>
          <section class="xp-LO-block"><h3>Before the court</h3><ul class="xp-LO-list">${caseRows}</ul></section>
        </div>
        <section class="xp-LO-block xp-LO-tools"><h3>What the legislature can do</h3>
          <p class="xp-LO-note">Confirm or reject the nominees, pass or refuse the budget, and investigate the departments. A governor can veto a bill; two thirds of each chamber can override.</p>
          <div class="xp-LO-actions"><button type="button" onclick="tab='Legislature';render()">The legislature</button><button type="button" class="s" onclick="tab='Courts';render()">The courts</button></div></section>
        <footer class="xp-LO-foot"><span>Prepared for a member of the ${esc(CHN[pch()] || "legislature")}</span><span>${esc(dt())}</span></footer>
      </article>
    </div>`;
  };

  // Guarded so the module can be loaded by the headless test harness, which has no window.
  if (typeof window !== "undefined") window.EXPROTO = {
    render(dir) {
      const view = document.querySelector("main.view");
      if (!view || !X[dir]) return false;
      view.innerHTML = X[dir]();
      view.setAttribute("data-xproto", dir);
      // A direction may hand over to another one (L2 out of office hands over to the observer's dossier); the
      // page must wear the stylesheet of what it actually drew, not of what was asked for.
      document.body.setAttribute("data-exp", view.querySelector(".xp-LO") ? "LO" : dir);
      this.dir = dir;
      return true;
    },
    // The markup without a page, so a contract can inspect a direction in Node as well as in a browser.
    renderString(dir) {
      return X[dir] ? X[dir]() : null;
    },
    select(dir, id) {
      window.XPSEL = Object.assign({}, window.XPSEL, { [dir]: id });
      return this.render(dir);
    },
    // A control that changes only how the prototype is drawn (a select) must not re-render the game page.
    pick(key, value) {
      window.XPSEL = Object.assign({}, window.XPSEL, { [key]: value });
      return this.dir ? this.render(this.dir) : false;
    },
    dirs: Object.keys(X),
  };
})();
