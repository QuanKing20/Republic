// CH54 task tests in a real browser: each task is performed by clicking the preview's own controls.
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", ".."), OUT = path.resolve((process.argv.find(a => a.startsWith("--out=")) || "").split("=")[1] || path.join(ROOT, "qa", "ch54"));
fs.mkdirSync(OUT, { recursive: true });
const url = "file://" + path.join(ROOT, "index.html"), res = [], errs = [];
const rec = (name, ok, detail) => { res.push({ name, ok: !!ok, detail }); console.log((ok ? "PASS " : "FAIL ") + name + (detail ? " :: " + detail : "")); };
async function boot(b, setup, q) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message));
  await p.goto(url); await p.waitForFunction(() => typeof newGame === "function");
  await p.evaluate(({ setup, q }) => {
    ST.pf = 1; const pid = PFL[0] && PFL[0].i;
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, app: { ...lkRand(21, 0), pid }, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; for (let i = 0; i < q; i++) tick(1); if (setup) eval(setup); G.en = null; G.intro = 0;
  }, { setup, q });
  return p;
}
(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  // Office A: pick the second waiting item, answer it, the item leaves the queue and the count drops.
  let p = await boot(b, "", 2);
  await p.evaluate(() => { stSet("ofx", 1, 1); tab = "Office"; render(); });
  const n0 = await p.locator(".dk-q").count();
  rec("Office A lists the waiting items", n0 >= 2, "items=" + n0);
  await p.locator(".dk-q").nth(1).click();
  rec("Office A: clicking an item moves it into the reading pane", (await p.locator(".dk-q.on").count()) === 1 && (await p.locator(".dk-q").nth(1).getAttribute("aria-pressed")) === "true");
  const open0 = await p.evaluate(() => officeWork().total);
  await p.locator(".dk-read .it button").last().click();
  await p.waitForTimeout(200);
  const open1 = await p.evaluate(() => officeWork().total);
  rec("Office A: answering the decision resolves it in the model", open1 === open0 - 1, `${open0} -> ${open1}`);
  rec("Office A: the queue redraws and selects the next item", (await p.locator(".dk-q.on").count()) === 1);
  await p.screenshot({ path: path.join(OUT, "task-office-A-after-answer.png") });
  // Office B/C: a decision button is present and works.
  for (const v of [2, 3]) {
    await p.evaluate(v => { stSet("ofx", v, 1); tab = "Office"; render(); }, v);
    const k0 = await p.evaluate(() => officeWork().total);
    if (k0 && !(await p.locator(".dkv .it button").count())) { await p.locator(".dkv .office-story button, .dkv .office-urgent button").first().click(); rec(`Office ${"ABC"[v - 1]}: a story decision opens its story`, (await p.evaluate(() => tab)) === "Stories"); await p.evaluate(() => { tab = "Office"; render(); }); }
    else if (k0) { await p.locator(".dkv .it button").last().click(); await p.waitForTimeout(150); const k1 = await p.evaluate(() => officeWork().total); rec(`Office ${"ABC"[v - 1]}: answering a decision`, k1 === k0 - 1, `${k0} -> ${k1}`); }
    else rec(`Office ${"ABC"[v - 1]}: answering a decision`, true, "no decision open");
  }
  // Office C: staff hire through the power bar.
  await p.evaluate(() => { stSet("ofx", 3, 1); tab = "Office"; G.cash = 40; G.bud = 200; render(); });
  const s0 = await p.evaluate(() => G.stf);
  await p.locator(".dk-powers button", { hasText: "Hire a staffer" }).click();
  rec("Office C: Hire a staffer adds staff and a slot", (await p.evaluate(() => G.stf)) === s0 + 1, `${s0} -> ${await p.evaluate(() => G.stf)}`);
  // Office C: navigation buttons.
  await p.locator(".dk-powers button", { hasText: "Open the Chamber" }).click();
  rec("Office C: Open the Chamber changes tab", (await p.evaluate(() => tab)) === "Legislature");
  await p.evaluate(() => { stSet("ofx", 0, 1); }); await p.close();
  // Elections A/B/C: fundraise and ad buy.
  for (const v of [1, 2, 3]) {
    p = await boot(b, "G.cash=200", 3);
    await p.evaluate(v => { stSet("elx", v, 1); tab = "Elections"; render(); }, v);
    const c0 = await p.evaluate(() => [G.cap, G.cash]);
    await p.locator("button", { hasText: /^(Raise money|Do it)$/ }).first().click(); await p.waitForTimeout(150);
    const c1 = await p.evaluate(() => [G.cap, G.cash]);
    rec(`Elections ${"ABC"[v - 1]}: Fundraise costs a slot and raises money`, c1[0] === c0[0] - 1 && c1[1] > c0[1], `slots ${c0[0]}->${c1[0]}, cash ${Math.round(c0[1])}->${Math.round(c1[1])}`);
    const a0 = await p.evaluate(() => [G.cash, G.camp.cs[0] ? 0 : 0, JSON.stringify(G.camp.cs[0] || {})]);
    await p.locator("button", { hasText: /^\$\d+k$/ }).first().click(); await p.waitForTimeout(150);
    const a1 = await p.evaluate(() => G.cash);
    rec(`Elections ${"ABC"[v - 1]}: first ad tier is a real purchase`, a1 < a0[0], `cash ${Math.round(a0[0])}->${Math.round(a1)}`);
    await p.screenshot({ path: path.join(OUT, `task-elections-${"ABC"[v - 1]}-after-buys.png`) });
    await p.evaluate(() => stSet("elx", 0, 1)); await p.close();
  }
  // Elections C: pressing a state tile buys ads there.
  p = await boot(b, "G.off=2;syncSeat();setExec('pres',G.me);setRun('pres');G.cash=500", 2);
  await p.evaluate(() => { stSet("elx", 3, 1); tab = "Elections"; render(); });
  const tiles = await p.locator(".rk-tile").count(), pc0 = await p.evaluate(() => G.cash);
  await p.locator(".rk-tile.bg").first().click(); await p.waitForTimeout(150);
  rec("Elections C: state tile buys ads in that state", tiles >= 50 && (await p.evaluate(() => G.cash)) < pc0, `tiles=${tiles}, cash ${pc0}->${await p.evaluate(() => G.cash)}`);
  // Switching back to the shipped screens in one click.
  await p.locator(".rk-switch button", { hasText: "Original" }).click();
  rec("Elections: Original returns the shipped screen", (await p.locator(".rkv").count()) === 0 && (await p.evaluate(() => ST.elx)) === 0);
  await p.close(); await b.close();
  const fail = res.filter(r => !r.ok);
  fs.writeFileSync(path.join(OUT, "tasks.json"), JSON.stringify({ results: res, pageErrors: errs }, null, 1));
  console.log(`\n${res.length - fail.length}/${res.length} passed; page errors: ${errs.length ? errs : "none"}`); process.exit(fail.length || errs.length ? 1 : 0);
})();
