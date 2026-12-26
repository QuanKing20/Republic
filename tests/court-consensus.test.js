// CH153: a governor facing a hostile Senate could never fill a Supreme Court seat. A rejected court nominee
// did not count as a failure for the player, so the consensus name offered to computer-run governments
// never appeared. Use a state with legislative confirmation (MA); OH selects its bench by election.
// Explicitly establish the hostile chamber so unrelated seed/roster changes cannot weaken this regression.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("after two rejections a hostile Senate gets a consensus nominee it can confirm", { skip: pw ? false : "playwright is not installed", timeout: 180000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(10000);
    await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href);
    await p.locator('button[onclick="mnNew()"]').click();
    const fresh = p.locator('button[onclick="startFresh()"]');
    await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
    if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
    if (await p.locator("#pfg").isVisible()) { await p.locator('#pfg button[data-g="pid"]').first().click(); await p.locator("#wnext").click(); }
    await p.locator("#ng-nm").fill("Dana Whitfield"); await p.locator("#wnext").click();
    await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("MA"); await p.locator("#wnext").click();
    await p.locator("#ng-sd").fill("82"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" });
    const r = await p.evaluate(() => {
      G.off = 1; syncSeat(); setExec("gov", G.me);
      const r0 = render; render = () => { };
      const out = { early: 0, late: 0, cons: 0, labelled: 0, f0: null, f1: null };
      try {
        const chamber = confirmationCh("S"), M = members(chamber);
        out.confirmation = ctConfirms(); out.home = G.home; out.party = G.me.p;
        if (!out.confirmation || out.home !== "MA" || out.party !== "R") throw Error("invalid real confirmation fixture");
        G.me.ideo = .65;
        for (const m of M) if (!m.P) { m.p = "D"; m.ideo = -.55; }
        organize(chamber);
        out.hostile = M.filter(m => m.p === "D").length > M.length / 2;
        const slate = f => { G.inbox.length = 0; G.ex.nom = G.ex.nom.filter(x => !(x.jud && x.st == "pick")); ctNom("S", { i: 0, q: G.n.q, f }); const n = G.ex.nom[G.ex.nom.length - 1]; const it = G.inbox.find(x => x.sub == "nom" && x.st == "open"); return { n, it }; };
        for (let k = 0; k < 6; k++) { const { n } = slate(0); out.early += n.proj.filter(o => o.ok).length; }
        for (let k = 0; k < 6; k++) { const { n, it } = slate(2); const c = n.cands[2]; if (c.cons) out.cons++; if (n.proj[2].ok) out.late++; if (/consensus pick/.test(it.opts[2].l)) out.labelled++; }
        // a rejected court nominee now counts against the vacancy
        const v = { lv: "S", i: 0, q: G.n.q }; G.ct.vac.push(v);
        const n = { id: 9001, l: "S", jud: 1, seat: 0 }; nFail(n, { nm: "X" }, { n: 20, y: 10, opp: [] }); out.f0 = v.f;
        nFail(n, { nm: "X" }, { n: 20, y: 10, opp: [] }); out.f1 = v.f;
      } finally { render = r0; }
      return out;
    });
    assert.ok(r.hostile, "the chamber that confirms is controlled by the other party");
    assert.equal(r.f0, 1); assert.equal(r.f1, 2);
    assert.equal(r.cons, 6, "every slate after two rejections includes the consensus nominee");
    assert.equal(r.labelled, 6, "the option says it is a consensus pick");
    assert.ok(r.late >= 5, "the consensus nominee passes the chamber: " + r.late + " of 6");
    assert.ok(r.early <= 2, "same-party slates fail in this chamber at first: " + r.early + " passes");
  } finally { await b.close(); }
});
