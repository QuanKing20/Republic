"use strict";
// Real captures for the family-aware pilot. Universal functional gates come from the existing critic; institutional
// fit comes from the workspace's own record, never from similarity to Executive L.
//   NODE_PATH=<playwright> node tools/qa/art-critic/institutional-capture.js [--reference=<L worktree>] [--publish]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { chromium } = require("playwright");
const { fresh, measure, applyVariant } = require("./dom-evidence");
const { evaluateInstitution, PILOT, L_REFERENCE } = require("./institutional-rubric");

const ROOT = path.join(__dirname, "..", "..", "..");
const EVID = path.join(__dirname, "evidence");
const OUT = path.join(ROOT, "qa-report", "art-critic", "institutional");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const REF = arg("reference") ? path.resolve(arg("reference")) : null;
const PUBLISH = process.argv.includes("--publish");
const SHA = p => p && fs.existsSync(p) ? crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex") : null;

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled([...document.images].map(i => i.decode()));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function familyEvidence(page) {
  return page.evaluate(() => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const text = (view.innerText || view.textContent || "").replace(/\s+/g, " ").trim();
    const low = text.toLowerCase();
    const classes = [...view.querySelectorAll("[class]")].map(e => String(e.className || "")).join(" ").toLowerCase();
    const count = re => (text.match(re) || []).length;
    const heads = [...view.querySelectorAll("h1,h2,h3,h4")].map(e => (e.innerText || e.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 24);
    const headText = heads.join(" ");
    const headCount = re => (headText.match(re) || []).length;
    const rowsWith = re => [...view.querySelectorAll("tr")].filter(tr => re.test(tr.innerText || "")).length;
    const itemsWith = re => [...view.querySelectorAll("li,p,tr,article")].filter(el => re.test(el.innerText || "")).length;
    // Structural evidence must come from the DOM, not from a word in the copy. A page that only says
    // "docket" or "cabinet" has no record; a page that renders a roster, a vote table or an edition has one.
    return {
      tab: view.dataset.screen || null,
      text: text.slice(0, 5000),
      headings: heads,
      headingFits: {
        Executive: headCount(/cabinet|executive|administration|orders? in force/gi),
        Legislature: headCount(/roll call|chamber|assembly|caucus|leadership|state house|legislature/gi),
        Courts: headCount(/docket|precedent|court|judicial|justices|bench|ruling/gi),
        News: headCount(/edition|masthead|headline|press|dispatch|poll|lede|front page/gi),
      },
      signals: {
        Executive: count(/cabinet|executive branch|state administration|orders in force/gi),
        Legislature: count(/roll call|assembly floor|caucus|leadership|state house/gi),
        Courts: count(/docket|precedent|judicial|the justices|bench/gi),
        News: count(/edition|masthead|headline|press|poll watch|lede/gi),
      },
      structural: {
        cabinet: /cabinet|admin-roster|secretar/.test(classes) ||
          (view.querySelectorAll("table tr").length >= 3 && /secretary|department|agency/i.test(low)),
        orders: /orders?[-_ ]?(in-force|grid|list|wrap)|order-row/.test(classes) ||
          (view.querySelectorAll("li,article").length >= 2 && /orders? in force/i.test(low)),
        rollcall: /roll-?call|vote-?record|floor/.test(classes) || rowsWith(/\b(yea|nay|present)\b/i) >= 2,
        docket: /docket/.test(classes) || (itemsWith(/\bv\.?\s/) >= 4 && /case no|docket/i.test(low)),
        bench: /judicial-bench|bench/.test(classes) || itemsWith(/justice/i) >= 3,
        edition: /press-edition|masthead|editorial-hero|press-front/.test(classes) ||
          (view.querySelectorAll("article").length >= 3 && /edition|masthead/i.test(low)),
      },
      counts: {
        articles: view.querySelectorAll("article").length,
        tables: view.querySelectorAll("table").length,
        tableRows: view.querySelectorAll("tr").length,
        details: view.querySelectorAll("details").length,
        lists: view.querySelectorAll("ul,ol").length,
        images: view.querySelectorAll("img").length,
        buttons: view.querySelectorAll("button").length,
      },
    };
  });
}

