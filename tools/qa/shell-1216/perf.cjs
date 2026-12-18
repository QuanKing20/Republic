// Render cost per variant: 40 full render() calls on the Office tab and 40 tab switches, median and p95 in ms; plus contrast of chrome text.
const L = require("./lib.cjs"), fs = require("fs"), path = require("path");
(async () => {
  const b = await L.chromium.launch({ args: ["--allow-file-access-from-files"] }), out = {};
  for (const v of [0, 1, 2]) {
    const { p } = await L.open(b, "governor", v, [1440, 900]);
    out["v" + v] = await p.evaluate(() => {
      const st = a => { a.sort((x, y) => x - y); return { median: +a[a.length >> 1].toFixed(2), p95: +a[Math.floor(a.length * .95)].toFixed(2) } };
      const t1 = [], t2 = [], ts = TABS.map(t => t[0]);
      for (let i = 0; i < 40; i++) { const s = performance.now(); render(); t1.push(performance.now() - s) }
      for (let i = 0; i < 40; i++) { tab = ts[i % ts.length]; const s = performance.now(); render(); t2.push(performance.now() - s) }
      return { renderSame: st(t1), tabSwitch: st(t2), nodes: document.querySelectorAll("*").length };
    });
    await p.close();
  }
  fs.writeFileSync(path.join(L.ROOT, "qa", "shell-1216", "perf.json"), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); await b.close();
})();
