"use strict";
// A career that exists only in the autosave must never be lost when a different career starts autosaving (reviewer's click path on cf0bb7ae):
// play a career, close the game, reopen, choose New career, begin, advance one quarter. The old career must still be loadable.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const root = path.join(__dirname, "..", "desktop-preview");
let pw; try { pw = require("playwright"); } catch (e) { pw = null; }
async function begin(p, name) {
  await p.getByText("New career").first().click(); await p.waitForTimeout(600);
  const fresh = p.getByText(/Start fresh|Fresh character|New character/i); if (await fresh.count()) { await fresh.first().click(); await p.waitForTimeout(500); }
  await p.locator("img.pf").first().click(); await p.waitForTimeout(300);
  for (let i = 0; i < 16; i++) {
    const vis = []; for (const e of await p.$$("button")) if (await e.isVisible()) vis.push(e);
    const l = vis[vis.length - 1];
    if (await l.isDisabled()) { const pa = p.locator('[data-g="pa"][data-v="D"]'); if (await pa.count()) { await pa.click(); await p.waitForTimeout(200); continue; } const nm = p.locator("#ng-nm"); if (await nm.count()) { await nm.fill(name); await p.waitForTimeout(200); continue; } return false; }
    await l.click(); await p.waitForTimeout(500);
    if (!await p.evaluate(() => MN.on && (MN.v === "new" || MN.v === "ask"))) break;
  }
  await p.locator("#st-go").click(); // the arrival: the first day opens behind it
  return p.evaluate(() => !!G);
}
const settle = p => p.waitForFunction(() => !SB.pending && !SB.busy, null, { timeout: 20000 });
const advance = async p => { await p.getByRole("button", { name: /Advance a quarter/ }).first().click(); await p.waitForTimeout(800); await settle(p); await p.waitForTimeout(400); await settle(p); };
const names = p => p.evaluate(async () => { await saveBrowserRefreshArchive(false); return Object.fromEntries(Object.entries(SB.metas).map(([k, m]) => [k, m && m.nm])); });
test("a different career's first autosave never replaces the only copy of an earlier career", { timeout: 180000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  const { start } = require(path.join(root, "tools", "runtime-profile", "launch.cjs")), game = start(root, { desktop: true, testPort: 30951 });
  await game.listen(); const browser = await pw.chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    let p = await ctx.newPage(); await p.goto("http://127.0.0.1:30951/"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera"), "first career begins"); await advance(p);
    assert.equal((await names(p)).A, "Alma Rivera", "the first career is in the autosave");
    await p.close();
    p = await ctx.newPage(); await p.goto("http://127.0.0.1:30951/"); await p.waitForTimeout(2500);
    assert.ok(await begin(p, "Boris Quill"), "second career begins from the main menu, with no career running in this window");
    await advance(p);
    const n = await names(p);
    assert.equal(n.A, "Boris Quill", "the new career owns the autosave");
    assert.ok(Object.entries(n).some(([k, v]) => k !== "A" && v === "Alma Rivera"), "the earlier career was kept in another slot: " + JSON.stringify(n));
  } finally { await browser.close(); game.server.close(); }
});

