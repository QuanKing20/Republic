"use strict";
// OWNER-REVIEW GALLERY — one page for the visual work that is waiting on a person.
//
//   node tools/qa/art-director/artwork-lab-gallery.js [--dir=<source root>] [--out=<gallery dir>] [--serve[=port]]
//
// `--serve` builds the page and then serves this folder on 127.0.0.1 (port 8017 unless given), which is the one command
// a reviewer needs: `npm run art:review`.
//
// `--fixture=<dir>` is the same as `--dir` and exists for the tests: it reads a temporary tree that holds the three records
// and a handful of one-pixel images, so a test never touches a real capture.
//
// Three kinds of work sit in this repository at once, and each one has its own record and its own folder:
//
//   courts      QA/screenshots/courts-directions/comfort.json     fourteen design directions for the Courts screens,
//                                                                  one rejected by the comfort gate, none selected
//   laws        QA/screenshots/game-lines/directions.json         the shipped page and three layouts for the thinnest
//                                                                  workspace
//   artwork     QA/screenshots/artwork-lab/artwork-lab.json       candidates from the GPU artwork lab, with the numbers
//                                                                  and the robot decision that put each one there
//
// The page measures nothing. Every number is copied from a record; a value that is absent is printed as an em dash rather
// than guessed. It cannot choose a direction, approve a painting or reject a law layout: it puts the evidence for three
// decisions in one place so the owner can make them in one sitting.
//
// A source that is not on disk yet renders a stated panel, not a broken page. After the page is written every src and
// href is resolved against the gallery folder; a link to a file that is not there fails the build, because a page that
// shows a broken image is worse than a page that refuses to build.

const fs = require("fs");
const http = require("http");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..", "..");

const COURTS = "QA/screenshots/courts-directions/comfort.json";
const LAWS = "QA/screenshots/game-lines/directions.json";
const ART = "QA/screenshots/artwork-lab/artwork-lab.json";
// The refinement campaign over the three weakest paintings. Same record shape family, one extra file, so the
// owner gets every pending visual decision on one page and one command.
const REFINE = "QA/screenshots/art-refinement/refinement.json";

const arg = (n) => {
  const a = process.argv.find((x) => x.startsWith("--" + n + "="));
  return a ? a.slice(n.length + 3) : null;
};

/** Present with or without a value: `--serve` and `--serve=8017` both count. */
const flag = (n) => {
  const a = process.argv.find((x) => x === "--" + n || x.startsWith("--" + n + "="));
  return a ? (a.includes("=") ? a.slice(a.indexOf("=") + 1) : "") : null;
};

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const dash = (v) => (v == null || v === "" || (typeof v === "number" && !isFinite(v)) ? "—" : v);
const num = (v, d = 3) => (v == null || !isFinite(v) ? "—" : Number(v).toFixed(d));
const pct = (v) => (v == null || !isFinite(v) ? "—" : (v * 100).toFixed(v < 0.01 ? 2 : 1) + " %");
const short = (r) => (r ? String(r).slice(0, 8) : "—");

const readJSON = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch (e) {
    return null;
  }
};

