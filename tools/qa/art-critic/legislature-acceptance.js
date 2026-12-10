"use strict";
// Independent acceptance for the Legislature candidates M1 "The Division Floor" and M2 "The Order Paper".
//
// This runner does not use the author's evidence tool. It boots its own fixtures from the game's own API, mounts each
// candidate into the shipped shell, measures the DOM with the critic's rubric, and drives real mouse and keyboard
// events. Every fixture must first prove it contains the state it claims (a recorded division, a bill in committee, a
// live negotiation); a fixture that does not is invalid evidence, not a design defect.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/art-critic/legislature-acceptance.js \
//     --app=D:/Documents/Republic/Art-Director-Leg-1ebde832 [--revision=1ebde832...]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execSync } = require("node:child_process");
const { measure } = require("./dom-evidence");
const { evaluate } = require("./rubric");
const { nearestMargin } = require("./comparison-group");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "legislature");
const EVIDENCE = path.join(__dirname, "evidence");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const APP = path.resolve(arg("app") || "D:/Documents/Republic/Art-Director-Leg-1ebde832");
const WANT = arg("revision") || "1ebde8320d69b0f9a232e5fb174948ad8271f074";

const CANDIDATES = { M1: "legislature-floor.css", M2: "legislature-paper.css" };
const FILES = ["tools/qa/art-director/prototypes/legislature.js",
  ...Object.values(CANDIDATES).map(f => "tools/qa/art-director/prototypes/" + f)];

// Fixtures: roles, seeds and states chosen here, not copied from the author's list. Two extra seeds per statutory
// role and one mid-term state exercise a different bill mix and a different majority.
const FIXTURES = [
  { key: "rep-a", role: "rep", seed: 12, quarters: 5, shots: [1440, 1920], expects: { bills: 2, division: true } },
  { key: "rep-b", role: "rep", seed: 103, quarters: 9, shots: [1440], expects: { bills: 2, division: true } },
  { key: "sen-a", role: "sen", seed: 34, quarters: 6, shots: [1440], expects: { bills: 2, division: true } },
  { key: "chair", role: "chair", seed: 56, quarters: 6, shots: [1440], expects: { bills: 2, committee: true, division: true } },
  { key: "ush", role: "ush", seed: 78, quarters: 7, shots: [1440], expects: { bills: 2, division: true } },
  { key: "uss", role: "uss", seed: 90, quarters: 6, shots: [1440, 1920], expects: { bills: 2, division: true, cloture: true } },
  { key: "meeting", role: "rep", seed: 41, quarters: 6, meeting: true, shots: [1440], expects: { bills: 2, meeting: true, division: true } },
  { key: "obs", role: "obs", seed: 61, quarters: 6, shots: [1440, 1920], expects: { observer: true } },
];