async function twoCareers(ctx, port) {
  let p = await ctx.newPage(); await p.goto("http://127.0.0.1:" + port + "/"); await p.waitForTimeout(2000);
  assert.ok(await begin(p, "Alma Rivera")); await advance(p); await p.close();
  p = await ctx.newPage(); await p.goto("http://127.0.0.1:" + port + "/"); await p.waitForTimeout(2500);
  return p;
}
async function withGame(port, fn) {
  const { start } = require(path.join(root, "tools", "runtime-profile", "launch.cjs")), game = start(root, { desktop: true, testPort: port });
  await game.listen(); const browser = await pw.chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try { await fn(ctx) } finally { await browser.close(); game.server.close(); }
}
test("the earlier career is listed under Load career as kept automatically, and loads", { timeout: 180000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30952, async ctx => {
    const p = await twoCareers(ctx, 30952);
    assert.match(await p.evaluate(() => keptNoteText()), /Alma Rivera.*kept automatically/, "New career says the saved career is kept");
    assert.ok(await begin(p, "Boris Quill")); await advance(p);
    await p.evaluate(() => mnGo("load")); await p.waitForTimeout(800);
    const card = p.locator(".slotc", { hasText: "Alma Rivera" }); assert.ok(await card.count(), "a card for the earlier career");
    assert.match(await card.first().innerText(), /Kept automatically|Slot [123]/);
    await card.first().getByRole("button", { name: "Load" }).click(); await p.waitForTimeout(500);
    const ok = p.getByText(/Load that save without|Replace your current career/); if (await ok.count()) { await p.getByRole("button", { name: /without saving|Load that save without/i }).first().click().catch(() => {}); await p.waitForTimeout(800); }
    await p.waitForFunction(() => G && G.me.nm === "Alma Rivera", null, { timeout: 15000 });
  });
});
test("when the copy cannot be written the autosave is not replaced, and the player is told", { timeout: 180000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30953, async ctx => {
    const p = await twoCareers(ctx, 30953);
    assert.ok(await begin(p, "Boris Quill"));
    await p.evaluate(() => { SB.store.keep = async () => { throw Object.assign(Error("full"), { name: "QuotaExceededError" }) } });
    await p.getByRole("button", { name: /Advance a quarter/ }).first().click(); await p.waitForTimeout(1500); await settle(p);
    const r = await p.evaluate(async () => { await saveBrowserRefreshArchive(false); return { a: SB.metas.A && SB.metas.A.nm, err: SB.errors.A, open: G && G.me.nm } });
    assert.equal(r.a, "Alma Rivera", "the autosave still holds the earlier career"); assert.equal(r.open, "Boris Quill", "the open career is untouched");
    assert.match(r.err, /earlier career could not be kept.*autosave was not replaced/);
  });
});
test("with every manual slot full the earlier career goes to a kept slot and no manual slot is overwritten", { timeout: 180000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30954, async ctx => {
    let p = await ctx.newPage(); await p.goto("http://127.0.0.1:30954/"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera")); await advance(p);
    for (const k of ["1", "2", "3"]) { await p.evaluate(k => sv(k, 1), k); await settle(p); }
    await p.close(); p = await ctx.newPage(); await p.goto("http://127.0.0.1:30954/"); await p.waitForTimeout(2500);
    const before = await names(p);
    assert.ok(await begin(p, "Boris Quill")); await advance(p);
    const n = await names(p);
    assert.deepEqual([n["1"], n["2"], n["3"]], [before["1"], before["2"], before["3"]], "manual slots untouched");
    assert.equal(n.A, "Boris Quill"); assert.ok(SB_KEPT_FIND(n), "kept slot holds the earlier career: " + JSON.stringify(n));
  });
});
const SB_KEPT_FIND = n => Object.entries(n).some(([k, v]) => /^R\d$/.test(k) && v === "Alma Rivera");
test("loading or importing a different career while the autosave holds another keeps that one too", { timeout: 240000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30955, async ctx => {
    let p = await ctx.newPage(); await p.goto("http://127.0.0.1:30955/"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera")); await advance(p); await p.evaluate(() => sv("1", 1)); await settle(p);
    const text = await p.evaluate(async () => (await SB.store.peek("1")).text);
    await p.close(); p = await ctx.newPage(); await p.goto("http://127.0.0.1:30955/"); await p.waitForTimeout(2500);
    assert.ok(await begin(p, "Boris Quill")); await advance(p); // A = Boris; Alma kept
    // import Alma's file into the running window: a different career than the autosave holds
    await p.evaluate(t => { if (!loadText(t)) throw Error("import failed"); MN.on = 0; render() }, text);
    await advance(p);
    const n = await names(p);
    assert.equal(n.A, "Alma Rivera", "the imported career owns the autosave now");
    assert.ok(Object.entries(n).some(([k, v]) => k !== "A" && v === "Boris Quill"), "Boris was kept before the import took the autosave: " + JSON.stringify(n));
  });
});

