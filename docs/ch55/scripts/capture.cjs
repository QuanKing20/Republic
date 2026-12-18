"use strict";
// CH55 independent visual critic — capture actual extracted V8.4.1 package.
// No source, save or build changes. Requires local Playwright + pngjs via NODE_PATH.
// Usage: node docs/ch55/scripts/capture.cjs <extractedV841Root> <outDir>
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const { PNG } = require("pngjs");

const root = path.resolve(process.argv[2] || process.env.CH55_ROOT || "");
const out = path.resolve(process.argv[3] || path.join(__dirname, "..", "raw"));
if (!root || !fs.existsSync(path.join(root, "MANIFEST.json"))) {
  console.error("Usage: capture.cjs <extractedV841Root> <outDir>");
  process.exit(2);
}
const screensDir = path.join(out, "screens");
const contactDir = path.join(out, "contact");
const calibDir = path.join(out, "calibration");
for (const d of [screensDir, contactDir, calibDir]) fs.mkdirSync(d, { recursive: true });

const FILE_URL = pathToFileURL(path.join(root, "Game", "index.html")).href;
const TABS = [
  ["Office", "Office"], ["Stories", "Stories"], ["People", "People"], ["Elections", "Elections"],
  ["Legislature", "Chamber"], ["Draft", "Drafting"], ["Laws", "Laws"], ["Executive", "Executive"],
  ["Courts", "Courts"], ["Justice", "Justice"], ["State", "Nation"], ["Economy", "Economy"],
  ["Energy", "Energy"], ["News", "Press"], ["History", "History"]
];
const SPARSE = `
  newGame({st:"OH",pt:"D",sd:42,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
  G.intro=0; G.inbox=[]; G.off=0; syncSeat(); G.cap=4; MN.on=0; PRO=null; tab="Office"; render();
`;
const DENSE = `
  newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
  G.intro=0; G.inbox=[]; for(let i=0;i<13;i++) tick(1); G.en=null; G.off=1; syncSeat(); setExec("gov",G.me);
  G.cap=4; MN.on=0; PRO=null; tab="Office"; render();
`;
const FIXTURE = { sparse: SPARSE, dense: DENSE };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const log = { schema: "republic-ch55-capture/1", artifact: null, viewports: [], screens: [], interactions: [], creator: [], contactSheets: [], errors: [] };
try {
  const m = JSON.parse(fs.readFileSync(path.join(root, "MANIFEST.json"), "utf8"));
  log.artifact = { manifestSchema: m.schema, revision: m.revision, payloadHashes: Object.keys(m.sha256).length };
} catch (e) { log.errors.push("manifest read: " + e.message); }

async function shot(p, file, quality = 90) {
  await p.mouse.move(1438, 898).catch(() => {});
  await p.waitForTimeout(70);
  await p.screenshot({ path: file, type: "jpeg", quality, animations: "disabled" });
  return { file: path.relative(out, file).replace(/\\/g, "/"), sha256: sha(fs.readFileSync(file)), bytes: fs.statSync(file).size };
}
async function scrollMain(p, frac) {
  await p.evaluate(f => { const e = document.querySelector(".shell > .main"); if (e) e.scrollTop = Math.round((e.scrollHeight - e.clientHeight) * f); }, frac);
  await p.waitForTimeout(220);
}
function cropPng(src, dst, x, y, w, h) {
  const p = PNG.sync.read(fs.readFileSync(src)); const o = new PNG({ width: w, height: h });
  PNG.bitblt(p, o, x, y, w, h, 0, 0); fs.writeFileSync(dst, PNG.sync.write(o));
}
async function newPage(browser, width, height, dsf = 1, query = "") {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dsf, offline: true });
  p.setDefaultTimeout(3000);
  p.on("pageerror", e => log.errors.push(`pageerror ${width}x${height}${query}: ${e.message}`));
  p.on("console", m => { if (m.type() === "error") log.errors.push(`console ${width}x${height}${query}: ${m.text().slice(0, 180)}`); });
  p.on("request", r => { if (/^https?:/i.test(r.url())) log.errors.push(`remote request: ${r.url()}`); });
  await p.goto(FILE_URL + query);
  await p.waitForTimeout(350);
  return p;
}

