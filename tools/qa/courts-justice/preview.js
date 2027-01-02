"use strict";
// Production preview for the Courts and Justice workspaces, captured from the real game at 1440 and 1920.
//
// The capture rules come from the #63 review of the prototype packer, which those defects invalidated:
//   * a fresh page and a freshly seeded state for every capture, so no candidate can be photographed after another's
//     action moved the model;
//   * captures and interaction checks on separate pages, so a screenshot is never taken mid-action;
//   * accessibility measured at each width, not once at the end;
//   * the output directory is immutable: an existing version is refused rather than overwritten.
//
// Run: node tools/qa/courts-justice/preview.js            (writes qa-report/courts-justice/v1)
//      FEDERALIS_CJ_VER=v2 node tools/qa/courts-justice/preview.js
const { chromium } = require("playwright"), fs = require("node:fs"), path = require("node:path"), { pathToFileURL } = require("node:url");
const { a11y } = require("../art-director/probe.js");
const root = path.resolve(__dirname, "../../..");
const VER = process.env.FEDERALIS_CJ_VER || "v1";
const OUT = path.join(root, "qa-report", "courts-justice", VER);
const URL = pathToFileURL(path.join(root, "index.html")).href;
const WIDTHS = [[1440, 900], [1920, 1080]];

// One deterministic state for both screens: a president in office, a bench with a vacancy to fill, a decided case and
// a pending one. Every value is produced by the game's own functions, so the screenshots show the game, not a mock.
const SETUP = `
  ST.pf=1;
  newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"office",se:"comp",pri:["edu","hlt"],app:{...lkRand(42,0),pid:PFL[0]&&PFL[0].i},age:32});
  G.intro=0;G.inbox=[];
  for(let i=0;i<6;i++)tick(1);
  // A quarter may have ended the term; the capture is of a sitting president, so the office is re-asserted after
  // the history is built rather than before it.
  G.off=2;G.me.P=1;setExec("pres",G.me);syncSeat();refreshDist();G.cap=slotMax();
  G.en=null;G.intro=0;G.inbox=[];PRO=null;MNU=0;HLP=0;
  G.ct.sc.F[3]=null;G.ct.vac=[{lv:"F",i:3,q:G.n.q-9}];ctBench();
  const settled=ctOpen({src:"law",lv:"F",t:"Emergency Appropriations Act",P:[{t:"approp",d:1},{t:"sp",d:1}],refs:[],own:0});
  ctAdv(settled); if(settled.st!=="closed")ctAdv(settled);
  ctOpen({src:"law",lv:"F",t:"Public Lands Leasing Act",P:[{t:"taking",d:1}],refs:[],own:0});
  CTV="F";CTC=null;JSUB="st";tab="Courts";render();scrollTo(0,0);
  true`;

async function open(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(URL);
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
  await page.locator(".mn").first().waitFor();
  await page.evaluate(SETUP);
  await settle(page);
  return { page, errors };
}
// Portraits are painted images: wait for decode, not for the request, or the first frame is nine empty frames.
async function settle(page) {
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll("main.view img")];
    await Promise.all(imgs.map(i => { i.loading = "eager"; return i.decode().catch(() => { }); }));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}
