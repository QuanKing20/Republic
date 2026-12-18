"use strict";
const esc=s=>String(s).replace(/&(?!(?:amp|lt|gt|quot|#39);)|[<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]),$=i=>document.getElementById(i),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),f1=x=>x.toFixed(1),f2=x=>x.toFixed(2),sg=x=>(x>=0?"+":"−")+Math.abs(x).toFixed(1);
const cnt=(n,w,m)=>`${n} ${n==1?w:m||w+"s"}`;
let R=1,G=null,tab="Office",kp="u",sel=null,msg="",MET="u",DR=null,TTL="",DFID=0,DRC=0,ICH="",CHV="SH",STX="",TXT="Raise the minimum wage by $2. Spend $400 million on education. Raise the income tax by 0.5 points. In 2 years.";
function rnd(){let t=R=(R+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const gs=()=>{let a=0;for(let i=0;i<6;i++)a+=rnd();return(a-3)*1.4142},pick=a=>a[Math.floor(rnd()*a.length)];

// a record never keeps a key whose value is undefined: it is not saved, so after a save and load the key would come back at the end of the object and the game would iterate it in a different order
const noUndef=o=>{for(const k in o)if(o[k]===undefined)delete o[k];return o};

// Candidate C only: (1) deterministic finite power using the previously qualified CH23
// double-double arithmetic at every Math.pow / ** site; (2) RNG-free sort selection at the
// two unstable comparator sites. No global Math monkeypatch, no default activation.
// Route contract follows the CH38 opt-in router shape; explicit version is this candidate only.
const ROUTE_SPEC = Object.freeze({
  schema: "republic-route/1", routedApp: "republic-route", legacyApp: "republic",
  ruleset: "portable", version: "ch60-p-1", saveVersion: 11,
  envelopeKeys: Object.freeze(["app", "schema", "route", "payload"]),
  routeKeys: Object.freeze(["ruleset", "version", "seed"])
});
var RULESET = "legacy", RULE_SEED = 0;
// CH23 power: double-double helpers, no transcendental Math calls. Qualified in CH23/CH32/CH35/CH38.
const RULE_RAW_POWER = (function () {
  const MIN_NORMAL = 2 ** -1022;
  const TWO_1023 = 2 ** 1023;
  // ---- Pure arithmetic: double-double helpers, no transcendental Math calls. ----
  const dv = new DataView(new ArrayBuffer(8));
  const SPLIT = 134217729; // 2^27 + 1
  function twoSum(a, b) {
    const s = a + b, bb = s - a;
    return [s, (a - (s - bb)) + (b - bb)];
  }
  function split(a) {
    const c = SPLIT * a, hi = c - (c - a);
    return [hi, a - hi];
  }
  function twoProd(a, b) {
    const p = a * b;
    if (!Number.isFinite(p)) throw RangeError("power intermediate overflow");
    const [ah, al] = split(a), [bh, bl] = split(b);
    const e = ((ah * bh - p) + ah * bl + al * bh) + al * bl;
    return [p, e];
  }
  function ddAdd(a, b) {
    const s = twoSum(a[0], b[0]), t = twoSum(a[1], b[1]);
    const u = twoSum(s[0], t[0]);
    const v = s[1] + t[1] + u[1];
    return twoSum(u[0], v);
  }
  function ddMul(a, b) {
    const p = twoProd(a[0], b[0]);
    const e = p[1] + a[0] * b[1] + a[1] * b[0];
    return twoSum(p[0], e);
  }
  function ddScale(a, b) {
    const p = twoProd(a[0], b);
    return twoSum(p[0], p[1] + a[1] * b);
  }
  function ddDivInt(a, n) {
    const q0 = a[0] / n, p = twoProd(q0, n);
    const rem = ddAdd(a, [-p[0], -p[1]]);
    const q1 = (rem[0] + rem[1]) / n;
    return twoSum(q0, q1);
  }
  // High-precision constants from Python Decimal precision 160.
  const LN2 = [0.6931471805599453, 2.3190468138462996e-17];
  const INV_LN2 = [1.4426950408889634, 2.0355273740931033e-17];
  const ODD_COEFF = {};
  for (let i = 1; i <= 25; i += 2) ODD_COEFF[i] = ddDivInt([1, 0], i);
  const INV_FACT = [[1, 0]];
  for (let i = 1; i <= 18; i++) INV_FACT.push(ddDivInt(INV_FACT[i - 1], i));

  function power(x, y) {
    if (typeof x !== "number" || typeof y !== "number") throw TypeError("power requires two numbers");
    if (Number.isNaN(x) || Number.isNaN(y)) throw RangeError("power NaN input");
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw RangeError("power non-finite input");
    if (y === 0) return 1;
    const negativeZero = x === 0 && 1 / x === -Infinity;
    if (x === 1) return 1;
    if (x === -1 && Number.isInteger(y)) return y % 2 !== 0 ? -1 : 1;
    if (x === 0 || negativeZero) {
      if (y < 0) throw RangeError("power zero with negative exponent");
      if (negativeZero && Number.isSafeInteger(y) && y % 2 !== 0) return -0;
      return 0;
    }
    const negativeBase = x < 0;
    if (negativeBase && !Number.isInteger(y)) throw RangeError("power negative base with non-integer exponent");
    let ax = negativeBase ? -x : x;
    if (!(ax >= MIN_NORMAL)) throw RangeError("power non-normal base");
    if (y === 1) return negativeBase ? x : x;
    if (Math.abs(y) > 1e19) throw RangeError("power output exponent");
    dv.setFloat64(0, ax);
    const hi = dv.getUint32(0);
    let k = (hi >>> 20) - 1023;
    dv.setUint32(0, (hi & 1048575) | 0x3ff00000);
    let m = dv.getFloat64(0);
    if (m > Math.SQRT2 || m < Math.SQRT2 / 2) { /* unreachable for normal extracted mantissa [1,2) */ }
    if (m > 1.4142135623730951) { m *= 0.5; k++; }
    // m in [sqrt(1/2), sqrt(2)], d=m-1 is exact; t=(m-1)/(m+1) in double-double.
    const d = m - 1, den = twoSum(m, 1);
    const t0 = d / den[0];
    const prod = ddMul([t0, 0], den);
    const rem = ddAdd([d, 0], [-prod[0], -prod[1]]);
    const t = twoSum(t0, (rem[0] + rem[1]) / den[0]);
    const z = ddMul(t, t);
    let p = ODD_COEFF[25];
    for (let i = 23; i >= 1; i -= 2) p = ddAdd(ODD_COEFF[i], ddMul(z, p));
    const logm = ddScale(ddMul(t, p), 2);
    const log2m = ddMul(logm, INV_LN2);
    const q = ddScale([k, 0], y);
    const yl = ddScale(log2m, y);
    const zt = ddAdd(q, yl);
    if (!Number.isFinite(zt[0]) || Math.abs(zt[0]) > 1100) throw RangeError("power output exponent");
    let n = Math.round(zt[0]);
    const frac = (zt[0] - n) + zt[1];
    if (frac > 0.5) n += 1; else if (frac < -0.5) n -= 1;
    const zr = ddAdd(zt, [-n, 0]);
    const f = ddMul(zr, LN2);
    if (!(Math.abs(f[0]) < 0.36)) throw RangeError("power unstable reduction");
    // exp(f) with double-double Horner, |f| <= 0.36.
    let a = INV_FACT[18];
    for (let i = 17; i >= 0; i--) a = ddAdd(INV_FACT[i], ddMul(a, f));
    let ad = a[0] + a[1];
    if (!Number.isFinite(ad) || !(ad > 0)) throw RangeError("power internal result");
    let result;
    if (n === 1024) {
      const a2 = ad * 2;
      if (!(a2 >= 1) || a2 >= 2) throw RangeError("power overflow");
      result = a2 * TWO_1023;
      if (!Number.isFinite(result) || result < TWO_1023) throw RangeError("power overflow");
    } else if (n === 1023) {
      if (!(ad < 2)) throw RangeError("power overflow");
      result = ad * TWO_1023;
      if (!Number.isFinite(result)) throw RangeError("power overflow");
    } else if (n === -1022) {
      if (ad < 1) throw RangeError("power subnormal output");
      result = ad * MIN_NORMAL;
      if (!(result >= MIN_NORMAL) || !Number.isFinite(result)) throw RangeError("power output exponent");
    } else if (n >= -1021 && n <= 1022) {
      dv.setUint32(0, (n + 1023) << 20);
      dv.setUint32(4, 0);
      result = ad * dv.getFloat64(0);
      if (!(result >= MIN_NORMAL) || !Number.isFinite(result)) throw RangeError("power output exponent");
    } else throw RangeError("power output exponent");
    if (negativeBase && y % 2 !== 0) result = -result;
    return result;
  }
  return power;
})();
function rPower(x, y) {
  if (RULESET === "legacy") return Math.pow(x, y);
  return RULE_RAW_POWER(x, y);
}
// Candidate selection: draw one deterministic random key per candidate before choosing.
// Higher weight*key wins; the first candidate in order wins an exact tie. No rnd() in a comparator.
function rPickTop(list, weightOf) {
  let best, bestScore = -Infinity;
  for (let i = 0; i < list.length; i++) {
    const x = list[i], sc = weightOf(x) * rnd();
    if (sc > bestScore) { best = x; bestScore = sc; }
  }
  return best;
}
// Candidate shuffle: precompute random keys, then order by key descending with original-order ties.
function rShuffle(list) {
  const keyed = list.map((x, i) => ({ x, i, k: rnd() }));
  keyed.sort((a, b) => (b.k - a.k) || (a.i - b.i));
  return keyed.map(e => e.x);
}
const rIsPlain = o => !!o && typeof o === "object" && !Array.isArray(o);
const rSameKeys = (o, ks) => { const a = Object.keys(o).sort(), b = ks.slice().sort(); return a.length === b.length && a.every((k, i) => k === b[i]); };
const rRouteFail = (code, message) => ({ ok: false, code, message: message || code });
const rRouteParse = text => JSON.parse(text, /__proto__|\\u[0-9a-f]{4}/i.test(text) ? (k, v) => k === "__proto__" ? undefined : v : undefined);
const rValidSeed = x => typeof x === "number" && Number.isSafeInteger(x) && x > 0;
const rReserved = Object.freeze(["route", "ruleset", "version", "schema", "payload", "rules", "routeVersion"]);
function rValidateMeta(meta) {
  if (!rIsPlain(meta)) return rRouteFail("ROUTE_METADATA_INVALID", "route metadata must be an object");
  if (!rSameKeys(meta, ROUTE_SPEC.routeKeys)) return rRouteFail("ROUTE_METADATA_UNKNOWN", "route metadata has missing or unknown keys");
  if (meta.ruleset !== ROUTE_SPEC.ruleset) return rRouteFail("UNKNOWN_RULESET", "unknown ruleset: " + String(meta.ruleset));
  if (meta.version !== ROUTE_SPEC.version) return rRouteFail("UNKNOWN_VERSION", "unknown rules version: " + String(meta.version));
  if (!rValidSeed(meta.seed)) return rRouteFail("INVALID_SEED", "seed must be a positive safe integer");
  return { ok: true, metadata: Object.freeze({ ruleset: meta.ruleset, version: meta.version, seed: meta.seed }) };
}
function rValidateExpected(expected) {
  if (expected === undefined || expected === null) return { ok: true, expected: null };
  if (!rIsPlain(expected)) return rRouteFail("EXPECTED_INVALID", "expected route must be an object");
  if (!Object.keys(expected).every(k => ["ruleset", "version", "seed"].includes(k))) return rRouteFail("EXPECTED_UNKNOWN", "expected route has unknown keys");
  if ("ruleset" in expected && expected.ruleset !== "legacy" && expected.ruleset !== ROUTE_SPEC.ruleset) return rRouteFail("UNKNOWN_RULESET", "unknown expected ruleset");
  if ("version" in expected && (typeof expected.version !== "string" || !expected.version)) return rRouteFail("EXPECTED_INVALID", "expected version must be a nonempty string");
  if ("ruleset" in expected && expected.ruleset === "legacy" && ("version" in expected || "seed" in expected)) return rRouteFail("EXPECTED_INVALID", "legacy expectation cannot carry portable version or seed");
  if ("seed" in expected && !rValidSeed(expected.seed)) return rRouteFail("INVALID_SEED", "expected seed must be a positive safe integer");
  return { ok: true, expected: Object.freeze({ ...expected }) };
}
function rInspectPayload(text) {
  if (typeof text !== "string" || !text.length) return rRouteFail("PAYLOAD_INVALID", "payload must be a nonempty save string");
  let obj; try { obj = rRouteParse(text); } catch (e) { return rRouteFail("PAYLOAD_INVALID_JSON", "payload is not JSON"); }
  if (!rIsPlain(obj)) return rRouteFail("PAYLOAD_INVALID_OBJECT", "payload must be an object");
  if (obj.app !== ROUTE_SPEC.legacyApp) return rRouteFail("PAYLOAD_APP_MISMATCH", "payload is not a Republic save");
  if (!rSameKeys(obj, ["app", "v", "G", "R"])) {
    const keys = Object.keys(obj);
    if (keys.some(k => rReserved.includes(k))) return rRouteFail("PAYLOAD_METADATA_CONFLICT", "payload carries routing metadata");
    return rRouteFail("PAYLOAD_UNKNOWN_KEYS", "payload has missing or unknown top-level keys");
  }
  if (obj.v !== ROUTE_SPEC.saveVersion) return rRouteFail("PAYLOAD_VERSION_MISMATCH", "routed payload must be current save version " + ROUTE_SPEC.saveVersion);
  return { ok: true };
}
function rRouteOpen(text, options) {
  const exp = rValidateExpected(options && options.expected);
  if (!exp.ok) return exp;
  const expected = exp.expected;
  if (typeof text !== "string" || !text.length) return rRouteFail("INVALID_TEXT", "save text must be a nonempty string");
  let obj; try { obj = rRouteParse(text); } catch (e) { return rRouteFail("INVALID_JSON", "save text is not JSON"); }
  if (!rIsPlain(obj)) return rRouteFail("INVALID_OBJECT", "save text must be an object");
  if (obj.app === ROUTE_SPEC.legacyApp) {
    if (!rSameKeys(obj, ["app", "v", "G", "R"])) {
      const keys = Object.keys(obj);
      if (keys.some(k => rReserved.includes(k))) return rRouteFail("LEGACY_METADATA_INJECTED", "plain legacy save carries routing metadata");
      return rRouteFail("UNKNOWN_METADATA", "plain legacy save has missing or unknown top-level keys");
    }
    if (expected) {
      if (expected.ruleset === ROUTE_SPEC.ruleset) return rRouteFail("MISSING_ROUTE_METADATA", "candidate was required but save is unversioned legacy");
      if ("version" in expected) return rRouteFail("MISSING_ROUTE_METADATA", "version was required but save is unversioned legacy");
      if ("seed" in expected) return rRouteFail("MISSING_ROUTE_METADATA", "seed was required but save is unversioned legacy");
    }
    return { ok: true, route: "legacy", payload: text, metadata: null, envelope: false };
  }
  if (obj.app === ROUTE_SPEC.routedApp) {
    for (const k of ROUTE_SPEC.envelopeKeys) if (!(k in obj)) return rRouteFail("ENVELOPE_MISSING_FIELD", "envelope missing field: " + k);
    if (!rSameKeys(obj, ROUTE_SPEC.envelopeKeys)) return rRouteFail("ENVELOPE_UNKNOWN_FIELD", "envelope has unknown field");
    if (obj.schema !== ROUTE_SPEC.schema) return rRouteFail("UNKNOWN_SCHEMA", "unknown route schema: " + String(obj.schema));
    const rm = rValidateMeta(obj.route);
    if (!rm.ok) return rm;
    const role = rm.metadata, pc = rInspectPayload(obj.payload);
    if (!pc.ok) return pc;
    if (expected) {
      if (("ruleset" in expected && expected.ruleset === "legacy") || ("ruleset" in expected && expected.ruleset !== role.ruleset)) return rRouteFail("RULESET_MISMATCH", "caller expected legacy or a different ruleset");
      if ("version" in expected && expected.version !== role.version) return rRouteFail("VERSION_MISMATCH", "caller expected a different rules version");
      if ("seed" in expected && expected.seed !== role.seed) return rRouteFail("SEED_MISMATCH", "caller expected a different seed");
    }
    return { ok: true, route: "candidate", ruleset: role.ruleset, version: role.version, seed: role.seed, metadata: role, payload: obj.payload, envelope: true, schema: obj.schema };
  }
  return rRouteFail("UNKNOWN_APP", "unknown save application");
}
function rRouteSave(payloadText, routeMeta) {
  if (routeMeta === undefined || routeMeta === null) {
    if (typeof payloadText !== "string" || !payloadText.length) return rRouteFail("PAYLOAD_INVALID", "save payload must be a nonempty string");
    return { ok: true, route: "legacy", text: payloadText, payload: payloadText, metadata: null };
  }
  const rv = rValidateMeta(routeMeta);
  if (!rv.ok) return rv;
  const pc = rInspectPayload(payloadText);
  if (!pc.ok) return pc;
  const route = rv.metadata;
  const text = JSON.stringify({ app: ROUTE_SPEC.routedApp, schema: ROUTE_SPEC.schema, route: { ruleset: route.ruleset, version: route.version, seed: route.seed }, payload: payloadText });
  return { ok: true, route: "candidate", text, payload: payloadText, metadata: route, schema: ROUTE_SPEC.schema };
}
function rEnable(meta) {
  const v = rValidateMeta(meta);
  if (!v.ok) throw Error(v.code + ": " + v.message);
  RULESET = "candidate"; RULE_SEED = v.metadata.seed;
  return { ruleset: RULESET, version: ROUTE_SPEC.version, seed: RULE_SEED };
}
function rCurrent() {
  return { ruleset: RULESET, version: RULESET === "legacy" ? "legacy" : ROUTE_SPEC.version, seed: RULESET === "legacy" ? null : RULE_SEED };
}
var RepublicRouting = Object.freeze({
  SPEC: ROUTE_SPEC, enable: rEnable, current: rCurrent, open: rRouteOpen, save: rRouteSave,
  createRouter(backends) {
    if (!rIsPlain(backends) || typeof backends.loadLegacy !== "function" || typeof backends.loadCandidate !== "function") throw new TypeError("routing backends must provide loadLegacy and loadCandidate functions");
    const calls = { legacy: 0, candidate: 0 };
    return Object.freeze({
      calls,
      open(text, options) {
        const d = rRouteOpen(text, options);
        if (!d.ok) return d;
        if (d.route === "legacy") { calls.legacy++; return { ...d, loaded: backends.loadLegacy(d.payload) }; }
        calls.candidate++; return { ...d, loaded: backends.loadCandidate(d.payload, d.metadata) };
      },
      save: rRouteSave
    });
  }
});

// CH60 isolated candidate persistence helpers (QA candidate build only).
// Legacy mode returns every text byte-for-byte unchanged and keeps production loadText behavior.
// Candidate mode requires the explicit route envelope on storage, export and import; mixed or
// unversioned candidate states fail closed before the active career is touched.
var CH60_OPTIN = { attempted: false, ok: false, error: null, route: null };
function ch60RouteMeta() {
  if (RULESET !== "candidate") return null;
  return { ruleset: ROUTE_SPEC.ruleset, version: ROUTE_SPEC.version, seed: RULE_SEED };
}
function ch60PersistText(payloadText) {
  if (RULESET === "legacy") return payloadText;
  const d = RepublicRouting.save(payloadText, ch60RouteMeta());
  if (!d.ok) throw Error("Route save rejected: " + d.code + ": " + d.message);
  return d.text;
}
function ch60ExportText(payloadText) { return ch60PersistText(payloadText); }
function ch60OptInFromUrl(search) {
  CH60_OPTIN = { attempted: false, ok: false, error: null, route: null };
  let params;
  try { params = new URLSearchParams(search == null ? (typeof location !== "undefined" ? location.search : "") : search); }
  catch (e) { CH60_OPTIN.error = "URL_QUERY_INVALID"; return CH60_OPTIN; }
  const hasRules = params.has("rules") || params.has("seed");
  if (!hasRules) return CH60_OPTIN;
  CH60_OPTIN.attempted = true;
  const rules = params.get("rules"), seedText = params.get("seed");
  if (!rules || !seedText || !/^[1-9][0-9]*$/.test(seedText)) { CH60_OPTIN.error = "ROUTE_OPTIN_INVALID"; return CH60_OPTIN; }
  const seed = Number(seedText);
  if (!Number.isSafeInteger(seed)) { CH60_OPTIN.error = "ROUTE_OPTIN_INVALID"; return CH60_OPTIN; }
  if (rules !== ROUTE_SPEC.version) { CH60_OPTIN.error = "UNKNOWN_VERSION"; return CH60_OPTIN; }
  try {
    const cur = RepublicRouting.enable({ ruleset: ROUTE_SPEC.ruleset, version: rules, seed });
    CH60_OPTIN.ok = true; CH60_OPTIN.route = cur;
  } catch (e) { CH60_OPTIN.error = String(e && e.message || e); }
  return CH60_OPTIN;
}
// Display metadata only: unwrap a candidate envelope that matches the active route. Never loads state.
function ch60MetaPayload(rawText) {
  if (RULESET !== "candidate" || typeof rawText !== "string") return rawText;
  try {
    const obj = JSON.parse(rawText);
    if (!obj || obj.app !== ROUTE_SPEC.routedApp || obj.schema !== ROUTE_SPEC.schema) return rawText;
    const keys = Object.keys(obj).sort(), want = ROUTE_SPEC.envelopeKeys.slice().sort();
    if (keys.length !== want.length || keys.some((k, i) => k !== want[i])) return rawText;
    const r = obj.route;
    if (!r || typeof r !== "object" || Array.isArray(r)) return rawText;
    const rk = Object.keys(r).sort(), rw = ROUTE_SPEC.routeKeys.slice().sort();
    if (rk.length !== rw.length || rk.some((k, i) => k !== rw[i])) return rawText;
    if (r.ruleset !== ROUTE_SPEC.ruleset || r.version !== ROUTE_SPEC.version || r.seed !== RULE_SEED) return rawText;
    return typeof obj.payload === "string" ? obj.payload : rawText;
  } catch (e) { return rawText; }
}
function ch60RouteLoad(rawText) {
  if (RULESET !== "candidate") {
    // Legacy default: preserve production loadText behavior for plain saves (including older versions).
    if (typeof rawText === "string" && /^\s*\{\s*"app"\s*:\s*"republic-route"/.test(rawText)) {
      msg = "This save uses a different rules version. This career is in legacy mode; your current game is untouched.";
      return false;
    }
    return loadText(rawText);
  }
  const expected = ch60RouteMeta();
  const d = RepublicRouting.open(rawText, { expected });
  if (!d.ok) {
    const why = {
      MISSING_ROUTE_METADATA: "This save has no rules version. Candidate mode will not load an unversioned legacy save.",
      UNKNOWN_VERSION: "This save uses another rules version. This candidate will not load it.",
      VERSION_MISMATCH: "This save uses another rules version. This candidate will not load it.",
      SEED_MISMATCH: "This save belongs to a different seed. This candidate will not load it as a mixed state.",
      RULESET_MISMATCH: "This save uses another ruleset."
    }[d.code] || ("This save was rejected by the route check (" + d.code + ").");
    msg = why + " Your current game is untouched.";
    return false;
  }
  if (d.route !== "candidate") { msg = "This save has no rules version; your current game is untouched."; return false; }
  return loadText(d.payload);
}
function ch60RouteActive() { return RULESET === "candidate"; }
function ch60RouteState() { return { current: RepublicRouting.current(), optIn: CH60_OPTIN }; }


// CH60 portable transcendental math: vendored CH32 (224-bit fixed point), no global Math mutation.
var CH60_PORTABLE_MATH = (function () {
  const module = { exports: {} };
"use strict";
// Experiment only. No host transcendental operations or runtime lookup tables.
// 224 fractional bits. Constants are nearest integers to pi/2, ln 2, ln 10 times 2^224.
(function(root){
 const S=1n<<224n,scale=Number(S);
 const HALF_PI=42348585195346540338387124098107435583764847522647170112325361827148n;
 const LN2=18687211020381960287278961438292188228571477255688502128730264377180n;
 const LN10=62077571303695567935298536767992793449646380134047817447223175182856n;
 const fixed=x=>BigInt(x*scale), out=x=>Number(x)/scale;
 const mul=(x,y)=>(x*y)>>224n;
 const nearest=(x,u)=>(x+(x<0n?-u/2n:u/2n))/u;
 const view=new DataView(new ArrayBuffer(8));
 // Positive finite input expressed as m*2^k, 1 <= m < 2.
 function split(x){
  let k=0;
  if(x<2**-1022){x*=2**54;k=-54}
  view.setFloat64(0,x);
  const h=view.getUint32(0);
  k+=(h>>>20)-1023;
  view.setUint32(0,(h&1048575)|0x3ff00000);
  return [fixed(view.getFloat64(0)),k];
 }
 function two(k){return k>=0?Number(1n<<BigInt(k)):1/Number(1n<<BigInt(-k))}
 function trig(x,cosine){
  if(Math.abs(x)>2**60)throw RangeError("trig range");
  if(Math.abs(x)<2**-28)return cosine?1:x;
  const a=fixed(x),n=nearest(a,HALF_PI),r=a-n*HALF_PI;
  const quadrant=Number((n+(cosine?1n:0n))&3n);
  const square=-mul(r,r);
  let term=quadrant&1?S:r,sum=term;
  for(let i=quadrant&1?2n:3n;i<=49n;i+=2n){
   term=mul(term,square)/(i*(i-1n));
   if(!term)break;
   sum+=term;
  }
  return out(quadrant>=2?-sum:sum);
 }
 function expParts(x){
  const n=nearest(x,LN2),r=x-n*LN2;
  let term=S,sum=S;
  for(let i=1n;i<=44n;i++){
   term=mul(term,r)/i;
   if(!term)break;
   sum+=term;
  }
  return [sum,Number(n)];
 }
 function exp(x){
  if(x===-Infinity||x< -746)return 0;
  if(x>710)return Infinity;
  if(Math.abs(x)<2**-55)return 1;
  const [m,k]=expParts(fixed(x));
  // Split extreme scale factors so no intermediate power underflows or overflows.
  if(k< -1022)return (out(m)*two(k+1022))*two(-1022);
  if(k>1023)return (out(m)*2)*two(1023);
  return out(m)*two(k);
 }
 function log(x,base10){
  if(x===0)return -Infinity;
  if(x<0)throw RangeError("negative log");
  if(x===Infinity)return x;
  const [m,k]=split(x);
  const z=(m-S)*S/(m+S),z2=mul(z,z);
  let sum=z,t=z;
  for(let i=3n;i<=151n;i+=2n){
   t=mul(t,z2);
   if(!t)break;
   sum+=t/i;
  }
  const natural=BigInt(k)*LN2+2n*sum;
  return out(base10?natural*S/LN10:natural);
 }
 function tanh(x){
  const a=Math.abs(x);
  if(a<2**-28)return x;
  if(a>=20)return x<0?-1:1;
  const [m,k]=expParts(fixed(2*a)),e=m<<BigInt(k);
  const t=out((e-S)*S/(e+S));
  return x<0?-t:t;
 }
 function sqrt(x){
  if(x===0||x===Infinity)return x;
  if(x<0)throw RangeError("negative sqrt");
  const [m,k]=split(x),odd=k&1;
  const a=m<<(224n+BigInt(odd));
  let r=2n*S;
  for(;;){
   const next=(r+a/r)>>1n;
   if(next>=r)return out(r)*two((k-odd)/2);
   r=next;
  }
 }
 const functions={exp,log:x=>log(x,false),log10:x=>log(x,true),sin:x=>trig(x,false),cos:x=>trig(x,true),sqrt,tanh};
 for(const [key,f] of Object.entries(functions)){
  functions[key]=x=>{
   if(typeof x!=="number"||Number.isNaN(x))throw TypeError("numeric input required: "+key);
   return f(x);
  };
 }
 Object.freeze(functions);
 if(typeof module==="object"&&module.exports)module.exports=functions;
 else throw Error('portable math must run inside its module wrapper');
})({});
  return module.exports;
})();
var CH60_CACHE_MODULE = (function () {
  const module = { exports: {} };
"use strict";
// Self-contained for the isolated browser realm. Never share entries across loads.
module.exports=function install(math,limit){
 if(!Number.isInteger(limit)||limit<0||limit>4096)throw RangeError("cache capacity");
 const stats={};
 for(const key of ["exp","log","log10","sin","cos","sqrt","tanh"]){
  const f=math[key],table=new Map();
  const s=stats[key]={calls:0,hits:0,evicted:0,peak:0};
  math[key]=x=>{
   s.calls++;
   // Map treats -0 and +0 as equal. Neither can enter the cache.
   if(!limit||x===0)return f(x);
   if(table.has(x)){s.hits++;return table.get(x)}
   const y=f(x);
   if(table.size===limit){s.evicted+=table.size;table.clear()}
   table.set(x,y);
   if(table.size>s.peak)s.peak=table.size;
   return y;
  };
 }
 return stats;
};

  return module.exports;
})();
var CH60_MATH = Object.assign({}, CH60_PORTABLE_MATH);
var CH60_CACHE_STATS = null;
if (true) CH60_CACHE_STATS = CH60_CACHE_MODULE(CH60_MATH, 4096);
function ch60Math(name, x) {
  if (RULESET === "legacy") return Math[name](x);
  return CH60_MATH[name](x);
}
function ch60Exp(x) { return ch60Math("exp", x); }
function ch60Log(x) { return ch60Math("log", x); }
function ch60Log10(x) { return ch60Math("log10", x); }
function ch60Sin(x) { return ch60Math("sin", x); }
function ch60Cos(x) { return ch60Math("cos", x); }
function ch60Tanh(x) { return ch60Math("tanh", x); }
function ch60Sqrt(x) { return ch60Math("sqrt", x); }
function ch60CacheStats() {
  if (!CH60_CACHE_STATS) return null;
  const o = {};
  for (const k of Object.keys(CH60_CACHE_STATS)) { const s = CH60_CACHE_STATS[k]; o[k] = { calls: s.calls, hits: s.hits, evicted: s.evicted, peak: s.peak }; }
  return o;
}


// CH60 full-P selection: vendored CH23 keyed SHA-256 choice (portable), no global pollution.
var CH60_CH23 = (function () {
  const module = { exports: {} };
"use strict";
// CH23 isolated experimental rules module. No production imports, no Node builtins.
// Works as CommonJS and as a browser global (RepublicPortableRules). Synchronous SHA-256.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else root.RepublicPortableRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const RULES = Object.freeze(["native", "schedule", "weighted", "portable"]);
  const MIN_NORMAL = 2 ** -1022;
  const TWO_1023 = 2 ** 1023;
  const KEY_DOMAIN = "republic-portable-lottery/2";

  // ---- Pure arithmetic: double-double helpers, no transcendental Math calls. ----
  const dv = new DataView(new ArrayBuffer(8));
  const SPLIT = 134217729; // 2^27 + 1
  function twoSum(a, b) {
    const s = a + b, bb = s - a;
    return [s, (a - (s - bb)) + (b - bb)];
  }
  function split(a) {
    const c = SPLIT * a, hi = c - (c - a);
    return [hi, a - hi];
  }
  function twoProd(a, b) {
    const p = a * b;
    if (!Number.isFinite(p)) throw RangeError("power intermediate overflow");
    const [ah, al] = split(a), [bh, bl] = split(b);
    const e = ((ah * bh - p) + ah * bl + al * bh) + al * bl;
    return [p, e];
  }
  function ddAdd(a, b) {
    const s = twoSum(a[0], b[0]), t = twoSum(a[1], b[1]);
    const u = twoSum(s[0], t[0]);
    const v = s[1] + t[1] + u[1];
    return twoSum(u[0], v);
  }
  function ddMul(a, b) {
    const p = twoProd(a[0], b[0]);
    const e = p[1] + a[0] * b[1] + a[1] * b[0];
    return twoSum(p[0], e);
  }
  function ddScale(a, b) {
    const p = twoProd(a[0], b);
    return twoSum(p[0], p[1] + a[1] * b);
  }
  function ddDivInt(a, n) {
    const q0 = a[0] / n, p = twoProd(q0, n);
    const rem = ddAdd(a, [-p[0], -p[1]]);
    const q1 = (rem[0] + rem[1]) / n;
    return twoSum(q0, q1);
  }
  // High-precision constants from Python Decimal precision 160.
  const LN2 = [0.6931471805599453, 2.3190468138462996e-17];
  const INV_LN2 = [1.4426950408889634, 2.0355273740931033e-17];
  const ODD_COEFF = {};
  for (let i = 1; i <= 25; i += 2) ODD_COEFF[i] = ddDivInt([1, 0], i);
  const INV_FACT = [[1, 0]];
  for (let i = 1; i <= 18; i++) INV_FACT.push(ddDivInt(INV_FACT[i - 1], i));

  function power(x, y) {
    if (typeof x !== "number" || typeof y !== "number") throw TypeError("power requires two numbers");
    if (Number.isNaN(x) || Number.isNaN(y)) throw RangeError("power NaN input");
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw RangeError("power non-finite input");
    if (y === 0) return 1;
    const negativeZero = x === 0 && 1 / x === -Infinity;
    if (x === 1) return 1;
    if (x === -1 && Number.isInteger(y)) return y % 2 !== 0 ? -1 : 1;
    if (x === 0 || negativeZero) {
      if (y < 0) throw RangeError("power zero with negative exponent");
      if (negativeZero && Number.isSafeInteger(y) && y % 2 !== 0) return -0;
      return 0;
    }
    const negativeBase = x < 0;
    if (negativeBase && !Number.isInteger(y)) throw RangeError("power negative base with non-integer exponent");
    let ax = negativeBase ? -x : x;
    if (!(ax >= MIN_NORMAL)) throw RangeError("power non-normal base");
    if (y === 1) return negativeBase ? x : x;
    if (Math.abs(y) > 1e19) throw RangeError("power output exponent");
    dv.setFloat64(0, ax);
    const hi = dv.getUint32(0);
    let k = (hi >>> 20) - 1023;
    dv.setUint32(0, (hi & 1048575) | 0x3ff00000);
    let m = dv.getFloat64(0);
    if (m > Math.SQRT2 || m < Math.SQRT2 / 2) { /* unreachable for normal extracted mantissa [1,2) */ }
    if (m > 1.4142135623730951) { m *= 0.5; k++; }
    // m in [sqrt(1/2), sqrt(2)], d=m-1 is exact; t=(m-1)/(m+1) in double-double.
    const d = m - 1, den = twoSum(m, 1);
    const t0 = d / den[0];
    const prod = ddMul([t0, 0], den);
    const rem = ddAdd([d, 0], [-prod[0], -prod[1]]);
    const t = twoSum(t0, (rem[0] + rem[1]) / den[0]);
    const z = ddMul(t, t);
    let p = ODD_COEFF[25];
    for (let i = 23; i >= 1; i -= 2) p = ddAdd(ODD_COEFF[i], ddMul(z, p));
    const logm = ddScale(ddMul(t, p), 2);
    const log2m = ddMul(logm, INV_LN2);
    const q = ddScale([k, 0], y);
    const yl = ddScale(log2m, y);
    const zt = ddAdd(q, yl);
    if (!Number.isFinite(zt[0]) || Math.abs(zt[0]) > 1100) throw RangeError("power output exponent");
    let n = Math.round(zt[0]);
    const frac = (zt[0] - n) + zt[1];
    if (frac > 0.5) n += 1; else if (frac < -0.5) n -= 1;
    const zr = ddAdd(zt, [-n, 0]);
    const f = ddMul(zr, LN2);
    if (!(Math.abs(f[0]) < 0.36)) throw RangeError("power unstable reduction");
    // exp(f) with double-double Horner, |f| <= 0.36.
    let a = INV_FACT[18];
    for (let i = 17; i >= 0; i--) a = ddAdd(INV_FACT[i], ddMul(a, f));
    let ad = a[0] + a[1];
    if (!Number.isFinite(ad) || !(ad > 0)) throw RangeError("power internal result");
    let result;
    if (n === 1024) {
      const a2 = ad * 2;
      if (!(a2 >= 1) || a2 >= 2) throw RangeError("power overflow");
      result = a2 * TWO_1023;
      if (!Number.isFinite(result) || result < TWO_1023) throw RangeError("power overflow");
    } else if (n === 1023) {
      if (!(ad < 2)) throw RangeError("power overflow");
      result = ad * TWO_1023;
      if (!Number.isFinite(result)) throw RangeError("power overflow");
    } else if (n === -1022) {
      if (ad < 1) throw RangeError("power subnormal output");
      result = ad * MIN_NORMAL;
      if (!(result >= MIN_NORMAL) || !Number.isFinite(result)) throw RangeError("power output exponent");
    } else if (n >= -1021 && n <= 1022) {
      dv.setUint32(0, (n + 1023) << 20);
      dv.setUint32(4, 0);
      result = ad * dv.getFloat64(0);
      if (!(result >= MIN_NORMAL) || !Number.isFinite(result)) throw RangeError("power output exponent");
    } else throw RangeError("power output exponent");
    if (negativeBase && y % 2 !== 0) result = -result;
    return result;
  }

  // ---- Synchronous SHA-256 and UTF-8. No Node crypto, no TextEncoder dependency. ----
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);
  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const d = str.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) {
          c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
          i++;
        }
      }
      if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }
  function hash(str) {
    if (typeof str !== "string") throw TypeError("hash requires a string");
    const bytes = utf8Bytes(str);
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const l = bytes.length, total = ((l + 9 + 63) >> 6) << 6, buf = new Uint8Array(total);
    buf.set(bytes); buf[l] = 0x80;
    const bitLen = l * 8, hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    const view = new DataView(buf.buffer);
    view.setUint32(total - 8, hi); view.setUint32(total - 4, lo);
    const w = new Uint32Array(64), rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return Array.from(H, x => x.toString(16).padStart(8, "0")).join("");
  }

  // ---- Typed key encoding and event identity. ----
  function keyPart(v) {
    if (typeof v === "string") return "s" + v.length + ":" + v;
    if (typeof v === "number" && Number.isSafeInteger(v)) return "n" + (Object.is(v, -0) ? "0" : String(v));
    throw TypeError("invalid key part");
  }
  function encodeKey(parts) {
    if (!Array.isArray(parts)) throw TypeError("key must be an array");
    let out = KEY_DOMAIN;
    for (const v of parts) out += "|" + keyPart(v);
    return out;
  }
  function assertNonEmptyString(v, name) {
    if (typeof v !== "string" || v.length === 0) throw TypeError(name + " must be a non-empty string");
  }
  function assertQuarter(q) {
    if (!Number.isSafeInteger(q) || q < 0) throw RangeError("quarter must be a non-negative safe integer");
  }
  function assertSeed(seed) {
    if (!Number.isSafeInteger(seed) || seed <= 0) throw RangeError("seed must be a positive safe integer");
  }
  function assertId(v, name) {
    if (typeof v === "string" && v.length > 0) return;
    if (Number.isSafeInteger(v)) return;
    throw TypeError(name + " must be a non-empty string or safe integer");
  }
  function validateKey(key) {
    if (!Array.isArray(key) || key.length === 0) throw TypeError("key must be a non-empty array");
    for (const p of key) keyPart(p);
  }
  function ticket(key, total) {
    validateKey(key);
    if (!Number.isSafeInteger(total) || total < 1 || total > 2 ** 32) throw RangeError("ticket sum");
    const limit = Math.floor(2 ** 32 / total) * total;
    for (let counter = 0; counter < 64; counter++) {
      const word = parseInt(hash(encodeKey([...key, counter])).slice(0, 8), 16);
      if (word < limit) return word % total;
    }
    throw Error("counter exhausted");
  }
  function select(xs, count, key, weight) {
    validateKey(key);
    if (!Number.isSafeInteger(count) || count < 0) throw RangeError("count must be a non-negative safe integer");
    if (typeof weight !== "function") throw TypeError("weight must be a function");
    if (xs == null || typeof xs[Symbol.iterator] !== "function") throw TypeError("roster must be iterable");
    const ids = new Set(), positive = [];
    for (const x of xs) {
      if (!x || typeof x !== "object") throw TypeError("roster item must be an object");
      assertNonEmptyString(x.id, "roster ID");
      if (ids.has(x.id)) throw RangeError("duplicate roster ID");
      ids.add(x.id);
      const w = weight(x);
      if (!Number.isSafeInteger(w) || w < 0) throw RangeError("invalid weight");
      if (w > 0) positive.push({ x, w });
    }
    if (!count || !positive.length) return [];
    positive.sort((a, b) => a.x.id < b.x.id ? -1 : a.x.id > b.x.id ? 1 : 0);
    const picks = [];
    for (let i = 0; i < count && positive.length; i++) {
      const total = positive.reduce((n, v) => n + v.w, 0);
      if (!Number.isSafeInteger(total) || total > 2 ** 32) throw RangeError("ticket sum");
      let target = ticket([...key, i], total);
      const j = positive.findIndex(v => (target -= v.w) < 0);
      picks.push(positive.splice(j, 1)[0].x);
    }
    return picks;
  }
  function schedule(xs, cmp) {
    if (typeof cmp !== "function") throw TypeError("schedule requires a comparator");
    const a = Array.from(xs);
    if (a.length < 2) return a;
    if (a.length >= 64) throw RangeError("schedule supports fewer than 64 items");
    const desc = cmp(a[1], a[0]) < 0;
    let n = 2;
    while (n < a.length && (cmp(a[n], a[n - 1]) < 0) === desc) n++;
    if (desc) a.splice(0, n, ...a.slice(0, n).reverse());
    for (let i = n; i < a.length; i++) {
      const x = a[i];
      let l = 0, r = i;
      while (l < r) {
        const mid = (l + r) >> 1;
        if (cmp(x, a[mid]) < 0) r = mid; else l = mid + 1;
      }
      a.splice(i, 1); a.splice(l, 0, x);
    }
    return a;
  }
  function choice(rule, seed) {
    if (rule !== "portable" && rule !== "weighted") throw RangeError("corrected choice supports portable or weighted");
    assertSeed(seed);
    return Object.freeze({
      press(xs, q, eventId) {
        assertQuarter(q);
        assertNonEmptyString(eventId, "press event ID");
        const key = [2, seed, "press", q, eventId];
        return select(xs, 1, key, j => {
          if (!j || typeof j !== "object" || typeof j.skep !== "number" || !Number.isFinite(j.skep) || j.skep < 0) throw RangeError("invalid skepticism");
          const w = Math.round(j.skep * 100);
          return w;
        })[0];
      },
      shift(xs, q, level, itemId, agencyId, eventId) {
        assertQuarter(q);
        assertNonEmptyString(level, "staffing level");
        assertId(itemId, "item ID");
        assertId(agencyId, "agency ID");
        assertNonEmptyString(eventId, "shift event ID");
        const key = [2, seed, "staff", q, level, itemId, agencyId, eventId];
        return select(xs, 2, key, () => 1);
      }
    });
  }

  return Object.freeze({
    version: "ch23-rules/2", keyDomain: KEY_DOMAIN, rules: RULES, power, hash, ticket, select, schedule, choice, encodeKey
  });
});

  return module.exports;
})();
var CH60_CHOICE = null, CH60_CHOICE_SEED = null;
function ch60Choice() {
  const seed = RULESET === "candidate" ? RULE_SEED : 1;
  if (CH60_CHOICE_SEED !== seed) { CH60_CHOICE = CH60_CH23.choice("portable", seed); CH60_CHOICE_SEED = seed; }
  return CH60_CHOICE;
}
function ch60Press(xs, q, eventId) { return ch60Choice().press(xs, q, eventId); }
function ch60Shift(xs, q, level, itemId, agencyId, eventId) { return ch60Choice().shift(xs, q, level, itemId, agencyId, eventId); }
function ch60SelectionStats() { return { version: CH60_CH23.version, keyDomain: CH60_CH23.keyDomain, seed: RULESET === "candidate" ? RULE_SEED : null, rule: RULESET === "candidate" ? "portable" : "legacy-native" }; }