async function shot(page, id) {
  const full = path.join(OUT, "institutional-" + id + ".png");
  const crop = path.join(OUT, "institutional-" + id + "-view.png");
  await page.screenshot({ path: full });
  const view = page.locator("main.view");
  if (await view.count()) await view.screenshot({ path: crop });
  return { full, crop };
}

async function applyLStructure(page) {
  // A controlled L-shaped layout on a non-Executive workspace. This is the published L CSS and its structural
  // vocabulary, not a redesign of L and not a claim that the real L renderer can be dropped into another tab.
  await page.evaluate(() => {
    const v = document.querySelector("main.view") || document.querySelector(".view");
    v.innerHTML = `<div class="xp xp-L"><div class="xp-L-mat"><article class="xp-L-board">
      <header class="xp-L-mast"><div class="xp-L-titles"><p class="xp-L-kicker">Office of the President · Q3 2028</p>
      <h1>State of the administration</h1><p class="xp-L-byline"><b>Dana Whitfield</b> · President of the United States</p></div></header>
      <div class="xp-L-body"><main class="xp-L-desk"><header class="xp-L-deskhead"><div><small class="xp-L-overline">01 · On the desk</small><h3>Decisions on your desk</h3></div></header>
      <article class="xp-L-memo is-first"><div class="xp-L-folio"><span>Memorandum for the President</span><span>01 of 03</span></div>
      <header class="xp-L-mhead"><h3>Name your Secretary of Education</h3><p class="xp-L-due"><b class="xp-L-flag">Priority</b> Due in 1 quarter</p></header>
      <div class="xp-L-doc"><div class="xp-L-briefcol"><p class="xp-L-copy">Secretary of Education is without a confirmed head and run by acting officials. Each nominee needs confirmation by the Senate.</p>
      <div class="xp-L-choice"><button class="xp-L-opt">Let staff recommend and nominate</button><button class="xp-L-opt">Choose them myself</button></div></div>
      <aside class="xp-L-why"><span>Why it matters</span>Staff can recommend nominees most likely to be confirmed.</aside></div></article></main>
      <aside class="xp-L-rail"><nav class="xp-L-jumpwrap"><h3 class="xp-L-rubric">The queue <small>3</small></h3><ol class="xp-L-jumps"><li><a class="xp-L-jump">01 <b>Name your Secretary of Education</b></a></li><li><a class="xp-L-jump">02 <b>Celeste Patel proposes a rule</b></a></li><li><a class="xp-L-jump">03 <b>Budget season: FY2029</b></a></li></ol></nav>
      <section class="xp-L-cab"><h3 class="xp-L-rubric">The cabinet</h3><p class="xp-L-note">Education · Health · Transportation · Labor and Welfare · Housing · Commerce</p></section></aside></div>
    </article></div></div>`;
  });
}

