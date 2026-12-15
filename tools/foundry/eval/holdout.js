"use strict";
// Fresh retrieval holdout for the independent Foundry review. Usage: node holdout.js WORKTREE OUT.json [N]
// WORKTREE is a clean checkout of the reviewed revision (the retrieval arms read its src/). History is read from
// the same repository. Arms and corpus rule were fixed BEFORE the first run; nothing was tuned on outcomes.
//   corpus: same rule as tools/dev/eval/tasks.json (no merges, 1-3 src/*.js files, <=14 files total, files still
//           present, subject 22-160 chars) but EXCLUDING the 24 historical cases, bot/checkpoint/marker commits and
//           the revisions cited by Foundry lessons. Order: sha256(sha); first N kept (N default 60).
//   arms:   literal | stock | foundry | idf (IDF-weighted occurrence + file-name match) | idf0 (ablation without file-name bonus) | rrf (rank fusion of literal-idf and stock top-12)
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const wt = path.resolve(process.argv[2]), out = process.argv[3], N = +(process.argv[4] || 60);
const g = (...a) => cp.execFileSync("git", a, { cwd: wt, encoding: "utf8", maxBuffer: 64 << 20 });
const tasks = require(path.join(wt, "tools/dev/eval/tasks.json")).cases, know = require(path.join(wt, "docs/foundry/knowledge.json"));
const used = new Set([...tasks.map(t => t.sha), ...know.lessons.map(l => l.rev)]);
const sha256 = s => crypto.createHash("sha256").update(s).digest("hex");
const srcFiles = fs.readdirSync(path.join(wt, "src")).filter(n => n.endsWith(".js")).sort();
const text = Object.fromEntries(srcFiles.map(n => [n, fs.readFileSync(path.join(wt, "src", n), "utf8").toLowerCase()]));
const present = new Set(srcFiles.map(n => "src/" + n));
// ---- corpus
const log = g("log", "--no-merges", "--format=%H%x09%an%x09%s", "26a7ae6a3edd20a307e16b17b6e05e200f7c895a").split("\n").filter(Boolean);
const cand = [];
for (const line of log) {
  const [sha, author, subject] = line.split("\t");
  if (used.has(sha) || subject.length < 22 || subject.length > 160 || /^(Republic-Writer|checkpoint|Merge|Record the published|Publish )/i.test(subject)) continue;
  cand.push({ sha, author, subject });
}
cand.sort((a, b) => sha256(a.sha) < sha256(b.sha) ? -1 : 1);
const cases = [], seen = new Set(); let skip = +(process.env.OFFSET || 0); // OFFSET=60 selects the next, disjoint block of cases
for (const c of cand) {
  if (cases.length >= N) break;
  if (seen.has(c.subject)) continue;
  const files = g("diff-tree", "--no-commit-id", "--name-only", "-r", c.sha).split("\n").filter(Boolean);
  const src = files.filter(f => /^src\/[^/]+\.js$/.test(f));
  if (!src.length || src.length > 3 || files.length > 14 || !src.every(f => present.has(f))) continue;
  if (skip > 0) { skip--; seen.add(c.subject); continue; }
  seen.add(c.subject); cases.push({ ...c, expected: src });
}
if (process.env.CORPUS === "discovery") { cases.length = 0; for (const t of tasks) cases.push({ sha: t.sha, author: t.author, subject: t.subject, expected: t.expected }); } // reference run on the 24 historical cases
// ---- arms
const tok = s => s.toLowerCase().match(/[a-z0-9_$]{2,}/g) || [];
function literal(q) {
  const terms = tok(q);
  return srcFiles.map(n => ["src/" + n, terms.reduce((a, x) => a + text[n].split(x).length - 1, 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
const df = {}; for (const n of srcFiles) for (const t of new Set(text[n].match(/[a-z0-9_$]{2,}/g) || [])) df[t] = (df[t] || 0) + 1;
function idf(q, bonus = 3) {
  const terms = [...new Set(tok(q))];
  return srcFiles.map(n => {
    let s = 0;
    for (const t of terms) {
      const tf = text[n].split(t).length - 1, w = Math.log(1 + srcFiles.length / (1 + (df[t] || 0)));
      s += w * Math.log(1 + tf);
      if (n.replace(/\.js$/, "").toLowerCase() === t || n.toLowerCase().includes(t) && t.length > 3) s += bonus * w;
    }
    return ["src/" + n, s];
  }).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
const { briefing } = require(path.join(wt, "tools/dev/brief"));
const { brief: fbrief } = require(path.join(wt, "tools/foundry/knowledge"));
function rrf(lists, k = 60) {
  const s = new Map();
  for (const l of lists) l.forEach((f, i) => s.set(f, (s.get(f) || 0) + 1 / (k + i + 1)));
  return [...s].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
const arms = {
  literal: q => ({ files: literal(q).slice(0, 4), chars: 0 }),
  idf: q => ({ files: idf(q).slice(0, 4), chars: 0 }),
  idf0: q => ({ files: idf(q, 0).slice(0, 4), chars: 0 }), // ablation: no file-name bonus
  stock: q => { const r = briefing(wt, q, { files: 4, maxChars: 1700 }); return { files: r.files.slice(0, 4), chars: r.text.length }; },
  foundry: q => { const r = fbrief(q); return { files: r.files.slice(0, 4), chars: r.text.length }; },
  rrf: q => { const r = briefing(wt, q, { files: 12, maxChars: 99999 }); return { files: rrf([idf(q).slice(0, 12), r.files.slice(0, 12)]).slice(0, 4), chars: 0 }; },
};
const rows = cases.map(c => {
  const row = { sha: c.sha, subject: c.subject, expected: c.expected };
  for (const [name, fn] of Object.entries(arms)) {
    const t = performance.now(), r = fn(c.subject), ms = performance.now() - t, hits = r.files.filter(f => c.expected.includes(f)).length;
    row[name] = { files: r.files, recall: hits / c.expected.length, full: +(hits === c.expected.length), first: r.files.findIndex(f => c.expected.includes(f)) + 1, ms: +ms.toFixed(1), chars: r.chars };
  }
  return row;
});
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
function boot(d, B = 4000) { // seeded paired bootstrap of the mean difference
  let s = 12345; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32, m = [];
  for (let b = 0; b < B; b++) { let t = 0; for (let i = 0; i < d.length; i++) t += d[Math.floor(rnd() * d.length)]; m.push(t / d.length); }
  m.sort((a, b) => a - b); return [+m[Math.floor(B * 0.025)].toFixed(3), +m[Math.floor(B * 0.975)].toFixed(3)];
}
const summary = {};
for (const a of Object.keys(arms)) summary[a] = { recall4: +mean(rows.map(r => r[a].recall)).toFixed(3), full: +mean(rows.map(r => r[a].full)).toFixed(3),
  anyHit: +mean(rows.map(r => +(r[a].first > 0))).toFixed(3), medianMs: rows.map(r => r[a].ms).sort((x, y) => x - y)[Math.floor(rows.length / 2)], meanChars: Math.round(mean(rows.map(r => r[a].chars))) };
const pairs = {};
for (const [a, b] of [["foundry", "stock"], ["foundry", "literal"], ["rrf", "literal"], ["rrf", "stock"], ["idf", "literal"], ["idf0", "literal"], ["idf0", "foundry"], ["idf", "foundry"], ["foundry", "rrf"]]) {
  const d = rows.map(r => r[a].recall - r[b].recall);
  pairs[a + "-" + b] = { meanDelta: +mean(d).toFixed(3), ci95: boot(d), wins: d.filter(x => x > 0).length, ties: d.filter(x => !x).length, losses: d.filter(x => x < 0).length };
}
fs.writeFileSync(out, JSON.stringify({ revision: g("rev-parse", "HEAD").trim(), node: process.version, n: rows.length, summary, pairs, rows }, null, 1));
console.log(JSON.stringify({ n: rows.length, summary, pairs }, null, 1));
