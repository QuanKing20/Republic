"use strict";
// Campaign stability closure (D1-D5 and adjacent lifecycle): browser acceptance on the frozen #264 baseline
// 145e968aa46f916a3ae4a51c2b2bff29cf031a03, adapted from the independent reproducer in PR #265
// (tools/qa/campaign-browser/campaign-browser.js, commit d2f72fbeafe0224282bc7be210e014a138893d76).
//
//   node tools/qa/campaign-stability/campaign-stability.js --out=QA/screenshots/campaign-stability-1215/before --label=before
//   node tools/qa/campaign-stability/campaign-stability.js --out=QA/screenshots/campaign-stability-1215/after --label=after
//
// Each scenario runs in a new disposable browser context (fresh localStorage / IndexedDB, discarded when the
// context closes). Setup uses the game's own newGame() and, where a starting state is controlled, the same
// CONTROLLED fixtures the Node regression tests use. Every action under test is a real click on the rendered UI:
// the rail, the Office inbox card buttons, the dock's Advance a quarter button and the Save & Load panel.
// No production file is modified by the tool.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..", "..", "..");
const OUT_ARG = process.argv.find(a => a.startsWith("--out="));
const LABEL_ARG = process.argv.find(a => a.startsWith("--label="));
const LABEL = LABEL_ARG ? LABEL_ARG.slice(8) : "after";
const OUT = path.resolve(ROOT, OUT_ARG ? OUT_ARG.slice(6) : "QA/screenshots/campaign-stability-1215/after");
const GAME = "file://" + path.join(ROOT, "index.html").split(path.sep).join("/");
const BASIS = "145e968aa46f916a3ae4a51c2b2bff29cf031a03";
const CFG41 = { st: "OH", pt: "D", sd: 41, ix: -45, nm: "Dana Whitfield" };
const CFG1 = { st: "OH", pt: "D", sd: 1, ix: -45, nm: "Dana Whitfield" };

const FIX_NOMINEE_USH = `G.off=-1;G.me.held=1;G.cash=9000;syncSeat();setRun("ush");const s=cs(G.camp,G.me);s.nid=90;s.fav=50;s.ad=50;s.gnd=50;`;
const FIX_NOMINEE_SEAT = `G.off=-1;G.me.held=1;G.cash=400;syncSeat();setRun("seat");const s=cs(G.camp,G.me);s.nid=90;s.fav=50;s.ad=50;s.gnd=50;`;
const FIX_LIVE_PRIMARY_SEAT = `G.off=-1;G.me.held=1;G.cash=400;syncSeat();setRun("seat");`;
const FIX_LIVE_PRIMARY_USH = `G.off=-1;G.me.held=1;G.cash=9000;syncSeat();setRun("ush");`;
const FIX_RUN_NONE = `G.off=-1;G.me.held=1;G.cash=9000;syncSeat();setRun("none");`;

function git(args) {
  try { return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim(); }
  catch (e) { return null; }
}
function fileRev() { return git(["rev-parse", "HEAD"]); }
function productionUnchanged() {
  const out = git(["diff", "--name-only", BASIS, "--", "src", "index.html", "assets"]);
  return out === "" ? true : { changed: out.split(/\r?\n/).filter(Boolean) };
}

const norm = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
function check(sc, label, ok, expected, actual) {
  sc.checks.push({ label, ok: !!ok, expected, actual });
}

async function clearMoments(page, sc) {
  for (let i = 0; i < 16; i++) {
    const mm = page.locator(".mm");
    if (!(await mm.count()) || !(await mm.first().isVisible().catch(() => false))) break;
    const title = await page.locator(".mm h2").first().innerText().catch(() => "");
    if (sc) (sc.moments = sc.moments || []).push(norm(title));
    const btn = page.locator(".mm button").last();
    if (!(await btn.count()) || !(await btn.isVisible().catch(() => false))) break;
    await btn.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(140);
  }
}

async function shot(page, sc, name) {
  await page.waitForTimeout(380);
  const file = name.endsWith(".png") ? name : name + ".png";
  await page.screenshot({ path: path.join(OUT, file), animations: "disabled" });
  sc.screenshots.push(file);
}

