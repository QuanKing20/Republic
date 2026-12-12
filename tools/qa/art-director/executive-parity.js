"use strict";
// EXECUTIVE-COMBINED-POLISH — measurement runner.
//
//   node tools/qa/art-director/executive-parity.js                 # the revision being polished
//   EX_BASELINE=1 node tools/qa/art-director/executive-parity.js   # the candidate it is polished from
//
// One instrument for both sides of the comparison. It boots the same three careers the accepted preview evidence
// uses (President, Governor, out of office), turns the preview on through its real setting, and measures the page
// as a reader meets it: where the first decision's options sit relative to the fold, how many matters are visible
// without scrolling, how tall the column is, whether any heading repeats another, what measure the document is
// set to, and whether the painted surfaces leave any text under AA. It does not judge the design — that is
// `executive-polish.js` — and it does not assert anything.
//
// The run is written to QA/screenshots/art-executive-polish/: `evidence.json` for the polished revision,
// `evidence-before.json` for the baseline, and the captures beside them (prefixed `before-` for the baseline).
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { a11y } = require("./probe");

const ROOT = path.join(__dirname, "..", "..", "..");
// The baseline is measured in a worktree at the candidate revision while its evidence and captures are written
// beside the polished run, so the comparison never has to copy files between trees.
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

// The fixture is the accepted integration runner's, re-read here: one career per role, on one seed, with the pen
// exercised so the signature documents are a real spread rather than an empty state.
const BOOT = ({ role, quarters }) => {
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
  G.cap = 4;
  tab = "Executive";
  EXVIEW.set(1);
  render();
  // Every measurement is taken from the top of the column: a career booted after a scrolled capture must not
  // inherit that scroll, or "how far down the page" would measure the previous role's position.
  const col = document.querySelector(".shell > .main");
  if (col) col.scrollTop = 0;
  return { role, q: G.n.q, decisions: openI().filter(i => i.k === "exec").length, bills: G.bills.filter(b => b.st === "exec").length };
};

