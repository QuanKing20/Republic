"use strict";
// GAME-WIDE-VISUAL-INTELLIGENCE — capture the whole game, once, with measurements.
//
//   node tools/qa/art-director/game-survey.js [--probe] [--only=office,news] [--widths=1440]
//                                             [--out=QA/screenshots/game-survey] [--label=game-survey]
//
// The Courts lane measured one workspace at a time. This captures the workspaces the game actually has — Office,
// Legislature, Elections, Executive, Stories and candidate creation, plus screens held back from calibration — from
// deterministic fixtures, at a fixed frame, and records what a picture alone cannot tell you: the boxes of the text,
// the natural and drawn size of every image, the filter and border each one carries, the type ladder, the controls.
//
// Two captures per screen: the first screen at the review width (what a player sees, and the frame every instrument
// compares), and a full-page plate for the gallery (what the whole workspace holds). The first-screen capture is
// written before the page is put into one flowing document, so the fold the layout is judged on is the shipped fold.
//
// Nothing under src/ is edited. The fixtures only call the game's own functions with pinned seeds. A fixture that
// fails to reach its screen is recorded as an error, not skipped.

const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const flag = n => process.argv.includes("--" + n);
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const stage = m => process.stderr.write("[survey " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");
const git = (...a) => { try { return execSync("git " + a.join(" "), { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch (e) { return null; } };

const WIDTHS = { 1280: 800, 1440: 900, 1920: 1080, 2560: 1440 };

// The game's own boot, with a pinned seed and a career advanced far enough to have a record. Copied from
// tools/qa/screen-shots.js, which is the fixture every earlier capture of this game used.
const BOOT = `
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
`;
const LEGISLATOR = `
  G.off = 0; syncSeat(); G.me.oo = 0; G.me.held = 1; G.bud = Math.max(G.bud || 0, OFFB[0] || 0);
  G.sx.st = (G.sx.st || []).filter(s => s.k !== "out");
`;
const PRESIDENT = `G.off = 2; syncSeat(); setExec("pres", G.me); G.bud = Math.max(G.bud || 0, OFFB[G.off] || 0);`;
// A first-time candidate: the ballot-access screen, before anything is filed. From tools/qa/visual/scenarios.js.
const CITIZEN = `
  G.intro = 0; G.plat = ["edu", "hlt"]; G.en = null; PRO = null; HLP = 0; MNU = 0;
`;
const GOVERNOR = `
  G.off = 1; syncSeat();
  if (typeof setExec === "function") setExec("gov", G.me); else if (typeof setGov === "function") setGov(G.me);
  G.bud = Math.max(G.bud || 0, OFFB[G.off] || 0);
`;

// A story file that needs a decision. From tools/qa/visual/scenarios.js: it builds the file through the game's own
// constructors, so the screen is the one the owner reported as obscured.
const DECISION = `
  G.inbox = []; G.cap = 4; if (!G.ex) exInit();
  const m = members("SH").find(x => !x.P) || members("SH")[0];
  G.sx.st = (G.sx.st || []).filter(s => s.sc !== G.home);
  STY.tst = { gap: 2, scan: () => [], ask: () => ({ t: "Fund the bridge repair", body: "The county needs an answer before the deck reopens.", why: "The bridge carries the school route and the state inspection expires this quarter.", dl: 2, opts: [{ id: "a", l: "Release the highway funds (1 slot)" }, { id: "b", l: "Ask the county to bond the work (1 slot)" }, { id: "c", l: "Refer it to the congressional delegation", lock: "the delegation has no line item" }, { id: "d", l: "Decline to act" }] }), act: () => "The money was released and the work began.", auto: () => "quiet" };
  const s = sxMake("tst", G.home, { p: { k: "p", id: m.id } }, {}, "The deck has been closed for inspection.");
  s.t = "The Maple Street bridge"; sxAsk(s, 0);
`;
// Election night and its official result. From the same scenarios file, with rendering suppressed while the run is
// tallied so the capture is a settled screen rather than a frame of the count.
const NIGHT = `
  G.me.gr = { sig: 10000 }; G.cash = 120;
  const r = render; render = function () { };
  setRun("seat"); campElection(G.camp.yr, [], 0);
  render = r;
`;
// A count that is still coming in, and the same count finished. `en.t` is the reporting frame the night screen draws;
// both keep `seen` at 0 so the night panel, not the closed summary, is the screen under review.
const NIGHT_PARTIAL = NIGHT + ` if (G.en) { G.en.t = 1; G.en.seen = 0; }`;
// Candidate creation: the Elections tab with the candidacy ladder open and the declaration card for the state seat.
// By this quarter a campaign is already filed, so the ladder is opened explicitly (`cdOpen`) rather than forced by
// reaching into the model.
const CANDIDACY = `
  if (typeof CD === "object" && CD) { CD.open = 1; CD.sel = "seat"; }
  if (typeof cdAsk === "function") cdAsk("seat"); else if (typeof cdSel === "function") cdSel("seat");
`;

/**
 * The survey. `role` picks the fixture, `tab` the workspace, `prep` anything the screen needs after the boot.
 *
 * `holdout` marks the screens the defect detectors were NOT calibrated on. Splitting the record this way is what makes
 * the calibration number in the report a statement about new screens rather than about the screens it was fitted to.
 */
const SCREENS = [
  { id: "office", family: "Office", role: "legislator", tab: "Office", note: "the career desk of a sitting state legislator" },
  { id: "legislature", family: "Legislature", role: "legislator", tab: "Legislature", note: "the chamber: bills, stages, committee work" },
  { id: "elections", family: "Elections", role: "legislator", tab: "Elections", note: "the Elections tab before a filing" },
  { id: "candidacy", family: "Elections", role: "legislator", tab: "Elections", prep: CANDIDACY, note: "candidate creation: the declaration card for the state seat" },
  { id: "election-night", family: "Elections", role: "legislator", tab: "Elections", prep: NIGHT_PARTIAL, note: "election night: the count in progress" },
  { id: "elections-ballot", family: "Elections", role: "citizen", tab: "Elections", note: "candidate creation from the outside: ballot access, no campaign yet" },
  { id: "executive", family: "Executive", role: "governor", tab: "Executive", note: "the governor's desk" },
  { id: "executive-president", family: "Executive", role: "president", tab: "Executive", note: "the president's desk" },
  { id: "stories", family: "Stories", role: "legislator", tab: "Stories", prep: DECISION, note: "a story file that needs a decision" },

  // held out from calibration: the same instruments, screens they were never fitted to
  { id: "laws", family: "Laws", role: "legislator", tab: "Laws", holdout: true, note: "the law ledger" },
  { id: "draft", family: "Draft", role: "legislator", tab: "Draft", holdout: true, note: "the drafting desk" },
  { id: "people", family: "People", role: "legislator", tab: "People", holdout: true, note: "people and institutions" },
  { id: "state", family: "State", role: "legislator", tab: "State", holdout: true, note: "the nation" },
  { id: "economy", family: "Economy", role: "legislator", tab: "Economy", holdout: true, note: "the economy" },
  { id: "energy", family: "Energy", role: "legislator", tab: "Energy", holdout: true, note: "energy" },
  { id: "news", family: "News", role: "legislator", tab: "News", holdout: true, note: "the press" },
  { id: "history", family: "History", role: "legislator", tab: "History", holdout: true, note: "the record of the career" },
];

const ROLES = {
  // A citizen start: the game's own opening, three quarters in, with no office and no campaign.
  citizen: { setup: CITIZEN, q: 3, start: "citizen" },
  legislator: { setup: LEGISLATOR, q: 9 },
  governor: { setup: GOVERNOR, q: 11 },
  president: { setup: PRESIDENT, q: 13 },
};

/**
 * What the page is asked, before the picture is taken. Facts only: boxes, sizes, computed style, and text. No rule
 * lives here — defects.js decides, so a threshold can be changed and the record re-read without another browser run.
 */
function inspect() {
  const view = document.querySelector("main.view") || document.querySelector("main");
  const vw = window.innerWidth, vh = window.innerHeight;
  const out = { viewport: [vw, vh], defects: {}, layout: {}, type: {}, images: [], textRuns: [] };
  if (!view) { out.missing = true; return out; }
  const lumOf = c => {
    const p = (String(c).match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]);
  };
  // The plate under a line of text, composited the way the screen paints it. A gradient is a real surface: its first
  // colour stop is the base, as tools/qa/screen-shots.js already established. Ignoring the gradient is what made the
  // first run of this harness report a dark hint on a dark bar — the bar is a gradient button, not a bare panel.
  const parse = c => {
    const m = String(c).match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const n = m[1].split(",").map(x => parseFloat(x));
    return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 };
  };
  const blend = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a) });
  const bgOf = el => {
    let acc = { r: 11, g: 16, b: 21 };
    const stack = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) stack.push(n);
    for (const n of stack.reverse()) {
      const cs = getComputedStyle(n), c = parse(cs.backgroundColor);
      if (c && c.a > 0) acc = blend(c, acc);
      if (cs.backgroundImage && cs.backgroundImage !== "none") {
        const stop = parse((cs.backgroundImage.match(/rgba?\([^)]+\)/) || [])[0] || "");
        if (stop) acc = blend(stop, acc);
      }
    }
    return "rgb(" + [acc.r, acc.g, acc.b].map(v => Math.round(v)).join(", ") + ")";
  };
  const visible = el => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05 && r.width > 0 && r.height > 0;
  };
  const nameOf = el => (el.textContent || "").trim().slice(0, 48).replace(/\s+/g, " ") || el.getAttribute("aria-label") || el.tagName.toLowerCase();
  const box = r => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) });
  const add = (k, sample) => { (out.defects[k] = out.defects[k] || []).push(sample); };
  const vr = view.getBoundingClientRect();

  // 1. the page must not scroll sideways
  const dxDoc = document.documentElement.scrollWidth - vw, dxView = view.scrollWidth - view.clientWidth;
  if (dxDoc > 1) add("sidewaysOverflow", { pixels: dxDoc, where: "document" });
  if (dxView > 1) add("sidewaysOverflow", { pixels: dxView, where: "main.view" });

  // 2. nothing a player must read or press may leave the canvas
  for (const el of view.querySelectorAll("*")) {
    if (!visible(el) || el.closest("details:not([open])")) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.position === "fixed") continue;
    const hiddenByAncestor = el.parentElement && getComputedStyle(el.parentElement).overflowX === "hidden";
    if (r.right > vw + 1 && !hiddenByAncestor && el.children.length === 0) add("offCanvas", { text: nameOf(el), right: Math.round(r.right), viewport: vw });
    if (r.left < -1 && el.children.length === 0) add("offCanvas", { text: nameOf(el), left: Math.round(r.left) });
  }

  // 3. text silently cut off
  for (const el of view.querySelectorAll("h2,h3,h4,p,small,b,span,td,th,li,figcaption,time,dd,dt")) {
    if (!visible(el) || el.children.length) continue;
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(cs.overflowX) && el.clientWidth > 0)
      add("clippedText", { text: nameOf(el), box: el.clientWidth, text_: el.scrollWidth });
  }

  // 4. a control too small to hit. An inline link inside a sentence is exempt by WCAG 2.5.8 and is not a target a
  // pointer has to aim at on its own; the first run of this harness counted "Open the full report" as a small target
  // and was wrong.
  for (const el of view.querySelectorAll("button,a[href]")) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    if (/inline/.test(cs.display) || el.classList.contains("lnk") || el.tagName === "SUMMARY") continue;
    const r = el.getBoundingClientRect();
    if (r.height < 24 || r.width < 24) add("smallTarget", { text: nameOf(el), size: [Math.round(r.width), Math.round(r.height)] });
  }

  // 5. two controls drawn on top of one another
  const boxes = [...view.querySelectorAll("button,a[href]")].filter(visible).map(el => ({ el, r: el.getBoundingClientRect() }));
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].r, b = boxes[j].r;
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 2 && oy > 2 && (ox * oy) / Math.min(a.width * a.height, b.width * b.height) > 0.2)
      add("overlappingControls", { a: nameOf(boxes[i].el), b: nameOf(boxes[j].el) });
  }

  // 6. contrast, at the size it is set
  for (const el of view.querySelectorAll("h1,h2,h3,h4,p,small,b,span,td,th,li,dt,dd,figcaption,time,em,strong")) {
    const t = (el.textContent || "").trim();
    if (t.length < 3 || el.children.length || !visible(el)) continue;
    const cs = getComputedStyle(el);
    const a = lumOf(cs.color), b = lumOf(bgOf(el));
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(cs.fontSize), big = size >= 24 || (size >= 18.7 && +cs.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5)) { const r = el.getBoundingClientRect(); add("lowContrast", { text: t.slice(0, 40), ratio: +ratio.toFixed(2), tag: el.tagName.toLowerCase(), cls: String(el.className || "").slice(0, 34), size: +size.toFixed(1), fg: cs.color, bg: bgOf(el), rect: box(r) }); }
  }

  // 7. controls that announce nothing, or name a handler that does not exist
  const unnamed = [...view.querySelectorAll("button,a[href],select,input")].filter(el => visible(el) && !(el.textContent || "").trim() && !el.getAttribute("aria-label") && !el.getAttribute("title") && !(el.id && view.querySelector('label[for="' + el.id + '"]')));
  for (const el of unnamed) add("unnamedControl", { tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 40) });
  const missing = new Set();
  for (const el of view.querySelectorAll("[onclick]")) {
    const fn = (el.getAttribute("onclick").match(/^\s*([A-Za-z_$][\w$]*)/) || [])[1];
    if (fn) { try { if (typeof eval(fn) === "undefined") missing.add(fn); } catch (e) { missing.add(fn); } }
  }
  for (const fn of missing) add("missingHandler", { fn });

  // 8. the pictures: natural size, drawn size, and the finish each one carries
  for (const el of view.querySelectorAll("img")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const nw = el.naturalWidth || 0, nh = el.naturalHeight || 0;
    const rec = {
      src: (el.getAttribute("src") || "").split("/").slice(-2).join("/"), alt: el.getAttribute("alt"),
      natural: [nw, nh], drawn: [Math.round(r.width), Math.round(r.height)], box: box(r),
      scale: nw && nh ? +(Math.max(r.width / nw, r.height / nh)).toFixed(3) : null,
      aspectError: nw && nh && r.width && r.height ? +(Math.abs((r.width / r.height) / (nw / nh) - 1)).toFixed(4) : null,
      fit: cs.objectFit, filter: cs.filter, radius: cs.borderRadius, shadow: cs.boxShadow === "none" ? null : "shadow",
      border: cs.borderTopWidth + " " + cs.borderTopStyle, loaded: !!el.complete && !!nw,
    };
    out.images.push({ ...rec, inFirstScreen: r.top < vh });
    if (rec.scale > 1.8) add("upscaledArt", { scale: rec.scale, natural: rec.natural, drawn: rec.drawn, src: rec.src });
    // A picture with `object-fit: cover` is cropped, not stretched, and the crop is a design choice: the scene banner
    // on every screen is 1182 px wide at 117–252 px tall. The first run of this harness called all seventeen screens
    // distorted because it compared natural and drawn aspect without reading `object-fit`. Only `fill` distorts.
    if (rec.aspectError > 0.05 && (rec.fit === "fill" || rec.fit === "none")) add("stretchedArt", { aspectError: rec.aspectError, natural: rec.natural, drawn: rec.drawn, src: rec.src, fit: rec.fit });
    // An image below the fold may simply not have been fetched yet; only a blank picture inside the first screen is a
    // defect a player would see.
    if (!rec.loaded && r.top < vh) add("unpaintedImage", { src: rec.src });
  }

  // 9. the text boxes, for asking whether a picture sits on top of words
  for (const el of view.querySelectorAll("h1,h2,h3,h4,p,li,small,b,td,th,figcaption")) {
    const t = (el.textContent || "").trim();
    if (t.length < 8 || !visible(el)) continue;
    if ([...el.children].some(c => (c.textContent || "").trim().length > 8)) continue;
    const r = el.getBoundingClientRect();
    out.textRuns.push({ t: t.slice(0, 40), box: box(r), size: +parseFloat(getComputedStyle(el).fontSize).toFixed(1) });
    if (out.textRuns.length >= 60) break;
  }

  // 10. the type ladder, and whether one step leads
  const sizes = {};
  for (const el of view.querySelectorAll("h1,h2,h3,h4,p,li,small,b,td,th,span")) {
    const t = (el.textContent || "").trim();
    if (t.length < 3 || !visible(el) || [...el.children].some(c => (c.textContent || "").trim().length > 3)) continue;
    const px = Math.round(parseFloat(getComputedStyle(el).fontSize) * 2) / 2;
    sizes[px] = (sizes[px] || 0) + 1;
  }
  const ladder = Object.keys(sizes).map(Number).sort((a, b) => b - a);
  out.type = { ladder, steps: ladder.length, biggest: ladder[0] || null, body: ladder.find(s => s <= 18) || ladder[0] || null,
    counts: sizes, headings: [...view.querySelectorAll("h1,h2,h3")].filter(visible).map(h => (+parseFloat(getComputedStyle(h).fontSize).toFixed(1))) };

  // 11. composition: what the eye meets first, and how much of the canvas the record uses
  const firstContent = view.querySelector("h2,h3,.row,.c,.card,.case,.doc,.paper,.paper-sheet,.dossier,.stage");
  const mast = view.querySelector("h2,.economic-mast,.workspace-title,.masthead");
  const fr = el => el ? el.getBoundingClientRect() : null;
  out.layout = {
    viewWidth: Math.round(vr.width), viewHeight: Math.round(vr.height),
    mastheadShare: mast ? +(fr(mast).height / vr.height).toFixed(3) : null,
    firstContentY: firstContent ? Math.round(fr(firstContent).top - vr.top) : null,
    firstContentInFirstScreen: firstContent ? fr(firstContent).top < vh : null,
    verticalScroll: Math.max(0, Math.round(view.scrollHeight - view.clientHeight)),
    pageHeight: Math.max(view.scrollHeight, document.documentElement.scrollHeight),
    columns: getComputedStyle(view).gridTemplateColumns,
    headings: [...view.querySelectorAll("h2,h3,h4")].filter(visible).length,
    controls: view.querySelectorAll("button").length,
    focusable: [...view.querySelectorAll("button,a[href],[tabindex]")].filter(e => e.tabIndex >= 0).length,
    textChars: (view.innerText || "").replace(/\s+/g, " ").trim().length,
    cards: view.querySelectorAll(".c,.doc,.paper,.dossier,.case,.card,.row").length,
    images: out.images.length,
    gridChildren: (() => {
      const g = [...view.querySelectorAll("*")].filter(el => /grid/.test(getComputedStyle(el).display));
      return g.length ? g.map(el => el.children.length).sort((a, b) => b - a).slice(0, 3) : [];
    })(),
  };
  return out;
}

