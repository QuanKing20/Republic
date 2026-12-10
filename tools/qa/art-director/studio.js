"use strict";
// The owner's comparison studio: one HTML file, no per-comparison commands.
//
// The Art Director only learns from verified human verdicts, and the expensive resource is the owner's
// attention. Asking for a terminal command per pair wastes it. `--build` writes a single self-contained
// page (the rendered candidates are copied next to it) that walks the owner through every open comparison
// with two keys and a click, then emits one `verdicts.json` for `review.js --import`.
//
// Three rules make the output usable as evidence:
//   * Blind. The page shows "A" and "B", never the variant name, model measurement or which candidate is
//     the current build. Nothing that would tell the owner which answer a model expects is rendered before
//     the choice; the labels are revealed on the summary screen afterwards.
//   * Spoiler-free. No simulation state, story text or outcome from later in the game is shown. Only the
//     two renders and the screen they come from.
//   * Honest. "Too close to call" and "Neither" are first-class answers, and the summary states how many
//     verdicts were usable so nothing is silently dropped.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..", "..");
const sha = buf => crypto.createHash("sha256").update(buf).digest("hex");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

// A review is only evidence about the designs it actually showed. The manifest digest covers which designs
// existed, in which order, at which widths and with which bytes; the page and the verdict both carry it, so a
// verdict can never be applied to a gallery that was rebuilt, reordered or recoloured after the owner looked.
const canonical = v => Array.isArray(v) ? v.map(canonical)
  : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]))
  : v;
const digestJson = v => sha(Buffer.from(JSON.stringify(canonical(v))));

/** Digest of a gallery manifest or verdict: ids, order, widths and per-width image digests, nothing else. */
function manifestDigestOf(doc) {
  const widths = (doc.widths || []).map(String);
  const rows = Array.isArray(doc.candidates)
    ? doc.candidates.map(c => ({ id: c.id, screen: c.screen || doc.screen || null, images: c.sha256 || {} }))
    : (doc.decisions || []).map(d => ({ id: d.id, screen: d.screen || doc.screen || null,
        images: Object.fromEntries(Object.entries(d.images || {}).map(([w, m]) => [String(w), (m && m.sha256) || null])) }));
  const candidates = rows.map(r => ({ id: r.id, screen: r.screen,
    images: Object.fromEntries(widths.filter(w => r.images[w]).map(w => [w, r.images[w]])) }));
  return "sha256:" + digestJson({ schema: String(doc.schema || "").replace(".built", ""), screen: doc.screen || null,
    version: doc.version === undefined ? null : doc.version, widths, candidates });
}

/** Digest of a blinded studio manifest: decision ids, screens and both sides' digests, in presentation order. */
function studioManifestDigest(doc) {
  const decisions = (doc.decisions || []).map(d => ({
    id: d.id, screen: d.screen || null,
    left: d.leftSha || (d.left && d.left.sha256) || null,
    right: d.rightSha || (d.right && d.right.sha256) || null,
  }));
  return "sha256:" + digestJson({ schema: "republic.art.studio/1", decisions });
}

/** Deterministic shuffle so the A/B assignment is reproducible from the seed, not from the file order. */
function rng(seed) {
  // A bare xorshift32 returns ~0 on its first draw for every small seed, which silently pinned every
  // candidate to the same side. Sixteen discarded draws warm the state up; the generator is still fully
  // reproducible from the seed, which is what the blinding needs.
  let s = seed >>> 0 || 1;
  const next = () => (s ^= s << 13, s >>>= 0, s ^= s >> 17, s ^= s << 5, s >>>= 0, s / 4294967296);
  for (let i = 0; i < 16; i++) next();
  return next;
}

/**
 * Build decisions from a manifest or from a candidates report.
 * Manifest: {title?, screen?, comparisons:[{a, b, screen?, note?}]}
 * Report:   the JSON written by candidates.js (candidates[].digest only; renders are read from `rendered`)
 */
function decisionsFrom(input, seed = 7) {
  const items = [];
  if (Array.isArray(input.comparisons)) {
    for (const [i, c] of input.comparisons.entries()) {
      if (!c || !c.a || !c.b) throw new Error("comparison " + i + " needs both a and b image paths");
      items.push({ screen: c.screen || input.screen || "screen", a: c.a, b: c.b, note: c.note || null });
    }
  } else if (Array.isArray(input.rendered)) {
    // every candidate against the shipped build, which is the comparison the owner actually needs to make
    const base = input.rendered.find(r => r.variant === "base") || input.rendered[0];
    for (const r of input.rendered) {
      if (r === base) continue;
      items.push({ screen: (input.state || {}).tab || "screen", a: base.file, b: r.file, note: null });
    }
  } else {
    throw new Error("nothing to compare: give a manifest with comparisons[] or a candidates report with rendered[]");
  }
  const r = rng(seed);
  return items.map((it, i) => {
    // the digests travel with the decision so the importer can prove the image it read is the image shown
    const ba = fs.readFileSync(path.resolve(ROOT, it.a)), bb = fs.readFileSync(path.resolve(ROOT, it.b));
    const swap = r() < 0.5;
    return {
      id: "p" + String(i + 1).padStart(3, "0"), screen: it.screen, note: it.note,
      left: swap ? it.b : it.a, right: swap ? it.a : it.b,
      leftSha: swap ? sha(bb) : sha(ba), rightSha: swap ? sha(ba) : sha(bb),
    };
  });
}

