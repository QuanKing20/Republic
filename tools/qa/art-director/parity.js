"use strict";
// EXECUTIVE-L-PRODUCTION-PARITY evidence path.
//
//   node tools/qa/art-director/parity.js
//
// Candidate L (19174101) is immutable and still drawn from `prototypes/executive.js`; direction L2 is the
// production-parity extension of it, and LO is the read-only dossier a legislator sees when the office is
// somebody else's. A screenshot cannot prove an Executive workspace is usable, so this runner:
//
//   1. reads the shipped `vX()` screen and records every handler it actually offers (the inventory);
//   2. requires each state-changing Executive handler to exist in L2 / LO where the role allows it, and
//      proves each one by clicking it and reading the model;
//   3. proves rendering is read-only (saveText unchanged) for President, Governor and observer;
//   4. proves the three role compositions are not the same screen (plate, title, layout, parchment, actions);
//   5. captures 1440x900 and 1920x1080 for each role, and the immutable L beside L2 for comparison.
//
// A critic still decides whether the design is better. This measures parity, reach, contrast and difference.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
const { diffShare } = require("./pack-rules");
const { a11y, signature } = require("./probe");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-executive-parity");
const WIDTHS = [1440, 1920], SIZES = { 1440: 900, 1920: 1080 }, QUARTERS = 6;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const blob = f => { const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const stage = m => process.stderr.write("[parity " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

// The handlers the shipped Executive desk offers, and whether a prototype has to carry them itself.
// `revealWorkspaceSection` is a jump on the shipped screen; L2 brings those desks inline, so the runner
// requires the target section instead of the jump, and says so rather than pretending the jump exists.
const REQUIRED = [
  { id: "inboxAct", re: /inboxAct\(\d+,'[\w:]+'\)/, what: "choose an option on a decision" },
  { id: "bSet", re: /bSet\('[a-z]+',-?1\)/, what: "move an appropriations area by 4%" },
  { id: "bSubmit", re: /bSubmit\(\)/, what: "submit or renegotiate the budget" },
  { id: "bAccept", re: /bAccept\(\d+\)/, what: "accept a chamber demand" },
  { id: "sign", re: /setAct\('x\d+',1\)/, what: "sign a bill" },
  { id: "veto", re: /setAct\('x\d+',0\)/, what: "veto a bill" },
  { id: "xNom", re: /xNom\(\d+,\d\)/, what: "nominate a cabinet head" },
  { id: "xNomAll", re: /xNomAll\('[FS]'\)/, what: "staff-nominate every vacancy" },
  { id: "xFire", re: /xFire\('[FS]','[a-z]+'\)/, what: "dismiss a department head" },
  { id: "xOrder", re: /xOrder\('[a-z]+',(null|'[a-z]+')\)/, what: "issue an executive order (one slot)" },
  { id: "xRevoke", re: /xRevoke\(\d+\)/, what: "revoke an order in force" },
  { id: "openPro", re: /openPro\(\d+\)/, what: "open a person's dossier" },
  { id: "courts", re: /tab='Courts';render\(\)/, what: "read the courts" },
  { id: "legislature", re: /tab='Legislature'/, what: "work the legislature" },
];
// The production rail jumps to sections that L2 renders in place; the section, not the jump, is the contract.
const INLINE_SECTIONS = ["xp-L2-budget", "xp-L2-orders", "xp-L2-program", "xp-L2-cabinet"];
const OBSERVER_FORBIDDEN = ["inboxAct", "bSet", "bSubmit", "bAccept", "setAct", "xNom", "xFire", "xOrder", "xRevoke"];

const boot = ({ quarters, role, cleared, edge }) => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
  if (role === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
  else if (role === "gov") {
    // The governed person is the player: a governor is the same model with the state office (sim-verify uses this shape).
    const w = { nm: G.me.nm, p: G.me.p, ideo: G.me.ideo, int: G.me.int, id: 0, P: 1 };
    setExec("gov", w, "defeated"); G.off = 1; G.me.P = 1;
  } else { G.off = 0; syncSeat(); }
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null;
  const l = role === "pres" ? "F" : "S";
  if (role !== "obs") {
    const ch = l === "F" ? "USH" : (members("SH").length ? "SH" : "SS");
    const m = who(members(ch).find(x => !x.P).id);
    // Two bills on the signature desk, filed through the real pipeline and then advanced to the executive.
    [["Rural Broadband Act", { t: "sp", k: "inf", d: 60, o: 1 }], ["Classroom Fund Act", { t: "sp", k: "edu", d: 40, o: 1 }]].forEach(([t, p]) => {
      const b = mkB(t, [p], { id: m.id, p: m.p }, h0(), G.bid++);
      fileBill(b, ch, false); b.st = "exec"; b.fin = b.p; b.ver[ch] = b.p; b.wait = 1;
    });
    // An order in force through the real constructor, so Revoke and the authority meter have a subject.
    mkOrder(l, { nm: "Fast-track permits for construction and housing", doc: "ultra", key: "reg", P: () => [{ t: "reg", d: -1, len: 12, o: 1 }], proc: 1, dir: .5, g: [["rea", 5], ["ten", -3]], ag: "com" });
    // A vacancy, so nominations and dismissal are live. vacate() takes the real path (openNom for a player).
    vacate(l, agOf(l, "com"), "resigned", "QA fixture");
    // A budget already in negotiation: the chamber is offered a request it is unlikely to pass, so its
    // leaders name a price and the Accept control exists.
    bOpen();
    if (G.ex.bud && G.ex.bud.st !== "done") {
      const maj = ((G.ld[lowerOf(l)] || {}).maj) || "D";
      const step = maj === "D" ? -3 : 4;
      for (const k of BAREA) G.ex.bud.req[k] = step;
      bTally(); bSubmit();
      if (G.ex.bud.st === "talks" && !G.ex.bud.dem.length) {
        const m2 = members(upperOf(l))[0];
        G.ex.bud.dem = [{ id: m2.id, k: "edu", d: 1, t: `${m2.nm} will not move unless Education gets one more step` }];
      }
    }
    G.cap = 4;
  }
  if (cleared) for (let guard = 0; guard < 8; guard++) {
    const dec = openI().filter(i => i.k === "exec");
    if (!dec.length) break;
    inboxAct(dec[0].id, dec[0].opts[0].id);
  }
  // ---- edge states, made with the model's own constructors and posted the way the model posts them
  if (edge && role === "pres") {
    // A federal order the state refuses to carry out. mkOrder writes the real order and its refs; the decision
    // below is the shape exec.js itself posts for a state-federal dispute (sub "disp", oid = the order).
    const o = mkOrder("F", { nm: "Federal housing standards for projects built with state money", doc: "fed", key: "hou", only: G.home, P: () => [{ t: "sp", k: "hou", d: -20, len: 8, o: 1 }], dir: .3, g: [["ten", 4], ["rea", -3]], ag: "hou" });
    o.disp = 0;
    const pres = chief("F");
    post("exec", { key: "dp" + o.id, sub: "disp", oid: o.id, t: "Washington’s order: " + o.nm, body: "President " + pres.nm + " (" + pres.p + ") has ordered: “" + o.nm + "”. It applies in " + G.home + " and your agencies must carry it out.", why: "Suing is slow and the other side has more lawyers, but a win sets a precedent for every state.", opts: [{ id: "sue", l: "Sue the federal government" }, { id: "talk", l: "Seek an exemption (1 slot)" }, { id: "comp", l: "Comply" }], dl: 2, pri: 5 });
    // One bill reached this desk through a conference committee. conference() leaves exactly this history.
    const cb = G.bills.filter(x => x.st === "exec" && x.lvl === "F")[0];
    if (cb) {
      cb.hist.push({ q: dt(), ch: "USH", ev: "conference", t: "Conference committee agreed on a compromise averaging both versions." });
      cb.hist.push({ q: dt(), ch: "USH", ev: "conference vote", t: "Conference report adopted by the House: Yeas 232, Nays 201 (217 needed)." });
      cb.hist.push({ q: dt(), ch: "USS", ev: "conference vote", t: "Conference report adopted by the Senate: Yeas 58, Nays 41 (51 needed)." });
    }
  }
  if (edge && role === "gov") {
    // A wildfire: exDisaster is the model's own entry point and posts the decision the governor receives.
    exDisaster(G.home, "Wildfire", 4);
    // Backlog and a court setback, in the units the model writes: backlog in tenths of a case-month (a.bk),
    // and a strike adds 1.5 to a.ov (courts.js). Both are measurements the roster must show, not new state.
    const wf = agOf("S", "wel");
    wf.stf = 38; wf.bk = 3.4; wf.ov = 2;
  }
  // Only a state with an open budget has a tally; the observer fixture has no request at all.
  if (G.ex.bud && G.ex.bud.req) bTally();
  tab = "Executive"; render();
};

/** Every handler the shipped Executive screen actually offers in this state. */
function inventory() {
  const view = document.querySelector("main.view");
  const els = [...view.querySelectorAll("[onclick]")].map(e => (e.getAttribute("onclick") || "").trim());
  return { handlers: els, count: els.length };
}

/** What a rendered direction offers, measured rather than asserted. The handler list comes in as source. */
function structure({ dir, reqs, forbidden: forbiddenNames, sections: sectionIds }) {
  const view = document.querySelector("main.view");
  const root = view.firstElementChild;
  const q = s => [...view.querySelectorAll(s)];
  const lum = c => {
    const [r, g, b] = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const bg = el => el ? getComputedStyle(el).backgroundColor : "";
  const handlers = q("[onclick]").map(e => (e.getAttribute("onclick") || "").trim());
  const rail = q(".xp-L2-rail")[0];
  const stack = q(".xp-L2-stack")[0];
  const papers = q(".xp-L2-memo, .xp-L2-sheet");
  const plate = q("img.xp-L2-plate")[0];
  return {
    dir,
    heading: (q("h2")[0] || {}).textContent || "",
    kicker: (q(".xp-L2-kicker, .xp-LO-kicker")[0] || {}).textContent || "",
    handlers, count: handlers.length,
    actions: reqs.filter(([id, src]) => handlers.some(h => new RegExp(src).test(h))).map(([id]) => id),
    forbidden: forbiddenNames.filter(f => handlers.some(h => h.startsWith(f + "("))),
    sections: sectionIds.filter(id => !!document.getElementById(id)),
    rail: rail ? { position: getComputedStyle(rail).position, top: Math.round(rail.getBoundingClientRect().top) } : null,
    stackColumns: stack ? getComputedStyle(stack).gridTemplateColumns.split(" ").length : 0,
    papers: papers.length,
    lightPapers: papers.filter(p => lum(bg(p)) > 0.5).length,
    boardLum: root ? +lum(bg(root)).toFixed(3) : null,
    plate: plate ? { present: true, src: plate.getAttribute("src").slice(0, 120), loaded: plate.naturalWidth > 0 } : { present: false },
    matters: q(".xp-L2-memo").length,
    figures: q(".xp-L2-figures>div, .xp-LO-figures>div").length,
    height: view.scrollHeight,
    controls: q("button, a[href], select").length,
  };
}

/** How the register reads: the sizes it actually computes, and whether a clamped name keeps its full text. */
function typography() {
  const px = el => el ? parseFloat(getComputedStyle(el).fontSize) : null;
  const queue = [...document.querySelectorAll(".xp-L2-jumpwrap .xp-L2-jump")];
  const title = (queue[0] || {}).querySelector ? queue[0].querySelector("b") : null;
  const due = (queue[0] || {}).querySelector ? queue[0].querySelector("small") : null;
  const note = document.querySelector(".xp-L2-seatnote");
  const rubric = document.querySelector(".xp-L2-rubric");
  return {
    queue: queue.length,
    titleSize: px(title), dueSize: px(due), rubricSize: px(rubric), seatNoteSize: px(note),
    dueUpper: due ? getComputedStyle(due).textTransform === "uppercase" : null,
    // A clamped title must still have its whole name available: the label is what a screen reader reads.
    unnamed: queue.filter(a => { const b = a.querySelector("b"); return !b || !((a.getAttribute("aria-label") || "").includes(b.textContent.trim().slice(0, 24))); }).length,
    clamped: queue.filter(a => { const b = a.querySelector("b"); return b && b.scrollHeight > b.clientHeight + 1; }).length,
    longest: Math.max(0, ...queue.map(a => ((a.querySelector("b") || {}).textContent || "").length)),
  };
}

/**
 * Restore a snapshot, draw the direction, click one control and read the model in the same turn.
 * The probes are source strings on purpose: Playwright cannot serialise functions, and a silently
 * unserialisable probe would be indistinguishable from a passing one.
 */
async function act(page, snap, dir, pick, before, after) {
  return page.evaluate(({ snap, dir, pick, before, after }) => {
    if (!loadText(snap)) return { pass: false, why: "restore failed" };
    EXPROTO.render(dir);
    const el = document.querySelector(pick);
    if (!el) return { pass: false, why: "control not found: " + pick };
    const b = eval("(" + before + ")")();
    el.click();
    return Object.assign({ found: true }, eval("(" + after + ")")(b));
  }, { snap, dir, pick, before, after });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: SIZES[WIDTHS[0]] }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive.css") });
  // L's own stylesheet is required for a comparison against L; without it the baseline capture is unstyled
  // markup and the pixel difference measures a missing file, not a design change.
  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive-l.css") });
  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive-l2.css") });
  await page.addScriptTag({ path: path.join(__dirname, "prototypes", "executive.js") });
  const dirs = await page.evaluate(() => window.EXPROTO.dirs);
  for (const d of ["K", "L", "L2", "LO"]) if (!dirs.includes(d)) throw new Error("direction " + d + " missing");

  // Two frames and a decode check with a real deadline: a frozen page clock would stop the timer and turn a
  // missing image into an infinite wait instead of a reported defect.
  const settle = async () => page.evaluate(async () => {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);
    await Promise.race([Promise.allSettled([...document.images].map(i => i.decode())), new Promise(r => setTimeout(r, 3000))]);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  const render = async (snap, dir) => {
    const ok = await page.evaluate(s => { const r = loadText(s); tab = "Executive"; render(); return r; }, snap);
    if (!ok) throw new Error("restore failed");
    if (!(await page.evaluate(d => window.EXPROTO.render(d), dir))) throw new Error("render failed: " + dir);
    await settle();
  };
  const shot = async (name, width) => {
    await page.setViewportSize({ width, height: SIZES[width] });
    await page.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; });
    await settle();
    const file = path.join(OUT, name + "-" + width + ".png");
    await page.screenshot({ path: file, animations: "disabled", caret: "hide" });
    return file;
  };

  // ---------------------------------------------------------------- fixtures
  const states = {};
  const FIXTURES = [];
  for (const role of ["pres", "gov", "obs"]) for (const cleared of [false, true]) FIXTURES.push({ key: role + (cleared ? "-clear" : ""), role, cleared, edge: false });
  for (const role of ["pres", "gov"]) FIXTURES.push({ key: role + "-edge", role, cleared: false, edge: true });
  {
    for (const fx of FIXTURES) {
      const { key, role, cleared, edge } = fx;
      await page.setViewportSize({ width: WIDTHS[0], height: SIZES[WIDTHS[0]] });
      await page.evaluate(boot, { quarters: QUARTERS, role, cleared, edge });
      await settle();
      const snap = await page.evaluate(() => saveText());
      // The shipped screen, read first: this is the inventory every prototype is measured against.
      await page.evaluate(() => { tab = "Executive"; render(); });
      await settle();
      states[key] = {
        role, cleared, snap,
        production: await page.evaluate(inventory),
        productionA11y: await page.evaluate(a11y),
      };
      stage("fixture " + key + ": " + states[key].production.count + " production controls");
    }
  }
  const DIR = { pres: "L2", gov: "L2", obs: "LO" };

  // ---------------------------------------------------------------- captures, structure, purity
  const shots = {}, structureBy = {}, purity = {}, accessibility = {}, typographyBy = {};
  for (const [key, st] of Object.entries(states)) {
    if (st.role === "obs" && st.cleared) continue;
    const dir = DIR[st.role];
    for (const w of WIDTHS) {
      await render(st.snap, dir);
      shots[key + "-" + dir + "@" + w] = await shot(key + "-" + dir, w);
      stage("shot " + key + " " + dir + "@" + w);
    }
    // The Governor's spread only opens at wide desktop width, so the structural comparison is measured
    // where the composition claim is actually made; accessibility is measured at both widths.
    await page.setViewportSize({ width: WIDTHS[0], height: SIZES[WIDTHS[0]] });
    await render(st.snap, dir);
    accessibility[key] = await page.evaluate(a11y);
    await page.setViewportSize({ width: WIDTHS[1], height: SIZES[WIDTHS[1]] });
    await render(st.snap, dir);
    accessibility[key + "@1920"] = await page.evaluate(a11y);
    structureBy[key] = await page.evaluate(structure, { dir, reqs: REQUIRED.map(r => [r.id, r.re.source]), forbidden: OBSERVER_FORBIDDEN, sections: INLINE_SECTIONS });
    structureBy[key].signature = await page.evaluate(signature);
    typographyBy[key] = await page.evaluate(typography);
    purity[key] = await page.evaluate(s => {
      loadText(s); tab = "Executive"; render();
      const before = saveText(), people = Object.keys(G.pool).length;
      EXPROTO.render(EXPROTO.dir || "L2");
      return { same: before === saveText(), people: people === Object.keys(G.pool).length };
    }, st.snap);
    // The immutable baseline, captured beside L2 on the same President state and both resolutions.
    if (key === "pres") {
      for (const w of WIDTHS) {
        await render(st.snap, "L");
        shots[key + "-L@" + w] = await shot(key + "-baseline-L", w);
      }
    }
  }

  // ---------------------------------------------------------------- parity of controls
  // Every required handler the shipped screen offers must be in L2/LO, except where the role cannot act.
  const parity = {};
  for (const [key, st] of Object.entries(states)) {
    if (st.role === "obs" && st.cleared) continue;
    const s = structureBy[key], prod = st.production.handlers;
    parity[key] = REQUIRED.map(r => {
      const inProd = prod.some(h => r.re.test(h));
      const inProto = s.handlers.some(h => r.re.test(h));
      return { id: r.id, what: r.what, inProd, inProto, ok: !inProd || inProto };
    });
    // The observer dossier is deliberately not the desk: it has none of those desks, so the relocation
    // contract does not apply to it and the runner says so instead of demanding a section that must not exist.
    parity[key].inlineSections = st.role === "obs"
      ? { expected: 0, present: s.sections.length, ok: s.sections.length === 0, note: "observer has no executive desks" }
      : { expected: INLINE_SECTIONS.length, present: s.sections.length, ok: s.sections.length === INLINE_SECTIONS.length };
    parity[key].observerQuiet = st.role !== "obs" || s.forbidden.length === 0;
  }

  // ---------------------------------------------------------------- every interaction, clicked
  // Each probe restores the same state, clicks exactly one real control and reads the model after it. The
  // predicates compare before and after, so none of them can pass on a control that does nothing.
  const P = states.pres.snap;
  const interactions = {};
  const I = async (id, pick, before, after) => { interactions[id] = await act(page, P, "L2", pick, before, after); };
  await I("decision", ".xp-L2-memo .xp-L2-opt",
    "()=>({q:openI().filter(i=>i.k==='exec').map(i=>i.id)})",
    "b=>{const now=openI().filter(i=>i.k==='exec').map(i=>i.id);return{pass:now.length===b.q.length-1&&!now.includes(b.q[0]),before:b.q.length,after:now.length}}");
  await I("sign", ".xp-L2-sheet button",
    "()=>G.bills.filter(x=>x.st==='exec'&&x.lvl==='F').map(x=>x.id)",
    "ids=>{const id=ids[0];return{pass:ids.length>0&&G.act['x'+id]===1,bill:id,act:G.act['x'+id]}}");
  await I("veto", ".xp-L2-sheet button.s",
    "()=>G.bills.filter(x=>x.st==='exec'&&x.lvl==='F').map(x=>x.id)",
    "ids=>{const id=ids[0];return{pass:ids.length>0&&G.act['x'+id]===0,bill:id,act:G.act['x'+id]}}");
  await I("nominate", "#xp-L2-appointments button",
    "()=>G.ex.nom.filter(n=>n.l==='F'&&n.st==='pick').length",
    "n=>({pass:n>0&&G.ex.nom.filter(x=>x.l==='F'&&x.st==='pick').length===n-1,before:n,left:G.ex.nom.filter(x=>x.l==='F'&&x.st==='pick').length,resolved:G.ex.nom.filter(x=>x.l==='F'&&x.st==='done').length})");
  await I("nominateAll", "#xp-L2-appointments button[onclick^=\"xNomAll\"]",
    "()=>G.ex.nom.filter(n=>n.l==='F'&&n.st==='pick').length",
    "n=>({pass:n>0&&!G.ex.nom.some(x=>x.l==='F'&&x.st==='pick'),before:n,left:G.ex.nom.filter(x=>x.l==='F'&&x.st==='pick').length})");
  await I("dismiss", ".xp-L2-seat button.xp-L2-small",
    "()=>ags('F').filter(a=>headOf(a)).map(a=>a.id)",
    "b=>{const gone=ags('F').filter(a=>!headOf(a)).map(a=>a.id);return{pass:b.some(id=>gone.includes(id)),before:b,empty:gone}}");
  await I("order", "#xp-L2-orders .xp-L2-ord button.xp-L2-small",
    "()=>({n:G.ex.ord.filter(o=>o.l==='F').length,cap:G.cap})",
    "b=>({pass:G.ex.ord.filter(o=>o.l==='F').length===b.n+1&&G.cap===b.cap-1,before:b,orders:G.ex.ord.filter(o=>o.l==='F').length,cap:G.cap})");
  await I("revoke", "#xp-L2-orders .prod-dark button",
    "()=>G.ex.ord.filter(o=>o.l==='F'&&o.st==='active').length",
    "b=>({pass:b>0&&G.ex.ord.filter(o=>o.l==='F'&&o.st==='active').length===b-1&&G.ex.ord.some(o=>o.st==='revoked'),active:G.ex.ord.filter(o=>o.l==='F'&&o.st==='active').length})");
  await I("budgetStep", "#xp-L2-budget .stp button.s:last-of-type",
    "()=>Object.assign({},G.ex.bud.req)",
    "b=>{const now=G.ex.bud.req,k=Object.keys(b).find(x=>now[x]!==b[x]);return{pass:!!k,key:k,before:k?b[k]:null,after:k?now[k]:null}}");
  await I("budgetSubmit", "#xp-L2-budget .c button:not(.s)",
    "()=>G.ex.bud.st",
    "st=>({pass:st!=='talks'?(G.ex.bud.st==='talks'||G.ex.bud.st==='done'):G.ex.bud.st==='talks',before:st,state:G.ex.bud.st,demands:(G.ex.bud.dem||[]).length})");
  await I("budgetAccept", "#xp-L2-budget .c .n button.s",
    "()=>({st:G.ex.bud.st,n:(G.ex.bud.dem||[]).length})",
    "b=>({pass:(G.ex.bud.dem||[]).length===b.n-1||G.ex.bud.st==='done',before:b,after:{st:G.ex.bud.st,n:(G.ex.bud.dem||[]).length}})");
  await I("profile", ".xp-L2-face", "()=>typeof PRO==='undefined'?null:PRO", "()=>({pass:typeof PRO!=='undefined'&&!!PRO,open:typeof PRO!=='undefined'?!!PRO:false})");
  await I("jumpToDesk", ".xp-L2-desklinks a[href='#xp-L2-budget']", "()=>({top:document.querySelector('#xp-L2-budget').getBoundingClientRect().top})",
    "b=>{const r=document.querySelector('#xp-L2-budget').getBoundingClientRect();return{pass:r.top>=-4&&r.top<window.innerHeight*0.55,top:Math.round(r.top),was:Math.round(b.top)}}");
  await I("courts", ".xp-L2-links button", "()=>tab", "b=>({pass:tab==='Courts'&&tab!==b,tab})");
  await I("legislature", ".xp-L2-links button:last-of-type", "()=>tab", "b=>({pass:tab==='Legislature'&&tab!==b,tab})");

  // ---------------------------------------------------------------- edge states, clicked
  // A state-federal dispute has to end in a real case, a declared emergency in a real emergency, and a
  // conference report has to be described as one. None of these is in the ordinary fixture.
  const PE = states["pres-edge"].snap, GE = states["gov-edge"].snap;
  const IE = async (id, snap, pick, before, after) => { interactions[id] = await act(page, snap, "L2", pick, before, after); };
  await IE("disputeSue", PE, ".xp-L2-memo[data-sub='disp'] .xp-L2-opt",
    "()=>({cases:G.ct.cs.filter(c=>c.lv==='F').length,open:openI().filter(i=>i.sub==='disp').length})",
    "b=>{const cs=G.ct.cs.filter(c=>c.lv==='F'),now=cs.length;return{pass:now===b.cases+1&&openI().filter(i=>i.sub==='disp').length===b.open-1,cases:{before:b.cases,after:now},claim:cs[cs.length-1]&&cs[cs.length-1].claim,own:cs[cs.length-1]&&cs[cs.length-1].own}}");
  await IE("emergencyDeclare", GE, ".xp-L2-memo[data-sub='dis'] .xp-L2-opt",
    "()=>({em:!!emOn('S'),res:Math.round(G.S[G.home].res)})",
    "b=>{const em=emOn('S');EXPROTO.render('L2');return{pass:!!em&&!b.em&&!!document.querySelector('.xp-L2-emergency'),kind:em?em.k:null,until:em?em.q1:null,reserve:{before:b.res,after:Math.round(G.S[G.home].res)}}}");
  // The two measurements the shipped cabinet tile carries and the roster did not: the backlog and a court
  // setback. The shipped screen is read in the same state so this is a parity claim, not a preference.
  const roster = await page.evaluate(s => {
    loadText(s); tab = "Executive"; render();
    const production = /backlog/i.test(document.querySelector("main.view").textContent);
    EXPROTO.render("L2");
    const seats = [...document.querySelectorAll(".xp-L2-seat")];
    return {
      seats: seats.length,
      withBacklog: seats.filter(x => +x.dataset.bk >= 6).length,
      withSetbacks: seats.filter(x => +x.dataset.ov >= .5).length,
      notes: [...document.querySelectorAll(".xp-L2-seatnote")].map(x => x.textContent),
      production,
    };
  }, GE);
  const conference = await page.evaluate(s => {
    loadText(s); tab = "Executive"; render(); EXPROTO.render("L2");
    return {
      sheets: document.querySelectorAll(".xp-L2-sheet").length,
      conference: document.querySelectorAll('.xp-L2-sheet[data-conf="1"]').length,
      provenance: (document.querySelector(".xp-L2-provenance") || {}).textContent || "",
      folios: [...document.querySelectorAll(".xp-L2-sheet .xp-L2-folio span:last-child")].map(x => x.textContent),
    };
  }, PE);
  conference.pass = conference.conference === 1 && /conference/i.test(conference.provenance);

  // ---------------------------------------------------------------- role distinctness
  const roleChecks = {
    pres: structureBy.pres, gov: structureBy.gov, obs: structureBy["obs"],
  };
  const distinct = {
    titlesDiffer: roleChecks.pres.heading !== roleChecks.gov.heading,
    platesDiffer: roleChecks.pres.plate.src !== roleChecks.gov.plate.src,
    railDiffers: (roleChecks.pres.rail || {}).position !== (roleChecks.gov.rail || {}).position,
    governorSpread: roleChecks.gov.stackColumns, presidentColumn: roleChecks.pres.stackColumns,
    observerNoExecutiveAction: roleChecks.obs.forbidden.length === 0,
    observerNoPaper: roleChecks.obs.papers === 0,
    observerStatesItsRole: /not in the executive branch/i.test(roleChecks.obs.kicker + " " + roleChecks.obs.heading) ||
      /not in the executive branch/i.test(roleChecks.obs.signature.preview),
  };

  // ---------------------------------------------------------------- reach and fold
  const reach = {};
  for (const key of ["pres", "gov", "obs"]) {
    await page.setViewportSize({ width: WIDTHS[0], height: SIZES[WIDTHS[0]] });
    const st = states[key];
    await render(st.snap, DIR[key]);
    reach[key] = await page.evaluate(() => {
      const main = document.querySelector(".shell > .main");
      const bar = document.querySelector("#bar"), hdr = document.querySelector(".top");
      const barTop = bar ? bar.getBoundingClientRect().top : window.innerHeight;
      const hdrBottom = hdr ? hdr.getBoundingClientRect().bottom : 0;
      const bad = [];
      const controls = [...document.querySelectorAll("main.view button, main.view a[href], main.view select")];
      for (const el of controls) {
        el.scrollIntoView({ block: "center" });
        const r = el.getBoundingClientRect();
        if (!(r.width > 0 && r.height > 0)) { bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "not visible" }); continue; }
        if (r.bottom > barTop - 2) bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "under the bar" });
        if (r.top < hdrBottom - 1) bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "under the header" });
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!hit || !(hit === el || el.contains(hit))) bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "covered at centre" });
      }
      main.scrollTop = 0;
      return { controls: controls.length, failures: bad.slice(0, 8), scrollHeight: main.scrollHeight, clientHeight: main.clientHeight };
    });
    await page.setViewportSize({ width: WIDTHS[1], height: SIZES[WIDTHS[1]] });
    await render(st.snap, DIR[key]);
    reach[key + "@1920"] = await page.evaluate(() => {
      const main = document.querySelector(".shell > .main");
      return { overflowX: Math.max(0, document.querySelector("main.view").scrollWidth - document.querySelector("main.view").clientWidth), scrollHeight: main.scrollHeight };
    });
  }

  // ---------------------------------------------------------------- budget negotiations that happen by themselves
  // The ordinary fixture forces a request through the leaders' price. This asks the harder question: does a
  // negotiation ever arise from the simulation, and does the desk carry the Accept control when it does?
  // Several seeds, because a cadence that only works on one seed is not a cadence.
  // The player only ever presses the desk's own Submit and Accept controls: no forced request, no seeded
  // demand. What happens after that is the chamber's answer, which is the negotiation.
  const seeds = await page.evaluate((seedList) => seedList.map(sd => {
    newGame({ st: "OH", pt: "D", sd, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(sd, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.inbox = []; G.off = 2; syncSeat(); setExec("pres", G.me);
    const outcomes = [];
    let lastFy = null, submits = 0, talks = null, accepted = 0, inOffice = 0, firstLeft = null;
    for (let i = 0; i < 40; i++) {
      tick(1); G.en = null;
      if (!exLv()) { if (!firstLeft) firstLeft = G.n.q; continue; }
      inOffice++;
      tab = "Executive"; render(); EXPROTO.render("L2");
      const B = G.ex.bud;
      if (B && B.st !== "done" && B.fy !== lastFy) {
        lastFy = B.fy;
        const el = document.querySelector("#xp-L2-budget [onclick^='bSubmit']");
        if (el) {
          el.click(); submits++; outcomes.push(G.ex.bud ? G.ex.bud.st : "none");
          // Submit is a real handler and it re-renders the game page, which replaces the mounted desk. The
          // desk has to be mounted again before anything can be read from it (this cost one false reject).
          tab = "Executive"; render(); EXPROTO.render("L2");
        }
      }
      if (G.ex.bud && G.ex.bud.st === "talks") {
        if (!talks) talks = { quarter: G.n.q, demands: (G.ex.bud.dem || []).length, fy: G.ex.bud.fy, accept: !!document.querySelector("#xp-L2-budget [onclick^='bAccept']") };
        for (let g = 0; g < 4 && G.ex.bud && G.ex.bud.st === "talks"; g++) {
          tab = "Executive"; render(); EXPROTO.render("L2");
          const a = document.querySelector("#xp-L2-budget [onclick^='bAccept']");
          if (!a) break;
          a.click(); accepted++;
        }
      }
    }
    return { seed: sd, submits, outcomes: [...new Set(outcomes)], talks, accepted, inOffice, firstLeft, final: G.ex.bud && G.ex.bud.st };
  }), [11, 21, 31, 41, 51, 61]);

  // ---------------------------------------------------------------- saves, authorization, a long run
  // L2 adds no field to the saved game, so a save must reload byte-identically and render identically. If it
  // did not, the desk would be adding state through the back door.
  const saves = {};
  for (const key of Object.keys(states)) {
    if (states[key].role === "obs" && states[key].cleared) continue;
    saves[key] = await page.evaluate(({ snap, dir }) => {
      const loaded = loadText(snap), a = saveText(), again = loadText(a), b = saveText();
      tab = "Executive"; render(); EXPROTO.render(dir);
      const first = document.querySelector("main.view").innerHTML;
      loadText(a); tab = "Executive"; render(); EXPROTO.render(dir);
      const second = document.querySelector("main.view").innerHTML;
      return { loaded: !!loaded && !!again, version: SAVE_VER, roundTrip: a === b, renderStable: first === second, bytes: a.length };
    }, { snap: states[key].snap, dir: DIR[states[key].role] });
  }
  // The desk belongs to the office. Out of office L2 must hand over to the observer's dossier rather than draw
  // a pen nobody holds, and the page must say why there is no pen.
  const authorization = await page.evaluate(snap => {
    loadText(snap); tab = "Executive"; render();
    const mounted = EXPROTO.render("L2");
    const handlers = [...document.querySelectorAll("main.view [onclick]")].map(e => (e.getAttribute("onclick") || "").trim());
    const forbidden = ["inboxAct", "bSet", "bSubmit", "bAccept", "setAct", "xNom", "xNomAll", "xFire", "xOrder", "xRevoke"].filter(f => handlers.some(h => h.startsWith(f + "(")));
    return {
      mounted, refusedToDossier: document.querySelectorAll(".xp-LO").length === 1,
      forbidden, standing: /not in the executive branch/i.test(document.querySelector("main.view").textContent),
      bodyExp: document.body.getAttribute("data-exp"), handlers: handlers.length,
    };
  }, states.obs.snap);
  // Twenty-four quarters of actual play with the desk drawn every quarter: the desk is a screen, not a
  // one-off, and it must survive the model moving underneath it.
  const longrun = await page.evaluate(snap => {
    loadText(snap); tab = "Executive"; render(); EXPROTO.render("L2");
    const faults = []; let renders = 0, inOffice = 0, outOfOffice = 0, leftAt = null;
    for (let i = 0; i < 24; i++) {
      tick(1); G.en = null; tab = "Executive"; render(); EXPROTO.render("L2"); renders++;
      for (const l of ["F", "S"]) for (const a of ags(l)) {
        if (!isFinite(a.perf) || a.perf < 0 || a.perf > 100) faults.push(l + "/" + a.id + " perf " + a.perf);
        if (!isFinite(a.stf) || !isFinite(a.mor)) faults.push(l + "/" + a.id + " stf/mor");
      }
      // A career can end: losing the office at an election is the model working, and the desk must then hand
      // over to the observer's dossier instead of drawing a pen the player no longer holds.
      const board = !!document.querySelector(".xp-L2-board"), dossier = !!document.querySelector(".xp-LO");
      if (exLv()) { inOffice++; if (!board) faults.push("no board in quarter " + G.n.q); }
      else { outOfOffice++; if (!leftAt) leftAt = G.n.q; if (!dossier) faults.push("neither board nor dossier in quarter " + G.n.q); }
    }
    const a = saveText(); loadText(a); const b = saveText();
    return { quarters: 24, renders, inOffice, outOfOffice, leftAt, faults: faults.slice(0, 6), roundTrip: a === b, quarter: G.n.q, orders: G.ex.ord.length, people: Object.keys(G.pool).length };
  }, states.pres.snap);
  // The career above ends at the first election, which is the model working. This second run puts the player
  // back in the office each time an election removes them, only so the desk itself is drawn for a full 24
  // quarters against a moving government. It says nothing about winning elections.
  const deskRun = await page.evaluate(snap => {
    loadText(snap); tab = "Executive"; render();
    const faults = []; let renders = 0, reappointed = 0;
    for (let i = 0; i < 24; i++) {
      tick(1); G.en = null;
      if (!exLv()) { G.off = 2; G.me.P = 1; syncSeat(); setExec("pres", G.me); reappointed++; }
      tab = "Executive"; render(); EXPROTO.render("L2"); renders++;
      if (!document.querySelector(".xp-L2-board")) faults.push("no board in quarter " + G.n.q);
      const seats = [...document.querySelectorAll(".xp-L2-seatnote")].map(x => x.textContent);
      if (!seats.length || seats.some(t => /NaN|undefined/.test(t))) faults.push("roster note unreadable in " + G.n.q + ": " + seats.slice(0, 2));
      if (!document.querySelectorAll(".xp-L2-memo").length && !document.querySelector(".xp-L2-quiet")) faults.push("no decision or quiet state in " + G.n.q);
    }
    const a = saveText(); loadText(a); const b = saveText();
    return { quarters: 24, renders, reappointed, faults: faults.slice(0, 6), roundTrip: a === b, quarter: G.n.q };
  }, states.pres.snap);

  await browser.close();

  // ---------------------------------------------------------------- difference from immutable L
  const dec = f => decode(fs.readFileSync(f));
  const differences = {};
  for (const w of WIDTHS) {
    const l = shots["pres-L@" + w], l2 = shots["pres-L2@" + w];
    if (fs.existsSync(l) && fs.existsSync(l2)) differences["L-L2@pres@" + w] = +(diffShare(dec(l), dec(l2)) * 100).toFixed(2);
  }

  // ---------------------------------------------------------------- rejects
  const rejects = [];
  for (const [key, rows] of Object.entries(parity)) {
    for (const r of rows) if (r && r.id && !r.ok) rejects.push(key + ": " + r.id + " is on the shipped screen but missing from the candidate (" + r.what + ")");
    if (rows.inlineSections && !rows.inlineSections.ok) rejects.push(key + ": " + rows.inlineSections.present + " of " + rows.inlineSections.expected + " inline desks present");
    if (rows.observerQuiet === false) rejects.push(key + ": observer offers an executive action");
  }
  for (const [id, r] of Object.entries(interactions)) if (!r.pass) rejects.push("interaction " + id + " did not act on the model: " + JSON.stringify(r));
  for (const [key, p] of Object.entries(purity)) {
    if (!p.same) rejects.push(key + ": rendering changed the saved state");
    if (!p.people) rejects.push(key + ": rendering created or removed a person");
  }
  for (const key of ["pres", "gov", "obs"]) {
    const stc = structureBy[key];
    // Parchment is a material claim: every light sheet must be a document (a memorandum or a bill for
    // signature), and every document must be a light sheet. An instrument that drifts to paper fails here.
    if (stc && stc.lightPapers !== stc.papers) rejects.push(key + ": " + stc.lightPapers + " light surface(s) for " + stc.papers + " document(s)");
    for (const ak of [key, key + "@1920"]) {
      const a = accessibility[ak] || {};
      if (a.error) rejects.push(ak + ": " + a.error);
      else if (a.unnamed) rejects.push(ak + ": " + a.unnamed + " unnamed control(s)");
      else if (a.noAlt) rejects.push(ak + ": " + a.noAlt + " image(s) without alt");
      else if (a.lowContrastTotal) rejects.push(ak + ": " + a.lowContrastTotal + " text node(s) below AA " + JSON.stringify((a.lowContrast || []).slice(0, 3)));
      else if (a.overflowX > 2) rejects.push(ak + ": sideways overflow " + a.overflowX + "px");
      else if (a.missingHandlers && a.missingHandlers.length) rejects.push(ak + ": missing handler " + a.missingHandlers.join(","));
    }
    const rr = reach[key];
    if (rr && rr.failures.length) rejects.push(key + ": unreachable controls " + JSON.stringify(rr.failures));
    if (rr && !(rr.scrollHeight > rr.clientHeight + 4)) rejects.push(key + ": page does not scroll");
    const r2 = reach[key + "@1920"];
    if (r2 && r2.overflowX > 2) rejects.push(key + "@1920: sideways overflow " + r2.overflowX + "px");
  }
  for (const [k, v] of Object.entries(distinct)) {
    if (["titlesDiffer", "platesDiffer", "railDiffers", "observerNoExecutiveAction", "observerNoPaper", "observerStatesItsRole"].includes(k) && v !== true) rejects.push("roles are not distinct: " + k + " = " + JSON.stringify(v));
  }
  if (structureBy.obs.papers !== 0) rejects.push("observer renders parchment");
  // The register has to be readable and honest: a queue entry's own name at a body-adjacent size, its due date
  // in sentence case large enough to read, and never a clamp that hides the name from assistive technology.
  for (const key of ["pres", "gov"]) {
    const t = typographyBy[key] || {};
    if (t.queue && !(t.titleSize >= 12.5)) rejects.push(key + ": queue titles are " + t.titleSize + "px");
    if (t.queue && !(t.dueSize >= 10)) rejects.push(key + ": queue due labels are " + t.dueSize + "px");
    if (t.queue && t.dueUpper) rejects.push(key + ": queue due labels are still shouted in capitals");
    if (t.queue && t.unnamed) rejects.push(key + ": " + t.unnamed + " queue entry(ies) hide their name from assistive technology");
    if (t.seatNoteSize && !(t.seatNoteSize >= 10)) rejects.push(key + ": cabinet measurements are " + t.seatNoteSize + "px");
  }
  if (!conference.pass) rejects.push("a conference report is not described as one: " + JSON.stringify(conference.folios));
  if (+roster.withBacklog < 1) rejects.push("roster shows no backlog in a state whose agency has one: " + JSON.stringify(roster));
  if (+roster.withSetbacks < 1) rejects.push("roster shows no court setback in a state whose agency has one");
  if (!roster.production) rejects.push("the shipped screen no longer shows backlog, so parity cannot be measured");
  for (const [k, s] of Object.entries(saves)) {
    if (!s.roundTrip) rejects.push(k + ": saveText is not stable across a load");
    if (!s.renderStable) rejects.push(k + ": the same saved state rendered differently after a load");
  }
  if (authorization.forbidden.length) rejects.push("L2 offered an executive action out of office: " + authorization.forbidden.join(","));
  if (!authorization.refusedToDossier) rejects.push("L2 did not hand over to the observer dossier out of office");
  if (!authorization.standing) rejects.push("the page does not state that the player is not in the executive branch");
  if (longrun.faults.length) rejects.push("long run: " + longrun.faults.join(" | "));
  if (!longrun.roundTrip) rejects.push("long run: the save no longer round-trips after " + longrun.quarters + " quarters");
  if (deskRun.faults.length) rejects.push("desk run: " + deskRun.faults.join(" | "));
  if (!deskRun.roundTrip) rejects.push("desk run: the save no longer round-trips after " + deskRun.quarters + " quarters");
  for (const s of seeds) if (s.talks && !s.talks.accept) rejects.push("seed " + s.seed + ": the budget is in talks but L2 offers no Accept control");
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));

  const head = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
  const ev = {
    schema: "republic.art.executive-parity/1", at: new Date().toISOString(), screen: "Executive",
    baseline: { candidate: "L", revision: "19174101fe83857dac30255a86d7ffe95a994fb4" },
    candidates: { inOffice: "L2", observer: "LO" },
    source: {
      head, branch: execSync("git rev-parse --abbrev-ref HEAD", { cwd: ROOT }).toString().trim(),
      directions: { file: "tools/qa/art-director/prototypes/executive.js", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/prototypes/executive.js")) },
      styles: { file: "tools/qa/art-director/prototypes/executive-l2.css", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/prototypes/executive-l2.css")) },
      entry: { file: "index.html", gitBlob: blob(path.join(ROOT, "index.html")) },
    },
    fixtures: Object.fromEntries(Object.entries(states).map(([k, v]) => [k, {
      role: v.role, cleared: v.cleared,
      productionControls: v.production.count,
      productionHandlers: [...new Set(v.production.handlers)],
      productionA11y: v.productionA11y,
    }])),
    parity, interactions, purity, structure: structureBy, accessibility, reach, roles: distinct, differencesPercent: differences,
    edges: { roster, conference },
    typography: typographyBy,
    budgetNegotiation: { seeds, seedsWithTalks: seeds.filter(s => s.talks).length },
    saves, authorization, longrun, deskRun,
    shots: Object.fromEntries(Object.entries(shots).map(([k, f]) => [k, { file: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size }])),
    rejects,
  };
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(ev, null, 1) + "\n");
  console.log(JSON.stringify({
    shots: Object.keys(shots), interactions: Object.fromEntries(Object.entries(interactions).map(([k, v]) => [k, v.pass])),
    parity: Object.fromEntries(Object.entries(parity).map(([k, v]) => [k, v.filter(x => x && x.id).filter(x => !x.ok).map(x => x.id)])),
    roles: distinct, purity, differencesPercent: differences, reach: Object.fromEntries(Object.entries(reach).map(([k, v]) => [k, v.failures ? v.failures.length : "n/a"])),
    roster, conference, seeds, saves, authorization, longrun, deskRun, typography: typographyBy,
    a11y: Object.fromEntries(Object.entries(accessibility).map(([k, v]) => [k, { unnamed: v.unnamed, low: v.lowContrastTotal, overflow: v.overflowX }])),
    rejects,
  }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
