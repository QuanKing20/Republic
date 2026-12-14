// The gallery, checked through its own HTTP server rather than from disk.
//
//   node tools/qa/art-director/gallery-http-check.js [--out=DIR] [--port=8019] [--tag=after] [--expect-revision=SHA]
//
// Three questions, and each one is measurable:
//   1. Does every picture actually paint? An <img> with a 404 or an unreadable byte sequence has naturalWidth 0, and the
//      page still "loads", so the page loading is not evidence.
//   2. Does anything push the page sideways? The document must never be wider than the window, at desktop widths and at a
//      laptop width, because a review page that scrolls horizontally hides evidence to the right of the fold.
//   3. Does the owner's preference control work? Three buttons per frame, a local store, an export. Clicked here for real.
//
// The report pins the revision of the code that built the page and the sha256 of every screenshot, so the evidence names
// exactly what was seen.
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { build, serve } = require("./artwork-lab-gallery");
const { chromium } = require("playwright");

const arg = (n, d = "") => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split("=").slice(1).join("=");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, arg("out", "QA/screenshots/artwork-lab/gallery"));
const BASE = path.resolve(ROOT, arg("base", "."));
const PORT = Number(arg("port", "8019")) || 8019;
const TAG = arg("tag", "after");
const EXPECT = arg("expect-revision", "");
const SHOTS = path.join(ROOT, "QA", "screenshots", "gallery-http", TAG);
const HEAD = (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim(); } catch (e) { return null; } })();
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const WIDTHS = [[1440, 900], [1180, 900], [1024, 800]];

if (EXPECT && HEAD !== EXPECT) {
  console.error(`revision mismatch: expected ${EXPECT}, checkout is ${HEAD}`);
  process.exit(2);
}

(async () => {
  const summary = build({ base: BASE, out: OUT });
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = serve(OUT, PORT);
  const report = {
    schema: "republic.art.lab.gallery.http/1",
    at: new Date().toISOString(),
    revision: HEAD,
    galleryRevision: summary.revision,
    url: `http://127.0.0.1:${PORT}/`,
    widths: WIDTHS.map(([w, h]) => `${w}x${h}`),
    builds: summary.links || null,
    shots: {},
    problems: [],
  };
  const problem = (m) => { report.problems.push(m); console.error("PROBLEM: " + m); };

  const browser = await chromium.launch();
  try {
    for (const [w, h] of WIDTHS) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const failed = [];
      page.on("requestfailed", (r) => failed.push(r.url()));
      page.on("response", (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
      await page.goto(report.url, { waitUntil: "load", timeout: 60000 });
      // Lazy images only decode once they are near the viewport. Scrolling fast is not a promise that they did, so ask
      // every image to decode directly: this is the question "does the byte stream paint", not "was it in view".
      await page.evaluate(async () => {
        document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = "eager"; });
        await Promise.all([...document.images].map(async (i) => {
          try { await i.decode(); } catch (e) { /* an image that cannot decode stays reported below */ }
        }));
      });

      const imgs = await page.evaluate(() => [...document.images].map((i) => ({
        src: i.getAttribute("src"), complete: i.complete, w: i.naturalWidth, h: i.naturalHeight,
      })));
      const broken = imgs.filter((i) => !i.complete || i.w <= 0);
      if (broken.length) problem(`${w}px: ${broken.length} image(s) did not paint: ${broken.slice(0, 4).map((b) => b.src).join(", ")}`);
      if (failed.length) problem(`${w}px: ${failed.length} failed request(s): ${failed.slice(0, 4).join(", ")}`);

      const over = await page.evaluate(() => {
        const doc = document.documentElement;
        const wide = [...document.querySelectorAll("main *, nav *, header *, footer *, #prefbar *")]
          .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1)
          .slice(0, 6)
          .map((e) => `${e.tagName.toLowerCase()}${e.className ? "." + String(e.className).split(" ")[0] : ""}`);
        return { scroll: doc.scrollWidth, inner: window.innerWidth, wide };
      });
      if (over.scroll > over.inner + 1) problem(`${w}px: document is ${over.scroll}px wide in a ${over.inner}px window (${over.wide.join(", ")})`);

      const key = `index-${w}`;
      const file = path.join(SHOTS, `${key}.png`);
      await page.screenshot({ path: file, fullPage: true });
      report.shots[key] = { file: path.relative(ROOT, file).split(path.sep).join("/"), sha256: sha(file), bytes: fs.statSync(file).size };
      report[`w${w}`] = { images: imgs.length, broken: broken.length, failedRequests: failed.length,
        scrollWidth: over.scroll, innerWidth: over.inner, wideElements: over.wide };

      if (w === 1440) {
        // The preference control, exercised. A control that only exists in the markup is not a control.
        const first = page.locator(".pref").first();
        const prefId = await first.getAttribute("data-id");
        const keep = page.locator(`.pref button[data-pref="${prefId}"][data-val="keep"]`).first();
        await keep.click();
        const stored = await page.evaluate((id) => {
          const raw = JSON.parse(localStorage.getItem("republic.owner.prefs.v1") || "{}");
          return { value: raw[id] || null, count: document.getElementById("prefCount").textContent };
        }, prefId);
        if (stored.value !== "keep") problem("the keep button did not store the choice");
        if (stored.count !== "1") problem(`the choice counter says ${stored.count} after one choice`);
        await page.locator(`.pref button[data-pref="${prefId}"][data-val="no"]`).first().click();
        const changed = await page.evaluate((id) => JSON.parse(localStorage.getItem("republic.owner.prefs.v1") || "{}")[id], prefId);
        if (changed !== "no") problem("a second choice did not replace the first");
        const buttons = await page.locator("#prefExport, #prefClear").count();
        if (buttons !== 2) problem("the export and clear controls are not both present");
        report.preferences = { prefId, stored: changed, groups: await page.locator(".pref").count(), buttons: await page.locator(".pref button").count() };

        // Where the judgment sits, so a reader can go straight to it.
        const judge = await page.evaluate(() => {
          const h = document.getElementById("judge");
          if (!h) return null;
          const sec = h.nextElementSibling;
          return { tables: sec.querySelectorAll("table").length, verdicts: sec.querySelectorAll(".prefpill").length,
            overflow: sec.scrollWidth > sec.clientWidth + 1 };
        });
        if (!judge) problem("the judgment section is missing");
        else {
          if (judge.overflow) problem("the judgment section overflows its own box");
          report.judgment = judge;
          const el = await page.locator("#judge").elementHandle();
          await el.scrollIntoViewIfNeeded();
          const jf = path.join(SHOTS, "judgment-1440.png");
          await page.screenshot({ path: jf });
          report.shots["judgment-1440"] = { file: path.relative(ROOT, jf).split(path.sep).join("/"), sha256: sha(jf), bytes: fs.statSync(jf).size };
        }
        report.titles = await page.evaluate(() => [...document.querySelectorAll("main h2")].map((h) => h.textContent.trim()));
      }
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  report.ok = report.problems.length === 0;
  const rf = path.join(SHOTS, "http-check.json");
  fs.writeFileSync(rf, JSON.stringify(report, null, 1));
  console.log(JSON.stringify({ ok: report.ok, problems: report.problems, images: report.w1440 ? report.w1440.images : null,
    widths: report.widths, shots: Object.keys(report.shots), report: path.relative(ROOT, rf).split(path.sep).join("/") }, null, 1));
  process.exit(report.ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
