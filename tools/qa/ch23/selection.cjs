"use strict";
const fs = require("node:fs"), crypto = require("node:crypto"), path = require("node:path");
const out = process.argv[2];
if (!out) throw Error("usage: node tools/qa/ch23/selection.cjs OUT");
const api = require("./rules.cjs"), vectors = require("./vectors.cjs"), probe = require("./probe.cjs");
const probeResult = probe.run(api, vectors);
const nodeHash = s => crypto.createHash("sha256").update(s).digest("hex");
const keyDigestChecks = probeResult.keys.every(k => k.digest === nodeHash(k.encoded));
const hashStringChecks = probeResult.hashStrings.every(h => h.digest === nodeHash(h.value));
// Independent ticket implementation using Node crypto over the published encoded key string.
function independentWord(key, counter) { return parseInt(nodeHash(api.encodeKey([...key, counter])).slice(0, 8), 16); }
function independentTicket(key, total) {
  if (!Number.isSafeInteger(total) || total < 1 || total > 2 ** 32) throw RangeError("ticket sum");
  const limit = Math.floor(2 ** 32 / total) * total;
  for (let c = 0; c < 64; c++) { const w = independentWord(key, c); if (w < limit) return w % total; }
  throw Error("counter exhausted");
}
const ticketChecks = [];
for (const total of [1, 3, 257, 2 ** 31 + 1, 2 ** 32 - 1, 2 ** 32]) {
  const key = [2, 91733, "ticket", total];
  const limit = Math.floor(2 ** 32 / total) * total;
  let rejection = null;
  if (total === 2 ** 31 + 1) {
    for (let n = 0; n < 100 && !rejection; n++) {
      const k = [2, 91733, "reject", total, n], w0 = independentWord(k, 0);
      if (w0 >= limit) {
        let c = 1, w = independentWord(k, c);
        while (w >= limit && c < 64) { c++; w = independentWord(k, c); }
        rejection = { firstWord: w0, limit, rejectedCounter: 0, acceptedCounter: c, acceptedWord: w, got: api.ticket(k, total), expected: w % total };
      }
    }
  }
  ticketChecks.push({ total, limit, got: api.ticket(key, total), independent: independentTicket(key, total), samplesMatch: independentTicket(key, total) === api.ticket(key, total), rejection });
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({
  runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch },
  keyDigestChecks, hashStringChecks, ticketChecks, probe: probeResult
}, null, 1) + "\n");
console.log("selection", process.version, "hash", keyDigestChecks && hashStringChecks, "ticket", ticketChecks.every(t => t.samplesMatch), "canonical", probeResult.canonical.same);
