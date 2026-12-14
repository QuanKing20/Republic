"use strict";
// REPUBLIC VISUAL STUDIO — representative gameplay, measured, in one page.
//
// The owner reviews art in a gallery: a painting on a dark page, next to a number. That is not where the art lives. A
// painted room is seen inside the editorial banner, under a caption, behind a scrim, below a dark bar. A portrait is seen
// at 96 px in a grid. The gallery can say a frame is good; it cannot say what the game does with it.
//
// This module extends the artwork gallery with three things it did not have:
//
//   1. **Instant access to a real screen.** Nine representative scenarios, each booted from the game's own functions in
//      the shipped `index.html`, served on loopback by the gallery server. One click, no build, no second copy of the
//      interface. The boot code is the same sequence `ingame-art.js` and `game-survey.js` use, so the screen a reviewer
//      looks at is the screen those tools measured.
//   2. **Defect inspection where the game puts the art.** Every scenario names the capture region that `ingame-art.js`
//      recorded, and the row shows that region's readings against the house bounds, including a size-calibrated bound
//      for a region the game draws small.
//   3. **Before and after, with the pair reading.** The corrected frames of the retry stage are shown against the frame
//      they were made from, with the source-pair sharpening delta, so a fix is inspected rather than trusted.
//
// Nothing here is part of the shipped game. The studio serves the game and injects its boot script into the response;
// `index.html` and every file under `src/` stay as they are on disk.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..", "..");

// A story file that needs a decision. The fixture is built through the game's own story constructors, so the screen is
// the one the player gets, not a mock.
const DECISION = `
  G.inbox = []; G.cap = 4; if (!G.ex) exInit();
  const m = members("SH").find(x => !x.P) || members("SH")[0];
  G.sx.st = (G.sx.st || []).filter(s => s.sc !== G.home);
  STY.tst = { gap: 2, scan: () => [], ask: () => ({ t: "Fund the bridge repair", body: "The county needs an answer before the deck reopens.", why: "The bridge carries the school route and the state inspection expires this quarter.", dl: 2, opts: [{ id: "a", l: "Release the highway funds (1 slot)" }, { id: "b", l: "Ask the county to bond the work (1 slot)" }, { id: "c", l: "Refer it to the congressional delegation", lock: "the delegation has no line item" }, { id: "d", l: "Decline to act" }] }), act: () => "The money was released and the work began.", auto: () => "quiet" };
  const s = sxMake("tst", G.home, { p: { k: "p", id: m.id } }, {}, "The deck has been closed for inspection.");
  s.t = "The Maple Street bridge"; sxAsk(s, 0);
`;

// Election night with the count still coming in. Rendering is suppressed while the count is tallied, so the capture is a
// settled night screen and not a frame of the animation.
const NIGHT = `
  G.me.gr = { sig: 10000 }; G.cash = 120;
  const r = render; render = function () { };
  setRun("seat"); campElection(G.camp.yr, [], 0);
  render = r;
  if (G.en) { G.en.t = 1; G.en.seen = 0; }
`;

// The candidacy ladder with the declaration card for the state seat open.
const CANDIDACY = `
  if (typeof CD === "object" && CD) { CD.open = 1; CD.sel = "seat"; }
  if (typeof cdAsk === "function") cdAsk("seat"); else if (typeof cdSel === "function") cdSel("seat");
`;

/**
 * The scenarios. `region` names the capture row in `ingame-faults.json`, so every scenario that shows artwork carries
 * the measurement of the thing it shows. `quarter` is how far the fixture is advanced before the screen is drawn.
 */
