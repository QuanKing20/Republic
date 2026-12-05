"use strict";
// Page object for the character creator. It drives the real buttons and reads what the player SEES (the preview image, the face grid, the message) next to the
// read-only catalog (PLIB) so a contract can say what was expected without trusting the game's own matching code.
class Creator {
  constructor(page) { this.page = page; }
  async open(name = "Contract Tester") { const p = this.page; await p.getByRole("button", { name: /New career/ }).first().click(); await p.fill("#ng-nm", name); return this; }
  async presentation(label) { await this.page.getByRole("button", { name: label, exact: true }).click(); }
  async next() { await this.page.getByRole("button", { name: /Continue/ }).click(); }
  async back() { await this.page.getByRole("button", { name: "← Back", exact: true }).click(); }
  async toLook() { if ((await this.state()).step === 0) await this.next(); }
  async skin(i) { await this.page.locator(`.sw button[data-g="sk"][data-v="${i}"]`).click(); }
  async hair(i) { await this.page.locator(`.sw button[data-g="hairC"][data-v="${i}"]`).click(); }
  async chip(group, i) { await this.page.locator(`.chips2 button[data-g="${group}"][data-v="${i}"]`).click(); }
  async pick(id) { await this.page.locator(`#pfg button[data-v="${id}"]`).click(); }
  async randomize() { await this.page.getByRole("button", { name: /Randomize/ }).click(); }
  async reset() { await this.page.getByRole("button", { name: "Reset", exact: true }).click(); }
  async age(v) { await this.page.locator("#ng-age").fill(String(v)); }
  /** everything visible to the player plus the catalog facts about it */
  async state() {
    return this.page.evaluate(() => {
      const cat = new Map((typeof PLIB !== "undefined" ? PLIB : []).map(e => [e.i, e]));
      const face = src => { const m = /portraits\/([^/]+?)([a-e])\.webp/.exec(src || ""); if (!m) return null; const e = cat.get(m[1]); return { id: m[1], band: m[2], g: e ? e.g : null, sk: e ? e.sk : null, known: !!e }; };
      const pv = document.querySelector(".pvp"), im = pv && pv.querySelector("img"), grid = [...document.querySelectorAll("#pfg button")].map(b => { const f = face(b.querySelector("img") && b.querySelector("img").src); return { id: b.dataset.v, on: b.classList.contains("on"), pressed: b.getAttribute("aria-pressed"), g: f && f.g, sk: f && f.sk, img: !!(f) }; });
      const yrs = [...document.querySelectorAll("#pv img.pf")].map(i => face(i.src));
      return { step: MN.step, a: JSON.parse(JSON.stringify(NG.app)), age: NG.age, painted: pfOn(), previewFace: im ? face(im.src) : null, previewDrawn: !!(pv && pv.querySelector("svg")), previewFallback: !!(pv && pv.querySelector(".pf-fallback")), grid,
        message: (document.querySelector("#pfg") || { innerText: "" }).innerText.trim(), years: yrs, catalog: cat.size };
    });
  }
  /** one catalog fact table, read-only: [{i,g,sk,hc,fh,gl,b,n}] */
  async catalog() { return this.page.evaluate(() => JSON.parse(JSON.stringify(typeof PLIB !== "undefined" ? PLIB : []))); }
  /** finish the wizard with real clicks and begin the career */
  async begin() { for (let i = 0; i < 5; i++) { const s = (await this.state()).step; if (s >= 5) break; await this.next(); } await this.page.getByRole("button", { name: "Begin your career" }).click(); await this.page.waitForFunction(() => typeof G !== "undefined" && G && G.me && !MN.on, null, { timeout: 15000 }).catch(() => {}); }
}
const PRESENTATIONS = [["Feminine", 0], ["Neutral", 1], ["Masculine", 2]];
module.exports = { Creator, PRESENTATIONS };
