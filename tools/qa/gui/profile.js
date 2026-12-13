"use strict";
// Player-facing performance in a real browser: what a person waits for while playing a long career.
//
//   node tools/qa/gui/profile.js [--q=120] [--st=OH] [--pt=D] [--sd=42] [--tabs=a,b] [--out=file.json] [--game=DIR]
//
// Plays an idle career (the player presses "next quarter" and nothing else, so state growth comes from the world alone) for --q quarters in headless Chromium opened
// from file://, exactly as the double-clicked game runs. For every quarter it times the three parts a player waits for separately: tick() (the simulation),
// the autosave (sv("A",1), a full serialization written to localStorage) and render() (the screen). Every 20 quarters it also measures render() of each main tab,
// a manual save, a load, the save size, the DOM size and the JS heap after a forced garbage collection (so growth is real growth, not garbage not yet collected).
// Limits fail the run. It reads the game and never changes it. Nothing is installed or paid for.
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../../..");
const LIMITS = { quarterP95Ms: 1000, renderMs: 400, loadMs: 3000, saveKbPerQuarter: 12, storageBytes: 4*1024*1024, heapGrowthMBPer100q: 40 };
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const args = argv => { const o = {}; for (const a of argv) { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); if (m) o[m[1]] = m[2] === undefined ? true : m[2]; } return o; };
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };

