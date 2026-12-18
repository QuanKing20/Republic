// Chamber 11 evidence: screenshots of the Office (and a few other tabs) in every shell, at desktop sizes and at 200 percent zoom
// (a 1440x900 window zoomed to 200 percent is a 720x450 viewport). Writes JPEGs to qa/shell-1216/ch11/ and a manifest with the
// overlap and hit-test result for each frame. Usage: node tools/qa/shell-1216/capture.cjs [--out=dir]
const L = require("./lib.cjs"), fs = require("fs"), path = require("path");
const arg = k => (process.argv.find(a => a.startsWith("--" + k + "=")) || "").split("=")[1];
const OUT = arg("out") || path.join(L.ROOT, "qa", "shell-1216", "ch11"); fs.mkdirSync(OUT, { recursive: true });
const GEOM = () => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 30 && r.height > 14 }, o = { overlaps: 0, blocked: 0 };
  for (const host of document.querySelectorAll(".office-main,.office-rail,.office-front,.office-deskcol")) { const k = [...host.children].filter(vis);
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = k[i].getBoundingClientRect(), b = k[j].getBoundingClientRect(); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4) o.overlaps++ } }
  for (const b of document.querySelectorAll("main .office-desk button")) { b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (r.width && !(h && (h === b || b.contains(h)))) o.blocked++ }
  scrollTo({ top: 0, behavior: "instant" }); return o;
};
const JOBS = [];
for (const v of [0, 1, 2]) for (const sz of ["1280x720", "1440x900", "1920x1080", "2560x1440"]) JOBS.push(["governor", v, L.SIZES[sz], "Office", sz]);
for (const role of ["citizen", "president", "legislator"]) for (const v of [1, 2]) JOBS.push([role, v, L.SIZES["1440x900"], "Office", "1440x900"]);
for (const v of [1, 2]) for (const [t, w, h] of [["Executive", 1440, 900], ["People", 1440, 900]]) JOBS.push(["governor", v, [w, h], t, w + "x" + h]);
for (const v of [1, 2]) for (const z of [[640, 360], [720, 450], [960, 540]]) for (const role of ["governor", "citizen"]) JOBS.push([role, v, z, "Office", `zoom200-${z[0]}x${z[1]}`]);
(async () => {
  const b = await L.chromium.launch({ args: ["--allow-file-access-from-files"] }), rows = [];
  for (const [role, v, sz, tab, tag] of JOBS) {
    const { p } = await L.open(b, role, v, sz);
    if (tab !== "Office") await p.evaluate(t => { tab = t; PRO = null; render() }, tab);
    await p.mouse.move(sz[0] - 2, sz[1] / 2); await p.waitForTimeout(500);
    const g = await p.evaluate(GEOM); await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; for (const e of document.querySelectorAll("*")) if (e.scrollTop) e.scrollTop = 0; scrollTo(0, 0); }); await p.waitForTimeout(250); const name = `${role}-${tab}-v${v}-${tag}.jpg`;
    await p.screenshot({ path: path.join(OUT, name), type: "jpeg", quality: 82 }); rows.push({ file: name, role, variant: v, tab, size: tag, ...g, errors: p.errors.length }); await p.close();
  }
  fs.writeFileSync(path.join(OUT, "manifest.json"), JSON.stringify(rows, null, 1));
  console.log(rows.length + " frames; overlaps " + rows.reduce((a, r) => a + r.overlaps, 0) + ", blocked controls " + rows.reduce((a, r) => a + r.blocked, 0) + ", page errors " + rows.reduce((a, r) => a + r.errors, 0));
  await b.close();
})();
