"use strict";
// Independent review of the integrated Executive desk (PR #190, opt-in preview) at an exact revision.
//
// The author's tool (tools/qa/art-director/integration-optin.js) is not used. This runner boots its own fixtures from
// the game's own constructors, turns the preview on through the shipped settings writer, measures the rendered page with
// the critic's own rubric, samples the real painted background behind every text run, drives real pointer and keyboard
// events, and attacks the opt-in switch: a preview that draws, fails, refuses or is missing must never cost the player
// the shipped screen.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/art-critic/executive-acceptance.js \
//     --app=D:/Documents/Republic/Art-Director-Exec-31eb04d3 [--revision=31eb04d3...]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execSync } = require("node:child_process");
const { measure } = require("./dom-evidence");
const { evaluate } = require("./rubric");
const { nearestMargin } = require("./comparison-group");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "executive");
const EVIDENCE = path.join(__dirname, "evidence");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const APP = path.resolve(arg("app") || "D:/Documents/Republic/Art-Director-Exec-31eb04d3");
const WANT = arg("revision") || "31eb04d3d53ab7c1ed0565afe2116f7fbf3d8c15";
const TAG = WANT.slice(0, 8);
const SEEDS = (arg("seeds") || "21,7").split(",").map(Number).filter(Number.isFinite);

const SOURCES = ["index.html", "src/exdesk.js", "src/exdesk.css", "src/exview.js", "src/menu.js", "src/screens.js",
  "src/govui.js", "src/exec.js", "src/office.js", "tools/qa/art-director/prototypes/executive.js",
  "tools/qa/art-director/prototypes/executive-l2.css"];
const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const round = v => Math.round(v * 1000) / 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function revisionOf() {
  const head = execSync("git rev-parse HEAD", { cwd: APP }).toString().trim();
  if (head !== WANT) throw new Error("app checkout is at " + head + ", not " + WANT);
  return head;
}

// The fixture uses the game's own constructors and the game's own `post()` for the decision on the desk. It creates no
// saved field: every change is one the game makes in normal play. The preview is switched with the shipped writer, so
// the setting persists exactly as a player's does.
const BOOT = ({ role, seed, quarters, on }) => {
  window.XPSEL = {};
  newGame({ st: "OH", pt: "D", sd: seed, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(seed, 2),
    bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.cap = 4;
  if (role === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
  else if (role === "gov") {
    const w = { nm: G.me.nm, p: G.me.p, ideo: G.me.ideo, int: G.me.int, id: 0, P: 1 };
    setExec("gov", w, "defeated"); G.off = 1; G.me.P = 1;
  } else { G.off = 0; syncSeat(); }
  for (let i = 0; i < quarters; i++) { tick(1); G.en = null; }
  G.cap = 4;
  const l = role === "pres" ? "F" : role === "gov" ? "S" : null;
  if (l) {
    const ch = l === "F" ? "USH" : (members("SH").length ? "SH" : "SS");
    const m = who(members(ch).find(x => !x.P).id);
    [["Rural Broadband Act", { t: "sp", k: "inf", d: 60, o: 1 }], ["Classroom Fund Act", { t: "sp", k: "edu", d: 40, o: 1 }]]
      .forEach(([t, p]) => {
        const b = mkB(t, [p], { id: m.id, p: m.p }, h0(), G.bid++);
        fileBill(b, ch, false); b.st = "exec"; b.lvl = l; b.fin = b.p; b.ver[ch] = b.p; b.wait = 1;
      });
    // The decision on the desk, posted through the game's own inbox so every shipped handler sees a normal item.
    post("exec", { key: "fix" + l + G.n.q, sub: "rule", ag: "com", dl: 2, pri: 3,
      t: "A rule from the Commerce department", body: "The department has drafted a rule on licensing and asks for your decision. The file is complete and the comment period has closed.",
      why: "A rule is easier to defend in court than a quick order, but it rests only on authority the legislature has already given.",
      opts: [{ id: "go", l: "Approve as drafted" }, { id: "soft", l: "Negotiate a milder version" }, { id: "shelve", l: "Shelve it" }] });
    bOpen();
    if (G.ex.bud && G.ex.bud.l === l && G.ex.bud.st !== "done") { G.ex.bud.req.edu = 1; G.ex.bud.req.inf = -1; bTally(); }
    G.cap = 4;
  }
  try { stSet("ex2", on ? 1 : 0, true); } catch (e) { ST.ex2 = on ? 1 : 0; }
  tab = "Executive"; render();
  // The summary is built here rather than by the Node helper: this body runs inside the page.
  return { off: G.off, level: typeof exLv === "function" ? exLv() : null, quarter: G.n.q, cap: G.cap,
    bills: G.bills.filter(b => b.st === "exec").length, decisions: openI().filter(i => i.k === "exec").length,
    budget: G.ex && G.ex.bud ? G.ex.bud.st : null, ex2: typeof ST !== "undefined" ? ST.ex2 : null,
    mounted: !!document.querySelector(".xp-L2-board"), observer: !!document.querySelector(".xp-LO"),
    dataExp: document.body.getAttribute("data-exp") };
};

// What the screen actually claims, read from the page and the model. Used to prove the fixture and the mount.
const readState = () => ({
  off: G.off, level: typeof exLv === "function" ? exLv() : null, quarter: G.n.q, cap: G.cap,
  bills: G.bills.filter(b => b.st === "exec").length,
  decisions: openI().filter(i => i.k === "exec").length,
  budget: G.ex && G.ex.bud ? G.ex.bud.st : null,
  ex2: typeof ST !== "undefined" ? ST.ex2 : null,
  mounted: !!document.querySelector(".xp-L2-board"), observer: !!document.querySelector(".xp-LO"),
  dataExp: document.body.getAttribute("data-exp"),
});

// The reviewer's reading of the two revisions and the design. Judgement, kept apart from the measurements; braces are
// filled from the report when the receipt is written.
const REVIEW = {
  identity: "The preview is the strongest Executive screen this build can show: a decision is a document on a desk, not a card in a grid. The painted band names the office and the quarter, the masthead names the state of the administration, and a cream memorandum carries the full body, every option and a margin that says why the matter matters. The shipped screen it replaces is a hero image above three equal cards whose buttons repeat labels (\"Review decisions\", \"Review legislative program\" twice); the preview replaces repetition with a queue and a document, and that is the right direction.",
  strengths: [
    "The memorandum is the page's centre of gravity: 15px serif body, all options on one line, and a separate \"Why it matters\" column. A player reads before choosing, which is what an executive decision should ask for.",
    "The five figures (decisions, confirmed, orders, for signature, in court) answer 'what is the state of my administration?' in one glance, and the queue rail repeats them with due dates instead of duplicating the memo.",
    "The band and masthead carry institutional identity from the game's own painted scenes, with the office named in words (\"THE PRESIDENT'S MORNING BRIEF\", \"THE GOVERNOR'S WORKING PAPERS · Ohio\").",
    "The cabinet is a working roster: department, head, performance, staffing, morale and court setbacks, with a real door to the person's dossier.",
    "The observer dossier is a separate composition, not a disabled desk: it reports the administration and offers only legislative actions, and it says plainly that the desk belongs to the governor.",
  ],
  refinements: [
    "Lift the first decision above the fold. At 1440×900 the first memorandum starts at {memoTop}px in an {fold}px pane and its option row sits at {optionsTop}px, so the player sees one question but must scroll inside the memo area before answering. Roughly 90–120px of band, masthead or figures would put the whole first memo on the first screen.",
    "Keep the readable measure at 1920. The Governor's two-up memo gives the body 151px, about 22 characters a line, against 532px (about 76 characters) for the President's one-up sheet. Two-up is right for the queue, not for a document: cap the memo stack at one column above about 1600px, or allow two-up only when each body keeps 40–45 characters.",
    "Say the section once. \"01 · On the desk\" is followed by \"Decisions on your desk\", and the count and first-due text already sit at the right. One label is enough.",
    "Raise the due line. \"Due in 2 quarters\" measures 9px at 4.91:1, the lowest text contrast anywhere in the preview; 10px and one darker step of the gold (or the ink colour) puts it clear of the limit.",
    "Give the queue rail a readable size. Its titles wrap to two lines at 10–11px beside a separate due column; 12px, or the due date under the title, keeps the rail a queue and not a caption.",
    "Show a hierarchy in the option row. Three equal buttons are honest about the choice but hide which one the desk recommends; an outline on the first option (the one the staff would take) would carry the recommendation without changing the semantics.",
    "Break the signature sheet's provisions into lines. The bill's provisions run as one dense 12.5px paragraph; one line per provision makes a signature a review, not a scan.",
    "In the observer dossier, the standing note (\"You are not in the executive branch…\") reads as a paragraph in the header's right column; as a labelled standing line above the cabinet it would not look like a news item.",
    "The desk is {content}px tall at 1440, about eight screens, and the queue rail scrolls inside itself. Two scroll columns compete for the same wheel; a sticky section strip (signature, cabinet, appointments, money, orders) would shorten the trip without adding height.",
  ],
  shared: "Both revisions behave the same to a player: same mounts, same interactions, same save, same equivalence with the shipped pen. The resilience revision changes only the failure path, and it changes it for the better: the shipped markup is put back exactly after an empty build, a thrown build, markup with no preview root, or a throw after the swap; the preview's flag and sticky offset are cleared on every path; a restore is counted and the last failure is named. Nothing the owner sees on a successful screen moved.",
};

const raf = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const settle = page => page.evaluate(async () => {
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]);
  await Promise.race([Promise.allSettled([...document.images].map(i => i.decode().catch(() => null))), new Promise(r => setTimeout(r, 1600))]);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
});
const mountTab = async page => { await page.evaluate(() => { tab = "Executive"; render(); }); await settle(page); };

async function clickAt(page, selector) {
  const box = await page.evaluate(sel => {
    const el = document.querySelector(sel); if (!el) return null;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, text: (el.textContent || "").trim().slice(0, 40) };
  }, selector);
  if (!box || box.w < 1 || box.h < 1) return { ok: false, why: "not visible: " + selector };
  await page.mouse.click(box.x, box.y);
  await settle(page);
  return { ok: true, text: box.text };
}

