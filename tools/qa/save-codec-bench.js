// What would a smaller save cost? The browser profile (tools/perf-browser.js) shows the
// autosave, not rendering, is most of a quarter's frame: 89-138 ms of a 124-174 ms advance.
// This measures the same save text at three codecs with Node's own zlib, so a decision to
// change the stored format is made on numbers. It does not change the save format.
// Usage: node tools/qa/save-codec-bench.js [quarters=200] [state=OH] [party=D] [seed=42]
const zlib = require("zlib");
const { load } = require("../../tests/harness");
const Q = +process.argv[2] || 200, ST = process.argv[3] || "OH", PT = process.argv[4] || "D", SD = +process.argv[5] || 42;

const g = load();
g.run(`newGame({st:"${ST}",pt:"${PT}",sd:${SD},nm:"Benchmark",ix:${PT === "D" ? -40 : 40},start:"office",pri:["edu"],se:"comp"})`);
g.run("render=function(){}");
for (let i = 0; i < Q; i++) g.run("tick(1)");
// Two different objects are measured. `saveText()` is the JSON a designer reads; slices are
// stored through `saveStored()`, which already packs that JSON with the game's own LZSS +
// base64 (`src/pack.js`). Compressing the packed text again is the question worth asking.
const text = g.run("saveText()");
const raw = Buffer.from(text, "utf8");
const packed = g.run("saveStored()");
const packRaw = Buffer.from(packed, "utf8");
const time = (fn, n = 5) => {
  const t = [];
  for (let i = 0; i < n; i++) { const t0 = process.hrtime.bigint(); fn(); t.push(Number(process.hrtime.bigint() - t0) / 1e6); }
  t.sort((a, b) => a - b); return +t[Math.floor(n / 2)].toFixed(1);
};

const rows = [
  ["raw utf8", raw.length, 0],
  ["gzip -6", zlib.gzipSync(raw, { level: 6 }).length, time(() => zlib.gzipSync(raw, { level: 6 }))],
  ["deflate -6", zlib.deflateSync(raw, { level: 6 }).length, time(() => zlib.deflateSync(raw, { level: 6 }))],
  ["brotli q5", zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length,
    time(() => zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }))],
];
const verify = (enc, dec, label) => {
  const back = dec(enc(raw)).toString("utf8");
  if (back !== text) throw new Error(label + ": round-trip is not lossless");
};
verify(b => zlib.gzipSync(b, { level: 6 }), zlib.gunzipSync, "gzip");
verify(b => zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }), zlib.brotliDecompressSync, "brotli");
console.log(`save after ${Q} quarters in ${ST} as ${PT}, seed ${SD}: ${(raw.length / 1024).toFixed(0)} kB of JSON, ${(packRaw.length / 1024).toFixed(0)} kB as stored (RPP1), ${g.run("(G.news||[]).length")} news items, ${g.run("Object.keys(pool()).length")} people`);
console.log("codec        bytes     % of raw   median ms (Node zlib)");
for (const [n, b, ms] of rows) console.log(`${n.padEnd(12)} ${String(b).padStart(8)}  ${(b / raw.length * 100).toFixed(1).padStart(8)}%   ${String(ms).padStart(8)}`);
const gzPack = zlib.gzipSync(packRaw, { level: 6 }).length;
console.log(`already-stored form: gzip -6 ${gzPack} bytes (${(gzPack / packRaw.length * 100).toFixed(1)}% of the packed text, ${(gzPack / raw.length * 100).toFixed(1)}% of the JSON), ${time(() => zlib.gzipSync(packRaw, { level: 6 }))} ms`);
console.log("round-trip: gzip lossless, brotli lossless");
