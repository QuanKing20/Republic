"use strict";
// Six structural directions for the Courts workspace (Round 3, Courts/Justice lane).
//
// This file is not loaded by the game. The workspace runner injects it into a real page (same build, same save,
// same approved artwork), asks it to draw the Courts tab six different ways, and screenshots each result. Nothing
// here changes the simulation: every renderer reads state and reuses the game's own handlers (`xNom`, `openPro`,
// `tab`, `render`), so each candidate is a working screen rather than a picture of one.
//
//   A  The bench          — the courtroom: the room, the nine seats and the chief, with the docket as a rail.
//   B  Casebook           — one case on file, an index on the left and the court's record on the right.
//   C  Bench strategy     — the arithmetic: composition map, case pipeline, confirmation desk, precedent balance.
//   D  Docket ledger      — a chronological register: one row per case, grouped by term, with a term summary.
//   E  Seat succession    — the institution seat by seat: who holds it, who appointed them, how long, who is next.
//   F  Doctrine atlas     — the law by claim area: where the court has ruled, how often and what is pending there.
//
// Sources recovered and reviewed before this file was written:
//   OpenCode #178 (f343f6c8) supplied directions A, B and C and their measured layouts.
//   Kilo #179 (db12cb5c) supplied the statistical framing and the conviction-funnel idea, reused on the Justice side.
//   Corrections made here are listed in docs/COURTS-JUSTICE-ROUND3.md.
(function () {
  const I = (n, s) => (typeof ic === "function" ? ic(n, s) : "");
  const CL = c => (typeof CLAIM !== "undefined" && CLAIM[c] ? CLAIM[c] : ["A legal claim", "a disputed legal question"]);
  const STAGE = ["Injunction", "Trial", "Appeal", "Supreme Court"];
  const stageName = c => c.st === "closed"
    ? ({ moot: "Moot", upheld: "Upheld", struck: "Struck down", partial: "Partly struck" }[c.res] || "Closed")
    : (STAGE[typeof stIx === "function" ? stIx(c) : 0] || "Pending");
  const resName = c => ({ moot: "moot", upheld: "uphold", struck: "strike down", partial: "partly strike" }[c.res] || "decide");
  const last = m => (m.nm || "").split(" ").filter(Boolean).slice(-1)[0] || m.nm || "Justice";
  const partyCls = m => (m && m.apt && m.apt.p === "D" ? "d" : m && m.apt && m.apt.p === "R" ? "r" : "o");
  const seatName = (lv, i) => (i === 0 ? "Chief Justice" : lv === "F" ? "Associate Justice" : "Justice");
  const num = (x, d) => (typeof x === "number" && isFinite(x) ? x.toFixed(d == null ? 2 : d) : "—");
  const signed = x => (x > 0 ? "+" : "") + num(x, 2);
  const median = a => {
    const v = a.filter(x => typeof x === "number" && isFinite(x)).sort((x, y) => x - y);
    if (!v.length) return 0;
    const n = v.length;
    return n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;
  };
  const open = lv => G.ct.cs.filter(c => c.lv === lv && c.st !== "closed");
  const done = lv => G.ct.cs.filter(c => c.lv === lv && c.st === "closed");
  const precedents = lv => G.ct.pr.filter(p => p.lv === lv);
  const nominees = lv => G.ex.nom.filter(n => n.jud && n.l === lv && n.st === "pick");
  const decisions = lv => {
    const nom = nominees(lv);
    return (typeof openI === "function" ? openI() : []).filter(i => i.k === "exec" && (/^ct|^Lawsuit|^Appeal/.test(i.sub || "") || (i.sub === "nom" && nom.some(n => n.id === i.nid))));
  };
  const votesNeeded = lv => Math.floor((members(upperOf(lv)) || []).length / 2) + 1;
  const composition = lv => {
    const B = benchOf(lv), L = B.filter(Boolean);
    return {
      lib: L.filter(m => m.ph < -0.15).length,
      mid: L.filter(m => Math.abs(m.ph) <= 0.15).length,
      con: L.filter(m => m.ph > 0.15).length,
      total: B.length,
      sitting: L.length,
      vac: B.filter(m => !m).length
    };
  };

  // ---------------------------------------------------------------- shared pieces
  function jurisdiction(lv) {
    return `<div class="cv-jur"><div class="subnav" role="group" aria-label="Court system">${[["F", "Federal courts"], ["S", `${sn(G.home)} courts`]].map(x =>
      `<button class="${lv === x[0] ? "on" : ""}" aria-pressed="${lv === x[0]}" onclick="CTV='${x[0]}';CTC=null;render()">${esc(x[1])}</button>`).join("")}</div>
      <p>Courts hear only cases that arise from laws and orders actually enacted. A ruling can strike one provision and leave the rest standing.</p></div>`;
  }
  function decisionBlock(lv) {
    const I2 = decisions(lv);
    if (!I2.length) return "";
    return `<section class="cv-panel cv-decisions"><h3>${I("bell", 14)} On your desk</h3>${I2.map(it => (typeof itemH === "function" ? itemH(it) : "")).join("")}</section>`;
  }
  function nomineeCard(lv, n, mode) {
    const need = votesNeeded(lv);
    return n.cands.map((m, i) => {
      const p = n.proj && n.proj[i];
      if (mode === "compact") {
        return `<div class="cv-cand"><span class="cv-cand-face">${portrait(m, 44)}</span><span class="cv-cand-copy"><b>${esc(m.nm)}</b> ${PB(m.p)}<small>${esc(ph(m.ph))} · ${esc(METH[m.me] || "judge")}</small></span><span class="cv-cand-vote ${p && p.ok ? "ok" : "no"}">${p ? `${p.y}–${p.n}` : "—"}</span><button class="${i ? "s" : ""}" onclick="xNom(${n.id},${i})">Nominate</button></div>`;
      }
      return `<article class="cv-cand-full">
        <div class="cv-cand-person">${portrait(m, 62, "priority")}<div><b>${esc(m.nm)}</b> ${PB(m.p)}<small>${esc(m.job || "nominee")} · ${esc(ph(m.ph))} · ${esc(METH[m.me] || "judge")}</small></div></div>
        <dl class="cv-cand-facts"><div><dt>Projected vote</dt><dd>${p ? `${p.y}–${p.n}` : "not recorded"}</dd></div><div><dt>Votes needed</dt><dd>${need}</dd></div><div><dt>Seat</dt><dd>${n.seat + 1}</dd></div></dl>
        <button class="${i ? "s" : ""}" onclick="xNom(${n.id},${i})">Nominate</button></article>`;
    }).join("");
  }
  function nominationPanel(lv, mode) {
    const N = nominees(lv), vac = G.ct.vac.filter(v => v.lv === lv);
    if (!N.length) {
      return `<section class="cv-panel cv-noms"><header class="cv-head"><h3>${I("people", 14)} Appointments</h3><span>no nomination pending</span></header>
        <p class="cv-lead">${vac.length ? `${vac.length} seat${vac.length === 1 ? " is" : "s are"} open and no nominee has been named, so the ${lv === "F" ? "Senate" : "State Senate"} has nothing to vote on.` : `Every seat is filled. A vacancy, not a vote today, is what changes the bench.`}</p>
        <p class="cv-note">The ${lv === "F" ? "Senate" : "State Senate"} confirms a nominee by majority; the ${lv === "F" ? "President" : "Governor"} names one.</p></section>`;
    }
    return `<section class="cv-panel cv-noms"><header class="cv-head"><h3>${I("people", 14)} Appointments</h3><span>${N.length} seat${N.length === 1 ? "" : "s"} awaiting a choice</span></header>
      ${N.map(n => `<article class="cv-nom"><header><small>Seat ${n.seat + 1}</small><h4>${lv === "F" ? "Justice" : "Judge"} of the ${esc(CTN(lv))}</h4></header>
      <div class="cv-cands">${nomineeCard(lv, n, mode)}</div></article>`).join("")}</section>`;
  }
  function precedentList(lv, limit) {
    const pr = precedents(lv).slice(-(limit || 8)).reverse();
    if (!pr.length) return `<p class="cv-note">No precedents yet. Appeals and final rulings bind later cases on the same claim.</p>`;
    return `<ul class="cv-prec">${pr.map(p => `<li><span class="pill ${p.dir === "struck" ? "bad" : "good"}">${p.dir === "struck" ? "struck" : "upheld"}</span>
      <div><b>${esc(CL(p.claim)[0])}</b><small>${esc(p.t)} · ${p.tier === 2 ? `Supreme Court ${esc(p.v || "")}` : "appeals court"} · ${qlab(p.q)}</small></div></li>`).join("")}</ul>`;
  }
  function docketRow(c, current) {
    const mine = c.own || c.sp === 0;
    return `<button class="cv-row ${current ? "on" : ""}" aria-current="${current ? "true" : "false"}" onclick="CTC=${c.id};render()">
      <span class="cv-row-no">No. ${c.id}</span>
      <span class="cv-row-copy"><b>${esc(c.nm)}</b><small>${esc(c.sub || "")}${mine ? " · your case" : ""}</small></span>
      <span class="pill ${c.st === "closed" ? (c.res === "upheld" ? "good" : "bad") : ""}">${esc(stageName(c))}</span></button>`;
  }
  function caseSummary(c) {
    const mine = c.own || c.sp === 0;
    return `<article class="cv-case"><div class="cv-case-top"><div><b>${esc(c.nm)}</b> ${mine ? '<span class="pill good">your case</span>' : ""}
      <small>${esc(c.sub || "")} · ${esc(CL(c.claim)[0])} · filed ${qlab(c.q)}</small></div>
      <button class="s" onclick="CTC=${CTC === c.id ? "null" : c.id};render()">${CTC === c.id ? "Hide" : "Open"}</button></div>
      <ol class="cv-steps" aria-label="Procedural stage">${STAGE.map((s, i) => { const ix = stIx(c); return `<li class="${i < ix ? "done" : i === ix ? "now" : ""}"${i === ix ? ' aria-current="step"' : ""}><span>${esc(s)}</span></li>`; }).join("")}</ol>
      <p class="cv-case-status">${c.st === "closed" ? `Closed ${c.end != null ? qlab(c.end) : ""}: the court would ${esc(resName(c))} the measure.` : `Next step in ${Math.max(0, c.due - G.n.q)} quarter${c.due - G.n.q === 1 ? "" : "s"}.`}${c.arg ? ` Defense: ${esc((typeof ARGN !== "undefined" && ARGN[c.arg]) || "")}.` : ""}</p></article>`;
  }
  function stageStrip(c) {
    const ix = stIx(c);
    return `<ol class="cv-stage-strip" aria-label="Procedural stage">${STAGE.map((s, i) => `<li class="${i < ix ? "done" : i === ix ? "now" : ""}"${i === ix ? ' aria-current="step"' : ""}><span>${esc(s)}</span></li>`).join("")}</ol>`;
  }
  function caseFile(c) {
    return `<article class="cv-file" data-case="${c.id}">
      <header><small>${esc(CTN(c.lv))} · No. ${c.id} · filed ${qlab(c.q)}</small><h2>${esc(c.nm)}</h2><p>${esc(c.sub || "")}</p>
      <div class="cv-tags"><span class="pill ${c.st === "closed" ? (c.res === "upheld" ? "good" : "bad") : ""}">${esc(stageName(c))}</span><span class="pill">${esc(CL(c.claim)[0])}</span>${c.own || c.sp === 0 ? '<span class="pill good">your case</span>' : ""}</div></header>
      ${stageStrip(c)}
      <dl class="cv-facts">
        <div><dt>Plaintiff</dt><dd>${esc(c.pl || "Plaintiff")}</dd></div>
        <div><dt>Defendant</dt><dd>${esc(c.df || "Defendant")}</dd></div>
        <div><dt>Question</dt><dd>${esc(CL(c.claim)[1])}</dd></div>
        <div><dt>Posture</dt><dd>${c.st === "closed" ? `closed ${c.end != null ? qlab(c.end) : ""}` : `next step in ${Math.max(0, c.due - G.n.q)} quarter${c.due - G.n.q === 1 ? "" : "s"}`}</dd></div>
      </dl>
      <section class="cv-sec"><h3>Provisions at issue</h3>
        <table class="cv-table"><thead><tr><th scope="col">Provision</th><th scope="col">Status</th></tr></thead><tbody>
        ${(c.provs || []).map(p => `<tr><td>${esc(p.desc)}</td><td><span class="pill ${c.inv.includes(p.i) ? "bad" : c.st === "closed" ? "good" : ""}">${c.inv.includes(p.i) ? "struck" : c.st === "closed" ? "stands" : "at issue"}</span></td></tr>`).join("")}
        </tbody></table></section>
      <section class="cv-sec"><h3>Record</h3>
        ${(c.hist || []).length ? c.hist.map(h => `<div class="cv-hist"><header><b>${esc(h.k)}</b><span>${h.vt.map(v => `${v.y}–${v.n}`).join(" · ")}</span></header>
          ${h.vt.map(v => `<p class="cv-holding">${esc(String(v.d).slice(0, 160))} <b>${v.y > v.n ? "valid" : "invalid"}</b></p>`).join("")}
          ${h.vt[0] && h.vt[0].j ? `<details><summary>How each justice voted and why</summary>${h.vt[0].j.map(z => `<div class="cv-reason"><b>${esc(z.nm)}</b> ${z.inv ? "would strike" : "would uphold"}: ${(z.T || []).slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(t => `${esc(t[0])} ${t[1] > 0 ? "+" : ""}${t[1]}`).join("; ")}</div>`).join("")}</details>` : ""}
        </div>`).join("") : `<p class="cv-note">No ruling has been entered. The first hearing is set for ${qlab(c.due)}.</p>`}
      </section>
      ${c.arg ? `<section class="cv-sec"><h3>Argument on file</h3><p>${esc((typeof ARGN !== "undefined" && ARGN[c.arg]) || String(c.arg))}</p></section>` : ""}
      ${c.st === "closed" ? `<section class="cv-sec cv-disp"><h3>Disposition</h3><p><b>${esc(stageName(c))}</b> — ${c.res === "partial" ? `${c.inv.length} of ${(c.provs || []).length} provisions struck; the rest stand.` : c.res === "moot" ? "the measure was withdrawn and the case became moot." : c.res === "struck" ? "the whole measure was struck down." : "the measure was upheld in full."}</p></section>` : ""}
    </article>`;
  }
  function rosterTable(lv, full) {
    const B = benchOf(lv);
    return `<div class="cv-scroll"><table class="cv-roster"><caption class="cv-sr">The ${esc(CTN(lv))}</caption>
      <thead><tr><th scope="col">Seat</th><th scope="col">Justice</th><th scope="col">Appointed</th><th scope="col">Philosophy</th>${full ? '<th scope="col">Age</th><th scope="col">Method</th>' : ""}</tr></thead>
      <tbody>${B.map((m, i) => m ? `<tr><th scope="row">${i + 1}</th>
        <td><button class="lnk" onclick="openPro(${m.id})">${esc(m.nm)}</button><small>${esc(seatName(lv, i))}</small></td>
        <td>${esc((m.apt && m.apt.by) || "appointed")}<small>${esc((m.apt && m.apt.p) || "")}${m.apt && m.apt.q ? ` · ${qlab(m.apt.q)}` : ""}</small></td>
        <td>${esc(ph(m.ph))}<small>${signed(m.ph)}</small></td>${full ? `<td>${jAge(m)}</td><td>${esc(METH[m.me] || "judge")}</td>` : ""}</tr>`
        : `<tr class="vacant"><th scope="row">${i + 1}</th><td><b>Vacant</b><small>awaiting a nominee</small></td><td colspan="${full ? 5 : 3}">The seat is not filled.</td></tr>`).join("")}
      </tbody></table></div>`;
  }

  // ---------------------------------------------------------------- A: the bench
  function viewBench(lv) {
    const comp = composition(lv), B = benchOf(lv), chief = B[0], op = open(lv), dn = done(lv).reverse().slice(0, 5);
    return `<div class="cv cv-A" data-cv-view="A" data-seats="${comp.total}">
      ${jurisdiction(lv)}
      <header class="cv-A-hero">${typeof scenePaintH === "function" ? scenePaintH("judicial-chamber", "cv-A-paint") : ""}<div class="cv-A-shade"></div>
        <div class="cv-A-copy"><small>Judicial branch · ${esc(qlab(G.n.q))}</small><h2>${esc(CTN(lv))}</h2>
          <p>${lv === "F" ? "The nine justices who hear the constitutional cases that reach the last court in the land." : `The ${comp.total} judges who decide whether ${esc(sn(G.home))}'s laws and orders exceed the state constitution.`}</p>
          <div class="cv-A-stats">
            <div><small>Composition</small><b>${comp.lib} · ${comp.mid} · ${comp.con}</b><span>liberal · centrist · conservative</span></div>
            <div><small>On the docket</small><b>${op.length}</b><span>case${op.length === 1 ? "" : "s"} pending</span></div>
            <div><small>Seats</small><b>${comp.vac ? "Vacant" : "Full bench"}</b><span>${comp.vac ? `${comp.vac} seat${comp.vac === 1 ? "" : "s"} open` : "every seat filled"}</span></div>
          </div></div>
        <figure class="cv-chief">${chief ? portrait(chief, 132, "priority") : `<div class="cv-seal" aria-hidden="true">${I("gavel", 34)}</div>`}
          <figcaption><small>Chief Justice</small><b>${chief ? esc(chief.nm) : "Seat vacant"}</b><span>${chief ? `${esc(ph(chief.ph))} · age ${jAge(chief)}` : "awaiting a nominee"}</span></figcaption></figure>
      </header>
      <div class="cv-A-grid"><div class="cv-A-main">${typeof benchH === "function" ? benchH(lv) : ""}${nominationPanel(lv, "full")}</div>
        <aside class="cv-A-side">${decisionBlock(lv)}
          <section class="cv-panel"><header class="cv-head"><h3>${I("laws", 14)} Docket</h3><span>${op.length} pending</span></header>
            ${op.length ? op.map(c => caseSummary(c)).join("") : `<p class="cv-note">No cases pending. Lawsuits follow controversial laws and orders, usually within a few quarters of enactment.</p>`}</section>
          ${dn.length ? `<section class="cv-panel"><header class="cv-head"><h3>${I("clock", 14)} Recent decisions</h3><span>${dn.length} of ${done(lv).length}</span></header>${dn.map(c => docketRow(c, CTC === c.id)).join("")}</section>` : ""}
          <section class="cv-panel"><header class="cv-head"><h3>${I("quill", 14)} Precedents</h3><span>${precedents(lv).length} on record</span></header>${precedentList(lv, 6)}</section>
        </aside></div></div>`;
  }

  // ---------------------------------------------------------------- B: casebook
  function viewCasebook(lv) {
    const all = G.ct.cs.filter(c => c.lv === lv), op = open(lv), dn = done(lv).reverse().slice(0, 8);
    const sel = all.find(c => c.id === CTC) || op[0] || dn[0] || null;
    const comp = composition(lv);
    return `<div class="cv cv-B" data-cv-view="B">
      ${jurisdiction(lv)}
      <header class="cv-B-mast"><div><small>Judicial branch · ${esc(qlab(G.n.q))}</small><h2>Casebook</h2>
        <p>The docket, the record and the bench in one working file. Select a case from the index; the file stays open while you read it.</p></div>
        <dl class="cv-B-register"><div><dt>Court</dt><dd>${esc(CTN(lv))}</dd></div><div><dt>Pending</dt><dd>${op.length}</dd></div><div><dt>Decided</dt><dd>${done(lv).length}</dd></div><div><dt>Seats open</dt><dd>${comp.vac}</dd></div></dl></header>
      ${decisionBlock(lv)}
      <div class="cv-B-shell">
        <aside class="cv-B-index" aria-label="Docket index"><header><h3>Docket index</h3><span>${op.length} open</span></header>
          <div class="cv-B-group"><h4>Pending</h4>${op.length ? op.map(c => docketRow(c, sel && sel.id === c.id)).join("") : `<p class="cv-note">No cases pending.</p>`}</div>
          <div class="cv-B-group"><h4>Recent decisions</h4>${dn.length ? dn.map(c => docketRow(c, sel && sel.id === c.id)).join("") : `<p class="cv-note">No decisions yet.</p>`}</div></aside>
        <div class="cv-B-file">${sel ? caseFile(sel) : `<div class="cv-empty">${I("quill", 30)}<h2>No case on file</h2><p>When a law or order is challenged, its record appears here. The index lists every case the court has heard this term.</p></div>`}</div>
        <aside class="cv-B-record">${nominationPanel(lv, "compact")}</aside>
      </div>
      <div class="cv-B-ref"><section class="cv-panel"><header class="cv-head"><h3>${I("people", 14)} The bench</h3><span>${comp.sitting} sitting</span></header>${rosterTable(lv, false)}</section>
        <section class="cv-panel"><header class="cv-head"><h3>${I("quill", 14)} Precedent</h3><span>${precedents(lv).length} on record</span></header>${precedentList(lv, 8)}</section></div>
    </div>`;
  }

  // ---------------------------------------------------------------- C: bench strategy
  function benchMap(lv) {
    const B = benchOf(lv), W = 760, H = 330, L = 64, R = 28, T = 28, BOT = 48;
    const x = p => L + (cl(p, -1, 1) + 1) / 2 * (W - L - R);
    const y = r => T + (1 - cl(r, 0, 1)) * (H - T - BOT);
    const med = median(sitting(lv).map(m => m.ph));
    const xAxes = [-1, -0.5, 0, 0.5, 1].map(v => `<line class="cv-gridline" x1="${x(v)}" y1="${T}" x2="${x(v)}" y2="${H - BOT}"/><text class="cv-tick" x="${x(v)}" y="${H - BOT + 18}" text-anchor="middle">${v === 0 ? "0" : v > 0 ? "+" + v : v}</text>`).join("");
    const yAxes = [1, 0.5, 0].map(v => `<line class="cv-gridline" x1="${L}" y1="${y(v)}" x2="${W - R}" y2="${y(v)}"/><text class="cv-tick" x="${L - 8}" y="${y(v) + 3}" text-anchor="end">${v.toFixed(1)}</text>`).join("");
    // Labels are placed, not just offset: a name that would land on an earlier name takes the next free slot, so
    // two justices with near-identical coordinates stay readable instead of overprinting.
    const placed = [];
    const dots = B.map((m, i) => {
      if (!m) return "";
      const cx = x(m.ph), cy = y(typeof m.rs === "number" ? m.rs : 0.5);
      let lift = i % 2 ? -17 : 20;
      for (const candidate of [lift, -lift, lift + 30, -(lift + 30), lift + 60, -(lift + 60)]) {
        const clash = placed.some(p => Math.abs(p.cx - cx) < 40 && Math.abs((p.cy + p.lift) - (cy + candidate)) < 13);
        if (!clash) { lift = candidate; break; }
      }
      placed.push({ cx, cy, lift });
      return `<g class="cv-justice ${partyCls(m)}"><circle cx="${cx}" cy="${cy}" r="9"><title>${esc(m.nm)}: ${esc(ph(m.ph))}, ${m.rs > 0.6 ? "restrained" : m.rs < 0.35 ? "activist" : "moderate restraint"}, age ${jAge(m)}</title></circle><text x="${cx}" y="${cy + lift}" text-anchor="middle">${esc(last(m))}</text></g>`;
    }).join("");
    return `<figure class="cv-map"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The ${esc(CTN(lv))} on two axes: philosophy from liberal to conservative, restraint from activist at the bottom to restrained at the top.">
      <title>${esc(CTN(lv))} composition</title><desc>${B.filter(Boolean).length} sitting ${lv === "F" ? "justices" : "judges"}; median philosophy ${esc(signed(med))}. The vertical axis runs from activist at the bottom to restrained at the top. Every name is repeated in the table below.</desc>
      <rect class="cv-map-field" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - BOT}"/>${xAxes}${yAxes}
      <text class="cv-axis-name" transform="translate(12 ${(T + H - BOT) / 2}) rotate(-90)" text-anchor="middle">Restraint</text>
      <line class="cv-median" x1="${x(med)}" y1="${T}" x2="${x(med)}" y2="${H - BOT}"/><text class="cv-median-label" x="${x(med) + 6}" y="${T + 13}">median ${signed(med)}</text>${dots}
      <text class="cv-axis-name" x="${L}" y="${H - 8}">Liberal</text><text class="cv-axis-name" x="${W - R}" y="${H - 8}" text-anchor="end">Conservative</text></svg>
      <figcaption><span class="cv-legend"><i class="d"></i> Democratic appointee</span><span class="cv-legend"><i class="r"></i> Republican appointee</span><span class="cv-legend"><i class="o"></i> other or vacant</span><span class="cv-note-line">Horizontal: philosophy. Vertical: restraint. The table gives the full record.</span></figcaption></figure>`;
  }
  function pipeline(lv) {
    const op = open(lv);
    const stages = [["inj", "Injunction", "Emergency relief before trial"], ["trial", "Trial", "The first ruling on the merits"], ["appeal", "Appeal", "A three-judge panel reviews"], ["sc", "Supreme Court", "The final word on this record"]];
    return `<div class="cv-pipeline">${stages.map(([k, label, note]) => {
      const list = op.filter(c => c.st === k);
      return `<section class="cv-stage"><header><b>${esc(label)}</b><span>${list.length}</span><small>${esc(note)}</small></header>
        <div class="cv-stage-list">${list.length ? list.map(c => `<button class="cv-pipe-card" onclick="CTC=${c.id};render()"><small>No. ${c.id} · ${esc(CL(c.claim)[0])}</small><b>${esc(c.nm)}</b><em>${Math.max(0, c.due - G.n.q)}q to the next step</em></button>`).join("") : `<p class="cv-note">Nothing at this stage.</p>`}</div></section>`;
    }).join("")}</div>
    <footer class="cv-pipe-foot"><span>${op.length} pending across ${op.length ? new Set(op.map(c => c.claim)).size : 0} claim area${op.length && new Set(op.map(c => c.claim)).size === 1 ? "" : "s"}</span><span>${done(lv).length} decided</span></footer>`;
  }
  function confirmationDesk(lv) {
    const vac = G.ct.vac.filter(v => v.lv === lv), N = nominees(lv), need = votesNeeded(lv);
    const before = median(sitting(lv).map(m => m.ph)), M = members(upperOf(lv)) || [];
    if (!vac.length) return `<p class="cv-lead">Every seat is filled. The bench's median is <b>${signed(before)}</b> (${esc(ph(before))}); the next vacancy, not a vote today, is what changes it.</p><p class="cv-note">${M.length ? `The ${lv === "F" ? "Senate" : "State Senate"} has ${M.length} members; ${need} votes confirm a nominee.` : "The confirming chamber is not available in this save."}</p>`;
    if (!N.length) return `<p class="cv-lead">${vac.length} seat${vac.length === 1 ? " is" : "s are"} open, and no nominee has been named. The chamber has nothing to vote on yet.</p><p class="cv-note">The ${lv === "F" ? "Senate" : "State Senate"} has ${M.length} members; ${need} votes confirm. The seat stays empty until a nominee is confirmed.</p>`;
    return `<div class="cv-confirm">${N.map(n => `<article><header><small>Seat ${n.seat + 1}</small><h4>Confirmation arithmetic</h4></header>
      ${n.cands.map((m, i) => {
        const p = n.proj && n.proj[i];
        const after = median(benchOf(lv).map((x, j) => (j === n.seat ? m : x)).filter(Boolean).map(x => x.ph));
        return `<div class="cv-confirm-cand"><div class="cv-confirm-person">${portrait(m, 46)}<div><b>${esc(m.nm)}</b> ${PB(m.p)}<small>${esc(ph(m.ph))} · ${esc(METH[m.me] || "judge")}</small></div></div>
          <dl><div><dt>Projected vote</dt><dd>${p ? `${p.y}–${p.n}` : "not recorded"}</dd></div><div><dt>Needed</dt><dd>${need}</dd></div><div><dt>Median</dt><dd>${signed(before)} → ${signed(after)}</dd></div></dl>
          <button class="${i ? "s" : ""}" onclick="xNom(${n.id},${i})">Nominate</button></div>`;
      }).join("")}</article>`).join("")}</div>`;
  }
  function precedentBalance(lv) {
    const pr = precedents(lv);
    if (!pr.length) return `<p class="cv-note">No precedent has been made in this court yet. Appeals and final rulings create it.</p>`;
    const rows = [...new Set(pr.map(p => p.claim))].map(claim => {
      const list = pr.filter(p => p.claim === claim), s = list.filter(p => p.dir === "struck").length;
      return { claim, s, u: list.length - s, last: list[list.length - 1], total: list.length };
    }).sort((a, b) => b.total - a.total);
    return `<div class="cv-balance">${rows.map(r => `<div class="cv-balance-row"><div class="cv-balance-head"><b>${esc(CL(r.claim)[0])}</b><span>${r.s} struck · ${r.u} upheld</span></div>
      <div class="cv-bar" aria-hidden="true"><i class="s" style="width:${r.total ? r.s / r.total * 100 : 0}%"></i><i class="u" style="width:${r.total ? r.u / r.total * 100 : 0}%"></i></div>
      <small>${esc(r.last.t)} · ${qlab(r.last.q)} · ${r.last.tier === 2 ? "Supreme Court" : "appeals court"}</small></div>`).join("")}</div>`;
  }
  function viewStrategy(lv) {
    const comp = composition(lv), op = open(lv), dn = done(lv).reverse().slice(0, 5);
    const med = median(sitting(lv).map(m => m.ph));
    const oldest = sitting(lv).slice().sort((a, b) => jAge(b) - jAge(a))[0];
    return `<div class="cv cv-C" data-cv-view="C">
      ${jurisdiction(lv)}
      <header class="cv-C-mast"><div><small>Judicial intelligence · ${esc(qlab(G.n.q))}</small><h2>Bench strategy</h2>
        <p>Where the votes are, which seats are open and what the court has already decided. Read it before you nominate, litigate or draft a law that will be tested.</p></div>
        <div class="cv-C-kpis"><div><small>Balance</small><b>${comp.lib}–${comp.mid}–${comp.con}</b><span>liberal · centrist · conservative</span></div>
          <div><small>Median</small><b>${signed(med)}</b><span>${esc(ph(med))}</span></div>
          <div><small>Pending</small><b>${op.length}</b><span>case${op.length === 1 ? "" : "s"} before the court</span></div>
          <div><small>Oldest seat</small><b>${oldest ? jAge(oldest) : "—"}</b><span>${oldest ? esc(oldest.nm) : "no sitting judge"}</span></div></div></header>
      <div class="cv-C-grid"><div class="cv-C-main">
        <section class="cv-panel"><header class="cv-head"><h3>${I("chart", 14)} Where the bench sits</h3><span>philosophy × restraint</span></header>${benchMap(lv)}${rosterTable(lv, true)}</section>
        <section class="cv-panel"><header class="cv-head"><h3>${I("laws", 14)} Case pipeline</h3><span>${op.length} pending</span></header>${pipeline(lv)}</section></div>
        <aside class="cv-C-side">${decisionBlock(lv)}
          <section class="cv-panel"><header class="cv-head"><h3>${I("people", 14)} Confirmation desk</h3><span>${nominees(lv).length ? "nomination pending" : "no nomination"}</span></header>${confirmationDesk(lv)}</section>
          <section class="cv-panel"><header class="cv-head"><h3>${I("quill", 14)} Precedent balance</h3><span>${precedents(lv).length} rulings</span></header>${precedentBalance(lv)}</section>
          <section class="cv-panel"><header class="cv-head"><h3>${I("clock", 14)} Recent decisions</h3><span>${dn.length}</span></header>${dn.length ? dn.map(c => docketRow(c, CTC === c.id)).join("") : `<p class="cv-note">No decisions yet.</p>`}</section></aside></div></div>`;
  }

  // ---------------------------------------------------------------- D: docket ledger
  function ledgerRows(lv) {
    const all = G.ct.cs.filter(c => c.lv === lv);
    const order = all.slice().sort((a, b) => (b.q - a.q) || (b.id - a.id));
    return order.map(c => {
      const mine = c.own || c.sp === 0;
      const next = c.st === "closed" ? `<span class="cv-muted">closed ${c.end != null ? qlab(c.end) : ""}</span>` : `${Math.max(0, c.due - G.n.q)}q`;
      return `<tr class="${CTC === c.id ? "on" : ""}">
        <td class="cv-num">${c.id}</td>
        <td><button class="lnk" onclick="CTC=${c.id};render()">${esc(c.nm)}</button><small>${esc(c.sub || "")}${mine ? " · your case" : ""}</small></td>
        <td>${esc(CL(c.claim)[0])}</td>
        <td><span class="pill ${c.st === "closed" ? (c.res === "upheld" ? "good" : "bad") : ""}">${esc(stageName(c))}</span></td>
        <td>${qlab(c.q)}</td><td>${next}</td><td>${c.st === "closed" ? esc(resName(c)) : "—"}</td></tr>`;
    }).join("");
  }
  function viewLedger(lv) {
    const all = G.ct.cs.filter(c => c.lv === lv), op = open(lv), dn = done(lv);
    const byTerm = {};
    for (const c of all) { const y = Math.floor((c.q - 1) / 4) + 1; (byTerm[y] = byTerm[y] || []).push(c); }
    const lastDecided = dn.slice().sort((a, b) => (b.end || 0) - (a.end || 0))[0];
    return `<div class="cv cv-D" data-cv-view="D">
      ${jurisdiction(lv)}
      <header class="cv-D-mast"><div><small>Judicial register · ${esc(qlab(G.n.q))}</small><h2>Docket ledger</h2>
        <p>Every case this court has heard, in filing order. The register is the primary record; the columns are the ones a clerk would keep.</p></div>
        <dl class="cv-D-sum"><div><dt>Filed</dt><dd>${all.length}</dd></div><div><dt>Pending</dt><dd>${op.length}</dd></div><div><dt>Decided</dt><dd>${dn.length}</dd></div><div><dt>Claims</dt><dd>${new Set(all.map(c => c.claim)).size}</dd></div></dl></header>
      <div class="cv-D-grid"><div class="cv-D-main"><section class="cv-panel"><header class="cv-head"><h3>${I("laws", 14)} Register of cases</h3><span>${all.length} entr${all.length === 1 ? "y" : "ies"}</span></header>
        <div class="cv-scroll"><table class="cv-ledger"><thead><tr><th scope="col">No.</th><th scope="col">Caption</th><th scope="col">Claim</th><th scope="col">Stage</th><th scope="col">Filed</th><th scope="col">Next</th><th scope="col">Ruling</th></tr></thead><tbody>
        ${all.length ? ledgerRows(lv) : `<tr><td colspan="7"><p class="cv-note">No case has been filed in this court. A lawsuit follows a contested law or order, usually within a few quarters.</p></td></tr>`}</tbody></table></div>
        <footer class="cv-D-foot">Terms on the ledger: ${Object.keys(byTerm).sort((a, b) => a - b).map(y => `<span>Year ${y}: ${byTerm[y].length}</span>`).join("")}</footer></section>
        <section class="cv-panel"><header class="cv-head"><h3>${I("quill", 14)} Precedent register</h3><span>${precedents(lv).length} rulings</span></header>
          ${precedents(lv).length ? `<div class="cv-scroll"><table class="cv-prec-table"><thead><tr><th scope="col">Claim</th><th scope="col">Held</th><th scope="col">Court</th><th scope="col">Quarter</th></tr></thead><tbody>${precedents(lv).slice(-10).reverse().map(p => `<tr><td>${esc(CL(p.claim)[0])}<small>${esc(p.t)}</small></td><td><span class="pill ${p.dir === "struck" ? "bad" : "good"}">${p.dir === "struck" ? "struck" : "upheld"}</span></td><td>${p.tier === 2 ? "Supreme" : "Appeals"}</td><td>${qlab(p.q)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="cv-note">No precedent has been recorded in this court.</p>`}</section>
        <section class="cv-panel"><header class="cv-head"><h3>${I("clock", 14)} List of causes</h3><span>${op.length} set down</span></header>
          ${op.length ? `<ol class="cv-causes">${op.slice().sort((a, b) => a.due - b.due).map(c => `<li><span class="cv-cause-q">${qlab(c.due)}</span><span class="cv-cause-copy"><b>No. ${c.id} · ${esc(c.nm)}</b><small>${esc(stageName(c))} · ${esc(CL(c.claim)[0])} · in ${Math.max(0, c.due - G.n.q)} quarter${c.due - G.n.q === 1 ? "" : "s"}</small></span><button class="s" onclick="CTC=${c.id};render()">Open file</button></li>`).join("")}</ol>` : `<p class="cv-note">No hearing is set down. A case is calendared when it is filed.</p>`}</section></div>
        <aside class="cv-D-side">${decisionBlock(lv)}
          <section class="cv-panel"><header class="cv-head"><h3>${I("clock", 14)} This term</h3><span>${esc(qlab(G.n.q))}</span></header>
            <dl class="cv-term"><div><dt>Cases pending</dt><dd>${op.length}</dd></div><div><dt>Oldest pending</dt><dd>${op.length ? esc(op.slice().sort((a, b) => a.q - b.q)[0].nm) : "—"}</dd></div>
              <div><dt>Last ruling</dt><dd>${lastDecided ? `${esc(lastDecided.nm)} (${qlab(lastDecided.end != null ? lastDecided.end : lastDecided.q)})` : "none this term"}</dd></div>
              <div><dt>Seats open</dt><dd>${G.ct.vac.filter(v => v.lv === lv).length}</dd></div></dl></section>
          <section class="cv-panel"><header class="cv-head"><h3>${I("people", 14)} Open seats</h3><span>${G.ct.vac.filter(v => v.lv === lv).length}</span></header>
            ${G.ct.vac.filter(v => v.lv === lv).length ? G.ct.vac.filter(v => v.lv === lv).map(v => `<div class="cv-vac-row"><b>Seat ${v.i + 1}</b><small>open since ${qlab(v.q)}</small><span>${nominees(lv).some(n => n.seat === v.i) ? "a nominee is pending confirmation" : "no nominee is before the chamber"}</span></div>`).join("") : `<p class="cv-note">Every seat is filled.</p>`}</section>
        </aside></div></div>`;
  }

  // ---------------------------------------------------------------- E: seat succession
  // Initial justices carry a real appointment quarter in `apt.q` and a zero `qj`; service must read the former or
  // every founding seat reports "0 quarters" (measured at Q1 2031 and corrected here).
  const appointedQ = m => (m && m.apt && m.apt.q != null ? m.apt.q : m && m.qj);
  const service = (m, q) => { const a = appointedQ(m); return a == null ? 0 : Math.max(0, q - a); };
  function seatTimeline(lv) {
    const B = benchOf(lv), q = G.n.q;
    return `<ol class="cv-seats">${B.map((m, i) => {
      const tenure = m ? service(m, q) : 0;
      return `<li class="cv-seat ${m ? "" : "vacant"}">
        <div class="cv-seat-no"><small>Seat</small><b>${i + 1}</b><span>${i === 0 ? "Chief" : "Associate"}</span></div>
        ${m ? `<div class="cv-seat-face">${portrait(m, 64)}</div>
        <div class="cv-seat-body"><h3><button class="lnk" onclick="openPro(${m.id})">${esc(m.nm)}</button> ${PB(m.p)}</h3>
          <p>${esc(seatName(lv, i))} · ${esc(ph(m.ph))} (${signed(m.ph)}) · ${esc(METH[m.me] || "judge")}</p>
          <dl><div><dt>Appointed by</dt><dd>${esc((m.apt && m.apt.by) || "—")}${m.apt && m.apt.p ? ` (${esc(m.apt.p)})` : ""}</dd></div>
            <div><dt>Since</dt><dd>${m.apt && m.apt.q ? qlab(m.apt.q) : "—"}</dd></div><div><dt>Service</dt><dd>${tenure} quarter${tenure === 1 ? "" : "s"}</dd></div><div><dt>Age</dt><dd>${jAge(m)}</dd></div></dl>
          <p class="cv-seat-note">${m.rs > 0.6 ? "Restrained" : m.rs < 0.35 ? "Activist" : "Moderate restraint"}${m.pr > 0.62 ? " · property rights" : m.fd > 0.62 ? " · states' rights" : m.ed > 0.62 ? " · defers to the executive" : ""}</p></div>`
        : `<div class="cv-seat-body"><h3>Vacant</h3><p>${G.ct.vac.find(v => v.lv === lv && v.i === i) ? `Open since ${qlab((G.ct.vac.find(v => v.lv === lv && v.i === i) || {}).q)}` : "No nominee is before the chamber."}</p>
          <p class="cv-seat-note">${nominees(lv).some(n => n.seat === i) ? "A nominee is pending confirmation." : "The chamber has nothing to vote on."}</p></div>`}
      </li>`;
    }).join("")}</ol>`;
  }
  function successionFacts(lv) {
    const B = sitting(lv);
    if (!B.length) return `<p class="cv-note">No judge is sitting.</p>`;
    const byParty = { D: B.filter(m => m.apt && m.apt.p === "D").length, R: B.filter(m => m.apt && m.apt.p === "R").length };
    const oldest = B.slice().sort((a, b) => jAge(b) - jAge(a))[0];
    const newest = B.slice().sort((a, b) => appointedQ(b) - appointedQ(a))[0];
    const longest = B.slice().sort((a, b) => service(b, G.n.q) - service(a, G.n.q))[0];
    return `<dl class="cv-facts-list">
      <div><dt>Appointing parties</dt><dd>${byParty.D} Democratic · ${byParty.R} Republican${B.length - byParty.D - byParty.R ? ` · ${B.length - byParty.D - byParty.R} other` : ""}</dd></div>
      <div><dt>Oldest in service</dt><dd>${esc(longest.nm)} — ${service(longest, G.n.q)} quarters</dd></div>
      <div><dt>Most recent appointment</dt><dd>${esc(newest.nm)}${appointedQ(newest) != null ? `, ${qlab(appointedQ(newest))}` : ""}</dd></div>
      <div><dt>Oldest age</dt><dd>${esc(oldest.nm)}, ${jAge(oldest)}</dd></div></dl>`;
  }
  function viewSuccession(lv) {
    const comp = composition(lv), vac = G.ct.vac.filter(v => v.lv === lv);
    return `<div class="cv cv-E" data-cv-view="E">
      ${jurisdiction(lv)}
      <header class="cv-E-mast"><div><small>The institution · ${esc(qlab(G.n.q))}</small><h2>Seats and succession</h2>
        <p>The court is nine seats, not a mood. Each seat has an appointer, a date and a holder; vacancies are what change the bench, and the chamber is what fills them.</p></div>
        <div class="cv-E-count"><b>${comp.sitting}<span>/${comp.total}</span></b><small>seats filled</small></div></header>
      <div class="cv-E-grid"><div class="cv-E-main"><section class="cv-panel"><header class="cv-head"><h3>${I("people", 14)} The seats in order</h3><span>${vac.length} vacant</span></header>${seatTimeline(lv)}</section></div>
        <aside class="cv-E-side">${successionFacts(lv)}
          <section class="cv-panel"><header class="cv-head"><h3>${I("clock", 14)} Vacancy clock</h3><span>${vac.length} open</span></header>
            ${vac.length ? vac.map(v => `<div class="cv-vac-row"><b>Seat ${v.i + 1}</b><small>open since ${qlab(v.q)} — ${Math.max(0, G.n.q - v.q)} quarters</small><span>${nominees(lv).some(n => n.seat === v.i) ? "nominee pending" : "no nominee"}</span></div>`).join("") : `<p class="cv-lead">No seat is open. The bench holds its median until a justice leaves or dies.</p>`}</section>
          ${nominationPanel(lv, "full")}
          <section class="cv-panel"><header class="cv-head"><h3>${I("laws", 14)} Pending cases</h3><span>${open(lv).length}</span></header>${open(lv).length ? open(lv).map(c => docketRow(c, CTC === c.id)).join("") : `<p class="cv-note">No cases pending.</p>`}</section></aside></div></div>`;
  }

  // ---------------------------------------------------------------- F: doctrine atlas
  function claimAreas(lv) {
    const all = G.ct.cs.filter(c => c.lv === lv), pr = precedents(lv);
    return Object.keys(CLAIM).map(k => {
      const cases = all.filter(c => c.claim === k), dec = cases.filter(c => c.st === "closed");
      const prec = pr.filter(p => p.claim === k);
      return {
        k, name: CLAIM[k][0], question: CLAIM[k][1],
        total: cases.length, pending: cases.filter(c => c.st !== "closed").length,
        struck: prec.filter(p => p.dir === "struck").length, upheld: prec.filter(p => p.dir === "upheld").length,
        last: prec[prec.length - 1], decisions: dec.length
      };
    }).sort((a, b) => (b.total - a.total) || (b.upheld + b.struck - a.upheld - a.struck));
  }
  function viewAtlas(lv) {
    const areas = claimAreas(lv), pr = precedents(lv);
    const hottest = areas.filter(a => a.total).slice(0, 3).map(a => a.name);
    return `<div class="cv cv-F" data-cv-view="F">
      ${jurisdiction(lv)}
      <header class="cv-F-mast"><div><small>Doctrine · ${esc(qlab(G.n.q))}</small><h2>Atlas of claims</h2>
        <p>The same court, read by area of law rather than by case. Each lode is a question the constitution asks: how often it has been litigated here, how the court has held, and what is waiting.</p></div>
        <div class="cv-F-fact"><small>Most litigated</small><b>${hottest.length ? esc(hottest.join(" · ")) : "nothing filed yet"}</b><span>${pr.length} precedents on record</span></div></header>
      <div class="cv-F-grid">${areas.map(a => {
        const tot = a.struck + a.upheld, s = tot ? a.struck / tot * 100 : 0;
        return `<article class="cv-lode ${a.total ? "" : "quiet"}">
          <header><h3>${esc(a.name)}</h3><span>${a.total} case${a.total === 1 ? "" : "s"}</span></header>
          <p class="cv-lode-q">${esc(a.question)}</p>
          <div class="cv-lode-bar${tot ? "" : " empty"}" aria-hidden="true"><i class="s" style="width:${tot ? s : 0}%"></i><i class="u" style="width:${tot ? 100 - s : 0}%"></i></div>
          <dl><div><dt>Upheld</dt><dd>${a.upheld}</dd></div><div><dt>Struck</dt><dd>${a.struck}</dd></div><div><dt>Pending</dt><dd>${a.pending}</dd></div></dl>
          <p class="cv-lode-last">${a.last ? `Last: ${esc(a.last.t)} <small>${a.last.tier === 2 ? "Supreme Court" : "appeals court"} · ${qlab(a.last.q)}</small>` : "No precedent in this area."}</p>
          ${a.total ? `<button class="s" onclick="CTC=${(G.ct.cs.filter(c => c.lv === lv && c.claim === a.k && c.st !== "closed")[0] || G.ct.cs.filter(c => c.lv === lv && c.claim === a.k)[0] || {}).id || "null"};render()">Open a case</button>` : ""}
        </article>`;
      }).join("")}</div>
      <div class="cv-F-foot"><section class="cv-panel"><header class="cv-head"><h3>${I("quill", 14)} Precedent timeline</h3><span>${pr.length}</span></header>
        ${pr.length ? `<ol class="cv-timeline">${pr.slice().reverse().slice(0, 10).map(p => `<li><span class="cv-tl-q">${qlab(p.q)}</span><span class="pill ${p.dir === "struck" ? "bad" : "good"}">${p.dir === "struck" ? "struck" : "upheld"}</span><b>${esc(CL(p.claim)[0])}</b><small>${esc(p.t)}</small></li>`).join("")}</ol>` : `<p class="cv-note">No precedent has been recorded in this court.</p>`}</section>
        ${decisionBlock(lv)}</div></div>`;
  }

  function html(dir, lv) {
    const level = lv || CTV || "F";
    if (dir === "A") return viewBench(level);
    if (dir === "B") return viewCasebook(level);
    if (dir === "C") return viewStrategy(level);
    if (dir === "D") return viewLedger(level);
    if (dir === "E") return viewSuccession(level);
    if (dir === "F") return viewAtlas(level);
    throw new Error("unknown Courts direction " + dir);
  }
  function render(dir) {
    const host = typeof document !== "undefined" && document.querySelector ? document.querySelector("main.view") : null;
    if (!host) return false;
    host.innerHTML = html(dir);
    host.setAttribute("data-cv", dir);
    return true;
  }
  const P = { render, html, dirs: ["A", "B", "C", "D", "E", "F"], screen: "Courts" };
  P.labels = {
    A: "the courtroom: the room, the nine seats and the chief, with the docket as a rail",
    B: "a casebook: one case on file with an index and the court's record",
    C: "a strategy desk: composition map, case pipeline and confirmation arithmetic",
    D: "a chronological docket ledger with a term summary and precedent register",
    E: "seat-by-seat succession: who holds each seat, who appointed them, who is next",
    F: "an atlas of claim areas: litigation, holdings and pending cases by area of law"
  };
  if (typeof window !== "undefined") window.COURTPROTO = P;
  if (typeof module !== "undefined" && module.exports) module.exports = P;
})();
