"use strict";
// Independent acceptance for the Executive L2 prototype (Lane 1, immutable at d39c3960).
//
// The producer's parity runner clicks DOM elements with `el.click()` and runs every interaction on one
// presidential seed. This runner is separate: it drives real pointer and keyboard events, builds the three roles
// from several seeds, checks role authorization, a save round trip after a quarter, and measures the rendered page
// itself. It reads the candidate from `--game=<worktree>` and never writes to it.
//
//   NODE_PATH=<playwright> node tools/qa/art-critic/l2-acceptance.js --game=<L2 worktree> [--seeds=21,7,55] [--publish]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic", "l2");
const EVID = path.join(__dirname, "evidence", "l2");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const GAME = arg("game") ? path.resolve(arg("game")) : null;
const SEEDS = (arg("seeds") || "21,7,55").split(",").map(Number).filter(Number.isFinite);
// One evidence set per candidate revision; never overwrite an earlier acceptance with a newer candidate.
const LABEL = arg("label") || "";
const PREFIX = LABEL ? "l2-" + LABEL : "l2";
const PUBLISH = process.argv.includes("--publish");
const DIR = { pres: "L2", gov: "L2", obs: "LO" };
const SIG = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex").slice(0, 32);

// The fixture is the producer's documented one (same office, budget and vacancy paths), parameterised by seed.
const BOOT = ({ seed, role, quarters }) => {
  newGame({ st: "OH", pt: "D", sd: seed, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(seed, 2),
    bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
  if (role === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); }
  else if (role === "gov") {
    const w = { nm: G.me.nm, p: G.me.p, ideo: G.me.ideo, int: G.me.int, id: 0, P: 1 };
    setExec("gov", w, "defeated"); G.off = 1; G.me.P = 1;
  } else { G.off = 0; syncSeat(); }
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null;
  const l = role === "pres" ? "F" : "S";
  if (role !== "obs") {
    const ch = l === "F" ? "USH" : (members("SH").length ? "SH" : "SS");
    const m = who(members(ch).find(x => !x.P).id);
    [["Rural Broadband Act", { t: "sp", k: "inf", d: 60, o: 1 }], ["Classroom Fund Act", { t: "sp", k: "edu", d: 40, o: 1 }]]
      .forEach(([t, p]) => {
        const b = mkB(t, [p], { id: m.id, p: m.p }, h0(), G.bid++);
        fileBill(b, ch, false); b.st = "exec"; b.fin = b.p; b.ver[ch] = b.p; b.wait = 1;
      });
    mkOrder(l, { nm: "Fast-track permits for construction and housing", doc: "ultra", key: "reg", P: () => [{ t: "reg", d: -1, len: 12, o: 1 }],
      proc: 1, dir: .5, g: [["rea", 5], ["ten", -3]], ag: "com" });
    vacate(l, agOf(l, "com"), "resigned", "acceptance fixture");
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
  if (G.ex.bud && G.ex.bud.req) bTally();
  tab = "Executive"; render();
};

// Measurements are taken from the rendered page, not from the candidate's own evidence file.
const MEASURE = () => {
  const view = document.querySelector("main.view");
  const bar = document.querySelector("#bar"), hdr = document.querySelector(".top");
  const barTop = bar ? bar.getBoundingClientRect().top : innerHeight;
  const hdrBottom = hdr ? hdr.getBoundingClientRect().bottom : 0;
  const parse = c => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => [r, g, b].map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); })
    .reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
  // A solid colour is only usable as a background. A gradient or an image between the text and that colour changes
  // the pixels, so the sample is skipped rather than measured against a plate the reader never sees.
  const bgOf = el => { let e = el; while (e) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== "none") return null; const m = parse(cs.backgroundColor); if (m.length >= 3 && (m.length < 4 || m[3] > 0.5)) return m; e = e.parentElement; } return [11, 18, 32]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // A document surface may be a gradient; read its first stop. Contrast samples stay conservative and skip it.
  const surfaceOf = el => { let e = el; while (e) { const cs = getComputedStyle(e); const m = parse(cs.backgroundColor);
    if (m.length >= 3 && (m.length < 4 || m[3] > 0.5)) return m; const g = (cs.backgroundImage || "").match(/rgb[a]?\(([^)]+)\)/);
    if (g) { const v = g[1].split(",").map(Number); if (v.length >= 3) return v; } e = e.parentElement; } return null; };
  const low = [], seen = new Set();
  let skipped = 0;
  const walker = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
  let n = 0;
  while (walker.nextNode() && n < 4000) {
    const t = walker.currentNode, txt = (t.textContent || "").trim();
    const el = t.parentElement;
    if (!txt || !el || seen.has(el) || el.offsetParent === null) continue;
    seen.add(el);
    const cs = getComputedStyle(el), size = parseFloat(cs.fontSize) || 16;
    if (cs.visibility === "hidden" || cs.opacity === "0") continue;
    const fg = parse(cs.color); if (fg.length < 3) continue;
    const bg = bgOf(el);
    if (!bg) { skipped++; continue; }
    const cr = ratio(fg, bg);
    const need = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700) ? 3 : 4.5;
    n++;
    if (cr < need) low.push({ text: txt.slice(0, 40), ratio: +cr.toFixed(2), size });
  }
  const controls = [...view.querySelectorAll("button, a[href], select")];
  const unreachable = [];
  for (const el of controls) {
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) { unreachable.push({ text: (el.textContent || "").trim().slice(0, 30), why: "not visible" }); continue; }
    if (r.bottom > barTop - 2) unreachable.push({ text: (el.textContent || "").trim().slice(0, 30), why: "under the bar" });
    if (r.top < hdrBottom - 1) unreachable.push({ text: (el.textContent || "").trim().slice(0, 30), why: "under the header" });
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !(hit === el || el.contains(hit))) unreachable.push({ text: (el.textContent || "").trim().slice(0, 30), why: "covered at centre" });
  }
  const main = document.querySelector(".shell > .main");
  if (main) main.scrollTop = 0;
  const first = view.querySelector(".xp-L2-memo.is-first, .xp-L2-sheet, .xp-LO-sheet");
  const papers = [...view.querySelectorAll(".xp-L2-memo, .xp-L2-sheet")];
  const lightPapers = papers.filter(p => { const c = surfaceOf(p); return c ? lum(c) > 0.5 : false; }).length;
  const paperLum = papers.length ? +(lum(surfaceOf(papers[0]) || [0, 0, 0])).toFixed(3) : null;
  const stack = view.querySelector(".xp-L2-stack");
  return {
    viewport: { w: innerWidth, h: innerHeight },
    overflowX: Math.max(0, view.scrollWidth - view.clientWidth),
    scrollHeight: main ? main.scrollHeight : view.scrollHeight,
    clientHeight: main ? main.clientHeight : innerHeight,
    controls: controls.length,
    unreachable: unreachable.slice(0, 8),
    textSampled: n,
    lowContrast: low.slice(0, 8),
    lowContrastCount: low.length,
    contrastSkipped: skipped,
    firstTop: first ? Math.round(first.getBoundingClientRect().top) : null,
    barTop: Math.round(barTop),
    papers: papers.length,
    lightPapers,
    paperLum,
    columnCount: stack ? getComputedStyle(stack).gridTemplateColumns.split(" ").length : 0,
    heading: (view.querySelector(".xp-L2-titles h2, .xp-LO-titles h2, h2") || {}).textContent || "",
    kicker: (view.querySelector(".xp-L2-kicker, .xp-LO-kicker") || {}).textContent || "",
    band: (view.querySelector(".xp-L2-plate-t small") || {}).textContent || null,
    forbiddenActions: [...view.querySelectorAll("[onclick]")].map(e => e.getAttribute("onclick") || "")
      .filter(h => /^(inboxAct|bSet|bSubmit|bAccept|setAct|xNom|xFire|xOrder|xRevoke)\(/.test(h)),
    executiveDesks: view.querySelectorAll("#xp-L2-budget, #xp-L2-orders, #xp-L2-program, #xp-L2-cabinet").length,
    signature: (view.innerText || "").replace(/\s+/g, " ").slice(0, 900),
  };
};