/** Copy the renders into the studio so the page works by double-clicking, and hide their names while doing it. */
function materialise(decisions, out) {
  const dir = path.join(out, "assets");
  fs.mkdirSync(dir, { recursive: true });
  const used = new Map();
  return decisions.map(d => {
    const copy = (src, side) => {
      const file = d.id + "-" + side + ".png";
      fs.copyFileSync(path.resolve(ROOT, src), path.join(dir, file));
      return "assets/" + file;
    };
    const rel = f => path.relative(ROOT, path.join(dir, f)).split(path.sep).join("/");
    const leftFile = copy(d.left, "a"), rightFile = copy(d.right, "b");
    // The page loads the copies by their page-relative name; the importer needs the repository-relative path of
    // the same file, or it looks for `assets/pNNN-a.png` at the repo root and rejects every verdict.
    return { ...d, leftFile, rightFile, leftCopy: rel(path.basename(leftFile)), rightCopy: rel(path.basename(rightFile)), leftPath: d.left, rightPath: d.right };
  });
}

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function page(title, decisions, manifest) {
  // Only what the page needs to draw and to prove which image it showed. The variant names and the
  // original paths stay in studio.json, off the page: the page must not contain the answer key.
  const data = JSON.stringify({ schema: "republic.art.studio/1", title, manifest: manifest || null, decisions: decisions.map(d => ({ id: d.id, screen: d.screen, leftFile: d.leftFile, rightFile: d.rightFile, leftCopy: d.leftCopy, rightCopy: d.rightCopy, leftSha: d.leftSha, rightSha: d.rightSha })) });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
:root{--slate:#0d121a;--ink:#151d28;--brass:#c9a24e;--paper:#f0e8d6;--dim:#8c8778;--line:#2a3442}
*{box-sizing:border-box}
body{margin:0;background:var(--slate);color:var(--paper);font:15px/1.5 "Iowan Old Style","Palatino Linotype",Georgia,serif}
header{padding:18px 26px;border-bottom:1px solid var(--line);display:flex;align-items:baseline;gap:18px;flex-wrap:wrap}
h1{font-size:19px;margin:0;letter-spacing:.02em}
.sub{color:var(--dim);font-size:13px}
.bar{margin-left:auto;min-width:180px;height:6px;background:#1d2531;border-radius:3px;overflow:hidden}
.bar>i{display:block;height:100%;width:0;background:var(--brass);transition:width .25s ease}
main{padding:22px 26px 40px;max-width:1500px;margin:0 auto}
.board{display:grid;grid-template-columns:1fr 1fr;gap:20px}
figure{margin:0;background:var(--ink);border:1px solid var(--line);border-radius:6px;overflow:hidden;cursor:pointer;transition:border-color .12s,box-shadow .12s}
figure:hover{border-color:#4a5768}
figure.sel{border-color:var(--brass);box-shadow:0 0 0 2px rgba(201,162,78,.28)}
figure img{display:block;width:100%;height:auto}
figcaption{padding:9px 12px;font-size:12.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);display:flex;justify-content:space-between}
figcaption b{color:var(--paper);letter-spacing:.2em}
.ask{margin:22px 0 14px;font-size:17px}
.ask span{color:var(--dim);font-size:14px}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
button{font:inherit;font-size:15px;padding:11px 20px;border-radius:5px;border:1px solid var(--line);background:#1b2330;color:var(--paper);cursor:pointer;min-height:46px}
button:hover{background:#232d3d}
button:focus-visible{outline:3px solid var(--brass);outline-offset:2px}
button.primary{background:var(--brass);color:#1a1509;border-color:var(--brass);font-weight:600}
button.quiet{background:transparent;color:var(--dim)}
kbd{font:12px/1 ui-monospace,Menlo,monospace;background:#0a0e14;border:1px solid var(--line);border-radius:4px;padding:2px 5px;color:var(--paper)}
.hint{color:var(--dim);font-size:13px;margin-top:16px}
.done{display:none}
.done h2{font-size:22px;margin:0 0 6px}
table{width:100%;border-collapse:collapse;margin:18px 0;font-size:14px}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line)}
th{color:var(--dim);font-weight:400;font-size:12.5px;letter-spacing:.1em;text-transform:uppercase}
td.win{color:var(--brass)}
td.tie{color:var(--dim)}
.note{background:#141b25;border-left:3px solid var(--brass);padding:12px 14px;font-size:13.5px;color:#cfc8b6;margin:16px 0;border-radius:0 4px 4px 0}
a.dl{display:inline-block;text-decoration:none}
</style></head><body>
<header><h1>${esc(title)}</h1><span class="sub" id="step">Comparison 1</span><div class="bar"><i id="progress"></i></div></header>
<main>
  <section id="review">
    <div class="board">
      <figure id="fA" tabindex="0" role="button" aria-label="Choose candidate A"><img id="imgA" alt="Candidate A render"><figcaption><b>A</b><span id="shotA"></span></figcaption></figure>
      <figure id="fB" tabindex="0" role="button" aria-label="Choose candidate B"><img id="imgB" alt="Candidate B render"><figcaption><b>B</b><span id="shotB"></span></figcaption></figure>
    </div>
    <p class="ask">Which of these two looks like the Republic you want? <span id="prompt"></span></p>
    <div class="row">
      <button id="pickA" class="primary">A is better <kbd>1</kbd></button>
      <button id="pickB" class="primary">B is better <kbd>2</kbd></button>
      <button id="pickTie">Too close to call <kbd>3</kbd></button>
      <button id="pickNone" class="quiet">Neither works <kbd>0</kbd></button>
    </div>
    <p class="hint">Both images are the same game state at 1440&nbsp;&times;&nbsp;900. You are not being told which is the current build. <kbd>←</kbd> goes back one comparison.</p>
  </section>
  <section id="done" class="done">
    <h2>All comparisons answered</h2>
    <p class="sub" id="tally"></p>
    <div class="note" id="reveal"></div>
    <table id="summary"><thead><tr><th>Comparison</th><th>Screen</th><th>Pair</th><th>Your answer</th></tr></thead><tbody></tbody></table>
    <div class="row"><button id="save" class="primary">Save my verdicts</button><button id="again" class="quiet">Review again</button></div>
    <p class="hint" id="savedHint"></p>
  </section>
</main>
<script>
const STUDIO = ${data};
const KEY = "republic.art.studio/" + (STUDIO.manifest || STUDIO.decisions.length + "/" + STUDIO.decisions.map(d => d.id).join(","));
const SKEY = "republic.art.studio.session/" + (STUDIO.manifest || KEY);
let SESSION = null;
try { SESSION = JSON.parse(localStorage.getItem(SKEY) || "null"); } catch (e) {}
if (!SESSION || !SESSION.id || SESSION.manifest !== (STUDIO.manifest || null)) {
  SESSION = { id: "session-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e9).toString(36),
    started: new Date().toISOString(), manifest: STUDIO.manifest || null };
  try { localStorage.setItem(SKEY, JSON.stringify(SESSION)); } catch (e) {}
}
let at = 0, answers = {};
try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw); answers = s.answers || {}; at = Math.min(s.at || 0, STUDIO.decisions.length); } } catch (e) {}
const $ = id => document.getElementById(id);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ answers, at })); } catch (e) {} };
function paint() {
  if (at >= STUDIO.decisions.length) return finish();
  const d = STUDIO.decisions[at], prev = answers[d.id];
  $("review").style.display = "block"; $("done").style.display = "none";
  $("imgA").src = d.leftFile; $("imgB").src = d.rightFile;
  $("shotA").textContent = d.screen; $("shotB").textContent = d.screen;
  $("prompt").textContent = "This is " + d.screen.replace(/^./, c => c.toUpperCase()) + ".";
  $("step").textContent = "Comparison " + (at + 1) + " of " + STUDIO.decisions.length;
  $("progress").style.width = (100 * at / STUDIO.decisions.length) + "%";
  $("fA").className = prev === "a" ? "sel" : ""; $("fB").className = prev === "b" ? "sel" : "";
  save();
}
function answer(v) {
  const d = STUDIO.decisions[at];
  answers[d.id] = v; at++;
  if (at >= STUDIO.decisions.length) finish(); else paint();
  save();
}
function finish() {
  $("review").style.display = "none"; $("done").style.display = "block";
  $("progress").style.width = "100%";
  $("step").textContent = "Complete";
  const decided = STUDIO.decisions.filter(d => answers[d.id] === "a" || answers[d.id] === "b");
  $("tally").textContent = decided.length + " of " + STUDIO.decisions.length + " comparisons recorded a preference; "
    + STUDIO.decisions.filter(d => answers[d.id] === "tie").length + " were too close to call and "
    + STUDIO.decisions.filter(d => answers[d.id] === "none").length + " found neither candidate acceptable.";
  $("reveal").textContent = "A and B were two rendered candidates for each screen in a random order, and which side a candidate appeared on is recorded with your answer. The page never showed which was the current build.";
  const rows = STUDIO.decisions.map(d => {
    const v = answers[d.id] || "unanswered";
    const which = v === "a" ? "A" : v === "b" ? "B" : v === "tie" ? "tie" : v === "none" ? "neither" : "\\u2014";
    const cls = v === "a" || v === "b" ? "win" : "tie";
    return "<tr><td>" + d.id + "</td><td>" + d.screen + "</td><td class=\\"" + cls + "\\">" + which + "</td></tr>";
  }).join("");
  $("summary").querySelector("tbody").innerHTML = rows;
  $("save").dataset.ready = "1";
}
function verdicts() {
  return {
    schema: "republic.art.studio/1", title: STUDIO.title, created: new Date().toISOString(),
    note: "Recorded in the comparison studio. Each answer names the image shown on that side and its sha256, so the importer can prove it read the image the owner saw.",
    session: { id: SESSION.id, started: SESSION.started, manifest: STUDIO.manifest || null },
    manifest: STUDIO.manifest || null, absoluteApproval: false,
    decisions: STUDIO.decisions.map(d => {
      const v = answers[d.id] || null;
      return { id: d.id, screen: d.screen, choice: v === "a" ? "left" : v === "b" ? "right" : v === "tie" ? "tie" : v === "none" ? "neither" : "unanswered",
        left: { path: d.leftCopy, sha256: d.leftSha }, right: { path: d.rightCopy, sha256: d.rightSha } };
    })
  };
}
$("pickA").onclick = () => answer("a");
$("pickB").onclick = () => answer("b");
$("pickTie").onclick = () => answer("tie");
$("pickNone").onclick = () => answer("none");
$("fA").onclick = () => answer("a"); $("fB").onclick = () => answer("b");
$("again").onclick = () => { at = 0; paint(); };
$("save").onclick = () => {
  const blob = new Blob([JSON.stringify(verdicts(), null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "verdicts.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $("savedHint").textContent = "Saved as verdicts.json. Hand that single file back and it becomes preference evidence \\u2014 no further commands are needed for individual comparisons.";
};
addEventListener("keydown", e => {
  if (e.key === "1") answer("a"); else if (e.key === "2") answer("b");
  else if (e.key === "3") answer("tie"); else if (e.key === "0") answer("none");
  else if (e.key === "ArrowLeft" && at > 0) { at--; paint(); }
  else if (e.key === "Enter" && at >= STUDIO.decisions.length) $("save").click();
});
paint();
</script>
</body></html>`;
}

/**
 * The gallery page: several designs at once, full size on demand, several favorites, an explicit "none of these",
 * optional component notes and head-to-head only among the designs the owner shortlisted.
 *
 * Deliberately thin: it shares the studio's palette and its hash-bound export, and adds no second comparison tool.
 * It is blind in the same way: designs are numbered, never named, and nothing says which is the build as it ships.
 */
function galleryPage(title, meta, candidates) {
  const data = JSON.stringify({
    schema: "republic.art.gallery/1", title, screen: meta.screen, version: meta.version, widths: meta.widths,
    manifest: meta.manifest || null, manifestPath: meta.manifestPath || null,
    candidates: candidates.map((c, i) => ({
      id: c.id, label: "Design " + (i + 1), alt: "Rendered design " + (i + 1) + " for " + meta.screen,
      images: Object.fromEntries(meta.widths.map(w => [w, { file: c.copies[w], copy: c.copies[w], path: c.paths[w], sha256: c.sha256[w] }])),
    })),
  });
  const comps = [["layout", "Layout"], ["artwork", "Artwork"], ["hierarchy", "Hierarchy"], ["controls", "Controls"], ["charts", "Charts"]];
  const compRows = comps.map(([k, label]) => '<div class="crow" data-comp="' + k + '"><span>' + label + '</span>'
    + '<button data-v="good">Strong</button><button data-v="fine">Fine</button><button data-v="poor">Weak</button></div>').join("");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
:root{--slate:#0d121a;--ink:#151d28;--brass:#c9a24e;--paper:#f0e8d6;--dim:#9a9484;--line:#2a3442;--win:#7fc79b}
*{box-sizing:border-box}
body{margin:0;background:var(--slate);color:var(--paper);font:15px/1.5 "Iowan Old Style","Palatino Linotype",Georgia,serif}
header{padding:16px 26px;border-bottom:1px solid var(--line);display:flex;align-items:baseline;gap:18px;flex-wrap:wrap;position:sticky;top:0;background:#0d121af2;backdrop-filter:blur(6px);z-index:5}
h1{font-size:18px;margin:0;letter-spacing:.02em}
.sub{color:var(--dim);font-size:12.5px}
.count{margin-left:auto;color:var(--dim);font-size:12.5px}
main{padding:20px 26px 150px;max-width:1760px;margin:0 auto}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
@media (max-width:1500px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.tile{background:var(--ink);border:1px solid var(--line);border-radius:8px;overflow:hidden;display:flex;flex-direction:column}
.tile.fav{border-color:var(--brass);box-shadow:0 0 0 2px rgba(201,162,78,.25)}
.thumb{display:block;width:100%;background:#0a0e14;cursor:zoom-in;border:0;padding:0;overflow:hidden;max-height:420px}
.thumb img{display:block;width:100%;height:100%;object-fit:cover;object-position:top center}
.tmeta{display:flex;align-items:center;gap:10px;padding:10px 12px;border-top:1px solid var(--line)}
.tmeta b{font:600 14px var(--sans)}
.tmeta small{color:var(--dim);font-size:11.5px}
.tmeta .sp{margin-left:auto;display:flex;gap:6px}
button{font:inherit;font-size:13.5px;padding:9px 14px;border-radius:5px;border:1px solid var(--line);background:#1b2330;color:var(--paper);cursor:pointer;min-height:40px}
button:hover{background:#232d3d}
button:focus-visible{outline:3px solid var(--brass);outline-offset:2px}
button.primary{background:var(--brass);color:#1a1509;border-color:var(--brass);font-weight:600}
button.quiet{background:transparent;color:var(--dim)}
button[aria-pressed="true"]{background:#2b3a2e;border-color:var(--win);color:#dff3e6}
.star[aria-pressed="true"]{border-color:var(--brass);color:var(--brass)}
.shortbar{position:fixed;left:0;right:0;bottom:0;z-index:6;background:#0b1017f2;border-top:1px solid var(--line);padding:12px 26px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.chips{display:flex;gap:8px;flex-wrap:wrap;min-height:40px;align-items:center}
.chip{border:1px solid var(--brass);border-radius:999px;padding:6px 12px;font:600 12px var(--sans);color:var(--paper);background:#1a1f16}
.chip button{border:0;background:transparent;color:var(--dim);padding:0 0 0 6px;min-height:0;font-size:13px}
.hint{color:var(--dim);font-size:12.5px}
.lb{position:fixed;inset:0;background:#05080cf7;z-index:20;display:none;grid-template-rows:auto 1fr;padding:14px 22px 18px}
.lb.on{display:grid}
.lbbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid var(--line)}
.lbbar b{font:600 16px var(--serif)}
.lbbody{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;min-height:0;padding-top:12px}
.canvas{overflow:auto;background:#0a0e14;border:1px solid var(--line);border-radius:6px;display:flex;justify-content:center;align-items:flex-start}
.canvas img{display:block;max-width:100%;height:auto}
.canvas.actual{align-items:flex-start}
.canvas.actual img{max-width:none;width:auto}
.notes{overflow:auto;background:var(--ink);border:1px solid var(--line);border-radius:6px;padding:12px 14px}
.notes h3{font:600 11px/1.6 var(--sans);letter-spacing:.16em;text-transform:uppercase;color:var(--brass);margin:0 0 8px}
.crow{display:grid;grid-template-columns:78px repeat(3,1fr);gap:5px;align-items:center;margin-bottom:7px}
.crow span{font:600 11px var(--sans);color:var(--dim);letter-spacing:.04em}
.crow button{padding:7px 0;min-height:34px;font-size:11.5px}
textarea{width:100%;min-height:92px;background:#0e141c;border:1px solid var(--line);color:var(--paper);border-radius:5px;padding:8px;font:13.5px/1.5 inherit;margin-top:6px}
.reveal{max-width:1500px;margin:0 auto}
.reveal h2{font:600 22px var(--serif);margin:0 0 8px}
.note{background:#141b25;border-left:3px solid var(--brass);padding:12px 14px;font-size:13.5px;color:#cfc8b6;margin:14px 0;border-radius:0 4px 4px 0}
.done{display:none}
.done.on{display:block}
table{width:100%;border-collapse:collapse;margin:14px 0;font-size:13.5px}
th,td{text-align:left;padding:7px 9px;border-bottom:1px solid var(--line)}
th{color:var(--dim);font:400 12px var(--sans);letter-spacing:.1em;text-transform:uppercase}
.fin{display:none}
.fin.on{display:block}
.finpair{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:14px 0}
.finpair figure{margin:0;background:#0a0e14;border:1px solid var(--line);border-radius:6px;overflow:hidden}
.finpair img{display:block;width:100%;height:auto}
.finpair figcaption{padding:8px 10px;font:600 12px var(--sans);letter-spacing:.16em;color:var(--dim);border-top:1px solid var(--line)}
</style></head><body>
<header><h1>${esc(title)}</h1><span class="sub">${esc(meta.screen)} · every design is the same game state, the same rows of data and the same approved artwork</span><span class="count" id="count"></span></header>
<main>
  <section id="gallery">
    <p class="hint">Open any design to inspect it full size. Star the ones worth keeping; you may keep several, none, or all. Nothing here is ranked for you.</p>
    <div class="grid" id="grid"></div>
  </section>
  <section id="finals" class="fin">
    <h2>Finalists</h2>
    <p class="sub" id="finSub"></p>
    <div class="finpair"><figure><img id="finA" alt="Shortlisted design A"><figcaption>A</figcaption></figure><figure><img id="finB" alt="Shortlisted design B"><figcaption>B</figcaption></figure></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button id="finAbtn" class="primary">A is better</button><button id="finBbtn" class="primary">B is better</button><button id="fintie">Too close to call</button><button id="finback" class="quiet">Back to the gallery</button></div>
  </section>
  <section id="done" class="done">
    <h2>Your review</h2>
    <p class="sub" id="tally"></p>
    <div class="note" id="reveal"></div>
    <table id="summary"><thead><tr><th>Design</th><th>Shortlisted</th><th>Notes</th></tr></thead><tbody></tbody></table>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button id="save" class="primary">Save my review</button><button id="back" class="quiet">Back to the gallery</button></div>
    <p class="hint" id="savedHint"></p>
  </section>
</main>
<div class="shortbar">
  <div class="chips" id="chips"><span class="hint">Shortlist empty</span></div>
  <button id="compare" class="primary">Compare finalists</button>
  <button id="none" class="quiet">Nothing here works</button>
  <button id="finish">Finish</button>
</div>
<section class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Inspect a design">
  <div class="lbbar">
    <b id="lbTitle">Design</b><span class="hint" id="lbRes"></span>
    <button id="lbFit" aria-pressed="true">Fit</button><button id="lbActual" aria-pressed="false">Actual size</button>
    <button id="lbResBtn" class="quiet">1920 view</button>
    <button id="lbFav" class="star" aria-pressed="false">Shortlist</button>
    <span style="margin-left:auto"></span>
    <button id="lbPrev" class="quiet">Previous</button><button id="lbNext" class="quiet">Next</button><button id="lbClose" class="quiet">Close</button>
  </div>
  <div class="lbbody">
    <div class="canvas" id="canvas"><img id="lbImg" alt=""></div>
    <aside class="notes"><h3>What made the difference</h3><p class="hint" style="margin-top:0">Optional. Marks stay with this design.</p>${compRows}
      <h3 style="margin-top:12px">Note</h3><textarea id="lbNote" placeholder="Anything you want the designer to know about this design."></textarea></aside>
  </div>
</section>
<script>
const STUDIO = ${data};
const KEY = 'republic.art.gallery/' + (STUDIO.manifest || STUDIO.screen + '/v' + STUDIO.version + '/' + STUDIO.candidates.map(d => d.id).join(','));
// One review attempt, not one browser: the session id survives a reload, is renewed when the manifest changes,
// and travels with the verdict so two people (or two runs) on one machine cannot be merged into one owner.
const SKEY = 'republic.art.gallery.session/' + (STUDIO.manifest || KEY);
let SESSION = null;
try { SESSION = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) {}
if (!SESSION || !SESSION.id || SESSION.manifest !== (STUDIO.manifest || null)) {
  SESSION = { id: 'session-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36),
    started: new Date().toISOString(), manifest: STUDIO.manifest || null };
  try { localStorage.setItem(SKEY, JSON.stringify(SESSION)); } catch (e) {}
}
let favs = [], comps = {}, notes = {}, rejectedAll = false, finals = [], order = 0;
try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw); favs = s.favs || []; comps = s.comps || {}; notes = s.notes || {}; rejectedAll = !!s.rejectedAll; finals = s.finals || []; } } catch (e) {}
const $ = id => document.getElementById(id);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ favs, comps, notes, rejectedAll, finals })); } catch (e) {} };
const byId = id => STUDIO.candidates.find(c => c.id === id);
function primaryWidth() { return String(STUDIO.widths[0]); }
function imgOf(c, w) { const m = c.images[w] || c.images[primaryWidth()]; return m.copy; }
function renderGrid() {
  $('grid').innerHTML = STUDIO.candidates.map(c => {
    const fav = favs.includes(c.id);
    return '<article class="tile' + (fav ? ' fav' : '') + '" data-id="' + c.id + '">'
      + '<button class="thumb" data-open="' + c.id + '" aria-label="Inspect ' + c.label + ' full size"><img src="' + imgOf(c, primaryWidth()) + '" alt="' + c.alt + '"></button>'
      + '<div class="tmeta"><b>' + c.label + '</b><small>' + imgWidthLabel() + '</small><span class="sp">'
      + '<button class="star" data-fav="' + c.id + '" aria-pressed="' + fav + '" aria-label="Shortlist ' + c.label + '">Shortlist</button>'
      + '<button data-open="' + c.id + '">Inspect</button></span></div></article>';
  }).join('');
  $('count').textContent = STUDIO.candidates.length + ' designs · ' + favs.length + ' shortlisted' + (rejectedAll ? ' · nothing works' : '');
  renderChips();
}
function imgWidthLabel() { return STUDIO.widths.join(' / ') + ' px renders'; }
function renderChips() {
  const box = $('chips');
  if (!favs.length) { box.innerHTML = '<span class="hint">Shortlist empty</span>'; }
  else box.innerHTML = favs.map(id => '<span class="chip">' + byId(id).label + '<button data-unfav="' + id + '" aria-label="Remove ' + byId(id).label + ' from the shortlist">×</button></span>').join('');
  $('compare').disabled = favs.length < 2;
  $('none').setAttribute('aria-pressed', String(rejectedAll));
  $('none').textContent = rejectedAll ? 'Nothing works — recorded' : 'Nothing here works';
  $('compare').textContent = favs.length > 1 ? 'Compare finalists (' + favs.length + ')' : 'Compare finalists';
}
function toggleFav(id) { const i = favs.indexOf(id); if (i >= 0) favs.splice(i, 1); else favs.push(id); save(); renderGrid(); if ($('lb').classList.contains('on')) paintLb(); }
function openLb(i) {
  order = i; $('lb').classList.add('on'); $('gallery').style.display = 'none'; $('finals').classList.remove('on'); $('done').classList.remove('on'); paintLb(); $('lbClose').focus();
}
function closeLb() { $('lb').classList.remove('on'); $('gallery').style.display = ''; renderGrid(); if ($('finals').classList.contains('on')) {} }
let resWidth = primaryWidth();
function paintLb() {
  const c = STUDIO.candidates[order]; if (!c) return;
  $('lbTitle').textContent = c.label; $('lbImg').src = imgOf(c, resWidth); $('lbImg').alt = c.alt;
  $('lbRes').textContent = resWidth + ' px render · ' + c.images[resWidth].sha256.slice(0, 10);
  $('lbResBtn').textContent = resWidth === primaryWidth() ? (STUDIO.widths[1] || STUDIO.widths[0]) + ' view' : primaryWidth() + ' view';
  const fav = favs.includes(c.id); $('lbFav').setAttribute('aria-pressed', fav); $('lbFav').textContent = fav ? 'Shortlisted' : 'Shortlist';
  for (const row of document.querySelectorAll('.crow')) {
    const k = row.getAttribute('data-comp'), v = (comps[c.id] || {})[k];
    for (const b of row.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v));
  }
  $('lbNote').value = notes[c.id] || '';
}
for (const row of document.querySelectorAll('.crow')) row.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const c = STUDIO.candidates[order], k = row.getAttribute('data-comp'), v = b.getAttribute('data-v');
  comps[c.id] = comps[c.id] || {}; comps[c.id][k] = comps[c.id][k] === v ? null : v; save(); paintLb();
});
$('lbNote').addEventListener('input', () => { notes[STUDIO.candidates[order].id] = $('lbNote').value; save(); });
$('grid').addEventListener('click', e => {
  const fav = e.target.closest('[data-fav]'); if (fav) { toggleFav(fav.getAttribute('data-fav')); return; }
  const open = e.target.closest('[data-open]'); if (open) { openLb(STUDIO.candidates.findIndex(c => c.id === open.getAttribute('data-open'))); return; }
});
$('chips').addEventListener('click', e => { const b = e.target.closest('[data-unfav]'); if (b) toggleFav(b.getAttribute('data-unfav')); });
$('lbClose').onclick = closeLb;
$('lbPrev').onclick = () => { order = (order - 1 + STUDIO.candidates.length) % STUDIO.candidates.length; paintLb(); };
$('lbNext').onclick = () => { order = (order + 1) % STUDIO.candidates.length; paintLb(); };
$('lbFav').onclick = () => toggleFav(STUDIO.candidates[order].id);
$('lbFit').onclick = () => { $('canvas').classList.remove('actual'); $('lbFit').setAttribute('aria-pressed', 'true'); $('lbActual').setAttribute('aria-pressed', 'false'); };
$('lbActual').onclick = () => { $('canvas').classList.add('actual'); $('lbActual').setAttribute('aria-pressed', 'true'); $('lbFit').setAttribute('aria-pressed', 'false'); };
$('lbResBtn').onclick = () => { const ws = STUDIO.widths.map(String); resWidth = resWidth === ws[0] ? (ws[1] || ws[0]) : ws[0]; paintLb(); };
$('none').onclick = () => { rejectedAll = !rejectedAll; save(); renderGrid(); };
$('compare').onclick = () => { if (favs.length < 2) return; startFinals(); };
$('finback').onclick = () => { $('finals').classList.remove('on'); $('gallery').style.display = ''; renderGrid(); };
let finIdx = 0, finPairs = [];
function finKey(a, b) { return a + '|' + b; }
function startFinals() {
  const ids = favs.slice(0, 4); finPairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) finPairs.push([ids[i], ids[j]]);
  finPairs = finPairs.slice(0, 6); finIdx = 0; $('gallery').style.display = 'none'; $('lb').classList.remove('on'); $('done').classList.remove('on'); $('finals').classList.add('on'); paintFin();
}
function paintFin() {
  if (finIdx >= finPairs.length) { finishAll(); return; }
  const [a, b] = finPairs[finIdx], ca = byId(a), cb = byId(b);
  $('finA').src = imgOf(ca, primaryWidth()); $('finB').src = imgOf(cb, primaryWidth());
  $('finA').alt = ca.alt; $('finB').alt = cb.alt;
  $('finSub').textContent = 'Pair ' + (finIdx + 1) + ' of ' + finPairs.length + ' · ' + ca.label + ' against ' + cb.label + ' · only your shortlist is compared';
}
function answerFin(choice) {
  const [a, b] = finPairs[finIdx]; finals.push({ a, b, choice }); save(); finIdx++; if (finIdx >= finPairs.length) finishAll(); else paintFin();
}
$('finAbtn').onclick = () => answerFin('a'); $('finBbtn').onclick = () => answerFin('b'); $('fintie').onclick = () => answerFin('tie');
$('finish').onclick = () => { $('gallery').style.display = 'none'; $('finals').classList.remove('on'); $('lb').classList.remove('on'); $('done').classList.add('on'); paintDone(); };
$('back').onclick = () => { $('done').classList.remove('on'); $('gallery').style.display = ''; renderGrid(); };
function finishAll() { $('finals').classList.remove('on'); $('done').classList.add('on'); paintDone(); }
function paintDone() {
  const noted = STUDIO.candidates.filter(c => comps[c.id] && Object.keys(comps[c.id]).length).length;
  $('tally').textContent = STUDIO.candidates.length + ' designs reviewed; ' + favs.length + ' shortlisted, ' + noted + ' carried component notes, '
    + finals.filter(f => f.choice === 'a' || f.choice === 'b').length + ' finalist preferences, ' + (rejectedAll ? 'and you said nothing here works.' : 'and the shortlist is your recommendation.');
  $('reveal').textContent = 'Every design is the same state of the same game at ' + STUDIO.widths.join(' and ') + ' pixels, with no candidate names on this page. Saving records only what you marked.';
  $('summary').querySelector('tbody').innerHTML = STUDIO.candidates.map(c => {
    const ms = comps[c.id] || {}; const n = Object.keys(ms).filter(k => ms[k]).map(k => k + ': ' + ms[k]).join(', ');
    return '<tr><td>' + c.label + '</td><td>' + (favs.includes(c.id) ? 'yes' : '—') + '</td><td>' + (n || (notes[c.id] ? 'note' : '—')) + '</td></tr>';
  }).join('');
}
function review() {
  return {
    schema: 'republic.art.gallery/1', title: STUDIO.title, screen: STUDIO.screen, version: STUDIO.version, created: new Date().toISOString(),
    widths: STUDIO.widths, rejectedAll, favorites: favs.slice(), finals: finals.slice(),
    session: { id: SESSION.id, started: SESSION.started, manifest: STUDIO.manifest || null },
    manifest: STUDIO.manifest || null, manifestPath: STUDIO.manifestPath || null, absoluteApproval: false,
    decisions: STUDIO.candidates.map(c => ({ id: c.id, screen: STUDIO.screen, favorite: favs.includes(c.id), components: comps[c.id] || {}, note: notes[c.id] || '', images: c.images })),
    note: 'Recorded in the design gallery. Every image carries its sha256, so the importer can prove it read the design that was shown.',
  };
}
$('save').onclick = () => {
  const blob = new Blob([JSON.stringify(review(), null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'gallery-verdicts.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $('savedHint').textContent = 'Saved as gallery-verdicts.json. Hand that one file back: it records your shortlist, your component notes and any finalist choices.';
};
addEventListener('keydown', e => {
  if ($('lb').classList.contains('on')) {
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowRight') { order = (order + 1) % STUDIO.candidates.length; paintLb(); }
    else if (e.key === 'ArrowLeft') { order = (order - 1 + STUDIO.candidates.length) % STUDIO.candidates.length; paintLb(); }
    else if (e.key === 'f' || e.key === 'F') toggleFav(STUDIO.candidates[order].id);
  }
});
renderGrid();
</script>
</body></html>`;
}

/** Copy the gallery renders into the pack next to the page, keeping both resolutions and their digests. */
function materialiseGallery(candidates, meta, out) {
  const dir = path.join(out, "assets");
  fs.mkdirSync(dir, { recursive: true });
  return candidates.map(c => {
    const copies = {}, hashes = {}, paths = {};
    for (const w of meta.widths) {
      const from = c.files[w];
      const name = c.id + "-" + w + ".png";
      fs.copyFileSync(path.resolve(ROOT, from), path.join(dir, name));
      copies[w] = "assets/" + name;
      // The page loads the copy by its own relative name; the importer needs the repository-relative path of the same
      // file, or it looks for `assets/...` at the repository root and cannot prove what the owner saw.
      paths[w] = rel(path.join(dir, name));
      hashes[w] = sha(fs.readFileSync(path.resolve(ROOT, from)));
    }
    return Object.assign({}, c, { copies, paths, sha256: hashes });
  });
}

function buildGallery(from, out, opts = {}) {
  const input = JSON.parse(fs.readFileSync(path.resolve(ROOT, from), "utf8"));
  if (input.schema !== "republic.art.gallery/1") throw new Error("not a gallery manifest (schema republic.art.gallery/1)");
  if (!Array.isArray(input.candidates) || input.candidates.length < 2) throw new Error("a gallery needs at least two candidates");
  for (const c of input.candidates) for (const w of input.widths) if (!c.files || !c.files[w]) throw new Error("candidate " + c.id + " has no render at " + w);
  // A pack is immutable: rebuilding in place would leave the owner's saved answers pointing at a page that no
  // longer exists. gallery.js already versions its directories; this refuses the same mistake from any caller.
  const built = ["index.html", "gallery.json"].filter(f => fs.existsSync(path.join(out, f)));
  if (built.length && !opts.replace) throw new Error("a built gallery already exists at " + rel(out) + " (" + built.join(", ") + "); packs are immutable — build a new version");
  fs.mkdirSync(out, { recursive: true });
  const meta = { screen: input.screen, version: input.version, widths: input.widths.map(String), state: input.state };
  // The digest names the bytes on disk, not the manifest's claim about them.
  for (const c of input.candidates) for (const w of meta.widths) {
    const measured = sha(fs.readFileSync(path.resolve(ROOT, c.files[w])));
    if (c.sha256 && c.sha256[w] && c.sha256[w] !== measured) throw new Error("candidate " + c.id + " at " + w + " changed after the manifest was written");
  }
  const withFiles = materialiseGallery(input.candidates, meta, out);
  const digest = manifestDigestOf(Object.assign({}, input, { widths: meta.widths }));
  const title = opts.title || input.title || "Republic — design gallery";
  const galleryFile = path.join(out, "gallery.json");
  meta.manifest = digest; meta.manifestPath = rel(galleryFile);
  fs.writeFileSync(path.join(out, "index.html"), galleryPage(title, meta, withFiles));
  fs.writeFileSync(galleryFile, JSON.stringify({ schema: "republic.art.gallery.built/1", title, screen: input.screen, version: input.version, widths: meta.widths, manifest: digest, seed: opts.seed ?? 7, candidates: withFiles, baseline: input.baseline || null }, null, 1) + "\n");
  return { file: rel(path.join(out, "index.html")), designs: withFiles.length, widths: meta.widths, screen: input.screen, version: input.version, manifest: digest };
}

/** Read a gallery review: finalist choices become evidence pairs; shortlists and notes stay metadata. */
function importGallery(doc, now = new Date()) {
  if (!doc || doc.schema !== "republic.art.gallery/1" || !Array.isArray(doc.decisions)) throw new Error("not a gallery verdict file (schema republic.art.gallery/1)");
  // Binding: a verdict without a manifest digest is a legacy file and is labelled as such, never as verified.
  let binding = "legacy";
  if (doc.manifest) {
    if (doc.manifest !== manifestDigestOf(doc)) throw new Error("the verdict does not match its own manifest: designs, order or image digests changed after the review");
    if (!doc.session || !/^session-[a-z0-9]+-[a-z0-9]+$/i.test(String(doc.session.id || ""))) throw new Error("a bound verdict needs the id of the review session that produced it");
    if (doc.session.manifest && doc.session.manifest !== doc.manifest) throw new Error("the review session belongs to a different gallery manifest");
    if (doc.manifestPath) {
      const file = path.resolve(ROOT, doc.manifestPath);
      if (!fs.existsSync(file)) throw new Error("the gallery pack the verdict names is missing: " + doc.manifestPath);
      let pack;
      try { pack = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { throw new Error("the gallery pack is not readable: " + doc.manifestPath); }
      if (pack.manifest !== doc.manifest) throw new Error("the gallery pack was rebuilt after the review; this verdict no longer describes it");
    }
    binding = "verified";
  }
  const at = now.toISOString().slice(0, 10);
  const pairs = [], voided = [], errors = [];
  const widths = (doc.widths || []).map(String);
  const side = (images, label) => {
    // The owner looks at both resolutions rendered for a design, and the export binds both. Verifying only the
    // first width would accept a verdict whose 1920 image was replaced after the review.
    const ws = (widths.length ? widths : Object.keys(images || {})).filter(w => images && images[w]);
    if (!ws.length) throw new Error(label + " has no rendered width");
    const verified = {};
    for (const w of ws) {
      const m = images[w];
      if (!m.path || !/^[a-f0-9]{64}$/.test(m.sha256 || "")) throw new Error(label + " at " + w + " needs a path and a sha256");
      const abs = path.resolve(ROOT, m.path);
      if (!fs.existsSync(abs)) throw new Error(label + ": " + m.path + " is missing");
      if (sha(fs.readFileSync(abs)) !== m.sha256) throw new Error(label + ": " + m.path + " changed since the review");
      verified[w] = { path: m.path, sha256: m.sha256 };
    }
    const first = ws[0], base = verified[first];
    return { path: base.path, sha256: base.sha256, width: first, images: verified };
  };
  const images = {};
  for (const d of doc.decisions) { try { images[d.id] = side(d.images, "design " + d.id); } catch (e) { errors.push(e.message); } }
  // Only an explicit head-to-head is a preference. A shortlist of several designs is an unranked set, and inventing an
  // order from it would teach the model something the owner never said.
  for (const [i, f] of (doc.finals || []).entries()) {
    const where = "finalist pair " + (i + 1);
    if (!images[f.a] || !images[f.b]) { errors.push(where + ": a design in this pair was not verified"); continue; }
    if (f.choice === "tie") { voided.push({ id: f.a + " vs " + f.b, screen: doc.screen, choice: "tie", reason: "the owner called the finalists too close" }); continue; }
    if (f.choice !== "a" && f.choice !== "b") { errors.push(where + ': choice must be a, b or tie'); continue; }
    const win = f.choice === "a" ? images[f.a] : images[f.b], lose = f.choice === "a" ? images[f.b] : images[f.a];
    pairs.push({ a: win.sha256, b: lose.sha256, patha: win.path, pathb: lose.path, winner: "a", source: "owner", at, screen: doc.screen || null, why: "shortlisted finalist comparison in the design gallery (" + f.a + " vs " + f.b + ")" });
  }
  if (doc.rejectedAll) voided.push({ id: "gallery", screen: doc.screen, choice: "neither", reason: "the owner rejected every design in this gallery" });
  const favorites = (doc.favorites || []).filter(id => images[id]).map(id => ({ id, sha256: images[id].sha256, path: images[id].path, components: (doc.decisions.find(d => d.id === id) || {}).components || {}, note: (doc.decisions.find(d => d.id === id) || {}).note || "" }));
  if ((doc.favorites || []).length && !favorites.length) errors.push("the shortlist names designs whose images could not be verified");
  return { pairs, voided, errors, at, favorites, rejectedAll: !!doc.rejectedAll, binding, session: doc.session || null, manifest: doc.manifest || null };
}

/** Read a studio verdict file into evidence pairs. Ties and rejections are counted, never trained on. */
function importVerdicts(doc, now = new Date()) {
  if (doc && doc.schema === "republic.art.gallery/1") return Object.assign(importGallery(doc, now), { gallery: true });
  if (!doc || doc.schema !== "republic.art.studio/1" || !Array.isArray(doc.decisions)) throw new Error("not a studio verdict file (schema republic.art.studio/1)");
  let binding = "legacy";
  if (doc.manifest) {
    if (doc.manifest !== studioManifestDigest(doc)) throw new Error("the verdict does not match its own manifest: the comparisons, their order or their digests changed after the review");
    if (!doc.session || !/^session-[a-z0-9]+-[a-z0-9]+$/i.test(String(doc.session.id || ""))) throw new Error("a bound verdict needs the id of the review session that produced it");
    if (doc.session.manifest && doc.session.manifest !== doc.manifest) throw new Error("the review session belongs to a different comparison manifest");
    binding = "verified";
  }
  const at = now.toISOString().slice(0, 10);
  const pairs = [], voided = [], errors = [];
  for (const [i, d] of doc.decisions.entries()) {
    const where = "decision " + (d.id || i);
    if (!d.left || !d.right || !/^[a-f0-9]{64}$/.test(d.left.sha256 || "") || !/^[a-f0-9]{64}$/.test(d.right.sha256 || "")) { errors.push(where + ": both sides need a sha256 digest"); continue; }
    if (!d.left.path || !d.right.path) { errors.push(where + ": both sides need a repository path"); continue; }
    // the importer re-reads the file: an edited or regenerated image is a different image, and the
    // verdict would be attributed to something the owner never saw. A side that fails stops the whole
    // decision, so a half-verified pair can never be recorded.
    let broken = false;
    for (const side of ["left", "right"]) {
      const abs = path.resolve(ROOT, d[side].path);
      if (!fs.existsSync(abs)) { errors.push(where + ": " + d[side].path + " is missing"); broken = true; continue; }
      if (sha(fs.readFileSync(abs)) !== d[side].sha256) { errors.push(where + ": " + d[side].path + " changed since the comparison"); broken = true; }
    }
    if (broken) continue;
    if (d.choice === "tie" || d.choice === "neither" || d.choice === "unanswered" || !d.choice) {
      voided.push({ id: d.id, screen: d.screen, choice: d.choice || "unanswered", reason: d.choice === "neither" ? "the owner rejected both candidates" : "no preference recorded" });
      continue;
    }
    if (d.choice !== "left" && d.choice !== "right") { errors.push(where + ': choice must be left, right, tie, neither or unanswered'); continue; }
    const win = d.choice === "left" ? d.left : d.right, lose = d.choice === "left" ? d.right : d.left;
    pairs.push({ a: win.sha256, b: lose.sha256, patha: win.path, pathb: lose.path, winner: "a", source: "owner", at, screen: d.screen || null, why: "recorded in the blinded comparison studio (" + (d.id || "?") + ")" });
  }
  return { pairs, voided, errors, at, binding, session: doc.session || null, manifest: doc.manifest || null };
}

function build(from, out, opts = {}) {
  const input = JSON.parse(fs.readFileSync(path.resolve(ROOT, from), "utf8"));
  const decisions = decisionsFrom(input, opts.seed ?? 7);
  if (!decisions.length) throw new Error("no comparisons to show: every candidate is identical to the build");
  fs.mkdirSync(out, { recursive: true });
  const withFiles = materialise(decisions, out);
  const digest = studioManifestDigest({ decisions: withFiles });
  const title = opts.title || input.title || "Republic — visual comparison";
  fs.writeFileSync(path.join(out, "index.html"), page(title, withFiles, digest));
  fs.writeFileSync(path.join(out, "studio.json"), JSON.stringify({ schema: "republic.art.studio.manifest/1", title, manifest: digest, seed: opts.seed ?? 7, decisions: withFiles }, null, 1) + "\n");
  return { file: rel(path.join(out, "index.html")), comparisons: withFiles.length, screens: [...new Set(withFiles.map(d => d.screen))], seed: opts.seed ?? 7, manifest: digest };
}

function main() {
  const from = arg("from"), out = path.resolve(ROOT, arg("out") || path.join("qa-report", "art-director", "studio"));
  if (!from) {
    console.log("Republic comparison studio\n  --from=<manifest.json|candidates report.json>  --out=<dir>  [--title=] [--seed=7]\n\n  Then open index.html by double-clicking it, answer with 1/2/3/0, and press Save.\n  Record the downloaded file with: node tools/qa/art-director/review.js --import=<verdicts.json>");
    return;
  }
  console.log(JSON.stringify(build(from, out, { seed: Number(arg("seed") || 7), title: arg("title") }), null, 1));
}

module.exports = { build, buildGallery, decisionsFrom, importVerdicts, importGallery, page, galleryPage, materialise, manifestDigestOf, studioManifestDigest };
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; } }
