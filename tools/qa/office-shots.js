// Office screen capture: every role at the owner's required sizes, with a pinned
// seed and portrait identity. Controlled scenarios are labelled. The report records
// measurable defects (page errors, undecoded images, horizontal overflow, fixed-bar
// obstruction) rather than only saving pictures.
// Usage: node tools/qa/office-shots.js --tag=before [--only=legislator]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..");
const TAG = (process.argv.find(a => a.startsWith("--tag=")) || "--tag=before").split("=")[1];
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").split("=")[1] || "";
// --desk: only the three desktop widths, for the above-the-fold acceptance check.
const DESK = process.argv.includes("--desk");
const OUT = path.join(ROOT, "qa", "screenshots", "office", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");
const EXPECT = (process.argv.find(a => a.startsWith("--expect-revision=")) || "").split("=")[1] || "";
const HEAD = (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim(); } catch (e) { return null; } })();
const GOLDEN = (process.argv.find(a => a.startsWith("--golden=")) || "").split("=")[1] || "";
const sha256 = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
// The scene manifest is the reference for which painted assets ship; a missing
// or altered file is a defect the screenshots alone would not name.
function auditScenes() {
  const dir = path.join(ROOT, "assets", "scenes"), manifestFile = path.join(dir, "index.js");
  const src = fs.readFileSync(manifestFile, "utf8");
  const rows = [...src.matchAll(/"([\w-]+)":\s*\{([^}]*)\}/g)].map(([, key, body]) => ({
    key,
    file: (body.match(/"file":\s*"([^"]+)"/) || [])[1],
    sha: (body.match(/"sha256":\s*"([a-f0-9]{64})"/) || [])[1],
    bytes: +((body.match(/"bytes":\s*(\d+)/) || [])[1] || 0),
  }));
  const out = { manifest: "assets/scenes/index.js", checked: 0, missing: [], altered: [], ok: [] };
  for (const r of rows) {
    if (!r.file) continue;
    const file = path.join(dir, r.file);
    if (!fs.existsSync(file)) { out.missing.push(r.key + ": " + r.file); continue; }
    const buf = fs.readFileSync(file), digest = crypto.createHash("sha256").update(buf).digest("hex");
    if ((r.sha && digest !== r.sha) || (r.bytes && buf.length !== r.bytes)) out.altered.push(r.key + ": " + r.file);
    else out.ok.push(r.key);
    out.checked++;
  }
  return out;
}
if (EXPECT && HEAD !== EXPECT) { console.error("revision mismatch: expected " + EXPECT + ", checkout is " + HEAD); process.exit(2); }

// Pinned world seed and portrait index: every capture in this folder is the same
// character, so before/after comparisons differ only in the code under review.
const SEED = 21, PORTRAIT = -40;

