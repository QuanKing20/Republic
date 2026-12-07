"use strict";
// Portrait-first character-creator contracts (issue #53, PR #52 "choose a face, then build a political identity"). Every contract drives real buttons and keys and compares what
// the player sees with facts read from the portrait catalog (PLIB). Expectations come from the written requirement in PR #52, not from the game's own matching code:
//   * the gallery exposes the ENTIRE catalog in pages of 12, each identity exactly once
//   * a portrait must be chosen explicitly before anything else; the choice survives paging, other steps, name and age changes, saving and reloading
//   * name and age are independent of the face; the face keeps one identity and ages through the library's stages
const fs = require("fs"), path = require("path");
const { test, expect, ROOT } = require("./lib/app"), { Creator } = require("./lib/creator");
const AGES = [25, 34, 35, 49, 50, 61, 62, 64, 65, 70], PAGE = 12;
const bandFor = (age, e) => { const n = e.n || 3, w = n === 5 ? (age < 35 ? 0 : age < 50 ? 1 : age < 65 ? 2 : age < 79 ? 3 : 4) : (age < 44 ? 0 : age < 62 ? 1 : 2); return "abcde"[e.b.reduce((best, b) => Math.abs(b - w) < Math.abs(best - w) ? b : best, e.b[0])]; };
async function gallery(app) { const c = new Creator(app.page); await app.goto(); await c.open(); test.exec("menu:new-career"); return c; }
async function atIdentity(app, o = {}) { const c = await gallery(app); const id = await c.pickOnPage(o.index || 0); test.exec("gallery:pick"); await c.continue(); test.exec("creator:continue"); return { c, id }; }
async function settle(page) { await page.waitForFunction(() => [...document.querySelectorAll("#pfg img, .pvp img")].every(i => i.complete)); }