const SCENARIOS = [
  { id: "office", label: "Office — the career desk", tab: "Office", role: "legislator", quarter: 9, region: "office",
    purpose: "The painted hero, its caption and the paper around it. This is where a bright painting costs legibility." },
  { id: "legislature", label: "Legislature — a session in progress", tab: "Legislature", role: "legislator", quarter: 9,
    region: "legislature", purpose: "The chamber plan and the bill stages. The only art here is a vector diagram." },
  { id: "elections", label: "Elections — before a filing", tab: "Elections", role: "legislator", quarter: 9,
    region: "elections-portrait", purpose: "The portrait grid at the size the player sees it, not at the size it was painted." },
  { id: "candidacy", label: "Elections — the declaration card", tab: "Elections", role: "legislator", quarter: 9,
    prep: CANDIDACY, region: "elections-portrait", purpose: "The decision to run, with the ladder open over the grid." },
  { id: "election-night", label: "Election night — the count", tab: "Elections", role: "legislator", quarter: 9,
    prep: NIGHT, region: "elections-portrait", purpose: "A count in progress. Dense numbers over dark panels." },
  { id: "stories", label: "Stories — a file that needs a decision", tab: "Stories", role: "legislator", quarter: 9,
    prep: DECISION, region: null, purpose: "A story file with a portrait and four options. The densest reading screen." },
  { id: "press", label: "Press — the lead story", tab: "News", role: "legislator", quarter: 9, region: "press-portrait",
    purpose: "The largest portrait crop in the interface, beside body text." },
  { id: "executive", label: "Executive — the governor's desk", tab: "Executive", role: "governor", quarter: 11,
    region: "executive", purpose: "The governor's powers, under the painted command hero." },
  { id: "courts", label: "Courts — a case on the docket", tab: "Courts", role: "president", quarter: 13,
    region: "courts", purpose: "The court facade and the docket, the darkest painted screen in the game." },
];

const ROLE_SETUP = {
  legislator: 'G.off = 0; syncSeat();',
  governor: 'G.off = 1; syncSeat(); if (typeof setExec === "function") setExec("gov", G.me); G.bud = Math.max(G.bud || 0, OFFB[G.off] || 0);',
  president: 'G.off = 2; syncSeat(); setExec("pres", G.me); G.bud = Math.max(G.bud || 0, (typeof OFFB !== "undefined" && OFFB[2]) || 0);',
};

const byId = (id) => SCENARIOS.find((s) => s.id === id) || null;

/**
 * The boot script for one scenario, as a string that runs in the game's own global scope.
 *
 * It waits for the load event, then starts. `main.js` draws its own opening screen on load, so a script that ran before
 * that would be overwritten; the delay puts the scenario last, which is also why the Playwright tools call the same
 * functions after `waitForFunction`.
 */
function sceneScript(id) {
  const s = byId(id);
  if (!s) return null;
  const q = Number(s.quarter) || 9;
  const setup = ROLE_SETUP[s.role] || ROLE_SETUP.legislator;
  return `(function(){
  function start(){
    try {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < ${q}; i++) tick(1);
      G.en = null; PRO = null; HLP = 0; MNU = 0;
      ${setup}
      ${s.prep || ""}
      tab = ${JSON.stringify(s.tab)}; render();
      document.documentElement.dataset.studioScene = ${JSON.stringify(s.id)};
    } catch (e) {
      document.documentElement.dataset.studioError = (e && e.message) || "the scenario did not boot";
    }
  }
  if (document.readyState === "complete") setTimeout(start, 30);
  else window.addEventListener("load", function(){ setTimeout(start, 30); });
})();`;
}

/**
 * The served scenario page: the shipped `index.html`, a base URL for its relative files, and the boot script.
 *
 * The base is `/game/`, which the gallery server maps to the repository root. A base of `/` would collide with the
 * gallery's own copied images, which also live under `assets/`; separate prefixes mean neither can shadow the other.
 */
function scenePage(id, html) {
  const script = sceneScript(id);
  if (!script) return null;
  const body = String(html);
  if (!/<head[^>]*>/i.test(body) || !/<\/body>/i.test(body)) throw new Error("index.html has no head or body to inject into");
  return body
    .replace(/<head([^>]*)>/i, '<head$1><base href="/game/">')
    .replace(/<\/body>/i, `<script data-studio-scene="${id}">${script}</script></body>`);
}

// ----------------------------------------------------------------------------------------------------------- the section

const kindLabel = (k) => (k === "portrait" ? "portrait" : k === "painting" ? "painted scene" : k === "vector" ? "vector diagram" : "not measured");

/** "upscaleNearest ×1.31": the fault and how far over its bound. A marginal reading is not dressed up as a gross one. */
const severity = (row) => ((row.material || [])
  .map((k) => k + (row.over && row.over[k] ? " ×" + Number(row.over[k]).toFixed(2) : ""))
  .join(", "));

/**
 * The studio section. Every value is copied from a record; the page measures nothing itself.
 *
 * `h` carries the gallery's own helpers (escape, number format, asset copy), so this file never needs the gallery's
 * module state and the gallery never needs to know how a card is drawn.
 */
