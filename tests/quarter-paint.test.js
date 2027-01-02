const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
let chromium;
try { ({chromium} = require("playwright")); } catch {}
test("Office advances once and retains report focus through the deferred refresh", {skip: !chromium, timeout: 90000}, async () => {
  const root = process.env.QUARTER_BUILD || path.resolve(__dirname, "../desktop-preview");
  const game = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, {testPort:31864});
  let browser;
  try {
    await game.listen();
    browser = await chromium.launch({channel: process.env.QUARTER_CHROME || undefined});
    const p = await browser.newPage({viewport:{width:1366,height:768}});
    const faults = [];
    p.on("pageerror", e => faults.push(e.message));
    await p.goto(game.origin + "/");
    await p.getByRole("button", {name:/Nora Whitlock/}).first().click();
    await p.locator("#wnext").click();
    await p.locator("#bar button.big").first().waitFor();
    await p.waitForFunction(() => SB.ready && !SB.pending && !SB.busy);
    await p.waitForTimeout(1000);
    const before = await p.evaluate(() => {
      window.timings = [];
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) if (e.name==="click") timings.push(e.duration);
      }).observe({type:"event",durationThreshold:16});
      document.addEventListener("click", () => {
        window.firstReport = document.querySelector(".qr");
        window.focusAtClick = document.activeElement.id;
      }, {once:true});
      return G.n.q;
    });
    await p.getByRole("button",{name:/Advance a quarter/i}).first().click();
    await p.locator("#qr-ok").waitFor();
    await p.waitForTimeout(1200);
    assert.deepEqual(await p.evaluate(() => [
      G.n.q, firstReport === document.querySelector(".qr"), document.querySelectorAll(".qr").length,
      focusAtClick, document.activeElement.id, document.querySelector("#bar").textContent.includes("Q2 2027")
    ]), [before+1,true,1,"qr-ok","qr-ok",true]);
    await p.locator("#qr-ok").click();
    await p.waitForTimeout(800);
    console.log("Advance and Continue event durations (ms)", await p.evaluate(() => timings));
    assert.equal(await p.locator(".qr").count(),0);
    await p.waitForFunction(() => !SB.pending && !SB.busy);
    assert.equal(await p.evaluate(async () => saveQuarterOf((await SB.store.peek("A")).text)),before+1);
    assert.ok(await p.evaluate(async () => { const previous = G; await saveBrowserLoad("A"); return G !== previous; }));
    assert.equal(await p.evaluate(() => G.n.q),before+1);
    assert.ok(await p.evaluate(() => { nq(1); const shown = !!paintedQuarter; qrClose(); return shown; }));
    await p.waitForTimeout(600);
    assert.deepEqual(await p.evaluate(() => [G.n.q,!!QREP,!!document.querySelector(".qr"),!!paintedQuarter]),[before+2,false,false,false]);
    assert.deepEqual(faults,[]);
  } finally {
    await browser?.close();
    game.server.close();
    game.server.closeAllConnections?.();
  }
});
