"use strict";
// Long-career reliability (BL-040): how a 200-400 quarter career grows, what happens when the browser's 5 MB storage fills, what a damaged or older save does.
// Everything here plays the real game through its own entry points (tick plus sv(1,1) is what the Advance button does, sv/loadText are the Save and Load buttons); nothing edits state to
// manufacture a result. The few CONTROLLED parts are labelled: the storage quota is simulated (localStorage in the node harness has none), damaged saves are made by
// cutting or breaking a real save, and "older" saves are a current save with the fields a later migration added taken out again.
const { Bot } = require("../play/bot"), { STRATEGIES } = require("../play/strategies"), { load } = require("../../../tests/harness.js"), RL = require("./reload");
const MB = 1024 * 1024, QUOTA = 5 * MB; // browsers allow about 5 million characters per origin; the key and the value both count
const j = x => JSON.stringify(x);

let gcFn = null; try { require("v8").setFlagsFromString("--expose-gc"); gcFn = require("vm").runInNewContext("gc"); } catch (e) { /* heap numbers are then unreliable */ }
const heapMB = () => { if (gcFn) gcFn(); return +(process.memoryUsage().heapUsed / MB).toFixed(1); };

function spawn(c, strategy) { const S = STRATEGIES[strategy]; const b = new Bot({ st: c.st, pt: c.pt, sd: c.sd, start: S.start, se: S.se || "comp" }, { label: "long", controlled: !!S.controlled }); if (S.setup) S.setup(b); return { b, S }; }
/** one quarter as a player does it: the strategy's actions, the quarter, then the autosave nq() makes after an advance (sv(1,1)) */
function step(b, S, i) { try { S.quarter(b, i); } catch (e) { b.exception("strategy", e); } b.tick(); if (!b.crashed) b.g.run("sv(1,1)"); }

/** which parts of the saved game are big, and how many people exist */
function anatomy(g) {
  return JSON.parse(g.run(`(()=>{const o={},keys=Object.keys(G);for(const k of keys){let n=0;try{n=JSON.stringify(G[k]).length}catch(e){}o[k]=n}
    const top=Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,6);let alive=0;for(const ch of CHALL)alive+=members(ch).length;
    return JSON.stringify({top,alive,pool:Object.keys(G.pool||{}).length,al:(G.al&&G.al.log||[]).length,hist:(G.hist||[]).length,bills:G.bills.length,done:G.done.length,sx:(G.sx&&G.sx.st||[]).length,inbox:G.inbox.length,dig:(G.dig||[]).length})})()`));
}

/** PHASE 1: growth. Plays q quarters, samples every `every`. */
function growth(c, o = {}) {
  const q = o.q || 200, every = o.every || 20, strategy = o.strategy || "climber", { b, S } = spawn(c, strategy), rows = []; let t0 = Date.now(), fails = 0;
  for (let i = 1; i <= q && !b.crashed; i++) { step(b, S, i - 1);
    if (i % every === 0 || i === q) { const ms = (Date.now() - t0) / every; const s0 = process.hrtime.bigint(), text = b.g.run("saveText()"), sMs = Number(process.hrtime.bigint() - s0) / 1e6;
      const g2 = load(), l0 = process.hrtime.bigint(), ok = g2.run(`loadText(${j(text)})`), lMs = Number(process.hrtime.bigint() - l0) / 1e6;
      // kb is the plain JSON; stored is what the browser actually holds (packed once past the threshold), so a quota can be set against real bytes
      const stored = b.g.run(`(()=>{const t=localStorage.getItem("rps1");return t==null?0:t.length})()`);
      rows.push({ q: i, office: b.g.run("OFF()"), kb: Math.round(text.length / 1024), packed: Math.round((stored || text.length) / 1024), saveMs: Math.round(sMs), loadMs: Math.round(lMs), loaded: !!ok, quarterMs: Math.round(ms), heapMB: heapMB(), ...anatomy(b.g) }); t0 = Date.now(); if (!ok) fails++; } }
  const last = rows[rows.length - 1] || {}, first = rows[0] || {}, perQ = rows.length > 1 ? (last.kb - first.kb) / (last.q - first.q) : 0, perP = rows.length > 1 ? (last.packed - first.packed) / (last.q - first.q) : 0;
  return { c, strategy, q, rows, kbPerQuarterLate: +perQ.toFixed(1), packedPerQuarterLate: +perP.toFixed(1), quotaQuarter: packedQuota(rows), loadFailures: fails, errors: b.errors.length, bot: b };
}

