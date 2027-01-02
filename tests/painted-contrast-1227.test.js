"use strict";
const nodeTest = require("node:test"), assert = require("node:assert/strict");
const path = require("path"), { pathToFileURL } = require("url");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const SKIP = chromium ? false : "playwright is not installed";
const test = (n, f) => nodeTest(n, { skip: SKIP, timeout: 240000 }, f);
async function open(browser) {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(pathToFileURL(path.join(__dirname, "..", "desktop-preview", "index.html")).href + "?plain=1"); await p.waitForTimeout(600);
  await p.evaluate(() => { MN.on = 0; startFresh(); /* still in office after the 2028 election; the shipped page, below, is read in a career that lost it */ newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "safe", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 8; i++) { if (G.en) enClose(); G.inbox = []; G.mm = []; tick(1); } if (G.en) enClose(); });
  return p;
}

async function go(tab){const browser=await chromium.launch({args:["--allow-file-access-from-files"]});const p=await open(browser);await p.evaluate(t=>{tab=t;render();},tab);await p.waitForTimeout(500);return [browser,p];}

const WCAG = `
const R=(a,b)=>a>b?(a+.05)/(b+.05):(b+.05)/(a+.05);`;
async function contrastFails(browser, p, tab, left = 210) { // left: where the side menu ends
  // Record text geometry only after fonts and pending layout have settled.
  await p.evaluate(async () => { await document.fonts.ready; await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))); });
  const items = await p.evaluate(([screen, left]) => {
    const v = document.querySelector("main.view"), out = [], vh = window.innerHeight - 70, w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const s = n.textContent.trim(); if (s.length < 3) continue; const e = n.parentElement;
      // Most visible Laws text is on controls. Include those labels in both builds.
      if (e.closest("svg,input,select,textarea,[aria-hidden=true]") || (screen !== "Laws" && e.closest("button"))) continue;
      if (e.closest("details:not([open])") && !e.closest("summary")) continue;
      const r = document.createRange(); r.selectNodeContents(n); const bb = r.getBoundingClientRect();
      if (bb.width < 8 || bb.height < 6 || bb.bottom > vh || bb.top < 60 || bb.left < left) continue;
      const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue;
      // Only an entirely clipped, one-pixel screen-reader label is invisible.
      const rect = e.getBoundingClientRect();
      if (cs.clipPath === "inset(50%)" && cs.overflow === "hidden" && rect.width <= 1 && rect.height <= 1) continue;
      out.push({ s: s.slice(0, 40), x: bb.left, y: bb.top, w: bb.width, h: bb.height, c: cs.color.match(/[\d.]+/g).map(Number), fs: parseFloat(cs.fontSize), fw: +cs.fontWeight });
    }
    return out.slice(0, 400);
  }, [tab, left]);
  // Set on each element itself: a page rule can outrank any style sheet, and text left visible would be compared with itself (the Energy cards, 2026-12-30).
  await p.evaluate(() => { for (const e of document.querySelectorAll("main.view *")) for (const [k, v] of [["-webkit-text-fill-color", "transparent"], ["color", "transparent"], ["text-shadow", "none"], ["transition", "none"]]) e.style.setProperty(k, v, "important"); });
  await p.waitForTimeout(200);
  const png = (await p.screenshot()).toString("base64");
  const q = await p.context().newPage(); await q.goto("about:blank");
  const res = await q.evaluate(async ({ png, items }) => {
    const img = new Image(); img.src = "data:image/png;base64," + png; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    return items.map(it => { const d = x.getImageData(Math.max(0, Math.floor(it.x)), Math.max(0, Math.floor(it.y)), Math.max(1, Math.ceil(it.w)), Math.max(1, Math.ceil(it.h))).data; let mx = 0, mn = 1e9; for (let i = 0; i < d.length; i += 4) { const L = .2126 * f(d[i]) + .7152 * f(d[i + 1]) + .0722 * f(d[i + 2]); if (L > mx) mx = L; if (L < mn) mn = L; } return { mx, mn }; });
  }, { png, items });
  await q.close();
  const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  assert.ok(items.length >= 10, tab + ": only " + items.length + " text items measured");
  const bad = [];
  items.forEach((it, i) => {
    const Lt = .2126 * f(it.c[0]) + .7152 * f(it.c[1]) + .0722 * f(it.c[2]), { mx, mn } = res[i], need = (it.fs >= 24 || (it.fs >= 18.66 && it.fw >= 700)) ? 3 : 4.5;
    const worst = Math.min(R(Lt, mx), R(Lt, mn)); if (worst < need) bad.push(worst.toFixed(2) + " " + it.s);
  });
  return bad;
}
function R(a, b) { return a > b ? (a + .05) / (b + .05) : (b + .05) / (a + .05); }
test("Painted screens: text has WCAG AA contrast against the brightest and darkest pixels actually behind it", async () => {
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  try {
    const all = [];
    for (const t of ["Office", "Elections", "Legislature", "Draft", "Laws", "People", "Stories", "State", "News", "Executive", "Courts", "Justice", "Economy", "Energy", "History"]) {
      const p = await open(browser); await p.evaluate(x => { tab = x; render(); }, t); await p.waitForTimeout(1200);
      // an answer's forecast replaces its waiting line; measure the page once it has settled
      await p.waitForFunction(() => ![...document.querySelectorAll("[data-chx]:not([data-done])")].some(e => e.offsetParent), null, { timeout: 30000 });
      const bad = await contrastFails(browser, p, t); if (bad.length) all.push(t + ": " + bad.slice(0, 5).join(" | "));
      await p.context().close();
    }
    assert.deepEqual(all, [], all.join("\n"));
  } finally { await browser.close(); }
});

