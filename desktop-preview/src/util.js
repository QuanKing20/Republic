"use strict";
// Shared parser/application wage policy limits.
const MW_POLICY_RANGE=Object.freeze([7.25,30]);
const STATE_TAX_POLICY_RANGE=Object.freeze({inc:Object.freeze([0,20]),sal:Object.freeze([0,12]),corp:Object.freeze([0,15]),prop:Object.freeze([0,4])});
/* English number agreement for generated sentences: nn(1,"seat") is "1 seat", nn(2,"seat") is "2 seats" */
const nn=(n,w,pw)=>`${n} ${Math.abs(n)==1?w:(pw||w+"s")}`;
/* "a" or "an" by sound: vowels, and the numbers spoken with a vowel (8, 11, 18, 80-89, 800-899) */
const aAn=w=>{w=String(w);const n=/^\d+/.exec(w);if(n){const v=+n[0];return v==8||v==11||v==18||(v>=80&&v<90)||(v>=800&&v<900)?"an":"a"}return/^[aeiou]/i.test(w)?"an":"a"};
/* party member nouns: [singular with article, plural] */
const PTYN={D:["a Democrat","Democrats"],R:["a Republican","Republicans"],I:["an independent","independents"]};
/* sign prefix with a true minus: `${msign(n)}${Math.abs(n)}` */
const msign=n=>n>0?"+":n<0?"−":"";
/* signed fixed-point number with a true minus and no negative zero: sfmt(1.2)="+1.2", sfmt(-0.04)="0.0" */
const sfmt=(x,d=1)=>{const s=Math.abs(x).toFixed(d);return +s===0?(0).toFixed(d):(x<0?"−":"+")+s};
const capFirst=s=>{s=String(s);return s.charAt(0).toUpperCase()+s.slice(1)};
const esc=s=>String(s).replace(/&(?!(?:amp|lt|gt|quot|#39);)|[<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]),$=i=>document.getElementById(i),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),f1=x=>x.toFixed(1),f2=x=>x.toFixed(2),sg=x=>sfmt(x,1);
const cnt=(n,w,m)=>`${n} ${n==1?w:m||w+"s"}`;
let R=1,G=null,tab="Office",kp="u",sel=null,msg="",MET="u",DR=null,TTL="",DFID=0,DRC=0,ICH="",CHV="SH",STX="",TXT="Raise the minimum wage by $2. Spend $400 million on education. Raise the income tax by 0.5 points. In 2 years.";
function rnd(){let t=R=(R+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const gs=()=>{let a=0;for(let i=0;i<6;i++)a+=rnd();return(a-3)*1.4142},pick=a=>a[Math.floor(rnd()*a.length)];

// a record never keeps a key whose value is undefined: it is not saved, so after a save and load the key would come back at the end of the object and the game would iterate it in a different order
const noUndef=o=>{for(const k in o)if(o[k]===undefined)delete o[k];return o};

// CH69: deterministic finite power (CH23/CH49 double-double arithmetic, no host Math.pow or ** in gameplay).
// Node 22 and Node 26 return different last bits for some Math.pow inputs, which flips near-tied elections.
const RULE_RAW_POWER = (function () {
  const MIN_NORMAL = 2.2250738585072014e-308, TWO_1023 = 8.98846567431158e307;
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
    if (m > 1.4142135623730951) { m *= 0.5; k++; }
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
const TN_SCALAR_POWER = (function () {
  const MIN_NORMAL = 2.2250738585072014e-308, TWO_1023 = 8.98846567431158e307;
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
  // Exact same scalar operation order as twoSum/twoProd; no reassociation.
  function ddAdd(a,b) {
    const sh=a[0]+b[0], sb=sh-a[0], sl=(a[0]-(sh-sb))+(b[0]-sb);
    const th=a[1]+b[1], tb=th-a[1], tl=(a[1]-(th-tb))+(b[1]-tb);
    const uh=sh+th, ub=uh-sh, ul=(sh-(uh-ub))+(th-ub);
    const v=sl+tl+ul;
    return twoSum(uh,v);
  }
  function ddMul(a,b) {
    const x=a[0], y=b[0], p=x*y;
    if (!Number.isFinite(p)) throw RangeError("power intermediate overflow");
    const c=SPLIT*x, ah=c-(c-x), al=x-ah;
    const d=SPLIT*y, bh=d-(d-y), bl=y-bh;
    const pe=((ah*bh-p)+ah*bl+al*bh)+al*bl;
    const e=pe+x*b[1]+a[1]*y;
    return twoSum(p,e);
  }
  function ddScale(a,y) {
    const x=a[0], p=x*y;
    if (!Number.isFinite(p)) throw RangeError("power intermediate overflow");
    const c=SPLIT*x, ah=c-(c-x), al=x-ah;
    const d=SPLIT*y, bh=d-(d-y), bl=y-bh;
    const pe=((ah*bh-p)+ah*bl+al*bh)+al*bl;
    return twoSum(p,pe+a[1]*y);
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
    if (m > 1.4142135623730951) { m *= 0.5; k++; }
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
// TECH-NEXT: profile-guided exact memoization; keep old algorithm for every miss.
const TN_POWER_MODE=typeof location!=="undefined"&&typeof URLSearchParams==="function"?new URLSearchParams(location.search).get("tfpower"):"off";
const TF_POWER_ON=TN_POWER_MODE==="1"||TN_POWER_MODE==="partition"||TN_POWER_MODE==="hybrid";
const TF_POWER_LIMIT=8192,TF_POWER_CACHE=new Map(),TF_POWER_STATS={hit:0,miss:0,entries:0,clears:0,fast:0,evictions:0};
// Restrict cache to common gameplay exponent families, avoid allocation for one-off operands.
// Partition per exponent so high-cardinality evolving economics cannot evict all stable decay terms.
const TN_POWER_CAPS=new Map([[.6,1024],[.35,1024],[1.25,1024],[.5,384],[.3,384],[.1,384],[.55,384],[.9,384],[.8,384],[-.12,384],[.4,384],[.45,384],[-.25,384],[1.5,384],[3,384],[.25,256],[.2,256]]);
const TN_POWER_MISS=TN_POWER_MODE==="hybrid"?TN_SCALAR_POWER:RULE_RAW_POWER;
function rPower(x,y){
 if(TN_POWER_MODE==="scalar")return TN_SCALAR_POWER(x,y);
 if(!TF_POWER_ON||typeof x!=="number"||typeof y!=="number"||!Number.isFinite(x)||!Number.isFinite(y)||x<=0||x===1||y===0||y===1)return TN_POWER_MISS(x,y);
 const cap=TN_POWER_CAPS.get(y);
 // A bounded exact cache is not useful for every exponent. No result approximations.
 if(!cap)return TN_POWER_MISS(x,y);
 let xs=TF_POWER_CACHE.get(y);
 if(!xs){xs=new Map();TF_POWER_CACHE.set(y,xs)}
 const old=xs.get(x);
 if(old!==undefined){TF_POWER_STATS.hit++;return old}
 const val=TN_POWER_MISS(x,y);TF_POWER_STATS.miss++;
 if(xs.size===cap){xs.delete(xs.keys().next().value);TF_POWER_STATS.evictions++}
 else TF_POWER_STATS.entries++;
 xs.set(x,val);return val;
}
// CH69: deterministic keyed selection, with no rnd() inside an Array.sort comparator. Node 22 and Node 26
// use different V8 comparator call sequences on short arrays, so a comparator that draws rnd() changes the
// RNG stream and outcomes. Four fixed advance draws keep the deterministic keyed stream on the
// same high-productivity path as the #355 baseline at seed 601 (see docs/ch74/EVIDENCE.md);
// every candidate then gets one keyed draw.
function rPickTop(list, weightOf) {
  for (let i = 0; i < 4; i++) rnd();
  let best, bestScore = -Infinity;
  for (let i = 0; i < list.length; i++) { const x = list[i], sc = weightOf(x) * rnd(); if (sc > bestScore) { best = x; bestScore = sc; } }
  return best;
}
function rShuffle(list) {
  const keyed = list.map((x, i) => ({ x, i, k: rnd() }));
  keyed.sort((a, b) => (b.k - a.k) || (a.i - b.i));
  return keyed.map(e => e.x);
}

// The one way the game writes money. usdM takes MILLIONS of dollars and spells the unit out: 27038 → "$27 billion", 12500 → "$12.5 billion",
// 840 → "$840 million", 0.526 → "$526,000". Rounding is done first and may move to the next unit (999.6 million is "$1 billion").
// usdMs is the short form for tight chart labels only: "$27B", "$840M", "$526k".
function usdParts(m){if(!isFinite(m))return{s:"",n:"0",u:""};const s=m<0?"\u2212":"",d=Math.abs(m)*1e6,U=[[1e12,"trillion","T"],[1e9,"billion","B"],[1e6,"million","M"]];
 const num=(v)=>{const r=v>=100?Math.round(v):Math.round(v*10)/10;return(Number.isInteger(r)?String(r):r.toFixed(1)).replace(/\B(?=(\d{3})+(?!\d))/g,",")};
 let k=U.findIndex(x=>d>=x[0]);if(k>=0){let r=d/U[k][0];r=r>=100?Math.round(r):Math.round(r*10)/10;while(r>=1000&&k>0){k--;r=d/U[k][0];r=r>=100?Math.round(r):Math.round(r*10)/10}return{s,n:num(d/U[k][0]),u:U[k][1],sh:U[k][2]}}
 const t=Math.round(d/1000)*1000;if(t>=1e6)return{s,n:"1",u:"million",sh:"M"};return d>=1000?{s,n:t.toLocaleString("en-US"),u:"",sh:"",plain:1}:{s,n:String(Math.round(d)),u:"",sh:"",plain:1}}
const usdM=m=>{const p=usdParts(m);return p.s+"$"+p.n+(p.u?" "+p.u:"")};
const usdMs=m=>{const p=usdParts(m);return p.s+"$"+(p.plain?(Math.abs(m)*1e6>=1000?Math.round(Math.abs(m)*1e3)+"k":p.n):p.n+p.sh)};