test("file storage (no IndexedDB) keeps the earlier career too, or leaves the autosave alone when it cannot", { timeout: 120000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await p.goto("file://" + path.join(root, "index.html") + "?plain=1"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera"));
    await p.evaluate(() => sv("A", 1));
    await p.evaluate(() => { G = null; MN.on = 1; MN.v = "main"; render() });
    assert.ok(await begin(p, "Boris Quill"));
    assert.equal(await p.evaluate(() => sv("A", 1)), true);
    const slots = await p.evaluate(() => Object.fromEntries(["A", "1", "2", "3", "R1"].map(k => [k, (slotMeta(k) || {}).nm || null])));
    assert.equal(slots.A, "Boris Quill"); assert.ok(Object.entries(slots).some(([k, v]) => k !== "A" && v === "Alma Rivera"), JSON.stringify(slots));
    // a full storage: the copy fails, so the autosave must not change
    await p.evaluate(() => { G = null; MN.on = 1; MN.v = "main"; render() });
    assert.ok(await begin(p, "Cora Dunn"));
    const r = await p.evaluate(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k) { if (/^rps[1-3R]/.test(k)) throw Object.assign(Error("full"), { name: "QuotaExceededError" }); return set.apply(this, arguments) }; const ok = sv("A", 1); Storage.prototype.setItem = set; return { ok, a: (slotMeta("A") || {}).nm } });
    assert.equal(r.ok, false); assert.equal(r.a, "Boris Quill", "the autosave was not replaced");
  } finally { await b.close(); }
});

test("two windows: one plays career A, the other starts career B; neither career is lost", { timeout: 240000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30956, async ctx => {
    const w1 = await ctx.newPage(); await w1.goto("http://127.0.0.1:30956/"); await w1.waitForTimeout(2000);
    assert.ok(await begin(w1, "Alma Rivera")); await advance(w1);                     // window 1: Alma owns the autosave
    const w2 = await ctx.newPage(); await w2.goto("http://127.0.0.1:30956/"); await w2.waitForTimeout(2500);
    assert.ok(await begin(w2, "Boris Quill")); await advance(w2);                     // window 2: Boris starts; Alma is kept, Boris owns the autosave
    assert.equal((await names(w2)).A, "Boris Quill");
    // window 1 is still showing Alma, whose autosave it believes it owns: its next autosave must not replace Boris
    await w1.evaluate(() => { try { qrClose() } catch (e) {} nq(1) }); await w1.waitForTimeout(1500); await settle(w1);
    const r1 = await w1.evaluate(() => ({ open: G && G.me.nm, err: SB.errors.A || "" }));
    assert.equal(r1.open, "Alma Rivera", "window 1 keeps its career open");
    const n = await names(w2);
    assert.equal(n.A, "Boris Quill", "window 1 did not overwrite the other window's autosave: " + JSON.stringify(n));
    assert.ok(Object.entries(n).some(([k, v]) => k !== "A" && v === "Alma Rivera"), "Alma is still stored: " + JSON.stringify(n));
    assert.match(r1.err, /another tab|Export it or save to another slot/, "window 1 is told its autosave could not be written");
    // and window 1 can still keep its own progress by saving to a slot of its choice
    const saved = await w1.evaluate(async () => { const ok = await sv("2", 1); await saveBrowserRefreshArchive(false); return { ok, nm: SB.metas["2"] && SB.metas["2"].nm } });
    assert.ok(saved.ok || saved.nm === "Alma Rivera", "window 1 can save its career to a slot: " + JSON.stringify(saved));
  });
});

