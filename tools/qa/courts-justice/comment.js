"use strict";
// Build the pull-request comment that shows the published captures inline, pinned to one commit.
//   node tools/qa/courts-justice/comment.js > comment.md
const fs = require("node:fs"), path = require("node:path"), { execSync } = require("node:child_process");
const REPO = path.resolve(__dirname, "../../..");
const OUT = path.join(REPO, "QA", "screenshots", "courts-justice");
const SHA = process.env.FEDERALIS_SHA || execSync("git rev-parse HEAD", { cwd: REPO, encoding: "utf8" }).trim();
const REPO_SLUG = "QuanKing20/Federalis";
const a = JSON.parse(fs.readFileSync(path.join(OUT, "after", "manifest.json"), "utf8"));
const before = path.join(OUT, "before", "manifest.json");
const b = fs.existsSync(before) ? JSON.parse(fs.readFileSync(before, "utf8")) : null;
const base = `https://github.com/${REPO_SLUG}/blob/${SHA}/QA/screenshots/courts-justice`;
const lines = [`## Courts and Justice at ${SHA}`, ""];
for (const manifest of [b, a].filter(Boolean)) {
  lines.push(`### ${manifest.label} · ${manifest.revision.sha}`, "",
    `[Manifest](${base}/${manifest.label}/manifest.json) · State hash ${manifest.stateHash}`, "");
  for (const shot of manifest.shots) {
    const raw = `https://raw.githubusercontent.com/${REPO_SLUG}/${SHA}/QA/screenshots/courts-justice`;
    lines.push(`[${shot.title} at ${shot.width}](${base}/${shot.shot}) · [Full page](${base}/${shot.full})`, "",
      `<img src="${raw}/${shot.shot}" width="640" alt="${shot.title}">`, "");
  }
  for (const interaction of manifest.interactions) {
    lines.push(`#### Functional checks at ${interaction.width}px`, "");
    for (const step of interaction.steps) lines.push(`- ${step.label} — ${JSON.stringify(step.result)}`);
  }
  lines.push("", `Recorded problems: ${JSON.stringify(manifest.problems)}`, "");
}
if (b && b.stateHash !== a.stateHash) lines.push("State hashes differ. Do not compare these captures.");
console.log(lines.join("\n"));