async function restore(page, snap, dir) {
  const ok = await page.evaluate(({ snap, dir }) => {
    if (!loadText(snap)) return false;
    tab = "Executive"; render();
    return !!window.EXPROTO.render(dir);
  }, { snap, dir });
  if (!ok) throw new Error("restore or render failed for " + dir);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
}

// A real pointer click at the control's centre, after scrolling it into view.
async function pointer(page, selector) {
  const loc = page.locator(selector).first();
  if (!(await loc.count())) return { ok: false, why: "missing " + selector };
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  if (!box) return { ok: false, why: "no box " + selector };
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.up();
  return { ok: true, x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}

async function keyboard(page, pattern) {
  // Reach the control with Tab only, then activate it with Enter: no scripted focus, no scripted click.
  await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press("Tab");
    const hit = await page.evaluate(sel => {
      const a = document.activeElement;
      return a && new RegExp(sel).test(a.getAttribute("onclick") || "") ? { text: (a.textContent || "").trim().slice(0, 40) } : null;
    }, pattern);
    if (hit) { await page.keyboard.press("Enter"); return { ok: true, tabs: i + 1, text: hit.text }; }
  }
  return { ok: false, why: "control not reachable with Tab" };
}

(async () => {
  if (!GAME || !fs.existsSync(path.join(GAME, "index.html"))) {
    console.error("usage: --game=<L2 worktree>"); process.exit(2);
  }
  fs.mkdirSync(OUT, { recursive: true });
  const files = {
    directions: path.join(GAME, "tools/qa/art-director/prototypes/executive.js"),
    css: path.join(GAME, "tools/qa/art-director/prototypes/executive.css"),
    lcss: path.join(GAME, "tools/qa/art-director/prototypes/executive-l.css"),
    l2css: path.join(GAME, "tools/qa/art-director/prototypes/executive-l2.css"),
  };
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined,
    args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(GAME, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  for (const f of [files.css, files.lcss, files.l2css]) await page.addStyleTag({ path: f });
  await page.addScriptTag({ path: files.directions });
  const dirs = await page.evaluate(() => window.EXPROTO.dirs);
  if (!dirs.includes("L2") || !dirs.includes("LO")) throw new Error("L2 or LO missing from the candidate");

  const states = {}, measures = {}, shots = {};
  for (const role of ["pres", "gov", "obs"]) {
    for (const seed of role === "pres" ? SEEDS : [SEEDS[0]]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(BOOT, { seed, role, quarters: 6 });
      await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
      const snap = await page.evaluate(() => saveText());
      const key = role + "-" + seed;
      states[key] = { role, seed, snap };
      for (const w of [1440, 1920]) {
        await page.setViewportSize({ width: w, height: w === 1440 ? 900 : 1080 });
        await restore(page, snap, DIR[role]);
        measures[key + "@" + w] = await page.evaluate(MEASURE);
        const file = path.join(OUT, PREFIX + "-" + key + "-" + w + ".png");
        await page.screenshot({ path: file, animations: "disabled", caret: "hide" });
        shots[key + "@" + w] = file;
      }
    }
  }

  // ---------------------------------------------------------------- purity and save round trip
  const purity = {}, roundTrip = {};
  for (const [key, st] of Object.entries(states)) {
    purity[key] = await page.evaluate(({ snap, dir }) => {
      loadText(snap); tab = "Executive"; render();
      const before = saveText(), people = Object.keys(G.pool).length;
      EXPROTO.render(dir);
      return { same: before === saveText(), people: people === Object.keys(G.pool).length };
    }, { snap: st.snap, dir: DIR[st.role] });
    roundTrip[key] = await page.evaluate(snap => {
      loadText(snap); tab = "Executive"; render();
      tick(1);
      const after = saveText();
      const ok = loadText(after);
      return { loaded: ok, identical: ok && after === saveText(), quarter: G.n.q };
    }, st.snap);
  }

  // ---------------------------------------------------------------- interactions with a real pointer
  const pres = states["pres-" + SEEDS[0]];
  const gov = states["gov-" + SEEDS[0]];
  const interactions = {};
  const run = async (st, id, selector, before, after, pass) => {
    await restore(page, st.snap, DIR[st.role]);
    // A source string is an expression; call it so the probe returns its result, not the function.
    const b = await page.evaluate("(" + before + ")()");
    const click = await pointer(page, selector);
    const a = click.ok ? await page.evaluate("(" + after + ")()") : null;
    interactions[id] = { ...click, before: b, after: a, pass: !!click.ok && a != null && pass(b, a) };
  };
  await run(pres, "decision", ".xp-L2-memo .xp-L2-opt",
    "()=>({q:openI().filter(i=>i.k==='exec').map(i=>i.id)})",
    "()=>({q:openI().filter(i=>i.k==='exec').map(i=>i.id)})",
    (b, a) => a.q.length === b.q.length - 1 && !a.q.includes(b.q[0]));
  await run(pres, "sign", ".xp-L2-sheet button",
    "()=>({ids:G.bills.filter(x=>x.st==='exec'&&x.lvl==='F').map(x=>x.id)})",
    "()=>({act:Object.assign({},G.act||{})})",
    (b, a) => b.ids.length > 0 && b.ids.some(id => a.act["x" + id] === 1));
  await run(pres, "veto", ".xp-L2-sheet button.s",
    "()=>({ids:G.bills.filter(x=>x.st==='exec'&&x.lvl==='F').map(x=>x.id)})",
    "()=>({act:Object.assign({},G.act||{})})",
    (b, a) => b.ids.length > 0 && b.ids.some(id => a.act["x" + id] === 0));
  await run(pres, "nominate", "#xp-L2-appointments button",
    "()=>G.ex.nom.filter(n=>n.l==='F'&&n.st==='pick').length",
    "()=>G.ex.nom.filter(n=>n.l==='F'&&n.st==='pick').length", (b, a) => b > 0 && a === b - 1);
  await run(pres, "nominateAll", "#xp-L2-appointments button[onclick^=\"xNomAll\"]",
    "()=>G.ex.nom.filter(n=>n.l==='F'&&n.st==='pick').length",
    "()=>G.ex.nom.filter(n=>n.l==='F'&&n.st==='pick').length", (b, a) => b > 0 && a === 0);
  await run(pres, "dismiss", ".xp-L2-seat button.xp-L2-small",
    "()=>ags('F').filter(a=>headOf(a)).map(a=>a.id)",
    "()=>ags('F').filter(a=>!headOf(a)).map(a=>a.id)", (b, a) => b.some(id => a.includes(id)));
  await run(pres, "order", "#xp-L2-orders .xp-L2-ord button.xp-L2-small",
    "()=>({n:G.ex.ord.filter(o=>o.l==='F').length,cap:G.cap})",
    "()=>({n:G.ex.ord.filter(o=>o.l==='F').length,cap:G.cap})", (b, a) => a.n === b.n + 1 && a.cap === b.cap - 1);
  await run(pres, "revoke", "#xp-L2-orders .prod-dark button",
    "()=>G.ex.ord.filter(o=>o.l==='F'&&o.st==='active').length",
    "()=>G.ex.ord.filter(o=>o.l==='F'&&o.st==='active').length", (b, a) => b > 0 && a === b - 1);
  await run(pres, "budgetStep", "#xp-L2-budget .stp button.s:last-of-type",
    "()=>Object.assign({},G.ex.bud.req)", "()=>Object.assign({},G.ex.bud.req)",
    (b, a) => Object.keys(b).some(k => a[k] !== b[k]));
  await run(pres, "budgetSubmit", "#xp-L2-budget .c button:not(.s)",
    "()=>G.ex.bud.st", "()=>G.ex.bud.st", (b, a) => b !== "talks" ? (a === "talks" || a === "done") : a === "talks");
  await run(pres, "budgetAccept", "#xp-L2-budget .c .n button.s",
    "()=>({st:G.ex.bud.st,n:(G.ex.bud.dem||[]).length})",
    "()=>({st:G.ex.bud.st,n:(G.ex.bud.dem||[]).length})", (b, a) => a.n === b.n - 1 || a.st === "done");
  await run(pres, "profile", ".xp-L2-face", "()=>typeof PRO==='undefined'?null:PRO", "()=>typeof PRO==='undefined'?null:PRO", (b, a) => !!a);
  await run(pres, "jump", ".xp-L2-desklinks a[href='#xp-L2-budget']",
    "()=>Math.round(document.querySelector('#xp-L2-budget').getBoundingClientRect().top)",
    "()=>Math.round(document.querySelector('#xp-L2-budget').getBoundingClientRect().top)",
    (b, a) => a >= -4 && a < 900 * 0.55);
  await run(pres, "courts", ".xp-L2-links button", "()=>tab", "()=>tab", (b, a) => a === "Courts");
  await run(pres, "legislature", ".xp-L2-links button:last-of-type", "()=>tab", "()=>tab", (b, a) => a === "Legislature");

  // ---------------------------------------------------------------- real keyboard
  await restore(page, pres.snap, DIR.pres);
  const q0 = await page.evaluate(() => openI().filter(i => i.k === "exec").length);
  const kb = await keyboard(page, "inboxAct\\(");
  const q1 = await page.evaluate(() => openI().filter(i => i.k === "exec").length);
  const keyboardResult = { ...kb, queueBefore: q0, queueAfter: q1, pass: kb.ok && q1 === q0 - 1 };

  // ---------------------------------------------------------------- role authorization across seeds
  const roles = {};
  for (const seed of SEEDS) {
    for (const role of ["pres", "gov", "obs"]) {
      const key = role + "-" + seed;
      if (!states[key]) {
        await page.evaluate(BOOT, { seed, role, quarters: 6 });
        states[key] = { role, seed, snap: await page.evaluate(() => saveText()) };
      }
      const st = states[key];
      await page.setViewportSize({ width: 1440, height: 900 });
      await restore(page, st.snap, DIR[role]);
      const m = await page.evaluate(MEASURE);
      const auth = { forbidden: m.forbiddenActions.length, desks: m.executiveDesks, papers: m.papers };
      if (role !== "obs") {
        await restore(page, st.snap, DIR[role]);
        const order = await page.evaluate(({ level, sel }) => {
          const count = l => G.ex.ord.filter(o => o.l === l).length;
          const before = count(level), otherBefore = count(level === "F" ? "S" : "F");
          document.querySelector(sel).click();
          return { before, after: count(level), otherBefore, otherAfter: count(level === "F" ? "S" : "F"), pass: true };
        }, { level: role === "pres" ? "F" : "S", sel: "#xp-L2-orders .xp-L2-ord button.xp-L2-small" });
        auth.order = order;
        // The action must land on the office the player holds and leave the other level alone.
        auth.levelCorrect = order.after === order.before + 1 && order.otherAfter === order.otherBefore;
      } else {
        auth.levelCorrect = m.forbiddenActions.length === 0 && m.papers === 0;
      }
      roles[key] = auth;
    }
  }

  await browser.close();
  const rejects = [];
  for (const [id, r] of Object.entries(interactions)) if (!r.pass) rejects.push("interaction " + id + " did not act");
  if (!keyboardResult.pass) rejects.push("keyboard could not resolve a decision: " + JSON.stringify(keyboardResult));
  for (const [key, p] of Object.entries(purity)) {
    if (!p.same) rejects.push(key + ": rendering changed the saved state");
    if (!p.people) rejects.push(key + ": rendering created or removed a person");
  }
  for (const [key, r] of Object.entries(roundTrip)) {
    if (!r.loaded || !r.identical) rejects.push(key + ": save round trip after a quarter did not match");
  }
  for (const [key, m] of Object.entries(measures)) {
    if (m.overflowX > 2) rejects.push(key + ": sideways overflow " + m.overflowX);
    if (m.unreachable.length) rejects.push(key + ": unreachable controls " + JSON.stringify(m.unreachable.slice(0, 3)));
    if (m.lowContrastCount) rejects.push(key + ": " + m.lowContrastCount + " text sample(s) below AA " + JSON.stringify(m.lowContrast.slice(0, 2)));
    if (!(m.scrollHeight > m.clientHeight + 4) && m.viewport.w === 1440) rejects.push(key + ": page does not scroll");
    if (m.papers !== m.lightPapers) rejects.push(key + ": " + m.lightPapers + " light sheet(s) for " + m.papers + " document(s)");
    // A document must read as light paper, measured on its painted surface (gradients included).
    if (m.papers > 0 && !(m.paperLum > 0.45)) rejects.push(key + ": document surface luminance " + m.paperLum + " is not paper");
  }
  for (const [key, a] of Object.entries(roles)) {
    const role = key.split("-")[0];
    if (a.levelCorrect === false) rejects.push(key + ": role authorization failed " + JSON.stringify(a));
    if (role === "obs" && (a.forbidden || a.desks || a.papers)) rejects.push(key + ": observer can act " + JSON.stringify(a));
  }
  // The three compositions must not be the same screen: title, plate and the governor's spread at 1920.
  const p1440 = measures["pres-" + SEEDS[0] + "@1440"], g1440 = measures["gov-" + SEEDS[0] + "@1440"];
  const p1920 = measures["pres-" + SEEDS[0] + "@1920"], g1920 = measures["gov-" + SEEDS[0] + "@1920"];
  const o1440 = measures["obs-" + SEEDS[0] + "@1440"];
  const distinct = {
    titlesDiffer: !!p1440 && !!g1440 && p1440.heading !== g1440.heading,
    platesDiffer: !!p1440 && !!g1440 && !!p1440.band && !!g1440.band && p1440.band !== g1440.band,
    governorSpread: !!g1920 && g1920.columnCount === 2,
    presidentColumn: !!p1920 && p1920.columnCount === 1,
    observerNoParchment: !!o1440 && o1440.papers === 0,
    observerStatesRole: !!o1440 && /not in the executive branch/i.test(o1440.kicker + " " + o1440.signature),
  };
  for (const [k, v] of Object.entries(distinct)) if (!v) rejects.push("roles are not distinct: " + k);
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));

  const evidence = {
    schema: "republic.art.critic.l2-acceptance/1", at: new Date().toISOString(),
    game: GAME, source: { directions: SIG(files.directions), css: SIG(files.css), lcss: SIG(files.lcss), l2css: SIG(files.l2css) },
    seeds: SEEDS, roles: Object.keys(roles), measures, shots: Object.fromEntries(Object.entries(shots).map(([k, f]) => [k, path.basename(f)])),
    interactions, keyboard: keyboardResult, purity, roundTrip, roleAuthorization: roles, distinct, errors, rejects,
  };
  fs.writeFileSync(path.join(OUT, PREFIX + "-acceptance.json"), JSON.stringify(evidence, null, 1) + "\n");
  const lines = ["# Independent L2 acceptance", "",
    "Candidate: `" + GAME + "` (read-only). Seeds: " + SEEDS.join(", ") + ". Real pointer and keyboard events.",
    "", "| interaction | pass |", "| --- | --- |"];
  for (const [id, r] of Object.entries(interactions)) lines.push("| " + id + " | " + (r.pass ? "pass" : "**fail**") + " |");
  lines.push("", "Keyboard decision: " + (keyboardResult.pass ? "pass after " + keyboardResult.tabs + " Tab(s)" : "**fail**"),
    "", "| role | seed | order level | forbidden handlers | desks | papers |", "| --- | --- | --- | --- | --- | --- |");
  for (const [k, a] of Object.entries(roles)) lines.push("| " + k.split("-")[0] + " | " + k.split("-")[1] + " | " +
    (a.order ? (a.levelCorrect ? "correct" : "**wrong**") : "n/a") + " | " + a.forbidden + " | " + a.desks + " | " + a.papers + " |");
  lines.push("", "## Measurements", "", "| view | overflow | controls | unreachable | low contrast (AA) | first record top |", "| --- | --- | --- | --- | --- | --- |");
  for (const [k, m] of Object.entries(measures)) lines.push("| " + k + " | " + m.overflowX + " | " + m.controls + " | " + m.unreachable.length + " | " + m.lowContrastCount + " | " + m.firstTop + " |");
  lines.push("", "## Rejects", "", rejects.length ? rejects.map(r => "- " + r).join("\n") : "None.", "");
  fs.writeFileSync(path.join(OUT, PREFIX + "-acceptance.md"), lines.join("\n") + "\n");
  if (PUBLISH) {
    fs.mkdirSync(EVID, { recursive: true });
    for (const f of fs.readdirSync(OUT)) if (/^l2-.*\.(json|md|png)$/.test(f)) fs.copyFileSync(path.join(OUT, f), path.join(EVID, f));
  }
  console.log(JSON.stringify({ interactions: Object.fromEntries(Object.entries(interactions).map(([k, v]) => [k, v.pass])),
    keyboard: keyboardResult.pass, roundTrip: Object.fromEntries(Object.entries(roundTrip).map(([k, v]) => [k, v.identical])),
    roles: Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, v.levelCorrect])), rejects, errors }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
