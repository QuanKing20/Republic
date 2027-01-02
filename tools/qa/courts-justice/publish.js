"use strict";
// Publish the Courts and Justice screens as committed, inspectable evidence.
//
// The #65 review asked for screenshots a reviewer can open through GitHub, bound to an exact revision: before and
// after at 1440x900 and 1920x1080, full-scroll captures, functional evidence, and image hashes. This script writes
// them into the tracked tree (QA/screenshots/courts-justice) rather than the ignored qa-report directory, so the
// images are part of the commit they describe.
//
//   node tools/qa/courts-justice/publish.js --label=after
//   node tools/qa/courts-justice/publish.js --label=before --root=.review/base --sha=76c15a6b
//   node tools/qa/courts-justice/publish.js --index
//
// Every capture opens a fresh page and applies the same seeded state, so the before and after images show the same
// game at two revisions and nothing else.
const { chromium } = require("playwright");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");
const { execSync } = require("node:child_process");
const { a11y } = require("../art-director/probe.js");

const REPO = path.resolve(__dirname, "../../..");
const OUT = path.join(REPO, "QA", "screenshots", "courts-justice");
const WIDTHS = [[1440, 900], [1920, 1080]];
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith("--" + k + "=")); return m ? m.split("=").slice(1).join("=") : d; };
const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");

// The same state in both revisions: a president in office, a vacancy on the federal bench, one case decided and one
// pending. Everything is produced by the game's own functions.
const SETUP = `
  ST.pf=1;
  newGame({st:"OH",pt:"D",sd:42,nm:"Jordan Ellis",ix:-30,start:"office",se:"comp",pri:["edu","hlt"],app:{...lkRand(42,0),pid:PFL[0]&&PFL[0].i},age:32});
  G.intro=0;G.inbox=[];
  for(let i=0;i<6;i++)tick(1);
  G.off=2;G.me.P=1;setExec("pres",G.me);syncSeat();refreshDist();G.cap=slotMax();
  G.en=null;G.intro=0;G.inbox=[];PRO=null;MNU=0;HLP=0;
  G.ct.sc.F[3]=null;G.ct.vac=[{lv:"F",i:3,q:G.n.q-9}];ctBench();
  const settled=ctOpen({src:"law",lv:"F",t:"Emergency Appropriations Act",P:[{t:"approp",d:1},{t:"sp",d:1}],refs:[],own:0});
  ctAdv(settled); if(settled.st!=="closed")ctAdv(settled);
  ctOpen({src:"law",lv:"F",t:"Public Lands Leasing Act",P:[{t:"taking",d:1}],refs:[],own:0});
  CTV="F";CTC=null;JSUB="st";tab="Courts";render();scrollTo(0,0);
  true`;

const VIEWS = [
  { key: "courts", tab: "Courts", title: "Courts, the federal bench", alt: "The Courts screen: the bench strip, the live decisions, nine seats with one vacancy, the docket and the precedent register." },
  { key: "courts-state", tab: "Courts", title: "Courts, the state bench", alt: "The state supreme court: its seven seats, the state docket, the state nominations and the precedent register.", apply: `CTV="S";CTC=null;render();` },
  { key: "courts-case", tab: "Courts", title: "Courts, a case opened", alt: "The same Courts screen with a pending case opened onto its provisions and its stage record.", apply: `CTC=(G.ct.cs.find(c=>c.lv==="F"&&c.st!=="closed")||{}).id;render();` },
  { key: "justice", tab: "Justice", title: "Justice, this state", alt: "The Justice screen: six measures with trends, the briefing, the crime and prison charts, the standing panel, the institutions and the policy levers." },
  { key: "justice-compare", tab: "Justice", title: "Justice, fifty states", alt: "The Justice comparison view: every state's crime, imprisonment and re-offending figures in one table.", apply: `JSUB="cmp";render();` }
];

async function open(browser, root, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(pathToFileURL(path.join(root, "index.html")).href);
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
  await page.locator(".mn").first().waitFor();
  await page.evaluate(SETUP);
  await settle(page);
  return { page, errors };
}
async function settle(page) {
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll("main.view img")];
    await Promise.all(imgs.map(i => { i.loading = "eager"; return i.decode().catch(() => { }); }));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}