async function shoot(browser, width, height, screen) {
  const { page, errors } = await open(browser, width, height);
  await page.evaluate(s => { tab = s; render(); scrollTo(0, 0); }, screen);
  await settle(page);
  const dir = path.join(OUT, screen.toLowerCase());
  fs.mkdirSync(dir, { recursive: true });
  const shot = path.join(dir, `${width}.png`), full = path.join(dir, `${width}-full.png`);
  await page.screenshot({ path: shot });
  // The game scrolls inside the shell, not the document, so fullPage would equal the viewport. A second page with a
  // tall viewport shows the whole screen honestly instead of pretending to.
  const tall = await open(browser, width, 2400);
  await tall.page.evaluate(s => { tab = s; render(); scrollTo(0, 0); }, screen);
  await settle(tall.page);
  const need = await tall.page.evaluate(() => Math.min(6000, document.querySelector("main.view").scrollHeight + 160));
  if (need > 2400) { await tall.page.setViewportSize({ width, height: need }); await settle(tall.page); }
  await tall.page.screenshot({ path: full });
  await tall.page.close();
  const measured = await page.evaluate(a11y);
  const layout = await page.evaluate(() => {
    const v = document.querySelector("main.view"), r = v.getBoundingClientRect();
    return { height: v.scrollHeight, width: v.clientWidth, overflowX: Math.max(0, v.scrollWidth - v.clientWidth), left: r.left, right: r.right, docOverflow: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  const heading = await page.evaluate(() => (document.querySelector("main.view h2") || {}).textContent || "");
  await page.close();
  return { screen, width, shot: path.relative(OUT, shot), full: path.relative(OUT, full), heading, measured, layout, pageErrors: errors };
}
// Interactions run on their own fresh page: nothing here can move the state a screenshot was taken from.
async function interact(browser, width, height) {
  const { page, errors } = await open(browser, width, height);
  const step = async (label, fn) => {
    const before = await page.evaluate(() => ({ CTV, CTC, JSUB, tab }));
    let result;
    try { result = await fn(); } catch (e) { result = { error: e.message }; }
    const after = await page.evaluate(() => ({ CTV, CTC, JSUB, tab, msg }));
    await settle(page);
    return { label, before, after, result };
  };
  const out = [];
  out.push(await step("federal courts switch to the state courts", async () => {
    await page.locator('main.view .subnav button', { hasText: /courts$/ }).last().click();
    return page.evaluate(() => CTV);
  }));
  out.push(await step("a case opens onto its provisions", async () => {
    const b = page.locator('main.view [onclick^="CTC="]').first();
    if (!(await b.count())) return "no case";
    await b.click();
    return page.evaluate(() => ({ ctc: CTC, provisions: (document.querySelectorAll("main.view .judicial-case .n small").length) }));
  }));
  out.push(await step("the docket funnel reports the open cases", async () => page.evaluate(() => {
    const rows = [...document.querySelectorAll("main.view .court-stage")].map(e => +e.querySelector("b").textContent);
    return { stages: rows, total: rows.reduce((a, b) => a + b, 0), open: G.ct.cs.filter(c => c.lv === CTV && c.st !== "closed").length };
  })));
  out.push(await step("a nomination is made through the game's own handler", async () => {
    const b = page.locator('main.view [onclick^="xNom("]').first();
    if (!(await b.count())) return "no nomination";
    const id = await page.evaluate(() => { const m = document.querySelector('main.view [onclick^="xNom("]').getAttribute("onclick").match(/xNom\((\d+)/); return +m[1]; });
    await b.click();
    return page.evaluate(i => ({ st: (G.ex.nom.find(n => n.id === i) || {}).st, seated: G.ct.sc.F.filter(Boolean).length }), id);
  }));
  out.push(await step("justice compares all fifty states", async () => {
    await page.evaluate(() => { tab = "Justice"; render(); });
    await page.locator('main.view .subnav button', { hasText: "Compare states" }).click();
    return page.evaluate(() => ({ sub: JSUB, rows: document.querySelectorAll("main.view tbody tr").length, states: Object.keys(G.S).filter(id => G.S[id].jx).length }));
  }));
  out.push(await step("a justice bill is drafted from the policy lever", async () => {
    await page.evaluate(() => { JSUB = "st"; render(); });
    const b = page.locator('main.view [onclick^="jDraft("]').first();
    await b.click();
    return page.evaluate(() => ({ tab, title: (TXT || "").split("\n")[0].slice(0, 60) }));
  }));
  out.push(await step("the standing panel marks this state once per measure", async () => {
    await page.evaluate(() => { tab = "Justice"; JSUB = "st"; render(); });
    return page.evaluate(() => ({ rows: document.querySelectorAll("main.view .stand-row").length, marks: document.querySelectorAll("main.view .stand-track i.me").length }));
  }));
  await page.close();
  return { width, steps: out, pageErrors: errors };
}
(async () => {
  if (fs.existsSync(OUT)) throw Error("refusing to overwrite " + path.relative(root, OUT) + "; set FEDERALIS_CJ_VER to a new version");
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const shots = [], interactions = [], problems = [];
  try {
    for (const [w, h] of WIDTHS) {
      for (const screen of ["Courts", "Justice"]) shots.push(await shoot(browser, w, h, screen));
      interactions.push(await interact(browser, w, h));
    }
  } finally { await browser.close(); }
  for (const s of shots) {
    if (s.pageErrors.length) problems.push(`${s.screen} ${s.width}: page error ${s.pageErrors[0]}`);
    if (s.measured.overflowX > 1 || s.layout.overflowX > 1 || s.layout.docOverflow) problems.push(`${s.screen} ${s.width}: horizontal overflow`);
    if (s.measured.unnamed) problems.push(`${s.screen} ${s.width}: ${s.measured.unnamed} unnamed controls`);
    if (s.measured.noAlt) problems.push(`${s.screen} ${s.width}: ${s.measured.noAlt} images without alt`);
    if (s.measured.missingHandlers.length) problems.push(`${s.screen} ${s.width}: missing handlers ${s.measured.missingHandlers.join(",")}`);
    if (s.measured.lowContrastTotal) problems.push(`${s.screen} ${s.width}: ${s.measured.lowContrastTotal} low-contrast texts (${JSON.stringify(s.measured.lowContrast.slice(0, 3))})`);
    if (s.measured.focusable < 4) problems.push(`${s.screen} ${s.width}: only ${s.measured.focusable} focusable controls`);
  }
  for (const run of interactions) for (const st of run.steps) {
    if (st.result && st.result.error) problems.push(`${run.width}: ${st.label} threw ${st.result.error}`);
  }
  const report = { version: VER, generated: new Date().toISOString(), widths: WIDTHS.map(w => w[0]), shots, interactions, problems };
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
  const tile = s => `<figure><a href="${s.shot}" target="_blank"><img src="${s.shot}" alt="${s.screen} at ${s.width} px" loading="lazy"></a><figcaption><b>${s.screen}</b> <span>${s.width} × ${s.width === 1440 ? 900 : 1080}</span> <small>${s.layout.height} px tall · ${s.measured.controls} controls · ${s.measured.lowContrastTotal} contrast notes</small></figcaption></figure>`;
  fs.writeFileSync(path.join(OUT, "preview.html"), `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Federalis · Courts and Justice</title>
<style>body{margin:0;background:#0b1118;color:#e8eef4;font:14px/1.5 system-ui,sans-serif}header{padding:18px 24px;border-bottom:1px solid #24313d}h1{margin:0 0 4px;font:600 22px Georgia,serif}header p{margin:0;color:#a6b2c4}
main{display:grid;grid-template-columns:1fr 1fr;gap:18px;padding:20px 24px;max-width:1800px;margin:0 auto}figure{margin:0}figure img{width:100%;display:block;border:1px solid #2a3846;border-radius:6px;background:#0e1620}figcaption{padding:8px 2px;color:#c3cfda}figcaption span{color:#e0c78d;font-weight:600;margin-left:6px}figcaption small{display:block;color:#8fa2b3}
@media(max-width:900px){main{grid-template-columns:1fr}}</style></head><body>
<header><h1>Courts and Justice, in the game</h1><p>Production screens from <code>src/govui.js</code> and <code>src/justui.js</code>, freshly seeded and captured at two desktop widths. ${problems.length ? problems.length + " problem(s) recorded" : "No problems recorded"}.</p></header>
<main>${shots.filter(s => s.width === 1440).map(tile).join("")}</main></body></html>`);
  console.log(JSON.stringify({ out: path.relative(root, OUT), shots: shots.length, problems }, null, 2));
  if (problems.length) process.exitCode = 1;
})();
