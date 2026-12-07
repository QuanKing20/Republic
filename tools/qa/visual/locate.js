"use strict";
// Source-level localisation: from a CSS selector that the audit measured to the stylesheet rules and render functions that most likely produce it.
// Static and offline: it indexes src/*.css (rule selectors with line numbers) and src/*.js (class/id tokens inside string literals, with the enclosing function).
// Output is a ranked candidate list, never a verdict; a candidate is marked "declares" when the rule actually sets a property relevant to the check.
const fs = require("node:fs"), path = require("node:path");
const RELEVANT = { "contrast.text": ["color", "background", "background-color", "opacity"], "contrast.comfort": ["color", "background", "background-color", "opacity"], "contrast.unresolved": ["color", "background", "background-image", "mix-blend-mode"], "clip.text": ["overflow", "overflow-x", "overflow-y", "height", "max-height", "width", "max-width", "white-space"], "clip.truncated": ["text-overflow", "overflow", "-webkit-line-clamp", "white-space"], "occlusion.hit-test": ["position", "z-index", "bottom", "top", "padding-bottom", "height"], "occlusion.label": ["position", "z-index", "top", "left", "right", "bottom"], "occlusion.edge-strip": ["position", "z-index", "bottom", "top", "padding-bottom", "height"], "occlusion.cut-off": ["position", "overflow", "z-index", "bottom", "padding-bottom"], "occlusion.click": ["position", "z-index", "bottom", "padding-bottom"], "focus.indicator": ["outline", "outline-offset", "box-shadow", "border"], "focus.obscured": ["position", "z-index", "scroll-padding-bottom", "padding-bottom"], "state.indistinct": ["background", "background-color", "color", "border", "font-weight", "box-shadow"], "state.colour-only": ["background", "color", "font-weight", "border"], "state.disabled-indistinct": ["opacity", "color", "background"], "heading.duplicate": ["display"], "section.empty": ["display"], "target.small": ["min-height", "min-width", "height", "width", "padding"] };

/** Parse CSS into [{file,line,selector,props:{}}], nested @media blocks flattened; comments removed without disturbing line numbers. */
function parseCss(text, file) {
  const out = []; const src = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "));
  let i = 0, line = 1, depthMedia = [];
  const adv = n => { for (let k = 0; k < n; k++) if (src[i + k] === "\n") line++; i += n; };
  while (i < src.length) {
    const open = src.indexOf("{", i), close = src.indexOf("}", i);
    if (open < 0 && close < 0) break;
    if (close >= 0 && (open < 0 || close < open)) { adv(close - i + 1); depthMedia.pop(); continue; }
    const head = src.slice(i, open), startLine = line + (head.match(/^\s*/)[0].match(/\n/g) || []).length; const sel = head.trim();
    if (/^@(media|supports|layer|container)/.test(sel)) { depthMedia.push(sel); adv(open - i + 1); continue; }
    if (/^@/.test(sel)) { // @font-face, @keyframes: skip balanced block
      let d = 0, k = open; for (; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) break; } adv(k - i + 1); continue; }
    const end = src.indexOf("}", open); const body = src.slice(open + 1, end < 0 ? src.length : end), props = {};
    for (const d of body.split(";")) { const c = d.indexOf(":"); if (c > 0) props[d.slice(0, c).trim().toLowerCase()] = d.slice(c + 1).trim(); }
    for (const s of sel.split(",").map(x => x.trim()).filter(Boolean)) out.push({ file, line: startLine, selector: s, props, media: depthMedia[depthMedia.length - 1] || null });
    adv((end < 0 ? src.length : end) - i + 1);
  }
  return out;
}
/** Class/id tokens used in markup strings, with the function they sit in: class="a b", className="a", id="x", and "."-selectors in querySelector strings. */
function parseJs(text, file) {
  const lines = text.split("\n"), idx = new Map(), fnAt = []; let fn = null;
  for (let n = 0; n < lines.length; n++) {
    const L = lines[n], m = L.match(/^\s*(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/) || L.match(/^(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z0-9_$]+)\s*=>/);
    if (m) fn = m[1]; fnAt[n] = fn;
    for (const t of L.matchAll(/class(?:Name)?\s*=\s*\\?["']([^"'\\]+)\\?["']|\bid\s*=\s*\\?["']([^"'\\]+)\\?["']|classList\.(?:add|toggle)\(["']([^"']+)["']/g)) {
      for (const tok of (t[1] || t[3] || "").split(/\s+/)) if (tok && !/[${}]/.test(tok)) push(idx, "." + tok, { file, line: n + 1, fn });
      if (t[2] && !/[${}]/.test(t[2])) push(idx, "#" + t[2], { file, line: n + 1, fn });
    }
  }
  return idx;
}
const push = (m, k, v) => { (m.get(k) || m.set(k, []).get(k)).push(v); };

let CACHE = null;
function index(root) {
  if (CACHE && CACHE.root === root) return CACHE;
  const dir = path.join(root, "src"), css = [], js = new Map();
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
    const text = fs.readFileSync(path.join(dir, f), "utf8");
    if (f.endsWith(".css")) css.push(...parseCss(text, "src/" + f));
    else if (f.endsWith(".js")) for (const [k, v] of parseJs(text, "src/" + f)) for (const e of v) push(js, k, e);
  }
  // the page's own <link> order decides which stylesheet wins; later files override earlier ones
  const html = fs.existsSync(path.join(root, "index.html")) ? fs.readFileSync(path.join(root, "index.html"), "utf8") : "", order = [...html.matchAll(/href="(src\/[^"]+\.css)"/g)].map(m => m[1]);
  return (CACHE = { root, css, js, order });
}
const tokensOf = sel => { const t = new Set(); for (const m of String(sel).matchAll(/\.([A-Za-z0-9_-]+)|#([A-Za-z0-9_-]+)/g)) t.add(m[1] ? "." + m[1] : "#" + m[2]); return [...t].filter(x => !/^\.(on|sel|active|selected)$/.test(x)); };

/** Candidates for a finding: CSS rules whose selector mentions a token of the measured selector (the more tokens matched, the higher), and the render sites of those tokens. */
function locate(root, check, selector, opts = {}) {
  const ix = index(root), toks = tokensOf(selector), rel = RELEVANT[check] || [];
  const rules = [];
  for (const r of ix.css) {
    const rt = tokensOf(r.selector); const hit = toks.filter(t => rt.includes(t)); if (!hit.length) continue;
    const declares = rel.filter(p => p in r.props);
    // the last token of the measured selector is the element itself; rules for it outrank rules for its ancestors
    const own = toks.length && rt.includes(toks[toks.length - 1]) ? 1 : 0;
    const pos = ix.order.indexOf(r.file); rules.push({ file: r.file, line: r.line, selector: r.selector, media: r.media, declares: declares.map(p => `${p}: ${r.props[p]}`), score: own * 4 + hit.length + (declares.length ? 3 : 0) + (pos >= 0 ? pos / 100 : 0) });
  }
  rules.sort((a, b) => b.score - a.score || (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  const sites = []; for (const t of toks.slice().reverse()) for (const e of ix.js.get(t) || []) if (!sites.some(s => s.file === e.file && s.fn === e.fn)) sites.push({ file: e.file, line: e.line, fn: e.fn, token: t });
  return { css: rules.slice(0, opts.limit || 5).map(({ score, ...r }) => r), js: sites.slice(0, opts.limit || 4), tokens: toks };
}
module.exports = { locate, parseCss, parseJs, tokensOf, index };