async function main(o = args(process.argv.slice(2))) {
  const { chromium } = require("playwright"), game = o.game ? path.resolve(String(o.game)) : ROOT, Q = +(o.q || 120), tabs = o.tabs ? String(o.tabs).split(",") : TABS;
  if(!Number.isInteger(Q)||Q<20||Q>400)throw Error("Profile requires 20–400 quarters");
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--js-flags=--expose-gc", "--enable-precise-memory-info"] }), ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await ctx.newPage(); page.setDefaultTimeout(120000);
  try {
  const errs = []; page.on("pageerror", e => errs.push(String(e)));
  const cdp = await ctx.newCDPSession(page); const gc = async () => { await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); };
  await page.addInitScript(() => { window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(e.duration))).observe({ entryTypes: ["longtask"] }); } catch (e) { } });
  await page.goto(require("node:url").pathToFileURL(path.join(game, "index.html")).href); await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
  const cfg = { st: o.st || "OH", pt: o.pt || "D", sd: +(o.sd || 42), nm: "Profile Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"] };
  const t0 = Date.now(); await page.evaluate(c => { newGame(c); G.intro=0; tab = "Office"; render(); }, cfg); const newGameMs = Date.now() - t0;
  const registered=await page.evaluate(()=>TABS.map(t=>t[0]));if(tabs.some(t=>!registered.includes(t)))throw Error("Unknown profile tab: "+tabs.filter(t=>!registered.includes(t)).join(", "));
  const q = [], samples = [];
  const STEP = `(()=>{const q0=G.n.q,a=performance.now();tick(1);const b=performance.now();const saved=sv("A",1);const c=performance.now();const raw=slotRaw("A"),stored=raw?.length||0;let total=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);total+=k.length+(localStorage.getItem(k)||"").length}G.intro=0;if(G.en)G.en.seen=1;G.mm=[];render();const d=performance.now();return{tick:b-a,save:c-b,render:d-c,saved,stored,total,packed:isPacked(raw),advanced:G.n.q===q0+1}})()`;
  for (let i = 1; i <= Q; i++) {
    const s = await page.evaluate(STEP); q.push(s);
    // paint latency: the time from the click's work finishing to the next frame actually being produced
    if (i % 20 === 0 || i === 1 || i === Q) {
      await gc(); const m = await page.evaluate(async (tabs)=>{const rows={};for(const t of tabs){const ms=[];for(let k=0;k<3;k++){tab=t;const a=performance.now();render();ms.push(performance.now()-a)}ms.sort((x,y)=>x-y);rows[t]=+ms[1].toFixed(1)}tab="Office";render();
        const a=performance.now(),txt=saveText(),b=performance.now(),slot=slotText("A"),stored=slotRaw("A");const slotQuarter=slot?JSON.parse(slot).G.n.q:null;const slotRestored=slot?loadText(slot):false;const slotExact=slotRestored&&saveText()===slot;const l0=performance.now();const loaded=loadText(txt);const c=performance.now();render();const d=performance.now();
        const s=JSON.parse(txt),sizes=Object.entries(s.G).map(([k,v])=>[k,JSON.stringify(v)?.length||0]).sort((a,b)=>b[1]-a[1]).slice(0,8);return{sizes,rows,loaded:!!loaded,slotRestored:!!slotRestored,slotExact,slotQuarter,packed:isPacked(stored),storedKb:Math.round((stored?.length||0)/1024),kb:Math.round(txt.length/1024),saveMs:+(b-a).toFixed(1),slotCheckMs:+(l0-b).toFixed(1),loadMs:+(c-l0).toFixed(1),loadRenderMs:+(d-c).toFixed(1),nodes:document.getElementsByTagName("*").length,heapMB:performance.memory.usedJSHeapSize/1048576,quarter:G.n.q,people:Object.keys(G.pool||{}).length,laws:(G.laws||[]).length,news:(G.news||[]).length,inbox:(G.inbox||[]).length,alog:((G.al||{}).log||[]).length}}, tabs); // the tab list is passed as an argument, not spliced into the code
      // Measure retained heap after the temporary save strings, parsed object copies and old DOM are out of scope.
      // Keep transient allocation evidence separately; do not weaken the retained-heap limit.
      await gc();const retained=await page.evaluate(()=>performance.memory.usedJSHeapSize/1048576);
      samples.push({ q: i, ...m, transientHeapMB:+m.heapMB.toFixed(1),heapMB:+retained.toFixed(1) });
    }
  }
  const lt = await page.evaluate("window.__lt");
  // first paint after load of a big save: the cold start a returning player sees
  const bigSave = await page.evaluate("saveText()"), cold = []; for (let k = 0; k < 3; k++) { await page.reload(); cold.push(await page.evaluate((bigSave)=>{const a=performance.now();const ok=loadText(bigSave);render();return{ok,ms:performance.now()-a}}, bigSave)); }
  const T = q.map(x => x.tick + x.save + x.render), first = samples[0], last = samples[samples.length - 1];
  const rep = { when: new Date().toISOString(), cfg, quarters: Q, newGameMs, quarter: { p50: +pct(T, .5).toFixed(1), p95: +pct(T, .95).toFixed(1), worst: +Math.max(...T).toFixed(1), tick: +pct(q.map(x => x.tick), .5).toFixed(1), tickP95: +pct(q.map(x => x.tick), .95).toFixed(1), save: +pct(q.map(x => x.save), .5).toFixed(1), render: +pct(q.map(x => x.render), .5).toFixed(1), share: { tick: +(100 * q.reduce((a, x) => a + x.tick, 0) / T.reduce((a, b) => a + b, 0)).toFixed(0), save: +(100 * q.reduce((a, x) => a + x.save, 0) / T.reduce((a, b) => a + b, 0)).toFixed(0), render: +(100 * q.reduce((a, x) => a + x.render, 0) / T.reduce((a, b) => a + b, 0)).toFixed(0) } },
    byDecade: Array.from({length:Math.ceil(Q/40)},(_,i)=>i*40).map(s => { const a = q.slice(s, s + 40), t = a.map(x => x.tick + x.save + x.render); return { from: s + 1, to: s + a.length, p50: +pct(t, .5).toFixed(1), tick: +pct(a.map(x => x.tick), .5).toFixed(1), save: +pct(a.map(x => x.save), .5).toFixed(1), render: +pct(a.map(x => x.render), .5).toFixed(1) }; }),
    samples, cold: cold.map(c => ({ ok: c.ok, ms: +c.ms.toFixed(0) })), longTasks: { n: lt.length, worst: Math.round(Math.max(0, ...lt)) }, errors: [...new Set(errs)].slice(0, 5), findings: [], limits: LIMITS };
  const worstRender = Math.max(...samples.flatMap(s => Object.values(s.rows)));
  const packedSamples=samples.filter(x=>x.packed),pf=packedSamples[0],pl=packedSamples.at(-1);rep.storage={maxCodeUnits:Math.max(...q.map(x=>x.total)),maxUtf16Bytes:2*Math.max(...q.map(x=>x.total)),maxSlotCodeUnits:Math.max(...q.map(x=>x.stored)),packedQuarters:q.filter(x=>x.packed).length,packedGrowthKbPer100q:pf&&pl.q>pf.q?+((pl.storedKb-pf.storedKb)/(pl.q-pf.q)*100).toFixed(0):null,exactRestores:samples.filter(x=>x.slotExact).length};rep.warnings=[];
  rep.worstRender = worstRender; rep.growth = { heapMBPer100q: +((last.heapMB - first.heapMB) / (last.q - first.q) * 100).toFixed(1), saveKbPer100q: +((last.kb - first.kb) / (last.q - first.q) * 100).toFixed(0), nodes: [first.nodes, last.nodes] };
  if (rep.quarter.p95 > LIMITS.quarterP95Ms) rep.findings.push(`a quarter takes ${rep.quarter.p95} ms at the 95th percentile (limit ${LIMITS.quarterP95Ms})`);
  if (worstRender > LIMITS.renderMs) rep.findings.push(`render() of a tab takes ${worstRender} ms (limit ${LIMITS.renderMs})`);
  if (Math.max(...samples.map(s => s.loadMs + s.loadRenderMs)) > LIMITS.loadMs) rep.findings.push(`loading a save takes longer than ${LIMITS.loadMs} ms`);
  if (rep.growth.heapMBPer100q > LIMITS.heapGrowthMBPer100q) rep.findings.push(`the JS heap grows ${rep.growth.heapMBPer100q} MB per 100 quarters after garbage collection (limit ${LIMITS.heapGrowthMBPer100q})`);
  // The browser stores the packed text, not the reconstructed JSON. Report the retained-history anatomy, and warn on
  // the bytes the player's quota actually holds; an uncompressed-growth warning could not be acted on without pruning history.
  rep.retained = { jsonKbPer100q: rep.growth.saveKbPer100q, packedKbPer100q: rep.storage.packedGrowthKbPer100q, limitKbPerQuarter: LIMITS.saveKbPerQuarter };
  if (rep.storage.packedGrowthKbPer100q != null && rep.storage.packedGrowthKbPer100q / 100 > LIMITS.saveKbPerQuarter) rep.warnings.push(`Packed save grows ${rep.storage.packedGrowthKbPer100q} Ki code units per 100 quarters (limit ${LIMITS.saveKbPerQuarter * 100}); investigate retained state without pruning history.`);
  if(rep.storage.maxUtf16Bytes>LIMITS.storageBytes)rep.findings.push("Actual localStorage usage exceeded conservative 4 MiB UTF-16 storage estimate");
  if(rep.storage.packedGrowthKbPer100q===null||rep.storage.packedGrowthKbPer100q/100>LIMITS.saveKbPerQuarter)rep.findings.push("Packed save growth missing or exceeds 12 Ki code units per quarter");
  if(samples.some(x=>!x.slotRestored||!x.slotExact||x.slotQuarter!==x.quarter))rep.findings.push("Actual autosave failed exact round-trip or quarter check");
  if(q.some(x=>!x.advanced))rep.findings.push("A quarter failed to advance");
  if(q.some(x=>x.saved===false))rep.findings.push("At least one autosave failed");
  if(samples.some(x=>!x.loaded)||cold.some(x=>!x.ok))rep.findings.push("A measured save failed to reload");
  if (rep.errors.length) rep.findings.push("page errors: " + rep.errors.join("; "));
  return rep;
  } finally { await browser.close(); }
}

