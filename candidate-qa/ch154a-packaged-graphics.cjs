"use strict";
// CH154A — packaged graphics recovery checks for the real desktop launcher.
//
// Runs the desktop-preview launcher and audits every desktop tab at:
//   1280x720  @100% and @125% display scaling (1024x576 CSS, DPR 1.25)
//   1440x900  @100% and @125% display scaling (1152x720 CSS, DPR 1.25)
// plus 1280x720 / 1440x900 with 125% text scale (the Open your desk report case).
//
// The shared runtime inventory/launcher is owned by the integration lane and
// is NOT edited here. For local QA the script copies the profile to a temp
// directory, adds local resources that belong in the inventory (if absent),
// recomputes hashes from the current source, and starts the real launcher from
// that copy. The missing entries are printed and saved in the receipt so the
// packaging defect stays visible.
//
// Assertions per config/tab:
//   - no page errors, console errors or HTTP >= 400
//   - no document or main-column horizontal overflow
//   - no clipped text (overflow hidden/clip on an element with direct text)
//   - the active workspace is visible with meaningful content
//   - Laws / Stories centerpieces are inside the active CH67 workspace, visible,
//     positive size, exactly one, and stay single after navigation and re-render
//   - Laws keeps its search, row table and detail; Stories keeps its agenda cards
//   - every expected centerpiece on the other tabs is visible with positive size
//   - the command bar "Open your desk" (decision) button is clear of its
//     neighbours and the bar does not cover the scrolling content column
//   - the first-day Office "Open your desk" button does not overlap its text
//   - screenshots are written for every tab and config
//
// Usage:
//   node candidate-qa/ch154a-packaged-graphics.cjs [--out DIR] [--no-shots] [--strict-profile] [--port PORT]
//   --strict-profile tests the committed runtime inventory without repairing or rehashing it.
//   Set REPUBLIC_BROWSER / CHROMIUM_EXECUTABLE to use a chosen browser.
//   Provide playwright-core via NODE_PATH, a local install, or "playwright".

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.resolve(argValue("--root") || path.join(__dirname, "..", "desktop-preview"));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const TABS = ["Office", "Stories", "People", "Elections", "Chamber", "Draft", "Laws", "Executive", "Courts", "Justice", "Nation", "Economy", "Energy", "News", "History"];
const ROUTES = { Chamber: "Legislature", Nation: "State" };
const LABELS = { Draft: "Drafting", News: "Press" };
const EXPECTED_CP = {
  Office: "cp-career", Stories: "cp-stories", Elections: "cp-road",
  Laws: "cp-laws", Executive: "cp-exec", Courts: "cp-courts", Justice: "cp-justice",
  Nation: "cp-nation", Economy: "cp-econ", Energy: "cp-energy", News: "cp-press", History: "cp-record",
};
const CONFIGS = [
  { w: 1280, h: 720, dpr: 1, sc: 100, ts: 100, label: "1280x720-100" },
  { w: 1024, h: 576, dpr: 1.25, sc: 100, ts: 100, label: "1280x720-125" },
  { w: 1440, h: 900, dpr: 1, sc: 100, ts: 100, label: "1440x900-100" },
  { w: 1152, h: 720, dpr: 1.25, sc: 100, ts: 100, label: "1440x900-125" },
  { w: 1280, h: 720, dpr: 1, sc: 100, ts: 125, label: "1280x720-100-text125" },
  { w: 1440, h: 900, dpr: 1, sc: 100, ts: 125, label: "1440x900-100-text125" },
];

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}
const outDir = path.resolve(argValue("--out") || "ch154a-packaged-graphics-shots");
const writeShots = !process.argv.includes("--no-shots");

