"use strict";
// Repository intelligence for Federalis: a symbol / dependency / caller map built without a parser package.
// The game is classic scripts sharing one global scope, so the useful facts are: which file defines a name, which
// files call it, the load order from index.html, and which tests name it. Strings, comments, template text and
// regular-expression literals are blanked (newlines kept) so a word inside text is never reported as a symbol.
// Advisory only: never proof of coverage and never a substitute for the full suite.
const fs = require("node:fs"), path = require("node:path");
const RESERVED = new Set(("break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return super switch this throw try typeof var void while with yield async await of null true false undefined NaN Infinity").split(" "));

// Blank everything that is not code (comments, string text, template text, regex bodies), keeping byte offsets and
// newlines. A `/` is a regex only where an expression may start; a backtick opens template text and `${` returns to
// code, so text such as `don't` can never swallow the statements around it.
function stripNoise(src) {
  const out = src.split(""), n = src.length;
  const blank = (a, b) => { for (let i = a; i < b && i < n; i++) if (out[i] !== "\n") out[i] = " "; };
  const depth = []; // brace depth of each open ${...} interpolation
  let mode = "code", i = 0;
  const regexAllowed = at => {
    let j = at - 1; while (j >= 0 && /\s/.test(src[j])) j--;
    if (j < 0) return true;
    if (/[(\[{,;:=!&|?+\-*%~^<>]/.test(src[j])) return true;
    const word = (src.slice(Math.max(0, j - 11), j + 1).match(/[A-Za-z_$]+$/) || [""])[0];
    return /^(return|typeof|case|in|of|new|delete|void|instanceof|do|else|yield|await)$/.test(word);
  };
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (mode === "tpl") {
      if (c === "\\") { blank(i, i + 2); i += 2; continue; }
      if (c === "`") { blank(i, i + 1); mode = "code"; i++; continue; }
      if (c === "$" && d === "{") { depth.push(0); mode = "code"; i += 2; continue; }
      blank(i, i + 1); i++; continue;
    }
    if (c === "/" && d === "/") { const e = src.indexOf("\n", i); const end = e < 0 ? n : e; blank(i, end); i = end; continue; }
    if (c === "/" && d === "*") { const e = src.indexOf("*/", i + 2); const end = e < 0 ? n : e + 2; blank(i, end); i = end; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1; while (j < n && src[j] !== c && src[j] !== "\n") { if (src[j] === "\\") j++; j++; }
      blank(i + 1, Math.min(j, n)); i = j + 1; continue;
    }
    if (c === "`") { blank(i, i + 1); mode = "tpl"; i++; continue; }
    if (c === "/" && regexAllowed(i)) {
      let j = i + 1, cls = false, ok = false;
      while (j < n && src[j] !== "\n") {
        if (src[j] === "\\") { j += 2; continue; }
        if (src[j] === "[") cls = true; else if (src[j] === "]") cls = false; else if (src[j] === "/" && !cls) { ok = true; break; }
        j++;
      }
      if (ok) { blank(i + 1, j); while (/[a-z]/.test(src[j + 1] || "")) j++; i = j + 1; continue; }
    }
    if (c === "{" && depth.length) depth[depth.length - 1]++;
    if (c === "}" && depth.length) { if (depth[depth.length - 1] === 0) { depth.pop(); mode = "tpl"; } else depth[depth.length - 1]--; }
    i++;
  }
  return out.join("");
}

const RE_DEF = /(?:^|[;\s}])(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
const RE_ASSIGN = /(?:^|[;\s}])(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function\b|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/g;
const RE_LET = /(?:^|[;\s}])(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g;
const RE_CLASS = /(?:^|[;\s])class\s+([A-Za-z_$][\w$]*)/g;
const RE_CALL = /(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g;
const RE_ID = /[A-Za-z_$][\w$]*/g;

function lineOfOffsets(text) {
  const lines = [0]; for (let i = 0; i < text.length; i++) if (text[i] === "\n") lines.push(i + 1); return lines;
}
const lineAt = (lines, off) => { let lo = 0, hi = lines.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (lines[m] <= off) lo = m; else hi = m - 1; } return lo + 1; };

function parseFile(file, text) {
  const code = stripNoise(text), lines = lineOfOffsets(text), defs = [], calls = [], refs = [], globals = [];
  // A definition is global when it is a function declaration, an assigned function or a class. A bare `const` inside a
  // one-line function body cannot be told apart lexically from a global, so it is kept as an unpromoted "local" value.
  for (const m of code.matchAll(RE_DEF)) defs.push({ name: m[1], kind: "function", line: lineAt(lines, m.index + m[0].indexOf(m[1])) });
  for (const m of code.matchAll(RE_ASSIGN)) defs.push({ name: m[1], kind: "function", line: lineAt(lines, m.index + m[0].indexOf(m[1])) });
  for (const m of code.matchAll(RE_CLASS)) defs.push({ name: m[1], kind: "class", line: lineAt(lines, m.index + m[0].indexOf(m[1])) });
  for (const m of code.matchAll(RE_LET)) defs.push({ name: m[1], kind: "value", line: lineAt(lines, m.index + m[0].indexOf(m[1])) });
  for (const m of code.matchAll(RE_CALL)) {
    const name = m[2], before = code.slice(Math.max(0, m.index + m[0].indexOf(name) - 12), m.index + m[0].indexOf(name)).trim();
    if (RESERVED.has(name) || /function$/.test(before)) continue; // a declaration is not a call
    calls.push({ name, line: lineAt(lines, m.index) });
  }
  for (const m of code.matchAll(RE_ID)) {
    const name = m[0];
    if (RESERVED.has(name) || name.length < 3) continue;
    refs.push({ name, line: lineAt(lines, m.index), off: m.index });
  }
  for (const g of code.matchAll(/\bG\.([A-Za-z_$][\w$]*)/g)) globals.push(g[1]);
  return { file, defs, calls, refs, globals: [...new Set(globals)], bytes: text.length };
}

function scriptOrder(root) {
  const p = path.join(root, "index.html");
  if (!fs.existsSync(p)) return [];
  const html = fs.readFileSync(p, "utf8");
  return [...html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map(m => m[1]);
}

function build(root, opts = {}) {
  const srcDir = path.join(root, "src");
  const names = fs.existsSync(srcDir) ? fs.readdirSync(srcDir).filter(f => f.endsWith(".js")).sort() : [];
  const files = [], bySymbol = new Map(), dupes = [], allDefs = [];
  for (const f of names) {
    const text = fs.readFileSync(path.join(srcDir, f), "utf8");
    const rec = parseFile("src/" + f, text);
    // Scope-aware mode: a call shadowed by a local binding is not a caller of the global symbol, and a reference to a
    // local name is not a cross-file dependency. Lazy require avoids a module cycle (scope.js reads stripNoise here).
    if (opts.scoped) {
      const { analyze } = require("./scope"), sc = analyze(text);
      rec.calls = sc.calls; rec.localCalls = sc.localCalls;
      rec.refs = rec.refs.filter(r => !sc.localAt(r.name, r.off));
    }
    files.push(rec);
    for (const d of rec.defs) {
      allDefs.push({ ...d, file: rec.file });
      if (d.kind === "value") continue; // locals are kept for display, never promoted to global symbols
      const prev = bySymbol.get(d.name);
      if (prev && prev.file !== rec.file) dupes.push({ name: d.name, files: [prev.file, rec.file] });
      if (!prev) bySymbol.set(d.name, { ...d, file: rec.file });
    }
  }
  const order = scriptOrder(root);
  const orderIndex = f => { const i = order.indexOf(f); return i < 0 ? order.length : i; };
  const testDir = path.join(root, "tests");
  const tests = fs.existsSync(testDir) ? fs.readdirSync(testDir).filter(f => f.endsWith(".test.js")).sort() : [];
  const testRecs = tests.map(f => {
    const text = fs.readFileSync(path.join(testDir, f), "utf8");
    return { file: "tests/" + f, words: new Set((stripNoise(text).match(/[A-Za-z_$][\w$]*/g) || [])) };
  });
  const defOf = name => bySymbol.get(name) || null;
  const callers = (name, { limit = 40 } = {}) => {
    const out = [];
    for (const rec of files) for (const c of rec.calls) if (c.name === name) { out.push({ file: rec.file, line: c.line }); }
    return out.sort((a, b) => orderIndex(a.file) - orderIndex(b.file) || a.line - b.line).slice(0, limit);
  };
  const testsFor = name => { const n = String(name).toLowerCase(); return testRecs.filter(t => t.words.has(name)).map(t => t.file).sort(); };
  const fileDeps = file => {
    const rec = files.find(f => f.file === file); if (!rec) return { after: [], symbols: [] };
    const symbols = [];
    for (const r of rec.refs) { const d = bySymbol.get(r.name); if (d && d.file !== file) symbols.push({ name: r.name, from: d.file, line: r.line }); }
    const after = [...new Set(symbols.map(s => s.from))].sort((a, b) => orderIndex(a) - orderIndex(b));
    return { after, symbols };
  };
  // Call sites that name a symbol this file owns *uniquely*. A name declared in two files (27 here) cannot be attributed,
  // and counting it inflated the consumers of a file with hundreds of phantom calls.
  const shared = new Set(dupes.map(d => d.name));
  const callersOfFile = file => {
    const defs = new Set(allDefs.filter(d => d.file === file && !shared.has(d.name)).map(d => d.name));
    const out = new Map();
    for (const rec of files) if (rec.file !== file) for (const c of rec.calls) if (defs.has(c.name)) out.set(rec.file, (out.get(rec.file) || 0) + 1);
    return [...out].sort((a, b) => b[1] - a[1]).map(([f, n]) => ({ file: f, calls: n }));
  };
  const impact = (name, depth = 2) => {
    const seen = new Set([name]), levels = []; let frontier = [name];
    for (let d = 0; d < depth; d++) {
      const next = [];
      for (const s of frontier) for (const c of callers(s, { limit: 400 })) { const owner = allDefs.filter(x => x.file === c.file).filter(x => x.line <= c.line).pop(); const key = owner ? owner.name : c.file; if (!seen.has(key)) { seen.add(key); next.push(key); } }
      if (!next.length) break; levels.push(next); frontier = next;
    }
    return { direct: callers(name), levels };
  };
  return { root, order, files, defs: allDefs, bySymbol, dupes, tests: testRecs, defOf, callers, testsFor, fileDeps, callersOfFile, impact, orderIndex };
}

// Task text is English, not code: words such as "keep", "record" or "intermediate" carry no module meaning and a plural
// (`letters`) or a past tense (`saved`) must still meet `letter` / `save` in a definition name. Symbol queries are single
// identifiers, so cleaning cannot change the 100% symbol result.
const STOP = new Set(("the and for with from into onto that this these those when after before while only also just not its it his her their your our all any each every more most less least than then now new use used uses using make makes made give gives given keep keeps kept add adds added fix fixes fixed correct respect apply applied import imports close exercise register combine ensure allow avoid include remove change changes update improve restore preserve accepted release intermediate staged patch patches init fixme todo").split(" "));
function stemOf(word) {
  let w = word;
  if (w.length > 4 && /ies$/.test(w)) w = w.slice(0, -3) + "y";
  else if (w.length > 4 && /(?:ss|sh|ch|x|z)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3);
  else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2);
  return w.length >= 3 ? w : word;
}
function queryTerms(query) {
  return [...new Set((String(query).toLowerCase().match(/[a-z0-9_$]{2,}/g) || []).filter(t => !STOP.has(t)).map(t => stemOf(t)))].filter(t => t.length >= 3);
}

function search(map, query, limit = 12, opts = {}) {
  const raw = [...new Set(String(query).toLowerCase().match(/[a-z0-9_$]{2,}/g) || [])];
  // A task written only with process words must still answer instead of throwing: fall back to the raw words.
  const cleaned = opts.keepAll ? raw : queryTerms(query);
  const terms = cleaned.length ? cleaned : raw;
  if (!terms.length) throw new Error("provide a symbol or subsystem name");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("invalid limit");
  const N = map.files.length, df = new Map();
  for (const t of terms) { let c = 0; for (const d of map.defs) if (d.name.toLowerCase().includes(t)) c++; df.set(t, Math.max(c, 1)); }
  // A stem matches a definition that starts with it (`saved` -> `sav` meets `saveText`), an exact name still wins.
  const score = (value) => terms.reduce((n, t) => { const v = String(value).toLowerCase(); return n + (v === t ? 20 : v.includes(t) || (t.length >= 4 && v.startsWith(t)) ? 3 : 0) / Math.log(2 + df.get(t)); }, 0);
  const out = new Map();
  // Only promoted definitions rank: a local `const mem` inside a one-line function is not evidence that the file owns
  // the concept, and including thousands of locals buried the real owner under the file that mentions it most.
  for (const d of map.defs) { if (d.kind === "value") continue; const s = score(d.name); if (!s) continue; const f = out.get(d.file) || { file: d.file, score: 0, hits: [] }; f.score += s; f.hits.push({ name: d.name, line: d.line, kind: d.kind }); out.set(d.file, f); }
  // Breadth wins over a single lucky name: the file whose definitions answer more of the request is more often the
  // subsystem that owns it, while a view file that happens to define `vEnergy` answers one word and nothing else.
  for (const f of out.values()) {
    const base = f.file.replace(/^src\//, "").replace(/\.js$/, ""), names = f.hits.map(h => h.name.toLowerCase()).join(" ") + " " + base.toLowerCase();
    const covered = terms.filter(t => names.includes(t)).length;
    f.covered = covered; f.score += score(base) * 2; f.score *= 1 + 0.6 * Math.max(0, covered - 1); f.order = map.orderIndex(f.file);
  }
  const ranked = [...out.values()].filter(f => f.score > 0).sort((a, b) => b.score - a.score || a.order - b.order);
  // Caller expansion for a briefing, never for a symbol lookup: a change usually lands in the module and in the files
  // that call it. Added files are marked `via` so the briefing can say why they are there.
  let ordered = ranked;
  if (opts.expand && ranked.length) {
    // Callers of the best match take the lower briefing slots: a change usually lands in the module and in the files
    // that call it. Widening to the top two matches was measured and made the result worse, so only the first is used.
    const top = ranked[0], picked = new Set([top.file]), extra = [];
    for (const c of map.callersOfFile(top.file)) {
      if (extra.length >= Math.max(0, limit - 1)) break;
      if (picked.has(c.file)) continue;
      picked.add(c.file); extra.push({ file: c.file, order: map.orderIndex(c.file), score: 0, covered: 0, hits: [], tests: [], via: top.file, calls: c.calls });
    }
    ordered = [top, ...extra, ...ranked.slice(1).filter(f => !picked.has(f.file))];
  }
  return ordered.slice(0, limit)
    .map(f => ({ file: f.file, order: f.order, score: +f.score.toFixed(2), covered: f.covered, via: f.via, hits: f.hits.sort((a, b) => (a.kind === "value") - (b.kind === "value") || a.line - b.line).slice(0, 14), tests: [...new Set(f.hits.flatMap(h => map.testsFor(h.name)))].slice(0, 8) }));
}

if (require.main === module) {
  const args = process.argv.slice(2), json = args.includes("--json");
  const root = process.cwd();
  try {
    const map = build(root);
    if (args.includes("--map")) {
      const summary = { files: map.files.length, definitions: map.defs.length, duplicateNames: map.dupes.length, orderEntries: map.order.length, tests: map.tests.length,
        perFile: map.files.map(f => ({ file: f.file, defs: f.defs.length, calls: f.calls.length, globalsTouched: f.globals.length, callers: map.callersOfFile(f.file).length })) };
      console.log(JSON.stringify(summary, null, json ? 0 : 1)); process.exit(0);
    }
    const q = args.filter(a => !a.startsWith("--")).join(" ");
    if (!q) { console.error('usage: node tools/dev/depmap.js <symbol|task words> [--json] [--map]'); process.exit(2); }
    const result = search(map, q);
    if (json) { console.log(JSON.stringify({ files: result }, null, 1)); process.exit(0); }
    console.log(`# ${result.length} file(s), load order ` + (map.order.length ? `1..${map.order.length}` : "(no index.html)"));
    for (const r of result) console.log(`${r.file}  order ${r.order}  score ${r.score}\n  ` + r.hits.map(h => `${h.name}:${h.line}`).join(" ") + (r.tests.length ? `\n  tests: ${r.tests.join(", ")}` : ""));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { build, search, stripNoise, parseFile, scriptOrder };
