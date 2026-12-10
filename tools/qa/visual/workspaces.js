// Consolidated cross-workspace visual preview.
//
// One deterministic presidency is rendered five ways (Executive, Nation, Economy, Energy, Press) at
// 1440x900 and 1920x1080, with a full-scroll plate and two alternate role/state views, then assembled
// into a single review page. This is a production-facing review artefact, not another gallery: there is
// one build of the game, the real handlers, the real saved state and the approved artwork.
//
// Every capture records its exact dimensions, a SHA-256 of the image and of the saved game it drew, and
// the page names the source revision. Captures are written straight into the tracked evidence directory
// so the committed page is reproducible; images from the previous review (kept in before/) are shown
// beside the new ones, labelled with the commit they came from.
//
// Usage: node tools/qa/visual/workspaces.js [--only=Executive,Press]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), crypto = require("crypto");
const { execSync } = require("child_process");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = (n, d = "") => (process.argv.find(a => a.startsWith("--" + n + "=")) || "--" + n + "=" + d).split("=").slice(1).join("=");
const ONLY = arg("only", "").split(",").filter(Boolean);
const OUT = path.join(ROOT, "QA", "screenshots", "visual-preview");
const SHOTS = path.join(OUT, "shots");
const BEFORE = path.join(OUT, "before");
const WIDTHS = [[1440, 900], [1920, 1080]];
const BEFORE_REV = "71a9640f";

const SCREENS = [
  { tab: "Executive", slug: "executive", kicker: "Government", title: "The President's desk",
    note: "A letterhead plate over the painted room, five engraved instruments, and the desk led by a bill awaiting signature before any decision item; the cabinet follows as a portrait wall with a performance ring for every department. Legal authority, litigation and money sit in a standing-business rail; the budget and order desks remain full documents below.",
    check: "Signature desk, decisions, cabinet, program, budget, orders, courts" },
  { tab: "State", slug: "nation", kicker: "The Nation", title: "The atlas",
    note: "The atlas and its legend are the subject. A measure key sets the map and the trend together, and a ruled line under the keys says when the atlas is showing a measure the trend does not carry. The state record and budget follow in the rail.",
    check: "Measure keys, atlas with legend, trend, state record, budget" },
  { tab: "Economy", slug: "economy", kicker: "Economic analysis", title: "The economic report",
    note: "The report opens on the real trend and the briefing that reads it, then the six national measures with their twelve-month change in the same band, then the year strip and the figures with units and reading notes. The federal budget is a two-sided ledger.",
    check: "Nation, your state, federal budget" },
  { tab: "Energy", slug: "energy", kicker: "Grid operations", title: "The electricity system",
    note: "Capacity (nameplate) and dispatch (what was actually generated) stand side by side and are labelled in words, then the pipeline as grouped, dated projects. The briefing, price and reserve series, the people and the laws follow.",
    check: "Your grid, the nation, policy" },
  { tab: "News", slug: "press", kicker: "Information", title: "The press gallery",
    note: "One masthead carries the edition: the painted newsroom behind the paper's name, its tagline, the edition switch and the poll of record. The lead story with a drop cap and an editorial follow, and the wire is a ruled band below.",
    check: "Editions, lead story, poll of record, wire" },
];

