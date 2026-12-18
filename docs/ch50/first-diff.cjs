"use strict";
// CH50 full-state first divergence: run original Bot and DesktopBot side by side in one process,
// compare per-quarter saveText parsed objects and record diff paths, attempts and decisions.
// Usage: node docs/ch50/first-diff.cjs <OH|TX|FL> <out.json>
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies"));
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot"));
const { DesktopBot } = require(path.join(ROOT, "tools/qa/play/desktop-bot"));
const CASES = { OH: ["ascender", "OH", "D", 9001, 64], TX: ["networker", "TX", "R", 122, 64], FL: ["networker", "FL", "R", 174, 64] };
const [, , caseKey, outFile] = process.argv;
if (!CASES[caseKey] || !outFile) { console.error("usage: node docs/ch50/first-diff.cjs <OH|TX|FL> <out.json>"); process.exit(2); }
const [strategy, st, pt, sd, n] = CASES[caseKey];
const S = STRATEGIES[strategy];
function make(Player) {
  const b = new Player({ st, pt, sd, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "ch50-diff-" + caseKey });
  const actions = [], attempts = [];
  const origCall = b.call.bind(b);
  b.call = function (where, code, data) {
    const res = arguments.length === 3 ? origCall(where, code, data) : origCall(where, code);
    if (/^(inboxAct|sxDo|climb|declare|campaign|relationships|prepare|file|draft)/.test(where)) {
      let brief; try { const j = JSON.stringify(res); brief = j && j.length > 400 ? j.slice(0, 400) : res; } catch (e) { brief = String(res); }
      actions.push({ q: b.g.run("G.n.q"), where, result: brief === undefined ? null : brief });
    }
    return res;
  };
  const origFile = b.file;
  b.file = function (text, title) {
    const pre = this.g.run("({q:G.n.q, off:G.off, eligible:introOpts(), ICH, cap:G.cap, R})");
    const ok = origFile.call(this, text, title);
    let post = {}; try { post = this.g.run("({after:ICH, capAfter:G.cap, analyzed:(typeof DR!=='undefined'&&DR&&DR.ch)||null, reason:String(typeof msg==='string'?msg:'').slice(0,200)})"); } catch (e) {}
    attempts.push({ ...pre, title, ok, ...post });
    return ok;
  };
  return { b, actions, attempts };
}
function diffPaths(a, b, base = "", out = [], limit = 80) {
  if (out.length >= limit) return out;
  if (a === b) return out;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") { out.push({ path: base || "/", a, b }); return out; }
  if (Array.isArray(a) || Array.isArray(b)) {
    const A = a || [], B = b || [];
    if (A.length !== B.length) out.push({ path: base + "/length", a: A.length, b: B.length });
    const len = Math.max(A.length, B.length);
    for (let i = 0; i < len; i++) diffPaths(A[i], B[i], base + "/" + i, out, limit);
    return out;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) diffPaths(a[k], b[k], base + "/" + k, out, limit);
  return out;
}
const A = make(Bot), D = make(DesktopBot);
const rounds = [];
let first = null;
for (let i = 0; i < n; i++) {
  for (const X of [A, D]) {
    const q0 = X.b.q;
    S.quarter(X.b, i);
    if (strategy === "ascender") X.b.call("en", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
    X.b.tick();
    if (strategy === "ascender") X.b.call("en", "(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
    const txt = X.b.g.run("saveText()");
    if (X === A) X.snap = txt; else {
      const aa = A.snap, dd = txt;
      if (!first && aa !== dd) {
        let pa, pb; try { pa = JSON.parse(aa); pb = JSON.parse(dd); } catch (e) { pa = aa; pb = dd; }
        first = { phase: "q" + (q0 + 1), diffPaths: diffPaths(pa, pb), saveLen: [aa.length, dd.length] };
      }
      const row = { phase: "q" + (q0 + 1), q: A.b.q, same: aa === dd };
      if (!row.same) rounds.push({ phase: row.phase, actionsA: A.actions.filter(x => x.q >= q0), actionsD: D.actions.filter(x => x.q >= q0), attemptsA: A.attempts.filter(x => x.q >= q0), attemptsD: D.attempts.filter(x => x.q >= q0) });
    }
  }
}
const out = { schema: "republic-ch50-first-diff/1", node: process.version, case: caseKey, playerA: "Bot", playerD: "DesktopBot", first, attempts: { bot: A.attempts, desktop: D.attempts }, actions: { bot: A.actions, desktop: D.actions }, changedQuarterActions: rounds };
fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify({ case: caseKey, node: process.version, firstQuarter: first && first.phase, diffCount: first && first.diffPaths.length, firstPaths: first && first.diffPaths.slice(0, 12), attemptsBot: A.attempts.length, attemptsDesktop: D.attempts.length }));
