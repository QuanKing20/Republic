"use strict";
// CH23 independent arithmetic qualification. Compares corrected kernel, CH14 portable and host Math.pow.
const fs = require("node:fs"), cp = require("node:child_process"), crypto = require("node:crypto"), path = require("node:path");
const out = process.argv[2];
if (!out) throw Error("usage: node tools/qa/ch23/accuracy.cjs OUT");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const ch20Kinds = new Set(["ch12-ref", "economy-base", "econ-f", "econ-d", "sim-risk", "policy-qa", "boundary", "limit", "random"]);
const rules = require("./rules.cjs");
const ch14 = require("../ch14/rules.cjs");
const pairs = [], seen = new Set();
function add(x, y, label) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const k = String(x) + "|" + String(y);
  if (seen.has(k)) return;
  seen.add(k); pairs.push([x, y, label]);
}
// Same CH20 corpus (3892 pairs) for direct before/after comparison.
for (const [x, y, l] of [[.5, 1.25, "ch12-ref"], [.6101364522417153, .35, "ch12-ref"], [1.07, 3, "ch12-ref"]]) add(x, y, l);
for (const x of [5, 6, 7]) for (let i = 0; i <= 120; i++) add(Math.max(0, i / 4 - x), 1.25, "economy-base");
for (let i = 0; i <= 480; i++) add(i / 4 / 100, .35, "econ-f");
for (let i = 0; i <= 200; i++) add(i / 100, .6, "econ-d");
for (let i = 0; i <= 150; i++) add(i / 100, 3, "sim-risk");
for (const b of [.5, .4, .6]) for (let qa = 0; qa <= 80; qa++) add(b, qa + 1, "policy-qa");
const buf = new DataView(new ArrayBuffer(8));
function fromBits(hi, lo) { buf.setUint32(0, hi >>> 0); buf.setUint32(4, lo >>> 0); return buf.getFloat64(0); }
function toBits(x) { buf.setFloat64(0, x); return [buf.getUint32(0), buf.getUint32(4)]; }
function nextUp(x) { const [h, l] = toBits(x); if ((h & 0x7fffffff) === 0 && l === 0) return fromBits(1, 0); return l === 0xffffffff ? fromBits(h + 1, 0) : fromBits(h, l + 1); }
function nextDown(x) { const [h, l] = toBits(x); if (l === 0) return fromBits(h - 1, 0xffffffff); return fromBits(h, l - 1); }
for (const e of [-1021, -1000, -100, -10, -1, 0, 1, 10, 100, 1000, 1021]) {
  const x = 2 ** e, sqrt2 = Math.SQRT2 * 2 ** e;
  for (const b of [x, nextUp(x), nextDown(x), sqrt2, nextUp(sqrt2), nextDown(sqrt2)])
    for (const y of [-20, -3, -1, -.5, -.35, -.12, -.001, 0, .001, .1, .25, .35, .4, .5, .6, .9, 1, 1.25, 1.5, 2, 3, 7, 20]) add(b, y, "boundary");
}
const minNormal = 2 ** -1022, maxNormal = (2 - 2 ** -52) * 2 ** 1023;
for (const [x, y] of [[minNormal, 1], [minNormal, .5], [minNormal * 1.0001, 2], [nextUp(minNormal), 1], [maxNormal, 1], [maxNormal, .5], [2, 1022], [2, -1021], [2, -1022], [2, 1023], [2, -1024], [.5, 2044], [.5, -2042]]) add(x, y, "limit");
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = mulberry32(0x20c0ffee), added = 0, attempts = 0;
while (added < 1200 && attempts < 10000) {
  attempts++;
  const e = Math.floor(rnd() * 801) - 400;
  const x = (1 + rnd() * 2 ** -20 + rnd() * .999) * 2 ** e;
  const y = rnd() * 4 - 2;
  try { const v = ch14.power(x, y); if (Number.isFinite(v) && v > 0) { add(x, y, "random"); added++; } } catch (e2) {}
}
const ch20PairCount = pairs.length;
// Added CH23 edge cases with supported normal outputs: exact powers, near-one bases, integer negative bases.
for (const [x, y, l] of [
  [2, 1023, "ch23-edge"], [2, -1022, "ch23-edge"], [1.5, 1023, "ch23-edge"], [.75, 1023, "ch23-edge"],
  [maxNormal, 1, "ch23-edge"], [minNormal, 1, "ch23-edge"], [minNormal, 1, "ch23-edge"], [minNormal * 1.0001, 2, "ch23-edge"],
  [1 + 2 ** -52, 2, "ch23-edge"], [1 - 2 ** -53, 2, "ch23-edge"], [1 + 2 ** -52, 1e15, "ch23-edge"],
  [1 + 2 ** -52, 3, "ch23-edge"], [1 - 2 ** -53, 3, "ch23-edge"],
  [3, 1 / 3, "ch23-edge"], [10, .1, "ch23-edge"], [10, .3, "ch23-edge"], [2, .5, "ch23-edge"], [2, -.5, "ch23-edge"],
  [-2, 3, "ch23-negative"], [-2, 2, "ch23-negative"], [-2, -3, "ch23-negative"], [-.5, 3, "ch23-negative"], [-.5, -3, "ch23-negative"], [-1.5, 3, "ch23-negative"], [-1.5, 2, "ch23-negative"]
]) add(x, y, l);
function attempt(fn, args) { try { return { ok: true, value: fn(...args) }; } catch (e) { return { ok: false, error: e.name, message: e.message }; } }
const rows = pairs.map(([x, y, label]) => ({ x, y, label, ch23: attempt(rules.power, [x, y]), ch14: attempt(ch14.power, [x, y]), host: attempt(Math.pow, [x, y]) }));
const digest = (name) => hash(JSON.stringify(rows.map(r => [r.x, r.y, r[name].ok, r[name].ok ? r[name].value : r[name].error])));
// Domain and boundary fixtures (not accuracy rows).
const minNormalValue = 2 ** -1022, maxNormalValue = (2 - 2 ** -52) * 2 ** 1023;
const zeroSign = v => v === 0 ? (1 / v === -Infinity ? "-0" : "+0") : null;
function dom(name, args) {
  const m = name => typeof name; // no-op
  return { name, args: args.map(String), ch23: attempt(rules.power, args), ch14: attempt(ch14.power, args), host: attempt(Math.pow, args) };
}
const domain = [
  dom("string-base", ["2", 2]), dom("string-exp", [2, "2"]), dom("bool-base", [true, 2]), dom("null-exp", [2, null]),
  dom("bigint-base", [2n, 2]), dom("bigint-exp", [2, 2n]),
  dom("nan-base", [NaN, 2]), dom("nan-exp", [2, NaN]), dom("inf-base", [Infinity, 2]), dom("inf-exp", [2, Infinity]),
  dom("zero-neg", [0, -1]), dom("neg-zero-odd", [-0, 3]), dom("neg-zero-even", [-0, 2]), dom("neg-zero-frac", [-0, .5]),
  dom("max-normal-one", [maxNormalValue, 1]), dom("min-normal-one", [minNormalValue, 1]),
  dom("max-normal-sqrt", [maxNormalValue, .5]), dom("two-1023", [2, 1023]), dom("two-neg1022", [2, -1022]),
  dom("two-neg1023", [2, -1023]), dom("half-1023", [.5, 1023]), dom("two-1024", [2, 1024]),
  dom("max-normal-two", [maxNormalValue, 2]), dom("max-normal-10001", [maxNormalValue, 1.0001]), dom("min-normal-10001", [minNormalValue, 1.0001]), dom("min-normal-half", [minNormalValue, .5]),
  dom("subnormal-base", [minNormalValue / 2, 1]), dom("one-huge", [1, 1e308]),
  dom("neg-two-three", [-2, 3]), dom("neg-two-two", [-2, 2]), dom("neg-two-frac", [-2, .5]),
  dom("neg-one-huge", [-1, 1e308]), dom("nan-zero", [NaN, 0]), dom("zero-zero", [0, 0])
].map(d => {
  for (const arm of ["ch23", "ch14", "host"]) if (d[arm].ok && d[arm].value === 0) d[arm].value = Object.is(d[arm].value, -0) ? "-0" : "+0";
  return d;
});
const threshold = (() => {
  const x = .003, y = 3, draw = 5.4e-10;
  const a = rules.power(x, y), b = ch14.power(x, y), h = Math.pow(x, y);
  return { x, y, draw, ch23Scale: a * .02, ch14Scale: b * .02, hostScale: h * .02, ch23DrawBelow: draw < a * .02, ch14DrawBelow: draw < b * .02, hostDrawBelow: draw < h * .02, ch23DiffersFromHost: (draw < a * .02) !== (draw < h * .02), ch14DiffersFromHost: (draw < b * .02) !== (draw < h * .02) };
})();
const ch14Supported = rows.filter(r => r.ch14.ok).length;
const py = `
import sys,json,math,decimal
D=decimal.Decimal
rows=json.load(sys.stdin)
CH20=set(["ch12-ref","economy-base","econ-f","econ-d","sim-risk","policy-qa","boundary","limit","random"])
def values(arm,prec):
 decimal.getcontext().prec=prec
 vals={}
 for i,r in enumerate(rows):
  if not r[arm].get("ok"): continue
  try: ref=D(r["x"])**D(r["y"])
  except Exception: continue
  rf=float(ref)
  if not math.isfinite(rf): continue
  v=D(r[arm]["value"])
  if not math.isfinite(v): continue
  if rf==0:
   vals[i]=0.0 if v==0 else None
   if vals[i] is None: del vals[i]
   continue
  vals[i]=float(abs(v-ref)/D(math.ulp(rf)))
 return vals
def summary(arm, vals, indexes):
 e=[(vals[i],i) for i in indexes if i in vals]
 if not e: return None
 s=sorted(v for v,_ in e); mx=max(e); r=rows[mx[1]]
 return {"n":len(e),"max":mx[0],"p95":s[math.ceil(.95*len(s))-1],"gtHalf":sum(v>.5 for v in s),"gtOne":sum(v>1 for v in s),
  "worst":{"x":r["x"],"y":r["y"],"label":r["label"],"error":mx[0],"value":r[arm]["value"]}}
res={"ch20Subset":{}}
for arm in ("ch23","ch14","host"):
 vals=values(arm,160)
 allIdx=[i for i,r in enumerate(rows) if r["label"] not in ("ch23-edge","ch23-negative")]
 res.setdefault(arm,{})
 res[arm]["all"]=summary(arm,vals,range(len(rows)))
 res[arm]["byLabel"]={lab:summary(arm,vals,[i for i,r in enumerate(rows) if r["label"]==lab]) for lab in sorted(set(r["label"] for r in rows))}
 res["ch20Subset"][arm]=summary(arm,vals,allIdx)
v100=values("ch23",100); v160=values("ch23",160)
res["referenceStability"]={"prec100max":max(v100.values(),default=None),"prec160max":max(v160.values(),default=None),"prec100gtOne":sum(v>1 for v in v100.values()),"prec160gtOne":sum(v>1 for v in v160.values())}
print(json.dumps(res))
`;
const numericRows = rows.filter(r => Number.isFinite(r.x) && Number.isFinite(r.y));
const stats = JSON.parse(cp.execFileSync(process.env.PYTHON || "python", ["-I", "-c", py], { input: JSON.stringify(numericRows), encoding: "utf8", timeout: 180000 }));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({
  runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch },
  generated: { corpusPairs: rows.length, ch20Pairs: ch20PairCount, ch14Supported, ch23Supported: rows.filter(r => r.ch23.ok).length }, digests: { ch23: digest("ch23"), ch14: digest("ch14"), host: digest("host") },
  stats, domain, threshold, ch23EdgeFailures: rows.filter(r => r.label.startsWith("ch23") && !r.ch23.ok).map(r => ({ x: r.x, y: r.y, label: r.label, error: r.ch23.error })),
  caveat: "ULP measured against Python Decimal precision 160 on finite normal outputs only; source families and random sample are bounded."
}, null, 1) + "\n");
console.log("accuracy", process.version, "pairs", rows.length, "ch23Max", stats.ch23.all.max, "ch14Max", stats.ch14.all.max, "hostMax", stats.host.all.max);
