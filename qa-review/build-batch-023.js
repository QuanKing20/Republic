"use strict";
// Review batch 023 (claude-qa lane, issue #65): tools/qa/gui/gameplay-art-preview.js, 149 function tasks. The acceptance script of the graphics workflows (ChatGPT's lane); read in full, not edited here: findings go to the owner.
// The script is assertion-dense and most closures are page-side reads or controlled setups through the game's own functions (labelled controlled in its report). Findings, all OPEN and for the file's owner:
// (A) the "missing asset leaves a mature neutral surface" check passes vacuously when the office has no painted scene to begin with; only the art-coherence workflow sets REQUIRE_SCENE_PAINT=1 (which asserts the scene exists), career-interface.yml runs the
//     same script without it, so there the check proves nothing and the report does not say so (record whether a painted scene was present before the swap).
// (B) the contrast code is copied four times (rgb/lum/parse) with two different colour parsers (\d+ and [\d.]+): neither handles alpha or the color(srgb r g b) form that computed styles use for color-mix (measured: transparent is
//     rgba(0, 0, 0, 0), which reads as black and passes the dark-surface test; color-mix(#fff 70%, #000) is color(srgb 0.7 0.7 0.7), which \d+ reads as 0,7,0). The game has no color-mix today, so nothing is wrong yet, but the checks would pass wrongly the day it does.
// Usage: node qa-review/build-batch-023.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch023."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/gui/gameplay-art-preview.js";
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
const out = {}; let n = 0; const used = {};
const DRIVE = /newGame\(|render\(\)|tab ?= ?|tick\(|fileBill|chamberVote|mkB\(|enTimer|G\.en ?=|ST\.pf|MN\.on|SCENE_PAINT|talk\(|ESUB ?=|MN\.v/;
const A = "Record whether a painted scene was present before the manifest swap (and say 'not proved' in the report when it was not), or run the missing-asset check only where REQUIRE_SCENE_PAINT=1; career-interface.yml runs this script without it, so the check can pass without having tested anything.";
const B = "Move rgb/lum/contrast into one helper that reads alpha and the color(srgb ...) form (and walks up to the first opaque ancestor for a transparent background), and use it in all four places; today a transparent background reads as black and a color-mix result is mis-parsed. No current failure: the game has no color-mix.";
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), c = s.replace(/\s+/g, ""); let disp = "reviewed-no-finding", extra = {}, ev;
  if (/^async\(\)=>\{fs\.mkdirSync\(out/.test(c)) { disp = "improvement"; extra = { nextAction: A, status: "open" }; ev = "the whole run: for each width (1440, 420) the title, settings, archive and wizard; four offices with the dossier ribbon and command header; the story, candidacy and nation screens; people and profile; negotiation and counteroffer; a controlled election night; economy and institutional sub-views; the editorial redesign checks; graphics cohesion; and the screen atlas, asserting at every step and failing on any page error. OPEN: the missing-asset check is vacuous without a painted scene (see the batch note)."; }
  else if (/constkey=officeSceneKey\(G\.off\),entry=SCENE_PAINT\[key\]/.test(c)) { disp = "improvement"; extra = { nextAction: A, status: "open" }; ev = "swaps the office's painted-scene manifest entry for a missing file, redraws, requires that neither the painting nor the old SVG banner appears, and restores the entry. OPEN: passes without having tested anything when the office had no painted scene to begin with."; }
  else if (/rgb=|rgb\(v\)|rgb\(s\)|lum=|lum\(|parse=|parse\(v\)|\.match\(\/\\d\+\/g\)|\.match\(\/\[\\d\.\]\+\/g\)|x\/255|\.04045|v\/=255|\[\.2126/.test(c) && !/^i=>|^x=>x\.decoded/.test(c) || /getComputedStyle\(e\)\.backgroundColor/.test(c)) { disp = "improvement"; extra = { nextAction: B, status: "open" }; ev = "part of the contrast arithmetic or its colour read (WCAG relative luminance on sRGB 0-255 values; the ratio assumes light text on a dark surface). OPEN: one of four copies, with a parser that ignores alpha and the color(srgb ...) form."; }
  else if (/saveText\(\)/.test(c) && c.length < 40) ev = "the save text, taken before and after a view to prove that viewing, filtering or opening a drawer does not change the game.";
  else if (/^async function portraitProof/.test(c)) ev = "proves that the visible portraits of a screenshot decoded and are real files from assets/portraits (a name that does not match the webp pattern fails), and returns their on-screen boxes for the raster pass; zero visible portraits fails.";
  else if (DRIVE.test(c)) ev = "page-side setup or navigation through the game's own functions (new game, tab, render, a controlled bill, a controlled election night); the report labels such scenarios controlled and no stored field is edited except where the comment above it says so.";
  else if (/getBoundingClientRect|getComputedStyle|document\.|dataset|getAttribute|innerWidth|scrollWidth|textContent|\.decode|performance\.now|members\(|who\(|G\.|ESUB|PRO|SSEL|TABS|MAPD|benchOf|CTV|\.map\(|\.filter\(|\.some\(|\.find\(|\.reduce\(/.test(c)) ev = "page-side read of the screen or the game (geometry, computed style, attributes, counts); read-only.";
  else if (c.length < 140) ev = "projection, predicate or comparator on one value (" + one(c, 40) + ").";
  else throw new Error("no rule for " + one(s, 120));
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch023.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "023", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
