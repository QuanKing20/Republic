// M16 interaction audit: every tab at three sizes, then rapid and repeated clicks on safe controls. Reports page errors, text defects and overflow.
// Run: NODE_PATH=$(npm root -g) node tools/audit-m16.js
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const out = path.resolve(__dirname, "../qa/screenshots/m16/audit"); fs.mkdirSync(out, { recursive: true });
const BAD = /undefined|NaN|\[object|Infinity|\{\{|\bnull\b|\bYes\b vote|vote yes\b|vote no\b/, SKIP = /newGame|mainMenu|MN\.|delGame|resetAll|\bld\(|sv\(|wipe|ngStart|location|Quit/i;
(async () => {
  let last = ""; const b = await chromium.launch(), errs = [], defects = new Set(), over = [];
  for (const [w, h] of (process.argv[2] ? [[+process.argv[2], 900]] : [[1440, 900], [900, 760], [420, 860]])) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.setDefaultTimeout(1000);
    p.on("pageerror", async e => { if (/stepCommittee/.test(e.stack || "")) errs.push("DEBUG " + JSON.stringify(await p.evaluate(() => G.bills.filter(b => { try { const C = cmte(b.ch, b.cm); return !C || !who(C.chair); } catch (x) { return true; } }).map(b => ({ id: b.id, t: b.t, ch: b.ch, cm: b.cm, st: b.st, age: b.age, sp: b.sp && b.sp.id, chair: (cmte(b.ch, b.cm) || {}).chair }))).catch(() => "n/a"))); errs.push(`${w}: ${e.message} @ ${last} | ${(e.stack || "").split("\n").slice(1, 4).join(" <- ").replace(/\s+/g, " ")}`); }); p.on("console", m => m.type() == "error" && errs.push(`${w} console: ${m.text()}`));
    await p.goto(url); await p.waitForTimeout(300);
    await p.click("text=New career"); await p.waitForTimeout(250);
    // the wizard now opens on the painted portrait gallery; walk whatever the current step asks for
    for (let i = 0; i < 10; i++) {
      if (await p.locator('[data-screen="Office"]').count()) break;
      if (await p.locator('.pf-gallery .pfo').count() && !(await p.locator('.pf-gallery .pfo.on').count())) await p.locator('.pf-gallery .pfo').first().click().catch(() => { });
      if (await p.locator("#ng-nm").count()) await p.fill("#ng-nm", "Audit Tester");
      if (await p.locator("#ng-st").count()) { await p.selectOption("#ng-st", "OH").catch(() => { }); await p.click('[data-g="se"][data-v="comp"]').catch(() => { }); }
      if (await p.locator('[data-g="bg"]').count()) await p.locator('[data-g="bg"]').first().click().catch(() => { });
      const nb = p.locator("#wnext"); if (!(await nb.count())) break;
      if (await nb.isDisabled().catch(() => false)) { if (await p.locator("#ng-nm").count()) await p.fill("#ng-nm", "Audit Tester"); }
      await nb.click({ timeout: 1500 }).catch(() => { }); await p.waitForTimeout(280);
    }
    await p.waitForTimeout(300);
    await p.click("text=Got it").catch(() => { });
    const tabs = (await p.$$eval(".nv", e => e.map(x => x.getAttribute("title")))).filter(Boolean);
    for (let round = 0; round < 1; round++) {
      for (const t of tabs) {
        if (/menu|save|settings|how to/i.test(t)) continue;
        await p.click(`.nv[title="${t}"]`).catch(() => { }); await p.waitForTimeout(120);
        const txt = await p.evaluate(() => (document.getElementById("app") || document.body).innerText);
        for (const l of txt.split("\n")) if (BAD.test(l)) defects.add(`${w} ${t}: ${l.trim().slice(0, 120)}`);
        if (await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 4)) over.push(`${w} ${t}: ` + (await p.evaluate(() => { const W = window.innerWidth, o = []; document.querySelectorAll("main *").forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 2 && r.width > 0 && !e.closest("svg")) o.push(e.tagName + "." + (e.className || "") + " " + Math.round(r.right) + " " + (e.innerText || "").slice(0, 24).replace(/\n/g, " ")); }); return o.slice(0, 4).join(" | "); })));
        if (round == 0) await p.screenshot({ path: path.join(out, `${w}-${t.replace(/\W+/g, "_")}.png`), fullPage: true });
        const btns = await p.$$eval("main button[onclick]", e => e.map((x, i) => [i, x.getAttribute("onclick"), x.disabled]));
        let n = 0;
        for (const [i, oc, dis] of btns) {
          if (dis || SKIP.test(oc) || n++ > 7) continue;
          const el = (await p.$$("main button[onclick]"))[i]; if (!el) continue; last = `${t}: ${oc}`;
          await el.click({ timeout: 400 }).catch(() => { }); await el.click({ timeout: 200 }).catch(() => { }); await p.evaluate(() => { if (typeof closeDw == "function") closeDw(); }).catch(() => { });
          if (!global.__bad && await p.evaluate(() => G.bills.some(b => { const C = cmte(b.ch, b.cm); return !C || !who(C.chair); }))) { global.__bad = 1; errs.push("CHAIR MISSING after " + last); }
          await p.click(`.nv[title="${t}"]`, { timeout: 400 }).catch(() => { });
        }
        await p.click("text=Got it").catch(() => { });
      }
      await p.click("#bar button.big").catch(() => { }); await p.waitForTimeout(250);
      for (let g = 0; g < 3; g++) { await p.click("button[onclick='enSkip()']").catch(() => { }); await p.click("button[onclick='enClose()']").catch(() => { }); }
    }
    await p.close();
  }
  fs.writeFileSync(path.join(out, "audit.txt"), `ERRORS:\n${[...new Set(errs)].join("\n") || "none"}\nDEFECTS:\n${[...defects].join("\n") || "none"}\nOVERFLOW:\n${over.join("\n") || "none"}\n`);
  console.log(fs.readFileSync(path.join(out, "audit.txt"), "utf8")); await b.close();
})();
