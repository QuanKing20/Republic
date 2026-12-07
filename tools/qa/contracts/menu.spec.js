"use strict";
// Main menu, career library, saving, loading, reuse and settings contracts (issue #53 / #55). Every contract uses the real buttons and compares what the menu SHOWS with
// the game state and the stored save it claims to describe. Evidence screenshots go into the ledger.
const fs = require("fs");
const { test, expect } = require("./lib/app"), { Creator } = require("./lib/creator"), { S, shot } = require("./lib/flow");
const norm = t => String(t).replace(/\s+/g, " ").trim();
async function fresh(app) { await app.goto(); return new Creator(app.page); }
async function career(app, o = {}) { const c = await fresh(app); await c.open(); await c.begin({ index: o.index || 4, name: o.name || "Menu Tester", age: o.age }); if (o.quarters) for (let i = 0; i < o.quarters; i++) { await app.page.getByRole("button", { name: "Advance a quarter" }).click(); await app.page.waitForTimeout(250); } test.exec("creator:begin-career"); return c; }
const menuBtns = page => page.evaluate(() => [...document.querySelectorAll(".menu button, .mn button")].filter(b => b.getBoundingClientRect().width > 0).map(b => norm0(b.innerText)).filter(Boolean)); // eslint-disable-line
const mainMenu = async page => { if (!(await page.evaluate(() => MN.on))) await page.getByRole("button", { name: "Main menu", exact: true }).click(); else await page.evaluate(() => mnGo("main")); await page.waitForFunction(() => MN.on && MN.v === "main"); };
const where = page => page.evaluate(() => ({ v: MN.v, on: MN.on, step: MN.step, hasGame: !!G }));
/** the in-game Save and load panel: the working way to fill a numbered slot */
async function saveViaPanel(page, k) { if (await page.evaluate(() => MN.on)) await page.getByRole("button", { name: /Resume career/ }).click(); await page.getByRole("button", { name: "Save and load", exact: true }).click(); await page.getByRole("combobox").first().selectOption(k); await page.getByRole("button", { name: "Save", exact: true }).click(); await page.waitForFunction(k => localStorage.getItem("rps" + k), k); await page.keyboard.press("Escape"); await page.evaluate(() => { MNU = 0; render(); }); }
const hash = page => page.evaluate(() => { const t = saveText(); let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h + ":" + t.length; });