function studioSection(o) {
  const { base, faults, next, study, judge, ingame, h } = o;
  const { esc, num, kpi, prefButtons, pageAsset } = h;
  const rows = (faults && faults.rows) || [];
  const byScreen = new Map(rows.map((r) => [r.screen, r]));
  const L = [];

  const sessions = SCENARIOS.length;
  const measured = rows.length;
  const faulty = rows.filter((r) => (r.material || []).length).length;
  const retry = ((next || {}).retry || {});
  const fixed = (retry.rows || []).filter((r) => r.verdict === "corrected" || r.verdict === "repainted");
  const scored = ((study || {}).frames || []).filter((f) => (((judge || {}).ensemble || {}).axesByFrame || {})[f.id]);

  L.push(`<div class="kpis">
    ${kpi(String(sessions), "real screens, one click each")}
    ${kpi(String(measured), "art regions measured in place")}
    ${kpi(String(faulty), "regions with a material fault")}
    ${kpi(String(fixed.length), "frames a correction kept")}
    ${kpi(String(scored.length), "scored frames you can vote on")}
  </div>`);
  L.push(`<div class="sub">Each card boots the shipped game through its own functions and opens it on the right screen. The
  boot is the same sequence the measuring tools use, so the screen you look at is the screen the numbers describe. The
  studio runs on this machine only: the gallery server serves <code>index.html</code> and its files read-only.</div>`);

  // ------------------------------------------------ launcher
  L.push('<h3 style="margin:22px 0 8px">Representative screens</h3>');
  L.push('<div class="scenes">');
  for (const s of SCENARIOS) {
    const row = s.region ? byScreen.get(s.region) : null;
    const shot = row ? pageAsset(base, row.full) : null;
    const bad = row ? (row.material || []) : [];
    L.push(`<section class="scene" data-card="${esc(s.id)}">
      <div class="head"><h4>${esc(s.label)}</h4>
        <button type="button" data-scene="${esc(s.id)}" aria-controls="studioLive" aria-pressed="false">Open in the studio</button></div>
      <div class="sub">${esc(s.purpose)}</div>
      ${shot ? `<a href="${esc(shot)}" tabindex="-1"><img loading="lazy" src="${esc(shot)}" alt="The ${esc(s.label)} screen as the game draws it"></a>` : `<div class="empty">No capture yet for this screen. Run <code>ingame-art.js --screens=all</code>.</div>`}
      <div class="meas">${row ? `art region <code>${esc(row.selector || row.screen)}</code>, ${esc(kindLabel(row.kind))}, ${esc(row.short)} px short side.
        ${bad.length ? `<span class="badge bad" style="white-space:normal">${esc(severity(row))}</span>` : `<span class="badge ok">no material fault</span>`}` : "no art region on this screen"}</div>
    </section>`);
  }
  L.push("</div>");
  L.push(`<div class="stage"><iframe id="studioLive" title="The real game, playing the chosen scenario" loading="lazy"
    referrerpolicy="no-referrer"></iframe>
    <p id="studioStatus" role="status" aria-live="polite" class="meas">Nothing loaded. Choose a screen above; the game runs inside this page.</p></div>`);

  // ------------------------------------------------ inspection
  if (rows.length) {
    L.push(`<h3 style="margin:26px 0 8px">Defect inspection, where the game puts the art</h3>
    <div class="sub">The same detectors and the same material classes as the paintings. A region under 160 px is judged
    against the approved paintings <b>resized to that size</b>, so a small crop is compared with a small painting and not
    with a large one. <code>surface</code> is the mean relative luminance of the region; the level in brackets is the 99th
    percentile of the approved paintings of the same class, so a region over it is brighter than the house already is.</div>
    <table><tr><th>screen</th><th>material</th><th class="n">short side</th><th>bound set</th><th class="n">surface (level)</th><th>material faults</th></tr>
    ${rows.map((r) => `<tr><td><code>${esc(r.screen)}</code></td><td>${esc(kindLabel(r.kind))}</td>
      <td class="n">${esc(r.short)}${r.small ? ` <span class="badge">small</span>` : ""}</td>
      <td>${esc(r.boundsFrom || (r.small ? "resized approved" : "approved, full size"))}</td>
      <td class="n"><span class="badge ${r.surfaceBreach ? "bad" : "ok"}">${esc(num(r.luminance, 3))} (${esc(num(r.surfaceLevel, 3))})</span></td>
      <td>${esc(severity(r) || "—")}</td></tr>`).join("")}</table>`);
  }

  // ------------------------------------------------ before and after
  if (fixed.length) {
    L.push(`<h3 style="margin:26px 0 8px">Before and after, with the pair reading</h3>
    <div class="sub">The damaged frame and the frame the correction produced. The pair reading is the same detector on
    both: a corrected frame that <b>added</b> sharpening to clear a fault is refused, so a pair is shown here only when it
    did not. A repaint is a new painting and has no pair.</div>`);
    for (const r of fixed) {
      const before = pageAsset(base, r.source);
      const after = pageAsset(base, (r.correction || {}).file || (r.attempts && r.attempts.length ? r.attempts[r.attempts.length - 1].file : null));
      const pair = (r.correction || {}).paired || null;
      L.push(`<div class="pair"><figure>${before ? `<a href="${esc(before)}"><img loading="lazy" src="${esc(before)}" alt="the damaged frame, before correction"></a>` : ""}<figcaption>before</figcaption></figure>
        <figure>${after ? `<a href="${esc(after)}"><img loading="lazy" src="${esc(after)}" alt="the corrected frame"></a>` : ""}<figcaption>after</figcaption></figure>
        <div class="body"><h4>${esc(r.case)}</h4>
          <div class="meas">verdict <b>${esc(r.verdict)}</b> · control ${esc(num((r.correction || {}).control, 3))} · cleared ${esc(((r.correction || {}).cleared || []).join(", ") || "—")}</div>
          <div class="meas">pair oversharp ${pair ? esc(pair.oversharp > 0 ? "+" + pair.oversharp : String(pair.oversharp)) : "not read"} ·
            halo ${pair ? esc(pair.halo > 0 ? "+" + pair.halo : String(pair.halo)) : "—"} ·
            added ${esc(pair ? (pair.added || []).join(", ") || "nothing" : "n/a (repaint)")}</div>
          <div class="sub">${esc(r.source || "")}</div></div></div>`);
    }
  }

  // ------------------------------------------------ selection
  if (scored.length) {
    const axes = ((judge || {}).ensemble || {}).axesByFrame || {};
    const rank = (f) => { const a = axes[f.id] || {}; return (a.house || 0) + (a.merit || 0) + (a.technical || 0); };
    const top = scored.slice().sort((a, b) => rank(b) - rank(a)).slice(0, 8);
    L.push(`<h3 style="margin:26px 0 8px">Selection — your choice, kept apart from the measurement</h3>
    <div class="sub">The highest-scoring frames from the guidance study, with the studio's three buttons. A vote is kept in
    this browser and exported as <code>owner-preference.json</code>; <code>art_prefs.py</code> joins it to the axes and
    separates a rejection the measurements also explain from one they do not. The order is a measurement. Your choice is
    not.</div>
    <div class="grid">${top.map((f) => {
      const img = pageAsset(base, f.file);
      const a = axes[f.id] || {};
      return `<section class="card"><div class="shot">${img ? `<a href="${esc(img)}"><img loading="lazy" src="${esc(img)}" alt="candidate ${esc(f.id)}"></a>` : ""}</div>
        <div class="body"><div class="head"><h3>${esc(f.id)}</h3><span class="badge">${esc(f.scene || "")}</span></div>
        <div class="meas">technical ${esc(num(a.technical, 1))} · house ${esc(num(a.house, 1))} · merit ${esc(num(a.merit, 1))} · semantics ${esc(num(a.semantics, 1))}</div>
        ${prefButtons(f.id)}</div></section>`;
    }).join("")}</div>`);
  }

  if (ingame && ingame.summary) {
    const s = ingame.summary;
    L.push(`<div class="sub" style="margin-top:14px">Banner check: ${esc(s.candidates)} candidate(s) painted into the real
    editorial banner at ${esc(ingame.width)} px, worst caption contrast ${esc(num(s.minRatio, 2))}:1, ${esc(s.captionFails)}
    below the floor. Record: <code>QA/screenshots/art-next/ingame/ingame.json</code>.</div>`);
  }
  return L.join("\n");
}

module.exports = { SCENARIOS, ROLE_SETUP, sceneScript, scenePage, studioSection, byId, ROOT };

// A direct run prints the scenarios and proves the injection against the real page, without a browser.
if (require.main === module) {
  try {
    const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const page = scenePage(process.argv[2] || "office", html);
    console.log(JSON.stringify({ scenarios: SCENARIOS.map((s) => s.id), injected: !!page,
      base: /<base href="\/game\/">/.test(page || ""), bytes: (page || "").length }, null, 1));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
