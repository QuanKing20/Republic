"use strict";
// CH67 verification (real browser, real controls). Usage: [AXE=path/axe.min.js] node tools/qa/ch67/verify.cjs [out.json] [shotsDir]
// Needs dist/ChamberV844 (original) and the CH67 build (CH67_GAME, default dist/ChamberV846/Game; CH68 uses dist/ChamberV847/Game). Three seeds; sparse and populated; four desktop sizes.
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const fx = require("../ch63/fixture.cjs");
const out = process.argv[2] || "docs/ch67/verify.json", shots = process.argv[3] || "";
const axeSrc = process.env.AXE ? fs.readFileSync(process.env.AXE, "utf8") : null;
const R44 = path.resolve("dist/ChamberV844/Game"), R45 = process.env.CH67_GAME ? path.resolve(process.env.CH67_GAME) : path.resolve("dist/ChamberV846/Game");
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]], SEEDS = [5, 11, 23];
const NEWG = seed => `newGame({st:"OH",pt:"D",sd:${seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];`;
const SPARSE = seed => NEWG(seed) + `MN.on=0;PRO=null;tab="Office";render();`;
const MID = seed => NEWG(seed) + `for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`;
const CAT = { sparse: SPARSE, mid: MID, lawsparse: s => fx.boot("legislator", false).replace("sd:5", "sd:" + s), lawdense: s => fx.boot("governor", true).replace("sd:5", "sd:" + s) };
const TRANS = seed => `newGame({st:"OH",pt:"D",sd:${seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];
for(let i=0;i<4;i++){tick(1);G.inbox=[]}G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;Preview.theme="foundation";
window.T={s:G.S[G.home],law:t=>T.s.laws.find(l=>l.title===t),mk:(t,P,dl)=>enact(T.s,{p:P,dl:dl||0},t,G.n.q),adv:n=>{for(let i=0;i<n;i++){tick(1);G.inbox=[];G.en=null}},
 sue:L=>ctFile({src:"law",lv:"S",t:L.title,refs:[[T.s.id,L.id]],P:L.items.map(i=>i.p),pl:"state"})};`;
const J = (k, d, extra) => JSON.stringify({ t: "jus", k, d, ...(extra || {}) });
// Independent expectation of a provision's label from engine rows alone (written separately from the CH52 classifier the overlay uses).
const expectLab = (L, it) => {
  if (it.st === "active") return "In force"; if (it.st === "pending") return "Scheduled"; if (it.st === "enj") return "Suspended"; if (it.st === "done") return "Carried out";
  const rep = L.st === "repealed" || it.rep;
  if (it.st === "void") return rep ? "Repealed" : (it.blk || []).some(b => b.m === "void") ? "Struck down" : "Unresolved";
  if (it.st === "ended") return rep ? "Repealed" : "Expired or ended"; return "Unresolved";
};
const LABS = ["In force", "Scheduled", "Suspended", "Struck down", "Repealed", "Expired or ended", "Carried out", "Unresolved"];
const open = async (b, root, w, h, q, boot) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto("file://" + root + "/index.html?look=dusk&theme=foundation&" + q); await p.waitForTimeout(250);
  await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), boot); await p.waitForTimeout(150); return p;
};
const show = async (p, t) => { await p.evaluate(t => { tab = t; render(); }, t); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(450); await settle(p); };
// stable image state: every <img> and CSS background image in the page has loaded (bounded wait), then one more frame
const settle = p => p.evaluate(async () => { const urls = [...document.querySelectorAll("*")].map(e => (getComputedStyle(e).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1]).filter(Boolean);
  const imgs = [...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })), bgs = urls.map(u => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = u; }));
  await Promise.race([Promise.all([...imgs, ...bgs]), new Promise(r => setTimeout(r, 3000))]); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