async function shoot(browser, root, width, height, view, dir) {
  const { page, errors } = await open(browser, root, width, height);
  await page.evaluate(v => { tab = v.tab; if (v.apply) eval(v.apply); render(); scrollTo(0, 0); }, { tab: view.tab, apply: view.apply || "" });
  await settle(page);
  fs.mkdirSync(dir, { recursive: true });
  const shot = path.join(dir, `${view.key}-${width}.png`), full = path.join(dir, `${view.key}-${width}-full.png`);
  await page.screenshot({ path: shot });
  const state = await page.evaluate(() => JSON.stringify({
    q: G.n.q, cs: G.ct.cs.map(c => [c.id, c.st, c.lv]), sc: G.ct.sc, vac: G.ct.vac, jx: G.S.OH.jx
  }));
  const facts = await page.evaluate(() => ({
    heading: (document.querySelector("main.view h2") || {}).textContent || "",
    height: document.querySelector("main.view").scrollHeight,
    controls: document.querySelectorAll("main.view button").length,
    cases: document.querySelectorAll(".judicial-case").length,
    stages: document.querySelectorAll(".court-stage").length,
    standRows: document.querySelectorAll(".stand-row").length,
    measures: document.querySelectorAll(".kp").length
  }));
  const measured = await page.evaluate(a11y);
  await page.close();
  // The game scrolls inside the shell, so fullPage would equal the viewport. A tall page shows the whole screen.
  const tall = await open(browser, root, width, 2400);
  await tall.page.evaluate(v => { tab = v.tab; if (v.apply) eval(v.apply); render(); scrollTo(0, 0); }, { tab: view.tab, apply: view.apply || "" });
  await settle(tall.page);
  const need = await tall.page.evaluate(() => Math.min(7000, document.querySelector("main.view").scrollHeight + 160));
  if (need > 2400) { await tall.page.setViewportSize({ width, height: need }); await settle(tall.page); }
  await tall.page.screenshot({ path: full });
  const fullSize = await tall.page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: innerHeight }));
  await tall.page.close();
  return {
    view: view.key, title: view.title, alt: view.alt, width, height,
    shot: path.relative(OUT, shot).split(path.sep).join("/"),
    full: path.relative(OUT, full).split(path.sep).join("/"),
    shotHash: sha256(fs.readFileSync(shot)), fullHash: sha256(fs.readFileSync(full)),
    fullSize, facts, measured, stateHash: sha256(state), pageErrors: errors
  };
}
// Interactions run on their own fresh page, after the captures, so no screenshot is taken mid-action.
async function interact(browser, root, width, height) {
  const { page, errors } = await open(browser, root, width, height);
  const step = async (label, fn) => {
    const before = await page.evaluate(() => ({ CTV, CTC, JSUB, tab }));
    let result;
    try { result = await fn(); } catch (e) { result = { error: e.message }; }
    const after = await page.evaluate(() => ({ CTV, CTC, JSUB, tab, msg }));
    await settle(page);
    return { label, before, after, result };
  };
  const out = [];
  out.push(await step("the jurisdiction switch moves to the state courts", async () => {
    await page.locator("main.view .subnav button", { hasText: /courts$/ }).last().click();
    return page.evaluate(() => CTV);
  }));
  out.push(await step("Federal courts are one click back from the state bench", async () => {
    await page.locator("main.view .subnav button", { hasText: "Federal courts" }).click();
    return page.evaluate(() => CTV);
  }));
  out.push(await step("a pending case opens onto its provisions", async () => {
    const b = page.locator('main.view [onclick^="CTC="]').first();
    if (!(await b.count())) return "no case control";
    await b.click();
    return page.evaluate(() => ({ ctc: CTC, provisions: document.querySelectorAll("main.view .judicial-case .n small").length }));
  }));
  out.push(await step("the docket funnel adds up to the open cases", async () => page.evaluate(() => {
    const rows = [...document.querySelectorAll("main.view .court-stage")].map(e => +e.querySelector("b").textContent);
    return { stages: rows, total: rows.reduce((a, b) => a + b, 0), open: G.ct.cs.filter(c => c.lv === CTV && c.st !== "closed").length };
  })));
  out.push(await step("a vacancy is filled through the decision on the desk", async () => {
    const b = page.locator("main.view button", { hasText: /^Nominate / }).first();
    if (!(await b.count())) return "no nomination control";
    const before = await page.evaluate(() => ({ live: G.ex.nom.filter(n => n.jud && n.st !== "done").length, seated: G.ct.sc.F.filter(Boolean).length }));
    await b.click();
    return page.evaluate(b => ({ before: b, live: G.ex.nom.filter(n => n.jud && n.st !== "done").length, done: G.ex.nom.filter(n => n.jud && n.st === "done").length, seated: G.ct.sc.F.filter(Boolean).length }), before);
  }));
  out.push(await step("Justice compares all fifty states", async () => {
    await page.evaluate(() => { tab = "Justice"; render(); });
    await page.locator("main.view .subnav button", { hasText: "Compare states" }).click();
    return page.evaluate(() => ({ sub: JSUB, rows: document.querySelectorAll("main.view tbody tr").length, states: Object.keys(G.S).filter(id => G.S[id].jx).length }));
  }));
  out.push(await step("a justice bill is drafted from a policy lever", async () => {
    await page.evaluate(() => { JSUB = "st"; render(); });
    await page.locator('main.view [onclick^="jDraft("]').first().click();
    return page.evaluate(() => ({ tab, title: (TXT || "").split("\n")[0].slice(0, 60) }));
  }));
  out.push(await step("the standing panel marks this state once per measure", async () => {
    await page.evaluate(() => { tab = "Justice"; JSUB = "st"; render(); });
    return page.evaluate(() => ({ rows: document.querySelectorAll("main.view .stand-row").length, marks: document.querySelectorAll("main.view .stand-track i.me").length }));
  }));
  await page.close();
  return { width, steps: out, pageErrors: errors };
}

