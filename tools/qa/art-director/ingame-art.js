// Artwork inside the real screen, not only in a gallery.
//
//   node tools/qa/art-director/ingame-art.js --dir=QA/screenshots/art-next/directions --screen=Office [--out=DIR]
//
// A painting is not judged by its own file. It is judged where the game puts it: an `<img class="scene-paint">` inside
// the editorial banner, under a caption with a fixed scrim, beside a dark panel. A bright painting can make the
// caption unreadable without being a bad painting, and a dark painting can be unreadable too. So this tool loads the
// real `index.html`, plays the real boot sequence, swaps the banner's painting for a candidate, and measures the two
// things the game actually needs:
//
//   1. caption contrast: the WCAG ratio between the caption's own ink colour and the pixels behind it, with the scrim
//      still in place and only the glyphs removed. It is measured from a screenshot, so it includes the painting.
//   2. glare: the mean relative luminance of the picture's visible area against the UI panel. A painting that is much
//      brighter than the interface is tiring to look at for a long session, whatever its art-historical merit.
//
// The screenshots are the evidence: one banner per candidate, plus one full screen for the worst case.
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
// The scenario table and the served page come from the studio, so the capture and the review cannot drift apart.
const VS = require("./visual-studio.js");
const GALLERY = require("./artwork-lab-gallery.js");

const arg = (n, d = "") => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split("=").slice(1).join("=");
const ROOT = path.join(__dirname, "..", "..", "..");
const DIR = path.resolve(ROOT, arg("dir", "QA/screenshots/art-next/directions"));
const SCREEN = arg("screen", "Office");
const OUT = path.resolve(ROOT, arg("out", "QA/screenshots/art-next/ingame"));
const WIDTH = Number(arg("width", "1440")) || 1440;
const URL = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");

const lum = (r, g, b) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

function stats(img, rect) {
  const x0 = Math.max(0, Math.round(rect.x)), y0 = Math.max(0, Math.round(rect.y));
  const x1 = Math.min(img.w, Math.round(rect.x + rect.w)), y1 = Math.min(img.h, Math.round(rect.y + rect.h));
  let n = 0, r = 0, g = 0, b = 0, s = 0, s2 = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * img.w + x) * 4;
    const L = lum(img.data[i], img.data[i + 1], img.data[i + 2]);
    r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; s += L; s2 += L * L; n++;
  }
  if (!n) return null;
  const mean = s / n;
  return { r: r / n, g: g / n, b: b / n, lum: +mean.toFixed(4), sd: +Math.sqrt(Math.max(0, s2 / n - mean * mean)).toFixed(4), n };
}

// ------------------------------------------------------------------------------------------------- screen capture mode
//
//   node tools/qa/art-director/ingame-art.js --screens=all
//
// The candidate mode above judges one painting inside one banner. This mode records the art region of every real
// screen, so the fault detectors in tools/gpu/art_faults.py can be read on the artwork where the game shows it and not
// only on a file in a folder. Nothing is swapped here: these are the shipped pictures, the shipped portraits and the
// shipped vector diagrams, measured in place. Each row names the selector that matched, so a reader can see what was
// measured and a screen that no longer matches is reported instead of silently missing.
// Only regions that hold artwork are listed. A text panel measured with a paint detector says nothing about the art, so
// the Executive and Court rows take the painted hero the screen actually shows and fall back to the vector diagram.
// Where the artwork is on each studio screen, and what kind it should be. The screen list is the studio's own, so a
// screen that has no entry here is captured and recorded as having no artwork rather than left out of the inventory.
const ART = {
  // The picture itself comes first. A card around a painting also holds a portrait and text, and the card's pixels are
  // not the painting: the region this tool screenshots must be the box the picture is drawn in.
  office: { sel: [".office-head>img.scene-paint", ".office-head", ".editorial-hero"], kind: "painting" },
  people: { sel: ["img.pt.pf", "img.pt"], kind: "portrait", pick: "largest" },
  elections: { sel: ["img.pt.pf", "img.pt"], kind: "portrait", pick: "largest" },
  press: { sel: [".press-lead-portrait img.pt", ".press-lead-portrait", "img.pt"], kind: "portrait", pick: "largest" },
  legislature: { sel: [".chamber-plan", ".hemi"], kind: "vector" },
  // The Courts screen draws a vector facade and the docket strip; there is no painted hero on it (measured, not assumed).
  courts: { sel: [".court-strip", ".court-facade"], kind: "vector" },
  executive: { sel: ["header.scene>img.scene-paint", ".xhero>img.scene-paint", ".xhero"], kind: "painting" },
};
const PAINTED = [".office-head", ".editorial-hero", ".xhero", ".scene-paint"];

