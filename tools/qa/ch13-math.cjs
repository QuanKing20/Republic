"use strict";
// Small deterministic Math probe shared with ch13-browser.cjs (the browser injects probe.toString()).
// Usage: node ch13-math.cjs
const path = require("node:path");
const { runtimeInfo, jsonWrite } = require("./ch13-lib.cjs");
function probe() {
  const pos = [0.0001, 0.001, 0.017, 0.1, 0.25, 0.3, 0.5, 0.55, 0.6, 0.65, 0.7, 0.8, 0.9, 1.3, 1.7, 2.2, 2.5, 3.3, 4.7, 7.1, 10, 11.5, 20.5, 37.5, 45.3, 80.7, 100, 123.4, 250, 500, 750, 1000, 1e5, 1e6];
  const all = [-80.7, -37.5, -20.5, -10, -4.7, -2.5, -1.7, -1.3, -0.9, -0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7, 0.9, 1.3, 1.7, 2.5, 4.7, 10, 20.5, 37.5];
  const out = {
    pow: [Math.pow(0.6101364522417153, 0.35), 0.5 ** 1.25, Math.pow(1.07, 3)],
    specials: [Math.pow(-1, 0.5), Math.pow(0, 0), Math.pow(-0, -1), Math.pow(1, NaN)]
  };
  for (const fn of ["sin", "cos", "tan", "atan", "sinh", "cosh", "tanh"]) out[fn] = all.map(x => Math[fn](x));
  for (const fn of ["exp", "log", "log10", "log1p", "sqrt"]) out[fn] = pos.map(x => Math[fn](x));
  out.atan2 = [];
  for (const y of all) for (const x of pos) out.atan2.push(Math.atan2(y, x));
  return out;
}
if (require.main === module) {
  const m = probe();
  const values = Object.values(m).flat().map(v => typeof v === "number" && !Number.isNaN(v) ? v.toString() : String(v));
  process.stdout.write(JSON.stringify({ ...runtimeInfo(), values: values.length, probe: m }, null, 1) + "\n");
}
module.exports = { probe };
