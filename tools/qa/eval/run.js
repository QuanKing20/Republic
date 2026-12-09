#!/usr/bin/env node
"use strict";
// Independent evaluation of the design-intelligence detectors and judges.   node tools/qa/eval/run.js <command> [--options]
//   selftest                          prove the evaluator separates good judges from bad ones (synthetic world, simulated judges)
//   mutation --state=ID --out=DIR     inject defects and legitimate variations into real screens of one unseen state (see states.js); --root=CHECKOUT
//   heldout --out=DIR --ledger=FILE [--salt=v1]   score the sealed held-out corpus (refused if the set was already scored against another detector revision)
//   pairs-build --out=DIR [--states=a,b] [--tabs=a,b] [--salt=s]   build a blind pairwise benchmark from real unseen screens (clean vs injected defect, identical, legit, known-good, ambiguous)
//   pairs --dir=DIR --judge=NAME [--repeats=2] [--seed=11]   run one judge over it (simulator | detector | pixel | ollama:<model>) and print the verdict
//   consistency --state=ID --out=DIR   one deviant member vs a whole-group restyle: does a probe separate inconsistency from legitimate difference?
//   summarise --in=DIR                merge the per-state results into one report with intervals
const fs = require("node:fs"), path = require("node:path");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };
const ROOT = path.resolve(arg("root") && arg("root") !== true ? arg("root") : path.join(__dirname, "../../.."));
const cmd = process.argv.slice(2).find(a => !a.startsWith("--"));
(async () => {
  if (cmd === "selftest") {
    const out = path.resolve(arg("out") || path.join(require("os").tmpdir(), "republic-eval-selftest-" + process.pid));
    const r = await require("./selfvalidate").validate(out);
    console.log(JSON.stringify(r, null, 1)); process.exitCode = r.rows.find(x => x.judge === "oracle").verdict === "reliable-for-triage" && r.rows.filter(x => x.judge !== "oracle" && x.verdict === "reliable-for-triage").length === 0 ? 0 : 1;
  } else if (cmd === "mutation") {
    const meta = await require("./experiment-mutation").run({ root: ROOT, out: path.resolve(arg("out")), stateId: arg("state"), tabs: arg("tabs") ? String(arg("tabs")).split(",") : undefined });
    console.log(JSON.stringify({ state: meta.stateId, screens: meta.screens.length, errors: meta.errors.length }));
  } else if (cmd === "heldout") {
    const r = await require("./experiment-heldout").run({ root: ROOT, out: path.resolve(arg("out")), salt: arg("salt") || "v1", perFamily: +arg("per-family") || 24, ledger: path.resolve(arg("ledger")), families: arg("families") ? String(arg("families")).split(",") : undefined });
    console.log(JSON.stringify(r.summary.headline, null, 1)); console.log("invalid labels:", r.summary.invalid.length);
  } else if (cmd === "pairs-build") {
    const r = await require("./experiment-pairs").build({ root: ROOT, out: path.resolve(arg("out")), states: arg("states") ? String(arg("states")).split(",") : undefined, tabs: arg("tabs") ? String(arg("tabs")).split(",") : undefined, salt: arg("salt") || undefined });
    console.log(JSON.stringify(r, null, 1));
  } else if (cmd === "pairs") {
    const r = await require("./experiment-pairs").evaluate({ root: ROOT, dir: path.resolve(arg("dir")), judgeName: arg("judge"), seed: +arg("seed") || 11, repeats: +arg("repeats") || 2 });
    console.log(JSON.stringify(r, null, 1));
  } else if (cmd === "consistency") {
    await require("./experiment-consistency").run({ root: ROOT, out: path.resolve(arg("out")), stateId: arg("state") }); console.log("done", arg("state"));
  } else if (cmd === "summarise-consistency") {
    const dir = path.resolve(arg("in")), C = require("./consistency");
    console.log(JSON.stringify(C.summarise(fs.readdirSync(dir).filter(f => f.endsWith(".jsonl")).flatMap(f => fs.readFileSync(path.join(dir, f), "utf8").trim().split("\n").map(JSON.parse))), null, 1));
  } else if (cmd === "summarise") {
    const dir = path.resolve(arg("in")), M = require("./mutate");
    const records = fs.readdirSync(dir).filter(f => f.endsWith(".jsonl")).flatMap(f => fs.readFileSync(path.join(dir, f), "utf8").trim().split("\n").map(JSON.parse));
    console.log(JSON.stringify({ trials: records.length, ...M.summarise(records) }, null, 1));
  } else { console.log("usage: node tools/qa/eval/run.js selftest | mutation --state=ID --out=DIR | summarise --in=DIR"); process.exitCode = 2; }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