const CSS = `
:root{--bg:#0d1218;--panel:#141c25;--panel2:#101821;--ink:#dfe7ef;--dim:#9cabb9;--line:#26313d;--gold:#d8b874;
--ok:#7fb98a;--warn:#e2b25a;--bad:#e4776b;--info:#7fa9d8}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 ui-sans-serif,system-ui,"Segoe UI",Roboto,sans-serif}
header.p{border-bottom:1px solid var(--line);padding:22px 30px 16px;background:linear-gradient(180deg,#131c26,#0d1218)}
h1{margin:0 0 4px;font:600 22px/1.25 ui-serif,Georgia,serif;letter-spacing:.01em;color:#f0e6d2}
h2{margin:34px 30px 10px;font:600 18px/1.3 ui-serif,Georgia,serif;color:#efe6d6;scroll-margin-top:64px}
h3{margin:0 0 6px;font:600 14px/1.35 ui-sans-serif,system-ui;letter-spacing:.02em;color:#e8dfcf}
main{padding:0 30px 60px}
.sec{padding:0 0 4px}
.sub{color:var(--dim);font-size:13.5px;max-width:108ch}
a{color:#cfe0f2;text-decoration:none;border-bottom:1px solid #33465a}
a:hover{border-bottom-color:#7fa9d8}
nav.top{position:sticky;top:0;z-index:5;display:flex;gap:8px;flex-wrap:wrap;padding:9px 30px;
background:rgba(13,18,24,.94);border-bottom:1px solid var(--line);backdrop-filter:blur(4px)}
nav.top a{border:1px solid var(--line);border-radius:5px;padding:5px 11px;font-size:13px;background:#111922}
nav.top a.on{border-color:#4a5f77;background:#182432;color:#f0e6d2}
.strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:10px;margin:18px 0 6px}
.kpi{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:10px 12px}
.kpi b{display:block;font:600 21px/1.2 ui-sans-serif;color:#f2ead9}
.kpi small{color:var(--dim);font-size:11.5px;text-transform:uppercase;letter-spacing:.07em}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:16px;padding:0}
.card{background:var(--panel);border:1px solid var(--line);border-radius:9px;overflow:hidden;display:flex;flex-direction:column}
.card .shot{background:#070a0d;border-bottom:1px solid var(--line)}
.card .shot img{display:block;width:100%;height:auto}
.card .body{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px}
.head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.head h3{margin:0;font-size:15.5px;color:#f1e7d5}
.badge{font:600 10.5px/1 ui-sans-serif;letter-spacing:.08em;text-transform:uppercase;border-radius:3px;padding:4px 6px;
border:1px solid var(--line);color:var(--dim);white-space:nowrap}
.badge.ok{color:#a9d6b4;border-color:#2f4a37;background:#152318}
.badge.warn{color:#f0d39a;border-color:#5a482a;background:#2a2317}
.badge.bad{color:#f0b0a8;border-color:#5a3230;background:#2a1715}
.badge.info{color:#bcd6ef;border-color:#2c4257;background:#16222c}
.badge.ref{color:#d8c3ee;border-color:#463a58;background:#211a2b}
.note{color:var(--dim);font-size:13px;margin:0}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--dim);font-weight:600;font-size:11.5px;text-transform:uppercase;letter-spacing:.06em}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.meas{color:#a9b7c6;font-size:12px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;word-break:break-word}
.empty{background:var(--panel2);border:1px dashed var(--line);border-radius:8px;padding:16px 18px;margin:14px 0}
.empty b{color:#f0d39a}
details{background:var(--panel2);border:1px solid var(--line);border-radius:6px;padding:8px 10px}
details summary{cursor:pointer;color:var(--dim);font-size:12.5px}
details p{margin:8px 0 0;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;color:#b9c6d3;word-break:break-word}
.flagged{box-shadow:inset 3px 0 0 var(--warn)}
.rejected{box-shadow:inset 3px 0 0 var(--bad)}
.dropped{box-shadow:inset 3px 0 0 var(--ok)}
.legend{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin:14px 0}
.legend div{background:var(--panel2);border:1px solid var(--line);border-left:3px solid var(--line);border-radius:6px;
padding:9px 12px;font-size:13px;color:#c8d4e0}
.legend .courts{border-left-color:#7fa9d8}.legend .laws{border-left-color:#d8b874}.legend .art{border-left-color:#7fb98a}
footer{margin:36px 30px 0;padding-top:12px;border-top:1px solid var(--line);color:var(--dim);font-size:12.5px}
code{background:#0a1016;border:1px solid var(--line);border-radius:3px;padding:1px 4px;font-size:12.5px}
`;

