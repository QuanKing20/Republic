"use strict";
// CH151 Draft, Laws and Legislature interface verifier.
// Runs every requested desktop size (1280x720, 1440x900) with normal (100%)
// and enlarged (125%) text. Each config opens the SAME fixture twice:
// "before" (CH151 stylesheet disabled, CH151 focus script skipped) and "after"
// (the build), so the receipt holds exact before/after geometry, keyboard
// behavior, screenshots, defects proven in the base, and presentation-only
// parity (save text, RNG state and view text after the same action sequence).
const fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = path.resolve(process.argv[3] || "docs/ch151-draft-laws-legislature/shots");
const receiptPath = path.resolve(process.argv[4] || "docs/ch151-draft-laws-legislature/receipt.json");
const PORT = Number(process.env.CH151_PORT || 48051);
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: PORT });
const CONFIGS = [
  { W: 1280, H: 720, ts: 100 },
  { W: 1280, H: 720, ts: 125 },
  { W: 1440, H: 900, ts: 100 },
  { W: 1440, H: 900, ts: 125 }
];
const keyOf = c => `${c.W}x${c.H}-ts${c.ts}${c.sc && c.sc !== 100 ? `-sc${c.sc}` : ""}`;
const SHOTS = {
  "1280x720-ts100": { before: ["draft-editor", "draft-saved", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "laws"], after: ["draft-editor", "draft-saved", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "laws"] },
  "1280x720-ts125": { before: ["draft-editor", "draft-saved", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "legislature-campaign", "legislature-profile", "laws", "laws-detail-bottom", "senate-figures"], after: ["draft-editor", "draft-saved", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "legislature-campaign", "legislature-profile", "laws", "laws-detail-bottom", "senate-figures"] },
  "1440x900-ts100": { before: ["draft-editor", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "laws", "senate-figures"], after: ["draft-editor", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "laws", "senate-figures"] },
  "1440x900-ts125": { before: ["draft-editor", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "laws", "laws-detail-bottom"], after: ["draft-editor", "draft-analysis", "draft-review", "legislature-after-file", "legislature-division", "legislature-house", "laws", "laws-detail-bottom"] },
  "1920x1080-ts100": { before: ["senate-figures"], after: ["senate-figures"] }
};
const checks = [], failures = [], shots = [], results = {};
let settingsScale = null, chambersExtra = null;
function check(name, cond, detail) {
  checks.push({ name, ok: !!cond, ...(detail !== undefined ? { detail } : {}) });
  if (!cond) { failures.push({ name, detail }); console.log("FAIL", name, detail !== undefined ? JSON.stringify(detail).slice(0, 500) : ""); }
}

const FIXTURE = c => {
  newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "CH151 QA", start: "office", pri: ["edu", "hlt"] });
  G.intro = 0; MN.on = 0; G.n.q = 20;
  const h = G.S[G.home];
  const mk = (text, title, o) => {
    o = o || {};
    const pr = parse(text, h, false);
    if (pr.bad.length) throw Error("bad parse " + title + ": " + JSON.stringify(pr.bad));
    if (o.mod) o.mod(pr.P);
    const L = enact(h, { p: pr.P, dl: o.dl || 0 }, title, o.q == null ? G.n.q : o.q);
    if (o.after) o.after(L);
    return L;
  };
  const L1 = mk("Spend $200 million on education. Raise the minimum wage by $1.", "Classroom Capacity and Wage Act", { q: 17 });
  const L2 = mk("Spend $100 million on education in 2 years.", "School Construction Bond Act", { q: 19 });
  const L3 = mk("Pay $500 a year to every veteran.", "Veterans Benefit Act", { q: 13, mod: P => { P[0].len = 6; } });
  const L4 = mk("Cap rent increases at 3%.", "Tenant Stability Act", { q: 18, after: L => { L.items[0].st = "enj"; L.items[0].blk = [{ c: 1, m: "enj" }]; } });
  const L5 = mk("Spend $20 million on infrastructure.", "Groundwater Protection Act", { q: 12, after: L => repealLaw(h, L.id) });
  const L6 = mk("Raise the income tax by 1 point on incomes over $200,000. Spend $150 million on healthcare.", "Fair Share Health Act", { q: 16 });
  try { sched(h, G.n.q); } catch (e) {}
  L4.items[0].st = "enj"; L4.items[0].blk = [{ c: 1, m: "enj" }];
  G.snap = [{ q: 17, t: "Classroom Capacity and Wage Act", iss: ["edu"], u: h.u, pov: h.pov, h: h.h, nu: G.n.u, id: 9001, scope: "S", state: G.home, lawRef: L1.id, w: 0.4, rx: [], lg: { 6: { du: -0.2, dp: 0.1, dh: -0.02, ev: { n: 1, why: ["Small sample."] } } } }];
  G.nlaws = [{ q: 16, t: "Fair Share Health Act", iss: ["hlt"], u: h.u, pov: h.pov, h: h.h, nu: G.n.u, id: 9003, scope: "S", state: G.home, lawRef: L6.id, w: -0.2, rx: ["Business groups objected."], lg: {} }];
  G.drafts = [
    { id: 1, t: "Classroom Capacity Act of the Current Session", x: "Spend $200 million on education. Raise the minimum wage by $1.", ch: "SH", q: 18 },
    { id: 2, t: "Rural Transit Authority Act", x: "Spend $40 million on infrastructure.", ch: "SH", q: 19 }
  ];
  try {
    const m = members("SH"), y = m.slice(0, 52).map(x => x.id), n = m.slice(52, 95).map(x => x.id), nv = m.slice(95).map(x => x.id), b = G.bills[0];
    if (b) { b.rcl = { q: qlab(G.n.q - 1), ch: "SH", kind: "Passage", y, n, p: [], nv }; b.rc = [{ q: qlab(G.n.q - 1), ch: "SH", kind: "Passage" }]; }
  } catch (e) {}
  stSet("sc", c.sc || 100, true); stSet("ts", c.ts, true);
  TTL = "Classroom Capacity Act of the Current Session"; TXT = "Spend $200 million on education. Raise the minimum wage by $1."; DR = null; DRC = 0; DFID = 1; TTLX = 0;
  tab = "Draft"; PRO = null; HLP = 0; MNU = 0; render();
};

async function openCareer(browser, cfg, mode) {
  const ctx = await browser.newContext({ viewport: { width: cfg.W, height: cfg.H } });
  if (mode === "before") await ctx.addInitScript(() => { window.__ch151Focus = true; });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", e => errors.push(String(e)));
  p.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  await p.goto(server.url);
  await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
  await p.evaluate(FIXTURE, { ts: cfg.ts, sc: cfg.sc || 100 });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  if (mode === "before") {
    const st = await p.evaluate(() => {
      const sheet = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/src/ch151-focus.css"));
      if (!sheet) throw Error("CH151 stylesheet missing");
      sheet.disabled = true;
      return { disabled: sheet.disabled, flag: window.__ch151Focus === true, script: !!document.querySelector('script[src="src/ch151-focus.js"]') };
    });
    if (!st.disabled || !st.flag || !st.script) throw Error("before setup failed: " + JSON.stringify(st));
    await p.waitForTimeout(150);
  } else {
    const st = await p.evaluate(() => {
      const sheet = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/src/ch151-focus.css"));
      return { sheet: !!sheet, enabled: sheet ? !sheet.disabled : false, flag: window.__ch151Focus === true, script: !!document.querySelector('script[src="src/ch151-focus.js"]') };
    });
    if (!st.sheet || !st.enabled || !st.flag || !st.script) throw Error("after setup failed: " + JSON.stringify(st));
  }
  return { ctx, p, errors };
}

const activeFn = p => p.evaluate(() => {
  const a = document.activeElement, m = document.querySelector(".main"), mr = m ? m.getBoundingClientRect() : null, bar = document.getElementById("bar"), br = bar ? bar.getBoundingClientRect() : null, v = document.querySelector("main.view");
  if (!a) return null;
  const s = getComputedStyle(a), r = a.getBoundingClientRect();
  const txt = (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
  const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1.2) || s.boxShadow !== "none";
  return {
    tag: a.tagName, id: a.id, cls: String(a.className).slice(0, 40), aria: a.getAttribute("aria-label"), txt,
    inMain: !!(a.closest && a.closest("main.view")), inRail: !!(a.closest && a.closest(".rail")), inDialog: !!(a.closest && a.closest(".drawer, dialog")),
    fv: a.matches(":focus-visible"), ring, connected: a.isConnected,
    inVp: !!(mr && r.top >= mr.top - 1 && r.bottom <= mr.bottom + 1 && r.left >= mr.left - 1 && r.right <= mr.right + 1),
    underBar: !!(br && mr && br.height > 0 && r.bottom > br.top + 1 && r.top < br.bottom - 1 && r.bottom > mr.top),
    screen: v ? v.dataset.screen : null
  };
});

async function press(p, sel, key = "Enter", wait = 450) {
  const ok = await p.evaluate(s => {
    const e = s.startsWith("$") ? [...document.querySelectorAll("main.view button")].find(b => (b.textContent || "").replace(/\s+/g, " ").trim() === s.slice(1) && b.getClientRects().length && getComputedStyle(b).visibility !== "hidden" && !b.closest("[hidden]")) : document.querySelector(s);
    if (!e) return false;
    e.scrollIntoView({ block: "center" });
    e.focus();
    return true;
  }, sel);
  if (!ok) throw Error("missing control " + sel);
  await p.keyboard.press(key);
  await p.waitForTimeout(wait);
  return activeFn(p);
}

const stateSigma = p => p.evaluate(() => {
  const h = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193); } return (x >>> 0).toString(16); };
  const s = saveText(), v = document.querySelector("main.view");
  return { saveLen: s.length, saveHash: h(s), rng: typeof R !== "undefined" ? R : null, viewHash: h((v ? v.textContent : "").replace(/\s+/g, " ").trim()), tab: typeof tab !== "undefined" ? tab : null };
});

