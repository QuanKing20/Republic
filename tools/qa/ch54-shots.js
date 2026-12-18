// CH54 matched captures: Elections (ST.elx 0-3) and Office (ST.ofx 0-3) across careers and four desktop widths.
// Usage: node tools/qa/ch54-shots.js [--out=dir] [--sizes=1440x900,...] [--only=scenario]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const arg = (k, d) => ((process.argv.find(a => a.startsWith("--" + k + "=")) || "").split("=")[1]) || d;
const OUT = path.resolve(arg("out", path.join(ROOT, "qa", "ch54"))); fs.mkdirSync(OUT, { recursive: true });
const SIZES = arg("sizes", "1280x800,1440x900,1920x1080,2560x1440").split(",").map(s => s.split("x").map(Number));
const ONLY = arg("only", "");
const url = "file://" + path.join(ROOT, "index.html");
const SC = [
  { id: "sparse", q: 2, setup: "" },
  { id: "mid", q: 6, setup: "" },
  { id: "governor", q: 9, setup: "G.off=1;syncSeat();setExec('gov',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)" },
  { id: "former", q: 11, setup: "" },
  { id: "president-race", q: 2, setup: "G.off=2;syncSeat();setExec('pres',G.me);setRun('pres')" },
];
(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] }), errs = [], log = [];
  for (const sc of SC) {
    if (ONLY && sc.id !== ONLY) continue;
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", e => errs.push(sc.id + ": " + e.message));
    await p.goto(url); await p.waitForFunction(() => typeof newGame === "function");
    const info = await p.evaluate(({ q, setup }) => {
      ST.pf = 1; const pid = PFL[0] && PFL[0].i;
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, app: { ...lkRand(21, 0), pid }, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < q; i++) tick(1);
      if (setup) eval(setup);
      G.en = null; G.intro = 0; PRO = null; HLP = 0; MNU = 0;
      return { off: G.off, camp: !!G.camp, k: G.camp && G.camp.k, open: openI().length, q: G.n.q };
    }, sc);
    log.push({ sc: sc.id, ...info });
    for (const [tabName, key] of [["Elections", "elx"], ["Office", "ofx"]]) {
      for (let v = 0; v <= 3; v++) {
        for (const [w, h] of SIZES) {
          await p.setViewportSize({ width: w, height: h });
          await p.evaluate(({ tabName, key, v }) => { stSet(key, v, 1); tab = tabName; render(); }, { tabName, key, v });
          await p.waitForTimeout(250);
          const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, mw: (document.querySelector("main.view") || {}).scrollWidth }));
          if (m.sw > m.iw + 1) errs.push(`${sc.id} ${tabName} v${v} ${w}: horizontal overflow ${m.sw}>${m.iw}`);
          await p.screenshot({ path: path.join(OUT, `${sc.id}-${tabName}-${v}-${w}.png`) });
          if (w === 1440) { await p.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 99999; window.scrollTo(0, 99999); }); await p.waitForTimeout(120); await p.screenshot({ path: path.join(OUT, `${sc.id}-${tabName}-${v}-${w}-lower.png`) }); await p.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; window.scrollTo(0, 0); }); }
        }
      }
    }
    await p.evaluate(() => { stSet("elx", 0, 1); stSet("ofx", 0, 1); });
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, "capture.json"), JSON.stringify({ log, errors: errs }, null, 1));
  console.log(JSON.stringify(log)); console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