test("The same rule in the game as it ships, through its own launcher", async () => { // the owner's scorecard, 2026-12-29 (U2)
  const l = await require("./helpers/launcher.js").openLauncher(), b = await chromium.launch(), all = [], T = ["Office", "Elections", "Legislature", "Draft", "Laws", "People", "Stories", "State", "News", "Executive", "Courts", "Justice", "Economy", "Energy", "History"];
  try {
    await Promise.all([0, 1, 2].map(async k => { for (const t of T.filter((x, i) => i % 3 === k)) {
      const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); await p.goto(l.url); await p.waitForFunction(() => typeof newGame === "function" && typeof MN === "object");
      await p.evaluate(t => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 8; i++) { if (G.en) enClose(); G.inbox = []; G.mm = []; tick(1); } if (G.en) enClose(); G.mm = []; QREP = null; tab = t; render(); }, t); await p.waitForTimeout(600);
      // an answer's forecast replaces its waiting line; measure the page once it has settled
      await p.waitForFunction(() => ![...document.querySelectorAll("[data-chx]:not([data-done])")].some(e => e.offsetParent), null, { timeout: 30000 });
      const f = await contrastFails(b, p, t); if (f.length) all.push(t + ": " + f.slice(0, 4).join(" | ")); await p.context().close(); } }));
  } finally { await b.close(); await l.close?.(); }
  assert.deepEqual(all, []);
});

test("Poll Watch and an empty newspaper search can be read on their paper", async () => { // light words on cream, found in play 2027-01-02
  const l = await require("./helpers/launcher.js").openLauncher(), b = await chromium.launch(), all = [];
  const P = [["Overview", ["Poll Watch"]], ["Poll archive", ["Poll Watch", "Poll archive"]], ["Detailed analysis", ["Poll Watch", "Detailed analysis"]], ["Empty search", []]];
  try {
    for (const [w, h] of [[1706, 919], [778, 1400]]) for (const [name, clicks] of P) {
      const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); await p.goto(l.url); await p.waitForFunction(() => typeof newGame === "function" && typeof MN === "object");
      await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 8; i++) { if (G.en) enClose(); G.inbox = []; G.mm = []; tick(1); } if (G.en) enClose(); G.mm = []; QREP = null; tab = "News"; render(); });
      for (const c of clicks) { await p.locator(".mp button", { hasText: c }).first().click(); await p.waitForTimeout(400); }
      if (!clicks.length) { await p.locator(".mp input[type=search], .mp .c105-search input").first().fill("zzqx"); await p.keyboard.press("Enter"); await p.waitForTimeout(500); assert.ok(await p.getByText("No story mentions").count(), "the search is empty"); }
      await p.mouse.move(2, 2); // no help bubble over the words
      await p.evaluate(() => document.querySelector(".mp-mast").scrollIntoView());
      await p.waitForTimeout(300);
      const f = await contrastFails(b, p, name, w < 1000 ? 64 : 210); if (f.length) all.push(w + " " + name + ": " + f.slice(0, 6).join(" | ")); await p.context().close();
    }
  } finally { await b.close(); await l.close?.(); }
  assert.deepEqual(all, []);
});
