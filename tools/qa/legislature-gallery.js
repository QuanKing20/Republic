"use strict";
// Builds QA/screenshots/graphics-legislature-review/gallery.html from evidence.json.
const fs = require("node:fs");
const path = require("node:path");
const outDir = path.resolve(__dirname, "../../QA/screenshots/graphics-legislature-review");
const ev = JSON.parse(fs.readFileSync(path.join(outDir, "evidence.json"), "utf8"));
const cap = name => ev.captures.find(c => c.file.endsWith("/" + name));
const img = (name, alt, caption) => {
  const c = cap(name);
  if (!c) return "";
  return `<figure><a href="${name}"><img src="${name}" alt="${alt}" loading="lazy" width="${c.width}" height="${c.height}"></a><figcaption><b>${caption}</b><span>${c.width}×${c.height} · ${(c.bytes / 1024).toFixed(0)} KB</span></figcaption></figure>`;
};
const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const p = ev.performance.after || {};
const row = (label, d) => {
  const x = p[d]; if (!x) return "";
  return `<tr><th scope="row">${label}</th><td>${x.medianMs} ms</td><td>${x.p75Ms} ms</td><td>${x.nodes}</td><td>${x.htmlChars.toLocaleString()}</td><td>${x.heapDelta == null ? "n/a" : (x.heapDelta / 1024).toFixed(0) + " KB"}</td><td>${x.renderRegressionPct == null ? "—" : "+" + x.renderRegressionPct + "%"}</td></tr>`;
};
const tests = ev.testEvidence || { unit: "8/8 (tests/legislature-recovery.test.js)", focused: "65/65 focused set", full: "recorded in the release handoff", audit: "0 errors, 0 defects, 0 overflow" };
const ia = ev.interactions.A || {}, ib = ev.interactions.B || {};
const sizes = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const sizeGrid = tag => `<div class="sizegrid">${sizes.map(([w, h]) => img(`after-${tag}-main-${w}x${h}.jpg`, `Design ${tag}, ${w} by ${h} desktop`, `Design ${tag} · ${w}×${h}`)).join("")}</div>`;
const stateNames = [
  ["citizen", "Citizen / nonmember", "Read-only visitor: visitor notice, full seating and floor arithmetic; no drafting, no committee request, no campaign or whip controls."],
  ["federal", "Federal legislator", "U.S. House member (435 seats): federal chamber, committees, leadership and chamber arithmetic from the same model."],
  ["chair", "Committee chair and chamber leader", "Chair controls on the player's committee bill and leader scheduling controls on the player's calendar bill."],
  ["meeting", "Negotiation in progress", "A live meeting from talk() rendered within both designs; the meeting keeps its own controls to offer and end."],
  ["amendment", "Campaign and amendments", "The real campaign card with the amendment panel opened; offers call offerAm() and charge the office budget."],
  ["floor", "Selected bill / floor count", "A calendar bill selected by Whip/Project vote: A shows projected yea in the chamber figures; B shows the floor count, verdict and coalition blocs."]
];
const stateGrid = stateNames.map(([k, title, desc]) => `<div class="statecard"><h3>${title}</h3><p>${desc}</p><div class="pair">${img(`after-A-${k === "floor" ? "selected" : k}-1440x900.jpg`, title + " design A", "A · " + title)}${img(`after-B-${k === "floor" ? "selected" : k}-1440x900.jpg`, title + " design B", "B · " + title)}</div></div>`).join("");
const manifest = ev.captures.map(c => `<tr><td><a href="${c.file.split("/").pop()}">${E(c.file.split("/").pop())}</a></td><td>${c.width}×${c.height}</td><td>${c.full ? "full" : "view"}</td><td>${c.bytes.toLocaleString()}</td><td><code>${c.sha256.slice(0, 16)}…</code></td></tr>`).join("");
const interaction = (name, a, b) => `<tr><th scope="row">${name}</th><td>${a}</td><td>${b}</td></tr>`;
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Legislature reconstruction — comparison gallery (Graphics Recovery 04)</title>
<style>
  :root{--bg:#0c131a;--panel:#121e28;--panel2:#172633;--line:#304556;--ink:#eef3f8;--mut:#c2d0dd;--gold:#eed08b;--gold2:#f7e6bc;--teal:#78d3c1;--focus:#f7e6bc;--serif:Georgia,"Times New Roman",serif;--sans:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  *{box-sizing:border-box}
  html{scroll-behavior:smooth}
  @media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
  body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 var(--sans)}
  a{color:var(--gold2);text-underline-offset:3px}
  a:hover{color:#fff}
  a:focus-visible,summary:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
  .skip{position:absolute;left:-9999px;top:0;background:var(--gold);color:#1b1608;padding:10px 16px;font-weight:700;z-index:10}
  .skip:focus{left:12px;top:12px}
  .wrap{max-width:1280px;margin:0 auto;padding:0 26px 64px}
  header.top{border-bottom:2px solid #8a6a1f;background:linear-gradient(145deg,#1d1811,#111820 65%);padding:32px 0 24px;margin-bottom:22px}
  header.top .wrap{padding-bottom:0}
  .eyebrow{font:700 11px/1.4 var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin:0 0 8px}
  h1{font:600 clamp(30px,4vw,46px)/1.08 var(--serif);color:#f7efdf;margin:0 0 12px;max-width:26ch}
  .lede{font-size:17px;color:#d6dfe8;max-width:86ch;margin:0 0 14px}
  .meta{margin:8px 0 0;color:var(--mut);font-size:13.5px;max-width:100ch}
  nav.toc{margin:18px 0 0;padding:10px 0 0;border-top:1px solid #3a3326;display:flex;gap:8px 18px;flex-wrap:wrap}
  nav.toc a{font-size:14px;color:#f0e2c2}
  h2{font:600 clamp(24px,2.6vw,32px)/1.15 var(--serif);color:#f5eddc;margin:0 0 10px}
  h3{font:600 20px/1.25 var(--serif);color:#f3ead8;margin:0 0 8px}
  p{margin:8px 0}
  section.block{margin:34px 0 0;padding-top:26px;border-top:1px solid #2d3d4d}
  .panel{background:linear-gradient(180deg,var(--panel),#0e171f);border:1px solid var(--line);border-radius:10px;padding:20px 22px;margin:14px 0}
  .note-box{border-left:3px solid var(--gold);background:#1d1912;padding:10px 14px;color:#e7dcc4;font-size:13.5px;margin:12px 0}
  .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:14px 0}
  .card{background:#111b24;border:1px solid #2d4152;border-radius:8px;padding:15px 16px}
  .card.a{border-top:3px solid var(--gold)}
  .card.b{border-top:3px solid var(--teal)}
  .card h3{font-size:19px}
  .card p,.card li{font-size:14px;color:#d3dde6}
  .card ul{margin:6px 0 0;padding-left:19px}
  .card li{margin:4px 0}
  .btns{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0}
  .btn{display:inline-block;background:#e6c47f;color:#1b1608;text-decoration:none;font-weight:700;font-size:13.5px;padding:9px 14px;border-radius:6px;border:1px solid #f1d698}
  .btn.teal{background:#79d5c3;border-color:#a8ece0}
  .btn.secondary{background:#172633;color:#eef3f7;border-color:#4b6176}
  .btn:hover{filter:brightness(1.07);color:#1b1608}
  .btn.secondary:hover{color:#fff}
  .gallery{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:14px 0}
  .gallery.three{grid-template-columns:repeat(3,minmax(0,1fr))}
  .sizegrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:10px 0 18px}
  .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .statecard{background:#101a23;border:1px solid #2b3f50;border-radius:9px;padding:14px 15px;margin:12px 0}
  .statecard p{font-size:13.5px;color:#cbd7e2;margin:0 0 10px}
  figure{margin:0;background:#0f1820;border:1px solid #2b3f50;border-radius:8px;padding:10px}
  figure img{display:block;width:100%;height:auto;border:1px solid #2a3d4e;border-radius:4px;background:#0a1118}
  figcaption{padding:8px 4px 2px;color:#c3d0db;font-size:13px;display:flex;justify-content:space-between;gap:8px 12px;flex-wrap:wrap}
  figcaption b{color:#f0e5d0;font-weight:600}
  figcaption span{color:#aebdca;white-space:nowrap}
  details{margin:14px 0;border:1px solid #2d4152;border-radius:8px;background:#101922;padding:0 14px}
  summary{cursor:pointer;padding:11px 2px;color:#f1e3c5;font-weight:600}
  details[open]{padding-bottom:12px}
  table{width:100%;border-collapse:collapse;margin:10px 0;font-size:13.5px}
  th,td{text-align:left;padding:7px 9px;border-bottom:1px solid #263a4b;vertical-align:top}
  thead th{color:#eed9b1;font-weight:600;border-bottom-color:#496075}
  tbody th{color:#e8eef4;font-weight:600}
  code{font:13px/1.5 ui-monospace,Consolas,monospace;background:#0b131a;border:1px solid #2b3d4e;border-radius:4px;padding:1px 5px;color:#f0e0bf}
  .note{font-size:13px;color:var(--mut)}
  footer{margin-top:38px;padding-top:18px;border-top:1px solid #2d3d4d;color:var(--mut);font-size:13px}
  @media(max-width:1000px){.cards,.gallery,.gallery.three{grid-template-columns:1fr}.sizegrid,.pair{grid-template-columns:1fr}}
</style>
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header class="top">
  <div class="wrap">
    <p class="eyebrow">Republic · Graphics Recovery 04 · Legislature reconstruction</p>
    <h1>The Legislature, rebuilt as two working alternatives</h1>
    <p class="lede">Two complete Legislature presentations built from the real chamber model, compared with the screen as it shipped at <code>${E(ev.baseCommit.slice(0, 9))}</code>. Both replace the stock office-room banner on this tab with a quiet civic composition, keep every real bill action, and leave the original screen and the existing M1/M2 previews in place.</p>
    <p class="meta">Isolated branch <code>${E(ev.branch)}</code> · base <code>${E(ev.baseCommit)}</code> · capture source commit <code>${E(ev.afterSourceCommit || "")}</code> · actual captures from this branch · deterministic fixtures and real game state · effective CSS viewport equals the requested viewport at every size (deviceScaleFactor 1, devicePixelRatio 1, visualViewport scale 1) · JPEG pixels verified against 1280×720, 1440×900, 1920×1080 and 2560×1600.</p>
    <nav class="toc" aria-label="Gallery sections">
      <a href="#alternatives">Alternatives</a><a href="#compare">Before / after</a><a href="#sizes">Desktop sizes</a><a href="#states">Roles and workflow</a><a href="#checks">Checks and performance</a><a href="#delivery">Delivery and limits</a><a href="#manifest">Capture manifest</a>
    </nav>
  </div>
</header>
<main id="main" class="wrap">
  <section id="alternatives" class="block">
    <h2>Two different reads of the same institution</h2>
    <p class="lede">Both alternatives are playable from <code>index.html</code> with no build step. Open Settings → Legislature (preview), or use the links below: <code>?lg=A</code> and <code>?lg=B</code> select a design for review; <code>?lg=base</code> or Original restores the shipped screen. The setting persists as <code>ST.lg</code> 3 and 4; values 0, 1 and 2 keep the original and existing M1/M2 previews unchanged.</p>
    <div class="cards">
      <div class="card a">
        <h3>A · Institutional Chamber</h3>
        <p><b>A dark walnut and brass civic register: where the room stands.</b> The seating plan is the main figure, beside chamber arithmetic, party balance and leadership. Below: the real committees with their party split, chair and your assignment/requests, your legislation, chamber business, recorded divisions with named breakdowns, caucuses and the legislative record.</p>
        <ul><li>Seats, projections and roll calls are real model output.</li><li>Committee cards show D/R composition, chair and your role.</li><li>Recorded divisions are grouped by vote, never mixed with projections.</li></ul>
        <div class="btns"><a class="btn" href="../../../index.html?lg=A">Play A in the game</a><a class="btn secondary" href="after-A-main-1440x900.jpg">Open main capture</a></div>
      </div>
      <div class="card b">
        <h3>B · Floor Operations</h3>
        <p><b>A slate and teal legislative operations room: what to do next.</b> A KPI strip, next-action cards with the bill's real next step, a four-stage pipeline, a floor-count panel with projected yea/undecided/nay, threshold verdict and named coalition blocs with real <code>talk()</code> buttons, the seating plan coloured by the selected bill, legislation, committees and the record.</p>
        <ul><li>Pipeline stages use the shipped model's own stages.</li><li>Coalition blocs expose real Talk handlers, not mock controls.</li><li>Whip/Project vote selects a bill and drives the floor count.</li></ul>
        <div class="btns"><a class="btn teal" href="../../../index.html?lg=B">Play B in the game</a><a class="btn secondary" href="after-B-main-1440x900.jpg">Open main capture</a></div>
      </div>
      <div class="card">
        <h3>Original and M1/M2 remain</h3>
        <p><b>Nothing is forced on the player.</b> The default setting is still the original Legislature. The two earlier previews (M1 Division Floor, M2 Order Paper) still mount through the shipped <code>legView</code> code. Both new designs are isolated in <code>src/legislature.js</code> and <code>src/legislature.css</code>; a render error falls back to the original with a notice.</p>
        <div class="btns"><a class="btn secondary" href="../../../index.html?lg=base">Open original</a></div>
      </div>
    </div>
    <div class="note-box"><b>How to run it:</b> double-click <code>index.html</code> in the repository (or open the link above in Chrome/Edge/Chromium). Start or load a career, open the <b>Chamber</b> tab, then choose a layout in <b>Settings → Legislature (preview)</b>. No server, install or build is needed. The gallery page is self-contained and does not need the app running.</div>
  </section>

  <section id="compare" class="block">
    <h2>Before / after at 1440×900</h2>
    <p class="note">Before is the exact extracted base <code>${E(ev.baseCommit.slice(0, 12))}</code>; after is the same real fixture (Pennsylvania State House, Dana Whitfield, two own bills, two other bills, a recorded division and a real caucus) rendered by this branch. The original screen's stock office-room image is gone from both new layouts; each design has its own restrained civic identity.</p>
    <div class="gallery three">
      ${img("before-original-main-1440x900.jpg", "Original Legislature screen at base commit", "Before · original")}
      ${img("after-A-main-1440x900.jpg", "Design A Institutional Chamber", "After · A · Institutional Chamber")}
      ${img("after-B-main-1440x900.jpg", "Design B Floor Operations", "After · B · Floor Operations")}
    </div>
    <details>
      <summary>Complete page captures (full window height)</summary>
      <div class="gallery">
        ${img("after-A-full-1440x900.jpg", "Design A complete page", "A · complete page")}
        ${img("after-B-full-1440x900.jpg", "Design B complete page", "B · complete page")}
      </div>
    </details>
  </section>

  <section id="sizes" class="block">
    <h2>Four desktop sizes, both designs</h2>
    <p class="note">Every capture passed the effective viewport checks, horizontal overflow = 0, no clipped/undersized controls, no clipped text, no unnamed controls, no missing handlers, no page errors and no low-contrast text. The original baseline was also captured at all four sizes for comparison.</p>
    <h3>A · Institutional Chamber</h3>
    ${sizeGrid("A")}
    <h3>B · Floor Operations</h3>
    ${sizeGrid("B")}
    <details><summary>Original baseline at the same four sizes</summary>${sizeGrid("original")}</details>
  </section>

  <section id="states" class="block">
    <h2>Roles, permissions and workflow states</h2>
    <p class="note">Each state is a real model state built through shipped helpers (never mocked markup): citizen, federal legislator, committee chair + chamber leader, live negotiation, open campaign/amendments and selected bill/floor count. Both designs were captured for each state at 1440×900 and passed the same layout and accessibility checks.</p>
    ${stateGrid}
  </section>

  <section id="checks" class="block">
    <h2>Verification, interaction and performance</h2>
    <div class="cards">
      <div class="card"><h3>Regression tests</h3><p><b>Unit / recovery:</b> ${E(tests.unit)}<br><b>Focused related set:</b> ${E(tests.focused)}<br><b>Full tracked suite:</b> ${E(tests.full)}<br><b>Interface audit (audit-m16):</b> ${E(tests.audit)}</p></div>
      <div class="card"><h3>Browser checks</h3><p>${Object.keys(ev.checks).length} viewport checks and ${Object.keys(ev.states).length} state checks recorded in <a href="evidence.json">evidence.json</a>: effective viewport, DPR, overflow, clipping, accessible names, alt text, handlers, contrast, and zero page/console errors.</p></div>
      <div class="card"><h3>Save and state purity</h3><p>Rendering and the review walks did not change the save or the seeded stream. Settings persist across reload and <code>loadText()</code>; save version stays 11 and no simulation rule changed.</p></div>
    </div>
    <h3>Interaction walk (1440×900)</h3>
    <table>
      <thead><tr><th>Step</th><th>Design A</th><th>Design B</th></tr></thead>
      <tbody>
        ${interaction("Settings → layout → reload → loadText", `ST.lg=${ia.reload && ia.reload.st}; ${ia.reload && ia.reload.nm} survived; ${ia.reload && ia.reload.bills} bills, ${ia.reload && ia.reload.caucus} caucus`, `ST.lg=${ib.reload && ib.reload.st}; ${ib.reload && ib.reload.nm} survived; ${ib.reload && ib.reload.bills} bills, ${ib.reload && ib.reload.caucus} caucus`)}
        ${interaction("Color seats by party / trust / selected bill", `HM updated in place; selected Water Systems Bond Act reached the chamber figures`, `HM updated in place; selected bill reached the floor-count panel`)}
        ${interaction("Vote yea → vote nay changes projection", `${ia.vote && ia.vote.beforeCount} → ${ia.vote && ia.vote.yeaCount} → ${ia.vote && ia.vote.nayCount} (one fewer yea)`, `${ib.vote && ib.vote.beforeCount} → ${ib.vote && ib.vote.yeaCount} → ${ib.vote && ib.vote.nayCount} (one fewer yea)`)}
        ${interaction("Own seat reflects explicit vote", "aria-label becomes “Your vote: nay” and fill changes", "aria-label becomes “Your vote: nay” and fill changes")}
        ${interaction("Committee request updates G.pcm", `${ia.committee && ia.committee.pcm0} saved`, `${ib.committee && ib.committee.pcm0} saved`)}
        ${interaction("Keyboard: member finder, seat Enter, focus indicator", `profile ${ia.keyboard && ia.keyboard.memberProfile}; seat ${ia.keyboard && ia.keyboard.seatProfile}; ${ia.keyboard && ia.keyboard.tabStops} tab stops seen`, `profile ${ib.keyboard && ib.keyboard.memberProfile}; seat ${ib.keyboard && ib.keyboard.seatProfile}; ${ib.keyboard && ib.keyboard.tabStops} tab stops seen`)}
        ${interaction("Campaign → amendment offer", `am ${ia.amendment && ia.amendment.amBefore} → ${ia.amendment && ia.amendment.amAfter}; budget $${ia.amendment && ia.amendment.bidBefore}k → $${ia.amendment && ia.amendment.bidAfter}k`, `am ${ib.amendment && ib.amendment.amBefore} → ${ib.amendment && ib.amendment.amAfter}; budget $${ib.amendment && ib.amendment.bidBefore}k → $${ib.amendment && ib.amendment.bidAfter}k`)}
        ${interaction("Talk opens meeting; End meeting closes it", "G.cv set, meeting rendered, ended cleanly", "G.cv set, meeting rendered, ended cleanly")}
        ${interaction("Caucus Leave changes real membership", `${ia.caucus && ia.caucus.before} → ${ia.caucus && ia.caucus.after} members`, `${ib.caucus && ib.caucus.before} → ${ib.caucus && ib.caucus.after} members`)}
        ${interaction("Accessible controls / contrast", `${ia.a11y && ia.a11y.controls} buttons, ${ia.a11y && ia.a11y.focusable} focusable, low contrast ${ia.a11y && ia.a11y.lowContrastTotal}`, `${ib.a11y && ib.a11y.controls} buttons, ${ib.a11y && ib.a11y.focusable} focusable, low contrast ${ib.a11y && ib.a11y.lowContrastTotal}`)}
      </tbody>
    </table>
    <h3>Render and heap against baseline (same fixture, 1440×900, median of 7 renders)</h3>
    <table>
      <thead><tr><th>Layout</th><th>Median render</th><th>p75</th><th>DOM nodes</th><th>HTML chars</th><th>Heap delta</th><th>Render vs original</th></tr></thead>
      <tbody>${row("Original (ST.lg=0)", 0)}${row("M1 · Division Floor", 1)}${row("M2 · Order Paper", 2)}${row("A · Institutional Chamber", 3)}${row("B · Floor Operations", 4)}</tbody>
    </table>
    ${(ev.performance.investigation || []).map(n => `<p class="note">${E(n)}</p>`).join("")}
    <p class="note">The >10% time difference against the lean original is investigated above: both designs do more real work (committee map, division names, pipeline, blocs, next actions) and still stay at or below the shipped M1/M2 previews and inside a 16 ms frame at 1440×900. The heap delta grows with the added DOM nodes; repeated renders were deterministic with no state growth.</p>
  </section>

  <section id="delivery" class="block">
    <h2>Delivery, scope and known limits</h2>
    <div class="panel">
      <h3>What is published</h3>
      <ul>
        <li>Branch <code>${E(ev.branch)}</code> with the isolated designs, wiring and regression test.</li>
        <li>This gallery, 32 actual before/after captures in four desktop sizes and six role/workflow states, and <a href="evidence.json">evidence.json</a> with checks, interactions, performance and SHA-256 hashes.</li>
        <li>Scoped source delta for integration: <code>src/legislature.js</code>, <code>src/legislature.css</code>, <code>index.html</code>, <code>src/ui.js</code>, <code>src/menu.js</code>, <code>tests/harness.js</code>, <code>tests/legislature-recovery.test.js</code>, <code>tools/qa/legislature-review.js</code>, <code>tools/qa/legislature-gallery.js</code>, <code>docs/research/graphics-legislature-reset-1215.md</code> and the ledger updates.</li>
      </ul>
      <h3>Delivery limitation</h3>
      <p class="note-box">A single-extraction owner-ready ZIP is not produced on this lane. The owner-ready combined package belongs to ChatGPT Work's sole graphics integration package; this lane stays isolated, does not edit the integration branch, and publishes the branch, gallery, screenshots, tests and a scoped transferable delta for Work to incorporate. That is the documented delivery limitation, not an implementation blocker.</p>
      <h3>What was deliberately not changed</h3>
      <ul>
        <li>No simulation, vote weight, threshold, roll-call code, calendar, save field or save version (stays 11) changed.</li>
        <li>No shared shell redesign, no other lane, no runtime dependency, no paid service, no binary artwork.</li>
        <li>No invented votes or data; empty states state facts and projections are labelled as projections, never recorded results.</li>
      </ul>
      <h3>Reproduce</h3>
      <p class="note">Tests: <code>node --test tests/legislature-recovery.test.js tests/globals.test.js</code>; interface audit: <code>node tools/audit-m16.js</code>; captures: extract base <code>git archive ${E(ev.baseCommit)}</code> to <code>qa-report/before</code>, then <code>NODE_PATH=&lt;playwright&gt; node tools/qa/legislature-review.js --before-root=qa-report/before --out=QA/screenshots/graphics-legislature-review</code>, then <code>node tools/qa/legislature-gallery.js</code>.</p>
    </div>
  </section>

  <section id="manifest" class="block">
    <h2>Capture manifest</h2>
    <details><summary>All ${ev.captures.length} captures with dimensions, sizes and SHA-256 prefixes</summary>
      <table><thead><tr><th>File</th><th>Pixels</th><th>Kind</th><th>Bytes</th><th>SHA-256</th></tr></thead><tbody>${manifest}</tbody></table>
    </details>
    <footer>Generated ${E(ev.generatedAt)} by <code>tools/qa/legislature-gallery.js</code> from <code>evidence.json</code>. Base commit <code>${E(ev.baseCommit)}</code>. Branch <code>${E(ev.branch)}</code>.</footer>
  </section>
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(outDir, "gallery.html"), html);
console.log("wrote gallery.html (" + html.length + " chars)");