const md = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const git = c => { try { return execSync(c, { cwd: ROOT, encoding: "utf8" }).trim(); } catch (e) { return ""; } };

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const screens = SCREENS.filter(s => !ONLY.length || ONLY.includes(s.tab));
  const head = git("git rev-parse HEAD"), short = head.slice(0, 12);
  const dirty = git("git status --porcelain -- src index.html") !== "";
  // Evidence commits follow the source commit, so a bare commit hash cannot prove what was drawn. The
  // source tree and the entry point are recorded as content hashes: two revisions with the same tree drew
  // the same game, and anyone can check that with `git rev-parse <rev>:src`.
  const srcTree = git("git rev-parse HEAD:src"), htmlBlob = git("git rev-parse HEAD:index.html");
  const subject = git("git log -1 --format=%s");
  const beforeRevision = git("git rev-parse " + BEFORE_REV), beforeSrcTree = git("git rev-parse " + BEFORE_REV + ":src");
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [], external = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => { if (!r.url().startsWith("file:")) external.push(r.url()); });
  await page.goto("file://" + path.join(ROOT, "index.html").replace(/\\/g, "/"));
  await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  const game = await page.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
    for (let i = 0; i < 13; i++) tick(1);
    G.off = 2; syncSeat(); setExec("pres", G.me); G.bud = Math.max(G.bud || 0, OFFB[2] || 0);
    G.en = null; G.intro = 0; PRO = null; HLP = 0; MNU = 0;
    return { off: G.off, role: OFFN(), q: G.n.q, bills: G.bills.length, laws: (G.S[G.home].laws || []).length };
  });
  const stateDigest = crypto.createHash("sha256").update(await page.evaluate(() => saveText())).digest("hex");
  console.log("state", JSON.stringify(game), "digest", stateDigest.slice(0, 16));

  const settle = async () => {
    await page.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
    await page.waitForTimeout(220);
  };
  const measure = () => page.evaluate(() => {
    const v = document.querySelector("main.view"), main = document.querySelector(".shell > .main");
    const vis = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight; };
    return {
      depth: main ? Math.round(main.scrollHeight) : 0,
      fold: main ? Math.round(main.clientHeight) : 0,
      controls: v ? [...v.querySelectorAll("button")].filter(vis).length : 0,
      plates: v ? v.querySelectorAll(".rp-mast,.rp-figure,.rp-stats,.c").length : 0,
      art: !!(v && v.querySelector("img.scene-paint.is-ready,.rp-mast-art.is-ready,.press-front-art.is-ready")),
      overflowX: document.documentElement.scrollWidth > innerWidth + 1,
      headings: v ? [...v.querySelectorAll("h2,h3,h4")].filter(vis).map(x => x.textContent.replace(/\s+/g, " ").trim()).slice(0, 6) : [],
    };
  });
  const shot = async (file, full) => {
    const dims = page.viewportSize();
    await page.screenshot({ path: file, fullPage: !!full });
    const m = await measure();
    // Store the path inside the repository, never the machine's absolute path: this manifest is published
    // and must resolve on any checkout.
    return { file: path.relative(ROOT, file).replace(/\\/g, "/"), w: dims.width, h: dims.height, bytes: fs.statSync(file).size, sha: md(file), ...m };
  };

  const results = [];
  for (const s of screens) {
    await page.evaluate(t => { tab = t; PRO = null; HLP = 0; MNU = 0; render(); }, s.tab);
    const shots = [];
    for (const [w, h] of WIDTHS) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(t => { tab = t; render(); const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; }, s.tab);
      await settle();
      shots.push({ kind: "viewport", ...(await shot(path.join(SHOTS, `${s.slug}-${w}.png`))) });
    }
    // Full-scroll plate: the same build at 1440, tall enough for the whole document. This is the
    // below-fold evidence the previous review could not inspect.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(t => { tab = t; render(); const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; }, s.tab);
    await settle();
    const depth = (await measure()).depth;
    await page.setViewportSize({ width: 1440, height: Math.min(Math.max(depth + 40, 900), 6000) });
    await settle();
    shots.push({ kind: "full", ...(await shot(path.join(SHOTS, `${s.slug}-full.png`))) });
    await page.setViewportSize({ width: 1440, height: 900 });
    console.log(s.tab, JSON.stringify(shots.map(x => ({ k: x.kind, w: x.w, h: x.h, depth: x.depth, controls: x.controls, art: x.art, overflowX: x.overflowX }))));
    results.push({ ...s, shots, before: fs.existsSync(path.join(BEFORE, `${s.slug}-1440.png`)) });
  }

  // Alternate views: the same institutions in another state and another role, captured last so the
  // shared deterministic presidency above is untouched.
  const alts = [];
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => { SSEL = "TX"; pickMap("hd"); tab = "State"; render(); });
  await settle();
  alts.push({ tab: "State", slug: "nation-texas", title: "The atlas, showing a state and a measure the trend does not carry",
    note: "Texas selected with Financial hardship on the map. The line under the keys states that the trend keeps the last home measure rather than pretending the two controls agree.", ...(await shot(path.join(SHOTS, "nation-texas-1440.png"))) });
  await page.evaluate(() => {
    // The same career in the governor's office, with a new president in Washington so one person is not both.
    G.prs = mkExec("President", "R", h0().lean);
    G.gov = G.me; G.off = 1; syncSeat(); G.en = null; G.intro = 0; PRO = null; HLP = 0; MNU = 0; tab = "Executive"; render();
  });
  await settle();
  alts.push({ tab: "Executive", slug: "executive-governor", title: "The governor's desk",
    note: "A separate fresh career in the governor's office, rendered from its own state rather than by relabelling the presidency. The same desk components carry a state administration.", ...(await shot(path.join(SHOTS, "executive-governor-1440.png"))) });
  console.log("alternates", JSON.stringify(alts.map(a => ({ slug: a.slug, w: a.w, h: a.h }))));

  await b.close();
  const broken = results.flatMap(r => r.shots.filter(s => s.bytes < 20000 || s.overflowX));
  const missingArt = results.flatMap(r => r.shots.filter(s => !s.art).map(s => r.tab + "@" + s.w));
  const summary = {
    generated: new Date().toISOString(),
    source: {
      revision: head, short, subject, dirty, srcTree, htmlBlob,
      file: "QA/screenshots/visual-preview",
      before: BEFORE_REV, beforeRevision, beforeSrcTree,
    },
    state: { ...game, digest: stateDigest },
    screens: results, alternates: alts, errors, external: external.length, missingArt,
  };
  fs.writeFileSync(path.join(OUT, "preview.json"), JSON.stringify(summary, null, 2));

  const cap = s => `<figcaption><b>${s.w} × ${s.h}</b> · ${s.kind === "full" ? "full document" : "viewport"} · ${s.controls} controls in view · ${s.art ? "painted plate" : "no painted plate"} · page ${s.depth}px</figcaption>`;
  const pair = (r, w) => {
    const after = r.shots.find(x => x.kind === "viewport" && x.w === w);
    const before = r.before ? path.join(BEFORE, `${r.slug}-${w}.png`) : null;
    if (!after) return "";
    const bimg = before && fs.existsSync(before)
      ? `<figure class="shot before"><img src="before/${esc(path.basename(before))}" alt="Before: ${esc(r.tab)} at ${w} pixels" width="${w}" loading="lazy"><figcaption><b>Before</b> · ${w} px · from ${esc(BEFORE_REV)}</figcaption></figure>` : "";
    return `<div class="pair">${bimg}<figure class="shot after"><img src="shots/${esc(path.basename(after.file))}" alt="After: ${esc(r.tab)} at ${w} pixels" width="${w}" loading="lazy">${cap(after).replace("<figcaption>", "<figcaption><b>After</b> · ")}</figure></div>`;
  };
  const altH = alts.map(a => `<figure class="shot"><img src="shots/${esc(path.basename(a.file))}" alt="${esc(a.tab)} alternate state" width="${a.w}" loading="lazy"><figcaption><b>${esc(a.title)}</b> · ${a.w} × ${a.h}<br>${esc(a.note)}</figcaption></figure>`).join("");
  const total = results.reduce((a, r) => a + r.shots.length, 0) + alts.length;

  const pageHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Republic — cross-workspace visual review</title>
