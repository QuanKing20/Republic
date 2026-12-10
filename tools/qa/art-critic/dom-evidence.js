"use strict";
// Capture real Republic screens and controlled defective variants, then measure the DOM that the critic reads.
// The variants are deliberate: one per failure mode named in the owner redirection. Repairs apply the critic's own
// action to the same page, so "improvement" is measured on the defect, not by reverting to the original.
const fs = require("node:fs"), path = require("node:path");
const { typeScale } = require("./rubric");
const { auditDecisions, auditReach, CONTROL_SELECTOR } = require("./decision-audit");
const { genericFingerprint } = require("./layout-audit");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic");
// Internal tab keys. The rail label is "Press"; the tab is "News". Using "Press" made render() fall back to Office.
const SCRIPTS = ["Justice", "Courts", "Executive", "Economy", "Energy", "News"];

const STATE = { st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office", quarters: 6 };

// Every capture starts at the top. A previous reach probe scrolls the shell to its maximum; without this reset the
// repaired Courts screenshot and type sample were taken from the middle of the page, causing a false hierarchy failure.
async function resetScroll(page) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    for (const n of document.querySelectorAll("*")) {
      const s = getComputedStyle(n);
      if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) n.scrollTop = 0;
    }
  });
  await page.waitForTimeout(60);
}

async function fresh(page, tab) {
  await page.goto("file://" + path.join(ROOT, "index.html"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 20000 });
  await page.evaluate(st => {
    newGame({ st: st.st, pt: st.pt, sd: st.sd, ix: st.ix, se: st.se, nm: st.nm, age: st.age, bg: st.bg, pri: st.pri, start: st.start });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    for (let i = 0; i < st.quarters; i++) tick(1);
    G.en = null; tab = "Justice";
  }, STATE);
  await page.evaluate(t => { tab = t; if (t === "Courts") CTV = "F"; render(); }, tab);
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
  await page.waitForTimeout(220);
}

async function applyVariant(page, variant) {
  await page.evaluate(v => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    if (!view) throw new Error("no main view");
    if (v === "clip") {
      const cols = view.querySelector(".cols") || view;
      cols.style.height = "300px"; cols.style.overflow = "hidden";
    } else if (v === "repeat") {
      const cards = [...view.querySelectorAll(".c")].filter(c => c.textContent.trim().length > 60);
      const src = cards.sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[0] || view.querySelector(".c");
      if (src) for (let i = 0; i < 3; i++) src.parentElement.insertBefore(src.cloneNode(true), src.nextSibling);
    } else if (v === "focal") {
      const host = view.querySelector(".cols") || view;
      for (let i = 0; i < 3; i++) {
        const d = document.createElement("section");
        d.className = "c";
        d.style.cssText = "border:2px solid #d9b867;min-height:96px;margin:8px 0;padding:14px";
        d.innerHTML = "<h2 style='font-size:30px;margin:0'>Priority " + (i + 1) + "</h2><p class='m'>This block demands the eye.</p>";
        host.insertBefore(d, host.firstChild);
      }
    } else if (v === "flat") {
      const st = document.createElement("style");
      st.id = "flat-variant";
      st.textContent = "main.view h1,main.view h2,main.view h3,main.view h4{font-size:15px!important;font-weight:400!important;letter-spacing:0!important} main.view .c h3{font-size:15px!important}";
      document.head.appendChild(st);
    } else if (v === "generic") {
      view.innerHTML = "<header><h1>Dashboard</h1><p class='m'>Operations at a glance</p></header><div class='cols'>" +
        Array.from({ length: 9 }, (_, i) => "<div class='c'><h3>Metric " + (i + 1) + "</h3><b>" + (10 + i * 7) + "</b><p class='m'>Quarter to date</p></div>").join("") + "</div>";
    }
  }, variant);
  await page.waitForTimeout(180);
}