/**
 * The art region of one screen, with the facts the crop and scale detectors need.
 *
 * `shown` is the share of the picture the frame displays: `cover` cuts, `contain` shows all of it, `fill` stretches it.
 * `scale` is the displayed short side over the picture's own short side, so a 150 px frame drawn from a 96 px picture is
 * reported as an enlargement and not as a sharp one. Both are read from the rendered element, not from a stylesheet.
 */
async function artRegion(page, spec) {
  return page.evaluate((sp) => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      return r.width > 8 && r.height > 8 && st.visibility !== "hidden" && st.display !== "none" && +st.opacity > 0.05;
    };
    const box = (els, lim) => {
      const b = els.filter(vis).map((el) => el.getBoundingClientRect()).slice(0, lim);
      if (!b.length) return null;
      const x = Math.min(...b.map((r) => r.x)), y = Math.min(...b.map((r) => r.y));
      const x2 = Math.max(...b.map((r) => r.x + r.width)), y2 = Math.max(...b.map((r) => r.y + r.height));
      return { x, y, w: x2 - x, h: y2 - y, n: b.length };
    };
    for (const q of sp.sel) {
      let els = [...document.querySelectorAll(q)];
      if (sp.pick === "largest") {
        const big = els.filter(vis).sort((a, b) => {
          const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          return rb.width * rb.height - ra.width * ra.height;
        })[0];
        if (!big) continue;
        els = [big];
      }
      const before = box(els, 1);
      if (!before) continue;
      // `scrollIntoView` moves every scroll container between the picture and the page, including the scene page's own
      // frame; `window.scrollBy` moved only the document, so a picture inside the frame was never reached.
      if (before.y < 8 || before.y + before.h > innerHeight - 8) els[0].scrollIntoView({ block: "center", inline: "nearest" });
      const after = box(box(els, 1) ? els : [], 1);
      if (!after || after.w < 9 || after.h < 9) continue;
      const srcs = [...document.querySelectorAll(sp.sel[0])].filter((el) => el.tagName === "IMG" && el.naturalWidth > 0)
        .slice(0, 12).map((el) => el.getAttribute("src"));
      const el = els.filter(vis)[0];
      const img = el && (el.tagName === "IMG" ? el : el.querySelector("img"));
      // The picture's own box, not the card's. A painted plate may be narrower than the column it sits in, and a card
      // around the picture also holds its portrait and its text: measuring the card would describe the interface, not
      // the paint. The screenshot region is this box too, so the detectors read picture pixels only.
      const ir = img && img.naturalWidth > 0 ? img.getBoundingClientRect() : null;
      const pic = ir ? { x: ir.x, y: ir.y, w: ir.width, h: ir.height } : after;
      const x = Math.max(0, pic.x), y = Math.max(0, pic.y);
      const w = Math.max(0, Math.min(pic.w, innerWidth - x)), h = Math.max(0, Math.min(pic.h, innerHeight - y));
      let element = null;
      if (ir) {
        const st = getComputedStyle(img);
        const fit = st.objectFit || "fill";
        const rw = ir.width || after.w, rh = ir.height || after.h, nw = img.naturalWidth, nh = img.naturalHeight;
        const scale = Math.max(rw / nw, rh / nh);
        const shown = fit === "cover" ? Math.min(1, (rw * rh) / (nw * scale * nh * scale)) : 1;
        element = { tag: img.tagName.toLowerCase(), natural: [nw, nh], displayed: [Math.round(rw), Math.round(rh)],
          fit, shown: +shown.toFixed(3), scale: +Math.max(rw / nw, rh / nh).toFixed(3),
          shortScale: +Math.max(Math.min(rw, rh) / Math.min(nw, nh), 0).toFixed(3),
          // A different box aspect is a crop under `cover` and a distortion only under `fill`: the picture itself is only
          // stretched when the browser is asked to fill a box of another shape.
          stretch: fit === "fill" ? +(Math.abs((rw / rh) / (nw / nh)) - 1).toFixed(3) : 0 };
      }
      // How far past the viewport edge the region reaches, in pixels. A few pixels is the rounding of a layout that fits
      // exactly, so the overhang is recorded and a real one is what counts.
      const overflow = { right: +(pic.x + pic.w - innerWidth).toFixed(1),
        bottom: +(pic.y + pic.h - innerHeight).toFixed(1) };
      return { selector: q, count: sp.pick === "largest" ? document.querySelectorAll(sp.sel[0]).length : els.length,
        portraits: srcs, rect: { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) },
        overflow, clipped: overflow.right > 4 || overflow.bottom > 4, element };
    }
    return null;
  }, spec).catch(() => null);
}

