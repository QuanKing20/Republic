const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const dir = process.argv[2];
const tag = process.argv[3] || "before";
(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const p = await b.newPage({ viewport: { width: 1020, height: 820 } });
  for (const f of ["stories", "elections", "decision"]) {
    const file = path.join(dir, "QA", "screenshots", "screens", "owner", tag, f + "-1440.png");
    const src = "data:image/png;base64," + fs.readFileSync(file).toString("base64");
    await p.setContent('<body style="margin:0;background:#000"><img src="' + src + '" style="width:1000px;display:block"></body>');
    await p.waitForFunction(() => document.images[0] && document.images[0].complete && document.images[0].naturalWidth > 0, { timeout: 5000 }).catch(() => {});
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(process.env.TEMP || "/tmp", f + ".png"), clip: { x: 0, y: 0, width: 1000, height: 620 } });
    console.log("scaled", f);
  }
  await b.close();
})();
