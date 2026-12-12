"use strict";
// LEGISLATURE-POLISH-INDEPENDENT-REVIEW — PR #193 at b8009971, against the accepted candidates at 1ebde832.
//
// Independent of the author's `legislature-parity.js` and `legislature-polish.js`. It reads each checkout's own
// prototype files, boots its own fixtures from the game's constructors, measures the same 27 goals from its own
// captures, compares its own before/after screenshots pixel by pixel, and tests cost and simulation state with
// wrappers around `whip`, `rnd` and the save text.
//
//   NODE_PATH=<playwright node_modules> node tools/qa/art-critic/legislature-polish-review.js \
//     --before=D:/Documents/Republic/worktrees/Leg-Base-1ebde832 \
//     --after=D:/Documents/Republic/worktrees/Leg-Polish-b8009971
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), { execSync } = require("node:child_process");
const { decode } = require("../visual/png.js");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "legislature-polish");
const EVIDENCE = path.join(__dirname, "evidence");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const BEFORE = path.resolve(arg("before") || "D:/Documents/Republic/worktrees/Leg-Base-1ebde832");
const AFTER = path.resolve(arg("after") || "D:/Documents/Republic/worktrees/Leg-Polish-b8009971");
const BEFORE_WANT = arg("before-rev") || "1ebde8320d69b0f9a232e5fb174948ad8271f074";
const AFTER_WANT = arg("after-rev") || "b8009971be4504b0b65f541a7a1515ab74b67c5a";

// My fixtures: different seeds, roles and quarter counts from the author's list, so a state that only one career
// produces cannot make the comparison.
const FIXTURES = [
  { key: "rep-71", role: "rep", seed: 71, quarters: 7, shots: [1440, 1920] },
  { key: "sen-92", role: "sen", seed: 92, quarters: 5, shots: [1440] },
  { key: "chair-118", role: "chair", seed: 118, quarters: 8, shots: [1440] },
  { key: "ush-143", role: "ush", seed: 143, quarters: 6, shots: [1440] },
  { key: "uss-166", role: "uss", seed: 166, quarters: 7, shots: [1440, 1920] },
  { key: "obs-188", role: "obs", seed: 188, quarters: 6, shots: [1440, 1920] },
  { key: "meet-154", role: "rep", seed: 154, quarters: 6, meeting: true, shots: [1440] },
];
const DIRS = ["M1", "M2"];
const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const round = v => Math.round(v * 100) / 100;

