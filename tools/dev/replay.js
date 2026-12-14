"use strict";
// Deterministic replay adapter for Republic. Boots the real game scripts in an isolated context, runs a named action
// sequence, and returns a stable failure signature (or null). Every run starts from a fresh context, so a sequence that
// fails twice with the same signature is reproducible. Uses the game's own index.html load order, never a private copy.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), crypto = require("node:crypto"), os = require("node:os");
const { execFileSync } = require("node:child_process");

function scriptOrder(root) {
  const p = path.join(root, "index.html");
  if (!fs.existsSync(p)) return [];
  return [...fs.readFileSync(p, "utf8").matchAll(/<script[^>]+src="([^"]+\.js)"/g)].map(m => m[1]);
}

function styleObj(backing) {
  const s = backing || {};
  s.setProperty = (k, v) => { s[k] = String(v); };
  s.removeProperty = k => { delete s[k]; };
  s.getPropertyValue = k => (k in s ? s[k] : "");
  return s;
}
function classList() { const set = new Set(); return { add: (...c) => c.forEach(x => set.add(x)), remove: (...c) => c.forEach(x => set.delete(x)), toggle: (c, on) => (on === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : on ? set.add(c) : set.delete(c)), contains: c => set.has(c) }; }
function fakeDom() {
  const els = {};
  const el = id => els[id] || (els[id] = { id, value: "", innerHTML: "", textContent: "", checked: false, disabled: false, style: styleObj(), dataset: {}, classList: classList(), appendChild() {}, removeChild() {}, prepend() {}, insertBefore() {}, remove() {}, setAttribute() {}, getAttribute: () => null, removeAttribute() {}, addEventListener() {}, focus() {}, blur() {}, click() {}, scrollIntoView() {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }) });
  const doc = {
    getElementById: el, querySelector: () => null, querySelectorAll: () => [], createElement: () => el("__new"), createTextNode: () => ({}), createDocumentFragment: () => el("__frag"),
    addEventListener() {}, removeEventListener() {}, body: Object.assign(el("__body"), { style: styleObj() }),
    documentElement: Object.assign(el("__html"), { style: styleObj() }), head: el("__head"),
  };
  return { els, el, doc };
}

function boot(root) {
  const t0 = process.hrtime.bigint();
  const order = scriptOrder(root), { els, el, doc } = fakeDom(), store = {};
  const ctx = vm.createContext({
    document: doc, console, Date, Math, JSON, structuredClone, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { href: "file:///index.html", search: "", hash: "" }, navigator: { userAgent: "replay", language: "en-US", clipboard: { writeText: async () => {} } },
    setTimeout: (f) => { if (typeof f === "function") f(); return 0; }, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: f => { f(0); return 0; },
    addEventListener() {}, removeEventListener() {}, alert() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => "" }), Image: function () { this.onload = null; this.onerror = null; },
    URLSearchParams, URL, TextEncoder, TextDecoder, Blob: function () {}, File: function () {}, FormData: function () {},
    indexedDB: { open: () => ({ onsuccess: null, onerror: null, onupgradeneeded: null }) }, crypto: { randomUUID: () => "replay-uuid", getRandomValues: a => a },
  });
  // The game expects a browser window object; the context global is the window, as it is in a classic script page.
  vm.runInContext(`var window=globalThis,self=globalThis;globalThis.innerWidth=1440;globalThis.innerHeight=900;globalThis.scrollX=0;globalThis.scrollY=0;` +
    `window.scrollTo=function(){};window.addEventListener=function(){};window.removeEventListener=function(){};` +
    `window.matchMedia=function(){return{matches:false,addEventListener:function(){},removeEventListener:function(){}}};` +
    `window.getComputedStyle=function(){return{getPropertyValue:function(){return""},setProperty:function(){}}};`, ctx, { filename: "replay-window.js" });
  const missing = [], loaded = [];
  for (const rel of order) {
    const p = path.join(root, rel);
    if (!fs.existsSync(p)) { missing.push(rel); continue; }
    vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: rel });
    loaded.push(rel);
  }
  const run = code => vm.runInContext(code, ctx);
  return { ctx, run, els, el, order, loaded, missing, bootMs: Number(process.hrtime.bigint() - t0) / 1e6 };
}