async function captureScreens(specArg, dpr) {
  const wanted = specArg === "all" ? VS.SCENARIOS.map((s) => s.id) : specArg.split(",").map((s) => s.trim()).filter(Boolean);
  const list = wanted.map((id) => VS.byId(id));
  if (!list.length || list.some((s) => !s)) {
    console.error("no known screen matched " + wanted.filter((id) => !VS.byId(id)).join(", "));
    process.exit(2);
  }
  const out = path.resolve(ROOT, arg("screens-out",
    dpr > 1 ? "QA/screenshots/art-next/ingame-screens@2x" : "QA/screenshots/art-next/ingame-screens"));
  fs.mkdirSync(out, { recursive: true });
  // The capture opens the studio's own scenario page, so the measured screen is the reviewed screen. The gallery folder is
  // empty: only `/scene/<id>` and `/game/*` are used, and the page carries the same sandbox the studio's frame carries.
  const served = fs.mkdtempSync(path.join(require("os").tmpdir(), "studio-screens-"));
  const server = GALLERY.serve(served, 0);
  await new Promise((r) => (server.listening ? r() : server.once("listening", r)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 }, deviceScaleFactor: dpr });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  const report = { schema: "federalis.art.ingame-screens/2", at: new Date().toISOString(), width: WIDTH,
    dpr, url: base, studio: "visual-studio.js", rows: [], errors };
  for (const s of list) {
    const before = errors.length;
    await page.goto(base + "/scene/" + s.id);
    await page.waitForFunction(() => document.documentElement.dataset.studioScene ||
      document.documentElement.dataset.studioError, null, { timeout: 30000 }).catch(() => { });
    // Lazy portraits change the page height while they decode, so a region measured before them lands somewhere else a
    // moment later (measured: the people portrait sat 1,959 px down at 2x until the images settled). Load and decode
    // every image first, then measure a page that is not moving.
    // A lazy image outside the viewport never starts loading, so `decode()` on it never settles: each image is given a
    // bounded wait instead of the run waiting on the one picture the browser has chosen not to fetch.
    await page.evaluate(() => Promise.all([...document.images].map((i) => Promise.race([
      i.decode().catch(() => { }), new Promise((r) => setTimeout(r, 250))]))));
    const state = await page.evaluate(() => ({ scene: document.documentElement.dataset.studioScene || null,
      error: document.documentElement.dataset.studioError || null }));
    const spec = ART[s.id];
    const found = spec ? await artRegion(page, spec) : null;
    // The kind follows the selector that actually matched: a fallback from a painted hero to a vector strip must not be
    // reported as a painting, and a screen whose hero is missing must not be reported as measured and clean.
    const kind = spec && found ? (spec.kind === "portrait" ? "portrait"
      : PAINTED.includes(found.selector) || /scene-paint/.test(found.selector) ? "painting" : "vector") : null;
    const row = { screen: s.id, tab: s.tab, stage: s.stage, expected: spec ? spec.kind : "none", kind,
      found: !!found, selector: found ? found.selector : null, count: found ? found.count : 0,
      rect: found ? found.rect : null, clipped: found ? found.clipped : null,
      element: found ? found.element : null, overflow: found ? found.overflow : null,
      portraits: found ? found.portraits : [],
      scene: state.scene, error: state.error || (errors.length > before ? errors.slice(before).join("; ") : null) };
    // A zero-width box is a measurement that did not happen, not a screenshot of nothing: the row stays unmeasured and the
    // run fails at the end instead of throwing (or, worse, recording an empty file as evidence).
    if (found && found.rect && found.rect.w >= 2 && found.rect.h >= 2) {
      const shot = path.join(out, s.id + ".png");
      await page.screenshot({ path: shot, clip: { x: found.rect.x, y: found.rect.y, width: found.rect.w, height: found.rect.h } });
      row.shot = path.relative(ROOT, shot).split(path.sep).join("/");
    }
    if (arg("full", dpr > 1 ? "0" : "1") === "1") {
      const full = path.join(out, s.id + "-full.png");
      await page.screenshot({ path: full });
      row.full = path.relative(ROOT, full).split(path.sep).join("/");
    }
    console.log(JSON.stringify({ screen: s.id, found: row.found, selector: row.selector, kind: row.kind,
      expected: row.expected, rect: row.rect, error: row.error }));
    report.rows.push(row);
  }
  await browser.close();
  server.close();
  fs.rmSync(served, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, "screens.json"), JSON.stringify(report, null, 1));
  const missing = report.rows.filter((r) => r.error || (r.expected !== "none" && !r.shot));
  console.log(JSON.stringify({ ok: missing.length === 0, dpr, screens: report.rows.length,
    art: report.rows.filter((r) => r.shot).length, problems: missing.map((r) => r.screen) }, null, 1));
  process.exit(missing.length ? 1 : 0);
}

