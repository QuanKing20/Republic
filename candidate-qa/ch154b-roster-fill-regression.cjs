"use strict";
// CH154B regression: full 435-member U.S. House roster refill on the CH80 People desk.
// The CH79 editorial overlay must not force style/layout on roster rows (they get no CH79
// classes or rewrites), and the roster keeps the #645 off-screen skip while refilling.
// Fixture: deterministic 48-quarter save (OH/D/seed 42, 3.39 MB plain / 0.66 MB packed).
// Usage: node candidate-qa/ch154b-roster-fill-regression.cjs [root=desktop-preview] [out.json]
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const launch = require(path.join(root, "tools/runtime-profile/launch.cjs"));
const CFG = { st: "OH", pt: "D", sd: 42, nm: "Perf Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 35 };
const median = a => { const s = [...a].sort((x, y) => x - y); return +s[Math.floor(s.length / 2)].toFixed(2); };
(async () => {
  const server = launch.start(root, { desktop: true, testPort: 48067 }); await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(String(e)));
  p.on("dialog", d => d.accept());
  try {
    await p.goto(server.url, { waitUntil: "load" });
    await p.waitForFunction(() => typeof newGame === "function" && typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending);
    const start = await p.evaluate(cfg => {
      const RealDate = Date, fixedMs = new RealDate("2026-12-19T14:00:00Z").getTime();
      class FixedDate extends RealDate { constructor(...a) { if (!a.length) super(fixedMs); else super(...a); } static now() { return fixedMs; } }
      window.Date = FixedDate;
      try {
        newGame(cfg); G.intro = 0; MN.on = 0; MNU = 0; tab = "Office"; PRO = null;
        const r0 = render; render = () => { }; const osv = sv; sv = () => true;
        try { for (let i = 0; i < 48; i++) { if (G.en && !G.en.seen) G.en.seen = 1; tick(1); G.inbox = []; } } finally { sv = osv; render = r0; }
      } finally { window.Date = RealDate; }
      render();
      return { q: G.n.q, r: R, save: saveText() };
    }, CFG);
    await p.waitForFunction(() => SB.ready && !SB.busy && !SB.pending);
    assert.equal(start.q, 48, "fixture is a 48-quarter career");
    assert.ok(start.save.length > 3000000 && start.save.length < 4000000, "fixture save is about 3.4 MB");
    await p.evaluate(() => { const b = [...document.querySelectorAll(".rail nav button.nv")].find(b => b.getAttribute("aria-label") === "People"); b.click(); });
    await p.waitForFunction(() => !!document.querySelector('main.view[data-screen="People"] .r80-ws'));
    await p.waitForTimeout(500);
    const overlay = await p.evaluate(() => ({
      on: document.documentElement.dataset.ch79 === "on",
      outside: document.querySelectorAll(".r80-ws .ch79-readable,.r80-ws .ch79-serif,.r80-ws .ch79-sans").length,
      rows: document.querySelectorAll(".r80-ws .r80-list .ch79-readable,.r80-ws .r80-list .ch79-serif,.r80-ws .r80-list .ch79-sans").length
    }));
    assert.equal(overlay.on, true, "CH79 is active on the default launcher");
    assert.ok(overlay.outside > 0, "CH79 still styles the desk outside the roster rows");
    assert.equal(overlay.rows, 0, "CH79 adds no classes inside the CH80 roster rows");
    const samples = [];
    for (let i = 0; i < 7; i++) {
      const s = await p.evaluate(async () => {
        const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        const find = t => [...document.querySelectorAll(".people-tabs button")].find(x => (x.textContent || "").trim() === t);
        const t0 = performance.now(); find("State House").click(); await fp();
        while (document.querySelectorAll(".r80-row").length !== 99 && performance.now() - t0 < 3000) await new Promise(r => requestAnimationFrame(r));
        await fp();
        const b = find("U.S. House"); if (!b) throw Error("U.S. House tab missing");
        const t1 = performance.now(); b.click(); await fp();
        const first = +(performance.now() - t1).toFixed(2), atPaintRows = document.querySelectorAll(".r80-row").length;
        const fast = document.querySelector(".r80-list").dataset.r80Fast || null;
        while (document.querySelectorAll(".r80-row").length !== 435 && performance.now() - t1 < 3000) await new Promise(r => requestAnimationFrame(r));
        await fp();
        return { first, full: +(performance.now() - t1).toFixed(2), atPaintRows, rows: document.querySelectorAll(".r80-row").length, fast };
      });
      samples.push(s);
      assert.equal(s.rows, 435, "all 435 U.S. House rows fill");
      assert.equal(s.fast, null, "roster keeps the off-screen skip while refilling");
      await p.waitForTimeout(120);
    }
    const shape = await p.evaluate(() => {
      const lis = [...document.querySelectorAll(".r80-list > li")], rows = [...document.querySelectorAll(".r80-row")], list = document.querySelector(".r80-list");
      return { rows: rows.length, listItems: lis.length, names: rows.filter(r => r.querySelector(".r80-who b")).length, contentVisibility: getComputedStyle(lis[0]).contentVisibility, rowHeight: +rows[0].getBoundingClientRect().height.toFixed(2), scrollHeight: list.scrollHeight };
    });
    assert.equal(shape.rows, 435, "all 435 rows remain in the DOM");
    assert.equal(shape.names, 435, "all 435 names remain present");
    assert.equal(shape.contentVisibility, "auto", "off-screen rows keep content-visibility:auto");
    assert.equal(shape.rowHeight, 112, "row height unchanged");
    assert.equal(shape.scrollHeight, 48720, "scroll height unchanged");
    const firstP50 = median(samples.map(x => x.first)), fullP50 = median(samples.map(x => x.full));
    assert.ok(firstP50 < 90, `first painted frame median ${firstP50} ms must be under 90 ms`);
    assert.ok(fullP50 < 200, `full roster refill median ${fullP50} ms must be under 200 ms (was 330-375 ms before the CH79/CH80 fix)`);
    const end = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    assert.deepEqual([end.q, end.r, end.save], [start.q, start.r, start.save], "roster rendering does not change career, RNG or save");
    assert.deepEqual(errors, [], `no page errors: ${errors.join("; ")}`);
    const receipt = { schema: "republic.ch154b.roster-fill-regression/1", root, viewport: "1440x900", fixture: { quarters: 48, saveChars: start.save.length, saveSha256: require("node:crypto").createHash("sha256").update(start.save).digest("hex") }, overlay, shape, samples, sampleSize: samples.length, firstP50Ms: firstP50, firstP95Ms: +([...samples.map(x => x.first)].sort((a, b) => a - b)[Math.ceil(samples.length * .95) - 1]).toFixed(2), fullP50Ms: fullP50, fullP95Ms: +([...samples.map(x => x.full)].sort((a, b) => a - b)[Math.ceil(samples.length * .95) - 1]).toFixed(2), saveRngParity: true, errors };
    if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(receipt, null, 2) + "\n"); }
    console.log("PASS", JSON.stringify({ overlay, shape, firstP50Ms: receipt.firstP50Ms, firstP95Ms: receipt.firstP95Ms, fullP50Ms: receipt.fullP50Ms, fullP95Ms: receipt.fullP95Ms, sampleSize: samples.length, saveRngParity: true, errors }));
  } finally {
    await ctx.close(); await browser.close(); await new Promise(r => server.server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
