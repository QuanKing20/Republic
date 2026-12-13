"use strict";
// COURTS-VISUAL-GALLERY — first-screen crops, for the local vision models.
//
//   node tools/qa/art-director/courts-crops.js [--width=1440] [--height=900] [--quality=85]
//
// A capture is a full-page PNG: the Courts screen is 1,360–2,550 px tall. A vision model resizes what it is given to
// roughly a million pixels, so a whole page arrives as a thin strip in which nothing is legible — which is what the
// first critique run showed. These crops are the first screen, the frame a player sees, fitted into 1440 × 900 and
// encoded as JPEG. They are derived files: the record stays the record, and `crops.json` names the capture each one
// came from.
//
// The crop is drawn on a canvas from the PNG at its own pixels. It is not a screenshot of the PNG opened in the
// browser: Chromium shows an image document shrunk to fit the window, so a screenshot of a 2,550 px page is the whole
// page at about a third of its size with black bands beside it — the compression these crops exist to remove. The
// first version of this file did exactly that, and the crop reads it produced were reads of a shrunken page.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

(async () => {
  const { chromium } = require("playwright");
  const record = JSON.parse(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"), "utf8"));
  const width = Number(arg("width") || 1440);
  const height = Number(arg("height") || 900);
  const quality = Number(arg("quality") || 85);
  const out = path.join(ROOT, "QA/screenshots/courts-visual/crops");
  fs.mkdirSync(out, { recursive: true });
  const picks = record.runs.filter(r => r.width === width && r.scenario === "standard");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height } });
  const made = [];
  for (const r of picks) {
    const dataUrl = "data:image/png;base64," + fs.readFileSync(path.join(ROOT, r.file)).toString("base64");
    // source rect = the first screen of the capture, in the capture's own pixels; then fitted into the canvas
    const jpeg = await page.evaluate(async ({ url, sw, sh, W, H, q }) => {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      const s = Math.min(W / sw, H / sh), dw = Math.round(sw * s), dh = Math.round(sh * s);
      ctx.drawImage(img, 0, 0, Math.min(sw, img.naturalWidth), Math.min(sh, img.naturalHeight),
        Math.round((W - dw) / 2), Math.round((H - dh) / 2), dw, dh);
      return c.toDataURL("image/jpeg", q / 100);
    }, { url: dataUrl, sw: width, sh: r.height, W: width, H: height, q: quality });
    const name = r.variant + "-" + r.screen + "@" + width + "-top.jpg";
    const dest = path.join(out, name);
    const buf = Buffer.from(jpeg.split(",")[1], "base64");
    fs.writeFileSync(dest, buf);
    made.push({ file: path.relative(ROOT, dest).split(path.sep).join("/"), bytes: buf.length, sha256: sha(buf), from: r.file, variant: r.variant, screen: r.screen });
    process.stderr.write("[crop] " + name + " " + buf.length + " bytes\n");
  }
  await browser.close();
  fs.writeFileSync(path.join(out, "crops.json"), JSON.stringify({
    schema: "republic.courts.crops/1", at: new Date().toISOString(),
    record: { revision: record.target.revision, sha256: sha(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"))) },
    width, height, quality, method: "canvas draw of the capture's first screen, fitted; not a screenshot of an image document",
    crops: made,
  }, null, 1) + "\n");
  console.log(JSON.stringify({ crops: made.length, dir: "QA/screenshots/courts-visual/crops" }));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
