// CH56 browser evidence: default-DOM equality with production, real-click action parity, axe, keyboard, zoom emulation and screenshots.
// Usage: node tools/ch56/browser.js [--out=qa/ch56] [--axe=/path/axe.min.js] [--shots=0|1]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const { build, ROOT } = require("./build.js");
const arg = (k, d) => ((process.argv.find(a => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=")) || d;
const OUT = path.resolve(arg("out", path.join(ROOT, "qa", "ch56"))), AXE = arg("axe", "/tmp/axe/package/axe.min.js"), SHOTS = arg("shots", "1") === "1";
fs.mkdirSync(OUT, { recursive: true });
const B = path.join(ROOT, "dist", "ch56-comparison"); build(B);
const PROD = "file://" + path.join(ROOT, "index.html"), COMP = "file://" + path.join(B, "index.html");
const PRES = "G.off=2;syncSeat();setExec('pres',G.me);setRun('pres')", GOV = "G.off=1;syncSeat();setExec('gov',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)";
const SC = [
  { id: "sparse", q: 2, setup: "" }, { id: "mid", q: 6, setup: "" }, { id: "governor", q: 9, setup: GOV },
  { id: "former", q: 11, setup: "" }, { id: "president-primary", q: 2, setup: PRES }, { id: "president-general", q: 2, setup: PRES + ";G.camp.ph='gen'" },
  { id: "no-race", q: 1, setup: "G.camp=null;G.run='none'" },
];
const res = [], errs = [], rec = (n, ok, d) => { res.push({ name: n, ok: !!ok, detail: d }); console.log((ok ? "PASS " : "FAIL ") + n + (d ? " :: " + String(d).slice(0, 200) : "")); };
async function boot(b, url, sc, size = [1440, 900], dsf = 1) {
  const ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: dsf }), p = await ctx.newPage();
  p.on("pageerror", e => errs.push(sc.id + ": " + e.message)); await p.goto(url); await p.waitForFunction(() => typeof newGame === "function");
  await p.evaluate(({ q, setup }) => {
    ST.pf = 1; const pid = PFL[0] && PFL[0].i;
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, app: { ...lkRand(21, 0), pid }, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null; for (let i = 0; i < q; i++) tick(1); if (setup) eval(setup);
    G.en = null; G.intro = 0; PRO = null; HLP = 0; MNU = 0; G.cash = Math.max(G.cash, 500);
  }, sc); return p;
}
const show = (p, tab, key, v) => p.evaluate(({ t, key, v }) => { if (key) stSet(key, v, 1); tab = t; render(); }, { t: tab, key, v });
const snap = p => p.evaluate(() => JSON.stringify([G, R, DR]));
// Painted scene images mark themselves ready asynchronously (class and --scene-w); that load state is not game content.
const norm = h => h.replace(/\s+/g, " ").replace(/ is-ready/g, "").replace(/ ?style="--scene-w:[^"]*"/g, "");
(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const SO = arg('only','')==='shots';
  // 1. default-off equality: same career, same tab, production vs comparison build with all previews off
  for (const sc of SO ? [] : SC) {
    const a = await boot(b, PROD, sc), c = await boot(b, COMP, sc);
    for (const tab of ["Elections", "Office", "Legislature", "State", "People"]) {
      await show(a, tab); await show(c, tab);
      const [x, y] = await Promise.all([a, c].map(p => p.evaluate(() => document.getElementById("app").innerHTML)));
      const [tx, ty] = await Promise.all([a, c].map(p => p.evaluate(() => document.getElementById("app").innerText)));
      { const X = norm(x), Y = norm(y); let i = 0; while (i < X.length && X[i] === Y[i]) i++; rec(`default DOM equal · ${sc.id} · ${tab}`, X === Y && tx === ty, X === Y ? "" : `differs at ${i}: ${JSON.stringify(X.slice(Math.max(0, i - 60), i + 60))} || ${JSON.stringify(Y.slice(Math.max(0, i - 60), i + 60))}`); }
    }
    rec(`engine state equal · ${sc.id}`, (await snap(a)) === (await snap(c)));
    await c.evaluate(() => stSet("elx", 2, 1)); rec(`settings isolation · ${sc.id}`, await c.evaluate(() => !!localStorage.getItem("rpsSetCh56") && !(localStorage.getItem("rpsSet") || "").includes("elx")) && !(await a.evaluate(() => (localStorage.getItem("rpsSet") || "").includes("elx"))));
    await a.context().close(); await c.context().close();
  }
  if (arg('only','') === 'default') { await b.close(); fs.writeFileSync(path.join(OUT, 'default.json'), JSON.stringify(res, null, 1)); process.exit(res.some(r => !r.ok) ? 1 : 0); }
  const only = arg('only', '');
  // 2. real-click parity: the same click sequence in production and in every variant leaves identical engine state
  const FLOWS = [
    ["explore another office (cdOpen)", "Elections", "button:has-text('Exploring another office')", 1],
    ["withdraw ask shows warning", "Elections", "button:has-text('Withdraw from the race')", 1],
    ["withdraw ask then Not yet", "Elections", ["button:has-text('Withdraw from the race')", "button:has-text('Not yet')"], 2],
    ["withdraw ask then confirm", "Elections", ["button:has-text('Withdraw from the race')", "button:has-text('Withdraw and sit out')"], 2],
    ["fundraise", "Elections", "button:text-matches('^(Raise money|Do it)$')", 1],
    ["first record-ad tier", "Elections", "button:text-matches('^\\\\$\\\\d+k$')", 1],
  ];
  for (const sc of only === 'axe' || SO ? [] : SC.filter(s => ["mid", "governor", "president-primary", "president-general"].includes(s.id))) {
    for (const [name, tab, sel, n] of FLOWS) {
      const sels = Array.isArray(sel) ? sel : [sel], out = [];
      for (const [url, key, v] of [[PROD, null, 0], [COMP, "elx", 1], [COMP, "elx", 2], [COMP, "elx", 3]]) {
        const p = await boot(b, url, sc); await show(p, tab, key, v);
        let ok = true; try { for (const s of sels) { const l = p.locator("#app " + s).first(); if (!(await l.count())) { ok = false; break; } await l.click({ timeout: 3000 }); await p.waitForTimeout(80); } } catch (e) { ok = false; }
        out.push({ ok, s: ok ? await snap(p) : null }); await p.context().close();
      }
      const base = out[0];
      for (let i = 1; i < 4; i++) rec(`click parity · ${sc.id} · ${name} · ${"ABC"[i - 1]} vs shipped`, base.ok ? out[i].ok && base.s === out[i].s : !out[i].ok, !base.ok ? (out[i].ok ? "variant offers a control the shipped screen lacks" : "n/a: shipped screen has no such control here, variant has none either") : !out[i].ok ? "control missing in variant" : "state differs");
    }
  }
  if (arg('only','') === 'click') { await b.close(); process.exit(0); }
  // 3. axe, keyboard and zoom emulation on every variant
  const axeSrc = fs.readFileSync(AXE, "utf8"), ax = [];
  for (const sc of SO ? [] : SC) for (const [tab, key] of [["Elections", "elx"], ["Office", "ofx"]]) for (let v = 0; v <= 3; v++) {
    if (tab === "Office" && sc.id === "no-race" && false) continue;
    const p = await boot(b, COMP, sc); await p.evaluate(() => stSet('rm', 1, 1)); await show(p, tab, key, v); await p.waitForTimeout(500); await p.evaluate(axeSrc);
    const r = await p.evaluate(async () => { const x = await axe.run(document.querySelector("main.view"), { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }); return x.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes[0].html.slice(0, 110) })); });
    const foc = await p.evaluate(() => { const els = [...document.querySelectorAll("main.view button:not([disabled]),main.view a[href],main.view summary,main.view select,main.view input")].filter(e => e.offsetParent); return els.length; });
    const reach = await (async () => { let seen = new Set(); await p.evaluate(() => document.querySelector("main.view").focus()); for (let i = 0; i < 70; i++) { await p.keyboard.press("Tab"); const t = await p.evaluate(() => { const e = document.activeElement; if (!e || !e.closest("main.view")) return null; const r = e.getBoundingClientRect(); return { k: (e.textContent || "").trim().slice(0, 30) + "|" + r.top.toFixed(0) + "|" + r.left.toFixed(0), vis: getComputedStyle(e).outlineStyle !== "none" || getComputedStyle(e).boxShadow !== "none" }; }); if (t) seen.add(t.k); } return seen.size; })();
    ax.push({ sc: sc.id, tab, v, violations: r, focusable: foc, tabbed: reach });
    rec(`axe · ${sc.id} · ${tab} ${v ? "ABC"[v - 1] : "Original"}`, !r.some(x => x.impact === "critical" || x.impact === "serious"), r.map(x => `${x.id}(${x.n})`).join(","));
    await p.context().close();
  }
  fs.writeFileSync(path.join(OUT, "axe-keyboard.json"), JSON.stringify(ax, null, 1));
  const zm = [];
  for (const [z, w, h] of SO ? [] : [[1, 1920, 1080], [1.25, 1536, 864], [1.5, 1280, 720], [2, 960, 540]]) for (const sc of [SC[4], SC[1]]) for (const [tab, key] of [["Elections", "elx"], ["Office", "ofx"]]) for (let v = 1; v <= 3; v++) {
    const p = await boot(b, COMP, sc, [w, h], z); await show(p, tab, key, v); await p.waitForTimeout(150);
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, ov: [...document.querySelectorAll("main.view *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 2 && getComputedStyle(e).position !== "fixed"; }).length }));
    zm.push({ zoom: z, w, sc: sc.id, tab, v, ...m }); rec(`zoom ${z * 100}% (emulated: viewport ${w}px at DPR ${z}) · ${sc.id} · ${tab} ${"ABC"[v - 1]} no horizontal overflow`, m.sw <= m.iw + 1, `sw ${m.sw} iw ${m.iw} overflowing nodes ${m.ov}`);
    if (SHOTS && z !== 1 && sc.id === "president-primary") await p.screenshot({ path: path.join(OUT, `zoom${z * 100}-${tab}-${"ABC"[v - 1]}.jpg`), type: "jpeg", quality: 68 });
    await p.context().close();
  }
  fs.writeFileSync(path.join(OUT, "zoom.json"), JSON.stringify(zm, null, 1));
  // 4. screenshots at four real sizes
  if (SHOTS) for (const sc of arg('scenario','') ? SC.filter(x => x.id === arg('scenario','')) : SC) for (const [tab, key] of [["Elections", "elx"], ["Office", "ofx"]]) for (const [w, h] of [[1280, 800], [1440, 900], [1920, 1080], [2560, 1440]]) {
    const p = await boot(b, COMP, sc, [w, h]);
    for (let v = 0; v <= 3; v++) { await show(p, tab, key, v); await p.waitForTimeout(120); await p.screenshot({ path: path.join(OUT, `${sc.id}-${tab}-${v}-${w}.jpg`), type: "jpeg", quality: 66 }); if (w === 1440) { await p.evaluate(() => { for (const e of [document.querySelector(".shell > .main"), document.scrollingElement]) if (e) e.scrollTop = 99999; }); await p.waitForTimeout(100); await p.screenshot({ path: path.join(OUT, `${sc.id}-${tab}-${v}-1440-lower.jpg`), type: "jpeg", quality: 66 }); await p.evaluate(() => { for (const e of [document.querySelector(".shell > .main"), document.scrollingElement, document.querySelector("main.view")]) if (e) e.scrollTop = 0; }); } }
    await p.context().close();
  }
  await b.close();
  const fail = res.filter(r => !r.ok);
  fs.writeFileSync(path.join(OUT, "browser-results.json"), JSON.stringify({ total: res.length, failed: fail.length, results: res, pageErrors: errs }, null, 1));
  console.log(`\n${res.length - fail.length}/${res.length} passed; page errors: ${errs.length ? errs.slice(0, 5) : "none"}`); process.exit(fail.length || errs.length ? 1 : 0);
})();