const boot = ({ role, seed, quarters, meeting, off, plain }) => {
  window.XPSEL = {};
  newGame({ st: "PA", pt: "D", sd: seed, ix: -40, se: "comp", nm: "Morgan Reyes", age: 41, app: lkRand(seed, 5), bg: "lawyer", pri: ["inf", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["inf", "hlt"]; G.cap = 4;
  G.off = off != null ? off : role === "obs" ? -1 : role === "sen" ? 3 : role === "ush" ? 4 : role === "uss" ? 5 : 0;
  if (role === "obs") G.me.held = 1;
  syncSeat();
  for (let i = 0; i < quarters; i++) { tick(1); G.en = null; }
  G.cap = 4;
  const ch = pch();
  const made = { ch: ch || null, own: 0, other: 0, division: null, committee: null, meeting: false, seats: 0 };
  // A state built only by playing: used for the save and twelve-quarter probes, because a fixture bill is not a state
  // the game could have reached by play and its reload is not evidence about the game.
  if (plain) { tab = "Legislature"; CHV = ch || "SH"; render(); made.seats = ch ? members(ch).length : 0; return made; }
  if (!ch) { tab = "Legislature"; CHV = "SH"; render(); return made; }
  const M = members(ch), pool = M.filter(x => !x.P).sort((a, b) => a.id - b.id);
  const other = who((pool[0] || M[0]).id);
  const add = (t, p, sp, st) => { const b = mkB(t, [p], sp, h0(), G.bid++); fileBill(b, ch, false); b.st = st; return b; };
  const mine = (t, k, st, att) => { const b = add(t, { t: "sp", k, d: 44, o: 1 }, { id: 0, p: G.me.p }, st); b.att = att; return b; };
  const theirs = (t, k, st) => add(t, { t: "sp", k, d: 31, o: 1 }, { id: other.id, p: other.p }, st);
  mine("Rural Broadband Act", "inf", "committee", .58);
  mine("Housing Trust Act", "hou", "calendar", .52);
  const t1 = theirs("Bridge Repair Bond Act", "inf", "calendar");
  theirs("School Meals Act", "edu", "committee");
  made.own = 2; made.other = 2;
  try { ballots(members(ch), bv(t1, t1.ver[ch] || t1.p), t1); chamberVote(t1, ch, t1.ver[ch] || t1.p, "passage"); made.division = t1.id; } catch (e) { made.division = null; }
  if (role === "chair") {
    const C = (G.cm[ch] || []).find(c => c.mem.includes(0)) || (G.cm[ch] || [])[0];
    if (C) { C.chair = 0; const b = G.bills.filter(x => x.sp.id === 0)[0]; if (b) { b.cm = C.id; b.hn = 0; b.st = "committee"; } made.committee = C.id; }
  }
  if (meeting) {
    tab = "Legislature"; CHV = ch; G.met = {};
    try { const m2 = who(members(ch).find(x => !x.P).id); talk(m2.id, G.bills.filter(x => x.sp.id === 0)[0].id); made.meeting = !!G.cv; } catch (e) { made.meeting = false; }
  }
  if (!(G.cau || []).length) {
    const c = members(ch).filter(m => !m.P && m.cat);
    const friendly = c.find(m => m.p === G.me.p) || c[0];
    if (c.length >= 4 && friendly) { friendly.rel = 20; G.cau = [{ id: (G.cid = (G.cid || 0) + 1), k: friendly.cat, nm: "Infrastructure Caucus", lead: friendly.id, mem: c.slice(0, 5).map(m => m.id), q: G.n.q, bip: false }]; }
  }
  { const c0 = (G.cau || [])[0], L0 = c0 && who(c0.lead); if (L0 && !L0.P) L0.rel = 20; }
  made.seats = members(ch).length;
  tab = "Legislature"; CHV = ch; HM = "party"; render();
  return made;
};

// Every measure is taken from the rendered DOM at the state the fixture proved it holds.
const probe = (dir) => {
  const view = document.querySelector("main.view");
  const root = view.querySelector(".lgs");
  const text = el => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
  let sc = view.parentElement;
  while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  if (!sc || sc === document.body) sc = document.scrollingElement;
  const scTop = Math.round(sc.getBoundingClientRect().top), fold = Math.round(sc.clientHeight);
  const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top) - scTop, bottom: Math.round(r.bottom) - scTop, h: Math.round(r.height), w: Math.round(r.width) }; };
  const pick = s => (root || view).querySelector(s);

  // Type and contrast on visible text runs that the page actually draws.
  const parse = s => { const m = (s.match(/[\d.]+/g) || []).map(Number); return { r: m[0] || 0, g: m[1] || 0, b: m[2] || 0, a: m.length > 3 ? m[3] : 1 }; };
  const lum = c => { const f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return f(c.r) * .2126 + f(c.g) * .7152 + f(c.b) * .0722; };
  // A run over a painted plate or a CSS gradient is measured against the first colour of the gradient that paints it.
  // That is an approximation and it is named as one, but it is far closer than the white page beneath a dark chamber
  // panel, and it keeps every label on the room's surface in the sample.
  const colour = s => {
    if (!s) return null;
    if (/^#/.test(s.trim())) { let h = s.trim().slice(1); if (h.length === 3) h = h.split("").map(x => x + x).join(""); const n = parseInt(h.slice(0, 6), 16); return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 }; }
    const m = (s.match(/[\d.]+/g) || []).map(Number);
    return m.length >= 3 ? { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 } : null;
  };
  const bgOf = el => {
    const layers = [];
    let approx = false;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== "none") {
        const m = s.backgroundImage.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/);
        const g = m ? colour(m[0]) : null;
        if (g && g.a > 0) { layers.push({ ...g, a: 1 }); approx = true; break; }
      }
      const c = parse(s.backgroundColor);
      if (c.a <= 0) continue;
      layers.push(c);
      if (c.a >= 1) break;
    }
    let base = { r: 255, g: 255, b: 255 };
    for (let i = layers.length - 1; i >= 0; i--) { const s = layers[i]; base = { r: s.r * s.a + base.r * (1 - s.a), g: s.g * s.a + base.g * (1 - s.a), b: s.b * s.a + base.b * (1 - s.a) }; }
    return { rgb: base, approx };
  };
  const ratio = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); };
  const runs = [...view.querySelectorAll("p,span,small,b,strong,em,li,td,th,button,h1,h2,h3,h4,dt,dd,summary,option,figcaption")].filter(el => vis(el) && el.getClientRects().length && text(el).length >= 2);
  const sizes = runs.map(el => parseFloat(getComputedStyle(el).fontSize)).filter(v => v > 0);
  const minType = sizes.length ? Math.min(...sizes) : null;
  const below = [];
  let approximate = 0;
  for (const el of runs) {
    const s = getComputedStyle(el), fs = parseFloat(s.fontSize);
    if (!(fs > 0)) continue;
    if (el.closest(".lg-slip") && el.querySelector("img,svg")) continue;
    const bg = bgOf(el);
    if (bg.approx) approximate++;
    const c = ratio(parse(s.color), bg.rgb);
    const large = fs >= 18.66 || (fs >= 14 && +s.fontWeight >= 700);
    if (c < (large ? 3 : 4.5) - 0.01) below.push({ text: text(el).slice(0, 40), size: fs, ratio: Math.round(c * 100) / 100,
      cls: (el.className || "").toString().slice(0, 30), mast: !!el.closest(".has-plate, .lg1-mast, .lg2-mast") });
  }
  const clipped = [...view.querySelectorAll("*")].filter(el => { const s = getComputedStyle(el); return /(hidden|clip)/.test(s.overflow + s.overflowY) && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 2 && !(s.webkitLineClamp && s.webkitLineClamp !== "none") && text(el).length >= 20; })
    .slice(0, 6).map(el => ({ cls: el.className && el.className.toString().slice(0, 40), sh: el.scrollHeight, ch: el.clientHeight }));
  const controls = [...view.querySelectorAll("button,select,summary,a,[onclick],[tabindex]")].filter(vis);

  const docketSel = dir === "M1" ? ".lg1-business" : ".lg2-orders";
  const planSel = dir === "M1" ? ".lg1-plan" : ".lg2-figure";
  const mastSel = dir === "M1" ? ".lg1-mast" : ".lg2-mast";
  const docket = box(pick(docketSel)), plan = box(pick(planSel)), mast = box(pick(mastSel));
  const div = box(pick(".lg-div"));
  // The seating itself, not the card that holds it: a card can stretch to a taller row beside the docket.
  const svg = pick((dir === "M1" ? ".lg1-plan" : ".lg2-figure") + " svg");
  const drawing = box(svg);
  const seatingEnd = drawing ? Math.max(drawing.bottom, plan ? plan.top : 0) : (plan ? plan.bottom : null);

  // M2: how much of the orders column is filled by its own content.
  let column = null;
  const orders = pick(".lg2-orders");
  if (orders) {
    const top = orders.getBoundingClientRect().top;
    let bottom = top;
    for (const el of orders.children) bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
    column = { h: Math.round(orders.getBoundingClientRect().height), content: Math.round(bottom - top) };
    column.fill = column.h ? Math.round(column.content / column.h * 100) / 100 : null;
  }

  const head = pick(".lg1-sec-t, .lg2-orders h3");
  const caption = pick(".lg-meeting-cap");
  const galleryEl = view.querySelector(".lg1-public");
  const page = {
    dir, ch: root ? root.dataset.ch : null,
    fold, content: Math.round(sc.scrollHeight),
    docket, plan, drawing, seatingEnd, mast, division: div, column,
    minType, belowAA: below, belowCount: below.length, approximateContrast: approximate,
    clipped, controls: controls.length,
    caption: caption ? text(caption) : null,
    gallery: !!galleryEl && galleryEl.dataset.lg === "gallery",
    galleryHead: !!pick(".lg1-galhead"),
    memberControls: { setPcm: view.innerHTML.includes("setPcm("), cauJoin: view.innerHTML.includes("cauJoin("), cauLeave: view.innerHTML.includes("cauLeave(") },
    headerGrouped: !!(head && head.querySelector("h3") && head.querySelector("small")),
    // The numbers on the page read back against the model, so a painted figure cannot pass.
    model: (() => {
      const ch = pch();
      if (!ch) return null;
      const M = members(ch);
      const dd = [...view.querySelectorAll(".lg-figures div")].map(d => ({ k: text(d.querySelector("dt") || {}), v: text(d.querySelector("dd b") || {}) }));
      const seats = dd.find(x => /^Seats/i.test(x.k));
      const sched = dd.find(x => /Your schedule/i.test(x.k));
      return { seats: M.length, pageSeats: seats ? +seats.v : null, slots: G.cap, pageSlots: sched ? +sched.v : null,
        bills: G.bills.filter(b => b.ch === ch).length,
        divisions: [...G.bills, ...(G.done || [])].filter(b => b.ch === ch && b.rcl && b.rcl.ch === ch).length };
    })(),
  };
  page.text = text(view).slice(0, 12000);
  return page;
};