/** The page as a reader meets it, in one reading. Every number here is a rectangle or a model count. */
function read() {
  const view = document.querySelector("main.view");
  const main = document.querySelector(".shell > .main");
  if (!view) return { noView: true, board: false, observer: false };
  const y = main ? main.scrollTop : 0, vy = view.getBoundingClientRect().top;
  const abs = el => Math.round(el.getBoundingClientRect().top - vy + y);
  const fold = main ? main.clientHeight : 0;
  const board = view.querySelector(".xp-L2-board");
  const memos = [...view.querySelectorAll(".xp-L2-memo")];
  const opts = [...view.querySelectorAll(".xp-L2-opt")];
  const copies = [...view.querySelectorAll(".xp-L2-copy")];
  const copy = copies[0], cs = copy ? getComputedStyle(copy) : null;
  // Section names exist in both revisions under different wrappers; the name is what the reader sees.
  const heads = [...view.querySelectorAll(".xp-L2-shead h3, .xp-L2-phead h3, .xp-LO-block h3")].map(h => h.textContent.trim().replace(/\s+/g, " "));
  const labels = [...view.querySelectorAll(".xp-L2-overline")].map(e => e.textContent.trim());
  // The accepted page printed a kicker above every section, and "The pen" above two different instruments. The
  // label's own words are what repeated, so that is what is compared — a number is not a repeated heading.
  const labelWords = labels.map(l => l.replace(/^\d+\s*·\s*/, "").trim().toLowerCase()).filter(w => w && !/^\d+$/.test(w));
  const choiceBottoms = [...view.querySelectorAll(".xp-L2-choice")].map(c => abs(c) + Math.round(c.getBoundingClientRect().height));
  const band = view.querySelector(".xp-L2-band, .xp-LO-band");
  const model = typeof openI === "function" ? openI().filter(i => i.k === "exec") : [];
  const firstTitle = memos[0] ? memos[0].querySelector(".xp-L2-mhead h3") : null;
  return {
    board: !!board, observer: !!view.querySelector(".xp-LO"),
    boardWidth: board ? Math.round(board.getBoundingClientRect().width) : 0,
    bandHeight: band ? Math.round(band.getBoundingClientRect().height) : 0,
    bandImage: !!(band && band.querySelector("img")),
    pagePaint: getComputedStyle(document.body).backgroundImage !== "none",
    fold,
    scrollHeight: main ? main.scrollHeight : 0,
    contentHeight: view.scrollHeight,
    memoCount: memos.length,
    optionCount: opts.length,
    modelDecisions: model.length,
    modelOptions: model.reduce((s, i) => s + (i.opts || []).length, 0),
    firstOptionY: opts[0] ? abs(opts[0]) : null,
    firstOptionInFold: opts[0] ? abs(opts[0]) + Math.round(opts[0].getBoundingClientRect().height) <= fold : false,
    firstMemoBottom: memos[0] ? abs(memos[0]) + Math.round(memos[0].getBoundingClientRect().height) : null,
    firstMemoInFold: memos[0] ? abs(memos[0]) + Math.round(memos[0].getBoundingClientRect().height) <= fold : false,
    firstTitleInFold: !!firstTitle && abs(firstTitle) < fold,
    visibleMemoTitles: memos.filter(m => { const t = m.querySelector(".xp-L2-mhead h3"); return t && abs(t) < fold; }).length,
    // The question the owner asked: are the decisions' options immediately accessible, or is the page a preamble?
    optionsInFold: choiceBottoms.filter(b => b <= fold).length,
    sectionHeads: heads,
    sectionLabels: labels,
    duplicateSectionNames: heads.filter((h, i) => heads.indexOf(h) !== i),
    duplicateLabels: labels.filter((h, i) => labels.indexOf(h) !== i),
    duplicateKickerWords: labelWords.filter((w, i) => labelWords.indexOf(w) !== i),
    labelChars: labelWords.join("").length,
    headingCount: view.querySelectorAll("h2,h3").length,
    measureChars: copy ? Math.round(copy.getBoundingClientRect().width / (parseFloat(cs.fontSize) * 0.46)) : 0,
    measurePx: copy ? Math.round(copy.getBoundingClientRect().width) : 0,
    measureFont: copy ? parseFloat(cs.fontSize) : 0,
    queueEntries: view.querySelectorAll(".xp-L2-jumpwrap .xp-L2-jump").length,
    sectionLinks: [...view.querySelectorAll(".xp-L2-desklinks span")].map(s => s.textContent.trim()),
    sheetHeights: [...view.querySelectorAll(".xp-L2-sheet")].map(e => Math.round(e.getBoundingClientRect().height)),
    sheetAlign: (() => { const g = view.querySelector(".xp-L2-sheets"); return g ? getComputedStyle(g).alignItems : ""; })(),
    railBesideDesk: (() => {
      const rail = view.querySelector(".xp-L2-rail"), desk = view.querySelector(".xp-L2-desk");
      return !!(rail && desk) && rail.getBoundingClientRect().left > desk.getBoundingClientRect().left + 40;
    })(),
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

  const roles = {}, shots = {}, fixtures = {};
  for (const role of ["pres", "gov", "obs"]) {
    roles[role] = {};
    for (const w of [1440, 1920]) {
      stage(role + " @" + w);
      await page.setViewportSize({ width: w, height: w === 1440 ? 900 : 1080 });
      fixtures[role] = await page.evaluate(BOOT, { role, quarters: 4 });
      await settle();
      // The preview restores the column's scroll after its mount (a real behaviour: a click on a control must not
      // throw the reader to the top). A fresh career in this runner must start at the top, so the reset happens
      // after that frame has run, not before it.
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
        const c = document.querySelector(".shell > .main"); if (c) c.scrollTop = 0; r();
      }))));
      const m = await page.evaluate(read), a = await page.evaluate(a11y);
      shots[role + "@" + w] = await shot(role + "@" + w);
      roles[role][w] = { ...m, lowContrast: a.lowContrastTotal, lowSample: a.lowContrast.slice(0, 3), unnamed: a.unnamed, missingHandlers: a.missingHandlers, controls: a.controls, overflowX: a.overflowX };
      if (role !== "obs" && w === 1440) {
        // One tall capture of the same column: the whole document as it is composed, not three screens of it.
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
    schema: "republic.art.executive-polish/1",
    at: new Date().toISOString(),
    screen: "Executive (preview desk)",
    role: BASELINE ? "baseline" : "polished",
    base,
    tree: TREE === ROOT ? "this checkout" : rel(TREE),
    fixtures,
    source,
    roles,
    shots,
    errors: errors.slice(0, 10),
  };
  fs.writeFileSync(EVIDENCE, JSON.stringify(evidence, null, 1) + "\n");
  console.log(JSON.stringify({
    role: evidence.role, base,
    rows: Object.fromEntries(Object.entries(roles).map(([r, v]) => [r, Object.fromEntries(Object.entries(v).map(([w, m]) => [w, {
      fold: m.fold, firstOptionY: m.firstOptionY, inFold: m.firstOptionInFold, titlesVisible: m.visibleMemoTitles,
      height: m.scrollHeight, heads: m.sectionHeads.length, dupHead: m.duplicateSectionNames.length,
      dupLabel: m.duplicateLabels.length, chars: m.measureChars, board: m.boardWidth, band: m.bandHeight,
      overflow: m.overflowX, low: m.lowContrast, unnamed: m.unnamed, badHandlers: m.missingHandlers,
    }]))])),
    shots: Object.keys(shots).length,
    errors: errors.slice(0, 5),
  }, null, 1));
  if (errors.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
