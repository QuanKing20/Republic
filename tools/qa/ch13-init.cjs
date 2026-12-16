"use strict";
// Trace executed Math.pow and ** operations during newGame for cautious OH/D/301.
// Usage: node ch13-init.cjs trace OUT.json
//        node ch13-init.cjs swap OUT.json REF.json INDEX
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const { ROOT, sha256, runtimeInfo, jsonWrite } = require("./ch13-lib.cjs");
const [mode, out, refFile, indexArg] = process.argv.slice(2);
assert(["trace", "swap"].includes(mode), "trace|swap OUT [REF INDEX]");
const ref = mode === "swap" ? JSON.parse(fs.readFileSync(refFile, "utf8")) : null;
const swapIndex = mode === "swap" ? Number(indexArg) : -1;
if (mode === "swap") assert(Number.isInteger(swapIndex) && swapIndex >= 0, "swap index");
const powers = [], substitutions = [];
const origRun = vm.runInContext;
function measured(site, x, y) {
  const native = Math.pow(x, y);
  let value = native;
  if (ref && powers.length === swapIndex) {
    const row = ref.powers[swapIndex];
    assert.equal(row[0], site, "operand site mismatch at " + swapIndex);
    assert(Object.is(row[1], x) && Object.is(row[2], y), "operand values mismatch at " + swapIndex);
    value = row[3];
    substitutions.push({
      index: swapIndex, site, x, y, otherNative: native, used: value,
      stack: new Error().stack.split("\n").filter(line => /\.js:\d+/.test(line)).slice(0, 8).map(line => line.trim())
    });
  }
  powers.push([site, x, y, value]);
  return value;
}
function instrument(code, file) {
  return code.split("\n").map((line, i) => {
    const site = file + ":" + (i + 1), p = 'measured("' + site + '",';
    let s = line;
    s = s.replaceAll("(z.f/100)**.35", p + "(z.f/100),.35)");
    s = s.replaceAll("z.d**.6", p + "z.d,.6)");
    s = s.replaceAll("Math.max(0,r-x)**1.25", p + "Math.max(0,r-x),1.25)");
    s = s.replaceAll(".5**(qa+1)", p + ".5,(qa+1))");
    s = s.replaceAll(".4**(qa+1)", p + ".4,(qa+1))");
    s = s.replaceAll(".6**(qa+1)", p + ".6,(qa+1))");
    s = s.replaceAll("s.risk**3", p + "s.risk,3)");
    s = s.replaceAll("Math.pow(", p);
    return s;
  }).join("\n");
}
vm.runInContext = function (code, ctx, options) {
  const file = options?.filename || "";
  if (file.endsWith(".js")) {
    ctx.measured = measured;
    code = instrument(code, file);
  }
  return origRun.call(vm, code, ctx, options);
};
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
const S = STRATEGIES.cautious;
const bot = new Bot({ st: "OH", pt: "D", sd: 301, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: "ch13-init", controlled: S.controlled });
assert.deepEqual(bot.errors, [], "newGame errors");
const save = bot.g.run("saveText()");
const parsed = JSON.parse(save);
const sites = {};
for (const row of powers) sites[row[0]] = (sites[row[0]] || 0) + 1;
jsonWrite(path.resolve(out), {
  ...runtimeInfo(), mode, swapIndex: mode === "swap" ? swapIndex : null,
  save: save, saveHash: sha256(save), saveChars: save.length,
  ledger: parsed.G.S.VT.ec.led, R: bot.g.run("R"),
  powers, powerCount: powers.length, sites, substitutions
});
