"use strict";
// CH20 independent arithmetic and boundary probe. Read-only candidate import.
const fs = require("node:fs"), cp = require("node:child_process"), { hash, candidate, writeJson } = require("./ch20-lib.cjs");
const { power } = candidate().rules;
const out = process.argv[2];
if (!out) throw Error("usage: node ch20-arithmetic.cjs OUT");
const pairs = [], seen = new Set();
function add(x, y, label) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const k = String(x) + "|" + String(y);
  if (seen.has(k)) return;
  seen.add(k); pairs.push([x, y, label]);
}
// CH12 reference points only (not a rerun of Work's complete accuracy grid).
add(.5, 1.25, "ch12-ref"); add(.6101364522417153, .35, "ch12-ref"); add(1.07, 3, "ch12-ref");
// Reachable source families.
for (const x of [5, 6, 7]) for (let i = 0; i <= 120; i++) add(Math.max(0, i / 4 - x), 1.25, "economy-base");
for (let i = 0; i <= 480; i++) add(i / 4 / 100, .35, "econ-f");
for (let i = 0; i <= 200; i++) add(i / 100, .6, "econ-d");
for (let i = 0; i <= 150; i++) add(i / 100, 3, "sim-risk");
for (const b of [.5, .4, .6]) for (let qa = 0; qa <= 80; qa++) add(b, qa + 1, "policy-qa");
// Mantissa and exponent boundaries.
const buf = new DataView(new ArrayBuffer(8));
function fromBits(hi, lo) { buf.setUint32(0, hi >>> 0); buf.setUint32(4, lo >>> 0); return buf.getFloat64(0); }
function toBits(x) { buf.setFloat64(0, x); return [buf.getUint32(0), buf.getUint32(4)]; }
function nextUp(x) { const [h, l] = toBits(x); if ((h & 0x7fffffff) === 0 && l === 0) return fromBits(1, 0); return l === 0xffffffff ? fromBits(h + 1, 0) : fromBits(h, l + 1); }
function nextDown(x) { const [h, l] = toBits(x); if (l === 0) return fromBits(h - 1, 0xffffffff); return fromBits(h, l - 1); }
for (const e of [-1021, -1000, -100, -10, -1, 0, 1, 10, 100, 1000, 1021]) {
  const x = 2 ** e, sqrt2 = Math.SQRT2 * 2 ** e;
  for (const b of [x, nextUp(x), nextDown(x), sqrt2, nextUp(sqrt2), nextDown(sqrt2)]) {
    for (const y of [-20, -3, -1, -.5, -.35, -.12, -.001, 0, .001, .1, .25, .35, .4, .5, .6, .9, 1, 1.25, 1.5, 2, 3, 7, 20]) add(b, y, "boundary");
  }
}
const minNormal = 2 ** -1022, maxNormal = (2 - 2 ** -52) * 2 ** 1023;
for (const [x, y] of [[minNormal, 1], [minNormal, .5], [minNormal * 1.0001, 2], [nextUp(minNormal), 1], [maxNormal, 1], [maxNormal, .5], [2, 1022], [2, -1021], [2, -1022], [2, 1023], [2, -1024], [.5, 2044], [.5, -2042]]) add(x, y, "limit");
// 1,200 deterministic supported pseudo-random pairs across wide normal ranges.
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = mulberry32(0x20c0ffee), added = 0, attempts = 0;
while (added < 1200 && attempts < 10000) {
  attempts++;
  const e = Math.floor(rnd() * 801) - 400;
  const x = (1 + rnd() * 2 ** -20 + rnd() * .999) * 2 ** e;
  const y = rnd() * 4 - 2;
  try { const v = power(x, y); if (Number.isFinite(v) && v > 0) { add(x, y, "random"); added++; } } catch (e2) {}
}
function attempt(args) {
  try { return { ok: true, value: power(...args) }; }
  catch (e) { return { ok: false, error: e.name, message: e.message }; }
}
function hostValue(args) { try { return { ok: true, value: Math.pow(...args) }; } catch (e) { return { ok: false, error: e.name }; } }
const rows = pairs.map(([x, y, label]) => ({ x, y, label, portable: attempt([x, y]), host: hostValue([x, y]) }));
const supported = rows.filter(r => r.portable.ok);
const resultDigest = hash(JSON.stringify(rows.map(r => [r.x, r.y, r.portable.ok, r.portable.ok ? r.portable.value : r.portable.error])));
const corpusDigest = hash(JSON.stringify(pairs));
// Python Decimal reference in one call.
const py = `
import sys,json,math,decimal
D=decimal.Decimal
decimal.getcontext().prec=100
rows=json.load(sys.stdin)
out={"portable":[],"host":[],"unsupported":[]}
for r in rows:
 x,y=r["x"],r["y"]
 ref=D(x)**D(y)
 rf=float(ref)
 ulp=D(math.ulp(rf))
 for name in ("portable","host"):
  a=r[name]
  if not a.get("ok") or not math.isfinite(a.get("value",float("nan"))):
   out[name].append(None); continue
  out[name].append(float(abs(D(a["value"])-ref)/ulp))
def one(name,e):
 if not e: return None
 vals=sorted(x for x,_ in e)
 mx=max(e)
 i=rows[mx[1]]
 return {"n":len(e),"max":mx[0],"p95":vals[math.ceil(.95*len(vals))-1],"gtHalf":sum(v>.5 for v in vals),"gtOne":sum(v>1 for v in vals),"worst":{"x":i["x"],"y":i["y"],"label":i["label"],"error":mx[0],"portable":i["portable"].get("value"),"host":i["host"].get("value")}}
def stats(name):
 e=[(v,i) for i,v in enumerate(out[name]) if v is not None]
 all=one(name,e)
 labels={}
 for lab in sorted(set(r["label"] for r in rows)):
  le=[(out[name][i],i) for i,r in enumerate(rows) if r["label"]==lab and out[name][i] is not None]
  labels[lab]=one(name,le)
 return {"all":all,"byLabel":labels}
print(json.dumps({"portable":stats("portable"),"host":stats("host")}))
`;
const statsRaw = JSON.parse(cp.execFileSync(process.env.PYTHON || "python", ["-I", "-c", py], { input: JSON.stringify(rows.filter(r => r.portable.ok)), encoding: "utf8", timeout: 120000 }));
const stats = { portable: statsRaw.portable.all, host: statsRaw.host.all, byLabel: { portable: statsRaw.portable.byLabel, host: statsRaw.host.byLabel } };
const differentFromHost = supported.filter(r => r.host.ok && r.portable.value !== r.host.value).length;
// Unsupported / domain matrix.
const cases = [
  ["negative-frac", [-1, .4]], ["negative-even", [-2, 2]], ["neg-zero-odd", [-0, 3]], ["neg-zero-even", [-0, 2]], ["neg-zero-zero", [-0, 0]], ["neg-zero-neg", [-0, -1]],
  ["zero-positive", [0, 2]], ["zero-zero", [0, 0]], ["zero-negzero", [0, -0]], ["zero-neg", [0, -1]],
  ["one-pos", [1, 2]], ["one-inf", [1, Infinity]], ["nan-base", [NaN, 1]], ["nan-exp", [2, NaN]], ["inf-base", [Infinity, 1]], ["neg-inf-base", [-Infinity, 1]], ["inf-exp", [2, Infinity]], ["neg-inf-exp", [2, -Infinity]],
  ["min-value", [Number.MIN_VALUE, 1]], ["below-normal", [2.225073858507201e-308, 1]], ["min-normal", [minNormal, 1]], ["min-normal-half", [minNormal, .5]], ["max-normal", [maxNormal, 1]], ["two-1023", [2, 1023]], ["two-neg1022", [2, -1022]], ["two-neg1024", [2, -1024]], ["huge-exp", [2, 1e308]], ["tiny-exp", [2, Number.MIN_VALUE]],
  ["string-base", ["2", 2]], ["string-exp", [2, "2"]], ["null-base", [null, 2]], ["undef-exp", [2, undefined]], ["bool-base", [true, 2]], ["bigint", [2n, 2]], ["object-coerce", [{ valueOf: () => 2 }, 2]]
];
const domain = cases.map(([name, args]) => {
  const p = attempt(args), h = hostValue(args);
  return { name, args: args.map(a => typeof a === "bigint" ? a + "n" : Object.is(a, -0) ? "-0" : typeof a === "object" && a !== null ? "object" : String(a)), portable: p, host: h, signedZeroDiff: p.ok && h.ok && Object.is(p.value, -0) !== Object.is(h.value, -0) };
});
// Synthetic threshold fixture: find a supported input where host and portable values differ, then test a draw at smaller value.
function findThreshold() {
  for (let i = 0; i <= 1500; i++) {
    const x = i / 1000;
    const p = power(x, 3), h = Math.pow(x, 3);
    const tp = p * .02, th = h * .02;
    if (tp !== th) {
      const lo = Math.min(tp, th), hi = Math.max(tp, th), draw = lo;
      return { kind: "disaster-threshold", x, y: 3, powerPortable: p, powerHost: h, thresholdPortable: tp, thresholdHost: th, draw, portableBelow: draw < tp, hostBelow: draw < th, flips: (draw < tp) !== (draw < th) };
    }
  }
  for (const r of supported) {
    const p = r.portable.value, h = r.host.value;
    if (h !== p) {
      const lo = Math.min(p, h), draw = lo;
      return { kind: "direct-value-threshold", x: r.x, y: r.y, label: r.label, powerPortable: p, powerHost: h, draw, portableBelow: draw < p, hostBelow: draw < h, flips: (draw < p) !== (draw < h) };
    }
  }
  return null;
}
const threshold = findThreshold();
writeJson(out, {
  runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch },
  generated: { corpusPairs: pairs.length, supported: supported.length, randomRequested: 1200, randomAdded: added, seed: "0x20c0ffee", corpusDigest, resultDigest },
  stats, differentFromHost, rowsSummary: rows.map(r => [r.x, r.y, r.label, r.portable.ok ? r.portable.value : r.portable.error]), domain, threshold,
  caveat: "Bounded sample; no global error bound. Threshold fixture is synthetic and not an observed career outcome."
});
console.log("arithmetic", process.version, "pairs", pairs.length, "supported", supported.length, "resultDigest", resultDigest, "max", stats.portable.max);
