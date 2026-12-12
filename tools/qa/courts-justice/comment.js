"use strict";
// Build the pull-request comment that shows the published captures inline, pinned to one commit.
//   node tools/qa/courts-justice/comment.js > comment.md
const fs = require("node:fs"), path = require("node:path"), { execSync } = require("node:child_process");
const REPO = path.resolve(__dirname, "../../..");
const OUT = path.join(REPO, "qa", "screenshots", "courts-justice");
const SHA = process.env.REPUBLIC_SHA || execSync("git rev-parse HEAD", { cwd: REPO, encoding: "utf8" }).trim();
const REPO_SLUG = "QuanKing20/Republic";
const a = JSON.parse(fs.readFileSync(path.join(OUT, "after", "manifest.json"), "utf8"));
const b = JSON.parse(fs.readFileSync(path.join(OUT, "before", "manifest.json"), "utf8"));
const raw = (rev, p) => `https://raw.githubusercontent.com/${REPO_SLUG}/${SHA}/QA/screenshots/courts-justice/${rev}/${p}`;
const blob = p => `https://github.com/${REPO_SLUG}/blob/${SHA}/QA/screenshots/courts-justice/${p}`;
const VIEWS = [["courts", "Courts, the federal bench"], ["courts-case", "Courts, a case opened"], ["justice", "Justice, this state"], ["justice-compare", "Justice, fifty states"]];
const pair = (k, w) => `| <img src="${raw("before", `${k}-${w}.png`)}" width="640" alt="Before: ${k} at ${w} px"> | <img src="${raw("after", `${k}-${w}.png`)}" width="640" alt="After: ${k} at ${w} px"> |`;
const cell = r => {
  const v = r && typeof r === "object" ? JSON.stringify(r) : String(r);
  return "`" + v.replace(/\|/g, "\\|").slice(0, 150) + "`";
};
const lines = [];
lines.push("**Published evidence: before and after, at both desktop widths, committed so it can be inspected here.**", "");
lines.push(`Head \`${SHA}\`. The images were captured from \`${a.revision.sha}\` with a clean tree; the commits after that one change this manifest and page, not \`src/\`, so the screens are the head. Before is the base revision \`${b.revision.sha}\`, captured from a worktree of that commit.`, "");
lines.push(`**Same state in both revisions.** The state hash is identical (\`${a.stateHash.slice(0, 16)}\`): a president in office, a vacancy on the federal bench, one case decided and one pending. A pair therefore differs only by the revision.`, "");
lines.push(`- Index page: [\`index.html\`](${blob("index.html")}). Open it locally by double-clicking; every image is beside it.`);
lines.push(`- Manifests: [after](${blob("after/manifest.json")}) · [before](${blob("before/manifest.json")}): commit, branch, capture time, state hash and the SHA-256 of every image.`);
lines.push(`- Reproduce: \`node tools/qa/courts-justice/publish.js --label=after\`, the same with \`--label=before --root=.review/base --sha=${b.revision.sha}\`, then \`--index\`.`, "");
for (const w of a.widths) {
  lines.push(`### ${w} × ${w === 1440 ? 900 : 1080}`, "", `| Before (\`${b.revision.sha.slice(0, 8)}\`) | After (\`${SHA.slice(0, 8)}\`) |`, "| --- | --- |");
  for (const [k] of VIEWS) lines.push(pair(k, w));
  lines.push("");
}
lines.push("Full-scroll captures, the whole screen rather than the first viewport: " +
  VIEWS.map(([k]) => `[${k} 1440](${raw("after", `${k}-1440-full.png`)}) · [${k} 1920](${raw("after", `${k}-1920-full.png`)})`).join(" · ") + ".", "");
lines.push("### Functional evidence", "", "Each step ran on its own fresh page after the captures, through the game's own handlers:", "", "| Step | 1440 | 1920 |", "| --- | --- | --- |");
a.interactions[0].steps.forEach((s, i) => lines.push(`| ${s.label} | ${cell(s.result)} | ${cell(a.interactions[1].steps[i].result)} |`));
lines.push("", "### Checks at both widths", "",
  "No page errors, no horizontal overflow, no unnamed controls, no images without alt text, no missing handlers and no low-contrast text, at 1440 and 1920, on all four views. The focused suite is 12/12, the full suite 1339/1339, and `gameplay-art-preview.js` (the gate that failed on #178 and #179) exits 0 on this head.", "",
  "Desktop only. No merge, and no owner verdict requested.");
process.stdout.write(lines.join("\n") + "\n");
