"use strict";
// Save protection in the real launcher (browser database storage): what happens to the career in progress when saving first fails,
// when every slot is taken, and when a damaged file or a damaged slot is opened.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const root = path.join(__dirname, "..", "desktop-preview");
let pw; try { pw = require("playwright"); } catch (e) { pw = null; }
const settle = p => p.waitForFunction(() => SB.ready && !SB.pending && !SB.busy, null, { timeout: 20000 });

test("the career in progress survives a failed save, full slots, a damaged file and a damaged slot", { timeout: 180000 }, async t => {
  if (!pw) return t.skip("Playwright not installed");
  const { start } = require(path.join(root, "tools", "runtime-profile", "launch.cjs")), game = start(root, { desktop: true, testPort: 30987 });
  await game.listen(); const browser = await pw.chromium.launch();
  try {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await p.goto("http://127.0.0.1:30987/"); await settle(p);
    assert.equal(await p.evaluate(() => SB.enabled), true, "the launcher uses database storage");
    await p.evaluate(() => { startFresh(); newGame({ st: "OH", pt: "D", sd: 7, nm: "Archive One", start: "office", age: 40 }); MN.on = 0; return saveBrowserWrite("1", 1); }); await settle(p);
    await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 8, nm: "In Progress", start: "office", age: 40 }); MN.on = 0; });

    // 1. Saving first fails: nothing is loaded over the running career.
    await p.evaluate(() => { mnGo("load"); mnLoad("1"); window.realWrite = SB.store.write; SB.store.write = () => Promise.reject(new DOMException("full", "QuotaExceededError")); });
    await p.getByRole("button", { name: /Save this career to Slot 2, then continue/ }).click(); await settle(p);
    assert.equal(await p.evaluate(() => G.me.nm), "In Progress");
    assert.match(await p.locator("[role=alert]").allInnerTexts().then(a => a.join(" ")), /current career is still open/i);
    await p.evaluate(() => { SB.store.write = window.realWrite; askCancel(); });

    // 2. Every manual slot is taken: the prompt offers no overwrite.
    await p.evaluate(async () => { await saveBrowserWrite("2", 1); await saveBrowserWrite("3", 1); }); await settle(p);
    await p.evaluate(() => { mnGo("load"); mnLoad("1"); });
    assert.equal(await p.getByRole("button", { name: /Save this career to Slot/ }).count(), 0);
    assert.equal(await p.getByText(/Existing archives will not be overwritten/).count(), 1);
    await p.evaluate(() => askCancel());

    // 3. A damaged file, chosen through the real file input and confirmed.
    for (const field of ["ct", "pool", "USH"]) {
      const text = await p.evaluate(f => { const o = JSON.parse(saveText()); delete o.G[f]; mnGo("load"); return JSON.stringify(o); }, field);
      const before = await p.evaluate(() => saveText());
      await p.locator("#imp").setInputFiles({ name: "damaged.json", mimeType: "application/json", buffer: Buffer.from(text) });
      await p.waitForFunction(() => MN.v === "ask" && MN.ask === "imp" || MN.importError, null, { timeout: 15000 });
      if (await p.evaluate(() => MN.v === "ask")) await p.getByRole("button", { name: /Import this file without saving/ }).click();
      await p.waitForFunction(() => MN.importError, null, { timeout: 15000 });
      assert.ok(await p.evaluate(b => saveText() === b, before), field + ": the running career is byte for byte the same");
    }

    // 4. A slot whose contents are damaged.
    await p.evaluate(async () => {
      const o = JSON.parse(saveText()); delete o.G.ct;
      const db = await new Promise((ok, no) => { const r = indexedDB.open("federalis-careers-v1"); r.onsuccess = () => ok(r.result); r.onerror = no; });
      await new Promise((ok, no) => { const tx = db.transaction("slots", "readwrite"), s = tx.objectStore("slots"), r = s.get("1"); r.onsuccess = () => s.put({ ...r.result, text: JSON.stringify(o), revision: (r.result.revision || 0) + 1 }, "1"); tx.oncomplete = ok; tx.onerror = no; });
      db.close(); window.beforeText = saveText();
      await saveBrowserLoad("1"); // the slot changed behind the page: the first attempt only refreshes the label
      await saveBrowserLoad("1");
    }); await settle(p);
    assert.ok(await p.evaluate(() => saveText() === window.beforeText), "the running career is untouched");
    assert.match(await p.evaluate(() => SB.errors["1"] || ""), /could not be opened/);
  } finally { await browser.close(); game.server.close(); }
});
