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

const crypto = require("crypto");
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
// The second campaign: reference guidance without content copying, ControlNet, and the four weakest paintings at
// high resolution, compared with two upscalers at the size the game draws them.
const STUDY = "QA/screenshots/art-study/study.json";
// The judgment lane: four axes, three instruments, and an ensemble that is allowed to say "a person should look".
const JUDGE = "QA/screenshots/art-judgment/judgment.json";
// The next lane: holdout bench, fault detectors, six directions per scene, bounded retries, in-game banners.
const NEXT = "QA/screenshots/art-next/next.json";
const PAPER = require("./paper-tone.js");
const INGAME = "QA/screenshots/art-next/ingame/ingame.json";
const INGAME_FAULTS = "QA/screenshots/art-next/ingame-faults.json";
const PREFS = "QA/screenshots/art-next/prefs.json";
// The studio: real screens, in-page, plus the defect and pair readings beside them.
const VS = require("./visual-studio.js");
// The exact revision the page was built from, so the review can be tied to the code that made the pictures.
const REVISION = (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim(); } catch (e) { return null; } })();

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
main{padding:0 30px 60px;min-width:0}
.sec{padding:0 0 4px}
.sub{color:var(--dim);font-size:13.5px;max-width:min(108ch,100%);overflow-wrap:anywhere}
a{color:#cfe0f2;text-decoration:none;border-bottom:1px solid #33465a}
.scenes{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}
.scene{border:1px solid var(--line);border-radius:10px;background:var(--panel);padding:12px;display:flex;flex-direction:column;gap:8px}
.scene .head{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.scene h4{margin:0;font:600 14px/1.35 ui-serif,Georgia,serif;color:#efe6d6}
.scene button{font:600 12px/1.2 ui-sans-serif,system-ui;padding:7px 10px;border-radius:7px;border:1px solid #3a4a5c;background:#18232f;color:#dfe7ef;cursor:pointer}
.scene button[aria-pressed="true"]{border-color:var(--gold);color:var(--gold)}
.scene button:focus-visible,.stage iframe:focus-visible,.scene a:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
/* A capture is shown at the size the game draws it and is never enlarged by the card: a 96 px portrait blown up to 400 px
   hides the blur the review is looking for, and a 1184 px band squeezed into a card hides its detail. The picture shrinks to
   the card when it is larger and stays at its own size when it is smaller; the 1:1 button shows it at its own pixels. */
.scene .shot{background:#0a0f15;border:1px solid var(--line);border-radius:6px;overflow:auto;max-height:340px;padding:6px}
.scene .shot img{display:block;width:auto;max-width:100%;height:auto;margin:0}
.scene .shot.zoom2 img{max-width:none;image-rendering:pixelated}
.zoom{font:600 11px/1 ui-sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:5px 8px;border-radius:4px;
border:1px solid #34414f;background:#131c26;color:#b9c6d3;cursor:pointer}
.zoom[aria-pressed="true"]{border-color:var(--gold);color:var(--gold)}
.stage{margin-top:14px;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--panel2)}
.stage iframe{width:100%;height:720px;border:0;display:block;background:#070a0e}
.pair{display:grid;grid-template-columns:minmax(0,2fr) minmax(240px,1fr);gap:12px;border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:12px;background:var(--panel)}
.compare{position:relative;display:grid;background:#0a0f15;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.compare img{grid-area:1/1;width:100%;height:210px;object-fit:contain;display:block}
.compare .cmp-after{clip-path:inset(0 0 0 calc(var(--wipe) * 1%))}
.cmp-tag{position:absolute;top:6px;font:600 10.5px/1 ui-sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#cfd9e3;background:rgba(8,12,17,.74);border:1px solid var(--line);border-radius:3px;padding:3px 5px}
.cmp-tag.left{left:6px}.cmp-tag.right{right:6px}
.cmp-ctl{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.compare input[type=range]{position:absolute;left:10px;right:10px;bottom:10px;width:calc(100% - 20px);accent-color:var(--gold)}
.compare input[type=range]:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.card[tabindex="0"]:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.pref button[aria-pressed="true"]{border-color:var(--gold);color:var(--gold)}
kbd{font:600 11px/1 ui-monospace,Consolas,monospace;border:1px solid var(--line);border-radius:3px;padding:2px 4px;background:#111922}
.pair figure{margin:0}
.pair img{width:100%;height:180px;object-fit:contain;background:#0a0f15;border:1px solid var(--line);border-radius:6px}
.pair figcaption{font-size:12px;color:var(--dim);margin-top:4px}
a:hover{border-bottom-color:#7fa9d8}
nav.top{position:sticky;top:0;z-index:5;display:flex;gap:8px;flex-wrap:wrap;padding:9px 30px;
background:rgba(13,18,24,.94);border-bottom:1px solid var(--line);backdrop-filter:blur(4px)}
nav.top a{border:1px solid var(--line);border-radius:5px;padding:5px 11px;font-size:13px;background:#111922}
nav.top a.on{border-color:#4a5f77;background:#182432;color:#f0e6d2}
.strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:10px;margin:18px 0 6px}
.kpi{background:var(--panel);border:1px solid var(--line);border-radius:7px;padding:10px 12px}
.kpi b{display:block;font:600 21px/1.2 ui-sans-serif;color:#f2ead9}
.kpi small{color:var(--dim);font-size:11.5px;text-transform:uppercase;letter-spacing:.07em}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(400px,100%),1fr));gap:16px;padding:0}
.card{background:var(--panel);border:1px solid var(--line);border-radius:9px;overflow:hidden;display:flex;flex-direction:column}
.card .shot{background:#070a0d;border-bottom:1px solid var(--line)}
.card .shot img{display:block;width:100%;height:auto}
.card .body{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px;min-width:0}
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
table{border-collapse:collapse;width:100%;max-width:100%;table-layout:fixed;font-size:13px}
th,td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--line);vertical-align:top;overflow-wrap:anywhere;word-break:break-word}
th{color:var(--dim);font-weight:600;font-size:11.5px;text-transform:uppercase;letter-spacing:.06em}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.meas{color:#a9b7c6;font-size:12px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;word-break:break-word;overflow-wrap:anywhere}
.empty{background:var(--panel2);border:1px dashed var(--line);border-radius:8px;padding:16px 18px;margin:14px 0}
.empty{overflow-wrap:anywhere}
.empty b{color:#f0d39a}
details{background:var(--panel2);border:1px solid var(--line);border-radius:6px;padding:8px 10px}
details summary{cursor:pointer;color:var(--dim);font-size:12.5px}
details p{margin:8px 0 0;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px;color:#b9c6d3;word-break:break-word;overflow-wrap:anywhere}
.flagged{box-shadow:inset 3px 0 0 var(--warn)}
.rejected{box-shadow:inset 3px 0 0 var(--bad)}
.dropped{box-shadow:inset 3px 0 0 var(--ok)}
.legend{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin:14px 0}
.legend div{background:var(--panel2);border:1px solid var(--line);border-left:3px solid var(--line);border-radius:6px;
padding:9px 12px;font-size:13px;color:#c8d4e0}
.legend .courts{border-left-color:#7fa9d8}.legend .laws{border-left-color:#d8b874}.legend .art{border-left-color:#7fb98a}
footer{margin:36px 30px 0;padding-top:12px;border-top:1px solid var(--line);color:var(--dim);font-size:12.5px;overflow-wrap:anywhere}
code{background:#0a1016;border:1px solid var(--line);border-radius:3px;padding:1px 4px;font-size:12.5px;overflow-wrap:anywhere;word-break:break-word}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:12px 0}
.kpi{border:1px solid var(--line);border-radius:7px;background:var(--panel2);padding:12px 14px;display:flex;flex-direction:column;gap:4px}
.kpi b{font:600 24px/1.15 ui-serif,Georgia,serif;color:#f2ead9}
.kpi small{font-size:12px;line-height:1.45;color:var(--dim)}
.pref{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.pref button{font:600 11.5px/1 ui-sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:6px 9px;border-radius:4px;
border:1px solid #34414f;background:#131c26;color:#b9c6d3;cursor:pointer}
.pref button:hover{border-color:#5f7b96;color:#e6eef7}
.pref button.on{background:#1c3a26;border-color:#4d7d5b;color:#bfe6c8}
.pref button[data-val="no"].on{background:#3a1d1a;border-color:#7d4d47;color:#f0c0b8}
.pref button[data-val="unsure"].on{background:#3a321d;border-color:#7d6a47;color:#f0dcb8}
#prefbar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 30px 0;padding:10px 14px;border:1px solid var(--line);
border-radius:7px;background:var(--panel2);font-size:13px;color:var(--dim)}
#prefbar b{color:#f2ead9}
#prefbar button{font:600 12px/1 ui-sans-serif;padding:7px 11px;border-radius:4px;border:1px solid #3a4a5b;background:#16202b;color:#cfe0f2;cursor:pointer}
.prefpill{font:600 10.5px/1 ui-sans-serif;padding:4px 7px;border-radius:3px;border:1px solid var(--line);color:var(--dim)}
.prefpill.approve{color:#a9d6b4;border-color:#2f4a37;background:#152318}
.prefpill.abstain{color:#f0d39a;border-color:#5a482a;background:#2a2317}
.prefpill.reject{color:#f0b0a8;border-color:#5a3230;background:#2a1715}
`;

/**
 * A digest of the records the studio copies its numbers from. A verdict exported by the page carries it, so the review
 * names the exact evidence it was made against and a later record cannot be mistaken for the one that was judged.
 */
function evidenceDigest(base, extra = []) {
  const files = [INGAME_FAULTS, NEXT, "QA/screenshots/art-next/ingame-screens/screens.json", ...extra];
  const h = crypto.createHash("sha256");
  const seen = [];
  for (const rel of files) {
    const p = path.resolve(base, rel);
    if (!fs.existsSync(p)) continue;
    h.update(rel + "\n");
    h.update(fs.readFileSync(p));
    seen.push(rel);
  }
  return { sha256: seen.length ? h.digest("hex").slice(0, 16) : null, files: seen };
}

function page({ title, nav, body, footer, revision, evidence }) {
  // The script is the only client code on the page: three buttons per frame, a local store and an export. It runs no
  // network call, so the review stays on this machine.
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>${CSS}</style></head>
<body data-revision="${esc(revision || "")}" data-evidence="${esc(evidence || "")}"><header class="p"><h1>${esc(title)}</h1>
<div class="sub">Pending visual work in one place: the visual studio with the real game in it, the Courts directions, the Laws layouts and the artwork candidates. Every number is copied from a record. Nothing on this page chooses, approves or rejects.</div>
</header>${nav}<main>${body}</main><footer>${footer}</footer><script>${PREFS_JS}
${STUDIO_JS}</script></body></html>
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
    path.resolve(path.dirname(path.resolve(base, STUDY)), p),
    path.resolve(path.dirname(path.resolve(base, JUDGE)), p),
    path.resolve(path.dirname(path.resolve(base, NEXT)), p),
    path.resolve(path.dirname(path.resolve(base, INGAME)), p),
    path.resolve(p),
  ];
  for (const c of cands) if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  return null;
}

/** A relative link from the gallery folder to an absolute path. Kept for callers that resolve inside the folder. */
function rel(galleryAbs, abs) {
  return path.relative(galleryAbs, abs).split(path.sep).join("/");
}

/**
 * Every picture the page shows is copied into `<gallery>/assets/` and named by the digest of its own bytes.
 *
 * The page is served from the gallery folder alone (`--serve` refuses a path that climbs out of it), so a link like
 * `../../art-refinement/x.png` is a broken image in the review, however well it resolves on disk. Copying the bytes in
 * makes the folder self-contained: one folder, one server, no traversal, and no other repository file reachable.
 */
function assetStore(galleryAbs) {
  const dir = path.join(galleryAbs, "assets");
  fs.mkdirSync(dir, { recursive: true });
  return {
    dir,
    put(abs) {
      if (!abs) return null;
      try {
        if (!fs.statSync(abs).isFile()) return null;
      } catch (e) {
        return null;
      }
      const body = fs.readFileSync(abs);
      const ext = (path.extname(abs) || ".png").toLowerCase();
      const name = crypto.createHash("sha256").update(body).digest("hex").slice(0, 16) + ext;
      const dest = path.join(dir, name);
      if (!fs.existsSync(dest)) fs.writeFileSync(dest, body);
      return "assets/" + name;
    },
  };
}

// The store for the page being built. Sections call pageAsset(); nothing writes outside the gallery folder.
let ASSETS = null;

/** Resolve a recorded path, copy it beside the page, and return the name the served page can load. */
function pageAsset(base, p) {
  const abs = resolveImage(base, p);
  if (!abs || !ASSETS) return null;
  return ASSETS.put(abs);
}

/**
 * Every local link must resolve on disk AND stay inside the gallery folder. A link to a file outside the folder loads
 * in a browser opened on the file system and fails over the server, which is the defect this check exists to catch.
 */
function checkLinks(galleryAbs, html) {
  const root = path.resolve(galleryAbs), missing = [], outside = [];
  let checked = 0;
  for (const m of new Set([...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((x) => x[1]))) {
    if (/^(https?:|#|data:|mailto:)/.test(m)) continue;
    checked++;
    const abs = path.resolve(root, decodeURIComponent(m));
    if (!abs.startsWith(root + path.sep)) { outside.push(m); continue; }
    if (!fs.existsSync(abs)) missing.push(m);
  }
  return { checked, missing, outside };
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
  const study = readJSON(path.join(base, STUDY));
  const judge = readJSON(path.join(base, JUDGE));
  const next = readJSON(path.join(base, NEXT));
  const ingame = readJSON(path.join(base, INGAME));
  const ingameFaults = readJSON(path.join(base, INGAME_FAULTS));
  const prefs = readJSON(path.join(base, PREFS));
  return { courts, laws, art, refine, study, judge, next, ingame, ingameFaults, prefs };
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
  const src = pageAsset(base, d.file) || d.file;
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
  const src = pageAsset(base, d.file) || d.file;
  const full = pageAsset(base, d.full);
  const counts = d.counts || {};
  return `<section class="card ${isRef ? "" : "dropped"}">
    <div class="shot"><a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(d.variant)} law workspace"></a></div>
    <div class="body">
      <div class="head"><h3>${esc(d.variant)}</h3>
        ${isRef ? `<span class="badge ref">shipped</span>` : `<span class="badge info">alternative</span>`}
        ${d.competitive === false ? `<span class="badge bad">not competitive</span>` : ""}
        ${full ? `<a href="${esc(full)}">whole plate</a>` : ""}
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
      "Run C:/Users/dquan/Projects/Federalis/.venv/Scripts/python.exe tools/gpu/art_refine.py cycle, then ipadapter, dinov3, review and report."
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
  const src = pageAsset(base, it.file) || it.file;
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
      ${prefButtons(it.id, "artwork")}
      <div class="note">Review: ${esc(r.model || "none")}${r.score != null ? " scored " + esc(r.score) + " / 5" : ""}${(r.issues || []).length ? " — " + esc(r.issues.join(", ")) : r.model ? " — no defect listed" : ""}</div>
      ${parts}
      ${it.seed != null ? `<div class="meas">seed ${esc(it.seed)}</div>` : ""}
      <details><summary>prompt</summary><p>${esc(it.prompt)}</p></details>
    </div></section>`;
}

// ---------------------------------------------------------------------------------------------- study: guidance and size
const REVIEW_DIMS = ["semantic", "anatomy", "composition", "lighting", "hierarchy", "context", "craft"];

/** The mean of the seven named dimensions, or null. A single number, but never the only one on the card. */
function rubricMean(r) {
  if (!r || r.error) return null;
  const v = REVIEW_DIMS.map((d) => r[d]).filter((x) => typeof x === "number");
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

function dims(r) {
  if (!r) return "";
  if (r.error) return `<span class="badge warn">review ${esc(r.error)}</span>`;
  return REVIEW_DIMS.map((d) => `<span class="badge ${typeof r[d] === "number" && r[d] <= 2 ? "bad" : "ok"}">${esc(d.slice(0, 4))} ${esc(dash(r[d]))}</span>`).join(" ");
}

/**
 * One frame, cut to the artwork band and drawn at that size. The comparison the owner actually needs is not "which
 * picture is prettier at 1920 px", it is "which one holds up in the strip the game draws".
 */
function bandCard(galleryAbs, base, label, row, meta, tone) {
  // A missing cut keeps the recorded path, so the link check at the end of the build fails instead of the page
  // drawing a hole where a comparison should be.
  const src = (row && row.img1x ? pageAsset(base, row.img1x) : null) || (row && row.img1x ? row.img1x : null);
  return `<section class="card ${tone || ""}" style="grid-column:1/-1">
    <div class="shot">${src ? `<a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(label)} at the artwork band"></a>`
      : `<div class="empty" style="margin:0"><b>No band cut for ${esc(label)}.</b></div>`}</div>
    <div class="body">
      <div class="head"><h3>${esc(label)}</h3>${meta.badges || ""}</div>
      ${prefButtons(meta.prefId || label, "band")}
      <table><tr><th class="n">band sharpness</th><th class="n">band spread</th><th class="n">band control</th><th class="n">full-size sharpness</th><th class="n">rubric mean</th></tr>
      <tr><td class="n">${num(row && row.at1x && row.at1x.sharpness, 6)}</td><td class="n">${num(row && row.at1x && row.at1x.spread)}</td>
      <td class="n">${num(row && row.at1x && row.at1x.control)}</td><td class="n">${num(meta.fullSharpness, 6)}</td><td class="n">${num(meta.rubric, 2)}</td></tr></table>
      ${meta.note ? `<div class="note">${meta.note}</div>` : ""}
      ${meta.dims || ""}
    </div></section>`;
}

/**
 * The study section: what stopped the reference from copying itself into the picture, whether ControlNet earned its
 * place, and what four weaker paintings look like beside two upscalers at the size the game draws them.
 */
function studySection(galleryAbs, base, study) {
  if (!study) {
    return notCaptured("Reference-guided and high-resolution study", STUDY,
      "Run python tools/gpu/art_study.py guide, then controlnet, hires, upscale, bands, embed, rubric and report.");
  }
  const frames = (study.frames || []).filter((f) => resolveImage(base, f.file));
  const by = (stage) => frames.filter((f) => f.stage === stage);
  const bands = (study.bands && study.bands.rows) || {};
  const ag = study.agreement || {};
  const rc = study.rankerCheck || {};
  const out = study.outcomes || {};
  const L = [];
  L.push(`<div class="strip">
    ${kpi(frames.length, "frames")}${kpi(by("hires").length, "high-resolution")}
    ${kpi(by("guide").length, "reference-guided")}${kpi(by("controlnet").length, "ControlNet")}
    ${kpi(`${dash(out.retriesUsed)} / ${dash(out.retryBudget)}`, "retries used")}
    ${kpi(rc.cases ? `${rc.separated} / ${rc.cases}` : "—", "ranker separates damage")}
    ${kpi(ag.control ? `${ag.control.separated} / ${ag.control.cases}` : "—", "control agrees with known truth")}
  </div>`);
  L.push(`<div class="sub">The ranker was checked again at this size: four high-resolution frames, each damaged four known
    ways, and it must keep the clean frame above its own damaged copy. The reviewer check is separate: three approved
    paintings and four damaged copies of each, with the truth fixed before any model runs. Both tables are below.
    Nothing here is an approval.</div>`);

  // ---- before and after, at the size the game draws it
  const scenes = study.scenes || [];
  if (scenes.length && Object.keys(bands).length) {
    L.push(`<h3 style="margin:22px 0 4px">Before and after, at the artwork band</h3>
      <div class="sub" style="margin-bottom:10px">Each picture is cut and drawn at <b>${esc((study.bands.band || [1200, 282]).join(" × "))} CSS px</b>,
      the box <code>.command-office</code> gives the painting: full width, ${esc((study.bands.band || [1200, 282])[1])} px high, cut from the right edge.
      The top frame of each pair is the painting that ships today; the bottom is the best-scoring replacement by the craft control.</div>`);
    for (const s of scenes) {
      const shipped = bands["shipped-" + s.id];
      const mine = by("hires").filter((f) => f.scene === s.id && !(f.fails || []).length);
      const best = mine.slice().sort((a, b) => (b.control || 0) - (a.control || 0))[0];
      const row = best ? bands[best.id] : null;
      const shippedSharp = shipped && shipped.at1x ? shipped.at1x.sharpness : null;
      const bestSharp = row && row.at1x ? row.at1x.sharpness : null;
      L.push(`<div class="grid">${bandCard(galleryAbs, base, `${s.id}: the painting that ships today`, shipped, {
        badges: `<span class="badge ref">shipped</span><span class="badge">${esc((shipped && shipped.size || []).join(" × "))} source</span>`,
        fullSharpness: null, rubric: null,
        note: "Measured through the same band cut as the candidates, so the comparison is about what the player sees.",
      }, "")}`);
      if (best) {
        L.push(bandCard(galleryAbs, base, `${s.id}: ${best.id} (${best.method})`, row, {
          badges: `<span class="badge ok">candidate</span><span class="badge">control ${esc(num(best.control))}</span>` +
            `<span class="badge">${esc(best.method)}</span>` +
            (bestSharp != null && shippedSharp != null
              ? `<span class="badge ${bestSharp > shippedSharp ? "ok" : "warn"}">band detail ${shippedSharp ? (bestSharp / shippedSharp).toFixed(1) : "—"}× the shipped painting</span>` : ""),
          fullSharpness: best.scores && best.scores.sharpness, rubric: rubricMean(best.review),
          note: `Prompt: <code>${esc((best.prompt || "").slice(0, 120))}…</code>`,
          dims: dims(best.review),
        }, "dropped"));
      }
      L.push(`</div>`);
      const altN = mine.length;
      const distinct = (study.variety && study.variety[s.id] && study.variety[s.id].distinct) || 0;
      L.push(`<div class="note" style="margin:2px 0 18px">${esc(String(altN))} usable high-resolution alternatives for ${esc(s.id)};
        ${esc(String(distinct))} of ${esc(String(Math.max(0, (altN * (altN - 1)) / 2)))} pairs clear the near-copy floor.</div>`);
    }
  }

  // ---- the guidance matrix
  const guides = frames.filter((f) => f.stage === "guide" || f.stage === "guide2");
  if (guides.length) {
    const base0 = (study.layoutBaseline && study.layoutBaseline.mean) || guides[0].layoutBaseline;
    L.push(`<h3 style="margin:22px 0 8px">Reference guidance: keeping the look and dropping the content</h3>
      <div class="sub">The failure being fixed: at weight 0.6 a plain style adapter copied the reference's <i>room</i>, not just
      its brushwork. Three measurements judge each setting. <b>content copy</b> is DINOv3 similarity to the reference minus the
      similarity two approved paintings already share (above 0 is a copy); <b>layout to reference</b> is how closely the
      light-and-mass arrangement matches the reference's, against a baseline of ${esc(num(base0, 3))} between approved paintings;
      <b>style</b> is similarity to the approved set, which must not fall.</div>
      <table><tr><th>setting</th><th>adapter</th><th class="n">weight</th><th class="n">control</th>
      <th class="n">style to approved</th><th class="n">content copy</th><th class="n">layout to reference</th><th>note</th></tr>
      ${guides.map((f) => `<tr><td>${esc(f.tag)}${f.stage === "guide" ? " <span class='badge warn'>matrix 1</span>" : ""}</td><td>${esc((f.config && f.config.node) || "none")}</td>
        <td class="n">${num(f.config && f.config.weight, 2)}</td><td class="n">${num(f.control)}</td>
        <td class="n">${num(f.dinov3 && f.dinov3.styleToReferences)}</td>
        <td class="n">${num(f.dinov3 && f.dinov3.contentCopy)}</td>
        <td class="n">${num(f.layoutToReference, 3)}</td><td class="note">${esc((f.config && f.config.why) || "")}</td></tr>`).join("")}
      </table>`);
    L.push(`<div class="grid" style="margin-top:12px">${guides.map((f) => {
      const src = pageAsset(base, f.file);
      return `<section class="card"><div class="shot">${src ? `<a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(f.id)}"></a>` : ""}</div>
        <div class="body"><div class="head"><h3>${esc(f.tag)}</h3><span class="badge">control ${esc(num(f.control))}</span></div>
        ${prefButtons(f.id, "guide")}
        <div class="meas">style ${esc(num(f.dinov3 && f.dinov3.styleToReferences))} · copy ${esc(num(f.dinov3 && f.dinov3.contentCopy))} · layout ${esc(num(f.layoutToReference, 3))}</div>
        <div class="note">${esc((f.config && f.config.why) || "")}</div></div></section>`;
    }).join("")}</div>`);
  }

  // ---- ControlNet
  const cns = by("controlnet");
  if (cns.length) {
    L.push(`<h3 style="margin:22px 0 8px">ControlNet: give it the composition instead of asking for it</h3>
      <div class="sub">Free and already installed: <code>controlnet-canny-sdxl-1.0</code> and <code>controlnet-depth-sdxl-1.0</code>.
      Canny is tested here with the shipped painting's own edges as the structure, so the room is fixed and only the paint is
      new. What it costs is any change of composition — that is the trade, and <b>layout to source</b> shows it.</div>
      <table><tr><th>setting</th><th class="n">strength</th><th class="n">control</th><th class="n">style to approved</th>
      <th class="n">content copy</th><th class="n">layout to source</th><th class="n">layout to reference</th><th class="n">rubric</th></tr>
      ${cns.map((f) => `<tr><td>${esc(f.tag)}</td><td class="n">${num(f.strength, 2)}</td><td class="n">${num(f.control)}</td>
        <td class="n">${num(f.dinov3 && f.dinov3.styleToReferences)}</td><td class="n">${num(f.dinov3 && f.dinov3.contentCopy)}</td>
        <td class="n">${num(f.layoutToSource, 3)}</td><td class="n">${num(f.layoutToReference, 3)}</td>
        <td class="n">${num(rubricMean(f.review), 2)}</td></tr>`).join("")}</table>
      <div class="grid" style="margin-top:12px">${cns.map((f) => {
        const src = pageAsset(base, f.file);
        return `<section class="card"><div class="shot">${src ? `<a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(f.id)}"></a>` : ""}</div>
          <div class="body"><div class="head"><h3>${esc(f.tag)}</h3><span class="badge">control ${esc(num(f.control))}</span></div>
          ${prefButtons(f.id, "controlnet")}
          <div class="note">${esc(f.why || "")}</div></div></section>`;
      }).join("")}</div>`);
  }

  // ---- the size comparison
  const ups = by("upscale");
  if (ups.length) {
    const scenesU = [...new Set(ups.map((f) => f.scene))];
    L.push(`<h3 style="margin:22px 0 8px">Bigger: generated, upscaled, or both</h3>
      <div class="sub">Same four rooms, three ways to put more pixels behind the band. <b>Lanczos</b> is a conventional resize and
      invents nothing. <b>SDXL img2img</b> at 0.42 repaints the Lanczos frame and can invent the wrong thing. <b>Generated</b> is a
      direct 1344 × 768 render. All are cut to the band and measured there, because that is where the difference is visible.</div>
      <table><tr><th>scene</th><th>way</th><th class="n">band sharpness</th><th class="n">band control</th><th class="n">full control</th>
      <th class="n">layout kept</th><th class="n">rubric</th></tr>
      ${scenesU.map((sid) => {
        const rows = [];
        const shipped = bands["shipped-" + sid];
        if (shipped) rows.push({ label: "shipped (830 px)", b: shipped, c: null });
        for (const f of ups.filter((x) => x.scene === sid)) rows.push({ label: f.method, b: bands[f.id], c: f });
        for (const f of by("hires").filter((x) => x.scene === sid && !(x.fails || []).length).slice(0, 1)) rows.push({ label: "generated 1344", b: bands[f.id], c: f });
        return rows.map((r) => `<tr><td>${esc(sid)}</td><td>${esc(r.label)}</td>
          <td class="n">${num(r.b && r.b.at1x && r.b.at1x.sharpness, 6)}</td>
          <td class="n">${num(r.b && r.b.at1x && r.b.at1x.control)}</td><td class="n">${num(r.c && r.c.control)}</td>
          <td class="n">${num(r.c && r.c.layoutToSource, 3)}</td><td class="n">${num(rubricMean(r.c && r.c.review), 2)}</td></tr>`).join("");
      }).join("")}</table>`);
  }

  // ---- methods, variety, reviewer agreement
  if (study.methods && Object.keys(study.methods).length) {
    L.push(`<h3 style="margin:22px 0 8px">What each method was worth</h3>
      <table><tr><th>method</th><th class="n">frames</th><th class="n">control</th><th class="n">style to approved</th>
      <th class="n">content copy</th><th class="n">rubric mean</th><th class="n">sharpness</th></tr>
      ${Object.entries(study.methods).map(([m, v]) => `<tr><td>${esc(m)}</td><td class="n">${esc(dash(v.n))}</td>
        <td class="n">${num(v.controlMean)}</td><td class="n">${num(v.styleMean)}</td><td class="n">${num(v.contentCopyMean)}</td>
        <td class="n">${num(v.rubricMean, 2)}</td><td class="n">${num(v.sharpnessMean, 6)}</td></tr>`).join("")}</table>`);
  }
  if (ag.control) {
    const modelKeys = ["control"].concat((ag.models || []).filter((m) => ag[m]));
    L.push(`<h3 style="margin:22px 0 8px">Do the automated reviewers agree with a known control?</h3>
      <div class="sub">Fifteen frames: three approved paintings and, for each, a blurred copy, a colour-cast copy, a half-contrast copy
      and a downscaled copy. The truth is fixed by construction, so agreement can be counted. Twelve cases; a reviewer that
      separates them has earned its score, and one that does not is reporting taste, not quality.</div>
      <table><tr><th>instrument</th><th class="n">cases ordered correctly</th><th class="n">mean gap</th><th class="n">thinnest gap</th></tr>
      ${modelKeys.map((k) => `<tr><td>${esc(k)}</td><td class="n">${esc(dash(ag[k].separated))} / ${esc(dash(ag[k].cases))}</td>
        <td class="n">${num(ag[k].meanGap, 3)}</td><td class="n">${num(ag[k].thinnestGap, 3)}</td></tr>`).join("")}</table>`);
    if (ag.betweenReviewers) {
      L.push(`<div class="note" style="margin-top:6px">Two reviewers against each other, over the same fifteen frames: Spearman
        ${esc(num(ag.betweenReviewers.spearman, 3))} over ${esc(dash(ag.betweenReviewers.n))} frames.
        Control against reviewer: ${(ag.models || []).map((m) => `${esc(m)} ${esc(num((ag.controlVsReviewer || {})[m] && ag.controlVsReviewer[m].spearman, 3))}`).join(" · ")}.</div>`);
    }
  }
  if (study.variety) {
    L.push(`<h3 style="margin:22px 0 8px">Are the four alternatives really four?</h3>
      <table><tr><th>scene</th><th class="n">alternatives</th><th class="n">pairs above the floor</th><th class="n">of pairs</th><th class="n">smallest difference</th></tr>
      ${Object.entries(study.variety).map(([s, v]) => `<tr><td>${esc(s)}</td><td class="n">${esc(dash(v.n))}</td>
        <td class="n">${esc(dash(v.distinct))}</td><td class="n">${esc(dash(v.pairs))}</td><td class="n">${num(v.minMae, 3)}</td></tr>`).join("")}</table>
      <div class="note">Floor ${esc(num(study.variety[Object.keys(study.variety)[0]] && study.variety[Object.keys(study.variety)[0]].floor, 2))}:
      below it, two frames read as the same picture. The framing families (wide, corner, detail, doorway) are there to keep the
      batch from converging, not to decorate it.</div>`);
  }
  return L.join("\n");
}

const kpi = (b, s) => `<div class="kpi"><b>${esc(b)}</b><small>${esc(s)}</small></div>`;

/**
 * The studio's own client code: one click on a scenario, and the served game loads in the frame below.
 *
 * There is no route into the shipped game from a file path: `index.html` boots the opening screen, so a scenario has to
 * be asked for by name. The gallery server answers `/scene/<id>` with the real page plus the boot script, and this
 * handler is the only thing that points the frame at it. A native button, so Enter and Space work without extra code.
 */
const STUDIO_JS = `
(function(){
  var live=document.getElementById('studioLive');
  if(!live) return;
  var status=document.getElementById('studioStatus');
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-scene]');
    if(!b) return;
    document.querySelectorAll('[data-scene]').forEach(function(x){x.setAttribute('aria-pressed', x===b ? 'true':'false');});
    live.src='/scene/'+encodeURIComponent(b.dataset.scene);
    if(status) status.textContent='Loading '+b.dataset.scene+' in the real game…';
    live.addEventListener('load',function(){
      if(status) status.textContent='Showing '+b.dataset.scene+'. The game runs inside this page; Tab reaches it.';
    },{once:true});
  });
  // A capture is shown at its own size. The 2x button enlarges it by repeating pixels, so an enlargement is labelled as
  // one and the reviewer never mistakes a smooth rescale for the picture the game draws.
  document.addEventListener('click',function(e){
    var z=e.target.closest('[data-zoom]'); if(!z) return;
    var card=z.closest('.scene'); if(!card) return;
    var shot=card.querySelector('[data-shot]'); if(!shot) return;
    var on=z.getAttribute('aria-pressed')!=='true';
    z.setAttribute('aria-pressed',on?'true':'false');
    shot.classList.toggle('zoom2',on);
    z.title=on?'shown at its own pixels':'shown fitted to the card';
  });
  // The before-and-after wipe: one control per pair, native range, so the arrow keys move the edge and the picture moves
  // with the cursor. Nothing is fetched and nothing is measured by the page.
  document.addEventListener('input',function(e){
    var r=e.target.closest('[data-wipe]'); if(!r) return;
    var box=r.closest('[data-compare]'); if(!box) return;
    box.style.setProperty('--wipe',String(Number(r.value)||0));
  });
})();
`;

/**
 * The owner's own axis. Three buttons and a local store: no network, no account, no score. A choice is written to
 * localStorage by this page and exported as a JSON file by the bar at the top, so preference lives with the person who
 * has to live with the picture, not with the model that painted it.
 */
const prefButtons = (id, kind) => `<div class="pref" data-id="${esc(id)}" data-kind="${esc(kind || "frame")}">
  <button type="button" data-pref="${esc(id)}" data-val="keep">Keep</button>
  <button type="button" data-pref="${esc(id)}" data-val="unsure">Not sure</button>
  <button type="button" data-pref="${esc(id)}" data-val="no">No</button></div>`;

const PREFS_JS = `
(function(){
  // The studio's own key, in the studio's own store: federalis.owner.prefs.v1 is not a game save key (rps*) and the game
  // never reads it. Scenario frames serve their own memory-only storage, so this page is the only writer here.
  var KEY='federalis.owner.prefs.v1';
  function store(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}}
  function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}paint();}
  function paint(){
    var o=store();
    document.querySelectorAll('.pref button').forEach(function(b){
      var on=o[b.dataset.pref]===b.dataset.val;
      b.classList.toggle('on',on);
      b.setAttribute('aria-pressed',on?'true':'false');
    });
    var n=Object.keys(o).length, c=document.getElementById('prefCount'); if(c) c.textContent=n;
    var s=document.getElementById('studioChosen');
    if(s) s.textContent=n?n+' chosen here.':'Nothing chosen yet.';
    var cards=document.querySelectorAll('.scene'), judged=0;
    cards.forEach(function(c){if(o[c.dataset.card]) judged++;});
    var t=document.getElementById('studioScreens');
    if(t) t.textContent=judged+' of '+cards.length+' screens judged.';
  }
  function set(id,v){var o=store();if(o[id]===v){delete o[id];}else{o[id]=v;}save(o);}
  // 1, 2 and 3 on a focused card: a vote without reaching for the mouse, and the same key clears it.
  document.addEventListener('keydown',function(e){
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    var k={'1':'keep','2':'unsure','3':'no'}[e.key]; if(!k) return;
    var card=e.target.closest('[data-id]'); if(!card) return;
    if(!card.querySelector('.pref')) return;
    e.preventDefault(); set(card.dataset.id,k);
  });
  document.addEventListener('click',function(e){
    var b=e.target.closest('.pref button');
    if(b){set(b.dataset.pref,b.dataset.val);return;}
    if(e.target.id==='prefExport'){
      var o=store(),kinds={},counts={};
      document.querySelectorAll('.pref[data-id]').forEach(function(p){kinds[p.dataset.id]=p.dataset.kind||'frame';});
      Object.keys(o).forEach(function(id){var k=kinds[id]||'frame';counts[k]=(counts[k]||0)+1;});
      var msg={schema:'federalis.owner.prefs/1',at:new Date().toISOString(),revision:(document.body.dataset.revision||null),
        evidence:(document.body.dataset.evidence||null),kinds:kinds,counts:counts,choices:o};
      var blob=new Blob([JSON.stringify(msg,null,1)],{type:'application/json'});
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='owner-preference.json';a.click();
      return;
    }
    if(e.target.id==='prefClear'){save({});return;}
  });
  paint();
})();
`;

// ------------------------------------------------------------------------------------------------------------ build
/**
 * The judgment section: what each instrument can and cannot see, and what the ensemble does when it is unsure.
 *
 * Four axes are kept apart on purpose. Technical quality is what an image-quality model measures. The house axis is the
 * deterministic craft control plus how alive the colour is. Semantics is whether the room is the room it should be.
 * Merit is the aesthetic models. The owner is the fifth axis and is not a number on this page: it is the three buttons
 * under every frame, kept in this browser and exported as a file.
 */
function judgmentSection(galleryAbs, base, judge) {
  if (!judge) return `<div class="empty"><b>No judgment record yet.</b> Run <code>python tools/gpu/art_judge.py bench semantic score ensemble report</code>.</div>`;
  const L = [];
  const ens = judge.ensemble || {};
  const counts = ens.counts || {};
  const bench = judge.benchSeparation || {};
  const out = judge.semantic || {};
  const totalSep = Object.values(bench).reduce((a, b) => a + (b.total || 0), 0);
  const totalOf = Object.values(bench).reduce((a, b) => a + (b.of || 0), 0);

  L.push(`<div class="sub">Every instrument here is a measurement with a known blind spot, so each one is tested against
  damage applied on purpose to an approved painting. A copy that scores <i>below</i> the painting it came from has been
  <b>separated</b>. An instrument that separates three of five blurred copies is a weak instrument, and it is reported
  that way.</div>`);

  L.push(`<div class="kpis">
    ${kpi(String(counts.approve || 0), "frames the ensemble would approve")}
    ${kpi(String(counts.abstain || 0), "frames it asks a person to look at")}
    ${kpi(String(counts.reject || 0), "frames it would reject")}
    ${kpi(`${ens.falseApprovals == null ? "—" : ens.falseApprovals}`, "damaged copies approved (must be 0)")}
    ${kpi(`${totalSep}/${totalOf}`, "damaged copies ranked below their own painting, all instruments")}
    ${kpi(`${out.nearCorrect == null ? "—" : out.nearCorrect}/${out.nearOf == null ? "—" : out.nearOf}`,
       "rooms matched against their nearest wrong room")}
  </div>`);

  const damages = ["blur", "cast", "contrast", "small", "jpeg", "desat"];
  if (Object.keys(bench).length) {
    L.push(`<h3 style="margin:22px 0 8px">What each instrument can see</h3>
    <div class="sub">Five approved paintings, each damaged six ways. The number is how many of the five copies ranked
    below the painting they were made from. <b>Three of five is a coin toss wearing a percentage.</b></div>
    <table><tr><th>instrument</th>${damages.map((d) => `<th class="n">${esc(d)}</th>`).join("")}<th class="n">total</th></tr>
    ${Object.entries(bench).map(([inst, v]) => `<tr><td><code>${esc(inst)}</code></td>
      ${damages.map((d) => {
        const n = (v.per || {})[d];
        const of = Math.round((v.of || 30) / 6);
        const tone = n == null ? "" : n >= 4 ? "ok" : n >= 3 ? "warn" : "bad";
        return `<td class="n">${n == null ? "—" : `<span class="badge ${tone}">${esc(n)}/${esc(of)}</span>`}</td>`;
      }).join("")}<td class="n">${esc(v.total)}/${esc(v.of)}</td></tr>`).join("")}</table>`);
  }

  if (ens.byDamage && Object.keys(ens.byDamage).length) {
    L.push(`<h3 style="margin:22px 0 8px">The ensemble on damaged frames</h3>
    <div class="sub">A damaged copy that is <b>approved</b> is a false approval. That count is the one number here that
    must be zero. Abstaining is the ensemble saying a person should look, which is the right answer for a frame that is
    only probably good.</div>
    <table><tr><th>damage</th><th class="n">approve</th><th class="n">abstain</th><th class="n">reject</th><th class="n">n</th></tr>
    ${Object.entries(ens.byDamage).map(([d, v]) => `<tr><td>${esc(d)}</td>
      <td class="n"><span class="badge ${v.approve ? "bad" : "ok"}">${esc(v.approve)}</span></td>
      <td class="n"><span class="badge ${v.n && v.abstain === v.n ? "ok" : "warn"}">${esc(v.abstain)}</span></td>
      <td class="n">${esc(v.reject)}</td><td class="n">${esc(v.n)}</td></tr>`).join("")}</table>`);
  }

  const diag = judge.diagnose;
  if (diag && diag.models) {
    L.push(`<h3 style="margin:22px 0 8px">Why the vision reviewers failed, instrument by instrument</h3>
    <div class="sub">One frame scored on an absolute scale, or two frames side by side. The control question is the easy
    one: an approved painting against a blurred copy of itself. A reviewer that cannot answer the easy question is not
    evidence about hard ones. <b>Chance is 50%.</b></div>
    <table><tr><th>reviewer</th><th class="n">absolute</th><th class="n">pairwise</th><th class="n">single dimension</th><th class="n">agreement</th></tr>
    ${Object.entries(diag.models).map(([m, v]) => `<tr><td>${esc(m)}</td>
      <td class="n">${esc(v.absolute || "—")}</td><td class="n">${esc(v.pairwise || "—")}</td>
      <td class="n">${esc(v.single || "—")}</td><td class="n">${esc(v.agreement || "—")}</td></tr>`).join("")}</table>`);
  }

  const dep = judge.depth || {};
  if ((dep.rows || []).length) {
    L.push(`<h3 style="margin:22px 0 8px">Depth ControlNet with a local preprocessor</h3>
    <div class="sub">The installed Depth graph had no depth map to apply, so one was made here from a cached monocular
    depth model and fed in as an image hint. The question is narrow: does the hint hold the approved layout without
    dragging the approved painting's content into the new picture?</div>
    <table><tr><th>frame</th><th class="n">control</th><th class="n">layout to source</th><th class="n">content copy</th><th class="n">style to approved</th><th class="n">hint</th></tr>
    ${dep.rows.map((r) => `<tr><td><code>${esc(r.id || r.tag)}</code></td><td class="n">${esc(num(r.control))}</td>
      <td class="n">${esc(num(r.layoutToSource, 3))}</td><td class="n">${esc(num(r.contentCopy))}</td>
      <td class="n">${esc(num(r.styleToApproved))}</td><td class="n">${esc(r.note || r.hint || "—")}</td></tr>`).join("")}</table>`);
  }

  const fr = ens.axesByFrame || {};
  const ids = Object.keys(fr);
  if (ids.length) {
    L.push(`<h3 style="margin:22px 0 8px">Every scored frame, by axis</h3>
    <div class="sub">Percentile against the approved paintings, per axis. Fifty passes, twenty-five fails. The verdict
    is the ensemble's, and it is not an approval of the art.</div>
    <table><tr><th>frame</th><th class="n">technical</th><th class="n">house</th><th class="n">semantics</th><th class="n">merit</th><th>verdict</th></tr>
    ${ids.map((id) => {
      const a = fr[id], v = (ens.verdicts || {})[id] || {};
      const cell = (x) => `<td class="n">${x == null ? "—" : `<span class="badge ${x >= 50 ? "ok" : x >= 25 ? "warn" : "bad"}">${esc(x)}</span>`}</td>`;
      return `<tr><td><code>${esc(id)}</code></td>${cell(a.technical)}${cell(a.house)}${cell(a.semantics)}${cell(a.merit)}
        <td><span class="prefpill ${esc(v.decision || "")}">${esc(v.decision || "—")}</span></td></tr>`;
    }).join("")}</table>`);
  }

  L.push(`<div class="sub" style="margin-top:14px">Record: <code>${esc(JUDGE)}</code>${judge.revision ? ` at revision
  <code>${esc(judge.revision)}</code>` : ""}. No score on this page is treated as a judgment of the art. The four axes are
  arithmetic over measurements; the fifth is the person with the buttons.</div>`);
  return L.join("\n");
}

/** Holdout bench, fault detectors, six directions and bounded retries: what the next lane measured. */
function nextSection(galleryAbs, base, next) {
  if (!next) return `<div class="empty"><b>No next-generation record yet.</b> Run <code>python tools/gpu/art_next.py holdout</code>.</div>`;
  const L = [];
  const hold = (next.holdout || {}).summary;
  const dirs = next.directions || {};
  if (hold) {
    const v1 = hold.ensemble.v1, v2 = hold.ensemble.v2, v3 = hold.ensemble.v3 || v2;
    const kept = hold.ensemble.cleanKept || hold.cleanKept || { v2: 0, of: 0 };
    L.push(`<div class="kpis">
      ${kpi(`${v1.approved}/${v1.of}`, "wrong candidates approved by the four axes alone")}
      ${kpi(`${v2.approved}/${v2.of}`, "approved once the fault detectors are added")}
      ${kpi(`${v3.approved}/${v3.of}`, "approved once the source pair is added")}
      ${kpi(String(hold.ensemble.pairFlagged || 0), "cases the source pair calls filtered")}
      ${kpi(`${kept.v2}/${kept.of}`, "clean held-out paintings still approved")}
      ${kpi(String(hold.cases), "held-out cases")}
    </div>`);
    L.push(`<div class="sub">Five approved portraits the ensemble was never calibrated on, each damaged eight realistic
    ways and faked six ways: sharpened, garish, letterboxed, nearest-enlarged, patched with another painting's content,
    and bloomed toward white. The number that matters is a false approval, so both rules are measured on the same
    cases. A fault bound is the 99th percentile of the approved paintings and a breach must pass it by a further
    quarter, so nothing here is tuned to make an example fail.</div>`);
    L.push(`    <table><tr><th>defect family</th><th class="n">axes alone</th><th class="n">with faults</th><th class="n">with the pair</th><th class="n">cases</th></tr>
    ${Object.entries(hold.ensemble.byFamily).map(([fam, v]) => `<tr><td>${esc(fam)}</td>
      <td class="n"><span class="badge ${v.v1 ? "bad" : "ok"}">${esc(v.v1)}</span></td>
      <td class="n"><span class="badge ${v.v2 ? "bad" : "ok"}">${esc(v.v2)}</span></td>
      <td class="n"><span class="badge ${v.v3 ? "bad" : "ok"}">${esc(v.v3 == null ? "—" : v.v3)}</span></td>
      <td class="n">5</td></tr>`).join("")}</table>
    <div class="sub">The source pair is the same frame measured against the approved painting it was made from. An
    absolute bound cannot separate honest brushwork from a filter, because both raise the same reading; the difference
    between the two copies can. <b>${esc(hold.ensemble.pairFlaggedMissedByV2 || 0)}</b> of the ${esc(hold.ensemble.pairFlagged || 0)}
    filtered cases had been approved by the fault detectors, so the pair gate is the rule that refuses them. The
    tolerance is fixed before the run at <code>+${esc(num((next.pairGate || {}).tolerance && next.pairGate.tolerance.oversharp, 2))}</code>
    for over-sharpening and <code>+${esc(num((next.pairGate || {}).tolerance && next.pairGate.tolerance.halo, 3))}</code> for a halo.</div>`);
    if (hold.faults) {
      // Portraits and scenes are calibrated apart. One envelope over both set the over-sharp bound at 13.4, a value no
      // portrait reaches, so a sharpened portrait could not breach it. The table names the class of every bound.
      const classes = (hold.faults.bounds || {}).classes || null;
      const rowsFor = (label, b) => Object.entries(b || {}).map(([k, v]) => `<tr><td><code>${esc(k)}</code></td>
        <td>${esc(label)}</td><td class="n">${esc(v)}</td>
        <td class="n">${esc(Math.round((hold.faults.flagRate[k] || 0) * hold.cases))}</td></tr>`).join("");
      L.push(`<h3 style="margin:20px 0 8px">What the fault detectors treat as out of bounds</h3>
      <div class="sub">Each material class gets its own envelope: the 99th percentile of the approved paintings of the
      same class, with a breach at a further quarter above it. The second-to-last column is the bound, the last is how
      many of the ${esc(hold.cases)} held-out cases it flagged.</div>
      <table><tr><th>detector</th><th>class</th><th class="n">bound</th><th class="n">cases flagged</th></tr>
      ${classes ? Object.entries(classes).map(([c, b]) => rowsFor(c, b)).join("") : rowsFor("all", hold.faults.bounds)}</table>`);
    }
  }
  if ((dirs.rows || []).length) {
    L.push(`<h3 style="margin:22px 0 8px">Six directions per priority scene</h3>
    <div class="sub">The directions differ in composition, architecture, lighting and perspective, and the prompt says
    so. <b>Layout similarity</b> is the mean edge-grid agreement between the six frames of one scene: lower means they
    are not the same picture with a different seed.</div>`);
    const scenes = [...new Set(dirs.rows.map((r) => r.scene))];
    L.push(`<table><tr><th>scene</th><th class="n">frames</th><th class="n">mean control</th><th class="n">layout similarity</th><th class="n">highest pair</th><th class="n">luminance spread</th></tr>
    ${scenes.map((sc) => {
      const d = (dirs.diversity || {})[sc] || {};
      return `<tr><td>${esc(sc)}</td><td class="n">${esc(dirs.rows.filter((r) => r.scene === sc).length)}</td>
      <td class="n">${esc(num(d.controlMean))}</td><td class="n">${esc(num(d.layoutMean, 3))}</td>
      <td class="n">${esc(num(d.layoutMax, 3))}</td><td class="n">${esc(num(d.luminanceSpread, 3))}</td></tr>`;
    }).join("")}</table>`);
    L.push(`<div class="grid" style="margin-top:12px">${dirs.rows.map((r) => {
      const src = pageAsset(base, r.file);
      return `<section class="card"><div class="shot">${src ? `<a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(r.id)}"></a>` : ""}</div>
        <div class="body"><div class="head"><h3>${esc(r.direction)}</h3><span class="badge">${esc(r.scene)}</span><span class="badge">control ${esc(num(r.control))}</span></div>
        ${prefButtons(r.id, "direction")}</div></section>`;
    }).join("")}</div>`);
  }
  // The before-and-after: the first set named a view and a light, the second names a different building, a camera height
  // and a lens, and reads it first. The pair is shown side by side so a reader can judge the change, not read about it.
  const dirsB = next.directionsB || {};
  if ((dirsB.rows || []).length) {
    const cmp = next.directionsCompare || {};
    const scenes = [...new Set(dirsB.rows.map((r) => r.scene))];
    L.push(`<h3 style="margin:22px 0 8px">Before and after: the second composition set</h3>
    <div class="sub">Same brief, same seeds per slot, stronger composition words. <b>Similarity</b> is the mean edge-grid
    agreement between the six frames of a scene: lower is more distinct. The pass rule is fixed at
    <code>${esc(num(dirsB.distinctLayout, 2))}</code> or lower. Across the two sets a slot changed by
    <code>${esc(num(cmp.layoutMean, 3))}</code> on average, so the new words did move the picture.</div>
    <table><tr><th>scene</th><th class="n">first set</th><th class="n">second set</th><th class="n">pass rule</th><th>verdict</th></tr>
    ${scenes.map((sc) => {
      const a = ((next.directions || {}).diversity || {})[sc] || {};
      const b = (dirsB.diversity || {})[sc] || {};
      return `<tr><td>${esc(sc)}</td><td class="n">${esc(num(a.layoutMean, 3))}</td><td class="n">${esc(num(b.layoutMean, 3))}</td>
      <td class="n">${esc(num(dirsB.distinctLayout, 2))}</td>
      <td><span class="badge ${b.distinct ? "ok" : "bad"}">${b.distinct ? "distinct" : "too alike"}</span></td></tr>`;
    }).join("")}</table>`);
    const pairs = dirsB.rows.map((r) => {
      const before = (next.directions || {}).rows || [];
      const old = before.find((o) => o.id === r.id);
      const after = pageAsset(base, r.file);
      const was = old ? pageAsset(base, old.file) : null;
      return `<section class="card" style="grid-column:1/-1"><div class="shot" style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        ${was ? `<a href="${esc(was)}"><img loading="lazy" src="${esc(was)}" alt="first set ${esc(r.id)}"></a>` : ""}
        ${after ? `<a href="${esc(after)}"><img loading="lazy" src="${esc(after)}" alt="second set ${esc(r.id)}"></a>` : ""}</div>
        <div class="body"><div class="head"><h3>${esc(r.direction)}</h3><span class="badge">${esc(r.scene)}</span>
        <span class="badge">before: control ${esc(num(old && old.control))}</span><span class="badge">after: control ${esc(num(r.control))}</span></div>
        <div class="meas">left: first set. right: second set.</div></div></section>`;
    });
    L.push(`<div class="grid" style="margin-top:12px">${pairs.join("")}</div>`);
  }
  if ((next.retry || {}).rows && next.retry.rows.length) {
    const floor = (next.controlFloor || {}).q05;
    L.push(`<h3 style="margin:22px 0 8px">Bounded correction and regeneration: kept only when the measurement improves</h3>
    <div class="sub">Two levers, cheapest first. A deterministic pixel correction for every fired fault, then at most two
    repaints. A fix is accepted only when the fired fault clears, it adds no new fault, and the craft control stays above
    <code>${esc(num(floor))}</code>, the fifth percentile of the approved house. A rejected fix is kept with its numbers.</div>
    <table><tr><th>case</th><th>fired</th><th>correction clears</th><th class="n">before</th><th class="n">after</th><th>verdict</th></tr>
    ${next.retry.rows.map((r) => {
      const c = r.correction || {};
      return `<tr><td><code>${esc(r.case)}</code></td><td>${esc((r.fired || []).join(", ") || "—")}</td>
      <td>${esc((c.cleared || []).join(", ") || "—")}${(c.added || []).length ? ` <span class="badge bad" style="white-space:normal">adds ${esc(c.added.join(", "))}</span>` : ""}</td>
      <td class="n">${esc(num(r.before && r.before.control))}</td><td class="n">${esc(num(c.control))}</td>
      <td><span class="prefpill ${r.verdict === "corrected" || r.verdict === "repainted" ? "approve" : "reject"}">${esc(r.verdict || "—")}</span></td></tr>`;
    }).join("")}</table>`);
    const shots = next.retry.rows.filter((r) => (r.correction || {}).file);
    if (shots.length) {
      L.push(`<div class="grid" style="margin-top:12px">${shots.map((r) => {
        const before = pageAsset(base, r.source), after = pageAsset(base, r.correction.file);
        return `<section class="card" style="grid-column:1/-1"><div class="shot" style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          ${before ? `<a href="${esc(before)}"><img loading="lazy" src="${esc(before)}" alt="before ${esc(r.case)}"></a>` : ""}
          ${after ? `<a href="${esc(after)}"><img loading="lazy" src="${esc(after)}" alt="after ${esc(r.case)}"></a>` : ""}</div>
          <div class="body"><div class="head"><h3>${esc(r.case)}</h3><span class="prefpill ${r.verdict === "corrected" ? "approve" : "reject"}">${esc(r.verdict)}</span></div>
          <div class="meas">left: the candidate. right: the correction, ${esc(num(r.correction.control))} control.</div></div></section>`;
      }).join("")}</div>`);
    }
  }
  // The third set asks only for geometry: a camera position and a built shape the earlier sets never used.
  const dirsC = next.directionsC || {};
  if ((dirsC.rows || []).length) {
    const cmpC = next.directionsCompareC || {};
    const scenes = [...new Set(dirsC.rows.map((r) => r.scene))];
    L.push(`<h3 style="margin:22px 0 8px">The third composition set: geometry, not light</h3>
    <div class="sub">Each direction names a camera position and a shape the first two sets never used: a corridor ending
    in an apse, a view down from a balcony, a room seen through a doorway, a wall in raking view, a ceiling, an alcove.
    The negatives forbid the symmetrical hall and the centred desk, so a frame that only changes its light cannot satisfy
    its direction. ${(() => {
      const worst = scenes.map((sc) => ({ sc, d: ((dirsC.diversity || {})[sc] || {}).layoutMean }))
        .filter((x) => x.d != null).sort((a, b) => b.d - a.d)[0];
      return worst ? `The closest scene is <code>${esc(worst.sc)}</code> at <code>${esc(num(worst.d, 3))}</code> against the` +
        ` <code>${esc(num(dirsC.distinctLayout, 2))}</code> rule.` : "";
    })()}
    This set names its own directions, so there is no slot-by-slot delta against the second set: the spread inside each
    scene is the measurement.</div>
    <table><tr><th>scene</th><th class="n">second set</th><th class="n">third set</th><th class="n">pass rule</th><th class="n">mean luminance</th><th class="n">frames over the house level</th><th>verdict</th></tr>
    ${scenes.map((sc) => {
      const b = (next.directionsB.diversity || {})[sc] || {};
      const c = (dirsC.diversity || {})[sc] || {};
      return `<tr><td>${esc(sc)}</td><td class="n">${esc(num(b.layoutMean, 3))}</td><td class="n">${esc(num(c.layoutMean, 3))}</td>
      <td class="n">${esc(num(dirsC.distinctLayout, 2))}</td><td class="n">${esc(num(c.luminanceMean, 3))}</td>
      <td class="n">${esc((c.brightFrames || []).length)}/${esc(dirsC.rows.filter((r) => r.scene === sc).length)}</td>
      <td><span class="badge ${c.distinct ? "ok" : "bad"}">${c.distinct ? "distinct" : "too alike"}</span></td></tr>`;
    }).join("")}</table>
    <div class="sub">The set leads with the style clause and puts the built shape second. The first run put the direction
    first and came back as a pale corridor at 0.391 mean luminance, outside the family; the style clause is what brings it
    back to <code>${esc(num(0.308, 3))}</code>. The house level is <code>${esc(num(dirsC.houseLuminance, 3))}</code>, the 99th
    percentile of the approved scenes. Darker frames cost craft control, which is recorded per frame and not hidden.</div>
    <div class="grid" style="margin-top:12px">${dirsC.rows.map((r) => {
      const src = pageAsset(base, r.file);
      return `<section class="card"><div class="shot">${src ? `<a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="${esc(r.id)}"></a>` : ""}</div>
        <div class="body"><div class="head"><h3>${esc(r.direction)}</h3><span class="badge">${esc(r.scene)}</span><span class="badge">control ${esc(num(r.control))}</span></div>
        ${prefButtons(r.id, "direction")}</div></section>`;
    }).join("")}</div>`);
  }
  // Item 6: the light surfaces. This arithmetic is fixed, so it is computed here and not stored in a record.
  const tones = PAPER.table();
  L.push(`<h3 style="margin:22px 0 8px">The light surfaces: how far paper can be dimmed</h3>
  <table><tr><th>tone</th><th>paper and what it is</th><th class="n">dark ink</th><th class="n">muted ink</th><th>WCAG AA</th></tr>
  ${tones.map((t) => `<tr><td><code>${esc(t.id)}</code></td>
    <td><code>${esc(t.paper)}</code> <span class="sub">${esc(t.note)}</span></td>
    <td class="n">${t.body}:1</td><td class="n">${t.muted}:1</td>
    <td><span class="badge ${t.bodyPass && t.mutedPass ? "ok" : "bad"}">${t.bodyPass && t.mutedPass ? "passes" : "fails"}</span></td></tr>`).join("")}
  </table>
  <div class="sub">A near-white panel is the brightest thing on a dark screen and the eye re-adapts every time it looks at
  one. The binding constraint is not the body ink (12.5:1) but the muted ink at 5.16:1: dim the paper to
  <code>#e6dcc6</code> and it still passes at 4.67:1, dim it one step further and it fails at 4.49:1. That is the limit,
  and <code>tests/paper-tone.test.js</code> holds it. No stylesheet is changed by this lane.</div>`);
  L.push(`<div class="sub" style="margin-top:12px">Record: <code>${esc(NEXT)}</code>. Every frame here is new work; no
  approved painting, portrait or L-style design is replaced.</div>`);
  return L.join("\n");
}

/** The painting inside the real banner: caption contrast over the art, and glare against the interface. */
function ingameSection(galleryAbs, base, ingame, faults) {
  if (!ingame) return `<div class="empty"><b>No in-game measurement yet.</b> Run <code>node tools/qa/art-director/ingame-art.js --dir=QA/screenshots/art-next/directions</code>.</div>`;
  const L = [];
  const s = ingame.summary || {};
  L.push(`<div class="kpis">
    ${kpi(String(s.candidates || 0), "candidates shown in the real banner")}
    ${kpi(String(s.captionFails || 0), "captions below their contrast floor")}
    ${kpi(num(s.minRatio, 2), "worst caption contrast")}
    ${kpi(String(s.broken || 0), "pictures that did not paint")}
  </div>`);
  L.push(`<div class="sub">Measured from a screenshot of the real <code>.editorial-hero</code> at ${esc(ingame.width)} px,
  with the caption glyphs hidden and the scrim left in place, so the sampled pixels are exactly what the ink sits on.
  The floor is 4.5:1 for body text and 3:1 for large text. Glare is the picture's mean luminance against the panel.</div>`);
  L.push(`<table><tr><th>candidate</th><th class="n">caption contrast</th><th class="n">needs</th><th class="n">picture luminance</th><th class="n">glare</th><th>verdict</th></tr>
  ${(ingame.rows || []).map((r) => `<tr><td><code>${esc(r.file.split("/").pop())}</code></td>
    <td class="n"><span class="badge ${r.minRatio != null && r.minRatio < (r.minNeed || 4.5) ? "bad" : "ok"}">${esc(num(r.minRatio, 2))}</span></td>
    <td class="n">${esc(r.minNeed)}</td><td class="n">${esc(num(r.picture && r.picture.lum, 3))}</td>
    <td class="n">${esc(num(r.glare, 2))}</td><td><span class="prefpill ${r.verdict === "ok" ? "approve" : "reject"}">${esc(r.verdict)}</span></td></tr>`).join("")}</table>`);
  L.push(`<div class="grid" style="margin-top:12px">${(ingame.rows || []).slice(0, 6).map((r) => {
    const src = pageAsset(base, r.shot);
    return `<section class="card" style="grid-column:1/-1"><div class="shot">${src ? `<a href="${esc(src)}"><img loading="lazy" src="${esc(src)}" alt="banner with ${esc(r.file)}"></a>` : ""}</div>
      <div class="body"><div class="head"><h3>${esc(r.file.split("/").pop())}</h3><span class="badge ${r.minRatio != null && r.minRatio < (r.minNeed || 4.5) ? "bad" : "ok"}">caption ${esc(num(r.minRatio, 2))}:1</span></div>
      <div class="meas">the banner as the game draws it, ${esc(ingame.screen)} screen, ${esc(ingame.width)} px</div></div></section>`;
  }).join("")}</div>`);
  L.push(`<div class="sub" style="margin-top:12px">Record: <code>${esc(INGAME)}</code>. The original painting is not
  changed: this measures what a candidate would do in the same slot.</div>`);
  // The fault detectors on the art as the game draws it, screen by screen. A region smaller than the calibration size is
  // measured and named, but its breach is not counted as material: the fixed blur inside `oversharp` is wider on a small
  // crop. The source portraits are judged instead, at full size.
  if (faults && faults.summary) {
    const s = faults.summary;
    L.push(`<h3 style="margin:22px 0 8px">The art on real screens: fault detectors across the game</h3>
    <div class="sub">Every art region of the real interface, measured with the same detectors and the same class bounds as
    the paintings. ${esc(s.screens)} regions: ${Object.entries(s.byKind || {}).map(([k, v]) => `${esc(v)} ${esc(k)}`).join(", ")}.
    Darkest <code>${esc(s.darkest)}</code>, brightest <code>${esc(s.brightest)}</code>. Bright surfaces over the
    reporting level: ${(s.brightScreens || []).length ? esc(s.brightScreens.map((b) => b.screen).join(", ")) : "none"}.
    Burnt-out paint (<code>clipHigh</code>): ${(s.clipHigh || []).length ? esc(s.clipHigh.map((b) => b.screen).join(", ")) : "none"}.</div>
    <table><tr><th>screen</th><th>material</th><th class="n">short side</th><th class="n">luminance</th><th>breaches</th></tr>
    ${(faults.rows || []).map((r) => `<tr><td>${esc(r.screen)}</td><td>${esc(r.kind)}</td>
      <td class="n">${esc(r.short)}${r.small ? ` <span class="badge ${r.calibrated ? "ok" : "warn"}" style="white-space:normal">${r.calibrated ? "small, calibrated" : "small, not counted"}</span>` : ""}</td>
      <td class="n">${esc(num(r.luminance, 3))}</td>
      <td>${esc((r.material || []).join(", ") || "—")}${(r.vectorOnly || []).length ? ` <span class="badge" style="white-space:normal">vector only: ${esc(r.vectorOnly.join(", "))}</span>` : ""}</td></tr>`).join("")}</table>
    <div class="sub">${(s.smallRegions || []).length} region(s) are drawn smaller than ${esc(160)} px:
    ${(s.smallRegions || []).map((r) => `<code>${esc(r.screen)}</code> at ${esc(r.short)} px ${r.calibrated ? "is judged against the approved paintings resized to that size" : "has no size-matched bound, so it uses its class bound"}`).join("; ") || "none"}.
    A small crop is compared with a small painting, so its breach counts. The bound in force for each size is in
    <code>${esc(INGAME_FAULTS)}</code> under <code>sizeBounds</code>. The portraits those regions draw from are listed at
    full size: ${Object.entries(s.sourceBreaches || {}).length ? Object.entries(s.sourceBreaches).map(([f, b]) => `<code>${esc(f)}</code> (${esc(b.join(", "))})`).join(", ") : "no source portrait breaches a bound"}.</div>
    <div class="sub">A painted surface brighter than the approved paintings of its class is reported as
    <code>brightSurface</code>. The level is the 99th percentile of the approved mean luminance: portrait
    <code>${esc(num((s.surfaceLevel || {}).portrait, 3))}</code>, scene <code>${esc(num((s.surfaceLevel || {}).scene, 3))}</code>.
    Over it: ${(s.brightSurfaces || []).length ? esc(s.brightSurfaces.map((b) => b.screen).join(", ")) : "none"}.</div>`);
  }
  return L.join("\n");
}

/** The owner's votes joined to the measurements, and the exact steps to open the gallery and export them. */
function prefsSection(galleryAbs, base, prefs) {
  const L = [];
  L.push(`<div class="sub"><b>How to open this review and export your choices.</b> In the project folder run
  <code>npm run art:review</code>, then open <code>http://127.0.0.1:8017/</code> in a browser on this machine. Every frame
  has three buttons: <b>Keep</b>, <b>Not sure</b>, <b>No</b>. Press <b>Export choices</b> to download
  <code>owner-preference.json</code>; it stays local. To learn from it, run
  <code>python tools/gpu/art_prefs.py --file=&lt;path to owner-preference.json&gt;</code>. Nothing is sent anywhere.</div>`);
  if (!prefs) {
    L.push(`<div class="empty"><b>No preference file has been read yet.</b> The buttons above record your choices in this
    browser; export them when you are ready. A simulation (<code>--simulate</code>) shows the machinery and is always
    labelled as one.</div>`);
    return L.join("\n");
  }
  if (prefs.source === "simulation") L.push(`<div class="note"><b>This is a simulation</b>, not the owner's data: the votes were generated from the axes to test the learner. It says nothing about what you like.</div>`);
  L.push(`<div class="kpis">
    ${kpi(String(prefs.votes), prefs.source === "simulation" ? "simulated votes" : "your votes")}
    ${kpi(String(prefs.counts["objective-no"] || 0), "rejections the measurements also explain")}
    ${kpi(String(prefs.counts["preference-no"] || 0), "rejections only you explain (taste, not a defect)")}
    ${kpi(prefs.fit && prefs.fit.trained ? `${prefs.fit.loocv.correct}/${prefs.fit.loocv.of}` : "—", "leave-one-out agreement of the learned ordering")}
  </div>`);
  L.push(`<table><tr><th>axis</th><th class="n">mean on keep</th><th class="n">mean on no</th><th class="n">keep minus no</th></tr>
  ${Object.entries(prefs.profile || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${esc(num(v.keep, 1))}</td><td class="n">${esc(num(v.no, 1))}</td><td class="n">${esc(num(v.separation, 1))}</td></tr>`).join("")}</table>`);
  L.push(`<div class="sub">The fit orders candidates; it never approves one. Approval still needs every axis to pass, and
  a defect is never outvoted by taste. Record: <code>${esc(PREFS)}</code>${prefs.source ? `, source <code>${esc(prefs.source)}</code>` : ""}.</div>`);
  return L.join("\n");
}

function build({ base, out }) {
  const galleryAbs = path.resolve(out);
  const evidence = evidenceDigest(base);
  fs.mkdirSync(galleryAbs, { recursive: true });
  const src = loadSources(base);
  // The page can load only what sits in this folder, so every picture is copied in before the markup is written.
  ASSETS = assetStore(galleryAbs);
  const counts = {
    courts: src.courts ? (src.courts.directions || []).filter((d) => d.variant !== "shipped").length : 0,
    laws: src.laws && (src.laws.screens || [])[0] ? ((src.laws.screens[0].directions || []).length) : 0,
    artwork: src.art ? (src.art.items || []).length : 0,
    artworkRejected: src.art ? (src.art.rejected || []).length : 0,
    study: src.study ? (src.study.frames || []).length : 0,
  };
  const nav = `<nav class="top"><a href="#studio">Visual studio</a><a href="#courts">Courts directions</a><a href="#laws">Laws layouts</a>
    <a href="#artwork">Artwork candidates</a>    <a href="#refine">Refinement candidates</a><a href="#study">Guidance and size</a><a href="#judge">Judgment</a><a href="#next">Next generation</a><a href="#ingame">In game</a><a href="#prefs">Your choices</a><a href="#how">How to read this</a></nav>`;

  const body = [
    `<div id="prefbar"><b>Your choices</b><span>Keep, not sure or no under any frame. Saved in this browser only and never sent anywhere.</span>
      <span><b id="prefCount">0</b> chosen</span><button id="prefExport" type="button">Export choices</button>
      <button id="prefClear" type="button">Clear</button></div>`,
    `<h2 id="studio">Federalis Visual Studio — the art where the game shows it</h2><div class="sec">${VS.studioSection({
      base, faults: src.ingameFaults, next: src.next, study: src.study, judge: src.judge, ingame: src.ingame,
      h: { esc, num, kpi, prefButtons, pageAsset },
    })}</div>`,
    `<h2 id="courts">Courts directions — pending review</h2><div class="sec">${courtsSection(galleryAbs, base, src.courts)}</div>`,
    `<h2 id="laws">Laws layouts — the thinnest workspace</h2><div class="sec">${lawsSection(galleryAbs, base, src.laws)}</div>`,
    `<h2 id="artwork">Artwork candidates — generated, not approved</h2><div class="sec">${artSection(galleryAbs, base, src.art)}</div>`,
    `<h2 id="refine">Refinement candidates — the three weakest paintings</h2><div class="sec">${refineSection(galleryAbs, base, src.refine)}</div>`,
    `<h2 id="study">Guidance and size — copying, ControlNet, and the band</h2><div class="sec">${studySection(galleryAbs, base, src.study)}</div>`,
    `<h2 id="judge">Judgment — four axes, three instruments, one abstention</h2><div class="sec">${judgmentSection(galleryAbs, base, src.judge)}</div>`,
    `<h2 id="next">Next generation — holdouts, faults and six directions</h2><div class="sec">${nextSection(galleryAbs, base, src.next)}</div>`,
    `<h2 id="ingame">The painting where the game puts it</h2><div class="sec">${ingameSection(galleryAbs, base, src.ingame, src.ingameFaults)}</div>`,
    `<h2 id="prefs">Your choices, and what they mean</h2><div class="sec">${prefsSection(galleryAbs, base, src.prefs)}</div>`,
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
      <code>${esc(ART)}</code>, <code>${esc(REFINE)}</code>, <code>${esc(STUDY)}</code>.</div></div>`,
  ].join("\n");

  const html = page({
    title: "Owner review: visual studio, Courts, Laws and new artwork",
    nav,
    body,
    revision: REVISION,
    evidence: evidence.sha256,
    footer: `Built ${esc(new Date().toISOString())} from revision ${esc(REVISION || "unknown")} by
      <code>tools/qa/art-director/artwork-lab-gallery.js</code>. Courts ${counts.courts}, Laws ${counts.laws}, artwork
      ${counts.artwork} candidate(s), ${counts.study} study frame(s). Nothing here is merged, selected or approved.`,
  });
  fs.writeFileSync(path.join(galleryAbs, "index.html"), html);
  ASSETS = null;

  // Every link the page carries must resolve on disk, inside this folder: the server refuses to climb out of it.
  const links = checkLinks(galleryAbs, html);
  const checked = links.checked, missing = links.missing, outside = links.outside;

  const summary = {
    schema: "federalis.art.lab.gallery/1",
    at: new Date().toISOString(),
    revision: REVISION,
    base: path.relative(ROOT, path.resolve(base)).split(path.sep).join("/") || ".",
    out: path.relative(ROOT, galleryAbs).split(path.sep).join("/"),
    pages: ["index.html"],
    sources: {
      courts: { file: COURTS, found: !!src.courts, directions: counts.courts },
      laws: { file: LAWS, found: !!src.laws, directions: counts.laws },
      artwork: { file: ART, found: !!src.art, candidates: counts.artwork, rejected: counts.artworkRejected },
      refine: { file: REFINE, found: !!src.refine, candidates: src.refine ? (src.refine.candidates || []).length : 0 },
      study: { file: STUDY, found: !!src.study, frames: counts.study },
      judge: {
        file: JUDGE,
        found: !!src.judge,
        revision: src.judge ? src.judge.revision || null : null,
        frames: src.judge && src.judge.ensemble ? Object.keys(src.judge.ensemble.axesByFrame || {}).length : 0,
        counts: src.judge && src.judge.ensemble ? src.judge.ensemble.counts || null : null,
      },
    },
    study: src.study
      ? {
          frames: counts.study,
          outcomes: src.study.outcomes || null,
          retries: src.study.retries || null,
          rankerCheck: src.study.rankerCheck
            ? { separated: src.study.rankerCheck.separated, cases: src.study.rankerCheck.cases }
            : null,
          agreement: src.study.agreement
            ? Object.fromEntries(Object.entries(src.study.agreement).filter(([k]) => k !== "rows"))
            : null,
          bands: src.study.bands
            ? { band: src.study.bands.band, dpr: src.study.bands.dpr, cuts: Object.keys(src.study.bands.rows || {}).length }
            : null,
        }
      : null,
    counts,
    evidence,
    links: { checked, missing, outside },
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
  return { galleryAbs, summary, missing, outside };
}

function main() {
  const base = path.resolve(arg("dir") || arg("fixture") || ROOT);
  const out = arg("out") || path.join(base, "QA/screenshots/artwork-lab/gallery");
  const { galleryAbs, summary, missing, outside } = build({ base, out: path.resolve(out) });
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
  if (outside.length) {
    console.error("links outside the gallery folder: " + outside.join("; "));
    process.exitCode = 1;
    return;
  }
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
  // A game script served as octet-stream is refused by the browser's strict MIME check, and the screen stays blank. The
  // type is part of what makes the served page the shipped page.
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".ico": "image/x-icon",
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
 *
 * Three routes, three ranges, and no other answer. The gallery folder is the only directory that may be browsed. The game
 * is reachable only through `/game/`, and only for the files a page needs to draw: its page, its scripts and styles, and
 * the portrait and scene manifests and pictures. Every other path in the repository has no route, so a request for a save,
 * a screenshot, a tool or the git directory cannot become a file read. The checks live in `visual-studio.js` and are
 * tested there; this function only turns their answer into a status code.
 */
function serve(dir, port = 8017) {
  const root = path.resolve(dir);
  /** Send one file from an absolute path, with the same read-only contract as the gallery. */
  const send = (req, res, file, extra = {}) => {
    fs.readFile(file, (err, body) => {
      if (err) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found");
        return;
      }
      res.writeHead(200, {
        "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
        "x-content-type-options": "nosniff",
        ...extra,
      });
      res.end(req.method === "HEAD" ? undefined : body);
    });
  };
  /** A refused or missing path, named, so the reason is visible and not a generic error page. */
  const deny = (res, got) => {
    res.writeHead(got.status, { "content-type": "text/plain; charset=utf-8" }).end(String(got.why) + "\n");
  };
  const server = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { allow: "GET, HEAD", "content-type": "text/plain; charset=utf-8" }).end("the studio is read-only\n");
      return;
    }
    const url = (req.url || "/").split("?")[0];
    // The studio: the shipped page plus one scenario's boot script. The game is served, never modified on disk.
    if (url === "/scene" || url.startsWith("/scene/")) {
      const id = url.replace(/^\/scene\/?/, "").replace(/\/+$/, "");
      let page = null;
      if (/^[a-z0-9-]{1,32}$/.test(id)) {
        try {
          page = VS.scenePage(id, fs.readFileSync(path.join(ROOT, "index.html"), "utf8"));
        } catch (e) {
          res.writeHead(500, { "content-type": "text/plain; charset=utf-8" }).end("the game page could not be read: " + e.message);
          return;
        }
      }
      if (!page) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" })
          .end("unknown scenario: " + id + "\nknown: " + VS.SCENARIOS.map((s) => s.id).join(", "));
        return;
      }
      // The page itself carries the sandbox, so a scenario opened directly in a tab also has an opaque origin and cannot
      // reach this origin's storage. The parent frame sets the same attribute; two layers, one policy.
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
        "x-content-type-options": "nosniff", "content-security-policy": "sandbox allow-scripts" });
      res.end(req.method === "HEAD" ? undefined : page);
      return;
    }
    // The game's own files, under their own prefix, so they cannot shadow the gallery's copied images in `assets/`.
    if (url.startsWith("/game/")) {
      const got = VS.gameFile(ROOT, url.slice("/game/".length));
      if (got.status !== 200) return deny(res, got);
      return send(req, res, got.file, { "cache-control": "no-store" });
    }
    const got = VS.galleryFile(root, url);
    if (got.status !== 200) return deny(res, got);
    return send(req, res, got.file);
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
  evidenceDigest,
  checkLinks,
  assetStore,
  pageAsset,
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
  REFINE,
  STUDY,
  rubricMean,
  REVIEW_DIMS,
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