function page({ title, nav, body, footer }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>${CSS}</style></head>
<body><header class="p"><h1>${esc(title)}</h1>
<div class="sub">Pending visual work in one place: the Courts directions, the Laws layouts and the artwork candidates. Every number is copied from a record. Nothing on this page chooses, approves or rejects.</div>
</header>${nav}<main>${body}</main><footer>${footer}</footer></body></html>
`;
}

/** Resolve a path recorded in a JSON file to the file on disk, or null when it is not there. */
function resolveImage(base, p) {
  if (!p) return null;
  // The artwork record names its frames by file name, because they sit in the record's own folder.
  // Without that folder a bare name resolves nowhere and every card becomes a broken link.
  const cands = [
    path.resolve(base, p),
    path.resolve(ROOT, p),
    path.resolve(path.dirname(path.resolve(base, ART)), p),
    path.resolve(path.dirname(path.resolve(base, REFINE)), p),
    path.resolve(p),
  ];
  for (const c of cands) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  return null;
}

/** A relative link from the gallery folder to an absolute path. */
function rel(galleryAbs, abs) {
  return path.relative(galleryAbs, abs).split(path.sep).join("/");
}

function notCaptured(kind, file, how) {
  return `<div class="empty"><b>${esc(kind)}: not captured yet.</b>
  <div class="sub" style="margin-top:6px">This page looks for <code>${esc(file)}</code>. ${esc(how)}</div></div>`;
}

// ----------------------------------------------------------------------------------------------------------- sources
function loadSources(base) {
  const courts = readJSON(path.join(base, COURTS));
  const laws = readJSON(path.join(base, LAWS));
  const art = readJSON(path.join(base, ART));
  const refine = readJSON(path.join(base, REFINE));
  return { courts, laws, art, refine };
}

// ------------------------------------------------------------------------------------------------------------ courts
function courtsSection(galleryAbs, base, courts) {
  if (!courts) {
    return notCaptured(
      "Courts directions",
      COURTS,
      "Run node tools/qa/art-director/courts-visual.js, which writes comfort.json beside the captures."
    );
  }
  const dirs = courts.directions || [];
  const shipped = dirs.find((d) => d.variant === "shipped") || null;
  const rows = dirs.filter((d) => d.variant !== "shipped");
  const rejected = rows.filter((d) => d.competitive === false);
  // A direction that failed the gate is listed once, under its own heading, so it cannot be mistaken for a candidate.
  const pending = rows.filter((d) => d.competitive !== false);
  const L = [];
  L.push(`<div class="strip">
    ${kpi(rows.length, "directions")}${kpi(pending.length, "pass the gate")}
    ${kpi(rejected.length, "rejected by the gate")}${kpi(num(courts.summary && courts.summary.meanPairSsim, 3), "mean pair SSIM")}
    ${kpi(dash(courts.summary && courts.summary.distinctPairs), "pairs judged distinct")}
  </div>`);
  L.push(`<div class="sub">Revision <code>${esc(short(courts.revision))}</code>. The reference is the shipped Courts page below, kept for
    comparison and never replaced by this lane. Gate: near-white ≤ ${esc(pct(courts.gate && courts.gate.bright95))},
    mean luminance ≤ ${esc(num(courts.gate && courts.gate.meanLum, 2))}, dark ground ≥ ${esc(pct(courts.gate && courts.gate.dark15))},
    contrast ≥ ${esc(num(courts.gate && courts.gate.contrast, 1))}:1. A rejected direction is shown with its reason, not hidden.</div>`);

  if (shipped) L.push(`<h3 style="margin:16px 0 8px">Reference: the shipped page</h3>${courtsCard(galleryAbs, base, shipped, true)}`);

  L.push(`<h3 style="margin:22px 0 8px">Directions waiting for a decision</h3><div class="grid">`);
  for (const d of pending) L.push(courtsCard(galleryAbs, base, d, false));
  L.push(`</div>`);

  if (rejected.length) {
    L.push(`<h3 style="margin:22px 0 8px">Rejected by the comfort gate</h3><div class="grid">`);
    for (const d of rejected) L.push(courtsCard(galleryAbs, base, d, false, true));
    L.push(`</div>`);
  }
  L.push(`<div class="sub" style="margin-top:14px">${esc(courts.note || "")}</div>`);
  return L.join("\n");
}

function courtsCard(galleryAbs, base, d, isRef, isRejected) {
  const img = resolveImage(base, d.file);
  const src = img ? rel(galleryAbs, img) : d.file;
  return `<section class="card ${isRef ? "" : isRejected ? "rejected" : ""}">
    <div class="shot"><a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(d.variant)} archive page"></a></div>
    <div class="body">
      <div class="head"><h3>${esc(d.variant)}</h3>
        ${isRef ? `<span class="badge ref">reference</span>` : `<span class="badge info">pending</span>`}
        ${isRejected ? `<span class="badge bad">rejected</span>` : `<span class="badge ok">gate passed</span>`}
      </div>
      <table><tr><th class="n">mean lum</th><th class="n">near-white</th><th class="n">dark ground</th><th class="n">defects</th><th class="n">controls</th></tr>
      <tr><td class="n">${num(d.mean)}</td><td class="n">${pct(d.bright95)}</td><td class="n">${pct(d.dark15)}</td>
      <td class="n">${dash(d.defects)}</td><td class="n">${dash(d.controls)}</td></tr></table>
      ${(d.reasons || []).length ? `<div class="meas">rejected: ${esc(d.reasons.join("; "))}</div>` : ""}
    </div></section>`;
}

// -------------------------------------------------------------------------------------------------------------- laws
function lawsSection(galleryAbs, base, laws) {
  if (!laws) {
    return notCaptured(
      "Laws directions",
      LAWS,
      "Run node tools/qa/art-director/game-directions.js, which writes directions.json beside the captures."
    );
  }
  const screen = (laws.screens || [])[0];
  if (!screen) return notCaptured("Laws directions", LAWS, "The record exists but lists no screen.");
  const shipped = (screen.directions || []).find((d) => d.variant === "shipped");
  const alts = (screen.directions || []).filter((d) => d.variant !== "shipped");
  const L = [];
  L.push(`<div class="strip">
    ${kpi(alts.length, "alternatives")}${kpi(dash(screen.summary && screen.summary.distinctPairs), "distinct pairs")}
    ${kpi(num(screen.summary && screen.summary.meanPairSsim, 3), "mean pair SSIM")}
    ${kpi(screen.summary && screen.summary.competitive ? screen.summary.competitive.length : alts.length, "competitive")}
  </div>`);
  L.push(`<div class="sub">The screen is <code>${esc(screen.screen || laws.screen || "laws")}</code>, the thinnest workspace in the game by
    measurement. Revision <code>${esc(short(laws.record && laws.record.revision))}</code>. Gate: near-white ≤
    ${esc(pct(laws.gate && laws.gate.bright95))}, mean luminance ≤ ${esc(num(laws.gate && laws.gate.meanLum, 2))},
    dark ground ≥ ${esc(pct(laws.gate && laws.gate.dark15))}, and each layout must read as a different composition
    (${esc(laws.gate && laws.gate.distinct)}).</div>`);
  L.push(`<div class="grid">`);
  for (const d of screen.directions || []) L.push(lawsCard(galleryAbs, base, d, d === shipped));
  L.push(`</div>`);

  const pairs = lawPairs(screen, alts);
  L.push(`<h3 style="margin:22px 0 8px">Do the layouts read as different pages?</h3>
    <table><tr><th>layout</th><th>reads against</th><th class="n">SSIM</th><th class="n">hash bits</th><th class="n">histogram</th><th>distinct</th></tr>
    ${pairs.map((p) => `<tr><td>${esc(p.a)}</td><td>${esc(p.b)}</td><td class="n">${num(p.ssim, 4)}</td>
      <td class="n">${dash(p.dhash)}</td><td class="n">${num(p.histogram, 4)}</td>
      <td>${p.distinct ? `<span class="badge ok">yes</span>` : `<span class="badge warn">near duplicate</span>`}</td></tr>`).join("")}
    </table>`);
  L.push(`<div class="sub" style="margin-top:14px">${esc(laws.note || "")}</div>`);
  return L.join("\n");
}

function lawPairs(screen, alts) {
  const recorded = screen.pairs || [];
  if (recorded.length) return recorded;
  // No pair record: state the measurements that do exist rather than inventing distances.
  return alts.map((a) => ({ a: a.variant, b: "shipped", ssim: null, dhash: null, histogram: null, distinct: a.competitive !== false }));
}

function lawsCard(galleryAbs, base, d, isRef) {
  const img = resolveImage(base, d.file);
  const src = img ? rel(galleryAbs, img) : d.file;
  const full = resolveImage(base, d.full);
  const counts = d.counts || {};
  return `<section class="card ${isRef ? "" : "dropped"}">
    <div class="shot"><a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(d.variant)} law workspace"></a></div>
    <div class="body">
      <div class="head"><h3>${esc(d.variant)}</h3>
        ${isRef ? `<span class="badge ref">shipped</span>` : `<span class="badge info">alternative</span>`}
        ${d.competitive === false ? `<span class="badge bad">not competitive</span>` : ""}
        ${full ? `<a href="${esc(rel(galleryAbs, full))}">whole plate</a>` : ""}
      </div>
      <table><tr><th class="n">mean lum</th><th class="n">near-white</th><th class="n">dark ground</th><th class="n">chars</th><th class="n">type steps</th></tr>
      <tr><td class="n">${num(d.luminance && d.luminance.mean)}</td><td class="n">${pct(d.luminance && d.luminance.bright95)}</td>
      <td class="n">${pct(d.luminance && d.luminance.dark15)}</td><td class="n">${dash(d.content && d.content.chars)}</td>
      <td class="n">${dash(d.type && d.type.steps)}</td></tr></table>
      <div class="note">technical ${dash(counts.technical)} · budget ${dash(counts.budget)} · preference ${dash(counts.preference)}</div>
      ${(d.findings || []).length ? `<div class="meas">${esc(d.findings.map((f) => f.code + " (" + f.kind + ")").join(", "))}</div>` : ""}
    </div></section>`;
}

// ------------------------------------------------------------------------------------------------------------ artwork
function artSection(galleryAbs, base, art) {
  if (!art) {
    return notCaptured(
      "Artwork candidates",
      ART,
      "The GPU artwork lab writes this when a batch finishes. Until then this section stays empty on purpose."
    );
  }
  const items = art.items || [];
  const rejected = art.rejected || [];
  const st = art.stability || {};
  const flagged = items.filter((i) => i.decision !== "keep");
  const L = [];
  L.push(`<div class="strip">
    ${kpi(items.length, "candidates")}${kpi(items.filter((i) => i.decision === "keep").length, "kept by the gate")}
    ${kpi(flagged.length, "flagged by a machine")}${kpi(rejected.length, "rejected attempts")}
    ${kpi(num(st.secondsMean, 1) + " s", "mean per image")}${kpi(dash(st.peakReservedMiB) + " MiB", "peak reserved VRAM")}
    ${kpi(dash(st.tempMaxC) + " °C", "peak GPU temperature")}
  </div>`);
  L.push(`<div class="sub">Checkpoint <code>${esc(art.checkpoint && art.checkpoint.path)}</code>
    (${esc(art.checkpoint && art.checkpoint.bytes)} bytes, sha256 <code>${esc(short(art.checkpoint && art.checkpoint.sha256))}</code>).
    ${items.length} candidates in ${esc(dash(st.images))} generated frames, ${esc(dash(st.secondsMax, 1))} s for the slowest.
    ${art.palette || art.anchor ? `House anchor rgb(${esc(((art.palette && art.palette.anchor) || (art.anchor && art.anchor.median) || []).map(x => Number(x).toFixed(3)).join(", "))}): ${esc((art.palette && art.palette.note) || (art.anchor && art.anchor.note) || "")}` : ""}
    ${art.consistency ? `Palette distance from the approved paintings: mean ${esc(num(art.consistency.paletteDistanceMean))}, spread ${esc(num(art.consistency.paletteDistanceSpread))}.` : ""}
    ${art.pairwise ? `${esc(art.pairwise.distinct)} of ${esc(art.pairwise.pairs)} pairs read as different pictures (lowest difference ${esc(num(art.pairwise.minMae))}).` : ""}</div>`);
  L.push(`<div class="legend">
    <div class="art"><b>KEEP</b> — the gate and the reviewer found nothing to repair. That is not an approval: a person still looks.</div>
    <div class="art" style="border-left-color:var(--warn)"><b>REPAIR</b> — the machine found a weakness and generated the candidate again. The row shows the attempt that survived.</div>
    <div class="art" style="border-left-color:var(--bad)"><b>REJECT</b> — the machine could not repair it in the allowed attempts. It stays here with its reason.</div>
  </div>`);
  const ranked = rankArtwork(art);
  L.push(`<div class="sub" style="margin-top:6px"><b>Order.</b> The order below is a <b>control</b>, not an approval: it
    averages six measurements the record already holds — far the palette sits from the approved paintings, the colour
    cast, the contrast spread, the clipped share, the composition balance of the leading third, and the sharpness ratio
    against the house set. Each is scaled so a frame sitting exactly on the record's own floor scores 0.5. The reviewer's
    score is printed beside each card and kept out of the order, because a model score that also ranks its own work
    proves nothing.</div>`);
  L.push(`<div class="sub">Variety: ${ranked.ranVariety
    ? `at most one candidate per direction is shown first, and a frame closer than <code>${NEAR_IDENTICAL}</code> mean
       absolute difference to one already shown is moved down rather than offered as a second choice.`
    : `this record has no <code>pairwise</code> block, so the variety pass did not run and every candidate is ranked.`}</div>`);
  if (!items.length) L.push(`<div class="empty"><b>The record exists but holds no candidate.</b></div>`);
  if (ranked.top.length) {
    L.push(`<h3 style="margin:18px 0 8px">Best of each direction</h3><div class="grid">`);
    for (const r of ranked.top) L.push(artCard(galleryAbs, base, r.item, false, r));
    L.push(`</div>`);
  }
  if (ranked.rest.length) {
    L.push(`<h3 style="margin:22px 0 8px">More candidates — ranked, shown for variety</h3><div class="grid">`);
    for (const r of ranked.rest) L.push(artCard(galleryAbs, base, r.item, false, r));
    L.push(`</div>`);
  }
  if (rejected.length) {
    L.push(`<h3 style="margin:22px 0 8px">Attempts the machine rejected</h3><div class="grid">`);
    for (const it of rejected) L.push(artCard(galleryAbs, base, it, true));
    L.push(`</div>`);
  }
  return L.join("\n");
}

// ------------------------------------------------------------------------------------------ ranking and variety
// The two frames below this difference read as the same picture. The number is the record's own stated floor, used by
// art_lab.py when it reports the pairwise block; the page does not invent a different one.
const NEAR_IDENTICAL = 0.12;

// Fallbacks for a record written before a threshold existed. They are the lane's stated floors, repeated here so the page
// can rank an older record without pretending a threshold was measured when it was not.
const DEFAULT_THRESHOLDS = {
  clipped: 0.05,
  spread: 0.25,
  castAgainstHouse: 0.09,
  paletteAgainstHouse: 0.4,
  thirdsMin: 0.2,
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** A "lower is better" measurement: 0 scores 1, the floor scores 0.5, twice the floor scores 0. */
const below = (v, floor) => (v == null || !isFinite(v) ? null : clamp01(1 - 0.5 * (v / floor)));

/** A "higher is better" measurement: the floor scores 0.5, twice the floor scores 1. */
const above = (v, floor) => (v == null || !isFinite(v) ? null : clamp01(v / (2 * floor)));

/**
 * The independent control score of one candidate, from numbers already in the record.
 *
 * Six parts, equal weight, each in 0..1 with 0.5 at the record's floor:
 *   palette      distance from the approved paintings        below(floor paletteAgainstHouse)
 *   cast         channel gain away from the house white point below(floor castAgainstHouse)
 *   contrast     light-to-dark spread                        above(floor spread)
 *   clipping     share of pure black or white                below(floor clipped)
 *   composition  the leading third's share of edge energy   0.5 at thirdsMin, 1.0 when one third carries everything
 *   sharpness    ratio to the house set's 5th percentile     ratio 1.0 scores 0.5, ratio 2.0 scores 1.0
 *
 * A part the record does not hold is left out of the average and the count of used parts is reported, so a thin record
 * cannot look like a strong one.
 */
function controlScore(item, thresholds) {
  const s = item.scores || {};
  const th = { ...DEFAULT_THRESHOLDS, ...(thresholds || {}) };
  const lead = Array.isArray(s.thirds) ? Math.max(...s.thirds) : s.thirds;
  const parts = {
    palette: below(s.paletteAgainstHouse != null ? s.paletteAgainstHouse : s.paletteDistance, th.paletteAgainstHouse),
    cast: below(s.castAgainstHouse != null ? s.castAgainstHouse : s.cast, th.castAgainstHouse),
    contrast: above(s.spread, th.spread),
    clipping: below(s.clipped, th.clipped),
    composition:
      lead == null ? null : clamp01(0.5 + 0.5 * (lead - th.thirdsMin) / Math.max(1e-6, 1 - th.thirdsMin)),
    sharpness: s.sharpnessVsHouse == null ? null : clamp01(s.sharpnessVsHouse / 2),
  };
  const used = Object.values(parts).filter((v) => v != null);
  const score = used.length ? used.reduce((a, b) => a + b, 0) / used.length : null;
  return { score, parts, used: used.length };
}

/**
 * Rank every kept candidate, then apply the variety rules: the best of each direction first, and nothing that is a
 * near-copy of a candidate already shown. Everything demoted is still on the page, in rank order, so variety does not
 * hide work.
 */
function rankArtwork(art) {
  const thresholds = { ...DEFAULT_THRESHOLDS, ...((art && art.thresholds) || {}) };
  const items = (art && art.items) || [];
  const scored = items
    .map((item) => ({ item, ...controlScore(item, thresholds) }))
    .sort((a, b) => (b.score == null ? -1 : b.score) - (a.score == null ? -1 : a.score))
    .map((r, i) => ({ ...r, rank: i + 1 }));

  const rows = (art && art.pairwise && art.pairwise.rows) || null;
  const ranVariety = !!(rows && rows.length);
  const maeBetween = (a, b) => {
    for (const p of rows || []) {
      if ((p.a === a && p.b === b) || (p.a === b && p.b === a)) return p.mae;
    }
    return null;
  };

  const top = [];
  const rest = [];
  const seenTheme = new Set();
  for (const r of scored) {
    const key = r.item.theme || r.item.id;
    if (seenTheme.has(key)) {
      rest.push(r);
      continue;
    }
    const twin = ranVariety
      ? top.find((t) => {
          const m = maeBetween(t.item.theme || t.item.id, key) ?? maeBetween(t.item.id, r.item.id);
          return m != null && m < NEAR_IDENTICAL;
        })
      : null;
    if (twin) {
      rest.push({ ...r, nearOf: twin.item.id });
      continue;
    }
    seenTheme.add(key);
    top.push(r);
  }
  return { scored, top, rest, ranVariety, thresholds };
}

function refineSection(galleryAbs, base, refine) {
  if (!refine) {
    return notCaptured(
      "Refinement candidates",
      REFINE,
      "Run C:/Users/dquan/Projects/Republic/.venv/Scripts/python.exe tools/gpu/art_refine.py cycle, then ipadapter, dinov3, review and report."
    );
  }
  const items = (refine.candidates || [])
    .map((c) => ({
      id: c.id, theme: c.target, kind: c.method, method: c.method, file: c.file, prompt: c.prompt, seed: c.seed,
      attempt: c.attempt, decision: c.duplicateOf ? "near-copy" : "keep", scores: c.scores, review: c.review,
      control: c.control, duplicateOf: c.duplicateOf,
    }))
    .sort((a, b) => (b.control || 0) - (a.control || 0));
  const bench = refine.bench || {};
  const L = [];
  L.push(`<div class="strip">${kpi(items.length, "candidates")}${kpi(3, "weak paintings targeted")}
    ${kpi(bench.cases ? bench.separated + " / " + bench.cases : "—", "control separations")}
    ${kpi((refine.outcomes && refine.outcomes.nearCopies) || 0, "near-copies demoted")}</div>`);
  L.push(`<div class="sub">The four paintings under 1024 px hold the four weakest places in the asset audit; the three worst were
