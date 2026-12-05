"use strict";
// Helpers shared by the menu and setup contracts: evidence screenshots and the real controls of the setup steps (party, identity, stances, background, platform, start, state, seat).
const fs = require("fs"), path = require("path");
/** a screenshot that goes into the ledger as evidence (the owner reads these before the numbers) */
async function shot(info, page, name) { const p = info.outputPath(name.replace(/[^\w.-]+/g, "-") + ".png"); fs.mkdirSync(path.dirname(p), { recursive: true }); await page.screenshot({ path: p }); await info.attach(name, { path: p, contentType: "image/png" }); return p; }
const g = (page, k, v) => page.locator(`[data-g="${k}"][data-v="${v}"]`);
const S = {
  party: (page, p) => g(page, "pa", p).click(), identity: (page, id) => g(page, "idn", id).click(), stance: (page, i, v) => g(page, "pol" + i, v).click(), style: (page, v) => g(page, "sty", v).click(),
  background: (page, id) => g(page, "bg", id).click(), priority: (page, k) => g(page, "pri", k).click(), start: (page, k) => g(page, "start", k).click(), seat: (page, k) => g(page, "se", k).click(), state: (page, st) => page.selectOption("#ng-st", st),
  seed: async (page, t) => { await page.fill("#ng-sd", t); },
  /** what the setup holds (NG) next to what the player can read on the page */
  async read(page) { return page.evaluate(() => ({ step: MN.step, ng: { nm: NG.nm, pa: NG.pa, cp: NG.cp, idn: NG.idn, pos: NG.pos.slice(), sty: NG.sty, bg: NG.bg, pri: NG.pri.slice(), st: NG.st, se: NG.se, start: NG.start, sd: NG.sd, age: NG.age, pid: NG.app.pid || null, pl: NG.pl },
    text: (document.getElementById("stp") || { innerText: "" }).innerText, preview: (document.getElementById("pv") || { innerText: "" }).innerText, msg: typeof msg === "string" ? msg : "",
    on: [...document.querySelectorAll("#stp [aria-pressed=true], #stp .on")].map(e => (e.dataset.g || "") + "=" + (e.dataset.v || "")).filter(x => x !== "=") })); },
  async toStep(c, n) { for (let i = 0; i < 8; i++) { const s = await c.state(); if (s.step >= n) return; if (s.step === 0 && !s.selected) await c.pickOnPage(0); if (s.step === 1 && !s.name.trim()) await c.name("Setup Tester"); await c.continue(); } },
};
module.exports = { shot, S, g };
