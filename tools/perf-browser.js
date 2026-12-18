// Player-facing speed in a real Chrome, for comparing two commits (BL-034). Unlike a Node profile this includes the
// screen and the real localStorage autosave, and can point at another working tree so "before" and "after" are measured
// on the same machine by the same script.
//   node tools/perf-browser.js [quarters=200] [state=OH] [party=D] [seed=42] [gameDir]
// Reports, by decade: median and 95th-percentile quarter time split into simulation, autosave and render, the save
// size, the DOM size and the heap after a forced collection. Chrome comes from CHROME_PATH (default: installed Chrome).
const path = require("path"), os = require("os");
const { chromium } = require("playwright-core");
const Q = +process.argv[2] || 200, ST = process.argv[3] || "OH", PT = process.argv[4] || "D", SD = +process.argv[5] || 42;
const GAME = path.resolve(process.argv[6] || path.join(__dirname, ".."));
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1); };

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox", "--enable-precise-memory-info"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto("file://" + path.join(GAME, "index.html").replace(/\\/g, "/"));
  await page.waitForFunction("typeof tick==='function' && typeof saveText==='function'");
  await page.evaluate(() => { localStorage.clear(); });
  await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" });
  await page.evaluate(c => { newGame(c); tab = "Office"; render(); }, { st: ST, pt: PT, sd: SD, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"] });
  await page.click("text=Got it").catch(() => { });
  const cdp = await page.context().newCDPSession(page);
  const STEP = `((verify)=>{const a=performance.now();tick(1);const b=performance.now();const ok=sv("A",1);const c=performance.now();const raw=localStorage.getItem("rpsA");if(ok===false||!raw||(typeof SVWARN!=="undefined"&&SVWARN)||(typeof SVFAIL!=="undefined"&&SVFAIL))throw Error("Autosave failed at quarter "+G.n.q);if(verify){const decoded=typeof slotText==="function"?slotText("A"):typeof unpackText==="function"?unpackText(raw):raw;if(decoded!==saveText())throw Error("Autosave snapshot mismatch at quarter "+G.n.q)}G.intro=0;const rr=performance.now();render();const d=performance.now();return{tick:b-a,save:c-b,render:d-rr,storedChars:raw.length}})`;
  const q = [], samples = [];
  for (let i = 1; i <= Q; i++) {
    q.push(await page.evaluate(({code,verify})=>eval(code)(verify),{code:STEP,verify:i===1||i%25===0||i===Q}));
    if (i % 25 === 0) {
      await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage");
      samples.push(await page.evaluate(() => ({ q: G.n.q, kb: Math.round(saveText().length / 1024), storedChars: (localStorage.getItem('rpsA')||'').length, people: Object.keys(G.pool || {}).length, nodes: document.getElementsByTagName("*").length, heapMB: +(performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0).toFixed(1) })));
    }
  }
  await browser.close();
  const S = t => q.map(x => x[t]), T = q.map(x => x.tick + x.save + x.render);
  const decades = [];
  for (let s = 0; s < Q; s += 50) { const a = q.slice(s, s + 50); if (!a.length) continue; decades.push({ from: s + 1, to: s + a.length, n: a.length, tick: pct(a.map(x => x.tick), .5), save: pct(a.map(x => x.save), .5), render: pct(a.map(x => x.render), .5), total: pct(a.map(x => x.tick + x.save + x.render), .5), p95: pct(a.map(x => x.tick + x.save + x.render), .95) }); }
  const out = { game: GAME, quarters: Q, verifiedAutosaves: q.length, exactSnapshotCheckpoints: q.filter((_,i)=>i===0||(i+1)%25===0||i+1===Q).length, cfg: { ST, PT, SD },  quarter: { p50: pct(T, .5), p95: pct(T, .95), tick: pct(S("tick"), .5), tickP95: pct(S("tick"), .95), save: pct(S("save"), .5), render: pct(S("render"), .5) }, decades, samples, errors: [...new Set(errors)].slice(0, 5) };
  console.log(JSON.stringify(out, null, 1));
  for (const d of decades) process.stderr.write(`q${d.from}-${d.to}: ${d.total} ms total (tick ${d.tick}, save ${d.save}, render ${d.render}), p95 ${d.p95}\n`);
  if (out.errors.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(3); });