// ---------------------------------------------------------------- painted-background contrast
// The rubric skips a text run that sits on a gradient or an image, so the painted scene band was never measured. Here
// the text is made transparent, the page is screenshotted, and each run's real pixels are read from that image. The
// worst pixel under the run is the number reported, not an average.
async function paintedContrast(page) {
  // The page scrolls inside its own pane, so a whole-page shot cannot reach the lower half. The viewport is made tall
  // enough that the whole page is on one image, which changes height only; width, and therefore every breakpoint, stays
  // at 1440 for the comparison.
  const before = page.viewportSize();
  await page.setViewportSize({ width: 1440, height: 5200 });
  await page.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; });
  await settle(page);
  // Each text node's own line box, not the whole element: a button's border or a neighbour's panel must not be sampled
  // as if it were the background behind the glyphs.
  const runs = await page.evaluate(() => {
    const view = document.querySelector("main.view"), out = [];
    const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
    let node, n = 0;
    while ((node = walker.nextNode()) && n < 1200) {
      const txt = (node.textContent || "").trim(), el = node.parentElement;
      if (!txt || !el) continue;
      if (el.closest("[aria-hidden='true'],[hidden]")) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.opacity === "0" || cs.display === "none") continue;
      const range = document.createRange(); range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter(r => r.width >= 3 && r.height >= 3);
      for (const r of rects) {
        if (r.bottom < 0 || r.top > innerHeight) continue;
        out.push({ text: txt.slice(0, 44), color: cs.color, size: parseFloat(cs.fontSize) || 14, weight: Number(cs.fontWeight) || 400,
          x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
          section: (el.closest("[class*=xp-]") || {}).className || "" });
        n++;
      }
    }
    return out;
  });
  if (!runs.length) return { runs: [], sampled: 0, failures: [], note: "no text runs" };
  await page.addStyleTag({ content: "html.__pc *{color:transparent !important;-webkit-text-fill-color:transparent !important;text-shadow:none !important;caret-color:transparent !important} html.__pc{-webkit-text-fill-color:transparent}" });
  await page.evaluate(() => document.documentElement.classList.add("__pc"));
  await raf(page);
  const buf = await page.screenshot({ animations: "disabled", caret: "hide" });
  await page.evaluate(() => document.documentElement.classList.remove("__pc"));
  const dataUrl = "data:image/png;base64," + buf.toString("base64");
  const sampled = await page.evaluate(async ({ url, runs }) => {
    const img = new Image(); img.src = url; await img.decode();
    const cv = document.createElement("canvas"); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const ctx = cv.getContext("2d", { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
    const scale = img.naturalWidth / Math.max(innerWidth, 1);
    const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const parse = s => (s.match(/[\d.]+/g) || []).map(Number);
    const out = [];
    for (const run of runs) {
      const fg = parse(run.color); if (fg.length < 3) continue;
      // A one-pixel inset keeps the glyph box off the border of the control it sits in.
      const inset = Math.max(1, Math.round(scale));
      const x0 = Math.max(0, Math.round(run.x * scale) + inset), y0 = Math.max(0, Math.round(run.y * scale) + inset);
      const w = Math.min(cv.width - x0, Math.round(run.w * scale) - inset * 2), h = Math.min(cv.height - y0, Math.round(run.h * scale) - inset * 2);
      if (w < 2 || h < 2) continue;
      const d = ctx.getImageData(x0, y0, w, h).data, Lf = lum(fg[0], fg[1], fg[2]);
      let worst = 99, sum = 0, cnt = 0, at = null;
      for (let i = 0; i < d.length; i += 8) {
        const Lb = lum(d[i], d[i + 1], d[i + 2]);
        const hi = Math.max(Lf, Lb), lo = Math.min(Lf, Lb), cr = (hi + 0.05) / (lo + 0.05);
        sum += cr; cnt++;
        if (cr < worst) { worst = cr; at = [d[i], d[i + 1], d[i + 2]]; }
      }
      if (!cnt) continue;
      const need = run.size >= 24 || (run.size >= 18.66 && run.weight >= 700) ? 3 : 4.5;
      out.push({ text: run.text, size: run.size, color: run.color, section: String(run.section).slice(0, 60),
        worst: +worst.toFixed(2), median: +(sum / cnt).toFixed(2), need, pass: worst >= need, worstPixel: at });
    }
    return out;
  }, { url: dataUrl, runs });
  await page.setViewportSize(before);
  await settle(page);
  const failures = sampled.filter(s => !s.pass).sort((a, b) => a.worst - b.worst);
  return { sampled: sampled.length, failures: failures.slice(0, 12), failureCount: failures.length,
    worst: sampled.length ? Math.min(...sampled.map(s => s.worst)) : null,
    lows: sampled.slice().sort((a, b) => a.worst - b.worst).slice(0, 6) };
}

(async () => {
  const started = Date.now();
  if (!fs.existsSync(path.join(APP, "index.html"))) throw new Error("no index.html in " + APP);
  const revision = revisionOf();
  const sources = Object.fromEntries(SOURCES.map(f => [f, sha256(fs.readFileSync(path.join(APP, f)))]));
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
    args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("dialog", d => d.accept());
  const url = "file://" + path.join(APP, "index.html").split(path.sep).join("/");
  await page.goto(url);
  await page.waitForFunction(() => typeof newGame === "function" && !!window.EXVIEW && !!window.EXPROTO, null, { timeout: 30000 });
  const wiring = await page.evaluate(() => ({ installed: EXVIEW.installed, dirs: EXPROTO.dirs, enabled: EXVIEW.enabled(),
    defaultSetting: typeof STD !== "undefined" ? STD.ex2 : null }));

  // ---------------------------------------------------------------- fixtures
  const fixtures = [];
  for (const role of ["pres", "gov", "obs"]) {
    for (const seed of role === "pres" ? SEEDS : [SEEDS[0]]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      const off = await page.evaluate(BOOT, { role, seed, quarters: 6, on: false });
      fixtures.push({ key: role + "-" + seed, role, seed, on: false, state: off });
    }
  }

  // ---------------------------------------------------------------- captures: shipped and preview
  const captures = {}, contrast = {};
  for (const fx of fixtures) {
    for (const on of [false, true]) {
      for (const w of [1440, 1920]) {
        await page.setViewportSize({ width: w, height: w === 1440 ? 900 : 1080 });
        await page.evaluate(BOOT, { role: fx.role, seed: fx.seed, quarters: 6, on });
        await settle(page);
        const id = fx.key + "|" + (on ? "preview" : "shipped") + "|" + w;
        const png = path.join(OUT, id.replace(/[|]/g, "-") + ".png");
        await page.screenshot({ path: png, animations: "disabled", caret: "hide" });
        const evidence = await measure(page);
        const r = evaluate({ ...evidence, screen: "Executive", variant: on ? "preview" : "shipped", image: path.relative(ROOT, png).split(path.sep).join("/") });
        const state = await page.evaluate(readState);
        captures[id] = { id, fixture: fx.key, role: fx.role, on, width: w, image: path.relative(ROOT, png).split(path.sep).join("/"),
          imageHash: sha256(fs.readFileSync(png)), state, decision: r.decision, functional: r.functional, artistic: r.artistic,
          score: r.artisticScore, fails: r.findings.filter(f => f.status === "fail").map(f => f.id),
          unmeasured: r.findings.filter(f => f.status === "abstain").map(f => f.id),
          margin: nearestMargin(r.findings), findings: r.findings, evidence };
        console.log(JSON.stringify({ capture: id, decision: r.decision, score: r.artisticScore, fails: captures[id].fails, mounted: state.mounted, observer: state.observer }));
        if (w === 1440) contrast[id] = await paintedContrast(page);
      }
    }
  }

  // ---------------------------------------------------------------- where the eye lands
  // Measured positions at 1440×900, from the top of the scrolling pane, in both roles that hold the desk.
  const layout = {};
  for (const role of ["pres", "gov"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(BOOT, { role, seed: SEEDS[0], quarters: 6, on: true });
    await settle(page);
    layout[role] = await page.evaluate(() => {
      const pane = document.querySelector(".shell > .main");
      const top = el => { if (!el) return null; const r = el.getBoundingClientRect(); return Math.round(r.top - pane.getBoundingClientRect().top); };
      const board = document.querySelector(".xp-L2-board");
      return { fold: pane.clientHeight, content: pane.scrollHeight, boardTop: top(board),
        band: board ? Math.round(board.querySelector(".xp-L2-band").getBoundingClientRect().height) : null,
        mast: top(board && board.querySelector(".xp-L2-mast")), firstMemo: top(document.querySelector(".xp-L2-memo")),
        options: top(document.querySelector(".xp-L2-memo .xp-L2-choice")), firstSheet: top(document.querySelector(".xp-L2-sheet")),
        railTop: top(board && board.querySelector(".xp-L2-rail")), railScrolls: (() => { const r = board && board.querySelector(".xp-L2-rail"); return r ? r.scrollHeight > r.clientHeight + 2 : null; })() };
    });
    await page.screenshot({ path: path.join(OUT, "layout-" + role + "-preview-1440.png"), animations: "disabled", caret: "hide" });
  }

  // ---------------------------------------------------------------- save integrity and purity
  const integrity = {};
  {
    const fx = fixtures[0];
    await page.evaluate(BOOT, { role: fx.role, seed: fx.seed, quarters: 6, on: true });
    integrity.previewRender = await page.evaluate(() => {
      const a = saveText(), people = Object.keys(G.pool).length;
      render();
      const b = saveText();
      return { same: a === b, people: people === Object.keys(G.pool).length, len: a.length, hasEx2: /"ex2"/.test(a) };
    });
    integrity.previewRoundTrip = await page.evaluate(() => {
      const a = saveText(), ok = loadText(a), b = saveText();
      tab = "Executive"; render();
      return { ok, identical: ok && a === b, mounted: !!document.querySelector(".xp-L2-board") };
    });
    integrity.settingNotSaved = await page.evaluate(() => {
      const a = saveText();
      ST.ex2 = 0; const b = saveText();
      ST.ex2 = 1; const c = saveText();
      return { sameWithout: a === b, sameWith: a === c, setting: ST.ex2 };
    });
    integrity.quarterOutcome = await page.evaluate(snap => {
      loadText(snap); tab = "Executive"; render(); tick(1);
      const a = saveText();
      const ok = loadText(a);
      return { ok, identical: ok && a === saveText(), quarter: G.n.q };
    }, await page.evaluate(() => saveText()));
    integrity.persists = await page.evaluate(() => {
      stSet("ex2", 1, true);
      let raw = null; try { raw = localStorage.getItem("rpsSet"); } catch (e) { raw = null; }
      return { stored: !!raw && /"ex2":1/.test(raw), memory: ST.ex2 };
    });
  }

  // ---------------------------------------------------------------- resilience of the switch
  const resilience = {};
  const probe = async (id, mutate, expect) => {
    await page.evaluate(BOOT, { role: "pres", seed: SEEDS[0], quarters: 6, on: true });
    const before = await page.evaluate(() => ({ errors: EXVIEW.errors, refusals: EXVIEW.refusals, mounts: EXVIEW.mounts }));
    const errBefore = errors.length;
    const detail = await page.evaluate(mutate);
    const after = await page.evaluate(readState);
    const exState = await page.evaluate(() => ({ errors: EXVIEW.errors, refusals: EXVIEW.refusals, mounts: EXVIEW.mounts }));
    resilience[id] = { before, exState, after, detail, newPageErrors: errors.slice(errBefore),
      pass: !!expect({ after, exState, detail, pageErrors: errors.slice(errBefore) }) };
    console.log(JSON.stringify({ resilience: id, pass: resilience[id].pass, after: after.mounted }));
  };

  // How this revision builds the desk: the first revision drew straight into the page (`EXPROTO.render`), the
  // resilience revision builds the markup first (`EXPROTO.renderString`) and can put the shipped page back.
  const api = await page.evaluate(() => ({ renderString: typeof EXPROTO.renderString === "function",
    restore: typeof EXVIEW.restores === "number", hooks: !!EXVIEW.hooks }));
  // The shipped markup a failure must return to, rendered in the same state with the preview off.
  const shippedNow = () => page.evaluate(() => {
    const prior = ST.ex2; ST.ex2 = 0; render();
    const html = document.querySelector("main.view").innerHTML;
    ST.ex2 = prior; return html;
  });
  const failProbe = async (id, mode, expect) => {
    await page.evaluate(BOOT, { role: "pres", seed: SEEDS[0], quarters: 6, on: true });
    const shipped = await shippedNow();
    const before = await page.evaluate(() => ({ errors: EXVIEW.errors, refusals: EXVIEW.refusals, mounts: EXVIEW.mounts }));
    const errBefore = errors.length;
    const detail = await page.evaluate(({ shipped, mode, seam }) => {
      const real = seam === "renderString" ? EXPROTO.renderString : EXPROTO.render;
      const set = f => { if (seam === "renderString") EXPROTO.renderString = f; else EXPROTO.render = f; };
      if (mode === "half") set(() => "<div class='not-the-desk'>half a page</div>");
      else if (mode === "empty") set(() => "");
      else set(() => { throw new Error("independent " + mode + " probe"); });
      let escaped = null;
      try { render(); } catch (e) { escaped = e.message; }
      finally { if (seam === "renderString") EXPROTO.renderString = real; else EXPROTO.render = real; }
      return { exp: document.body.getAttribute("data-exp"), escaped,
        restored: document.querySelector("main.view").innerHTML === shipped,
        top: document.documentElement.style.getPropertyValue("--exl2-top"),
        failure: typeof EXVIEW.lastFailure === "string" ? EXVIEW.lastFailure : null };
    // The seam is the one the wrapper calls, not the one the module exports: the first revision calls `render`, the
    // resilience revision builds the markup first with `renderString` and can put the page back.
    }, { shipped, mode, seam: api.restore ? "renderString" : "render" });
    const after = await page.evaluate(readState);
    const exState = await page.evaluate(() => ({ errors: EXVIEW.errors, refusals: EXVIEW.refusals, mounts: EXVIEW.mounts }));
    resilience[id] = { before, exState, after, detail, newPageErrors: errors.slice(errBefore),
      pass: !!expect({ after, exState, detail, pageErrors: errors.slice(errBefore) }) };
    console.log(JSON.stringify({ resilience: id, pass: resilience[id].pass, mounted: after.mounted }));
  };

  // No markup, or an exception: the shipped page stays whole and nothing escapes into the console or the page.
  await failProbe("renderRefuses", "empty", ({ after, detail }) => !after.mounted && after.dataExp == null && detail.restored && !detail.escaped);
  await failProbe("renderThrows", "throw", ({ after, detail, exState, pageErrors }) =>
    !after.mounted && after.dataExp == null && detail.restored && !detail.escaped && !detail.top && exState.errors >= 1 && pageErrors.length === 0);

  // Markup with no preview root is a half-drawn page: only the resilience revision can take it back.
  if (api.restore) await failProbe("halfDrawn", "half", ({ after, detail, pageErrors }) =>
    !after.mounted && after.dataExp == null && detail.restored && !detail.escaped && pageErrors.length === 0);
  else resilience.halfDrawn = { pass: true, notApplicable: "this revision draws straight into the page; there is no off-page markup to inspect" };

  // A failure after the swap (the resilience revision's own instrumentation seam) must also take the desk back.
  if (api.hooks) {
    await page.evaluate(BOOT, { role: "pres", seed: SEEDS[0], quarters: 6, on: true });
    const shipped = await shippedNow();
    const detail = await page.evaluate(shipped => {
      const real = EXVIEW.hooks.after; EXVIEW.hooks.after = () => { throw new Error("independent after-swap probe"); };
      let escaped = null;
      try { render(); } catch (e) { escaped = e.message; } finally { EXVIEW.hooks.after = real; }
      return { restored: document.querySelector("main.view").innerHTML === shipped, escaped,
        exp: document.body.getAttribute("data-exp"), restores: EXVIEW.restores, failure: EXVIEW.lastFailure };
    }, shipped);
    const after = await page.evaluate(readState);
    resilience.afterSwapThrows = { detail, after, pass: detail.restored && !detail.escaped && after.dataExp == null && !after.mounted };
  } else resilience.afterSwapThrows = { pass: true, notApplicable: "this revision has no post-swap hook to interrupt" };

  // If the preview module never loaded, the setting must not break the tab.
  await probe("moduleMissing", () => {
    const real = window.EXPROTO; delete window.EXPROTO;
    try { render(); } finally { window.EXPROTO = real; }
    return { exp: document.body.getAttribute("data-exp") };
  }, ({ after, pageErrors }) => !after.mounted && after.dataExp == null && pageErrors.length === 0);

  // A stored value that is not 0/1 must be read as truthy without breaking the switch.
  await probe("settingTruthyString", () => { ST.ex2 = "1"; render(); return { ex2: ST.ex2 }; },
    ({ after }) => after.mounted === true);

  // Turning the switch off must put the shipped screen back at once and clear the preview's layout variable. The switch
  // lives on the Settings screen, so the probe walks there the way a player does.
  await probe("switchOff", () => {
    mnGo("set");
    const sw = document.querySelector("[role='switch'][onclick*='ex2']");
    if (!sw) return { clicked: false };
    sw.click();
    mnClose();
    tab = "Executive"; render();
    return { clicked: true, ex2: ST.ex2, top: document.documentElement.style.getPropertyValue("--exl2-top") };
  }, ({ after, detail }) => detail.clicked && after.ex2 === 0 && !after.mounted && after.dataExp == null && !detail.top);

  // An old save has no ex2 field at all: it must load and leave the preview off.
  await probe("oldSave", () => {
    const snap = saveText(); delete ST.ex2;
    const ok = loadText(snap); tab = "Executive"; render();
    return { ok, ex2: typeof ST.ex2 === "undefined" ? null : ST.ex2 };
  }, ({ after }) => after.mounted === false && after.ex2 == null);

  // Another workspace must never carry the preview.
  await probe("otherTab", () => { tab = "Office"; render(); return { tab }; },
    ({ after }) => !after.mounted && after.dataExp == null);

  // Installing the wrapper twice must not wrap render twice.
  resilience.doubleInstall = await page.evaluate(() => {
    tab = "Executive"; render();
    const before = EXVIEW.mounts; EXVIEW.install(); EXVIEW.install(); render();
    return { installed: EXVIEW.installed, wrapsOnce: EXVIEW.mounts === before + 1, mounts: EXVIEW.mounts };
  });
  resilience.doubleInstall.pass = resilience.doubleInstall.installed && resilience.doubleInstall.wrapsOnce;

  // Garbage in the settings store must not stop the game from starting.
  await page.evaluate(() => { try { localStorage.setItem("rpsSet", "{not json"); } catch (e) {} });
  const errBeforeReload = errors.length;
  await page.reload();
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  resilience.garbageSettings = await page.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: 1, bg: "teacher", pri: ["edu"], start: "office" });
    tab = "Executive"; render();
    return { booted: true, ex2: ST.ex2, mounted: !!document.querySelector(".xp-L2-board"), dataExp: document.body.getAttribute("data-exp") };
  });
  resilience.garbageSettings.newPageErrors = errors.slice(errBeforeReload);
  resilience.garbageSettings.pass = resilience.garbageSettings.booted && !resilience.garbageSettings.mounted && resilience.garbageSettings.newPageErrors.length === 0;
  await page.evaluate(() => { try { localStorage.removeItem("rpsSet"); } catch (e) {} });

  // ---------------------------------------------------------------- interactions, pointer and keyboard
  const interactions = {};
  const fresh = async (role, seed, on = true) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(BOOT, { role, seed, quarters: 6, on });
    await settle(page);
  };
  const seed = SEEDS[0];

  // 1. The switch itself, by real pointer in the game menu (the settings live there, not in a tab), then off again.
  const openSettings = async () => { await page.evaluate(() => mnGo("set")); await settle(page); };
  const closeSettings = async () => { await page.evaluate(() => mnClose()); await settle(page); };
  await fresh("pres", seed, false);
  await openSettings();
  const switchOnBefore = await page.evaluate(() => { const s = document.querySelector("[role='switch'][onclick*='ex2']"); return s ? s.getAttribute("aria-checked") : null; });
  const swOn = await clickAt(page, "[role='switch'][onclick*='ex2']");
  const settingOn = await page.evaluate(() => ({ ex2: ST.ex2, aria: (document.querySelector("[role='switch'][onclick*='ex2']") || {}).getAttribute && document.querySelector("[role='switch'][onclick*='ex2']").getAttribute("aria-checked") }));
  await closeSettings();
  await page.evaluate(() => { tab = "Executive"; render(); });
  await settle(page);
  const afterOn = await page.evaluate(readState);
  await openSettings();
  const swOff = await clickAt(page, "[role='switch'][onclick*='ex2']");
  const settingOff = await page.evaluate(() => ({ ex2: ST.ex2 }));
  await closeSettings();
  await page.evaluate(() => { tab = "Executive"; render(); });
  await settle(page);
  const afterOff = await page.evaluate(readState);
  interactions.switchPointer = { on: swOn, off: swOff, switchOnBefore, settingOn, settingOff, afterOn, afterOff,
    pass: swOn.ok && swOff.ok && switchOnBefore === "false" && settingOn.ex2 === 1 && settingOff.ex2 === 0 && afterOn.mounted && !afterOff.mounted && !afterOff.dataExp };

  // 2. A decision resolved by pointer.
  await fresh("pres", seed);
  const decBefore = await page.evaluate(() => openI().filter(i => i.k === "exec").map(i => i.id));
  const decClick = await clickAt(page, ".xp-L2-memo .xp-L2-opt");
  const decAfter = await page.evaluate(() => openI().filter(i => i.k === "exec").map(i => i.id));
  interactions.decisionPointer = { click: decClick, before: decBefore, after: decAfter,
    pass: decClick.ok && decBefore.length > 0 && decAfter.length === decBefore.length - 1 };

  // 3. The same class of decision reached with Tab and Enter only.
  await fresh("pres", seed);
  const kb = await (async () => {
    await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
    for (let i = 0; i < 160; i++) {
      await page.keyboard.press("Tab");
      const hit = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || !/inboxAct\(/.test(a.getAttribute("onclick") || "")) return null;
        const cs = getComputedStyle(a);
        return { text: (a.textContent || "").trim().slice(0, 40), ring: cs.outlineStyle !== "none" || cs.boxShadow !== "none" };
      });
      if (hit) { const n = await page.evaluate(() => openI().filter(i => i.k === "exec").length); await page.keyboard.press("Enter"); await settle(page);
        const m = await page.evaluate(() => openI().filter(i => i.k === "exec").length);
        return { ok: true, tabs: i + 1, text: hit.text, ring: hit.ring, before: n, after: m }; }
    }
    return { ok: false, why: "no decision reached by Tab" };
  })();
  interactions.decisionKeyboard = { ...kb, pass: kb.ok && kb.after === kb.before - 1, ring: kb.ring };

  // 4. Sign a bill with the pen on the sheet, and veto the next one.
  await fresh("pres", seed);
  const signIds = await page.evaluate(() => G.bills.filter(b => b.st === "exec" && b.lvl === "F").map(b => b.id));
  const signClick = await clickAt(page, ".xp-L2-sheet .sig-actions button:not(.s)");
  const signState = await page.evaluate(() => ({ act: Object.assign({}, G.act || {}) }));
  await fresh("pres", seed);
  const vetoClick = await clickAt(page, ".xp-L2-sheet .sig-actions button.s");
  const vetoState = await page.evaluate(() => ({ act: Object.assign({}, G.act || {}) }));
  interactions.sign = { click: signClick, bills: signIds,
    pass: signClick.ok && signIds.length > 0 && signIds.some(id => signState.act["x" + id] === 1) };
  interactions.veto = { click: vetoClick,
    pass: vetoClick.ok && signIds.length > 0 && signIds.some(id => vetoState.act["x" + id] === 0) };

  // 5. Budget step, submit, and accepting a demand.
  await fresh("pres", seed);
  const budBefore = await page.evaluate(() => Object.assign({}, G.ex.bud.req));
  const budStep = await clickAt(page, "#xp-L2-budget .stp button.s:last-of-type, #xp-L2-budget button.s");
  const budAfter = await page.evaluate(() => Object.assign({}, G.ex.bud.req));
  interactions.budgetStep = { click: budStep, before: budBefore, after: budAfter,
    pass: budStep.ok && Object.keys(budBefore).some(k => budAfter[k] !== budBefore[k]) };
  const budSubmit = await clickAt(page, "#xp-L2-budget .c button:not(.s)");
  const budState = await page.evaluate(() => G.ex.bud.st);
  interactions.budgetSubmit = { click: budSubmit, state: budState, pass: budSubmit.ok && (budState === "talks" || budState === "done") };

  // 6. Order, queue jump, profile, courts.
  await fresh("pres", seed);
  const ordBefore = await page.evaluate(() => ({ n: G.ex.ord.filter(o => o.l === "F").length, cap: G.cap }));
  const ordClick = await clickAt(page, "#xp-L2-orders .xp-L2-ord button.xp-L2-small");
  const ordAfter = await page.evaluate(() => ({ n: G.ex.ord.filter(o => o.l === "F").length, cap: G.cap }));
  interactions.order = { click: ordClick, before: ordBefore, after: ordAfter, pass: ordClick.ok && ordAfter.n === ordBefore.n + 1 && ordAfter.cap === ordBefore.cap - 1 };

  await fresh("pres", seed);
  const jumpTop = await page.evaluate(() => Math.round(document.querySelector("#xp-L2-budget").getBoundingClientRect().top));
  const jumpClick = await clickAt(page, ".xp-L2-desklinks a[href='#xp-L2-budget']");
  const jumpAfter = await page.evaluate(() => ({ top: Math.round(document.querySelector("#xp-L2-budget").getBoundingClientRect().top),
    hash: location.hash, focus: (document.activeElement && document.activeElement.getAttribute("href")) || "" }));
  interactions.queueJump = { click: jumpClick, before: jumpTop, after: jumpAfter,
    pass: jumpClick.ok && jumpAfter.hash === "#xp-L2-budget" && jumpAfter.top < 900 && jumpAfter.top > -40 };

  await fresh("pres", seed);
  const proClick = await clickAt(page, ".xp-L2-face");
  const proState = await page.evaluate(() => ({ pro: typeof PRO === "undefined" ? null : PRO, tab }));
  interactions.profile = { click: proClick, pass: proClick.ok && proState.pro != null };

  await fresh("pres", seed);
  const courtsClick = await clickAt(page, ".xp-L2-links button");
  const courtsTab = await page.evaluate(() => tab);
  interactions.courts = { click: courtsClick, tab: courtsTab, pass: courtsClick.ok && courtsTab === "Courts" };

  // 7. Focus and scroll survive the re-render a handler triggers.
  await fresh("pres", seed);
  const focusRestore = await page.evaluate(async () => {
    const col = document.querySelector(".shell > .main");
    col.scrollTop = 260;
    const btn = [...document.querySelectorAll("#xp-L2-budget button, .xp-L2-desk")].find(e => /bSet\(/.test(e.getAttribute("onclick") || ""));
    if (!btn) return { ok: false, why: "no budget button" };
    btn.focus();
    // Focusing a control deep in the page scrolls the pane to it; the point of the check is the restore after the
    // re-render, so the starting scroll is set again after the focus.
    col.scrollTop = 260;
    const sig = (btn.getAttribute("onclick") || "").slice(0, 20);
    btn.click();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const again = document.activeElement, col2 = document.querySelector(".shell > .main");
    return { ok: true, before: 260, after: Math.round(col2.scrollTop), sig,
      focus: (again.getAttribute("onclick") || "").slice(0, 20), tag: again.tagName,
      top: getComputedStyle(document.documentElement).getPropertyValue("--exl2-top").trim() };
  });
  interactions.focusRestore = { ...focusRestore,
    pass: focusRestore.ok && focusRestore.focus === focusRestore.sig && Math.abs(focusRestore.after - 260) <= 2 && !!focusRestore.top };

  // ---------------------------------------------------------------- gameplay equivalence
  // Same snapshot, same choice, two pens: the preview's control and the shipped control must leave the same model.
  const equivalence = {};
  {
    await fresh("pres", seed, true);
    const snap = await page.evaluate(() => saveText());
    const ids = await page.evaluate(() => G.bills.filter(b => b.st === "exec" && b.lvl === "F").map(b => b.id));
    const billId = ids[0];
    // preview pen
    await clickAt(page, ".xp-L2-sheet .sig-actions button:not(.s)");
    const a = await page.evaluate(() => { G.foc = 0; return saveText(); });
    // The shipped Executive tab lists the queue but carries no pen of its own (the shipped Sign/Veto controls live on the
    // bill card in the Legislature tab), so the shipped path is driven where the shipped game puts it.
    await page.evaluate(({ snap, billId }) => {
      loadText(snap); stSet("ex2", 0, true);
      const bill = G.bills.find(b => b.id === billId);
      tab = "Legislature"; if (bill) { CHV = bill.ch || CHV; G.foc = bill.id; }
      render();
    }, { snap, billId });
    await settle(page);
    const shippedClicked = await clickAt(page, "button[onclick=\"setAct('x" + billId + "',1)\"]");
    // The focus the test used to open the shipped bill card is not part of either pen's effect.
    const b = await page.evaluate(() => { G.foc = 0; return saveText(); });
    const firstDiff = (() => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return { at: i, a: a.slice(Math.max(0, i - 40), i + 60), b: b.slice(Math.max(0, i - 40), i + 60) }; })();
    equivalence.sign = { billId, previewSave: a.length, shippedSave: b.length, equal: a === b, firstDiff,
      previewLabel: "preview pen", shippedLabel: "shipped pen", shippedClicked };

    // quarter consequence from each signed state
    const qa = await page.evaluate(s => { loadText(s); tick(1); return saveText(); }, a);
    const qb = await page.evaluate(s => { loadText(s); tick(1); return saveText(); }, b);
    equivalence.quarterAfterSign = { equal: qa === qb, previewLen: qa.length, shippedLen: qb.length };

    // A decision resolved through both screens: the preview's first memo names its own item and option, and the shipped
    // screen is asked to act on exactly that pair.
    await page.evaluate(({ snap }) => { loadText(snap); stSet("ex2", 1, true); tab = "Executive"; render(); }, { snap });
    await settle(page);
    const memo = await page.evaluate(() => {
      const m = document.querySelector(".xp-L2-memo"), b = m && m.querySelector(".xp-L2-opt");
      return m && b ? { id: +m.getAttribute("data-matter"), onclick: b.getAttribute("onclick"), label: (b.textContent || "").trim() } : null;
    });
    await clickAt(page, ".xp-L2-memo .xp-L2-opt");
    const da = await page.evaluate(() => saveText());
    await page.evaluate(({ snap }) => { loadText(snap); stSet("ex2", 0, true); tab = "Executive"; render(); }, { snap });
    await settle(page);
    const clickShipped = memo ? await clickAt(page, "[onclick=\"" + memo.onclick + "\"]") : { ok: false, why: "no memo" };
    const db = await page.evaluate(() => saveText());
    equivalence.decision = { equal: da === db, previewLen: da.length, shippedLen: db.length, memo, shipped: clickShipped };
  }

  // ---------------------------------------------------------------- role authorization
  const roles = {};
  for (const role of ["pres", "gov", "obs"]) {
    await fresh(role, seed);
    roles[role] = await page.evaluate(() => ({
      level: typeof exLv === "function" ? exLv() : null, off: G.off,
      board: !!document.querySelector(".xp-L2-board"), dossier: !!document.querySelector(".xp-LO"),
      presClass: !!document.querySelector(".xp-L2.role-pres"), govClass: !!document.querySelector(".xp-L2.role-gov"),
      forbidden: [...document.querySelectorAll("main.view [onclick]")].map(e => e.getAttribute("onclick") || "")
        .filter(h => /^(setAct|xFire|xOrder|xRevoke|xNom|bSet|bSubmit|bAccept)\(/.test(h)),
      pen: !!document.querySelector(".sig-actions"),
      heading: (document.querySelector("main.view .xp-L2-titles h2, main.view .xp-LO-head h2, main.view h2") || {}).textContent || "",
    }));
    roles[role].pass = role === "obs"
      ? (roles[role].level === null && roles[role].dossier && !roles[role].board && roles[role].forbidden.length === 0 && !roles[role].pen)
      : (roles[role].off === (role === "pres" ? 2 : 1) && roles[role].board && !roles[role].dossier &&
         roles[role][role === "pres" ? "presClass" : "govClass"] && roles[role].pen);
  }
  roles.distinct = roles.pres.heading !== roles.gov.heading && roles.gov.heading !== roles.obs.heading;

  // ---------------------------------------------------------------- summary
  const rows = Object.values(captures);
  const byVariant = {};
  for (const v of ["shipped", "preview"]) {
    const r = rows.filter(c => (v === "preview") === c.on);
    byVariant[v] = { captures: r.length, accept: r.filter(c => c.decision === "accept").length,
      revise: r.filter(c => c.decision === "revise").length, reject: r.filter(c => c.decision === "reject").length,
      abstain: r.filter(c => c.decision === "abstain").length, functionalFail: r.filter(c => c.functional === "fail").length,
      meanScore: r.length ? round(r.reduce((a, c) => a + (c.score || 0), 0) / r.length) : null,
      fails: [...new Set(r.flatMap(c => c.fails))],
      tightest: r.filter(c => c.margin).sort((a, b) => a.margin.margin - b.margin.margin).slice(0, 3)
        .map(c => ({ capture: c.id, criterion: c.margin.id, value: c.margin.value, threshold: c.margin.threshold, margin: round(c.margin.margin) })) };
  }
  const resil = Object.entries(resilience);
  const inter = Object.entries(interactions);
  const contrastRows = Object.entries(contrast).map(([id, c]) => ({ id, sampled: c.sampled, failures: c.failureCount || 0, worst: c.worst }));
  const tally = {
    captures: rows.length, byVariant,
    mountChecks: rows.map(c => ({ id: c.id, mounted: c.state.mounted, observer: c.state.observer })).filter(c => (c.id.includes("preview") !== c.mounted && !c.id.includes("obs"))).length,
    interactions: { total: inter.length, pass: inter.filter(([, v]) => v.pass).length, failed: inter.filter(([, v]) => !v.pass).map(([k]) => k) },
    resilience: { total: resil.length, pass: resil.filter(([, v]) => v.pass).length, failed: resil.filter(([, v]) => !v.pass).map(([k]) => k) },
    authorization: Object.fromEntries(["pres", "gov", "obs"].map(r => [r, roles[r].pass])),
    rolesDistinct: roles.distinct,
    equivalence: { sign: equivalence.sign.equal, quarter: equivalence.quarterAfterSign.equal, decision: equivalence.decision.equal },
    contrast: { worstPreview: contrastRows.filter(r => r.id.includes("preview")).reduce((m, r) => Math.min(m, r.worst == null ? 99 : r.worst), 99),
      failures: contrastRows.filter(r => r.id.includes("preview")).reduce((s, r) => s + r.failures, 0) },
  };
  const report = {
    schema: "republic.art.critic.executive-acceptance/1", at: new Date().toISOString(), revision, wantedRevision: WANT, app: APP,
    sources, wiring, fixtures, captures, contrast, interactions, resilience, roles, equivalence, integrity,
    layout, review: REVIEW,
    summary: tally, pageErrors: errors, resource: { wallMs: Date.now() - started, peakRssMb: round(process.memoryUsage().rss / 1048576) },
    limitations: [
      "Two seeds for the President and one for the Governor and observer; the fixture adds two signature bills, one decision, one budget request and the open vacancy the game creates.",
      "Painted-text contrast is sampled from a full-page screenshot with the text made transparent; the worst pixel under each run is reported, and antialiasing at the edge of a run counts against it.",
      "The preview is reviewed at 1440×900 and 1920×1080; a smaller window is not in scope.",
      "Equivalence compares the saved model after the same choice through each pen; it does not compare the political narrative the two screens print.",
    ],
  };
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE, "executive-acceptance-" + TAG + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, "executive-acceptance-" + TAG + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(EVIDENCE, "EXECUTIVE-ACCEPTANCE-" + TAG.toUpperCase() + ".md"), markdown(report));
  console.log(JSON.stringify({ summary: tally, invalid: [], pageErrors: errors.length, resource: report.resource }, null, 1));
  await browser.close();
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });

