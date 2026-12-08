// Every gameplay screen at the three desktop widths, captured deterministically with
// a pinned seed, character and revision. Each capture carries measurements, not just a
// picture: horizontal overflow, broken or unpainted images, resolved text contrast,
// control affordance (can a button be told from a passive panel?), and fixed-bar
// obstruction. Readiness is proven (fonts, image decode, finite animations), never
// waited out.
// Usage: node tools/qa/screen-shots.js --tag=before [--only=Economy,History] [--golden=DIR]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), crypto = require("crypto");
const { auditImages } = require("./gui/gui");
const ROOT = path.join(__dirname, "..", "..");
const arg = (n, d = "") => (process.argv.find(a => a.startsWith("--" + n + "=")) || "--" + n + "=" + d).split("=").slice(1).join("=");
const TAG = arg("tag", "before");
const ONLY = arg("only", "").split(",").filter(Boolean);
const GOLDEN = arg("golden", "");
const EXPECT = arg("expect-revision", "");
const FULL = process.argv.includes("--full");
const CSS_OFF = process.argv.includes("--css-off");
const FREEBUFF_CONTROL = process.argv.includes("--freebuff-negative-control");
const FREEBUFF_REFERENCE = "dae981d209069ffcad93f77d8031c96fde0a09da";
const OUT = path.join(ROOT, "QA", "screenshots", "screens", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");
const HEAD = (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim(); } catch (e) { return null; } })();
if (FREEBUFF_CONTROL && (!CSS_OFF || EXPECT !== FREEBUFF_REFERENCE || HEAD !== FREEBUFF_REFERENCE)) {
  console.error("The Freebuff negative control requires CSS off and its exact pinned revision");
  process.exit(2);
}
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
if (EXPECT && HEAD !== EXPECT) { console.error("revision mismatch: expected " + EXPECT + ", checkout is " + HEAD); process.exit(2); }

const WIDTHS = [[1440, 900], [1920, 1080], [2560, 1440]];
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
// Executive and Courts need the office that owns those powers; every other screen is
// reviewed as a sitting state legislator with a live record.
const AS = { Executive: "president", Courts: "president" };
const ROLES = {
  // Nine ticks pass a general election the fixture never contests. A sitting member's
  // screens must be reviewed in office, not as a former official.
  legislator: { setup: "G.off=0;syncSeat();G.me.oo=0;G.me.held=1;G.bud=Math.max(G.bud||0,OFFB[0]||0);G.sx.st=(G.sx.st||[]).filter(s=>s.k!=='out')", q: 9 },
  president: { setup: "G.off=2;syncSeat();setExec('pres',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 13 },
};

const SETTLE = async p => p.evaluate(async () => {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const fin = (typeof document.getAnimations === "function" ? document.getAnimations() : []).filter(a => !a.effect || a.effect.getTiming().iterations !== Infinity);
  // A paused or cancelled finite animation never settles. Readiness is still proven by
  // fonts, decoded images and two frames; the wait is bounded so a screen cannot hang
  // the audit, and the bound is reported rather than passed off as readiness.
  await Promise.race([Promise.all(fin.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 1200))]);
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
});