async function shot(p, mode, cfg, tag) {
  const k = keyOf(cfg), m = SHOTS[k];
  if (!m || !m[mode] || !m[mode].includes(tag)) return;
  const dir = path.join(out, mode);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${k}-${tag}.png`);
  await p.screenshot({ path: file });
  shots.push({ mode, cfg: k, tag, file: `${mode}/${path.basename(file)}` });
}

async function walk(p, label) {
  await p.evaluate(() => { const m = document.getElementById("main-content"); if (m) { m.focus(); m.scrollIntoView({ block: "start" }); } });
  await p.waitForTimeout(140);
  const stops = [];
  for (let i = 0; i < 140; i++) {
    await p.keyboard.press("Tab");
    await p.waitForTimeout(14);
    const a = await activeFn(p);
    if (!a) break;
    if (!a.inMain) { stops.push({ out: true, ...a }); break; }
    stops.push(a);
  }
  const inMain = stops.filter(s => !s.out);
  const bad = inMain.filter(s => !s.ring || !s.inVp || s.underBar);
  return { label, stops: inMain.length, bad: bad.slice(0, 5), badCount: bad.length };
}

/* Clipping scan: horizontally clipped controls/text, view overflow. */
const scanClipsFn = p => p.evaluate(() => {
  const v = document.querySelector("main.view"), m = document.querySelector(".main"), mainOver = m.scrollWidth - m.clientWidth, viewOver = v.scrollWidth - v.clientWidth;
  const vis = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0; };
  const out = { mainOver, viewOver, own: [], anc: [] };
  for (const e of v.querySelectorAll("*")) {
    if (!vis(e) || e.closest("[hidden]") || e.closest("svg") || ["PATH", "SVG", "IMG", "CANVAS"].includes(e.tagName)) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if ((s.overflowX === "hidden" || s.overflowX === "clip") && e.scrollWidth > e.clientWidth + 1 && !e.matches("input, textarea, select")) {
      out.own.push({ tag: e.tagName, cls: String(e.className).slice(0, 36), cw: e.clientWidth, sw: e.scrollWidth, txt: (e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50) });
    }
    if (e.matches("button, a[href], summary, span, b, p, small, label, h2, h3, h4, li, td, dt, dd")) {
      let a = e.parentElement;
      while (a && a !== v && a !== document.body) {
        const as = getComputedStyle(a);
        if (as.overflowX !== "visible") {
          const ar = a.getBoundingClientRect();
          const scrollableX = (as.overflowX === "auto" || as.overflowX === "scroll") && a.scrollWidth > a.clientWidth + 1;
          if (!scrollableX && (r.right > ar.right + 1 || r.left < ar.left - 1)) {
            out.anc.push({ by: a.tagName + "." + String(a.className).slice(0, 24), tag: e.tagName, cls: String(e.className).slice(0, 30), txt: (e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40), r: [Math.round(r.left), Math.round(r.right)], ar: [Math.round(ar.left), Math.round(ar.right)] });
            break;
          }
        }
        a = a.parentElement;
      }
    }
  }
  return out;
});

const savedRowsFn = p => p.evaluate(() => {
  const rows = [...document.querySelectorAll("main.view .row.n")].filter(r => r.querySelector('button[onclick^="dfOpen("]'));
  const c = document.querySelector("main.view .c:has(.row.n)");
  return rows.map(r => {
    const btns = [...r.querySelectorAll("button")].map(b => { const q = b.getBoundingClientRect(); return { txt: b.textContent.trim(), top: Math.round(q.top), bottom: Math.round(q.bottom), left: Math.round(q.left), right: Math.round(q.right) }; });
    const rr = r.getBoundingClientRect(), sm = r.querySelector("small.m"), sr = sm ? sm.getBoundingClientRect() : null, slh = sm ? parseFloat(getComputedStyle(sm).lineHeight) : 0;
    return { openNow: /open now/.test(r.textContent || ""), rowH: Math.round(rr.height), btns, sameLine: btns.length >= 2 && Math.max(...btns.map(b => b.top)) - Math.min(...btns.map(b => b.top)) <= 2, insideRow: btns.every(b => b.right <= rr.right + 1 && b.left >= rr.left - 1), meta: sm ? sm.textContent.trim() : null, metaLines: sr && slh ? Math.round(sr.height / slh) : null };
  });
});

const stgFn = p => p.evaluate(() => {
  const card = document.querySelector("main.view .lgx-own .lgx-bill-card") || document.querySelector("main.view .lgx-bill-card");
  if (!card) return null;
  const stg = card.querySelector(".stg"); if (!stg) return null;
  const cr = card.getBoundingClientRect();
  const spans = [...stg.querySelectorAll("span")].map(s => { const q = s.getBoundingClientRect(), cs = getComputedStyle(s); return { t: s.textContent.trim(), x: Math.round(q.left), y: Math.round(q.top), r: Math.round(q.right), b: Math.round(q.bottom), w: Math.round(q.width), h: Math.round(q.height), cw: s.clientWidth, sw: s.scrollWidth, fs: cs.fontSize }; });
  const clipped = spans.filter(s => s.sw > s.cw + 1).map(s => s.t);
  let overlap = 0;
  for (let i = 0; i < spans.length; i++) for (let j = i + 1; j < spans.length; j++) {
    const a = spans[i], b = spans[j];
    const sameRow = Math.abs(a.y - b.y) <= 3 && Math.abs(a.b - b.b) <= 3;
    if (sameRow && Math.min(a.r, b.r) - Math.max(a.x, b.x) > 1) overlap++;
  }
  return { card: [Math.round(cr.left), Math.round(cr.right)], spans, clipped, overlap, inCard: spans.every(s => s.x >= cr.left - 1 && s.r <= cr.right + 1) };
});

/* U.S. House seating plan: the 435 seat tiles must stay readable and separate. */
const ushSeatsFn = p => p.evaluate(() => {
  const svg = document.querySelector("main.view .lgx-plan svg.hemi");
  if (!svg || svg.getAttribute("aria-label") !== "U.S. House seating") return null;
  const pr = svg.closest(".lgx-plan").getBoundingClientRect(), sr = svg.getBoundingClientRect();
  const tiles = [...svg.querySelectorAll(".seat-tile")].map(t => { const r = t.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom }; });
  if (!tiles.length) return null;
  const pts = tiles.map(r => [r.l + r.w / 2, r.t + r.h / 2]);
  let minD = 1e9;
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d < minD) minD = d; }
  const minW = Math.min(...tiles.map(r => r.w)), minH = Math.min(...tiles.map(r => r.h)), maxDim = Math.max(...tiles.map(r => Math.max(r.w, r.h)));
  return { count: tiles.length, minW: Math.round(minW * 100) / 100, minH: Math.round(minH * 100) / 100, maxDim: Math.round(maxDim * 100) / 100, minCentreDist: Math.round(minD * 100) / 100, clearance: Math.round((minD - maxDim) * 100) / 100, inside: tiles.every(r => r.l >= pr.left - 1 && r.r <= pr.right + 1 && r.t >= sr.top - 1 && r.b <= sr.bottom + 1) };
});

const lawsGeomFn = p => p.evaluate(async () => {
  const main = document.querySelector(".main"), wrap = document.querySelector("main.view .ch67-detail-wrap"), det = [...document.querySelectorAll("main.view .ch67-detail")].find(d => !d.hidden);
  if (!wrap || !det) return null;
  const get = () => {
    const wr = wrap.getBoundingClientRect(), dr = det.getBoundingClientRect(), mr = main.getBoundingClientRect(), cs = getComputedStyle(wrap);
    const btns = [...det.querySelectorAll(".ch67-actions button")].map(b => { const q = b.getBoundingClientRect(); return { txt: b.textContent.trim(), top: Math.round(q.top), bottom: Math.round(q.bottom), left: Math.round(q.left), right: Math.round(q.right) }; });
    return { wrap: [Math.round(wr.top), Math.round(wr.bottom)], det: [Math.round(dr.top), Math.round(dr.bottom)], main: [Math.round(mr.top), Math.round(mr.bottom)], btns, overflowY: cs.overflowY, pos: cs.position, clientH: wrap.clientHeight, scrollH: wrap.scrollHeight, innerScroll: wrap.scrollHeight > wrap.clientHeight + 1, clippedInWrap: btns.filter(b => b.bottom > wr.bottom + 1 || b.right > wr.right + 1 || b.left < wr.left - 1).map(b => b.txt), clippedInDet: btns.filter(b => b.bottom > dr.bottom + 1 || b.right > dr.right + 1).map(b => b.txt) };
  };
  main.scrollTop = 0; await new Promise(r => setTimeout(r, 140));
  const top = get();
  main.scrollTop = main.scrollHeight; await new Promise(r => setTimeout(r, 160));
  const bottom = get();
  const visibleAtBottom = bottom.btns.every(b => b.top >= bottom.main[0] - 1 && b.bottom <= bottom.main[1] + 1);
  return { top, bottom, visibleAtBottom };
});

async function runMode(browser, cfg, mode) {
  const ui = await openCareer(browser, cfg, mode);
  const p = ui.p, errors = ui.errors, k = keyOf(cfg), res = { cfg: k, mode, errors, focus: {}, sig: [], walks: {}, clips: {} };
  const sig = async label => { res.sig.push({ label, ...(await stateSigma(p)) }); };
  await sig("fixture");

  /* ---------------- Draft: editor ---------------- */
  res.editorGeom = await p.evaluate(() => {
    const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; };
    const m = document.querySelector(".main").getBoundingClientRect();
    const banner = document.querySelector("main.view > header.scene"), h2 = banner && banner.querySelector(".scene-heading h2"), tx = document.querySelector("#tx"), ldf = document.querySelector(".draft-editor .dfl");
    const btns = [...document.querySelectorAll(".draft-actions button, .draft-actions select")].map(b => { const r = b.getBoundingClientRect(); return { t: (b.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24) || b.getAttribute("aria-label") || "", top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), inVp: r.top >= m.top - 1 && r.bottom <= m.bottom + 1 && r.width > 0 }; });
    const h2s = h2 ? getComputedStyle(h2) : null;
    return {
      main: { top: Math.round(m.top), bottom: Math.round(m.bottom) }, banner: R("main.view > header.scene"),
      bannerTitle: h2 ? { t: h2.textContent.trim(), fs: parseFloat(h2s.fontSize), visible: getComputedStyle(h2).display !== "none" && getComputedStyle(h2).visibility !== "hidden" && !!h2.getClientRects().length } : null,
      ttl: R("#ttl"), tx: R("#tx"), txFont: tx ? parseFloat(getComputedStyle(tx).fontSize) : null, labelFont: ldf ? parseFloat(getComputedStyle(ldf).fontSize) : null,
      actions: R(".draft-actions"), btns, dst: R("#dst")
    };
  });
  /* Draft suggestion chips: all ten buttons and both rows stay above the
     bottom bar in the first screen. */
  res.tplGeom = await p.evaluate(() => {
    const b = [...document.querySelectorAll('main.view button.s[data-tpl]')], m = document.querySelector(".main").getBoundingClientRect();
    const hint = [...document.querySelectorAll("main.view .draft-editor small.m")].find(x => /Suggestions insert/.test(x.textContent));
    const rects = b.map(x => x.getBoundingClientRect()), rows = new Map();
    for (const r of rects) { const k = Math.round(r.top); rows.set(k, (rows.get(k) || 0) + 1); }
    return { chips: b.length, rows: [...rows.values()], minH: rects.length ? Math.round(Math.min(...rects.map(r => r.height)) * 10) / 10 : null, firstTop: rects.length ? Math.round(Math.min(...rects.map(r => r.top))) : null, lastBottom: rects.length ? Math.round(Math.max(...rects.map(r => r.bottom))) : null, mainBottom: Math.round(m.bottom), allInVp: rects.length > 0 && rects.every(r => r.top >= m.top - 1 && r.bottom <= m.bottom - 2), hintVisible: !!(hint && hint.getClientRects().length) };
  });
  await shot(p, mode, cfg, "draft-editor");
  res.savedRows = await savedRowsFn(p);
  res.clips.draftEditor = await scanClipsFn(p);
  res.walks.draftEditor = await walk(p, "draft-editor");
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = 0; });
  await p.evaluate(() => { const r = [...document.querySelectorAll("main.view .row.n")].find(x => /open now|saved/.test(x.textContent || "")); if (r) r.scrollIntoView({ block: "center" }); });
  await p.waitForTimeout(160);
  await shot(p, mode, cfg, "draft-saved");

  /* ---------------- Draft: analyze ---------------- */
  res.focus.draftAnalyze = await press(p, "$Analyze bill", "Enter", 500);
  res.analysisGeom = await p.evaluate(() => {
    const m = document.querySelector(".main").getBoundingClientRect(), a = document.querySelector("main.view .draft-analysis-title"), act = document.activeElement;
    if (!a) return null;
    const r = a.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), mainTop: Math.round(m.top), mainBottom: Math.round(m.bottom), inVp: r.top >= m.top - 1 && r.top < m.bottom - 60, focused: act === a, activeTag: act ? act.tagName : null, txt: (a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48) };
  });
  res.clips.draftAnalysis = await scanClipsFn(p);
  await shot(p, mode, cfg, "draft-analysis");
  await sig("draftAnalyzed");
  res.walks.draftAnalysis = await walk(p, "draft-analysis");
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = 0; });

  /* ---------------- Draft: review, return, file ---------------- */
  res.focus.draftReview = await press(p, "#dbtn");
  res.clips.draftReview = await scanClipsFn(p);
  res.reviewGeom = await p.evaluate(() => {
    const c = document.querySelector("main.view .dfconf"); if (!c) return null;
    const btns = [...c.querySelectorAll("button")].map(b => { const q = b.getBoundingClientRect(); return { txt: b.textContent.trim(), w: Math.round(q.width), h: Math.round(q.height), top: Math.round(q.top), bottom: Math.round(q.bottom) }; });
    const m = document.querySelector(".main").getBoundingClientRect();
    return { btns, inMain: btns.every(b => b.top >= m.top - 1 && b.top < m.bottom && b.h >= 24) };
  });
  /* "Before you file": the committee parenthetical after the bold heading must
     stay on one line inside its card (no "(Education" / "Committee)" split). */
  res.gateGeom = await p.evaluate(() => {
    const gate = [...document.querySelectorAll("main.view .n")].find(n => /^The committee gate/.test((n.textContent || "").trim()));
    if (!gate) return null;
    const b = gate.querySelector("b"), s = b && b.nextElementSibling && b.nextElementSibling.tagName === "SMALL" ? b.nextElementSibling : null;
    if (!b || !s) return null;
    const gr = gate.getBoundingClientRect(), sr = s.getBoundingClientRect();
    const rng = document.createRange(); rng.selectNodeContents(s);
    const lines = new Set([...rng.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))).size;
    return { smallTxt: s.textContent.trim(), smallLines: lines, smallInside: sr.left >= gr.left - 1 && sr.right <= gr.right + 1, cardW: Math.round(gr.width), cardRight: Math.round(gr.right), smallRight: Math.round(sr.right) };
  });
  await shot(p, mode, cfg, "draft-review");
  res.walks.draftReview = await walk(p, "draft-review");
  res.focus.draftReturn = await press(p, "$Return to editing");
  /* Player flow: scroll to the top of the Draft page and click Review where the
     button sits. The final check must land with its heading and both buttons
     on screen, and focus stays on File this bill. */
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = 0; });
  await p.waitForTimeout(180);
  res.reviewReady = await p.evaluate(() => { const m = document.querySelector(".main").getBoundingClientRect(), b = document.getElementById("dbtn"); if (!b) return null; const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2, hitEl = document.elementFromPoint(x, y); return { btn: [Math.round(r.top), Math.round(r.bottom)], main: [Math.round(m.top), Math.round(m.bottom)], inVp: r.top >= m.top - 1 && r.bottom <= m.bottom + 1, hit: !!(hitEl && (hitEl === b || b.contains(hitEl))), x, y }; });
  if (cfg.safe && res.reviewReady && (!res.reviewReady.inVp || !res.reviewReady.hit)) { await press(p, "#dbtn"); }
  else { await p.mouse.click(res.reviewReady.x, res.reviewReady.y); await p.waitForTimeout(650); }
  if (!(await p.evaluate(() => !!document.querySelector("main.view .dfconf")))) { await p.evaluate(() => { const b = document.getElementById("dbtn"); if (b) b.click(); }); await p.waitForTimeout(450); res.reviewFallback = true; }
  res.focus.draftReview2 = await activeFn(p);
  res.reviewBottomGeom = await p.evaluate(() => {
    const m = document.querySelector(".main").getBoundingClientRect(), c = document.querySelector("main.view .dfconf"), h = c && c.querySelector("h3"), fb = c && c.querySelector("button.big"), rt = c && c.querySelector("button.s");
    const R = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
    const inVp = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= m.top - 1 && r.bottom <= m.bottom + 1; };
    return { main: [Math.round(m.top), Math.round(m.bottom)], card: R(c), head: R(h), fileBtn: R(fb), retBtn: R(rt), headInVp: inVp(h), btnsInVp: inVp(fb) && inVp(rt), focused: !!fb && document.activeElement === fb, focusTxt: document.activeElement ? (document.activeElement.textContent || "").trim().slice(0, 30) : null, scroll: Math.round(document.querySelector(".main").scrollTop) };
  });
  res.focus.draftFile = await press(p, "$File this bill", "Enter", 900);
  res.tabAfterFile = await p.evaluate(() => tab);
  res.playerBills = await p.evaluate(() => G.bills.filter(b => b.sp.id === 0).map(b => ({ id: b.id, t: b.t, st: b.st })));
  res.focus.fileMain = await activeFn(p);
  await sig("filed");
  res.clips.legislatureAfterFile = await scanClipsFn(p);

  /* ---------------- Legislature: after filing ---------------- */
  await p.waitForTimeout(450);
  res.stg = await stgFn(p);
  res.commAlign = await p.evaluate(() => {
    const rows = new Map();
    for (const c of document.querySelectorAll("main.view .lgx-committee")) {
      const d = c.querySelector(".lgx-member-list"); if (!d || !d.getClientRects().length || d.closest("[hidden]")) continue;
      const cr = c.getBoundingClientRect(), dr = d.getBoundingClientRect(), k = Math.round(cr.top / 5);
      if (!rows.has(k)) rows.set(k, []);
      rows.get(k).push({ cardTop: Math.round(cr.top), mlTop: Math.round(dr.top), mlBottom: Math.round(dr.bottom), badge: !!c.querySelector(".lgx-badge") });
    }
    return [...rows.values()].map(items => ({ n: items.length, spread: Math.max(...items.map(x => x.mlBottom)) - Math.min(...items.map(x => x.mlBottom)), badges: items.filter(x => x.badge).length, items }));
  });
  res.bizRows = await p.evaluate(() => [...document.querySelectorAll("main.view .lgx-biz-row")].map(r => {
    const rr = r.getBoundingClientRect(), m = r.querySelector(".lgx-biz-main"), b = r.querySelector(".lgx-btn");
    const mr = m ? m.getBoundingClientRect() : null, br = b ? b.getBoundingClientRect() : null;
    return { rowW: Math.round(rr.width), mainW: mr ? Math.round(mr.width) : null, mainH: mr ? Math.round(mr.height) : null, mainBottom: mr ? Math.round(mr.bottom) : null, btnTop: br ? Math.round(br.top) : null, btnRight: br ? Math.round(br.right) : null, rowRight: Math.round(rr.right), btnBelow: !!(mr && br && br.top >= mr.bottom - 1), overlaps: !!(mr && br && br.left < mr.right - 1 && br.top < mr.bottom - 1) };
  }));
  /* Recorded division count cells: each label fits its cell on one line. */
  await p.evaluate(() => { const d = document.querySelector("main.view .lgx-division"); if (d) d.scrollIntoView({ block: "center" }); });
  await p.waitForTimeout(220);
  res.votes = await p.evaluate(() => {
    const wrap = document.querySelector("main.view .lgx-division .lgx-vote-totals"); if (!wrap) return null;
    const cells = [...wrap.querySelectorAll(".lgx-vote-total")].map(c => {
      const s = c.querySelector("small"), cr = c.getBoundingClientRect(), sr = s.getBoundingClientRect(), lh = parseFloat(getComputedStyle(s).lineHeight);
      return { label: s.textContent.trim(), top: Math.round(sr.top), col: [Math.round(cr.left), Math.round(cr.right)], small: [Math.round(sr.left), Math.round(sr.right)], cw: s.clientWidth, sw: s.scrollWidth, lines: lh ? Math.round(sr.height / lh) : null, inside: sr.left >= cr.left - 1 && sr.right <= cr.right + 1, csSW: c.scrollWidth, csCW: c.clientWidth };
    });
    let collide = 0; for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) if (Math.abs(cells[i].top - cells[j].top) <= 3 && Math.min(cells[i].small[1], cells[j].small[1]) - Math.max(cells[i].small[0], cells[j].small[0]) > 1) collide++;
    const wr = wrap.getBoundingClientRect();
    return { wrapW: Math.round(wr.width), wrapH: Math.round(wr.height), grid: getComputedStyle(wrap).gridTemplateColumns, cells, collide };
  });
  /* THE CHAMBER figures: four cards must stay in balanced rows inside the column
     and the projected bill title must end on a word boundary, not mid-word. */
  res.figures = await p.evaluate(() => {
    const dl = document.querySelector("main.view .lgx-figures"); if (!dl) return null;
    const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; };
    const cards = [...dl.children].map(c => {
      const cr = R(c), sm = c.querySelector("dd small"), dt = c.querySelector("dt"), nm = c.querySelector("dd b");
      const sr = sm ? R(sm) : null, dr = dt ? R(dt) : null, nr = nm ? R(nm) : null;
      return { txt: (c.textContent || "").replace(/\s+/g, " ").trim(), r: cr, smOver: sr ? (sr.r > cr.r + 1 || sr.l < cr.l - 1) : false, dtOver: dr ? (dr.r > cr.r + 1 || dr.l < cr.l - 1) : false, top: Math.round(cr.t), dtTop: dr ? Math.round(dr.t) : null, numTop: nr ? Math.round(nr.t) : null };
    });
    const rows = new Map(); for (const c of cards) rows.set(c.top, (rows.get(c.top) || 0) + 1);
    const counts = [...rows.values()], dr = R(dl);
    const byRow = new Map(); for (const c of cards) { const k = Math.round(c.r.t); if (!byRow.has(k)) byRow.set(k, []); byRow.get(k).push(c); }
    const numSpread = Math.max(...[...byRow.values()].map(g => Math.max(...g.map(c => c.numTop)) - Math.min(...g.map(c => c.numTop))));
    const proj = cards.find(c => /^projected/i.test(c.txt));
    const projText = proj ? proj.txt : "";
    return { cols: getComputedStyle(dl).gridTemplateColumns.split(" ").length, cards: cards.length, rows: counts, balanced: counts.every(n => n === counts[0]), inside: cards.every(c => c.r.l >= dr.l - 1 && c.r.r <= dr.r + 1 && !c.smOver && !c.dtOver), projText, projClean: !!proj && /… ·/.test(projText) && !/ of th ·/.test(projText) && !/\s(of|and|the|to|for|in|on|a|an)…/.test(projText), numSpread, aligned: numSpread <= 1, cardsDetail: cards.map(c => ({ txt: c.txt.slice(0, 26), dtTop: c.dtTop, numTop: c.numTop })) };
  });
  /* Selected chamber tab must not rely on colour alone; disclosure toggles must
     meet the 24px pointer target floor; panel headings and notes must not be
     deferred with a 340px placeholder. */
  res.chamberCue = await p.evaluate(() => {
    const b = document.querySelector("main.view .lgx-chambers button.lgx-chamber.on"); if (!b) return null;
    const cs = getComputedStyle(b);
    return { id: b.id, cls: b.className, weight: +cs.fontWeight, bgImg: cs.backgroundImage, bg: cs.backgroundColor, shadow: cs.boxShadow, color: cs.color, bottom: cs.borderBottomColor };
  });
  res.lgxTargets = await p.evaluate(() => {
    const pick = (sel, name) => [...document.querySelectorAll("main.view " + sel)].map(e => { const r = e.getBoundingClientRect(); return { name, txt: (e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 34), h: Math.round(r.height * 10) / 10 }; });
    return [].concat(pick(".lgx-breakdown > summary", "breakdown"), pick(".lgx-record-all > summary", "record"), pick(".lgx-routine > summary", "routine"), pick(".lgx-committee > .lgx-member-list > summary", "members"));
  });
  res.panelDefer = await p.evaluate(() => [...document.querySelectorAll("main.view .lgx .lgx-panel > :is(h2,h3,p,header,footer,.lgx-note)")].map(e => getComputedStyle(e).contentVisibility));
  await shot(p, mode, cfg, "legislature-division");
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = 0; });
  await p.waitForTimeout(160);
  await shot(p, mode, cfg, "legislature-after-file");
  res.walks.legislature = await walk(p, "legislature");
  // chamber tab
  res.focus.chamberTab = await press(p, "#lgx-tab-SS", "Enter", 500);
  res.chvAfterTab = await p.evaluate(() => CHV);
  res.focus.chamberTabBack = await press(p, "#lgx-tab-SH", "Enter", 500);
  // U.S. House seating plan: switch chamber, measure the 435 seat tiles, return.
  await press(p, "#lgx-tab-USH", "Enter", 650);
  res.ushSeats = await ushSeatsFn(p);
  await p.evaluate(() => { const m = document.querySelector(".main"); if (m) m.scrollTop = 0; });
  await p.waitForTimeout(220);
  await shot(p, mode, cfg, "legislature-house");
  await press(p, "#lgx-tab-SH", "Enter", 500);
  // filter select (decorator rebuilds the node)
  await p.evaluate(() => { const s = document.querySelector("#lgx-filter"); s.scrollIntoView({ block: "center" }); s.focus(); });
  await p.selectOption("#lgx-filter", "trust");
  await p.waitForTimeout(600);
  res.focus.filterTrust = await activeFn(p);
  await p.selectOption("#lgx-filter", "party");
  await p.waitForTimeout(600);
  res.focus.filterParty = await activeFn(p);
  // project vote
  res.focus.projectVote = await press(p, "$Project vote", "Enter", 550);
  // campaign toggle
  res.focus.campaignOpen = await press(p, "$Run the campaign", "Enter", 600);
  await p.evaluate(() => { const c = document.querySelector("main.view .lgx-own .lgx-bill-card"); if (c) c.scrollIntoView({ block: "start" }); });
  await p.waitForTimeout(200);
  res.clips.legislatureCampaign = await scanClipsFn(p);
  await shot(p, mode, cfg, "legislature-campaign");
  res.focus.campaignClose = await press(p, "$Close campaign", "Enter", 600);
  // profile drawer: member link open -> Escape
  res.drawerLink = await p.evaluate(() => { const b = [...document.querySelectorAll("main.view .lgx-link")].find(x => /openPro\(/.test(x.getAttribute("onclick") || "")); if (!b) return null; b.scrollIntoView({ block: "center" }); b.focus(); return { txt: b.textContent.trim(), oc: b.getAttribute("onclick") }; });
  await p.keyboard.press("Enter"); await p.waitForTimeout(500);
  res.focus.drawerOpen = await activeFn(p);
  await p.waitForTimeout(200);
  await shot(p, mode, cfg, "legislature-profile");
  await p.keyboard.press("Escape"); await p.waitForTimeout(600);
  res.focus.drawerCloseEsc = await activeFn(p);
  // profile drawer: Open profile button -> Enter open -> X close
  res.memberOpt = await p.evaluate(() => { const s = document.getElementById("lgx-member"); if (!s) return null; const o = [...s.options].find(x => x.value); s.value = o.value; return o.value; });
  await press(p, "#lgx-profile", "Enter", 500);
  res.focus.drawerOpenBtn = await activeFn(p);
  res.focus.drawerCloseX = await press(p, ".drawer .x", "Enter", 600);
  // routine details + recorded division
  res.routine = await p.evaluate(() => { const s = [...document.querySelectorAll("main.view details.lgx-routine > summary")][0]; if (!s) return null; s.scrollIntoView({ block: "center" }); s.focus(); return s.textContent.trim().slice(0, 40); });
  if (res.routine !== null) { await p.keyboard.press("Enter"); await p.waitForTimeout(250); res.routineFocus = await activeFn(p); res.routineOpen = await p.evaluate(() => { const d = document.querySelector("main.view details.lgx-routine"); const body = d && d.querySelector(".lgx-cards"); return { open: !!(d && d.open), rows: body ? body.children.length : 0 }; }); }
  /* Every disclosure summary in the Legislature (including "Full legislative
     record" and the routine bill's "History" line) must meet the 24px floor. */
  res.lgxSummaries = await p.evaluate(() => [...document.querySelectorAll("main.view .lgx details > summary")].map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 44), h: Math.round(r.height * 10) / 10, vis: r.width > 0 && r.height > 0 }; }).filter(x => x.vis));
  res.stgAll = await p.evaluate(() => [...document.querySelectorAll("main.view .lgx-bill-card")].filter(c => c.querySelector(".stg")).map(card => {
    const stg = card.querySelector(".stg"), cr = card.getBoundingClientRect();
    const spans = [...stg.querySelectorAll("span")].map(s => { const q = s.getBoundingClientRect(); return { t: s.textContent.trim(), y: Math.round(q.top), x: Math.round(q.left), r: Math.round(q.right), cw: s.clientWidth, sw: s.scrollWidth }; });
    let ov = 0;
    for (let i = 0; i < spans.length; i++) for (let j = i + 1; j < spans.length; j++) { const a = spans[i], b = spans[j]; if (Math.abs(a.y - b.y) <= 3 && Math.min(a.r, b.r) - Math.max(a.x, b.x) > 1) ov++; }
    return { title: ((card.querySelector("h3,b,h4") || {}).textContent || "").trim().replace(/\s+/g, " ").slice(0, 40), spans: spans.length, clipped: spans.filter(s => s.sw > s.cw + 1).map(s => s.t), overlap: ov, inCard: spans.every(s => s.x >= cr.left - 1 && s.r <= cr.right + 1) };
  }));
  res.division = await p.evaluate(() => { const d = document.querySelector("main.view details.lgx-breakdown"); const s = d && d.querySelector("summary"); if (!s) return null; s.scrollIntoView({ block: "center" }); s.focus(); return s.textContent.trim(); });
  if (res.division !== null) {
    await p.keyboard.press("Enter"); await p.waitForTimeout(350);
    res.divisionFocus = await activeFn(p);
    res.divisionLoaded = await p.evaluate(() => { const d = document.querySelector("main.view details.lgx-breakdown"); const inp = d && d.querySelector(".lgx-vote-search"); return { open: !!(d && d.open), search: !!inp, names: d ? d.querySelectorAll(".lgx-names span").length : 0 }; });
    if (res.divisionLoaded.search) {
      await p.evaluate(() => { const i = document.querySelector("main.view details.lgx-breakdown .lgx-vote-search"); i.scrollIntoView({ block: "center" }); i.focus(); });
      const nm = await p.evaluate(() => { const i = document.querySelector("main.view details.lgx-breakdown .lgx-vote-search"); return i.getAttribute("placeholder") || ""; });
      await p.keyboard.type("Pat"); await p.waitForTimeout(250);
      res.voteSearch = await p.evaluate(() => { const d = document.querySelector("main.view details.lgx-breakdown"), a = document.activeElement, st = d && d.querySelector("[role=status]"); return { active: a && a.classList.contains("lgx-vote-search"), status: st ? st.textContent : "", shown: d ? [...d.querySelectorAll(".lgx-names span")].filter(x => !x.hidden).length : -1 }; });
      await p.keyboard.press("Control+A"); await p.keyboard.press("Backspace"); await p.waitForTimeout(200);
    }
  }
  res.focus.drawerClosedEnd = await activeFn(p);
  res.walks.legislatureEnd = await walk(p, "legislature-end");
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = 0; });

  /* ---------------- Laws ---------------- */
  await p.evaluate(() => { tab = "Laws"; PRO = null; render(); const m = document.querySelector(".main"); if (m) m.scrollTop = 0; });
  await p.waitForTimeout(500);
  res.lawsGeom = await lawsGeomFn(p);
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = 0; });
  await p.waitForTimeout(200);
  await shot(p, mode, cfg, "laws");
  res.clips.laws = await scanClipsFn(p);
  res.lawsRows = await p.evaluate(() => [...document.querySelectorAll("main.view .ch67-row")].map(r => {
    const t = r.querySelector(".ch67-t"), tr = t ? t.getBoundingClientRect() : null, lh = t ? parseFloat(getComputedStyle(t).lineHeight) : 0;
    const countLines = e => { if (!e) return null; const rg = document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top * 10) / 10)).size; };
    return { title: t ? t.textContent.trim().slice(0, 40) : "", lines: tr && lh ? Math.round(tr.height / lh) : null, linesR: countLines(t), qlines: countLines(r.children[1]), box: tr ? Math.round(tr.width) : null, cellOver: [...r.children].filter(c => c.scrollWidth > c.clientWidth + 1).length };
  }));
  res.lawsHeadOver = await p.evaluate(() => [...document.querySelectorAll(".ch67-reg-head > *")].filter(c => c.scrollWidth > c.clientWidth + 1).length);
  res.lawsDetailText = await p.evaluate(() => { const d = [...document.querySelectorAll("main.view .ch67-detail")].find(x => !x.hidden) || document.querySelector("main.view .ch67-detail-wrap"); return d ? d.textContent.replace(/\s+/g, " ").trim() : ""; });
  res.walks.laws = await walk(p, "laws");
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = 0; });
  // search
  await p.evaluate(() => { const i = document.querySelector("#ch67-q"); i.scrollIntoView({ block: "center" }); i.focus(); });
  await p.keyboard.type("health"); await p.waitForTimeout(300);
  res.lawsSearch = await p.evaluate(() => { const i = document.querySelector("#ch67-q"), rows = [...document.querySelectorAll("main.view .ch67-row")].filter(r => !r.hidden && !r.closest("[hidden]")); return { val: i.value, focusId: document.activeElement.id, count: rows.length, status: (document.querySelector(".ch67-count") || {}).textContent || "", active: document.activeElement === i }; });
  await p.keyboard.press("Control+A"); await p.keyboard.press("Backspace"); await p.waitForTimeout(300);
  res.lawsSearchCleared = await p.evaluate(() => ({ val: document.querySelector("#ch67-q").value, focusId: document.activeElement.id, rows: [...document.querySelectorAll("main.view .ch67-row")].filter(r => !r.hidden && !r.closest("[hidden]")).length }));
  await p.keyboard.type("zzzz"); await p.waitForTimeout(300);
  res.lawsNoMatch = await p.evaluate(() => { const i = document.querySelector("#ch67-q"), rows = [...document.querySelectorAll("main.view .ch67-row")].filter(r => !r.hidden && !r.closest("[hidden]")); return { val: i.value, active: document.activeElement === i, count: rows.length, status: (document.querySelector(".ch67-count") || {}).textContent || "" }; });
  res.clips.lawsNoMatch = await scanClipsFn(p);
  await p.keyboard.press("Control+A"); await p.keyboard.press("Backspace"); await p.waitForTimeout(300);
  // chip
  res.lawsChip = await press(p, 'main.view .ch67-fc[data-f="susp"]', "Enter", 350);
  res.lawsChipState = await p.evaluate(() => ({ on: document.querySelector('main.view .ch67-fc[data-f="susp"]').getAttribute("aria-pressed"), rows: [...document.querySelectorAll("main.view .ch67-row")].filter(r => !r.hidden && !r.closest("[hidden]")).map(r => r.textContent.replace(/\s+/g, " ").trim().slice(0, 30)), activeF: document.activeElement.getAttribute && document.activeElement.getAttribute("data-f") }));
  await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  res.lawsChipOff = await p.evaluate(() => ({ on: document.querySelector('main.view .ch67-fc[data-f="susp"]').getAttribute("aria-pressed"), rows: [...document.querySelectorAll("main.view .ch67-row")].filter(r => !r.hidden && !r.closest("[hidden]")).length }));
  // row select
  res.lawsRow = await press(p, 'main.view .ch67-row[data-law="4"]', "Enter", 350);
  res.lawsRowState = await p.evaluate(() => { const d = [...document.querySelectorAll("main.view .ch67-detail")].find(x => !x.hidden); return { title: d ? d.querySelector("h2").textContent.trim() : null, activeLaw: document.activeElement.getAttribute && document.activeElement.getAttribute("data-law") }; });
  // details summary
  res.lawsMore = await p.evaluate(() => { const s = document.querySelector("main.view details.ch67-more > summary"); if (!s) return null; s.scrollIntoView({ block: "center" }); s.focus(); return s.textContent.trim(); });
  if (res.lawsMore !== null) { await p.keyboard.press("Enter"); await p.waitForTimeout(250); res.lawsMoreState = await p.evaluate(() => { const d = document.querySelector("main.view details.ch67-more"); return { open: !!(d && d.open), activeTag: document.activeElement.tagName, activeTxt: (document.activeElement.textContent || "").trim().slice(0, 40) }; }); res.lawsTargets = await p.evaluate(() => [...document.querySelectorAll("main.view .policy-outcome > details > summary")].map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40), h: Math.round(r.height * 10) / 10, vis: r.width > 0 && r.height > 0 }; }).filter(x => x.vis)); await p.keyboard.press("Enter"); await p.waitForTimeout(200); }
  await p.evaluate(() => { const m = document.querySelector(".main"); m.scrollTop = m.scrollHeight; });
  await p.waitForTimeout(200);
  await shot(p, mode, cfg, "laws-detail-bottom");
  // screen-changing action from Laws detail
  res.focus.lawsToLegislature = await press(p, "$Open the Legislature", "Enter", 700);
  res.tabLawsGo = await p.evaluate(() => tab);

  /* ---------------- Draft: saved drafts, accept revised ---------------- */
  await p.evaluate(() => { tab = "Draft"; PRO = null; render(); const m = document.querySelector(".main"); if (m) m.scrollTop = 0; });
  await p.waitForTimeout(500);
  res.focus.draftSave = await press(p, 'button[onclick="dfSave()"]', "Enter", 500);
  res.savedRowsAfterSave = await savedRowsFn(p);
  res.focus.draftOpen = await press(p, 'button[onclick="dfOpen(1)"]', "Enter", 500);
  res.focus.draftDelete = await press(p, 'button[onclick="dfDel(2)"]', "Enter", 500);
  // Delete every remaining saved draft; the last delete must land on New draft.
  const leftIds = await p.evaluate(() => (G.drafts || []).map(d => d.id));
  res.deleteSteps = [];
  for (const id of leftIds) {
    const exists = await p.evaluate(i => { const b = document.querySelector(`button[onclick="dfDel(${i})"]`); if (!b) return false; b.scrollIntoView({ block: "center" }); b.focus(); return true; }, id);
    if (!exists) continue;
    await p.keyboard.press("Enter"); await p.waitForTimeout(500);
    res.deleteSteps.push({ id, focus: await activeFn(p), left: await p.evaluate(() => (G.drafts || []).length) });
  }
  res.focus.draftDeleteLast = res.deleteSteps[res.deleteSteps.length - 1] || null;
  res.focus.draftNew = await press(p, 'button[onclick="dfNew()"]', "Enter", 400);
  await p.evaluate(() => { TTL = ""; TXT = "Spend $200 million on education. Declare pizza the state vegetable."; DR = null; DRC = 0; DFID = 0; render(); });
  await p.waitForTimeout(400);
  await press(p, "$Analyze bill", "Enter", 500);
  res.acceptPresent = await p.evaluate(() => { const b = [...document.querySelectorAll("main.view button")].find(x => /Accept the revised bill/.test(x.textContent || "")); return !!b; });
  res.focus.draftAccept = res.acceptPresent ? await press(p, "$Accept the revised bill", "Enter", 500) : null;
  res.acceptState = await p.evaluate(() => ({ bad: DR && DR.bad ? DR.bad.length : null, acc: DR && DR.acc ? 1 : 0, dbtn: !!document.getElementById("dbtn") && !document.getElementById("dbtn").disabled }));
  await sig("final");
  res.finalSig = res.sig[res.sig.length - 1];
  /* Long saved-draft title: rows keep their actions on one line without overflow. */
  await p.evaluate(() => { TTL = "Statewide Rural Transit Authority and Capital Funding Act"; TXT = "Spend $40 million on infrastructure."; DR = null; DRC = 0; DFID = 0; render(); });
  await p.waitForTimeout(400);
  res.longSavedFocus = await press(p, 'button[onclick="dfSave()"]', "Enter", 500);
  res.longSavedRows = await savedRowsFn(p);
  res.clips.draftLongSaved = await scanClipsFn(p);
  res.errors = errors;
  await ui.ctx.close();
  return res;
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
  try {
    for (const cfg of CONFIGS) {
      const k = keyOf(cfg);
      console.log("== " + k);
      const before = await runMode(browser, cfg, "before");
      const after = await runMode(browser, cfg, "after");
      results[k] = { before, after };
      const B = before, A = after;
      const okFocus = (a, pred) => !!a && a.tag !== "BODY" && pred(a);
      check(`[${k}] no page errors`, B.errors.length === 0 && A.errors.length === 0, { b: B.errors, a: A.errors });
      /* Draft saved rows */
      const openRowB = (B.savedRows || []).find(r => r.openNow), openRowA = (A.savedRows || []).find(r => r.openNow);
      if (k === "1280x720-ts125") check(`[${k}] base saved-draft actions stack proven`, !!openRowB && openRowB.sameLine === false, openRowB);
      check(`[${k}] Draft saved-draft actions stay on one line`, !!openRowA && openRowA.sameLine === true && openRowA.insideRow && openRowA.btns.length === 2, openRowA);
      check(`[${k}] Draft saved-draft rows after Save keep actions on one line`, (A.savedRowsAfterSave || []).every(r => r.sameLine && r.insideRow), A.savedRowsAfterSave);
      const EG = A.editorGeom, inMain = (r, pad) => !!r && !!EG && r.top >= EG.main.top - 1 && r.bottom <= EG.main.bottom - pad;
      check(`[${k}] Draft editor shows the title, the whole legislative text box and the action bar in the first screen`, !!EG && inMain(EG.ttl, 2) && inMain(EG.tx, 2) && EG.tx.h >= 150 && inMain(EG.actions, 2) && inMain(EG.dst, 2) && EG.btns.length === 4 && EG.btns.every(b => b.inVp && b.h >= 28), EG && { main: EG.main, ttl: EG.ttl, tx: EG.tx, actions: EG.actions, dst: EG.dst, btns: EG.btns });
      check(`[${k}] Draft banner keeps its painted title visible in the compact layout`, !!EG && !!EG.bannerTitle && EG.bannerTitle.visible && EG.bannerTitle.t === "Write the law" && EG.banner && EG.banner.h >= 30 && EG.banner.h <= 145, EG && { banner: EG.banner, title: EG.bannerTitle });
      check(`[${k}] Draft editor keeps the base text sizes (before = after)`, !!B.editorGeom && !!EG && B.editorGeom.txFont === EG.txFont && B.editorGeom.labelFont === EG.labelFont, { b: B.editorGeom && [B.editorGeom.txFont, B.editorGeom.labelFont], a: EG && [EG.txFont, EG.labelFont] });
      if (k === "1280x720-ts100" || k === "1280x720-ts125") check(`[${k}] base Draft editor cuts off the legislative text box proven`, !!B.editorGeom && B.editorGeom.tx.bottom > B.editorGeom.main.bottom + 20, B.editorGeom && { main: B.editorGeom.main, tx: B.editorGeom.tx });
      if (k === "1280x720-ts125") check(`[${k}] Draft banner headline still follows the text-size setting (125/100 = 1.25)`, Math.abs(EG.bannerTitle.fs / results["1280x720-ts100"].after.editorGeom.bannerTitle.fs - 1.25) < 0.01, { fs125: EG.bannerTitle.fs, fs100: results["1280x720-ts100"].after.editorGeom.bannerTitle.fs });
      if (k === "1440x900-ts125") check(`[${k}] Draft banner headline still follows the text-size setting at 1440x900 (125/100 = 1.25)`, Math.abs(EG.bannerTitle.fs / results["1440x900-ts100"].after.editorGeom.bannerTitle.fs - 1.25) < 0.01, { fs125: EG.bannerTitle.fs, fs100: results["1440x900-ts100"].after.editorGeom.bannerTitle.fs });
      check(`[${k}] Draft saved-draft rows with a long title keep actions on one line without overflow`, (A.longSavedRows || []).length >= 1 && A.longSavedRows.every(r => r.sameLine && r.insideRow), A.longSavedRows);
      check(`[${k}] Draft Save with a long title focuses the new saved draft Open button`, okFocus(A.longSavedFocus, a => a.tag === "BUTTON" && a.txt === "Open" && a.inMain && a.fv && a.ring && a.inVp), A.longSavedFocus);
      /* Draft focus recovery */
      check(`[${k}] base Draft Analyze loses focus proven`, B.focus.draftAnalyze && B.focus.draftAnalyze.tag === "BODY", B.focus.draftAnalyze && B.focus.draftAnalyze.tag);
      check(`[${k}] base Draft analysis lands below the visible screen proven`, !!B.analysisGeom && B.analysisGeom.inVp === false && B.analysisGeom.focused === false, B.analysisGeom);
      check(`[${k}] Draft Analyze brings the analysis heading into view with focus`, !!A.analysisGeom && A.analysisGeom.inVp === true && A.analysisGeom.focused === true && A.analysisGeom.activeTag === "DIV" && A.focus.draftAnalyze && A.focus.draftAnalyze.cls.includes("draft-analysis-title") && A.focus.draftAnalyze.inMain, { geom: A.analysisGeom, f: A.focus.draftAnalyze });
      check(`[${k}] Draft saved-draft meta stays together on one line`, (A.savedRows || []).every(r => r.metaLines === 1), A.savedRows);
      if (k === "1280x720-ts125") check(`[${k}] base saved-draft meta splits after the middle dot proven`, !!openRowB && openRowB.metaLines >= 2, openRowB);
      check(`[${k}] base Draft Review loses focus proven`, B.focus.draftReview && B.focus.draftReview.tag === "BODY", B.focus.draftReview && B.focus.draftReview.tag);
      check(`[${k}] Draft Review focuses File this bill`, okFocus(A.focus.draftReview, a => a.tag === "BUTTON" && a.txt === "File this bill" && a.inMain && a.fv && a.ring && a.inVp), A.focus.draftReview);
      check(`[${k}] base Draft Return to editing loses focus proven`, B.focus.draftReturn && B.focus.draftReturn.tag === "BODY", B.focus.draftReturn && B.focus.draftReturn.tag);
      check(`[${k}] Draft Return to editing focuses Review for introduction`, okFocus(A.focus.draftReturn, a => a.id === "dbtn" && a.txt === "Review for introduction" && a.inMain && a.fv && a.ring && a.inVp), A.focus.draftReturn);
      check(`[${k}] Draft File this bill opens the Legislature with focus on main`, A.tabAfterFile === "Legislature" && A.focus.fileMain && A.focus.fileMain.id === "main-content" && A.playerBills.length === 1, { tab: A.tabAfterFile, f: A.focus.fileMain && A.focus.fileMain.id, bills: A.playerBills });
      check(`[${k}] Draft file parity (same bill, same slot)`, JSON.stringify(B.playerBills) === JSON.stringify(A.playerBills) && B.tabAfterFile === A.tabAfterFile, { b: B.playerBills, a: A.playerBills });
      check(`[${k}] Draft review card buttons fit`, !!A.reviewGeom && A.reviewGeom.btns.length === 2 && A.reviewGeom.inMain && A.reviewGeom.btns.every(b => b.h >= 24), A.reviewGeom);
      check(`[${k}] Draft final check after Review (clicked at the top of the Draft page) shows its heading and both buttons with focus on File this bill`, !!A.reviewBottomGeom && A.reviewBottomGeom.headInVp === true && A.reviewBottomGeom.btnsInVp === true && A.reviewBottomGeom.focused === true && okFocus(A.focus.draftReview2, a => a.tag === "BUTTON" && a.txt === "File this bill" && a.inMain && a.fv && a.ring && a.inVp), { g: A.reviewBottomGeom, f: A.focus.draftReview2 });
      check(`[${k}] base Draft final check leaves the file and return buttons below the screen after Review proven`, !!B.reviewBottomGeom && B.reviewBottomGeom.btnsInVp === false, B.reviewBottomGeom);
      if (k === "1280x720-ts125") check(`[${k}] base Review button is cut by the command bar at the top of the Draft page proven`, !!B.reviewReady && B.reviewReady.btn[1] > B.reviewReady.main[1], B.reviewReady);
      check(`[${k}] base Draft Save loses focus proven`, B.focus.draftSave && B.focus.draftSave.tag === "BODY", B.focus.draftSave && B.focus.draftSave.tag);
      check(`[${k}] Draft Save focuses the saved draft Open button`, okFocus(A.focus.draftSave, a => a.tag === "BUTTON" && a.txt === "Open" && a.inMain && a.fv && a.ring && a.inVp), A.focus.draftSave);
      check(`[${k}] base Draft Open loses focus proven`, B.focus.draftOpen && B.focus.draftOpen.tag === "BODY", B.focus.draftOpen && B.focus.draftOpen.tag);
      check(`[${k}] Draft Open keeps focus on the opened row Open button`, okFocus(A.focus.draftOpen, a => a.tag === "BUTTON" && a.txt === "Open" && a.inMain && a.fv && a.ring && a.inVp), A.focus.draftOpen);
      check(`[${k}] base Draft Delete loses focus proven`, B.focus.draftDelete && B.focus.draftDelete.tag === "BODY", B.focus.draftDelete && B.focus.draftDelete.tag);
      check(`[${k}] Draft Delete focuses the next saved draft Open button`, okFocus(A.focus.draftDelete, a => a.tag === "BUTTON" && a.txt === "Open" && a.inMain && a.fv && a.ring && a.inVp), A.focus.draftDelete);
      check(`[${k}] base Draft New draft loses focus proven`, B.focus.draftNew && B.focus.draftNew.tag === "BODY", B.focus.draftNew && B.focus.draftNew.tag);
      check(`[${k}] Deleting the last saved draft focuses New draft`, !!(A.focus.draftDeleteLast && A.deleteSteps && A.deleteSteps.length >= 1 && A.deleteSteps[A.deleteSteps.length - 1].left === 0) && okFocus(A.focus.draftDeleteLast.focus, a => a.tag === "BUTTON" && a.txt === "New draft" && a.inMain && a.fv && a.ring && a.inVp), A.focus.draftDeleteLast);
      check(`[${k}] Draft New draft focuses the title field`, okFocus(A.focus.draftNew, a => a.tag === "INPUT" && a.id === "ttl" && a.inMain && a.fv && a.ring && a.inVp), A.focus.draftNew);
      check(`[${k}] base Draft Accept revised loses focus proven`, !!(B.focus.draftAccept && B.focus.draftAccept.tag === "BODY"), B.focus.draftAccept && B.focus.draftAccept.tag);
      check(`[${k}] Draft Accept revised focuses Review for introduction`, okFocus(A.focus.draftAccept, a => a.id === "dbtn" && a.txt === "Review for introduction" && a.inMain && a.fv && a.ring && a.inVp) && A.acceptState.bad === 1 && A.acceptState.acc === 1 && A.acceptState.dbtn, { f: A.focus.draftAccept, st: A.acceptState });
      /* Legislature: stage tracker */
      check(`[${k}] base bill-card stage labels clipped proven`, !!B.stg && B.stg.clipped.length >= 2, B.stg && B.stg.clipped);
      check(`[${k}] bill-card stage labels fully visible (no clipping, no overlap)`, !!A.stg && A.stg.spans.length === 5 && A.stg.clipped.length === 0 && A.stg.overlap === 0 && A.stg.inCard, A.stg && { clipped: A.stg.clipped, overlap: A.stg.overlap, inCard: A.stg.inCard, spans: A.stg.spans.map(s => [s.t, s.w, s.cw, s.sw, s.y]) });
      /* Legislature: focus recoveries */
      check(`[${k}] base filter select loses focus after decorator proven`, B.focus.filterTrust && B.focus.filterTrust.tag === "BODY", B.focus.filterTrust && B.focus.filterTrust.tag);
      check(`[${k}] filter select keeps focus after decorator`, okFocus(A.focus.filterTrust, a => a.tag === "SELECT" && a.id === "lgx-filter" && a.inMain && a.fv && a.ring && a.inVp), A.focus.filterTrust);
      check(`[${k}] filter select keeps focus when reset to party`, okFocus(A.focus.filterParty, a => a.tag === "SELECT" && a.id === "lgx-filter" && a.fv && a.ring), A.focus.filterParty);
      check(`[${k}] base Project vote loses focus proven`, B.focus.projectVote && B.focus.projectVote.tag === "BODY", B.focus.projectVote && B.focus.projectVote.tag);
      check(`[${k}] Project vote keeps focus on the Project vote button`, okFocus(A.focus.projectVote, a => a.tag === "BUTTON" && /^Project vote/.test(a.aria || a.txt || "") && a.inMain && a.fv && a.ring && a.inVp), A.focus.projectVote);
      check(`[${k}] base Run the campaign loses focus proven`, B.focus.campaignOpen && B.focus.campaignOpen.tag === "BODY", B.focus.campaignOpen && B.focus.campaignOpen.tag);
      check(`[${k}] Run the campaign focuses Close campaign`, okFocus(A.focus.campaignOpen, a => a.tag === "BUTTON" && a.txt === "Close campaign" && a.inMain && a.fv && a.ring && a.inVp), A.focus.campaignOpen);
      check(`[${k}] base Close campaign loses focus proven`, B.focus.campaignClose && B.focus.campaignClose.tag === "BODY", B.focus.campaignClose && B.focus.campaignClose.tag);
      check(`[${k}] Close campaign focuses Run the campaign`, okFocus(A.focus.campaignClose, a => a.tag === "BUTTON" && /^(Run the campaign|Open campaign)$/.test(a.txt) && a.inMain && a.fv && a.ring && a.inVp), A.focus.campaignClose);
      check(`[${k}] chamber tabs keep focus`, okFocus(A.focus.chamberTab, a => a.id === "lgx-tab-SS" && a.inMain && a.fv && a.ring && a.inVp) && A.chvAfterTab === "SS" && okFocus(A.focus.chamberTabBack, a => a.id === "lgx-tab-SH" && a.fv && a.ring), { a: A.focus.chamberTab, chv: A.chvAfterTab, back: A.focus.chamberTabBack });
      check(`[${k}] U.S. House seating plan keeps 435 readable, separate seat tiles inside the plan`, !!A.ushSeats && A.ushSeats.count === 435 && A.ushSeats.minW >= 4.4 && A.ushSeats.minH >= 4.4 && A.ushSeats.minCentreDist > A.ushSeats.maxDim + 0.8 && A.ushSeats.inside === true, A.ushSeats);
      check(`[${k}] base U.S. House seat tiles are too small to read proven`, !!B.ushSeats && B.ushSeats.minW <= 3.0 && B.ushSeats.minH <= 3.6, B.ushSeats);
      /* Legislature: profile drawer */
      check(`[${k}] profile drawer opens with focus inside`, A.focus.drawerOpen && A.focus.drawerOpen.inDialog && A.focus.drawerOpen.tag === "BUTTON", A.focus.drawerOpen);
      check(`[${k}] base profile drawer close loses focus proven`, B.focus.drawerCloseEsc && B.focus.drawerCloseEsc.tag === "BODY", B.focus.drawerCloseEsc && B.focus.drawerCloseEsc.tag);
      check(`[${k}] profile drawer Escape returns focus to the member link`, okFocus(A.focus.drawerCloseEsc, a => a.tag === "BUTTON" && a.cls.includes("lgx-link") && a.txt === (A.drawerLink && A.drawerLink.txt) && a.inMain && a.fv && a.ring && a.inVp), { f: A.focus.drawerCloseEsc, opener: A.drawerLink });
      check(`[${k}] Open profile drawer closes back to Open profile`, A.focus.drawerOpenBtn && A.focus.drawerOpenBtn.inDialog && okFocus(A.focus.drawerCloseX, a => a.id === "lgx-profile" && a.inMain && a.fv && a.ring && a.inVp), { open: A.focus.drawerOpenBtn && A.focus.drawerOpenBtn.tag, close: A.focus.drawerCloseX });
      /* Legislature: details and division */
      check(`[${k}] Routine business toggles and keeps focus`, !!(A.routineFocus && A.routineOpen && A.routineOpen.open && A.routineFocus.tag === "SUMMARY" && A.routineOpen.rows > 0), { f: A.routineFocus, s: A.routineOpen });
      check(`[${k}] every bill card stage tracker is fully visible (no clipping, no overlap)`, Array.isArray(A.stgAll) && A.stgAll.length >= 1 && A.stgAll.every(c => c.spans === 5 && c.clipped.length === 0 && c.overlap === 0 && c.inCard), A.stgAll);
      check(`[${k}] committee cards in each row align their Members disclosure on one bottom edge`, Array.isArray(A.commAlign) && A.commAlign.length >= 1 && A.commAlign.every(r => r.n >= 2 && r.spread <= 1), A.commAlign);
      if (k === "1280x720-ts125") check(`[${k}] base committee rows misalign Members disclosure proven`, Array.isArray(B.commAlign) && B.commAlign.some(r => r.badges > 0 && r.spread > 10), B.commAlign);
      check(`[${k}] Chamber business rows give title and sponsor the full width with Project vote below`, Array.isArray(A.bizRows) && A.bizRows.length >= 1 && A.bizRows.every(r => r.mainW >= r.rowW - 2 && r.btnBelow && !r.overlaps && r.btnRight <= r.rowRight + 1), A.bizRows);
      if (k === "1280x720-ts125") check(`[${k}] base Chamber business row squeezes the sponsor beside the button proven`, Array.isArray(B.bizRows) && B.bizRows.some(r => r.mainW < r.rowW - 30 && !r.btnBelow), B.bizRows);
      check(`[${k}] Recorded division count labels fit inside their cells on one line with no overlap`, !!A.votes && A.votes.cells.length === 4 && A.votes.cells.map(c => c.label).join(",") === "Yea,Nay,Present,Not voting" && A.votes.cells.every(c => c.inside && c.sw <= c.cw + 1 && c.lines === 1 && c.csSW <= c.csCW + 1) && A.votes.collide === 0, A.votes);
      check(`[${k}] base Recorded division count labels overflow or wrap proven`, !!B.votes && B.votes.cells.some(c => c.sw > c.cw + 1 || c.lines > 1 || !c.inside || c.csSW > c.csCW + 1), B.votes);
      check(`[${k}] "Before you file" committee name stays on one line inside its card`, !!A.gateGeom && A.gateGeom.smallLines === 1 && A.gateGeom.smallInside, A.gateGeom);
      if (k === "1280x720-ts125" || k === "1440x900-ts125") check(`[${k}] base committee name breaks across two lines proven`, !!B.gateGeom && B.gateGeom.smallLines >= 2, B.gateGeom);
      check(`[${k}] Chamber figure numbers align on one baseline within each row`, !!A.figures && A.figures.aligned === true, A.figures && { rows: A.figures.rows, numSpread: A.figures.numSpread, cards: A.figures.cardsDetail });
      check(`[${k}] base Chamber figure labels push numbers out of line proven`, !!B.figures && B.figures.aligned === false, B.figures && { numSpread: B.figures.numSpread, cards: B.figures.cardsDetail });
      check(`[${k}] Draft suggestion chips stay above the bottom bar in the first screen`, !!A.tplGeom && A.tplGeom.chips === 10 && A.tplGeom.allInVp === true && A.tplGeom.minH >= 24 && A.tplGeom.rows.length >= 1, A.tplGeom);
      check(`[${k}] base Draft suggestion rows are cut by the bottom bar proven`, !!B.tplGeom && B.tplGeom.allInVp === false, B.tplGeom);
      check(`[${k}] every Legislature disclosure summary meets the 24px target floor`, Array.isArray(A.lgxSummaries) && A.lgxSummaries.length >= 3 && A.lgxSummaries.every(t => t.h >= 24), A.lgxSummaries);
      check(`[${k}] base Legislature record and history summaries fall below 24px proven`, Array.isArray(B.lgxSummaries) && B.lgxSummaries.some(t => t.h < 24), B.lgxSummaries);
      check(`[${k}] History summary reads "1 event", not "1 events"`, Array.isArray(A.lgxSummaries) && A.lgxSummaries.some(t => /^History \(1 event\)$/.test(t.t)) && !A.lgxSummaries.some(t => /\b1 events\b/.test(t.t)), A.lgxSummaries.filter(t => /^History/.test(t.t)));
      check(`[${k}] Laws evidence disclosure meets the 24px target floor`, Array.isArray(A.lawsTargets) && A.lawsTargets.length >= 1 && A.lawsTargets.every(t => t.h >= 24), A.lawsTargets);
      if (k === "1280x720-ts100" || k === "1440x900-ts100") check(`[${k}] base Laws evidence disclosure falls below 24px proven`, Array.isArray(B.lawsTargets) && B.lawsTargets.length >= 1 && B.lawsTargets.some(t => t.h < 24), B.lawsTargets);
      check(`[${k}] The Chamber figure cards sit inside their column in balanced rows`, !!A.figures && A.figures.cards === 4 && A.figures.balanced && A.figures.inside, A.figures);
      if (k === "1280x720-ts100" || k === "1280x720-ts125") check(`[${k}] base Chamber figures leave an orphan card proven`, !!B.figures && !B.figures.balanced, B.figures && B.figures.rows);
      check(`[${k}] Projected yea bill name ends on a word boundary with an ellipsis`, !!A.figures && A.figures.projClean, A.figures && A.figures.projText);
      check(`[${k}] selected chamber tab is marked by a filled background and bold weight, not colour alone`, !!A.chamberCue && /gradient/.test(A.chamberCue.bgImg || "") && A.chamberCue.weight >= 700, A.chamberCue);
      check(`[${k}] base selected chamber tab relies on colour alone proven`, !!B.chamberCue && B.chamberCue.weight < 700 && !/gradient/.test(B.chamberCue.bgImg || ""), B.chamberCue);
      check(`[${k}] Legislature disclosure toggles meet the 24px pointer target floor`, Array.isArray(A.lgxTargets) && A.lgxTargets.length >= 2 && A.lgxTargets.every(t => t.h >= 24), A.lgxTargets);
      check(`[${k}] base Legislature disclosure toggles fall below 24px proven`, Array.isArray(B.lgxTargets) && B.lgxTargets.length >= 2 && B.lgxTargets.some(t => t.h < 24), B.lgxTargets);
      check(`[${k}] Legislature panel headings and notes are not deferred with a placeholder height`, Array.isArray(A.panelDefer) && A.panelDefer.length >= 1 && A.panelDefer.every(v => v === "visible"), A.panelDefer);
      check(`[${k}] base Legislature panel headings and notes are deferred proven`, Array.isArray(B.panelDefer) && B.panelDefer.some(v => v === "auto"), B.panelDefer);
      check(`[${k}] recorded division opens and keeps focus on its summary`, !!(A.divisionFocus && A.divisionLoaded && A.divisionLoaded.open && A.divisionLoaded.search && A.divisionLoaded.names > 0 && A.divisionFocus.tag === "SUMMARY"), { f: A.divisionFocus, d: A.divisionLoaded });
      check(`[${k}] division name search filters in place and keeps focus`, !!A.voteSearch && A.voteSearch.active === true && A.voteSearch.shown > 0 && A.voteSearch.shown < (A.divisionLoaded ? A.divisionLoaded.names : 0), A.voteSearch);
      /* Laws */
      if (k === "1280x720-ts125") check(`[${k}] base Laws detail pane traps buttons in inner scroll proven`, !!B.lawsGeom && B.lawsGeom.top.innerScroll && B.lawsGeom.top.clippedInWrap.length > 0, B.lawsGeom && { innerScroll: B.lawsGeom.top.innerScroll, sh: B.lawsGeom.top.scrollH, ch: B.lawsGeom.top.clientH, clipTop: B.lawsGeom.top.clippedInWrap, clipBottom: B.lawsGeom.bottom.clippedInWrap, visBottom: B.lawsGeom.visibleAtBottom, top: B.lawsGeom.top, bottom: B.lawsGeom.bottom });
      check(`[${k}] Laws detail pane has no inner scroll and never clips its buttons`, !!A.lawsGeom && !A.lawsGeom.top.innerScroll && A.lawsGeom.top.overflowY === "visible" && A.lawsGeom.top.clippedInWrap.length === 0 && A.lawsGeom.top.clippedInDet.length === 0 && A.lawsGeom.bottom.clippedInWrap.length === 0 && A.lawsGeom.bottom.clippedInDet.length === 0 && A.lawsGeom.visibleAtBottom === true, A.lawsGeom && { top: A.lawsGeom.top, bottom: A.lawsGeom.bottom, vis: A.lawsGeom.visibleAtBottom });
      check(`[${k}] Laws search filters in place and keeps focus`, A.lawsSearch && A.lawsSearch.active && A.lawsSearch.focusId === "ch67-q" && A.lawsSearch.val === "health" && A.lawsSearch.count === 1 && /Showing 1 of/.test(A.lawsSearch.status), A.lawsSearch);
      check(`[${k}] Laws search clears back to the full register`, A.lawsSearchCleared && A.lawsSearchCleared.val === "" && A.lawsSearchCleared.focusId === "ch67-q" && A.lawsSearchCleared.rows === (A.lawsSearchCleared.rows | 0) && A.lawsSearchCleared.rows >= 6, A.lawsSearchCleared);
      check(`[${k}] Laws search with no match keeps focus and reports zero of six`, !!(A.lawsNoMatch && A.lawsNoMatch.active === true && A.lawsNoMatch.val === "zzzz" && A.lawsNoMatch.count === 0 && /Showing 0 of/.test(A.lawsNoMatch.status)), A.lawsNoMatch);
      check(`[${k}] Laws register keeps every law title on one line without clipping header or cells`, Array.isArray(A.lawsRows) && A.lawsRows.length >= 6 && A.lawsRows.every(r => r.lines === 1 && r.cellOver === 0) && A.lawsHeadOver === 0, { rows: A.lawsRows, headOver: A.lawsHeadOver });
      if (k === "1280x720-ts125" || k === "1280x720-ts100") check(`[${k}] base Laws register wraps law titles proven`, Array.isArray(B.lawsRows) && B.lawsRows.filter(r => r.lines >= 2).length >= 2, B.lawsRows);
      check(`[${k}] Laws provision reads "1 point", not "1 pts"`, /raise income tax by 1 point on incomes over \$200,000/.test(A.lawsDetailText || "") && !/\b1 pts\b/.test(A.lawsDetailText || ""), (A.lawsDetailText || "").slice(0, 180));
      check(`[${k}] Laws status chip filters and keeps focus`, A.lawsChip && A.lawsChip.tag === "BUTTON" && A.lawsChip.aria === null && A.lawsChipState && A.lawsChipState.on === "true" && A.lawsChipState.activeF === "susp" && A.lawsChipState.rows.length === 1 && /Tenant Stability Act/.test(A.lawsChipState.rows[0]), { f: A.lawsChip, s: A.lawsChipState });
      check(`[${k}] Laws status chip toggles off and restores rows`, A.lawsChipOff && A.lawsChipOff.on === "false" && A.lawsChipOff.rows >= 6, A.lawsChipOff);
      check(`[${k}] Laws row selection shows the detail and keeps focus on the row`, A.lawsRow && A.lawsRow.tag === "BUTTON" && A.lawsRowState && A.lawsRowState.title === "Tenant Stability Act" && A.lawsRowState.activeLaw === "4", { f: A.lawsRow, s: A.lawsRowState });
      check(`[${k}] Laws evidence details toggles with Enter and keeps focus`, !!(A.lawsMoreState && A.lawsMoreState.open && A.lawsMoreState.activeTag === "SUMMARY"), A.lawsMoreState);
      check(`[${k}] Laws screen action opens the Legislature with focus on main`, A.tabLawsGo === "Legislature" && A.focus.lawsToLegislature && A.focus.lawsToLegislature.id === "main-content", { tab: A.tabLawsGo, f: A.focus.lawsToLegislature && A.focus.lawsToLegislature.id });
      /* Clipping scans */
      for (const [name, c] of Object.entries(A.clips)) {
        check(`[${k}] ${name} no horizontal overflow or clipped controls/text`, c && c.mainOver <= 1 && c.viewOver <= 1 && c.own.length === 0 && c.anc.length === 0, c && { mainOver: c.mainOver, viewOver: c.viewOver, own: c.own.slice(0, 3), anc: c.anc.slice(0, 3) });
      }
      /* Tab walks */
      for (const [name, w] of Object.entries(A.walks)) {
        check(`[${k}] tab walk ${name}: ring, viewport and clearance`, w && w.stops >= 5 && w.badCount === 0 && (B.walks[name] ? B.walks[name].badCount === 0 : true), w);
      }
      /* Parity */
      check(`[${k}] save/RNG parity at every checkpoint (before = after)`, B.sig.length === A.sig.length && B.sig.every((s, i) => s.saveHash === A.sig[i].saveHash && s.saveLen === A.sig[i].saveLen && s.rng === A.sig[i].rng && s.label === A.sig[i].label), { b: B.sig.map(s => [s.label, s.saveLen, s.saveHash, s.rng]), a: A.sig.map(s => [s.label, s.saveLen, s.saveHash, s.rng]) });
      check(`[${k}] view text parity at every checkpoint (before = after)`, B.sig.length === A.sig.length && B.sig.every((s, i) => s.viewHash === A.sig[i].viewHash), { b: B.sig.map(s => [s.label, s.viewHash]), a: A.sig.map(s => [s.label, s.viewHash]) });
    }
    /* ---------------- App Settings: interface scale and text size ---------------- */
    const SCALE_CONFIGS = [
      { W: 1280, H: 720, sc: 125, ts: 100 },
      { W: 1280, H: 720, sc: 125, ts: 125 },
      { W: 1440, H: 900, sc: 125, ts: 125 },
      { W: 1920, H: 1080, sc: 125, ts: 125, safe: true },
      { W: 1280, H: 720, sc: 100, ts: 140, safe: true }
    ];
    settingsScale = { configs: SCALE_CONFIGS.map(keyOf), results: {} };
    for (const cfg of SCALE_CONFIGS) {
      const k = keyOf(cfg);
      console.log("== settings " + k);
      const before = await runMode(browser, cfg, "before");
      const after = await runMode(browser, cfg, "after");
      settingsScale.results[k] = { before, after };
      const B = before, A = after, EG = A.editorGeom;
      const at = ` at ${cfg.sc}% interface scale`;
      check(`[${k}] no page errors`, B.errors.length === 0 && A.errors.length === 0, { b: B.errors, a: A.errors });
      const inMain = (r, pad) => !!r && !!EG && r.top >= EG.main.top - 1 && r.bottom <= EG.main.bottom - pad;
      check(`[${k}] Draft editor keeps the title, text box, action bar and status line on the first screen${at}`, !!EG && inMain(EG.ttl, 2) && inMain(EG.tx, 2) && EG.tx.h >= 90 && inMain(EG.actions, 2) && inMain(EG.dst, 2) && EG.btns.length === 4 && EG.btns.every(b => b.inVp && b.h >= 28), EG && { main: EG.main, ttl: EG.ttl, tx: EG.tx, actions: EG.actions, dst: EG.dst, btns: EG.btns });
      check(`[${k}] Draft suggestion chips stay above the bottom bar in the first screen${at}`, !!A.tplGeom && A.tplGeom.chips === 10 && A.tplGeom.allInVp === true && A.tplGeom.minH >= 24 && A.tplGeom.rows.length >= 1, A.tplGeom);
      check(`[${k}] Draft banner keeps its painted title visible${at}`, !!EG && !!EG.bannerTitle && EG.bannerTitle.visible && EG.bannerTitle.t === "Write the law" && EG.banner && EG.banner.h >= 30 && EG.banner.h <= 145, EG && { banner: EG.banner, title: EG.bannerTitle });
      if (cfg.W === 1280) check(`[${k}] base Draft editor or suggestion chips are cut by the bottom bar before the fix proven${at}`, !!B.editorGeom && (B.editorGeom.tx.bottom > B.editorGeom.main.bottom + 20 || (B.tplGeom && B.tplGeom.allInVp === false)), { tx: B.editorGeom && B.editorGeom.tx, main: B.editorGeom && B.editorGeom.main, chips: B.tplGeom && { allInVp: B.tplGeom.allInVp, rows: B.tplGeom.rows, lastBottom: B.tplGeom.lastBottom, mainBottom: B.tplGeom.mainBottom } });
      check(`[${k}] base Draft Analyze and Review lose focus before the fix proven${at}`, !!B.focus.draftAnalyze && B.focus.draftAnalyze.tag === "BODY" && !!B.focus.draftReview && B.focus.draftReview.tag === "BODY", { a: B.focus.draftAnalyze && B.focus.draftAnalyze.tag, r: B.focus.draftReview && B.focus.draftReview.tag });
      check(`[${k}] Draft Analyze lands on the analysis heading with focus${at}`, !!A.analysisGeom && A.analysisGeom.inVp === true && A.analysisGeom.focused === true && A.analysisGeom.activeTag === "DIV", A.analysisGeom);
      check(`[${k}] Draft Review focuses File this bill${at}`, !!A.focus.draftReview && A.focus.draftReview.tag === "BUTTON" && A.focus.draftReview.txt === "File this bill" && A.focus.draftReview.inMain && A.focus.draftReview.fv && A.focus.draftReview.ring && A.focus.draftReview.inVp, A.focus.draftReview);
      check(`[${k}] Laws register keeps every title and enactment date on one line without clipping header or cells${at}`, Array.isArray(A.lawsRows) && A.lawsRows.length >= 6 && A.lawsRows.every(r => r.linesR === 1 && r.qlines === 1 && r.cellOver === 0) && A.lawsHeadOver === 0, { rows: A.lawsRows, headOver: A.lawsHeadOver });
      if (cfg.W === 1280 && cfg.sc === 125) check(`[${k}] base Laws register wraps titles or dates before the fix proven${at}`, Array.isArray(B.lawsRows) && B.lawsRows.some(r => r.linesR >= 2 || r.qlines >= 2 || r.cellOver > 0), B.lawsRows && B.lawsRows.map(r => ({ t: r.title.slice(0, 24), l: r.linesR, q: r.qlines, o: r.cellOver })));
      check(`[${k}] Laws detail pane has no inner scroll and never clips its buttons${at}`, !!A.lawsGeom && !A.lawsGeom.top.innerScroll && A.lawsGeom.top.overflowY === "visible" && A.lawsGeom.top.clippedInWrap.length === 0 && A.lawsGeom.top.clippedInDet.length === 0 && A.lawsGeom.bottom.clippedInWrap.length === 0 && A.lawsGeom.bottom.clippedInDet.length === 0 && A.lawsGeom.visibleAtBottom === true, A.lawsGeom && { top: A.lawsGeom.top, bottom: A.lawsGeom.bottom, vis: A.lawsGeom.visibleAtBottom });
      check(`[${k}] Recorded division count labels fit inside their cells on one line with no overlap${at}`, !!A.votes && A.votes.cells.length === 4 && A.votes.cells.map(c => c.label).join(",") === "Yea,Nay,Present,Not voting" && A.votes.cells.every(c => c.inside && c.sw <= c.cw + 1 && c.lines === 1 && c.csSW <= c.csCW + 1) && A.votes.collide === 0, A.votes);
      check(`[${k}] Chamber figure cards sit inside their column in balanced rows with aligned numbers${at}`, !!A.figures && A.figures.cards === 4 && A.figures.balanced && A.figures.inside && A.figures.aligned === true, A.figures && { rows: A.figures.rows, inside: A.figures.inside, aligned: A.figures.aligned, numSpread: A.figures.numSpread });
      const clipNames = ["draftEditor", "draftAnalysis", "draftReview", "laws", "draftLongSaved"];
      check(`[${k}] Draft and Legislature clipping scans stay clean${at}`, clipNames.every(n2 => A.clips[n2] && A.clips[n2].mainOver <= 1 && A.clips[n2].viewOver <= 1 && A.clips[n2].own.length === 0 && A.clips[n2].anc.length === 0), Object.fromEntries(clipNames.map(n2 => [n2, A.clips[n2] && { mainOver: A.clips[n2].mainOver, viewOver: A.clips[n2].viewOver, own: A.clips[n2].own.slice(0, 2), anc: A.clips[n2].anc.slice(0, 2) }])));
      check(`[${k}] save/RNG and view text parity hold before = after${at}`, B.sig.length === A.sig.length && B.sig.every((s, i) => s.saveHash === A.sig[i].saveHash && s.saveLen === A.sig[i].saveLen && s.rng === A.sig[i].rng && s.viewHash === A.sig[i].viewHash && s.label === A.sig[i].label), { n: A.sig.length });
    }
    /* ---------------- U.S. Senate member: five figure cards ---------------- */
    const EXTRA_CONFIGS = [
      { W: 1280, H: 720, ts: 125 },
      { W: 1440, H: 900, ts: 100 },
      { W: 1920, H: 1080, ts: 100 }
    ];
    chambersExtra = { configs: EXTRA_CONFIGS.map(keyOf), results: {} };
    const USS_FIX = () => {
      const M = G.USS, target = M.find(m => !m.P && m.id);
      if (!target) throw Error("no USS seat");
      seatPlayer("USS", target);
      G.off = 5; CHV = "USS"; HM = "party"; tab = "Legislature"; PRO = null;
      render();
    };
    const figFn = p => p.evaluate(() => {
      const dl = document.querySelector("main.view .lgx-figures"); if (!dl) return null;
      const dr = dl.getBoundingClientRect();
      const cards = [...dl.children].map(c => { const r = c.getBoundingClientRect(); return { t: (c.textContent || "").replace(/\s+/g, " ").trim().slice(0, 26), top: Math.round(r.top), b: Math.round(r.bottom), inCol: r.left >= dr.left - 1 && r.right <= dr.right + 1 }; });
      const rowsMap = new Map(); for (const c of cards) rowsMap.set(c.top, (rowsMap.get(c.top) || 0) + 1);
      const rows = [...rowsMap.values()];
      return { ch: typeof CHV !== "undefined" ? CHV : null, count: cards.length, mine: cards.some(c => /^Your schedule/i.test(c.t)), rows, balanced: rows.length === 1 || Math.max(...rows) - Math.min(...rows) <= 1, inCol: cards.every(c => c.inCol), cols: getComputedStyle(dl).gridTemplateColumns };
    });
    for (const cfg of EXTRA_CONFIGS) {
      const k = keyOf(cfg), modes = {};
      console.log("== senate member " + k);
      for (const mode of ["before", "after"]) {
        const ui = await openCareer(browser, cfg, mode), p = ui.p;
        await p.evaluate(USS_FIX);
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(650);
        modes[mode] = { fig: await figFn(p), errors: ui.errors };
        await p.evaluate(() => { const m = document.querySelector(".main"); if (m) m.scrollTop = 0; });
        await p.waitForTimeout(200);
        await shot(p, mode, cfg, "senate-figures");
        await ui.ctx.close();
      }
      chambersExtra.results[k] = { before: modes.before, after: modes.after };
      const B = modes.before, A = modes.after;
      check(`[${k}] U.S. Senate member figures show all five cards (Seats, Majority, Cloture, Projected yea, Your schedule)`, !!A.fig && A.fig.ch === "USS" && A.fig.count === 5 && A.fig.mine === true, A.fig);
      check(`[${k}] U.S. Senate member figures stay in balanced rows inside the column`, !!A.fig && A.fig.balanced === true && A.fig.inCol === true && (cfg.W >= 1920 ? A.fig.rows.length === 1 : A.fig.rows.length === 2 && A.fig.rows[0] === 3 && A.fig.rows[1] === 2), A.fig);
      if (cfg.W === 1440) check(`[${k}] base U.S. Senate member figures leave "Your schedule" alone on a second row proven`, !!B.fig && B.fig.balanced === false && B.fig.rows.join(",") === "4,1", B.fig);
      check(`[${k}] no page errors in the U.S. Senate member view`, B.errors.length === 0 && A.errors.length === 0, { b: B.errors, a: A.errors });
    }
  } finally {
    await browser.close();
    if (typeof server.close === "function") server.close();
  }
  const receipt = {
    harness: "candidate-qa/ch151-draft-laws-legislature.cjs",
    generatedAt: new Date().toISOString(),
    base: "b76f931125477db4f5e2cbd51a1f94b59eca430a",
    configs: CONFIGS.map(keyOf),
    checkCount: checks.length,
    failureCount: failures.length,
    failures,
    screenshots: shots,
    checks,
    results,
    settingsScale,
    chambersExtra
  };
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 1));
  console.log(`\nCH151 Draft/Laws/Legislature: ${checks.length} checks, ${failures.length} failures, ${shots.length} screenshots`);
  console.log("receipt:", receiptPath);
  if (failures.length) { console.log(JSON.stringify(failures.slice(0, 15), null, 1)); process.exit(1); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
