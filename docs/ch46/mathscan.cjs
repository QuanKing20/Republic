"use strict";
// CH46 Math/toFixed output scan. Writes observed values for a fixed input grid under the current runtime.
// Usage: <node> docs/ch46/mathscan.cjs <output.json>
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const out = process.argv[2];
if (!out) throw Error("Supply output path");
const names = ["sin", "cos", "tan", "exp", "log", "log10", "sqrt", "tanh", "atan2", "pow", "cbrt", "hypot", "asin", "acos", "atan", "sinh", "cosh"];
let s = 0x12345678;
const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const vals = [0, 0.1, 0.5, 1, 1.07, 1.5, 2, 3, 4, 7, 10, 12.5, 25, 45, 100, 0.96, 0.5, -1, -5, 1000, 1e6];
const grid = [...vals];
for (let i = 0; i < 200; i++) grid.push((next() - 0.5) * 200);
for (let i = 0; i < 80; i++) grid.push(next() * 6 - 3);
const hash = x => typeof x === "number" ? (Object.is(x, -0) ? "-0" : x.toString()) : String(x);
const rows = {};
for (const fn of names) {
  const m = Math[fn];
  rows["Math." + fn] = { checked: 0, diffFromNode26Reference: null, values: [] };
  for (let i = 0; i < grid.length; i++) {
    for (let j = 0; j < (fn === "atan2" || fn === "pow" || fn === "hypot" ? 12 : 1); j++) {
      const a = grid[i], b = grid[(i * 7 + j * 13 + 3) % grid.length];
      const args = fn === "atan2" ? [a, b] : fn === "pow" ? [Math.abs(a) + 0.01, b] : fn === "hypot" ? [a, b] : [a];
      let v; try { v = m(...args); } catch { v = "ERR"; }
      rows["Math." + fn].checked++;
      rows["Math." + fn].values.push({ args: args.map(hash), out: hash(v) });
    }
  }
}
rows["Number.toFixed"] = { checked: 0, values: [] };
for (const x of grid) for (const d of [0, 1, 2, 3, 4, 6, 10]) { rows["Number.toFixed"].checked++; rows["Number.toFixed"].values.push({ args: [hash(x), d], out: x.toFixed(d) }); }
rows.examples = Object.fromEntries([
  "Math.pow(1.07,3)", "Math.pow(0.96,3)", "Math.pow(1.025,16)", "Math.pow(0.5,0.5)", "Math.pow(1.07,1)", "Math.pow(1.07,2)", "Math.pow(1.07,4)", "Math.pow(1.07,0.4)", "Math.pow(1.07,-0.12)", "Math.pow(0.96,5)", "Math.pow(1.025,4)", "Math.pow(10,-2)", "Math.exp(1)", "Math.log(2)", "Math.sin(1)", "Math.tanh(0.5)", "(1.07).toFixed(2)", "(1.07).toFixed(4)", "(1.07*1.07*1.07).toFixed(4)",
].map(expr => [expr, hash(eval(expr))]));
const report = { schema: "republic-ch46-mathscan/1", runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch, os: `${os.type()} ${os.release()}` }, rows };
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ runtime: report.runtime, rows: Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.checked || v])) }, null, 1));