const ROLES = [
  { id: "citizen", label: "Private citizen (natural start)", mode: "citizen", setup: "", q: 4 },
  { id: "organizer", label: "Community organizer (natural start)", mode: "organizer", setup: "", q: 6 },
  { id: "legislator", label: "State representative (natural start)", mode: "office", setup: "", q: 5 },
  { id: "senator", label: "State senator", mode: "office", setup: "G.off=3;syncSeat()", q: 7 },
  // The ticks can pass an election the fixture never contests, which leaves an
  // out-of-office story behind; a sitting member's Office must be measured without it.
  { id: "house", label: "U.S. Representative", mode: "office", setup: "G.off=4;syncSeat();G.me.held=1;G.me.oo=0;G.sx.st=(G.sx.st||[]).filter(s=>s.k!=='out');G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 11 },
  { id: "ussenate", label: "U.S. Senator", mode: "office", setup: "G.off=5;syncSeat();G.me.held=1;G.me.oo=0;G.sx.st=(G.sx.st||[]).filter(s=>s.k!=='out');G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 9 },
  // The ticks can pass an election the fixture never contests, which leaves an out-of-office
  // story behind. A controlled presidential scenario must not be measured with that stale file
  // on the desk, or the capture reports a defect the live game never had.
  { id: "governor", label: "Governor (controlled scenario)", mode: "office", setup: "G.off=1;syncSeat();setExec('gov',G.me);G.me.held=1;G.sx.st=(G.sx.st||[]).filter(s=>s.k!=='out');G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 9 },
  { id: "president", label: "President (controlled scenario)", mode: "office", setup: "G.off=2;syncSeat();setExec('pres',G.me);G.me.held=1;G.sx.st=(G.sx.st||[]).filter(s=>s.k!=='out');G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 13 },
  { id: "former", label: "Former officeholder (controlled scenario)", mode: "former", setup: "", q: 15 },
];

const VIEWS = [
  ["desktop", { width: 1440, height: 900 }, 100],
  ["wide-1920", { width: 1920, height: 1080 }, 100],
  ["wide-2560", { width: 2560, height: 1440 }, 100],
  // The owner's largest requested desktop size. The capture is full-resolution evidence that
  // the composition holds at 3840 rather than only at the three working widths.
  ["wide-3840", { width: 3840, height: 2160 }, 100],
  ["mobile", { width: 390, height: 844 }, 100],
  ["small-320", { width: 320, height: 844 }, 100],
  ["text140", { width: 1440, height: 900 }, 140],
  ["text200", { width: 1440, height: 900 }, 200],
];

// Wait for fonts and for every visible image to have decoded pixels. A path that
// exists but never paints is exactly the defect this check exists to catch.
// Readiness is proven, never waited out: fonts ready, every visible image
// decoded, then two animation frames. No fixed sleep.
async function settle(p) {
  return p.evaluate(async () => {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const vis = i => {
      const r = i.getBoundingClientRect(), s = getComputedStyle(i);
      return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
    };
    // A lazy image below the fold may never start loading, and its decode promise then
    // stays pending for ever: that is what made a capture hang for minutes. Decoding is
    // bounded per image, and an image that has not started is reported as pending, not
    // as a broken image with no pixels.
    const imgs = [...document.images].filter(vis);
    const bounded = list => Promise.all(list.map(i => Promise.race([
      i.decode ? i.decode().catch(() => {}) : Promise.resolve(),
      new Promise(r => setTimeout(r, 1500)),
    ])));
    await bounded(imgs);
    // The painted scene fades in with a finite transition. A screenshot taken during it
    // is a different picture, so wait for finite animations (infinite ones are ignored)
    // and then for two frames. Re-read the live list: a replaced transition can leave a
    // stale finished promise pending.
    const started = Date.now();
    while (Date.now() - started < 2000) {
      const running = (typeof document.getAnimations === "function" ? document.getAnimations() : [])
        .some(a => (a.pending || a.playState === "running") && a.effect && a.effect.getTiming().iterations !== Infinity);
      if (!running) break;
      await new Promise(r => requestAnimationFrame(r));
    }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { images: imgs.length, pending: imgs.filter(i => !i.complete).length };
  });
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
      images: imgs.length, broken, portraitPixels,
      // Measured, not asserted here: the run below compares these against the
      // prominence and first-view budgets (the two regressions this guards).
      portrait: pr ? { w: +pr.width.toFixed(1), h: +pr.height.toFixed(1), src: (pt.getAttribute("src") || "").split("/").pop() } : null,
      careerAction: cbr ? {
        label: ([...careerBtn.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("") || careerBtn.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40),
        top: Math.round(cbr.top), bottom: Math.round(cbr.bottom),
        aboveBar: barTop == null || (cbr.bottom <= barTop + 1 && cbr.top >= 0),
      } : null,
      // The first decision a sitting member can actually make, measured for every role:
      // the audit found the Office acceptable only when this is readable without scrolling.
      firstDecision: (() => {
        // The first thing a player can actually do on the reading column, in document order:
        // a desk decision for a sitting member, the career step before they hold office.
        const main = document.querySelector("main.view .office-main") || document.querySelector("main.view");
        if (!main) return null;
        const ctrl = [...main.querySelectorAll("button,[role=button],a[href],input,select,summary")]
          .filter(e => {
            const r = e.getBoundingClientRect(), s = getComputedStyle(e);
            return r.width > 1 && r.height > 1 && !e.disabled && s.visibility !== "hidden" && s.display !== "none" && !e.closest("[aria-hidden=true]");
          })
          .sort((a, b) => (a.getBoundingClientRect().top + scrollY) - (b.getBoundingClientRect().top + scrollY))[0];
        if (!ctrl) return null;
        const r = ctrl.getBoundingClientRect();
        return {
          label: (ctrl.getAttribute("aria-label") || ctrl.textContent || "").replace(/\s+/g, " ").trim().slice(0, 44),
          top: Math.round(r.top), bottom: Math.round(r.bottom),
          section: ctrl.closest(".office-desk") ? "desk" : ctrl.closest(".office-path") ? "path" : "main",
          aboveBar: barTop == null || (r.bottom <= barTop + 1 && r.top >= 0),
        };
      })(),
    };
  });
}

(async () => {
  // file:// pages taint a canvas drawn from a local image unless Chromium is
  // told to treat local files as same-origin; the pixel check needs that.
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const errors = [], captures = [];
  for (const role of ROLES) {
    if (ONLY && role.id !== ONLY) continue;
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", e => errors.push(role.id + ": " + e.message));
    await p.goto(url);
    await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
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
    for (const [name, vp, ts] of (DESK ? VIEWS.filter(v => v[0] === "desktop" || v[0].startsWith("wide")) : VIEWS)) {
      await p.setViewportSize(vp);
      await p.evaluate(ts => { stSet("ts", ts, 1); }, ts);
      await p.evaluate(() => window.scrollTo(0, 0));
      await settle(p);
      const m = await measure(p);
      await p.screenshot({ path: path.join(OUT, `${role.id}-${name}.png`) });
      if (name === "desktop") await p.screenshot({ path: path.join(OUT, `${role.id}-desktop-full.png`), fullPage: true });
      captures.push({ role: role.id, view: name, ...m });
      // Portrait prominence (PR #134 reference): a later override must never shrink
      // the portrait back to a thumbnail, whatever the viewport or text scale.
      const minPortrait = vp.width >= 1200 ? 150 : vp.width >= 330 ? 82 : 74;
      const portraitShrunk = !m.portrait || m.portrait.w < minPortrait;
      const pixelsFlat = !m.portraitPixels || m.portraitPixels.error || m.portraitPixels.sd < 8 || m.portraitPixels.opaque < 95;
      // The first ballot action (citizen and organizer) must be readable without
      // scrolling, clear of the fixed quarter bar.
      const needsCareer = (role.id === "citizen" || role.id === "organizer") && vp.width <= 700;
      const careerHidden = needsCareer && (!m.careerAction || !m.careerAction.aboveBar);
      // Desktop acceptance for every role: the first decision must be readable without
      // scrolling. A role whose desk starts below the fold fails here, by name.
      const foldHidden = vp.width >= 1100 && (!m.firstDecision || !m.firstDecision.aboveBar);
      const bad = m.overflowX || m.broken.length || portraitShrunk || pixelsFlat || careerHidden || foldHidden;
      const file = path.join(OUT, `${role.id}-${name}.png`);
      m.hash = sha256(file);
      captures[captures.length - 1].hash = m.hash;
      if (bad) console.log("DEFECT", role.id, name, JSON.stringify({ overflowX: m.overflowX, broken: m.broken, portrait: m.portrait, minPortrait, portraitPixels: m.portraitPixels, careerAction: m.careerAction, firstDecision: m.firstDecision, foldHidden }));
      if (vp.width >= 1100) console.log("FOLD", role.id.padEnd(10), name.padEnd(10), m.firstDecision ? `${m.firstDecision.section} "${m.firstDecision.label}" ${m.firstDecision.top}-${m.firstDecision.bottom} ${m.firstDecision.aboveBar ? "above" : "BELOW"}` : "no control");
    }
    await p.evaluate(() => stSet("ts", 100, 1));
    const pixels = captures.filter(c => c.role === role.id && c.portraitPixels).map(c => c.portraitPixels);
    if (pixels.some(x => x.error)) console.log("PORTRAIT PIXELS UNREADABLE", role.id, JSON.stringify(pixels.find(x => x.error)));
    console.log(role.id.padEnd(10), JSON.stringify(info), "portrait px sd", pixels.map(x => x.sd).join("/"));
    await p.close();
  }
  const scenes = auditScenes();
  for (const miss of scenes.missing) console.log("MISSING SCENE", miss);
  for (const alt of scenes.altered) console.log("ALTERED SCENE", alt);
  const report = { tag: TAG, revision: HEAD, expectRevision: EXPECT || null, seed: SEED, portrait: PORTRAIT, generated: new Date().toISOString(), scenes, roles: ROLES.map(r => ({ id: r.id, label: r.label })), captures, errors };
  fs.writeFileSync(path.join(OUT, "capture-report.json"), JSON.stringify(report, null, 1));
  const defs = captures.filter(c => c.overflowX || c.broken.length ||
    !c.portrait || c.portrait.w < (parseInt(c.viewport.split("x")[0], 10) >= 1200 ? 150 : parseInt(c.viewport.split("x")[0], 10) >= 330 ? 82 : 74) ||
    !c.portraitPixels || c.portraitPixels.error || c.portraitPixels.sd < 8 || c.portraitPixels.opaque < 95 ||
    ((c.role === "citizen" || c.role === "organizer") && parseInt(c.viewport.split("x")[0], 10) <= 700 && (!c.careerAction || !c.careerAction.aboveBar)) ||
    (parseInt(c.viewport.split("x")[0], 10) >= 1100 && (!c.firstDecision || !c.firstDecision.aboveBar)));
  const missingGoldens = [];
  if (GOLDEN) {
    for (const c of captures) {
      const g = path.join(path.resolve(GOLDEN), c.role + "-" + c.view + ".png");
      // A committed golden set may cover a subset of views; a view without a
      // golden is reported, not failed, so the gate stays honest about coverage.
      if (!fs.existsSync(g)) { missingGoldens.push(path.basename(g)); continue; }
      const want = sha256(g);
      if (want !== c.hash) { defs.push(c); console.log("GOLDEN DIFF", path.basename(g), c.hash.slice(0, 12), "!=", want.slice(0, 12)); }
    }
  }
  fs.writeFileSync(path.join(OUT, "hashes.json"), JSON.stringify(captures.map(c => ({ file: c.role + "-" + c.view + ".png", sha256: c.hash })), null, 1));
  if (GOLDEN) console.log("golden:", captures.length - missingGoldens.length, "checked,", missingGoldens.length, "without a golden");
  console.log("captures:", captures.length, "defects:", defs.length, "page errors:", errors.length ? errors : "none",
    "| scenes", scenes.ok.length + " ok,", scenes.missing.length + " missing,", scenes.altered.length + " altered");
  await b.close();
  if (defs.length || errors.length) process.exitCode = 1;
})();