(async () => {
  const screensArg = arg("screens", "");
  const dpr = Number(arg("dpr", "1")) || 1;
  if (dpr !== 1 && dpr !== 2) { console.error("--dpr must be 1 or 2, not " + arg("dpr")); process.exit(2); }
  if (screensArg) return captureScreens(screensArg, dpr);
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => /\.(png|webp|jpg)$/i.test(f)).sort() : [];
  if (!files.length) { console.error("no candidates in " + DIR); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
  await page.goto(URL);
  await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await page.evaluate((screen) => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
    for (let i = 0; i < 9; i++) tick(1);
    G.en = null; PRO = null; HLP = 0; MNU = 0;
    tab = screen; render();
  }, SCREEN);
  const hasScene = await page.evaluate(() => !!document.querySelector(".scene-paint"));
  if (!hasScene) { console.error("the " + SCREEN + " screen has no painted banner"); process.exit(2); }

  const orig = await page.evaluate(() => {
    const img = document.querySelector(".scene-paint");
    return { src: img.getAttribute("src"), hero: img.closest(".editorial-hero,.scene,.command-office,.office-head") ? img.closest(".editorial-hero,.scene,.command-office,.office-head").className : null };
  });
  // The Office screen paints into its own container, not into the header; the parent chain decides which one it is.
  const bannerSel = orig.hero && orig.hero.trim() ? "." + orig.hero.trim().split(/\s+/)[0] : ".scene-paint";
  const box = await page.locator(bannerSel).first().boundingBox({ timeout: 8000 }).catch(() => null);
  const report = { schema: "federalis.art.ingame/1", at: new Date().toISOString(), screen: SCREEN, width: WIDTH, url: URL,
    original: orig, banner: box ? { w: Math.round(box.width), h: Math.round(box.height) } : null, rows: [], errors };

  for (const f of files) {
    const file = path.join(DIR, f);
    const dataUrl = "file://" + file.replace(/\\/g, "/");
    const rects = await page.evaluate(async (src) => {
      const img = document.querySelector(".scene-paint");
      await new Promise((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = src;
        setTimeout(resolve, 4000);
      });
      if (img.decode) { try { await img.decode(); } catch (e) { /* reported below */ } }
      const hero = img.closest(".editorial-hero,.scene,.command-office,.office-head") || img.parentElement || img;
      const banner = hero.getBoundingClientRect();
      const texts = [...document.querySelectorAll(".cap h2,.cap p,.cap small,.cap b,.cap a,.cap span,.command-office-inner h2,.command-office-inner p,.command-office-inner small,.command-office-inner b,.command-office-inner span,.office-head h1,.office-head .command-kicker,.office-head-role,.office-head-party")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 2 && r.height > 2 && getComputedStyle(el).visibility !== "hidden";
      });
      const out = texts.map((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return { text: el.textContent.trim().slice(0, 40), color: s.color, size: parseFloat(s.fontSize), weight: +s.fontWeight,
          weightText: el.textContent.trim().split(/\s+/).length, rect: { x: r.x - banner.x, y: r.y - banner.y, w: r.width, h: r.height } };
      });
      const vis = { x: 0, y: 0, w: banner.width, h: banner.height };
      return { rects: out, vis, complete: img.complete && img.naturalWidth > 0, natural: [img.naturalWidth, img.naturalHeight] };
    }, dataUrl);

    // Only the glyphs are hidden: the scrim stays, so the sampled pixels are exactly what the ink sits on.
    await page.evaluate(() => {
      document.querySelectorAll(".cap h2,.cap p,.cap small,.cap b,.cap a,.cap span,.command-office-inner h2,.command-office-inner p,.command-office-inner small,.command-office-inner b,.command-office-inner span,.office-head h1,.office-head .command-kicker,.office-head-role,.office-head-party").forEach((el) => { el.style.visibility = "hidden"; });
    });
    const shot = path.join(OUT, f.replace(/\.[a-z]+$/i, "") + "-" + SCREEN.toLowerCase() + ".png");
    // The banner element, not the <img>: the caption's scrim is a sibling gradient, and it is part of what the ink
    // sits on. Screenshotting the image alone would measure the painting as if the scrim did not exist.
    await page.locator(bannerSel).first().screenshot({ path: shot });
    await page.evaluate(() => {
      document.querySelectorAll(".cap h2,.cap p,.cap small,.cap b,.cap a,.cap span,.command-office-inner h2,.command-office-inner p,.command-office-inner small,.command-office-inner b,.command-office-inner span,.office-head h1,.office-head .command-kicker,.office-head-role,.office-head-party").forEach((el) => { el.style.visibility = ""; });
    });

    const img = decode(fs.readFileSync(shot));
    const painted = stats(img, rects.vis);
    const row = { file: path.relative(ROOT, file).split(path.sep).join("/"), shot: path.relative(ROOT, shot).split(path.sep).join("/"),
      complete: rects.complete, natural: rects.natural, caption: [], picture: painted };
    for (const t of rects.rects) {
      const s = stats(img, t.rect);
      if (!s) continue;
      const fg = String(t.color).match(/rgba?\(([^)]+)\)/);
      if (!fg) continue;
      const [r, g, b] = fg[1].split(",").map(Number);
      const fgL = lum(r, g, b);
      const need = t.size >= 24 || (t.size >= 18.66 && t.weight >= 600) ? 3 : 4.5;
      row.caption.push({ text: t.text, size: +t.size.toFixed(1), ratio: +ratio(fgL, s.lum).toFixed(2), need, behindLum: s.lum, behindSd: s.sd });
    }
    const worst = row.caption.slice().sort((a, b) => a.ratio - b.ratio)[0];
    row.minRatio = worst ? worst.ratio : null;
    row.minNeed = worst ? worst.need : null;
    // Glare: the picture against the panel the interface sits on.
    const panel = await page.evaluate(() => {
      const el = document.querySelector(".view-stage, main.view .panel, main.view .c, main.view") || document.querySelector("main.view");
      const s = getComputedStyle(el);
      return s.backgroundColor;
    });
    const panelRgb = String(panel).match(/rgba?\(([^)]+)\)/);
    row.panel = panel;
    row.glare = panelRgb ? +(painted.lum / Math.max(lum(...panelRgb[1].split(",").map(Number)), 1e-6)).toFixed(2) : null;
    // A banner with no caption found is not a banner that passed: it is a measurement that did not happen.
    row.verdict = !row.complete ? "broken" : row.minRatio == null ? "no-caption"
      : row.minRatio < row.minNeed ? "caption-fails" : "ok";
    report.rows.push(row);
    console.log(JSON.stringify({ file: f, minRatio: row.minRatio, need: row.minNeed, pictureLum: painted && painted.lum, glare: row.glare, verdict: row.verdict }));
  }

  // A full screen for the worst candidate, so the banner is not judged outside its context.
  const worst = report.rows.filter((r) => r.minRatio != null).sort((a, b) => a.minRatio - b.minRatio)[0];
  if (worst) {
    await page.evaluate((src) => { document.querySelector(".scene-paint").src = src; }, "file://" + path.resolve(ROOT, worst.file).replace(/\\/g, "/"));
    await page.waitForTimeout(400);
    const full = path.join(OUT, "worst-" + SCREEN.toLowerCase() + ".png");
    await page.screenshot({ path: full, fullPage: false });
    report.worst = { file: worst.file, shot: path.relative(ROOT, full).split(path.sep).join("/") };
  }
  report.summary = {
    candidates: report.rows.length,
    broken: report.rows.filter((r) => r.verdict === "broken").length,
    captionFails: report.rows.filter((r) => r.verdict === "caption-fails" || r.verdict === "no-caption").length,
    noCaption: report.rows.filter((r) => r.verdict === "no-caption").length,
    minRatio: Math.min(...report.rows.map((r) => (r.minRatio == null ? 99 : r.minRatio))),
    brightest: report.rows.slice().sort((a, b) => (b.picture ? b.picture.lum : 0) - (a.picture ? a.picture.lum : 0))[0]?.file || null,
  };
  fs.writeFileSync(path.join(OUT, "ingame.json"), JSON.stringify(report, null, 1));
  await browser.close();
  console.log(JSON.stringify({ ok: report.summary.broken === 0 && report.summary.captionFails === 0, ...report.summary }, null, 1));
  process.exit(report.summary.broken === 0 && report.summary.captionFails === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
