#!/usr/bin/env node
"use strict";
// Runtime profile of actual gameplay (desktop readiness, 2026-12-14): one natural career is played quarter by quarter
// and measured at checkpoints, so the cost of a long game is known rather than guessed.
//   node --expose-gc tools/dev/profile-gameplay.js [--q=160] [--strategy=ascender] [--marks=20,40,80,160]
//        [--st=OH] [--pt=D] [--sd=9001] [--reps=8] [--out=qa-report/runtime] [--md=docs/dev-toolkit/runtime-profile.md]
// What is measured at each checkpoint:
//   CPU      - wall time of every tick(1) in the window before the checkpoint (p50/p95/max)
//   RAM      - retained heap after a forced collection, and the JSON size of each top-level part of G
//   autosave - saveText(), saveStored() (packing), unpackText() and loadText() on the quarter's own save
//   render   - every screen rendered `--reps` times through the game's own render(), and the HTML it builds
// The career is driven only through the game's own functions (the same Bot the QA lab uses); nothing edits G.
// Limits: the screens are built against the test harness's fake DOM, so render timing covers the string work and not
// browser layout/paint (tools/dev/profile-browser.js measures that in Chromium). One machine, one Node version.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const ROOT = path.resolve(__dirname, "../..");
const { Bot } = require("../qa/play/bot"), { STRATEGIES } = require("../qa/play/strategies");

const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const Q = +(opt.q || 160), ST = opt.st || "OH", PT = opt.pt || "D", SD = +(opt.sd || 9001), REPS = +(opt.reps || 8), NAME = opt.strategy || "ascender";
const MARKS = String(opt.marks || `20,40,80,${Q}`).split(",").map(Number).filter(n => n > 0 && n <= Q).sort((a, b) => a - b);
const MB = 1048576, gc = global.gc;
if (!gc) { console.error("Run with node --expose-gc so retained memory can be measured after a collection."); process.exit(2); }
const S = STRATEGIES[NAME];
if (!S) { console.error("Unknown strategy " + NAME + ". One of: " + Object.keys(STRATEGIES).join(", ")); process.exit(2); }

const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
const ms = (fn) => { const t = process.hrtime.bigint(); const v = fn(); return [+(Number(process.hrtime.bigint() - t) / 1e6).toFixed(2), v]; };
const mem = () => { gc(); const m = process.memoryUsage(); return { heapMB: +(m.heapUsed / MB).toFixed(1), rssMB: +(m.rss / MB).toFixed(0), externalMB: +(m.external / MB).toFixed(1) }; };

const base = mem();
const b = new Bot({ st: ST, pt: PT, sd: SD, start: S.start, se: S.se || "comp", ...(S.age ? { age: S.age } : {}) }, { label: `profile/${NAME}` });
if (b.dead) { console.error("The career could not start."); process.exit(2); }
const run = (...a) => b.g.run(...a);
const endEl = () => run("(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");

// Per-top-level JSON size of G: the attribution that turns "the save grew" into "this part grew".
const SIZE = "(()=>{const o={};for(const k of Object.keys(G)){let n=-1;try{const v=G[k];n=typeof v==='string'?v.length:JSON.stringify(v).length}catch(e){}o[k]=n}return o})()";
const COUNTS = `(()=>({q:G.n.q,off:G.off,pool:Object.keys(G.pool||{}).length,bills:G.bills.length,done:G.done.length,arch:(G.arch||[]).length,laws:(G.laws||[]).length,snap:(G.snap||[]).length,
 inbox:G.inbox.length,news:G.news.length,dig:(G.dig||[]).length,ob:(G.ob||[]).length,alog:(((G.al||{}).log)||[]).length,lb:Object.values((G.al||{}).lb||{}).reduce((a,x)=>a+(x?x.length:0),0),
 mem:((G.me||{}).mem||[]).length,memAll:Object.values(G.pool||{}).reduce((a,p)=>a+((p.mem||[]).length),0),sx:((((G.sx||{}).st)||[]).length),cau:Object.keys(G.cau||{}).length,
 cases:(((G.ct||{}).cs)||[]).length,orders:(((G.ex||{}).ord)||[]).length,nl:(G.nlaws||[]).length,buzz:(G.buzz||[]).length,crew:(((G.me||{}).crw)||[]).length}))()`;
const TABS = "TABS.map(x=>x[0])";