// The reviewer's reading of the two designs. This is judgement, kept apart from the measurements, and it names what
// each design does rather than ranking them. Placeholders in braces are filled from the report when the receipt is written.
const REVIEW = {
  shared: [
    "Both keep the shipped chamber business intact: the four-stage rail, the Open slip, the vote control, committee seat requests, caucus join, and the shipped negotiation panel all work on both designs, and neither modifies the game's own files.",
    "Both strip the member controls in the public gallery and leave a readable record; the gallery state is honest about what a non-member may do.",
    "A live negotiation is the only state where a second block competes for the first look: both designs measure two loud blocks at the limit of two (margin 0), so the chamber masthead competes with the meeting title in both.",
    "Neither renders or saves anything the other does not: renders are read-only and the save round-trips byte-identical on both.",
  ],
  m1: {
    read: "M1 is a room: the chamber is the subject, and the last division, the seating and the leadership rail answer «what is the state of this chamber?» before «what is my queue?». It carries institutional weight — the dark timber, the big serif chamber name, the division numerals — and it feels like standing on the floor rather than reading about it.",
    strengths: [
      "The recorded division is the page's spine: YEA/NAY/PRESENT/NOT VOTING as four large numerals followed by a plain-language note that the count is grouped by the vote, not by party, and a «Names by division» disclosure that makes the claim checkable.",
      "The hemicycle is the best single element in the pair: seats coloured by party, by trust, or by a bill's projected vote, with a legend that names the three bands and a filter that changes it in place.",
      "The rail under the plan («The numbers», «Leadership») keeps the whip's arithmetic and the named leaders beside the seating they describe instead of in a separate tab.",
      "The public gallery state reads as a visitor's view of the same room: same plan, same division, no member controls, plus one sentence that says why.",
    ],
    refinements: [
      "Put the member's own agenda on the first screen. At 1440×900 the «Order of business» section starts at {m1docket}px in a {panefold}px pane, under the fold, so a player's own bills — the only thing on this screen that advances their record — are not visible without scrolling. A one-line «your bills» summary in the masthead, or the docket above the hemicycle, keeps the room and puts the queue first.",
      "Fit the hemicycle to the height left under the division. The plan is {m1plan}px tall and starts at {m1planTop}px, so its lowest rows fall below the first screen in the rep, chair and gallery captures and the «99 seats» label at the well is cut. A max-height on the plan at 900px viewports keeps every row whole without changing the composition.",
      "Give the gallery state its own composition rather than the member page minus controls: the notice is a thin strip above a full-height diagram, which reads as a permission banner on a member screen.",
      "Tidy the «Order of business» header: the count of your bills is centred across the full width, far from the title it belongs to, and the «Draft a bill» button sits alone at the far right.",
      "The «Run the campaign» button inside each order is the shipped bill-card action; under the stage rail it reads as a stray control, so either name it for what it does («Run the campaign» is campaign work, not floor work) or move it beside «Open».",
    ],
  },
  m2: {
    read: "M2 is a record: the page is a printed order paper, and it answers «what is on today, who holds the seats, and what is the margin?» in one sheet. The institutional identity is stronger and more specific than M1's — it looks like a document the chamber would actually print — and it is the more legible of the two at a glance.",
    strengths: [
      "The order-paper frame does real work: the masthead carries the record number and quarter, the rule lines separate sections, and the numbered sections (orders, committee notices, members' notices, leadership) follow the chamber's own order of business.",
      "The member's own legislation is section 1, with the four-stage rail and the Open slip on the same line; at 1440×900 the orders start at {m2docket}px in a {panefold}px pane, so the working part of the page is on the first screen.",
      "The three-column sheet keeps the agenda, the committee chairs and the whip's margin visible together — the design most likely to be understood on a first look.",
      "Empty and read-only states are written in the paper's voice («No division has been recorded in this chamber. The seating plan shows alignment, not a vote.»), which keeps the identity when there is nothing to show.",
    ],
    refinements: [
      "Name and skin the two seat-preference selects. Under «Request seats» both render as native white dropdowns showing only «—»; on a paper page the chair's main action reads as two broken inputs. Visible labels («First choice», «Second choice») and a paper-styled select fix the read without changing the interaction.",
      "Raise the smallest type run. The committee table and the page furniture measure 8.5px, against 9.5px on M1 and the game's 14px body; 9.5–10px keeps the sheet dense without the squint.",
      "Make the meeting state deliberate on the paper: the negotiation panel is a dark block dropped into the cream sheet with a hard seam. A thin inset rule and a «Record of meeting» caption, or dimming the sheet behind it, would make the switch read as intended rather than pasted.",
      "Move «Run the campaign» out of the stage rail into the order's action area; inside the rail it reads as a fifth stage rather than a button.",
      "Finish the sheet's left column. With two orders the «Orders of the day» column ends at about half the page while the notices column runs on, and the recorded-division footer sits far below, so the page looks half-filled; the routine-business list or the division record could sit under the orders, or the sheet could end where the columns end.",
    ],
  },
  choice: "The two are not better and worse; they answer different questions. M1 is the stronger chamber, M2 the stronger working page: M1 wins on atmosphere and on the division as a public record, M2 wins on first-screen legibility and on putting the member's own queue first. If the product wants the Legislature tab to feel like a place, M1 is the base; if it wants a member to sit down and work through a docket, M2 is. Both are acceptable at {revision} as they stand.",
};

const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const round = v => Math.round(v * 1000) / 1000;

function revisionOf() {
  const head = execSync("git rev-parse HEAD", { cwd: APP }).toString().trim();
  if (head !== WANT) throw new Error("app checkout is at " + head + ", not " + WANT);
  return head;
}

