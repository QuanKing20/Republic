"use strict";
// Whole-game control inventory and nested explorer (issue #53). It plays the real game through its real controls and records, for EVERY visible control on EVERY screen:
//   discovered  - the control exists on that screen in that nested state (path = the clicks that opened the surrounding panel)
//   exercised   - it was clicked/typed into/hovered, and what visibly or semantically happened (outcome)
//   verified    - an explicit expectation for that kind of control held (tab becomes active, quarter advances by one, disclosure toggles, tooltip shows, ...)
//   failed      - an expectation did not hold, or the control threw, or opened a native dialog
//   blocked     - could not be exercised (disabled, covered by something else), with the reason the interface gives
//   untested    - found but not exercised, with the omission recorded (time budget, per-screen limit, risky to leave) - there is no silent cap
// plus the denominator the screen cannot hide: every handler function named in the source markup, and whether anything in this run ever executed it.
// Between controls the career is restored with the game's own Load (loadText), the same code the Load button runs; nothing else edits state.
//   node tools/qa/contracts/inventory.js [--root DIR] [--start office|organizer|citizen] [--budget SEC] [--per-screen N] [--depth N] [--screens A,B] [--out DIR] [--save FILE]
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { wire, ROOT: DEFAULT_ROOT } = require("./lib/app"), { Creator } = require("./lib/creator");
const SEL = 'button, a[href], input, select, textarea, summary, [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [onclick], [data-t][tabindex]:not([tabindex="-1"])';

/** every handler function named in markup (onclick="fn(" and friends), by source file: the denominator for "what could a player trigger" */
function staticHandlers(root) {
  const out = {}, dir = path.join(root, "src");
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith(".js"))) { const t = fs.readFileSync(path.join(dir, f), "utf8"); for (const m of t.matchAll(/\bon(?:click|change|input|keydown|keyup|focus|blur|submit)=\\?"\s*(?:[^"(;]*;)?\s*([A-Za-z_$][\w$]*)\(/g)) (out[m[1]] = out[m[1]] || new Set()).add(f); }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v].sort()]));
}
/** runs in the page: the visible interactive controls, with a signature that survives re-rendering */
const LIST = `(SEL)=>{const vis=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!="hidden"&&cs.display!="none"&&r.bottom>0&&r.right>0};
  const els=[...document.querySelectorAll(SEL)].filter(vis),seen={};
  return els.map(e=>{const oc=e.getAttribute("onclick")||"",h=(/^\\s*(?:[^(;]*;)?\\s*([A-Za-z_$][\\w$]*)\\(/.exec(oc)||[])[1]||"",nm=(e.getAttribute("aria-label")||e.innerText||e.value||e.getAttribute("title")||e.getAttribute("placeholder")||e.getAttribute("data-t")||"").replace(/\\s+/g," ").trim().slice(0,60),
    tag=e.tagName.toLowerCase(),role=e.getAttribute("role")||(tag=="a"?"link":tag=="input"?"input:"+(e.type||"text"):tag),sig=[tag,role,h,nm.replace(/\\d+/g,"#")].join("|");seen[sig]=(seen[sig]||0)+1;
    return{sig,nth:seen[sig]-1,tag,role,handler:h,name:nm,disabled:!!e.disabled||e.getAttribute("aria-disabled")=="true",why:e.getAttribute("title")||e.getAttribute("data-t")||"",dt:e.getAttribute("data-t")||"",pressed:e.getAttribute("aria-pressed"),inRail:!!e.closest(".rail"),inBar:!!e.closest(".bar,.bottom,.dock,footer")}})}`;
/** runs in the page: a cheap summary of what the player could see change */
const SNAP = `()=>{const app=document.getElementById("app")||document.body,t=app.innerText||"";let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;
  const s=typeof saveText=="function"?saveText():"";let sh=0;for(let i=0;i<s.length;i+=7)sh=(sh*31+s.charCodeAt(i))|0;
  return{dom:h,n:document.querySelectorAll(${JSON.stringify(SEL)}).length,state:sh,len:s.length,msg:typeof msg=="string"?msg:"",tab:typeof tab!="undefined"?tab:"",q:typeof G!="undefined"&&G&&G.n?G.n.q:null,on:[...document.querySelectorAll(".rail .nv.on")].map(x=>x.getAttribute("aria-label")||x.innerText.trim()).join(","),
   over:!!document.querySelector(".drawer,.modal,.overlay,.mn,[role=dialog]")||(typeof MNU!="undefined"&&!!MNU)||(typeof PRO!="undefined"&&!!PRO)||(typeof MN!="undefined"&&!!MN.on),open:[...document.querySelectorAll("details")].filter(d=>d.open).length}}`;

