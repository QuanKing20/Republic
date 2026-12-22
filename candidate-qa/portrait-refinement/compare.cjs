"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);

function buildComparison(manifest, repairs) {
  assert(Array.isArray(manifest.families), "Missing frozen family manifest");
  assert(Array.isArray(repairs.changes) && repairs.changes.length, "No declared candidate repairs");
  const groups = new Map();
  const declared = new Set();
  for (const repair of repairs.changes) {
    const family = manifest.families.find(item => item.id === repair.id);
    assert(family && family.stages.length === 7, "Missing complete frozen family: " + repair.id);
    const stage = family.stages.find(item => item.file === repair.path);
    assert(stage && stage.suffix === repair.stage && stage.ageBand === repair.ageBand, "Repair does not match frozen chronology: " + repair.path);
    assert(!declared.has(repair.path), "Duplicate repair path: " + repair.path);
    declared.add(repair.path);
    if (!groups.has(family.id)) groups.set(family.id, { family, changes: new Map() });
    groups.get(family.id).changes.set(repair.path, repair);
  }

  let html = '<!doctype html><html lang="en"><meta charset="utf-8"><title>Republic portrait refinement — source comparison</title><style>body{background:#111820;color:#e9e5db;font:16px system-ui;margin:24px}h1{font-size:30px;margin:0 0 10px}h2{font-size:24px;margin:25px 0 7px}.row{display:grid;grid-template-columns:repeat(7,1fr);gap:10px}.row img{width:100%;height:280px;object-fit:contain;background:#0a0d12}.changed{outline:2px solid #d8b36b}.row figure{margin:0}.row figcaption{font-size:13px;padding:7px 0}.label{margin:12px 0 8px;font-weight:600;color:#d8b36b}.note{max-width:1320px;color:#bfced9;font-size:16px}section{border-top:1px solid #405468;margin-top:24px;padding-top:4px}code{font-size:13px}</style><h1>Republic — portrait refinement</h1><p class="note">Original and candidate paintings in the actual game age order. Highlighted stages have declared repairs for relative age or identity continuity. Every changed stage uses its preserved original in Before and its candidate export in After. Unchanged sibling paintings come from the verified runtime. This comparison is art evidence at a fixed comparison size; it is not an actual-game view or an automatic artistic approval.</p>';

  for (const { family, changes } of groups.values()) {
    html += `<section data-family="${escapeHtml(family.id)}"><h2>${escapeHtml(family.id)} · continuity comparison</h2>`;
    for (const arm of ["Before", "After"]) {
      html += `<p class="label">${arm} · ${arm === "Before" ? "frozen original" : "candidate export"}</p><div class="row" data-arm="${arm}">`;
      for (const stage of family.stages) {
        const changed = changes.has(stage.file);
        const src = changed
          ? (arm === "Before" ? "originals/" : "candidates/") + path.posix.basename(stage.file)
          : "../../desktop-preview/" + stage.file;
        html += `<figure data-file="${escapeHtml(stage.file)}"><img ${changed ? 'class="changed"' : ""} src="${escapeHtml(src)}" alt="${escapeHtml(family.id)} ${escapeHtml(stage.ageBand)} ${arm}"><figcaption>${escapeHtml(stage.ageBand)}${changed ? " · " + arm + " stage" : ""}</figcaption></figure>`;
      }
      html += "</div>";
    }
    for (const repair of changes.values()) {
      html += `<p class="note">${escapeHtml(repair.ageBand)} · ${escapeHtml(path.posix.basename(repair.path))}. Original: ${escapeHtml(repair.originalDimensions.join(" × "))}. Candidate: ${escapeHtml(repair.candidateDimensions.join(" × "))} native generated pixels. Candidate SHA-256 <code>${escapeHtml(repair.candidateSha256)}</code>.</p>`;
    }
    html += "</section>";
  }
  html += `<p class="note">Preserved originals and stable identity/age mappings are checked by the separate preservation verifier. Native, actual-game, family and release decisions remain separate. Frozen source: ${escapeHtml(manifest.sourceCommit || repairs.baseCommit)}.</p></html>`;
  return html;
}

function generate(repo) {
  const docs = path.join(path.resolve(repo), "docs/portrait-refinement");
  const manifest = JSON.parse(fs.readFileSync(path.join(docs, "manifest-574.json")));
  const repairs = JSON.parse(fs.readFileSync(path.join(docs, "repairs.json")));
  const html = buildComparison(manifest, repairs);
  fs.writeFileSync(path.join(docs, "compare.html"), html);
  return html;
}

if (require.main === module) generate(process.argv[2] || ".");
module.exports = { buildComparison, generate };