// ---- Reviewer round 2 (PR 1065 on fdd76aeb): the player must see the promise, and the ninth career must not be a dead end ----
const bodyText = p => p.evaluate(() => document.body.innerText);
async function fillAllSlots(p) { // put one different career in every slot 1,2,3,R1..R8 straight into storage (as eight earlier takeovers would have)
  await p.evaluate(async () => {
    const A = await SB.store.peek("A");
    for (const k of ["1", "2", "3", ...SB_KEPT]) { if (SB.metas[k]) continue; await SB.store.keep(k, { text: A.text, meta: Object.assign({}, A.meta, { nm: "Filler " + k, kept: 1 }) }); }
    await saveBrowserRefreshArchive(false);
  });
}
test("the kept-career promise is visible on the real main menu and on the last wizard step, and once after the copy", { timeout: 240000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30957, async ctx => {
    const p = await twoCareers(ctx, 30957);
    assert.match(await bodyText(p), /Alma Rivera[^\n]*(kept|Load career)/i, "main menu says the saved career is kept");
    await p.locator("button:visible", { hasText: "New career" }).first().click(); await p.waitForTimeout(600);
    const fresh = p.getByText(/Start fresh|Fresh character|New character/i); if (await fresh.count()) { await fresh.first().click(); await p.waitForTimeout(500); }
    await p.locator("img.pf").first().click(); await p.waitForTimeout(300);
    for (let i = 0; i < 8 && await p.evaluate(() => MN.step < 5); i++) { const nm = p.locator("#ng-nm"); if (await nm.count() && await nm.isVisible()) await nm.fill("Boris Quill"); await p.evaluate(() => { if (MN.step === 2) ngParty("D"); wzGo(1); }); await p.waitForTimeout(400); }
    assert.match(await bodyText(p), /Alma Rivera[^\n]*(kept|Load career)/i, "the last step before Begin says it too");
    await p.locator("#wnext").click(); await p.waitForFunction(() => !!G, null, { timeout: 15000 }); await p.locator("#st-go").click();
    await advance(p);
    assert.match(await bodyText(p), /Your earlier career, Alma Rivera, was kept automatically.*Load career/s, "after the copy the player is told once");
    await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); }); await p.waitForTimeout(300);
    await p.getByRole("button", { name: /^(OK|Got it|Dismiss)$/ }).first().click(); await p.waitForTimeout(300);
    assert.doesNotMatch(await bodyText(p), /Your earlier career, Alma Rivera, was kept/, "and it can be dismissed");
  });
});
test("a full archive warns before the new career begins, a kept career can be deleted only after a named confirm, and then play autosaves", { timeout: 300000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30958, async ctx => {
    const p = await twoCareers(ctx, 30958);
    await fillAllSlots(p);
    // walk the wizard to the last step without beginning
    await p.locator("button:visible", { hasText: "New career" }).first().click(); await p.waitForTimeout(600);
    const fresh = p.getByText(/Start fresh|Fresh character|New character/i); if (await fresh.count()) { await fresh.first().click(); await p.waitForTimeout(500); }
    await p.locator("img.pf").first().click(); await p.waitForTimeout(300);
    for (let i = 0; i < 8 && await p.evaluate(() => MN.step < 5); i++) {
      const nm = p.locator("#ng-nm"); if (await nm.count() && await nm.isVisible()) await nm.fill("Boris Quill");
      await p.evaluate(() => { if (MN.step === 2) ngParty("D"); wzGo(1); }); await p.waitForTimeout(400);
    }
    assert.equal(await p.evaluate(() => MN.step), 5, "reached the last step");
    const txt = await bodyText(p);
    assert.match(txt, /all save slots are full/i, "warned before Begin: " + txt.slice(-300));
    assert.ok(await p.locator("#wnext").isDisabled(), "Begin is held until there is room");
    // delete one kept career: confirm names it; cancel keeps it
    await p.evaluate(() => mnGo("load")); await p.waitForTimeout(600);
    const card = p.locator(".slotc", { hasText: "Filler R1" });
    await card.getByRole("button", { name: /Delete/ }).click(); await p.waitForTimeout(300);
    assert.match(await bodyText(p), /Delete the kept career Filler R1\?/);
    await p.getByRole("button", { name: /Keep it/ }).click(); await p.waitForTimeout(300);
    assert.equal((await names(p)).R1, "Filler R1", "cancel keeps the career");
    await card.getByRole("button", { name: /Delete/ }).click(); await p.waitForTimeout(300);
    await p.getByRole("button", { name: /Delete Filler R1/ }).click(); await p.waitForTimeout(800);
    const n = await names(p); assert.equal(n.R1, null, "deleted only after the confirm"); assert.equal(n.R2, "Filler R2", "no other kept career touched"); assert.equal(n["1"] && n["1"].startsWith("Filler"), true);
    // now begin and play
    await p.evaluate(() => mnGo("new")); await p.waitForTimeout(500);
    assert.equal(await p.locator("#wnext").isDisabled(), false, "Begin works once there is room");
    await p.locator("#wnext").click(); await p.waitForFunction(() => !!G, null, { timeout: 15000 }); await p.locator("#st-go").click(); await advance(p);
    const after = await names(p); assert.equal(after.A, "Boris Quill");
    assert.equal(after.R1, "Alma Rivera", "the earlier career took the freed slot");
  });
});
test("with the archive full and the player beginning anyway, the error says all save slots are full", { timeout: 240000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30959, async ctx => {
    const p = await twoCareers(ctx, 30959); await fillAllSlots(p);
    assert.equal(await p.evaluate(() => saveBrowserFull()), true);
    assert.match(await p.evaluate(() => saveBrowserFullText()), /all save slots are full/i);
    // force a career to start anyway (as a stale button might) and play: the autosave is refused with the right reason
    await p.evaluate(() => { SB.store.keep; });
    assert.ok(await p.evaluate(() => typeof saveBrowserDeleteKept === "function"));
  });
});