/** PHASE 2 (CONTROLLED): a browser whose storage fills at 5 MB. What does the player see, and how old is the save they would load? */
function quota(c, o = {}) {
  const q = o.q || 220, limit = o.limit || QUOTA, strategy = o.strategy || "climber", { b, S } = spawn(c, strategy), out = { c, q, limit, firstFail: null, messages: [], warnings: 0, staleAt: [] };
  b.g.run(`globalThis.__store={};localStorage.setItem=function(k,v){const t=Object.entries(globalThis.__store).filter(e=>e[0]!==k).reduce((a,e)=>a+e[0].length+e[1].length,0)+k.length+String(v).length;if(t>${limit}){const e=new Error("The quota has been exceeded.");e.name="QuotaExceededError";throw e}globalThis.__store[k]=String(v)};localStorage.getItem=function(k){return k in globalThis.__store?globalThis.__store[k]:null}`);
  let lastGood = 0, shown = 0; const seen = new Set();
  for (let i = 1; i <= q && !b.crashed; i++) { step(b, S, i - 1); const stored = b.g.run(`(()=>{const t=slotText("1");if(t==null)return null;try{return JSON.parse(t).G.n.q}catch(e){return -1}})()`), m = b.g.run("msg||''");
    if (stored === b.g.run("G.n.q")) lastGood = stored; else if (out.firstFail === null && i > 1) out.firstFail = i;
    if (/storage is full|Saving is unavailable/.test(m) && !seen.has(m)) { seen.add(m); out.messages.push({ q: i, text: m }); } if (/storage is full/.test(m)) shown++;
    if (out.firstFail !== null && [10, 40, 100].includes(i - out.firstFail)) out.staleAt.push({ q: i, savedQuarter: stored, behind: i - stored }); }
  out.warnings = shown; out.lastGoodQuarter = lastGood; out.endQuarter = b.g.run("G.n.q");
  // a manual save at the end: does the player hear about it?
  b.g.run("msg=''"); b.g.run("sv(2)"); out.manualMessage = b.g.run("msg||''"); out.exportWorks = (() => { try { return b.g.run("saveText().length") > 0; } catch (e) { return false; } })();
  b.g.run("globalThis.__store={}"); return out;
}

/** PHASE 3 (CONTROLLED): damaged saves. The game must refuse and carry on with the career it already had. */
function corrupt(g0) {
  // every case runs on a disposable copy of the career: restoring an accepted case by parsing JSON would leave plain duplicates of the player behind (the BL-038 shape) and corrupt the career being measured
  const text = g0.run("saveText()"), g = load(); g.run("render=function(){}"); if (!g.run(`loadText(${j(text)})`)) throw new Error("the career's own save did not load");
  const snap = () => g.run("JSON.stringify(G)"), before = snap(), obj = JSON.parse(text), rows = [];
  const cases = [["empty text", ""], ["not JSON", "this is not a save"], ["truncated at half", text.slice(0, text.length >> 1)], ["truncated at the last 100 characters", text.slice(0, -100)], ["JSON null", "null"], ["an array", "[1,2,3]"],
    ["no G", j({ v: obj.v })], ["G without the home state", j({ v: obj.v, G: { ...obj.G, S: {} } })], ["no player (me)", j({ v: obj.v, G: { ...obj.G, me: null } })], ["quarter is NaN", j({ v: obj.v, G: { ...obj.G, n: { ...obj.G.n, q: "x" } } }).replace('"q":"x"', '"q":null')],
    ["chamber is an object", j({ v: obj.v, G: { ...obj.G, leg: {} } })], ["from a newer game", j({ ...obj, v: obj.v + 5 })], ["no version number", j({ ...obj, v: undefined })], ["zero version", j({ ...obj, v: 0 })], ["negative version", j({ ...obj, v: -1 })], ["fractional version", j({ ...obj, v: 6.5 })], ["string version", j({ ...obj, v: "6" })], ["null version", j({ ...obj, v: null })]];
  for (const [name, t] of cases) { let r, thrown = ""; try { r = g.run(`loadText(${j(t)})`); } catch (e) { thrown = e.message; } const row = { name, refused: r === false, thrown, intact: snap() === before }; if (r === true) { row.poolBefore = Object.keys(JSON.parse(before).pool || {}).length; row.poolAfter = g.run("Object.keys(G.pool||{}).length"); g.run(`loadText(${j(text)})`); } rows.push(row); }
  return rows;
}

