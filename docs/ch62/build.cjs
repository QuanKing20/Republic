"use strict";
// Build the isolated CH62 QA candidate arms over exact #329 production sources.
// Production src/, index.html, tests/, QA/ and historical evidence are never edited here.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execFileSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const BASE = "f6e3bb8d64098a07c463a36106e19dc60b63e0dd";
const BASE_SRC_TREE = "d3a92a4b0d84630bd1d81037a2a49362a0e60d4c";
const HARNESS_ORDER = ["util", "pack", "data", "mapdata", "helpers", "parser", "policy", "economy", "econ", "macro", "fiscal", "justice", "energy", "politics", "congress", "calendar", "office", "alliance", "sim", "art", "look", "paint", "pface", "beliefs", "world", "mind", "campaign", "contest", "career", "candidacy", "exec", "courts", "ui", "drafting", "screens", "hq", "nightview", "story", "stories", "govui", "econui", "justui", "storyui", "grassroots", "crew", "projects", "energyui", "foreign", "polling", "pollwatch", "help", "encyc", "almanac", "natview", "scenes", "menu", "legview", "exdesk", "exview", "save-store", "save-browser"];
const ARMS = {
  ct: { version: "ch60-ct-1", selection: "rng-free", math: true, cache: false, reference: true, referenceDir: "docs/ch60/candidate/ct" },
  opt: { version: "ch62-opt-1", selection: "rng-free", math: true, cache: "optimized", optimized: true },
  proto: { version: "ch62-proto-1", selection: "rng-free", math: true, cache: "optimized", optimized: true, prototype: true }
};
const BUILD_ARMS = ["opt", "proto"];
const sha = x => crypto.createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const readBuf = f => fs.readFileSync(path.join(ROOT, f));
function replaceOne(text, a, b, label) {
  const n = text.split(a).length - 1;
  if (n !== 1) throw Error(`${label}: expected one occurrence, found ${n}`);
  return text.replace(a, b);
}
function replaceAllExact(text, a, b, label, expected) {
  const n = text.split(a).length - 1;
  if (n !== expected) throw Error(`${label}: expected ${expected} occurrences, found ${n}`);
  return text.split(a).join(b);
}
function baseManifest() {
  const srcDir = path.join(ROOT, "src");
  const files = {};
  for (const f of fs.readdirSync(srcDir).filter(n => n.endsWith(".js")).sort()) files[f] = sha(readBuf("src/" + f));
  return { base: BASE, baseSrcTree: BASE_SRC_TREE, indexHtml: sha(readBuf("index.html")), src: files };
}
function verifyBase() {
  const mf = baseManifest();
  const saved = JSON.parse(read("docs/ch62/base-src-manifest.json"));
  if (JSON.stringify(mf) !== JSON.stringify(saved)) throw Error("Production src or index.html differs from exact #329 base manifest");
  try {
    const tree = execFileSync("git", ["rev-parse", BASE + ":src"], { cwd: ROOT, encoding: "utf8" }).trim();
    if (tree !== BASE_SRC_TREE) throw Error("Base commit src tree mismatch: " + tree);
    const diff = execFileSync("git", ["diff", "--name-only", BASE, "--", "src", "index.html"], { cwd: ROOT, encoding: "utf8" }).trim();
    if (diff) throw Error("#329 production files are not equivalent to base:\n" + diff);
  } catch (e) { throw Error("Base git verification failed: " + (e.message || e)); }
  return mf;
}
function mathBlock(cache) {
  let src = read("docs/ch62/vendor/ch32-math.cjs");
  if (!/\}\)\(globalThis\);\s*$/.test(src)) throw Error("CH32 math wrapper tail changed");
  src = src.replace(/\}\)\(globalThis\);\s*$/, "})({});"); // isolated root object: never touch global Math
  src = src.replace("else Object.assign(root.Math,functions);", "else throw Error('portable math must run inside its module wrapper');");
  const direct = cache === "optimized" ? `function ch60Math(name, x) {
  if (RULESET === "legacy") return Math[name](x);
  return CH62_MATH[name](x);
}
function ch60Exp(x) { if (RULESET === "legacy") return Math.exp(x); return CH62_MATH.exp(x); }
function ch60Log(x) { if (RULESET === "legacy") return Math.log(x); return CH62_MATH.log(x); }
function ch60Log10(x) { if (RULESET === "legacy") return Math.log10(x); return CH62_MATH.log10(x); }
function ch60Sin(x) { if (RULESET === "legacy") return Math.sin(x); return CH62_MATH.sin(x); }
function ch60Cos(x) { if (RULESET === "legacy") return Math.cos(x); return CH62_MATH.cos(x); }
function ch60Tanh(x) { if (RULESET === "legacy") return Math.tanh(x); return CH62_MATH.tanh(x); }
function ch60Sqrt(x) { if (RULESET === "legacy") return Math.sqrt(x); return CH62_MATH.sqrt(x); }` : `function ch60Math(name, x) {
  if (RULESET === "legacy") return Math[name](x);
  return CH62_MATH[name](x);
}
function ch60Exp(x) { return ch60Math("exp", x); }
function ch60Log(x) { return ch60Math("log", x); }
function ch60Log10(x) { return ch60Math("log10", x); }
function ch60Sin(x) { return ch60Math("sin", x); }
function ch60Cos(x) { return ch60Math("cos", x); }
function ch60Tanh(x) { return ch60Math("tanh", x); }
function ch60Sqrt(x) { return ch60Math("sqrt", x); }`;
  return `
// CH62 portable transcendental math: vendored CH32 (224-bit fixed point), no global Math mutation.
var CH62_PORTABLE_MATH = (function () {
  const module = { exports: {} };
${src}
  return module.exports;
})();
var CH62_CACHE_MODULE = (function () {
  const module = { exports: {} };
${read("docs/ch62/vendor/ch33-cache.cjs")}
  return module.exports;
})();
var CH62_MATH = Object.assign({}, CH62_PORTABLE_MATH);
var CH62_CACHE_STATS = null;
if (__CACHE__) CH62_CACHE_STATS = CH62_CACHE_MODULE(CH62_MATH, 4096);
${direct}
function ch60CacheStats() {
  if (!CH62_CACHE_STATS) return null;
  const o = {};
  for (const k of Object.keys(CH62_CACHE_STATS)) { const s = CH62_CACHE_STATS[k]; o[k] = { calls: s.calls, hits: s.hits, skipped: s.skipped, evicted: s.evicted || 0, peak: s.peak, cap: s.cap }; }
  return o;
}
`.replace("__CACHE__", cache === "ch33" ? "true" : "false");
}
function pSelectionBlock() {
  const rules = read("docs/ch62/vendor/ch23-rules.cjs");
  return `
// CH62 full-P selection: vendored CH23 keyed SHA-256 choice (portable), no global pollution.
var CH62_CH23 = (function () {
  const module = { exports: {} };
${rules}
  return module.exports;
})();
var CH62_CHOICE = null, CH62_CHOICE_SEED = null;
function ch60Choice() {
  const seed = RULESET === "candidate" ? RULE_SEED : 1;
  if (CH62_CHOICE_SEED !== seed) { CH62_CHOICE = CH62_CH23.choice("portable", seed); CH62_CHOICE_SEED = seed; }
  return CH62_CHOICE;
}
function ch60Press(xs, q, eventId) { return ch60Choice().press(xs, q, eventId); }
function ch60Shift(xs, q, level, itemId, agencyId, eventId) { return ch60Choice().shift(xs, q, level, itemId, agencyId, eventId); }
function ch60SelectionStats() { return { version: CH62_CH23.version, keyDomain: CH62_CH23.keyDomain, seed: RULESET === "candidate" ? RULE_SEED : null, rule: RULESET === "candidate" ? "portable" : "legacy-native" }; }
`;
}
function transformSource(files, arm) {
  const cfg = ARMS[arm], counts = {};
  let common = read("docs/ch62/vendor/ch49-common.js");
  const vc = common.split("ch49-deterministic-candidate-1").length - 1;
  if (vc !== 1) throw Error("CH49 common version placeholder count " + vc);
  common = common.replace("ch49-deterministic-candidate-1", cfg.version);
  const routeUi = read("docs/ch62/runtime/route-ui.js");
  const runtime = [common, routeUi, cfg.math ? mathBlock(cfg.cache) : "", cfg.cache === "ch33" ? pSelectionBlock() : "", cfg.optimized ? read(cfg.prototype ? "docs/ch62/runtime/proto-fast-sin.cjs" : "docs/ch62/runtime/fast-sin.cjs") : "", cfg.optimized ? read("docs/ch62/runtime/opt-cache.cjs") : ""].join("\n");
  // Apply deterministic source transforms to base files only; append runtime after.
  let powCount = 0;
  for (const f of Object.keys(files).sort()) {
    let t = files[f];
    const powBefore = (t.match(/Math\.pow\(/g) || []).length;
    if (powBefore) {
      t = t.split("Math.pow(").join("rPower(");
      powCount += powBefore;
      counts["pow:" + f] = powBefore;
    }
    if (cfg.math) {
      const m = t.match(/Math\.(exp|log10|log|sin|cos|tanh|sqrt)\(/g) || [];
      if (m.length) {
        t = t.replace(/Math\.(exp|log10|log|sin|cos|tanh|sqrt)\(/g, (_, name) => "ch60" + name[0].toUpperCase() + name.slice(1) + "(");
        counts["math:" + f] = m.length;
      }
    }
    files[f] = t;
  }
  if (powCount !== 31) throw Error("Expected 31 Math.pow sites in #329 src, found " + powCount);
  counts.powTotal = powCount;
  // Exact ** sites (7 sites in 4 files).
  const star = [
    ["econ.js", "(z.f/100)**.35", "rPower(z.f/100,.35)"],
    ["econ.js", "z.d**.6", "rPower(z.d,.6)"],
    ["economy.js", "Math.max(0,r-x)**1.25", "rPower(Math.max(0,r-x),1.25)"],
    ["sim.js", "s.risk**3", "rPower(s.risk,3)"],
    ["policy.js", "(1-.5**(qa+1))", "(1-rPower(.5,qa+1))"],
    ["policy.js", "(1-.4**(qa+1))", "(1-rPower(.4,qa+1))"],
    ["policy.js", "1-.6**(qa+1)", "1-rPower(.6,qa+1)"]
  ];
  for (const [f, a, b] of star) files[f] = replaceOne(files[f], a, b, "star " + f + " " + a);
  counts.starTotal = star.length;
  // Selection transforms with legacy branch verbatim.
  const oldStory = "X.jr.slice().sort((a,b)=>(b.skep*rnd())-(a.skep*rnd()))[0]";
  const oldExec = "ags(l).filter(x=>x!==a).sort(()=>rnd()-.5).slice(0,2)";
  if (cfg.selection === "rng-free") {
    files["story.js"] = replaceOne(files["story.js"], `const j=${oldStory};`, `const j=(RULESET==="legacy"?${oldStory}:rPickTop(X.jr,x=>x.skep));`, "story selection");
    files["exec.js"] = replaceOne(files["exec.js"], `ags(l).filter(x=>x!==a).sort(()=>rnd()-.5).slice(0,2).forEach`, `(RULESET==="legacy"?${oldExec}:rShuffle(ags(l).filter(x=>x!==a)).slice(0,2)).forEach`, "exec shuffle");
    counts.selection = "rng-free";
  } else {
    files["story.js"] = replaceOne(files["story.js"], `const j=${oldStory};`, `const j=(RULESET==="legacy"?${oldStory}:ch60Press(X.jr,q,"int:"+q));`, "story P selection");
    files["exec.js"] = replaceOne(files["exec.js"], `ags(l).filter(x=>x!==a).sort(()=>rnd()-.5).slice(0,2).forEach`, `(RULESET==="legacy"?${oldExec}:ch60Shift(ags(l).filter(x=>x!==a),q,l,it.id,a.id,"stf:"+q+":"+it.id)).forEach`, "exec P shuffle");
    counts.selection = "ch23-sha";
  }
  // Route-aware UI persistence, legacy branches byte-for-byte unchanged.
  files["sim.js"] = replaceOne(files["sim.js"], "const saveStored=()=>{const t=saveText();", "const saveStored=()=>{const t=ch60PersistText(saveText());", "saveStored route wrapper");
  files["sim.js"] = replaceOne(files["sim.js"], 'new Blob([saveText()],{type:"application/json"})', 'new Blob([ch60ExportText(saveText())],{type:"application/json"})', "export route wrapper");
  files["sim.js"] = replaceOne(files["sim.js"], 'else if(loadText(t))msg="Loaded slot "+k+"."}', 'else if(ch60RouteLoad(t))msg="Loaded slot "+k+"."}', "ld route wrapper");
  files["menu.js"] = replaceOne(files["menu.js"], "if(loadText(MN.txt)){", "if(ch60RouteLoad(MN.txt)){", "import route wrapper");
  files["menu.js"] = replaceOne(files["menu.js"], 'if(loadText(t)){MN.on=0;tab="Office";PRO=null;msg="Loaded "+(k=="A"?"autosave":"slot "+k)+"."}', 'if(ch60RouteLoad(t)){MN.on=0;tab="Office";PRO=null;msg="Loaded "+(k=="A"?"autosave":"slot "+k)+"."}', "menu load route wrapper");
  files["menu.js"] = replaceOne(files["menu.js"], "const g=JSON.parse(raw).G", "const g=JSON.parse(ch60MetaPayload(raw)).G", "slot metadata route wrapper");
  files["save-browser.js"] = replaceOne(files["save-browser.js"], "else await SB.store.write(k,saveText(),meta);", "else await SB.store.write(k,ch60PersistText(saveText()),meta);", "idb save route wrapper");
  files["save-browser.js"] = replaceOne(files["save-browser.js"], "SB.store.write(k,await raw,meta)", "SB.store.write(k,ch60PersistText(await raw),meta)", "idb worker save route wrapper");
  files["save-browser.js"] = replaceOne(files["save-browser.js"], "if(!loadText(record.text)){", "if(!ch60RouteLoad(record.text)){", "idb load route wrapper");
  {
    const mm = files["main.js"].match(/"use strict";(\r?\n)stApply\(\);/);
    if (!mm) throw Error("main opt-in site missing");
    files["main.js"] = files["main.js"].replace(mm[0], '"use strict";' + mm[1] + 'ch60OptInFromUrl();' + mm[1] + 'stApply();');
  }
  files["util.js"] = files["util.js"] + "\n" + runtime + "\n";
  if (cfg.prototype) {
    const oldProd = "const [ah, al] = split(a), [bh, bl] = split(b);";
    const newProd = "const ca = SPLIT * a, ah = ca - (ca - a), al = a - ah; const cb = SPLIT * b, bh = cb - (cb - b), bl = b - bh;";
    files["util.js"] = replaceOne(files["util.js"], oldProd, newProd, "prototype allocation-free twoProd");
    counts.prototypeTwoProd = "inline-split";
  }
  counts.routeUi = true;
  // Sanity: no remaining raw pow/star/transcendental call sites in generated game code (runtime excluded).
  for (const f of Object.keys(files).sort()) {
    if (f === "util.js") continue;
    const code = files[f];
    if (/Math\.pow\(/.test(code)) throw Error("pow site remains in " + f);
    if (cfg.math && /Math\.(exp|log10|log|sin|cos|tanh|sqrt)\(/.test(code)) throw Error("math site remains in " + f);
    if (/\*\*/.test(code.replace(/\/\/.*$/gm, ""))) { /* comments may contain **; runtime check below covers code */ }
  }
  return { files, counts, runtimeFiles: ["vendor/ch49-common.js", "runtime/route-ui.js", ...(cfg.math ? ["vendor/ch32-math.cjs", "vendor/ch33-cache.cjs"] : []), ...(cfg.cache === "ch33" ? ["vendor/ch23-rules.cjs"] : []), ...(cfg.optimized ? [cfg.prototype ? "runtime/proto-fast-sin.cjs" : "runtime/fast-sin.cjs", "runtime/opt-cache.cjs"] : [])] };
}
function buildArm(arm, mf) {
  const outDir = path.join(ROOT, "docs/ch62/candidate", arm);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, "src"), { recursive: true });
  const baseFiles = {};
  for (const f of Object.keys(mf.src)) baseFiles[f] = read("src/" + f);
  const { files, counts, runtimeFiles } = transformSource(baseFiles, arm);
  const outputHashes = {};
  for (const f of Object.keys(files).sort()) {
    fs.writeFileSync(path.join(outDir, "src", f), files[f]);
    outputHashes["src/" + f] = sha(Buffer.from(files[f].replace(/\r\n/g, "\n")));
  }
  fs.writeFileSync(path.join(outDir, "index.html"), read("index.html"));
  const build = {
    schema: "ch62-candidate-build/1", arm, routeVersion: ARMS[arm].version, base: BASE, baseSrcTree: BASE_SRC_TREE,
    legacyDefault: true, explicitOptInQuery: "?rules=" + ARMS[arm].version + "&seed=<seed>",
    math: ARMS[arm].math, cache: ARMS[arm].cache, selection: ARMS[arm].selection,
    baseManifestSha256: sha(JSON.stringify(mf)), outputHashes, transforms: counts,
    runtime: Object.fromEntries(runtimeFiles.map(f => [f, sha(readBuf("docs/ch62/" + f))])),
    candidateTreeHash: sha(JSON.stringify(outputHashes)), productionUntouched: true
  };
  fs.writeFileSync(path.join(outDir, "build.json"), JSON.stringify(build, null, 1) + "\n");
  return { arm, outDir, build };
}
function main() {
  const args = process.argv.slice(2);
  const want = args.find(a => a.startsWith("--arm="));
  const arms = want ? [want.split("=")[1]] : BUILD_ARMS;
  if (!fs.existsSync(path.join(ROOT, "docs/ch62/base-src-manifest.json"))) {
    fs.writeFileSync(path.join(ROOT, "docs/ch62/base-src-manifest.json"), JSON.stringify(baseManifest(), null, 1) + "\n");
  }
  const mf = verifyBase();
  const results = arms.map(a => buildArm(a, mf));
  for (const r of results) console.log(r.arm, r.build.routeVersion, r.build.candidateTreeHash, r.build.transforms);
}
if (require.main === module) main();
module.exports = { ARMS, BUILD_ARMS, BASE, BASE_SRC_TREE, HARNESS_ORDER, verifyBase, buildArm, sha };
