// What a player gets by double-clicking index.html: the page opened as a file, with no launcher and no server.
// node tools/qa/index-file-start.cjs <folder with index.html> [browser ...]   browsers: chromium (default), msedge, chrome, firefox
// In each browser: the shared settings apply, a new career deals painted faces, a quarter is played, the browser is closed and
// opened again, and Continue brings back the same career with the same faces.
"use strict";
const pw = require("playwright"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const root = path.resolve(process.argv[2] || path.join(__dirname, "../../desktop-preview")), names = process.argv.slice(3);
const { PLAY_SETTINGS } = require(path.join(root, "src", "play-settings.js"));
const faces = p => p.evaluate(() => {
  const o = {};
  for (const m of members(pch())) { const x = /src="([^"]+)"/.exec(portrait(m, 64)); o[m.id] = x ? x[1].split("/").pop() : "plate"; }
  return o;
});
async function run(name) {
  const type = name === "firefox" ? pw.firefox : pw.chromium, options = { viewport: { width: 1440, height: 900 } };
  if (name === "msedge" || name === "chrome") options.channel = name;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-file-")), errors = [];
  const open = async () => {
    const context = await type.launchPersistentContext(profile, options), page = await context.newPage();
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(pathToFileURL(path.join(root, "index.html")).href);
    await page.waitForFunction(() => typeof SB !== "undefined" && SB.ready && !SB.busy, null, { timeout: 20000 });
    return { context, page };
  };
  let { context, page } = await open();
  assert.equal(await page.evaluate(() => location.search), "?" + PLAY_SETTINGS, "the shared settings are not on");
  assert.match(await page.locator(".op-unopened").innerText(), /No career is saved here yet.*PLAY-FEDERALIS/s);
  await page.evaluate(() => {
    MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 5, nm: "File Career", age: 40, bg: "teacher", pri: ["edu"], start: "office" });
    G.intro = 0; render();
  });
  await page.getByRole("button", { name: /Advance a quarter/ }).first().click();
  const anyway = page.getByRole("button", { name: /Advance anyway/ }).first();
  await page.waitForFunction(() => G.n.q === 1 || [...document.querySelectorAll("button")].some(b => /Advance anyway/.test(b.textContent)));
  if (await anyway.count()) await anyway.click();
  await page.waitForFunction(() => G.n.q === 1 && !SB.pending && !SB.busy, null, { timeout: 20000 });
  assert.deepEqual(await page.evaluate(() => Object.keys(SB.errors)), [], "the autosave failed");
  const before = await faces(page), painted = Object.values(before).filter(x => x !== "plate").length;
  assert.ok(painted > 5, "only " + painted + " painted faces in the chamber");
  await context.close();
  ({ context, page } = await open());
  await page.getByRole("button", { name: /^Continue/ }).first().click();
  await page.waitForFunction(() => typeof G !== "undefined" && G && !SB.busy, null, { timeout: 20000 });
  assert.deepEqual(await page.evaluate(() => [G.me.nm, G.n.q]), ["File Career", 1]);
  assert.deepEqual(await faces(page), before, "faces changed after reopening");
  await context.close();
  assert.deepEqual(errors, []);
  console.log("OK " + name + ": index.html opened as a file plays, saves and reopens; " + painted + " painted faces in the chamber");
}
(async () => {
  let bad = 0;
  for (const name of names.length ? names : ["chromium"]) try { await run(name); } catch (e) { bad++; console.log("FAIL " + name + ": " + e.message); }
  process.exit(bad ? 1 : 0);
})();
