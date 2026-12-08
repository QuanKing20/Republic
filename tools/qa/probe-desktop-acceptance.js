#!/usr/bin/env node
"use strict";
// Desktop alpha acceptance through the real interface (no injected outcomes): navigation across all workspaces,
// legislative drafting, a declared campaign and its hiring controls, a save/reload round-trip, the governor/House/
// presidential career phases, and the executive, congressional and legislative interactions (order, chamber, dossier).
// Objective facts only: console errors, rendered text, control state, cash arithmetic, geometry and overflow.
//   node tools/qa/probe-desktop-acceptance.js [--sizes=1920x1080,2560x1440] [--out=DIR] [--screenshots=DIR]
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const arg = n => { const a = process.argv.find(x => x === "--" + n || x.startsWith("--" + n + "=")); return a === undefined ? null : a.includes("=") ? a.slice(n.length + 3) : true; };
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report"));
const SHOTS = path.resolve(arg("screenshots") || path.join(ROOT, "qa/screenshots/alpha-verify"));
const SIZES = (arg("sizes") || "1920x1080,2560x1440").split(",").map(s => s.split("x").map(Number));
// rail label → internal tab key (the rail says Chamber/Drafting/Nation/Press; the screens are Legislature/Draft/State/News)
const TABS = [["Office", "Office"], ["Stories", "Stories"], ["People", "People"], ["Elections", "Elections"], ["Chamber", "Legislature"], ["Drafting", "Draft"], ["Laws", "Laws"], ["Executive", "Executive"], ["Courts", "Courts"], ["Justice", "Justice"], ["Nation", "State"], ["Economy", "Economy"], ["Energy", "Energy"], ["Press", "News"], ["History", "History"]];
const report = { schema: "republic.desktop-acceptance/1", revision: null, runs: [], failures: [], notes: [] };
const fail = (where, what, extra) => { report.failures.push({ where, what, ...(extra || {}) }); };