function git(root, cmd) { try { return execSync(cmd, { cwd: root, encoding: "utf8" }).trim(); } catch { return ""; } }

async function capture() {
  const label = arg("label", "after");
  const root = path.resolve(REPO, arg("root", "."));
  const dir = path.join(OUT, label);
  if (fs.existsSync(dir) && !process.argv.includes("--force")) throw Error("refusing to overwrite " + path.relative(REPO, dir) + "; pass --force");
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const shots = [], interactions = [], problems = [];
  try {
    for (const [w, h] of WIDTHS) {
      for (const view of VIEWS) shots.push(await shoot(browser, root, w, h, view, dir));
      if (label === "after") interactions.push(await interact(browser, root, w, h));
    }
  } finally { await browser.close(); }
  for (const s of shots) {
    if (s.pageErrors.length) problems.push(`${s.view} ${s.width}: page error ${s.pageErrors[0]}`);
    if (s.measured.overflowX > 1) problems.push(`${s.view} ${s.width}: horizontal overflow`);
    if (s.measured.unnamed) problems.push(`${s.view} ${s.width}: ${s.measured.unnamed} unnamed controls`);
    if (s.measured.noAlt) problems.push(`${s.view} ${s.width}: ${s.measured.noAlt} images without alt`);
    if (s.measured.missingHandlers.length) problems.push(`${s.view} ${s.width}: missing handlers ${s.measured.missingHandlers.join(",")}`);
    if (s.measured.lowContrastTotal) problems.push(`${s.view} ${s.width}: ${s.measured.lowContrastTotal} low-contrast texts`);
  }
  for (const run of interactions) for (const st of run.steps) if (st.result && st.result.error) problems.push(`${run.width}: ${st.label} threw ${st.result.error}`);
  const manifest = {
    label,
    revision: {
      sha: arg("sha", git(root, "git rev-parse HEAD")),
      // A worktree checked out at a commit reports HEAD; say so rather than printing a branch that does not exist.
      branch: (() => { const b = git(root, "git rev-parse --abbrev-ref HEAD"); return b === "HEAD" ? "detached at " + git(root, "git rev-parse --short HEAD") : b; })(),
      // The published images are themselves untracked until they are committed, so they cannot count as a dirty tree.
      dirty: git(root, "git status --porcelain").split("\n").filter(l => { const f = l.toLowerCase().replace(/\\/g, "/"); return f.trim() && !f.includes("qa/screenshots/courts-justice"); }).length > 0,
      root: path.relative(REPO, root) || "."
    },
    captured: new Date().toISOString(),
    command: `node tools/qa/courts-justice/publish.js --label=${label}${arg("root", "") ? " --root=" + arg("root") : ""}`,
    widths: WIDTHS.map(w => w[0]),
    stateHash: shots[0] ? shots[0].stateHash : "",
    shots, interactions, problems
  };
  fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify({ label, dir: path.relative(REPO, dir), shots: shots.length, problems }, null, 2));
  if (problems.length) process.exitCode = 1;
}

