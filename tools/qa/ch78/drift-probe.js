"use strict";
// CH78 host-math probe: hashes raw Float64 results of remaining Math.exp/log sites over deterministic inputs.
// Run under both Node binaries and compare with drift-compare.js. Read-only; no game state.
const crypto = require("node:crypto");
const args = [];
for (let i = -400; i <= 400; i++) args.push(i / 100);                 // exp range and log(1+x) style
for (let i = 1; i <= 500; i++) args.push(i / 50);                      // log/log10 positive range
for (let i = 1; i <= 120; i++) args.push(-i / 10);                     // exp decay range
function bits(x) { const b = Buffer.alloc(8); b.writeDoubleLE(x); return b; }
const groups = { exp: [], log: [], log10: [] };
for (const x of args) {
  if (x > -700 && x < 700) groups.exp.push([x, Math.exp(x)]);
  if (x > 0) { groups.log.push([x, Math.log(x)]); groups.log10.push([x, Math.log10(x)]); }
}
const out = { schema: "republic-ch78-drift/1", node: process.version, groups: {} };
for (const [name, pairs] of Object.entries(groups)) {
  const h = crypto.createHash("sha256");
  for (const [x, y] of pairs) { h.update(bits(x)); h.update(bits(y)); }
  out.groups[name] = { n: pairs.length, sha256: h.digest("hex") };
}
process.stdout.write(JSON.stringify(out) + "\n");
