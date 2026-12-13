"use strict";
// COURTS-GRAPHICS-CLOSURE.
//
//   node tools/qa/art-director/courts-visual.js --variants=tools/qa/art-director/courts-variants \
//        --out=QA/screenshots/courts-visual [--widths=1280,1440,1920,2560] [--only=courts-federal,justice]
//
// What this answers, in order:
//
//   1. what does the shipped Courts and Justice screen look like at each desktop width, in Chromium;
//   2. does each CSS direction change the render at all (an overlay that changes no pixel is reported, not ranked);
//   3. does the direction break the layout: sideways overflow, a control pushed off the canvas, a button that
//      overlaps another, truncated text, a target too small to click, text under the AA contrast floor, an
//      unnamed control, an `onclick` that names nothing, or artwork drawn far above its own pixel size;
//   4. what does the repository's rubric measure (features.js vector, criteria.js typography, subject relevance and
//      institutional identity), so two directions can be compared on numbers rather than adjectives.
//
// Everything is a render of the candidate tree as it ships. The overlay is injected into a fresh page and thrown
// away: no stylesheet, asset or game file is edited by this script. The captures and the numbers are written to one
// JSON record, and tests/courts-visual.test.js re-reads that record and the PNGs it names.

const fs = require("fs"), path = require("path"), crypto = require("crypto"), os = require("os"), { execSync } = require("child_process");
const { features } = require("./features");
const C = require("./criteria");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const stage = m => process.stderr.write("[courts " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");
const git = (...a) => { try { return execSync("git " + a.join(" "), { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch (e) { return null; } };

const WIDTHS = { 1280: 800, 1440: 900, 1920: 1080, 2560: 1440 };

// The four workspaces a review of this lane is about. Each one is the shipped screen, reached through the game's own
// controls, so an overlay is judged on the page a player sees and not on a mock.
const SCREENS = [
  { id: "courts-federal", tab: "Courts", sub: "F", label: "Courts · federal bench" },
  { id: "courts-state", tab: "Courts", sub: "S", label: "Courts · home-state bench" },
  { id: "justice-state", tab: "Justice", sub: "st", label: "Justice · your state" },
  { id: "justice-compare", tab: "Justice", sub: "cmp", label: "Justice · fifty states" },
];

// One deterministic game state for every capture. It is the same fixture the Courts contract tests use, plus a
// docket built through the model's own constructors so the screen has cases at four stages, a vacancy and precedent.
const FIXTURE = (screen) => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
  const draw = render; render = function () {};
  for (let i = 0; i < 16; i++) tick(1);
  render = draw;
  G.en = null; PRO = null; HLP = 0; MNU = 0;
  G.off = 2; syncSeat(); setExec("pres", G.me);
  // The career gives a real budget and real institutions; the docket is then built outright, because a docket drawn
  // from sixteen random quarters is a different screen on every run and a review needs one repeated page. Every case
  // still comes from ctOpen, every vacancy from the bench array, and every nomination from ctNom, so the names,
  // provisions, claims and candidates are the game's own. A scenario only changes how much of each there is.
  const SC = {
    standard: { open: 5, closed: 2, prec: 3, vacF: 1, vacS: 0, nom: 1 },
    crowded: { open: 22, closed: 9, prec: 6, vacF: 2, vacS: 1, nom: 3 },
    longnames: { open: 5, closed: 2, prec: 3, vacF: 1, vacS: 0, nom: 1, long: 1 },
    vacancies: { open: 6, closed: 2, prec: 3, vacF: 3, vacS: 1, nom: 3 },
    largebench: { open: 8, closed: 3, prec: 3, vacF: 0, vacS: 0, nom: 0, bigF: 13 },
    divided: { open: 10, closed: 4, prec: 4, vacF: 1, vacS: 0, nom: 2, split: 1 },
  };
  const sc = SC[screen.scenario || "standard"] || SC.standard;
  G.ct.cs = []; G.ct.pr = []; G.ct.vac = [];
  G.ex.nom = (G.ex.nom || []).filter(n => !n.jud);
  const TITLES = ["Geothermal Leasing Act", "Emergency Powers Review", "Interstate Licensing Act", "Sentencing Standards Act",
    "Diversion Funding Act", "Reapportionment Review", "Rent Stabilization Act", "Clean Water Permitting Act",
    "Public Sector Bargaining Act", "School Funding Equalization Act", "Firearms Storage Act", "Data Privacy Act",
    "Election Audit Act", "Transit Funding Act", "Pharmacy Pricing Act", "Wetlands Protection Act",
    "Campus Speech Act", "Minimum Wage Act", "Right to Repair Act", "Emergency Shelter Act",
    "Ballot Access Act", "Custody Standards Act", "Utility Rate Act", "Home Schooling Act"];
  const LONG_TITLES = ["Emergency Supplemental Appropriations and Border Enforcement Reconciliation Act of 2033",
    "Omnibus Permitting Reform and Environmental Review Streamlining Amendments Act",
    "National Emergency Powers Limitation and Congressional Notification Act",
    "Interstate Commerce and Professional Licensing Reciprocity Modernization Act"];
  const LONG_NAMES = ["The Association of Independent Telecommunications Providers of the Great Lakes Region v. United States",
    "Whitfield-Rosenbaum v. State of Ohio Department of Administrative Services",
    "Consolidated Freight Carriers of North America v. United States Department of Transportation",
    "The Central States Municipal Employees Retirement System v. United States"];
  const JUSTICES = ["Alexandria Konstantinopoulos-Reyes", "Bartholomew Fitzwilliam Ashcombe", "Clementine Okonkwo-Whitmore",
    "Demetrius van der Berg", "Evangeline Marisol Quintanilla", "Frederick Augustus Pemberton", "Gwendolyn Achterberg-Osei"];
  const CLAIMS = ["taking", "ultra", "commerce", "dueproc", "eqprot", "fed", "approp"];
  const STAGES = ["inj", "trial", "appeal"];
  const SUB = {
    inj: "a regulation that takes the value of private property without compensation",
    trial: "an order moving funds without an appropriation from the legislature",
    appeal: "a rule that burdens trade between the states without a clear federal purpose",
  };
  const made = [];
  for (let i = 0; i < sc.open; i++) {
    const lv = i % 2 ? "S" : "F";
    const t = sc.long ? LONG_TITLES[i % LONG_TITLES.length] : TITLES[i % TITLES.length];
    const c = ctOpen({ src: "law", lv, t, P: [{ t: "jus", d: 1 }], refs: [], sp: 0, par: 0, claim: CLAIMS[i % CLAIMS.length] });
    if (!c) continue;
    const st = STAGES[i % STAGES.length];
    c.sub = SUB[st]; c.st = st; c.due = G.n.q + (st === "inj" ? 1 : st === "trial" ? 2 : 3);
    c.hist = [{ tier: st === "inj" ? 0 : 1, k: st === "inj" ? "Preliminary injunction" : "Appeals ruling", inv: st === "inj" ? [0] : [],
      vt: [{ d: c.provs[0].desc.slice(0, 70), y: st === "inj" ? 1 : 2, n: st === "inj" ? 0 : 1 }] }];
    if (sc.long) c.nm = LONG_NAMES[i % LONG_NAMES.length];
    made.push(c);
  }
  // Two decided cases and a doctrine register, stated rather than simulated, so the panel has a record to lay out.
  for (let i = 0; i < sc.closed; i++) {
    const lv = i % 2 ? "S" : "F";
    const c = ctOpen({ src: "law", lv, t: TITLES[(i + 7) % TITLES.length], P: [{ t: "jus", d: 1 }], refs: [], sp: 1, par: 0,
      claim: CLAIMS[(i + 3) % CLAIMS.length] });
    if (!c) continue;
    const res = i % 3 === 1 ? "struck" : "upheld";
    const v = lv === "F" ? (res === "struck" ? "5–4" : "6–3") : (res === "struck" ? "4–3" : "5–2");
    c.st = "closed"; c.res = res; c.end = G.n.q - 1; c.inv = res === "struck" ? [0] : [];
    c.hist = [{ tier: 2, k: "Supreme Court ruling", inv: c.inv, vt: [{ d: c.provs[0].desc.slice(0, 70), y: +v.split("–")[0], n: +v.split("–")[1] }] }];
    c.nm = lv === "F" ? c.nm : "State of Ohio v. " + (c.pl || "the Republic");
  }
  for (let i = 0; i < sc.prec; i++) {
    const lv = i % 2 ? "S" : "F";
    G.ct.pr.push({ claim: CLAIMS[i % CLAIMS.length], lv, dir: i % 2 ? "upheld" : "struck",
      t: TITLES[(i + 11) % TITLES.length], q: G.n.q - 4 - i * 2, tier: i % 3 === 2 ? 1 : 2,
      v: lv === "F" ? (i % 2 ? "6–3" : "5–4") : (i % 2 ? "5–2" : "4–3") });
  }
  // Vacancies, taken from the bench itself, so the bench renders the holes the game would render.
  for (let k = 0; k < (sc.vacF || 0); k++) {
    const i2 = 1 + k * 2;
    if (G.ct.sc.F[i2] !== undefined && G.ct.sc.F[i2] !== null) { G.ct.sc.F[i2] = null; G.ct.vac.push({ lv: "F", i: i2, q: G.n.q - 9 + k }); }
  }
  for (let k = 0; k < (sc.vacS || 0); k++) {
    const i2 = 2 + k * 2;
    if (G.ct.sc.S[i2] !== undefined && G.ct.sc.S[i2] !== null) { G.ct.sc.S[i2] = null; G.ct.vac.push({ lv: "S", i: i2, q: G.n.q - 8 + k }); }
  }
  // A large bench: extra seats filled with sitting people, so the strip has to lay out thirteen cards rather than nine.
  if (sc.bigF) {
    const need = sc.bigF - G.ct.sc.F.filter(Boolean).length;
    const donors = (G.ct.sc.S || []).filter(Boolean).slice(0, Math.max(0, need));
    for (const id of donors) G.ct.sc.F.push(id);
  }
  // A divided court: order the bench by philosophy, so the chief and the median sit where a 5–4 court puts them.
  if (sc.split) {
    const ids = G.ct.sc.F.filter(Boolean).slice().sort((a, b) => (who(a).ph || 0) - (who(b).ph || 0));
    G.ct.sc.F = ids.concat(G.ct.sc.F.filter(x => !x));
  }
  if (sc.long) {
    let n = 0;
    for (const lv of ["F", "S"]) for (const id of (G.ct.sc[lv] || [])) if (id && who(id)) who(id).nm = JUSTICES[n++ % JUSTICES.length];
    G.me.nm = "Alexandria Konstantinopoulos-Reyes";
  }
  try { ctBench(); } catch (e) { }
  // Nominations the game made on its own, plus the ones this scenario asks for, all through ctNom.
  G.post = [];
  const wanted = Math.min(sc.nom || 0, G.ct.vac.length);
  for (let k = 0; k < wanted; k++) { try { ctNom(G.ct.vac[k].lv, G.ct.vac[k]); } catch (e) { } }
  G.post = []; G.inbox = []; G.en = null;
  if (screen.id.startsWith("courts")) { CTV = screen.sub; CTC = null; tab = "Courts"; }
  else { JSUB = screen.sub; tab = "Justice"; }
  render();
  return { scenario: screen.scenario || "standard", tab, q: G.n.q, cases: G.ct.cs.length,
    open: G.ct.cs.filter(c => c.st !== "closed").length, pr: G.ct.pr.length,
    benchF: G.ct.sc.F.filter(Boolean).length, benchS: G.ct.sc.S.filter(Boolean).length,
    vacancies: G.ct.vac.length, nominations: G.ex.nom.filter(n => n.jud).length, made: made.length };
};

/** What the studio reads back from the page: layout defects a picture would not name, plus the rubric's channels. */
function inspect() {
  const view = document.querySelector("main.view") || document.querySelector("main");
  const vw = window.innerWidth, vh = window.innerHeight;
  const out = { viewport: [vw, vh], defects: {}, a11y: {}, layout: {} };
  const lum = c => {
    const [r, g, b] = (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number).map(v => {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const bgOf = el => {
    let n = el;
    while (n && n !== document.documentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const m = c && c.match(/^rgba?\(([^)]+)\)$/);
      const p = m ? m[1].split(",").map(Number) : null;
      const alpha = p && p.length === 4 ? p[3] : 1;
      if (p && alpha >= 0.85) return c;
      n = n.parentElement;
    }
    return "rgb(11,16,21)";
  };
  const visible = el => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05 && r.width > 0 && r.height > 0;
  };
  const nameOf = el => (el.textContent || "").trim().slice(0, 48).replace(/\s+/g, " ") || el.getAttribute("aria-label") || el.tagName.toLowerCase();
  const add = (k, sample) => { (out.defects[k] = out.defects[k] || []).push(sample); };

  // 1. the page must not scroll sideways
  const dxDoc = document.documentElement.scrollWidth - vw, dxView = view ? view.scrollWidth - view.clientWidth : 0;
  if (dxDoc > 1) add("sidewaysOverflow", { pixels: dxDoc, where: "document" });
  if (dxView > 1) add("sidewaysOverflow", { pixels: dxView, where: "main.view" });

  // 2. nothing a player must read or press may leave the canvas
  if (view) for (const el of view.querySelectorAll("*")) {
    if (!visible(el) || el.closest("details:not([open])")) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.position === "fixed") continue;
    const hiddenByAncestor = el.parentElement && getComputedStyle(el.parentElement).overflowX === "hidden";
    if (r.right > vw + 1 && !hiddenByAncestor && el.children.length === 0) add("offCanvas", { text: nameOf(el), right: Math.round(r.right), viewport: vw });
    if (r.left < -1 && el.children.length === 0) add("offCanvas", { text: nameOf(el), left: Math.round(r.left) });
  }

  // 3. text that is silently cut off: a single line wider than its own box, with no way to read the rest
  if (view) for (const el of view.querySelectorAll("h2,h3,h4,p,small,b,span,td,th,li,figcaption,time,dd,dt")) {
    if (!visible(el) || el.children.length) continue;
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(cs.overflowX) && el.clientWidth > 0)
      add("clippedText", { text: nameOf(el), box: el.clientWidth, text_: el.scrollWidth });
  }

  // 4. a control too small to hit
  if (view) for (const el of view.querySelectorAll("button,a[href]")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 24 || r.width < 24) add("smallTarget", { text: nameOf(el), size: [Math.round(r.width), Math.round(r.height)] });
  }

  // 5. two controls drawn on top of one another
  if (view) {
    const boxes = [...view.querySelectorAll("button,a[href]")].filter(visible).map(el => ({ el, r: el.getBoundingClientRect() }));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].r, b = boxes[j].r;
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 2 && oy > 2 && (ox * oy) / Math.min(a.width * a.height, b.width * b.height) > 0.2)
        add("overlappingControls", { a: nameOf(boxes[i].el), b: nameOf(boxes[j].el) });
    }
  }

  // 6. contrast, at the size it is actually set
  if (view) for (const el of view.querySelectorAll("h1,h2,h3,h4,p,small,b,span,td,th,li,dt,dd,figcaption,time,em,strong")) {
    const t = (el.textContent || "").trim();
    if (t.length < 3 || el.children.length || !visible(el)) continue;
    const cs = getComputedStyle(el), a = lum(cs.color), b = lum(bgOf(el));
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.7 && +cs.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5)) add("lowContrast", { text: t.slice(0, 40), ratio: +ratio.toFixed(2), tag: el.tagName.toLowerCase(), cls: String(el.className || "").slice(0, 34), size: +parseFloat(cs.fontSize).toFixed(1) });
  }

  // 7. controls that announce nothing, or name a handler that does not exist
  if (view) {
    const unnamed = [...view.querySelectorAll("button,a[href],select,input")].filter(el => visible(el) && !(el.textContent || "").trim() && !el.getAttribute("aria-label") && !el.getAttribute("title") && !(el.id && view.querySelector('label[for="' + el.id + '"]')));
    for (const el of unnamed) add("unnamedControl", { tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 40) });
    const missing = new Set();
    for (const el of view.querySelectorAll("[onclick]")) {
      const fn = (el.getAttribute("onclick").match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1];
      if (fn) { try { if (typeof eval(fn) === "undefined") missing.add(fn); } catch (e) { missing.add(fn); } }
    }
    for (const fn of missing) add("missingHandler", { fn });
    const imgs = [...view.querySelectorAll("img")];
    out.a11y.images = imgs.length;
    out.a11y.noAlt = imgs.filter(i => i.alt === null).length;
    // art drawn far above its own pixels is soft, whatever the layout says
    for (const i of imgs) {
      if (!i.naturalWidth) continue;
      const r = i.getBoundingClientRect(), scale = Math.max(r.width / i.naturalWidth, r.height / i.naturalHeight);
      if (scale > 1.8) add("upscaledArt", { scale: +scale.toFixed(2), natural: [i.naturalWidth, i.naturalHeight], drawn: [Math.round(r.width), Math.round(r.height)] });
    }
  }

  // 8. composition: what the eye meets first, and how much of the canvas the record actually uses
  if (view) {
    const vr = view.getBoundingClientRect();
    const firstCase = view.querySelector(".judicial-case, .stand-row, .prec-row");
    const mast = view.querySelector(".economic-mast");
    const fr = el => el ? el.getBoundingClientRect() : null;
    const m = fr(mast);
    out.layout = {
      viewWidth: Math.round(vr.width), viewHeight: Math.round(vr.height),
      mastheadShare: m ? +(m.height / vr.height).toFixed(3) : null,
      firstRecordY: firstCase ? Math.round(fr(firstCase).top - vr.top) : null,
      firstRecordInFirstScreen: firstCase ? fr(firstCase).top < vh : null,
      verticalScroll: Math.max(0, Math.round(view.scrollHeight - view.clientHeight)),
      columns: getComputedStyle(view.querySelector(".cols") || view).gridTemplateColumns,
      benchCards: view.querySelectorAll(".judicial-bench .jus").length,
      docketRows: view.querySelectorAll(".judicial-case").length,
    };
    out.a11y.controls = view.querySelectorAll("button").length;
    out.a11y.focusable = [...view.querySelectorAll("button,a[href],[tabindex]")].filter(e => e.tabIndex >= 0).length;
  }
  return out;
}