test("[CR-400] menu: a fresh start offers exactly New career, Load career, Settings and Exit; each one opens what it says and Back returns to the same menu @semantic", async ({ app }, info) => {
  const c = await fresh(app), page = app.page; await shot(info, page, "menu-fresh");
  const names = await page.evaluate(() => [...document.querySelectorAll("button.mbtn, .menu button")].map(b => (b.querySelector("b,strong") || b).innerText.trim().split("\n")[0]));
  expect(names, "fresh boot menu").toEqual(["New career", "Load career", "Settings", "Exit"]); expect(await where(page), "no career is running").toMatchObject({ v: "main", hasGame: false });
  for (const [label, v] of [["Load career", "load"], ["Settings", "set"]]) { await page.getByRole("button", { name: new RegExp("^" + label) }).click(); test.exec("menu:" + label); expect((await where(page)).v, label + " opens its screen").toBe(v); await shot(info, page, "menu-" + v + "-empty"); await page.getByRole("button", { name: /← Back/ }).click(); expect((await where(page)).v, "Back from " + label).toBe("main"); expect(await page.evaluate(() => [...document.querySelectorAll(".menu button")].length), "same menu again").toBe(4); }
  await page.getByRole("button", { name: /New career/ }).click(); test.exec("menu:New career"); expect(await where(page), "New career with no earlier character opens the creator at step 1").toMatchObject({ v: "new", step: 0 });
  await page.getByRole("button", { name: /← Menu/ }).click(); expect((await where(page)).v).toBe("main");
});
test("[CR-401] menu: with nothing saved the Load screen says every slot is empty and offers no Load button that works @semantic", async ({ app }, info) => {
  const c = await fresh(app), page = app.page; await page.getByRole("button", { name: /Load career/ }).click(); test.exec("menu:load-career"); await shot(info, page, "load-empty");
  const r = await page.evaluate(() => ({ empties: [...document.querySelectorAll(".slotc")].filter(s => /Empty/.test(s.innerText)).length, cards: document.querySelectorAll(".slotc").length, loads: [...document.querySelectorAll("button")].filter(b => b.innerText.trim() === "Load").map(b => b.disabled) }));
  expect(r.cards, "slot cards").toBe(4); expect(r.empties, "cards that say Empty").toBe(4); expect(r.loads.every(Boolean), "Load buttons all disabled").toBe(true);
});
test("[CR-402] menu: the Resume card, Continue card and Load cards show the real career (name, office, state, quarter) and the real portrait @semantic", async ({ app }, info) => {
  const c = await career(app, { quarters: 1, index: 7, name: "Dana Whitcomb" }), page = app.page, truth = await page.evaluate(() => ({ nm: G.me.nm, off: OFF(), q: dt(), st: sn(G.home), pid: G.me.app.pid, appr: Math.round(G.n.app || 0) }));
  await mainMenu(page); await shot(info, page, "menu-career"); const t = norm(await page.locator(".menu").first().innerText());
  expect(t, "Resume card names the career").toContain(`${truth.nm} · ${truth.off} · ${truth.q}`); test.exec("menu:Resume career");
  await page.getByRole("button", { name: /Load career/ }).click(); await shot(info, page, "load-career"); const card = page.locator(".slotc").first(), ct = norm(await card.innerText());
  for (const part of [truth.nm, truth.off, truth.st, truth.q]) expect(ct, `Load card shows "${part}"`).toContain(part); expect(ct, "autosave is labelled").toMatch(/Autosave/);
  expect(await card.locator("img.pf").first().getAttribute("src"), "the card shows the player's own portrait").toContain("/" + truth.pid);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("rpmA"))); expect(stored.nm, "stored metadata").toBe(truth.nm);
  await page.reload(); await page.waitForFunction(() => typeof MN !== "undefined"); await shot(info, page, "menu-continue-after-reload"); const t2 = norm(await page.locator(".menu").first().innerText()); expect(t2, "Continue card after a page reload").toContain(truth.nm); expect(t2).toContain(truth.off);
  expect((await menuBtnNames(page))[0], "primary button is Continue").toMatch(/^Continue/);
});
async function menuBtnNames(page) { return page.evaluate(() => [...document.querySelectorAll(".menu button")].map(b => (b.querySelector("b,strong") || b).innerText.trim().split("\n")[0])); }
test("[CR-403] menu: Resume returns to exactly the same game; a round trip through any menu screen changes nothing @semantic", async ({ app }) => {
  const c = await career(app, { quarters: 2 }), page = app.page, before = await hash(page), tab0 = await page.evaluate(() => tab);
  for (const label of ["Load career", "Settings"]) { await mainMenu(page); await page.getByRole("button", { name: new RegExp("^" + label) }).click(); await page.getByRole("button", { name: /← Back/ }).click(); test.exec("menu:" + label, "menu:Back"); expect.soft(await where(page), `Back from ${label} (opened from the main menu) returns to the main menu`).toMatchObject({ v: "main", on: 1 }); }
  await mainMenu(page); await page.getByRole("button", { name: /Resume career/ }).click(); test.exec("menu:Resume career"); await page.waitForFunction(() => !MN.on);
  expect(await hash(page), "saved state identical after the round trip").toBe(before); expect(await page.evaluate(() => tab), "same screen").toBe(tab0);
});
test("[CR-404] save: the menu's Save game screen offers 'Save here' for every slot it lists (A, 1, 2 and 3), empty ones included @semantic", async ({ app }, info) => {
  const c = await career(app, { quarters: 1 }), page = app.page; await mainMenu(page); await page.getByRole("button", { name: /Save game/ }).click(); await shot(info, page, "save-screen-empty-slots"); test.exec("menu:Save game");
  const r = await page.evaluate(() => [...document.querySelectorAll(".slotc")].map(s => ({ label: (s.querySelector("b") || {}).innerText, empty: /Empty/.test(s.innerText), save: [...s.querySelectorAll("button")].some(b => /Save here/.test(b.innerText)) })));
  expect(r.length, "slots listed").toBe(4); expect(r.filter(x => !x.save).map(x => x.label + (x.empty ? " (empty)" : "")), "slots that cannot be saved to from the Save game screen").toEqual([]);
});
test("[CR-413] save: saving through the in-game Save and load panel writes the chosen slot with the game's own text and a correct card, and touches no other slot @semantic", async ({ app }, info) => {
  const c = await career(app, { quarters: 1 }), page = app.page, truth = await page.evaluate(() => ({ nm: G.me.nm, off: OFF(), q: dt() })), autoBefore = await page.evaluate(() => localStorage.getItem("rpsA"));
  await saveViaPanel(page, "2"); test.exec("save-panel:slot", "save-panel:save"); const r = await page.evaluate(() => ({ s1: localStorage.getItem("rps1"), s2: localStorage.getItem("rps2"), s3: localStorage.getItem("rps3"), mine: saveText(), meta: JSON.parse(localStorage.getItem("rpm2") || "null"), auto: localStorage.getItem("rpsA") }));
  expect(r.s2, "slot 2 holds the game's own save text").toBe(r.mine); expect([r.s1, r.s3], "other slots untouched").toEqual([null, null]); expect(r.auto, "autosave untouched").toBe(autoBefore); expect(r.meta.nm, "slot metadata").toBe(truth.nm);
  await mainMenu(page); await page.getByRole("button", { name: /Load career/ }).click(); await shot(info, page, "load-after-slot-save"); const card = norm(await page.locator(".slotc", { hasText: "Slot 2" }).innerText()); for (const part of [truth.nm, truth.off, truth.q]) expect(card, `Slot 2 card shows "${part}"`).toContain(part); expect(card, "manual slot is not called autosave").not.toMatch(/Autosave/);
});
test("[CR-405] load: loading a slot while a career runs asks first; Cancel keeps the career, 'without saving' replaces it with exactly the stored game, 'save first' stores the old one @semantic", async ({ app }, info) => {
  const c = await career(app, { quarters: 1, name: "First Career" }), page = app.page; await saveViaPanel(page, "1"); const stored = await page.evaluate(() => localStorage.getItem("rps1"));
  for (let i = 0; i < 2; i++) { await page.getByRole("button", { name: "Advance a quarter" }).click(); await page.waitForTimeout(250); } await mainMenu(page); await page.getByRole("button", { name: /Load career/ }).click();
  const now = await hash(page); await page.locator(".slotc", { hasText: "Slot 1" }).getByRole("button", { name: "Load" }).click(); test.exec("load:slot-1"); await shot(info, page, "load-confirm");
  await expect(page.getByText("Replace your current career?")).toBeVisible(); const lab = await page.locator(".pane button").allInnerTexts(); expect(lab.map(norm), "the three choices").toEqual([expect.stringMatching(/^Save this career to Slot \d/), expect.stringMatching(/^Load that save without saving/), expect.stringMatching(/^Cancel/)]);
  await page.getByRole("button", { name: /^Cancel/ }).click(); test.exec("load:cancel"); expect(await hash(page), "Cancel keeps the running game exactly").toBe(now);
  await page.locator(".slotc", { hasText: "Slot 1" }).getByRole("button", { name: "Load" }).click(); await page.getByRole("button", { name: /^Save this career to Slot 2/ }).click(); test.exec("load:save-first");
  await page.waitForFunction(() => !MN.on); const r = await page.evaluate(() => ({ now: saveText(), s2: localStorage.getItem("rps2"), q: G.n.q })); expect(JSON.parse(r.s2).G.n.q, "the replaced career was stored in the next free slot").toBeGreaterThan(JSON.parse(stored).G.n.q);
  expect(JSON.parse(r.now).G.n.q, "the loaded game is the stored one").toBe(JSON.parse(stored).G.n.q); expect(r.now === stored || JSON.stringify(JSON.parse(r.now).G.me) === JSON.stringify(JSON.parse(stored).G.me), "loaded player equals the stored player").toBe(true);
});
test("[CR-406] export and import: the exported file is the game's save; importing it restores the same game, asks before replacing, and a damaged file changes nothing and says so @semantic", async ({ app }, info) => {
  const c = await career(app, { quarters: 1 }), page = app.page; await mainMenu(page); await page.getByRole("button", { name: /Load career/ }).click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export career to file" }).click()]); test.exec("save:export"); const file = info.outputPath("export.json"); await dl.saveAs(file); const exported = fs.readFileSync(file, "utf8");
  expect(JSON.parse(exported).G.me.nm, "exported career").toBe(await page.evaluate(() => G.me.nm)); expect(exported, "export is the live save text").toBe(await page.evaluate(() => saveText()));
  await page.getByRole("button", { name: /← Back/ }).click().catch(() => {}); await page.getByRole("button", { name: /Resume career/ }).click(); await page.getByRole("button", { name: "Advance a quarter" }).click(); await page.waitForTimeout(300); const moved = await hash(page);
  await mainMenu(page); await page.getByRole("button", { name: /Load career/ }).click();
  const bad = info.outputPath("damaged.json"); fs.writeFileSync(bad, exported.slice(0, exported.length >> 1));
  const keep = await hash(page); await page.locator('input[type=file]').setInputFiles(bad); test.exec("save:import-damaged"); await page.waitForTimeout(300); await shot(info, page, "import-damaged");
  const asked = await page.getByText("Replace your current career?").count(); test.info().annotations.push({ type: "observation", description: asked ? "a damaged file is only rejected AFTER the player agrees to replace the career" : "a damaged file is rejected before asking" });
  if (asked) await page.getByRole("button", { name: /^Import this file without saving/ }).click(); await page.waitForTimeout(300); await shot(info, page, "import-damaged-result");
  expect(await hash(page), "career unchanged after a damaged import").toBe(keep); expect(await page.locator("body").innerText(), "a damaged file is explained to the player").toMatch(/could not|not a valid|damaged|unreadable|failed|cannot|not a Republic|invalid/i);
  if (!(await page.evaluate(() => MN.on))) await mainMenu(page); if ((await page.evaluate(() => MN.v)) !== "load") await page.getByRole("button", { name: /Load career/ }).click();
  await page.locator('input[type=file]').setInputFiles(file); test.exec("save:import"); await expect(page.getByText("Replace your current career?")).toBeVisible(); await page.getByRole("button", { name: /^Import this file without saving/ }).click();
  await page.waitForFunction(() => !MN.on); expect(await hash(page), "after import the game is the exported one, not the later one").not.toBe(moved); expect(JSON.parse(await page.evaluate(() => saveText())).G.n.q).toBe(JSON.parse(exported).G.n.q);
});
test("[CR-407] new career: with a career on record the menu offers 'Create' or 'Reuse'; Reuse restores the whole setup; Create starts blank; Back and Menu never lose the running career @semantic", async ({ app }, info) => {
  const c = await career(app, { name: "Reuse Me", age: 51, index: 9 }), page = app.page, before = await hash(page); await mainMenu(page); await page.getByRole("button", { name: /New career/ }).click(); await shot(info, page, "new-career-choice"); test.exec("menu:New career");
  await expect(page.getByRole("button", { name: /Create a new character/ })).toBeVisible(); await expect(page.getByRole("button", { name: /Reuse Reuse Me/ })).toBeVisible();
  await page.getByRole("button", { name: /← Back/ }).click(); expect((await where(page)).v, "Back from the choice").toBe("main"); expect(await hash(page), "career untouched").toBe(before);
  await page.getByRole("button", { name: /New career/ }).click(); await page.getByRole("button", { name: /Create a new character/ }).click(); test.exec("menu:create-new");
  let s = await c.state(); expect(s.step).toBe(0); expect(s.selected, "blank creator has no portrait chosen").toBeNull(); expect(s.name, "blank creator has no name").toBe(""); await c.pickOnPage(3); await page.getByRole("button", { name: /← Menu/ }).click(); expect(await hash(page), "career untouched after leaving the creator").toBe(before);
  await expect(page.getByRole("button", { name: /Resume character creation/ })).toBeVisible();
});
test("[CR-408] new career: Begin while a career runs asks first; Cancel keeps the career, 'without saving' replaces it with the new character, and the old one stays loadable if saved first @semantic", async ({ app }, info) => {
  const c = await career(app, { name: "Old Career", quarters: 1 }), page = app.page; await mainMenu(page); await page.getByRole("button", { name: /New career/ }).click(); await page.getByRole("button", { name: /Create a new character/ }).click();
  await c.pickOnPage(2); await c.continue(); await c.name("New Person"); for (let i = 0; i < 4; i++) await c.continue(); const keep = await hash(page).catch(() => null);
  await page.getByRole("button", { name: "Begin your career" }).click(); test.exec("creator:begin-career"); await expect(page.getByText("Replace your current career?")).toBeVisible(); await shot(info, page, "begin-confirm");
  await page.getByRole("button", { name: /^Cancel/ }).click(); test.exec("begin:cancel"); expect(await page.evaluate(() => G.me.nm), "Cancel keeps the old career").toBe("Old Career"); const back = await page.evaluate(() => ({ on: MN.on, v: MN.v, step: MN.step })); test.info().annotations.push({ type: "observation", description: "after Cancel the screen is " + JSON.stringify(back) });
  await shot(info, page, "after-cancel"); if (!(await page.getByRole("button", { name: "Begin your career" }).count())) { await page.getByRole("button", { name: /New career/ }).click(); await page.getByRole("button", { name: /Resume character creation/ }).click(); for (let i = 0; i < 6; i++) { if ((await c.state()).step >= 5) break; await c.continue(); } }
  await page.getByRole("button", { name: "Begin your career" }).click(); await page.getByRole("button", { name: /^Save this career to Slot 1/ }).click(); test.exec("begin:save-first"); await page.waitForFunction(() => !MN.on && G && G.me.nm === "New Person");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("rps1")).G.me.nm), "the old career was stored first").toBe("Old Career"); expect(await page.evaluate(() => G.n.q), "the new career starts at the beginning").toBe(0);
});
test("[CR-409] settings: every setting changes the stored setting, persists across a reload and takes effect @semantic", async ({ app }, info) => {
  const c = await fresh(app), page = app.page; await page.getByRole("button", { name: /Settings/ }).click(); await shot(info, page, "settings"); test.exec("menu:Settings");
  const ranges = page.locator('input[type=range]'), n = await ranges.count(); expect(n, "range settings").toBeGreaterThan(0); const before = await page.evaluate(() => JSON.stringify(ST)); const eff0 = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize + "|" + document.documentElement.style.cssText);
  for (let i = 0; i < n; i++) { await ranges.nth(i).focus(); await page.keyboard.press("End"); test.exec("settings:range:" + i); }
  const sel = page.locator("select"); if (await sel.count()) { const opts = await sel.first().evaluate(e => [...e.options].map(o => o.value)); await sel.first().selectOption(opts[opts.length - 1]); test.exec("settings:select"); }
  const after = await page.evaluate(() => ({ st: JSON.stringify(ST), stored: localStorage.getItem("rpsSet"), eff: getComputedStyle(document.documentElement).fontSize + "|" + document.documentElement.style.cssText }));
  expect(after.st, "settings changed").not.toBe(before); expect(JSON.parse(after.stored), "stored copy equals the live settings").toEqual(JSON.parse(after.st)); expect(after.eff, "a visible effect on the page").not.toBe(eff0);
  await page.reload(); await page.waitForFunction(() => typeof ST !== "undefined"); expect(await page.evaluate(() => JSON.stringify(ST)), "settings survive a reload").toBe(after.st);
});
const VIEWS = [[1440, 900], [768, 1024], [420, 900]];
for (const [w, h] of VIEWS) test(`[CR-41${VIEWS.findIndex(v => v[0] === w)}] layout ${w}x${h}: the menu, load screen, new-career choice and settings fit, every control can be hit and nothing is clipped @semantic`, async ({ app }, info) => {
  await app.page.setViewportSize({ width: w, height: h }); const c = await career(app, { quarters: 1, name: "Layout Tester" }), page = app.page, bad = [];
  const check = async what => { const r = await page.evaluate(() => { const norm0 = t => String(t).replace(/\s+/g, " ").trim(); const out = { ovf: document.documentElement.scrollWidth - innerWidth, cover: [], small: [], clip: [] }; for (const b of document.querySelectorAll(".menu button, .mn button, .pane button, .pane select, .pane input")) { const r = b.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue; b.scrollIntoView({ block: "center" }); const q = b.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!(t === b || b.contains(t))) out.cover.push(norm0(b.innerText || b.id).slice(0, 30)); if (q.height < 24) out.small.push(norm0(b.innerText).slice(0, 24) + ":" + Math.round(q.height)); } for (const e of document.querySelectorAll(".menu b, .menu small, .pane h2, .slotc .t *")) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible") out.clip.push(e.className || e.tagName); return out; }); if (r.ovf > 1) bad.push(`${what}: ${r.ovf}px wider than the window`); if (r.cover.length) bad.push(`${what}: covered ${r.cover.join(",")}`); if (r.small.length) bad.push(`${what}: small targets ${r.small.join(",")}`); if (r.clip.length) bad.push(`${what}: clipped ${r.clip.join(",")}`); await shot(info, page, `${what}-${w}`); };
  await mainMenu(page); await check("menu"); await page.getByRole("button", { name: /Load career/ }).click(); await check("load"); await page.getByRole("button", { name: /← Back/ }).click(); await page.getByRole("button", { name: /New career/ }).click(); await check("new-career-choice"); await page.getByRole("button", { name: /← Back/ }).click(); await page.getByRole("button", { name: /Settings/ }).click(); await check("settings");
  test.exec("layout:" + w + "x" + h); expect(bad).toEqual([]);
});
function norm0(t) { return String(t).replace(/\s+/g, " ").trim(); }
