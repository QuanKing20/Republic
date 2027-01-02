"use strict";
// EXECUTIVE-INDEPENDENT-REVIEW-CORRECTIONS — measurement runner.
//
//   node tools/qa/art-director/executive-parity.js                 # the revision being reviewed
//   EX_TREE=<worktree> EX_BASELINE=1 node tools/qa/art-director/executive-parity.js
//
// One instrument for both sides of the comparison, corrected after independent review: the usable height of the
// column is measured against the dock (`.cmd`) and the sticky ribbon (`.top`), not from the scroller's own top.
// The earlier version compared rectangles anchored 94px below the scroller top against `main.clientHeight`, so it
// counted the ribbon as room and overstated every "in the fold" figure by 94px. Every visibility figure here — the
// first option, an option row, a matter's title, the emergency banner — is now measured inside the area a player can
// actually see, at 1280x720, 1440x900, 1920x1080 and 2560x1440.
//
// The run is written to QA/screenshots/art-executive-polish/: `evidence.json` for this revision,
// `evidence-before.json` for the baseline, and the captures beside them (prefixed `before-` for the baseline).
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { a11y } = require("./probe");

const ROOT = path.join(__dirname, "..", "..", "..");
// The baseline is measured in a worktree at the candidate revision while its evidence and captures are written
// beside this run, so the comparison never has to copy files between trees.
const TREE = process.env.EX_TREE ? path.resolve(process.env.EX_TREE) : ROOT;
const OUT = path.resolve(ROOT, "QA/screenshots/art-executive-polish");
const BASELINE = process.env.EX_BASELINE === "1";
const PREFIX = BASELINE ? "before-" : "";
const EVIDENCE = path.join(OUT, BASELINE ? "evidence-before.json" : "evidence.json");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const blob = f => {
  const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n"));
  return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex");
};
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const git = (...a) => execSync("git " + a.join(" "), { cwd: TREE }).toString().trim();
const stage = m => process.stderr.write("[" + PREFIX + "parity " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

const SOURCE = {
  desk: "src/exdesk.js",
  styles: "src/exdesk.css",
  adapter: "src/exview.js",
  accepted: "tools/qa/art-director/prototypes/executive.js",
  acceptedStyles: "tools/qa/art-director/prototypes/executive-l2.css",
};

const VIEWPORTS = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];
const WIDTHS = VIEWPORTS.map(v => v[0]);
const ROLES = ["pres", "gov", "obs", "em"];

// The fixture is the accepted integration runner's, re-read here: one career per role, on one seed, with the pen
// exercised so the signature documents are a real spread. `em` is the same President with emergency powers in
// force, which is a real model state (G.ex.em) and changes what orders may be issued.
const BOOT = ({ role, quarters, emergency }) => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.en = null;
  if (role === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
  if (role === "gov") { G.off = 1; setExec("gov", G.me); }
  if (role === "obs") { G.off = 0; }
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null;
  if (role !== "obs") {
    const ch = role === "pres" ? "USH" : "SH";
    const lvl = role === "pres" ? "F" : "S";
    const bills = [G.bills.find(b => b.ch === ch), G.bills.find(b => b.ch === ch && b.st !== "exec" && b.id !== (G.bills.find(x => x.ch === ch) || {}).id)];
    for (const bill of bills) if (bill) { bill.st = "exec"; bill.lvl = lvl; bill.fin = bill.p; bill.wait = 1; }
    if (!G.bills.some(b => b.st === "exec") && G.bills[0]) { G.bills[0].st = "exec"; G.bills[0].lvl = lvl; G.bills[0].fin = G.bills[0].p; G.bills[0].wait = 1; }
    if (typeof bOpen === "function" && !(G.ex.bud && G.ex.bud.st !== "done")) { try { bOpen(); bTally(); } catch (e) {} }
  }
  if (emergency) G.ex.em[role === "pres" ? "F" : "S"] = { q0: G.n.q, q1: G.n.q + 4, k: "Flood" };
  G.cap = 4;
  tab = "Executive";
  EXVIEW.set(1);
  render();
  // The preview restores the column's scroll after its mount; a fresh career in this runner must start at the top.
  const col = document.querySelector(".shell > .main");
  if (col) col.scrollTop = 0;
  return { role, emergency: !!emergency, q: G.n.q, decisions: openI().filter(i => i.k === "exec").length, bills: G.bills.filter(b => b.st === "exec").length, em: !!(typeof emOn === "function" && emOn(role === "gov" ? "S" : "F")) };
};