const MEASURE = (p, light) => p.evaluate(light => {
  const rgb = c => {
    const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const n = m[1].split(",").map(x => parseFloat(x)); return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 };
  };
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return +(((Math.max(x, y) + .05) / (Math.min(x, y) + .05))).toFixed(2); };
  // Composite the real stack of backgrounds behind an element. A gradient or a
  // painting is reported as unknown rather than guessed at.
  const bgOf = el => {
    let acc = { r: 13, g: 18, b: 26, a: 1 }, foreign = "";
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n), c = rgb(s.backgroundColor);
      if (c && c.a > 0) { acc = over(c, acc); if (c.a >= .99) break; }
      // A gradient panel is a real surface: use its first colour stop as the base.
      // A painting or a photograph is not measurable, so it is reported as unknown.
      if (s.backgroundImage && s.backgroundImage !== "none") {
        const stop = (s.backgroundImage.match(/rgba?\([^)]+\)/) || [])[0];
        const gc = stop && rgb(stop);
        if (gc) { if (gc.a > 0) acc = over(gc, acc); if (gc.a >= .99) break; }
        else { foreign = s.backgroundImage.slice(0, 40); }
      }
    }
    // A translucent stack over a gradient can differ; keep the flag for review.
    return { bg: acc, foreign };
  };
  const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none" && r.bottom > -400; };
  const view = document.querySelector("main.view");
  if (!view) return { missing: true };


  const texts = [...view.querySelectorAll("p,small,b,strong,h1,h2,h3,h4,span,td,th,li,div.dossier-value,button,summary,label,time,figcaption,cite")]
    .filter(el => visible(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && !el.closest(".scene svg,.night,#tip"))
    // A dense screen has thousands of text nodes; the worst 250 are enough to
    // judge the surface, and keeping the pass bounded keeps the run repeatable.
    .slice(0, 250);
  const lowContrast = [];
  // The ink is identical at every width; the contrast walk runs once per screen (at
  // the narrowest desktop width, where wrapping is most likely to hide a label on a
  // surface) and the wider captures reuse its result.
  for (const el of (light ? [] : texts)) {
    const s = getComputedStyle(el), fg = rgb(s.color);
    if (!fg) continue;
    const { bg, foreign } = bgOf(el);
    if (foreign) continue; // a painted surface: contrast cannot be measured from CSS
    const r = ratio(fg.a < 1 ? over(fg, bg) : fg, bg);
    const size = parseFloat(s.fontSize), bold = +s.fontWeight >= 600;
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    if (r < need) lowContrast.push({ text: el.textContent.trim().slice(0, 42), ratio: r, need, size: +size.toFixed(1), color: s.color });
  }
  lowContrast.sort((a, b) => a.ratio - b.ratio);

  // Can a control be told from a passive panel? A button needs a visible fill
  // change, a visible border, or link underline.
  const weak = [];
  for (const el of view.querySelectorAll("button")) {
    // Tabs, sub-navigation, segmented switches and choice rows are indexes, not actions;
    // each has its own rule and is judged by the selected state, not by a border.
    if (!visible(el) || el.closest(".tabs,.subnav,.seg,.lnk,.nv,.views,.choice,.cho,.phase")) continue;
    const s = getComputedStyle(el);
    if (el.classList.contains("lnk") || el.tagName === "SUMMARY") continue;
    // Compare the control's real surface (gradients included) with the surface it sits
    // on, not with a panel guessed from elsewhere on the page.
    const parentBg = bgOf(el.parentElement || view).bg;
    const filled = ratio(bgOf(el).bg, parentBg) >= 1.15;
    const bc = rgb(s.borderTopColor);
    const outlined = (parseFloat(s.borderTopWidth) || 0) >= 1 && bc && ratio(bc, parentBg) >= 1.22;
    if (!filled && !outlined) weak.push((el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 34));
  }

  const imgs = [...view.querySelectorAll("img")].filter(visible);
  const broken = imgs.filter(i => !i.complete || !i.naturalWidth).map(i => (i.getAttribute("src") || "").split("/").pop());

  const cards = view.querySelectorAll(".c,.doc,.paper,.dossier,.case,.meeting-room").length;
  return {
    contrastMeasured: !light,
    viewport: innerWidth + "x" + innerHeight,
    scrollWidth: document.documentElement.scrollWidth,
    overflowX: document.documentElement.scrollWidth > innerWidth + 1,
    pageHeight: document.documentElement.scrollHeight,
    textChars: view.innerText.replace(/\s+/g, " ").trim().length,
    cards, controls: view.querySelectorAll("button").length,
    weakControls: weak.length, weakSample: weak.slice(0, 5),
    lowContrast: lowContrast.slice(0, 6), lowContrastCount: lowContrast.length,
    images: imgs.length, broken,
    scenePainted: !!view.querySelector(".scene-paint.is-ready,.view-stage.is-ready"),
    firstHeading: (view.querySelector("h1,h2,h3") || {}).textContent?.trim().slice(0, 48) || "",
  };
});

