"use strict";
// ART-MATERIAL-DEC9 evidence path. Candidate K is the immutable baseline; direction L is the darker,
// mixed-material alternative built from the same state and the same production handlers.
//
//   node tools/qa/art-director/material.js
//
// A picture cannot prove that a document is a working decision surface, so this runner checks the
// things a screenshot hides: every queued matter with its full body and reasons, every option wired to
// its own production handler, keyboard activation, rendering purity, the real bSet budget steps, the
// deadline order, the sticky context rail and whether the first decision's controls clear the fold.
// It also measures the material claim: parchment is used only by the decision memoranda, while the
// board, instruments, rail and mast are dark. A critic still decides whether the design is better.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
const { diffShare } = require("./pack-rules");
const { a11y, signature } = require("./probe");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-material-dec9");
const WIDTHS = [1440, 1920], SIZES = { 1440: 900, 1920: 1080 }, QUARTERS = 6;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
// Hash text with LF endings, as the committed blob is checked out on Linux, so the recorded source is
// the same on every platform (a CRLF worktree must not produce a different provenance hash).
const blob = f => { const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const stage = m => process.stderr.write("[material " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

const VIEW = {
  K: {
    dir: "K",
    matter: ".xp-K-matter", opt: ".xp-K-opt", copy: ".xp-K-copy", why: ".xp-K-why", title: ".xp-K-mhead h3",
    board: ".xp-K-sheet", band: ".xp-K-band", rail: null,
    stepUp: ".xp-K-step[onclick=\"bSet('edu',1)\"]", stepDown: ".xp-K-step[onclick=\"bSet('edu',-1)\"]",
    jump: null, paper: null, dark: null,
  },
  L: {
    dir: "L",
    matter: ".xp-L-memo", opt: ".xp-L-opt", copy: ".xp-L-copy", why: ".xp-L-why", title: ".xp-L-mhead h3",
    board: ".xp-L-board", band: ".xp-L-band", rail: ".xp-L-rail",
    stepUp: ".xp-L-step[onclick=\"bSet('edu',1)\"]", stepDown: ".xp-L-step[onclick=\"bSet('edu',-1)\"]",
    jump: ".xp-L-jump", paper: ".xp-L-memo", dark: ".xp-L-rail, .xp-L-ledger, .xp-L-review",
  },
};

const boot = ({ quarters }) => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
  G.off = 2; syncSeat(); setExec("pres", G.me);
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null; tab = "Executive"; render();
};
const queue = () => openI().filter(i => i.k === "exec").map(it => ({
  id: it.id, t: it.t, due: it.due, body: it.body || "", why: it.why || "",
  opts: it.opts.map(o => ({ id: o.id, l: o.l })),
}));

function inspect({ cfg, dir }) {
  const q = s => [...document.querySelectorAll(s)];
  const lum = c => {
    const [r, g, b] = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(x => {
      x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const bg = el => el ? getComputedStyle(el).backgroundColor : "";
  const matters = q(cfg.matter).map(a => ({
    id: Number(a.dataset.matter),
    first: a.classList.contains("is-first"),
    flag: (a.querySelector(".xp-K-flag, .xp-L-flag") || {}).textContent || "",
    full: {
      title: a.querySelector(cfg.title)?.textContent.trim() || "",
      body: a.querySelector(cfg.copy)?.textContent.trim() || "",
      why: a.querySelector(cfg.why)?.textContent.trim() || "",
    },
    acts: [...a.querySelectorAll(cfg.opt)].map(b => ({ label: b.textContent.trim(), on: b.getAttribute("onclick") })),
  }));
  const boardEl = document.querySelector(cfg.board), band = document.querySelector(cfg.band), rail = cfg.rail ? document.querySelector(cfg.rail) : null;
  const v = document.querySelector("main.view").getBoundingClientRect();
  const b = boardEl ? boardEl.getBoundingClientRect() : null;
  const desk = document.querySelector(".xp-L-desk, .xp-K-desk");
  const drect = desk ? desk.getBoundingClientRect() : null;
  const rrect = rail ? rail.getBoundingClientRect() : null;
  const papers = cfg.paper ? q(cfg.paper) : [];
  const paperBgs = papers.map(e => bg(e));
  const firstMemo = q(cfg.matter)[0];
  const firstChoice = firstMemo ? firstMemo.querySelector(cfg.opt) : null;
  const bar = document.querySelector("#bar");
  const barTop = bar ? bar.getBoundingClientRect().top : window.innerHeight;
  const copy = q(cfg.copy);
  // An empty desk has no memorandum; the standing sentence carries the body size instead.
  const bodyEl = copy[0] || document.querySelector(cfg.board + " .xp-L-quiet," + cfg.board + " .xp-K-quiet," + cfg.board + " .xp-L-note," + cfg.board + " .xp-K-note");
  const bodySize = bodyEl ? parseFloat(getComputedStyle(bodyEl).fontSize) : 0;
  const sizes = [...document.querySelectorAll(cfg.board + " p," + cfg.board + " h2," + cfg.board + " h3," + cfg.board + " dt," + cfg.board + " dd," + cfg.board + " td," + cfg.board + " th," + cfg.board + " b," + cfg.board + " small," + cfg.board + " span," + cfg.board + " li," + cfg.board + " a")]
    .filter(e => e.textContent.trim().length > 2).map(e => parseFloat(getComputedStyle(e).fontSize)).filter(Boolean);
  const raw = [...new Set(sizes.map(n => Math.round(n * 10) / 10))].sort((x, y) => x - y);
  const steps = raw.filter((n, i) => i === 0 || n / raw[i - 1] > 1.12);
  const clipped = [...document.querySelectorAll(cfg.copy + "," + cfg.why + "," + cfg.title)]
    .filter(e => e.scrollHeight > e.clientHeight + 2).length;
  const portraitEls = [...document.querySelectorAll(cfg.board + " img")].map(i => i.getAttribute("src")).filter(Boolean);
  const shellFace = document.querySelector(".dossier-identity img, .top .who img");
  const shellSrc = shellFace ? shellFace.src : "";
  const whole = [...document.images].filter(i => i.src === shellSrc && shellSrc).length;
  const allImgs = [...document.querySelectorAll("main.view img")];
  const darkEls = cfg.dark ? q(cfg.dark) : [];
  return {
    dir,
    matters,
    quiet: document.querySelector(".xp-K-quiet, .xp-L-quiet")?.textContent.trim() || "",
    board: b ? {
      inset: { left: +(b.left - v.left).toFixed(1), right: +(v.right - b.right).toFixed(1), top: +(b.top - v.top).toFixed(1) },
      width: Math.round(b.width), paper: bg(boardEl),
      paperVsBoard: rrect ? ratio(bg(papers[0] || boardEl), bg(boardEl)) : 0,
    } : null,
    band: band ? { height: band.offsetHeight, image: !!band.querySelector("img"), loaded: [...band.querySelectorAll("img")].every(i => i.naturalWidth > 0) } : null,
    type: { body: bodySize, max: raw[raw.length - 1] || 0, steps: steps.length, raw },
    clipped,
    portraits: { inView: portraitEls.length, distinct: new Set(portraitEls).size, duplicates: portraitEls.filter((p, i) => portraitEls.indexOf(p) !== i), presidentInDocument: whole },
    images: { total: allImgs.length, undecoded: allImgs.filter(i => !i.complete || i.naturalWidth === 0).length, unnamed: allImgs.filter(i => i.alt === null).length },
    material: {
      paperElements: papers.length,
      lightSurfaces: paperBgs.filter(c => lum(c) > 0.5).length,
      darkSurfaces: darkEls.length,
      darkOk: cfg.dark ? darkEls.every(e => lum(bg(e)) < 0.2) : null,
      boardLum: boardEl ? +lum(bg(boardEl)).toFixed(3) : null,
      railBg: rail ? bg(rail) : null,
    },
    composition: {
      boardWidth: b ? Math.round(b.width) : 0,
      deskWidth: drect ? Math.round(drect.width) : 0,
      railWidth: rrect ? Math.round(rrect.width) : 0,
      firstMemoTop: firstMemo ? Math.round(firstMemo.getBoundingClientRect().top) : 0,
      firstMemoHeight: firstMemo ? Math.round(firstMemo.getBoundingClientRect().height) : 0,
      firstChoiceBottom: firstChoice ? Math.round(firstChoice.getBoundingClientRect().bottom) : 0,
      barTop: Math.round(barTop),
      firstChoiceAboveFold: firstChoice ? firstChoice.getBoundingClientRect().bottom <= barTop - 4 : null,
      copyWidth: copy.length ? Math.round(copy[0].getBoundingClientRect().width) : 0,
      pageHeight: document.querySelector(".shell > .main")?.scrollHeight || 0,
    },
    rail: rail ? { position: getComputedStyle(rail).position, jumpLinks: cfg.jump ? q(cfg.jump).length : 0 } : null,
    order: matters.map(m => m.id),
  };
}

async function interactions(page, snap, cfg, dir) {
  const out = { purity: null, complete: null, dispatch: [], keyboard: null, budget: null, reach: null, scrollable: null, sticky: null, jump: null };
  const restore = async () => {
    const ok = await page.evaluate(s => { const r = loadText(s); tab = "Executive"; render(); return r; }, snap);
    if (!ok) throw new Error("state restore failed");
    await page.evaluate(d => window.EXPROTO.render(d), dir);
  };
  out.purity = await page.evaluate(d => {
    const before = saveText(), dec = openI().filter(i => i.k === "exec").length, people = G.pool.length;
    window.EXPROTO.render(d);
    return { sameState: before === saveText(), queueBefore: dec, queueAfter: openI().filter(i => i.k === "exec").length, peopleBefore: people, peopleAfter: G.pool.length };
  }, dir);
  const q = await page.evaluate(queue);
  await restore();
  const dom = await page.evaluate(inspect, { cfg, dir });
  const missing = q.filter(it => !dom.matters.some(m => m.id === it.id));
  const extra = dom.matters.filter(m => !q.some(it => it.id === m.id));
  const wrongCount = q.filter(it => {
    const m = dom.matters.find(x => x.id === it.id);
    return !m || m.acts.length !== it.opts.length;
  });
  const textLoss = q.filter(it => {
    const m = dom.matters.find(x => x.id === it.id);
    return !m || m.full.body !== it.body.trim() || (it.why && !m.full.why.includes(it.why.trim()));
  });
  out.complete = { queued: q.length, rendered: dom.matters.length, missing: missing.map(x => x.t), extra: extra.map(x => x.id), wrongOptionCount: wrongCount.map(x => x.t), textLoss: textLoss.map(x => x.t) };
  const expectedOrder = q.map((it, i) => ({ it, i })).sort((a, b) => (a.it.due - b.it.due) || (a.i - b.i)).map(x => x.it.id);
  out.priority = { expected: expectedOrder, rendered: dom.order, firstFlag: dom.matters[0] ? dom.matters[0].flag : "", flagged: dom.matters.filter(m => m.first).length, pass: JSON.stringify(expectedOrder) === JSON.stringify(dom.order) && (q.length < 2 || dom.matters[0].first) };
  // Production parity: same labels and the same (item, option) handlers as the shipped inbox item.
  out.production = await page.evaluate(() => openI().filter(i => i.k === "exec").map(it => {
    const box = document.createElement("div");
    box.innerHTML = itemH(it);
    const made = [...box.querySelectorAll("button")].filter(b => (b.getAttribute("onclick") || "").includes("inboxAct("));
    return {
      id: it.id,
      production: made.map(b => ({ label: b.textContent.trim(), on: b.getAttribute("onclick").trim() })),
      expected: it.opts.map(o => ({ label: o.l, on: "inboxAct(" + it.id + ",'" + o.id + "')" })),
    };
  }));
  out.productionParity = out.production.every(p => p.production.length === p.expected.length && p.expected.every((e, i) => p.production[i].label === e.label && p.production[i].on === e.on));
  await page.evaluate(() => { if (!window.__spyWrapped) { const orig = window.inboxAct; window.__acts = []; window.inboxAct = function (...a) { window.__acts.push(a); return orig.apply(this, a); }; window.__spyWrapped = true; } });
  for (const it of q) {
    for (let k = 0; k < it.opts.length; k++) {
      await restore();
      await page.evaluate(() => { window.__acts = []; });
      const sel = `${cfg.matter}[data-matter="${it.id}"] ${cfg.opt}:nth-of-type(${k + 1})`;
      const clicked = await page.evaluate(({ sel, label }) => {
        const b = document.querySelector(sel);
        if (!b) return { found: false };
        const text = b.textContent.trim();
        b.click();
        return { found: true, text, label };
      }, { sel, label: it.opts[k].l });
      const res = await page.evaluate(({ id }) => ({
        acts: (window.__acts || []).map(a => [a[0], a[1]]),
        stillQueued: openI().some(i => i.id === id && i.k === "exec"),
      }), { id: it.id });
      out.dispatch.push({
        matter: it.id, option: it.opts[k].id, label: it.opts[k].l,
        found: clicked.found, clickedText: clicked.found ? clicked.text : "",
        expected: [[it.id, it.opts[k].id]], acts: res.acts, resolved: !res.stillQueued,
        pass: clicked.found && res.acts.length === 1 && res.acts[0][0] === it.id && res.acts[0][1] === it.opts[k].id && !res.stillQueued,
      });
    }
  }
  // Keyboard: focus the first option and press Enter. Native buttons must dispatch without a pointer.
  if (q.length && q[0].opts.length) {
    await restore();
    await page.evaluate(() => { window.__acts = []; });
    const focused = await page.evaluate(sel => { const b = document.querySelector(sel); if (!b) return false; b.focus(); return document.activeElement === b; }, `${cfg.matter}[data-matter="${q[0].id}"] ${cfg.opt}`);
    await page.keyboard.press("Enter");
    await new Promise(r => setTimeout(r, 60));
    const res = await page.evaluate(({ id, oid }) => ({
      acts: (window.__acts || []).map(a => [a[0], a[1]]),
      stillQueued: openI().some(i => i.id === id && i.k === "exec"),
    }), { id: q[0].id, oid: q[0].opts[0].id });
    out.keyboard = { focused, expected: [q[0].id, q[0].opts[0].id], acts: res.acts, resolved: !res.stillQueued, pass: focused && res.acts.length === 1 && res.acts[0][0] === q[0].id && res.acts[0][1] === q[0].opts[0].id && !res.stillQueued };
  }
  // The appropriations ledger moves the real model through bSet.
  await restore();
  out.budget = await page.evaluate(({ up, down }) => {
    const before = G.ex.bud.req.edu;
    const plus = document.querySelector(up), minus = document.querySelector(down);
    if (!plus || !minus) return { found: false };
    plus.click();
    const raised = G.ex.bud.req.edu;
    minus.click();
    return { found: true, before, raised, restored: G.ex.bud.req.edu, pass: raised === before + 1 && G.ex.bud.req.edu === before };
  }, { up: cfg.stepUp, down: cfg.stepDown });
  // Every control scrolled clear of the fixed bar and the header, and actually hit-testable at its centre
  // (a clipped control can report a rect while an ancestor overflow hides it).
  await restore();
  out.reach = await page.evaluate(() => {
    const main = document.querySelector(".shell > .main");
    const bar = document.querySelector("#bar");
    const hdr = document.querySelector(".top");
    const barTop = bar ? bar.getBoundingClientRect().top : window.innerHeight;
    const hdrBottom = hdr ? hdr.getBoundingClientRect().bottom : 0;
    const bad = [];
    const controls = [...document.querySelectorAll("main.view button, main.view a[href], main.view [tabindex]")];
    for (const el of controls) {
      el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0)) { bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "not visible" }); continue; }
      if (r.bottom > barTop - 2) bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "under the bar", bottom: +r.bottom.toFixed(1), barTop: +barTop.toFixed(1) });
      if (r.top < hdrBottom - 1) bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "under the header", top: +r.top.toFixed(1), hdrBottom: +hdrBottom.toFixed(1) });
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!hit || !(hit === el || el.contains(hit))) bad.push({ text: (el.textContent || "").trim().slice(0, 30), why: "covered at its centre", by: hit ? (hit.tagName + "." + hit.className).slice(0, 40) : "none" });
    }
    main.scrollTop = main.scrollHeight;
    const sheet = document.querySelector(".xp-K-sheet, .xp-L-board").getBoundingClientRect();
    return {
      controls: controls.length, failures: bad.slice(0, 8),
      bottomClearance: +(barTop - sheet.bottom).toFixed(1),
      scrollHeight: main.scrollHeight, clientHeight: main.clientHeight,
      scrollable: main.scrollHeight > main.clientHeight + 4,
    };
  });
  out.scrollable = { scrollHeight: out.reach.scrollHeight, clientHeight: out.reach.clientHeight, scrollable: out.reach.scrollable };
  // The context rail must stay in view while the desk scrolls.
  if (cfg.rail) {
    await restore();
    out.sticky = await page.evaluate(async (railSel) => {
      const main = document.querySelector(".shell > .main");
      const rail = document.querySelector(railSel);
      const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      main.scrollTop = 0; await raf();
      const start = rail.getBoundingClientRect();
      const max = main.scrollHeight - main.clientHeight;
      main.scrollTop = Math.min(520, max); await raf();
      const after = rail.getBoundingClientRect();
      return {
        position: getComputedStyle(rail).position,
        scrollable: max > 200,
        mainScroll: main.scrollTop,
        startTop: Math.round(start.top), afterTop: Math.round(after.top),
        inView: after.top < window.innerHeight - 80 && after.bottom > 80,
        pass: max > 200 && getComputedStyle(rail).position === "sticky" && after.top < window.innerHeight - 80 && after.bottom > 80,
      };
    }, cfg.rail);
  }
  // Jump links must bring their document into the reading position, not just change the hash.
  if (cfg.jump) {
    await restore();
    out.jump = await page.evaluate(async ({ jumpSel, matterSel }) => {
      const link = document.querySelector(jumpSel);
      const target = document.querySelector(matterSel);
      if (!link || !target) return { found: false };
      link.click();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const r = target.getBoundingClientRect();
      return { found: true, top: Math.round(r.top), inReadingPosition: r.top >= 0 && r.top < window.innerHeight * 0.55, pass: r.top >= 0 && r.top < window.innerHeight * 0.55 };
    }, { jumpSel: cfg.jump, matterSel: cfg.matter });
  }
  return out;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: SIZES[WIDTHS[0]] }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.clock.setFixedTime(new Date("2027-01-01T12:00:00Z"));
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  stage("booting state A");
  await page.evaluate(boot, { quarters: QUARTERS });
  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive.css") });
  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive-l.css") });
  await page.addScriptTag({ path: path.join(__dirname, "prototypes", "executive.js") });
  const dirs = await page.evaluate(() => window.EXPROTO.dirs);
  if (!dirs.includes("K") || !dirs.includes("L")) throw new Error("directions K and L must both exist");
  const settle = async () => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled([...document.images].map(i => i.decode()));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
  };
  const snapA = await page.evaluate(() => saveText());
  const render = async (snap, dir) => {
    const ok = await page.evaluate(s => { const r = loadText(s); tab = "Executive"; render(); return r; }, snap);
    if (!ok) throw new Error("restore failed");
    if (!(await page.evaluate(d => window.EXPROTO.render(d), dir))) throw new Error("render failed");
    await settle();
  };
  const shot = async (name, width, full) => {
    stage("shot " + name + " @" + width + (full ? " full" : ""));
    let height = SIZES[width];
    if (full) height = Math.max(SIZES[width], await page.evaluate(() => document.querySelector(".shell > .main").scrollHeight + 190));
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { document.querySelector(".shell > .main").scrollTop = 0; });
    await settle();
    const file = path.join(OUT, name + "-" + width + (full ? "-full" : "") + ".png");
    await page.screenshot({ path: file, animations: "disabled", caret: "hide", fullPage: true });
    return file;
  };

  const states = { A: { renders: {}, full: {}, a11y: {}, craft: {} }, B: { renders: {}, full: {}, a11y: {}, craft: {} } };
  for (const dir of ["K", "L"]) {
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: SIZES[w] });
      await render(snapA, dir);
      states.A.renders[dir + "@" + w] = await shot("state-A-" + (dir === "K" ? "baseline" : "candidate") + "-" + dir, w, false);
      states.A.full[dir + "@" + w] = await shot("state-A-" + (dir === "K" ? "baseline" : "candidate") + "-" + dir, w, true);
      states.A.a11y[dir + "@" + w] = await page.evaluate(a11y);
      stage("captured A " + dir + " @" + w);
    }
    await page.setViewportSize({ width: WIDTHS[0], height: SIZES[WIDTHS[0]] });
    await render(snapA, dir);
    states.A.craft[dir] = await page.evaluate(inspect, { cfg: VIEW[dir], dir });
    states.A.signature = await page.evaluate(signature);
  }
  stage("running interaction checks A");
  const actsA = { K: await interactions(page, snapA, VIEW.K, "K"), L: await interactions(page, snapA, VIEW.L, "L") };
  stage("interaction checks A done");

  stage("building state B");
  const snapB = await page.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    G.off = 2; syncSeat(); setExec("pres", G.me);
    for (let i = 0; i < 6; i++) tick(1);
    for (let guard = 0; guard < 8; guard++) {
      const dec = openI().filter(i => i.k === "exec");
      if (!dec.length) break;
      inboxAct(dec[0].id, dec[0].opts[0].id);
    }
    G.en = null; tab = "Executive"; render();
    return saveText();
  });
  for (const dir of ["K", "L"]) {
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: SIZES[w] });
      await render(snapB, dir);
      states.B.renders[dir + "@" + w] = await shot("state-B-" + dir, w, false);
      if (w === 1440) states.B.full[dir + "@" + w] = await shot("state-B-" + dir, w, true);
      states.B.a11y[dir + "@" + w] = await page.evaluate(a11y);
      stage("captured B " + dir + " @" + w);
    }
    await page.setViewportSize({ width: WIDTHS[0], height: SIZES[WIDTHS[0]] });
    await render(snapB, dir);
    states.B.craft[dir] = await page.evaluate(inspect, { cfg: VIEW[dir], dir });
  }
  const actsB = { K: await interactions(page, snapB, VIEW.K, "K"), L: await interactions(page, snapB, VIEW.L, "L") };
  stage("interaction checks B done");
  await browser.close();

  // Pixel difference between the immutable baseline K and the alternative L on identical state and width.
  const dec = f => decode(fs.readFileSync(f));
  const diffs = {};
  for (const w of WIDTHS) {
    for (const s of ["A", "B"]) {
      const k = states[s].renders["K@" + w], l = states[s].renders["L@" + w];
      if (fs.existsSync(k) && fs.existsSync(l)) diffs["K-L" + s + "@" + w] = +(diffShare(dec(k), dec(l)) * 100).toFixed(2);
    }
  }

  const rejects = [];
  for (const w of WIDTHS) {
    for (const s of ["A", "B"]) {
      const al = states[s].a11y["L@" + w] || {};
      if (al.error) rejects.push(s + "@" + w + ": " + al.error);
      else if (al.unnamed) rejects.push(s + "@" + w + ": " + al.unnamed + " unnamed control(s)");
      else if (al.noAlt) rejects.push(s + "@" + w + ": " + al.noAlt + " image(s) without alt");
      else if (al.lowContrastTotal) rejects.push(s + "@" + w + ": " + al.lowContrastTotal + " text node(s) below AA");
      else if (al.overflowX > 2) rejects.push(s + "@" + w + ": sideways overflow " + al.overflowX + "px");
      else if (al.missingHandlers && al.missingHandlers.length) rejects.push(s + "@" + w + ": missing handler " + al.missingHandlers.join(","));
    }
  }
  for (const s of ["A", "B"]) {
    const c = states[s].craft.L;
    if (c.material.paperElements !== c.matters.length) rejects.push(s + ": paper elements do not match the decision documents");
    if (c.material.lightSurfaces !== c.matters.length) rejects.push(s + ": " + c.material.lightSurfaces + " light surface(s) for " + c.matters.length + " document(s)");
    if (!c.material.darkOk) rejects.push(s + ": an instrument or the rail is not a dark surface");
    if (c.material.boardLum > 0.1) rejects.push(s + ": the board is not dark");
    if (c.clipped) rejects.push(s + ": " + c.clipped + " memorandum paragraph(s) clipped");
    if (c.type.body < 14) rejects.push(s + ": body copy is " + c.type.body + "px");
    if (c.type.steps > 9) rejects.push(s + ": type scale has " + c.type.steps + " steps");
    if (!c.band || !c.band.image || !c.band.loaded || c.band.height < 90) rejects.push(s + ": the painted plate is missing, undecoded or too short");
    if (c.portraits.presidentInDocument !== 1) rejects.push(s + ": the president's portrait appears " + c.portraits.presidentInDocument + " times in the document");
    if (c.images.undecoded) rejects.push(s + ": " + c.images.undecoded + " image(s) failed to decode");
    if (c.composition.railWidth < 280 || c.composition.railWidth > 380) rejects.push(s + ": rail width " + c.composition.railWidth);
    if (c.composition.firstChoiceAboveFold === false && s === "A") rejects.push(s + ": the first decision's options do not clear the 900px fold");
    if (c.rail && c.rail.position !== "sticky") rejects.push(s + ": the context rail is not sticky at desktop width");
  }
  const a = actsA.L;
  if (!a.purity.sameState) rejects.push("rendering changed the saved state");
  if (a.purity.queueBefore !== a.purity.queueAfter) rejects.push("rendering changed the queue");
  if (a.purity.peopleBefore !== a.purity.peopleAfter) rejects.push("rendering created or removed a person");
  if (a.complete.missing.length || a.complete.extra.length) rejects.push("queue/document mismatch: " + JSON.stringify(a.complete));
  if (a.complete.wrongOptionCount.length) rejects.push("a matter lost options: " + a.complete.wrongOptionCount.join(", "));
  if (a.complete.textLoss.length) rejects.push("a matter lost body or reasons: " + a.complete.textLoss.join(", "));
  if (!a.productionParity) rejects.push("options diverge from production");
  if (a.dispatch.some(d => !d.pass)) rejects.push("an option did not dispatch its own handler: " + JSON.stringify(a.dispatch.filter(d => !d.pass)));
  if (!a.keyboard || !a.keyboard.pass) rejects.push("Enter on a focused option did not dispatch it");
  if (a.budget && a.budget.found && !a.budget.pass) rejects.push("the appropriations ledger did not move the model");
  if (!a.priority.pass) rejects.push("matters are not in deadline order with the first flagged");
  if (a.reach.failures.length) rejects.push("unreachable controls: " + JSON.stringify(a.reach.failures));
  if (a.reach.bottomClearance < 8) rejects.push("the board ends under the fixed bar (clearance " + a.reach.bottomClearance + "px)");
  if (!a.scrollable.scrollable) rejects.push("the page does not scroll, so below-fold content is unreachable");
  if (!a.sticky || !a.sticky.pass) rejects.push("the context rail did not stay in view while the desk scrolled");
  if (!a.jump || !a.jump.pass) rejects.push("a queue jump link did not bring its document into the reading position");
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));

  const head = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
  const source = {
    head,
    branch: execSync("git rev-parse --abbrev-ref HEAD", { cwd: ROOT }).toString().trim(),
    directionSource: { file: "tools/qa/art-director/prototypes/executive.js", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/prototypes/executive.js")), sha256: sha(fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive.js"))) },
    lStyles: { file: "tools/qa/art-director/prototypes/executive-l.css", gitBlob: blob(path.join(ROOT, "tools/qa/art-director/prototypes/executive-l.css")), sha256: sha(fs.readFileSync(path.join(ROOT, "tools/qa/art-director/prototypes/executive-l.css"))) },
    entry: { file: "index.html", gitBlob: blob(path.join(ROOT, "index.html")), sha256: sha(fs.readFileSync(path.join(ROOT, "index.html"))) },
  };
  const ev = {
    schema: "republic.art.material/1", at: new Date().toISOString(), screen: "Executive", baseline: "K", candidate: "L",
    comparison: { from: "K baf7cadd", assignment: "ART-MATERIAL-DEC9" },
    source,
    states: {
      A: {
        quarters: QUARTERS, note: "six quarters; every queued matter still waiting",
        renders: Object.fromEntries(Object.entries(states.A.renders).map(([k, f]) => [k, { file: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size }])),
        full: Object.fromEntries(Object.entries(states.A.full).map(([k, f]) => [k, { file: rel(f), sha256: sha(fs.readFileSync(f)) }])),
        accessibility: states.A.a11y, craft: states.A.craft, structure: { nodes: states.A.signature.nodes, blocks: states.A.signature.blocks, columns: states.A.signature.columns, height: states.A.signature.height, heads: states.A.signature.heads },
      },
      B: {
        quarters: QUARTERS, note: "same administration after every matter on the desk was decided through inboxAct",
        renders: Object.fromEntries(Object.entries(states.B.renders).map(([k, f]) => [k, { file: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size }])),
        full: Object.fromEntries(Object.entries(states.B.full).map(([k, f]) => [k, { file: rel(f), sha256: sha(fs.readFileSync(f)) }])),
        accessibility: states.B.a11y, craft: states.B.craft,
      },
    },
    interactions: { A: actsA, B: { purity: actsB.L.purity, complete: actsB.L.complete, reach: actsB.L.reach, sticky: actsB.L.sticky, budget: actsB.L.budget } },
    differencesPercent: diffs,
    rejects,
  };
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(ev, null, 1) + "\n");
  console.log(JSON.stringify({
    renders: { A: ev.states.A.renders, B: ev.states.B.renders },
    L: { complete: a.complete, productionParity: a.productionParity, purity: a.purity, keyboard: a.keyboard, priority: a.priority, budget: a.budget, sticky: a.sticky, jump: a.jump, reach: a.reach },
    material: { A: states.A.craft.L.material, B: states.B.craft.L.material },
    composition: { A: states.A.craft.L.composition, B: states.B.craft.L.composition },
    type: states.A.craft.L.type, band: states.A.craft.L.band, portraits: states.A.craft.L.portraits,
    dispatchPass: a.dispatch.filter(d => d.pass).length + "/" + a.dispatch.length,
    baselineDispatchPass: actsA.K.dispatch.filter(d => d.pass).length + "/" + actsA.K.dispatch.length,
    emptyStateB: { queued: actsB.L.complete.queued, reachFailures: actsB.L.reach.failures.length, budget: actsB.L.budget },
    differencesPercent: diffs, rejects,
  }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
