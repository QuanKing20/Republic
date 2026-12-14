"use strict";
// Scope-aware reading of one classic script, built on the lexical scanner in depmap.js and the byte offsets it keeps.
// The map from #245 attributes every `name(` to a global symbol. That is wrong whenever a function-scoped value shadows
// a global name: `const mem = ...` inside one function makes `mem(...)` a call to the local, not to the global `mem`.
// This module builds the block and function scopes, the bindings each scope declares (parameters, const/let/var,
// function and class declarations, catch and loop variables) and answers "is this identifier local here?".
// It is a deliberate over-approximation of JavaScript: `with`, `eval`, `arguments` aliasing and computed `window[...]`
// are not modelled, and a name is treated as local when any enclosing scope declares it.
const { stripNoise } = require("./depmap");

const RESERVED = new Set(("break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return super switch this throw try typeof var void while with yield async await of null true false undefined NaN Infinity").split(" "));
const CONTROL = new Set(["if", "for", "while", "switch", "catch", "with"]);
const IDENT = /^[A-Za-z_$][\w$]*$/;

function lineOfOffsets(text) {
  const lines = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === "\n") lines.push(i + 1);
  return lines;
}
function lineAt(lines, off) {
  let lo = 0, hi = lines.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lines[m] <= off) lo = m; else hi = m - 1; }
  return lo + 1;
}
const blank = s => typeof s === "string" ? s.replace(/[^A-Za-z_$0-9]/g, " ") : s;

// Names bound by one parameter or declarator pattern; `{a, b: c}` binds a and c, `[x, , y]` binds x and y.
function bindingsIn(pattern) {
  const out = [];
  const p = String(pattern || "").trim();
  if (!p) return out;
  if (p[0] === "{" || p[0] === "[") {
    const inner = p.slice(1, -1);
    let depth = 0, part = "";
    for (const ch of inner) {
      if (ch === "{" || ch === "[") depth++;
      else if (ch === "}" || ch === "]") depth--;
      if (ch === "," && depth === 0) { addPart(part); part = ""; } else part += ch;
    }
    addPart(part);
    function addPart(text) {
      const t = text.trim(); if (!t) return;
      const colon = t.indexOf(":");
      const target = colon >= 0 ? t.slice(colon + 1) : t;
      const m = /^\s*([A-Za-z_$][\w$]*)/.exec(target) || /([A-Za-z_$][\w$]*)\s*$/.exec(target);
      if (m && !RESERVED.has(m[1])) out.push(m[1]);
    }
    return out;
  }
  const m = /^\s*([A-Za-z_$][\w$]*)/.exec(p);
  if (m && !RESERVED.has(m[1])) out.push(m[1]);
  return out;
}

// Split a parameter list on commas at depth zero.
function splitTop(text) {
  const out = []; let depth = 0, cur = "";
  for (const ch of String(text || "")) {
    if ("([{".includes(ch)) depth++;
    if (")]}".includes(ch)) depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

function matchingParen(code, close) {
  let depth = 0;
  for (let i = close; i >= 0; i--) {
    if (code[i] === ")") depth++;
    else if (code[i] === "(") { depth--; if (depth === 0) return i; }
  }
  return -1;
}

// Build block scopes with byte ranges and decide whether a block is a function body.
function blockScopes(code) {
  const stack = [], blocks = [], root = { start: 0, end: code.length, parent: null, kind: "global", header: "", params: [], bindings: new Map(), fn: true };
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === "{") { const b = { start: i, end: -1, parent: stack.length ? stack[stack.length - 1] : root, kind: "block", header: "", params: [], bindings: new Map(), fn: false }; stack.push(b); blocks.push(b); }
    else if (c === "}" && stack.length) { stack[stack.length - 1].end = i; stack.pop(); }
  }
  for (const b of blocks) {
    if (b.end < 0) b.end = code.length;
    const before = code.slice(Math.max(0, b.start - 300), b.start).replace(/\s+$/, "");
    b.header = before.slice(-200);
    if (/=>$/.test(before)) {
      b.kind = "arrow"; b.fn = true;
      const single = /([A-Za-z_$][\w$]*)\s*=>$/.exec(before);
      // A parenthesised arrow body: the closing paren of the parameter list sits before `=>`.
      const close = code.lastIndexOf(")", b.start - 1), po = close >= 0 ? matchingParen(code, close) : -1;
      if (close >= 0 && po >= 0 && code.slice(close + 1, b.start).trim() === "=>") b.params = splitTop(code.slice(po + 1, close)).flatMap(bindingsIn);
      else if (single) b.params = [single[1]];
    } else if (/\)$/.test(before)) {
      const open = matchingParen(code, b.start - 1);
      if (open >= 0) {
        const word = (/([A-Za-z_$][\w$]*)\s*$/.exec(code.slice(Math.max(0, open - 120), open)) || [])[1] || "";
        const head = code.slice(Math.max(0, open - 160), open);
        if (CONTROL.has(word)) b.kind = "block";
        else {
          b.fn = true;
          b.kind = /\bfunction\s+[A-Za-z_$][\w$]*\s*$|\bfunction\s*$/.test(head) ? "function" : "method";
          b.params = splitTop(code.slice(open + 1, b.start - 1)).flatMap(bindingsIn);
        }
      }
    }
  }
  return { root, blocks };
}