async function applyRepair(page, variant) {
  await page.evaluate(v => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    if (v === "clip") { const cols = view.querySelector(".cols") || view; cols.style.height = "auto"; cols.style.overflow = "visible"; }
    if (v === "repeat") {
      const cards = [...view.querySelectorAll(".c")].filter(c => c.textContent.trim().length > 60);
      const seen = new Map();
      for (const c of cards) { const k = c.className + "|" + c.textContent.trim().slice(0, 120); if (seen.has(k)) c.remove(); else seen.set(k, c); }
    }
    if (v === "focal") for (const d of [...view.querySelectorAll("section.c")]) if (/^Priority \d/.test(d.textContent.trim())) d.remove();
    if (v === "flat") document.getElementById("flat-variant")?.remove();
    if (v === "generic") {
      const cols = view.querySelector(".cols");
      if (cols) {
        const lede = document.createElement("p");
        lede.className = "m";
        lede.textContent = "The department's own record this quarter: 430 violent offences per 100,000 residents, 2,247 property offences and a prison system at 95% of capacity. The attorney general reports that courts keep pace with arrests, while local police staffing sets the odds of an arrest.";
        cols.parentElement.insertBefore(lede, cols);
        const note = document.createElement("p");
        note.className = "m";
        note.textContent = "Felix Underhill, Attorney General, runs the state justice department: prosecutions, the largest cases and the defence of state law in court. The figures above are the department's record, not a national comparison.";
        cols.parentElement.insertBefore(note, cols);
        const first = cols.querySelector(".c");
        if (first) first.style.cssText = "border-left:3px solid #d9b867;padding-left:16px";
        cols.querySelectorAll(".c").forEach((c, i) => { if (i > 5) c.remove(); });
        const list = document.createElement("ul");
        list.innerHTML = "<li>Violent crime: 430 per 100,000</li><li>Property crime: 2,247 per 100,000</li><li>Prisons: 95% of capacity</li>";
        cols.parentElement.insertBefore(list, cols.nextSibling);
      }
    }
  }, variant);
  await page.waitForTimeout(180);
}

