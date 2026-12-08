"use strict";
// Determinism and save integrity as whole-run properties (they cannot be seen in a single snapshot).
const { Bot } = require("./bot");
const { STRATEGIES } = require("./strategies");
const { load } = require("../../../tests/harness.js");
const crypto = require("node:crypto");
const h = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);
const mkF = (check, sev, title, expect, actual, spec, src, fix) => ({ check, key: check + ":" + (spec.id || ""), system: "saves", sev, title, expect, actual, src, fix, cfg: spec, q: null, label: spec.label || "", extra: null });
const firstDiff = (a, b) => { let i = 0; const n = Math.min(a.length, b.length); while (i < n && a[i] === b[i]) i++; return `...${a.slice(Math.max(0, i - 60), i + 40)} | vs | ${b.slice(Math.max(0, i - 60), i + 40)}`; };

function play(spec, quarters) {
  const S = STRATEGIES[spec.strategy], bot = new Bot({ st: spec.st, pt: spec.pt, sd: spec.sd, start: S.start, se: S.se || "comp" }, { label: "det", controlled: S.controlled });
  if (S.setup) S.setup(bot);
  for (let i = 0; i < quarters && !bot.crashed; i++) { try { S.quarter(bot, i); } catch (e) { bot.exception("strategy", e); } bot.tick(); }
  return bot;
}

/** 1. Same seed + same actions = same game. 2. Saving and loading mid-run must not change what happens next. */
function determinism(spec) {
  const out = [], Q = spec.quarters || 12, cfg = { strategy: spec.strategy || "legislator", st: spec.st || "OH", pt: spec.pt || "D", sd: spec.sd || 3, label: "determinism" };
  const a = play(cfg, Q), b = play(cfg, Q);
  const ja = a.g.run("JSON.stringify(G)"), jb = b.g.run("JSON.stringify(G)"), ra = a.g.run("R"), rb = b.g.run("R");
  if (ja !== jb || ra !== rb) out.push(mkF("det.replay", "critical", "Same seed and same actions produced different games", "A seeded game replayed with identical actions is identical (CLAUDE.md: seeded rnd() only).", `states ${h(ja)} vs ${h(jb)}, random state ${ra} vs ${rb}; first difference ${firstDiff(ja, jb)}`, cfg, ["src/util.js:rnd"], "Search for Math.random, Date.now, object-key iteration order or an unseeded generator on the differing path."));
  // fork: original keeps going; a loaded copy must follow the same future (idle ticks so both receive identical inputs)
  const txt = a.g.run("saveText()"), g2 = load(); const ok = g2.run(`loadText(${JSON.stringify(txt)})`);
  if (!ok) { out.push(mkF("det.load", "critical", "A save from this version failed to load", "saveText() output is accepted by loadText().", String(g2.run("msg")), cfg, ["src/sim.js:loadText"], "Run the roundtrip check on this seed.")); return { findings: out, runs: 2 }; }
  g2.run("render=function(){}"); a.g.run("render=function(){}");
  for (let i = 0; i < 6; i++) { try { a.g.run("tick(1)"); g2.run("tick(1)"); } catch (e) { out.push(mkF("det.continue", "high", "Exception while continuing a loaded game", "A loaded game keeps playing.", String(e && e.message), cfg, [], "")); break; } }
  const ca = a.g.run("JSON.stringify(G)"), cb = g2.run("JSON.stringify(G)");
  if (ca !== cb) out.push(mkF("det.continue", "high", "A loaded game drifts from the same game played straight through", "After save + load, the next quarters match the uninterrupted game exactly (DEVELOPMENT.md M14 fix).", `states ${h(ca)} vs ${h(cb)} after 6 quarters; first difference ${firstDiff(ca, cb)}`, cfg, ["src/sim.js:loadText", "src/sim.js:relinkMe"], "Find which field load() rebuilds or leaves out (compare saveText of both at quarter 0 of the fork)."));
  return { findings: out, runs: 2 };
}

/** Migration smoke test: strip what each save version added, load, and keep playing. Synthetic (no archive of real old saves exists). */
function migrations(spec) {
  const out = [], tested = [], cfg = { st: spec.st || "OH", pt: spec.pt || "D", sd: spec.sd || 4, label: "migrations" };
  const bot = play({ ...cfg, strategy: "legislator" }, 6), base = JSON.parse(bot.g.run("saveText()")), ver = base.v;
  const strip = { 10: g => { delete g.cau; }, 9: g => { delete g.cau; delete g.cmo; delete g.sx; }, 8: g => { delete g.cau; delete g.cmo; delete g.sx; delete g.F; delete g.fed; delete g.nrg; for (const id in g.S) delete g.S[id].ec; }, 7: g => { strip[8](g); g.ex = null; g.ct = null; } };
  for (const v of Object.keys(strip).map(Number).filter(v => v < ver).sort((x, y) => y - x)) {
    const old = JSON.parse(JSON.stringify(base)); old.v = v; try { strip[v](old.G); } catch (e) { out.push(mkF("save.migrate", "high", `The version-${v} migration check could not build its old save`, "Every supported old version is exercised.", String(e && e.message), { ...cfg, id: "v" + v }, ["tools/qa/play/determinism.js:migrations"], "Update the strip step for the current save shape; a skipped version is an untested migration.")); continue; }
    tested.push(v);
    const g2 = load(); let ok = false, err = "";
    try { ok = g2.run(`loadText(${JSON.stringify(JSON.stringify(old))})`); if (!ok) err = String(g2.run("msg")); } catch (e) { err = "threw " + e.message; }
    if (!ok) { out.push(mkF("save.migrate", "high", `A version-${v} save no longer loads`, "Existing saves keep loading (MIGR chain).", err, { ...cfg, id: "v" + v }, ["src/sim.js:migrate", "src/sim.js:MIGR"], "Add or repair MIGR[" + v + "] and its test.")); continue; }
    try { g2.run("render=function(){}"); for (let i = 0; i < 4; i++) g2.run("tick(1)"); } catch (e) { out.push(mkF("save.migrate", "high", `A migrated version-${v} save crashes when played`, "A migrated save plays on.", String(e && e.message) + " " + String(e && e.stack).split("\n")[1], { ...cfg, id: "v" + v }, ["src/sim.js:MIGR"], "Make the migration rebuild every field that later code reads.")); }
  }
  return { findings: out, runs: 1, tested };
}
module.exports = { determinism, migrations };
