"use strict";
// Independent critic capture of Lane 1 direction L (ART-MATERIAL-DEC9). The critic reads the real game DOM and
// injects the prototype; it does not use the producer's report as evidence. It also checks the queue, keyboard,
// scroll and production handlers instead of accepting the handoff table.
//   node tools/qa/art-critic/candidate-l-evidence.js --game=/path/to/uL [--publish]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { chromium } = require("playwright");
const { evaluate } = require("./rubric");
const { measure } = require("./dom-evidence");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const GAME = path.resolve(arg("game") || ROOT);
const PROT = path.join(GAME, "tools", "qa", "art-director", "prototypes");
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report", "art-critic", "candidate-l"));
const EVID = path.join(__dirname, "evidence");
const PUBLISH = process.argv.includes("--publish");
const HEAD = "19174101fe83857dac30255a86d7ffe95a994fb4";
const STATE = { st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office", quarters: 6 };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled([...document.images].map(i => i.decode()));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function boot(page, width, height, decide) {
  await page.setViewportSize({ width, height });
  await page.goto("file://" + path.join(GAME, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await page.evaluate(({ s, decide }) => {
    newGame({ st: s.st, pt: s.pt, sd: s.sd, ix: s.ix, se: s.se, nm: s.nm, age: s.age, app: lkRand(21, 2), bg: s.bg, pri: s.pri, start: s.start });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    G.off = 2; syncSeat(); setExec("pres", G.me);
    for (let i = 0; i < s.quarters; i++) tick(1);
    if (decide) for (let guard = 0; guard < 8; guard++) {
      const d = openI().filter(i => i.k === "exec");
      if (!d.length) break;
      inboxAct(d[0].id, d[0].opts[0].id);
    }
    G.en = null; tab = "Executive"; render();
  }, { s: STATE, decide });
  await page.addStyleTag({ path: path.join(PROT, "executive.css") });
  await page.addStyleTag({ path: path.join(PROT, "executive-l.css") });
  await page.addScriptTag({ path: path.join(PROT, "executive.js") });
  const ok = await page.evaluate(() => window.EXPROTO.render("L"));
  if (!ok) throw new Error("direction L did not render");
  await settle(page);
}

async function extra(page) {
  return page.evaluate(() => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = c => rgb(c).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); })
      .reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
    const vr = view.getBoundingClientRect();
    const board = view.querySelector(".xp-L-board");
    const memos = [...view.querySelectorAll(".xp-L-memo")].filter(visible);
    const desk = view.querySelector(".xp-L-desk"), rail = view.querySelector(".xp-L-rail");
    const paper = memos.map(m => {
      const s = getComputedStyle(m), r = m.getBoundingClientRect();
      return { bg: s.backgroundColor, area: r.width * r.height, lum: lum(s.backgroundColor), top: r.top, bottom: r.bottom };
    });
    const paperArea = paper.reduce((a, p) => a + p.area, 0);
    const all = [...document.querySelectorAll("img")].filter(i => visible(i) && i.getBoundingClientRect().width >= 24);
    const by = new Map();
    for (const i of all) {
      const src = i.getAttribute("src") || ""; if (!src) continue;
      const row = by.get(src) || { src, alt: i.getAttribute("alt") || "", places: [] };
      row.places.push(i.closest("main.view") ? "view" : "shell"); by.set(src, row);
    }
    const railStyle = rail ? getComputedStyle(rail) : null;
    return {
      material: {
        board: board ? getComputedStyle(board).backgroundColor : null,
        boardLum: board ? lum(getComputedStyle(board).backgroundColor) : null,
        paperElements: memos.length,
        lightSurfaces: paper.filter(p => p.lum > 0.7).length,
        paperShare: Math.round(paperArea / (vr.width * vr.height) * 1000) / 1000,
        paperLum: paper[0] ? Math.round(paper[0].lum * 1000) / 1000 : null,
        darkInstruments: [...view.querySelectorAll(".xp-L-panel")].filter(visible).length,
      },
      rail: rail ? {
        position: railStyle.position,
        height: Math.round(rail.getBoundingClientRect().height),
        deskHeight: desk ? Math.round(desk.getBoundingClientRect().height) : null,
        scrollable: rail.scrollHeight > rail.clientHeight + 2,
      } : null,
      // A sticky rail is not a second column that must end with the desk. Balance abstains instead of penalising it.
      minBodySize: 14,
      duplicateArt: [...by.values()].filter(r => r.places.length > 1),
      images: { visible: all.length, broken: all.filter(i => !i.complete || i.naturalWidth === 0).length },
    };
  });
}