// ------------------------------------------------------------ the gallery
test("[CR-200] gallery: paging walks the entire catalog in pages of 12, every identity exactly once, with honest labels and end stops @semantic", async ({ app }) => {
  const c = await gallery(app), cat = await c.catalog(), seen = [], bad = [], pages = Math.ceil(cat.length / PAGE);
  for (let p = 0; p < pages; p++) {
    const s = await c.state(); const want = cat.slice(p * PAGE, (p + 1) * PAGE).map(e => e.i);
    if (JSON.stringify(s.thumbs.map(t => t.id)) !== JSON.stringify(want)) bad.push(`page ${p + 1}: shows [${s.thumbs.map(t => t.id)}] expected [${want}]`);
    if (s.pagesLabel !== `${p + 1} / ${pages} · ${cat.length} portraits`) bad.push(`page ${p + 1}: label "${s.pagesLabel}"`);
    s.thumbs.forEach((t, j) => { seen.push(t.id); if (t.text !== `Portrait ${p * PAGE + j + 1}`) bad.push(`page ${p + 1}: item ${j + 1} reads "${t.text}"`); if (t.label !== `Choose portrait ${p * PAGE + j + 1}`) bad.push(`page ${p + 1}: item ${j + 1} accessible name "${t.label}"`); });
    if (s.prevDisabled !== (p === 0)) bad.push(`page ${p + 1}: Previous disabled=${s.prevDisabled}`); if (s.nextDisabled !== (p === pages - 1)) bad.push(`page ${p + 1}: Next disabled=${s.nextDisabled}`);
    if (p < pages - 1) { await c.nextPage(); test.exec("gallery:next"); }
  }
  for (let p = pages - 1; p > 0; p--) { await c.prevPage(); test.exec("gallery:previous"); } expect((await c.state()).page, "back on the first page after walking back").toBe(0);
  expect(seen.length, "portraits shown across all pages").toBe(cat.length); expect(new Set(seen).size, "distinct portraits shown").toBe(cat.length); expect(bad).toEqual([]);
});
test("[CR-201] gallery: every thumbnail on every page loads its own painted image at the age band of the chosen starting age @semantic", async ({ app }) => {
  const c = await gallery(app), cat = await c.catalog(), bad = []; const pages = Math.ceil(cat.length / PAGE);
  for (let p = 0; p < pages; p++) { await settle(app.page); const s = await c.state();
    for (const t of s.thumbs) { const e = cat.find(x => x.i === t.id); if (!t.face) bad.push(`${t.id}: no painted image (fallback drawn: ${t.fallback})`); else { if (t.face.id !== t.id) bad.push(`${t.id}: shows ${t.face.id}`); if (!t.face.loaded) bad.push(`${t.id}: image did not load`); if (t.face.band !== bandFor(s.age, e)) bad.push(`${t.id}: band ${t.face.band}, expected ${bandFor(s.age, e)} at age ${s.age}`); } }
    if (p < pages - 1) await c.nextPage(); }
  test.exec("gallery:next"); expect(bad.slice(0, 15), `${bad.length} thumbnail faults`).toEqual([]); expect(app.failedAssets, "image requests that failed").toEqual([]);
});
test("[CR-202] gallery: nothing is chosen for the player; Continue and the later steps stay locked until a portrait is picked explicitly @semantic", async ({ app }) => {
  const c = await gallery(app), s0 = await c.state();
  expect(s0.step).toBe(0); expect(s0.selected, "a portrait is pre-selected").toBeNull(); expect(s0.thumbs.filter(t => t.on || t.pressed === "true").length, "highlighted thumbnails before any pick").toBe(0);
  expect(s0.preview.empty, "the preview shows the 'Choose a portrait' placeholder").toBe(true); expect(s0.continueDisabled, "Continue disabled").toBe(true);
  for (const n of [1, 2, 3, 4, 5]) { await c.rail(n); test.exec("stepper:" + n); expect((await c.state()).step, `clicking step ${n + 1} without a portrait`).toBe(0); }
  await c.page.locator("#wnext").click({ force: true }).catch(() => {}); expect((await c.state()).step, "forced click on the disabled Continue").toBe(0);
  const id = await c.pickOnPage(2); test.exec("gallery:pick"); const s = await c.state();
  expect(s.continueDisabled, "Continue after a pick").toBe(false); expect(s.preview.empty).toBe(false); expect(s.preview.face.id, "preview shows the picked identity").toBe(id); expect(s.msg, "no stray message").toBe(s0.msg);
});
test("[CR-203] gallery: every one of the catalog's identities can be chosen; exactly that one is highlighted, previewed and applied to the character @semantic", async ({ app }) => {
  const c = await gallery(app), cat = await c.catalog(), bad = [], pages = Math.ceil(cat.length / PAGE);
  for (let p = 0; p < pages; p++) { const n = (await c.state()).thumbs.length;
    for (let k = 0; k < n; k++) { const id = await c.pickOnPage(k), s = await c.state(), e = cat.find(x => x.i === id);
      const on = s.thumbs.filter(t => t.on); if (on.length !== 1 || on[0].id !== id) bad.push(`${id}: highlighted [${on.map(t => t.id)}]`); else if (on[0].text !== "Selected" || on[0].pressed !== "true") bad.push(`${id}: label "${on[0].text}" aria-pressed ${on[0].pressed}`);
      if (!s.preview.face || s.preview.face.id !== id) bad.push(`${id}: preview ${s.preview.face && s.preview.face.id}`); if (s.g !== e.g) bad.push(`${id}: character presentation ${s.g}, portrait is ${e.g}`); if (s.selected !== id) bad.push(`${id}: game holds ${s.selected}`); }
    if (p < pages - 1) await c.nextPage(); }
  test.exec("gallery:pick-all", "gallery:next"); expect(bad.slice(0, 15), `${bad.length} selection faults over ${cat.length} identities`).toEqual([]);
});
test("[CR-204] gallery: the choice survives paging away and back, going to the next step and returning, and is replaced only by another pick @semantic", async ({ app }) => {
  const c = await gallery(app), cat = await c.catalog(), a = await c.pickOnPage(5); test.exec("gallery:pick");
  await c.nextPage(); await c.nextPage(); test.exec("gallery:next"); let s = await c.state(); expect(s.thumbs.filter(t => t.on).length, "highlight on a page that does not hold the choice").toBe(0); expect(s.continueDisabled, "Continue after paging").toBe(false); expect(s.preview.face.id, "preview after paging").toBe(a);
  await c.toPage(0); s = await c.state(); expect(s.thumbs.filter(t => t.on).map(t => t.id), "highlight after returning to the page").toEqual([a]);
  await c.continue(); await c.name("Persist Check"); await c.continue(); await c.back(); await c.back(); test.exec("creator:continue", "creator:back");
  s = await c.state(); expect(s.selected, "choice after leaving and returning").toBe(a); expect(s.thumbs.filter(t => t.on).map(t => t.id)).toEqual([a]);
  const b = await c.pickId(cat[Math.min(cat.length - 1, 40)].i); s = await c.state(); expect(s.thumbs.filter(t => t.on).map(t => t.id), "only the newest pick highlighted").toEqual([b]); expect(s.preview.face.id).toBe(b);
});

