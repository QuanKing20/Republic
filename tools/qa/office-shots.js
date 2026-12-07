// Office screen capture: every role at the owner's required sizes, with a pinned
// seed and portrait identity. Controlled scenarios are labelled. The report records
// measurable defects (page errors, undecoded images, horizontal overflow, fixed-bar
// obstruction) rather than only saving pictures.
// Usage: node tools/qa/office-shots.js --tag=before [--only=legislator]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const TAG = (process.argv.find(a => a.startsWith("--tag=")) || "--tag=before").split("=")[1];
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").split("=")[1] || "";
const OUT = path.join(ROOT, "qa", "screenshots", "office", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");

// Pinned world seed and portrait index: every capture in this folder is the same
// character, so before/after comparisons differ only in the code under review.
const SEED = 21, PORTRAIT = -40;

const ROLES = [
  { id: "citizen", label: "Private citizen (natural start)", mode: "citizen", setup: "", q: 4 },
  { id: "organizer", label: "Community organizer (natural start)", mode: "organizer", setup: "", q: 6 },
  { id: "legislator", label: "State representative (natural start)", mode: "office", setup: "", q: 5 },
  { id: "senator", label: "State senator", mode: "office", setup: "G.off=3;syncSeat()", q: 7 },
  { id: "governor", label: "Governor (controlled scenario)", mode: "office", setup: "G.off=1;syncSeat();setExec('gov',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 9 },
  { id: "president", label: "President (controlled scenario)", mode: "office", setup: "G.off=2;syncSeat();setExec('pres',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 13 },
  { id: "former", label: "Former officeholder (controlled scenario)", mode: "former", setup: "", q: 15 },
];

const VIEWS = [
  ["desktop", { width: 1440, height: 900 }, 100],
  ["wide-1920", { width: 1920, height: 1080 }, 100],
  ["wide-2560", { width: 2560, height: 1440 }, 100],
  ["mobile", { width: 390, height: 844 }, 100],
  ["small-320", { width: 320, height: 844 }, 100],
  ["text140", { width: 1440, height: 900 }, 140],
  ["text200", { width: 1440, height: 900 }, 200],
];

// Wait for fonts and for every visible image to have decoded pixels. A path that
// exists but never paints is exactly the defect this check exists to catch.
async function settle(p) {
  await p.evaluate(async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const imgs = [...document.images].filter(i => {
      const r = i.getBoundingClientRect(), s = getComputedStyle(i);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
    });
    await Promise.all(imgs.map(i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve())));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await p.waitForTimeout(80);
}
async function measure(p) {
  return p.evaluate(() => {
    const imgs = [...document.images].filter(i => {
      const r = i.getBoundingClientRect(), s = getComputedStyle(i);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
    });
    const broken = imgs.filter(i => !i.complete || !i.naturalWidth || !i.naturalHeight)
      .map(i => ({ src: (i.getAttribute("src") || "").split("/").pop(), complete: i.complete, w: i.naturalWidth }));
    const bar = document.getElementById("bar");
    const barTop = bar ? bar.getBoundingClientRect().top : null;
    const pt = document.querySelector("main.view .office-head-portrait .pt, main.view .office-head-portrait img");
    const pr = pt ? pt.getBoundingClientRect() : null;
    const career = document.querySelector("main.view .office-path");
    const careerBtn = career ? [...career.querySelectorAll("button")].find(e => {
      const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !e.disabled;
    }) : null;
    const cbr = careerBtn ? careerBtn.getBoundingClientRect() : null;
    const focusables = [...document.querySelectorAll("main.view button,main.view a,main.view input,main.view select")].filter(e => {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
    });
    return {
      viewport: innerWidth + "x" + innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      overflowX: document.documentElement.scrollWidth > innerWidth + 1,
      images: imgs.length, broken,
      // Measured, not asserted here: the run below compares these against the
      // prominence and first-view budgets (the two regressions this guards).
      portrait: pr ? { w: +pr.width.toFixed(1), h: +pr.height.toFixed(1), src: (pt.getAttribute("src") || "").split("/").pop() } : null,
      careerAction: cbr ? {
        label: ([...careerBtn.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("") || careerBtn.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40),
        top: Math.round(cbr.top), bottom: Math.round(cbr.bottom),
        aboveBar: barTop == null || (cbr.bottom <= barTop + 1 && cbr.top >= 0),
      } : null,
    };
  });
}

(async () => {
  const b = await chromium.launch();
  const errors = [], captures = [];
  for (const role of ROLES) {
    if (ONLY && role.id !== ONLY) continue;
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", e => errors.push(role.id + ": " + e.message));
    await p.goto(url);
    await p.waitForTimeout(150);
    const info = await p.evaluate(({ setup, mode, q, seed, portrait }) => {
      newGame({ st: "OH", pt: "D", sd: seed, ix: portrait, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: mode === "citizen" ? "citizen" : mode === "organizer" ? "organizer" : "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < q; i++) tick(1);
      if (mode === "former") { G.off = -1; G.me.cit = 0; G.me.held = 1; syncSeat(); }
      try { eval(setup); } catch (e) { return { err: e.message }; }
      G.en = null; G.intro = 0; tab = "Office"; PRO = null; HLP = 0; MNU = 0; render();
      return { off: G.off, role: OFFN(), name: G.me.nm, portrait: G.me.fx, q: G.n.q, cap: G.cap, open: openI().length, bills: G.bills.length };
    }, { ...role, seed: SEED, portrait: PORTRAIT });
    if (info.err) { errors.push(role.id + ": " + info.err); await p.close(); continue; }
    for (const [name, vp, ts] of VIEWS) {
      await p.setViewportSize(vp);
      await p.evaluate(ts => { stSet("ts", ts, 1); }, ts);
      await p.evaluate(() => window.scrollTo(0, 0));
      await settle(p);
      const m = await measure(p);
      // Nothing may stay stranded behind the fixed quarter bar: scroll to the end
      // and require the last control to clear it.
      const reach = await p.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        const bar = document.getElementById("bar"), barTop = bar ? bar.getBoundingClientRect().top : innerHeight;
        const focusables = [...document.querySelectorAll("main.view button,main.view a[href],main.view input,main.view select,main.view summary")].filter(e => {
          const r = e.getBoundingClientRect(), s = getComputedStyle(e);
          return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
        });
        const last = focusables[focusables.length - 1];
        return { bottom: last ? Math.round(last.getBoundingClientRect().bottom) : 0, barTop: Math.round(barTop), last: last ? (last.getAttribute("aria-label") || last.textContent || "").replace(/\s+/g, " ").trim().slice(0, 30) : "" };
      });
      m.bottomReach = reach;
      await p.evaluate(() => window.scrollTo(0, 0));
      await settle(p);
      await p.screenshot({ path: path.join(OUT, `${role.id}-${name}.png`) });
      if (name === "desktop") await p.screenshot({ path: path.join(OUT, `${role.id}-desktop-full.png`), fullPage: true });
      captures.push({ role: role.id, view: name, ...m });
      // Portrait prominence (PR #134 reference): a later override must never shrink
      // the portrait back to a thumbnail, whatever the viewport or text scale.
      const minPortrait = vp.width >= 1200 ? 150 : vp.width >= 330 ? 82 : 74;
      const portraitShrunk = !m.portrait || m.portrait.w < minPortrait;
      // The first ballot action (citizen and organizer) must be readable without
      // scrolling, clear of the fixed quarter bar.
      const needsCareer = (role.id === "citizen" || role.id === "organizer") && vp.width <= 700;
      const careerHidden = needsCareer && (!m.careerAction || !m.careerAction.aboveBar);
      const unreachable = reach.bottom > reach.barTop + 1;
      const bad = m.overflowX || m.broken.length || unreachable || portraitShrunk || careerHidden;
      if (bad) console.log("DEFECT", role.id, name, JSON.stringify({ overflowX: m.overflowX, broken: m.broken, unreachable, bottomReach: m.bottomReach, portrait: m.portrait, minPortrait, careerAction: m.careerAction }));
    }
    await p.evaluate(() => stSet("ts", 100, 1));
    console.log(role.id.padEnd(10), JSON.stringify(info));
    await p.close();
  }
  const report = { tag: TAG, seed: SEED, portrait: PORTRAIT, generated: new Date().toISOString(), roles: ROLES.map(r => ({ id: r.id, label: r.label })), captures, errors };
  fs.writeFileSync(path.join(OUT, "capture-report.json"), JSON.stringify(report, null, 1));
  const defs = captures.filter(c => c.overflowX || c.broken.length || !c.bottomReach || c.bottomReach.bottom > c.bottomReach.barTop + 1 ||
    !c.portrait || c.portrait.w < (parseInt(c.viewport.split("x")[0], 10) >= 1200 ? 150 : parseInt(c.viewport.split("x")[0], 10) >= 330 ? 82 : 74) ||
    ((c.role === "citizen" || c.role === "organizer") && parseInt(c.viewport.split("x")[0], 10) <= 700 && (!c.careerAction || !c.careerAction.aboveBar)));
  console.log("captures:", captures.length, "defects:", defs.length, "page errors:", errors.length ? errors : "none");
  await b.close();
  if (defs.length || errors.length) process.exitCode = 1;
})();