(async () => {
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    // Natural title screen and creator (actual clicks).
    for (const [w, h] of [[1440, 900], [1920, 1080]]) {
      const p = await newPage(browser, w, h);
      const s = await shot(p, path.join(screensDir, `title-${w}.jpg`));
      const row = { viewport: [w, h], screen: "Main menu", file: s.file, sha256: s.sha256 };
      const c = await p.getByRole("button", { name: /New career/i }).first().click().then(() => p.waitForTimeout(900)).then(async () => {
        await p.locator('[aria-label="Choose portrait 1"]').click(); await p.waitForTimeout(300);
        return shot(p, path.join(screensDir, `creator-default-${w}.jpg`));
      });
      log.creator.push(row, { viewport: [w, h], screen: "Creator · Portrait (natural click)", file: c.file, sha256: c.sha256 });
      await p.close();
    }
    for (const variant of ["A", "B"]) {
      const p = await newPage(browser, 1440, 900, 1, `?ch42=${variant}`);
      await p.getByRole("button", { name: /New career/i }).first().click(); await p.waitForTimeout(900);
      await p.locator('[aria-label="Choose portrait 1"]').click(); await p.waitForTimeout(300);
      const c = await shot(p, path.join(screensDir, `creator-${variant}-1440.jpg`));
      log.creator.push({ viewport: [1440, 900], screen: `Creator ${variant} · Portrait`, file: c.file, sha256: c.sha256 });
      await p.close();
    }

    // Known CH51 defect at 200% emulation (720x450 CSS @ DSF2): actual V8.4.1 pixels.
    {
      const p = await newPage(browser, 720, 450, 2);
      await p.getByRole("button", { name: /New career/i }).first().click(); await p.waitForTimeout(900);
      await p.locator('[aria-label="Choose portrait 1"]').click(); await p.waitForTimeout(300);
      await p.evaluate(() => { const op = document.querySelector(".op"); if (op) op.scrollTop = op.scrollHeight; const pv = document.querySelector("#pv"); if (pv) pv.scrollTop = pv.scrollHeight; });
      await p.waitForTimeout(300);
      const full = await shot(p, path.join(calibDir, "creator-200pct-scrolled.jpg"), 92);
      const pngPath = path.join(calibDir, "creator-200pct-scrolled.png");
      await p.screenshot({ path: pngPath, type: "png", animations: "disabled" });
      cropPng(pngPath, path.join(calibDir, "crop-preview-200.png"), 990, 520, 450, 270);
      cropPng(pngPath, path.join(calibDir, "crop-nav-200.png"), 330, 665, 650, 110);
      const m = await p.evaluate(() => {
        const lab = [...document.querySelectorAll("#pv *")].find(e => e.children.length === 0 && /Profession/.test(e.textContent));
        const pv = document.querySelector("#pv");
        const navs = [...document.querySelectorAll(".op-route button")].map(b => ({ t: b.textContent.trim(), disabled: b.disabled, r: b.getBoundingClientRect().toJSON() }));
        const touch = [];
        for (let i = 0; i < navs.length; i++) for (let j = i + 1; j < navs.length; j++) if (navs[i].r.right > navs[j].r.left && navs[i].r.left < navs[j].r.right && navs[i].r.bottom > navs[j].r.top && navs[i].r.top < navs[j].r.bottom) touch.push([navs[i].t, navs[j].t]);
        return { viewportCss: [innerWidth, innerHeight], dpr: devicePixelRatio, pvScroll: pv ? [pv.scrollTop, pv.scrollHeight, pv.clientHeight] : null, pvTabindex: pv ? pv.getAttribute("tabindex") : null, professionBox: lab ? lab.getBoundingClientRect().toJSON() : null, navButtons: navs, touchingNavPairs: touch };
      });
      log.calibration = { knownCh51: { file: full.file, sha256: full.sha256, measure: m } };
      await p.close();
    }

    // All 15 tabs x 2 desktop sizes x sparse/dense, clicking the actual rail controls.
    for (const [w, h] of [[1440, 900], [1920, 1080]]) {
      log.viewports.push([w, h, 1]);
      for (const state of ["sparse", "dense"]) {
        const p = await newPage(browser, w, h);
        await p.evaluate(expr => { (0, eval)("(function(){" + expr + "})")(); }, FIXTURE[state]);
        await p.waitForTimeout(450);
        for (const [tabName, nav] of TABS) {
          await p.locator(`.rail [aria-label="${nav}"]`).click({ timeout: 2500 });
          await p.waitForTimeout(130);
          const info = await p.evaluate(() => {
            const v = document.querySelector("main.view"); const m = document.querySelector(".shell > .main");
            return { tab, screen: v ? v.getAttribute("data-screen") : null, mainH: m ? [m.scrollHeight, m.clientHeight] : null, text: v ? v.innerText.slice(0, 90).replace(/\s+/g, " ") : null };
          });
          const file = path.join(screensDir, `${state}-${w}-${tabName}.jpg`);
          const s = await shot(p, file);
          log.screens.push({ viewport: [w, h, 1], state, nav, screen: info.screen, tab: info.tab, mainH: info.mainH, firstText: info.text, file: s.file, sha256: s.sha256, bytes: s.bytes });
        }
        await p.close();
      }
    }

    // People OH42 duplicate calibration in actual rendered V8.4.1 (fresh state, seed 42).
    {
      for (const [w, h] of [[1440, 900], [1920, 1080]]) {
        const p = await newPage(browser, w, h);
        await p.evaluate(() => {
          newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
          G.intro = 0; G.inbox = []; G.off = 0; PCH = "SH"; PPF = "all"; PRF = "all"; PSORT = "role"; tab = "People"; PRO = null; MN.on = 0; render();
        });
        await p.waitForTimeout(350);
        await shot(p, path.join(calibDir, `people-OH42-${w}-top.jpg`));
        const cards = await p.evaluate(() => [...document.querySelectorAll(".person-card")].map((c, i) => ({ i, name: (c.querySelector(".person-name")?.innerText || c.innerText.split("\n")[0] || "").trim(), img: c.querySelector("img")?.getAttribute("src") || null, visibleText: c.innerText.replace(/\s+/g, " ").slice(0, 120) })));
        await scrollMain(p, 0.42); await shot(p, path.join(calibDir, `people-OH42-${w}-middle.jpg`));
        await scrollMain(p, 1); await shot(p, path.join(calibDir, `people-OH42-${w}-bottom.jpg`));
        fs.writeFileSync(path.join(calibDir, `people-OH42-${w}-cards.json`), JSON.stringify(cards, null, 2) + "\n");
        if (w === 1440) {
          const groups = {}; for (const c of cards) if (c.img) (groups[c.img] = groups[c.img] || []).push(c);
          const dups = Object.entries(groups).filter(([, v]) => v.length > 1);
          const loc = p.locator(".person-card");
          for (const [img, list] of dups) for (const c of list) {
            await loc.nth(c.i).scrollIntoViewIfNeeded(); await p.waitForTimeout(140);
            await loc.nth(c.i).screenshot({ path: path.join(calibDir, `card-${c.i}.jpg`), type: "jpeg", quality: 92 });
          }
          log.calibration = log.calibration || {};
          log.calibration.peopleOH42 = { exactImageDuplicateGroups: dups.map(([img, v]) => ({ img, cards: v.map(c => ({ i: c.i, name: c.name })) })), cards: cards.length };
        }
        await p.close();
      }
    }

    // Labeled multi-screen contact sheets, built from the actual captured screenshots.
    const tabs = TABS.map(t => t[0]);
    const sheets = [
      ["contact-sparse-1440.jpg", "V8.4.1 actual extracted ZIP · sparse State Representative · 1440x900", 1440, tabs.map(t => ({ label: t, file: path.join(screensDir, `sparse-1440-${t}.jpg`) }))],
      ["contact-dense-1440.jpg", "V8.4.1 actual extracted ZIP · dense Governor · 1440x900", 1440, tabs.map(t => ({ label: t, file: path.join(screensDir, `dense-1440-${t}.jpg`) }))],
      ["contact-sparse-1920.jpg", "V8.4.1 actual extracted ZIP · sparse State Representative · 1920x1080", 1920, tabs.map(t => ({ label: t, file: path.join(screensDir, `sparse-1920-${t}.jpg`) }))],
      ["contact-dense-1920.jpg", "V8.4.1 actual extracted ZIP · dense Governor · 1920x1080", 1920, tabs.map(t => ({ label: t, file: path.join(screensDir, `dense-1920-${t}.jpg`) }))]
    ];
    for (const [name, title, width, items] of sheets) {
      const cols = width === 1440 ? 4 : 4, cellW = width === 1440 ? 330 : 434, cellH = Math.round(cellW * 900 / 1440);
      const html = `<!doctype html><body style="margin:0;padding:18px;background:#101114;color:#eee;font:14px Arial"><h2 style="margin:0 0 12px">${title}</h2><div style="display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:10px">` +
        items.map(x => `<figure style="margin:0"><img src="data:image/jpeg;base64,${fs.readFileSync(x.file).toString("base64")}" style="width:${cellW}px;height:${cellH}px;display:block;border:1px solid #444"><figcaption style="padding:4px 0;font-weight:bold">${x.label}</figcaption></figure>`).join("") + `</div></body>`;
      const sp = await browser.newPage({ viewport: { width: cols * cellW + 60, height: 900 } });
      await sp.setContent(html); await sp.waitForTimeout(250);
      const dst = path.join(contactDir, name);
      const full = await sp.locator("body").screenshot({ path: dst, type: "jpeg", quality: 88 });
      log.contactSheets.push({ file: path.relative(out, dst).replace(/\\/g, "/"), sha256: sha(fs.readFileSync(dst)), bytes: fs.statSync(dst).size });
      await sp.close();
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(out, "capture.json"), JSON.stringify(log, null, 2) + "\n");
  console.log(JSON.stringify({ screens: log.screens.length, interactions: log.interactions.length, creator: log.creator.length, contactSheets: log.contactSheets.length, errors: log.errors.length }));
  if (log.errors.length) { console.log(log.errors.slice(0, 8)); process.exitCode = 1; }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