// ------------------------------------------------------------ identity: name and age
test("[CR-210] identity: a name is required, accepts only what fits, is escaped where shown, and never changes the face @semantic", async ({ app }) => {
  const { c, id } = await atIdentity(app); let s = await c.state();
  expect(s.step).toBe(1); expect(s.nameInput, "empty name box").toBe(""); expect(s.continueDisabled, "Continue with no name").toBe(true);
  await c.name("   "); test.exec("identity:name"); expect((await c.state()).continueDisabled, "Continue with a blank name").toBe(true);
  await c.name("A".repeat(45)); s = await c.state(); expect(s.nameInput.length, "name box length limit").toBe(30);
  await c.name("<img src=x onerror=window.__xss=1>Ada"); s = await c.state(); expect(s.continueDisabled, "Continue with a real name").toBe(false);
  expect(await app.page.evaluate(() => ({ injected: document.querySelectorAll("#pv img[src='x'], #pv [onerror*='__xss']").length, ran: !!window.__xss })), "markup typed into the name").toEqual({ injected: 0, ran: false });
  expect(s.previewName, "the preview shows the name as typed").toContain("<img src=x"); expect(s.preview.face.id, "face unchanged by typing a name").toBe(id);
  await c.suggest(); test.exec("identity:suggest"); s = await c.state(); expect(s.nameInput.trim().length, "suggested name").toBeGreaterThan(2); expect(s.continueDisabled).toBe(false); expect(s.name).toBe(s.nameInput);
  expect(s.preview.face.id, "face unchanged by Suggest").toBe(id);
});
test("[CR-211] identity: name and face are independent, and both survive going back and forward @semantic", async ({ app }) => {
  const { c, id } = await atIdentity(app); await c.name("Mara Ellison"); test.exec("identity:name"); await c.back(); test.exec("creator:back");
  let s = await c.state(); expect(s.step).toBe(0); expect(s.name, "name after going back").toBe("Mara Ellison"); const other = await c.pickId((await c.catalog())[30].i); test.exec("gallery:pick");
  await c.continue(); s = await c.state(); expect(s.step).toBe(1); expect(s.nameInput, "name after choosing a different face").toBe("Mara Ellison"); expect(s.identityPreview.face.id, "identity-page portrait is the newest pick").toBe(other); expect(other).not.toBe(id);
  await c.continue(); await c.continue(); await c.back(); await c.back(); s = await c.state(); expect(s.step, "back to identity").toBe(1); expect(s.nameInput).toBe("Mara Ellison");
});
test("[CR-212] stepper: the numbered steps only unlock in order (portrait, then name), and unlock fully once both are set @semantic", async ({ app }) => {
  const { c } = await atIdentity(app); const reached = {};
  for (const n of [2, 3, 4, 5]) { await c.rail(n); test.exec("stepper:" + n); reached[n] = (await c.state()).step; }
  expect(reached, "steps reached by clicking the stepper with no name").toEqual({ 2: 1, 3: 1, 4: 1, 5: 1 }); expect((await c.state()).continueDisabled).toBe(true);
  await c.name("Pat Quill"); for (const n of [5, 0, 3, 1, 4]) { await c.rail(n); expect((await c.state()).step, `stepper item ${n + 1} with portrait and name`).toBe(n); }
});
test("[CR-220] age: every age keeps the same person and shows the library's age stage in the preview, the years row and the gallery @semantic", async ({ app }) => {
  const { c, id } = await atIdentity(app, { index: 3 }), cat = await c.catalog(), e = cat.find(x => x.i === id); await c.name("Age Tester"); const bad = [];
  for (const age of AGES) {
    await c.age(age); test.exec("identity:age:" + age); await settle(app.page); const s = await c.state();
    if (s.age !== age || s.ageLabel !== String(age) || s.ageInput !== age) bad.push(`age ${age}: state ${s.age}, label ${s.ageLabel}, slider ${s.ageInput}`);
    if (!s.preview.face || s.preview.face.id !== id || s.preview.face.band !== bandFor(age, e)) bad.push(`age ${age}: preview ${JSON.stringify(s.preview.face)} expected ${id}${bandFor(age, e)}`);
    if (!s.identityPreview.face || s.identityPreview.face.id !== id || s.identityPreview.face.band !== bandFor(age, e)) bad.push(`age ${age}: identity portrait ${JSON.stringify(s.identityPreview.face)}`);
    s.years.forEach((f, k) => { const shown = +s.yearLabels[k]; if (!f || f.id !== id) bad.push(`age ${age}: years[${k}] is ${f && f.id}`); else if (f.band !== bandFor(shown, e)) bad.push(`age ${age}: years[${k}] at ${shown} shows band ${f.band}, expected ${bandFor(shown, e)}`); });
    if (s.years.length !== 4) bad.push(`age ${age}: ${s.years.length} years portraits`);
  }
  await c.back(); await settle(app.page); const g = await c.state(), want = bandFor(70, e); test.exec("creator:back");
  for (const t of g.thumbs) { const te = cat.find(x => x.i === t.id); if (t.face && t.face.band !== bandFor(70, te)) bad.push(`gallery after age 70: ${t.id} band ${t.face.band}, expected ${bandFor(70, te)}`); }
  expect(bad.slice(0, 15), `${bad.length} age faults`).toEqual([]); expect(g.thumbs.filter(t => t.on).map(t => t.id), "choice after changing age").toEqual([id]);
});
test("[CR-221] age: the slider answers the keyboard (arrows, Home, End) and the shown number always equals the stored age @semantic", async ({ app }) => {
  const { c } = await atIdentity(app); await c.age(40); await app.page.locator("#ng-age").focus(); const seen = [];
  for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft", "End", "Home"]) { await app.page.keyboard.press(key); test.exec("identity:age-keyboard"); const s = await c.state(); seen.push([key, s.age, s.ageLabel, s.ageInput]); }
  expect(seen.map(x => x[0] + ":" + x[1] + "/" + x[2] + "/" + x[3]), "key → stored age / label / slider").toEqual(["ArrowRight:41/41/41", "ArrowRight:42/42/42", "ArrowLeft:41/41/41", "End:70/70/70", "Home:25/25/25"]);
});