/** The rubric's own channels, read from the page rather than guessed from pixels. */
function channels() {
  const view = document.querySelector("main.view") || document.querySelector("main");
  const blocks = [...view.querySelectorAll("h2,h3,h4,p,li,small,b,td")]
    .filter(e => e.children.length === 0).map(e => (e.textContent || "").trim()).filter(t => t.length > 2).slice(0, 400);
  return { text: blocks.join(" ") };
}

// The game frame is a fixed window: `main` scrolls inside it, so a screenshot of the window shows only the first
// screen. A review of a workspace has to see the whole record, so after the defects are measured at the real frame
// the page is put into one flowing document for the capture. Nothing here is a claim about the shipped layout; the
// fold is measured before this style goes on.
const FULL = `html:has(.shell),body:has(.shell){block-size:auto!important;overflow:visible!important}
body:has(.shell){display:block!important}
body:has(.shell)>#app{display:block!important}
body:has(.shell)>#app>.shell{block-size:auto!important;height:auto!important;display:flex!important}
.shell>.main{overflow:visible!important;height:auto!important;min-block-size:0!important}
.shell>.rail,.shell .rail{position:absolute!important}
body:has(.shell)>#bar,.cmd{position:static!important}`;

async function main() {
  const { chromium } = require("playwright");
  const only = (arg("only") || "").split(",").filter(Boolean);
  const screens = only.length ? SCREENS.filter(s => only.includes(s.id)) : SCREENS;
  const widths = (arg("widths") || "1280,1440,1920,2560").split(",").map(Number).filter(w => WIDTHS[w]);
  const scenarios = (arg("scenarios") || "standard").split(",").filter(x => x).sort((x, y) => (x === "standard" ? -1 : y === "standard" ? 1 : x.localeCompare(y)));
  const variantDir = path.resolve(ROOT, arg("variants") || "tools/qa/art-director/courts-variants");
  const out = path.resolve(ROOT, arg("out") || "QA/screenshots/courts-visual");
  const label = arg("label") || "courts-visual";
  if (!fs.existsSync(variantDir)) throw new Error("no variant directory: " + rel(variantDir));
  const variants = [{ name: "shipped", css: "" }];
  for (const f of fs.readdirSync(variantDir).filter(f => /\.css$/i.test(f)).sort())
    variants.push({ name: path.basename(f, ".css"), css: fs.readFileSync(path.join(variantDir, f), "utf8").replace(/^\uFEFF/, "") });

  // The tree is read before anything is written, so `dirty` describes the tree that was rendered rather than the
  // captures this run is about to add. `srcTree` is the git tree hash of `src/`: the record then proves that the
  // measured tree's game code is the passing candidate's, whatever commits the QA tooling needed.
  const BASELINE = "origin/claude/justice-baselines-201";
  const tree = {
    revision: git("rev-parse", "HEAD"), branch: git("rev-parse", "--abbrev-ref", "HEAD"),
    dirty: !!git("status", "--porcelain"),
    base: git("merge-base", "HEAD", BASELINE) || null,
    srcTree: git("rev-parse", "HEAD:src"), baselineSrcTree: git("rev-parse", BASELINE + ":src") || null,
  };
  const browser = await chromium.launch();
  const engine = "chromium " + browser.version();
  const runs = [];
  for (const v of variants) {
    for (const s of screens) for (const scn of scenarios) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
      const errors = [], consoleErrors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
      await page.goto("file://" + path.join(ROOT, "index.html"));
      await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
      const state = await page.evaluate(FIXTURE, { id: s.id, sub: s.sub, tab: s.tab, scenario: scn });
      if (v.css) await page.addStyleTag({ content: v.css });
      // The full desktop matrix runs on the standard fixture. A stress fixture is a layout question, not a width
      // question, so it is measured at the review width only; `--widths=1440` on a stress-only run keeps that true.
      for (const w of (scn === "standard" ? widths : widths.filter(x => x === 1440))) {
        const h = WIDTHS[w];
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(220);
        const dir = path.join(out, v.name);
        fs.mkdirSync(dir, { recursive: true });
        const file = path.join(dir, s.id + (scn === "standard" ? "" : "-" + scn) + "@" + w + ".png");
        const found = await page.evaluate(inspect);
        const ch = await page.evaluate(channels);
        const spec = await C.collectTypography(page);
        const unfold = await page.addStyleTag({ content: FULL });
        // An image below the fold is `loading="lazy"`, and a full-page shot of a page it has never scrolled can catch it
        // unloaded: two portraits would be blank in one direction and drawn in another, and the comparison would be
        // about the network rather than the design. One pass to the foot and back asks every image to load first.
        await page.evaluate(async () => {
          const step = window.innerHeight;
          for (let y = 0; y < document.body.scrollHeight; y += step) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
          window.scrollTo(0, 0);
        });
        await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(120);
        await page.screenshot({ path: file, fullPage: true });
        await unfold.evaluate(el => el.remove());
        await page.waitForTimeout(60);
        const doc = fs.readFileSync(file);
        const f = features(doc);
        runs.push({
          screen: s.id, screenLabel: s.label, variant: v.name, scenario: scn, width: w, height: h, state,
          file: rel(file), sha256: sha(doc), bytes: doc.length,
          defects: found.defects, layout: found.layout, a11y: found.a11y,
          errors: errors.slice(), consoleErrors: consoleErrors.slice(),
          features: { vector: f.vector, measured: f.measured, materials: f.materials },
          typography: C.typographyReport(spec),
          relevance: C.relevanceReport(s.tab, [ch.text]),
          identity: C.identityReport(f, null),
        });
        const n = Object.values(found.defects).reduce((a, b) => a + b.length, 0);
        stage(v.name + " · " + s.id + (scn === "standard" ? "" : " · " + scn) + " @ " + w + " · " + n + " defect(s)");
      }
      await page.close();
    }
  }
  await browser.close();

  // A direction that renders the shipped pixels is not a direction; say so rather than rank it.
  const shipped = new Map(runs.filter(r => r.variant === "shipped").map(r => [r.screen + "@" + r.width + "@" + r.scenario, r.sha256]));
  const summary = [];
  for (const v of variants) for (const scn of scenarios) {
    const own = runs.filter(r => r.variant === v.name && r.scenario === scn);
    if (!own.length) continue;
    const same = own.filter(r => shipped.get(r.screen + "@" + r.width + "@" + r.scenario) === r.sha256).length;
    const byKind = {};
    for (const r of own) for (const [k, l] of Object.entries(r.defects)) byKind[k] = (byKind[k] || 0) + l.length;
    summary.push({
      variant: v.name, scenario: scn, captures: own.length, identicalToShipped: same,
      defects: Object.values(byKind).reduce((a, b) => a + b, 0), byKind,
      lowContrastWorst: own.flatMap(r => r.defects.lowContrast || []).reduce((m, x) => Math.min(m, x.ratio), 99),
      meanWarmth: +(own.reduce((a, r) => a + r.features.measured.warmth, 0) / own.length).toFixed(4),
      meanLum: +(own.reduce((a, r) => a + r.features.measured.meanLum, 0) / own.length).toFixed(4),
      tokenCoverage: +(own.reduce((a, r) => a + r.features.materials.tokenCoverage, 0) / own.length).toFixed(4),
      typeSteps: own.map(r => (r.typography.measured ? r.typography.basis.find(b => b.key === "typeSteps").value : null)).filter(x => x != null),
      pageErrors: own.reduce((a, r) => a + r.errors.length + r.consoleErrors.length, 0),
    });
  }

  const record = {
    schema: "republic.courts.visual/1", label, at: new Date().toISOString(),
    target: {
      ...tree,
      baseline: "claude/justice-baselines-201 c73cde1e (PR #215)",
      note: "revision and dirty describe the tree when the run began; srcTree identifies the game code that was drawn",
    },
    playwright: require("playwright/package.json").version,
    engine,
    note: "Each capture is the shipped screen under one CSS overlay. The overlay is injected and discarded: no game, asset or stylesheet file is edited by this run.",
    screens: screens.map(s => s.id), widths, scenarios, variants: variants.map(v => v.name),
    // a variant is judged on the page it produces, so a direction that carries no pixels says so
    overlayBytes: Object.fromEntries(variants.map(v => [v.name, v.css.length])),
    summary, runs,
  };
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, label + ".json");
  fs.writeFileSync(file, JSON.stringify(record, null, 1) + "\n");
  console.log(JSON.stringify({ file: rel(file), captures: runs.length, summary }, null, 1));
  if (summary.some(s => s.pageErrors)) process.exitCode = 1;
}

module.exports = { SCREENS, FIXTURE, inspect, WIDTHS };
if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1; });
