// Office screen capture: every role at the owner's required sizes, with a pinned
// seed and portrait identity. Controlled scenarios are labelled. The report records
// measurable defects (page errors, undecoded images, horizontal overflow, fixed-bar
// obstruction) rather than only saving pictures.
// Usage: node tools/qa/office-shots.js --tag=before [--only=legislator]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const { auditImages } = require("./gui/gui");
const VIS = require("./visual/visibility");
const ROOT = path.join(__dirname, "..", "..");
const TAG = (process.argv.find(a => a.startsWith("--tag=")) || "--tag=before").split("=")[1];
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").split("=")[1] || "";
const EXPECT=(process.argv.find(a=>a.startsWith("--expect-revision="))||"").split("=")[1]||"";
const HEAD=require("node:child_process").execFileSync("git",["rev-parse","HEAD"],{cwd:ROOT,encoding:"utf8"}).trim();
if(EXPECT&&HEAD!==EXPECT)throw Error("Capture revision mismatch");
const OUT = path.join(ROOT, "qa", "screenshots", "office", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");

// Pinned world seed and portrait index: every capture in this folder is the same
// character, so before/after comparisons differ only in the code under review.
const SEED = 21, IDEOLOGY = -40; // Keep ideology separate from the explicit curated portrait identity.

const ROLES = [
  { id: "citizen", label: "Private citizen (natural start)", mode: "citizen", setup: "", q: 4 },
  { id: "organizer", label: "Community organizer (natural start)", mode: "organizer", setup: "", q: 6 },
  { id: "legislator", label: "State representative (natural start)", mode: "office", setup: "", q: 5 },
  { id: "senator", label: "State senator (controlled scenario)", mode: "office", setup: "G.off=3;syncSeat()", q: 7 },
  { id: "governor", label: "Governor (controlled scenario)", mode: "office", setup: "G.off=1;syncSeat();setExec('gov',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 9 },
  { id: "president", label: "President (controlled scenario)", mode: "office", setup: "G.off=2;syncSeat();setExec('pres',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 13 },
  { id: "former", label: "Former officeholder (controlled scenario)", mode: "former", setup: "", q: 15 },
];

const VIEW_PROFILE = process.env.REPUBLIC_VIEW_PROFILE || (process.argv.includes("--desktop-only") ? "desktop" : "all");
if (process.argv.includes("--desktop-only") && VIEW_PROFILE !== "desktop") throw Error("Conflicting desktop-only flag and REPUBLIC_VIEW_PROFILE");
if (!["all", "desktop", "mobile"].includes(VIEW_PROFILE)) throw Error("Unknown REPUBLIC_VIEW_PROFILE: " + VIEW_PROFILE);
const ALL_VIEWS = [
  ["desktop", { width: 1440, height: 900 }, 100],
  ["wide-1920", { width: 1920, height: 1080 }, 100],
  ["wide-2560", { width: 2560, height: 1440 }, 100],
  ["mobile", { width: 390, height: 844 }, 100],
  ["small-320", { width: 320, height: 844 }, 100],
  ["text140", { width: 1440, height: 900 }, 140],
  ["text200", { width: 1440, height: 900 }, 200],
];
// Preserve 320 CSS px in desktop QA: this also models desktop reflow at high zoom.
// 390px first-action phone composition is intentionally opt-in.
const VIEWS = ALL_VIEWS.filter(([name]) => VIEW_PROFILE === "all" || (VIEW_PROFILE === "desktop" ? name !== "mobile" : name === "mobile" || name === "small-320"));
if (!VIEWS.length) throw Error("Empty Office viewport profile");

// Wait for fonts and for every visible image to have decoded pixels. A path that
// exists but never paints is exactly the defect this check exists to catch.
async function settle(p) {
  await p.waitForFunction(() => {
    if (document.fonts && document.fonts.status !== "loaded") return false;
    // Re-read the live animations. A replaced Chromium transition can disappear
    // while its old finished promise remains pending.
    return !document.getAnimations?.().some(animation =>
      (animation.pending || animation.playState === "running") &&
      animation.effect?.getTiming().iterations !== Infinity);
  }, null, { timeout: 5000 });
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}
async function measure(p) {
  return p.evaluate(() => {
    const imgs = [...document.images].filter(i => {
      const r = i.getBoundingClientRect(), s = getComputedStyle(i);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
    });
    const broken = imgs.filter(i => !i.complete || !i.naturalWidth || !i.naturalHeight)
      .map(i => ({ src: (i.getAttribute("src") || "").split("/").pop(), complete: i.complete, w: i.naturalWidth }));
    // A decoded image can still paint nothing (an opaque or transparent asset).
    // Sample the identity portrait's own pixels, not just its dimensions.
    const pimg = document.querySelector("main.view .office-head-portrait img");
    let portraitPixels = null;
    if (pimg && pimg.naturalWidth) {
      try {
        const c = document.createElement("canvas"); c.width = 24; c.height = 29;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(pimg, 0, 0, 24, 29);
        const d = g.getImageData(0, 0, 24, 29).data;
        let n = 0, sum = 0, sum2 = 0, opaque = 0;
        for (let i = 0; i < d.length; i += 4) {
          n++; const l = (d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722);
          sum += l; sum2 += l * l; if (d[i + 3] > 8) opaque++;
        }
        const mean = sum / n, sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
        portraitPixels = { mean: +mean.toFixed(1), sd: +sd.toFixed(1), opaque: +(100 * opaque / n).toFixed(1) };
      } catch (e) { portraitPixels = { error: String(e).slice(0, 60) }; }
    }
    const portrait=document.querySelector(".office-head-portrait img.pt"), header=document.querySelector(".office-head"), scene=header?.querySelector("img.scene-paint");
    const pr=portrait?.getBoundingClientRect(), ps=portrait&&getComputedStyle(portrait), pa=scene&&getComputedStyle(scene);
    const paint={width:pr?.width||0,visible:!!(portrait?.complete&&portrait.naturalWidth&&pr?.width&&pr.height&&ps.display!=="none"&&ps.visibility==="visible"&&Number(ps.opacity)>0),source:portrait?.getAttribute("src")||null,scene:!!(scene?.complete&&scene.naturalWidth&&Number(pa.opacity)>0)};
    const bar = document.querySelector("#bar.cmd");
    const barTop = bar ? bar.getBoundingClientRect().top : null;
    const focusables = [...document.querySelectorAll("main.view button,main.view a,main.view input,main.view select")].filter(e => {
      const r = e.getBoundingClientRect(), s = getComputedStyle(e);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
    });
    // The old signal looked only at the focused control; the loop below re-measures every control with the shared
    // helper, so a button half under the dock is counted even when it is not focused.
    const active=document.activeElement, ar=active?.getBoundingClientRect();
    const underBarActive=barTop!==null&&focusables.includes(active)&&ar.top<innerHeight&&ar.bottom>barTop+1?1:0;
    const overflowNodes=[...document.querySelectorAll("main.view *, .dossier-ribbon *")].map(e=>({e,r:e.getBoundingClientRect()})).filter(({r})=>r.width>1&&r.right>innerWidth+1).sort((a,b)=>b.r.right-a.r.right).slice(0,12).map(({e,r})=>({tag:e.tagName,cls:typeof e.className==="string"?e.className:"svg",right:Math.round(r.right),width:Math.round(r.width)}));
    return {
      viewport: innerWidth + "x" + innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      // The app scrolls inside .shell > .main; the document width cannot see content cut off in that column.
      appScrollWidth: (() => { const a = document.querySelector(".shell > .main"); return a ? a.scrollWidth : null; })(),
      overflowX: (() => { const a = document.querySelector(".shell > .main"); return a ? a.scrollWidth > a.clientWidth + 1 : document.documentElement.scrollWidth > innerWidth + 1; })(),
      images: imgs.length, broken, underBarActive, paint, overflowNodes, portraitPixels,
      firstActionBottom:document.querySelector(".office-career-action")?.getBoundingClientRect().bottom??null, barTop,
    };
  });
}

(async () => {
  const b = await chromium.launch({args:["--allow-file-access-from-files"]});
  const errors = [], captures = [];
  for (const role of ROLES) {
    if (ONLY && role.id !== ONLY) continue;
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", e => errors.push(role.id + ": " + e.message));
    await p.goto(url);
    await p.waitForFunction(()=>typeof newGame==="function"&&typeof render==="function");
    const info = await p.evaluate(({ setup, mode, q, seed, ideology }) => {
      ST.pf=1; const pid=PFL[0]?.i; if(!pid)throw Error("Curated portrait catalog missing");
      newGame({ st: "OH", pt: "D", sd: seed, ix: ideology, app:{...lkRand(seed,0),pid}, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: mode === "citizen" ? "citizen" : mode === "organizer" ? "organizer" : "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < q; i++) tick(1);
      if (mode === "former") { G.off = -1; G.me.cit = 0; G.me.held = 1; G.bud = 0; G.stf = 0; syncSeat(); }
      try { eval(setup); } catch (e) { return { err: e.message }; }
      G.en = null; G.intro = 0; tab = "Office"; PRO = null; HLP = 0; MNU = 0; render();
      return { off: G.off, role: OFFN(), name: G.me.nm, portrait: G.me.app?.pid, q: G.n.q, cap: G.cap, open: openI().length, bills: G.bills.length };
    }, { ...role, seed: SEED, ideology: IDEOLOGY });
    if (info.err) { errors.push(role.id + ": " + info.err); await p.close(); continue; }
    for (const [name, vp, ts] of VIEWS) {
      await p.setViewportSize(vp);
      await p.evaluate(ts => { stSet("ts", ts, 1); }, ts);
      // The app scrolls inside .shell > .main; a previous view must not decide this view's count.
      await p.evaluate(() => { const a = document.querySelector(".shell > .main"); if (a) a.scrollTop = 0; window.scrollTo(0, 0); render(); });
      const imageFindings = await auditImages(p);
      await settle(p);
      const m = await measure(p);
      // Every control, measured against the readable region (sticky ribbon bottom to dock top) and its clipping ancestors.
      const vm = await p.evaluate(VIS.measure, { selectors: "main.view button,main.view a[href],main.view input:not([type=hidden]),main.view select,main.view textarea,main.view summary" });
      const judged = VIS.classifyAll(vm);
      const cut = judged.filter(r => r.status === "partially-visible" || r.status === "clipped" || r.status === "obscured");
      const trapped = await VIS.trapped(p, vm, { only: cut });
      m.scrollTop = vm.scroller ? vm.scroller.scrollTop : 0;
      m.visibility = {
        measured: judged.length,
        controls: judged.filter(r => r.kind !== "svg").length,
        glyphs: judged.filter(r => r.kind === "svg").length,
        byStatus: VIS.byStatus(vm),
        cut: cut.filter(r => r.kind !== "svg").map(r => ({ name: r.name, status: r.status, share: r.share })).slice(0, 12),
        glyphsCut: judged.filter(r => r.kind === "svg" && r.status === "clipped").length,
        trapped: trapped.map(r => ({ name: r.name, status: r.status, kind: r.kind })),
      };
      // The defect gate is on real controls; SVG glyphs are published in `visibility`, not hidden.
      m.underBar = trapped.filter(r => r.kind !== "svg").length;
      m.broken.push(...imageFindings.map(({ msg }) => ({ error: msg })));
      m.portraitDefect=!m.portraitPixels||!!m.portraitPixels.error||m.portraitPixels.sd<8||m.portraitPixels.opaque<95||!m.paint.visible||!m.paint.scene||!m.paint.source?.startsWith("assets/portraits/")||(ts===100&&m.paint.width<(vp.width>=1100?150:78)-1);
      m.actionDefect=m.barTop===null||(ts===100&&vp.width===390&&["citizen","organizer"].includes(role.id)&&m.firstActionBottom!==null&&m.firstActionBottom>m.barTop+1);
      await p.screenshot({ path: path.join(OUT, `${role.id}-${name}.png`) });
      if (name === "desktop") await p.screenshot({ path: path.join(OUT, `${role.id}-desktop-full.png`), fullPage: true });
      captures.push({ role: role.id, view: name, portraitId: info.portrait, ...m });
      const bad = m.overflowX || m.broken.length || m.underBar || m.portraitDefect || m.actionDefect;
      if (bad) console.log("DEFECT", role.id, name, JSON.stringify(m));
    }
    await p.evaluate(() => stSet("ts", 100, 1));
    console.log(role.id.padEnd(10), JSON.stringify(info));
    await p.close();
  }
  const report = { revision:HEAD, tag: TAG, viewportProfile: VIEW_PROFILE, selectedViews: VIEWS.map(([name])=>name), seed: SEED, ideology: IDEOLOGY, generated: new Date().toISOString(), roles: ROLES.map(r => ({ id: r.id, label: r.label })), captures, errors };
  const expected = ROLES.filter(r=>!ONLY||r.id===ONLY).length * VIEWS.length;
  if (!expected || captures.length !== expected) errors.push(`Capture coverage mismatch: ${captures.length}/${expected}`);
  report.expectedCaptures=expected;
  fs.writeFileSync(path.join(OUT, "capture-report.json"), JSON.stringify(report, null, 1));
  const defs = captures.filter(c => c.overflowX || c.broken.length || c.underBar || c.portraitDefect || c.actionDefect);
  console.log("captures:", captures.length, "defects:", defs.length, "page errors:", errors.length ? errors : "none");
  await b.close();
  if (defs.length || errors.length) process.exitCode = 1;
})();