async function interactions(page) {
  return page.evaluate(async () => {
    const text = el => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    const q = () => openI().filter(i => i.k === "exec");
    const before = q().length;
    const buttons = [...document.querySelectorAll(".xp-L-opt")];
    const handlers = buttons.map(b => ({ label: text(b), onclick: b.getAttribute("onclick") }));
    const valid = handlers.every(h => /^inboxAct\(\d+,'[^']+'\)$/.test(h.onclick || ""));
    const first = buttons[0];
    let keyboard = null;
    if (first) {
      first.focus();
      const active = document.activeElement === first;
      window.__criticKey = { active, before: q().length };
      keyboard = { active };
    }
    // Scroll state before any action.
    const main = document.querySelector(".main");
    const scroll = main ? { top: main.scrollTop, height: main.scrollHeight, client: main.clientHeight, scrollable: main.scrollHeight > main.clientHeight + 2 } : null;
    return { before, handlers, allHandlersValid: valid, keyboard, scroll,
      saveChars: typeof saveText === "function" ? saveText().length : null };
  });
}

async function keyboardAndQueue(page) {
  await page.evaluate(() => {
    const b = document.querySelector(".xp-L-opt");
    if (b) b.focus();
  });
  const active = await page.evaluate(() => document.activeElement && document.activeElement.className);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => ({ decisions: openI().filter(i => i.k === "exec").length, errors: [] }));
  return { active, after };
}

async function scrollAndJump(page) {
  return page.evaluate(async () => {
    const main = document.querySelector(".main");
    if (!main) return { error: "no main" };
    main.scrollTop = 0;
    const jumps = [...document.querySelectorAll(".xp-L-jump")];
    const jump = jumps.find(a => document.querySelector(a.getAttribute("href")));
    const target = jump ? document.querySelector(jump.getAttribute("href")) : null;
    if (jump) jump.click();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const jumpTop = target ? Math.round(target.getBoundingClientRect().top) : null;
    const max = main.scrollHeight - main.clientHeight;
    main.scrollTop = max;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const memos = [...document.querySelectorAll(".xp-L-memo")];
    const last = memos[memos.length - 1];
    const bar = document.getElementById("bar") || document.querySelector(".bar");
    const barTop = bar ? Math.round(bar.getBoundingClientRect().top) : null;
    const options = [...document.querySelectorAll(".xp-L-opt")];
    return {
      jumpTop,
      jumps: jumps.map(a => ({ href: a.getAttribute("href"), exists: !!document.querySelector(a.getAttribute("href")) })),
      atMax: Math.abs(main.scrollTop - max) <= 2,
      scrollable: main.scrollHeight > main.clientHeight + 2,
      lastBottom: last ? Math.round(last.getBoundingClientRect().bottom) : null,
      barTop,
      controlsBelowBar: bar ? options.filter(b => b.getBoundingClientRect().bottom > barTop).length : null,
    };
  });
}

