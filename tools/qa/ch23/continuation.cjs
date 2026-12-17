"use strict";
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const rules = require("./rules.cjs"), adapter = require("./adapter.cjs");
const harness = require("../../../tests/harness"), load = harness.load;
const [mode, dir, out] = process.argv.slice(2);
if (!mode || !dir || !out) throw Error("usage: node continuation.cjs make DIR OUT | resume DIR OUT");
const seed = 91733, Q = 14, FILES = ["rules.cjs", "adapter.cjs", "continuation.cjs"];
const implementation = hash(JSON.stringify(FILES.map(f => fs.readFileSync(path.join(__dirname, f), "utf8").replaceAll("\r\n", "\n"))));
function verify(bytes, metaText, receipt) {
  if (typeof metaText !== "string" || hash(metaText) !== receipt) throw Error("missing or changed receipt");
  const meta = JSON.parse(metaText);
  if (meta.contract !== "ch23" || meta.id !== "portable/2" || meta.seed !== seed || meta.base !== "289f388e8ce697a27a31bb7e36d9696362cd54df") throw Error("wrong metadata");
  if (meta.runtime !== null) throw Error("portable rule must not record host runtime");
  if (meta.implementation !== implementation) throw Error("wrong implementation");
  const expect = JSON.stringify({ contract: "ch23", id: "portable/2", seed, base: meta.base, implementation, runtime: null, sha256: hash(bytes) });
  if (expect !== metaText) throw Error("wrong bytes");
  return meta;
}
function game(rule, s) {
  const g = adapter.create(rule, s, load);
  g.run("newGame(__qaData)", { st: "OH", pt: "D", sd: s, start: "office", nm: "Lab" });
  g.run("render=()=>{}");
  return g;
}
function next(g) {
  const trace = [];
  for (let i = 0; i < 3; i++) {
    g.run("tick(1)");
    const t = g.run("saveText()");
    trace.push({ q: g.run("G.n.q"), hash: hash(t), main: g.run("R"), story: g.run("G.sx.r"), length: t.length });
  }
  return trace;
}
if (mode === "make") {
  fs.mkdirSync(dir, { recursive: true });
  const g = game("portable", seed);
  g.run("for(let n=0;n<14;n++)tick(1)");
  if (g.run("G.n.q") !== Q) throw Error("not Q14");
  const bytes = g.run("saveText()");
  const metaText = JSON.stringify({ contract: "ch23", id: "portable/2", seed, base: "289f388e8ce697a27a31bb7e36d9696362cd54df", implementation, runtime: null, sha256: hash(bytes) });
  const receipt = hash(metaText);
  fs.writeFileSync(path.join(dir, "save.json"), bytes, { flag: "wx" });
  fs.writeFileSync(path.join(dir, "meta.json"), metaText, { flag: "wx" });
  fs.writeFileSync(path.join(dir, "receipt.txt"), receipt, { flag: "wx" });
  const direct = next(g);
  if (fs.readFileSync(path.join(dir, "save.json"), "utf8") !== bytes) throw Error("source changed");
  const result = { mode, node: process.version, seed, q: Q, saveHash: hash(bytes), saveLength: bytes.length, receipt, implementation, runtime: null, direct };
  fs.writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
  console.log("make", process.version, result.saveHash.slice(0, 12), direct.map(x => x.hash.slice(0, 8)).join(","));
} else if (mode === "resume") {
  const source = JSON.parse(fs.readFileSync(path.join(dir, "make.json"), "utf8"));
  const bytes = fs.readFileSync(path.join(dir, "save.json"), "utf8");
  const metaText = fs.readFileSync(path.join(dir, "meta.json"), "utf8");
  const receipt = fs.readFileSync(path.join(dir, "receipt.txt"), "utf8").trim();
  const tampered = bytes + " ";
  let tamperRefused = false;
  try { verify(tampered, metaText, receipt); } catch (e) { tamperRefused = /wrong bytes/.test(e.message); }
  verify(bytes, metaText, receipt);
  const g = adapter.create("portable", seed, load);
  g.run("render=()=>{}");
  if (!g.run("loadText(__qaData)", bytes)) throw Error("loadText rejected");
  const loadedExact = g.run("saveText()") === bytes;
  if (!loadedExact) throw Error("save bytes changed on load");
  const continued = next(g);
  const matchesDirect = JSON.stringify(continued) === JSON.stringify(source.direct);
  const result = { mode, node: process.version, sourceNode: source.node, saveHash: hash(bytes), loadedExact, tamperRefused, matchesDirect, continued, direct: source.direct };
  fs.writeFileSync(out, JSON.stringify(result, null, 1) + "\n");
  console.log("resume", process.version, "from", source.node, "exact", loadedExact, "matches", matchesDirect, "tamperRefused", tamperRefused);
} else throw Error("unknown mode");