function analyze(text) {
  const code = stripNoise(text), lines = lineOfOffsets(text);
  const { root, blocks } = blockScopes(code);
  const byStart = blocks.slice().sort((a, b) => a.start - b.start || b.end - a.end);
  const scopeAt = off => {
    let best = root;
    for (const b of byStart) { if (b.start >= off) break; if (off < b.end && b.start > best.start) best = b; }
    return best;
  };
  const nearestFn = s => { let cur = s; while (cur && !cur.fn) cur = cur.parent; return cur || root; };
  const declare = (scope, name) => { if (name && !RESERVED.has(name) && IDENT.test(name)) scope.bindings.set(name, true); };

  // Parameters live in the function's own body scope.
  for (const b of blocks) if (b.fn) for (const p of b.params) declare(b, p);
  // Function and class declarations are bound where the declaration sits; their bodies open a child scope.
  for (const m of code.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)) declare(scopeAt(m.index), m[1]);
  for (const m of code.matchAll(/\bclass\s+([A-Za-z_$][\w$]*)/g)) declare(scopeAt(m.index), m[1]);
  // catch (e) binds e in the catch block; block-scoped.
  for (const m of code.matchAll(/\bcatch\s*\(\s*([A-Za-z_$][\w$]*)/g)) {
    const open = code.indexOf("{", m.index);
    declare(scopeAt(open >= 0 ? open + 1 : m.index), m[1]);
  }
  // const / let bind in the enclosing block; var and function-scoped declarations hoist to the nearest function.
  for (const m of code.matchAll(/\b(const|let|var)\s+/g)) {
    const kind = m[1], from = m.index + m[0].length;
    const rest = code.slice(from, from + 600);
    // stop at the end of the statement at depth zero, so `const a=1,b=2` binds both and a later line is not read
    let depth = 0, end = 0;
    for (let i = 0; i < rest.length; i++) {
      const ch = rest[i];
      if ("([{".includes(ch)) depth++;
      else if (")]}".includes(ch)) depth--;
      else if ((ch === ";" || ch === "\n") && depth === 0) { end = i; break; }
    }
    const stmt = rest.slice(0, end || rest.length);
    for (const part of splitTop(stmt)) { const names = bindingsIn(part); for (const n of names) declare(kind === "var" ? nearestFn(scopeAt(from)) : scopeAt(from), n); }
  }

  function resolve(name, off) {
    let scope = scopeAt(off);
    while (scope) {
      if (scope.kind !== "global" && scope.bindings.has(name)) return { scope: scope.kind, local: true };
      if (scope.kind === "global" && scope.bindings.has(name)) return { scope: "global", local: false };
      scope = scope.parent;
    }
    return { scope: null, local: false };
  }

  const localAt = (name, off) => resolve(name, off).local;

  // Attribute call sites. A call whose name is bound in an enclosing non-global scope is a local call, not a caller of
  // the global symbol. Declarations (`function name(`) are skipped exactly as depmap skips them.
  const calls = [], localCalls = [], globals = [];
  for (const m of code.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)) {
    const name = m[2], at = m.index + m[0].indexOf(name);
    const before = code.slice(Math.max(0, at - 12), at).trim();
    if (RESERVED.has(name) || /function$/.test(before)) continue;
    const rec = { name, line: lineAt(lines, at), off: at, local: localAt(name, at), scope: resolve(name, at).scope };
    if (rec.local) localCalls.push(rec); else { calls.push(rec); globals.push(name); }
  }
  const bindings = [];
  for (const b of blocks) for (const [name] of b.bindings) bindings.push({ name, scope: b.kind, line: lineAt(lines, b.start) });

  return {
    code, lines, root, blocks, scopeAt, resolve, localAt,
    calls, localCalls, bindings, globalCalls: globals,
    stats: { blocks: blocks.length, functions: blocks.filter(b => b.fn).length, bindings: bindings.length, calls: calls.length + localCalls.length, localCalls: localCalls.length },
  };
}

module.exports = { analyze, bindingsIn, splitTop, blockScopes };
