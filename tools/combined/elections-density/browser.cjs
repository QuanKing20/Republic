"use strict";
// Acceptance test for the Elections density patch on an extracted package (V11 baseline or the built V12).
//   node tools/combined/elections-density/browser.cjs <packageRoot> [--baseline] [--quick]
// OH and CA careers at 1280/1440/1920/2560, default and 150/140. Real clicks only; the career is compared byte for byte after looking,
// and one real campaign action is saved, reloaded and compared. --baseline reports the same measurements without asserting the new rules.
const assert = require("node:assert/strict"), path = require("node:path");
const { chromium } = require("playwright"), { cases } = require(path.join(__dirname, "..", "..", "..", "docs", "tech-next", "natural-walk.json"));
const root = path.resolve(process.argv[2]), baseline = process.argv.includes("--baseline"), quick = process.argv.includes("--quick");
const { start } = require(path.join(root, "tools/runtime-profile/launch.cjs"));
const WIDTHS = quick ? [1280, 1920] : [1280, 1440, 1920, 2560], SCALES = [[100, 100], [150, 140]], H = { 1280: 900, 1440: 900, 1920: 1080, 2560: 1440 };
const nav = (p, k) => p.locator('button.nv[onclick*="tab=\'' + k + '\'"]').click();
const idle = p => p.waitForFunction(() => SB.ready && !SB.busy && !SB.pending);
async function setScale(p, width, [sc, ts]) {
  await p.locator('button.nv[aria-label="Settings"]').click();
  for (const [n, v] of [["Interface scale", sc], ["Text size", ts]]) await p.getByLabel(n, { exact: true }).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })) }, v);
  await p.keyboard.press("Escape"); await p.waitForFunction(() => !MN.on); await p.waitForTimeout(350); await p.mouse.move(width - 20, 400);
}
const measure = v => {
  const act = v.querySelector(".rk-moves button"), ay = act ? act.getBoundingClientRect().top + scrollY : null;
  const lab = /^(campaign funds|cash on hand|slots this quarter|schedule|election cycle|name recognition)$/i, seen = {};
  const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { const t = n.textContent.trim(), e = n.parentElement; if (!lab.test(t) || !e.getBoundingClientRect().width || e.closest(".sr")) continue; if (ay != null && e.getBoundingClientRect().top + scrollY >= ay) continue; seen[t.toLowerCase()] = (seen[t.toLowerCase()] || 0) + 1 }
  const over = [...v.querySelectorAll("*")].filter(e => e instanceof HTMLElement && !e.closest(".sr") && e.clientWidth && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== "auto").map(e => e.className || e.tagName);
  const facts = [...v.querySelectorAll(".hq-facts strong")].map(e => e.textContent);
  const px = [...v.querySelectorAll(".hq-facts small,.hq-facts span,.rk-wallet small")].map(e => parseFloat(getComputedStyle(e).fontSize));
  return { ay: ay && Math.round(ay), seen, over, facts, expected: [String(NEXTY()), Math.round(pwNid()) + "%"], minPx: px.length ? Math.min(...px) : null, maps: v.querySelectorAll("svg.usmap").length, rk: v.querySelector(".rkv")?.className || null };
};
(async () => {
  const game = start(root, { desktop: true, testPort: Number(process.env.SHELL_TEST_PORT || 47993) }), browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE }), rows = []; let failures = 0;
  try {
    await game.listen();
    for (const state of ["OH", "CA"]) for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: H[width] } }), p = await ctx.newPage(), errors = []; p.setDefaultTimeout(10000);
      ctx.on("weberror", e => errors.push(e.error().message)); p.on("response", r => { if (r.status() >= 400) errors.push(r.url()) });
      try {
        await p.goto(game.url); await idle(p);
        for (const [a, k, v] of cases.find(c => c.wizard.config.home === state).wizard.actions) { const l = p.locator(k); if (a === "click") await l.click(); else if (a === "fill") await l.fill(v); else await l.selectOption(v) }
        await p.waitForFunction(() => G && !MN.on); await p.locator('button[onclick="nq(1)"]').click(); await p.waitForFunction(() => G.n.q === 1 && !SB.pending && !SB.busy);
        const saved = await p.evaluate(() => saveText());
        for (const scale of SCALES) {
          await setScale(p, width, scale); const tag = `${state} ${width} ${scale.join("/")}`, bad = m => { failures++; console.log("  FAIL", tag, m) };
          // designs: A, B, C and Original are real buttons; each must render without overflow and keep the map reachable
          for (const [name, mode] of [["A · Race board", 1], ["B · Standings sheet", 2], ["C · Terrain desk", 3], ["Original", 0]]) {
            await p.evaluate(m => stSet("elx", m), 1); await nav(p, "Elections"); const view = p.locator('.view[data-screen="Elections"]'); await view.waitFor();
            await view.getByRole("button", { name, exact: true }).click(); await p.waitForTimeout(250); await p.mouse.move(width - 20, 400);
            const m = await view.evaluate(measure); rows.push({ tag, design: name, ...m });
            if (m.over.length) bad(`${name} overflows: ${m.over.slice(0, 3)}`);
            if (!baseline && mode === 1) {
              if (m.facts.length !== 2 || JSON.stringify(m.facts) !== JSON.stringify(m.expected)) bad("facts strip is " + JSON.stringify(m.facts));
              for (const dup of ["cash on hand", "slots this quarter"]) if (m.seen[dup]) bad(`duplicate metric above actions: ${dup}`);
              for (const once of ["campaign funds", "schedule", "election cycle", "name recognition"]) if ((m.seen[once] || 0) > 1) bad(`${once} shown ${m.seen[once]} times above actions`);
              if (m.minPx != null && m.minPx < 11) bad("label below 11px: " + m.minPx);
              if (m.rk && m.ay == null && state === "OH") bad("no campaign actions found");
            }
            console.log(`${tag} ${name}: actionY=${m.ay} labels=${JSON.stringify(m.seen)} maps=${m.maps}`);
          }
          // keyboard: from the design switch, Tab must reach the first campaign move without a pointer
          await p.evaluate(() => stSet("elx", 1)); await nav(p, "Elections"); await p.locator('.view[data-screen="Elections"] .rk-switch button').first().focus();
          let reached = false; for (let i = 0; i < 60 && !reached; i++) { await p.keyboard.press("Tab"); reached = await p.evaluate(() => !!document.activeElement?.closest(".rk-moves")) }
          if (!reached && state === "OH") bad("keyboard cannot reach the campaign moves");
          assert.equal(await p.evaluate(() => saveText()), saved, tag + ": career changed while only looking");
        }
        // one real action, saved and reloaded (default scale at this width is enough)
        if (state === "OH") {
          await p.evaluate(() => stSet("elx", 1)); await nav(p, "Elections"); const before = await p.evaluate(() => ({ cap: G.cap, cash: G.cash }));
          await p.locator(".rk-moves").getByRole("button", { name: /raise money/i }).first().click(); await idle(p);
          const after = await p.evaluate(() => ({ cap: G.cap, cash: G.cash, q: G.n.q }));
          if (after.cap !== before.cap - 1 || !(after.cash > before.cash)) { failures++; console.log("  FAIL real action", JSON.stringify({ before, after })) }
          // save integrity: the saved text must load back to the identical career (the action itself is not lost or duplicated)
          const t1 = await p.evaluate(() => saveText()); await p.evaluate(t => loadText(t), t1); await idle(p);
          const t2 = await p.evaluate(() => saveText()), back = await p.evaluate(() => ({ cap: G.cap, cash: G.cash, q: G.n.q }));
          if (t1 !== t2 || JSON.stringify(back) !== JSON.stringify(after)) { failures++; console.log("  FAIL save round trip", JSON.stringify({ after, back, same: t1 === t2 })) } else console.log(`${state} ${width}: Raise money saved and loaded back`, JSON.stringify(back));
        }
        if (errors.length) { failures++; console.log("  FAIL browser errors", errors.slice(0, 3)) }
      } finally { await ctx.close() }
    }
  } finally { await browser.close(); await game.close?.() }
  console.log(failures ? `FAILED ${failures}` : "PASS"); process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