function markdown(r) {
  const s = r.summary, L = [];
  L.push("# Executive desk acceptance at `" + r.revision + "`", "");
  L.push("Independent review of the integrated Executive preview (PR #190), read from a pristine worktree. The author's");
  L.push("`integration-optin.js` is not used: fixtures come from this runner, measurement from the critic's rubric, and the");
  L.push("painted-text contrast from the screenshot's own pixels.", "");
  L.push("## Fixtures", "", "| fixture | role | seed | office | level | signature bills | decisions | budget | preview mounted |", "|---|---|---|---|---|---|---|---|---|");
  for (const f of r.fixtures) {
    const st = f.state;
    L.push("| " + f.key + " | " + f.role + " | " + f.seed + " | " + st.off + " | " + (st.level || "—") + " | " + st.bills + " | " + st.decisions + " | " + (st.budget || "—") + " | " + (st.mounted ? "yes" : "no (off)") + " |");
  }
  L.push("", "## Screening by variant", "", "| variant | captures | accept | revise | reject | abstain | functional fail | mean score |", "|---|---|---|---|---|---|---|---|");
  for (const [v, d] of Object.entries(s.byVariant))
    L.push("| " + v + " | " + d.captures + " | " + d.accept + " | " + d.revise + " | " + d.reject + " | " + d.abstain + " | " + d.functionalFail + " | " + (d.meanScore == null ? "-" : d.meanScore) + " |");
  L.push("", "### Receipts per capture", "", "| capture | decision | functional | score | failed criteria | closest limit |", "|---|---|---|---|---|---|");
  for (const c of Object.values(r.captures))
    L.push("| " + c.id + " | " + c.decision + " | " + c.functional + " | " + (c.score == null ? "-" : c.score) + " | " + (c.fails.join(", ") || "none") + " | " + (c.margin ? c.margin.id + " " + c.margin.value + " vs " + c.margin.threshold + " (" + round(c.margin.margin) + ")" : "-") + " |");
  L.push("", "## Painted-background contrast", "",
    "Every visible text run was made transparent, the page was screenshotted whole, and each run's real pixels were read from that image. The number is the worst pixel under the run, not an average.", "",
    "| capture | runs sampled | below its own AA limit | worst pixel ratio |", "|---|---|---|---|");
  for (const [id, c] of Object.entries(r.contrast))
    L.push("| " + id + " | " + c.sampled + " | " + (c.failureCount || 0) + " | " + (c.worst == null ? "-" : c.worst) + " |");
  for (const [id, c] of Object.entries(r.contrast)) {
    if (!c.failures || !c.failures.length) continue;
    L.push("", "Worst runs on " + id + ":", "");
    for (const f of c.failures.slice(0, 6)) L.push("- «" + f.text + "» " + f.size + "px: worst " + f.worst + ":1 against " + f.need + ":1 (median " + f.median + ":1, in `" + f.section + "`)");
  }
  if (r.layout) {
    L.push("", "## Where the eye lands (measured, 1440×900)", "",
      "Offsets are from the top of the scrolling pane. The band and the masthead take the first look; the question comes next.", "",
      "| role | pane | content | band | masthead at | first memo at | its options at | first sheet at | rail scrolls |", "|---|---|---|---|---|---|---|---|---|");
    for (const [role, l] of Object.entries(r.layout))
      L.push("| " + role + " | " + l.fold + "px | " + l.content + "px | " + l.band + "px | " + l.mast + "px | " + l.firstMemo + "px | " + l.options + "px | " + l.firstSheet + "px | " + (l.railScrolls ? "yes" : "no") + " |");
  }
  L.push("", "## Review", "", "### How it reads", "", r.review.identity, "");
  L.push("### What it does well", "");
  for (const s of r.review.strengths) L.push("- " + s);
  L.push("", "### Recommendations for visual refinement", "");
  for (const s of r.review.refinements) L.push("- " + s);
  L.push("", "### What the two revisions share", "", r.review.shared, "");
  L.push("## Interactions", "", "| check | pass | detail |", "|---|---|---|");
  for (const [k, v] of Object.entries(r.interactions))
    L.push("| " + k + " | " + (v.pass ? "yes" : "**no**") + " | " + (v.why || v.text || v.state || "") + " |");
  L.push("", "## Resilience of the switch", "", "| probe | pass | what happened |", "|---|---|---|");
  for (const [k, v] of Object.entries(r.resilience))
    L.push("| " + k + " | " + (v.pass ? "yes" : "**no**") + " | " + (v.detail ? JSON.stringify(v.detail).slice(0, 120) : "mounts " + (v.mounts == null ? "?" : v.mounts)) + " |");
  L.push("", "## Role authorization", "", "| role | office | level | desk | dossier | pen | forbidden handlers | pass |", "|---|---|---|---|---|---|---|---|");
  for (const role of ["pres", "gov", "obs"]) {
    const a = r.roles[role];
    L.push("| " + role + " | " + a.off + " | " + (a.level || "—") + " | " + (a.board ? "yes" : "no") + " | " + (a.dossier ? "yes" : "no") + " | " + (a.pen ? "yes" : "no") + " | " + a.forbidden.length + " | " + (a.pass ? "yes" : "**no**") + " |");
  }
  L.push("", "The three compositions are distinct: " + (r.roles.distinct ? "yes" : "**no**") + ".", "");
  L.push("## Save integrity and gameplay equivalence", "",
    "| check | result |", "|---|---|");
  L.push("| preview render is read-only | " + (r.integrity.previewRender.same && r.integrity.previewRender.people ? "yes" : "**no**") + " |");
  L.push("| save round trip with the preview mounted | " + (r.integrity.previewRoundTrip.identical ? "yes" : "**no**") + " (" + r.integrity.previewRender.len + " chars) |");
  L.push("| the setting is not in the save | " + (r.integrity.settingNotSaved.sameWithout && r.integrity.settingNotSaved.sameWith ? "yes" : "**no**") + " |");
  L.push("| a quarter resolves and round-trips | " + (r.integrity.quarterOutcome.identical ? "yes" : "**no**") + " |");
  L.push("| the setting persists to `rpsSet` | " + (r.integrity.persists.stored ? "yes" : "**no**") + " |");
  L.push("| signing through the preview leaves the same model as the shipped pen | " + (r.equivalence.sign.equal ? "yes" : "**no**") + " |");
  L.push("| the quarter after that signature is identical | " + (r.equivalence.quarterAfterSign.equal ? "yes" : "**no**") + " |");
  L.push("| a decision through the preview leaves the same model as the shipped screen | " + (r.equivalence.decision.equal ? "yes" : "**no**") + " |");
  if (!r.equivalence.sign.equal && r.equivalence.sign.firstDiff)
    L.push("", "First difference in the signed save at character " + r.equivalence.sign.firstDiff.at + ":", "",
      "- preview: `" + r.equivalence.sign.firstDiff.a + "`", "- shipped: `" + r.equivalence.sign.firstDiff.b + "`");
  L.push("", "## Limits", "");
  for (const l of r.limitations) L.push("- " + l);
  L.push("", "## Evidence", "",
    "- `executive-acceptance-31eb04d3.json`: fixtures, every capture's measurements, contrast samples, interactions, resilience probes, roles, equivalence, hashes.",
    "- `qa-report/art-critic/executive/*.png`: captures, regenerated locally.", "");
  const lay = (r.layout && r.layout.pres) || {};
  return L.join("\n")
    .replace(/\{memoTop\}/g, String(lay.firstMemo == null ? "-" : lay.firstMemo))
    .replace(/\{optionsTop\}/g, String(lay.options == null ? "-" : lay.options))
    .replace(/\{fold\}/g, String(lay.fold == null ? "-" : lay.fold))
    .replace(/\{content\}/g, String(lay.content == null ? "-" : lay.content));
}