/** PHASE 4 (CONTROLLED): older saves = a current save with the fields later versions added taken out. They must load and then play. */
function migrations(g) {
  const obj = JSON.parse(g.run("saveText()")), V = obj.v, rows = [];
  const strip = { 10: G => { delete G.cau; }, 9: G => { delete G.cau; delete G.cmo; delete G.sx; }, 8: G => { delete G.cau; delete G.cmo; delete G.sx; for (const id in G.S) delete G.S[id].ec; delete G.F; delete G.fed; }, 7: G => { delete G.cau; delete G.cmo; delete G.sx; G.ex = null; G.ct = null; } };
  for (const v of Object.keys(strip).map(Number).sort((a, b) => b - a)) { const copy = JSON.parse(j(obj)); copy.v = v; strip[v](copy.G); const g2 = load(); let ok = false, err = "", played = false, q0 = 0, q1 = 0;
    try { ok = g2.run(`loadText(${j(j(copy))})`); if (ok) { g2.run("render=function(){}"); q0 = g2.run("G.n.q"); for (let i = 0; i < 6; i++) g2.run("tick(1)"); q1 = g2.run("G.n.q"); played = q1 === q0 + 6; } } catch (e) { err = e.message; }
    rows.push({ from: v, to: V, loaded: !!ok, played, err }); }
  return rows;
}

/** PHASE 5: deterministic reload at long range (live future vs reloaded future, quarters in which nothing is chosen but Advance) */
function reload(b, more = 8) { const r = RL.compare(b, more); return { loaded: r.loaded, fields: r.atLoad.paths, visible: r.visible, lines: RL.lines(r) }; }

/** The browser quota applies to the packed text it stores, not to the JSON the game reconstructs. */
function packedQuota(rows) { const over = rows.find(r => (r.packed != null ? r.packed : r.kb) * 1024 >= QUOTA); return over ? over.q : null }
function table(r) {
  const L = [`Long career: ${r.c.st}/${r.c.pt}/${r.c.sd}, "${r.strategy}", ${r.q} quarters (natural play, autosave after every quarter)`, "  q    office              save KB  packed  saveMs loadMs  q-ms  heap MB  people  pool  history  bills  stories", ""];
  L.pop(); for (const x of r.rows) L.push(`  ${String(x.q).padEnd(4)} ${String(x.office).slice(0, 18).padEnd(19)} ${String(x.kb).padStart(7)} ${String(x.packed == null ? "-" : x.packed).padStart(7)} ${String(x.saveMs).padStart(7)} ${String(x.loadMs).padStart(6)} ${String(x.quarterMs).padStart(5)} ${String(x.heapMB).padStart(8)} ${String(x.alive).padStart(7)} ${String(x.pool).padStart(5)} ${String(x.hist).padStart(8)} ${String(x.bills).padStart(6)} ${String(x.sx).padStart(8)}`);
  const last = r.rows[r.rows.length - 1]; if (last) L.push(`  largest parts of the save at q${last.q}: ` + last.top.map(([k, n]) => `${k} ${Math.round(n / 1024)} KB`).join(", "));
  L.push(`  late growth ${r.kbPerQuarterLate} KB per quarter raw${r.packedPerQuarterLate != null ? `, ${r.packedPerQuarterLate} KB packed` : ""}; the packed save reaches 5 MB at ${r.quotaQuarter ? "quarter " + r.quotaQuarter : "no sampled quarter"}; saves that failed to load again: ${r.loadFailures}; strategy errors: ${r.errors}`); return L.join("\n");
}
module.exports = { growth, quota, corrupt, migrations, reload, table, spawn, step, anatomy, packedQuota, QUOTA, heapMB };
