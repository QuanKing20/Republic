"use strict";
// REPRODUCTION EVIDENCE ONLY: these contracts describe the filter-based creator that PR #52 replaced with the portrait-first gallery. They run with QA_REPRO=1 against the pre-redesign branch (chatgpt/portrait-catalog-integration) to show that the QA system detects the original Neutral-wildcard defect. The current creator is covered by creator-portrait.spec.js.
// Character-creator portrait contracts (issue #53, PR #52). Every contract drives real buttons and compares what the player sees with facts read from the portrait catalog
// (PLIB). Expectations are written here from the written requirement ("what you choose is what you keep"), not copied from the game's own matching code.
const fs = require("fs"), path = require("path");
const { test, expect, ROOT } = require("../lib/app"), { Creator, PRESENTATIONS } = require("../lib/creator-filter");
const SKINS = [0, 1, 2, 3, 4, 5, 6, 7], NAME = { 0: "Feminine", 1: "Neutral", 2: "Masculine" };
const fmt = f => f ? `${f.id}${f.band} (presentation ${NAME[f.g]}, skin ${JSON.stringify(f.sk)})` : "none";
const bandFor = (age, e) => { const n = e.n || 3, w = n === 5 ? (age < 35 ? 0 : age < 50 ? 1 : age < 65 ? 2 : age < 79 ? 3 : 4) : (age < 44 ? 0 : age < 62 ? 1 : 2); return "abcde"[e.b.reduce((best, b) => Math.abs(b - w) < Math.abs(best - w) ? b : best, e.b[0])]; };
async function look(app, g) { const c = new Creator(app.page); await app.goto(); await c.open(); await c.presentation(NAME[g]); await c.toLook(); test.exec("creator:presentation:" + NAME[g], "creator:continue"); return c; }

// ---------------------------------------------------------------- what is shown for each presentation
for (const [label, g] of PRESENTATIONS) {
  test(`[CR-01${g}] creator: ${label} shows only ${label.toLowerCase()} faces at every skin tone, in the preview and in the grid @semantic`, async ({ app }) => {
    const c = await look(app, g); const bad = [];
    for (const sk of SKINS) {
      await c.skin(sk); test.exec("creator:skin:" + sk); const s = await c.state();
      if (s.previewFace && s.previewFace.g !== g) bad.push(`skin ${sk}: preview shows ${fmt(s.previewFace)}`);
      for (const f of s.grid) if (f.g !== g) bad.push(`skin ${sk}: grid offers ${f.id} (presentation ${NAME[f.g]})`);
      for (const f of s.grid) if (!f.sk.some(x => Math.abs(x - sk) <= 1)) bad.push(`skin ${sk}: grid offers ${f.id} suited to skin ${JSON.stringify(f.sk)}`);
      // an empty offer must say so, and then the preview must not be a painted face that contradicts the choice
      expect(s.grid.length > 0 || /No painted face matches/.test(s.message), `skin ${sk}: empty grid without an explanation`).toBe(true);
    }
    expect(bad, `${label}: faces that contradict the chosen presentation or skin tone`).toEqual([]);
  });
  test(`[CR-02${g}] creator: ${label} offers at least one painted face at every skin tone @semantic`, async ({ app }) => {
    const c = await look(app, g), missing = [];
    for (const sk of SKINS) { await c.skin(sk); test.exec("creator:skin:" + sk); const s = await c.state(); if (!s.grid.length) missing.push(sk); }
    expect(missing, `${label}: skin tones with no painted face to choose (grid empty)`).toEqual([]);
  });
}