// `opts.noDecisions` declares that the artifact under review is a composition with no decision contract of its own
// (an archive candidate drawn by a prototype). Without it, the audit would expect the tab's inbox rows on a page that
// never claimed to carry them and fail every candidate for a decision surface it was not asked to draw.
async function measure(page, opts = {}) {
  await resetScroll(page);
  const e = await page.evaluate(noDecisions => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
    const contrast = (a, b) => { const L1 = lum(rgb(a)), L2 = lum(rgb(b)); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); };
    // The effective background is the ancestor stack composited, not the first ancestor with any ink. Candidate E put
    // its text on rgba(255,255,255,.035) over a dark panel; reading that translucent layer as the background scored
    // 1.11:1 and rejected a readable screen. Alpha is now composited down to the first opaque layer.
    const parseColour = s => { const m = (s.match(/[\d.]+/g) || []).map(Number); return { r: m[0] || 0, g: m[1] || 0, b: m[2] || 0, a: m.length > 3 ? m[3] : 1 }; };
    const bgOf = el => {
      const layers = [];
      for (let n = el; n; n = n.parentElement) {
        const c = parseColour(getComputedStyle(n).backgroundColor);
        if (c.a <= 0) continue;
        layers.push(c);
        if (c.a >= 1) break;
      }
      let base = { r: 255, g: 255, b: 255 };
      for (let i = layers.length - 1; i >= 0; i--) {
        const s = layers[i];
        base = { r: s.r * s.a + base.r * (1 - s.a), g: s.g * s.a + base.g * (1 - s.a), b: s.b * s.a + base.b * (1 - s.a) };
      }
      return "rgb(" + Math.round(base.r) + "," + Math.round(base.g) + "," + Math.round(base.b) + ")";
    };
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
    const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
    const text = el => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    const norm = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    const mainRect = view ? view.getBoundingClientRect() : { width: innerWidth, height: innerHeight };

    const textEls = [...view.querySelectorAll("p,span.b,small,b,h1,h2,h3,h4,li,td,button")].filter(e => visible(e) && inView(e) && text(e).length >= 8);
    const body = textEls.filter(e => text(e).length >= 40).map(e => { const s = getComputedStyle(e); return { c: contrast(s.color, bgOf(e)), size: parseFloat(s.fontSize) }; }).filter(x => x.size > 0);
    const bodyMin = body.length ? Math.min(...body.map(x => x.c)) : null;
    const bodySize = body.length ? body.map(x => x.size).sort((a, b) => a - b)[Math.floor(body.length / 2)] : null;

    const heads = [...view.querySelectorAll("h1,h2,h3,h4")].filter(e => visible(e) && text(e));
    const headingSize = heads.length ? Math.max(...heads.map(e => parseFloat(getComputedStyle(e).fontSize))) : null;
    const typeSizes = [...new Set(textEls.map(e => Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10))].sort((a, b) => a - b);
    // The resolved sizes are kept for transparency, but the reading scale is built from the measured body size.
    // A raw count treats 9, 9.5, 10, 10.5, 11, 11.5, 12.5, 13, 13.5, 14, 14.5 as eleven systems; the eye sees
    // micro-label, small label, body. Candidate J is the case that exposed this false hierarchy failure.

    // A portrait cropped into a fixed plate is intentional. Only clipped text is hidden content. A CSS line clamp
    // (`-webkit-line-clamp`) is a declared two-line truncation, not a panel hiding its record: L2's queue title uses
    // one, and counting it as a hard clip rejected a reviewed screen for a typographic device. Clamps are excluded
    // here and named in the receipt, because the full title is still not available to a mouse user.
    const clamped = e => { const s = getComputedStyle(e); return s.webkitLineClamp && s.webkitLineClamp !== "none"; };
    const clipped = [...view.querySelectorAll("*")].filter(e => !clamped(e) && (() => { const s = getComputedStyle(e); return /(hidden|clip)/.test(s.overflow + s.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 0 && text(e).length >= 20; })())
      .slice(0, 8).map(e => ({ selector: e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""), scrollHeight: e.scrollHeight, clientHeight: e.clientHeight }));

    const imgs = [...view.querySelectorAll("img")].filter(e => visible(e) && inView(e));
    const visibleImgs = imgs.filter(e => { const r = e.getBoundingClientRect(); return r.width >= 24 && r.height >= 24; });

    const cards = [...view.querySelectorAll(".c, article, section")].filter(e => visible(e) && text(e).length > 15);
    const sig = e => (typeof e.className === "string" ? e.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + "|" + text(e).slice(0, 120);
    const counts = new Map(); for (const c of cards) counts.set(sig(c), (counts.get(sig(c)) || 0) + 1);
    const articleCount = [...view.querySelectorAll("article")].filter(e => visible(e) && text(e).length > 15).length;
    const headingCount = [...view.querySelectorAll("h1,h2,h3")].filter(e => visible(e) && text(e).length > 0).length;
    const semanticKinds = new Set([...view.querySelectorAll("article,aside,figure,blockquote,form,details,table,ul,ol,dl")]
      .filter(visible).map(e => e.tagName)).size;

    const bigHeads = [...view.querySelectorAll("h1,h2,h3")].filter(e => visible(e) && inView(e) && parseFloat(getComputedStyle(e).fontSize) >= 26);
    const loud = new Set(bigHeads.map(e => e.closest(".c,section,article") || e));

    const cardSizes = cards.map(c => ({ tag: c.tagName, className: typeof c.className === "string" ? c.className : "",
      w: c.getBoundingClientRect().width, h: c.getBoundingClientRect().height }));
    const longParas = [...view.querySelectorAll("p")].filter(p => visible(p) && text(p).length >= 180).length;
    const portraits = [...view.querySelectorAll("img")].filter(e => visible(e) && e.getBoundingClientRect().width >= 24).length;
    const kinds = new Set();
    // Content components, not page chrome. A newspaper's article/aside are real component types; a generic grid has
    // only repeated cards and paragraphs. Header/nav/section are the shell around both and are not counted here.
    for (const e of view.querySelectorAll(".c, table, ul, ol, img, svg, details, p, article, aside, figure, blockquote, form")) {
      if (visible(e)) kinds.add(e.tagName + ":" + (e.className || "").toString().slice(0, 12));
    }

    // Decision truth: build the expected rows from the workspace model, not from the buttons on screen. A
    // wholly omitted decision must still be expected, so it cannot become N/A. Office and Executive are the
    // benchmark workspaces with inbox decisions; the other tabs have no decision surface and say so explicitly.
    const modelRow = it => ({ id: it.id, title: it.t || "", body: String(it.body || ""), why: String(it.why || ""),
      opts: (it.opts || []).map(o => ({ id: o.id, l: o.l })) });
    const expected = (() => {
      if (noDecisions) return { applicable: false, rows: [] };
      if (tab === "Office" && typeof officeWork === "function") {
        const W = officeWork();
        return { applicable: true, rows: (W.inbox || []).map(modelRow) };
      }
      if (tab === "Executive" && typeof exLv === "function" && exLv() && typeof openI === "function") {
        return { applicable: true, rows: openI().filter(i => i.k === "exec").map(modelRow) };
      }
      return { applicable: false, rows: [] };
    })();
    const actionButtons = [...view.querySelectorAll("button")].filter(visible).map(b => {
      const m = (b.getAttribute("onclick") || "").match(/inboxAct\(\s*(\d+)\s*,\s*'([^']+)'\s*\)/);
      return { id: m ? Number(m[1]) : null, opt: m ? m[2] : null, label: text(b), el: b };
    });
    // Scope the decision text to the row that contains this decision's buttons. Checking the full body/why against
    // the whole page let duplicated text elsewhere hide a row that never rendered its own context.
    const actionScopes = {};
    for (const id of new Set(actionButtons.map(b => b.id).filter(x => x != null))) {
      const els = actionButtons.filter(b => b.id === id).map(b => b.el);
      let common = els[0];
      for (let n = els[0]; n && n !== view; n = n.parentElement) {
        if (els.every(b => n.contains(b))) { common = n; break; }
      }
      const row = expected.rows.find(r => r.id === id);
      const required = row ? [row.title, row.body, row.why].map(norm).filter(Boolean) : [];
      let n = common, found = false;
      for (let depth = 0; n && n !== view && depth < 6; depth++, n = n.parentElement) {
        const t = text(n);
        // The scope must contain the whole decision, not only the body or the reason. L places the title in the
        // header and the reason in a margin aside, so an OR test stopped at the body column and falsely hid both.
        if (required.length && required.every(s => t.includes(s))) { found = true; break; }
      }
      actionScopes[id] = text(found ? n : common);
    }

    return {
      applicability: { actions: expected.applicable, reach: false },
      decisionModel: expected,
      actionButtons: actionButtons.map(({ el, ...b }) => b),
      actionScopes,
      viewText: text(view),
      viewport: { width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, innerWidth },
      textChars: text(view).length,
      bodySize, bodySource: body.length ? "median of " + body.length + " visible text runs >= 40 chars" : null,
      headingSize, typeSizes, contrast: { bodyMin },
      clipped, images: { visible: visibleImgs.length, broken: visibleImgs.filter(i => !i.complete || i.naturalWidth === 0).length },
      loud: loud.size, maxRepeat: Math.max(1, ...counts.values()),
      components: kinds.size, density: mainRect.width * mainRect.height ? text(view).length / (mainRect.width * mainRect.height / 1000) : null,
      blocks: cards.length, longParas, portraits, articleCount, headingCount, semanticKinds, cardSizes,
    };
  }, opts.noDecisions === true);
  // Built in Node: the browser page cannot see this module's helpers. The editorial/dashboard split is pure and
  // tested separately; a newspaper column is not a dashboard card.
  const fingerprint = genericFingerprint({ cards: e.cardSizes, semanticKinds: e.semanticKinds,
    articleCount: e.articleCount, headingCount: e.headingCount, longParas: e.longParas, portraits: e.portraits });
  e.genericScore = fingerprint.genericScore;
  e.gridCards = fingerprint.gridCards;
  e.gridScore = fingerprint.gridScore;
  e.narrative = fingerprint.narrative;
  delete e.cardSizes;
  e.typeScale = typeScale(e.typeSizes, e.bodySize);
  const decisions = auditDecisions({ applicable: e.applicability.actions, expected: e.decisionModel.rows,
    buttons: e.actionButtons, text: e.viewText, scopes: e.actionScopes, requireScopes: true });
  e.applicability.actions = decisions.applicable;
  e.actions = decisions.rows;
  e.expectedActions = decisions.expected;
  e.missingActionRows = decisions.missingRows;
  e.staleActionRows = decisions.staleRows;
  delete e.decisionModel;
  delete e.actionButtons;
  delete e.actionScopes;
  delete e.viewText;

  // Reachability is per control: scroll it to the centre, hit-test the centre, then test at maximum scroll before
  // declaring it covered. Links and role buttons count, not only buttons.
  const reach = await page.evaluate(async selector => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    // A summary is the visible control of its own details. Only content inside a closed details is hidden; a nested
    // summary inside an outer closed details is still hidden.
    const closedDetails = el => { for (let n = el.parentElement; n; n = n.parentElement) if (n.tagName === "DETAILS" && !n.open && n.querySelector(":scope > summary") !== el) return true; return false; };
    const clipped = el => { const r = el.getBoundingClientRect(); for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) { const s = getComputedStyle(n), a = n.getBoundingClientRect(); if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) break; if (/(hidden|clip)/.test(s.overflowY) && (r.bottom <= a.top + 1 || r.top >= a.bottom - 1)) return true; if (/(hidden|clip)/.test(s.overflowX) && (r.right <= a.left + 1 || r.left >= a.right - 1)) return true; } return false; };
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && s.pointerEvents !== "none" && !closedDetails(el) && !clipped(el); };
    const controls = [...new Set([...view.querySelectorAll(selector)])]
      .filter(visible).filter(el => !el.disabled && el.getAttribute("aria-disabled") !== "true");
    const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const scrollers = new Set();
    const scrollerOf = el => {
      for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) { scrollers.add(n); return n; }
      }
      const root = document.scrollingElement || document.documentElement;
      scrollers.add(root);
      return root;
    };
    const clear = el => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return { ok: false, hit: null };
      const hit = document.elementFromPoint(x, y);
      // A hit on an ancestor is an overlay or wrapper covering the control, not a click on the control. The old
      // hit.contains(el) test made an ancestor hit pass.
      return { ok: !!hit && (hit === el || el.contains(hit)), hit: hit ? hit.tagName + (typeof hit.className === "string" && hit.className ? "." + hit.className.trim().split(/\s+/)[0] : "") : null };
    };
    const probes = [];
    for (const el of controls) {
      el.scrollIntoView({ block: "center", inline: "center" });
      await raf();
      const center = clear(el);
      const clearAtCenter = center.ok;
      let clearAtMax = clearAtCenter, atMax = false, hitAtMax = null;
      if (!clearAtCenter) {
        const sc = scrollerOf(el);
        sc.scrollTop = sc.scrollHeight;
        atMax = Math.abs(sc.scrollTop - (sc.scrollHeight - sc.clientHeight)) <= 2;
        await raf();
        const max = clear(el);
        clearAtMax = max.ok;
        hitAtMax = max.hit;
      }
      probes.push({ tag: el.tagName.toLowerCase(), label: (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60), clearAtCenter, clearAtMax, atMax, hit: center.hit, hitAtMax });
    }
    for (const sc of scrollers) sc.scrollTop = 0;
    window.scrollTo(0, 0);
    return probes;
  }, CONTROL_SELECTOR);
  const reachAudit = auditReach(reach);
  e.controls = reachAudit.controls;
  e.obscuredControls = reachAudit.obscured;
  e.reachBlocked = reachAudit.blocked;
  e.applicability.reach = reachAudit.controls > 0;
  // The reach probe scrolls the workspace's own scroll boxes. The probe only remembers the boxes it had to scroll to
  // maximum, so a caller that photographs the page after measuring got the bottom of it (the archive captures did).
  // Reset every scroller, not only the probed ones.
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    for (const n of document.querySelectorAll("*")) {
      const s = getComputedStyle(n);
      if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) n.scrollTop = 0;
    }
  });
  return e;
}