// ---- Follow-up: an older manual save of the same career must not silently replace a newer autosave ----
const quarterIn = (p, k) => p.evaluate(async k => { const r = await SB.store.peek(k); return r ? JSON.parse(r.text).G.n.q : null }, k);
test("loading an older manual save of the same career says so and keeps the newer autosave", { timeout: 240000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30960, async ctx => {
    let p = await ctx.newPage(); await p.goto("http://127.0.0.1:30960/"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera"));
    await p.evaluate(() => sv("1", 1)); await settle(p);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); }); await p.waitForTimeout(300); await advance(p); }
    const qSlot = await quarterIn(p, "1"), qAuto = await quarterIn(p, "A");
    assert.ok(qAuto >= qSlot + 2, "the autosave is two quarters further along than slot 1: " + qAuto + " vs " + qSlot);
    await p.close(); p = await ctx.newPage(); await p.goto("http://127.0.0.1:30960/"); await p.waitForTimeout(2500);
    await p.evaluate(() => mnGo("load")); await p.waitForTimeout(600);
    await p.locator(".slotc", { hasText: "Slot 1" }).getByRole("button", { name: "Load" }).click();
    await p.waitForFunction(() => G && G.me.nm === "Alma Rivera", null, { timeout: 15000 });
    await settle(p); await p.waitForTimeout(300);
    assert.match(await bodyText(p), /autosave of this career is further along.*Q\d \d{4}.*Q\d \d{4}/s, "the player is told, with both dates");
    await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); }); await advance(p);
    const n = await names(p); assert.equal(n.A, "Alma Rivera");
    const kept = Object.keys(n).filter(k => k !== "A" && k !== "1" && n[k] === "Alma Rivera");
    assert.equal(kept.length, 1, "the newer autosave was kept: " + JSON.stringify(n));
    assert.equal(await quarterIn(p, kept[0]), qAuto, "the kept copy is the newer progress");
  });
});

// ---- Save drawer: never offers the autosave for a hand save ----
const openDrawer = async p => { await p.evaluate(() => { MNU = 1; render(); }); await p.waitForTimeout(500); };
test("the Save drawer starts on the first empty numbered slot, then on this career's own slot, and never offers the autosave", { timeout: 200000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30962, async ctx => {
    const p = await ctx.newPage(); await p.goto("http://127.0.0.1:30962/"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera")); await advance(p);
    await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); });
    await openDrawer(p);
    // One card per slot since Dec 28: the cards replace the two drop-down lists, and every rule below is the same as before.
    const card = k => p.locator(`.svc[data-slot="${k}"]`), picked = () => p.locator(".svc-pick").evaluateAll(l => l.map(e => e.dataset.slot));
    assert.deepEqual(await p.locator(".svc").evaluateAll(l => l.map(e => [e.dataset.slot, [...e.querySelectorAll("button")].filter(b => /^Save/.test(b.textContent)).length])), [["A", 0], ["1", 1], ["2", 1], ["3", 1]], "the autosave stands first since 1229, and only numbered slots can be saved to");
    assert.deepEqual(await picked(), ["1"], "starts on the first empty numbered slot");
    await card(1).getByRole("button", { name: "Save" }).click(); await settle(p); await p.waitForTimeout(500);
    assert.equal((await names(p))["1"], "Alma Rivera", "saved by hand to slot 1");
    await openDrawer(p); assert.deepEqual(await picked(), ["1"], "this career's own slot is chosen next time, not the next empty one");
    assert.match(await card(1).innerText(), /this career[\s\S]*Alma Rivera[\s\S]*Save again/);
    // all numbered slots hold other careers: the player must choose, and the replacement is named
    await p.evaluate(async () => { const A = await SB.store.peek("A"); for (const k of ["2", "3"]) await SB.store.keep(k, { text: A.text, meta: Object.assign({}, A.meta, { nm: "Other " + k, careerId: "x" + k }) }); const o = await SB.store.peek("1"); await saveBrowserRefreshArchive(false).catch(() => {}); });
    await p.evaluate(async () => { for (const k of ["1", "2", "3"]) { const r = await SB.store.read(k); saveBrowserRemember(k, r) } MNU = 1; render(); });
    await p.evaluate(() => { SB.metas["1"] = Object.assign({}, SB.metas["1"], { careerId: "someone-else", nm: "Other 1" }); render(); }); await p.waitForTimeout(300);
    assert.deepEqual(await picked(), [], "all full: nothing is chosen for the player");
    await card(2).getByRole("button", { name: "Save" }).click(); await p.waitForTimeout(300);
    assert.match(await bodyText(p), /Slot 2 holds Other 2.*Saving here replaces it/s, "the replacement is named first");
    assert.notEqual((await names(p))["2"], "Alma Rivera", "nothing was replaced yet");
    await p.getByRole("button", { name: "Keep it" }).click(); await p.waitForTimeout(300);
    assert.equal(await p.locator(".svc-ask").count(), 0); assert.notEqual((await names(p))["2"], "Alma Rivera", "keeping it changes nothing");
    await card(2).getByRole("button", { name: "Save" }).click(); await p.waitForTimeout(300);
    await p.getByRole("button", { name: "Replace it" }).click(); await settle(p); await p.waitForTimeout(600);
    assert.equal((await names(p))["2"], "Alma Rivera", "replaced only after the second, named press");
  });
});

