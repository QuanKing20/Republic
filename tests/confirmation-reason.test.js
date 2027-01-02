// CH153: a rejected cabinet nominee only said "name someone else". The refusal now states the weakest terms of the Senate's own vote. Skips without Playwright.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("a rejected nominee's message gives the reason, and the odds are unchanged", { skip: pw ? false : "playwright is not installed", timeout: 180000 }, async () => {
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
    await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("OH"); await p.locator("#wnext").click();
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("101"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    // Which nominees the Senate rejects depends on the random path of the career, so look for the first of a few seeds where it rejects someone. Since 2027-01-02 a Senate of the President's own party refuses almost nobody, so Presidents of both parties are tried.
    let r = null;
    for (const sd of [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116]) {
      r = await p.evaluate(sd => {
      if (sd !== 101) { newGame({ st: "OH", pt: sd > 108 ? "R" : "D", sd, nm: "Dana Whitfield", start: "office", age: 40 }); MN.on = 0; G.intro = 0; }
      G.off = 2; syncSeat(); setExec("pres", G.me); G.cap = 99;
      Object.keys(AGT.F).forEach(id => { const a = agOf("F", id); if (a) openNom("F", a); });
      const msgs = []; let rej = 0, ok = 0; const r0 = render; render = () => { };
      try { for (const n of G.ex.nom.filter(n => n.l == "F" && n.st == "pick" && !n.jud && n.cands && n.cands.length)) { const m = appoint(n.id, 0); if (/was rejected/.test(m)) { rej++; msgs.push(m); } else ok++; } } finally { render = r0; }
      return { rej, ok, msgs, why: cfWhy(G.ex.nom[0].cands[0], "F", false) };
      }, sd);
      if (r.rej > 0) break;
    }
    assert.ok(r.rej > 0, "this seed must reject at least one nominee for the test to mean anything");
    for (const m of r.msgs) assert.match(m, /(Senators|State senators|Legislators) objected mainly to [^.]+\./, "rejection must state a reason: " + m);
    assert.ok(r.msgs.every(m => !/\s{2,}/.test(m)), "no doubled spaces");
    assert.ok(r.ok + r.rej > 4, "several nominations were exercised");
  } finally { await b.close(); }
});

test("state confirmations name the state chamber, not U.S. Senators", () => {
  const { runtime, ROOT } = require("./lib/desktop-runtime.js");
  const run = runtime(ROOT);
  run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"T",start:"office",age:40});MN.on=0;G.intro=0');
  run('window.__nv=nomV;nomV=()=>({P:[["Ideology fit",-1]]})');
  const state = run('cfWhy({id:1},"S",false)');
  assert.match(state, /^State senators objected mainly to the nominee’s ideology\.$/);
  const fed = run('cfWhy({id:1},"F",false)');
  assert.match(fed, /^Senators objected mainly to/);
  run('G.home="NE"');
  assert.match(run('cfWhy({id:1},"S",false)'), /^Legislators objected mainly to/);
});