/** The page as a player meets it, in one reading. "Visible" means above the dock, inside the ribbon. */
function read() {
  const view = document.querySelector("main.view");
  const main = document.querySelector(".shell > .main");
  if (!view) return { noView: true, board: false, observer: false };
  const y = main ? main.scrollTop : 0;
  const mainRect = main.getBoundingClientRect(), viewRect = view.getBoundingClientRect();
  const dock = document.querySelector(".cmd");
  const dockTop = dock ? dock.getBoundingClientRect().top : mainRect.bottom;
  const ribbon = Math.round(viewRect.top - mainRect.top);
  // Usable height in the same coordinates as `abs`: the scroller, minus the ribbon above and the dock below. The
  // shell caps its own height on very large windows, so the scroller — not the window — is the ceiling here.
  const mainHeight = Math.round(main.clientHeight);
  // The dock's own edge is the honest ceiling: the shell scales itself on very large windows, and clientHeight is
  // reported in unscaled CSS pixels while every rectangle here is in the page's own (scaled) pixels. Mixing them
  // understated the fold by 336px at 2560x1440. clientHeight is only the fallback when no dock is drawn.
  const fold = Math.round((dock ? dockTop - mainRect.top : mainHeight) - ribbon);
  const abs = el => Math.round(el.getBoundingClientRect().top - viewRect.top + y);
  const board = view.querySelector(".xp-L2-board");
  const memos = [...view.querySelectorAll(".xp-L2-memo")];
  const opts = [...view.querySelectorAll(".xp-L2-opt")];
  const optionRects = opts.map(o => ({ top: abs(o), h: Math.round(o.getBoundingClientRect().height) }));
  const visibleOptions = optionRects.filter(r => r.top >= 0 && r.top + r.h <= fold);
  const rows = new Set(visibleOptions.map(r => r.top));
  const copies = [...view.querySelectorAll(".xp-L2-copy")];
  const copy = copies[0], cs = copy ? getComputedStyle(copy) : null;
  const heads = [...view.querySelectorAll(".xp-L2-shead h3, .xp-L2-phead h3, .xp-LO-block h3")].map(h => h.textContent.trim().replace(/\s+/g, " "));
  const labels = [...view.querySelectorAll(".xp-L2-overline")].map(e => e.textContent.trim());
  const labelWords = labels.map(l => l.replace(/^\d+\s*·\s*/, "").trim().toLowerCase()).filter(w => w && !/^\d+$/.test(w));
  const band = view.querySelector(".xp-L2-band, .xp-LO-band");
  const model = typeof openI === "function" ? openI().filter(i => i.k === "exec") : [];
  const firstTitle = memos[0] ? memos[0].querySelector(".xp-L2-mhead h3") : null;
  const emBanner = view.querySelector(".xp-L2-emerg");
  const emPanel = view.querySelector("#xp-L2-emergency");
  const lastSection = [...view.querySelectorAll(".xp-L2-block[id]")].pop();
  return {
    board: !!board, observer: !!view.querySelector(".xp-LO"),
    viewport: { w: window.innerWidth, h: window.innerHeight },
    dockTop: Math.round(dockTop), ribbon, fold, mainHeight, mainTop: Math.round(mainRect.top),
    boardWidth: board ? Math.round(board.getBoundingClientRect().width) : 0,
    bandHeight: band ? Math.round(band.getBoundingClientRect().height) : 0,
    bandImage: !!(band && band.querySelector("img")),
    pagePaint: getComputedStyle(document.body).backgroundImage !== "none",
    scrollHeight: main ? main.scrollHeight : 0,
    contentHeight: view.scrollHeight,
    memoCount: memos.length,
    optionCount: opts.length,
    modelDecisions: model.length,
    modelOptions: model.reduce((s, i) => s + (i.opts || []).length, 0),
    firstOptionY: optionRects[0] ? optionRects[0].top : null,
    firstOptionInFold: optionRects[0] ? optionRects[0].top + optionRects[0].h <= fold : false,
    optionButtonsVisible: visibleOptions.length,
    containedOptions: (() => {
      const desk = view.querySelector(".xp-L2-desk");
      if (!desk) return 0;
      const d = desk.getBoundingClientRect();
      return opts.filter(o => { const r = o.getBoundingClientRect(); return r.left >= d.left - 1 && r.right <= d.right + 1; }).length;
    })(),
    optionRowsVisible: rows.size,
    partlyUnderDock: optionRects.filter(r => r.top < fold && r.top + r.h > fold).length,
    firstMemoBottom: memos[0] ? abs(memos[0]) + Math.round(memos[0].getBoundingClientRect().height) : null,
    firstMemoInFold: memos[0] ? abs(memos[0]) + Math.round(memos[0].getBoundingClientRect().height) <= fold : false,
    firstTitleInFold: !!firstTitle && abs(firstTitle) + Math.round(firstTitle.getBoundingClientRect().height) <= fold,
    visibleMemoTitles: memos.filter(m => { const t = m.querySelector(".xp-L2-mhead h3"); return t && abs(t) + Math.round(t.getBoundingClientRect().height) <= fold; }).length,
    sectionHeads: heads,
    sectionLabels: labels,
    duplicateSectionNames: heads.filter((h, i) => heads.indexOf(h) !== i),
    duplicateLabels: labels.filter((h, i) => labels.indexOf(h) !== i),
    duplicateKickerWords: labelWords.filter((w, i) => labelWords.indexOf(w) !== i),
    labelChars: labelWords.join("").length,
    headingCount: view.querySelectorAll("h2,h3").length,
    // Layout pixels, not screen pixels: the shell scales itself on very large windows, so a scaled rectangle against
    // an unscaled font size would report a 45em document as 99 characters wide.
    measureChars: copy ? Math.round(copy.offsetWidth / (parseFloat(cs.fontSize) * 0.46)) : 0,
    measurePx: copy ? Math.round(copy.offsetWidth) : 0,
    measureFont: copy ? parseFloat(cs.fontSize) : 0,
    queueEntries: view.querySelectorAll(".xp-L2-jumpwrap .xp-L2-jump").length,
    sectionLinks: [...view.querySelectorAll(".xp-L2-desklinks span")].map(s => s.textContent.trim()),
    sheetHeights: [...view.querySelectorAll(".xp-L2-sheet")].map(e => Math.round(e.getBoundingClientRect().height)),
    sheetAlign: (() => { const g = view.querySelector(".xp-L2-sheets"); return g ? getComputedStyle(g).alignItems : ""; })(),
    railBesideDesk: (() => {
      const rail = view.querySelector(".xp-L2-rail"), desk = view.querySelector(".xp-L2-desk");
      return !!(rail && desk) && rail.getBoundingClientRect().left > desk.getBoundingClientRect().left + 40;
    })(),
    // An emergency changes the orders a head of government may issue: it has to be readable at the top.
    emBannerTop: emBanner ? abs(emBanner) : null,
    emBannerInFold: emBanner ? abs(emBanner) + Math.round(emBanner.getBoundingClientRect().height) <= fold : false,
    emBannerText: emBanner ? emBanner.textContent.replace(/\s+/g, " ").trim().slice(0, 180) : "",
    emPanelTop: emPanel ? abs(emPanel) : null,
    emPanelInFold: emPanel ? abs(emPanel) <= fold : false,
    emPanelBeforeDecisions: !!(emPanel && document.querySelector(".xp-L2-open") && emPanel.getBoundingClientRect().top < document.querySelector(".xp-L2-open").getBoundingClientRect().top),
    emPanelAfterLastSection: !!(emPanel && lastSection && emPanel.getBoundingClientRect().top > lastSection.getBoundingClientRect().top),
    recordText: ((view.querySelector(".xp-L2-record") || {}).textContent || "").replace(/\s+/g, " ").trim().slice(0, 200),
    kicker: (view.querySelector(".xp-L2-plate-t small") || {}).textContent || "",
    role: ((view.querySelector(".xp") || {}).className || ""),
    text: (view.textContent || "").replace(/\s+/g, " ").slice(0, 200),
  };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const base = git("rev-parse", "HEAD");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(TREE, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  const settle = () => page.evaluate(async () => {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);
    await Promise.race([Promise.allSettled([...document.images].map(i => i.decode())), new Promise(r => setTimeout(r, 3000))]);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const shot = async name => {
    const f = path.join(OUT, PREFIX + name + ".png");
    await page.screenshot({ path: f });
    return { file: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size };
  };
  const top = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
    const c = document.querySelector(".shell > .main"); if (c) c.scrollTop = 0; r();
  }))));

  const roles = {}, shots = {}, fixtures = {};
  for (const role of ROLES) {
    roles[role] = {};
    for (const [w, h] of VIEWPORTS) {
      stage(role + " @" + w + "x" + h);
      await page.setViewportSize({ width: w, height: h });
      const boot = role === "em" ? { role: "pres", quarters: 4, emergency: true } : { role, quarters: 4 };
      fixtures[role] = await page.evaluate(BOOT, boot);
      await settle();
      await top();
      const m = await page.evaluate(read), a = await page.evaluate(a11y);
      shots[role + "@" + w] = await shot(role + "@" + w);
      roles[role][w] = { ...m, lowContrast: a.lowContrastTotal, lowSample: a.lowContrast.slice(0, 3), unnamed: a.unnamed, missingHandlers: a.missingHandlers, controls: a.controls, overflowX: a.overflowX };
      if (role !== "obs" && w === 1440) {
        const tall = await page.evaluate(() => { const m = document.querySelector(".shell > .main"); m.scrollTop = 0; return Math.min(3400, Math.ceil(m.scrollHeight + document.querySelector(".top").getBoundingClientRect().height + 90)); });
        await page.setViewportSize({ width: 1440, height: tall });
        await settle();
        await page.evaluate(() => { const c = document.querySelector(".shell > .main"); if (c) c.scrollTop = 0; });
        shots[role + "@1440-tall"] = await shot(role + "@1440-tall");
        await page.setViewportSize({ width: 1440, height: 900 });
      }
      if (role !== "obs" && w === 1920) {
        await page.evaluate(() => { const s = document.querySelector("#xp-L2-signature"); if (s) s.scrollIntoView({ block: "start" }); });
        await settle();
        shots[role + "@1920-signature"] = await shot(role + "@1920-signature");
      }
    }
  }
  await browser.close();

  for (const [name, f] of Object.entries(SOURCE)) if (!fs.existsSync(path.join(TREE, f))) throw new Error("source missing: " + f);
  const source = Object.fromEntries(Object.entries(SOURCE).map(([k, f]) => [k, { file: f, gitBlob: blob(path.join(TREE, f)) }]));
  const evidence = {
    schema: "federalis.art.executive-polish/2",
    at: new Date().toISOString(),
    screen: "Executive (preview desk)",
    role: BASELINE ? "baseline" : "polished",
    base,
    tree: TREE === ROOT ? "this checkout" : rel(TREE),
    viewports: VIEWPORTS,
    fixtures,
    source,
    roles,
    shots,
    errors: errors.slice(0, 10),
  };
  fs.writeFileSync(EVIDENCE, JSON.stringify(evidence, null, 1) + "\n");
  const pick = m => ({ fold: m.fold, dock: m.dockTop, ribbon: m.ribbon, firstOptionY: m.firstOptionY, inFold: m.firstOptionInFold, rows: m.optionRowsVisible, buttons: m.optionButtonsVisible, partly: m.partlyUnderDock, titles: m.visibleMemoTitles, height: m.scrollHeight, emBanner: m.emBannerTop, emPanel: m.emPanelTop, emInFold: m.emPanelInFold, chars: m.measureChars, overflow: m.overflowX, low: m.lowContrast });
  console.log(JSON.stringify({
    role: evidence.role, base, viewports: VIEWPORTS,
    rows: Object.fromEntries(Object.entries(roles).map(([r, v]) => [r, Object.fromEntries(Object.entries(v).map(([w, m]) => [w, pick(m)]))])),
    shots: Object.keys(shots).length,
    errors: errors.slice(0, 5),
  }, null, 1));
  if (errors.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