function table(r) {
  const L = [`Player-facing profile: ${r.quarters} quarters, ${r.cfg.st} ${r.cfg.pt}, seed ${r.cfg.sd}, new game ${r.newGameMs} ms`, "",
    `A quarter (tick + autosave + render): p50 ${r.quarter.p50} ms, p95 ${r.quarter.p95} ms, worst ${r.quarter.worst} ms. Median parts: tick ${r.quarter.tick} ms, autosave ${r.quarter.save} ms, render ${r.quarter.render} ms (shares of total time: tick ${r.quarter.share.tick}%, autosave ${r.quarter.share.save}%, render ${r.quarter.share.render}%).`, "",
    "| Quarters | p50 ms | tick | autosave | render |", "|---|---|---|---|---|", ...r.byDecade.map(d => `| ${d.from}-${d.to} | ${d.p50} | ${d.tick} | ${d.save} | ${d.render} |`), "",
    "| After q | heap MB (after GC) | raw Ki chars | stored Ki chars | save ms | load ms (+render) | DOM nodes | people | laws | log |", "|---|---|---|---|---|---|---|---|---|---|", ...r.samples.map(s => `| ${s.q} | ${s.heapMB} | ${s.kb} | ${s.storedKb} | ${s.saveMs} | ${s.loadMs} (+${s.loadRenderMs}) | ${s.nodes} | ${s.people} | ${s.laws} | ${s.alog} |`), "",
    `Slowest tab render at any sample: ${r.worstRender} ms. Per tab at the last sample: ${Object.entries(r.samples[r.samples.length - 1].rows).map(([k, v]) => `${k} ${v}`).join(", ")}.`,
    `Growth per 100 quarters: heap ${r.growth.heapMBPer100q} MB, save ${r.growth.saveKbPer100q} KB, packed ${r.retained.packedKbPer100q} KB (limit ${r.retained.limitKbPerQuarter * 100}). Cold load of the final save (3 reloads): ${r.cold.map(c => c.ms + " ms").join(", ")}. Long tasks ${r.longTasks.n} (worst ${r.longTasks.worst} ms).`,
    `Storage: peak ${r.storage.maxCodeUnits} code units (${r.storage.maxUtf16Bytes} estimated UTF-16 bytes); packed growth ${r.storage.packedGrowthKbPer100q} Ki code units per 100 quarters; exact autosave restores ${r.storage.exactRestores}/${r.samples.length}.`,...r.warnings.map(x=>"WARNING: "+x),
    r.findings.length ? "\nFINDINGS:\n- " + r.findings.join("\n- ") : "\nNo limit broken."];
  return L.join("\n");
}
module.exports = { main, table, args, LIMITS };
if (require.main === module) main().then(r => { const o = args(process.argv.slice(2)); console.log(table(r)); if (o.out) fs.writeFileSync(String(o.out), JSON.stringify(r, null, 1)); process.exit(r.findings.length ? 1 : 0); }).catch(e => { console.error(e); process.exit(3); });