// ---------------------------------------------------------------- choices that outlive a change of mind
test("[CR-030] creator: changing the presentation after an explicit face pick never keeps a face of the old presentation @semantic", async ({ app }) => {
  const c = await look(app, 2), before = await c.state(); expect(before.grid.length).toBeGreaterThan(1);
  await c.pick(before.grid[1].id); test.exec("creator:pick-face"); expect((await c.state()).previewFace.id).toBe(before.grid[1].id);
  await c.back(); await c.presentation("Feminine"); await c.toLook(); test.exec("creator:back", "creator:presentation:Feminine");
  const s = await c.state();
  expect(s.previewFace === null || s.previewFace.g === 0, `preview after switching to Feminine: ${fmt(s.previewFace)}`).toBe(true);
  expect(s.grid.filter(f => f.g !== 0).map(f => f.id), "grid faces that are not feminine").toEqual([]);
  expect(s.a.pid == null || (await c.catalog()).find(e => e.i === s.a.pid).g === 0, `pinned identity ${s.a.pid} after the change`).toBe(true);
});
test("[CR-031] creator: an explicit pick stays the preview when only the hair colour changes (what you choose is what you keep) @semantic", async ({ app }) => {
  const c = await look(app, 0), s0 = await c.state(); await c.pick(s0.grid[2].id); test.exec("creator:pick-face");
  await c.hair(5); test.exec("creator:hair:5"); const s = await c.state();
  expect(s.previewFace.id, "the picked face after a filter change").toBe(s0.grid[2].id);
  expect(s.grid.filter(f => f.on).map(f => f.id), "highlighted grid face").toEqual([s0.grid[2].id]);
});
test("[CR-032] creator: the facial-hair and glasses choices put a face that has them first when one exists (weights: hair colour, then beard, then glasses) @semantic", async ({ app }) => {
  const c = await look(app, 2); const cat = await c.catalog(), wrong = []; await c.skin(3); await c.hair(1); test.exec("creator:skin:3", "creator:hair:1");   // fixed skin and hair group so only the two filters vary
  for (const [fa, gl] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    await c.chip("facial", fa); await c.chip("glasses", gl); test.exec("creator:facial:" + fa, "creator:glasses:" + gl); const s = await c.state();
    const exists = cat.some(e => e.g === 2 && e.sk.includes(3) && e.hc === 1 && !!e.fh === !!fa && !!e.gl === !!gl), first = s.grid[0] && cat.find(e => e.i === s.grid[0].id);
    if (exists && !(first && first.hc === 1 && !!first.fh === !!fa && !!first.gl === !!gl)) wrong.push(`facial=${fa} glasses=${gl}: first offered ${first && first.i} (hair group ${first && first.hc}, beard ${first && first.fh}, glasses ${first && first.gl}) although a face with all of them exists`);
  }
  expect(wrong).toEqual([]);
});

// ---------------------------------------------------------------- explicit pick, navigation, begin
test("[CR-040] creator: clicking a face makes it the single highlighted face and the preview @semantic", async ({ app }) => {
  const c = await look(app, 0), s0 = await c.state(); const id = s0.grid[3].id; await c.pick(id); test.exec("creator:pick-face"); const s = await c.state();
  expect(s.previewFace.id).toBe(id); expect(s.grid.filter(f => f.on).map(f => f.id)).toEqual([id]); expect(s.grid.filter(f => f.pressed === "true").length, "aria-pressed faces").toBe(1);
});
test("[CR-041] creator: a picked face survives Back, Continue and visiting other steps @semantic", async ({ app }) => {
  const c = await look(app, 2), s0 = await c.state(), id = s0.grid[1].id; await c.pick(id); test.exec("creator:pick-face");
  await c.next(); await c.next(); await c.back(); await c.back(); test.exec("creator:continue", "creator:back");
  const s = await c.state(); expect(s.step).toBe(1); expect(s.previewFace.id, "picked face after leaving and returning").toBe(id);
  await c.back(); await c.next(); expect((await c.state()).previewFace.id, "picked face after Identity and back to Look").toBe(id);
});
test("[CR-042] creator: the picked face becomes the player's face in the game and in the save @semantic", async ({ app }) => {
  const c = await look(app, 0), s0 = await c.state(), id = s0.grid[2].id; await c.pick(id); test.exec("creator:pick-face"); await c.begin(); test.exec("creator:begin-career");
  const r = await app.page.evaluate(() => ({ pid: G.me.app && G.me.app.pid, saved: JSON.parse(saveText()).G.me.app.pid, shown: [...document.querySelectorAll("img.pf")].map(i => (/portraits\/([^/]+?)[a-e]\.webp/.exec(i.src) || [])[1]).filter(Boolean) }));
  expect(r.pid, "G.me.app.pid").toBe(id); expect(r.saved, "pid inside the save text").toBe(id);
  expect(r.shown.filter(x => x === id).length, `the picked face is on screen (faces on screen: ${[...new Set(r.shown)]})`).toBeGreaterThan(0);
});
test("[CR-043] creator: the chosen face is still the player's after saving through the Save screen and reloading the page @semantic", async ({ app }) => {
  const c = await look(app, 2), s0 = await c.state(), id = s0.grid[1].id; await c.pick(id); test.exec("creator:pick-face"); await c.begin(); test.exec("creator:begin-career");
  const page = app.page; await page.getByRole("button", { name: "Save and load", exact: true }).click(); await page.getByRole("combobox").first().selectOption("1"); await page.getByRole("button", { name: "Save", exact: true }).click(); test.exec("save-panel:slot", "save-panel:save");
  const stored = await page.evaluate(() => Object.keys(localStorage).filter(k => /^rps[123]$/.test(k))); expect(stored, "a numbered slot was written").toEqual(["rps1"]);
  await app.goto(); await page.getByRole("button", { name: /Continue/ }).first().click(); test.exec("menu:continue");
  await page.waitForFunction(() => typeof G !== "undefined" && G && G.me, null, { timeout: 15000 });
  const r = await page.evaluate(() => ({ pid: G.me.app.pid, shown: [...document.querySelectorAll("img.pf")].map(i => (/portraits\/([^/]+?)[a-e]\.webp/.exec(i.src) || [])[1]).filter(Boolean) }));
  expect(r.pid).toBe(id); expect(r.shown.includes(id), `faces on screen after reload: ${[...new Set(r.shown)]}`).toBe(true);
});

