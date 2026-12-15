"use strict";
// CHAMBER 06 — browser verification for the Legislature A/B and Executive A/B refinement.
// Runs against the built comparison package. Read-only: no repo source or save data is written.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), assert = require("assert/strict");
const { chromium } = require("playwright"), { PNG } = require("pngjs");
const ROOT = path.resolve(__dirname, "../../..");
const gameRoot = path.resolve(process.argv[2] || path.join(ROOT, "dist/Comparison/Game"));
const url = pathToFileURL(path.join(gameRoot, "index.html")).href;
const docs = path.join(ROOT, "docs/chamber-institutional-refinement");
const shots = path.join(docs, "screens"), packShots = path.join(ROOT, "dist/Comparison/Screens");
fs.mkdirSync(shots, { recursive: true }); fs.mkdirSync(packShots, { recursive: true });
const SIZES = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const OUT = process.env.LOG || path.join(docs, "evidence.json");
const report = {
  schema: "republic-chamber-institutional-evidence-v1",
  generatedAt: new Date().toISOString(),
  base: "839fbfa1567f5dee7275219ed57f3c6d14489b67",
  branch: "freebuff/chamber-institutional-refinement-1215",
  sizes: [], interactions: {}, empty: {}, visitor: {}, classic: {}, performance: {}, axe: [], errors: []
};
const errors = report.errors;