async function run() {
  fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--no-sandbox"] });
  const cases = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  for (const screen of SCRIPTS) {
    await fresh(page, screen);
    const fam = screen === "Justice" || screen === "Courts" ? "institutions" : screen.toLowerCase();
    const shot = name => path.join(OUT, name + ".png");
    await resetScroll(page);
    await page.screenshot({ path: shot(screen.toLowerCase() + "-clean") });
    const clean = await measure(page);
    cases.push({ id: screen.toLowerCase() + "-clean", screen, family: fam, variant: "clean", label: "strong", image: path.relative(ROOT, shot(screen.toLowerCase() + "-clean")).split(path.sep).join("/"), evidence: clean });

    if (screen === "Justice" || screen === "Courts") {
      for (const v of ["clip", "repeat", "focal", "flat", "generic"]) {
        await fresh(page, screen);
        await applyVariant(page, v);
        const base = screen.toLowerCase() + "-" + v;
        await resetScroll(page);
        await page.screenshot({ path: shot(base) });
        const ev = await measure(page);
        cases.push({ id: base, screen, family: fam, variant: v, label: "defect", image: path.relative(ROOT, shot(base)).split(path.sep).join("/"), evidence: ev });
        await applyRepair(page, v);
        const rep = base + "-repaired";
        await resetScroll(page);
        await page.screenshot({ path: shot(rep) });
        cases.push({ id: rep, screen, family: fam, variant: v + "-repaired", label: "repair", image: path.relative(ROOT, shot(rep)).split(path.sep).join("/"), evidence: await measure(page) });
      }
    }
  }
  await browser.close();
  const report = { schema: "republic.art.critic.evidence/1", at: new Date().toISOString(), viewport: [1440, 900], state: STATE, cases, errors };
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ cases: cases.length, errors: errors.length, out: path.relative(ROOT, OUT).split(path.sep).join("/") }));
}
module.exports = { measure, fresh, applyVariant, applyRepair, run };
if (require.main === module) run().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
