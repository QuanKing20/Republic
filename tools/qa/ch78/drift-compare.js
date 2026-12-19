"use strict";
// CH78 compare Math.exp/log Float64 hashes between Node 22 and Node 26 and report differing inputs.
const cp = require("node:child_process"), fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const arg = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
const node22 = arg.node22 || process.env.CH78_NODE22 || "C:/Users/dquan/AppData/Local/npm-cache/_npx/21784b25f44bd496/node_modules/node/bin/node.exe";
const node26 = arg.node26 || process.env.CH78_NODE26 || process.execPath;
const run = bin => JSON.parse(cp.execFileSync(bin, [path.join(__dirname, "drift-probe.js")], { encoding: "utf8" }).trim());
const a = run(node22), b = run(node26);
// Explicit per-input reports for examples and at most 5 differing inputs per function.
function sample(bin, fn) {
  return JSON.parse(cp.execFileSync(bin, [path.join(__dirname, "drift-samples.js"), fn], { encoding: "utf8", maxBuffer: 20e6 }).trim());
}
const report = { schema: "republic-ch78-drift-compare/1", node22: a.node, node26: b.node, groups: {} };
for (const fn of ["exp", "log", "log10"]) {
  const A = sample(node22, fn), B = sample(node26, fn), bm = new Map(B);
  let diff = 0; const ex = [];
  for (const [x, hx] of A) { const hy = bm.get(x); if (hy !== hx) { diff++; if (ex.length < 5) ex.push({ x, node22: hx, node26: hy }); } }
  report.groups[fn] = { compared: A.length, differing: diff, examples: ex };
}
if (arg.out) fs.writeFileSync(arg.out, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report));
