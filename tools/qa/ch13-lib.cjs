"use strict";
// Shared helpers for CH13 independent qualification. Read-only toward game code.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), crypto = require("node:crypto"), assert = require("node:assert/strict");
const ROOT = path.resolve(__dirname, "../..");
const sha256 = data => crypto.createHash("sha256").update(data).digest("hex");
function gateHashes() {
  const raw = fs.readFileSync(path.join(ROOT, "tests/career-holdout.test.js"), "utf8");
  return { lf: sha256(raw.replace(/\r\n/g, "\n")), raw: sha256(raw), crlf: raw.includes("\r\n"), chars: raw.length };
}
function runtimeInfo() {
  return { node: process.version, v8: process.versions.v8, arch: process.arch, platform: process.platform, execPath: process.execPath, execArgv: process.execArgv.slice() };
}
function jsonWrite(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 1) + "\n");
}
function diffJson(a, b, prefix = "", out = [], limit = 500) {
  if (out.length >= limit) return out;
  if (Object.is(a, b)) return out;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") { out.push({ path: prefix, a, b }); return out; }
  if (Array.isArray(a) !== Array.isArray(b)) { out.push({ path: prefix, a: Array.isArray(a) ? "array" : typeof a, b: Array.isArray(b) ? "array" : typeof b }); return out; }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) diffJson(a[key], b[key], prefix + "/" + key, out, limit);
  return out;
}

// One career run per fresh process. Patch VM compilation only for this process.
function installInstrumentation(opts) {
  const method = opts.method || "native";
  const state = { decisions: [], races: [], calls: [], actions: [], trace: [] };
  const patchStory = method !== "raw";
  const origRun = vm.runInContext;
  function choose(roster, rndFn, q, getR) {
    const preR = getR();
    const event = { q, state: preR, roster: roster.map(x => [x.id, x.skep]), pairs: [], method, selected: null, postR: null };
    function compare(a, b) {
      const r1 = rndFn(), r2 = rndFn(), d = b.skep * r1 - a.skep * r2;
      event.pairs.push([a.id, b.id, r1, r2, d]);
      return d;
    }
    const list = roster.slice();
    let selected;
    if (method === "keys") {
      const scores = list.map(x => x.skep * rndFn());
      event.scores = scores;
      let at = 0;
      for (let i = 1; i < scores.length; i++) if (scores[i] > scores[at]) at = i;
      selected = list[at];
    } else {
      const isolate = method === "identity" || method === "count";
      const order = isolate ? (q === 15 && method === "count" ? "binary" : "plain") : method;
      let arr = list.slice();
      if (order === "native") {
        const sorted = arr.slice().sort(compare);
        selected = sorted[0];
        event.order = sorted.map(x => x.id);
      } else {
        let start = 1;
        if (order === "binary" && arr.length > 1) {
          const desc = compare(arr[1], arr[0]) < 0;
          for (start = 2; start < arr.length && (compare(arr[start], arr[start - 1]) < 0) === desc; start++) { }
          if (desc) arr.splice(0, start, ...arr.slice(0, start).reverse());
        }
        for (let i = start; i < arr.length; i++) {
          const item = arr[i]; let lo = 0, hi = i;
          while (lo < hi) { const mid = (lo + hi) >> 1; if (compare(item, arr[mid]) < 0) hi = mid; else lo = mid + 1; }
          arr.splice(i, 1); arr.splice(lo, 0, item);
        }
        selected = arr[0];
        event.order = arr.map(x => x.id);
      }
      if (isolate && q === 15) {
        event.assertState = preR;
        const expected = method === "count" ? "J4" : "J3";
        assert.equal(selected.id, expected, "control expected the native schedule to select " + expected);
        const override = method === "count" ? "J3" : "J4";
        selected = list.find(j => j.id === override);
        event.override = override;
      }
    }
    event.selected = selected.id;
    event.postR = getR();
    state.decisions.push(event);
    return selected;
  }
  vm.runInContext = function (code, ctx, options) {
    const file = options?.filename || "";
    if (patchStory && file === "story.js") {
      const needle = "X.jr.slice().sort((a,b)=>(b.skep*rnd())-(a.skep*rnd()))[0]";
      assert.equal(code.split(needle).length, 2, "story.js journalist selection expression changed");
      ctx.__ch13Choose = choose;
      code = code.replace(needle, "__ch13Choose(X.jr,rnd,q,()=>R)");
      if (opts.calls) {
        const sx = "function sxRng(fn){const X=G.sx,keep=R;R=X.r!=null?X.r:(keep^0x5bd1e995)|0;try{return fn()}finally{X.r=R;R=keep}}";
        assert.equal(code.split(sx).length, 2, "story.js sxRng function changed");
        code = code.replace(sx, "function sxRng(fn){__ch13StoryDepth=(__ch13StoryDepth||0)+1;try{return __ch13SxRngBody(fn)}finally{__ch13StoryDepth--}}function __ch13SxRngBody(fn){const X=G.sx,keep=R;R=X.r!=null?X.r:(keep^0x5bd1e995)|0;try{return fn()}finally{X.r=R;R=keep}}");
        code = code.replace(/^"use strict";/, '"use strict";var __ch13StoryDepth=0;');
      }
    }
    if (opts.raceQ != null && file === "campaign.js") {
      const needle = "const cb=comebacks(p,ch,m.st);if(cb.length";
      assert.equal(code.split(needle).length, 2, "campaign.js challenger expression changed");
      ctx.__ch13Race = (q, R, ch, id, stateName, party, ids) => {
        if (q === opts.raceQ) state.races.push({ q, R, ch, id, state: stateName, party, ids });
      };
      code = code.replace(needle, "const cb=comebacks(p,ch,m.st);__ch13Race(G.n.q,R,ch,m.id,m.st,p,cb.map(c=>c.id));if(cb.length");
    }
    return origRun.call(vm, code, ctx, options);
  };
  state.restore = () => { vm.runInContext = origRun; };
  return state;
}

function setupContext(g, state, opts) {
  if (!opts.calls) return;
  g.run(`var __ch13OrigRnd=rnd,__ch13RndLog=[],__ch13Capture=false,__ch13StackQ=${opts.stackQuarter == null ? -1 : Number(opts.stackQuarter)};
rnd=function __ch13Rnd(){const __p=R;const __v=__ch13OrigRnd();if(__ch13Capture){const __q=G&&G.n?G.n.q:-1;let __s=null;if(__q===__ch13StackQ)__s=new Error().stack;__ch13RndLog.push([__p,__v,typeof __ch13StoryDepth==="number"?__ch13StoryDepth:0,__q,__s]);}return __v;};`);
}

function postProcessTrace(state) {
  // Keep only compact call records. Stacks are kept for the requested quarter only.
  for (const block of state.calls) {
    block.calls = block.calls.map(call => {
      const [pre, value, depth, q, stack] = call;
      const row = [pre, value, depth, q];
      if (stack) row.push(stack.split("\n").filter(line => /\.js:\d+/.test(line)).slice(0, 6).map(line => line.trim()));
      return row;
    });
  }
}
module.exports = { ROOT, sha256, gateHashes, runtimeInfo, jsonWrite, diffJson, installInstrumentation, setupContext, postProcessTrace };
