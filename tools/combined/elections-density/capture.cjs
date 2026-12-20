"use strict";
// Captures the Elections screen of an extracted V11 package for the OH and CA natural-walk careers.
// node tools/combined/elections-density/capture.cjs <packageRoot> <outDir> [--shot=Race,Original]
// Reuses the package's own launcher, so the game runs exactly as shipped. Verifies the saved career is unchanged by looking.
const assert = require("node:assert/strict"), path = require("node:path"), fs = require("node:fs");
const { chromium } = require("playwright"), { cases } = require(path.join(__dirname, "..", "..", "..", "docs", "tech-next", "natural-walk.json"));
const root = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]);
const modes = ((process.argv.find(a => a.startsWith("--shot=")) || "--shot=Race,Original").slice(7)).split(",");
const { start } = require(path.join(root, "tools/runtime-profile/launch.cjs"));
const WIDTHS = [1280, 1440, 1920, 2560], SCALES = [[100, 100], [150, 140]], HEIGHT = { 1280: 900, 1440: 900, 1920: 1080, 2560: 1440 };
const nav = (p, k) => p.locator('button.nv[onclick*="tab=\'' + k + '\'"]').click();
async function setScale(p, width, [sc, ts]) {
  await p.locator('button.nv[aria-label="Settings"]').click();
  for (const [name, value] of [["Interface scale", sc], ["Text size", ts]]) await p.getByLabel(name, { exact: true }).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })) }, value);
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !MN.on); await p.waitForTimeout(350); await p.mouse.move(width - 20, 400);
}
(async () => {
  const game = start(root, { desktop: true, testPort: Number(process.env.SHELL_TEST_PORT || 47996) }), browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
  fs.mkdirSync(out, { recursive: true }); const rows = [];
  try {
    await game.listen();
    for (const state of ["OH", "CA"]) for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: HEIGHT[width] } }), p = await ctx.newPage(), errors = []; p.setDefaultTimeout(10000);
      ctx.on("weberror", e => errors.push(e.error().message));
      try {
        await p.goto(game.url); await p.waitForFunction(() => SB.ready && !SB.pending && !SB.busy);
        for (const [a, k, v] of cases.find(c => c.wizard.config.home === state).wizard.actions) { const l = p.locator(k); if (a === "click") await l.click(); else if (a === "fill") await l.fill(v); else await l.selectOption(v) }
        await p.waitForFunction(() => G && !MN.on); await p.locator('button[onclick="nq(1)"]').click(); await p.waitForFunction(() => G.n.q === 1 && !SB.pending && !SB.busy);
        const saved = await p.evaluate(() => saveText());
        for (const scale of SCALES) {
          await setScale(p, width, scale);
          for (const mode of modes) {
            await nav(p, "Elections"); const view = p.locator('.view[data-screen="Elections"]'); await view.waitFor();
            await p.evaluate(m => stSet("elx", m === "Original" ? 0 : 1), mode); await nav(p, "Elections"); await view.waitFor(); await p.waitForTimeout(250); await p.mouse.move(width - 20, 400);
            const m = await view.evaluate(v => {
              const act = v.querySelector(".rk-moves button, .rk-moves [role=button]") || [...v.querySelectorAll("button")].find(e => e.getBoundingClientRect().width && !e.closest(".rk-switch") && /raise money|fundrais|record ads|declare|file for|campaign activit|rally|appearance/i.test(e.textContent));
              const ay = act ? Math.round(act.getBoundingClientRect().top + scrollY) : null;
              const labels = /^(campaign funds|cash on hand|funds|schedule|slots this quarter|election cycle|name recognition)$/i, above = {};
              const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
              for (let n; (n = w.nextNode());) { const t = n.textContent.trim(), e = n.parentElement; if (!labels.test(t) || !e.getBoundingClientRect().width || e.closest(".sr")) continue; if (ay != null && e.getBoundingClientRect().top + scrollY >= ay) continue; above[t.toLowerCase()] = (above[t.toLowerCase()] || 0) + 1 }
              const over = [...v.querySelectorAll("*")].filter(e => e instanceof HTMLElement && !e.closest(".sr") && e.clientWidth && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== "auto").length;
              const fs = Math.min(...[...v.querySelectorAll(".hq-facts small,.rk-wallet small")].map(e => parseFloat(getComputedStyle(e).fontSize)).filter(Boolean));
              return { firstActionY: ay, metricLabelsAboveActions: above, metricCount: Object.values(above).reduce((a, b) => a + b, 0), overflowing: over, minLabelPx: Number.isFinite(fs) ? fs : null };
            });
            const file = `${state}-${width}-${scale[0]}x${scale[1]}-${mode}.png`; await p.screenshot({ path: path.join(out, file) });
            rows.push({ state, width, scale: scale.join("/"), mode, file, ...m });
            assert.equal(await p.evaluate(() => saveText()), saved, "career changed while only looking");
            assert.deepEqual(errors, []);
          }
        }
      } finally { await ctx.close() }
    }
  } finally { await browser.close(); await game.close?.() }
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(rows, null, 1)); console.log(rows.map(r => `${r.state} ${r.width} ${r.scale} ${r.mode}: firstActionY=${r.firstActionY} metricsAbove=${r.metricCount} overflow=${r.overflowing} minLabel=${r.minLabelPx}`).join("\n"));
})().catch(e => { console.error(e); process.exit(1) });