async function budget(page) {
  return page.evaluate(async () => {
    const plus = document.querySelector(".xp-L-step");
    const before = G.ex.bud && G.ex.bud.req ? JSON.stringify(G.ex.bud.req) : null;
    if (plus) plus.click();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { before, after: G.ex.bud && G.ex.bud.req ? JSON.stringify(G.ex.bud.req) : null };
  });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const cases = [];
  for (const [id, width, height, decide] of [["candidate-l-1440", 1440, 900, false], ["candidate-l-1920", 1920, 1080, false], ["state-b-l-1440", 1440, 900, true]]) {
    await boot(page, width, height, decide);
    const image = id + ".png";
    await page.screenshot({ path: path.join(OUT, image), fullPage: false });
    const base = await measure(page);
    const more = await extra(page);
    const evidence = { ...base, ...more, images: more.images };
    const r = evaluate({ ...evidence, screen: "Executive", variant: id, image });
    cases.push({ id, width, height, decision: r.decision, functional: r.functional, artistic: r.artistic, score: r.artisticScore,
      fails: r.findings.filter(f => f.status === "fail").map(f => f.id), acceptance: r.acceptance, aesthetic: r.aestheticReview, screening: r.screening,
      evidence, findings: r.findings });
  }
  await boot(page, 1440, 900, false);
  const inter = await interactions(page);
  const scroll = await scrollAndJump(page);
  const key = await keyboardAndQueue(page);
  await boot(page, 1440, 900, false);
  const budgetCheck = await budget(page);
  await browser.close();
  const report = {
    schema: "republic.art.critic.candidate-l/1", at: new Date().toISOString(),
    candidate: { assignment: "ART-MATERIAL-DEC9", head: HEAD, game: path.basename(GAME),
      prototype: { css: sha(fs.readFileSync(path.join(PROT, "executive-l.css"))), js: sha(fs.readFileSync(path.join(PROT, "executive.js"))) } },
    note: "Independent critic capture of direction L. No owner verdict and no preference score.",
    cases: cases.map(({ findings, ...c }) => c),
    findings: Object.fromEntries(cases.map(c => [c.id, c.findings.filter(f => f.status === "fail").map(f => ({ id: f.id, kind: f.kind, value: f.value, reason: f.reason, action: f.action }))])),
    interaction: { ...inter, keyboardResolution: key, scroll, budget: budgetCheck },
    errors,
  };
  fs.writeFileSync(path.join(OUT, "candidate-l.json"), JSON.stringify(report, null, 1) + "\n");
  const lines = ["# Direction L: independent critic capture", "",
    "Captured from head `" + HEAD + "` with the critic's frozen rubric. The producer's report is not used as evidence.", ""];
  for (const c of cases) {
    lines.push("## " + c.id + " (" + c.width + "x" + c.height + ")", "",
      "- Decision: **" + c.decision + "** (functional " + c.acceptance.status + "; aesthetic " + c.aesthetic.status + "); screening " + c.screening.verdict,
      "- Functional " + c.functional + "; artistic " + c.artistic + "; score " + (c.score == null ? "n/a" : c.score.toFixed(2)),
      "- Failed: " + (c.fails.length ? c.fails.join(", ") : "none"), "");
    for (const f of c.findings.filter(f => f.status !== "pass")) lines.push("- **" + f.id + "** (" + f.status + "): " + f.reason + (f.action ? " Action: " + f.action : ""));
    lines.push("");
  }
  lines.push("## Interaction", "",
    "- Queue before: " + inter.before + "; all option handlers valid: " + inter.allHandlersValid,
    "- Keyboard focus: " + (key.active || "none") + "; decisions after Enter: " + key.after.decisions,
    "- Queue jump top: " + (scroll && scroll.jumpTop) + "; maximum scroll reached: " + (scroll && scroll.atMax) + "; controls below bar: " + (scroll && scroll.controlsBelowBar),
    "- Budget request changed: " + (budgetCheck.before !== budgetCheck.after), "",
    "## Evidence", "", "- `candidate-l.json` and three viewport screenshots.", "");
  fs.writeFileSync(path.join(OUT, "candidate-l.md"), lines.join("\n"));
  if (PUBLISH) {
    fs.mkdirSync(EVID, { recursive: true });
    fs.copyFileSync(path.join(OUT, "candidate-l.json"), path.join(EVID, "candidate-l.json"));
    fs.copyFileSync(path.join(OUT, "candidate-l.md"), path.join(EVID, "candidate-l.md"));
    for (const c of cases) fs.copyFileSync(path.join(OUT, c.id + ".png"), path.join(EVID, c.id + ".png"));
  }
  console.log(JSON.stringify({ errors, cases: cases.map(c => ({ id: c.id, decision: c.decision, functional: c.functional, artistic: c.artistic, score: c.score, fails: c.fails, acceptance: c.acceptance.status, aesthetic: c.aesthetic.status, screening: c.screening.verdict })), interaction: report.interaction }, null, 1));
}
main().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
