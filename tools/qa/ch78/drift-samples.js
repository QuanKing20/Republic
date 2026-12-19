"use strict";
const fn = process.argv[2], args = [];
for (let i = -400; i <= 400; i++) args.push(i / 100);
for (let i = 1; i <= 500; i++) args.push(i / 50);
for (let i = 1; i <= 120; i++) args.push(-i / 10);
const hex = x => { const b = Buffer.alloc(8); b.writeDoubleLE(x); return b.toString("hex"); };
const out = [];
for (const x of args) {
  if (fn === "exp" && !(x > -700 && x < 700)) continue;
  if ((fn === "log" || fn === "log10") && !(x > 0)) continue;
  out.push([x, hex(Math[fn](x))]);
}
process.stdout.write(JSON.stringify(out) + "\n");