// ------------------------------------------------------------ keyboard
test("[CR-230] keyboard: the gallery can be reached with Tab, chosen with Enter or Space, paged and continued without a mouse, with a visible focus ring @semantic", async ({ app }) => {
  const c = await gallery(app), page = app.page; await page.evaluate(() => document.activeElement && document.activeElement.blur()); const order = [];
  for (let i = 0; i < 60; i++) { await page.keyboard.press("Tab"); const f = await page.evaluate(() => { const e = document.activeElement; return e && e.classList.contains("pfo") ? { id: e.dataset.v } : null; }); if (f) { order.push(f.id); if (order.length === 3) break; } }
  test.exec("keyboard:tab"); const cat = await c.catalog(); expect(order, "the first three Tab stops inside the gallery").toEqual(cat.slice(0, 3).map(e => e.i));
  const ring = await page.evaluate(() => { const e = document.activeElement, cs = getComputedStyle(e); return { outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0, shadow: cs.boxShadow !== "none" }; }); expect(ring.outline || ring.shadow, "a visible focus indicator on the focused portrait").toBe(true);
  await page.keyboard.press("Enter"); test.exec("keyboard:enter"); expect((await c.state()).selected, "Enter chooses the focused portrait").toBe(order[2]);
  await page.keyboard.press("Shift+Tab"); await page.keyboard.press("Space"); test.exec("keyboard:space"); expect((await c.state()).selected, "Space chooses the previous portrait").toBe(order[1]);
  let hit = false; for (let i = 0; i < 40 && !hit; i++) { await page.keyboard.press("Tab"); hit = await page.evaluate(() => document.activeElement && document.activeElement.dataset.k === "pf-next"); } expect(hit, "Next page reachable by Tab").toBe(true);
  await page.keyboard.press("Enter"); expect((await c.state()).page, "Enter on Next").toBe(1);
  hit = false; for (let i = 0; i < 40 && !hit; i++) { await page.keyboard.press("Tab"); hit = await page.evaluate(() => document.activeElement && document.activeElement.id === "wnext"); } expect(hit, "Continue reachable by Tab").toBe(true);
  await page.keyboard.press("Enter"); expect((await c.state()).step, "Enter on Continue").toBe(1);
  await page.locator("#ng-nm").focus(); await page.keyboard.type("Key Board"); await page.keyboard.press("Enter"); test.exec("keyboard:enter-name"); expect((await c.state()).step, "Enter inside the name box continues").toBe(2);
});
test("[CR-231] keyboard: every gallery control has an accessible name, a real button role and a focusable stop @semantic", async ({ app }) => {
  const c = await gallery(app); const r = await app.page.evaluate(() => [...document.querySelectorAll("#pfg button, .pfpages button")].map(b => ({ name: (b.getAttribute("aria-label") || b.innerText || "").trim(), type: b.getAttribute("type"), tabbable: b.tabIndex >= 0 || b.disabled, role: b.getAttribute("role") })));
  test.exec("gallery:all-controls"); expect(r.length, "buttons in the gallery").toBeGreaterThan(12); expect(r.filter(x => !x.name), "controls without an accessible name").toEqual([]); expect(r.filter(x => !x.tabbable), "controls that cannot take focus").toEqual([]);
  const live = await app.page.evaluate(() => { const s = document.querySelector(".pfpages span"); return s && s.getAttribute("aria-live"); }); expect(live, "the page counter is announced").toBe("polite");
});

