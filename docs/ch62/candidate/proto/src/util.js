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
  ruleset: "portable", version: "ch62-proto-1", saveVersion: 11,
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
    const ca = SPLIT * a, ah = ca - (ca - a), al = a - ah; const cb = SPLIT * b, bh = cb - (cb - b), bl = b - bh;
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


// CH62 portable transcendental math: vendored CH32 (224-bit fixed point), no global Math mutation.
var CH62_PORTABLE_MATH = (function () {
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
var CH62_CACHE_MODULE = (function () {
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
var CH62_MATH = Object.assign({}, CH62_PORTABLE_MATH);
var CH62_CACHE_STATS = null;
if (false) CH62_CACHE_STATS = CH62_CACHE_MODULE(CH62_MATH, 4096);
function ch60Math(name, x) {
  if (RULESET === "legacy") return Math[name](x);
  return CH62_MATH[name](x);
}
function ch60Exp(x) { if (RULESET === "legacy") return Math.exp(x); return CH62_MATH.exp(x); }
function ch60Log(x) { if (RULESET === "legacy") return Math.log(x); return CH62_MATH.log(x); }
function ch60Log10(x) { if (RULESET === "legacy") return Math.log10(x); return CH62_MATH.log10(x); }
function ch60Sin(x) { if (RULESET === "legacy") return Math.sin(x); return CH62_MATH.sin(x); }
function ch60Cos(x) { if (RULESET === "legacy") return Math.cos(x); return CH62_MATH.cos(x); }
function ch60Tanh(x) { if (RULESET === "legacy") return Math.tanh(x); return CH62_MATH.tanh(x); }
function ch60Sqrt(x) { if (RULESET === "legacy") return Math.sqrt(x); return CH62_MATH.sqrt(x); }
function ch60CacheStats() {
  if (!CH62_CACHE_STATS) return null;
  const o = {};
  for (const k of Object.keys(CH62_CACHE_STATS)) { const s = CH62_CACHE_STATS[k]; o[k] = { calls: s.calls, hits: s.hits, skipped: s.skipped, evicted: s.evicted || 0, peak: s.peak, cap: s.cap }; }
  return o;
}


// CH62-R1 prototype: guarded double-double sine fast path (pure IEEE double arithmetic).
// Exact CT reference remains CH32 224-bit trig; uncertain or out-of-range inputs fall back to CH32.
// No native Math.sin/Math.pow or approximation tolerance is used.
var CH62_PROTO_SIN = (function () {
  const SPLIT = 134217729; // 2^27 + 1
  const HI = 1.5707963267948966; // nearest double to pi/2
  const LO = 6.123233995736766e-17; // pi/2 - HI, next double-double term
  const GUARD = 2 ** -64; // |x|<=2^32 reduction/series error bound < 2^-73, leaving >9 bits margin
  const RANGE = 2 ** 32;
  const dv = new DataView(new ArrayBuffer(8));
  const stats = { calls: 0, fast: 0, zero: 0, outOfRange: 0, small: 0, guardFallback: 0 };
  function twoSum(a, b) { const s = a + b, bb = s - a; return [s, (a - (s - bb)) + (b - bb)]; }
  function split(a) { const c = SPLIT * a, hi = c - (c - a); return [hi, a - hi]; }
  function twoProd(a, b) { const p = a * b; const sa = split(a), sb = split(b); return [p, ((sa[0] * sb[0] - p) + sa[0] * sb[1] + sa[1] * sb[0]) + sa[1] * sb[1]]; }
  function ddAdd(a, b) { const s = twoSum(a[0], b[0]), t = twoSum(a[1], b[1]); const u = twoSum(s[0], t[0]); const v = s[1] + t[1] + u[1]; return twoSum(u[0], v); }
  function ddMul(a, b) { const p = twoProd(a[0], b[0]); const e = p[1] + a[0] * b[1] + a[1] * b[0]; return twoSum(p[0], e); }
  function ddDivInt(a, n) { const q0 = a[0] / n, p = twoProd(q0, n); const rem = ddAdd(a, [-p[0], -p[1]]); const q1 = (rem[0] + rem[1]) / n; return twoSum(q0, q1); }
  function ulp(x) { dv.setFloat64(0, Math.abs(x)); const e = (dv.getUint32(0) >>> 20); if (e === 0) return 0; return 2 ** (e - 1023 - 52); }
  function fast(x) {
    stats.calls++;
    if (x === 0) { stats.zero++; return null; }
    const ax = Math.abs(x);
    if (ax > RANGE) { stats.outOfRange++; return null; }
    if (ax < 2 ** -20) { stats.small++; return null; }
    const n = Math.round(x / HI);
    const ph = twoProd(n, HI), pl = twoProd(n, LO);
    let r = ddAdd([x, 0], [-ph[0], -ph[1]]);
    r = ddAdd(r, [-pl[0], -pl[1]]);
    const r2 = ddMul(r, r);
    const quadrant = ((n % 4) + 4) % 4;
    let sum, term, k0;
    if (quadrant & 1) { sum = [1, 0]; term = [1, 0]; k0 = 1; }
    else { sum = r; term = r; k0 = 1; }
    let sign = -1;
    for (let k = k0; k <= 15; k++) {
      if (quadrant & 1) {
        term = ddDivInt(ddMul(term, r2), (2 * k - 1) * (2 * k));
      } else {
        term = ddDivInt(ddMul(term, r2), (2 * k) * (2 * k + 1));
      }
      const t = sign < 0 ? [-term[0], -term[1]] : term;
      sum = ddAdd(sum, t);
      sign = -sign;
    }
    if (quadrant >= 2) sum = [-sum[0], -sum[1]];
    if (sum[0] === 0) { stats.guardFallback++; return null; }
    const half = 0.5 * ulp(sum[0]);
    const dist = half - Math.abs(sum[1]);
    if (!(dist > GUARD)) { stats.guardFallback++; return null; }
    stats.fast++;
    return sum[0] + sum[1];
  }
  fast.stats = stats;
  return fast;
})();
var CH62_PROTO_SIN_ORIG = CH62_MATH.sin;
CH62_MATH.sin = function (x) {
  const y = CH62_PROTO_SIN(x);
  return y === null ? CH62_PROTO_SIN_ORIG(x) : y;
};

// CH62 optimized arm: bounded exact-value memoization for CH32 math and CH23 power.
// Every cached value is the unmodified CH32/CH23 result for the exact same input; no approximation.
// Caches have fixed entry bounds; ±0 and NaN are never cached (positive zero is cached separately).
var CH62_INSTALL_OPT_CACHE = (function () {
  const caps = { exp: 65536, log: 65536, log10: 16384, sin: 131072, cos: 65536, sqrt: 16384, tanh: 16384 };
  const stats = {};
  for (const key of Object.keys(caps)) {
    const f = CH62_MATH[key], cap = caps[key], map = new Map();
    const s = stats[key] = { calls: 0, hits: 0, evicted: 0, peak: 0, cap };
    CH62_MATH[key] = function (x) {
      s.calls++;
      if (x === 0 || x !== x) return f(x);
      const y = map.get(x);
      if (y !== undefined) { s.hits++; return y; }
      const r = f(x);
      if (map.size >= cap) { map.delete(map.keys().next().value); s.evicted++; }
      map.set(x, r);
      if (map.size > s.peak) s.peak = map.size;
      return r;
    };
  }
  return stats;
})();
CH62_CACHE_STATS = CH62_INSTALL_OPT_CACHE;
// CH23 power memoization: exact (x,y) -> previously computed CH23 double-double result.
var CH62_POWER_CACHE = (function () {
  const cap = 131072, outer = new Map(), raw = RULE_RAW_POWER;
  const s = { calls: 0, hits: 0, evicted: 0, peak: 0, cap };
  let size = 0;
  rPower = function (x, y) {
    if (RULESET === "legacy") return Math.pow(x, y);
    s.calls++;
    if (x !== x || y !== y || (x === 0 && 1 / x === -Infinity)) return raw(x, y);
    const key = x === 0 ? 0n : x;
    let inner = outer.get(y);
    if (inner) {
      const r = inner.get(key);
      if (r !== undefined) { s.hits++; return r; }
    } else { inner = new Map(); outer.set(y, inner); }
    const r = raw(x, y);
    if (size >= cap) {
      const firstY = outer.keys().next().value, first = outer.get(firstY);
      first.delete(first.keys().next().value);
      if (first.size === 0) outer.delete(firstY);
      size--; s.evicted++;
    }
    inner.set(key, r); size++;
    if (size > s.peak) s.peak = size;
    return r;
  };
  CH62_CACHE_STATS.power = s;
  return s;
})();