// A signature must be identical across runs and across checkouts of the same revision: numbers of 4+ digits become #,
// absolute paths are reduced to their repository-relative tail, and only the first stack frame is kept.
function normalizeSignature(raw) {
  return String(raw).replace(/\r/g, "").replace(/[A-Za-z]:[\\/][^\s)]*[\\/]([^\s):]+:\d+:\d+)/g, "$1")
    .replace(/\(([^()\s]+:\d+:\d+)\)/g, "$1").replace(/\b\d{4,}\b/g, "#").replace(/\s+/g, " ").trim().slice(0, 240);
}
function signatureOfError(e) {
  const name = (e && e.name) || "Error", msg = (e && e.message) || String(e);
  const frame = (e && e.stack || "").split("\n").find(l => /:\d+/.test(l) && !/replay\.js/.test(l)) || "";
  return normalizeSignature(`ERR:${name}:${msg} ${frame.replace(/^\s*at\s+/, "@")}`);
}

// runs a scenario: fresh context per run, steps executed in order, expect returns null on success or a signature string
function runSequence(scenario, { root, stepIds } = {}) {
  const g = boot(root), ids = stepIds || scenario.steps.map(s => s.id), byId = new Map(scenario.steps.map(s => [s.id, s]));
  const executed = [];
  try {
    for (const id of ids) {
      const step = byId.get(id);
      if (!step) throw new Error(`unknown step ${id}`);
      g.run(step.run); executed.push(id);
    }
    const raw = scenario.expect ? g.run(scenario.expect) : null;
    if (raw !== null && typeof raw !== "string") throw new Error("expect must return a string or null");
    return { signature: raw === null ? null : normalizeSignature(raw), executed, bootMs: g.bootMs, missing: g.missing };
  } catch (e) {
    return { signature: signatureOfError(e), executed, bootMs: g.bootMs, missing: g.missing, threw: true };
  }
}

// Hash the sources actually executed, not the checkout: a materialised historical tree is not a git worktree.
function srcHash(root) {
  const dir = path.join(root, "src"), files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".js")).sort() : [];
  const h = crypto.createHash("sha256");
  for (const f of files) { h.update("src/" + f); h.update(fs.readFileSync(path.join(dir, f))); }
  return h.digest("hex").slice(0, 20);
}
function revision(root) {
  try { return execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); }
  catch { const stamp = path.join(root, ".replay-rev"); return fs.existsSync(stamp) ? fs.readFileSync(stamp, "utf8").trim() : "unknown"; }
}

// Verifies that a sequence fails the same way twice; the second run is the reproducibility check, not a retry.
function capture(scenario, { root }) {
  const first = runSequence(scenario, { root }), second = runSequence(scenario, { root });
  return {
    scenario: scenario.id, title: scenario.title, class: scenario.class, revision: revision(root), node: process.version, platform: os.platform(),
    srcHash: srcHash(root), signature: first.signature, stable: first.signature !== null && first.signature === second.signature,
    runs: 2, bootMs: +((first.bootMs + second.bootMs) / 2).toFixed(1), steps: scenario.steps.length, missing: first.missing,
  };
}

// Materialises an older revision's index.html and src/ into a temporary tree, so a defect can be replayed on the
// sources that actually had it. Returns { root, cleanup }.
function materialize(root, rev) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rep-replay-"));
  const files = execFileSync("git", ["ls-tree", "-r", "--name-only", rev, "--", "index.html", "src"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
  if (!files.length) throw new Error(`revision ${rev} has no index.html/src`);
  for (const f of files) {
    const target = path.join(dir, f); fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, execFileSync("git", ["show", `${rev}:${f}`], { cwd: root, maxBuffer: 64 * 1024 * 1024 }));
  }
  fs.writeFileSync(path.join(dir, ".replay-rev"), rev);
  return { root: dir, cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

module.exports = { boot, runSequence, capture, materialize, normalizeSignature, signatureOfError, scriptOrder, revision, srcHash };