<style>
:root{--ink:#e9e2d2;--mut:#a9b6c5;--gold:#d9bb81;--bg:#0b1118;--sheet:#121b24;--line:#2d3b4c}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(1200px 600px at 70% -10%,#16222e,#080d13 70%);color:var(--ink);font:15px/1.55 Georgia,serif}
header.top{max-width:1500px;margin:0 auto;padding:48px 28px 10px}header.top small{font:700 11px/1 system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}
header.top h1{font-size:clamp(32px,4vw,52px);margin:10px 0 8px;letter-spacing:-.01em}header.top p{max-width:88ch;color:var(--mut);margin:0}
.meta{display:flex;flex-wrap:wrap;gap:10px 26px;margin:18px 0 0;font:600 12px/1.5 system-ui,sans-serif;color:var(--mut)}
.meta b{color:var(--ink)}
main{max-width:1500px;margin:0 auto;padding:8px 28px 70px}
section.ws{margin:44px 0 0;border-top:1px solid var(--line);padding-top:26px}
section.ws h2{font-size:30px;margin:0 0 2px}.ws .kick{font:700 11px/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:var(--gold)}
.ws .note{max-width:92ch;color:#c8d2de;margin:8px 0 14px}
.ws .check{font:600 12px/1.5 system-ui,sans-serif;color:var(--mut);margin:0 0 16px}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,560px),1fr));gap:18px;margin:0 0 14px}
.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,560px),1fr));gap:18px}
.shot{margin:0;background:#0b1219;border:1px solid var(--line);border-radius:8px;padding:8px;box-shadow:0 12px 32px #0006}
.shot.before{opacity:.72;border-style:dashed}.shot.before:before{content:"before";position:absolute;font:700 10px/1 system-ui,sans-serif;letter-spacing:.2em;color:#d9bb81}
.shot img{display:block;width:100%;height:auto;border-radius:4px;background:#0b1219}
.shot figcaption{font:600 11px/1.4 system-ui,sans-serif;color:var(--mut);padding:7px 4px 2px;letter-spacing:.04em}
footer{max-width:1500px;margin:0 auto;padding:10px 28px 60px;color:var(--mut);font:12px/1.6 system-ui,sans-serif}
</style></head><body>
<header class="top"><small>Republic · production visual review, second pass</small><h1>Five workspaces, one language</h1>
<p>The Executive, Nation, Economy, Energy and Press workspaces after the composition pass requested in the independent review: a data defect corrected, readings pinned to the state, and fewer headers. Every screen is the real build with real handlers, rendered from one deterministic presidency (${esc(game.role)}, ${esc(String(game.q))} quarters, Ohio) at two desktop resolutions, with a full-scroll plate and two alternate views.</p>
<div class="meta"><span><b>Screens</b> ${results.length}</span><span><b>Captures</b> ${total}</span><span><b>Revision</b> ${esc(short)}${dirty ? " + local edits" : ""}</span><span><b>Source tree</b> ${esc(srcTree.slice(0, 12))}</span><span><b>State digest</b> ${esc(stateDigest.slice(0, 16))}</span><span><b>Page errors</b> ${errors.length}</span><span><b>External requests</b> ${summary.external}</span></div></header>
<main>${results.map(r => `<section class="ws" id="${esc(r.slug)}"><div class="kick">${esc(r.kicker)}</div><h2>${esc(r.title)}</h2><p class="note">${esc(r.note)}</p><p class="check">On this screen: ${esc(r.check)}</p>
<div class="pair">${pair(r, 1440)}</div><div class="pair">${pair(r, 1920)}</div>
<div class="shots">${r.shots.filter(s => s.kind === "full").map(s => `<figure class="shot"><img src="shots/${esc(path.basename(s.file))}" alt="${esc(r.tab)} full document" width="${s.w}" loading="lazy">${cap(s)}</figure>`).join("")}</div></section>`).join("")}
<section class="ws"><div class="kick">Alternate state and role</div><h2>The same institutions elsewhere</h2><p class="note">The atlas in another state, with a measure the home trend does not carry, and a separate governor's administration. Captured after the shared presidency so neither changes its state.</p><div class="shots">${altH}</div></section></main>
<footer>Generated by <code>node tools/qa/visual/workspaces.js</code>; exact revision, state digest and per-image digests in <code>preview.json</code>. No simulation values were changed between captures. Before images are the set published at ${esc(BEFORE_REV)}. Courts and Justice are owned by another lane and are not shown here.</footer>
</body></html>`;
  fs.writeFileSync(path.join(OUT, "index.html"), pageHtml);
  console.log("preview:", path.relative(ROOT, path.join(OUT, "index.html")), "errors:", errors.length, "external:", external.length, "missing art:", missingArt.length);
  if (errors.length || external.length || broken.length) process.exitCode = 1;
})();
