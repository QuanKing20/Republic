"use strict";
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const root = path.resolve(__dirname, "../..");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const hashFile = p => hash(fs.readFileSync(p));
const lf = x => x.replace(/\r\n/g, "\n");
const gateHashes = () => {
  const raw = fs.readFileSync(path.join(root, "tests/career-holdout.test.js"));
  return { raw: hash(raw), lf: hash(Buffer.from(lf(raw.toString("utf8")), "utf8")), path: "tests/career-holdout.test.js" };
};
const candidate = () => ({
  rules: require("./ch14/rules.cjs"),
  adapter: require("./ch14/adapter.cjs"),
  contract: require("./ch14/contract.cjs")
});
function diffJson(a, b, prefix = "", out = [], limit = 40) {
  if (out.length >= limit) return out;
  if (Object.is(a, b)) return out;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") {
    out.push({ path: prefix || "$", a: typeof a === "object" ? a : String(a).slice(0, 80), b: typeof b === "object" ? b : String(b).slice(0, 80) });
    return out;
  }
  if (Array.isArray(a) !== Array.isArray(b)) { out.push({ path: prefix || "$", a: Array.isArray(a) ? "array" : "object", b: Array.isArray(b) ? "array" : "object" }); return out; }
  if (Array.isArray(a)) {
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n && out.length < limit; i++) {
      if (i >= a.length || i >= b.length) out.push({ path: `${prefix}[${i}]`, a: i >= a.length ? "<missing>" : typeof a[i], b: i >= b.length ? "<missing>" : typeof b[i] });
      else diffJson(a[i], b[i], `${prefix}[${i}]`, out, limit);
    }
    return out;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (out.length >= limit) break;
    const p = prefix ? `${prefix}.${k}` : k;
    if (!(k in a) || !(k in b)) out.push({ path: p, a: k in a ? "<present>" : "<missing>", b: k in b ? "<present>" : "<missing>" });
    else diffJson(a[k], b[k], p, out, limit);
  }
  return out;
}
function diffSaveText(a, b) {
  if (a === b) return { equal: true, count: 0, first: [], truncated: false };
  let ja, jb;
  try { ja = JSON.parse(a); jb = JSON.parse(b); } catch (e) { return { equal: false, count: null, first: [], error: "not JSON" }; }
  const all = diffJson(ja, jb, "", [], 100000);
  return { equal: false, count: all.length, first: all.slice(0, 25), truncated: all.length > 25 };
}
function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 1) + "\n", { flag: "wx" });
}
module.exports = { root, hash, hashFile, lf, gateHashes, candidate, diffJson, diffSaveText, writeJson };