// ---------------------------------------------------------------- randomize and reset
test("[CR-050] creator: Randomize keeps the presentation, offers a matching face and discards an earlier pick @semantic", async ({ app }) => {
  const c = await look(app, 0), s0 = await c.state(); await c.pick(s0.grid[4].id); test.exec("creator:pick-face"); const seen = new Set(), bad = [];
  for (let i = 0; i < 6; i++) { await c.randomize(); test.exec("creator:randomize"); const s = await c.state(); seen.add(s.previewFace ? s.previewFace.id : "drawn");
    if (s.a.g !== 0) bad.push(`#${i}: presentation became ${s.a.g}`); if (s.previewFace && s.previewFace.g !== 0) bad.push(`#${i}: preview ${fmt(s.previewFace)}`); if (s.grid.some(f => f.g !== 0)) bad.push(`#${i}: grid has a non-feminine face`); }
  expect(bad).toEqual([]); expect(seen.size, "distinct faces over 6 randomizations").toBeGreaterThan(1);
});
test("[CR-051] creator: Reset returns to the same starting face every time and clears an explicit pick @semantic", async ({ app }) => {
  const c = await look(app, 2); await c.reset(); const a = await c.state(); const s0 = await c.state(); await c.pick(s0.grid[5].id); test.exec("creator:pick-face");
  await c.randomize(); await c.reset(); test.exec("creator:randomize", "creator:reset"); const b = await c.state();
  expect(b.previewFace.id, "face after Randomize then Reset").toBe(a.previewFace.id); expect(b.a.g, "presentation after Reset").toBe(2);
  expect(b.grid.filter(f => f.on).map(f => f.id)).toEqual([b.previewFace.id]);
});
test("[CR-052] creator: changing presentation twice and returning gives the same face as before (no hidden state) @semantic", async ({ app }) => {
  const c = await look(app, 0); const a = await c.state(); await c.back(); await c.presentation("Masculine"); await c.presentation("Feminine"); await c.toLook(); test.exec("creator:back", "creator:presentation:Masculine");
  const b = await c.state(); expect(b.previewFace.id, "face after Feminine → Masculine → Feminine").toBe(a.previewFace.id);
});

test("[CR-053] creator: going back and choosing the other presentation shows a face of the new presentation at once @semantic", async ({ app }) => {
  const c = await look(app, 0), bad = [];
  for (const [label, g] of [["Masculine", 2], ["Feminine", 0], ["Masculine", 2]]) { await c.back(); await c.presentation(label); await c.toLook(); test.exec("creator:back", "creator:presentation:" + label); const s = await c.state(); if (!s.previewFace || s.previewFace.g !== g) bad.push(`${label}: preview ${fmt(s.previewFace)}`); if (s.grid.some(f => f.g !== g)) bad.push(`${label}: grid has other presentations`); if (s.grid.filter(f => f.on).length !== 1) bad.push(`${label}: ${s.grid.filter(f => f.on).length} highlighted faces`); }
  expect(bad).toEqual([]);
});
test("[CR-054] creator: after Reset, changing the skin tone changes the offered faces (a forgotten pick does not freeze the preview) @semantic", async ({ app }) => {
  const c = await look(app, 2); await c.pick((await c.state()).grid[3].id); test.exec("creator:pick-face"); await c.reset(); test.exec("creator:reset"); await c.skin(0); await c.skin(7); test.exec("creator:skin:0", "creator:skin:7");
  const s = await c.state(); expect(s.previewFace.sk.some(x => Math.abs(x - 7) <= 1), `preview ${fmt(s.previewFace)} after Reset then skin tone 7`).toBe(true);
});

