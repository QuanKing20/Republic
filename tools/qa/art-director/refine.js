"use strict";
// Evidence path for one bounded Executive refinement: render direction K at both desktop widths and in two
// states, and prove the things the rejected candidate failed.
//
//   node tools/qa/art-director/refine.js
//
// Unlike evolve.js this script is not a beauty score. It checks behaviour that a picture cannot show — every
// queued matter is in the document, every option is wired to its own handler, rendering mutates nothing, every
// control can be scrolled clear of the fixed bar — and it measures the craft claims (framed paper, one portrait
// per person, 14px body copy). A critic still decides whether the design is better.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");
const { decode } = require("../visual/png.js");
const { diffShare } = require("./pack-rules");
const { a11y, signature } = require("./probe");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-refine-dec9");
const WIDTHS = [1440, 1920], HEIGHT = 900, QUARTERS = 6;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");
const stage = m => process.stderr.write("[refine " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

const setup = (quarters) => ({ quarters });
function boot({ quarters }) {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
  G.off = 2; syncSeat(); setExec("pres", G.me);
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null; tab = "Executive"; render();
}
const queue = () => {
  const dec = openI().filter(i => i.k === "exec");
  return dec.map(it => ({ id: it.id, t: it.t, body: it.body || "", why: it.why || "", opts: it.opts.map(o => ({ id: o.id, l: o.l })) }));
};

function contract(dir) {
  const matters = [...document.querySelectorAll(".xp-K-matter")];
  const buttons = matters.map(a => ({
    id: Number(a.dataset.matter),
    full: {
      title: a.querySelector("h3")?.textContent.trim() || "",
      body: a.querySelector(".xp-K-copy")?.textContent.trim() || "",
      why: a.querySelector(".xp-K-why")?.textContent.trim() || "",
    },
    acts: [...a.querySelectorAll(".xp-K-opt")].map(b => ({ label: b.textContent.trim(), on: b.getAttribute("onclick") })),
  }));
  const sheet = document.querySelector(".xp-K-sheet"), mat = document.querySelector(".xp-K-mat"), band = document.querySelector(".xp-K-band");
  const v = document.querySelector("main.view").getBoundingClientRect();
  const s = sheet ? sheet.getBoundingClientRect() : null;
  const lum = c => {
    const [r, g, b] = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(x => {
      x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2); };
  const copy = [...document.querySelectorAll(".xp-K-copy")];
  const bodySize = copy.length ? parseFloat(getComputedStyle(copy[0]).fontSize) : 0;
  const sizes = [...document.querySelectorAll(".xp-K-sheet p,.xp-K-sheet h2,.xp-K-sheet h3,.xp-K-sheet dt,.xp-K-sheet dd,.xp-K-sheet td,.xp-K-sheet th,.xp-K-sheet b,.xp-K-sheet small,.xp-K-sheet span,.xp-K-sheet li")]
    .filter(e => e.textContent.trim().length > 2).map(e => parseFloat(getComputedStyle(e).fontSize)).filter(Boolean);
  const raw = [...new Set(sizes.map(n => Math.round(n * 10) / 10))].sort((a, b) => a - b);
  const steps = raw.filter((n, i) => i === 0 || n / raw[i - 1] > 1.12);
  const clipped = [...document.querySelectorAll(".xp-K-copy,.xp-K-why,.xp-K-mhead h3")].filter(e => e.scrollHeight > e.clientHeight + 2).length;
  const portraits = [...document.querySelectorAll(".xp-K-sheet img")].map(i => i.getAttribute("src")).filter(Boolean);
  const shellFace = document.querySelector(".dossier-identity img, .top .who img");
  const shellSrc = shellFace ? shellFace.src : "";
  const whole = [...document.images].filter(i => i.src === shellSrc && shellSrc).length;
  const inView = [...document.querySelectorAll("main.view img")];
  return {
    dir,
    matters: buttons,
    quiet: document.querySelector(".xp-K-quiet")?.textContent.trim() || "",
    sheet: s ? {
      inset: { left: +(s.left - v.left).toFixed(1), right: +(v.right - s.right).toFixed(1), top: +(s.top - v.top).toFixed(1) },
      matPad: mat ? getComputedStyle(mat).padding : null,
      paper: getComputedStyle(sheet).backgroundColor, edge: getComputedStyle(sheet).borderTopColor,
      edgeRatio: ratio(getComputedStyle(sheet).backgroundColor, getComputedStyle(sheet).borderTopColor),
      matRatio: mat ? ratio(getComputedStyle(sheet).backgroundColor, getComputedStyle(mat).backgroundColor) : 0,
    } : null,
    band: band ? { height: band.offsetHeight, image: !!band.querySelector("img"), loaded: [...band.querySelectorAll("img")].every(i => i.naturalWidth > 0) } : null,
    type: { body: bodySize, max: raw[raw.length - 1] || 0, steps: steps.length, raw },
    clipped,
    portraits: { inView: portraits.length, distinct: new Set(portraits).size, duplicates: portraits.filter((p, i) => portraits.indexOf(p) !== i), presidentInDocument: whole },
    images: { total: inView.length, undecoded: inView.filter(i => !i.complete || i.naturalWidth === 0).length, unnamed: inView.filter(i => i.alt === null).length },
  };
}

async function interactions(page, snap) {
  const out = { purity: null, complete: null, dispatch: [], budget: null, reach: null, scrollable: null };
  const restore = async () => {
    const ok = await page.evaluate(s => { const r = loadText(s); tab = "Executive"; render(); return r; }, snap);
    if (!ok) throw new Error("state restore failed");
    await page.evaluate(() => window.EXPROTO.render("K"));
  };
  // Rendering must not consume randomness, create people or change the queue.
  out.purity = await page.evaluate(async () => {
    const before = saveText(), dec = openI().filter(i => i.k === "exec").length, people = G.pool.length;
    window.EXPROTO.render("K");
    const after = saveText();
    return { sameState: before === after, queueBefore: dec, queueAfter: openI().filter(i => i.k === "exec").length, peopleBefore: people, peopleAfter: G.pool.length };
  });
  const q = await page.evaluate(queue);
  const dom = await page.evaluate(contract, "K");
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
  // Production parity: the prototype must offer the same choice labels and the same (item, option) handlers
  // as the shipped inbox item, so the design cannot quietly become a different decision surface.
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
  // Each option must dispatch its own (id, option) pair — not the first option, not a generic action.
  await page.evaluate(() => { if (!window.__spyWrapped) { const orig = window.inboxAct; window.__acts = []; window.inboxAct = function (...a) { window.__acts.push(a); return orig.apply(this, a); }; window.__spyWrapped = true; } });
  for (const it of q) {
    for (let k = 0; k < it.opts.length; k++) {
      await restore();
      await page.evaluate(() => { window.__acts = []; });
      const sel = `.xp-K-matter[data-matter="${it.id}"] .xp-K-opt:nth-of-type(${k + 1})`;
      const clicked = await page.evaluate(({ sel, label }) => {
        const b = document.querySelector(sel);
        if (!b) return { found: false };
        const text = b.textContent.trim();
        b.click();
        return { found: true, text, label };
      }, { sel, label: it.opts[k].l });
      const res = await page.evaluate(({ id, oid }) => ({
        acts: (window.__acts || []).map(a => [a[0], a[1]]),
        stillQueued: openI().some(i => i.id === id && i.k === "exec"),
      }), { id: it.id, oid: it.opts[k].id });
      out.dispatch.push({
        matter: it.id, option: it.opts[k].id, label: it.opts[k].l,
        found: clicked.found, clickedText: clicked.found ? clicked.text : "",
        expected: [[it.id, it.opts[k].id]], acts: res.acts, resolved: !res.stillQueued,
        pass: clicked.found && res.acts.length === 1 && res.acts[0][0] === it.id && res.acts[0][1] === it.opts[k].id && !res.stillQueued,
      });
    }
  }
  // The appropriations ledger moves the real model through bSet.
  await restore();
  out.budget = await page.evaluate(async () => {
    const before = G.ex.bud.req.edu;
    const plus = document.querySelector(".xp-K-step[onclick=\"bSet('edu',1)\"]");
    const minus = document.querySelector(".xp-K-step[onclick=\"bSet('edu',-1)\"]");
    if (!plus || !minus) return { found: false };
    plus.click();
    const raised = G.ex.bud.req.edu;
    minus.click();
    return { found: true, before, raised, restored: G.ex.bud.req.edu, pass: raised === before + 1 && G.ex.bud.req.edu === before };
  });
  // Every control must be reachable and clear of the fixed bar after scrolling — the J defect was a button
  // sitting under the footer at 1440 with no page below to scroll.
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
    }
    main.scrollTop = main.scrollHeight;
    const sheet = document.querySelector(".xp-K-sheet").getBoundingClientRect();
    return {
      controls: controls.length, failures: bad.slice(0, 8),
      bottomClearance: +(barTop - sheet.bottom).toFixed(1),
      scrollHeight: main.scrollHeight, clientHeight: main.clientHeight,
      scrollable: main.scrollHeight > main.clientHeight + 4,
    };
  });
  out.scrollable = { scrollHeight: out.reach.scrollHeight, clientHeight: out.reach.clientHeight, scrollable: out.reach.scrollable };
  return out;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: HEIGHT }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.clock.setFixedTime(new Date("2027-01-01T12:00:00Z"));
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  stage("booting state A");
  await page.evaluate(boot, setup(QUARTERS));
  stage("state A booted");
  await page.addStyleTag({ path: path.join(__dirname, "prototypes", "executive.css") });
  await page.addScriptTag({ path: path.join(__dirname, "prototypes", "executive.js") });
  const dirs = await page.evaluate(() => window.EXPROTO.dirs);
  if (!dirs.includes("K")) throw new Error("direction K missing");

  const settle = async () => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled([...document.images].map(i => i.decode()));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
  };
  const snapA = await page.evaluate(() => saveText());
  const render = async (snap, dir = "K") => {
    const ok = await page.evaluate(s => { const r = loadText(s); tab = "Executive"; render(); return r; }, snap);
    if (!ok) throw new Error("restore failed");
    if (!(await page.evaluate(d => window.EXPROTO.render(d), dir))) throw new Error("render failed");
    await settle();
  };
  const shot = async (name, width, full) => {
    stage("shot " + name + " @" + width + (full ? " full" : ""));
    let height = HEIGHT;
    if (full) height = Math.max(HEIGHT, await page.evaluate(() => document.querySelector(".shell > .main").scrollHeight + 190));
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { document.querySelector(".shell > .main").scrollTop = 0; });
    await settle();
    const file = path.join(OUT, name + "-" + width + (full ? "-full" : "") + ".png");
    await page.screenshot({ path: file, animations: "disabled", caret: "hide", fullPage: true });
    return file;
  };

  // State A: three waiting matters, two of them with alternatives — the rejected candidate's exact defect.
  const a = { renders: {}, full: {}, a11y: {} };
  for (const w of WIDTHS) {
    await render(snapA);
    a.renders[w] = await shot("candidate-K", w, false);
    a.full[w] = await shot("candidate-K", w, true);
    a.a11y[w] = await page.evaluate(a11y);
    stage("captured A @" + w);
  }
  await page.setViewportSize({ width: WIDTHS[0], height: HEIGHT });
  await render(snapA);
  stage("measuring craft A");
  const craftA = await page.evaluate(contract, "K");
  const sigA = await page.evaluate(signature);
  stage("running interaction checks A");
  const actsA = await interactions(page, snapA);
  stage("interaction checks A done");

  // State B: the same administration after the three matters on the desk have been decided through the
  // game's own handlers. The desk is empty, the cabinet is confirmed, the budget is still open. Fourteen
  // quiet quarters were rejected as evidence: the player had lost the presidency by then, so the shell
  // and the masthead described two different administrations.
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
  stage("state B built");
  const b = { renders: {}, full: {}, a11y: {} };
  for (const w of WIDTHS) {
    await render(snapB);
    b.renders[w] = await shot("state-B", w, false);
    b.full[w] = await shot("state-B", w, true);
    b.a11y[w] = await page.evaluate(a11y);
    stage("captured B @" + w);
  }
  await page.setViewportSize({ width: WIDTHS[0], height: HEIGHT });
  await render(snapB);
  stage("measuring craft B");
  const craftB = await page.evaluate(contract, "K");
  const actsB = await interactions(page, snapB);
  stage("interaction checks B done");
  await browser.close();

  // Pixel difference against the rejected candidate J and against the owner-liked G, same state and width.
  const dec = f => decode(fs.readFileSync(f));
  const diffs = {};
  const before = {
    J: f => path.join(ROOT, "QA/screenshots/art-evolve-dec9/candidate-J-" + f + ".png"),
    G: f => path.join(ROOT, "QA/screenshots/art-evolve-dec9/before-G-" + f + ".png"),
  };
  for (const w of WIDTHS) {
    for (const [k, f] of Object.entries(before)) {
      if (!fs.existsSync(f(w))) continue;
      diffs[k + "@" + w] = +(diffShare(dec(f(w)), dec(a.renders[w])) * 100).toFixed(2);
    }
  }

  const rejects = [];
  for (const w of WIDTHS) {
    for (const [state, x] of [["A", a], ["B", b]]) {
      const al = x.a11y[w] || {};
      if (al.error) rejects.push(state + "@" + w + ": " + al.error);
      else if (al.unnamed) rejects.push(state + "@" + w + ": " + al.unnamed + " unnamed control(s)");
      else if (al.noAlt) rejects.push(state + "@" + w + ": " + al.noAlt + " image(s) without alt");
      else if (al.lowContrastTotal) rejects.push(state + "@" + w + ": " + al.lowContrastTotal + " text node(s) below AA");
      else if (al.overflowX > 2) rejects.push(state + "@" + w + ": sideways overflow " + al.overflowX + "px");
      else if (al.missingHandlers && al.missingHandlers.length) rejects.push(state + "@" + w + ": missing handler " + al.missingHandlers.join(","));
    }
  }
  const c = craftA;
  if (!actsA.purity.sameState) rejects.push("rendering changed the saved state");
  if (actsA.purity.queueBefore !== actsA.purity.queueAfter) rejects.push("rendering changed the queue");
  if (actsA.purity.peopleBefore !== actsA.purity.peopleAfter) rejects.push("rendering created or removed a person");
  if (actsA.complete.missing.length || actsA.complete.extra.length) rejects.push("queue/document mismatch: " + JSON.stringify(actsA.complete));
  if (actsA.complete.wrongOptionCount.length) rejects.push("a matter lost options: " + actsA.complete.wrongOptionCount.join(", "));
  if (actsA.complete.textLoss.length) rejects.push("a matter lost body or reasons: " + actsA.complete.textLoss.join(", "));
  if (!actsA.productionParity) rejects.push("options diverge from production: " + JSON.stringify(actsA.production));
  if (actsA.dispatch.some(d => !d.pass)) rejects.push("an option did not dispatch its own handler: " + JSON.stringify(actsA.dispatch.filter(d => !d.pass)));
  if (!actsA.budget || !actsA.budget.pass) rejects.push("the appropriations ledger did not move the model");
  if (actsA.reach.failures.length) rejects.push("unreachable controls: " + JSON.stringify(actsA.reach.failures));
  if (actsA.reach.bottomClearance < 8) rejects.push("the sheet ends under the fixed bar (clearance " + actsA.reach.bottomClearance + "px)");
  if (!actsA.scrollable) rejects.push("the page does not scroll, so below-fold content is unreachable");
  if (c.type.body < 14) rejects.push("body copy is " + c.type.body + "px, below the 14px desktop floor");
  if (c.type.steps > 9) rejects.push("type scale has " + c.type.steps + " steps");
  if (c.clipped) rejects.push(c.clipped + " matter paragraph(s) clipped");
  if (!c.band || !c.band.image || !c.band.loaded || c.band.height < 90) rejects.push("the painted plate is missing, undecoded or too short");
  if (c.portraits.presidentInDocument !== 1) rejects.push("the president's portrait appears " + c.portraits.presidentInDocument + " times in the document");
  if (c.portraits.duplicates.length) rejects.push("duplicate portrait in the brief: " + c.portraits.duplicates.join(","));
  if (c.images.undecoded) rejects.push(c.images.undecoded + " image(s) failed to decode");
  if (!c.sheet || c.sheet.edgeRatio < 2.2) rejects.push("paper edge is not distinguishable from the sheet");
  if (!c.sheet || c.sheet.matRatio < 3) rejects.push("the dark mat does not separate the sheet from the shell");
  if (errors.length) rejects.push("page errors: " + errors.slice(0, 3).join(" | "));

  const ev = {
    schema: "republic.art.refine/1", at: new Date().toISOString(), direction: "K", screen: "Executive",
    comparedWith: { rejected: "J a7819c68", liked: "G gallery-v7 shortlist" },
    states: {
      A: { quarters: QUARTERS, renders: Object.fromEntries(WIDTHS.map(w => [w, { file: rel(a.renders[w]), sha256: sha(fs.readFileSync(a.renders[w])), bytes: fs.statSync(a.renders[w]).size }])), full: Object.fromEntries(WIDTHS.map(w => [w, { file: rel(a.full[w]), sha256: sha(fs.readFileSync(a.full[w])) }])), accessibility: a.a11y, craft: craftA, structure: { nodes: sigA.nodes, blocks: sigA.blocks, columns: sigA.columns, height: sigA.height, heads: sigA.heads } },
      B: { quarters: QUARTERS, note: "same administration after every matter on the desk was decided", renders: Object.fromEntries(WIDTHS.map(w => [w, { file: rel(b.renders[w]), sha256: sha(fs.readFileSync(b.renders[w])), bytes: fs.statSync(b.renders[w]).size }])), full: Object.fromEntries(WIDTHS.map(w => [w, { file: rel(b.full[w]), sha256: sha(fs.readFileSync(b.full[w])) }])), accessibility: b.a11y, craft: craftB },
    },
    interactions: { A: actsA, B: { complete: actsB.complete, reach: actsB.reach, purity: actsB.purity, budget: actsB.budget } },
    differencesPercent: diffs, rejects,
  };
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(ev, null, 1) + "\n");
  console.log(JSON.stringify({
    renders: { A: ev.states.A.renders, B: ev.states.B.renders },
    complete: actsA.complete, productionParity: actsA.productionParity, purity: actsA.purity, budget: actsA.budget, reach: actsA.reach,
    type: craftA.type, sheet: craftA.sheet, band: craftA.band, portraits: craftA.portraits,
    dispatchPass: actsA.dispatch.filter(d => d.pass).length + "/" + actsA.dispatch.length,
    emptyStateB: { queued: actsB.complete.queued, reach: actsB.reach.failures.length, budget: actsB.budget },
    differencesPercent: diffs, rejects,
  }, null, 1));
  if (rejects.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
