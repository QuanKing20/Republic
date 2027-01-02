"use strict";
// CH58 verification: axe (all severities), keyboard focus order, real mouse clicks with the fixed footer, Executive case-list cases.
// Usage: node verify.cjs <gameRoot> <out.json>
const fs = require("fs"), path = require("path");
const { SIZES, chromium, open, game, creator } = require("./common.cjs");
const root = path.resolve(process.argv[2]), outFile = process.argv[3];
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const out = { schema: "federalis-ch58-verify/1", axe: [], keyboard: [], clicks: [], exec: [], failures: [] };
const fail = m => { out.failures.push(m); console.log("FAIL", m); };
async function axe(p, sel) {
  await p.addScriptTag({ content: axeSrc });
  return p.evaluate(async sel => { const r = await window.axe.run(document.querySelector(sel) || document); return r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0, 3).map(n => n.target.join(" ")) })); }, sel);
}
async function tabs(p, scope, max = 40) {
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  const seen = [];
  for (let i = 0; i < max; i++) {
    await p.keyboard.press("Tab");
    const f = await p.evaluate(sc => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { k: e.tagName + "|" + (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 20), ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none", inScope: !!e.closest(sc) }; }, scope);
    if (!f) continue; if (seen.some(s => s.k === f.k)) break; seen.push(f);
  }
  return { stops: seen.length, noRing: seen.filter(s => s.inScope && !s.ring).map(s => s.k), order: seen.map(s => s.k).join(" > ").slice(0, 300) };
}
(async () => {
  const b = await chromium.launch();
  for (const mode of ["off", "on"]) {
    const q = "&ch58=" + mode;
    for (const [w, h, dpr, tag] of [...SIZES.map(s => [...s, null]), [720, 450, 2, "200%@1440"], [640, 360, 2, "200%@1280"]]) {
      const size = tag || `${w}x${h}`;
      // creator
      let p = await open(b, root, w, h, dpr, "?ch42=off" + q); await creator(p);
      await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(150);
      for (let i = 0; i < 5; i++) { if (i === 1) await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await p.waitForTimeout(120); }
      let v = await axe(p, ".op-C"); const kb = await tabs(p, ".op-C");
      out.axe.push({ mode, size, screen: "creator", v }); out.keyboard.push({ mode, size, screen: "creator", ...kb });
      if (mode === "on") {
        if (v.length) fail(`axe creator ${size}: ${v.map(x => x.id).join(",")}`);
        if (kb.noRing.length) fail(`no focus ring creator ${size}: ${kb.noRing}`);
        // real click on each route button (Identity), via mouse coordinates
        await p.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll(".op,.op-stage")]) if (e) e.scrollTop = 1e6; }); await p.waitForTimeout(150);
        const box = await p.locator(".op-route button", { hasText: "Identity" }).boundingBox();
        const top = await p.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return e && (e.closest("button") || e).textContent.trim(); }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
        await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(250);
        const step = await p.evaluate(() => MN.step);
        out.clicks.push({ size, screen: "creator route", hit: top, step }); if (step !== 1 || !/Identity/.test(top)) fail(`creator route click ${size}: hit ${top} step ${step}`);
      }
      await p.context().close();
      if (tag) continue;
      // press
      p = await open(b, root, w, h, dpr, "?look=dusk&theme=foundation" + q); await game(p, "News");
      v = await axe(p, "main"); out.axe.push({ mode, size, screen: "press", v });
      if (mode === "on") {
        if (v.length) fail(`axe press ${size}: ${v.map(x => x.id).join(",")}`);
        const btn = p.locator('.mp-index button[data-mp=story]').nth(3); await btn.scrollIntoViewIfNeeded(); const bb = await btn.boundingBox();
        await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(250);
        const pressed = await p.evaluate(() => [...document.querySelectorAll('.mp-index button[data-mp=story]')].findIndex(e => e.getAttribute("aria-pressed") === "true"));
        out.clicks.push({ size, screen: "press story", pressed }); if (pressed !== 3) fail(`press click ${size}: pressed ${pressed}`);
      }
      await p.context().close();
      // executive
      p = await open(b, root, w, h, dpr, "?look=dusk&theme=foundation" + q); await game(p, "Executive");
      v = await axe(p, "main"); out.axe.push({ mode, size, screen: "executive", v });
      if (mode === "on") {
        if (v.length) fail(`axe executive ${size}: ${v.map(x => x.id).join(",")}`);
        for (const n of [0, 1, 2, 3]) {
          const r = await p.evaluate(n => {
            const names = ["Alpha Union v. State of OH", "Beta Group v. State of OH", "Gamma League v. State of OH"];
            const keep = G.ct.cs; G.ct.cs = keep.filter(c => c.st === "closed" || c.lv !== "S").concat(names.slice(0, n).map((nm, i) => ({ id: 90000 + i, nm, lv: "S", st: "trial" })));
            render(); return new Promise(res => setTimeout(() => { const s = [...document.querySelectorAll(".cir-exec-record > section")].find(x => /Before the court/.test(x.textContent)); res({ count: s.querySelector("b").textContent, items: [...s.querySelectorAll("li")].map(l => l.textContent), text: s.innerText.replace(/\n+/g, " | ") }); }, 150));
          }, n);
          out.exec.push({ size, n, ...r });
          const want = Math.min(n, 2);
          if (Number(r.count) !== n) fail(`exec count ${size} n=${n}: ${r.count}`);
          if (n >= 2 && r.items.length !== want) fail(`exec items ${size} n=${n}: ${r.items.length}`);
          if (n === 3 && !/\+1 more/.test(r.text)) fail(`exec +more ${size}`);
          if (n < 2 && /OHBeta|OHGamma/.test(r.text)) fail("exec concatenated");
        }
      }
      await p.context().close();
      // drafting
      p = await open(b, root, w, h, dpr, "?look=dusk&theme=foundation" + q); await game(p, "Draft");
      v = await axe(p, "main"); out.axe.push({ mode, size, screen: "draft", v });
      if (mode === "on") {
        if (v.length) fail(`axe draft ${size}: ${v.map(x => x.id).join(",")}`);
        const info = await p.evaluate(() => { const a = [...document.querySelectorAll("button")].find(e => /Analyze bill/.test(e.textContent)), r = a.getBoundingClientRect(), f = document.querySelector(".foot").getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { bottom: r.bottom, footTop: f.top, hit: hit === a }; });
        out.clicks.push({ size, screen: "draft analyze first paint", ...info });
        if (info.bottom > info.footTop + 0.5 || !info.hit) fail(`draft analyze obscured ${size}: ${JSON.stringify(info)}`);
        const bx = await p.locator("button", { hasText: "Analyze bill" }).boundingBox();
        await p.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.waitForTimeout(400);
        const analyzed = await p.evaluate(() => /Analysis|Bill analysis|Cost|Provision/i.test(document.querySelector("main").innerText));
        out.clicks.push({ size, screen: "draft analyze click", analyzed }); if (!analyzed) fail(`analyze click had no effect ${size}`);
        const kb = await tabs(p, "main.view", 30); out.keyboard.push({ mode, size, screen: "draft", ...kb }); if (kb.noRing.length) fail(`draft focus ring ${size}: ${kb.noRing}`);
      }
      await p.context().close();
    }
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
  console.log("failures:", out.failures.length); await b.close();
})();
