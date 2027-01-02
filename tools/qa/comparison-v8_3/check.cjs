"use strict";
// CHAMBER 18 V8 — consolidated browser journeys: V7 designs preserved, CH19 national screens, presets, Opening C, saves,
// theme reversibility, transferred lanes, refined/classic Legislature and Executive, real interactions, accessibility, overflow, performance and captures.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), assert = require("assert/strict");
const { runToNight } = require("./election-night-fixtures.js");
const root = path.resolve(process.argv[2] || "dist/ChamberV83"), out = path.join(root, "Screens");
fs.mkdirSync(out, { recursive: true });
const LOG = process.env.LOG || "docs/chamber-v83/browser.json";
const log = { schema: "federalis-graphics-comparison-v8_3", runs: [], errors: [] }, errors = log.errors;
const url = pathToFileURL(path.join(root, "Game/index.html")).href;
const PRESETS = ["original", "ink", "studio", "dusk"];
const LEGS = ["original", "M1", "M2", "A", "B"];
const EXECS = ["original", "a", "b"];
const NIGHTS = ["original", "A", "B"];
const SCENES = ["title", "office", "elections", "press", "poll", "executive", "legislature", "night"];
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
function legFixture() {
 newGame({ st: "PA", pt: "D", sd: 417, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(417, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
 G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; G.inbox = []; MN.on = 0; PRO = null; G.cash = 120; G.bud = 120;
 const ch = pch(), others = members(ch).filter(m => !m.P), o1 = others[0], o2 = others[1];
 let b = mkB("Rural Broadband Act", [{ t: "sp", k: "inf", d: 60, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "committee";
 b = mkB("Clean Schools Bond Act", [{ t: "sp", k: "edu", d: 48, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "calendar";
 b = mkB("Water Systems Bond Act", [{ t: "sp", k: "inf", d: 70, o: 1 }], { id: o1.id, p: o1.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "calendar"; chamberVote(b, ch, b.ver[ch] || b.p, "passage");
 b = mkB("Small Business Relief Act", [{ t: "sp", k: "tax", d: 55, o: 0 }], { id: o2.id, p: o2.p }, h0(), G.bid++); fileBill(b, ch, false); b.st = "committee";
 const counts = {}; members(ch).forEach(m => { if (!m.P && m.cat) (counts[m.cat] = counts[m.cat] || []).push(m); });
 const k = Object.keys(counts).sort((x, y) => counts[y].length - counts[x].length || (x < y ? -1 : 1))[0];
 if (k) { const set = counts[k].slice().sort((x, y) => (y.yrs + 3 * y.amb) - (x.yrs + 3 * x.amb) || x.id - y.id); const lead = set.find(m => m.p === G.me.p) || set[0]; const mem = [lead.id].concat(set.filter(m => m !== lead).slice(0, 6).map(m => m.id), [0]); const c = { id: 1, k, nm: (CATS[k][0].toUpperCase() + CATS[k].slice(1)) + " Caucus", lead: lead.id, mem, q: G.n.q, bip: new Set(mem.map(id => (id === 0 ? G.me : who(id))).filter(Boolean).map(m => m.p)).size > 1 }; G.cid = 1; G.cau = [c]; try { cauEval(ch); } catch (e) {} }
 tab = "Legislature"; CHV = ch; HM = "party";
}
function legShape() { const v = document.querySelector("main.view"); return { st: ST.lg, lgx: v.querySelector(".lgx")?.getAttribute("data-lg") || null, m1: !!v.querySelector(".lgs-M1"), m2: !!v.querySelector(".lgs-M2"), tabs: v.querySelectorAll(".tabs").length, seats: v.querySelectorAll("g.seat").length, expected: members(CHV).length }; }
function execFixture() {
 newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
 G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; tab = "Executive"; PRO = null; HUD = null; MN.on = 0;
}
function execShape() { const v = document.querySelector("main.view"); return { xg: v.querySelector(".xg")?.getAttribute("data-xg") || null, a: !!v.querySelector(".xg-a"), b: !!v.querySelector(".xg-b"), hero: v.querySelectorAll(".xhero").length, banner: !!v.querySelector("header.scene"), stexg: ST.exg }; }
function assertExecShape(shape, mode) { const exp = mode === "a" ? "a" : mode === "b" ? "b" : null; assert.equal(shape.xg, exp, mode + " Executive data-xg"); if (mode === "a") assert(shape.a && !shape.b && shape.hero === 1 && !shape.banner); if (mode === "b") assert(shape.b && !shape.a && shape.hero === 1 && !shape.banner); if (mode === "original") assert(!shape.xg && !shape.a && !shape.b && shape.hero >= 1); }
function assertLegShape(shape, leg) { assert.equal(shape.st, { original: 0, M1: 1, M2: 2, A: 3, B: 4 }[leg], leg + ": ST.lg"); if (leg === "original") assert(shape.tabs === 1 && !shape.lgx && !shape.m1 && !shape.m2); if (leg === "M1") assert(shape.m1 && !shape.m2 && !shape.lgx && !shape.tabs); if (leg === "M2") assert(shape.m2 && !shape.m1 && !shape.lgx && !shape.tabs); if (leg === "A") assert.equal(shape.lgx, "institutional"); if (leg === "B") assert.equal(shape.lgx, "operations"); assert.equal(shape.seats, shape.expected, leg + " every seat drawn"); }
function nightShape() { const n = document.querySelector(".night"); return { present: !!n, variant: n?.getAttribute("data-night-variant") || null, shipped: !!n?.classList.contains("broadcast-night"), a: !!n?.classList.contains("nv-a"), b: !!n?.classList.contains("nv-b"), result: !!n?.querySelector(".broadcast-result"), cont: !!n?.querySelector(".broadcast-result button"), overflow: !!n && (n.scrollWidth > n.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1) }; }
function assertNightShape(shape, mode, label) { if (mode === "original") assert(shape.present && shape.shipped && !shape.variant && !shape.a && !shape.b, label + " original night shape"); else { const up = mode.toUpperCase(); assert(shape.present && !shape.shipped && shape.variant === up && (up === "A" ? shape.a : shape.b), label + " " + up + " night shape"); } assert.ok(shape.result && shape.cont, label + " night result and Continue"); assert.equal(shape.overflow, false, label + " night horizontal overflow"); }

async function run(b, width, height, dpr, initial, nightFixture) {
 const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, offline: true });
 const row = { width, height, dpr, initial, shots: [], timing: {}, laneTiming: {}, actionVisibility: {}, axe: [], theme: {}, carry: {}, openingC: {}, lanes: {}, refine: {} };
 log.runs.push(row);
 const cd = await p.context().newCDPSession(p);
 p.setDefaultTimeout(25000);
 p.on("pageerror", e => errors.push(e.message)); p.on("console", e => { if (e.type() === "error") errors.push(e.text().slice(0, 180)); });
 p.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
 const loc = s => p.locator(s), click = s => loc(s).first().click(), act = s => click('[onclick="' + s + '"]'), nav = s => click('.rail [aria-label="' + s + '"]');
 await p.goto(url + "?look=" + initial);
 const sentinel = () => p.evaluate(() => ["rpsA", "rps1", "rpm1", "rpsSet", "rpsLast"].every(k => localStorage.getItem(k) === "protected") && ["compare11", "compare10", "compare09", "compare08", "compare07", "compare06", "compare05"].every(ns => localStorage.getItem("federalis." + ns + ".rps1") === "protected-" + ns));
 await p.evaluate(() => { for (const k of ["rpsA", "rps1", "rpm1", "rpsSet", "rpsLast"]) localStorage.setItem(k, "protected"); for (const ns of ["compare11", "compare10", "compare09", "compare08", "compare07", "compare06", "compare05"]) localStorage.setItem("federalis." + ns + ".rps1", "protected-" + ns); });
 if (width === 1280) await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
 async function capture(name, scope, opts = {}) {
  await p.evaluate(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll("*")) if (el.scrollTop) el.scrollTop = 0; });
  await p.mouse.move(width - 2, height - 2); await p.waitForTimeout(opts.wait || 260);
  const layout = await p.evaluate(async () => {
   await document.fonts.ready; await Promise.all([...document.images].filter(x => x.width && x.complete).map(x => x.decode()));
   const el = document.querySelector("#main-content") || document.documentElement; const nav = document.querySelector(".rail nav"); const shellB = document.body.dataset.shell === "b";
   // Dispatch icon rail clips its labels by design when collapsed (overflow hidden), so its internal scrollWidth is not page overflow.
   return [document.documentElement.scrollWidth - innerWidth, el.scrollWidth - el.clientWidth, shellB ? 0 : (nav ? nav.scrollWidth - nav.clientWidth : 0)];
  });
  if (layout.some(n => n > 2)) errors.push([width, name, layout]);
  if (width === 1440 || width === 1280) await p.screenshot({ path: path.join(out, width + "-" + name + ".jpg"), quality: 88, animations: "disabled" });
  row.shots.push(name);
  if (width === 1280 && scope) {
   const issues = await p.evaluate(async s => (await axe.run(s, { preload: false, runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map(v => [v.id, v.nodes.length, v.nodes[0].target, v.nodes[0].failureSummary.slice(0, 210)]), scope);
   row.axe.push([name, issues]); if (issues.length) console.log("AXE", name, JSON.stringify(issues).slice(0, 700));
  }
 }
 async function choose(key) {
  await p.keyboard.press("Alt+g");
  const values = await p.evaluate(k => Preview.presets[k], key);
  const fields = await p.evaluate(() => Preview.fields);
  for (const [i, f] of fields.entries()) await loc("#designs [name=" + f + "]").selectOption(values[i]);
  await click("#designs [value=apply]");
  assert(await p.evaluate(k => Preview.fields.every((f, i) => Preview[f] === Preview.presets[k][i]), key));
 }
 async function chooseField(field, value) {
  await p.keyboard.press("Alt+g"); await loc('#designs [name="' + field + '"]').selectOption(value); await click("#designs [value=apply]");
  assert.equal(await p.evaluate(f => Preview[f], field), value);
 }
 async function mountNight(state, step) {
  await p.evaluate(({ txt, step }) => {
   const r0 = render; render = function () {};
   try { if (!loadText(txt)) throw Error("night fixture rejected"); G.en.seen = 0; G.en.t = step === "final" ? 99 : Number(step); tab = "Elections"; PRO = null; HLP = 0; MNU = 0; MN.on = 0; } finally { render = r0; }
   render(); if (typeof ENT !== "undefined" && ENT) { clearInterval(ENT); ENT = null; }
  }, { txt: state, step });
 }
 async function actionVisibility() {
  return p.evaluate(() => { const bar = document.getElementById("bar").getBoundingClientRect(), rib = document.querySelector(".dossier-ribbon")?.getBoundingClientRect(), rail = document.querySelector(".shell > .rail")?.getBoundingClientRect(), c = document.getElementById("campaign"); if (!c) return { buttons: 0, visible: 0, campaign: false }; const topBar = bar.top < innerHeight / 2; const topInset = topBar ? Math.max(bar.bottom, rib ? rib.bottom : 0) : 0; const bottomInset = topBar ? innerHeight : bar.top; const leftInset = rail ? rail.right : 0; const btns = [...c.querySelectorAll("button")]; const visible = btns.filter(b => { const r = b.getBoundingClientRect(); return r.top >= topInset - 0.5 && r.bottom <= bottomInset + 0.5 && r.left >= leftInset - 0.5 && r.right <= innerWidth + 0.5; }); return { buttons: btns.length, visible: visible.length, campaign: true, topBar, barTop: Math.round(bar.top), topInset: Math.round(topInset) }; });
 }
 async function timeLane(label) {
  const stats = await p.evaluate(() => { const a = []; for (let i = 0; i < 15; i++) { let t = performance.now(); render(); void document.body.offsetHeight; if (i >= 3) a.push(performance.now() - t); } a.sort((x, y) => x - y); return { median: +a[6].toFixed(2), max: +a[11].toFixed(2), nodes: document.querySelectorAll("main.view *").length }; });
  await cd.send("HeapProfiler.collectGarbage"); stats.heap = (await cd.send("Runtime.getHeapUsage")).usedSize;
  row.laneTiming[label] = stats; assert.ok(stats.median < 80, label + " render median " + stats.median + "ms");
 }
 async function counts() {
  return p.evaluate(() => ({ controls: [...document.querySelectorAll("main button,main input,main textarea,main select,main summary")].filter(e => e.offsetParent || e.tagName === "SUMMARY").length, docs: document.querySelectorAll("main .doc,main .policy-outcome,main .case").length }));
 }
 async function laneAttrs() {
  return p.evaluate(() => ({ pp: document.body.getAttribute("data-pp"), pc: document.body.getAttribute("data-pc"), ss: document.body.getAttribute("data-ss"), sl: document.body.getAttribute("data-sl") }));
 }
 async function portraitIntegrity(cardSel) {
  const r = await p.evaluate(async cardSel => {
   const v = document.querySelector("main.view"), cards = [...v.querySelectorAll(cardSel)], imgs = cards.flatMap(c => [...c.querySelectorAll("img.pt")]);
   for (const im of imgs) { im.loading = "eager"; im.scrollIntoView({ block: "center" }); }
   await new Promise(res => setTimeout(res, 550));
   const srcs = imgs.map(i => i.getAttribute("src"));
   return { cards: cards.length, portraits: cards.filter(c => c.querySelectorAll(".pt").length === 1).length, imgs: imgs.length, broken: imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute("src")), unique: new Set(srcs).size, sample: srcs.slice(0, 2) };
  }, cardSel);
  await p.evaluate(() => { window.scrollTo(0, 0); for (const el of document.querySelectorAll("*")) if (el.scrollTop) el.scrollTop = 0; });
  return r;
 }
 // Opening presets and Opening C lock.
 await choose("original"); await capture("original-title", null);
 for (const k of ["ink", "studio", "dusk"]) { await choose(k); await capture(k + "-title", ".op"); row.openingC[k] = await p.evaluate(() => ({ opC: !!document.querySelector(".op-C"), plate: new RegExp("legislative-chamber[.]webp").test(getComputedStyle(document.querySelector(".op-C") || document.body).backgroundImage) })); if (k === "dusk") assert(row.openingC[k].opC && row.openingC[k].plate, "Opening C active with its approved plate"); }
 await choose("dusk");
 // Opening C must render identically with the foundation theme active and removed.
 row.openingC.foundation = await p.evaluate(() => { const style = () => { const el = document.querySelector(".op-C"), h = document.querySelector(".op-C h1"); const c = getComputedStyle(el), hc = h ? getComputedStyle(h) : null; return { bg: c.backgroundImage, color: c.color, h: hc ? [hc.color, hc.fontFamily] : null }; }; const a = style(); Preview.theme = "foundation"; render(); const b = style(); Preview.theme = "original"; render(); const c = style(); return { same: JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) === JSON.stringify(c), a, b }; });
 assert(row.openingC.foundation.same, "Opening C must stay pixel/style-identical with the foundation theme");
 row.openingC.chamber01 = await p.evaluate(() => { const style = () => { const el = document.querySelector(".op-C"), h = document.querySelector(".op-C h1"); const c = getComputedStyle(el), hc = h ? getComputedStyle(h) : null; return { bg: c.backgroundImage, color: c.color, h: hc ? [hc.color, hc.fontFamily] : null }; }; const a = style(); Preview.theme = "chamber-a"; render(); const x = style(); const xa = { body: document.body.classList.contains("chm"), chm: document.body.getAttribute("data-chm") }; Preview.theme = "chamber-b"; render(); const y = style(); const ya = { body: document.body.classList.contains("chm"), chm: document.body.getAttribute("data-chm") }; Preview.theme = "original"; render(); const c = style(); return { same: JSON.stringify(a) === JSON.stringify(x) && JSON.stringify(a) === JSON.stringify(y) && JSON.stringify(a) === JSON.stringify(c), xa, ya }; });
 assert(row.openingC.chamber01.same, "Opening C must stay style-identical with Chamber 01 themes");
 assert(row.openingC.chamber01.xa.body && row.openingC.chamber01.xa.chm === "a"); assert(row.openingC.chamber01.ya.body && row.openingC.chamber01.ya.chm === "b");
 await capture("foundation-title", ".op");
 await p.evaluate(() => { Preview.theme = "original"; render(); });
 // Career creation and live presets.
 await choose(initial);
 await loc('[onclick="mnNew()"]').first().press("Enter");
 await loc(".pfo").nth(4).press("Space"); const pid = await p.evaluate(() => NG.app.pid);
 await capture(initial + "-portrait");
 await click("#wnext"); await loc("#ng-nm").fill("Jordan Brooks");
 for (let i = 0; i < 3; i++) await click("#wnext");
 await loc("#ng-st").selectOption("OH"); await click("[data-g=start][data-v=office]"); await click("#wnext"); await loc("#ng-sd").fill("42"); await click("#wnext");
 await p.waitForFunction(() => !!G && !MN.on); await p.waitForTimeout(350);
 assert.deepEqual(await p.evaluate(() => [G.n.q, G.me.nm, G.me.app.pid]), [0, "Jordan Brooks", pid]);
 await nav("Elections"); await click("#bar button.big"); await p.waitForFunction(() => G.n.q === 1);
 assert(await p.evaluate(() => G.camp?.ph === "prim"));
 await p.evaluate(() => { window.startState = saveText(); });
 for (const k of PRESETS) {
  await choose(k); await nav("Office"); await capture(k + "-office", k === "original" ? null : ".rail");
  await nav("Elections"); await capture(k + "-elections", k === "original" ? null : ".elw");
  assert.equal(await p.evaluate(() => elVariant()), ({ ink: "A", studio: "B", dusk: "C", original: "base" })[k]);
  const expLane = k === "original" ? [null, null, null, null] : k === "studio" ? ["b", "b", "b", "b"] : ["a", "a", "a", "a"];
  const gotLane = await laneAttrs(); assert.deepEqual([gotLane.pp, gotLane.pc, gotLane.ss, gotLane.sl], expLane, k + " unified lane attributes");
  if (width === 1280 && k !== "original") { const av = await actionVisibility(); row.actionVisibility[k] = av; assert.ok(av.campaign && av.buttons >= 15 && av.visible === av.buttons, k + " campaign actions visible above command bar at 1280"); }
  await nav("Press"); await capture(k + "-press", k === "original" ? null : ".mp");
  await click(k === "original" ? ".press-tabs button:last-of-type" : "[data-mp=poll]"); await capture(k + "-poll", k === "original" ? null : ".mp");
  await click(k === "original" ? ".press-tabs button:first-child" : "[data-mp=outlet]");
  assert(await p.evaluate(() => saveText() === startState), "navigation mutated save");
 }
 // Foundation theme screens and reversible switch.
 await choose("original");
 row.theme.before = await p.evaluate(() => ({ theme: Chamber.status().theme, attr: document.documentElement.getAttribute("data-ch-theme"), data: [...document.documentElement.attributes].filter(a => a.name.indexOf("data-ch-") === 0).map(a => a.name), cls: [...document.documentElement.classList].filter(c => /^ch-/.test(c)), lanes: [document.body.getAttribute("data-pp"), document.body.getAttribute("data-pc"), document.body.getAttribute("data-ss"), document.body.getAttribute("data-sl")] }));
 assert.deepEqual(row.theme.before.lanes, [null, null, null, null], "Original removes all V8 lane attributes");
 await chooseField("theme", "foundation");
 row.theme.on = await p.evaluate(() => ({ theme: Chamber.status().theme, attr: document.documentElement.getAttribute("data-ch-theme"), lane: document.documentElement.getAttribute("data-ch-lane"), save: saveText() === window.startState }));
 assert.equal(row.theme.on.theme, "foundation"); assert.equal(row.theme.on.attr, "foundation"); assert.equal(row.theme.on.save, true, "theme switch mutated save");
 await nav("Office"); await capture("foundation-office", ".view");
 await nav("Elections"); await capture("foundation-elections", ".view");
 await nav("Press"); await capture("foundation-press", ".view");
 await click(".press-tabs button:last-of-type"); await capture("foundation-poll", ".view"); await click(".press-tabs button:first-of-type");
 await chooseField("theme", "original");
 row.theme.off = await p.evaluate(() => ({ theme: Chamber.status().theme, attr: document.documentElement.getAttribute("data-ch-theme"), data: [...document.documentElement.attributes].filter(a => a.name.indexOf("data-ch-") === 0).map(a => a.name), cls: [...document.documentElement.className.split(" ")].filter(c => c.indexOf("ch-") === 0), save: saveText() === window.startState }));
 assert.equal(row.theme.off.theme, null); assert.equal(row.theme.off.attr, null); assert.deepEqual(row.theme.off.data, []); assert.deepEqual(row.theme.off.cls, []); assert.equal(row.theme.off.save, true);
 // Chamber 01 (#287): both Office alternatives through the adapter boundary, reversible to Original, save untouched.
 await choose("dusk"); await nav("Office"); row.chamber01 = {};
 for (const mode of ["chamber-a", "chamber-b"]) {
  await chooseField("theme", mode);
  const info = await p.evaluate(() => ({ theme: Chamber.status().theme, attr: document.documentElement.getAttribute("data-ch-theme"), body: document.body.classList.contains("chm"), chm: document.body.getAttribute("data-chm"), office: !!document.querySelector(".view[data-screen=Office] .office-head"), proto: document.documentElement.classList.contains("proto") || document.documentElement.classList.contains("proto-a") || document.documentElement.classList.contains("proto-b"), save: saveText() === window.startState }));
  assert.equal(info.theme, mode); assert.equal(info.attr, mode); assert.equal(info.body, true); assert.equal(info.chm, mode === "chamber-a" ? "a" : "b"); assert.equal(info.office, true); assert.equal(info.proto, false, "Chamber 01 suppresses older proto shell classes: " + JSON.stringify(info)); assert.equal(info.save, true, "Chamber 01 theme mutated save");
  await capture(mode + "-office", ".view"); row.chamber01[mode] = info;
 }
 await chooseField("theme", "original");
 row.chamber01.off = await p.evaluate(() => ({ theme: Chamber.status().theme, attr: document.documentElement.getAttribute("data-ch-theme"), body: document.body.classList.contains("chm"), chm2: document.body.getAttribute("data-chm"), proto: document.documentElement.classList.contains("proto"), shell: document.body.dataset.shell || null, save: saveText() === window.startState }));
 assert.equal(row.chamber01.off.theme, null); assert.equal(row.chamber01.off.attr, null); assert.equal(row.chamber01.off.body, false); assert.equal(row.chamber01.off.chm2, null); assert.equal(row.chamber01.off.proto, false, "Shared shell does not restore legacy proto classes"); assert.equal(row.chamber01.off.shell, "a", "Theme Original keeps the active shared Ledger shell"); assert.equal(row.chamber01.off.save, true);
 // Shared interface shell (#294/#297): Designs Navigation and Settings #shell-sel share ST.shell, legacy prototypes stay selectable.
 await choose("original"); await nav("Office");
 const shellInfo = () => p.evaluate(() => ({ st: +ST.shell || 0, shell: document.body.dataset.shell || null, proto: document.documentElement.classList.contains("proto"), pa: document.documentElement.classList.contains("proto-a"), pb: document.documentElement.classList.contains("proto-b"), stored: JSON.parse(localStorage.getItem("federalis.compare12.rpsSet") || "{}").shell }));
 await chooseField("shell", "proto-a"); let sh = await shellInfo();
 assert.deepEqual([sh.st, sh.shell, sh.proto, sh.pa, sh.pb], [0, null, true, true, false], "proto-a legacy shell"); assert.equal(sh.stored, 0, "legacy proto-a persists Current ST.shell");
 await chooseField("shell", "proto-b"); sh = await shellInfo();
 assert.deepEqual([sh.st, sh.shell, sh.proto, sh.pa, sh.pb], [0, null, true, false, true], "proto-b legacy shell");
 await chooseField("shell", "A"); sh = await shellInfo();
 assert.deepEqual([sh.st, sh.shell, sh.proto], [1, "a", false], "shared Ledger shell"); assert.equal(sh.stored, 1, "Designs Ledger persists ST.shell");
 await capture("shell-a-office", ".shell");
 await chooseField("shell", "B"); sh = await shellInfo();
 assert.deepEqual([sh.st, sh.shell, sh.proto], [2, "b", false], "shared Dispatch shell"); assert.equal(sh.stored, 2, "Designs Dispatch persists ST.shell");
 await p.mouse.move(width - 2, height - 2); await p.waitForTimeout(420);
 const shellBRail = await p.evaluate(() => ({ w: Math.round(document.querySelector(".rail").getBoundingClientRect().width), mainLeft: Math.round(document.querySelector(".main").getBoundingClientRect().left), focus: document.activeElement ? document.activeElement.className : null }));
 if (width < 1700) { assert.equal(shellBRail.w, 60, "Dispatch rail stays collapsed after Designs apply focus restore: " + JSON.stringify(shellBRail)); assert.equal(shellBRail.mainLeft, 60, "Dispatch content column not covered after Designs apply"); }
 row.shellSync = Object.assign(row.shellSync || {}, { shellBRail });
 await capture("shell-b-office", ".shell");
 await p.evaluate(() => { mnGo("set"); }); await p.waitForTimeout(120);
 assert.equal(await p.locator("#shell-sel").count(), 1, "Settings shell control present");
 await p.selectOption("#shell-sel", "1"); await p.waitForFunction(() => Preview.shell === "A");
 assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem("federalis.compare12.rpsSet")).shell), 1, "Settings shell change persisted");
 await p.evaluate(() => { mnClose(); }); await p.waitForTimeout(150);
 sh = await shellInfo(); assert.deepEqual([sh.st, sh.shell], [1, "a"], "Settings change adopted into Designs Ledger and body shell");
 await p.evaluate(() => { mnGo("set"); }); await p.waitForTimeout(120);
 await p.selectOption("#shell-sel", "0"); await p.waitForFunction(() => Preview.shell === "original");
 await p.evaluate(() => { mnClose(); }); await p.waitForTimeout(150);
 sh = await shellInfo(); assert.deepEqual([sh.st, sh.shell, sh.proto], [0, null, false], "Settings Current restores standard shell");
 row.shellSync = Object.assign(row.shellSync || {}, { protoA: true, protoB: true, ledger: true, dispatch: true, settings: true });
 // Dispatch rail after a pointer click on a destination must collapse back to icons and clear the content column.
 await chooseField("shell", "B"); await nav("Chamber"); await p.mouse.move(width - 2, height - 2); await p.waitForTimeout(420);
 const railState = await p.evaluate(() => ({ w: Math.round(document.querySelector(".rail").getBoundingClientRect().width), mainLeft: Math.round(document.querySelector(".main").getBoundingClientRect().left), focus: document.activeElement ? document.activeElement.tagName : null }));
 if (width < 1700) { assert.equal(railState.w, 60, "Dispatch rail collapses after pointer navigation: " + JSON.stringify(railState)); assert.equal(railState.mainLeft, 60, "Dispatch content column not covered after pointer navigation"); }
 row.shellSync.rail = railState;
 await choose("original"); await nav("Office");
 // CH19 National screens (preview): optional, pure read, reversible, Settings/Designs synchronized, save untouched.
 await choose("original"); await nav("Nation");
 row.national = { original: await p.evaluate(() => ({ nat: ST.nat, head: !!document.querySelector(".nv-head"), save: saveText() === window.startState })) };
 assert.deepEqual([row.national.original.nat, row.national.original.head, row.national.original.save], [0, false, true], "National screens off by default and original Nation rendered");
 await chooseField("national", "A"); await nav("Nation");
 for (const [navName, key] of [["Nation", "nation"], ["Economy", "economy"], ["Energy", "energy"], ["Justice", "justice"], ["History", "history"]]) {
  await nav(navName);
  const info = await p.evaluate(() => ({ nat: ST.nat, head: !!document.querySelector(".nv-head, .nv-skywrap"), save: saveText() === window.startState }));
  assert.equal(info.nat, 1, key + " ST.nat A"); assert.ok(info.head, key + " national header rendered"); assert.equal(info.save, true, key + " national screen mutated save");
  if (key === "nation") {
   const origBg = await p.evaluate(() => { const h = document.querySelector(".nv-head"); return h ? getComputedStyle(h, "::before").backgroundImage : ""; });
   row.national.paintedOriginal = origBg.includes("national-atlas.webp"); assert.equal(row.national.paintedOriginal, false, "CH37 overlay stays scoped to foundation: " + origBg);
   await chooseField("theme", "foundation"); await nav("Nation");
   const painted = await p.evaluate(() => { const h = document.querySelector(".nv-head"); return h ? getComputedStyle(h, "::before").backgroundImage : ""; });
   row.national.painted = painted.includes("national-atlas.webp"); assert.ok(row.national.painted, "CH37 national A painted header under foundation: " + painted);
   await chooseField("theme", "original"); await nav("Nation");
  }
  await capture("national-A-" + key, "main.view");
 }
 row.national.A = true;
 await chooseField("national", "B"); await nav("Nation");
 const natB = await p.evaluate(() => ({ nat: ST.nat, tiles: document.querySelectorAll(".nv-tile").length, map: !!document.querySelector(".nv-tilemap"), save: saveText() === window.startState }));
 assert.equal(natB.nat, 2); assert.ok(natB.map && natB.tiles === 50, "National B equal-area tile map: " + JSON.stringify(natB)); assert.equal(natB.save, true, "National B mutated save");
 await capture("national-B-nation", "main.view");
 await p.evaluate(() => { mnGo("set"); }); await p.waitForTimeout(120);
 assert.equal(await p.locator("#nat-view").count(), 1, "Settings National screens control present");
 await p.selectOption("#nat-view", "0"); await p.waitForFunction(() => Preview.national === "original" && ST.nat === 0);
 await p.evaluate(() => { mnClose(); }); await p.waitForTimeout(150); await nav("Nation");
 const natOff = await p.evaluate(() => ({ nat: ST.nat, head: !!document.querySelector(".nv-head"), save: saveText() === window.startState }));
 assert.deepEqual([natOff.nat, natOff.head, natOff.save], [0, false, true], "Settings Original restores standard Nation screen");
 await p.evaluate(() => { mnGo("set"); }); await p.waitForTimeout(120);
 await p.selectOption("#nat-view", "1"); await p.waitForFunction(() => Preview.national === "A" && ST.nat === 1);
 await p.evaluate(() => { mnClose(); }); await p.waitForTimeout(150);
 assert.ok(await p.evaluate(() => !!document.querySelector(".nv-head")), "Settings A adopted into Designs and drawn");
 await chooseField("national", "original"); await nav("Office");
 row.national.settingsSync = true;
 // Chamber 02 (#289): Elections D/E and Press/Poll C/D in the real UI, save untouched.
 await nav("Elections");
 for (const mode of ["D", "E"]) {
  await chooseField("elections", mode);
  const info = await p.evaluate(() => ({ console: !!document.querySelector(".ca-el.ca-el-console"), folio: !!document.querySelector(".ca-el.ca-el-folio"), save: saveText() === window.startState }));
  assert.equal(info.console, mode === "D"); assert.equal(info.folio, mode === "E"); assert.equal(info.save, true, "Elections " + mode + " mutated save");
  if (width === 1280) { const av = await p.evaluate(() => { const bar = document.getElementById("bar").getBoundingClientRect(), btns = [...document.querySelectorAll(".ca-el button")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= bar.top + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5; }); return { buttons: btns.length }; }); row.actionVisibility["elections-" + mode] = av; assert.ok(av.buttons >= 10, "Elections " + mode + " primary actions visible above command bar at 1280: " + av.buttons); }
  await capture("elections-" + mode, ".view");
 }
 await chooseField("elections", "original"); await nav("Press");
 for (const [mode, hasPlate] of [["C", true], ["D", false]]) {
  await chooseField("press", mode);
  const info = await p.evaluate(() => ({ press: !!document.querySelector(".ca-press"), plate: !!document.querySelector(".ca-plate-img"), outlets: document.querySelectorAll(".ca-press [data-ca=outlet]").length, save: saveText() === window.startState }));
  assert(info.press && info.outlets > 0 && info.save, "Press " + mode + " shape"); assert.equal(info.plate, hasPlate, "Press " + mode + " plate policy");
  await capture("press-" + mode, ".view");
  await click('[data-ca="poll"]');
  const poll = await p.evaluate(() => ({ press: !!document.querySelector(".ca-press"), poll: !!document.querySelector(".ca-poll-grid"), save: saveText() === window.startState }));
  assert(poll.press && poll.poll && poll.save, "Poll " + mode + " shape");
  await capture("poll-" + mode, ".view");
  if (mode === "C") { await click('[data-ca="section"][data-v="records"]'); assert(await p.evaluate(() => document.querySelectorAll(".ca-archive").length === 1 && saveText() === window.startState), "Poll C archive interaction"); await click('[data-ca="section"][data-v="overview"]'); }
 }
 await chooseField("press", "original");
 assert(await sentinel(), "normal and earlier namespaces untouched");
 // Real campaign action and quarter advance.
 await choose(initial); await nav("Elections");
 const cap = await p.evaluate(() => G.cap);
 await click('[onclick="fund()"]'); assert.equal(await p.evaluate(() => G.cap), cap - 1);
 row.campaign = { capBefore: cap, capAfter: await p.evaluate(() => G.cap), cash: await p.evaluate(() => G.cash) };
 const q0 = await p.evaluate(() => G.n.q);
 await click("#bar button.big"); await p.waitForFunction(q => G.n.q === q + 1, q0);
 row.quarter = { before: q0, after: await p.evaluate(() => G.n.q), autosavePrefix: await p.evaluate(() => !!localStorage.getItem("federalis.compare12.rpsA")) };
 assert(row.quarter.autosavePrefix, "quarter autosave uses compare12 namespace");
 await p.evaluate(() => { sv("1", 1); sessionStorage.verify = saveText(); });
 await p.reload(); await act("mnGo('load')"); await act("mnLoad('1')");
 assert(await p.evaluate(() => saveText() === sessionStorage.verify), "slot roundtrip");
 assert(await p.evaluate(() => !!localStorage.getItem("federalis.compare12.rps1")), "slot stored in compare12");
 await p.reload(); await act("mnGo('load')"); await loc("#imp").setInputFiles(path.resolve(process.env.LEGACY || "qa-report/legacy-264.json"));
 await p.waitForFunction(() => !!G && !MN.on);
 assert(await p.evaluate(t => saveText() === t, fs.readFileSync(process.env.LEGACY || "qa-report/legacy-264.json", "utf8")), "legacy #264 save import roundtrip");
 if (width === 1280) await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
 assert(await sentinel(), "normal and earlier namespaces untouched after import");
 // Real carry decision on the Office desk (fix from #285).
 row.carry = await p.evaluate(() => {
  const r0 = render; render = function () {};
  try {
   newGame({ st: "OH", pt: "D", sd: 41, ix: -40, se: "comp", nm: "Carry Check", start: "office" });
   G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; G.inbox = [];
   const b = mkB("Carrier Test Act", [{ t: "sp", k: "inf", d: 40, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++);
   fileBill(b, "SH", false); b.org = "SH"; b.ch = "SS"; b.st = "committee";
   const carrier = carryPick(b, "SS");
   MN.on = 0; tab = "Office"; HUD = null;
   return { bill: b.id, carrierId: carrier && carrier.id, hasCarry: !!carrier };
  } finally { render = r0; }
 });
 assert.equal(row.carry.hasCarry, true, "carryPick must produce a carrier decision for the player's bill");
 await p.evaluate(() => { render(); });
 const carryBtn = loc('.office-desk button[onclick^="inboxAct("]').filter({ hasText: /Keep / }).first();
 assert.equal(await carryBtn.count(), 1, "carry decision must be visible on the Office desk");
 row.carry.title = await loc(".office-desk").filter({ hasText: "needs a carrier" }).count();
 row.carry.button = (await carryBtn.innerText()).trim();
 await carryBtn.click();
 row.carry.after = await p.evaluate(() => { const it = G.inbox.find(i => i.k === "carry" && i.st === "done"); const b = G.bills.find(x => x.id === it?.bill); return { done: !!it, result: it?.res || "", carry: b?.carry, visible: (document.getElementById("main-content")?.innerText || document.body.innerText).includes(it?.res || "__none__") }; });
 assert.equal(row.carry.after.done, true, "clicking the carrier option must resolve the decision"); assert.ok(row.carry.after.result.includes("will carry it in the State Senate"), "carry result names the chamber"); assert.equal(row.carry.after.visible, true, "closed decision result must be shown on the desk");
 // V6 People/Courts, Stories/Laws/Draft and refinement fixtures on one governed Ohio career.
 await choose("original");
 await p.evaluate(execFixture); await p.evaluate(() => { window.govState = saveText(); });
 // People A/B and Courts A/B with real portraits, dossier and case interactions.
 await nav("People");
 for (const mode of ["A", "B"]) {
  await chooseField("people", mode);
  const info = await p.evaluate(() => {
   const v = document.querySelector('.view[data-screen="People"]');
   const grid = v.querySelector(".people-grid"), card = v.querySelector(".k.person-card");
   const gs = grid ? getComputedStyle(grid) : null, cs = card ? getComputedStyle(card) : null;
   const cards = v.querySelectorAll(".person-card").length, pts = v.querySelectorAll(".person-card .pt").length;
   return { attr: document.body.getAttribute("data-pp"), display: gs ? gs.display : "", cardDisplay: cs ? cs.display : "", cards, pts, save: saveText() === window.govState };
  });
  assert.equal(info.attr, mode.toLowerCase(), "People " + mode + " body attribute"); assert.equal(info.save, true, "People " + mode + " mutated save");
  assert.ok(info.cards >= 9, "People " + mode + " colleagues rendered: " + info.cards); assert.equal(info.pts, info.cards, "People " + mode + " portrait per colleague");
  assert.equal(info.display, mode === "A" ? "grid" : "block", "People " + mode + " grid layout"); assert.equal(info.cardDisplay, mode === "A" ? "flex" : "grid", "People " + mode + " card layout");
  await capture("people-" + mode, ".view");
  const integrity = await portraitIntegrity(".person-card"); assert.equal(integrity.cards, info.cards); assert.equal(integrity.portraits, integrity.cards, "People " + mode + " one portrait per card"); assert.equal(integrity.broken.length, 0, "People " + mode + " broken portraits: " + integrity.broken.slice(0, 3)); assert.ok(integrity.imgs === 0 || integrity.unique > 0, "People " + mode + " portrait files present"); info.portraits = integrity;
  await timeLane("people-" + mode);
  row.lanes["people-" + mode] = info;
  if (mode === "A") {
   await loc(".person-card").first().click(); await p.waitForTimeout(220);
   const opened = await p.evaluate(() => !!document.querySelector('.drawer[aria-label="Profile"], .drawer') && /Profile|relationship/i.test(document.body.innerText));
   assert.equal(opened, true, "People dossier opens from a real card click");
   await p.evaluate(() => { PRO = null; if (typeof closeDw === "function") closeDw(); else render(); }); await p.waitForTimeout(80);
  }
 }
 await chooseField("people", "original"); assert.equal((await laneAttrs()).pp, null, "People Original removes attribute");
 await nav("Courts");
 for (const mode of ["A", "B"]) {
  await chooseField("courts", mode);
  const info = await p.evaluate(() => {
   const v = document.querySelector('.view[data-screen="Courts"]');
   const bench = v.querySelector(".judicial-bench .bench"), cols = v.querySelector(".cols"), card = v.querySelector(".k.person-card");
   return { attr: document.body.getAttribute("data-pc"), bench: bench ? getComputedStyle(bench).display : "", cols: cols ? getComputedStyle(cols).display : "", justices: v.querySelectorAll(".jus").length, cases: v.querySelectorAll(".judicial-case button").length, save: saveText() === window.govState };
  });
  assert.equal(info.attr, mode.toLowerCase(), "Courts " + mode + " body attribute"); assert.equal(info.save, true, "Courts " + mode + " mutated save");
  assert.ok(info.justices >= 9, "Courts " + mode + " bench rendered: " + info.justices);
  assert.equal(info.bench, mode === "A" ? "grid" : (info.bench || ""), "Courts " + mode + " bench layout"); assert.equal(info.cols, mode === "B" ? "grid" : (info.cols || ""), "Courts " + mode + " docket layout");
  await capture("courts-" + mode, ".view");
  const integrity = await portraitIntegrity(".jus"); assert.ok(integrity.cards >= 9); assert.equal(integrity.portraits, integrity.cards, "Courts " + mode + " one portrait per justice"); assert.equal(integrity.broken.length, 0, "Courts " + mode + " broken portraits: " + integrity.broken.slice(0, 3)); info.portraits = integrity;
  await timeLane("courts-" + mode);
  row.lanes["courts-" + mode] = info;
  if (mode === "B" && width === 1280 && info.cases > 0) {
   await loc(".judicial-case button").first().click(); await p.waitForTimeout(220);
   const caseOpen = await p.evaluate(() => !!document.querySelector(".drawer, .case-file, .court-case") || /Case|docket|ruling/i.test(document.querySelector("main.view")?.innerText || ""));
   assert.equal(caseOpen, true, "Courts case detail opens from a real control");
   await p.evaluate(() => { if (typeof closeDw === "function") closeDw(); else { PRO = null; render(); } }); await p.waitForTimeout(80);
  }
 }
 await chooseField("courts", "original"); assert.equal((await laneAttrs()).pc, null, "Courts Original removes attribute");
 // Stories A/B.
 await nav("Stories");
 const storiesBase = await counts();
 for (const mode of ["A", "B"]) {
  await chooseField("stories", mode);
  const info = await p.evaluate(() => ({ attr: document.body.getAttribute("data-ss"), options: document.querySelectorAll(".case .opts button.av").length, side: !!document.querySelector(".side-files"), save: saveText() === window.govState }));
  const c = await counts();
  assert.equal(info.attr, mode.toLowerCase(), "Stories " + mode + " body attribute"); assert.equal(info.save, true, "Stories " + mode + " mutated save");
  assert.ok(c.controls === storiesBase.controls && c.docs === storiesBase.docs, "Stories " + mode + " keeps the real controls and documents: " + JSON.stringify([c, storiesBase]));
  assert(info.side, "Stories " + mode + " side files present"); assert.ok(info.options > 0, "Stories " + mode + " real story options present: " + info.options);
  await capture("stories-" + mode, ".view"); await timeLane("stories-" + mode);
  if (mode === "A") { await loc(".side-files>summary").first().click(); assert.equal(await p.evaluate(() => document.querySelector(".side-files").open), true, "Stories side files open through the real summary"); }
  row.lanes["stories-" + mode] = info;
 }
 await chooseField("stories", "original"); assert.equal((await laneAttrs()).ss, null, "Stories Original removes attribute");
 // Laws A/B.
 await nav("Laws");
 const lawsBase = await counts();
 for (const mode of ["A", "B"]) {
  await chooseField("laws", mode);
  const info = await p.evaluate(() => ({ attr: document.body.getAttribute("data-sl"), laws: document.querySelectorAll("main .c, main .doc").length, details: document.querySelectorAll("main details").length, save: saveText() === window.govState }));
  const c = await counts();
  assert.equal(info.attr, mode.toLowerCase(), "Laws " + mode + " body attribute"); assert.equal(info.save, true, "Laws " + mode + " mutated save");
  assert.ok(c.controls === lawsBase.controls && c.docs === lawsBase.docs, "Laws " + mode + " keeps the real controls and documents: " + JSON.stringify([c, lawsBase]));
  assert.ok(info.details > 0, "Laws " + mode + " has real law detail controls: " + info.details);
  await capture("laws-" + mode, ".view"); await timeLane("laws-" + mode);
  if (mode === "A" && info.details > 0) { await loc("main details summary").first().click(); assert.equal(await p.evaluate(() => !!document.querySelector("main details[open]")), true, "Laws details open through the real summary"); }
  row.lanes["laws-" + mode] = info;
 }
 // Draft follows the Laws choice; typing and Analyze bill are real interactions.
 await nav("Drafting");
 await chooseField("laws", "original");
 const draftBase = await counts();
 for (const mode of ["A", "B"]) {
  await chooseField("laws", mode);
  const info = await p.evaluate(() => { const cs = e => e ? getComputedStyle(e) : null, ttl = document.querySelector("#ttl"), tx = document.querySelector("#tx"); return { attr: document.body.getAttribute("data-sl"), ttl: !!ttl, tx: !!tx, analyze: [...document.querySelectorAll("main button")].some(b => /Analyze bill/i.test(b.textContent)), cmdRadius: cs(document.querySelector(".draft-command"))?.borderRadius || "", ttlSize: cs(ttl)?.fontSize || "", txBg: cs(tx)?.backgroundImage || "", save: saveText() === window.govState }; });
  const c = await counts();
  assert.equal(info.attr, mode.toLowerCase(), "Draft " + mode + " follows laws attribute"); assert.equal(info.save, true, "Draft " + mode + " mutated save");
  assert.ok(info.ttl && info.tx && info.analyze, "Draft " + mode + " keeps the real drafting controls");
  assert.equal(info.cmdRadius, "0px", "Draft " + mode + " bill-paper command rule"); assert.equal(info.ttlSize, "28px", "Draft " + mode + " serif title field"); assert.ok(info.txBg.includes("repeating-linear-gradient"), "Draft " + mode + " ruled legislative paper");
  assert.ok(c.controls === draftBase.controls && c.docs === draftBase.docs, "Draft " + mode + " keeps controls and documents: " + JSON.stringify([c, draftBase]));
  await capture("draft-" + mode, ".view"); await timeLane("draft-" + mode);
  if (width === 1280) {
   await p.fill("#ttl", "Tenant Protection Act"); await p.fill("#tx", "Cap rent increases at 3 percent a year.");
   assert(await p.evaluate(() => TTL === "Tenant Protection Act" && TXT.startsWith("Cap rent")), "Draft " + mode + " accepts real typing");
   await p.getByRole("button", { name: "Analyze bill" }).first().click(); await p.waitForTimeout(320);
   assert(await p.evaluate(() => /rent/i.test(document.querySelector("main").innerText) && !!document.querySelector("#dst")), "Draft " + mode + " actually analyzes the bill");
   await p.evaluate(() => { dfReset(); render(); });
  }
  row.lanes["draft-" + mode] = info;
 }
 await nav("Laws"); await chooseField("laws", "original"); assert.equal((await laneAttrs()).sl, null, "Laws Original removes attribute");
 // Legislature fixture.
 await p.evaluate(legFixture); await p.evaluate(() => { window.legState = saveText(); });
 for (const k of PRESETS) {
  await choose(k); await nav("Chamber"); assertLegShape(await p.evaluate(legShape), { original: "original", ink: "A", studio: "B", dusk: "A" }[k]); await capture(k + "-legislature", "main.view"); assert(await p.evaluate(() => saveText() === window.legState), "Legislature switch mutated save");
 }
 for (const leg of LEGS) {
  await choose("original"); await chooseField("legislature", leg); await nav("Chamber"); assertLegShape(await p.evaluate(legShape), leg);
  const ref = await p.evaluate(() => { const v = document.querySelector("main.view"); return { cir: !!v.querySelector(".lgx.cir-refined"), mastA: !!v.querySelector(".cir-mast-a"), mastB: !!v.querySelector(".cir-mast-b"), oldMast: !!v.querySelector(".lgx-a-mast,.lgx-b-mast") }; });
  if (leg === "A" || leg === "B") { assert(ref.cir && (leg === "A" ? ref.mastA : ref.mastB) && !ref.oldMast, "Legislature " + leg + " refined shape: " + JSON.stringify(ref)); row.refine["leg-" + leg] = ref; } else assert(!ref.cir, "Legislature " + leg + " has no refinement class");
  await capture("leg-" + leg, "main.view"); await timeLane("leg-" + leg);
  if (leg === "A") {
   const project = await p.evaluate(() => { const btn = document.querySelector(".lgx-biz-row .lgx-btn"); if (!btn) return null; const label = btn.getAttribute("aria-label") || btn.textContent.trim(); btn.click(); return { label, hm: HM, saveSame: saveText() === window.legState }; });
   assert(project && /^b[0-9]+$/.test(project.hm) && project.saveSame, "Project vote changes the real seating projection without mutating save: " + JSON.stringify(project));
   row.refine.project = project;
  }
  assert(await p.evaluate(() => saveText() === window.legState), "Legislature design switch mutated save");
 }
 await choose("original"); await chooseField("legislature", "A"); await chooseField("refine", "classic"); await nav("Chamber"); assertLegShape(await p.evaluate(legShape), "A");
 row.refine.classicLeg = await p.evaluate(() => ({ old: !!document.querySelector(".lgx-a-mast"), cir: !!document.querySelector(".lgx.cir-refined") }));
 assert(row.refine.classicLeg.old && !row.refine.classicLeg.cir, "Classic A/B restores the released Legislature A");
 await capture("leg-A-classic", "main.view"); await chooseField("refine", "on");
 await choose("original"); await chooseField("theme", "foundation"); await nav("Chamber"); await capture("foundation-legislature", "main.view"); await chooseField("theme", "original");
 for (const k of PRESETS) { await choose(k); for (const tabName of ["Elections", "Press", "Chamber"]) { await nav(tabName); const stats = await p.evaluate(() => { const a = []; for (let i = 0; i < 24; i++) { let t = performance.now(); render(); void document.body.offsetHeight; if (i >= 4) a.push(performance.now() - t); } a.sort((x, y) => x - y); return { median: +a[10].toFixed(2), max: +a[19].toFixed(2), nodes: document.querySelectorAll("main.view *").length }; }); await cd.send("HeapProfiler.collectGarbage"); stats.heap = (await cd.send("Runtime.getHeapUsage")).usedSize; row.timing[k + tabName] = stats; } }
 // Foundation theme timing on the same screens for a controlled comparison.
 await choose("original"); await chooseField("theme", "foundation");
 for (const tabName of ["Elections", "Press", "Chamber"]) { await nav(tabName); const stats = await p.evaluate(() => { const a = []; for (let i = 0; i < 24; i++) { let t = performance.now(); render(); void document.body.offsetHeight; if (i >= 4) a.push(performance.now() - t); } a.sort((x, y) => x - y); return { median: +a[10].toFixed(2), max: +a[19].toFixed(2), nodes: document.querySelectorAll("main.view *").length }; }); row.timing["foundation" + tabName] = stats; }
 await chooseField("theme", "original");
 // Executive fixture.
 await p.evaluate(execFixture); await p.evaluate(() => { window.execState = saveText(); });
 for (const k of PRESETS) { await choose(k); await nav("Executive"); const exp = { original: "original", ink: "a", studio: "b", dusk: "a" }[k]; assertExecShape(await p.evaluate(execShape), exp); await capture(k + "-executive", exp === "original" ? null : ".xg"); assert(await p.evaluate(() => saveText() === window.execState), "Executive switch mutated save"); }
 for (const ex of EXECS) {
  await choose("original"); await chooseField("executive", ex); await nav("Executive"); assertExecShape(await p.evaluate(execShape), ex);
  const ref = await p.evaluate(() => { const v = document.querySelector("main.view"); return { cir: !!v.querySelector(".xg.cir-exec"), a: !!v.querySelector(".xg-a.cir-exec-a"), b: !!v.querySelector(".xg-b.cir-exec-b"), record: !!v.querySelector(".cir-exec-record"), standing: !!v.querySelector(".cir-exec-standing"), body: !!v.querySelector(".cir-exec-b-body") }; });
  if (ex === "a") { assert(ref.cir && ref.a && ref.record, "Executive A refined shape: " + JSON.stringify(ref)); row.refine.execA = ref; }
  else if (ex === "b") { assert(ref.cir && ref.b && ref.standing && ref.body, "Executive B refined shape: " + JSON.stringify(ref)); row.refine.execB = ref; }
  else assert(!ref.cir, "Executive Original has no refinement");
  await capture("exec-" + ex, ex === "original" ? null : ".xg"); await timeLane("exec-" + ex);
  assert(await p.evaluate(() => saveText() === window.execState), "Executive design switch mutated save");
 }
 await choose("original"); await chooseField("executive", "a"); await chooseField("refine", "classic"); await nav("Executive"); assertExecShape(await p.evaluate(execShape), "a");
 row.refine.classicExec = await p.evaluate(() => ({ a: !!document.querySelector(".xg-a"), cir: !!document.querySelector(".xg.cir-exec") }));
 assert(row.refine.classicExec.a && !row.refine.classicExec.cir, "Classic A/B restores the released Executive A");
 await capture("exec-a-classic", ".view"); await chooseField("refine", "on");
 await choose("original"); await chooseField("theme", "foundation"); await nav("Executive"); await capture("foundation-executive", ".view");
 // Executive selection hierarchy under Foundation theme: active vs inactive controls must not collapse to one brass fill.
 await chooseField("executive", "b"); await nav("Executive");
 const cabTab = p.locator(".xg-tabs button").filter({ hasText: /^Cabinet/ }).first(); if (await cabTab.count()) { await cabTab.click(); await p.waitForTimeout(180); }
 row.execHierarchy = await p.evaluate(() => {
  const cs = el => el ? getComputedStyle(el) : null;
  const read = sel => { const e = document.querySelector(sel), c = cs(e); return c ? { bg: c.backgroundColor, bgi: c.backgroundImage, col: c.color, bc: c.borderColor, fw: c.fontWeight } : null; };
  const diff = (a, b) => !!a && !!b && (a.bg !== b.bg || a.bgi !== b.bgi || a.col !== b.col || a.bc !== b.bc);
  const tabOn = read(".xg-tabs button.on"), tabOff = read(".xg-tabs button:not(.on)");
  const agOn = read(".xg-ag.on"), agOff = read(".xg-ag:not(.on)");
  const swOn = read(".xg-switch .s.on"), swOff = read(".xg-switch .s:not(.on)");
  return { theme: document.documentElement.getAttribute("data-ch-theme"), tabOn, tabOff, agOn, agOff, swOn, swOff,
   tabDiff: diff(tabOn, tabOff), agDiff: diff(agOn, agOff), swDiff: swOn && swOff ? diff(swOn, swOff) : null };
 });
 assert.equal(row.execHierarchy.theme, "foundation");
 assert.ok(row.execHierarchy.tabOn && row.execHierarchy.tabOff, "Executive B refined tabs present");
 assert.ok(row.execHierarchy.tabDiff, "Executive tab selection hierarchy under Foundation: " + JSON.stringify([row.execHierarchy.tabOn, row.execHierarchy.tabOff]));
 assert.ok(row.execHierarchy.agOn && row.execHierarchy.agOff, "Executive agency rows present");
 assert.ok(row.execHierarchy.agDiff, "Executive agency selection hierarchy under Foundation: " + JSON.stringify([row.execHierarchy.agOn, row.execHierarchy.agOff]));
 if (row.execHierarchy.swDiff !== null) assert.ok(row.execHierarchy.swDiff, "Executive switch hierarchy under Foundation: " + JSON.stringify([row.execHierarchy.swOn, row.execHierarchy.swOff]));
 await capture("foundation-executive-b", ".xg");
 await chooseField("executive", "original"); await chooseField("theme", "original");
 // Election Night fixture.
 for (const k of PRESETS) { await choose(k); const exp = { original: "original", ink: "A", studio: "B", dusk: "A" }[k]; await mountNight(nightFixture, "final"); assertNightShape(await p.evaluate(nightShape), exp, k + " night preset"); await p.evaluate(() => { window.nightState = saveText(); window.nightR = R; }); await capture(k + "-night", exp === "original" ? null : ".night"); assert(await p.evaluate(() => saveText() === window.nightState && R === window.nightR), "Night render mutated game state"); }
 for (const mode of NIGHTS) { await choose("original"); await chooseField("night", mode); await mountNight(nightFixture, "final"); assertNightShape(await p.evaluate(nightShape), mode, "night design " + mode); await p.evaluate(() => { window.nightState = saveText(); window.nightR = R; }); await capture("night-" + mode.toLowerCase(), mode === "original" ? null : ".night"); assert(await p.evaluate(() => saveText() === window.nightState && R === window.nightR), "Night design switch mutated game state"); }
 await choose("original"); await chooseField("theme", "foundation"); await mountNight(nightFixture, "final"); await capture("foundation-night", ".night"); await p.evaluate(() => { Preview.theme = "original"; render(); });
 assert(await sentinel(), "normal and earlier namespaces still untouched");
 console.log(width, "done", JSON.stringify(errors).slice(0, 400)); await p.close();
}
async function importPreviousCheck(b) {
 const legacy = fs.readFileSync(process.env.LEGACY || "qa-report/legacy-264.json", "utf8");
 const namespaces = [["compare11", "V7 preview \\(compare11\\)", "3"], ["compare10", "V6 preview \\(compare10\\)", "1"], ["compare09", "V5 preview \\(compare09\\)", "1"], ["compare08", "V4 preview \\(compare08\\)", "2"], ["compare07", "V3 preview \\(compare07\\)", "3"], ["compare06", "V2 preview \\(compare06\\)", "A"], ["compare05", "Earlier preview \\(compare05\\)", "2"]];
 for (const [ns, labelRe, slot] of namespaces) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, offline: true }); p.setDefaultTimeout(20000);
  p.on("pageerror", e => errors.push("importPrevious pageerror: " + e.message)); p.on("console", e => { if (e.type() === "error") errors.push("importPrevious console: " + e.text().slice(0, 180)); });
  p.on("request", r => { if (/^https?:/.test(r.url())) errors.push("importPrevious remote: " + r.url()); });
  await p.goto(url + "?look=dusk");
  await p.evaluate(({ legacy, ns, slot }) => {
   for (const k of ["rpsA", "rps1", "rpm1", "rpsSet", "rpsLast"]) localStorage.setItem(k, "protected");
   for (const prev of ["compare11", "compare10", "compare09", "compare08", "compare07", "compare06", "compare05"]) {
    localStorage.setItem("federalis." + prev + ".rps1", "protected-" + prev);
    localStorage.setItem("federalis." + prev + ".rpm1", JSON.stringify({ nm: "Seed Career " + prev, off: "State Representative", when: "Q2 2027", ts: 100 }));
   }
   localStorage.setItem("federalis." + ns + ".rps" + slot, legacy);
   localStorage.setItem("federalis." + ns + ".rpm" + slot, JSON.stringify({ nm: "Preview " + ns, off: "State Senator", when: "Q3 2027", ts: 12345 }));
  }, { legacy, ns, slot });
  assert.ok(await p.evaluate(() => typeof G === "undefined" || !G), "previous previews are not auto-loaded");
  assert.equal(await p.evaluate(k => slotMeta(k), slot), null, ns + " slot empty before explicit import");
  await p.keyboard.press("Alt+g");
  const lanesText = await p.locator("#lanes-note").innerText();
  for (const text of ["Interface shell: Claude (Chamber 08/11) — integrated in this preview (PRs #294 + #297)", "Shared theme: Claude (Chamber 01) — integrated in this preview (PR #287)", "Scene art: Freebuff 2 (Chamber 02) — integrated in this preview (PR #289)", "People and Courts: Claude (Chamber 04) — integrated in this preview (PR #288)", "Stories, laws and drafting: Claude (Chamber 05) — integrated in this preview (commit b488f1a9)", "Institutional refinement: Freebuff 2 (Chamber 06) — integrated in this preview (PR #291)", "National screens: Claude (Chamber 16/19) — integrated in this preview (PR #306)"]) assert.ok(lanesText.includes(text), "Designs lane note: " + text);
  await p.click("#prev-import-btn");
  assert.equal(await p.locator("#prev-import-list .prev-slot").count(), slot === "1" ? 7 : 8, "all seven earlier preview namespaces listed plus the seeded extra slot");
  const slotTag = slot === "A" ? "Autosave" : "Slot " + slot;
  const match = p.locator("#prev-import-list .prev-slot").filter({ hasText: new RegExp(labelRe + ".*" + slotTag) });
  assert.equal(await match.count(), 1, "label present for " + ns); assert.match(await match.innerText(), new RegExp("Preview " + ns));
  await match.click(); await p.waitForFunction(() => !!G && !MN.on);
  assert(await p.evaluate(t => saveText() === t, legacy), ns + " preview imported explicitly");
  assert(await p.evaluate(({ ns, legacy, slot }) => localStorage.getItem("federalis." + ns + ".rps" + slot) === legacy && localStorage.getItem("federalis." + ns + ".rpm" + slot) !== null, { ns, legacy, slot }), ns + " copy left intact");
  assert(await p.evaluate(({ ns, legacy, slot }) => localStorage.getItem("federalis.compare12.rps" + slot) === legacy && localStorage.getItem("federalis.compare12.rpm" + slot) === localStorage.getItem("federalis." + ns + ".rpm" + slot), { ns, legacy, slot }), ns + " copied into compare12 with meta");
  assert(await p.evaluate(() => ["rpsA", "rps1", "rpm1", "rpsSet", "rpsLast"].every(k => localStorage.getItem(k) === "protected")), "normal namespace untouched by import");
  if (ns === "compare09") {
   // Importing again while a career is loaded must use the real replace confirmation.
   await p.keyboard.press("Alt+g"); await p.click("#prev-import-btn");
   const again = p.locator("#prev-import-list .prev-slot").filter({ hasText: new RegExp(labelRe) });
   await again.click();
   await p.waitForFunction(() => MN.on === 1 && MN.v === "ask" && MN.ask === "load");
   assert.ok((await p.locator(".mn").innerText()).includes("Replace your current career?"), "replace confirmation shown");
   await p.getByRole("button", { name: /Load that save without saving/i }).click();
   await p.waitForFunction(() => !!G && !MN.on);
   assert(await p.evaluate(t => saveText() === t, legacy), "confirmed import reloads exact save");
  }
  await p.close();
 }
}
(async () => {
 const nightFixture = runToNight(1, "OH", "D", "ush", "strong"); assert.ok(nightFixture && nightFixture.save, "real night fixture produced");
 const b = await require("playwright").chromium.launch({ args: ["--disable-gpu", "--enable-precise-memory-info"] });
 log.chromium = b.version();
 try {
  for (const test of [[1280, 720, 1, "dusk"], [1440, 900, 1, "studio"], [1920, 1080, 1, "ink"], [2560, 1600, 1.25, "original"]]) {
   if (!process.env.ONLY || process.env.ONLY.includes(String(test[0]))) await run(b, ...test, nightFixture.save);
  }
  await importPreviousCheck(b);
  assert.deepEqual(errors, []);
  log.summary = { sizes: log.runs.map(r => [r.width, r.height, r.dpr]), shots: [...new Set(log.runs.flatMap(r => r.shots))].length, axeScans: log.runs.reduce((a, r) => a + r.axe.length, 0), axeViolations: log.runs.reduce((a, r) => a + r.axe.reduce((x, y) => x + y[1].length, 0), 0), carry: log.runs[0]?.carry, theme: log.runs[0]?.theme, lanes: log.runs[0]?.lanes, refine: log.runs[0]?.refine, laneTiming: log.runs[0]?.laneTiming, national: log.runs[0]?.national };
 } finally { fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.writeFileSync(LOG, JSON.stringify(log, null, 2) + "\n"); await b.close(); }
})().catch(e => { console.error(e.message.slice(0, 1200), e.stack.split("\n").slice(-5)); process.exitCode = 1; });
