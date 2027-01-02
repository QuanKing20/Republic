// Graphical playtest: drives the real game in Chromium like a player and saves screenshots to ./qa/screenshots.
// Usage: node tools/playtest.js   (needs Playwright + Chromium; the game itself needs neither.)
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), assert = require("node:assert/strict"), { pathToFileURL } = require("node:url");
const out = path.resolve(process.env.FEDERALIS_PLAYTEST_OUT || path.join(__dirname, "..", "qa", "screenshots")); fs.mkdirSync(out, { recursive: true });
const url = pathToFileURL(path.join(__dirname, "..", "index.html")).href, log = [], errs = [];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(8000);
  try {
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async (name, full) => { n++; const f = String(n).padStart(2, "0") + "-" + name + ".png"; await p.screenshot({ path: path.join(out, f), fullPage: !!full }); log.push("screenshot " + f); };
  const tab = async t => { await p.locator(".rail nav").getByRole("button", {name:t, exact:true}).click(); await p.waitForTimeout(250); };
  const adv = async k => { for (let i = 0; i < k; i++) { await p.click("#bar button.big"); await p.waitForTimeout(150); if (await p.locator(".night").count()) { await p.waitForTimeout(1900); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); if (await p.locator("text=Continue").count()) await p.click("text=Continue"); await p.waitForTimeout(200); } } };
  await p.goto(url); await p.waitForTimeout(400); await shot("setup-opening");
  await p.locator('button[onclick="mnNew()"]').click();
  // A remembered character offers fresh/reuse; painted builds begin with portrait selection.
  const fresh = p.locator('button[onclick="startFresh()"]'), portrait = p.locator('#pfg button[data-g="pid"]'), name = p.locator("#ng-nm");
  await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({state:"visible"});
  if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({state:"visible"}); }
  const painted = await p.locator("#pfg").isVisible();
  if (painted) { await portrait.first().click(); await p.locator("#wnext").click(); }
  await name.fill("Dana Whitfield"); assert.equal(await name.inputValue(), "Dana Whitfield");
  await p.locator("#wnext").click(); // identity -> beliefs, or identity -> appearance in legacy mode
  if (!painted) await p.locator("#wnext").click();
  await p.locator('[data-g="pa"][data-v="R"]').waitFor({state:"visible"});
  await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
  await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("AL"); await shot("setup-alabama-republican"); await p.locator("#wnext").click(); await p.locator("#ng-sd").fill("21"); await p.locator("#wnext").click();
  await p.locator("#main-content").waitFor({state:"visible"});
  const initial = await p.evaluate(() => ({name:G.me.nm, state:G.home, office:G.off, party:G.me.p}));
  assert.equal(initial.name,"Dana Whitfield"); assert.equal(initial.state,"AL"); assert.ok(initial.office>=0,"Expected elected-office start"); assert.equal(initial.party,"R"); log.push("started career in Alabama");
  const got = p.getByRole("button",{name:"Got it",exact:true}); if (await got.isVisible()) await got.click();
  const infra = p.getByRole("button",{name:/Infrastructure/}).first(); if (await infra.isVisible() && await infra.isEnabled()) await infra.click(); await p.waitForTimeout(200); await shot("office-first-day", true);
  await p.waitForTimeout(200); await shot("office", true);
  await tab("Drafting"); await p.fill("#ttl", "Rural Road Repair Act"); await p.fill("#tx", "Spend $150 million on roads. Raise sales tax by 0.2 points."); await p.click("text=Analyze bill"); await p.waitForTimeout(400); await shot("drafting-desk", true);
  await p.getByRole("button",{name:"Review for introduction",exact:true}).click(); await p.getByRole("button",{name:"File this bill",exact:true}).click();
  assert.ok(await p.evaluate(()=>[...G.bills,...G.done,...G.arch].some(b=>b.t==="Rural Road Repair Act")),"Filed bill not present"); await p.waitForTimeout(400); await shot("chamber-after-intro", true);
  await adv(1); await tab("Office"); await shot("office-quarter-2", true);
  await tab("Chamber"); await p.click("button:has-text('Run the campaign')").catch(() => log.push("no campaign button yet")); await p.waitForTimeout(300); await shot("chamber-campaign", true);
  const talk = p.locator("button:has-text('Talk')").first(); if (await talk.count()) { await talk.click(); await p.waitForTimeout(400); await shot("negotiation-conversation", true); log.push("opened a negotiation"); } else log.push("no one to talk to yet");
  const end = p.getByRole("button",{name:"End meeting",exact:true}); if (await end.isVisible()) await end.click();
  await p.locator(".seat").nth(12).click(); await p.waitForTimeout(400); await shot("politician-dossier"); await p.keyboard.press("Escape");
  await tab("People"); await shot("people", true);
  await tab("Nation"); await shot("nation-map", true);
  await adv(3); await tab("Press"); await shot("press-ledger", true); await p.click("text=The Free Dispatch"); await p.waitForTimeout(200); await shot("press-dispatch", true);
  await tab("Laws"); await shot("laws"); await tab("Elections"); await shot("elections", true);
  await p.getByRole("button",{name:"Guide to this screen",exact:true}).click(); await p.waitForTimeout(300); await shot("help-drawer"); await p.keyboard.press("Escape");
  await adv(6); await tab("Office"); await shot("office-year-2", true);
  await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(200); await shot("narrow-window-office");
  fs.writeFileSync(path.join(out, "playtest-log.txt"), log.join("\n") + "\nPAGE ERRORS: " + (errs.length ? errs.join("; ") : "none") + "\n");
  console.log(log.join("\n")); console.log("page errors:", errs.length ? errs : "none"); assert.deepEqual(errs, [], "Browser errors");
  } catch (e) { log.push("FAIL: " + String(e.stack || e)); await p.screenshot({path:path.join(out,"playtest-failure.png")}).catch(()=>{}); fs.writeFileSync(path.join(out,"playtest-log.txt"),log.join("\n")+"\nPAGE ERRORS: "+errs.join("; ")+"\n"); throw e; } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