// ------------------------------------------------------------ responsive layouts
const VIEWS = [[1280, 800], [1024, 768], [820, 1180], [414, 896], [360, 640]];
for (const [w, h] of VIEWS) test(`[CR-24${VIEWS.findIndex(v => v[0] === w)}] layout ${w}x${h}: the gallery and identity pages fit, every key control can be hit, targets are large enough, nothing is clipped @semantic`, async ({ app }) => {
  await app.page.setViewportSize({ width: w, height: h }); const c = await gallery(app), bad = [];
  const hit = async (sel, what) => { const r = await app.page.evaluate(s => { const e = document.querySelector(s); if (!e) return { missing: true }; e.scrollIntoView({ block: "center", inline: "center" }); const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { ok: !!t && (t === e || e.contains(t)), w: b.width, h: b.height, vis: b.width > 0 && b.height > 0, off: b.right > innerWidth + 1 || b.left < -1 }; }, sel); if (r.missing) bad.push(`${what}: missing`); else if (!r.ok) bad.push(`${what}: covered by another element`); else if (r.off) bad.push(`${what}: partly outside the window`); return r; };
  let s = await c.state(); if (s.overflowX > 1) bad.push(`gallery: page is ${s.overflowX}px wider than the window`);
  const t0 = await hit("#pfg .pfo", "first portrait"); if (t0.w < 44 || t0.h < 44) bad.push(`portrait target ${Math.round(t0.w)}x${Math.round(t0.h)} is under 44x44`);
  await hit('[data-k="pf-next"]', "Next"); await hit('[data-k="pf-prev"]', "Previous"); await hit("#wnext", "Continue"); await hit(".nav button.s", "Menu/Back");
  const cols = await app.page.evaluate(() => { const ts = [...document.querySelectorAll("#pfg .pfo")].slice(0, 12), top = ts[0].getBoundingClientRect().top; return ts.filter(t => Math.abs(t.getBoundingClientRect().top - top) < 4).length; }); test.info().annotations.push({ type: "layout", description: `${w}x${h}: ${cols} columns` });
  const clipped = await app.page.evaluate(() => [...document.querySelectorAll("#pfg .pfnum, .pfpages span, .nav small, .lede")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className || e.tagName)); if (clipped.length) bad.push("clipped text: " + clipped.join(","));
  await c.pickOnPage(0); test.exec("gallery:pick"); await c.continue(); s = await c.state(); if (s.overflowX > 1) bad.push(`identity: page is ${s.overflowX}px wider than the window`);
  await hit("#ng-nm", "name box"); await hit("#ng-age", "age slider"); await hit("#wnext", "Continue (identity)"); await hit(".pfidentity button", "Suggest a name");
  const clip2 = await app.page.evaluate(() => [...document.querySelectorAll(".pfidentity *, .lede")].filter(e => e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== "visible").map(e => e.className || e.tagName)); if (clip2.length) bad.push("clipped text on identity page: " + clip2.join(","));
  test.exec("layout:" + w + "x" + h); expect(bad).toEqual([]);
});