const rows = [], ticks = [];
let done = 0, crashed = null;
for (const mark of MARKS) {
  while (done < mark) {
    if (b.dead || b.crashed) break;
    try { S.quarter(b, done); } catch (e) { b.exception("strategy", e); break; }
    const [t] = ms(() => b.tick());
    ticks.push(t);
    endEl();
    done++;
  }
  if (b.dead || b.crashed) { crashed = b.crashed ? "a quarter threw inside tick" : "the career failed to start"; break; }
  // ---- autosave and save/load of this exact quarter, through the game's own functions
  const [saveTextMs, raw] = ms(() => run("saveText()"));
  run("var __raw=__qaData", raw);
  const [saveStoredMs, stored] = ms(() => run("saveStored()"));
  run("var __stored=__qaData", stored);
  const [unpackMs] = ms(() => run("unpackText(__stored)"));
  const [loadMs, loaded] = ms(() => run("loadText(__raw)"));
  endEl();
  const round = run("G.n.q");
  const sizes = run(SIZE), counts = run(COUNTS);
  // ---- render every screen through render() itself, then return to the Office screen
  run("render=__qaRender");
  const per = [], labels = run(TABS);
  for (const t of labels) {
    run("(()=>{tab=__qaData;PRO=null;HLP=0;MNU=0})()", t);
    run("render()");
    const [total] = ms(() => run("(()=>{const n=__qaData;for(let i=0;i<n;i++){PRO=null;render()}})()", REPS));
    const bytes = run('($("app").innerHTML||"").length');
    per.push({ tab: t, ms: +(total / REPS).toFixed(2), kb: Math.round(bytes / 1024) });
  }
  run("(()=>{tab='Office';render()})()");
  const m = mem();
  const tickStat = { p50: pct(ticks, .5), p95: pct(ticks, .95), max: +Math.max(...ticks).toFixed(2) };
  const row = { mark, ...m, counts, stateKB: Math.round(String(raw || "").length / 1024),
    saveTextMs, saveStoredMs, unpackMs, loadMs, loaded: loaded === true && round === mark,
    packedKB: Math.round(String(stored || "").length / 1024), packed: String(stored || "").slice(0, 5) === "RPP1:",
    tick: tickStat, ticksN: ticks.length,
    render: per, renderTotalMs: +per.reduce((a, x) => a + x.ms, 0).toFixed(1), renderKB: per.reduce((a, x) => a + x.kb, 0),
    sizes };
  rows.push(row);
  ticks.length = 0;
  run("render=function(){}");
  process.stderr.write(`q${mark}: heap ${m.heapMB} MB, state ${row.stateKB} KB, tick p50 ${tickStat.p50} ms, autosave ${saveStoredMs} ms, load ${loadMs} ms, render ${row.renderTotalMs} ms over ${per.length} screens\n`);
}

// ---- growth attribution: the parts of G that grew between the first and last checkpoint
const grown = [];
if (rows.length > 1) {
  const a = rows[0].sizes, z = rows[rows.length - 1].sizes;
  for (const k of Object.keys(z)) { const d = z[k] - (a[k] || 0); if (d > 2048) grown.push({ part: k, fromKB: Math.round((a[k] || 0) / 1024), toKB: Math.round(z[k] / 1024), deltaKB: Math.round(d / 1024) }); }
  grown.sort((x, y) => y.deltaKB - x.deltaKB);
}
const last = rows[rows.length - 1] || {};
const summary = {
  generatedAt: new Date().toISOString(), node: process.version, platform: process.platform, cores: os.cpus().length, totalMemGB: +(os.totalmem() / 1073741824).toFixed(1),
  career: { strategy: NAME, st: ST, pt: PT, sd: SD, quarters: done, ended: crashed || "ok" }, baseline: base, quartersPlayed: done,
  checkpoints: rows, growth: grown,
  worstScreens: (last.render || []).slice().sort((a, b) => b.ms - a.ms).slice(0, 5),
  limits: [
    "Screens are rendered against the test harness fake DOM: the numbers are the game's own HTML-building work, not browser layout or paint.",
    "Retained heap is measured after a forced collection in one process; RSS includes Node itself and the vm context.",
    "One career, one seed, one machine: numbers move with the Node version and with what the strategy files and committees add.",
    "loadText() is timed on the quarter's own save and its result is checked against the quarter; it does not tell how a damaged save is refused.",
  ],
};
const out = path.resolve(ROOT, opt.out || "qa-report/runtime");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "gameplay.json"), JSON.stringify(summary, null, 1) + "\n");

const md = [
  `# Gameplay runtime profile — ${NAME}, ${ST}/${PT}, seed ${SD}`, "",
  `Node ${summary.node} on ${summary.platform}, ${summary.cores} cores, ${summary.totalMemGB} GB RAM. Quarters played: ${done}${crashed ? ` (stopped: ${crashed})` : ""}. Baseline heap ${base.heapMB} MB, RSS ${base.rssMB} MB.`,
  "",
  "| Quarter | Heap MB | RSS MB | State KB | Save KB | Pack ms | Load ms | Tick p50 | Tick p95 | Render ms (all screens) |",
  "|---|---|---|---|---|---|---|---|---|---|",
  ...rows.map(r => `| ${r.mark} | ${r.heapMB} | ${r.rssMB} | ${r.stateKB} | ${r.packedKB} | ${r.saveStoredMs} | ${r.loadMs} | ${r.tick.p50} | ${r.tick.p95} | ${r.renderTotalMs} |`),
  "",
  "## Screens at the last checkpoint", "",
  "| Screen | ms | Built KB |", "|---|---|---|",
  ...(last.render || []).map(r => `| ${r.tab} | ${r.ms} | ${r.kb} |`),
  "",
  "## Parts of the state that grew most (first to last checkpoint)", "",
  "| Part | From KB | To KB | Growth KB |", "|---|---|---|---|",
  ...(grown.length ? grown.slice(0, 12).map(g => `| ${g.part} | ${g.fromKB} | ${g.toKB} | ${g.deltaKB} |`) : ["| none above 2 KB | | | |"]),
  "",
  "## Collections at the last checkpoint", "",
  "```", JSON.stringify(last.counts || {}, null, 0), "```", "",
  ...summary.limits.map(l => `- ${l}`), "",
].join("\n");
fs.writeFileSync(path.join(out, "gameplay.md"), md + "\n");
if (opt.md) { const f = path.resolve(ROOT, opt.md); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, md + "\n"); }
console.log(md);
if (crashed) process.exitCode = 1;