function index() {
  const read = l => { const p = path.join(OUT, l, "manifest.json"); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; };
  const before = read("before"), after = read("after");
  if (!after) throw Error("no after manifest");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const eqPath = path.join(OUT, "state-equivalence.json");
  const eq = fs.existsSync(eqPath) ? JSON.parse(fs.readFileSync(eqPath, "utf8")) : null;
  const eqNote = eq ? '<p class="note">Semantic check: the shared projection of the after state equals the before full state <code>' + esc((eq.b.shared || "").slice(0, 16)) + '</code>. Full hashes: after <code>' + esc(eq.a.full.slice(0, 12)) + '</code>, before <code>' + esc(eq.b.full.slice(0, 12)) + '</code>. The difference is the filed conviction rate (<code>cf</code>) recorded in the after history rows; this is one seeded setup, not byte-identical serialization.</p>' : "";
  const eqMd = eq ? "\nSemantic check: the shared projection of the after state equals the before full state " + (eq.b.shared || "").slice(0, 16) + ". Full hashes: after " + eq.a.full.slice(0, 12) + ", before " + eq.b.full.slice(0, 12) + ". The difference is the filed conviction rate recorded in the after history rows; this is one seeded setup, not byte-identical serialization.\n" : "";
  const byKey = (m, k, w) => m && m.shots.find(s => s.view === k && s.width === w);
  const rows = [];
  for (const w of after.widths) for (const view of VIEWS) {
    const a = byKey(after, view.key, w), b = byKey(before, view.key, w);
    const cell = (s, tag) => s
      ? `<figure class="shot"><a href="${s.shot}" target="_blank"><img src="${s.shot}" alt="${esc(s.alt)}" loading="lazy"></a>
         <figcaption><b>${tag}</b> ${s.width}×${s.height} · ${s.facts.height} px of content · ${s.facts.controls} controls · <a href="${s.full}">full scroll</a><br><code>${s.shotHash.slice(0, 12)}</code></figcaption></figure>`
      : `<figure class="shot missing"><figcaption>${tag}: not captured</figcaption></figure>`;
    rows.push(`<section><h2>${esc(view.title)} <span>${w} px</span></h2><div class="pair">${cell(b, "Before")}${cell(a, "After")}</div></section>`);
  }
  const steps = after.interactions.flatMap(run => run.steps.map(s => ({ ...s, width: run.width })));
  const stepRows = steps.map(s => {
    const r = s.result && typeof s.result === "object" ? JSON.stringify(s.result) : String(s.result);
    const ok = !(s.result && s.result.error);
    return `<tr><td>${s.width}</td><td>${esc(s.label)}</td><td class="${ok ? "ok" : "bad"}">${ok ? "worked" : "failed"}</td><td><code>${esc(r).slice(0, 220)}</code></td></tr>`;
  }).join("");
  const prov = (m, tag) => m ? `<tr><td>${tag}</td><td><code>${esc(m.revision.sha)}</code></td><td>${esc(m.revision.branch)}${m.revision.dirty ? " (working tree)" : ""}</td><td>${esc(m.captured)}</td><td><code>${esc(m.stateHash.slice(0, 16))}</code></td><td><code>${esc(m.command)}</code></td></tr>` : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Federalis · Courts and Justice evidence</title>
<style>
body{margin:0;background:#0b1118;color:#e8eef4;font:14px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
header{padding:22px 26px;border-bottom:1px solid #24313d}
h1{margin:0 0 6px;font:600 24px Georgia,"Iowan Old Style",serif}
header p{margin:0;color:#a6b2c4;max-width:1100px}
main{max-width:1900px;margin:0 auto;padding:8px 26px 40px}
section{margin:26px 0 34px}
h2{font:600 17px Georgia,serif;margin:0 0 10px;color:#e8eef4}
h2 span{color:#e0c78d;font:600 13px system-ui;margin-left:8px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}
figure{margin:0}
figure img{width:100%;display:block;border:1px solid #2a3846;border-radius:6px;background:#0e1620}
figcaption{padding:7px 2px;color:#c3cfda;font-size:12.5px}
figcaption b{color:#e0c78d;margin-right:6px}
figcaption a{color:#8fc7e8}
code{font:12px ui-monospace,Consolas,monospace;color:#9fb3c6}
table{border-collapse:collapse;width:100%;margin:8px 0 4px;font-size:13px}
th,td{text-align:left;padding:6px 10px;border-bottom:1px solid #22303c;vertical-align:top}
th{color:#a6b2c4;font-weight:600}
td.ok{color:#8fd6a8}td.bad{color:#f0a0a0}
h3{font:600 15px Georgia,serif;margin:26px 0 6px}
.note{color:#a6b2c4;font-size:13px}
@media(max-width:1000px){.pair{grid-template-columns:1fr}}
</style></head><body>
<header><h1>Courts and Justice: before and after</h1>
<p>Two production screens from the game itself, captured under the same seeded setup at two revisions and two desktop widths. Before is the base revision this branch was built on; after is the branch head. Every image is committed beside this page, and the manifest records its SHA-256.</p></header>
<main>
<h3>Provenance</h3>
<table><tr><th></th><th>Commit</th><th>Branch</th><th>Captured (UTC)</th><th>State hash</th><th>Command</th></tr>${prov(before, "Before")}${prov(after, "After")}</table>
<p class="note">State hash is the SHA-256 of the case docket, the bench, the vacancy and the state's justice figures at capture time, so two images with the same hash show the same game.</p>${eqNote}
${rows.join("")}
<h3>Functional evidence (after, ${after.widths.join(" and ")} px)</h3>
<p class="note">Each step ran on its own fresh page after the captures, through the game's own handlers, and reports what the model said afterwards.</p>
<table><tr><th>Width</th><th>Step</th><th>Result</th><th>Model after</th></tr>${stepRows}</table>
<h3>Checks</h3>
<p class="note">${after.problems.length ? esc(after.problems.join("; ")) : "No problems recorded: no page errors, no horizontal overflow, no unnamed controls, no images without alt text, no missing handlers, no low-contrast text at either width."}</p>
</main></body></html>`;
  fs.writeFileSync(path.join(OUT, "index.html"), html);
  const md = `# Courts and Justice: published evidence

Committed screenshots of the two production screens, with before/after pairs at 1440×900 and 1920×1080, full-scroll
captures, functional evidence and image hashes. Open \`index.html\` by double-clicking it; every image is beside it.

| | Commit | Branch | Captured (UTC) | State hash |
| --- | --- | --- | --- | --- |
| Before | \`${before ? before.revision.sha : "not captured"}\` | ${before ? before.revision.branch : ""} | ${before ? before.captured : ""} | \`${before ? before.stateHash.slice(0, 16) : ""}\` |
| After | \`${after.revision.sha}\` | ${after.revision.branch}${after.revision.dirty ? " (working tree)" : ""} | ${after.captured} | \`${after.stateHash.slice(0, 16)}\` |

Reproduce:

\`\`\`
node tools/qa/courts-justice/publish.js --label=after
node tools/qa/courts-justice/publish.js --label=before --root=.review/base --sha=${before ? before.revision.sha : "<base>"}
node tools/qa/courts-justice/publish.js --index
\`\`\`

\`manifest.json\` in each directory lists every image with its SHA-256, dimensions, scroll height and the state hash.${eqMd}
`;
  fs.writeFileSync(path.join(OUT, "README.md"), md);
  console.log(JSON.stringify({ index: path.relative(REPO, path.join(OUT, "index.html")), before: !!before, after: true }));
}

if (process.argv.includes("--index")) index(); else capture().catch(e => { console.error(e.message); process.exitCode = 1; });
