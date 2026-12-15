"use strict";
// Regression tests for the defects found in the independent Foundry review (docs/foundry-review/REPORT.md).
const test = require("node:test"), assert = require("node:assert/strict"), zlib = require("node:zlib");
const png = require("../tools/qa/visual/png");

function craft(w, h, inflated) {
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, "latin1"); d.copy(b, 8); b.writeUInt32BE(png.crc(Buffer.concat([Buffer.from(t, "latin1"), d])), 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(inflated, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
test("PNG decoder: inflation is bounded by the header, huge dimensions are refused", () => {
  const ok = png.encode(png.solid(8, 8, [1, 2, 3]));
  assert.equal(png.decode(ok).w, 8);
  // 64 MiB of zeros declared as an 8x8 image: must fail without materialising it.
  const bomb = craft(8, 8, Buffer.alloc(64 << 20));
  const before = process.memoryUsage().rss;
  assert.throws(() => png.decode(bomb), /does not match its header/);
  assert.ok(process.memoryUsage().rss - before < 48 << 20, "decoder allocated the inflated stream");
  assert.throws(() => png.decode(craft(100000, 100000, Buffer.alloc(16))), /pixel limit/);
  assert.throws(() => png.decode(craft(0, 4, Buffer.alloc(16))), /pixel limit/);
  // short stream still rejected
  assert.throws(() => png.decode(craft(8, 8, Buffer.alloc(10))), /does not match its header/);
});