(async () => {
  const { chromium } = require("playwright");
  const b = await chromium.launch({ args: ["--allow-file-access-from-files", "--force-color-profile=srgb"] });
  fs.mkdirSync(SHOTS, { recursive: true });
  for (const [w, h] of SIZES) {
    const run = { size: [w, h], checks: [] };
    const page = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    const ok = (name, cond, detail) => { run.checks.push({ name, ok: !!cond, detail: detail || null }); if (!cond) fail(`${w}x${h}`, name, detail); };
    const q = () => page.evaluate(() => (typeof G === "undefined" || !G || !G.n) ? { q: null, office: null, name: null, cash: null, tab: "", run: null, camp: false } : ({ q: G.n.q, office: G.off, name: G.me.nm, cash: G.cash, tab: typeof tab === "string" ? tab : "", run: G.run, camp: !!(G.camp && !G.camp.dead) }));

    await page.goto("file://" + path.join(ROOT, "index.html"));
    await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function", null, { timeout: 15000 });
    await page.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.plat = ["edu", "hlt"]; render(); });
    await page.waitForTimeout(300);

    // 1. Office renders, no sideways scroll, one primary action
    const office = await page.evaluate(() => {
      const main = document.querySelector("#main-content");
      const r = main.getBoundingClientRect();
      return { text: main.innerText.replace(/\s+/g, " ").trim(), w: r.width, overflow: document.documentElement.scrollWidth - innerWidth, buttons: [...main.querySelectorAll("button")].filter(b => b.offsetParent).length };
    });
    ok("Office renders content", office.text.length > 120, office.text.length);
    ok("Office does not scroll sideways", office.overflow <= 2, office.overflow);
    ok("Office exposes player actions", office.buttons >= 3, office.buttons);
    await page.screenshot({ path: path.join(SHOTS, `office-${w}.png`) });

    // 2. Navigation: every workspace opens from the rail and paints content
    for (const [label, key] of TABS) {
      const btn = page.locator(`.rail nav button[aria-label="${label}"]`).first();
      const alt = page.locator(`.rail nav button:has-text("${label}")`).first();
      const target = (await btn.count()) ? btn : alt;
      if (!(await target.count())) { ok(`nav ${label}`, false, "control missing"); continue; }
      await target.click();
      await page.waitForTimeout(90);
      const st = await page.evaluate(() => { const m = document.querySelector("#main-content"); return { len: m.innerText.trim().length, screen: m.dataset.screen, overflow: document.documentElement.scrollWidth - innerWidth }; });
      ok(`nav ${label}`, st.len > 60 && st.screen === key, st);
      ok(`nav ${label} no sideways scroll`, st.overflow <= 2, st.overflow);
    }

    // 3. Drafting: type a bill, analyze it, read the analysis, file it if allowed
    await page.locator('.rail nav button[aria-label="Drafting"]').first().click();
    await page.waitForTimeout(150);
    await page.fill("#tx", "Title: Neighborhood Schools Act\nFund school construction with $200 million from the reserve");
    await page.waitForTimeout(120);
    const analyze = page.locator('button:has-text("Analyze")').first();
    if (await analyze.count()) { await analyze.click(); await page.waitForTimeout(250); }
    const draft = await page.evaluate(() => {
      const st = document.querySelector("#dst"); const btn = document.querySelector("#dbtn");
      const rows = [...document.querySelectorAll("#main-content .dfrow, #main-content table tr")].map(x => x.innerText.replace(/\s+/g, " ").trim()).filter(Boolean);
      return { status: st ? st.textContent.trim() : null, statusClass: st ? st.className : null, canFile: btn ? !btn.disabled : null, rows: rows.slice(0, 6), title: (document.querySelector("#main-content h2") || {}).textContent || "" };
    });
    ok("Drafting analyzes the typed bill", /matches this draft/i.test(draft.status || ""), draft);
    ok("Drafting shows what the bill does", draft.rows.length > 0, draft.rows.length);
    await page.screenshot({ path: path.join(SHOTS, `drafting-${w}.png`) });

    // 4. Campaign: reach a filing window through the real control, declare, then use the hiring controls
    await page.locator('.rail nav button[aria-label="Elections"]').first().click();
    let declared = false;
    for (let i = 0; i < 10 && !declared; i++) {
      await page.waitForTimeout(120);
      const declare = page.locator('button[onclick="cdAsk(\'seat\')"]').first();
      if (await declare.count()) {
        await declare.click(); await page.waitForTimeout(150);
        const file = page.locator('button[onclick="cdFile(\'seat\')"]').first();
        if (await file.count()) { await file.click(); await page.waitForTimeout(220); declared = (await q()).camp; }
        if (!declared) { const back = page.locator('button:has-text("Cancel"), button:has-text("Back")').first(); if (await back.count()) await back.click(); }
      }
      if (!declared) {
        const adv = page.locator('#bar button:has-text("Advance a quarter")').first();
        if (!(await adv.count())) break;
        await adv.click(); await page.waitForTimeout(220);
        for (const b2 of await page.locator('.night button, .mm button').all()) { if (await b2.isVisible()) { await b2.click().catch(() => { }); await page.waitForTimeout(150); } }
      }
    }
    ok("a campaign can be declared through the interface", declared, await q());
    if (declared) {
      // a fresh campaign treasury is empty: raise money through the real control before hiring
      for (let i = 0; i < 3; i++) {
        const raised = await page.evaluate(() => [...document.querySelectorAll('button[onclick="fund()"]')].some(b => !b.disabled && b.offsetParent));
        if (!raised) break;
        await page.locator('button[onclick="fund()"]').first().click(); await page.waitForTimeout(200);
        if ((await q()).cash > 0) break;
      }
      const hire = await page.evaluate(() => [...document.querySelectorAll('button[onclick^="hqHire"]')].map(b => ({ label: b.textContent.trim(), disabled: b.disabled, onclick: b.getAttribute("onclick") || "", role: (b.getAttribute("onclick") || "").match(/'([a-z0-9]+)'/i)?.[1] })));
      ok("hiring controls are present", hire.length >= 2, hire.length);
      const enabled = hire.filter(x => !x.disabled), blocked = hire.filter(x => x.disabled);
      ok("at least one hire is affordable with a fresh campaign treasury", enabled.length >= 1, enabled.map(x => x.label));
      if (enabled.length) {
        // the card quotes dollars; G.cash is kept in thousands, so compare in the same unit
        const before = await q(), amount = Number((enabled[0].label.match(/\$([\d,]+)/) || [])[1]?.replace(/,/g, "")) / 1000;
        await page.locator('button[onclick="' + enabled[0].onclick + '"]').first().click();
        await page.waitForTimeout(300);
        const after = await q();
        const onStaff = await page.evaluate(r => { try { return !!(typeof HQ === "function" && HQ()[r]); } catch (e) { return false; } }, enabled[0].role);
        ok("hiring charges exactly the quoted amount", Number.isFinite(amount) && Math.abs((before.cash - after.cash) - amount) < 1, { before: before.cash, after: after.cash, amount });
        ok("the hired role appears on staff", onStaff, null);
        await page.screenshot({ path: path.join(SHOTS, `hiring-${w}.png`) });
      }
      if (blocked.length) {
        const before = await q();
        await page.locator('button[onclick="' + blocked[0].onclick + '"]').first().click({ force: true }).catch(() => { });
        await page.waitForTimeout(150);
        ok("a disabled hire changes nothing", (await q()).cash === before.cash, blocked[0].label);
      }
    }

    // 5. Save and reload: the career comes back at the same quarter and office
    const saved = await q();
    // the in-game Save & Load drawer is the player's save path
    const railSave = page.locator('.rail .foot button[aria-label="Save and load"]').first();
    if (await railSave.count()) { await railSave.click(); await page.waitForTimeout(250); }
    const slotSelect = page.locator('#sl').first();
    ok("the save panel offers a slot", await slotSelect.count() > 0, null);
    if (await slotSelect.count()) {
      await slotSelect.selectOption("1");
      const saveBtn = page.getByRole("button", { name: "Save", exact: true }).first();
      if (await saveBtn.count()) { await saveBtn.click(); await page.waitForTimeout(500); }
    }
    const stored = await page.evaluate(() => Object.keys(localStorage).filter(k => /^rps|^rpm/.test(k)).length);
    ok("the save is written to browser storage", stored > 0, stored);
    await page.screenshot({ path: path.join(SHOTS, `save-drawer-${w}.png`) });
    await page.reload();
    await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 15000 });
    await page.waitForTimeout(300);
    const cont = page.locator('button:has-text("Continue career"), button:has-text("Continue")').first();
    if (await cont.count()) { await cont.click(); }
    else {
      const loadCareer = page.locator('button:has-text("Load career")').first();
      if (await loadCareer.count()) { await loadCareer.click(); await page.waitForTimeout(300); }
      const slot = page.locator('button[onclick="mnLoad(\'1\')"]').first();
      if (await slot.count()) { await slot.click(); }
    }
    await page.waitForFunction(() => typeof G !== "undefined" && G && G.n, null, { timeout: 10000 }).catch(() => { });
    await page.waitForTimeout(300);
    const loaded = await q();
    ok("the save reloads at the same quarter", loaded.q === saved.q, { saved: saved.q, loaded: loaded.q });
    ok("the save reloads the same career", loaded.office === saved.office && loaded.name === saved.name, { saved: saved.name, loaded: loaded.name });
    await page.screenshot({ path: path.join(SHOTS, `reloaded-${w}.png`) });

    // 6. Career phases: the same interface driven in the governor's mansion, a House office and the Oval Office.
    //    Each state is entered through the game's own seating functions and then operated with real clicks.
    const phases = [[1, "Governor"], [4, "U.S. Representative"], [2, "President"]];
    for (const [off, label] of phases) {
      await page.evaluate(k => {
        G.off = k; syncSeat(); if (k === 1) setExec("gov", G.me); if (k === 2) setExec("pres", G.me);
        G.inbox = []; tab = "Office"; render();
      }, off);
      await page.waitForTimeout(350);
      const txt = await page.evaluate(() => document.querySelector("#main-content").innerText.replace(/\s+/g, " "));
      ok(`${label}: Office names the office`, txt.includes(label), txt.slice(0, 90));
      ok(`${label}: Office has real actions`, await page.locator("#main-content button:not([disabled])").count() >= 2, null);
      const before = await page.evaluate(() => ({ cap: G.cap, q: G.n.q, ord: (G.ex && G.ex.or || []).length, tab }));
      const main = page.locator("#main-content");
      let acted = null;
      for (const selector of [".office-order button:enabled", ".office-act-row button:enabled", ".office-desk button:enabled"]) {
        const action = main.locator(selector).first();
        if (!await action.count()) continue;
        acted = (await action.innerText()).trim().slice(0, 40);
        await action.click({ timeout: 4000 });
        break;
      }
      await page.waitForTimeout(400);
      const after = await page.evaluate(() => ({ cap: G.cap, q: G.n.q, ord: (G.ex && G.ex.or || []).length, tab, msg: typeof msg === "string" ? msg.slice(0, 80) : "" }));
      // an effect is a spent slot, a signed order, a quarter passed, or a real navigation (a desk card that opens the drafting desk)
      ok(`${label}: a desk action runs and changes state`, !!acted && (after.cap !== before.cap || after.ord !== before.ord || after.q !== before.q || after.tab !== before.tab), { acted, before, after });
      await page.screenshot({ path: path.join(SHOTS, `career-${off}-${w}.png`) });
    }
    // the House roll is reachable from the rail and shows the federal chamber, not the state one
    await page.evaluate(() => { G.off = 4; syncSeat(); tab = "Office"; render(); });
    await page.getByRole("button", { name: "Chamber", exact: true }).first().click();
    await page.locator('#main-content button[onclick^="CHV=\'USH\'"]').first().click();
    await page.waitForTimeout(300);
    const house = await page.evaluate(() => ({ chv: CHV, txt: document.querySelector("#main-content").innerText.replace(/\s+/g, " ").slice(0, 120) }));
    ok("the House chamber opens the federal roll", house.chv === "USH" && /House/.test(house.txt), house.txt.slice(0, 80));

    // 7. Executive, congressional and legislative interaction: a real order, a real chamber switch, a real dossier.
    //    Each check reads state the click itself produced, so a control that renders but does nothing fails it.
    await page.evaluate(() => { G.off = 2; syncSeat(); setExec("pres", G.me); tab = "Executive"; render(); });
    await page.waitForTimeout(340);
    const exBefore = await page.evaluate(() => ({ ord: ((G.ex && G.ex.ord) || []).length, cap: G.cap }));
    const order = await page.evaluate(() => {
      const b = [...document.querySelectorAll("#main-content button")].find(x => !x.disabled && (x.getAttribute("onclick") || "").startsWith("xOrder("));
      if (!b) return null; const t = (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 46); b.click(); return t;
    });
    await page.waitForTimeout(400);
    const exAfter = await page.evaluate(() => ({ ord: ((G.ex && G.ex.ord) || []).length, cap: G.cap, last: ((G.ex && G.ex.ord) || []).slice(-1)[0] || null }));
    ok("an executive order is signed through the Executive tab", !!order && exAfter.ord === exBefore.ord + 1, { order, before: exBefore.ord, after: exAfter.ord });
    ok("signing an order spends the slot its button quotes", !order || exAfter.cap === exBefore.cap - 1, { before: exBefore.cap, after: exAfter.cap });
    ok("the signed order is recorded as an order", !order || !!(exAfter.last && Object.keys(exAfter.last).length >= 2), exAfter.last && Object.keys(exAfter.last).slice(0, 6));
    await page.screenshot({ path: path.join(SHOTS, `executive-order-${w}.png`) });

    // congressional: the chamber tabs switch a House member to the federal chamber, and the roll call desk follows
    await page.evaluate(() => { G.off = 4; syncSeat(); tab = "Legislature"; CHV = "SH"; render(); });
    await page.waitForTimeout(300);
    const houseTab = page.locator('#main-content .tabs button:has-text("U.S. House")').first();
    if (await houseTab.count()) { await houseTab.click(); await page.waitForTimeout(250); }
    const sw = await page.evaluate(() => ({ chv: CHV, text: document.querySelector("#main-content").innerText.replace(/\s+/g, " ").slice(0, 400) }));
    ok("the House opens from the chamber tabs", sw.chv === "USH" && /House/.test(sw.text), { chv: sw.chv });
    ok("the congressional workspace shows a chamber record or seating", /roll call|seat|Yeas|members/i.test(sw.text), sw.text.slice(0, 90));

    // legislative: a member's dossier opens from the chamber list and can be closed again
    const memberLink = page.locator('#main-content button.lnk[onclick^="openPro("]').first();
    const linkCount = await memberLink.count();
    const memberName = linkCount ? (await memberLink.innerText()).trim() : null;
    if (linkCount) { await memberLink.click(); await page.waitForTimeout(300); }
    const drawer = await page.evaluate(() => {
      const s = document.querySelector(".scrim");
      const box = s && (s.querySelector(".drawer,.dossier,.panel,article,aside") || s.nextElementSibling);
      return { open: !!s && getComputedStyle(s).display !== "none", overlay: s ? s.className : null, panel: box ? box.className : null, chars: box ? (box.innerText || "").trim().length : 0 };
    });
    ok("a member's dossier opens from the chamber list", !linkCount || (drawer.open && drawer.chars > 40), { links: linkCount, member: memberName, drawer });
    const closed = await page.evaluate(() => { const s = document.querySelector(".scrim"); if (!s) return null; const x = document.querySelector(".scrim .x, .drawer .x"); if (x) x.click(); else s.click(); return true; });
    await page.waitForTimeout(240);
    ok("the dossier closes again without losing the workspace", closed === null || !(await page.evaluate(() => !!document.querySelector(".scrim"))), { closed });
    ok("the workspace is intact after the dossier closes", (await page.evaluate(() => (document.querySelector("#main-content") || {}).innerText || "")).length > 200, null);

    ok("no console or page errors", errors.length === 0, errors.slice(0, 3));
    run.passed = run.checks.filter(c => c.ok).length;
    run.failed = run.checks.length - run.passed;
    report.runs.push(run);
    await page.close();
  }
  await b.close();
  report.revision = (() => { try { return require("node:child_process").execSync("git rev-parse HEAD", { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch (e) { return null; } })();
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "desktop-acceptance.json"), JSON.stringify(report, null, 1) + "\n");
  const total = report.runs.reduce((n, r) => n + r.checks.length, 0), passed = report.runs.reduce((n, r) => n + r.passed, 0);
  console.log(`desktop acceptance · ${report.runs.map(r => r.size.join("x")).join(" + ")} · ${passed}/${total} checks pass · ${report.failures.length} failures`);
  for (const f of report.failures) console.log(`  [${f.where}] ${f.what} ${String(JSON.stringify(f.detail)).slice(0, 140)}`);
  process.exitCode = report.failures.length ? 1 : 0;
})();