async function capture(page, tab, id, variant, prepared = false) {
  if (!prepared) await fresh(page, tab);
  await settle(page);
  const image = await shot(page, id);
  const base = await measure(page);
  const fam = await familyEvidence(page);
  const evidence = { ...base, ...fam, tab, screen: tab, variant, id, image: path.relative(ROOT, image.full).split(path.sep).join("/"),
    viewImage: path.relative(ROOT, image.crop).split(path.sep).join("/") };
  const review = evaluateInstitution(evidence);
  return { id, tab, variant, width: base.viewport && base.viewport.width, height: base.viewport && base.viewport.height,
    image: evidence.image, viewImage: evidence.viewImage, decision: review.decision, reason: review.reason,
    universal: review.universal, institutional: review.institutional, signals: fam.signals, structural: fam.structural,
    headingFits: fam.headingFits, headings: fam.headings,
    counts: fam.counts, genericScore: base.genericScore, maxRepeat: base.maxRepeat, components: base.components,
    findings: review.findings, evidence };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
    args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const cases = [];
  for (const tab of PILOT) {
    for (const [w, h] of [[1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h });
      cases.push(await capture(page, tab, "institutional-" + tab.toLowerCase() + "-" + w, "actual"));
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await fresh(page, tab);
    await applyVariant(page, "generic");
    await settle(page);
    cases.push(await capture(page, tab, "institutional-" + tab.toLowerCase() + "-generic-1440", "generic", true));
  }

  const reference = { head: L_REFERENCE, path: REF, files: {}, rendered: false, reason: null };
  if (!REF) reference.reason = "No --reference worktree supplied; L comparison was skipped.";
  else {
    const css = path.join(REF, "tools", "qa", "art-director", "prototypes", "executive.css");
    const lcss = path.join(REF, "tools", "qa", "art-director", "prototypes", "executive-l.css");
    const js = path.join(REF, "tools", "qa", "art-director", "prototypes", "executive.js");
    reference.files = { executiveCss: SHA(css), executiveLcss: SHA(lcss), executiveJs: SHA(js) };
    for (const tab of ["Legislature", "Courts", "News"]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await fresh(page, tab);
      try {
        await page.addStyleTag({ path: css });
        await page.addStyleTag({ path: lcss });
        await applyLStructure(page);
        await settle(page);
        cases.push(await capture(page, tab, "institutional-" + tab.toLowerCase() + "-l-lookalike-1440", "l-lookalike", true));
      } catch (e) { reference.reason = e.message; }
    }
    reference.rendered = cases.some(c => c.variant === "l-lookalike");
  }

  await browser.close();
  const summary = {
    actual: cases.filter(c => c.variant === "actual").map(c => ({ id: c.id, tab: c.tab, decision: c.decision, family: c.institutional && c.institutional.status, failed: c.institutional && c.institutional.failed })),
    generic: cases.filter(c => c.variant === "generic").map(c => ({ id: c.id, tab: c.tab, decision: c.decision, family: c.institutional && c.institutional.status, failed: c.institutional && c.institutional.failed })),
    lookalike: cases.filter(c => c.variant === "l-lookalike").map(c => ({ id: c.id, tab: c.tab, decision: c.decision, family: c.institutional && c.institutional.status, failed: c.institutional && c.institutional.failed })),
  };
  const report = { schema: "republic.art.critic.institutional-capture/1", at: new Date().toISOString(), head: process.env.GITHUB_SHA || null,
    reference, errors, summary, cases: cases.map(({ evidence, ...c }) => ({ ...c, evidence: { genericScore: evidence.genericScore, maxRepeat: evidence.maxRepeat, components: evidence.components,
      articleCount: evidence.articleCount, narrative: evidence.narrative, controls: evidence.controls, actions: evidence.actions && evidence.actions.length,
      headingFits: evidence.headingFits, headings: evidence.headings } })) };
  fs.writeFileSync(path.join(OUT, "institutional-capture.json"), JSON.stringify(report, null, 1) + "\n");
  const lines = ["# Institutional critic pilot: real captures", "",
    "Universal functional gates are reported separately from institution-specific findings. L is the Executive reference only.", "",
    "| case | workspace | variant | decision | family | failed family criteria |", "| --- | --- | --- | --- | --- | --- |"];
  for (const c of cases) lines.push("| " + c.id + " | " + c.tab + " | " + c.variant + " | **" + c.decision + "** | " + (c.institutional && c.institutional.status) + " | " + ((c.institutional && c.institutional.failed) || []).join(", ") + " |");
  lines.push("", "Reference: `" + JSON.stringify(reference) + "`", "", "Errors: " + (errors.length ? errors.join("; ") : "none"), "");
  fs.writeFileSync(path.join(OUT, "institutional-capture.md"), lines.join("\n") + "\n");
  if (PUBLISH) {
    fs.mkdirSync(EVID, { recursive: true });
    fs.copyFileSync(path.join(OUT, "institutional-capture.json"), path.join(EVID, "institutional-capture.json"));
    fs.copyFileSync(path.join(OUT, "institutional-capture.md"), path.join(EVID, "institutional-capture.md"));
    for (const f of fs.readdirSync(OUT)) if (/^institutional-.*\.png$/.test(f)) fs.copyFileSync(path.join(OUT, f), path.join(EVID, f));
  }
  console.log(JSON.stringify({ errors, reference, summary }, null, 1));
}
main().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
