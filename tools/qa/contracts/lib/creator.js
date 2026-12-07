"use strict";
// Page object for the PORTRAIT-FIRST character creator (PR #52): step 1 is a paged gallery of every painted identity, step 2 the name and age, then beliefs, background,
// constituency and summary. It drives the real buttons and reads what the player SEES (thumbnails, labels, preview, buttons) next to the read-only catalog (PLIB).
// When the painted library is off (catalog missing, or the setting off) the game falls back to the older name-first flow; `procedural` tells which one is on screen.
const STEPS = ["Portrait", "Identity", "Beliefs", "Background", "Constituency", "Summary"];
class Creator {
  constructor(page) { this.page = page; }
  async open() { const p = this.page; await p.getByRole("button", { name: /New career/ }).first().click(); const fresh = p.getByRole("button", { name: /Create a new character/ }); if (await fresh.count()) await fresh.first().click(); await p.waitForFunction(() => typeof MN !== "undefined" && MN.v === "new" || document.querySelector("#stp")); return this; }
  /** everything visible to the player plus the catalog facts about it */
  async state() {
    return this.page.evaluate(() => {
      const cat = new Map((typeof PLIB !== "undefined" ? PLIB : []).map(e => [e.i, e]));
      const face = el => { if (!el) return null; const src = el.getAttribute("src") || "", m = /portraits\/([^/]+?)([a-e])\.webp/.exec(src); if (m) return { id: m[1], band: m[2], g: cat.has(m[1]) ? cat.get(m[1]).g : null, loaded: el.complete && el.naturalWidth > 0, painted: true }; return null; };
      const fb = el => !!(el && (el.matches(".pf-fallback") || el.querySelector && el.querySelector(".pf-fallback") || el.matches("svg")));
      const thumbs = [...document.querySelectorAll("#pfg .pfo")].map(b => { const im = b.querySelector("img"), f = face(im), r = b.getBoundingClientRect(); return { id: b.dataset.v, label: b.getAttribute("aria-label"), text: (b.querySelector(".pfnum") || { innerText: "" }).innerText.trim(), on: b.classList.contains("on"), pressed: b.getAttribute("aria-pressed"), face: f, fallback: !f && !!b.querySelector("svg"), w: Math.round(r.width), h: Math.round(r.height) }; });
      const pv = document.querySelector(".pvp"), pim = pv && pv.querySelector("img.pf, img"), prev = face(pim);
      const idp = document.getElementById("pf-identity-preview"), idim = idp && idp.querySelector("img");
      const next = document.getElementById("wnext"), pages = document.querySelector(".pfpages"), pn = document.querySelector('[data-k="pf-next"]'), pp = document.querySelector('[data-k="pf-prev"]');
      const nm = document.getElementById("ng-nm"), age = document.getElementById("ng-age");
      return { step: MN.step, painted: pfOn(), procedural: !pfOn(), gallery: !!document.getElementById("pfg") && thumbs.length > 0, thumbs, pagesLabel: pages ? (pages.querySelector("span") || {}).innerText : null, prevDisabled: pp ? pp.disabled : null, nextDisabled: pn ? pn.disabled : null,
        page: NG.pgp || 0, selected: NG.pl ? NG.app.pid : null, pid: NG.app.pid || null, g: NG.app.g, name: NG.nm, nameInput: nm ? nm.value : null, age: NG.age, ageInput: age ? +age.value : null, ageLabel: (document.getElementById("ng-agev") || { innerText: null }).innerText,
        continueDisabled: next ? next.disabled : null, continueText: next ? next.innerText.trim() : null,
        preview: pv ? { empty: !!pv.querySelector(".pfempty"), face: prev, fallback: !prev && !!pv.querySelector("svg") } : null, identityPreview: idp ? { face: face(idim), empty: !!idp.querySelector(".pfempty") } : null,
        previewName: (document.querySelector(".pvn") || { innerText: "" }).innerText, years: [...document.querySelectorAll("#pv img.pf")].slice(1).map(i => face(i)), yearLabels: [...document.querySelectorAll("#pv div[style*=\"text-align:center\"] small")].map(x => x.innerText.trim()).filter(x => /^\d+$/.test(x)),
        railActive: (document.querySelector(".stp-i.on") || { innerText: "" }).innerText.replace(/\s+/g, " ").trim(), msg: typeof msg === "string" ? msg : "", catalog: cat.size, overflowX: document.documentElement.scrollWidth - innerWidth };
    });
  }
  async catalog() { return this.page.evaluate(() => JSON.parse(JSON.stringify(typeof PLIB !== "undefined" ? PLIB : []))); }
  thumb(id) { return this.page.locator(`#pfg .pfo[data-v="${id}"]`); }
  async nextPage() { await this.page.locator('[data-k="pf-next"]').click(); }
  async prevPage() { await this.page.locator('[data-k="pf-prev"]').click(); }
  async toPage(n) { for (let i = 0; i < 40; i++) { const s = await this.state(); if (s.page === n) return; await (s.page < n ? this.nextPage() : this.prevPage()); } throw new Error("could not reach gallery page " + n); }
  async pickOnPage(k) { const t = this.page.locator("#pfg .pfo").nth(k); const id = await t.getAttribute("data-v"); await t.click(); return id; }
  async pickId(id) { const cat = await this.catalog(), i = cat.findIndex(e => e.i === id); await this.toPage(Math.floor(i / 12)); await this.thumb(id).click(); return id; }
  async continue() { await this.page.locator("#wnext").click(); }
  async back() { await this.page.getByRole("button", { name: /← Back/ }).click(); }
  async rail(n) { await this.page.locator(".stp-i").nth(n).click(); }
  async name(t) { await this.page.fill("#ng-nm", t); }
  async suggest() { await this.page.getByRole("button", { name: /Suggest a name|Suggest/ }).first().click(); }
  async age(v) { await this.page.locator("#ng-age").fill(String(v)); }
  /** walk the whole creator to the end with real clicks and press "Begin your career". Works for either creator: a gallery step is satisfied by picking a portrait (`o.id` or the `o.index`-th on the page),
   *  a name box by typing a name, an age slider by `o.age`; every other step just needs Continue. */
  async begin(o = {}) {
    const page = this.page;
    for (let i = 0; i < 14; i++) {
      if (await page.getByRole("button", { name: "Begin your career" }).count()) break;
      const s = await this.state();
      if (s.gallery && !s.selected) { if (o.id) await this.pickId(o.id); else await this.pickOnPage(o.index || 0); }
      if (s.nameInput !== null && !String(s.nameInput).trim()) await this.name(o.name || "Contract Tester");
      if (o.age && s.ageInput !== null && s.age !== o.age) await this.age(o.age);
      if (o.start) { const b = page.locator(`[data-g="start"][data-v="${o.start}"]`); if (await b.count() && await b.first().isVisible()) await b.first().click(); }
      await this.continue();
    }
    await page.getByRole("button", { name: "Begin your career" }).click(); await page.waitForFunction(() => typeof G !== "undefined" && G && G.me && !MN.on, null, { timeout: 15000 }).catch(() => {});
  }
}
module.exports = { Creator, STEPS };