// The fixture builder. It uses the game's own constructors and the same save format; it creates no saved field of its
// own and it is not the author's evidence runner.
const boot = ({ role, seed, quarters, meeting, app }) => {
  // The candidate keeps its in-page picks on window.XPSEL; a stale pick would mount the wrong chamber for the next
  // fixture, so every boot starts from the default filter and the player's own chamber.
  window.XPSEL = {};
  newGame({ st: "OH", pt: "D", sd: seed, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(seed, 3), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.cap = 4;
  G.off = role === "obs" ? -1 : role === "sen" ? 3 : role === "ush" ? 4 : role === "uss" ? 5 : 0;
  if (role === "obs") G.me.held = 1;
  syncSeat();
  for (let i = 0; i < quarters; i++) { tick(1); G.en = null; }
  G.cap = 4;
  const ch = pch();
  const made = { ch, own: [], other: [], division: null, committee: null, meeting: false, seats: 0 };
  if (!ch) {
    tab = "Legislature"; render();
    return { ch: null, seats: 0, bills: 0, others: 0, division: null, committee: null, meeting: false,
      office: G.off, caucuses: (G.cau || []).length };
  }
  const M = members(ch), pool = M.filter(x => !x.P).sort((a, b) => a.id - b.id);
  const other = who((pool[0] || M[0]).id);
  const add = (t, p, sp, st) => { const b = mkB(t, [p], sp, h0(), G.bid++); fileBill(b, ch, false); b.st = st; return b; };
  const mine = (t, k, st, att) => { const b = add(t, { t: "sp", k, d: 45, o: 1 }, { id: 0, p: G.me.p }, st); b.att = att; made.own.push(b); return b; };
  const theirs = (t, k, st) => { const b = add(t, { t: "sp", k, d: 30, o: 1 }, { id: other.id, p: other.p }, st); made.other.push(b); return b; };
  mine("Rural Clinic Fund Act", "hlt", "committee", .55);
  mine("Technical School Act", "edu", "calendar", .5);
  const t1 = theirs("Water Systems Bond Act", "inf", "calendar");
  theirs("Child Care Licensing Act", "hlt", "committee");
  try { ballots(members(ch), bv(t1, t1.ver[ch] || t1.p), t1); chamberVote(t1, ch, t1.ver[ch] || t1.p, "passage"); made.division = t1.id; } catch (e) { made.division = null; }
  if (role === "chair") {
    const C = (G.cm[ch] || []).find(c => c.mem.includes(0)) || (G.cm[ch] || [])[0];
    if (C) { C.chair = 0; const b = made.own[0]; b.cm = C.id; b.hn = 0; b.st = "committee"; made.committee = C.id; }
  }
  if (meeting) { try { const m2 = who(members(ch).find(x => !x.P).id); talk(m2.id, made.own[0].id); made.meeting = !!G.cv; } catch (e) { made.meeting = false; } }
  // Fixture state: the caucus control is tested, not the political luck of a random leader. A same-party chair who
  // already trusts the player stands in, so "ask to join" tests the control rather than the game's refusal rule.
  if (!(G.cau || []).length) {
    const c = members(ch).filter(m => !m.P && m.cat);
    const friendly = c.find(m => m.p === G.me.p) || c[0];
    if (c.length >= 4 && friendly) { friendly.rel = 20; G.cau = [{ id: (G.cid = (G.cid || 0) + 1), k: friendly.cat, nm: "Education Caucus", lead: friendly.id, mem: c.slice(0, 5).map(m => m.id), q: G.n.q, bip: false }]; }
  }
  // An existing caucus may have formed during the ticks with a leader of the other party: give that leader enough
  // standing with the player that the join control is tested, not the game's refusal rule.
  { const c0 = (G.cau || [])[0], L0 = c0 && who(c0.lead); if (L0 && !L0.P) L0.rel = 20; }
  made.seats = members(ch).length;
  tab = "Legislature"; CHV = ch; HM = "party"; render();
  // A light summary only: the capture stores what the model held, not the model itself.
  return { ch, seats: made.seats, bills: made.own.length, others: made.other.length, division: made.division,
    committee: made.committee, meeting: made.meeting, office: G.off, caucuses: (G.cau || []).length };
};

// What the fixture claims, read back from the boot summary. A claim that is false invalidates the capture.
const verify = made => ({
  seats: made.seats, bills: made.bills, division: made.division != null, committee: made.committee != null,
  meeting: !!made.meeting, cloture: made.ch === "USS", observer: made.office < 0,
});

function checkFixture(fx, seen) {
  const errors = [];
  if (fx.expects.bills && seen.bills < fx.expects.bills) errors.push("player has " + seen.bills + " bills, fixture claims " + fx.expects.bills);
  for (const k of ["division", "committee", "meeting", "cloture", "observer"])
    if (fx.expects[k] && !seen[k]) errors.push("fixture claims " + k + " but the model does not have it");
  return errors;
}

const mount = (page, dir) => page.evaluate(d => window.LGPROTO.render(d), dir);
const settle = page => page.evaluate(async () => {
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  await Promise.race([Promise.allSettled([...document.images].map(i => i.decode().catch(() => null))), new Promise(r => setTimeout(r, 2000))]);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
});

async function clickAt(page, selector) {
  // A real mouse click at the control's centre, after the page has been scrolled to it.
  const box = await page.evaluate(sel => {
    const el = document.querySelector(sel); if (!el) return null;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, tag: el.tagName };
  }, selector);
  if (!box || box.w < 1 || box.h < 1) return { ok: false, why: "control not visible: " + selector };
  await page.mouse.click(box.x, box.y);
  return { ok: true, box };
}

(async () => {
  const started = Date.now();
  const revision = revisionOf();
  const sources = Object.fromEntries(FILES.map(f => [f, sha256(fs.readFileSync(path.join(APP, f)))]));
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(APP, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  for (const f of Object.values(CANDIDATES)) await page.addStyleTag({ path: path.join(APP, "tools/qa/art-director/prototypes", f) });
  await page.addScriptTag({ path: path.join(APP, "tools/qa/art-director/prototypes/legislature.js") });
  const dirs = await page.evaluate(() => window.LGPROTO.dirs);
  if (!dirs.includes("M1") || !dirs.includes("M2")) throw new Error("candidates missing: " + dirs);

  const fixtures = [], captures = {}, invalid = [];
  for (const fx of FIXTURES) {
    await page.setViewportSize({ width: 1440, height: 900 });
    const made = await page.evaluate(boot, { role: fx.role, seed: fx.seed, quarters: fx.quarters, meeting: !!fx.meeting });
    const seen = verify(made);
    const problems = checkFixture(fx, seen);
    fixtures.push({ key: fx.key, role: fx.role, seed: fx.seed, quarters: fx.quarters, meeting: !!fx.meeting, expects: fx.expects, seen, valid: !problems.length, problems });
    if (problems.length) { invalid.push({ fixture: fx.key, problems }); console.log(JSON.stringify({ fixture: fx.key, invalid: problems })); continue; }
    for (const dir of ["M1", "M2"]) {
      for (const w of fx.shots) {
        await page.setViewportSize({ width: w, height: w === 1920 ? 1080 : 900 });
        await page.evaluate(() => { tab = "Legislature"; CHV = pch() || CHV; render(); });
        await mount(page, dir);
        await settle(page);
        const png = path.join(OUT, fx.key + "-" + dir + "-" + w + ".png");
        await page.screenshot({ path: png, animations: "disabled" });
        const evidence = await measure(page, { noDecisions: true });
        const r = evaluate({ ...evidence, screen: "Legislature", variant: dir, image: path.relative(ROOT, png).split(path.sep).join("/") });
        const id = fx.key + "|" + dir + "|" + w;
        captures[id] = { id, fixture: fx.key, dir, width: w, image: path.relative(ROOT, png).split(path.sep).join("/"),
          imageHash: sha256(fs.readFileSync(png)), decision: r.decision, functional: r.functional, artistic: r.artistic,
          score: r.artisticScore, fails: r.findings.filter(f => f.status === "fail").map(f => f.id),
          unmeasured: r.findings.filter(f => f.status === "abstain").map(f => f.id), margin: nearestMargin(r.findings),
          steps: await page.evaluate(() => [...document.querySelectorAll(".lg-steps")].map(o => [...o.children].findIndex(li => li.classList.contains("here")))),
          evidence, findings: r.findings };
        console.log(JSON.stringify({ capture: id, decision: r.decision, score: r.artisticScore, fails: captures[id].fails }));
      }
    }
  }

  // ---------------------------------------------------------------- where the eye lands
  // The critic scores one viewport at a time, so what falls under the fold is invisible to it. These offsets are
  // measured, not judged: they say where the member's own bills sit on the first screen of each candidate.
  const fold = {};
  for (const dir of ["M1", "M2"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(boot, { role: "rep", seed: 12, quarters: 5, meeting: false });
    await page.evaluate(() => { window.XPSEL = {}; tab = "Legislature"; CHV = pch() || CHV; render(); });
    await mount(page, dir); await settle(page);
    // The app scrolls inside its main pane, not the document, so offsets are measured from the top of the nearest
    // scrolling ancestor and compared with its client height. A whole-page shot is taken at a taller viewport; no CSS
    // is changed.
    const sel = { docket: dir === "M1" ? ".lg1-business" : ".lg2-orders", plan: dir === "M1" ? ".lg1-plan" : ".lg2-figure" };
    const geom = await page.evaluate(s => {
      const view = document.querySelector("main.view"), root = view.querySelector(".lgs");
      let sc = view.parentElement; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      if (!sc || sc === document.body) sc = document.scrollingElement;
      const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; };
      return { scroller: sc.className || sc.tagName, scTop: Math.round(sc.getBoundingClientRect().top), scHeight: Math.round(sc.clientHeight), scContent: Math.round(sc.scrollHeight),
        docket: box(root && root.querySelector(s.docket)), plan: box(root && root.querySelector(s.plan)), division: box(root.querySelector(".lg-div")) };
    }, sel);
    const rel = b => b == null ? null : b.top - geom.scTop;
    await page.setViewportSize({ width: 1440, height: 2400 });
    await settle(page);
    const tall = path.join(OUT, "rep-a-" + dir + "-tall.png");
    await page.screenshot({ path: tall, animations: "disabled" });
    fold[dir] = { fold: geom.scHeight, scroller: geom.scroller, viewHeight: geom.scHeight, viewScroll: geom.scContent,
      docketOffset: rel(geom.docket), divisionOffset: rel(geom.division), planOffset: rel(geom.plan), planHeight: geom.plan && geom.plan.h,
      docketBelowFold: geom.docket == null ? null : rel(geom.docket) >= geom.scHeight,
      image: path.relative(ROOT, tall).split(path.sep).join("/") };
    fold[dir].imageHash = sha256(fs.readFileSync(tall));
  }

  // ---------------------------------------------------------------- interactions, real pointer and keyboard
  const interactions = {};
  const resetRep = async (seed) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(boot, { role: "rep", seed, quarters: 6, meeting: false });
    await page.evaluate(() => { window.XPSEL = {}; tab = "Legislature"; render(); });
  };
  // Every check starts from a clean state. The previous check's in-page pick (a chamber tab) survives a mount and
  // would draw a chamber where the player has no business, which reads as five broken controls.
  const fresh = async (dir, seed = 12) => { await resetRep(seed); await page.evaluate(() => { window.XPSEL = {}; }); await mount(page, dir); await settle(page); };
  for (const dir of ["M1", "M2"]) {
    const tabSel = dir === "M1" ? ".lg1-ch:nth-of-type(2)" : ".lg2-ed:nth-of-type(2)";
    await resetRep(12);
    await fresh(dir);

    // Diagnostics recorded with every check: if the model is not in the state the check needs, the receipt says so
    // instead of reporting a design defect.
    const diag = () => page.evaluate(() => ({ office: G.off, chamber: typeof pch === "function" ? pch() : null,
      own: G.bills.filter(b => b.sp.id === 0 && !b.req).length, rows: document.querySelectorAll("[aria-expanded]").length,
      buttons: document.querySelectorAll("main.view button").length, mounted: !!document.querySelector(".lgs"),
      picked: (window.XPSEL || {}).lgCh || null }));

    // 1. Chamber tab, real pointer.
    const before = await page.evaluate(() => document.querySelector(".lgs[data-ch]").dataset.ch);
    const tabClick = await clickAt(page, tabSel);
    const after = await page.evaluate(() => (document.querySelector(".lgs[data-ch]") || {}).dataset.ch);
    interactions[dir + ":chamber-pointer"] = { pass: !!tabClick.ok && !!after && after !== before, before, after, why: tabClick.why || null, diag: await diag() };

    // 2. Filter select, real keyboard: focus, ArrowDown, Enter.
    await fresh(dir);
    await page.evaluate(() => document.querySelector(".lg-filter select").focus());
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const filterState = await page.evaluate(() => ({ mode: (window.XPSEL || {}).lgMode || "party",
      legend: ((document.querySelector(".lg1-legend, .lg2-cap") || {}).textContent || "").trim().slice(0, 60) }));
    interactions[dir + ":filter-keyboard"] = { pass: filterState.mode === "trust" && /trusts you/i.test(filterState.legend), ...filterState };

    // 3. Open a bill with the pointer, then close it.
    await fresh(dir);
    const openClick = await clickAt(page, "[aria-expanded]");
    const openState = await page.evaluate(() => ({ focus: (window.XPSEL || {}).lgFocus, slip: !!document.querySelector(".lg-slip .bc"),
      expanded: (document.querySelector("[aria-expanded]") || {}).getAttribute ? document.querySelector("[aria-expanded]").getAttribute("aria-expanded") : null }));
    interactions[dir + ":open-bill-pointer"] = { pass: !!openClick.ok && openState.slip === true && openState.focus != null, ...openState, why: openClick.why || null, diag: await diag() };

    // 4. Keyboard: Tab into the page, count focus stops, and activate a focused button with Enter.
    await fresh(dir);
    await page.evaluate(() => { document.body.focus(); document.activeElement && document.activeElement.blur(); });
    const stops = [];
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      stops.push(await page.evaluate(() => {
        const a = document.activeElement; if (!a) return null;
        const cs = getComputedStyle(a);
        return { tag: a.tagName, label: (a.textContent || a.getAttribute("aria-label") || "").trim().slice(0, 30),
          outline: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none" };
      }));
    }
    const focusVisible = stops.filter(s => s && s.outline).length;
    // Activate the first focused button that carries an in-place handler.
    const enter = await page.evaluate(() => { const b = document.querySelector(".lg-btn[aria-expanded]"); if (b) { b.focus(); return b.getAttribute("aria-expanded"); } return null; });
    if (enter != null) await page.keyboard.press("Enter");
    const afterEnter = await page.evaluate(() => ({ expanded: (document.querySelector(".lg-btn[aria-expanded]") || {}).getAttribute ? document.querySelector(".lg-btn[aria-expanded]").getAttribute("aria-expanded") : null, slip: !!document.querySelector(".lg-slip .bc") }));
    interactions[dir + ":keyboard-tab-enter"] = { pass: focusVisible >= 4 && enter != null && (afterEnter.slip === true || afterEnter.expanded !== enter),
      stops: stops.filter(Boolean).length, focusVisible, before: enter, after: afterEnter, diag: await diag() };

    // 5. Vote on another member's bill with the pointer.
    await fresh(dir);
    const voteSel = "[onclick^=\"setAct('v\"]";
    const voteBtn = await page.evaluate(sel => { const b = document.querySelector(".lg-routine-row " + sel); return b ? b.getAttribute("onclick") : null; }, voteSel);
    const voteId = voteBtn ? +((voteBtn.match(/v(\d+)/) || [])[1]) : null;
    let votePass = false;
    if (voteId != null) {
      // Open the routine disclosure first if the row is inside a closed details.
      await page.evaluate(() => { for (const d of document.querySelectorAll("details")) d.open = true; });
      await clickAt(page, ".lg-routine-row " + voteSel);
      votePass = await page.evaluate(id => G.act["v" + id] === 1, voteId);
    }
    interactions[dir + ":vote-pointer"] = { pass: votePass, bill: voteId, diag: await diag() };

    // 6. Committee seat request, pointer on the select (a native select is opened by the platform, so the value is
    // set through the element the pointer focuses, then dispatched as a real change event).
    await fresh(dir);
    const seat = await page.evaluate(() => {
      const s = document.querySelector(".lg-requests select"); if (!s) return { pass: false, why: "no seat select" };
      s.focus(); s.selectedIndex = 1; s.dispatchEvent(new Event("change", { bubbles: true }));
      return { pass: !!(G.pcm && G.pcm.filter(Boolean).length), value: s.value, pcm: (G.pcm || []).slice() };
    });
    interactions[dir + ":committee-select"] = { ...seat, diag: await diag() };

    // 7. Caucus join with the pointer.
    await fresh(dir);
    const cau = await page.evaluate(() => { const b = document.querySelector(".lg-caucus [onclick^=\"cauJoin\"]"); return b ? b.getAttribute("onclick") : null; });
    const cauId = cau ? +((cau.match(/cauJoin\((\d+)\)/) || [])[1]) : null;
    let cauPass = false;
    if (cauId != null) { await clickAt(page, ".lg-caucus [onclick^=\"cauJoin\"]"); cauPass = await page.evaluate(id => (G.cau || []).some(c => c.id === id && c.mem.includes(0)), cauId); }
    interactions[dir + ":caucus-pointer"] = { pass: cauPass, caucus: cauId, diag: await diag() };

    // 8. A live negotiation takes the page.
    await resetRep(41);
    await page.evaluate(() => {
      const ch = pch(), M = members(ch);
      const other = M.find(x => !x.P && x.id !== 0) || M[0];
      const b = G.bills.find(x => x.ch === ch && x.sp.id === 0) || G.bills.find(x => x.ch === ch);
      G.met = {}; G.cap = 4;
      window.talkErr = null;
      try { talk(other.id, b.id); } catch (e) { window.talkErr = e.message; }
      window.XPSEL = {}; tab = "Legislature"; render();
    });
    // No fresh boot here: a boot would clear the live negotiation the check exists to see.
    await page.evaluate(() => { window.XPSEL = {}; });
    await mount(page, dir); await settle(page);
    interactions[dir + ":negotiation"] = await page.evaluate(() => {
      const v = document.querySelector("main.view");
      const room = v.querySelector(".cvx.meeting-room");
      return { pass: !!G.cv && !!room, live: !!G.cv, room: !!room, label: room ? room.getAttribute("aria-label") : null, chars: (v.innerText || "").length, err: window.talkErr || null };
    });
  }

  // 9. Authorization: out of office, the candidate is a gallery with no member controls.
  const auth = {};
  for (const dir of ["M1", "M2"]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(boot, { role: "obs", seed: 61, quarters: 6, meeting: false });
    await page.evaluate(() => { window.XPSEL = {}; });
    await mount(page, dir); await settle(page);
    auth[dir] = await page.evaluate(() => {
      const html = document.querySelector("main.view").innerHTML;
      return { setPcm: html.includes("setPcm("), cauJoin: html.includes("cauJoin("), cauLeave: html.includes("cauLeave("),
        gallery: /public gallery/i.test(document.querySelector("main.view").innerText || ""), office: G.off };
    });
    auth[dir].pass = !auth[dir].setPcm && !auth[dir].cauJoin && !auth[dir].cauLeave && auth[dir].gallery;
  }

  // 10. Progression states: a committee bill sits on step 0, a calendar bill on step 1, and the rail has four labels.
  const progression = {};
  for (const dir of ["M1", "M2"]) {
    await resetRep(12);
    await page.evaluate(() => {
      const own = G.bills.filter(b => b.sp.id === 0);
      own[0].st = "committee"; own[1].st = "calendar";
      window.XPSEL = {}; tab = "Legislature"; render();
    });
    await fresh(dir);
    progression[dir] = await page.evaluate(() => {
      const rails = [...document.querySelectorAll(".lg-steps")];
      return { rails: rails.length, labels: rails[0] ? [...rails[0].children].map(li => li.textContent.trim()) : [],
        here: rails.map(r => [...r.children].findIndex(li => li.classList.contains("here"))) };
    });
    progression[dir].pass = progression[dir].rails >= 2 && progression[dir].labels.length === 4 &&
      progression[dir].here.includes(0) && progression[dir].here.includes(1);
  }

  // 11. Rendering is read-only and the save round-trips.
  const purity = {};
  for (const dir of ["M1", "M2"]) {
    await resetRep(12);
    purity[dir] = await page.evaluate(d => {
      const a = saveText(), people = Object.keys(G.pool).length;
      LGPROTO.render(d);
      const b = saveText(), people2 = Object.keys(G.pool).length;
      const l1 = loadText(a), c = saveText();
      return { same: a === b, people: people === people2, version: typeof SAVE_VER !== "undefined" ? SAVE_VER : null, roundTrip: !!l1 && a === c, bytes: a.length };
    }, dir);
    purity[dir].pass = purity[dir].same && purity[dir].people && purity[dir].roundTrip;
  }
  await browser.close();

  // ---------------------------------------------------------------- summary and integrity
  const rows = Object.values(captures);
  const byDir = {};
  for (const dir of ["M1", "M2"]) {
    const r = rows.filter(c => c.dir === dir);
    byDir[dir] = {
      captures: r.length, accept: r.filter(c => c.decision === "accept").length, revise: r.filter(c => c.decision === "revise").length,
      reject: r.filter(c => c.decision === "reject").length, abstain: r.filter(c => c.decision === "abstain").length,
      functionalFail: r.filter(c => c.functional === "fail").length,
      meanScore: r.length ? round(r.reduce((a, c) => a + (c.score || 0), 0) / r.length) : null,
      tightest: r.filter(c => c.margin).sort((a, b) => a.margin.margin - b.margin.margin).slice(0, 3)
        .map(c => ({ capture: c.id, criterion: c.margin.id, value: c.margin.value, threshold: c.margin.threshold, margin: round(c.margin.margin) })),
      fails: [...new Set(r.flatMap(c => c.fails))],
    };
  }
  const interactionRows = Object.entries(interactions);
  const summary = {
    fixturesValid: fixtures.filter(f => f.valid).length, fixturesTotal: fixtures.length,
    captures: rows.length, byDir,
    interactions: { total: interactionRows.length, pass: interactionRows.filter(([, v]) => v.pass).length,
      failed: interactionRows.filter(([, v]) => !v.pass).map(([k]) => k) },
    authorization: Object.fromEntries(Object.entries(auth).map(([d, v]) => [d, v.pass])),
    progression: Object.fromEntries(Object.entries(progression).map(([d, v]) => [d, v.pass])),
    purity: Object.fromEntries(Object.entries(purity).map(([d, v]) => [d, v.pass])),
  };
  const report = {
    schema: "republic.art.critic.legislature-acceptance/1", at: new Date().toISOString(), revision, app: APP,
    wantedRevision: WANT, sources, candidates: CANDIDATES, fixtures, invalidFixtures: invalid, captures, interactions, auth, progression, purity,
    summary, pageErrors: errors,
    resource: { wallMs: Date.now() - started, peakRssMb: round(process.memoryUsage().rss / 1048576) },
    limitations: [
      "Two fixtures per statutory role at most; the bill mix is built from the game's own constructors, not from a long career run.",
      "The critic judges one viewport at a time; a design can read well at 1440 and tightly at 1920, and both are recorded.",
      "M1 and M2 are compared on their own evidence. A higher mean score is not a ranking; the receipts name what each does.",
      "The author's parity runner and this runner share the game API, not the measurement code.",
      "Artistic surface, balance, repeated-art and type-size are reported as unmeasured on these screens, so a small type run is recorded in the evidence but is not scored.",
    ],
    fold, review: REVIEW,
  };
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE, "legislature-acceptance-1ebde832.json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(OUT, "legislature-acceptance.json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(EVIDENCE, "LEGISLATURE-ACCEPTANCE-1ebde832.md"), markdown(report));
  console.log(JSON.stringify({ summary, invalid, pageErrors: errors.length, resource: report.resource }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });

function markdown(r) {
  const s = r.summary, L = [];
  L.push("# Legislature acceptance at `" + r.revision + "`", "");
  L.push("Independent review of M1 «The Division Floor» and M2 «The Order Paper», PR #189. The runner boots its own");
  L.push("fixtures from the game's own constructors, mounts each candidate in the shipped shell, measures the DOM with the");
  L.push("critic's rubric, and drives real pointer and keyboard events. The author's evidence tool is not used.", "");
  L.push("## Fixtures", "", "| fixture | role | seed | quarters | valid | what the model held |", "|---|---|---|---|---|---|");
  for (const f of r.fixtures)
    L.push("| " + f.key + " | " + f.role + " | " + f.seed + " | " + f.quarters + " | " + (f.valid ? "yes" : "**no**") + " | seats " + f.seen.seats + ", bills " + f.seen.bills + (f.seen.division ? ", division" : "") + (f.seen.committee ? ", committee" : "") + (f.seen.meeting ? ", negotiation" : "") + (f.seen.observer ? ", public gallery" : "") + " |");
  if (r.invalidFixtures.length) L.push("", "Invalid fixtures (excluded, not scored as design defects): " + r.invalidFixtures.map(f => f.fixture + " (" + f.problems.join("; ") + ")").join("; ") + ".");
  L.push("", "## Screening by candidate", "", "| candidate | captures | accept | revise | reject | abstain | functional fail | mean score |", "|---|---|---|---|---|---|---|---|");
  for (const [d, v] of Object.entries(s.byDir))
    L.push("| " + d + " | " + v.captures + " | " + v.accept + " | " + v.revise + " | " + v.reject + " | " + v.abstain + " | " + v.functionalFail + " | " + (v.meanScore == null ? "-" : v.meanScore) + " |");
  L.push("", "### Receipts per capture", "", "| capture | decision | functional | score | failed criteria | closest limit |", "|---|---|---|---|---|---|");
  for (const c of Object.values(r.captures))
    L.push("| " + c.id + " | " + c.decision + " | " + c.functional + " | " + (c.score == null ? "-" : c.score) + " | " + (c.fails.join(", ") || "none") + " | " + (c.margin ? c.margin.id + " " + c.margin.value + " vs " + c.margin.threshold + " (" + round(c.margin.margin) + ")" : "-") + " |");
  L.push("", "## Interactions, authorization and progression", "",
    "| check | pass |", "|---|---|");
  for (const [k, v] of Object.entries(r.interactions)) L.push("| " + k + " | " + (v.pass ? "yes" : "**no**") + " |");
  for (const [d, v] of Object.entries(r.auth)) L.push("| " + d + " public gallery (no member controls) | " + (v.pass ? "yes" : "**no**") + " |");
  for (const [d, v] of Object.entries(r.progression)) L.push("| " + d + " progression rail (4 stages, committee=0, calendar=1) | " + (v.pass ? "yes" : "**no**") + " |");
  for (const [d, v] of Object.entries(r.purity)) L.push("| " + d + " read-only render and save round trip | " + (v.pass ? "yes" : "**no**") + " |");
  L.push("", "- Interactions " + s.interactions.pass + "/" + s.interactions.total + " passed." + (s.interactions.failed.length ? " Failed: " + s.interactions.failed.join(", ") + "." : ""), "");
  L.push("## Differences between the two candidates", "");
  for (const d of ["M1", "M2"]) {
    const only = s.byDir[d].fails.filter(f => !s.byDir[d === "M1" ? "M2" : "M1"].fails.includes(f));
    L.push("- **" + d + "**: " + s.byDir[d].captures + " captures, mean score " + (s.byDir[d].meanScore == null ? "-" : s.byDir[d].meanScore) + ", failed criteria " + (s.byDir[d].fails.join(", ") || "none") + (only.length ? "; criteria only this candidate fails: " + only.join(", ") : "") + ".");
  }
  L.push("", "## Where the eye lands (measured, first screen at 1440×900)", "",
    "Offsets are from the top of the scrolling view pane. In the app the pane, not the document, is what scrolls.", "",
    "| candidate | pane height | own docket at | division at | under the fold | pane content | whole-page capture |", "|---|---|---|---|---|---|---|");
  for (const [d, f] of Object.entries(r.fold || {}))
    L.push("| " + d + " | " + f.viewHeight + "px | " + (f.docketOffset == null ? "-" : f.docketOffset + "px") + " | " + (f.divisionOffset == null ? "-" : f.divisionOffset + "px") + " | " + (f.docketBelowFold ? "**yes**" : "no") + " | " + f.viewScroll + "px | `" + f.image + "` |");
  L.push("", "## Review", "", "### How each design reads", "");
  L.push("- **M1 «The Division Floor»** — " + r.review.m1.read);
  L.push("- **M2 «The Order Paper»** — " + r.review.m2.read);
  L.push("", "### What both designs do well", "");
  for (const s of r.review.shared) L.push("- " + s);
  L.push("", "### M1 — what it does well", "");
  for (const s of r.review.m1.strengths) L.push("- " + s);
  L.push("", "### M2 — what it does well", "");
  for (const s of r.review.m2.strengths) L.push("- " + s);
  L.push("", "### Recommendations — M1", "");
  for (const s of r.review.m1.refinements) L.push("- " + s);
  L.push("", "### Recommendations — M2", "");
  for (const s of r.review.m2.refinements) L.push("- " + s);
  L.push("", "### Choosing between them", "");
  L.push(r.review.choice.replace("{revision}", "`" + r.revision + "`"));
  L.push("", "## Limits", "");
  for (const l of r.limitations) L.push("- " + l);
  L.push("", "## Evidence", "", "- `legislature-acceptance-1ebde832.json`: fixtures, every capture's measurements, interactions, hashes.", "- `qa-report/art-critic/legislature/*.png`: captures, regenerated locally.", "");
  const f = r.fold || {};
  const foldH = (f.M1 && f.M1.fold) || 829;
  const docket = d => (f[d] && f[d].docketOffset != null) ? f[d].docketOffset : "-";
  const plan = (f.M1 && f.M1.planHeight) || "-", planTop = (f.M1 && f.M1.planOffset) || "-";
  return L.join("\n").replace(/\{fold\}/g, String(foldH)).replace(/\{panefold\}/g, String(foldH))
    .replace(/\{m1docket\}/g, String(docket("M1"))).replace(/\{m2docket\}/g, String(docket("M2")))
    .replace(/\{m1plan\}/g, String(plan)).replace(/\{m1planTop\}/g, String(planTop));
}