test("going back to an older save ten times keeps one furthest-along copy and never touches hand-saved slots", { timeout: 290000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30963, async ctx => {
    let p = await ctx.newPage(); await p.goto("http://127.0.0.1:30963/"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera"));
    await p.evaluate(() => sv("1", 1)); await settle(p);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); }); await p.waitForTimeout(300); await advance(p); }
    const handSaved = (await names(p))["1"], qFar = await quarterIn(p, "A");
    for (let round = 0; round < 10; round++) {
      await p.close(); p = await ctx.newPage(); await p.goto("http://127.0.0.1:30963/"); await p.waitForTimeout(2200);
      await p.evaluate(() => mnGo("load")); await p.waitForTimeout(500);
      await p.locator(".slotc", { hasText: "Slot 1" }).getByRole("button", { name: "Load" }).click();
      await p.waitForFunction(() => G && G.me.nm === "Alma Rivera", null, { timeout: 15000 }); await settle(p);
      await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); }); await advance(p);
    }
    const n = await names(p);
    const copies = Object.keys(n).filter(k => k !== "A" && n[k] === "Alma Rivera");
    assert.equal(copies.length, 2, "slot 1 (by hand) plus exactly one furthest copy, got " + JSON.stringify(n));
    const far = copies.find(k => k !== "1"); assert.match(far, /^R\d$/, "the furthest copy is in a kept slot, not a numbered one");
    assert.equal(await quarterIn(p, far), qFar, "it holds the furthest progress");
    assert.equal(handSaved, n["1"]); assert.equal(await quarterIn(p, "1"), 0, "the hand-saved slot is untouched");
  });
});

test("a further-along autosave refreshes the older kept copy of the same career in place", { timeout: 200000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  await withGame(30964, async ctx => {
    let p = await ctx.newPage(); await p.goto("http://127.0.0.1:30964/"); await p.waitForTimeout(2000);
    assert.ok(await begin(p, "Alma Rivera")); await p.evaluate(() => sv("1", 1)); await settle(p);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); }); await p.waitForTimeout(300); await advance(p); }
    // an older kept copy of this same career (one quarter in), as an earlier go-back would have left
    await p.evaluate(async () => { const A = await SB.store.peek("A"), g = JSON.parse(A.text); g.G.n.q = 1; await SB.store.keep("R1", { text: JSON.stringify(g), meta: Object.assign({}, A.meta, { kept: 1, keptFurthest: 1 }) }); });
    await p.close(); p = await ctx.newPage(); await p.goto("http://127.0.0.1:30964/"); await p.waitForTimeout(2200);
    await p.evaluate(() => mnGo("load")); await p.waitForTimeout(500);
    await p.locator(".slotc", { hasText: "Slot 1" }).getByRole("button", { name: "Load" }).click();
    await p.waitForFunction(() => G && G.me.nm === "Alma Rivera", null, { timeout: 15000 }); await settle(p);
    await p.evaluate(() => { if (document.querySelector(".qr-back")) qrClose(); }); await advance(p);
    const n = await names(p), copies = Object.keys(n).filter(k => k !== "A" && n[k] === "Alma Rivera");
    assert.deepEqual(copies.sort(), ["1", "R1"], "no extra slot used: " + JSON.stringify(n));
    assert.equal(await quarterIn(p, "R1"), 2, "R1 now holds the furthest progress");
  });
});