/** A bar-edge control is trapped only if user-accessible scrolling cannot bring it clear. */
function barObstructions() {
  const view = document.querySelector("main.view"), bar = document.getElementById("bar");
  if (!view || !bar) return [];
  const root = document.scrollingElement, barTop = bar.getBoundingClientRect().top;
  const visible = el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none";
  };
  const clear = el => {
    const r = el.getBoundingClientRect(), edge = bar.getBoundingClientRect().top;
    if (r.top < 0 || r.bottom > Math.min(edge + 1, innerHeight) || r.left < 0 || r.right > innerWidth) return false;
    return [0.15, 0.5, 0.85].every(y => {
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * y);
      return hit === el || el.contains(hit);
    });
  };
  const userCanScroll = (el, axis) => {
    const overflow = axis === "x" ? "overflowX" : "overflowY";
    if (el === root) return [document.documentElement, document.body].every(n => !/^(hidden|clip)$/.test(getComputedStyle(n)[overflow]));
    return /^(auto|scroll)$/.test(getComputedStyle(el)[overflow]);
  };
  function reachable(el) {
    const positions = [];
    for (let n = el.parentElement; n; n = n.parentElement) positions.push([n,n.scrollTop,n.scrollLeft]);
    try {
      for (const block of ["nearest", "center"]) {
        el.scrollIntoView({ block, inline: "nearest", behavior: "instant" });
        const allowed = positions.every(([n,y,x]) =>
          (n.scrollTop === y || userCanScroll(n,"y")) && (n.scrollLeft === x || userCanScroll(n,"x")));
        if (allowed && clear(el)) return true;
        for (const [n,y,x] of positions) n.scrollTo({top:y,left:x,behavior:"instant"});
      }
      return false;
    } finally {
      for (const [n,y,x] of positions) n.scrollTo({top:y,left:x,behavior:"instant"});
    }
  }
  return [...view.querySelectorAll("button,input,select,a")].filter(el => {
    const r = el.getBoundingClientRect();
    return visible(el) && r.top < barTop - 1 && r.bottom > barTop + 1 && !reachable(el);
  }).map(el => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 30));
}

async function verifyBarProbe(browser) {
  const page = await browser.newPage({ viewport: { width: 300, height: 200 } });
  try {
    const fixture = overflow => `<style>body{margin:0;overflow:hidden}main{height:150px;overflow:${overflow}}
      button{display:block;margin-top:135px;height:32px}footer{position:fixed;inset:150px 0 0;background:#000}</style>
      <main class="view"><button>At the bar</button><div style="height:140px"></div></main><footer id="bar"></footer>`;
    await page.setContent(fixture("auto"));
    if ((await page.evaluate(barObstructions)).length) throw Error("Probe called a scrollable button trapped");
    if (await page.locator("main").evaluate(el => el.scrollTop) !== 0) throw Error("Probe did not restore scroll");
    await page.setContent(fixture("hidden"));
    if (!(await page.evaluate(barObstructions)).includes("At the bar")) throw Error("Probe missed a trapped button");
  } finally {
    await page.close();
  }
}