targeted. Candidates are ordered by the craft control, which is a measurement; the reviewer's verdict sits beside each one.
Reference-guided frames copy the approved painting's look, and sometimes its content: a district office can come back as a
library office. Look at that before you like it. <b>Control separations:</b> ${esc(bench.separated)} of ${esc(bench.cases)}
damaged copies ranked below their own approved painting.</div>`);
  if (refine.methods) {
    L.push(`<table><tr><th>method</th><th class="n">n</th><th class="n">control mean</th><th class="n">reviewer mean</th><th class="n">style to references</th></tr>
      ${Object.entries(refine.methods).map(([m, v]) => `<tr><td>${esc(m)}</td><td class="n">${esc(v.n)}</td><td class="n">${esc(num(v.controlMean))}</td><td class="n">${esc(num(v.reviewMean, 2))}</td><td class="n">${esc(num(v.styleMean))}</td></tr>`).join("")}</table>`);
  }
  L.push(`<div class="grid">`);
  for (const it of items) L.push(artCard(galleryAbs, base, it));
  L.push(`</div>`);
  return L.join("\n");
}

function artCard(galleryAbs, base, it, isRejected, rankRow) {
  const img = resolveImage(base, it.file);
  const src = img ? rel(galleryAbs, img) : it.file;
  const s = it.scores || {};
  const r = it.review || {};
  const cls = it.decision === "keep" && !isRejected ? "dropped" : "flagged";
  const badge = it.decision === "keep" ? "ok" : it.decision === "repair" ? "warn" : "bad";
  const rank = rankRow ? `<span class="badge info">rank ${esc(rankRow.rank)}</span>
    <span class="badge info">control ${esc(num(rankRow.score, 2))}</span>` : "";
  const parts = rankRow && rankRow.parts
    ? `<div class="meas">${Object.entries(rankRow.parts).map(([k, v]) => k + " " + (v == null ? "—" : Number(v).toFixed(2))).join(" · ")}${rankRow.used < 6 ? " · " + rankRow.used + " of 6 parts measured" : ""}${rankRow.nearOf ? " · near-copy of " + rankRow.nearOf : ""}</div>`
    : "";
  return `<section class="card ${cls}">
    <div class="shot"><a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(it.theme)} candidate ${esc(it.id)}"></a></div>
    <div class="body">
      <div class="head"><h3>${esc(it.theme || it.id)}</h3>${rank}<span class="badge ${badge}">${esc(it.decision || "unscored")}</span>
        <span class="badge">${esc(it.kind || "—")}</span>
        ${it.attempt > 0 ? `<span class="badge warn">attempt ${esc(it.attempt)}</span>` : ""}
        <span class="badge">${esc(it.id)}</span>
        ${it.control != null ? `<span class="badge">control ${esc(num(it.control))}</span>` : ""}
        ${it.method ? `<span class="badge">${esc(it.method)}</span>` : ""}
        ${it.duplicateOf ? `<span class="badge warn">near-copy of ${esc(it.duplicateOf)}</span>` : ""}
      </div>
      <table><tr><th class="n">sharpness / house</th><th class="n">lum</th><th class="n">spread</th><th class="n">clipped</th><th class="n">sat</th><th class="n">palette Δ</th><th class="n">lead third</th><th class="n">cast</th></tr>
      <tr><td class="n">${num(s.sharpnessVsHouse != null ? s.sharpnessVsHouse : s.sharpness, 2)}</td><td class="n">${num(s.luminance)}</td><td class="n">${num(s.spread)}</td>
      <td class="n">${pct(s.clipped)}</td><td class="n">${num(s.saturation)}</td><td class="n">${num(s.paletteAgainstHouse != null ? s.paletteAgainstHouse : s.paletteDistance)}</td>
      <td class="n">${esc(Array.isArray(s.thirds) ? num(Math.max(...s.thirds)) : num(s.thirds))}</td><td class="n">${num(s.castAgainstHouse != null ? s.castAgainstHouse : s.cast)}</td></tr></table>
      <div class="note">Review: ${esc(r.model || "none")}${r.score != null ? " scored " + esc(r.score) + " / 5" : ""}${(r.issues || []).length ? " — " + esc(r.issues.join(", ")) : r.model ? " — no defect listed" : ""}</div>
      ${parts}
      ${it.seed != null ? `<div class="meas">seed ${esc(it.seed)}</div>` : ""}
      <details><summary>prompt</summary><p>${esc(it.prompt)}</p></details>
    </div></section>`;
}

const kpi = (b, s) => `<div class="kpi"><b>${esc(b)}</b><small>${esc(s)}</small></div>`;

// ------------------------------------------------------------------------------------------------------------ build
function build({ base, out }) {
  const galleryAbs = path.resolve(out);
  fs.mkdirSync(galleryAbs, { recursive: true });
  const src = loadSources(base);
  const counts = {
    courts: src.courts ? (src.courts.directions || []).filter((d) => d.variant !== "shipped").length : 0,
    laws: src.laws && (src.laws.screens || [])[0] ? ((src.laws.screens[0].directions || []).length) : 0,
    artwork: src.art ? (src.art.items || []).length : 0,
    artworkRejected: src.art ? (src.art.rejected || []).length : 0,
  };
  const nav = `<nav class="top"><a href="#courts">Courts directions</a><a href="#laws">Laws layouts</a>
    <a href="#artwork">Artwork candidates</a><a href="#refine">Refinement candidates</a><a href="#how">How to read this</a></nav>`;

  const body = [
    `<h2 id="courts">Courts directions — pending review</h2><div class="sec">${courtsSection(galleryAbs, base, src.courts)}</div>`,
    `<h2 id="laws">Laws layouts — the thinnest workspace</h2><div class="sec">${lawsSection(galleryAbs, base, src.laws)}</div>`,
    `<h2 id="artwork">Artwork candidates — generated, not approved</h2><div class="sec">${artSection(galleryAbs, base, src.art)}</div>`,
    `<h2 id="refine">Refinement candidates — the three weakest paintings</h2><div class="sec">${refineSection(galleryAbs, base, src.refine)}</div>`,
    `<h2 id="how">How to read this</h2><div class="sec">
      <div class="sub">Three kinds of work, three kinds of evidence. A gate that rejects is a statement about a threshold,
      not about taste; a candidate the machine kept is not an approved painting. The page copies numbers from
      <code>comfort.json</code>, <code>directions.json</code> and <code>artwork-lab.json</code> and measures nothing itself.
      If a picture is missing, the build fails rather than showing a broken frame.</div>
      <div class="legend">
        <div class="courts"><b>COURTS</b> — fourteen CSS directions over the shipped markup. One is rejected by the comfort
        gate. None is selected.</div>
        <div class="laws"><b>LAWS</b> — the shipped page plus three layouts, each measured and compared with the others.</div>
        <div class="art"><b>ARTWORK</b> — oil-painting candidates from the local GPU, with the robot's reason for keeping,
        repairing or rejecting each one.</div>
      </div>
      <div class="sub" style="margin-top:12px">Sources: <code>${esc(COURTS)}</code>, <code>${esc(LAWS)}</code>,
      <code>${esc(ART)}</code>.</div></div>`,
  ].join("\n");

  const html = page({
    title: "Owner review: Courts, Laws and new artwork",
    nav,
    body,
    footer: `Built ${esc(new Date().toISOString())} by <code>tools/qa/art-director/artwork-lab-gallery.js</code>.
      Courts ${counts.courts}, Laws ${counts.laws}, artwork ${counts.artwork} candidate(s).
      Nothing here is merged, selected or approved.`,
  });
  fs.writeFileSync(path.join(galleryAbs, "index.html"), html);

  // Every link the page carries must resolve on disk.
  let checked = 0;
  const missing = [];
  for (const m of new Set([...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((x) => x[1]))) {
    if (/^(https?:|#|data:|mailto:)/.test(m)) continue;
    checked++;
    if (!fs.existsSync(path.resolve(galleryAbs, m))) missing.push(m);
  }

  const summary = {
    schema: "republic.art.lab.gallery/1",
    at: new Date().toISOString(),
    base: path.relative(ROOT, path.resolve(base)).split(path.sep).join("/") || ".",
    out: path.relative(ROOT, galleryAbs).split(path.sep).join("/"),
    pages: ["index.html"],
    sources: {
      refine: { file: REFINE, found: !!src.refine, candidates: src.refine ? (src.refine.candidates || []).length : 0 },
      courts: { file: COURTS, found: !!src.courts, directions: counts.courts },
      laws: { file: LAWS, found: !!src.laws, directions: counts.laws },
      artwork: { file: ART, found: !!src.art, candidates: counts.artwork, rejected: counts.artworkRejected },
    },
    counts,
    links: { checked, missing },
    ranking: src.art
      ? (() => {
          const r = rankArtwork(src.art);
          return {
            control: "mean of palette, cast, contrast, clipping, composition and sharpness, each 0.5 at the record floor",
            variety: r.ranVariety ? `one per direction, near-identical under ${NEAR_IDENTICAL} demoted` : "not run: no pairwise block",
            nearIdenticalFloor: NEAR_IDENTICAL,
            top: r.top.map((x) => ({ id: x.item.id, theme: x.item.theme, rank: x.rank, score: x.score == null ? null : Number(x.score.toFixed(4)) })),
            rest: r.rest.map((x) => ({ id: x.item.id, theme: x.item.theme, rank: x.rank, score: x.score == null ? null : Number(x.score.toFixed(4)), nearOf: x.nearOf || null })),
          };
        })()
      : null,
    note: "Numbers are copied from the three records; the page measures nothing and decides nothing. The artwork order is a control computed from those numbers, not an approval.",
  };
  fs.writeFileSync(path.join(galleryAbs, "gallery.json"), JSON.stringify(summary, null, 1) + "\n");
  return { galleryAbs, summary, missing };
}

function main() {
  const base = path.resolve(arg("dir") || arg("fixture") || ROOT);
  const out = arg("out") || path.join(base, "QA/screenshots/artwork-lab/gallery");
  const { galleryAbs, summary, missing } = build({ base, out: path.resolve(out) });
  console.log(
    JSON.stringify(
      {
        out: path.relative(ROOT, galleryAbs).split(path.sep).join("/"),
        sources: summary.sources,
        counts: summary.counts,
        links: summary.links,
        ranking: summary.ranking,
      },
      null,
      1
    )
  );
  if (missing.length) {
    console.error("broken links: " + missing.join("; "));
    process.exitCode = 1;
    return;
  }
  const serveFlag = flag("serve");
  if (serveFlag != null) serve(galleryAbs, Number(serveFlag) || 8017);
}

// ------------------------------------------------------------------------------------------------------------ server
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".css": "text/css; charset=utf-8",
};

/**
 * Serve the gallery folder on the loopback interface only. One command, one page, no upload and no network exposure:
 * the owner reviews locally, and the images stay on this machine.
 */
function serve(dir, port = 8017) {
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || "/").split("?")[0]);
    const wanted = url === "/" ? "index.html" : url.replace(/^\/+/, "");
    const file = path.resolve(root, wanted);
    // A path that climbs out of the gallery folder is refused, not followed.
    if (!file.startsWith(root + path.sep) && file !== root) {
      res.writeHead(403).end("forbidden");
      return;
    }
    fs.readFile(file, (err, body) => {
      if (err) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
        return;
      }
      res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" });
      res.end(body);
    });
  });
  server.listen(port, "127.0.0.1", () => {
    console.log(`ART REVIEW: http://127.0.0.1:${port}/  (${root})`);
    console.log("Press Ctrl+C to stop.");
  });
  return server;
}

module.exports = {
  build,
  serve,
  controlScore,
  rankArtwork,
  resolveImage,
  rel,
  esc,
  num,
  pct,
  NEAR_IDENTICAL,
  COURTS,
  LAWS,
  ART,
  ROOT,
};
if (require.main === module) {
  try {
    main();
  } catch (e) {
    console.error(e.stack || e.message);
    process.exitCode = 1;
  }
}