// ---------------------------------------------------------------- ages
test("[CR-060] creator: every age stage shows the same person at the age band the library has for that age @semantic", async ({ app }) => {
  const c = await look(app, 2); const cat = await c.catalog(), bad = [];
  await c.pick((await c.state()).grid[0].id); test.exec("creator:pick-face");
  for (const age of [25, 34, 35, 44, 49, 50, 62, 64, 65, 70]) {
    await c.back(); await c.age(age); test.exec("creator:age:" + age); await c.toLook(); const s = await c.state(), e = cat.find(x => x.i === s.previewFace.id);
    const want = bandFor(age, e); if (s.previewFace.band !== want) bad.push(`age ${age}: preview shows band ${s.previewFace.band}, the library's nearest band for ${e.i} is ${want}`);
    const yrs = s.years.slice(-4); if (yrs.length < 4) bad.push(`age ${age}: expected 4 'through the years' portraits, found ${yrs.length}`);
    yrs.forEach((f, k) => { const y = [0, 8, 18, 30][k]; if (!f) return bad.push(`age ${age}+${y}: no image`); if (f.id !== e.i) bad.push(`age ${age}+${y}: shows ${f.id}, not the same person ${e.i}`); else if (f.band !== bandFor(age + y, e)) bad.push(`age ${age}+${y}: band ${f.band}, expected ${bandFor(age + y, e)}`); });
  }
  expect(bad).toEqual([]);
});

// ---------------------------------------------------------------- missing assets
test("[CR-070] creator: with every painted image missing the creator still works and shows drawn faces, not broken images @semantic", async ({ app }) => {
  await app.page.route("**/assets/portraits/*.webp", r => r.abort());
  const c = await look(app, 0); await app.page.waitForTimeout(600); const s = await c.state();
  const broken = await app.page.evaluate(() => [...document.querySelectorAll("img.pf")].filter(i => i.complete && i.naturalWidth === 0).length);
  expect(broken, "broken <img> elements still on the page").toBe(0); expect(s.previewDrawn || s.previewFace, "a preview is shown").toBeTruthy();
  await c.begin(); test.exec("creator:begin-career"); const after = await app.page.evaluate(() => ({ started: !!(G && G.me), broken: [...document.querySelectorAll("img.pf")].filter(i => i.complete && i.naturalWidth === 0).length }));
  expect(after.started, "career began").toBe(true); expect(after.broken, "broken images in the game").toBe(0);
});
test("[CR-071] creator: with the portrait catalog file missing the drawn creator works end to end @semantic", async ({ app }) => {
  await app.page.route("**/assets/portraits/index.js", r => r.abort()); const c = new Creator(app.page); await app.goto(); await c.open(); await c.next(); test.exec("creator:continue");
  expect(await app.page.evaluate(() => pfOn()), "painted library off").toBe(false); await expect(app.page.getByRole("tab", { name: "Face" })).toBeVisible();
  await c.begin(); test.exec("creator:begin-career"); expect(await app.page.evaluate(() => !!(G && G.me)), "career began").toBe(true);
});

// ---------------------------------------------------------------- the catalog itself (read from disk and from the page)
test("[CR-080] catalog: every listed identity has every promised age image, and no image on disk is unlisted @semantic", async ({ app }) => {
  const c = new Creator(app.page); await app.goto(); const cat = await c.catalog(); expect(cat.length, "identities in PLIB").toBeGreaterThan(0); test.exec("catalog:files");
  const dir = path.join(ROOT, "assets", "portraits"), have = new Set(fs.readdirSync(dir).filter(f => f.endsWith(".webp"))), want = new Set(), bad = [];
  for (const e of cat) for (const b of e.b) { const f = e.i + "abcde"[b] + ".webp"; want.add(f); if (!have.has(f)) bad.push("missing " + f); else if (fs.statSync(path.join(dir, f)).size < 1000) bad.push("empty " + f); }
  for (const f of have) if (!want.has(f)) bad.push("unlisted " + f);
  for (const e of cat) { if (![0, 1, 2].includes(e.g)) bad.push(`${e.i}: presentation ${e.g}`); if (!e.sk || !e.sk.length) bad.push(`${e.i}: no skin tones`); if (!e.b.length) bad.push(`${e.i}: no age stages`); }
  expect(bad.slice(0, 20), `${bad.length} catalog faults`).toEqual([]);
});
test("[CR-081] catalog: identities with a presentation are counted per presentation and skin tone (coverage matrix) @semantic", async ({ app }) => {
  const c = new Creator(app.page); await app.goto(); const cat = await c.catalog(); test.exec("catalog:matrix"); const lines = [];
  for (const g of [0, 1, 2]) lines.push(NAME[g] + ": " + SKINS.map(sk => cat.filter(e => e.g === g && e.sk.some(x => Math.abs(x - sk) <= 1)).length).join(" "));
  test.info().annotations.push({ type: "matrix", description: lines.join(" | ") });
  expect(cat.filter(e => e.g === 0).length, "feminine identities").toBeGreaterThan(0); expect(cat.filter(e => e.g === 2).length, "masculine identities").toBeGreaterThan(0);
});