function legFixture() {
  newGame({ st: "PA", pt: "D", sd: 417, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(417, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; G.inbox = []; MN.on = 0; PRO = null; G.cash = 120; G.bud = 120;
  const ch = pch(), others = members(ch).filter(m => !m.P), o1 = others[0], o2 = others[1];
  let b = mkB("Rural Broadband Act", [{ t: "sp", k: "inf", d: 60, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "committee";
  b = mkB("Clean Schools Bond Act", [{ t: "sp", k: "edu", d: 48, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "calendar";
  b = mkB("Water Systems Bond Act", [{ t: "sp", k: "inf", d: 70, o: 1 }], { id: o1.id, p: o1.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "calendar"; chamberVote(b, ch, b.ver[ch] || b.p, "passage");
  b = mkB("Small Business Relief Act", [{ t: "sp", k: "tax", d: 55, o: 0 }], { id: o2.id, p: o2.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "committee";
  tab = "Legislature"; CHV = ch; HM = "party"; Preview.legislature = "A"; Preview.refine = true; render();
}
function execFixture() {
  newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; tab = "Executive"; Preview.executive = "a"; Preview.refine = true; render();
}
function emptyLegFixture() {
  newGame({ st: "PA", pt: "D", sd: 417, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; G.inbox = []; MN.on = 0; PRO = null; G.bills = []; G.arch = []; tab = "Legislature"; CHV = pch(); HM = "party"; Preview.legislature = "A"; Preview.refine = true; render();
}
function emptyExecFixture() {
  newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.inbox = []; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; G.bills = []; G.laws = []; G.arch = []; tab = "Executive"; Preview.executive = "a"; Preview.refine = true; render();
}
function visitorFixture() {
  newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.inbox = []; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; tab = "Legislature"; CHV = "SH"; HM = "party"; Preview.legislature = "A"; Preview.refine = true; render();
}

const lum = (r, g, b) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const l1 = lum(a[0], a[1], a[2]), l2 = lum(b[0], b[1], b[2]); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const parseColor = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };

async function ready(p) {
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].filter(i => i.complete && i.naturalWidth).map(i => i.decode().catch(() => {}))); });
  await p.waitForTimeout(220); await p.mouse.move(1, 1);
}
async function capture(p, width, name, packName) {
  const file = path.join(shots, `${width}-${name}.jpg`);
  await p.evaluate(() => { const m = document.querySelector(".main"); if (m) m.scrollTop = 0; });
  await ready(p);
  await p.screenshot({ path: file, type: "jpeg", quality: 88, animations: "disabled" });
  if ((width === 1280 || width === 1440) && packName) fs.copyFileSync(file, path.join(packShots, `${width}-${packName}.jpg`));
  return path.relative(ROOT, file).replace(/\\/g, "/");
}
async function layout(p) {
  return p.evaluate(() => {
    const el = document.querySelector("#main-content") || document.documentElement;
    const nav = document.querySelector(".rail nav");
    const root = document.querySelector(".lgx,.xg");
    return { document: document.documentElement.scrollWidth - innerWidth, main: el.scrollWidth - el.clientWidth, nav: nav ? nav.scrollWidth - nav.clientWidth : 0, chamber: root ? root.scrollWidth - root.clientWidth : 0 };
  });
}
async function contrastAudit(p, label, size) {
  await p.evaluate(() => { const m = document.querySelector(".main"); if (m) m.scrollTop = 0; });
  await p.waitForTimeout(180);
  const seen = new Map(), failures = []; let samples = 0, achieved = 99;
  const step = Math.max(300, Math.floor(720 * 0.62));
  let y = 0, lastMax = 0;
  for (let pass = 0; pass < 30; pass++) {
    const info = await p.evaluate(y => { const m = document.querySelector(".main"); if (!m) return null; m.scrollTop = y; return { max: Math.max(0, m.scrollHeight - m.clientHeight), top: m.scrollTop }; }, y);
    if (!info) break;
    await p.waitForTimeout(120);
    const items = await p.evaluate(() => {
      const main = document.querySelector("main.view"); if (!main) return [];
      const bar = document.getElementById("bar")?.getBoundingClientRect();
      const mr = main.getBoundingClientRect(), visTop = Math.max(0, mr.top), visBottom = Math.min(innerHeight, bar ? bar.top : innerHeight);
      const out = []; const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); let n, idx = 0;
      while (n = walk.nextNode()) {
        idx++; if (!n.nodeValue.trim()) continue; const e = n.parentElement;
        if (!e || e.closest('.sr,[aria-hidden="true"]') || e.closest('svg')) continue;
        const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue;
        const range = document.createRange(); range.selectNodeContents(n);
        const rects = [...range.getClientRects()].map(r => ({ x0: Math.max(0, Math.floor(r.left)), y0: Math.max(0, Math.floor(r.top)), x1: Math.min(innerWidth, Math.ceil(r.right)), y1: Math.min(innerHeight, Math.ceil(r.bottom)) })).filter(r => r.x1 > r.x0 && r.y1 > r.y0 && r.y1 > visTop && r.y0 < visBottom).map(r => ({ x0: r.x0, x1: r.x1, y0: Math.max(r.y0, Math.floor(visTop)), y1: Math.min(r.y1, Math.ceil(visBottom)) })).filter(r => r.y1 > r.y0);
        if (!rects.length) continue;
        const r0 = rects[0], hit = document.elementFromPoint((r0.x0 + r0.x1) / 2, (r0.y0 + r0.y1) / 2);
        if (hit && !e.contains(hit) && !hit.contains(e)) continue;
        let op = 1; for (let q = e; q && q !== document.documentElement; q = q.parentElement) { const co = parseFloat(getComputedStyle(q).opacity); if (Number.isFinite(co)) op *= co; }
        out.push({ idx, tag: e.tagName, cls: String(e.className).slice(0, 50), txt: n.nodeValue.trim().slice(0, 54), rects, color: cs.color, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, op });
      }
      return out;
    });
    if (items.length) {
      const normal = PNG.sync.read(await p.screenshot({ animations: "disabled" }));
      const style = await p.addStyleTag({ content: "*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important;caret-color:transparent!important}" });
      const back = PNG.sync.read(await p.screenshot({ animations: "disabled" }));
      await style.evaluate(e => e.remove());
      const scale = normal.width / (await p.evaluate(() => innerWidth));
      for (const it of items) {
        const c = parseColor(it.color); if (!c) continue; let worst = 99, minpx = null, g = 0;
        for (const rc of it.rects) {
          const x0 = Math.max(0, Math.floor(rc.x0 * scale)), x1 = Math.min(normal.width, Math.ceil(rc.x1 * scale)), y0 = Math.max(0, Math.floor(rc.y0 * scale)), y1 = Math.min(normal.height, Math.ceil(rc.y1 * scale));
          for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
            const i = (py * normal.width + px) * 4;
            const d = Math.max(Math.abs(normal.data[i] - back.data[i]), Math.abs(normal.data[i + 1] - back.data[i + 1]), Math.abs(normal.data[i + 2] - back.data[i + 2]));
            if (d < 35) continue; g++;
            const bg = [back.data[i], back.data[i + 1], back.data[i + 2]], a = c[3] * it.op, fg = [c[0] * a + bg[0] * (1 - a), c[1] * a + bg[1] * (1 - a), c[2] * a + bg[2] * (1 - a)];
            const r = ratio(fg, bg); if (r < worst) { worst = r; minpx = { x: px, y: py, bg, fg: fg.map(Math.round), diff: d }; }
          }
        }
        if (!g) continue; samples += g; const need = it.fs >= 24 || (it.fs >= 18.66 && it.fw >= 700) ? 3 : 4.5;
        const prev = seen.get(it.idx);
        if (!prev || worst < prev.worst) seen.set(it.idx, { tag: it.tag, cls: it.cls, txt: it.txt, fs: +it.fs.toFixed(1), fw: it.fw, worst: +worst.toFixed(2), need, minpx, scrollTop: info.top });
        if (worst + 1e-9 < need) failures.push({ tag: it.tag, cls: it.cls, txt: it.txt, fs: +it.fs.toFixed(1), fw: it.fw, worst: +worst.toFixed(2), need, minpx, scrollTop: info.top });
      }
    }
    lastMax = info.max; if (y >= lastMax) break; y = Math.min(lastMax, y + step);
  }
  const list = [...seen.values()].sort((a, b) => a.worst - b.worst); if (list.length) achieved = list[0].worst;
  return { screen: label, size, checkedTextNodes: list.length, glyphSamples: samples, minRatio: achieved, failures: failures.length ? failures : [] };
}
async function axeAudit(p, scope) {
  return p.evaluate(async s => (await axe.run(s, { preload: false, runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map(v => [v.id, v.impact, v.nodes.length, v.nodes[0].target, v.nodes[0].failureSummary.slice(0, 210)]), scope);
}
async function perf(p, mode, variant) {
  return p.evaluate(({ mode, variant }) => {
    Preview.refine = mode === "refined";
    if (variant === "A" || variant === "B") { Preview.legislature = variant; tab = "Legislature"; } else { Preview.executive = variant; tab = "Executive"; }
    render();
    const a = []; for (let i = 0; i < 24; i++) { const t = performance.now(); render(); void document.body.offsetHeight; if (i >= 4) a.push(performance.now() - t); }
    a.sort((x, y) => x - y);
    return { median: +a[10].toFixed(2), p90: +a[17].toFixed(2), max: +a[19].toFixed(2), nodes: document.querySelectorAll("main.view *").length };
  }, { mode, variant });
}

(async () => {
  const browser = await chromium.launch({ args: ["--disable-gpu", "--enable-precise-memory-info", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"] });
  try {
    for (const [width, height, dpr] of SIZES) {
      const row = { width, height, dpr, screens: [], contrast: [], layout: {}, axe: [] };
      report.sizes.push(row);
      const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, offline: true });
      p.setDefaultTimeout(25000);
      p.on("pageerror", e => errors.push(`[${width}] ${e.message}`));
      p.on("console", e => { if (e.type() === "error") errors.push(`[${width}] console ${e.text().slice(0, 200)}`); });
      p.on("request", r => { if (/^https?:/.test(r.url())) errors.push(`[${width}] external ${r.url()}`); });
      await p.goto(url + "?look=original&refine=1");
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      await p.evaluate(legFixture);
      for (const mode of ["A", "B"]) {
        await p.evaluate(m => { Preview.legislature = m; Preview.refine = true; tab = "Legislature"; render(); }, mode);
        await ready(p);
        const shape = await p.evaluate(() => {
          const v = document.querySelector("main.view"), own = v.querySelector(".lgx-own"), com = v.querySelector(".lgx-committees");
          return {
            cir: !!v.querySelector(".lgx.cir-refined"), mast: !!v.querySelector(".cir-mast-" + (Preview.legislature === "A" ? "a" : "b")),
            oldMast: !!v.querySelector(".lgx-a-mast,.lgx-b-mast"), seats: v.querySelectorAll("g.seat").length, expected: members(CHV).length,
            division: !!v.querySelector(".lgx-division"), business: !!v.querySelector(".lgx-biz"), next: !!v.querySelector(".lgx-b-next"),
            figuresInFloor: !!v.querySelector(".cir-floor .lgx-figures-panel"),
            ownBeforeCommittees: !!(own && com && (own.compareDocumentPosition(com) & Node.DOCUMENT_POSITION_FOLLOWING)),
            strip: !!v.querySelector(".cir-strip"), kpis: v.querySelectorAll(".lgx-b-kpi").length,
            divisionInSide: !!v.querySelector(".lgx-b-side .lgx-division")
          };
        });
        assert.equal(shape.cir, true, `${width} leg-${mode} refined`);
        assert.equal(shape.mast, true, `${width} leg-${mode} compact masthead`);
        assert.equal(shape.oldMast, false, `${width} leg-${mode} old masthead removed`);
        assert.equal(shape.seats, shape.expected, `${width} leg-${mode} every seat drawn`);
        assert.equal(shape.division, true, `${width} leg-${mode} division present`);
        if (mode === "A") { assert.equal(shape.business, true, `${width} leg-A business present`); assert.equal(shape.figuresInFloor, true, `${width} leg-A figures in floor`); assert.equal(shape.ownBeforeCommittees, true, `${width} leg-A own bills before committees`); }
        if (mode === "B") { assert.equal(shape.next, true, `${width} leg-B next actions present`); assert.equal(shape.strip, true, `${width} leg-B KPI strip`); assert.equal(shape.kpis, 0, `${width} leg-B old KPI boxes removed`); assert.equal(shape.divisionInSide, true, `${width} leg-B division in side rail`); }
        const lay = await layout(p); row.layout[`leg-${mode}`] = lay;
        assert(lay.document <= 2 && lay.main <= 2 && lay.nav <= 2 && lay.chamber <= 2, `${width} leg-${mode} overflow ${JSON.stringify(lay)}`);
        row.screens.push(await capture(p, width, `leg-${mode}`, `leg-${mode}`));
        if (width === 1280 || width === 1440) row.contrast.push(await contrastAudit(p, `leg-${mode}`, [width, height]));
        if (width === 1280) row.axe.push([`leg-${mode}`, await axeAudit(p, ".lgx")]);
      }
      await p.evaluate(execFixture);
      for (const mode of ["a", "b"]) {
        await p.evaluate(m => { Preview.executive = m; Preview.refine = true; tab = "Executive"; render(); }, mode);
        await ready(p);
        const shape = await p.evaluate(() => {
          const v = document.querySelector("main.view");
          return {
            cir: !!v.querySelector(".xg.cir-exec"), a: !!v.querySelector(".xg-a.cir-exec-a"), b: !!v.querySelector(".xg-b.cir-exec-b"),
            record: !!v.querySelector(".cir-exec-record"), standing: !!v.querySelector(".cir-exec-standing"),
            body: !!v.querySelector(".cir-exec-b-body"), panel: !!v.querySelector("#xg-panel"), levers: !!v.querySelector(".xg-levers")
          };
        });
        assert.equal(shape.cir, true, `${width} exec-${mode} refined`);
        if (mode === "a") { assert.equal(shape.a, true, `${width} exec-a shape`); assert.equal(shape.record, true, `${width} exec-a standing record`); assert.equal(shape.levers, true, `${width} exec-a levers`); }
        if (mode === "b") { assert.equal(shape.b, true, `${width} exec-b shape`); assert.equal(shape.body, true, `${width} exec-b body`); assert.equal(shape.standing, true, `${width} exec-b standing aside`); assert.equal(shape.panel, true, `${width} exec-b panel`); }
        const lay = await layout(p); row.layout[`exec-${mode}`] = lay;
        assert(lay.document <= 2 && lay.main <= 2 && lay.nav <= 2 && lay.chamber <= 2, `${width} exec-${mode} overflow ${JSON.stringify(lay)}`);
        row.screens.push(await capture(p, width, `exec-${mode}`, `exec-${mode}`));
        if (width === 1280 || width === 1440) row.contrast.push(await contrastAudit(p, `exec-${mode}`, [width, height]));
        if (width === 1280) row.axe.push([`exec-${mode}`, await axeAudit(p, ".xg")]);
      }
      if (width === 1280 || width === 1440) {
        await p.evaluate(() => { Preview.legislature = "A"; Preview.refine = false; tab = "Legislature"; render(); });
        await ready(p);
        const classic = await p.evaluate(() => ({ old: !!document.querySelector(".lgx-a-mast"), cir: !!document.querySelector(".cir-refined") }));
        assert.deepEqual(classic, { old: true, cir: false }, `${width} classic Legislature A`);
        row.screens.push(await capture(p, width, "leg-A-classic", null));
        await p.evaluate(() => { Preview.executive = "a"; Preview.refine = false; tab = "Executive"; render(); });
        await ready(p);
        const classicEx = await p.evaluate(() => ({ old: !!document.querySelector(".xg-a"), cir: !!document.querySelector(".cir-exec") }));
        assert.deepEqual(classicEx, { old: true, cir: false }, `${width} classic Executive A`);
        row.screens.push(await capture(p, width, "exec-a-classic", null));
        report.classic[width] = { legislature: classic, executive: classicEx };
      }
      if (width === 1440) {
        for (const variant of ["A", "B", "a", "b"]) {
          const classic = await perf(p, "classic", variant);
          const refined = await perf(p, "refined", variant);
          report.performance[variant] = { classic, refined };
          assert(refined.median < 80, `refined ${variant} median ${refined.median}ms`);
        }
      }
      console.log("size", width, height, dpr, "contrast min", Math.min(...row.contrast.map(c => c.minRatio)), "failures", row.contrast.reduce((n, c) => n + c.failures.length, 0), "errors", errors.length);
      await p.close();
    }

    // ---- real interactions, purity, empty and visitor variants at 1280 ----
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
    p.setDefaultTimeout(25000);
    p.on("pageerror", e => errors.push("interaction " + e.message));
    p.on("console", e => { if (e.type() === "error") errors.push("interaction console " + e.text().slice(0, 200)); });
    p.on("request", r => { if (/^https?:/.test(r.url())) errors.push("interaction external " + r.url()); });
    await p.goto(url + "?look=original&refine=1");
    await p.evaluate(legFixture);
    const before = await p.evaluate(() => ({ save: saveText(), r: R }));
    const project = await p.evaluate(() => {
      const b = document.querySelector(".lgx-biz-row .lgx-btn"); if (!b) return null;
      const label = b.getAttribute("aria-label") || b.textContent.trim(); b.click();
      return { label, hm: HM };
    });
    assert(project && /^b\d+$/.test(project.hm), "Project vote changes the seating projection");
    await p.waitForTimeout(120);
    const afterProject = await p.evaluate(() => ({ save: saveText(), r: R }));
    assert.equal(afterProject.save, before.save, "Project vote does not mutate save");
    assert.equal(afterProject.r, before.r, "Project vote does not consume rnd()");
    const details = await p.evaluate(() => { const d = document.querySelector(".lgx-division details"); if (!d) return null; d.querySelector("summary")?.click(); return d.open; });
    assert.equal(details, true, "recorded vote details open");
    const afterDetails = await p.evaluate(() => ({ save: saveText(), r: R }));
    assert.equal(afterDetails.save, before.save, "vote details do not mutate save");
    assert.equal(afterDetails.r, before.r, "vote details do not consume rnd()");
    await p.evaluate(() => { Preview.legislature = "B"; render(); Preview.legislature = "A"; render(); });
    const afterSwitch = await p.evaluate(() => ({ save: saveText(), r: R }));
    assert.equal(afterSwitch.save, before.save, "A/B switch does not mutate save");
    assert.equal(afterSwitch.r, before.r, "A/B switch does not consume rnd()");
    report.interactions.legislature = { project, details, purity: { saveSame: afterSwitch.save === before.save, rngSame: afterSwitch.r === before.r } };

    await p.evaluate(execFixture);
    const sign = await p.evaluate(() => {
      const b = [...document.querySelectorAll(".xg-a button")].find(x => /^Sign/.test(x.textContent.trim())); if (!b) return null;
      const m = (b.getAttribute("onclick") || "").match(/x(\d+)/); b.click(); return { id: m && m[1], act: m ? G.act["x" + m[1]] : null };
    });
    assert(sign && sign.id && sign.act === 1, "Executive A Sign records the real decision");
    const veto = await p.evaluate(() => {
      const b = [...document.querySelectorAll(".xg-a button")].find(x => /^Veto/.test(x.textContent.trim())); if (!b) return null;
      const m = (b.getAttribute("onclick") || "").match(/x(\d+)/); b.click(); return { id: m && m[1], act: m ? G.act["x" + m[1]] : null };
    });
    assert(veto && veto.id && veto.act === 0, "Executive A Veto records the real decision");
    await p.evaluate(() => { Preview.executive = "b"; render(); });
    const signB = await p.evaluate(() => {
      const b = [...document.querySelectorAll(".xg-b button")].find(x => /^Sign/.test(x.textContent.trim())); if (!b) return null;
      const m = (b.getAttribute("onclick") || "").match(/x(\d+)/); b.click(); return { id: m && m[1], act: m ? G.act["x" + m[1]] : null };
    });
    assert(signB && signB.id && signB.act === 1, "Executive B Sign records the real decision");
    report.interactions.executive = { sign, veto, signB };

    await p.evaluate(emptyLegFixture);
    for (const mode of ["A", "B"]) {
      await p.evaluate(m => { Preview.legislature = m; Preview.refine = true; tab = "Legislature"; render(); }, mode);
      await ready(p);
      const state = await p.evaluate(() => ({
        cir: !!document.querySelector(".lgx.cir-refined"),
        division: document.querySelector(".lgx-division")?.innerText || "",
        business: document.querySelector(".lgx-biz")?.innerText || "",
        next: document.querySelector(".lgx-b-next")?.innerText || "",
        overflow: (() => { const r = document.querySelector(".lgx"); return r ? r.scrollWidth - r.clientWidth : 0; })()
      }));
      assert.equal(state.cir, true, `empty leg-${mode} refined`);
      assert(/No division|No other member|No bill of yours|No bill/i.test(state.division + state.business + state.next), `empty leg-${mode} has a real empty state`);
      assert(state.overflow <= 2, `empty leg-${mode} overflow ${state.overflow}`);
      report.empty[`leg-${mode}`] = state;
    }
    await p.evaluate(emptyExecFixture);
    for (const mode of ["a", "b"]) {
      await p.evaluate(m => { Preview.executive = m; Preview.refine = true; tab = "Executive"; render(); }, mode);
      await ready(p);
      const state = await p.evaluate(() => ({
        cir: !!document.querySelector(".xg.cir-exec"),
        record: document.querySelector(".cir-exec-record,.cir-exec-standing")?.innerText || "",
        overflow: (() => { const r = document.querySelector(".xg"); return r ? r.scrollWidth - r.clientWidth : 0; })()
      }));
      assert.equal(state.cir, true, `empty exec-${mode} refined`);
      assert(/No order in force|No case pending|Nothing from the chamber|No law has been signed/i.test(state.record), `empty exec-${mode} has a real empty state`);
      assert(state.overflow <= 2, `empty exec-${mode} overflow ${state.overflow}`);
      report.empty[`exec-${mode}`] = state;
    }
    await p.evaluate(visitorFixture);
    for (const mode of ["A", "B"]) {
      await p.evaluate(m => { Preview.legislature = m; Preview.refine = true; tab = "Legislature"; render(); }, mode);
      await ready(p);
      const state = await p.evaluate(() => ({
        cir: !!document.querySelector(".lgx.cir-refined"),
        visitor: !!document.querySelector(".cir-mast .lgx-visitor"),
        own: !!document.querySelector(".lgx-own"),
        text: document.querySelector(".lgx")?.innerText || "",
        overflow: (() => { const r = document.querySelector(".lgx"); return r ? r.scrollWidth - r.clientWidth : 0; })()
      }));
      assert.equal(state.cir, true, `visitor leg-${mode} refined`);
      assert.equal(state.visitor, true, `visitor leg-${mode} visitor note in header`);
      assert.equal(state.own, false, `visitor leg-${mode} no own-bill panel`);
      assert(/visitor|no seat|public/i.test(state.text), `visitor leg-${mode} explains the role`);
      assert(state.overflow <= 2, `visitor leg-${mode} overflow ${state.overflow}`);
      report.visitor[`leg-${mode}`] = state;
    }
    await p.close();

    report.axe = report.sizes.flatMap(s => s.axe.map(([n, i]) => [`${s.width}-${n}`, i]));
    report.contrastFailures = report.sizes.reduce((n, s) => n + s.contrast.reduce((m, c) => m + c.failures.length, 0), 0);
    fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + "\n");
    console.log("RESULT", JSON.stringify({
      screens: report.sizes.map(s => [s.width, s.height, s.dpr, s.screens.length, Math.min(...s.contrast.map(c => c.minRatio)), s.contrast.reduce((n, c) => n + c.failures.length, 0)]),
      contrastFailures: report.contrastFailures,
      axe: report.axe.map(([n, i]) => [n, i.length]),
      performance: Object.fromEntries(Object.entries(report.performance).map(([k, v]) => [k, [v.classic.median, v.refined.median]])),
      errors: errors.length
    }));
    if (report.contrastFailures || errors.length || report.axe.some(([, i]) => i.length)) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + "\n"); process.exitCode = 1; });