const settle = page => page.evaluate(async () => {
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]);
  await Promise.race([Promise.allSettled([...document.images].map(i => i.complete ? null : i.decode().catch(() => null))), new Promise(r => setTimeout(r, 900))]);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
});
const mount = (page, dir) => page.evaluate(d => window.LGPROTO.render(d), dir);

async function shoot(page, file) { await settle(page); await page.screenshot({ path: file, animations: "disabled" }); return sha256(fs.readFileSync(file)); }

// Share of the frame that changed: a pixel counts when any channel moves by more than 8/255, which ignores
// sub-pixel antialias noise but keeps a real recolour or a moved block.
function diffShare(a, b) {
  if (a.w !== b.w || a.h !== b.h) return 1;
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.abs(a.data[i] - b.data[i]) > 8 || Math.abs(a.data[i + 1] - b.data[i + 1]) > 8 || Math.abs(a.data[i + 2] - b.data[i + 2]) > 8) n++;
  }
  return n / (a.w * a.h);
}

async function reviewRevision(app, want) {
  const head = execSync("git rev-parse HEAD", { cwd: app }).toString().trim();
  if (head !== want) throw new Error(app + " is at " + head + ", not " + want);
  const files = ["tools/qa/art-director/prototypes/legislature.js", "tools/qa/art-director/prototypes/legislature-floor.css", "tools/qa/art-director/prototypes/legislature-paper.css"];
  const sources = Object.fromEntries(files.map(f => [f, { sha256: sha256(fs.readFileSync(path.join(app, f))), bytes: fs.statSync(path.join(app, f)).size }]));
  const outDir = path.join(OUT, want.slice(0, 8));
  fs.mkdirSync(outDir, { recursive: true });

  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(app, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  for (const f of ["legislature-floor.css", "legislature-paper.css"]) await page.addStyleTag({ path: path.join(app, "tools/qa/art-director/prototypes", f) });
  await page.addScriptTag({ path: path.join(app, "tools/qa/art-director/prototypes/legislature.js") });
  const dirs = await page.evaluate(() => window.LGPROTO.dirs);
  if (!dirs.includes("M1") || !dirs.includes("M2")) throw new Error("candidates missing: " + dirs);

  const fixtures = [], pages = {}, shots = {}, images = {};
  for (const fx of FIXTURES) {
    console.log(JSON.stringify({ fixture: fx.key, app: app }));
    await page.setViewportSize({ width: 1440, height: 900 });
    const made = await page.evaluate(boot, { role: fx.role, seed: fx.seed, quarters: fx.quarters, meeting: !!fx.meeting });
    const problems = [];
    if (!made.ch && fx.role !== "obs" && !fx.meeting) problems.push("no chamber");
    if (fx.role !== "obs" && made.own < 2) problems.push("player has " + made.own + " bills");
    if (fx.role !== "obs" && !made.division) problems.push("no recorded division");
    if (fx.role === "chair" && !made.committee) problems.push("no committee seat");
    if (fx.meeting && !made.meeting) problems.push("no live meeting");
    fixtures.push({ key: fx.key, role: fx.role, seed: fx.seed, quarters: fx.quarters, meeting: !!fx.meeting, valid: !problems.length, problems, seen: made });
    if (problems.length) { console.log(JSON.stringify({ invalid: fx.key, problems })); continue; }
    for (const dir of DIRS) for (const w of fx.shots) {
      await page.setViewportSize({ width: w, height: w === 1920 ? 1080 : 900 });
      await page.evaluate(() => { tab = "Legislature"; CHV = pch() || CHV; render(); });
      await page.evaluate(() => { window.XPSEL = {}; });
      await mount(page, dir);
      const png = path.join(outDir, fx.key + "-" + dir + "-" + w + ".png");
      shots[fx.key + "|" + dir + "|" + w] = await shoot(page, png);
      const p = await page.evaluate(probe, dir);
      p.image = path.relative(ROOT, png).split(path.sep).join("/");
      pages[fx.key + "|" + dir + "|" + w] = p;
      images[p.image] = png;
      delete p.text;
      console.log(JSON.stringify({ capture: fx.key + "|" + dir + "|" + w, docket: p.docket && p.docket.top, plan: p.plan && p.plan.bottom, minType: p.minType, below: p.belowCount, belowAA: p.belowAA.slice(0, 3) }));
    }
  }

  // Production tab at 1440, so the prototypes are shown beside the shipped screen they replace.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(boot, { role: "rep", seed: 71, quarters: 7, meeting: false });
  await page.evaluate(() => { tab = "Legislature"; render(); });
  shots["rep-71|production|1440"] = await shoot(page, path.join(outDir, "rep-71-production-1440.png"));

  // ------------------------------------------------------------------ interactions, real pointer and keyboard
  const interactions = {};
  const fail = {};
  const reset = async (seed = 71, role = "rep", quarters = 7) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(boot, { role, seed, quarters, meeting: false });
    await page.evaluate(() => { window.XPSEL = {}; tab = "Legislature"; render(); });
  };
  const centre = async sel => {
    const b = await page.evaluate(s => { const el = document.querySelector(s); if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, hit: (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) || {}).tagName }; }, sel);
    if (!b || b.w < 1 || b.h < 1) return null;
    await page.mouse.click(b.x, b.y);
    return b;
  };
  for (const dir of DIRS) {
    await reset();
    await mount(page, dir); await settle(page);
    // A missing control is a failure, so a selector that matches nothing cannot pass this list.
    const click = async (key, sel, read) => {
      await reset(); await mount(page, dir); await settle(page);
      const before = await page.evaluate(read, null);
      const box = await centre(sel);
      const after = box ? await page.evaluate(read, "after") : null;
      interactions[dir + ":" + key] = { pass: !!box && after != null && after !== before, before, after, label: sel, hit: box ? box.hit : null };
    };
    await click("chamber", dir === "M1" ? ".lg1-ch:nth-of-type(2)" : ".lg2-ed:nth-of-type(2)", () => (document.querySelector(".lgs").dataset.ch));
    await click("open", "[aria-expanded]", () => !!document.querySelector(".lg-slip .bc"));
    await click("campaign", ".lg-order-actions .campaign", () => G.foc || 0);
    await click("draft", ".lg1-business .lg-btn, .lg2-draft .lg-btn", () => tab);
    // Keyboard: ArrowDown + Enter on the colour select changes the plan in place.
    await reset(); await mount(page, dir); await settle(page);
    await page.evaluate(() => document.querySelector(".lg-filter select").focus());
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
    interactions[dir + ":filter-keyboard"] = await page.evaluate(() => ({ pass: (window.XPSEL || {}).lgMode === "trust", mode: (window.XPSEL || {}).lgMode, legend: (document.querySelector(".lg1-legend, .lg2-cap") || {}).textContent }));
    // Committee seat: focus the labelled select and choose the second option with the keyboard.
    await reset(); await mount(page, dir); await settle(page);
    await page.evaluate(() => document.querySelector(".lg-requests select").focus());
    await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
    interactions[dir + ":committee-keyboard"] = await page.evaluate(() => ({ pass: (G.pcm || []).filter(Boolean).length >= 1, pcm: (G.pcm || []).slice(), value: (document.querySelector(".lg-requests select") || {}).value || null }));
    // Caucus join by pointer.
    await reset(); await mount(page, dir); await settle(page);
    const cau = await page.evaluate(() => { const b = document.querySelector(".lg-caucus [onclick^=\"cauJoin\"]"); return b ? +((b.getAttribute("onclick").match(/(\d+)/) || [])[1]) : null; });
    if (cau != null) { await centre(".lg-caucus [onclick^=\"cauJoin\"]"); }
    interactions[dir + ":caucus"] = { pass: cau != null && await page.evaluate(id => (G.cau || []).some(c => c.id === id && c.mem.includes(0)), cau), caucus: cau };
    // A live meeting is captioned as a record on both designs.
    await reset(154, "rep", 6);
    await page.evaluate(() => { const ch = pch(), M = members(ch); const other = M.find(x => !x.P && x.id !== 0) || M[0]; const b = G.bills.find(x => x.sp.id === 0); window.XPSEL = {}; tab = "Legislature"; CHV = ch; G.met = {}; G.cap = 4; talk(other.id, b.id); window.XPSEL = {}; tab = "Legislature"; render(); });
    await mount(page, dir); await settle(page);
    interactions[dir + ":meeting"] = await page.evaluate(() => ({ pass: !!G.cv && !!document.querySelector(".lg-meeting-cap") && !!document.querySelector(".cvx.meeting-room"), live: !!G.cv, caption: (document.querySelector(".lg-meeting-cap") || {}).textContent || null }));
    await page.evaluate(() => { if (typeof endTalk === "function") endTalk(); });
    // Authorization: out of office the page offers no member action.
    await reset(188, "obs", 6); await mount(page, dir); await settle(page);
    interactions[dir + ":gallery"] = await page.evaluate(() => {
      const v = document.querySelector("main.view"), html = v.innerHTML;
      return { pass: !/setPcm\(|cauJoin\(|cauLeave\(|inboxAct\(|xNom\(|xOrder\(|bSet\(/.test(html) && /Visitors’ gallery|public gallery/i.test(v.innerText), office: G.off,
        controls: [...v.querySelectorAll("button,select")].length, text: (v.innerText || "").slice(0, 120) };
    });
  }
  // The controls the authorization probe forbids must exist in the member state, or it proves nothing.
  await reset(); await mount(page, "M1"); await settle(page);
  const positive = await page.evaluate(() => { const h = document.querySelector("main.view").innerHTML; return { setPcm: h.includes("setPcm("), cauJoin: h.includes("cauJoin("), draft: h.includes("tab='Draft'") }; });

  // Role authorization beyond the public gallery: the offices that sit above the chamber, and a member reading a
  // chamber that is not theirs.
  const roles = {};
  for (const [key, opts] of [
    // A serving office, not just G.off: a President who is not in G.prs is out of office by the next quarter, and the
    // first review labelled this probe Governor as President. Each office is now seated the way the game seats it.
    ["president", { role: "rep", seed: 71, quarters: 7, seat: "pres" }],
    ["governor", { role: "rep", seed: 71, quarters: 7, seat: "gov" }],
    ["state-senator-reading-house", { role: "sen", seed: 92, quarters: 5 }],
  ]) {
    for (const dir of DIRS) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(boot, opts);
      if (opts.seat) await page.evaluate((k) => {
        G.off = k === "pres" ? 2 : 1; G.me.P = 1;
        if (k === "pres") G.prs = G.me; else G.gov = G.me;
        syncSeat(); if (typeof setExec === "function") setExec(k, G.me);
        G.cap = 4;
      }, opts.seat);
      await page.evaluate(() => { window.XPSEL = {}; tab = "Legislature"; render(); });
      await mount(page, dir); await settle(page);
      roles[key + ":" + dir] = await page.evaluate(() => {
        const v = document.querySelector("main.view"), h = v.innerHTML;
        return { office: G.off, chamber: typeof pch === "function" ? pch() : null,
          setPcm: h.includes("setPcm("), cauJoin: h.includes("cauJoin("), draft: h.includes("tab='Draft'"),
          voteControl: /setAct\('v/.test(h), gallery: /Visitors’ gallery|public gallery/i.test(v.innerText),
          noSeat: /no seat|hold no office|no office/i.test(v.innerText) };
      });
    }
  }

  // ------------------------------------------------------------------ cost and simulation state
  const cost = {};
  for (const [k, dir] of [["production", null], ["M1", "M1"], ["M2", "M2"]]) {
    await reset(71, "rep", 7);
    cost[k] = await page.evaluate(async d => {
      // `whip` and `rnd` are wrapped for the duration of the sample, then restored.
      const tw = [], times = [], whips = [];
      const rw = typeof whip === "function" ? whip : null;
      let calls = 0, whipMs = 0;
      if (rw) whip = function () { const t = performance.now(); calls++; const r = rw.apply(this, arguments); whipMs += performance.now() - t; return r; };
      const rr = typeof rnd === "function" ? rnd : null; let draws = 0;
      if (rr) rnd = function () { draws++; return rr.apply(this, arguments); };
      try {
        for (let i = 0; i < 7; i++) {
          const t = performance.now();
          if (!d) { tab = "Legislature"; render(); } else { tab = "Legislature"; render(); window.LGPROTO.render(d); }
          await new Promise(r => requestAnimationFrame(r));
          times.push(performance.now() - t); tw.push(calls); calls = 0;
        }
      } finally { if (rw) whip = rw; if (rr) rnd = rr; }
      times.sort((a, b) => a - b);
      return { medianMs: Math.round(times[3] * 100) / 100, samples: times.map(t => Math.round(t * 100) / 100), whipCallsPerRender: tw[tw.length - 1] || 0, whipMs: Math.round(whipMs * 100) / 100, draws, dir: d };
    }, dir);
  }
  // Rendering purity and a twelve-quarter run with and without the composition on screen.
  const state = {};
  if (true) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(boot, { role: "rep", seed: 71, quarters: 7, plain: true });
    state.purity = {};
    for (const dir of DIRS) {
      state.purity[dir] = await page.evaluate(d => {
        const a = saveText(), people = Object.keys(G.pool).length, bills = G.bills.length, q = G.n.q;
        LGPROTO.render(d);
        const b = saveText();
        tab = "Legislature";
        const loaded = loadText(a), c = saveText();
        let at = -1; if (a !== c) { const n = Math.min(a.length, c.length); for (let i = 0; i < n; i++) if (a[i] !== c[i]) { at = i; break; } if (at < 0) at = n; }
        return { same: a === b, peopleSame: people === Object.keys(G.pool).length, billsSame: bills === G.bills.length,
          quarterSame: q === G.n.q, loaded: loaded === true, roundTrip: loaded === true && a === c, firstDiff: at < 0 ? null : { at, before: a.slice(Math.max(0, at - 40), at + 40), after: c.slice(Math.max(0, at - 40), at + 40) },
          version: typeof SAVE_VER !== "undefined" ? SAVE_VER : null, bytes: a.length };
      }, dir);
      state.purity[dir].pass = state.purity[dir].same && state.purity[dir].peopleSame && state.purity[dir].billsSame && state.purity[dir].roundTrip;
    }
    state.run = {};
    for (const dir of DIRS) {
      state.run[dir] = await page.evaluate(async d => {
        const snap = saveText();
        const run = (draw) => {
          tab = "Legislature";
          if (loadText(snap) !== true) return null;
          for (let i = 0; i < 12; i++) { tick(1); G.en = null; if (draw) LGPROTO.render(d); }
          return saveText();
        };
        const drawn = run(true), plain = run(false);
        // Same career again, twice with no composition, as the control: the simulation must be deterministic on its own.
        const plain2 = run(false);
        return { identical: drawn === plain, plainStable: plain === plain2, drawnBytes: drawn ? drawn.length : null };
      }, dir);
    }
  }
  await browser.close();

  return { revision: head, app, sources, fixtures, pages, shots, interactions, positive, roles, cost, state, errors,
    images: Object.fromEntries(Object.entries(images).map(([k, v]) => [k, sha256(fs.readFileSync(v))])) };
}

// The 27 goals, recomputed from my own pages. The pass conditions are the same kinds of claim the author makes,
// applied to my measurements rather than to their evidence file.
function goals(before, after) {
  const B = before.pages, A = after.pages;
  const rows = [];
  const page = (set, key, dir, w) => set[key + "|" + dir + "|" + w];
  for (const dir of DIRS) for (const w of [1440, 1920]) {
    const b = page(B, "rep-71", dir, w), a = page(A, "rep-71", dir, w);
    rows.push({ id: "agenda-" + dir + "@" + w, candidate: dir, width: w, label: "Order of business starts at",
      before: b && b.docket ? b.docket.top : null, after: a && a.docket ? a.docket.top : null, unit: "px", better: "lower",
      pass: !!(a && a.docket && a.docket.top < a.fold), why: "starts above the " + (a ? a.fold : "?") + "px fold" });
    rows.push({ id: "seating-" + dir + "@" + w, candidate: dir, width: w, label: "Seating plan ends at",
      before: b ? b.seatingEnd : null, after: a ? a.seatingEnd : null, unit: "px", better: "lower",
      pass: !!(a && a.seatingEnd != null && a.seatingEnd <= a.fold + 2), why: "the whole room fits the first screen" });
    rows.push({ id: "type-" + dir + "@" + w, candidate: dir, width: w, label: "Smallest type",
      before: b ? b.minType : null, after: a ? a.minType : null, unit: "px", better: "higher",
      pass: !!(a && a.minType >= 9.5), why: "furniture is at least 9.5px" });
    rows.push({ id: "contrast-" + dir + "@" + w, candidate: dir, width: w, label: "Text runs below AA",
      before: b ? b.belowCount : null, after: a ? a.belowCount : null, unit: "", better: "lower",
      pass: !!(a && a.belowCount === 0), why: "no visible run below its own AA limit" });
  }
  for (const w of [1440, 1920]) {
    const b = page(B, "rep-71", "M2", w), a = page(A, "rep-71", "M2", w);
    rows.push({ id: "orders-fill@" + w, candidate: "M2", width: w, label: "Orders column filled",
      before: b && b.column ? round(b.column.fill * 100) : null, after: a && a.column ? round(a.column.fill * 100) : null, unit: "%", better: "higher",
      pass: !!(a && a.column && a.column.fill >= .7), why: "the column is at least 70% filled by its own content" });
  }
  for (const w of [1440, 1920]) {
    const b = page(B, "obs-188", "M1", w), a = page(A, "obs-188", "M1", w);
    rows.push({ id: "gallery@" + w, candidate: "M1", width: w, label: "Public gallery is its own composition",
      before: b ? b.gallery : null, after: a ? a.gallery : null, unit: "", better: "true",
      pass: !!(a && a.gallery && a.galleryHead), why: "gallery root and its own heading, not the member page minus controls" });
  }
  for (const dir of DIRS) {
    const bm = page(B, "meet-154", dir, 1440), am = page(A, "meet-154", dir, 1440);
    const br = page(B, "rep-71", dir, 1440), ar = page(A, "rep-71", dir, 1440);
    rows.push({ id: "meeting-caption-" + dir, candidate: dir, width: 1440, label: "Live meeting is captioned",
      before: bm ? bm.caption : null, after: am ? am.caption : null, unit: "", better: "true",
      pass: !!(am && am.caption), why: "the meeting is labelled as a record" });
    const ratioOf = (m, r) => (m && r && m.mast && r.mast && r.mast.h ? round(m.mast.h / r.mast.h * 100) : null);
    rows.push({ id: "meeting-mast-" + dir, candidate: dir, width: 1440, label: "Masthead height in a meeting",
      before: ratioOf(bm, br), after: ratioOf(am, ar), unit: "% of resting", better: "lower",
      pass: !!(ratioOf(am, ar) != null && ratioOf(am, ar) <= 80), why: "the meeting title outranks the masthead" });
  }
  for (const dir of DIRS) {
    const g = (rev) => Object.values(rev.pages).filter(p => p.dir === dir);
    const bad = (rev) => g(rev).filter(p => p.clipped.length || p.belowCount > 0).length;
    rows.push({ id: "preserved-" + dir, candidate: dir, width: 0, label: "Captures with a clipped block or AA failure",
      before: bad(before), after: bad(after), unit: "", better: "lower", pass: bad(after) === 0, why: "no clipped text and no AA failure in my captures" });
  }
  const acts = r => Object.values(r.interactions).filter(v => v.pass).length;
  rows.push({ id: "interactions", candidate: "both", width: 0, label: "Clicked controls that act on the model",
    before: acts(before), after: acts(after), unit: "/" + Object.keys(after.interactions).length, better: "higher",
    pass: acts(after) === Object.keys(after.interactions).length, why: "every control I drove acted on the real model" });
  return rows;
}

(async () => {
  const started = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  console.log(JSON.stringify({ phase: "before", app: BEFORE }));
  const before = await reviewRevision(BEFORE, BEFORE_WANT);
  console.log(JSON.stringify({ phase: "after", app: AFTER }));
  const after = await reviewRevision(AFTER, AFTER_WANT);

  const rows = goals(before, after);
  const failed = rows.filter(r => !r.pass);
  const worse = rows.filter(r => r.better === "lower" ? (r.after > r.before) : r.better === "higher" ? (r.after < r.before) : false);

  // The picture, from my own captures: before vs after, and M1 vs M2 at one revision.
  const changes = {}, distinct = {};
  for (const fx of FIXTURES) for (const dir of DIRS) for (const w of fx.shots) {
    const key = fx.key + "-" + dir + "@" + w, file = fx.key + "-" + dir + "-" + w + ".png";
    const a = path.join(OUT, BEFORE_WANT.slice(0, 8), file), b = path.join(OUT, AFTER_WANT.slice(0, 8), file);
    if (fs.existsSync(a) && fs.existsSync(b)) changes[key] = round(diffShare(decode(fs.readFileSync(a)), decode(fs.readFileSync(b))) * 100);
  }
  for (const rev of [before, after]) {
    const tag = rev.revision.slice(0, 8);
    for (const w of [1440, 1920]) {
      const a = path.join(OUT, tag, "rep-71-M1-" + w + ".png"), b = path.join(OUT, tag, "rep-71-M2-" + w + ".png");
      if (fs.existsSync(a) && fs.existsSync(b)) distinct[tag + "-M1vM2@" + w] = round(diffShare(decode(fs.readFileSync(a)), decode(fs.readFileSync(b))) * 100);
    }
  }

  // The numbers on the page against the model, at both revisions.
  const modelRows = [];
  for (const [tag, rev] of [["before", before], ["after", after]])
    for (const [k, p] of Object.entries(rev.pages)) if (p.model) modelRows.push({ revision: tag, capture: k, seats: p.model.seats, pageSeats: p.model.pageSeats, slots: p.model.slots, pageSlots: p.model.pageSlots, seatsMatch: p.model.seats === p.model.pageSeats, slotsMatch: p.model.slots === p.model.pageSlots });

  const changed = Object.values(changes);
  const summary = {
    before: before.revision, after: after.revision,
    goals: rows.length, met: rows.filter(r => r.pass).length, failed: failed.map(r => r.id),
    worseWhileMet: worse.map(r => ({ id: r.id, before: r.before, after: r.after })),
    captures: { before: Object.keys(before.shots).length, after: Object.keys(after.shots).length },
    interactions: { before: Object.values(before.interactions).filter(v => v.pass).length + "/" + Object.keys(before.interactions).length,
      after: Object.values(after.interactions).filter(v => v.pass).length + "/" + Object.keys(after.interactions).length },
    changeShare: { min: changed.length ? Math.min(...changed) : null, median: changed.length ? changed.slice().sort((a, b) => a - b)[Math.floor(changed.length / 2)] : null, max: changed.length ? Math.max(...changed) : null },
    cost: { before: before.cost, after: after.cost },
    state: { before: before.state, after: after.state },
    pageErrors: { before: before.errors.length, after: after.errors.length },
    modelNumbers: modelRows.filter(r => !r.seatsMatch || !r.slotsMatch),
  };

  const report = { schema: "republic.art.critic.legislature-polish-review/1", at: new Date().toISOString(),
    before: { revision: before.revision, app: before.app, sources: before.sources }, after: { revision: after.revision, app: after.app, sources: after.sources },
    fixtures: after.fixtures, rows, failed: failed.map(r => r.id), worse: summary.worseWhileMet,
    changesPercent: changes, distinctPercent: distinct, pages: { before: before.pages, after: after.pages },
    shots: { before: before.shots, after: after.shots }, images: { before: before.images, after: after.images },
    interactions: { before: before.interactions, after: after.interactions }, positiveControl: after.positive,
    cost: { before: before.cost, after: after.cost }, state: { before: before.state, after: after.state }, roles: { before: before.roles, after: after.roles },
    modelNumbers: modelRows, summary, pageErrors: { before: before.errors, after: after.errors },
    limitations: [
      "One state (Pennsylvania) and one seed per role; different margins, parties and mid-career transitions are unmeasured.",
      "The meeting fixture calls the game's own talk() but chooses the member and bill.",
      "The 27 goals are recomputed from my captures with the author's pass conditions; they are not the author's evidence.",
      "Rendering cost is measured on this Windows machine with a median of seven; it varies run to run.",
    ] };
  fs.mkdirSync(EVIDENCE, { recursive: true });
  const label = arg("label") || "b8009971";
  fs.writeFileSync(path.join(EVIDENCE, "legislature-polish-review-" + label + ".json"), JSON.stringify(report, null, 1) + "\n");
  fs.writeFileSync(path.join(EVIDENCE, "LEGISLATURE-POLISH-REVIEW-" + label.toUpperCase() + ".md"), markdown(report));
  console.log(JSON.stringify({ summary, fixtures: after.fixtures.map(f => ({ key: f.key, valid: f.valid, problems: f.problems })), resource: { wallMs: Date.now() - started } }, null, 1));
  if (failed.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });

function markdown(r) {
  const s = r.summary, L = [];
  L.push("# Legislature polish: independent review at `" + r.after.revision + "`", "");
  L.push("PR #193, compared against the accepted candidates at `" + r.before.revision + "`. This runner is my own: it boots its");
  L.push("own fixtures in Pennsylvania, mounts both directions into the shipped shell, measures the DOM, drives real pointer");
  L.push("and keyboard events, and wraps `whip`, `rnd` and `saveText` for the cost and state probes. The author's");
  L.push("`legislature-polish.js` is not used and its evidence is not read.", "");
  L.push("## The 27 goals, recomputed", "", "| candidate | width | measurement | before | after | goal |", "|---|---|---|---|---|---|");
  for (const row of r.rows) {
    const b = typeof row.before === "boolean" ? (row.before ? "yes" : "no") : (row.before == null ? "—" : row.before + row.unit);
    const a = typeof row.after === "boolean" ? (row.after ? "yes" : "no") : (row.after == null ? "—" : row.after + row.unit);
    L.push("| " + row.candidate + " | " + (row.width || "both") + " | " + row.label + " | " + b + " | " + a + " | " + (row.pass ? "met" : "**not met**") + " |");
  }
  L.push("", "**" + s.met + "/" + s.goals + " goals met**" + (s.failed.length ? "; not met: " + s.failed.join(", ") : "") + ".", "");
  if (s.worseWhileMet.length) {
    L.push("Goals that were counted as met although the number moved the wrong way:", "");
    for (const w of s.worseWhileMet) L.push("- `" + w.id + "`: " + w.before + " → " + w.after + ".");
    L.push("");
  }
  L.push("## My own before/after screenshots", "", "Share of each frame that changed, threshold 8/255 per channel:", "", "| capture | changed |", "|---|---|");
  for (const [k, v] of Object.entries(r.changesPercent)) L.push("| " + k + " | " + v + "% |");
  L.push("", "Distinctness, same revision: " + Object.entries(r.distinctPercent).map(([k, v]) => k + " " + v + "%").join(" · ") + ".", "");
  L.push("## Cost and state", "",
    "| | before | after |", "|---|---|---|",
    "| clicked controls that act on the model | " + s.interactions.before + " | " + s.interactions.after + " |",
    "| median render + mount, shipped | " + s.cost.before.production.medianMs + " ms | " + s.cost.after.production.medianMs + " ms |",
    "| median render + mount, M1 | " + s.cost.before.M1.medianMs + " ms | " + s.cost.after.M1.medianMs + " ms |",
    "| median render + mount, M2 | " + s.cost.before.M2.medianMs + " ms | " + s.cost.after.M2.medianMs + " ms |",
    "| `whip()` calls per M1 render | " + s.cost.before.M1.whipCallsPerRender + " | " + s.cost.after.M1.whipCallsPerRender + " |",
    "| `whip()` calls per M2 render | " + s.cost.before.M2.whipCallsPerRender + " | " + s.cost.after.M2.whipCallsPerRender + " |",
    "| `rnd()` draws during a render | " + s.cost.before.M1.draws + " / " + s.cost.before.M2.draws + " | " + s.cost.after.M1.draws + " / " + s.cost.after.M2.draws + " |",
    "| read-only render, byte-identical save (M1 / M2) | " + (s.state.before.purity.M1.pass ? "yes" : "no") + " / " + (s.state.before.purity.M2.pass ? "yes" : "no") + " | " + (s.state.after.purity.M1.pass ? "yes" : "no") + " / " + (s.state.after.purity.M2.pass ? "yes" : "no") + " |",
    "| twelve quarters with the page drawn = without it (M1 / M2) | " + (s.state.before.run.M1.identical ? "yes" : "no") + " / " + (s.state.before.run.M2.identical ? "yes" : "no") + " | " + (s.state.after.run.M1.identical ? "yes" : "no") + " / " + (s.state.after.run.M2.identical ? "yes" : "no") + " |",
    "| page errors | " + s.pageErrors.before + " | " + s.pageErrors.after + " |", "");
  L.push("## Role authorization", "", "| role | candidate | member controls | gallery notice | reads as no seat |", "|---|---|---|---|---|");
  for (const [k, v] of Object.entries(r.roles.after))
    L.push("| " + k + " | " + (k.endsWith("M1") ? "M1" : "M2") + " | " + (v.draft ? "**Draft a bill**" : v.setPcm ? "seat request" : v.cauJoin ? "caucus join" : "none") + " | " + (v.gallery ? "yes" : "no") + " | " + (v.noSeat ? "yes" : "no") + " |");
  L.push("");
  L.push("Fixture validity: " + r.fixtures.map(f => f.key + (f.valid ? " ✓" : " ✗ " + f.problems.join("; "))).join(", ") + ".", "");
  L.push("## Page numbers against the model", "");
  const uniq = [...new Map(r.modelNumbers.map(m => [m.capture, m])).values()];
  const bad = uniq.filter(m => !m.seatsMatch || !m.slotsMatch);
  L.push(bad.length ? bad.map(m => "- `" + m.capture + "`: seats " + m.pageSeats + " vs " + m.seats + ", slots " + m.pageSlots + " vs " + m.slots).join("\n")
    : "- Every seat count and schedule slot drawn on the page matches the model in all " + uniq.length + " captures, at both revisions.", "");
  L.push("## Limits", "", ...r.limitations.map(l => "- " + l), "");
  return L.join("\n");
}