// ------------------------------------------------------------ carrying the face into the game, saves, reuse
test("[CR-250] career: the chosen face, name, age and presentation are the player's in the game, on screen and inside the save text @semantic", async ({ app }) => {
  const c = await gallery(app), cat = await c.catalog(), id = await c.pickId(cat[57].i); test.exec("gallery:pick"); await c.continue(); await c.name("Quinn Harlow"); await c.age(52); test.exec("identity:name", "identity:age:52");
  await c.begin(); test.exec("creator:begin-career"); const e = cat.find(x => x.i === id);
  const r = await app.page.evaluate(() => ({ pid: G.me.app && G.me.app.pid, g: G.me.app.g, nm: G.me.nm, age: ageFor(G.me), saved: JSON.parse(saveText()).G.me.app.pid, shown: [...document.querySelectorAll("img.pf")].map(i => (/portraits\/([^/]+?)([a-e])\.webp/.exec(i.src) || []).slice(1, 3).join(":")).filter(Boolean) }));
  expect(r.pid, "G.me.app.pid").toBe(id); expect(r.saved, "pid inside the save text").toBe(id); expect(r.g, "presentation follows the portrait").toBe(e.g); expect(r.nm).toBe("Quinn Harlow"); expect(r.age, "starting age").toBe(52);
  expect(r.shown.includes(id + ":" + bandFor(52, e)), `the face is on screen at its age band (on screen: ${[...new Set(r.shown)]})`).toBe(true);
});
test("[CR-251] career: saving to a slot, reloading the page and continuing gives back the same face, name and age @semantic", async ({ app }) => {
  const c = await gallery(app), cat = await c.catalog(), id = await c.pickId(cat[83].i); test.exec("gallery:pick"); await c.continue(); await c.name("Reese Calloway"); await c.age(61); await c.begin(); test.exec("creator:begin-career"); const page = app.page;
  await page.getByRole("button", { name: "Save and load", exact: true }).click(); await page.getByRole("combobox").first().selectOption("1"); await page.getByRole("button", { name: "Save", exact: true }).click(); test.exec("save-panel:slot", "save-panel:save");
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => /^rps[123]$/.test(k))), "a numbered slot was written").toEqual(["rps1"]);
  await app.goto(); await page.getByRole("button", { name: /Continue/ }).first().click(); test.exec("menu:continue"); await page.waitForFunction(() => typeof G !== "undefined" && G && G.me, null, { timeout: 15000 });
  const r = await page.evaluate(() => ({ pid: G.me.app.pid, nm: G.me.nm, age: ageFor(G.me), shown: [...document.querySelectorAll("img.pf")].map(i => (/portraits\/([^/]+?)[a-e]\.webp/.exec(i.src) || [])[1]).filter(Boolean) }));
  expect(r.pid).toBe(id); expect(r.nm).toBe("Reese Calloway"); expect(r.age).toBe(61); expect(r.shown.includes(id), `faces on screen after reload: ${[...new Set(r.shown)]}`).toBe(true);
});
test("[CR-252] career: 'Reuse' from the New career menu returns to the same portrait (on its gallery page), name and age @semantic", async ({ app }) => {
  const c = await gallery(app), cat = await c.catalog(), id = await c.pickId(cat[97].i); test.exec("gallery:pick"); await c.continue(); await c.name("Sam Whitfield"); await c.age(38); await c.begin(); test.exec("creator:begin-career"); const page = app.page;
  await page.getByRole("button", { name: "Main menu", exact: true }).click(); await page.getByRole("button", { name: /New career/ }).first().click(); await page.getByRole("button", { name: /Reuse/ }).first().click(); test.exec("menu:main", "menu:new-career", "menu:reuse");
  await page.waitForFunction(() => document.getElementById("pfg")); const s = await c.state();
  expect(s.step).toBe(0); expect(s.selected, "choice restored").toBe(id); expect(s.page, "gallery opens on the page holding the choice").toBe(Math.floor(97 / PAGE)); expect(s.thumbs.filter(t => t.on).map(t => t.id)).toEqual([id]); expect(s.continueDisabled).toBe(false);
  await c.continue(); const s2 = await c.state(); expect(s2.nameInput, "name restored").toBe("Sam Whitfield"); expect(s2.age, "age restored").toBe(38);
});