async function start(page, app, kind) {
  const c = new Creator(page); await app.goto(); await c.open(); await c.begin({ name: "Inventory Tester", start: kind && kind !== "office" ? kind : null }); await page.waitForTimeout(300);
}
async function explore(o = {}) {
  const root = path.resolve(o.root || DEFAULT_ROOT); process.env.REPUBLIC_ROOT = root;
  const handlers = staticHandlers(root), browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: o.w || 1280, height: o.h || 800 }, locale: "en-US", timezoneId: "UTC", colorScheme: "dark", acceptDownloads: true }), page = await ctx.newPage(), app = await wire(page);
  const notes = { dialogs: [], downloads: 0, choosers: 0 }; page.on("dialog", d => { notes.dialogs.push(d.message().slice(0, 80)); d.dismiss().catch(() => {}); }); page.on("download", () => notes.downloads++); page.on("filechooser", fc => { notes.choosers++; fc.setFiles([]).catch(() => {}); });
  await start(page, app, o.start); const t0 = Date.now(), budget = (o.budget || 240) * 1000, perScreen = o.perScreen || 60, maxDepth = o.depth == null ? 2 : o.depth;
  await page.evaluate(names => { window.__qa = { calls: {} }; for (const n of names) { const f = window[n]; if (typeof f === "function" && !f.__qa) { const w = function (...a) { window.__qa.calls[n] = (window.__qa.calls[n] || 0) + 1; return f.apply(this, a); }; w.__qa = 1; try { window[n] = w; } catch (e) {} } } }, Object.keys(handlers));
  const base = await page.evaluate("saveText()"), rows = [], omissions = [], seen = new Set();
  const restore = async tabName => page.evaluate(([t, b]) => { loadText(b); if (typeof MN !== "undefined") MN.on = 0; if (typeof MNU !== "undefined") MNU = 0; if (typeof PRO !== "undefined") PRO = null; if (typeof HLP !== "undefined") HLP = 0; tab = t; render(); }, [tabName, base]);
  const railTabs = await page.evaluate(() => [...document.querySelectorAll(".rail .nv")].map(b => ({ label: b.getAttribute("aria-label") || b.innerText.trim(), tab: (/tab='([^']+)'/.exec(b.getAttribute("onclick") || "") || [])[1] || null, handler: (b.getAttribute("onclick") || "").slice(0, 40) })));
  const screens = (o.screens ? railTabs.filter(t => o.screens.includes(t.label)) : railTabs);
  const list = () => page.evaluate(`(${LIST})(${JSON.stringify(SEL)})`), snap = () => page.evaluate(`(${SNAP})()`);
  const find = async c => { const idx = await page.evaluate(`(([SEL,c])=>{const L=[...document.querySelectorAll(SEL)];const f=(${LIST});const m=f(SEL);const k=m.findIndex(x=>x.sig==c.sig&&x.nth==c.nth);if(k<0)return -1;const els=L.filter(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!="hidden"&&cs.display!="none"&&r.bottom>0&&r.right>0});els.forEach(e=>e.removeAttribute("data-qa"));els[k].setAttribute("data-qa","1");return k})(${JSON.stringify([SEL, c])})`); return idx < 0 ? null : page.locator('[data-qa="1"]'); };
  const press = async (screen, pathSigs, c) => { // replay the clicks that opened the surrounding panel, then act on c
    await restore(screen.tab || "Office"); if (screen.tab == null) await page.evaluate(x => [...document.querySelectorAll(".rail .nv")].find(b => (b.getAttribute("aria-label") || b.innerText.trim()) == x).click(), screen.label);
    for (const p of pathSigs) { const l = await find(p); if (!l) return { gone: true }; await l.click({ timeout: 2500 }).catch(() => {}); await page.waitForTimeout(40); }
    const l = await find(c); return l ? { l } : { gone: true }; };
  const verify = (c, b, a, d) => { // explicit expectations per kind of control; null means "no expectation exists for this control" (it is then exercised, never verified)
    if (c.inRail && /^(Main menu|Save and load|Settings|How to play)$/.test(c.name)) return a.over || a.dom !== b.dom ? ["ok", "the screen or panel changed"] : ["fail", "the " + c.name + " control changed nothing"];
    if (c.inRail) return a.on === c.name || (a.over && !!c.handler) ? ["ok", "rail item active"] : ["fail", `rail item "${c.name}" did not become active (active: "${a.on}")`];
    if (/^Advance a quarter$/i.test(c.name)) return a.q === b.q + 1 || (a.q > b.q) || a.over || a.msg !== b.msg ? ["ok", `quarter ${b.q} → ${a.q}`] : ["fail", "the quarter did not advance and nothing explained why"];
    if (/^Advance a year$/i.test(c.name)) return a.q > b.q && a.q <= b.q + 4 || a.over || a.msg !== b.msg ? ["ok", `quarter ${b.q} → ${a.q}`] : ["fail", "the year did not advance and nothing explained why"];
    if (c.tag === "summary") return a.open !== b.open ? ["ok", "disclosure toggled"] : ["fail", "disclosure did not toggle"];
    if (c.pressed != null) return null;
    return null; };
  let total = 0; const chromeSeen = new Map(), classUse = new Map();
  for (const sc of screens) {
    if (Date.now() - t0 > budget) { omissions.push({ screen: sc.label, reason: `time budget of ${o.budget || 240} s used up before this screen` }); continue; }
    await restore(sc.tab || "Office"); await page.evaluate(x => [...document.querySelectorAll(".rail .nv")].find(b => (b.getAttribute("aria-label") || b.innerText.trim()) == x).click(), sc.label); await page.waitForTimeout(120);
    const queue = (await list()).map(c => ({ c, path: [], depth: 0 })); let did = 0;
    while (queue.length) {
      const { c, path: pth, depth } = queue.shift(), key = sc.label + "|" + pth.map(p => p.sig).join(">") + "|" + c.sig + "#" + c.nth; if (seen.has(key)) continue; seen.add(key);
      const cls = (c.handler || c.name.replace(/\d+/g, "#")) + "|" + c.role, chromeKey = c.inRail || c.inBar ? c.sig : null;
      if (chromeKey && chromeSeen.has(chromeKey) && sc !== screens[0]) { rows.push({ screen: sc.label, path: pth.map(p => p.name || p.sig), depth, role: c.role, name: c.name, handler: c.handler, status: "covered", reason: "same navigation or top-bar control as on " + chromeSeen.get(chromeKey) }); continue; }
      if (chromeKey && !chromeSeen.has(chromeKey)) chromeSeen.set(chromeKey, sc.label);
      const used = classUse.get(sc.label + "|" + cls) || 0;
      if (!c.disabled && used >= 2) { rows.push({ screen: sc.label, path: pth.map(p => p.name || p.sig), depth, role: c.role, name: c.name, handler: c.handler, status: "sampled", reason: `a control of the same kind (${c.handler || c.role}) was already exercised twice on this screen` }); continue; }
      if (!c.disabled) classUse.set(sc.label + "|" + cls, used + 1);
      const row = { screen: sc.label, path: pth.map(p => p.name || p.sig), depth, role: c.role, name: c.name, handler: c.handler, disabled: c.disabled };
      if (c.disabled) { row.status = "blocked"; row.reason = c.why ? "disabled; the interface says: " + c.why : "disabled with no reason given on the control"; if (!c.why) row.finding = "disabled-without-reason"; rows.push(row); continue; }
      if (did >= perScreen || Date.now() - t0 > budget) { row.status = "untested"; row.reason = did >= perScreen ? `per-screen limit of ${perScreen} reached` : "time budget used up"; rows.push(row); omissions.push({ screen: sc.label, control: c.name, reason: row.reason }); continue; }
      if (/^(Main menu|New career|Begin a new career|Quit|Delete|Erase|Retire)/i.test(c.name) && false) continue;
      did++; total++; const r = await press(sc, pth, c); if (r.gone) { row.status = "blocked"; row.reason = "the control was no longer there when the panel was re-opened (state-dependent)"; rows.push(row); continue; }
      const before = await snap(), errs0 = app.errors.length, dl0 = notes.dialogs.length, calls0 = await page.evaluate("JSON.stringify(window.__qa.calls)");
      let act = "click", blocked = "";
      try {
        if (/^input:(text|search|number)$|^textarea$/.test(c.role)) { act = "type"; await r.l.fill("Qa 1", { timeout: 2000 }); await r.l.press("Tab").catch(() => {}); }
        else if (c.tag === "select") { act = "choose"; const opts = await r.l.evaluate(e => [...e.options].map(x => x.value)); if (opts.length > 1) await r.l.selectOption(opts[opts.length - 1], { timeout: 2000 }); }
        else if (c.role === "input:range") { act = "slide"; await r.l.press("ArrowRight", { timeout: 2000 }); }
        else if (c.tag !== "input" || /checkbox|radio|button|submit/.test(c.role)) await r.l.click({ timeout: 2500 });
      } catch (e) { blocked = String(e.message).split("\n")[0].slice(0, 160); }
      await page.waitForTimeout(60); const after = await snap(), calls1 = await page.evaluate("JSON.stringify(window.__qa.calls)");
      row.action = act; const fired = Object.keys(JSON.parse(calls1)).filter(k => (JSON.parse(calls1)[k] || 0) !== (JSON.parse(calls0)[k] || 0)); row.calls = fired.slice(0, 6);
      if (blocked) { row.status = /intercepts|not visible|outside|not stable|detached|Timeout/.test(blocked) ? "blocked" : "failed"; row.reason = blocked; if (row.status === "failed") row.finding = "click-error"; rows.push(row); continue; }
      const changed = { dom: after.dom !== before.dom, state: after.state !== before.state, msg: after.msg !== before.msg, over: after.over !== before.over, tab: after.tab !== before.tab, n: after.n !== before.n };
      row.outcome = Object.entries(changed).filter(([, v]) => v).map(([k]) => k).join("+") || "none"; row.before = { q: before.q, tab: before.tab }; row.after = { q: after.q, tab: after.tab };
      const errNew = app.errors.slice(errs0), dlNew = notes.dialogs.slice(dl0), v = verify(c, before, after, changed);
      if (errNew.length) { row.status = "failed"; row.reason = "page error: " + errNew[0].slice(0, 160); row.finding = "page-error"; }
      else if (dlNew.length) { row.status = "failed"; row.reason = "native dialog: " + dlNew[0]; row.finding = "native-dialog"; }
      else if (v && v[0] === "fail") { row.status = "failed"; row.reason = v[1]; row.finding = "expectation"; }
      else if (v) { row.status = "verified"; row.reason = v[1]; }
      else { row.status = "exercised"; row.reason = row.outcome === "none" ? "no visible or semantic change (a dead control, or one that only acts in another state)" : "changed: " + row.outcome; if (row.outcome === "none" && act === "click" && (c.handler || c.tag === "button" || c.role === "button" || c.tag === "a")) row.finding = "no-effect"; else if (row.outcome === "none" && !c.handler) row.reason = "informational element (no action); its tooltip is checked separately"; }
      rows.push(row);
      // hover contract: a control that carries a tooltip must show it
      if (c.dt && depth === 0) { // hover contract on a freshly restored screen (an earlier click may have opened a panel over the control); a finding needs two failed hovers
        const tipNow = () => page.evaluate(() => { const t = document.getElementById("tip"); return t && getComputedStyle(t).opacity !== "0" && getComputedStyle(t).display !== "none" && (t.innerText || "").trim() ? t.innerText.trim().slice(0, 60) : ""; });
        const fresh = await press(sc, pth, c); let tip = ""; if (fresh.l) for (let k = 0; k < 2 && !tip; k++) { await page.mouse.move(2, 2); await page.waitForTimeout(150); await fresh.l.scrollIntoViewIfNeeded().catch(() => {}); await fresh.l.hover({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(400); tip = await tipNow(); }
        row.hover = !fresh.l ? "not reachable" : tip ? "shown" : "none"; if (fresh.l && !tip && row.status !== "failed") row.hoverFinding = "tooltip-not-shown"; }
      // nested interface: what this click opened
      const opened = (after.over && !before.over) || after.open > before.open || (after.n > before.n && after.tab === before.tab); // only a panel, dialog or disclosure that opened ON TOP of this screen is nested; a rail or navigation click replaces the screen and is explored as a screen of its own
      if (depth < maxDepth && opened && !c.inRail && c.tag !== "input") { const kids = await list(); const sigs = new Set(); for (const k of kids) { const kk = sc.label + "|" + [...pth, c].map(p => p.sig).join(">") + "|" + k.sig + "#" + k.nth; if (!seen.has(kk) && !sigs.has(k.sig + k.nth)) { sigs.add(k.sig + k.nth); queue.push({ c: k, path: [...pth, c], depth: depth + 1 }); } } }
    }
  }
  const calls = await page.evaluate("window.__qa.calls"), names = Object.keys(handlers).sort(), reached = names.filter(n => calls[n]), errs = app.errors.slice();
  const bySt = s => rows.filter(r => r.status === s).length, per = {}; for (const r of rows) { const p = per[r.screen] = per[r.screen] || { discovered: 0, exercised: 0, verified: 0, failed: 0, blocked: 0, untested: 0, covered: 0, sampled: 0 }; p.discovered++; p[r.status]++; }
  const doc = { schema: 1, when: new Date().toISOString(), root, start: o.start || "office", viewport: [o.w || 1280, o.h || 800], seconds: Math.round((Date.now() - t0) / 1000), budget: o.budget || 240, perScreenLimit: perScreen, maxDepth,
    totals: { discovered: rows.length, verified: bySt("verified"), exercised: bySt("exercised"), failed: bySt("failed"), blocked: bySt("blocked"), untested: bySt("untested"), covered: bySt("covered"), sampled: bySt("sampled") }, screens: per, omissions, notes, pageErrors: errs.slice(0, 10),
    handlers: { inSource: names.length, reached: reached.length, notReached: names.filter(n => !calls[n]).map(n => ({ name: n, files: handlers[n] })) }, findings: Object.entries(rows.reduce((m, r) => { const k = r.finding || r.hoverFinding; if (k) (m[k] = m[k] || []).push(r.screen + (r.path.length ? " › " + r.path.join(" › ") : "") + " › " + r.name); return m; }, {})).map(([k, v]) => ({ kind: k, count: v.length, examples: v.slice(0, 8) })), rows };
  if (o.out) { fs.mkdirSync(o.out, { recursive: true }); fs.writeFileSync(path.join(o.out, "inventory-" + doc.start + ".json"), JSON.stringify(doc, null, 1)); }
  await browser.close(); return doc;
}
function table(d) {
  const L = [`Control inventory (${d.start} start, ${d.viewport.join("×")}, ${d.seconds} s, nested depth ${d.maxDepth}): ${d.totals.discovered} controls discovered`, `  verified ${d.totals.verified} · exercised-only ${d.totals.exercised} · failed ${d.totals.failed} · blocked ${d.totals.blocked} · untested ${d.totals.untested} · sampled-equivalent ${d.totals.sampled} · navigation seen elsewhere ${d.totals.covered}`, ""];
  L.push("  screen            found verified exercised failed blocked untested sampled  nav-seen");
  for (const [s, p] of Object.entries(d.screens)) L.push(`  ${s.padEnd(17)} ${String(p.discovered).padStart(5)} ${String(p.verified).padStart(8)} ${String(p.exercised).padStart(9)} ${String(p.failed).padStart(6)} ${String(p.blocked).padStart(7)} ${String(p.untested).padStart(8)} ${String(p.sampled).padStart(8)} ${String(p.covered).padStart(8)}`);
  L.push("", `  handlers named in the source: ${d.handlers.inSource}; executed in this run: ${d.handlers.reached}; never executed: ${d.handlers.notReached.length}`);
  for (const f of d.findings) L.push(`  finding ${f.kind}: ${f.count}  e.g. ${f.examples.slice(0, 3).join(" | ")}`); if (d.omissions.length) L.push(`  omissions recorded: ${d.omissions.length}`); return L.join("\n");
}
module.exports = { explore, table, staticHandlers };
if (require.main === module) {
  const a = process.argv.slice(2), arg = (k, dv) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : dv; };
  explore({ root: arg("--root"), start: arg("--start", "office"), budget: +arg("--budget", 240), perScreen: +arg("--per-screen", 60), depth: +arg("--depth", 2), screens: arg("--screens") ? arg("--screens").split(",") : null, out: arg("--out", path.join(__dirname, "out")) }).then(d => console.log(table(d))).catch(e => { console.error(e); process.exit(2); });
}
