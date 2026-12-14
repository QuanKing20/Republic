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
const SCREENS = [
  { id: "office", tab: "Office", kind: "painting", role: "legislator", sel: [".office-head", ".editorial-hero"] },
  { id: "people-portrait", tab: "People", kind: "portrait", role: "legislator", sel: ["img.pt.pf", "img.pt"], pick: "largest" },
  { id: "elections-portrait", tab: "Elections", kind: "portrait", role: "legislator", sel: ["img.pt.pf", "img.pt"], pick: "largest" },
  { id: "press-portrait", tab: "News", kind: "portrait", role: "legislator", sel: [".press-lead-portrait img.pt", ".press-lead-portrait", "img.pt"], pick: "largest" },
  { id: "legislature", tab: "Legislature", kind: "vector", role: "legislator", sel: [".chamber-plan", ".hemi"] },
  { id: "courts", tab: "Courts", kind: "painting", role: "president", sel: [".xhero", ".court-strip", ".court-facade"] },
  { id: "executive", tab: "Executive", kind: "painting", role: "president", sel: [".xhero"] },
];
// The Court and Executive screens need the office that owns those powers, so the page is booted once per role.
async function openGame(browser, role) {
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 900 } });
  await page.goto(URL);
  await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await page.evaluate((r) => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
    for (let i = 0; i < 20; i++) tick(1);
    G.en = null; PRO = null; HLP = 0; MNU = 0;
    try {
      if (r === "president") { G.off = 2; syncSeat(); setExec("pres", G.me); G.bud = Math.max(G.bud || 0, (typeof OFFB !== "undefined" && OFFB[2]) || 0); }
      else { G.off = 0; syncSeat(); }
    } catch (e) { /* reported by the screens that need the role */ }
    render();
  }, role);
  return page;
}

async function captureScreens(specArg) {
  const wanted = specArg === "all" ? SCREENS.map((s) => s.id) : specArg.split(",").map((s) => s.trim()).filter(Boolean);
  const list = SCREENS.filter((s) => wanted.includes(s.id));
  if (!list.length) { console.error("no known screen matched " + specArg); process.exit(2); }
  const out = path.resolve(ROOT, arg("screens-out", "QA/screenshots/art-next/ingame-screens"));
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const errors = [];
  const report = { schema: "republic.art.ingame-screens/1", at: new Date().toISOString(), width: WIDTH, url: URL, rows: [], errors };
  const pages = {};
  for (const role of [...new Set(list.map((s) => s.role))]) {
    const page = await openGame(browser, role);
    page.on("pageerror", (e) => errors.push(role + ": " + e.message.slice(0, 160)));
    pages[role] = page;
  }
  for (const s of list) {
    const page = pages[s.role];
    await page.evaluate((t) => { try { tab = t; render(); } catch (e) { } }, s.tab);
    await page.waitForTimeout(350);
    const found = await page.evaluate((spec) => {
      const vis = (el) => {
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        return r.width > 8 && r.height > 8 && st.visibility !== "hidden" && st.display !== "none" && +st.opacity > 0.05;
      };
      // The union of the first N visible boxes: a portrait grid is judged as the region it fills, not as one face.
      const box = (els, lim) => {
        const b = els.filter(vis).map((el) => el.getBoundingClientRect()).slice(0, lim);
        if (!b.length) return null;
        const x = Math.min(...b.map((r) => r.x)), y = Math.min(...b.map((r) => r.y));
        const x2 = Math.max(...b.map((r) => r.x + r.width)), y2 = Math.max(...b.map((r) => r.y + r.height));
        return { x, y, w: x2 - x, h: y2 - y, n: b.length };
      };
      for (const q of spec.sel) {
        let els = [...document.querySelectorAll(q)];
        if (spec.pick === "largest") {
          // The largest rendered portrait on the screen: a face at the size the game shows it, not a 40-pixel avatar.
          const big = els.filter(vis).sort((a, b) => {
            const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
            return rb.width * rb.height - ra.width * ra.height;
          })[0];
          if (!big) continue;
          els = [big];
        }
        const lim = spec.cluster || 1;
        if (!box(els, lim)) continue;
        const before = box(els, lim);
        if (before.y < 0 || before.y + before.h > innerHeight) window.scrollBy(0, before.y - 40);
        const after = box(els, lim);
        if (!after || after.w < 9 || after.h < 9) continue;
        const x = Math.max(0, after.x), y = Math.max(0, after.y);
        const srcs = [...document.querySelectorAll(spec.sel[0])].filter((el) => el.tagName === "IMG" && el.naturalWidth > 0)
          .slice(0, 12).map((el) => el.getAttribute("src"));
        return { selector: q, count: spec.pick === "largest" ? document.querySelectorAll(spec.sel[0]).length : els.length,
          portraits: srcs, rect: { x: Math.round(x), y: Math.round(y),
          w: Math.round(Math.min(after.w, innerWidth - x)), h: Math.round(Math.min(after.h, innerHeight - y)) } };
      }
      return null;
    }, s).catch(() => null);
    // The kind follows the selector that actually matched, not the one the table hoped for: a fallback from a painted
    // hero to a vector strip must not be reported as a painting.
    const PAINTED = [".office-head", ".editorial-hero", ".xhero", ".scene-paint"];
    const kind = s.kind === "portrait" ? "portrait" : found && PAINTED.includes(found.selector) ? "painting" : "vector";
    const row = { screen: s.id, tab: s.tab, kind, role: s.role, found: !!found,
      selector: found ? found.selector : null, count: found ? found.count : 0,
      rect: found ? found.rect : null, portraits: found ? found.portraits : [] };
    if (found) {
      const shot = path.join(out, s.id + ".png");
      await page.screenshot({ path: shot, clip: { x: found.rect.x, y: found.rect.y, width: found.rect.w, height: found.rect.h } });
      row.shot = path.relative(ROOT, shot).split(path.sep).join("/");
      const full = path.join(out, s.id + "-full.png");
      await page.screenshot({ path: full });
      row.full = path.relative(ROOT, full).split(path.sep).join("/");
    }
    console.log(JSON.stringify({ screen: s.id, found: row.found, selector: row.selector, rect: row.rect, kind: s.kind }));
    report.rows.push(row);
  }
  fs.writeFileSync(path.join(out, "screens.json"), JSON.stringify(report, null, 1));
  await browser.close();
  const missing = report.rows.filter((r) => !r.shot).map((r) => r.screen);
  console.log(JSON.stringify({ ok: missing.length === 0, captured: report.rows.filter((r) => r.shot).length, missing }, null, 1));
  process.exit(missing.length ? 1 : 0);
}

(async () => {
  const screensArg = arg("screens", "");
  if (screensArg) return captureScreens(screensArg);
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
  const report = { schema: "republic.art.ingame/1", at: new Date().toISOString(), screen: SCREEN, width: WIDTH, url: URL,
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
