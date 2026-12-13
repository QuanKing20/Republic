"use strict";
// COURTS-VISUAL-GALLERY — does the picture on the screen show the thing the screen is about?
//
//   node tools/qa/art-director/semantic.js <screen.png> [--ref=<approved.png>] [--band=0.10,0.38]
//
// Two free, local ways to answer a question about subject were tried before this file, and both failed on this machine:
//
//   * DINOv3 (facebook/dinov3-vits16-pretrain-lvd1689m, 86 MB) — the weights are gated on Hugging Face: an unauthenticated
//     request returns 401, so no local copy is possible without accepting Meta's DINOv3 licence with an account token.
//     Python here is 3.15, for which torch and onnxruntime have no wheel, so even with a token there is no runtime ready.
//   * The local vision-text embedder (`embeddinggemma-2:440m-q8_0-text-vision`, already installed) accepts an image and a
//     caption, but returns the same 768-vector for every image in the record, including a squeezed and a desaturated one:
//     cosine 1.0000 across all pairs. It embeds the caption and ignores the picture, so it cannot rank subjects.
//
// So subject fidelity is measured directly, against the approved painting itself: the same difference hash and SSIM that
// perceptual.js uses, restricted to the band of the first screen where the artwork sits. That answers one narrow
// question — is this the painting the screen is supposed to show, or something else — and it says so in those words.
// It detects substitution, mirroring and a missing painting. It cannot say whether a painting is *good*.

const fs = require("fs"), path = require("path"), zlib = require("zlib");
const P = require("./perceptual");

const round = (v, d = 4) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);

/** A small PNG writer, so a crop can be compared and published without a native image library. */
let CRC = null;
function crc32(buf) {
  if (!CRC) { CRC = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c; } }
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encode({ w, h, data }) {
  const stride = w * 4, raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (stride + 1)] = 0; Buffer.from(data.buffer, data.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

/** Crop a vertical band by fraction of the frame. */
function band(buf, y0f = 0.10, y1f = 0.38) {
  const { decode } = require("../visual/png.js");
  const { w, h, data } = decode(buf);
  const y0 = Math.max(0, Math.round(h * y0f)), y1 = Math.min(h, Math.round(h * y1f));
  const out = Buffer.alloc(w * (y1 - y0) * 4);
  Buffer.from(data.buffer, data.byteOffset + y0 * w * 4, w * (y1 - y0) * 4).copy(out);
  return { w, h: y1 - y0, data: out };
}

/**
 * Compare a screen's artwork band with the approved painting. `same` is conservative: it is used to say that the right
 * picture is on the screen, so a false "same" would excuse a substitution.
 */
function fidelity(screenBuf, refBuf, opts = {}) {
  const [a0, a1] = opts.band || [0.10, 0.38];
  const got = band(screenBuf, a0, a1), want = band(refBuf, a0, a1);
  const c = P.compare(encode(got), encode(want));
  const same = c.ssim >= 0.62 && c.dhash <= 14;
  return {
    schema: "republic.courts.semantic/1", band: [a0, a1],
    ssim: c.ssim, dhash: c.dhash, histogram: c.histogram,
    sameSubject: same,
    verdict: same ? "the approved painting is on the screen" : "the picture in the artwork band is not the approved one",
  };
}

module.exports = { fidelity, band, encode, crc32 };

if (require.main === module) {
  const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
  const file = process.argv.slice(2).find(a => !a.startsWith("--"));
  const ref = arg("ref") || path.join(__dirname, "..", "..", "..", "QA/screenshots/courts-visual/bench/ref/judicial-chamber.png");
  const b = (arg("band") || "0.10,0.38").split(",").map(Number);
  if (!file) { console.error("usage: semantic.js <screen.png> [--ref=<approved.png>] [--band=0.10,0.38]"); process.exitCode = 2; }
  else console.log(JSON.stringify(fidelity(fs.readFileSync(file), fs.readFileSync(ref), { band: b }), null, 1));
}
