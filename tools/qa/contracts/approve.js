"use strict";
// Review and approve visual baselines. Only a person runs this, after looking at the images.
//   node tools/qa/contracts/approve.js            list every baseline and whether it is approved; writes baselines/review.html (double-click it to look at the images)
//   node tools/qa/contracts/approve.js --all --by "Owner Name"   approve every baseline currently on disk (after looking at review.html)
//   node tools/qa/contracts/approve.js --file gallery-1-desktop-linux.png --by "Owner Name"
const fs = require("fs"), path = require("path"), B = require("./lib/baselines");
const a = process.argv.slice(2), arg = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let st = B.status();
if (a.includes("--all") || arg("--file")) {
  const pick = a.includes("--all") ? st.files : st.files.filter(f => f.endsWith(arg("--file")));
  if (!pick.length) { console.error("no matching baseline"); process.exit(2); }
  try { B.approve(pick, arg("--by")); } catch (e) { console.error(e.message); process.exit(2); } console.log(`approved ${pick.length} baseline image(s) by ${arg("--by")}`); st = B.status();
}
const m = B.manifest().approved || {}, state = f => st.unapproved.includes(f) ? "NOT APPROVED" : st.changed.includes(f) ? "CHANGED SINCE APPROVAL" : "approved by " + m[f].by + " on " + m[f].when;
for (const f of st.files) console.log(`${state(f).padEnd(34)} ${f}`); for (const f of st.stale) console.log(`${"approved but file is gone".padEnd(34)} ${f}`);
fs.writeFileSync(path.join(B.DIR, "review.html"), `<!doctype html><meta charset="utf-8"><title>Visual baselines</title><body style="font:14px sans-serif;background:#222;color:#eee"><h1>Visual baselines awaiting review</h1><p>Look at each image. Does it show the screen the way the game should look? Nothing is approved until someone runs approve.js.</p>${st.files.map(f => `<figure style="margin:0 0 24px"><figcaption><b>${esc(f)}</b> — ${esc(state(f))}</figcaption><img src="${esc(f)}" style="max-width:100%;border:1px solid #666"></figure>`).join("")}</body>`);
console.log(`\n${st.unapproved.length + st.changed.length} need a person's approval. Open ${path.join(B.DIR, "review.html")} to look at them.`);