// One flowing document, so the gallery can show the whole workspace. Applied only after the first screen is measured
// and captured, and removed before the next screen.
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
  if (!screens.length) throw new Error("no screen matches --only");
  const widths = (arg("widths") || "1440").split(",").map(Number).filter(w => WIDTHS[w]);
  const out = path.resolve(ROOT, arg("out") || "QA/screenshots/game-survey");
  const label = arg("label") || "game-survey";
  const probe = flag("probe");
  // A variant is a CSS overlay injected after the fixture and thrown away, exactly like the Courts lane. "shipped" is
  // always first and is the page with no overlay at all, so a comparison always has a control of the real screen.
  const variantDir = arg("variants") ? path.resolve(ROOT, arg("variants")) : null;
  const variants = [{ name: "shipped", css: "" }];
  if (variantDir) {
    if (!fs.existsSync(variantDir)) throw new Error("no variant directory: " + rel(variantDir));
    for (const f of fs.readdirSync(variantDir).filter(f => /\.css$/i.test(f)).sort())
      variants.push({ name: path.basename(f, ".css"), css: fs.readFileSync(path.join(variantDir, f), "utf8").replace(/^\uFEFF/, "") });
  }

  const tree = {
    revision: git("rev-parse", "HEAD"), branch: git("rev-parse", "--abbrev-ref", "HEAD"),
    dirty: !!git("status", "--porcelain"),
    srcTree: git("rev-parse", "HEAD:src"), courts: git("rev-parse", "--short", "HEAD"),
  };
  const browser = await chromium.launch();
  const engine = "chromium " + browser.version();
  const runs = [], errors = [];
  fs.mkdirSync(out, { recursive: true });

  for (const variant of variants) for (const s of screens) {
    const role = ROLES[s.role] || ROLES.legislator;
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const pageErrors = [], consoleErrors = [];
    page.on("pageerror", e => pageErrors.push(e.message));
    page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
    await page.goto("file://" + path.join(ROOT, "index.html").replace(/\\/g, "/"));
    await page.waitForFunction(() => typeof newGame === "function" && typeof render === "function", null, { timeout: 30000 });
    const state = await page.evaluate(({ boot, setup, q, prep, want, start }) => {
      try {
        eval(boot.replace('start: "office"', 'start: "' + start + '"'));
        for (let i = 0; i < q; i++) tick(1);
        eval(setup);
        G.en = null; G.intro = 0; PRO = null; HLP = 0; MNU = 0;
        if (prep) eval(prep);
        // `want` is not named `tab` on purpose: a parameter of that name shadows the game's own `tab` binding, and the
        // first run of this harness captured the Office screen under six different names because of it.
        tab = want; PRO = null; HLP = 0; MNU = 0; render();
        const v = document.querySelector("main.view");
        return { ok: !!v, tab, want, matches: tab === want, q: G.n.q, off: G.off, cash: G.cash,
          bills: (G.bills || []).length, laws: ((G.S && G.S[G.home] && G.S[G.home].laws) || []).length,
          stories: ((G.sx && G.sx.st) || []).length, headlines: (G.news || []).length,
          en: !!(typeof G !== "undefined" && G.en) };
      } catch (e) { return { ok: false, err: e.message }; }
    }, { boot: BOOT, setup: role.setup, q: role.q, prep: s.prep || null, want: s.tab, start: role.start || "office" });
    if (!state.ok || state.matches === false) { errors.push(s.id + ": " + (state.err || "wanted tab " + s.tab + ", page shows " + state.tab)); await page.close(); continue; }
    if (variant.css) await page.addStyleTag({ content: variant.css });
    if (probe) {
      const peek = await page.evaluate(() => {
        const v = document.querySelector("main.view");
        return { chars: (v.innerText || "").replace(/\s+/g, " ").trim().length,
          headings: [...v.querySelectorAll("h1,h2,h3,h4")].slice(0, 8).map(h => h.textContent.trim().slice(0, 42)),
          images: v.querySelectorAll("img").length, controls: v.querySelectorAll("button").length };
      });
      console.log(JSON.stringify({ screen: s.id, state, ...peek }));
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
      await page.close();
      continue;
    }
    for (const w of widths) {
      const h = WIDTHS[w];
      await page.setViewportSize({ width: w, height: h });
      // Walk the page once so every `loading="lazy"` picture is fetched, then return to the top. Measuring before this
      // pass reads a below-the-fold portrait as a broken image; the picture is fine, it had not been asked for yet.
      await page.evaluate(async () => {
        const step = window.innerHeight;
        for (let y = 0; y < document.body.scrollHeight; y += step) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
        window.scrollTo(0, 0);
      });
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const fin = (typeof document.getAnimations === "function" ? document.getAnimations() : []).filter(a => !a.effect || a.effect.getTiming().iterations !== Infinity);
        await Promise.race([Promise.all(fin.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 1200))]);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
      await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(150);
      const facts = await page.evaluate(inspect);
      const dir = path.join(out, "screens");
      fs.mkdirSync(dir, { recursive: true });
      const stem = s.id + (variant.name === "shipped" ? "" : "--" + variant.name);
      const file = path.join(dir, stem + "@" + w + ".png");
      await page.screenshot({ path: file });
      // The whole workspace, in one plate, for the gallery. Measured only after the first screen was written.
      const unfold = await page.addStyleTag({ content: FULL });
      await page.evaluate(async () => {
        const step = window.innerHeight;
        for (let y = 0; y < document.body.scrollHeight; y += step) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
        window.scrollTo(0, 0);
      });
      await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 5000 }).catch(() => {});
      const full = path.join(dir, stem + "@" + w + "-full.png");
      await page.screenshot({ path: full, fullPage: true });
      await unfold.evaluate(el => el.remove());
      const doc = fs.readFileSync(file);
      runs.push({
        screen: s.id, variant: variant.name, family: s.family, holdout: Boolean(s.holdout), note: s.note, role: s.role, width: w, height: h,
        file: rel(file), sha256: sha(doc), bytes: doc.length, full: rel(full), fullBytes: fs.statSync(full).size,
        state, defects: facts.defects, layout: facts.layout, type: facts.type, images: facts.images, textRuns: facts.textRuns,
        errors: pageErrors.slice(), consoleErrors: consoleErrors.slice(),
      });
      const n = Object.values(facts.defects).reduce((a, b) => a + b.length, 0);
      stage((variant.name === "shipped" ? "" : variant.name + " · ") + s.id + " @ " + w + " · " + (facts.layout.textChars || 0) + " chars · " + facts.images.length + " images · " + n + " defect(s)");
    }
    await page.close();
  }
  await browser.close();

  const summary = screens.map(s => {
    const own = runs.filter(r => r.screen === s.id);
    const byKind = {};
    for (const r of own) for (const [k, l] of Object.entries(r.defects)) byKind[k] = (byKind[k] || 0) + l.length;
    return { screen: s.id, family: s.family, holdout: Boolean(s.holdout), captures: own.length,
      defects: Object.values(byKind).reduce((a, b) => a + b, 0), byKind,
      pageErrors: own.reduce((a, r) => a + r.errors.length + r.consoleErrors.length, 0),
      lowContrastWorst: own.flatMap(r => r.defects.lowContrast || []).reduce((m, x) => Math.min(m, x.ratio), 99),
      textChars: own.length ? own[0].layout.textChars : null };
  });
  const record = {
    schema: "republic.game.visual/1", label, at: new Date().toISOString(),
    target: { ...tree, note: "revision and dirty describe the tree when the run began; srcTree identifies the game code that was drawn" },
    playwright: require("playwright/package.json").version,
    engine, screens: screens.map(s => ({ id: s.id, family: s.family, tab: s.tab, role: s.role, holdout: Boolean(s.holdout), note: s.note })),
    variants: variants.map(v => v.name), overlayBytes: Object.fromEntries(variants.map(v => [v.name, v.css.length])),
    families: [...new Set(screens.map(s => s.family))], widths, runs, summary, errors,
    note: "Each capture is the shipped screen at a fixed frame, from a pinned fixture. The overlay used for the full plate is injected and removed: no game, asset or stylesheet file is edited by this run.",
  };
  const file = path.join(out, label + ".json");
  fs.writeFileSync(file, JSON.stringify(record, null, 1) + "\n");
  console.log(JSON.stringify({ file: rel(file), captures: runs.length, errors, summary: summary.map(s => s.screen + ":" + s.defects) }, null, 1));
  if (errors.length) process.exitCode = 1;
}

module.exports = { SCREENS, BOOT, ROLES, inspect, WIDTHS };
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