const setV = (p, s, l) => p.evaluate(([s, l]) => { CH67.setStories(s); CH67.setLaws(l); }, [s, l]);
const hashG = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + R; });
const mainText = p => p.evaluate(() => document.querySelector("#main-content").innerText.replace(/\s+/g, " ").trim());
// laws as the engine has them (independent of the overlay)
const engineLaws = p => p.evaluate(() => [...G.S[G.home].laws].reverse().map(l => ({ id: l.id, title: l.title, st: l.st, items: l.items.map(i => ({ st: i.st, rep: i.rep || 0, blk: (i.blk || []).map(x => ({ m: x.m })) })) })));
const expCounts = laws => { const c = Object.fromEntries(LABS.map(k => [k, 0])); let mixed = 0; for (const l of laws) { const set = new Set(l.items.map(i => expectLab(l, i))); if (l.st === "repealed") set.add("Repealed"); for (const k of set) c[k]++; if (set.size > 1) mixed++; } return { ...c, "All laws": laws.length, Mixed: mixed }; };
async function readLaws(p) {
  return p.evaluate(() => {
    const ws = document.querySelector(".ch67-ws"); if (!ws) return null;
    const chips = Object.fromEntries([...ws.querySelectorAll(".ch67-fc")].map(b => [b.querySelector("span").textContent, +b.querySelector("b").textContent]));
    const rows = [...ws.querySelectorAll("[data-law]")].map(r => ({ id: r.dataset.law, title: (r.querySelector(".ch67-t") || {}).textContent, chips: [...r.querySelectorAll(r.matches("details") ? "summary .ch67-chip" : ".ch67-chip")].map(c => c.textContent), hidden: r.hidden }));
    return { chips, rows, count: (ws.querySelector(".ch67-count") || {}).textContent };
  });
}
(async () => {
  const b = await chromium.launch(), R = { schema: "federalis-ch67-verify/1", defaultOff: [], parity: [], laws: [], lawsSearch: [], stories: [], actions: [], transitions: [], sizes: [], keyboard: [], axe: [], emptyStates: [], failures: [], errors: 0, shots: 0 };
  const ONLY = process.env.ONLY || "", doChecks = ONLY !== "shots", doShots = ONLY !== "checks";
  const fail = (what, d) => R.failures.push({ what, ...d });
  // ---------- default off, parity, laws classification, search/filter, stories contents (3 seeds, sparse and populated)
  if (doChecks) for (const seed of SEEDS) for (const [kind, boot] of Object.entries(CAT)) {
    const o = await open(b, R44, 1440, 900, "", boot(seed)), n = await open(b, R45, 1440, 900, "", boot(seed)), tag = `s${seed}-${kind}`;
    for (const t of ["Stories", "Laws"]) {
      await show(o, t); await show(n, t);
      const same = (await mainText(o)) === (await mainText(n)); R.defaultOff.push({ tag, tab: t, sameText: same }); if (!same) fail("default-off text differs", { tag, t });
    }
    const base = await hashG(n);
    for (const [s, l] of [["A", "A"], ["B", "B"], ["", ""]]) for (const t of ["Stories", "Laws"]) {
      await setV(n, s, l); await show(n, t); const h = await hashG(n); R.parity.push({ tag, tab: t, mode: s || "off", same: h === base }); if (h !== base) fail("state/RNG changed", { tag, t, mode: s });
    }
    // Laws classification, search, filter, selection, in both variants
    const laws = await engineLaws(n), want = expCounts(laws);
    for (const v of ["A", "B"]) {
      await setV(n, "", v); await show(n, "Laws"); const r = await readLaws(n);
      if (!laws.length) { const t = await mainText(n); const ok = /The lawbook is empty/.test(t) && /bills? (is|are) before the legislature/.test(t); R.emptyStates.push({ tag, variant: v, tab: "Laws", ok }); if (!ok) fail("laws empty state", { tag, v }); continue; }
      if (!r) { fail("laws workspace missing", { tag, v }); continue; }
      for (const [k, c] of Object.entries(want)) if (r.chips[k] !== c) fail("chip count", { tag, v, k, shown: r.chips[k], expected: c });
      if (r.rows.length !== laws.length) fail("row count", { tag, v, shown: r.rows.length, expected: laws.length });
      for (const row of r.rows) { const L = laws.find(l => String(l.id) === row.id), set = new Set(L.items.map(i => expectLab(L, i))); if (L.st === "repealed") set.add("Repealed");
        const shown = new Set(row.chips); for (const k of set) if (!shown.has(k)) fail("row status missing", { tag, v, law: L.title, k }); for (const k of shown) if (!set.has(k) && k !== "No provisions") fail("row status extra", { tag, v, law: L.title, k }); }
      // selection / expansion shows that law's provisions with the independent per-provision label
      const some = laws.slice(0, 3);
      for (const L of some) {
        const sel = v === "A" ? `button[data-law="${L.id}"]` : `details[data-law="${L.id}"] > summary`; await n.click(sel); await n.waitForTimeout(120);
        const got = await n.evaluate(([id, v]) => { const root = v === "A" ? document.querySelector(`.ch67-detail[data-id="${id}"]`) : document.querySelector(`details[data-law="${id}"]`); return root && !root.hidden ? { open: v === "A" ? true : root.open, provs: [...root.querySelectorAll(".ch67-prov > .ch67-ptop .ch67-chip")].map(c => c.textContent), head: (root.querySelector("h2") || {}).textContent || "" } : null; }, [L.id, v]);
        const exp = L.items.map(i => expectLab(L, i));
        if (!got || !got.open || JSON.stringify(got.provs) !== JSON.stringify(exp)) fail("provision labels", { tag, v, law: L.title, got: got && got.provs, exp });
        if (v === "A" && got && got.head !== L.title) fail("detail heading", { tag, v, law: L.title, head: got.head });
      }
      // search: typing updates in place (same input node, no re-render), exact title finds the law, gibberish finds none, clear restores
      await n.evaluate(() => { const i = document.getElementById("ch67-q"); i.__mark = 1; window.__renders = 0; const o = window.render; window.render = function () { window.__renders++; return o.apply(this, arguments); }; });
      await n.fill("#ch67-q", laws[0].title); await n.waitForTimeout(120);
      let rr = await readLaws(n), vis = rr.rows.filter(x => !x.hidden); const expVis = laws.filter(l => (l.title.toLowerCase()).includes(laws[0].title.toLowerCase())).length;
      const same2 = await n.evaluate(() => ({ mark: document.getElementById("ch67-q").__mark, renders: window.__renders }));
      if (vis.length !== expVis || !vis.some(x => (x.title || "").startsWith(laws[0].title)) || same2.mark !== 1 || same2.renders !== 0) fail("search by title", { tag, v, vis: vis.length, expVis, same2 });
      await n.fill("#ch67-q", "zzqxj"); await n.waitForTimeout(100); rr = await readLaws(n); if (rr.rows.some(x => !x.hidden)) fail("search gibberish shows rows", { tag, v });
      const noneShown = await n.evaluate(() => { const e = document.querySelector(".ch67-none"); return !!e && !e.hidden; }); if (!noneShown) fail("no-match message missing", { tag, v });
      await n.fill("#ch67-q", ""); await n.waitForTimeout(100); rr = await readLaws(n); if (rr.rows.some(x => x.hidden)) fail("clearing search leaves hidden rows", { tag, v });
      // status filter shows exactly the laws with that status; click again clears
      for (const k of LABS) if (want[k]) {
        await n.click(`.ch67-fc[data-f="${{ "In force": "inforce", "Scheduled": "sched", "Suspended": "susp", "Struck down": "struck", "Repealed": "repealed", "Expired or ended": "ended", "Carried out": "carried", "Unresolved": "unres" }[k]}"]`); await n.waitForTimeout(100);
        rr = await readLaws(n); const shown = rr.rows.filter(x => !x.hidden).length; if (shown !== want[k]) fail("filter count", { tag, v, k, shown, expected: want[k] });
      }
      await n.click('.ch67-fc[data-f="all"]'); await n.waitForTimeout(100); rr = await readLaws(n); if (rr.rows.some(x => x.hidden)) fail("All laws does not restore", { tag, v });
      R.laws.push({ tag, variant: v, laws: laws.length, chips: r.chips, rows: r.rows.length });
      // drafting / legislature links are real
      if (v === "B") await n.click("summary >> nth=0"); await n.click(v === "A" ? `.ch67-detail:not([hidden]) button:has-text("Draft a repeal or amendment")` : `details[open] button:has-text("Draft a repeal or amendment")`).catch(() => {}); const t2 = await n.evaluate(() => tab); if (t2 !== "Draft") fail("draft link", { tag, v, tab: t2 });
      await show(n, "Laws"); await n.evaluate(() => { window.render = Object.getPrototypeOf ? window.render : window.render; });
    }
    // Stories contents
    for (const v of ["A", "B"]) {
      await setV(n, v, ""); await n.evaluate(() => { SXV = null; }); await show(n, "Stories");
      const sx = await n.evaluate(() => { const home = sxOpen().filter(s => s.sc === G.home), dec = home.filter(s => sxStatus(s).k === "decide"); const ws = document.querySelector(".ch67-ws");
        return { home: home.length, dec: dec.length, others: sxOpen().length - home.length, closed: G.sx.st.filter(s => !s.open).slice(-4).length, bills: (G.bills || []).length, ws: !!ws, text: ws ? ws.innerText.replace(/\s+/g, " ") : "",
          counts: ws ? [...ws.querySelectorAll(".ch67-counts b")].map(x => x.textContent) : [], cards: ws ? ws.querySelectorAll(".ch67-card").length : 0, files: ws ? ws.querySelectorAll(".ch67-file").length : 0,
          opts: dec.map(s => ({ id: s.id, labels: sxStatus(s).a.opts.map(o => ({ l: o.l, lock: !!o.lock })) })),
          btns: ws ? [...ws.querySelectorAll("button.s.av, button.s.lk")].map(x => x.textContent.replace(/\s+/g, " ").trim()) : [] }; });
      if (!sx.ws) { fail("stories workspace missing", { tag, v }); continue; }
      if (+sx.counts[0] !== sx.dec || +sx.counts[1] !== sx.home || +sx.counts[2] !== sx.others) fail("stories counts", { tag, v, counts: sx.counts, sx: [sx.dec, sx.home, sx.others] });
      if (v === "B" && sx.cards !== sx.home + sx.others + sx.closed) fail("agenda card count", { tag, v, cards: sx.cards, expected: sx.home + sx.others + sx.closed });
      if (v === "A" && sx.files !== sx.home + sx.others + sx.closed) fail("file list count", { tag, v, files: sx.files, expected: sx.home + sx.others + sx.closed });
      // every live option of every decide-story exists as a real production button (A shows the selected file only: select each)
      for (const d of sx.opts) {
        if (v === "A") { await n.evaluate(id => { SXV = id; render(); }, d.id); await n.waitForTimeout(200); }
        const btns = await n.evaluate(() => [...document.querySelectorAll(".ch67-ws button.s.av, .ch67-ws button.s.lk")].map(x => ({ t: x.textContent.replace(/\s+/g, " ").trim(), dis: x.disabled, on: x.getAttribute("onclick") || "" })));
        for (const o of d.labels) { const base = o.l.replace(/\s*[(][^)]*(slot|[$])[^)]*[)]\s*/gi, " ").replace(/\s+/g, " ").trim(); const hit = btns.find(x => x.t.startsWith(base.slice(0, 18)));
          if (!hit) fail("option missing", { tag, v, story: d.id, label: o.l }); else if (o.lock !== hit.dis) fail("option lock state", { tag, v, label: o.l, lock: o.lock, disabled: hit.dis }); else if (!o.lock && !/^sxDo\(/.test(hit.on)) fail("option not wired to sxDo", { tag, v, label: o.l, on: hit.on }); }
      }
      if (sx.home === 0) { const ok = /No situation in Ohio is open/.test(sx.text) && new RegExp(sx.bills + " bills? (is|are) before the legislature").test(sx.text); R.emptyStates.push({ tag, variant: v, tab: "Stories", ok, bills: sx.bills }); if (!ok) fail("stories empty state", { tag, v }); }
      R.stories.push({ tag, variant: v, home: sx.home, decide: sx.dec, elsewhere: sx.others, closed: sx.closed, cards: sx.cards, files: sx.files });
    }
    R.errors += o.errs.length + n.errs.length; await o.context().close(); await n.context().close();
  }
  // ---------- real action parity: the same decision clicked in the original and in A and B leaves identical state
  if (doChecks) for (const seed of SEEDS) {
    const results = {};
    for (const [name, root, q] of [["orig", R44, ""], ["A", R45, "ch67s=A"], ["B", R45, "ch67s=B"]]) {
      const p = await open(b, root, 1440, 900, q, MID(seed)); await show(p, "Stories");
      const info = await p.evaluate(() => { const s = sxOpen().find(s => s.sc === G.home && sxStatus(s).k === "decide"); if (!s) return null; const o = sxStatus(s).a.opts.find(o => !o.lock); return { id: s.id, oid: o.id, label: o.l }; });
      if (!info) { results[name] = null; await p.context().close(); continue; }
      await p.evaluate(id => { SXV = id; render(); }, info.id); await p.waitForTimeout(300);
      const sel = name === "orig" ? ".story-columns .dec .opts button.s.av >> nth=0" : `.ch67-ws button.s.av:has-text("${info.label.replace(/\s*[(][^)]*[)]\s*$/, "").replace(/"/g, "")}") >> nth=0`;
      const lbl = await p.locator(sel).first().textContent(); await p.locator(sel).first().click(); await p.waitForTimeout(300);
      results[name] = { info, lbl: lbl.replace(/\s+/g, " ").trim(), g: await hashG(p), tab: await p.evaluate(() => tab) }; R.errors += p.errs.length; await p.context().close();
    }
    const ok = results.orig && results.A && results.B && results.orig.g === results.A.g && results.orig.g === results.B.g && results.orig.lbl === results.A.lbl;
    R.actions.push({ seed, ok, orig: results.orig && results.orig.lbl, same: ok }); if (!ok) fail("decision click differs from original", { seed, results });
  }
  // ---------- authentic transitions (real enact/tick/court/repeal), read from both Laws workspaces
  if (doChecks) for (const seed of SEEDS) {
    const p = await open(b, R45, 1440, 900, "ch67l=A", TRANS(seed)); let step = 0;
    const snap = async label => { for (const v of ["A", "B"]) { await setV(p, "", v); await show(p, "Laws"); const laws = (await engineLaws(p)).filter(l => /^TX /.test(l.title)), all = await engineLaws(p), r = await readLaws(p), want = expCounts(all); let bad = 0;
        for (const [k, c] of Object.entries(want)) if (r.chips[k] !== c) { bad++; fail("transition chip", { seed, label, v, k, shown: r.chips[k], expected: c }); }
        for (const L of laws) { const row = r.rows.find(x => x.id === String(L.id)), set = new Set(L.items.map(i => expectLab(L, i))); if (L.st === "repealed") set.add("Repealed"); if (!row || row.chips.length !== set.size || row.chips.some(k => !set.has(k))) { bad++; fail("transition row", { seed, label, v, law: L.title, got: row && row.chips, exp: [...set] }); } }
        R.transitions.push({ seed, label, variant: v, laws: laws.length, bad }); if (shots && v === "A" && seed === 5) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, `transition-s5-${++step}-${label.replace(/\W+/g, "-")}-A.jpg`), type: "jpeg", quality: 70 }); } } };
    await p.evaluate(`(()=>{T.mk("TX One",[${J("courts", 1)},${J("police", 1)},${J("rehab", 1)}]);T.mk("TX Delayed",[${J("prev", 1)},${J("courts", 1)}],6);T.mk("TX Short",[${J("police", 1, { len: 2 })}]);T.adv(1)})()`); await snap("enacted");
    await p.evaluate(`(()=>{const L=T.law("TX One");T.c1=T.sue(L);ctSet(T.c1,[0],"enj")})()`); await snap("court pauses");
    await p.evaluate(`ctSet(T.c1,[1],"void")`); await snap("court strikes");
    await p.evaluate(`ctSet(T.c1,[0],"act")`); await snap("ruling reversed");
    await p.evaluate(`(()=>{const D=T.law("TX Delayed");T.mk("TX Repeal Delayed",[{t:"repeal",law:D.id,title:D.title}]);T.adv(1)})()`); await snap("repeal runs");
    await p.evaluate(`T.adv(3)`); await snap("term expires");
    await p.evaluate(`(()=>{const O=T.law("TX One");T.mk("TX Repeal One",[{t:"repeal",law:O.id,title:O.title}]);T.adv(1)})()`); await snap("repeal of struck law");
    await p.evaluate(`(()=>{const U=T.mk("TX Legacy",[${J("courts", 1)}]);U.items[0].st="void";U.items[0].blk=[]})()`); await snap("void no record");
    R.errors += p.errs.length; await p.context().close();
  }
  // ---------- sizes: overflow, first control reachable, visible content (compared with the original)
  const SIZE_CASES = [["Stories", "mid"], ["Stories", "sparse"], ["Laws", "lawdense"], ["Laws", "lawsparse"]];
  if (doChecks) for (const [w, h] of SIZES) for (const [t, kind] of SIZE_CASES) {
    const row = { size: w + "x" + h, tab: t, kind };
    for (const [name, root, q] of [["orig", R44, ""], ["A", R45, t === "Stories" ? "ch67s=A" : "ch67l=A"], ["B", R45, t === "Stories" ? "ch67s=B" : "ch67l=B"]]) {
      const p = await open(b, root, w, h, q, CAT[kind](5)); await show(p, t);
      const m = await p.evaluate(() => {
        const main = document.getElementById("main-content"), vh = innerHeight, bar = document.getElementById("bar"), barTop = bar ? bar.getBoundingClientRect().top : vh, visTop = 70;
        let chars = 0, ctl = 0; const seen = new Set();
        for (const e of main.querySelectorAll("*")) { if (e.closest("[hidden]") || e.closest("details:not([open]) > :not(summary)")) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom <= visTop || r.top >= barTop) continue;
          const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(""); chars += own.length; if (e.matches("button:not([disabled]),a[href],input,summary,select") && !seen.has(e)) { seen.add(e); ctl++; } }
        const first = main.querySelector(".ch67-ws input, .ch67-ws button.s.av, .ch67-ws button.ch67-file, .ch67-ws button.ch67-fc, button.s.av, .doc button, .ch52-tile, .ch59-actions button, .ch67-go");
        let ok = null; if (first) { const r = first.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, hit = document.elementFromPoint(cx, cy); ok = { inView: r.top >= visTop - 1 && r.bottom <= barTop + 1, hit: !!hit && (hit === first || first.contains(hit) || hit.contains(first)) }; }
        let lawRows = 0; for (const r of main.querySelectorAll(".ch67-row:not([hidden]), .ch67-law:not([hidden]), .doc")) { const q = r.getBoundingClientRect(); if (q.width && q.top >= visTop && q.bottom <= barTop) lawRows++; }
        return { overflowX: main.scrollWidth - main.clientWidth, chars, controls: ctl, first: ok, lawRowsAboveFold: lawRows };
      });
      row[name] = m; if (m.overflowX > 1) fail("horizontal overflow", { size: row.size, t, kind, name, px: m.overflowX }); if (name !== "orig" && m.first && (!m.first.inView || !m.first.hit)) fail("first control not reachable", { size: row.size, t, kind, name, first: m.first });
      if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, `size-${w}-${kind}-${t}-${name}.jpg`), type: "jpeg", quality: 72 }); R.shots++; }
      R.errors += p.errs.length; await p.context().close();
    }
    R.sizes.push(row);
  }
  // ---------- screenshots at 1440 for three seeds, original / A / B
  if (shots && doShots) for (const seed of SEEDS) for (const [t, kinds] of [["Stories", ["sparse", "mid"]], ["Laws", ["lawsparse", "lawdense"]]]) for (const kind of kinds) for (const [name, q] of [["orig", ""], ["A", t === "Stories" ? "ch67s=A" : "ch67l=A"], ["B", t === "Stories" ? "ch67s=B" : "ch67l=B"]]) {
    const p = await open(b, name === "orig" ? R44 : R45, 1440, 900, q, CAT[kind](seed)); await show(p, t); await p.evaluate(() => Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 2000))])); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(shots, `modes-1440-s${seed}-${kind}-${t}-${name}.jpg`), type: "jpeg", quality: 72 }); R.shots++; R.errors += p.errs.length; await p.context().close();
  }
  // ---------- keyboard (Tab/Enter/Space) on the populated screens
  if (doChecks) for (const [t, q, kind] of [["Laws", "ch67l=A", "lawdense"], ["Laws", "ch67l=B", "lawdense"], ["Stories", "ch67s=A", "mid"], ["Stories", "ch67s=B", "mid"]]) {
    const p = await open(b, R45, 1440, 900, q, CAT[kind](5)); await show(p, t); const k = { screen: t, q };
    const tabTo = async (test, max = 60) => { for (let i = 1; i <= max; i++) { await p.keyboard.press("Tab"); if (await p.evaluate(test)) return i; } return 0; };
    if (t === "Laws") {
      k.toSearch = await tabTo(() => document.activeElement.id === "ch67-q"); await p.keyboard.type("justice"); await p.waitForTimeout(150);
      k.afterType = (await readLaws(p)).rows.filter(x => !x.hidden).length; await p.fill("#ch67-q", "");
      k.toChip = await tabTo(() => document.activeElement.classList.contains("ch67-fc") && !document.activeElement.disabled && document.activeElement.dataset.f === "inforce"); await p.keyboard.press("Enter"); await p.waitForTimeout(120);
      k.chipPressed = await p.evaluate(() => document.activeElement.getAttribute("aria-pressed"));
      k.toRow = await tabTo(() => document.activeElement.matches("[data-law], .ch67-law > summary")); await p.keyboard.press(q.endsWith("A") ? "Space" : "Enter"); await p.waitForTimeout(150);
      k.rowActivated = await p.evaluate(() => { const a = document.activeElement; return a.getAttribute("aria-pressed") === "true" || (a.parentElement && a.parentElement.open === true); });
      k.ring = await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.boxShadow !== "none" || s.outlineStyle !== "none"; });
    } else {
      k.toFile = await tabTo(() => document.activeElement.matches(".ch67-file, .ch67-ws button.s.av, .ch67-rec > summary"));
      k.ring = await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.boxShadow !== "none" || s.outlineStyle !== "none"; });
      if (t === "Stories" && q.endsWith("A")) { const id = await p.evaluate(() => document.activeElement.textContent); await p.keyboard.press("Enter"); await p.waitForTimeout(250); k.afterEnterSelected = await p.evaluate(() => (document.querySelector(".ch67-file.on") || {}).textContent || ""); }
      else { const n2 = await tabTo(() => document.activeElement.matches(".ch67-card.decide button.s.av")); k.toOption = n2; }
    }
    R.keyboard.push(k); R.errors += p.errs.length; await p.context().close();
  }
  // ---------- axe (main content), both variants, populated and sparse
  if (axeSrc && doChecks) for (const [t, q, kind] of [["Stories", "ch67s=A", "mid"], ["Stories", "ch67s=B", "mid"], ["Stories", "ch67s=A", "sparse"], ["Stories", "ch67s=B", "sparse"], ["Laws", "ch67l=A", "lawdense"], ["Laws", "ch67l=B", "lawdense"], ["Laws", "ch67l=A", "lawsparse"], ["Laws", "ch67l=B", "lawsparse"]]) {
    const p = await open(b, R45, 1440, 900, q, CAT[kind](5)); await show(p, t); await p.evaluate(s => (0, eval)(s), axeSrc);
    const v = await p.evaluate(async () => (await axe.run(document.querySelector("#main-content"))).violations.map(x => x.id + ":" + x.nodes.length));
    R.axe.push({ screen: t, q, kind, violations: v }); if (v.length) fail("axe", { t, q, kind, v }); await p.context().close();
  }
  await b.close(); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(R, null, 1));
  console.log("failures", R.failures.length, "errors", R.errors, "transitions", R.transitions.length, "bad", R.transitions.filter(x => x.bad).length); if (R.failures.length) console.log(JSON.stringify(R.failures.slice(0, 12), null, 1));
})();