function localRefs(html) {
  const refs = new Set();
  const add = r => { if (r && !/^(?:https?:|data:|#|javascript:)/i.test(r)) refs.add(r.replace(/^\.\//, "").split(/[?#]/)[0]); };
  for (const m of html.replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*>/gi)) {
    const a = m[0].match(/\s(?:href|src|poster)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
    if (a) add(a[1] || a[2] || a[3]);
  }
  return refs;
}

function buildTempLauncher(root) {
  const prof = path.join(root, "tools/runtime-profile");
  const inv = JSON.parse(fs.readFileSync(path.join(prof, "inventory.json"), "utf8"));
  const refs = localRefs(fs.readFileSync(path.join(root, "index.html"), "utf8"));
  const srcDir = path.join(root, "src");
  for (const f of fs.readdirSync(srcDir)) {
    if (!/\.(js|css)$/.test(f)) continue;
    const s = fs.readFileSync(path.join(srcDir, f), "utf8");
    for (const m of s.matchAll(/assets\/[A-Za-z0-9_.\-\/]+\.(?:webp|png|jpg|jpeg|svg|ttf|woff2?|otf|mp3|ogg|wav)/g)) refs.add(m[0]);
    const keys = s.match(/OPTIONAL_SCENE_KEYS\s*=\s*\[([^\]]+)\]/);
    if (keys) for (const k of keys[1].matchAll(/["']([^"']+)["']/g)) refs.add(`assets/scenes/${k[1]}.webp`);
    // Scene paints also use literal scene keys in CSS/JS; add every existing scene file named by a key.
    for (const m of s.matchAll(/["'](people-hall|situation-room)["']/g)) refs.add(`assets/scenes/${m[1]}.webp`);
  }
  const missing = [];
  for (const rel of refs) {
    if (!fs.existsSync(path.join(root, rel))) continue;
    if (!(rel in inv)) { inv[rel] = sha(fs.readFileSync(path.join(root, rel))); missing.push(rel); }
  }
  for (const k of Object.keys(inv)) {
    const p = path.join(root, k);
    if (!fs.existsSync(p)) throw new Error(`inventory lists a missing file: ${k}`);
    inv[k] = sha(fs.readFileSync(p));
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rep-ch154a-qa-"));
  const rawInv = Buffer.from(JSON.stringify(inv, null, 2));
  fs.writeFileSync(path.join(dir, "inventory.json"), rawInv);
  let launchSrc = fs.readFileSync(path.join(prof, "launch.cjs"), "utf8");
  launchSrc = launchSrc.replace(/const INVENTORY_SHA="[a-f0-9]+"/, `const INVENTORY_SHA="${sha(rawInv)}"`);
  const launchPath = path.join(dir, "launch.cjs");
  fs.writeFileSync(launchPath, launchSrc);
  return { launcher: require(launchPath), missing, dir };
}

function loadPlaywright() {
  for (const mod of ["playwright-core", "playwright"]) {
    try { return require(mod); } catch (e) { /* try next */ }
  }
  throw new Error("playwright-core or playwright is required. Add it to NODE_PATH or install it locally.");
}

function browserPath() {
  const choices = [process.env.REPUBLIC_BROWSER, process.env.CHROMIUM_EXECUTABLE, process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  return choices.find(p => p && fs.existsSync(p));
}

const pageHelpers = () => {
  window.__qa = {
    rect(e) { const r = e.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1) }; },
    visible(e) { if (!(e instanceof Element)) return false; const s = getComputedStyle(e); return s.display !== "none" && s.visibility !== "hidden" && parseFloat(s.opacity) !== 0; },
    textRectsOutside(root, skip) {
      const out = [];
      const walk = n => {
        if (n === skip || (skip && skip.contains(n))) return;
        if (n.nodeType === 3 && n.textContent.trim()) {
          const range = document.createRange(); range.selectNodeContents(n);
          for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) out.push({ x: r.x, y: r.y, r: r.right, b: r.bottom });
          return;
        }
        for (const c of n.childNodes) walk(c);
      };
      walk(root);
      return out;
    },
    clippedText(scope) {
      const out = [];
      const walk = e => {
        if (!(e instanceof Element)) return;
        if (e.closest(".ch67-orig, .sr, .sr-only, [hidden], script, style")) return;
        const s = getComputedStyle(e);
        if (s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) === 0) return;
        const r = e.getBoundingClientRect();
        const direct = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
        if (r.width > 2 && r.height > 2 && direct && /(hidden|clip)/.test(s.overflow + s.overflowX + s.overflowY) &&
            (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)) {
          out.push({ tag: e.tagName, cls: String(e.className || "").slice(0, 40), txt: e.textContent.trim().replace(/\s+/g, " ").slice(0, 60),
            over: [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight] });
        }
        for (const c of e.children) walk(c);
      };
      walk(scope);
      return out;
    },
  };
};

(async () => {
  const { chromium } = loadPlaywright();
  const strictProfile = process.argv.includes("--strict-profile");
  const { launcher, missing, dir } = strictProfile
    ? { launcher: require(path.join(ROOT, "tools/runtime-profile/launch.cjs")), missing: [], dir: null }
    : buildTempLauncher(ROOT);
  const app = launcher.start(ROOT, { desktop: true, testPort: Number(argValue("--port") || 49340) });
  await app.listen();
  const exec = browserPath();
  const browser = await chromium.launch({ headless: true, executablePath: exec || undefined, args: ["--no-sandbox"] });
  fs.mkdirSync(outDir, { recursive: true });
  const failures = [];
  const receipt = { when: new Date().toISOString(), browser: exec || "playwright bundled", root: ROOT, profileMode: strictProfile ? "committed" : "temporary-repaired", packageReceipt: app.receipt, tempInventoryMissing: missing, configs: [], firstDay: [] };
  const fail = (cfg, where, msg) => { console.error(cfg, where, msg); failures.push(`${cfg} ${where}: ${msg}`); };

  try {
    for (const cfg of CONFIGS) {
      const { w, h, dpr, sc, ts, label } = cfg;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const p = await ctx.newPage();
      const runtime = [];
      p.on("pageerror", e => runtime.push("pageerror: " + e.message));
      p.on("console", m => { if (m.type() === "error") runtime.push("console: " + m.text()); });
      p.on("response", r => { if (r.status() >= 400) runtime.push(r.status() + " " + r.url()); });
      await p.goto(app.url);
      await p.waitForFunction(() => typeof newGame === "function");
      await p.evaluate(pageHelpers);

      // First-day Office screen with a waiting inbox item: the inline "Open your desk" button.
      await p.evaluate(([sc, ts]) => {
        newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "CH154A QA", start: "office", pri: ["edu", "hlt"] });
        MN.on = 0; post("con", { t: "A letter from a constituent", b: "Test body", opts: [{ id: "ok", l: "Noted" }] });
        stSet("sc", sc, true); stSet("ts", ts, true); tab = "Office"; PRO = null; render();
      }, [sc, ts]);
      await p.locator("main.view").waitFor();
      await p.evaluate(() => document.fonts && document.fonts.ready);
      await p.waitForTimeout(220);
      const first = await p.evaluate(() => {
        const q = window.__qa, btns = [...document.querySelectorAll(".step span button")].filter(b => /Open your desk/.test(b.textContent || ""));
        if (!btns.length) return { ok: false, reason: "Open your desk button missing" };
        const b = btns[0], span = b.parentElement, br = q.rect(b);
        const rects = q.textRectsOutside(span, b);
        const hits = rects.filter(r => !(r.r <= br.x + 1 || br.r <= r.x - 1 || r.b <= br.y + 1 || br.b <= r.y - 1));
        return { ok: q.visible(b) && br.w > 20 && br.h >= 24 && hits.length === 0 && span.scrollWidth <= span.clientWidth + 1,
          rect: br, span: q.rect(span), hits: hits.length, spanOverflow: span.scrollWidth - span.clientWidth };
      });
      receipt.firstDay.push({ cfg: label, ...first });
      if (!first.ok) fail(label, "Office first-day", "Open your desk button overlaps/clips its text: " + JSON.stringify(first));
      if (writeShots) await p.screenshot({ path: path.join(outDir, `${label}--Office-firstday.png`) });

      // Mid-career fixture: 8 quarters, in office, no election/moment overlay.
      await p.evaluate(([sc, ts]) => {
        G.inbox = []; G.intro = 0; MN.on = 0;
        for (let i = 0; i < 8; i++) tick(1);
        if (G.en) G.en.seen = 1; G.mm = [];
        stSet("sc", sc, true); stSet("ts", ts, true);
      }, [sc, ts]);

      const configReport = { label, width: w, height: h, dpr, ts, tabs: {} };
      for (const tabName of TABS) {
        const route = ROUTES[tabName] || tabName;
        const nav = p.locator(`nav .nv[aria-label="${LABELS[tabName] || tabName}"]`);
        await nav.click();
        await p.locator(`main.view[data-screen="${route}"]`).waitFor({timeout:5000});
        const actualRoute = await p.locator("main.view").getAttribute("data-screen");
        const activeNav = await p.locator("nav .nv.on").evaluateAll(els => els.map(el => el.getAttribute("aria-label")));
        if (actualRoute !== route || activeNav.length !== 1 || activeNav[0] !== (LABELS[tabName] || tabName)) fail(label, tabName, "wrong active navigation item or route: " + JSON.stringify({actualRoute, activeNav}));
        if (tabName === "Chamber") await p.locator("main.view .lgx").waitFor({timeout:5000});
        await p.waitForTimeout(320);
        const m = await p.evaluate(([tabName, expected]) => {
          const q = window.__qa, v = document.querySelector("main.view"), main = document.querySelector(".shell > .main");
          if (!v || !main) return { fatal: "no active view" };
          const rootOver = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const mainOver = main.scrollWidth - main.clientWidth;
          const cpAll = [...document.querySelectorAll(".cp, .cp-laws, .cp-stories")];
          const cps = cpAll.map(e => { const r = q.rect(e), s = getComputedStyle(e); return { cls: String(e.className), w: r.w, h: r.h, x: r.x, y: r.y, b: r.b, visible: q.visible(e) && r.w > 0 && r.h > 0, inOrig: !!e.closest(".ch67-orig"), inWs: !!e.closest(".ch67-ws"), inView: v.contains(e), text: (e.innerText || "").replace(/\s+/g, " ").trim() }; });
          const inOrig = document.querySelectorAll(".ch67-orig .cp, .ch67-orig .cp-laws, .ch67-orig .cp-stories").length;
          const expectedCp = expected ? cps.filter(c => c.cls.split(/\s+/).includes(expected)) : [];
          const ws = document.querySelector(".ch67-ws");
          const ch67 = ws ? {
            cpLaws: ws.querySelectorAll(":scope > .cp-laws").length, cpStories: ws.querySelectorAll(":scope > .cp-stories").length,
            search: !!ws.querySelector('input[type="search"], input[placeholder*="Search"], input'),
            rows: ws.querySelectorAll(".ch67-row").length, files: ws.querySelectorAll(".ch67-card, .ch67-file").length,
            detailWrap: ws.querySelectorAll(".ch67-detail-wrap, .ch67-detail").length,
            agenda: ws.querySelectorAll(".ch67-agenda").length,
            detailText: (ws.querySelector(".ch67-detail-wrap, .ch67-detail")?.innerText || "").trim().length,
            wsVisible: q.visible(ws) && q.rect(ws).w > 0 && q.rect(ws).h > 0,
          } : null;
          const bar = document.querySelector("#bar.cmd");
          let barCheck = null;
          if (bar) {
            const kids = [...bar.children].filter(e => q.visible(e) && q.rect(e).w > 0 && q.rect(e).h > 0).map(e => ({ cls: String(e.className), ...q.rect(e), text: (e.textContent || "").trim().slice(0, 24) }));
            const overlaps = [];
            for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
              const a = kids[i], b = kids[j];
              if (!(a.r <= b.x + 0.5 || b.r <= a.x + 0.5 || a.b <= b.y + 0.5 || b.b <= a.y + 0.5)) overlaps.push([a.cls, b.cls]);
            }
            const dec = bar.querySelector(".dec"), nx = bar.querySelector(".nx");
            let decGap = null;
            if (dec && nx && q.visible(nx) && q.rect(nx).w > 0) { const dr = q.rect(dec), nr = q.rect(nx); decGap = +(nr.x - dr.r).toFixed(1); }
            const mainR = q.rect(main), barR = q.rect(bar);
            barCheck = { dec: dec ? q.rect(dec) : null, decText: dec ? (dec.textContent || "").trim() : "", decGap, overlaps, barTop: barR.y, mainBottom: mainR.b, barBelowMain: barR.y >= mainR.b - 1 };
          }
          return {
            rootOver, mainOver, cps, inOrig, expectedCp, ch67,
            clipped: q.clippedText(v).slice(0, 6), clippedN: q.clippedText(v).length,
            childCount: v.children.length, mainWH: [main.clientWidth, main.clientHeight], viewTextLen: (v.innerText || "").trim().length,
            barCheck,
            badImgs: [...v.querySelectorAll("img")].filter(i => { const r = q.rect(i); return r.w > 0 && r.h > 0 && i.complete && i.naturalWidth === 0; }).map(i => i.getAttribute("src")),
          };
        }, [tabName, EXPECTED_CP[tabName] || null]);
        if (tabName === "Courts") {
          const bench = await p.locator("main.view .cp-bench").evaluate(bar => {
            const counts = bar.getAttribute("aria-label").split(", ").filter(x=>parseInt(x,10)>0);
            const labels = [...bar.nextElementSibling.children].map(el=>el.textContent.trim());
            const widths = [...bar.children].map(el=>el.getBoundingClientRect().width);
            const unit = widths.reduce((a,b)=>a+b,0)/counts.reduce((a,b)=>a+parseInt(b,10),0);
            return {counts,labels,widths,unit};
          });
          if (bench.counts.join()!==bench.labels.join() || bench.counts.length!==bench.widths.length ||
              bench.widths.some((w,i)=>!(w>0) || Math.abs(w-parseInt(bench.counts[i],10)*bench.unit)>1)) {
            fail(label,tabName,"bench legend or proportions disagree "+JSON.stringify(bench));
          }
        }
        if (tabName === "People") {
          const portraits = await p.locator("main.view .people-strip .ps:visible").evaluateAll(async frames =>
            Promise.all(frames.map(async frame => {
              const image = frame.querySelector("img");
              if (!image) return false;
              try { await image.decode(); } catch { return false; }
              return image.clientWidth > 0 && image.clientHeight > 0 && window.__qa.visible(image);
            })));
          if (portraits.length < 3 || !portraits.every(Boolean)) fail(label, tabName, "missing leader portraits in visible frames");
        }
        if (tabName === "Stories") {
          const clear = await p.locator(".ch67-ws .cps-card button.ch67-open-file").evaluateAll(links => links.length > 0 && links.every(el => {
            const css = getComputedStyle(el);
            return css.backgroundImage === "none" && /^rgba\([^)]+, 0(?:\.0[0-9]+)?\)$/.test(css.backgroundColor);
          }));
          if (!clear) fail(label, tabName, "missing or opaque story targets");
        }
        if (m.fatal) { fail(label, tabName, m.fatal); continue; }
        if (m.rootOver !== 0) fail(label, tabName, "document horizontal overflow " + m.rootOver);
        if (m.mainOver !== 0) fail(label, tabName, "main column horizontal overflow " + m.mainOver);
        if (m.viewTextLen < 20) fail(label, tabName, "active view has no meaningful text");
        if (m.badImgs.length) fail(label, tabName, "broken visible images: " + m.badImgs.join(", "));
        if (m.clippedN) fail(label, tabName, "clipped text: " + JSON.stringify(m.clipped));
        for (const c of m.cps) {
          if (!c.visible || c.inOrig || !c.inView) fail(label, tabName, "centerpiece not visible in active view: " + JSON.stringify(c));
        }
        if (m.inOrig) fail(label, tabName, "centerpiece still inside hidden .ch67-orig: " + m.inOrig);
        if (EXPECTED_CP[tabName]) {
          if (m.expectedCp.length !== 1) fail(label, tabName, `expected exactly one visible .${EXPECTED_CP[tabName]}, found ${m.expectedCp.length}`);
          const c = m.expectedCp[0];
          if (c && (c.w < 200 || c.h < 50 || c.text.length < 20)) fail(label, tabName, "centerpiece lacks meaningful visible content: " + JSON.stringify(c));
          if (c && !(c.y < 1e9 && c.b > 0)) fail(label, tabName, "centerpiece outside vertical viewport");
        }
        if (tabName === "Laws") {
          if (!m.ch67 || !m.ch67.wsVisible) fail(label, "Laws", "CH67 workspace missing");
          else {
            if (m.ch67.cpLaws !== 1) fail(label, "Laws", "expected one .cp-laws directly in .ch67-ws, got " + m.ch67.cpLaws);
            if (!m.ch67.search) fail(label, "Laws", "search input missing");
            if (m.ch67.rows < 1) fail(label, "Laws", "law table rows missing");
            if (m.ch67.detailWrap < 1 || m.ch67.detailText < 20) fail(label, "Laws", "law detail panel missing or empty");
            const c = m.cps.find(c => c.cls.split(/\s+/).includes("cp-laws"));
            if (!c || !/LAWS ENACTED PER YEAR/i.test(c.text) || !/WHAT BECAME OF/i.test(c.text)) fail(label, "Laws", "centerpiece content missing (chart/status): " + (c ? c.text.slice(0, 120) : "none"));
          }
        }
        if (tabName === "Stories") {
          if (!m.ch67 || !m.ch67.wsVisible) fail(label, "Stories", "CH67 workspace missing");
          else {
            if (m.ch67.cpStories !== 1) fail(label, "Stories", "expected one .cp-stories directly in .ch67-ws, got " + m.ch67.cpStories);
            if (m.ch67.files < 1) fail(label, "Stories", "story cards missing");
            if (m.ch67.agenda < 1) fail(label, "Stories", "agenda missing");
            const c = m.cps.find(c => c.cls.split(/\s+/).includes("cp-stories"));
            if (!c || !/FILE/i.test(c.text) || !/open/i.test(c.text)) fail(label, "Stories", "centerpiece content missing (file board): " + (c ? c.text.slice(0, 120) : "none"));
          }
        }
        if (m.barCheck) {
          const b = m.barCheck;
          if (b.overlaps.length) fail(label, tabName, "command bar controls overlap: " + JSON.stringify(b.overlaps));
          if (b.decGap != null && b.decGap < 8) fail(label, tabName, `Open your desk button is too close to next-election text (${b.decGap}px)`);
          if (!b.barBelowMain) fail(label, tabName, "command bar overlaps the content column");
          if (tabName === "Laws" && b.dec && b.decGap == null) fail(label, tabName, "decision button or next-election label missing");
        }
        configReport.tabs[tabName] = {
          route: actualRoute, activeNav, rootOver: m.rootOver, mainOver: m.mainOver, cp: m.expectedCp.map(c => `${c.cls}:${c.w}x${c.h}`),
          bar: m.barCheck ? { dec: m.barCheck.dec, decGap: m.barCheck.decGap, overlaps: m.barCheck.overlaps } : null,
        };
        if (writeShots) await p.screenshot({ path: path.join(outDir, `${label}--${tabName}.png`) });
      }

      // Navigate away and back twice: centerpieces must not duplicate or move out of the active workspace.
      for (const [tabName, sel, expectTxt] of [["Laws", ".cp-laws", "LAWS ENACTED"], ["Stories", ".cp-stories", "FILE"]]) {
        for (let i = 0; i < 2; i++) {
          await p.evaluate(() => { tab = "Office"; PRO = null; render(); });
          await p.waitForTimeout(120);
          await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName);
          await p.waitForTimeout(260);
        }
        const re = await p.evaluate(([sel, txt]) => {
          const q = window.__qa, list = [...document.querySelectorAll(sel)];
          const active = list.filter(e => e.closest(".ch67-ws") && !e.closest(".ch67-orig") && q.visible(e));
          const r = active[0] ? q.rect(active[0]) : null;
          return { count: list.length, active: active.length, orig: document.querySelectorAll(".ch67-orig " + sel).length, rect: r, text: active[0] ? active[0].innerText.replace(/\s+/g, " ") : "" };
        }, [sel, expectTxt]);
        if (re.count !== 1 || re.active !== 1 || re.orig !== 0 || !re.rect || re.rect.w < 200 || re.rect.h < 50 || !re.text.toUpperCase().includes(expectTxt))
          fail(label, tabName + " after navigation", "duplicate/hidden/lost centerpiece: " + JSON.stringify(re));
      }
      // Re-render twice on Laws without changing tab.
      await p.evaluate(() => { tab = "Laws"; PRO = null; render(); render(); });
      await p.waitForTimeout(260);
      const rr = await p.evaluate(() => ({ count: document.querySelectorAll(".cp-laws").length, inWs: document.querySelectorAll(".ch67-ws > .cp-laws").length, rows: document.querySelectorAll(".ch67-row").length }));
      if (rr.count !== 1 || rr.inWs !== 1 || rr.rows < 1) fail(label, "Laws after re-render", "duplicate or lost centerpiece: " + JSON.stringify(rr));

      // Keyboard focus: first Tab from the document must land on a focusable control with a visible ring.
      await p.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); document.body.focus && document.body.focus(); });
      await p.keyboard.press("Tab");
      const focus = await p.evaluate(() => {
        const e = document.activeElement, s = e && e !== document.body ? getComputedStyle(e) : null;
        const ring = !!s && ((parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== "none") || (s.boxShadow && s.boxShadow !== "none"));
        return { ok: !!e && e !== document.body && !!s && e.matches(":focus-visible") && ring, tag: e ? e.tagName : null, cls: e ? String(e.className || "").slice(0, 40) : null, ring: !!ring };
      });
      if (!focus.ok) fail(label, "keyboard focus", "first Tab has no visible focus ring: " + JSON.stringify(focus));
      configReport.focus = focus;

      const actualRoutes = Object.values(configReport.tabs).map(t => t.route);
      if (actualRoutes.length !== TABS.length || new Set(actualRoutes).size !== TABS.length) fail(label, "navigation coverage", "expected 15 distinct actual routes: " + JSON.stringify(actualRoutes));
      const errs = [...new Set(runtime)];
      if (errs.length) fail(label, "runtime", errs.join(" | "));
      receipt.configs.push({ ...configReport, runtimeErrors: errs });
      await ctx.close();
      console.log(`${label}: ${Object.keys(configReport.tabs).length} tabs checked, runtime errors ${errs.length}, failures so far ${failures.length}`);
    }
  } finally {
    await browser.close();
    await new Promise(r => { try { app.server.close(r); } catch (e) { r(); } });
    try { if (dir) fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* temp cleanup best effort */ }
  }
  receipt.failures = failures;
  receipt.passed = failures.length === 0;
  fs.writeFileSync(path.join(outDir, "ch154a-packaged-graphics-receipt.json"), JSON.stringify(receipt, null, 2));
  if (missing.length) console.log("Shared inventory entries missing (added to temp QA copy only): " + missing.join(", "));
  if (failures.length) {
    console.error(`CH154A packaged graphics checks FAILED (${failures.length}):`);
    for (const f of failures) console.error(" - " + f);
    process.exitCode = 1;
  } else {
    console.log(`CH154A packaged graphics checks PASSED: ${CONFIGS.length} configs, ${TABS.length} tabs each. Screenshots: ${outDir}`);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