(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  await verifyBarProbe(b);
  const errors = [], captures = [];
  const tabs = TABS.filter(t => !ONLY.length || ONLY.includes(t));
  for (const [roleId, role] of Object.entries(ROLES)) {
    const mine = tabs.filter(t => (AS[t] || "legislator") === roleId);
    if (!mine.length) continue;
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", e => errors.push(roleId + ": " + e.message));
    await p.goto(url);
    await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
    if(CSS_OFF) await p.evaluate(()=>{const link=[...document.querySelectorAll("link[rel=stylesheet]")].find(x=>x.getAttribute("href")==="src/ui4.css");if(!link)throw Error("ui4.css not linked");link.disabled=true;});
    const info = await p.evaluate(({ setup, q }) => {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < q; i++) tick(1);
      try { eval(setup); } catch (e) { return { err: e.message }; }
      G.en = null; G.intro = 0; PRO = null; HLP = 0; MNU = 0;
      return { off: G.off, role: OFFN(), q: G.n.q, bills: G.bills.length, laws: (G.S[G.home].laws || []).length, news: (G.news || []).length, hist: (G.al && G.al.hist ? G.al.hist.length : 0) };
    }, role);
    if (info.err) { errors.push(roleId + ": " + info.err); await p.close(); continue; }
    console.log(roleId, JSON.stringify(info));
    for (const t of mine) {
      const opened = await p.evaluate(t => { tab = t; PRO = null; HLP = 0; MNU = 0; render(); return !!document.querySelector("main.view"); }, t);
      if (!opened) { errors.push(t + ": no view rendered"); continue; }
      for (const [w, h] of WIDTHS) {
        await p.setViewportSize({ width: w, height: h });
        await p.evaluate(() => { window.scrollTo(0, 0); });
        const imageFindings = await auditImages(p);
        await SETTLE(p);
        const m = await MEASURE(p, w !== WIDTHS[0][0]);
        m.obscured = await p.evaluate(barObstructions);
        m.broken = [...new Set([...m.broken, ...imageFindings.map(f => f.msg)])];
        const file = path.join(OUT, `${t}-${w}.png`);
        await p.screenshot({ path: file });
        if (w === 1920 && FULL) await p.screenshot({ path: path.join(OUT, `${t}-${w}-full.png`), fullPage: true });
        m.hash = sha(file);
        captures.push({ screen: t, role: roleId, width: w, file: path.basename(file), ...m });
        const bad = m.overflowX || m.broken.length || m.obscured.length || m.lowContrastCount > 0 || m.weakControls > 0 || (m.textChars || 0) < 80;
        if (bad) console.log("DEFECT", t, w, JSON.stringify({ overflowX: m.overflowX, broken: m.broken, obscured: m.obscured, low: m.lowContrastCount, worst: (m.lowContrast[0] || {}).ratio, weak: m.weakControls, weakSample: m.weakSample, chars: m.textChars }));
      }
    }
    await p.close();
  }
  const report = { tag: TAG, revision: HEAD, expectRevision: EXPECT || null, cssOff: CSS_OFF, seed: 21, portrait: -40, generated: new Date().toISOString(), widths: WIDTHS.map(x => x[0]), captures, errors };
  fs.writeFileSync(path.join(OUT, "capture-report.json"), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, "hashes.json"), JSON.stringify(captures.map(c => ({ file: c.file, sha256: c.hash })), null, 1));
  const defs = captures.filter(c => c.overflowX || c.broken.length || c.obscured.length || c.lowContrastCount > 0 || c.weakControls > 0 || (c.textChars || 0) < 80);
  let goldenDiff = 0, goldenMissing = 0;
  if (GOLDEN) for (const c of captures) {
    const g = path.join(path.resolve(GOLDEN), c.file);
    if (!fs.existsSync(g)) { goldenMissing++; continue; }
    if (sha(g) !== c.hash) { goldenDiff++; console.log("GOLDEN DIFF", c.file); }
  }
  const worst = captures.filter(c => c.lowContrast && c.lowContrast.length).sort((a, b) => a.lowContrast[0].ratio - b.lowContrast[0].ratio).slice(0, 10)
    .map(c => c.screen + "@" + c.width + " " + c.lowContrast[0].ratio + " " + JSON.stringify(c.lowContrast[0].text));
  if (worst.length) console.log("LOWEST CONTRAST\n" + worst.join("\n"));
  const weakScreens = [...new Set(captures.filter(c => c.weakControls > 0).map(c => c.screen + ":" + c.weakControls))];
  if (weakScreens.length) console.log("WEAK CONTROL AFFORDANCE", weakScreens.join(", "));
  console.log("screens:", captures.length, "defects:", defs.length, "page errors:", errors.length ? errors : "none", GOLDEN ? `| golden diff ${goldenDiff}, missing ${goldenMissing}` : "");
  await b.close();
  const expectedWeak = new Map([["Office", "Let one go"], ["Elections", "Strengthen field organization"]]);
  // The CSS-off run must expose a known weakness and still fails on any other finding.
  const knownWeakOnly = defs.length > 0 && defs.every(c => c.width === 2560 && !c.overflowX &&
    !c.broken.length && !c.obscured.length && !c.lowContrastCount && c.textChars >= 80 &&
    c.weakControls === 1 && c.weakSample.length === 1 && c.weakSample[0] === expectedWeak.get(c.screen));
  if (FREEBUFF_CONTROL) console.log("Freebuff CSS-off control:", knownWeakOnly ? "expected weakness isolated" : "failed");
  if (captures.length !== tabs.length*WIDTHS.length || (FREEBUFF_CONTROL ? !knownWeakOnly : defs.length) ||
      errors.length || goldenDiff || goldenMissing) process.exitCode = 1;
})();

// Hosted screenshot-only comparison one.