// ------------------------------------------------------------ fallbacks and the library itself
test("[CR-260] fallback: with every painted image missing the gallery shows drawn faces, choosing still works and the career begins @semantic", async ({ app }) => {
  await app.page.route("**/assets/portraits/*.webp", r => r.abort()); const c = await gallery(app); await app.page.waitForTimeout(700); const s = await c.state();
  const broken = await app.page.evaluate(() => [...document.querySelectorAll("img.pf")].filter(i => i.complete && i.naturalWidth === 0).length);
  expect(broken, "broken images still on the page").toBe(0); expect(s.thumbs.length).toBe(PAGE); expect(s.thumbs.filter(t => t.fallback).length, "thumbnails replaced by drawn faces").toBe(PAGE);
  await c.pickOnPage(1); test.exec("gallery:pick"); expect((await c.state()).continueDisabled, "Continue after picking a drawn stand-in").toBe(false);
  await c.continue(); await c.begin(); test.exec("creator:begin-career"); expect(await app.page.evaluate(() => ({ started: !!(G && G.me), broken: [...document.querySelectorAll("img.pf")].filter(i => i.complete && i.naturalWidth === 0).length })), "career began, no broken images").toEqual({ started: true, broken: 0 });
});
test("[CR-261] fallback: with the portrait catalog missing the older name-first creator works end to end and no gallery is shown @semantic", async ({ app }) => {
  await app.page.route("**/assets/portraits/index.js", r => r.abort()); const c = new Creator(app.page); await app.goto(); await c.open(); test.exec("menu:new-career");
  let s = await c.state(); expect(s.procedural, "painted library off").toBe(true); expect(s.gallery, "gallery shown without a catalog").toBe(false); expect(s.step).toBe(0);
  await c.name("Drawn Candidate"); test.exec("identity:name"); await c.continue(); await expect(app.page.getByRole("tab", { name: "Face" })).toBeVisible(); test.exec("creator:continue");
  await c.begin(); test.exec("creator:begin-career"); expect(await app.page.evaluate(() => !!(G && G.me)), "career began").toBe(true);
});
test("[CR-280] catalog: every listed identity has every promised age image, ids are safe to put in a button, and no image on disk is unlisted @semantic", async ({ app }) => {
  const c = new Creator(app.page); await app.goto(); const cat = await c.catalog(); expect(cat.length, "identities in PLIB").toBeGreaterThan(0); test.exec("catalog:files");
  const dir = path.join(ROOT, "assets", "portraits"), have = new Set(fs.readdirSync(dir).filter(f => f.endsWith(".webp"))), want = new Set(), bad = [], ids = new Set();
  for (const e of cat) { if (ids.has(e.i)) bad.push("duplicate id " + e.i); ids.add(e.i); if (!/^[A-Za-z0-9_-]+$/.test(e.i)) bad.push("unsafe id " + e.i); for (const b of e.b) { const f = e.i + "abcde"[b] + ".webp"; want.add(f); if (!have.has(f)) bad.push("missing " + f); else if (fs.statSync(path.join(dir, f)).size < 1000) bad.push("empty " + f); } }
  for (const f of have) if (!want.has(f)) bad.push("unlisted " + f);
  for (const e of cat) { if (![0, 1, 2].includes(e.g)) bad.push(`${e.i}: presentation ${e.g}`); if (!e.sk || !e.sk.length) bad.push(`${e.i}: no skin tones`); if (!e.b.length) bad.push(`${e.i}: no age stages`); }
  expect(bad.slice(0, 20), `${bad.length} catalog faults`).toEqual([]);
});
test("[CR-281] catalog: the library's coverage by presentation and skin tone is measured and reported @semantic", async ({ app }) => {
  const c = new Creator(app.page); await app.goto(); const cat = await c.catalog(); test.exec("catalog:matrix"); const lines = [];
  for (const [g, n] of [[0, "Feminine"], [1, "Neutral"], [2, "Masculine"]]) lines.push(n + ": " + [0, 1, 2, 3, 4, 5, 6, 7].map(sk => cat.filter(e => e.g === g && e.sk.includes(sk)).length).join(" "));
  test.info().annotations.push({ type: "matrix", description: lines.join(" | ") }); expect(cat.length, "portraits offered by the gallery").toBe(await app.page.evaluate(() => PFL.length));
});
test("[CR-290] matching: people the game places automatically never get a face of another presentation, and Neutral is never a wildcard @semantic", async ({ app }) => {
  const c = await gallery(app); await c.begin(); test.exec("creator:begin-career");
  const r = await app.page.evaluate(() => { const bad = []; let n = 0; for (const g of [0, 1, 2]) for (const sk of [0, 3, 7]) for (const e of PFL) if (pfCompatible({ g, sk }, e) && e.g !== g) bad.push(`compatible(g=${g},sk=${sk}) accepts ${e.i} (g=${e.g})`);
    for (const ch of (typeof CHALL !== "undefined" ? CHALL : [])) for (const m of members(ch).slice(0, 40)) { const e = pfPick(m), a = lookOf(m); n++; if (e && e.g !== (a.g == null ? 0 : a.g)) bad.push(`${m.nm || m.id}: look g=${a.g} got ${e.i} g=${e.g}`); }
    return { bad: bad.slice(0, 10), n, neutralMatches: PFL.filter(e => pfCompatible({ g: 1, sk: 3 }, e)).length }; });
  expect(r.n, "people checked").toBeGreaterThan(50); expect(r.bad).toEqual([]); expect(r.neutralMatches, "faces accepted for a Neutral look").toBe(0);
});