async function shotRecent(page, sc, name) {
  const el = page.locator(".office-recent").first();
  if (await el.count()) {
    await el.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(120);
  }
  await shot(page, sc, name);
  await page.evaluate(() => { const m = document.querySelector("main.view"); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
  await page.waitForTimeout(100);
}

async function loadGame(page, cfg, fixture) {
  await page.goto(GAME);
  await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function" && typeof post === "function", null, { timeout: 30000 });
  await page.evaluate(({ cfg, fixture }) => {
    newGame(cfg);
    G.intro = 0;
    if (fixture) (0, eval)(fixture);
    render();
  }, { cfg, fixture: fixture || "" });
  await page.waitForTimeout(180);
  await clearMoments(page, null);
}

async function getState(page) {
  return page.evaluate(() => {
    const C = G.camp;
    return {
      q: G.n.q, y0: Y0(), nexty: NEXTY(), filingOpen: filingOpen(),
      off: G.off, run: G.run, held: !!G.me.held, lost: G.me.lost || 0, nr: G.me.nr || null,
      cash: Math.round(G.cash),
      camp: C ? {
        k: C.k, ch: C.ch || null, ph: C.ph, yr: C.yr, dead: !!C.dead,
        inRace: inRace(C), nom: !!(C.nom && C.nom[G.me.p] === G.me), out: C.out || null, fl: C.fl || 0
      } : null,
      cst: Object.keys(G.cst || {}),
      runItems: (G.inbox || []).filter(i => i.k === "run").map(i => ({ id: i.id, st: i.st, res: i.res || null, yr: i.yr || null, due: i.due || null })),
      ms: (G.ms || []).map(x => ({ k: x.k, q: x.q, t: x.t })),
      dig: (G.dig || []).slice(0, 8).map(x => ({ q: x.q, t: x.t })),
      car: (G.me.car || []).map(x => ({ q: x.q, t: x.t })),
      recent: (() => { const el = document.querySelector(".office-recent"); return el ? el.innerText.replace(/\s+/g, " ").trim() : null; })(),
      toast: (() => { const all = [...document.querySelectorAll(".toast")]; return all.length ? all[all.length - 1].innerText.replace(/\s+/g, " ").trim() : null; })(),
      view: document.querySelector("main.view") ? (document.querySelector("main.view").getAttribute("data-screen") || "") : null
    };
  });
}

async function nav(page, label, sc) {
  await clearMoments(page, sc);
  await page.locator(`.rail nav button[aria-label="${label}"]`).click();
  await page.waitForTimeout(240);
  await clearMoments(page, sc);
}

async function advanceOne(page, sc) {
  await clearMoments(page, sc);
  await page.locator("#bar button.big").click();
  await page.waitForTimeout(200);
  if (await page.locator(".night").isVisible().catch(() => false)) return { night: true };
  await clearMoments(page, sc);
  if (await page.locator(".night").isVisible().catch(() => false)) return { night: true };
  return { night: false };
}

async function advanceQuarters(page, n, sc) {
  for (let i = 0; i < n; i++) {
    const r = await advanceOne(page, sc);
    if (r.night) throw Error("unexpected election night while advancing " + (i + 1) + " of " + n + " quarters");
  }
}

async function createRunPrompt(page, key, fresh) {
  return page.evaluate(({ key, fresh }) => {
    tab = "Office";
    if (fresh) G.inbox = G.inbox.filter(i => !(i.k === "run" && i.st === "open"));
    let it = G.inbox.find(i => i.k === "run" && i.st === "open");
    if (!it) {
      it = post("run", {
        key,
        yr: calNext("seat") || NEXTY(),
        t: "Supporters urge you to run again",
        body: `Local party members and a few of your old constituents say ${sn(G.home)} deserves better, and whether you would carry their banner again. The next election for your seat is ${calNext("seat") || NEXTY()}. The mood is sour.`,
        why: "You can only return to office by winning an election. Declare early, raise money, and keep your name in the news.",
        dl: 3,
        opts: [{ id: "yes", l: "Announce a run for your old seat" }, { id: "no", l: "Stay out of politics for now" }],
        pri: 1
      });
    }
    render();
    return it ? it.id : null;
  }, { key, fresh: !!fresh });
}

async function promptCard(page) {
  const card = page.locator(".it").filter({ hasText: "Supporters urge you to run again" });
  const count = await card.count();
  const first = card.first();
  const visible = count ? await first.isVisible().catch(() => false) : false;
  const text = count ? norm(await first.innerText().catch(() => "")) : null;
  return { count, visible, text };
}

async function clickPrompt(page, optionLabel, sc) {
  await clearMoments(page, sc);
  const card = page.locator(".it").filter({ hasText: "Supporters urge you to run again" }).first();
  await card.waitFor({ state: "visible", timeout: 5000 });
  const btn = card.getByRole("button", { name: optionLabel, exact: true });
  const onclick = (await btn.getAttribute("onclick")) || "";
  const m = /inboxAct\((\d+),/.exec(onclick);
  const id = m ? Number(m[1]) : null;
  await btn.click();
  await page.waitForTimeout(320);
  await clearMoments(page, sc);
  return id;
}

async function saveSlot(page, slot) {
  await clearMoments(page, null);
  await page.locator('button[aria-label="Save and load"]').click();
  await page.waitForSelector("#sl", { timeout: 5000 });
  await page.selectOption("#sl", slot);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForFunction((s) => !!localStorage.getItem("rps" + s), slot, { timeout: 10000 });
  const toast = await page.locator(".toast").last().innerText().catch(() => null);
  await page.waitForTimeout(180);
  const saved = await getState(page);
  const drawerOpen = await page.locator("div.drawer").count();
  if (drawerOpen) await page.locator('div.drawer button[aria-label="Close"]').click();
  await page.waitForTimeout(180);
  return { toast: norm(toast), state: saved, drawerOpen };
}

async function reloadAndLoad(page, slot, sc) {
  await page.reload();
  await page.waitForFunction(() => typeof newGame === "function" && typeof loadText === "function" && !!document.querySelector(".mn"), null, { timeout: 30000 });
  await page.waitForTimeout(180);
  const menu = page.locator(".menu button").filter({ hasText: "Load career" }).first();
  await menu.click();
  await page.waitForSelector(`button[onclick="mnLoad('${slot}')"]`, { timeout: 5000 });
  await page.locator(`button[onclick="mnLoad('${slot}')"]`).first().click();
  await page.waitForFunction(() => typeof G !== "undefined" && G && G.n && !!document.querySelector("main.view"), null, { timeout: 15000 });
  const toast = norm(await page.locator(".toast").last().innerText().catch(() => null));
  await page.waitForTimeout(220);
  await clearMoments(page, sc);
  return { toast, state: await getState(page) };
}

async function readNight(page) {
  return page.evaluate(() => {
    const norm = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    const en = G.en;
    const box = document.querySelector(".night");
    const cons = box ? box.querySelector(".broadcast-result") : null;
    return {
      en: en ? { yr: en.yr, k: en.k, w: en.w, wp: en.wp, cons: en.cons || "", mine: !!en.mine, myShare: en.myShare == null ? null : +en.myShare.toFixed(2), myPoll: en.myPoll == null ? null : +en.myPoll.toFixed(2), seen: !!en.seen, t: en.t } : null,
      winnerVisible: norm((document.querySelector("#broadcast-winner") || {}).textContent || ""),
      resultVisible: norm(cons ? cons.innerText : ""),
      hasSkip: !!document.querySelector("#election-skip"),
      hasContinue: !!(box && [...box.querySelectorAll("button")].some(b => /Continue/.test(b.textContent || "")))
    };
  });
}

async function finishElectionNight(page, sc, shotName) {
  const before = await readNight(page);
  if (before.hasSkip) {
    await page.locator("#election-skip").click();
    await page.waitForTimeout(300);
  }
  const final = await readNight(page);
  await shot(page, sc, shotName);
  const btn = page.locator(".night button").filter({ hasText: "Continue" }).first();
  if (await btn.count()) {
    await btn.click();
    await page.waitForTimeout(300);
  }
  await clearMoments(page, sc);
  return { before, final };
}

async function scenario(browser, id, title, fn) {
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(id)) return null;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", e => errors.push(String((e && e.message) || e).split("\n")[0]));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 200)); });
  const sc = { id, title, fixture: "controlled", screenshots: [], checks: [], defects: [], moments: [] };
  try { await fn(page, sc); }
  catch (e) {
    sc.fatal = String((e && e.stack) || e).split("\n").slice(0, 4).join(" | ");
    sc.checks.push({ label: "scenario completed", ok: false, expected: "no exception", actual: sc.fatal });
  }
  sc.pageErrors = errors;
  await ctx.close();
  return sc;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const report = {
    schema: "republic.campaign-stability/1",
    label: LABEL,
    at: new Date().toISOString(),
    basisRevision: BASIS,
    worktreeRevision: fileRev(),
    productionFilesUnchangedFromBasis: productionUnchanged(),
    url: GAME,
    browser: null,
    scenarios: [],
    defects: [],
    ok: false
  };
  const browser = await chromium.launch({ headless: true, args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  report.browser = "Chromium " + browser.version();
  try {
    // 1. Nomination preservation: U.S. House nominee answers the run prompt both ways.
    report.scenarios.push(await scenario(browser, "nominee-preservation-ush", "U.S. House nominee: decline and accept both keep the nomination", async (page, sc) => {
      sc.fixture = "CONTROLLED: G.off=-1, G.me.held=1, G.cash=9000, syncSeat(), setRun('ush'), campaign stocks raised; then five real Advance a quarter clicks";
      await loadGame(page, CFG41, FIX_NOMINEE_USH);
      await advanceQuarters(page, 5, sc);
      const nominee = await getState(page);
      check(sc, "fixture reached a live general-election nomination for another office", nominee.camp && nominee.camp.k === "ush" && nominee.camp.ph === "gen" && nominee.camp.inRace && nominee.camp.nom, "camp.k=ush, ph=gen, inRace=true, nom=true", nominee.camp);
      await nav(page, "Office", sc);
      const promptId1 = await createRunPrompt(page, "verify-ush-1");
      const card1 = await promptCard(page);
      check(sc, "run prompt is visible on the Office desk before answering", card1.visible && promptId1 != null, { visible: true, id: "non-null" }, { card: card1, promptId1 });
      await shot(page, sc, "01-nominee-ush-prompt");
      const clicked1 = await clickPrompt(page, "Stay out of politics for now", sc);
      const afterDecline = await getState(page);
      const declineItem = afterDecline.runItems.find(i => i.id === clicked1);
      check(sc, "declining keeps the nomination, run state and campaign object unchanged", JSON.stringify(afterDecline.camp) === JSON.stringify(nominee.camp) && afterDecline.run === "ush" && !afterDecline.nr, { camp: nominee.camp, run: "ush", nr: null }, { camp: afterDecline.camp, run: afterDecline.run, nr: afterDecline.nr });
      check(sc, "declining records the nomination message, not 'stayed out'", declineItem && declineItem.st === "done" && /nomination/.test(declineItem.res || "") && /name stays on the November ballot/.test(declineItem.res || "") && !/stayed out/i.test(declineItem.res || ""), "nomination + name stays on November ballot", declineItem);
      check(sc, "the resolved answer is shown to the player in Recently", /nomination/.test(afterDecline.recent || "") && /November ballot/.test(afterDecline.recent || ""), "Recently contains the nomination result", afterDecline.recent);
      await shot(page, sc, "02-nominee-ush-decline");
      const promptId2 = await createRunPrompt(page, "verify-ush-2");
      await shot(page, sc, "03-nominee-ush-prompt-accept");
      const clicked2 = await clickPrompt(page, "Announce a run for your old seat", sc);
      const afterAccept = await getState(page);
      const acceptItem = afterAccept.runItems.find(i => i.id === clicked2);
      check(sc, "accepting a run for the old seat does not replace the other office's nomination", JSON.stringify(afterAccept.camp) === JSON.stringify(nominee.camp) && afterAccept.run === "ush", { camp: nominee.camp, run: "ush" }, { camp: afterAccept.camp, run: afterAccept.run });
      check(sc, "accepting is refused with the nomination reason", acceptItem && acceptItem.st === "done" && /nomination for U\.S\. House/.test(acceptItem.res || "") && /cannot enter another race this year/.test(acceptItem.res || ""), "hold U.S. House nomination; cannot enter another race", acceptItem);
      check(sc, "the refusal is visible in Recently", /cannot enter another race/.test(afterAccept.recent || ""), "Recently shows the refusal", afterAccept.recent);
      await shot(page, sc, "04-nominee-ush-accept");
      await advanceQuarters(page, 1, sc);
      const later = await getState(page);
      check(sc, "one quarter later the U.S. House nomination is still intact", later.camp && later.camp.k === "ush" && later.camp.ph === "gen" && later.camp.inRace && later.camp.nom && later.run === "ush", { k: "ush", ph: "gen", inRace: true, nom: true, run: "ush" }, later.camp && { ...later.camp, run: later.run, q: later.q });
      sc.states = { nominee, afterDecline, afterAccept, later };
    }));

    // 2. Nomination preservation for the player's own legislative seat; wording accuracy probe.
    report.scenarios.push(await scenario(browser, "nominee-seat-wording", "Own legislative seat nominee: both answers preserve the nomination; accept wording checked", async (page, sc) => {
      sc.fixture = "CONTROLLED: G.off=-1, G.me.held=1, G.cash=400, syncSeat(), setRun('seat'), campaign stocks raised; then five real Advance a quarter clicks";
      await loadGame(page, CFG41, FIX_NOMINEE_SEAT);
      await advanceQuarters(page, 5, sc);
      const nominee = await getState(page);
      check(sc, "fixture reached a live general-election nomination for the player's own seat", nominee.camp && nominee.camp.k === "seat" && nominee.camp.ph === "gen" && nominee.camp.inRace && nominee.camp.nom, "camp.k=seat, ph=gen, inRace=true, nom=true", nominee.camp);
      await nav(page, "Office", sc);
      const promptId1 = await createRunPrompt(page, "verify-seat-1");
      await shot(page, sc, "05-nominee-seat-prompt");
      const clicked1 = await clickPrompt(page, "Announce a run for your old seat", sc);
      const afterAccept = await getState(page);
      const acceptItem = afterAccept.runItems.find(i => i.id === clicked1);
      check(sc, "accepting keeps the own-seat nomination unchanged", JSON.stringify(afterAccept.camp) === JSON.stringify(nominee.camp) && afterAccept.run === "seat" && afterAccept.nr === null, { camp: nominee.camp, run: "seat", nr: null }, { camp: afterAccept.camp, run: afterAccept.run, nr: afterAccept.nr });
      const acceptSaysNomination = /nomination/.test(acceptItem.res || "") && /November ballot/.test(acceptItem.res || "");
      const acceptRes = acceptItem ? acceptItem.res : null;
      check(sc, "accepting as the own-seat nominee says the nomination is held and the name stays on the November ballot", acceptSaysNomination, "nomination + name stays on November ballot", { promptId1, res: acceptRes });
      check(sc, "accepting as the own-seat nominee does not record a new candidacy announcement or comeback digest", !/announced your candidacy/i.test(acceptRes || "") && !afterAccept.dig.some(x => /You announced a comeback campaign\./.test(x.t || "")), "no new announcement or comeback digest", { res: acceptRes, dig: afterAccept.dig.slice(0, 3) });
      if (!acceptSaysNomination && /You announced your candidacy\./.test(acceptRes || "")) {
        const d = {
          id: "nominee-own-seat-accept-wording",
          severity: "low",
          scenario: sc.id,
          title: "Accepting the run prompt as your own legislative-seat nominee says a new candidacy was announced",
          observed: acceptRes,
          recentObserved: afterAccept.recent,
          expected: "The player already holds the nomination; the answer should say the nomination is held and the name stays on the November ballot, as the decline path does.",
          correction: "In src/office.js runAnswer (yes branch), treat any live nominee before announcing: when the live campaign is the player's old-seat race (C.k==='seat' and C.nom[G.me.p]===G.me), call done(`You hold the ${PN(G.me.p)} nomination for ${kn(C.k)}, so your name stays on the November ballot.`) and do not digest a new comeback announcement; keep the other-office cannot-enter message for C.k!=='seat'. Add a nominee('seat') accept case to tests/campaign-lifecycle.test.js."
        };
        sc.defects.push(d);
        report.defects.push({ ...d, reproduced: true, evidenceScreenshot: "06-nominee-seat-accept.png" });
      }
      await shot(page, sc, "06-nominee-seat-accept");
      await shotRecent(page, sc, "06b-nominee-seat-accept-recent");
      const promptId2 = await createRunPrompt(page, "verify-seat-2");
      const clicked2 = await clickPrompt(page, "Stay out of politics for now", sc);
      const afterDecline = await getState(page);
      const declineItem = afterDecline.runItems.find(i => i.id === clicked2);
      check(sc, "declining keeps the nomination and says the name stays on the November ballot", JSON.stringify(afterDecline.camp) === JSON.stringify(nominee.camp) && /nomination/.test(declineItem.res || "") && /name stays on the November ballot/.test(declineItem.res || ""), "unchanged campaign + nomination/November ballot message", { camp: afterDecline.camp, res: declineItem && declineItem.res });
      check(sc, "the decline result is visible in Recently", /nomination/.test(afterDecline.recent || "") && /November ballot/.test(afterDecline.recent || ""), "Recently shows nomination result", afterDecline.recent);
      await shot(page, sc, "07-nominee-seat-decline");
      sc.states = { nominee, afterAccept, afterDecline };
    }));

    // 3. Primary withdrawal, with save/reload while the decision is still open.
    report.scenarios.push(await scenario(browser, "primary-withdrawal", "Live primary: save/reload with the prompt open, then decline withdraws and stays withdrawn", async (page, sc) => {
      sc.fixture = "CONTROLLED: G.off=-1, G.me.held=1, G.cash=400, syncSeat(), setRun('seat') -> live primary";
      await loadGame(page, CFG41, FIX_LIVE_PRIMARY_SEAT);
      const before = await getState(page);
      check(sc, "fixture is a live primary for the player", before.camp && before.camp.k === "seat" && before.camp.ph === "prim" && before.camp.inRace && before.run === "seat", "camp.k=seat, ph=prim, inRace=true, run=seat", { camp: before.camp, run: before.run });
      await nav(page, "Office", sc);
      const promptId = await createRunPrompt(page, "verify-primary-1");
      await shot(page, sc, "08-primary-prompt-open");
      const saved = await saveSlot(page, "2");
      check(sc, "Save in the Save & Load panel writes slot 2", saved.state.q === before.q && saved.state.camp && saved.state.camp.k === "seat" && saved.state.runItems.some(i => i.st === "open"), "slot 2 holds the live primary and open prompt", { toast: saved.toast, q: saved.state.q, camp: saved.state.camp, runItems: saved.state.runItems });
      const reloaded = await reloadAndLoad(page, "2", sc);
      check(sc, "reloading and loading slot 2 restores the open prompt and live primary", JSON.stringify(reloaded.state.camp) === JSON.stringify(saved.state.camp) && reloaded.state.q === saved.state.q && reloaded.state.run === saved.state.run && reloaded.state.runItems.some(i => i.st === "open"), { camp: saved.state.camp, q: saved.state.q, run: saved.state.run, openPrompt: true }, { toast: reloaded.toast, camp: reloaded.state.camp, q: reloaded.state.q, run: reloaded.state.run, runItems: reloaded.state.runItems });
      const cardAfterLoad = await promptCard(page);
      check(sc, "the restored prompt is visible on the Office desk after the reload", cardAfterLoad.visible, true, cardAfterLoad);
      await shot(page, sc, "09-primary-prompt-saved-reloaded");
      const clicked = await clickPrompt(page, "Stay out of politics for now", sc);
      const after = await getState(page);
      const item = after.runItems.find(i => i.id === clicked);
      check(sc, "declining inside a live primary withdraws the campaign", after.run === "none" && after.camp === null, { run: "none", camp: null }, { run: after.run, camp: after.camp, cst: after.cst });
      check(sc, "the withdrawal message is accurate and visible", item && item.st === "done" && /withdrew from the race for legislative seat/.test(item.res || "") && /withdrew from the race/.test(after.recent || ""), "You withdrew from the race for legislative seat.", item);
      await shot(page, sc, "10-primary-withdrawn");
      await advanceQuarters(page, 1, sc);
      const later = await getState(page);
      check(sc, "the withdrawn campaign does not reopen in the next quarter", later.run === "none" && later.camp === null, { run: "none", camp: null }, { run: later.run, camp: later.camp, cst: later.cst });
      await nav(page, "Elections", sc);
      const electionsText = norm(await page.locator("#main-content").innerText());
      check(sc, "Elections shows the player is not running after withdrawal", /Not running/.test(electionsText) && !/You are a declared candidate/.test(electionsText), "Not running; no active candidate card", electionsText.slice(0, 500));
      await shot(page, sc, "11-primary-withdrawn-elections");
      sc.states = { before, saved: saved.state, reloaded: reloaded.state, after, later };
    }));

    // 4. Filing deadline enforcement: refusal in the prompt and expiry of a left-open prompt; Elections closed.
    report.scenarios.push(await scenario(browser, "filing-deadline", "After the filing deadline: prompt accept refused, left-open prompt expires, Elections says closed", async (page, sc) => {
      sc.fixture = "CONTROLLED: G.off=-1, G.me.held=1, G.cash=9000, syncSeat(), setRun('none'); then five real Advance a quarter clicks to q=5 (2028 Q2)";
      await loadGame(page, CFG41, FIX_RUN_NONE);
      await advanceQuarters(page, 5, sc);
      const atDeadline = await getState(page);
      check(sc, "fixture is after the election year's filing deadline", atDeadline.filingOpen === false && atDeadline.nexty === atDeadline.y0 && atDeadline.q % 4 >= 1 && atDeadline.run === "none" && atDeadline.camp === null, { filingOpen: false, qMod4: ">=1", nexty: "==y0", run: "none", camp: null }, { filingOpen: atDeadline.filingOpen, nexty: atDeadline.nexty, y0: atDeadline.y0, q: atDeadline.q, run: atDeadline.run, camp: atDeadline.camp });
      await nav(page, "Office", sc);
      const promptId1 = await createRunPrompt(page, "verify-deadline-1");
      await shot(page, sc, "12-deadline-prompt-open");
      const clicked1 = await clickPrompt(page, "Announce a run for your old seat", sc);
      const afterAccept = await getState(page);
      const item1 = afterAccept.runItems.find(i => i.id === clicked1);
      check(sc, "accepting after the deadline creates no candidacy", afterAccept.run === "none" && afterAccept.camp === null, { run: "none", camp: null }, { run: afterAccept.run, camp: afterAccept.camp });
      const keepsDeadlineReason = !!(item1 && item1.st === "done" && /filing deadline for this year’s election has passed/.test(item1.res || ""));
      check(sc, "accepting after the deadline records the filing deadline reason in the review record", keepsDeadlineReason, "The filing deadline for this year’s election has passed.", item1);
      check(sc, "the filing deadline refusal is also shown to the player as a toast", /filing deadline for this year’s election has passed/.test(afterAccept.toast || ""), "toast shows the filing deadline reason", afterAccept.toast);
      if (!keepsDeadlineReason) {
        const d = {
          id: "deadline-refusal-reason-lost-in-render",
          severity: "medium",
          scenario: sc.id,
          title: "Accepting a run prompt after the filing deadline records a generic refusal instead of the filing deadline reason",
          observed: { item: item1, recent: afterAccept.recent, toast: afterAccept.toast },
          expected: "The inbox item result and Recently record should say the filing deadline for this year's election has passed, as the Node regression test expects when render() is stubbed.",
          correction: "In src/office.js runAnswer (yes branch), do not read the module-level msg after setRun('seat'): setRun calls render(), and render0 resets msg='', so done(msg || fallback) stores the generic fallback in a real browser. Make setRun return its refusal reason (or a boolean plus reason) while still showing the toast, capture it as const why = setRun(G.run==='none'?'seat':...), and pass why into done() before the fallback; add a browser/DOM-backed regression test where render() actually runs."
        };
        sc.defects.push(d);
        report.defects.push({ ...d, reproduced: true, evidenceScreenshot: "13-deadline-accept-refused.png" });
      }
      check(sc, "the refusal is visible to the player in Recently", /not a candidate for your old seat|filing deadline/.test(afterAccept.recent || ""), "Recently shows a refusal", afterAccept.recent);
      await shot(page, sc, "13-deadline-accept-refused");
      await shotRecent(page, sc, "13b-deadline-accept-refused-recent");
      const promptId2 = await createRunPrompt(page, "verify-deadline-2");
      const r = await advanceOne(page, sc);
      check(sc, "no election night occurred on the deadline expiry quarter", r.night === false, false, r);
      const afterExpire = await getState(page);
      const item2 = afterExpire.runItems.find(i => i.id === promptId2);
      check(sc, "a prompt left open past the deadline expires with the filing deadline reason", item2 && item2.st === "expired" && /filing deadline/.test(item2.res || ""), { st: "expired", res: /filing deadline/ }, item2);
      check(sc, "no campaign appears after the prompt expires", afterExpire.run === "none" && afterExpire.camp === null, { run: "none", camp: null }, { run: afterExpire.run, camp: afterExpire.camp });
      check(sc, "the expired prompt result is visible in Recently", /filing deadline/.test(afterExpire.recent || ""), "Recently shows the expired result", afterExpire.recent);
      const newOpen = afterExpire.runItems.filter(i => i.st === "open");
      check(sc, "no new open run prompt is generated after the filing deadline", newOpen.length === 0, 0, newOpen);
      if (newOpen.length) {
        const d = {
          id: "run-prompt-generated-after-filing-deadline",
          severity: "medium",
          scenario: sc.id,
          title: "A new run-again prompt is posted on the quarter after the filing deadline, offering a run that cannot happen",
          observed: { q: afterExpire.q, openRunItems: newOpen, notes: afterExpire.notes, recent: afterExpire.recent },
          expected: "No run-again prompt should be posted after the election-year filing deadline; the Office desk should not offer an action that runAnswer must refuse.",
          correction: "In src/office.js genOut(), gate the run-prompt post on the target race still being open to filing (for example return early when !filingOpen(), or when NEXTY()===Y0()&&G.n.q%4>=1 so the prompt targets the next cycle). Add a regression test: at q=6 of an election year with G.off<0 and an empty run queue, advancing a quarter posts no new open run prompt."
        };
        sc.defects.push(d);
        report.defects.push({ ...d, reproduced: true, evidenceScreenshot: "14-deadline-prompt-expired.png" });
      }
      await shot(page, sc, "14-deadline-prompt-expired");
      await shotRecent(page, sc, "14b-deadline-prompt-expired-recent");
      await nav(page, "Elections", sc);
      const electionsText = norm(await page.locator("#main-content").innerText());
      const declareButtons = await page.getByRole("button", { name: /Declare candidacy/i }).count();
      check(sc, "Elections states the filing deadline has passed for this year's election", /The filing deadline has passed for this year’s election\./.test(electionsText), "The filing deadline has passed for this year’s election.", electionsText.slice(0, 700));
      check(sc, "Elections offers no declare button for the seat after the deadline", declareButtons === 0, 0, declareButtons);
      await shot(page, sc, "15-deadline-elections-closed");
      sc.states = { atDeadline, afterAccept, afterExpire };
    }));

    // 5. Stale decision probe: a run prompt left open while the player runs for another office.
    report.scenarios.push(await scenario(browser, "stale-prompt-other-office", "Run prompt left open while filing for another office: expiry at deadline checked", async (page, sc) => {
      sc.fixture = "CONTROLLED: G.off=-1, G.me.held=1, G.cash=9000, syncSeat(), setRun('none'); four real Advance a quarter clicks to q=4; prompt posted; U.S. House declaration made through the Elections tab UI";
      await loadGame(page, CFG41, FIX_RUN_NONE);
      await advanceQuarters(page, 4, sc);
      const q4 = await getState(page);
      check(sc, "fixture is in the election year with filing open (q=4)", q4.q === 4 && q4.filingOpen === true && q4.nexty === q4.y0, { q: 4, filingOpen: true, nexty: "==y0" }, { q: q4.q, filingOpen: q4.filingOpen, nexty: q4.nexty, y0: q4.y0 });
      await nav(page, "Office", sc);
      const promptId = await createRunPrompt(page, "verify-other-1", true);
      const cardBefore = await promptCard(page);
      check(sc, "prompt is open before the player declares for another office", cardBefore.visible && /Announce a run for your old seat/.test(cardBefore.text || ""), "prompt card visible with both options", cardBefore);
      await nav(page, "Elections", sc);
      const ushCard = page.locator("button.cdc").filter({ hasText: "U.S. House" }).first();
      await ushCard.click();
      await page.waitForTimeout(220);
      const declare = page.getByRole("button", { name: /Declare candidacy/i }).first();
      await declare.click();
      await page.waitForTimeout(200);
      const confirm = page.getByRole("button", { name: "File as a candidate", exact: true }).first();
      await confirm.click();
      await page.waitForTimeout(300);
      const declared = await getState(page);
      check(sc, "the player declares for U.S. House through the Elections UI", declared.run === "ush" && declared.camp && declared.camp.k === "ush" && declared.camp.yr === declared.nexty, { run: "ush", camp: { k: "ush", yr: "nexty" } }, { run: declared.run, camp: declared.camp });
      await shot(page, sc, "16-declared-other-office");
      await nav(page, "Office", sc);
      const cardOpen = await promptCard(page);
      check(sc, "the old-seat run prompt is still open before the deadline", cardOpen.visible, true, cardOpen);
      await shot(page, sc, "17-stale-other-office-before-deadline");
      const r = await advanceOne(page, sc);
      check(sc, "no election night occurs on the deadline quarter", r.night === false, false, r);
      const afterDeadline = await getState(page);
      const itemAfter = afterDeadline.runItems.find(i => i.id === promptId);
      const cardAfter = await promptCard(page);
      check(sc, "filing is closed after the deadline quarter", afterDeadline.filingOpen === false && afterDeadline.q % 4 >= 1 && afterDeadline.nexty === afterDeadline.y0, { filingOpen: false, qMod4: ">=1" }, { filingOpen: afterDeadline.filingOpen, q: afterDeadline.q, nexty: afterDeadline.nexty, y0: afterDeadline.y0 });
      check(sc, "the other-office campaign survived the quarter", afterDeadline.run === "ush" && afterDeadline.camp && afterDeadline.camp.k === "ush", { run: "ush", camp: { k: "ush" } }, { run: afterDeadline.run, camp: afterDeadline.camp });
      await shot(page, sc, "18-stale-other-office-after-deadline");
      await shotRecent(page, sc, "18b-stale-other-office-recent");
      const staleReproduced = itemAfter && itemAfter.st === "open" && cardAfter.visible;
      check(sc, "the old-seat prompt expires at the filing deadline while the player runs for another office", itemAfter && itemAfter.st === "expired" && /filing deadline/.test(itemAfter.res || "") && !cardAfter.visible, { st: "expired", res: /filing deadline/, cardVisible: false }, { item: itemAfter, card: cardAfter });
      if (staleReproduced) {
        const d = {
          id: "stale-run-prompt-after-deadline-while-running-elsewhere",
          severity: "medium",
          scenario: sc.id,
          title: "Run prompt stays open and clickable after the filing deadline when the player is running for another office",
          observed: { item: itemAfter, cardVisible: cardAfter.visible, cardText: cardAfter.text, run: afterDeadline.run, camp: afterDeadline.camp },
          expected: "A run prompt left open at the filing deadline should expire with the filing deadline reason, as it does when G.run==='none'.",
          correction: "In src/office.js staleInbox(), drop the G.run==='none' condition from the run-prompt deadline branch (scope it to the prompt's election year), e.g. it.k==='run'&&it.yr===NEXTY()&&NEXTY()===Y0()&&G.n.q%4>=1 -> 'The filing deadline for this year’s election has passed.' Add a regression test: at q=4 an out-of-office player declares for another office with an open run prompt; after one tick to q=5 the run item is expired."
        };
        sc.defects.push(d);
        report.defects.push({ ...d, reproduced: true, evidenceScreenshot: "18-stale-other-office-after-deadline.png" });
      }
      if (staleReproduced) {
        const clickedStale = await clickPrompt(page, "Announce a run for your old seat", sc);
        const afterAnswer = await getState(page);
        const answered = afterAnswer.runItems.find(i => i.id === clickedStale);
        check(sc, "answering the stale prompt does not replace or create a candidacy after the deadline", afterAnswer.run === "ush" && JSON.stringify(afterAnswer.camp) === JSON.stringify(afterDeadline.camp), { run: "ush", camp: afterDeadline.camp }, { run: afterAnswer.run, camp: afterAnswer.camp, item: answered });
        check(sc, "the answer gives an accurate refusal (nomination held or deadline passed)", answered && answered.st === "done" && (/cannot enter another race this year/.test(answered.res || "") || /filing deadline for this year’s election has passed/.test(answered.res || "")), "accurate refusal", answered);
        await shot(page, sc, "19-stale-other-office-answer");
        sc.states = { q4, declared, afterDeadline, afterAnswer };
      } else {
        check(sc, "the expired old-seat prompt is no longer shown or actionable on the Office desk while the player runs for another office", itemAfter && itemAfter.st === "expired" && !cardAfter.visible && cardAfter.count === 0, { st: "expired", cardCount: 0, cardVisible: false }, { item: itemAfter, card: cardAfter });
        check(sc, "the expired prompt leaves the other-office campaign intact", afterDeadline.run === "ush" && afterDeadline.camp && afterDeadline.camp.k === "ush", { run: "ush", camp: { k: "ush" } }, { run: afterDeadline.run, camp: afterDeadline.camp });
        sc.states = { q4, declared, afterDeadline };
      }
    }));

    // 5b. Live primary for another office: accepting the prompt sets the other campaign aside; message probe.
    report.scenarios.push(await scenario(browser, "primary-other-office-accept", "Live primary for another office: accepting the old-seat run prompt checked for message accuracy", async (page, sc) => {
      sc.fixture = "CONTROLLED: G.off=-1, G.me.held=1, G.cash=9000, syncSeat(), setRun('ush') live primary; prompt posted";
      await loadGame(page, CFG41, FIX_LIVE_PRIMARY_USH);
      await nav(page, "Office", sc);
      const promptId = await createRunPrompt(page, "verify-other-2");
      const before = await getState(page);
      check(sc, "fixture is a live primary for another office", before.run === "ush" && before.camp && before.camp.k === "ush" && before.camp.ph === "prim" && before.camp.inRace, { run: "ush", camp: { k: "ush", ph: "prim", inRace: true } }, { run: before.run, camp: before.camp });
      await shot(page, sc, "20-primary-other-office-prompt");
      const clicked = await clickPrompt(page, "Announce a run for your old seat", sc);
      const after = await getState(page);
      const item = after.runItems.find(i => i.id === clicked);
      check(sc, "accepting announces the old-seat campaign and sets the other primary aside recoverably in G.cst", after.run === "seat" && after.camp && after.camp.k === "seat" && after.camp.ph === "prim" && after.cst.includes("2028ush"), { run: "seat", camp: { k: "seat", ph: "prim" }, cst: ["2028ush"] }, { run: after.run, camp: after.camp, cst: after.cst });
      const discloses = /set aside/.test((item && item.res) || "") && /U\.S\. House/.test((item && item.res) || "") && /filing deadline/.test((item && item.res) || "");
      check(sc, "accepting discloses that the other office campaign is set aside and how long it can be resumed", discloses, "names U.S. House set aside and the filing-deadline window", item);
      check(sc, "the set-aside disclosure is visible in Recently", /set aside/.test(after.recent || "") && /U\.S\. House/.test(after.recent || ""), "Recently shows U.S. House set aside", after.recent);
      if (!discloses) {
        const d = {
          id: "live-primary-other-office-set-aside-unmentioned",
          severity: "low",
          scenario: sc.id,
          title: "Accepting the old-seat prompt while in a live primary for another office sets that primary aside without saying so",
          observed: { result: item && item.res, recent: after.recent, runBefore: before.run, runAfter: after.run, cst: after.cst },
          expected: "The player should be told their campaign for the other office was set aside (and that it can be resumed before the filing deadline), as the Elections tab's declaration consequence warns.",
          correction: "In src/office.js runAnswer (yes branch), when the player is in a live primary for another office (C && C.ph==='prim' && G.run!=='none' && C.k!=='seat' && inRace(C)), either refuse the switch like the nominee guard or record a result that names the office set aside and the filing-deadline window to return to it; also digest or show the consequence. Add a test for the live-primary-other-office accept."
        };
        sc.defects.push(d);
        report.defects.push({ ...d, reproduced: true, evidenceScreenshot: "21-primary-other-office-accept.png" });
      }
      await shot(page, sc, "21-primary-other-office-accept");
      const saved = await saveSlot(page, "2");
      const reloaded = await reloadAndLoad(page, "2", sc);
      check(sc, "slot 2 save/reload preserves the old-seat primary, stashed other primary and disclosure result", reloaded.state.run === saved.state.run && JSON.stringify(reloaded.state.camp) === JSON.stringify(saved.state.camp) && reloaded.state.cst.includes("2028ush") && JSON.stringify(reloaded.state.runItems) === JSON.stringify(saved.state.runItems) && /Loaded slot 2/.test(reloaded.toast || ""), { run: saved.state.run, camp: saved.state.camp, cst: ["2028ush"], runItems: saved.state.runItems, toast: /Loaded slot 2/ }, { toast: reloaded.toast, run: reloaded.state.run, camp: reloaded.state.camp, cst: reloaded.state.cst, runItems: reloaded.state.runItems });
      sc.states = { before, after, item, saved: saved.state, reloaded: reloaded.state };
    }));

    // 5c. Live primary for another office: declining the old-seat prompt must leave that campaign untouched.
    report.scenarios.push(await scenario(browser, "primary-other-office-decline", "Live primary for another office: declining the old-seat run prompt leaves that campaign intact", async (page, sc) => {
      sc.fixture = "CONTROLLED: G.off=-1, G.me.held=1, G.cash=9000, syncSeat(), setRun('ush') live primary; prompt posted";
      await loadGame(page, CFG41, FIX_LIVE_PRIMARY_USH);
      await nav(page, "Office", sc);
      const promptId = await createRunPrompt(page, "verify-other-decline");
      const before = await getState(page);
      check(sc, "fixture is a live primary for another office", before.run === "ush" && before.camp && before.camp.k === "ush" && before.camp.ph === "prim" && before.camp.inRace, { run: "ush", camp: { k: "ush", ph: "prim", inRace: true } }, { run: before.run, camp: before.camp });
      await shot(page, sc, "21c-decline-other-office-prompt");
      const clicked = await clickPrompt(page, "Stay out of politics for now", sc);
      const after = await getState(page);
      const item = after.runItems.find(i => i.id === clicked);
      const intact = after.run === "ush" && JSON.stringify(after.camp) === JSON.stringify(before.camp) && after.cst.length === 0;
      check(sc, "declining the old-seat prompt keeps the other office primary intact and does not stash it", intact, { run: "ush", camp: before.camp, cst: [] }, { run: after.run, camp: after.camp, cst: after.cst });
      const honest = item && item.st === "done" && /U\.S\. House/.test(item.res || "") && /not affected|continues|unchanged/.test(item.res || "") && !/withdrew/i.test(item.res || "");
      check(sc, "declining states that the other office campaign is not affected, not that it was withdrawn", honest, "names the U.S. House campaign unchanged; no withdrawal", item);
      check(sc, "the accurate answer is visible in Recently", /U\.S\. House/.test(after.recent || "") && !/withdrew from the race/.test(after.recent || ""), "Recently names the U.S. House campaign as unchanged", after.recent);
      if (!intact || !honest) {
        const d = {
          id: "declining-other-office-primary-withdraws-campaign",
          severity: "medium",
          scenario: sc.id,
          title: "Declining the old-seat run prompt while in a live primary for another office withdraws that other campaign",
          observed: { result: item && item.res, recent: after.recent, runBefore: before.run, runAfter: after.run, campAfter: after.camp, cst: after.cst },
          expected: "Declining to run for the old seat should leave a live campaign for another office untouched and say so.",
          correction: "In src/office.js runAnswer (no branch), when the live campaign is for another office (C.k!=='seat' && inRace(C)), do not call setRun('none'); record a result that says the other office campaign is not affected."
        };
        sc.defects.push(d);
        report.defects.push({ ...d, reproduced: true, evidenceScreenshot: "21d-decline-other-office-after.png" });
      }
      await shot(page, sc, "21d-decline-other-office-after");
      sc.states = { before, after, item };
    }));

    // 6. Stale decision for an officeholder: hidden on the desk, expires with "You hold office again."
    report.scenarios.push(await scenario(browser, "officeholder-stale-prompt", "Officeholder with a stale run prompt: hidden on the desk and expires without a sit-out", async (page, sc) => {
      sc.fixture = "CONTROLLED: ordinary OH officeholder (G.off=0) with a run prompt posted by the game's post() then one real Advance a quarter click";
      await loadGame(page, CFG41, "");
      const promptId = await page.evaluate(() => {
        const it = post("run", { key: "verify-stale-holder", yr: calNext("seat") || NEXTY(), t: "Supporters urge you to run again", body: "A stale prompt that must not be answered by an officeholder.", why: "Stale decision guard.", dl: 3, opts: [{ id: "yes", l: "Announce a run for your old seat" }, { id: "no", l: "Stay out of politics for now" }], pri: 1 });
        render();
        return it ? it.id : null;
      });
      const before = await getState(page);
      check(sc, "fixture holds office and has an open run prompt in the inbox", before.off === 0 && before.runItems.some(i => i.st === "open"), { off: 0, openRunItem: true }, { off: before.off, runItems: before.runItems });
      await nav(page, "Office", sc);
      const cardBefore = await promptCard(page);
      check(sc, "the stale run prompt is not shown to an officeholder", cardBefore.visible === false && cardBefore.count === 0, { count: 0, visible: false }, { count: cardBefore.count, visible: cardBefore.visible });
      await shot(page, sc, "22-officeholder-stale-hidden");
      const r = await advanceOne(page, sc);
      check(sc, "no election night occurs on this quarter", r.night === false, false, r);
      const after = await getState(page);
      const item = after.runItems.find(i => i.id === promptId);
      check(sc, "the stale prompt expires with 'You hold office again.'", item && item.st === "expired" && item.res === "You hold office again.", { st: "expired", res: "You hold office again." }, item);
      check(sc, "the expired result is visible in Recently", /You hold office again\./.test(after.recent || ""), "Recently: You hold office again.", after.recent);
      check(sc, "no sit-out decision was recorded and the player remains in office", after.nr === null && after.off === 0 && after.run === "seat", { nr: null, off: 0, run: "seat" }, { nr: after.nr, off: after.off, run: after.run });
      await shot(page, sc, "23-officeholder-stale-expired");
      sc.states = { before, after, item };
    }));

    // 7. Natural election defeat, comeback campaign, save/reload, and a comeback win.
    report.scenarios.push(await scenario(browser, "defeat-and-comeback", "Natural defeat (2028), comeback prompt, save/reload, autosave reload and comeback win (2030)", async (page, sc) => {
      sc.fixture = "NATURAL career: newGame({st:'OH',pt:'D',sd:1,...}); only real UI clicks (Advance a quarter, prompt buttons, Save & Load panel); no state edits after setup";
      await loadGame(page, CFG1, "");
      const start = await getState(page);
      check(sc, "career starts in office with the 2028 seat on the ballot", start.off === 0 && start.q === 0 && start.run === "seat", { off: 0, q: 0, run: "seat" }, { off: start.off, q: start.q, run: start.run });
      let defeatNight = null;
      for (let i = 0; i < 9; i++) {
        const r = await advanceOne(page, sc);
        if (r.night) { defeatNight = await finishElectionNight(page, sc, "24-defeat-official-result"); break; }
      }
      check(sc, "advancing the real calendar reaches election night", !!defeatNight, "election night appeared", !!defeatNight);
      if (!defeatNight) throw Error("no election night within 9 quarters");
      const afterDefeat = await getState(page);
      check(sc, "the 2028 election is a real defeat of the player", defeatNight.final.en && defeatNight.final.en.yr === 2028 && defeatNight.final.en.w !== "Dana Whitfield" && /You lost/.test(defeatNight.final.en.cons || ""), { yr: 2028, winner: "not the player", cons: /You lost/ }, defeatNight.final.en);
      check(sc, "defeat is visible on election night", /wins/.test(defeatNight.final.winnerVisible || "") && /You lost/.test(defeatNight.final.resultVisible || ""), "winner heading + You lost consequence", { winner: defeatNight.final.winnerVisible, result: defeatNight.final.resultVisible.slice(0, 400) });
      check(sc, "after closing election night the player is out of office with one defeat recorded", afterDefeat.off === -1 && afterDefeat.lost === 1 && afterDefeat.run === "seat", { off: -1, lost: 1, run: "seat" }, { off: afterDefeat.off, lost: afterDefeat.lost, run: afterDefeat.run });
      await nav(page, "Office", sc);
      const officeText = norm(await page.locator("#main-content").innerText());
      check(sc, "the Office desk shows the comeback card and the 2030 next election", /Your comeback/.test(officeText) && /You hold no office/.test(officeText) && /2030/.test(officeText), "Your comeback; You hold no office; 2030", officeText.slice(0, 600));
      await shot(page, sc, "25-after-defeat-office");
      let promptFound = null;
      for (let i = 0; i < 8; i++) {
        const st = await getState(page);
        const open = st.runItems.find(x => x.st === "open");
        if (open) { promptFound = { q: st.q, item: open }; break; }
        const r = await advanceOne(page, sc);
        if (r.night) throw Error("unexpected election night before the comeback prompt appeared");
      }
      check(sc, "the game naturally posts the run-again prompt after the defeat", !!promptFound, "open run prompt appears", promptFound);
      if (!promptFound) throw Error("run-again prompt did not appear naturally");
      await nav(page, "Office", sc);
      const card = await promptCard(page);
      check(sc, "the run-again prompt is visible and names the next election (2030)", card.visible && /The next election for your seat is 2030/.test(card.text || ""), "visible prompt with next election 2030", card);
      await shot(page, sc, "26-comeback-prompt");
      const clicked = await clickPrompt(page, "Announce a run for your old seat", sc);
      const accepted = await getState(page);
      const item = accepted.runItems.find(i => i.id === clicked);
      check(sc, "accepting the prompt records an accurate candidacy message", item && item.st === "done" && item.res === "You announced your candidacy.", "You announced your candidacy.", item);
      check(sc, "accepting keeps the player in a live 2030 campaign", accepted.run === "seat" && accepted.camp && accepted.camp.k === "seat" && accepted.camp.yr === 2030 && accepted.camp.inRace, { run: "seat", camp: { k: "seat", yr: 2030, inRace: true } }, { run: accepted.run, camp: accepted.camp });
      check(sc, "the acceptance is recorded in the career digest", accepted.dig.some(x => /You announced a comeback campaign\./.test(x.t || "")), "digest contains 'You announced a comeback campaign.'", accepted.dig.slice(0, 2));
      await shot(page, sc, "27-comeback-accepted");
      await shotRecent(page, sc, "27b-comeback-accepted-recent");
      // Save/reload with the campaign and answered prompt active.
      const saved = await saveSlot(page, "2");
      const reloaded = await reloadAndLoad(page, "2", sc);
      const sameInbox = JSON.stringify(reloaded.state.runItems) === JSON.stringify(saved.state.runItems);
      check(sc, "slot 2 save/reload restores quarter, office state, campaign and answered prompt", reloaded.state.q === saved.state.q && reloaded.state.off === saved.state.off && reloaded.state.run === saved.state.run && JSON.stringify(reloaded.state.camp) === JSON.stringify(saved.state.camp) && sameInbox && /Loaded slot 2/.test(reloaded.toast || ""), { q: saved.state.q, camp: saved.state.camp, runItems: saved.state.runItems, toast: /Loaded slot 2/ }, { toast: reloaded.toast, q: reloaded.state.q, camp: reloaded.state.camp, runItems: reloaded.state.runItems });
      const cardAfterLoad = await promptCard(page);
      check(sc, "the answered prompt is not offered again after reload", cardAfterLoad.count === 0, 0, cardAfterLoad.count);
      await shot(page, sc, "28-saveload-slot2-restored");
      // Advance one quarter; autosave A; reload and load A.
      const preAuto = await advanceOne(page, sc);
      check(sc, "advancing one quarter before election night has no election night", preAuto.night === false, false, preAuto);
      const autoSaved = await getState(page);
      const autoReload = await reloadAndLoad(page, "A", sc);
      check(sc, "autosave slot A reload restores the next quarter with campaign and answer intact", autoReload.state.q === autoSaved.q && autoReload.state.q === saved.state.q + 1 && JSON.stringify(autoReload.state.camp) === JSON.stringify(autoSaved.camp) && JSON.stringify(autoReload.state.runItems) === JSON.stringify(autoSaved.runItems) && /Loaded autosave/.test(autoReload.toast || ""), { q: autoSaved.q, camp: autoSaved.camp, toast: /Loaded autosave/ }, { toast: autoReload.toast, q: autoReload.state.q, camp: autoReload.state.camp, runItems: autoReload.state.runItems });
      await shot(page, sc, "29-autosave-reload");
      // Advance to the 2030 general election and win.
      let winNight = null;
      for (let i = 0; i < 8; i++) {
        const r = await advanceOne(page, sc);
        if (r.night) { winNight = await finishElectionNight(page, sc, "30-comeback-win-official-result"); break; }
      }
      check(sc, "advancing reaches the 2030 general election night", !!winNight, "election night appeared", !!winNight);
      if (!winNight) throw Error("no 2030 election night");
      const afterWin = await getState(page);
      check(sc, "the player wins the 2030 comeback election", winNight.final.en && winNight.final.en.yr === 2030 && winNight.final.en.w === "Dana Whitfield" && /sworn in as State Representative/.test(winNight.final.en.cons || ""), { yr: 2030, winner: "Dana Whitfield", cons: /sworn in as State Representative/ }, winNight.final.en);
      check(sc, "the win is visible on election night", /Dana Whitfield wins/.test(winNight.final.winnerVisible || "") && /sworn in as State Representative/.test(winNight.final.resultVisible || ""), "Dana Whitfield wins + sworn in", { winner: winNight.final.winnerVisible, result: winNight.final.resultVisible.slice(0, 400) });
      check(sc, "the player holds office again with defeat cleared and the comeback milestone recorded", afterWin.off === 0 && afterWin.lost === 0 && afterWin.ms.some(m => /Comeback: back in office after 1 defeat/.test(m.t || "")), { off: 0, lost: 0, milestone: "Comeback: back in office after 1 defeat" }, { off: afterWin.off, lost: afterWin.lost, ms: afterWin.ms.slice(-4) });
      await nav(page, "Office", sc);
      const winOfficeText = norm(await page.locator("#main-content").innerText());
      check(sc, "the Office desk shows the player's restored office", /State Representative/.test(winOfficeText) && !/Your comeback/.test(winOfficeText), "State Representative; not Your comeback", winOfficeText.slice(0, 400));
      await shot(page, sc, "31-comeback-win-office");
      sc.states = { start, defeatNight, afterDefeat, promptFound, accepted, saved: saved.state, reloaded: reloaded.state, autoSaved, autoReload: autoReload.state, winNight, afterWin };
    }));
  } finally {
    await browser.close();
  }

  report.scenarios = report.scenarios.filter(Boolean);
  report.scenarios.forEach(sc => {
    sc.defects.forEach(d => {
      const existing = report.defects.find(x => x.id === d.id);
      if (!existing) report.defects.push({ ...d, reproduced: true });
    });
  });
  report.harnessOk = report.scenarios.every(sc => !sc.fatal && sc.pageErrors.length === 0);
  report.ok = report.harnessOk && report.scenarios.every(sc => sc.checks.every(c => c.ok));
  report.summary = {
    scenarios: report.scenarios.length,
    checksPassed: report.scenarios.reduce((n, sc) => n + sc.checks.filter(c => c.ok).length, 0),
    checksFailed: report.scenarios.reduce((n, sc) => n + sc.checks.filter(c => !c.ok).length, 0),
    defectsReproduced: report.defects.filter(d => d.reproduced).length,
    pageErrors: report.scenarios.reduce((n, sc) => n + sc.pageErrors.length, 0)
  };
  const file = path.join(OUT, report.harnessOk ? `campaign-stability-${LABEL}.json` : `campaign-stability-${LABEL}.failed.json`);
  fs.writeFileSync(file, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ ok: report.ok, harnessOk: report.harnessOk, written: path.relative(ROOT, file), summary: report.summary, defects: report.defects.map(d => ({ id: d.id, severity: d.severity, observed: d.observed && (d.observed.result || d.observed.item || d.observed) })), failed: report.scenarios.flatMap(sc => sc.checks.filter(c => !c.ok).map(c => sc.id + ": " + c.label + " :: " + JSON.stringify(c.actual))), fatals: report.scenarios.filter(sc => sc.fatal).map(sc => sc.id + ": " + sc.fatal), errors: report.scenarios.flatMap(sc => sc.pageErrors.map(e => sc.id + ": " + e)) }, null, 2));
  if (!report.harnessOk) process.exitCode = 1;
}

main().catch(e => { console.error(e); process.exit(1); });
