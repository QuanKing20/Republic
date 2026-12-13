"use strict";
// COURTS-VISUAL-GALLERY — first-screen crops, for the local vision models.
//
//   node tools/qa/art-director/courts-crops.js [--width=1440] [--height=900] [--quality=85]
//
// A capture is a full-page PNG: the Courts screen is 2,500–4,200 px tall. A vision model resizes what it is given to
// roughly a million pixels, so a whole page arrives as a thin strip in which nothing is legible — which is what the
// first critique run showed. These crops are the first screen at 1440 × 900, the frame a player sees, encoded as JPEG.
// They are derived files: the record stays the record, and `crops.json` names the capture each one came from.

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
    const from = path.join(ROOT, r.file);
    // Open the PNG as a document and clip the first screen: no canvas, so no tainted-pixel rules to fight.
    await page.goto("file://" + from.split(path.sep).join("/"));
    await page.waitForTimeout(150);
    const name = r.variant + "-" + r.screen + "@" + width + "-top.jpg";
    const dest = path.join(out, name);
    await page.screenshot({ path: dest, type: "jpeg", quality, clip: { x: 0, y: 0, width, height } });
    const buf = fs.readFileSync(dest);
    made.push({ file: path.relative(ROOT, dest).split(path.sep).join("/"), bytes: buf.length, sha256: sha(buf), from: r.file, variant: r.variant, screen: r.screen });
    process.stderr.write("[crop] " + name + " " + buf.length + " bytes\n");
  }
  await browser.close();
  fs.writeFileSync(path.join(out, "crops.json"), JSON.stringify({
    schema: "republic.courts.crops/1", at: new Date().toISOString(),
    record: { revision: record.target.revision, sha256: sha(fs.readFileSync(path.join(ROOT, "QA/screenshots/courts-visual/courts-visual.json"))) },
    width, height, quality, crops: made,
  }, null, 1) + "\n");
  console.log(JSON.stringify({ crops: made.length, dir: "QA/screenshots/courts-visual/crops" }));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
