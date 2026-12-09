// Three structural directions for the Executive workspace, as design prototypes (#169, Executive lane).
//
// This file is not loaded by the game. The prototype runner injects it into a real page (same build, same state,
// same approved artwork), asks it to draw the Executive screen three different ways, and screenshots the result.
// Nothing here changes the simulation: every renderer only reads state and reuses the game's own action handlers
// (`inboxAct`, `openPro`, `xFire`, `revealWorkspaceSection`, `tab`), so each prototype is a working screen rather
// than a picture of one.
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
  const initials = n => String(n || "?").split(/\s+/).map(w => w[0] || "").join("").slice(0, 2).toUpperCase();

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
          <p>${d.acting} department${d.acting === 1 ? "" : "s"} without confirmed leadership · ${d.orders.length} orders in force · government performance ${Math.round(d.perf)}</p></div>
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
          <p>${esc(it.body)}</p>${it.why ? `<p class="xp-B-why">${esc(it.why)}</p>` : ""}
          <div class="xp-B-actions">${it.opts.map((o, k) => `<button class="${k ? "s" : ""}" onclick="inboxAct(${it.id},'${o.id}')">${esc(o.l)}</button>`).join(" ")}</div></article>`).join("")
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

  window.EXPROTO = {
    render(dir) {
      const view = document.querySelector("main.view");
      if (!view || !X[dir]) return false;
      view.innerHTML = X[dir]();
      view.setAttribute("data-xproto", dir);
      document.body.setAttribute("data-exp", dir);
      return true;
    },
    dirs: Object.keys(X),
  };
})();
