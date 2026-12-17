"use strict";
// CH20 Chromium feasibility probe: candidate arithmetic/schedule/selection and SHA key encoding.
const fs = require("node:fs"), http = require("node:http"), path = require("node:path"), { hash, candidate, writeJson } = require("./ch20-lib.cjs");
const vectors = require("./ch20-vectors.cjs");
const argv = Object.fromEntries(process.argv.slice(2).map(x => { const m = /^--([^=]+)=(.*)$/.exec(x); if (!m) throw Error("bad arg " + x); return [m[1], m[2]]; }));
if (!argv.chromium || !argv.out) throw Error("usage: node ch20-browser.cjs --chromium=EXE --out=JSON");
const rulesSource = fs.readFileSync(path.join(__dirname, "ch14/rules.cjs"), "utf8");
const nodeRules = candidate().rules;
const nodePower = vectors.powerInputs.map(([x, y]) => { try { return { ok: true, value: nodeRules.power(x, y) }; } catch (e) { return { ok: false, error: e.name }; } });
const nodeSelection = {
  press: vectors.selectionQueries.press.map(q => {
    const roster = q.roster === "ascii" ? vectors.roster : q.roster === "unicode" ? vectors.unicodeRoster : vectors.unicodeRoster.slice().reverse();
    return { ...q, picked: nodeRules.choice("portable", q.seed).press(roster, q.q).id };
  }),
  shift: vectors.selectionQueries.shift.map(q => {
    const ags = q.agencies === "ascii" ? vectors.agencies : vectors.unicodeAgencies;
    return { ...q, picked: nodeRules.choice("portable", q.seed).shift(ags, q.q, q.l, q.id, q.ag).map(x => x.id) };
  })
};
const nodeSchedule = vectors.scheduleCases.map(c => {
  const cmp = c.cmp === "asc" ? (a, b) => a.v - b.v : c.cmp === "desc" ? (a, b) => b.v - a.v : c.cmp === "equal" ? () => 0 : (a, b) => ((b.v * 31 + 7) % 13) - ((a.v * 31 + 7) % 13);
  return { ...c, expected: nodeRules.schedule(c.items, cmp).map(x => x.id) };
});
const nodeKey = vectors.keyVectors.map(v => {
  const json = JSON.stringify([...v.key, 0]);
  return { name: v.name, json, digest: nodeRules.hash(json), word: parseInt(nodeRules.hash(json).slice(0, 8), 16) };
});
const browserScript = `
function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);
  let H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const l = bytes.length, total = ((l + 9 + 63) >> 6) << 6, buf = new Uint8Array(total);
  buf.set(bytes); buf[l] = 0x80;
  const bitLen = l * 8;
  const hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
  const dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, hi); dv.setUint32(total - 4, lo);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  return Array.from(H, x => x.toString(16).padStart(8, "0")).join("");
}
function hex(u8) { return Array.from(u8, x => x.toString(16).padStart(2, "0")).join(""); }
async function webDigest(str) { const u = new TextEncoder().encode(str); const b = await crypto.subtle.digest("SHA-256", u); return hex(new Uint8Array(b)); }
function buildModule(rulesSource) {
  const assert = (cond, msg) => { if (!cond) throw new Error(msg || "assert failed"); };
  assert.equal = (a, b, msg) => { if (a !== b) throw new Error(msg || "assert equal failed"); };
  const cryptoStub = { createHash(alg) { if (alg !== "sha256") throw new Error("alg"); let s = ""; return { update(x) { s = String(x); return this; }, digest() { return sha256Hex(s); } }; } };
  const req = name => { if (name === "node:assert/strict") return assert; if (name === "node:crypto") return cryptoStub; throw new Error("require not available in browser: " + name); };
  const module = { exports: {} };
  new Function("require", "module", "exports", rulesSource)(req, module, module.exports);
  return module.exports;
}
`;
// The sha256 function is shared by script injection and page evaluate; keep one source string.
const mathInputs = [0.001, 0.01, 0.1, 0.3, 0.5, 0.9, 1, 1.1, 2, 3, 10, 100];
const mathFns = ["log", "exp", "sin", "cos", "tan", "atan", "sinh", "cosh", "tanh", "log10", "log1p"];
const nodeMath = {};
for (const fn of mathFns) nodeMath[fn] = mathInputs.map(x => Math[fn](x));
nodeMath.atan2 = mathInputs.map((x, i) => Math.atan2(x, mathInputs[(i * 5 + 1) % mathInputs.length]));
async function run() {
  const { chromium } = require("playwright");
  const server = http.createServer((req, res) => {
    if (req.url === "/favicon.ico") { res.writeHead(204); res.end(); return; }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end("<!doctype html><meta charset=\"utf-8\"><title>CH20 browser probe</title><body>ready</body>");
  });
  await new Promise(ok => server.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ headless: true, executablePath: argv.chromium });
  const version = await browser.version();
  const page = await browser.newPage();
  const consoleErrors = [], pageErrors = [];
  page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
  page.on("pageerror", e => pageErrors.push(String(e)));
  await page.goto(url);
  const result = await page.evaluate(async ({ rulesSource, vectors, browserScript, nodePower, nodeKey, nodeSelection, nodeSchedule, mathInputs, mathFns }) => {
    const fn = new Function(browserScript + "; return { sha256Hex, webDigest, buildModule };");
    const { sha256Hex, webDigest, buildModule } = fn();
    const R = buildModule(rulesSource);
    const shaVectors = [];
    for (const s of ["", "abc", "The quick brown fox jumps over the lazy dog", JSON.stringify(["lottery1", 91733, "press", 3, "é", "漢字", "😀", 0])]) shaVectors.push({ s, sync: sha256Hex(s), web: await webDigest(s) });
    const powerResults = vectors.powerInputs.map(([x, y]) => { try { return { ok: true, value: R.power(x, y) }; } catch (e) { return { ok: false, error: e.name }; } });
    const powerMatch = JSON.stringify(powerResults) === JSON.stringify(nodePower);
    const domain = [["negative", [-1, .4]], ["zero-odd", [-0, 3]], ["zero-neg", [0, -1]], ["nan", [NaN, 1]], ["inf", [Infinity, 1]], ["min-normal", [Number.MIN_NORMAL, 1]], ["two-1023", [2, 1023]], ["bigint", [2n, 2]], ["string", ["2", 2]]].map(([name, args]) => { try { const v = R.power(...args); return { name, ok: true, value: String(v), isNegZero: Object.is(v, -0) }; } catch (e) { return { name, ok: false, error: e.name }; } });
    const keyResults = [];
    for (const v of vectors.keyVectors) {
      const json = JSON.stringify([...v.key, 0]);
      const sync = sha256Hex(json), web = await webDigest(json);
      keyResults.push({ name: v.name, json, sync, web, word: parseInt(sync.slice(0, 8), 16) });
    }
    const keyNodeMatch = keyResults.every((k, i) => k.json === nodeKey[i].json && k.sync === nodeKey[i].digest && k.web === nodeKey[i].digest && k.word === nodeKey[i].word);
    const press = vectors.selectionQueries.press.map(q => {
      const roster = q.roster === "ascii" ? vectors.roster : q.roster === "unicode" ? vectors.unicodeRoster : vectors.unicodeRoster.slice().reverse();
      return { ...q, picked: R.choice("portable", q.seed).press(roster, q.q).id };
    });
    const shift = vectors.selectionQueries.shift.map(q => {
      const ags = q.agencies === "ascii" ? vectors.agencies : vectors.unicodeAgencies;
      return { ...q, picked: R.choice("portable", q.seed).shift(ags, q.q, q.l, q.id, q.ag).map(x => x.id) };
    });
    const selectionMatch = JSON.stringify(press) === JSON.stringify(nodeSelection.press) && JSON.stringify(shift) === JSON.stringify(nodeSelection.shift);
    const scheduleResults = vectors.scheduleCases.map(c => {
      const cmp = c.cmp === "asc" ? (a, b) => a.v - b.v : c.cmp === "desc" ? (a, b) => b.v - a.v : c.cmp === "equal" ? () => 0 : (a, b) => ((b.v * 31 + 7) % 13) - ((a.v * 31 + 7) % 13);
      let got; try { got = { ok: true, ids: R.schedule(c.items, cmp).map(x => x.id) }; } catch (e) { got = { ok: false, error: e.name }; }
      return { ...c, ...got };
    });
    const scheduleMatch = JSON.stringify(scheduleResults.map(x => x.ids)) === JSON.stringify(nodeSchedule.map(x => x.expected));
    const schedule64 = (() => { try { R.schedule(Array.from({ length: 64 }, (_, i) => ({ id: "i" + i, v: i })), (a, b) => a.v - b.v); return { ok: true }; } catch (e) { return { ok: false, error: e.name }; } })();
    const nativeImportCheck = (() => { try { new Function("require", "module", "exports", rulesSource)(() => { throw new Error("no require"); }, { exports: {} }, {}); return { ok: true }; } catch (e) { return { ok: false, error: String(e.message || e).slice(0, 160) }; } })();
    const browserMath = {};
    for (const fn of mathFns) browserMath[fn] = mathInputs.map(x => Math[fn](x));
    browserMath.atan2 = mathInputs.map((x, i) => Math.atan2(x, mathInputs[(i * 5 + 1) % mathInputs.length]));
    return { secureContext: window.isSecureContext, subtle: !!(crypto && crypto.subtle), shaVectors, powerMatch, powerResults, domain, keyResults, keyNodeMatch, press, shift, selectionMatch, scheduleResults, scheduleMatch, schedule64, nativeImportCheck, browserMath };
  }, { rulesSource, vectors, browserScript, nodePower, nodeKey, nodeSelection, nodeSchedule, mathInputs, mathFns });
  await browser.close();
  await new Promise(ok => server.close(ok));
  const shaNodeChecks = result.shaVectors.every(v => v.sync === v.web && v.web === hash(v.s));
  const remainingMath = { inputs: mathInputs, functions: [...mathFns, "atan2"], comparisons: {} };
  for (const fn of [...mathFns, "atan2"]) {
    const a = nodeMath[fn], b = result.browserMath[fn];
    const diffs = [];
    for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) diffs.push({ input: mathInputs[i], pairs: fn === "atan2" ? [mathInputs[i], mathInputs[(i * 5 + 1) % mathInputs.length]] : null, node: a[i], browser: b[i] });
    remainingMath.comparisons[fn] = { compared: a.length, diffCount: diffs.length, diffs: diffs.slice(0, 5) };
  }
  writeJson(argv.out, {
    chromium: { executablePath: argv.chromium, fileSha256: require("./ch20-lib.cjs").hashFile(argv.chromium), version, playwrightVersion: require("playwright/package.json").version },
    consoleErrors, pageErrors, secureContext: result.secureContext, subtle: result.subtle,
    shaVectors: result.shaVectors, shaNodeChecks,
    power: { count: vectors.powerInputs.length, matchesNode: result.powerMatch, results: result.powerResults },
    domain: result.domain,
    keys: { matchesNode: result.keyNodeMatch, results: result.keyResults },
    selection: { matchesNode: result.selectionMatch, press: result.press, shift: result.shift },
    schedule: { matchesNode: result.scheduleMatch, results: result.scheduleResults, size64: result.schedule64 },
    remainingMath,
    nativeRulesImportAttempt: result.nativeImportCheck,
    caveat: "Browser probe runs candidate rules source with a browser CommonJS shim and synchronous pure-JS SHA-256. The published CH14 module uses Node vm and node:crypto synchronously and cannot load unchanged in a browser."
  });
  console.log("browser", version, "shaNode", shaNodeChecks, "power", result.powerMatch, "keys", result.keyNodeMatch, "select", result.selectionMatch, "schedule", result.scheduleMatch);
}
run().catch(e => { console.error(e); process.exit(1); });
