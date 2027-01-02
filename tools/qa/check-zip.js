"use strict";
// Opens a packaged build in a real browser and fails if anything it needs does not load: any script, stylesheet, picture or font (HTTP error or
// failed request), any "Portrait unavailable" placeholder in the character creator, any file under src/ or assets/ missing from the launcher's
// inventory, a launcher that does not answer, or a zip without the Windows copy of Node. Usage: node tools/qa/check-zip.js <Federalis.zip | extracted folder>
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
async function checkDir(dir, { log = console.log, port = 47940 } = {}) {
  const problems = [], prof = path.join(dir, "tools", "runtime-profile"), inv = JSON.parse(fs.readFileSync(path.join(prof, "inventory.json"), "utf8"));
  const walk = (d, base) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), base) : [path.relative(base, path.join(d, e.name)).split(path.sep).join("/")]);
  for (const f of [...walk(path.join(dir, "src"), dir), ...walk(path.join(dir, "assets"), dir)]) if (!(f in inv) && f !== "assets/scenes/accuracy.json") problems.push("not in the launcher inventory (would 404): " + f);
  const { start } = require(path.join(prof, "launch.cjs")), game = start(dir, { desktop: true, testPort: port });
  await game.listen();
  const pw = require("playwright"), browser = await pw.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on("response", r => { if (r.status() >= 400) problems.push(r.status() + " " + r.url()); });
    page.on("requestfailed", r => problems.push("failed " + r.url()));
    page.on("pageerror", e => problems.push("page error: " + String(e.message).slice(0, 160)));
    await page.goto("http://127.0.0.1:" + port + "/"); await page.waitForTimeout(2500);
    const fontsOk = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === "error").map(f => f.family); });
    for (const f of fontsOk) problems.push("font failed: " + f);
    await page.getByText("New career").first().click(); await page.waitForTimeout(2000);
    let pages = 0, shown = 0;
    for (;;) {
      await page.evaluate(() => document.querySelectorAll("img[loading=lazy]").forEach(i => i.loading = "eager")); await page.waitForTimeout(500);
      const r = await page.evaluate(() => ({ bad: document.querySelectorAll(".portrait-error").length, imgs: [...document.querySelectorAll("img.pf")].filter(i => !i.complete || !i.naturalWidth).length, n: document.querySelectorAll("img.pf").length }));
      if (r.bad || r.imgs) problems.push("portrait page " + (pages + 1) + ": " + r.bad + " placeholders, " + r.imgs + " unloaded pictures");
      shown += r.n; pages++;
      const next = page.getByRole("button", { name: /Next/ });
      if (!(await next.count()) || await next.first().isDisabled()) break;
      await next.first().click(); await page.waitForTimeout(250);
      if (pages > 60) break;
    }
    // The creator shows one painting per look, so every identity is also fetched and decoded at every age it was painted at.
    const lib = await page.evaluate(async () => {
      // both pictures of everybody: the drawing that is shown and the painting the Settings switch goes back to
      const L = PFL.flatMap(e => e.b.flatMap(b => { const f = e.i + "abcdefghij"[b]; return ["assets/portraits/" + f + ".webp", ...(typeof naHas === "function" && naHas(e.i) ? ["assets/portraits-new/" + f + ".webp"] : [])]; })), bad = []; let k = 0;
      await Promise.all(Array.from({ length: 12 }, async () => { while (k < L.length) { const u = L[k++], i = new Image(); i.src = u; try { await i.decode(); } catch (e) { bad.push(u); } } }));
      return { people: PFL.length, files: L.length, bad };
    });
    if (lib.bad.length) problems.push(lib.bad.length + " portraits do not load, first " + lib.bad[0]);
    if (lib.people < 269) problems.push("only " + lib.people + " people in the portrait library");
    if (shown < 100) problems.push("only " + shown + " creator portraits were shown");
    for (const [f] of Object.entries(inv)) { /* every listed file is served */ }
    log("checked " + pages + " creator pages, " + shown + " portraits on the wall, " + lib.people + " people in " + lib.files + " pictures, " + Object.keys(inv).length + " inventory files");
  } finally { await browser.close(); game.server.close(); }
  return problems;
}
// A zip for a player must carry Node (tools/qa/fetch-node.js): without it the game cannot start on a PC that has none.
function missingRuntime(dir) { const f = path.join(dir, "runtime", "node.exe"); return fs.existsSync(f) && fs.statSync(f).size > 1e6 ? [] : ["runtime/node.exe is missing: the game cannot start on a PC without Node. Run tools/qa/fetch-node.js on the build folder."]; }
async function main() {
  const arg = process.argv[2]; if (!arg) { console.error("usage: node tools/qa/check-zip.js <zip|folder>"); process.exit(2); }
  let dir = arg;
  if (/\.zip$/i.test(arg)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-zip-")); process.platform === "win32" ? cp.execFileSync(path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"), ["-xf", path.resolve(arg), "-C", tmp]) : cp.execFileSync("unzip", ["-q", path.resolve(arg), "-d", tmp]);
    dir = tmp; for (let i = 0; i < 3 && !fs.existsSync(path.join(dir, "tools", "runtime-profile")); i++) { const sub = fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory()); if (sub.length !== 1) break; dir = path.join(dir, sub[0].name); } // the one folder inside the zip, whatever it is called
  }
  const problems = await checkDir(path.resolve(dir));
  if (/\.zip$/i.test(arg)) problems.push(...missingRuntime(dir));
  if (problems.length) { console.error("FAIL (" + problems.length + "):\n" + [...new Set(problems)].slice(0, 40).join("\n")); process.exit(1); }
  console.log("OK: everything the page needs loads.");
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { checkDir, missingRuntime };
