"use strict";
// Independent capture of Freebuff 1's direction K (ART-REFINE-DEC9). The critic reads the real game DOM, not the
// producer's report: the generic measure supplies actions, reach, type, images and layout facts; this script adds
// the sheet material, the two-column balance and duplicate-art inventory, then runs the frozen rubric.
//   node tools/qa/art-critic/candidate-k-evidence.js --game=/path/to/u1 [--publish]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { chromium } = require("playwright");
const { evaluate } = require("./rubric");
const { measure } = require("./dom-evidence");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const GAME = path.resolve(arg("game") || ROOT);
const PROT = path.join(GAME, "tools", "qa", "art-director", "prototypes");
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report", "art-critic", "candidate-k"));
const EVID = path.join(__dirname, "evidence");
const PUBLISH = process.argv.includes("--publish");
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
  await page.addScriptTag({ path: path.join(PROT, "executive.js") });
  const ok = await page.evaluate(() => window.EXPROTO.render("K"));
  if (!ok) throw new Error("direction K did not render");
  await settle(page);
}

async function extra(page) {
  return page.evaluate(() => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = c => rgb(c).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); })
      .reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
    const bgOf = el => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && !/rgba?\(0, 0, 0, 0\)|transparent/.test(b)) return b; n = n.parentElement; } return "rgb(0,0,0)"; };
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
    const vr = view.getBoundingClientRect();
    const sheet = view.querySelector(".xp-K-sheet"), mat = view.querySelector(".xp-K-mat");
    const s = sheet ? sheet.getBoundingClientRect() : null;
    const paper = sheet ? getComputedStyle(sheet).backgroundColor : null;
    const shell = bgOf(view.parentElement || document.body);
    const paperLum = paper ? lum(paper) : null, shellLum = shell ? lum(shell) : null;
    const b = sheet ? getComputedStyle(sheet) : null;
    const bw = b ? ["Top", "Right", "Bottom", "Left"].reduce((n, k) => n + (parseFloat(b["border" + k + "Width"]) || 0), 0) : 0;
    const bl = b && bw ? lum(b.borderTopColor) : null;
    const desk = view.querySelector(".xp-K-desk"), rail = view.querySelector(".xp-K-rail");
    const dh = desk ? desk.getBoundingClientRect().height : null, rh = rail ? rail.getBoundingClientRect().height : null;
    const all = [...document.querySelectorAll("img")].filter(i => visible(i) && i.getBoundingClientRect().width >= 24);
    const by = new Map();
    for (const i of all) {
      const src = i.getAttribute("src") || ""; if (!src) continue;
      const row = by.get(src) || { src, alt: i.getAttribute("alt") || "", places: [] };
      row.places.push(i.closest("main.view") ? "view" : "shell"); by.set(src, row);
    }
    return {
      surface: s ? { share: Math.min(1, Math.round((s.width * s.height) / (vr.width * vr.height) * 1000) / 1000),
        lumGap: paperLum != null && shellLum != null ? Math.round(Math.abs(paperLum - shellLum) * 100) / 100 : null,
        framed: !!(bw && bl != null && bl < paperLum - 0.25), paper, shell, edgeWidth: bw } : null,
      columnGap: dh && rh ? Math.round(Math.abs(dh - rh) / Math.max(dh, rh) * 1000) / 1000 : null,
      columns: dh && rh ? { desk: Math.round(dh), rail: Math.round(rh) } : null,
      duplicateArt: [...by.values()].filter(r => r.places.length > 1),
      minBodySize: 14,
      images: { visible: all.length, broken: all.filter(i => !i.complete || i.naturalWidth === 0).length },
    };
  });
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const cases = [];
  for (const [id, width, height, decide] of [["candidate-k-1440", 1440, 900, false], ["candidate-k-1920", 1920, 1080, false], ["state-b-1440", 1440, 900, true]]) {
    await boot(page, width, height, decide);
    const image = id + ".png";
    await page.screenshot({ path: path.join(OUT, image), fullPage: false });
    const base = await measure(page);
    const more = await extra(page);
    const evidence = { ...base, ...more, images: more.images };
    const r = evaluate({ ...evidence, screen: "Executive", variant: id, image });
    cases.push({ id, width, height, decision: r.decision, functional: r.functional, artistic: r.artistic, score: r.artisticScore,
      fails: r.findings.filter(f => f.status === "fail").map(f => f.id), acceptance: r.acceptance, screening: r.screening,
      evidence, findings: r.findings });
  }
  await browser.close();
  const report = {
    schema: "republic.art.critic.candidate-k/1", at: new Date().toISOString(),
    candidate: { assignment: "ART-REFINE-DEC9", head: "baf7caddb41b6659f4141e194957b7fb43497d9d", game: path.basename(GAME),
      prototype: { css: sha(fs.readFileSync(path.join(PROT, "executive.css"))), js: sha(fs.readFileSync(path.join(PROT, "executive.js"))) } },
    note: "Independent critic capture of direction K. No owner verdict. The producer's report is not used as evidence.",
    cases: cases.map(({ findings, ...c }) => c),
    findings: Object.fromEntries(cases.map(c => [c.id, c.findings.filter(f => f.status === "fail").map(f => ({ id: f.id, kind: f.kind, value: f.value, reason: f.reason, action: f.action }))])),
    errors,
  };
  fs.writeFileSync(path.join(OUT, "candidate-k.json"), JSON.stringify(report, null, 1) + "\n");
  const lines = ["# Direction K: independent critic capture", "",
    "Captured from head `baf7cad` with the critic's frozen rubric. The producer's report is not used as evidence.", ""];
  for (const c of cases) {
    lines.push("## " + c.id + " (" + c.width + "x" + c.height + ")", "",
      "- Decision: **" + c.decision + "** (" + c.acceptance.status + "); screening " + c.screening.verdict,
      "- Functional " + c.functional + "; artistic " + c.artistic + "; score " + (c.score == null ? "n/a" : c.score.toFixed(2)),
      "- Failed: " + (c.fails.length ? c.fails.join(", ") : "none"), "");
    for (const f of c.findings.filter(f => f.status !== "pass")) lines.push("- **" + f.id + "** (" + f.status + "): " + f.reason + (f.action ? " Action: " + f.action : ""));
    lines.push("");
  }
  lines.push("## Evidence", "", "- `candidate-k.json` and three viewport screenshots.", "");
  fs.writeFileSync(path.join(OUT, "candidate-k.md"), lines.join("\n"));
  if (PUBLISH) {
    fs.mkdirSync(EVID, { recursive: true });
    fs.copyFileSync(path.join(OUT, "candidate-k.json"), path.join(EVID, "candidate-k.json"));
    fs.copyFileSync(path.join(OUT, "candidate-k.md"), path.join(EVID, "candidate-k.md"));
    for (const c of cases) fs.copyFileSync(path.join(OUT, c.id + ".png"), path.join(EVID, c.id + ".png"));
  }
  console.log(JSON.stringify({ errors, cases: cases.map(c => ({ id: c.id, decision: c.decision, functional: c.functional, artistic: c.artistic, score: c.score, fails: c.fails, acceptance: c.acceptance.status, screening: c.screening.verdict })) }, null, 1));
}

main().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
