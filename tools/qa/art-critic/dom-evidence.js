"use strict";
// Capture real Republic screens and controlled defective variants, then measure the DOM that the critic reads.
// The variants are deliberate: one per failure mode named in the owner redirection. Repairs apply the critic's own
// action to the same page, so "improvement" is measured on the defect, not by reverting to the original.
const fs = require("node:fs"), path = require("node:path");
const { typeScale } = require("./rubric");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "qa-report", "art-critic");
const SCRIPTS = ["Justice", "Courts", "Executive", "Economy", "Energy", "Press"];

const STATE = { st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office", quarters: 6 };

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

async function measure(page) {
  const e = await page.evaluate(() => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
    const contrast = (a, b) => { const L1 = lum(rgb(a)), L2 = lum(rgb(b)); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); };
    const bgOf = el => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && !/rgba?\(0, 0, 0, 0\)/.test(b)) return b; n = n.parentElement; } return "rgb(0,0,0)"; };
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
    const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
    const text = el => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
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

    // A portrait cropped into a fixed plate is intentional. Only clipped text is hidden content.
    const clipped = [...view.querySelectorAll("*")].filter(e => { const s = getComputedStyle(e); return /(hidden|clip)/.test(s.overflow + s.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 0 && text(e).length >= 20; })
      .slice(0, 8).map(e => ({ selector: e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : ""), scrollHeight: e.scrollHeight, clientHeight: e.clientHeight }));

    const imgs = [...view.querySelectorAll("img")].filter(e => visible(e) && inView(e));
    const visibleImgs = imgs.filter(e => { const r = e.getBoundingClientRect(); return r.width >= 24 && r.height >= 24; });

    const cards = [...view.querySelectorAll(".c, article, section")].filter(e => visible(e) && text(e).length > 15);
    const sig = e => (typeof e.className === "string" ? e.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + "|" + text(e).slice(0, 120);
    const counts = new Map(); for (const c of cards) counts.set(sig(c), (counts.get(sig(c)) || 0) + 1);

    const bigHeads = [...view.querySelectorAll("h1,h2,h3")].filter(e => visible(e) && inView(e) && parseFloat(getComputedStyle(e).fontSize) >= 26);
    const loud = new Set(bigHeads.map(e => e.closest(".c,section,article") || e));

    const sizes = cards.map(c => ({ w: c.getBoundingClientRect().width, h: c.getBoundingClientRect().height }));
    const equal = sizes.filter(x => x.w > 180 && x.h > 60);
    const gridScore = equal.length >= 8 ? 1 : equal.length >= 6 ? .6 : 0;
    const longParas = [...view.querySelectorAll("p")].filter(p => visible(p) && text(p).length >= 180).length;
    const portraits = [...view.querySelectorAll("img")].filter(e => visible(e) && e.getBoundingClientRect().width >= 24).length;
    const kinds = new Set();
    for (const e of view.querySelectorAll(".c, table, ul, ol, img, svg, details, p")) { if (visible(e)) kinds.add(e.tagName + ":" + (e.className || "").toString().slice(0, 12)); }
    const story = longParas > 0 || portraits > 0;
    const genericScore = gridScore * (story ? .35 : 1) * (kinds.size <= 3 ? 1 : .6);

    // Decision truth: only rows whose options were rendered on this screen. A screen with no inbox action has no
    // decision surface and is explicitly not applicable; a screen with buttons but no readable decision is missing.
    const genericLabel = /^(decide|confirm|continue|ok|okay|submit|yes|approve|accept|go)$/i;
    const inboxButtons = [...view.querySelectorAll("button")].filter(visible).map(b => {
      const m = (b.getAttribute("onclick") || "").match(/inboxAct\(\s*(\d+)\s*,\s*'([^']+)'\s*\)/);
      return { id: m ? Number(m[1]) : null, opt: m ? m[2] : null, label: text(b) };
    });
    const inboxIds = [...new Set(inboxButtons.map(b => b.id).filter(n => n != null))];
    const decisions = typeof openI === "function" ? openI().filter(i => inboxIds.includes(i.id)) : null;
    const actions = decisions && (inboxIds.length === 0 || decisions.length > 0) ? decisions.map(it => {
      const buttons = inboxButtons.filter(b => b.id === it.id);
      const rendered = [...new Set(buttons.map(b => b.opt).filter(Boolean))];
      const missing = (it.opts || []).filter(o => !rendered.includes(o.id));
      const genericButtons = buttons.filter(b => genericLabel.test((b.label || "").trim()));
      return {
        id: it.id, title: it.t, options: (it.opts || []).length, rendered: rendered.length,
        missingOptions: missing.length > 0, hidden: missing.map(o => o.l),
        genericHiddenChoice: genericButtons.length > 0 && (it.opts || []).length > 1 && missing.length > 0,
        titleOnly: rendered.length === 0, genericLabels: genericButtons.map(b => b.label),
      };
    }) : null;

    return {
      applicability: { actions: inboxIds.length > 0, reach: false },
      actions: actions || undefined,
      viewport: { width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, innerWidth },
      textChars: text(view).length,
      bodySize, bodySource: body.length ? "median of " + body.length + " visible text runs >= 40 chars" : null,
      headingSize, typeSizes, contrast: { bodyMin },
      clipped, images: { visible: visibleImgs.length, broken: visibleImgs.filter(i => !i.complete || i.naturalWidth === 0).length },
      loud: loud.size, maxRepeat: Math.max(1, ...counts.values()), genericScore,
      components: kinds.size, density: mainRect.width * mainRect.height ? text(view).length / (mainRect.width * mainRect.height / 1000) : null,
      blocks: cards.length, longParas,
    };
  });
  // Built in Node: the browser page cannot see this module's helpers.
  e.typeScale = typeScale(e.typeSizes, e.bodySize);

  // Reachability. A scrollable workspace can bring any control clear; a non-scrollable one cannot. Zero is valid.
  const reach = await page.evaluate(async () => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const buttons = [...view.querySelectorAll("button")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 1 && r.height > 1; });
    if (!buttons.length) return { controls: 0, obscured: 0, scrollable: false };
    // The scroll container is not always the view: the shell scrolls div.main while main.view stays its full height.
    // If any ancestor scrolls, every control can be brought clear of a bottom bar.
    let scroller = null;
    for (let n = view; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (/(auto|scroll)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 2) { scroller = n; break; }
    }
    const root = document.scrollingElement || document.documentElement;
    if (!scroller && /(auto|scroll)/.test(getComputedStyle(root).overflowY) && root.scrollHeight > innerHeight + 2) scroller = root;
    const scrollable = !!scroller;
    const hit = document.elementFromPoint(Math.round(innerWidth / 2), innerHeight - 8);
    const bar = hit && !hit.closest("main.view") && hit !== document.body && hit !== document.documentElement ? hit : null;
    const rect = bar ? bar.getBoundingClientRect() : null;
    const overlaps = rect ? buttons.filter(b => { const r = b.getBoundingClientRect(); return r.bottom > rect.top + 1 && r.top < innerHeight; }).length : 0;
    return { controls: buttons.length, obscured: scrollable ? 0 : overlaps, scrollable };
  });
  e.controls = reach.controls;
  e.obscuredControls = reach.obscured;
  e.applicability.reach = reach.controls > 0;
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
    await page.screenshot({ path: shot(screen.toLowerCase() + "-clean") });
    const clean = await measure(page);
    cases.push({ id: screen.toLowerCase() + "-clean", screen, family: fam, variant: "clean", label: "strong", image: path.relative(ROOT, shot(screen.toLowerCase() + "-clean")).split(path.sep).join("/"), evidence: clean });

    if (screen === "Justice" || screen === "Courts") {
      for (const v of ["clip", "repeat", "focal", "flat", "generic"]) {
        await fresh(page, screen);
        await applyVariant(page, v);
        const base = screen.toLowerCase() + "-" + v;
        await page.screenshot({ path: shot(base) });
        const ev = await measure(page);
        cases.push({ id: base, screen, family: fam, variant: v, label: "defect", image: path.relative(ROOT, shot(base)).split(path.sep).join("/"), evidence: ev });
        await applyRepair(page, v);
        const rep = base + "-repaired";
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
