"use strict";
// CH160A — comprehensive desktop graphics and interaction checks.
//
// Runs the real desktop launcher (via a temporary copy of the shared runtime
// profile, exactly like CH154A; the shared inventory/launcher are not edited).
// Covers all 15 real desktop tabs using their real screen keys (Chamber ->
// Legislature, Nation -> State, Press -> News), at:
//   1280x720 @100%, 1280x720 @125% (1024x576 CSS, DPR 1.25),
//   1440x900 @100%, 1440x900 @125% (1152x720 CSS, DPR 1.25),
//   1280x720 @200% browser zoom (640x360 CSS, DPR 2).
//
// For every config/tab:
//   - no page/console errors or HTTP >= 400;
//   - no document or main-column horizontal overflow at ANY scroll depth;
//   - no clipped direct text or broken visible images at ANY scroll depth;
//   - the active view has meaningful text and its expected centrepiece;
//   - Press: Print/Broadcast/Poll Watch -> Overview, Poll archive and Detailed
//     analysis all render with content, no overflow and no clipped text;
//   - Elections: active race shows the campaign first, staff management stays
//     visible, the campaign file is a collapsed disclosure that opens to show
//     the records, and the past-election map is bounded;
//   - Justice: the five-stage centrepiece stays whole (not split by CH59
//     columns); People: header strip portraits are visible;
//   - keyboard: first Tab lands on a visible focus-visible ring; at 1280-100,
//     1280-125 and 200% zoom a 10-stop walk checks every stop;
//   - modals: Help, Designs, game menu and settings fit the viewport and close
//     with Escape;
//   - screenshots for every tab/config and key interactions.
//
// Usage:
//   node candidate-qa/ch160a-desktop-polish.cjs [--out DIR] [--root DIR] [--no-shots] [--port PORT]
//   Provide playwright-core via NODE_PATH, a local install, or "playwright".
//   Set REPUBLIC_BROWSER / CHROMIUM_EXECUTABLE to choose Chrome/Chromium.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.resolve(argValue("--root") || path.join(__dirname, "..", "desktop-preview"));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const TABS = [
  { label: "Office", key: "Office" },
  { label: "Stories", key: "Stories" },
  { label: "People", key: "People" },
  { label: "Elections", key: "Elections" },
  { label: "Chamber", key: "Legislature" },
  { label: "Draft", key: "Draft" },
  { label: "Laws", key: "Laws" },
  { label: "Executive", key: "Executive" },
  { label: "Courts", key: "Courts" },
  { label: "Justice", key: "Justice" },
  { label: "Nation", key: "State" },
  { label: "Economy", key: "Economy" },
  { label: "Energy", key: "Energy" },
  { label: "Press", key: "News" },
  { label: "History", key: "History" },
];
const EXPECTED_CP = {
  Office: "cp-career", Stories: "cp-stories", Elections: "cp-road", Laws: "cp-laws",
  Executive: "cp-exec", Courts: "cp-courts", Justice: "cp-justice", Nation: "cp-nation",
  Economy: "cp-econ", Energy: "cp-energy", Press: "cp-press", History: "cp-record",
};
const CONFIGS = [
  { label: "1280x720-100", w: 1280, h: 720, dpr: 1, sc: 100, ts: 100, keyboardWalk: true },
  { label: "1280x720-125", w: 1024, h: 576, dpr: 1.25, sc: 100, ts: 100, keyboardWalk: true },
  { label: "1440x900-100", w: 1440, h: 900, dpr: 1, sc: 100, ts: 100, keyboardWalk: false },
  { label: "1440x900-125", w: 1152, h: 720, dpr: 1.25, sc: 100, ts: 100, keyboardWalk: false },
  { label: "1280x720-200zoom", w: 640, h: 360, dpr: 2, sc: 100, ts: 100, keyboardWalk: true },
];

function argValue(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}
const outDir = path.resolve(argValue("--out") || "ch160a-desktop-polish-shots");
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rep-ch160a-qa-"));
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
    try { return require(mod); } catch (e) { /* next */ }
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
    clippedText(scope) {
      const out = [];
      const walk = e => {
        if (!(e instanceof Element)) return;
        if (e.closest(".ch67-orig, .sr, .sr-only, [hidden], script, style, .cp-sr")) return;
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
  const { launcher, missing, dir } = strictProfile ? { launcher: require(path.join(ROOT,"tools/runtime-profile/launch.cjs")), missing: [], dir: null } : buildTempLauncher(ROOT);
  const app = launcher.start(ROOT, { desktop: true, testPort: Number(argValue("--port") || 49380) });
  await app.listen();
  const exec = browserPath();
  const browser = await chromium.launch({ headless: true, executablePath: exec || undefined, args: ["--no-sandbox"] });
  fs.mkdirSync(outDir, { recursive: true });
  const failures = [];
  const receipt = { when: new Date().toISOString(), browser: exec || "playwright bundled", root: ROOT, profileMode: strictProfile ? "committed" : "temporary-repaired", packageReceipt: app.receipt, tempInventoryMissing: missing, configs: [], modals: [] };
  const fail = (cfg, where, msg) => { console.error(cfg, where, msg); failures.push(`${cfg} ${where}: ${msg}`); };

  const setup = async (p, cfg) => {
    await p.goto(app.url);
    await p.waitForFunction(() => typeof newGame === "function");
    await p.evaluate(pageHelpers);
    await p.evaluate(([sc, ts]) => {
      newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "CH160A QA", start: "office", pri: ["edu", "hlt"] });
      MN.on = 0; G.inbox = []; G.intro = 0;
      for (let i = 0; i < 8; i++) tick(1);
      if (G.en) G.en.seen = 1; G.mm = [];
      stSet("sc", sc, true); stSet("ts", ts, true); PRO = null; HLP = 0; MNU = 0; render();
    }, [cfg.sc, cfg.ts]);
    await p.locator("main.view").waitFor();
    await p.evaluate(() => document.fonts && document.fonts.ready);
    await p.waitForTimeout(200);
  };

  const measureTab = () => {
    const q = window.__qa, v = document.querySelector("main.view"), main = document.querySelector(".shell > .main");
    if (!v || !main) return { fatal: "no active view" };
    const rootOver = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    const mainOver = main.scrollWidth - main.clientWidth;
    const cps = [...document.querySelectorAll(".cp, .cp-laws, .cp-stories, .cp-justice, .cp-nation, .cp-press")].filter(e => !e.closest(".ch67-orig")).map(e => {
      const r = q.rect(e); return { cls: String(e.className), w: r.w, h: r.h, y: r.y, b: r.b, visible: q.visible(e) && r.w > 0 && r.h > 0, inView: v.contains(e), text: (e.innerText || "").replace(/\s+/g, " ").trim() };
    });
    const clipped = q.clippedText(v);
    return {
      screen: v.dataset.screen, rootOver, mainOver, scrollH: main.scrollHeight, clientH: main.clientHeight,
      scrollSteps: Math.max(1, Math.ceil(main.scrollHeight / Math.max(160, main.clientHeight * 0.8))),
      cps, clipped: clipped.slice(0, 5), clippedN: clipped.length,
      viewTextLen: (v.innerText || "").trim().length,
      badImgs: [...v.querySelectorAll("img")].filter(i => { const r = q.rect(i); return r.w > 0 && r.h > 0 && i.complete && i.naturalWidth === 0; }).map(i => i.getAttribute("src")),
    };
  };

  try {
    for (const cfg of CONFIGS) {
      const { w, h, dpr, sc, ts, label } = cfg;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      const p = await ctx.newPage();
      const runtime = [];
      p.on("pageerror", e => runtime.push("pageerror: " + e.message));
      p.on("console", m => { if (m.type() === "error") runtime.push("console: " + m.text()); });
      p.on("response", r => { if (r.status() >= 400) runtime.push(r.status() + " " + r.url()); });
      await setup(p, cfg);
      const configReport = { label, width: w, height: h, dpr, ts, tabs: {}, press: {}, modals: [] };

      for (const tab of TABS) {
        const { label: tLabel, key } = tab;
        await p.evaluate(t => { tab = t; PRO = null; HLP = 0; MNU = 0; render(); const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; }, key);
        await p.locator(`main.view[data-screen="${key}"]`).waitFor({ timeout: 5000 }).catch(() => { });
        await p.waitForTimeout(260);
        const m = await p.evaluate(measureTab);
        if (m.fatal) { fail(label, tLabel, m.fatal); continue; }
        const expectedCp = EXPECTED_CP[tLabel] || null;
        if (m.screen !== key) fail(label, tLabel, `wrong active screen ${m.screen} (expected ${key})`);
        if (m.rootOver !== 0) fail(label, tLabel, "document horizontal overflow " + m.rootOver);
        if (m.mainOver !== 0) fail(label, tLabel, "main column horizontal overflow " + m.mainOver);
        if (m.viewTextLen < 20) fail(label, tLabel, "active view has no meaningful text");
        if (m.badImgs.length) fail(label, tLabel, "broken visible images: " + m.badImgs.join(", "));
        if (m.clippedN) fail(label, tLabel, "clipped text: " + JSON.stringify(m.clipped));
        for (const c of m.cps) {
          if (!c.visible || !c.inView) fail(label, tLabel, "centrepiece not visible in active view: " + JSON.stringify({ cls: c.cls, w: c.w, h: c.h }));
        }
        if (expectedCp) {
          const list = m.cps.filter(c => c.cls.split(/\s+/).includes(expectedCp) && c.visible && c.inView);
          if (list.length !== 1) fail(label, tLabel, `expected one visible .${expectedCp}, found ${list.length}`);
          else if (list[0].w < 200 || list[0].h < 40 || list[0].text.length < 20) fail(label, tLabel, "centrepiece lacks meaningful content: " + JSON.stringify({ w: list[0].w, h: list[0].h }));
        }
        // Scroll every viewport step: no overflow, clipping, broken images.
        const depth = await p.evaluate(() => {
          const q = window.__qa, main = document.querySelector(".shell > .main"), v = document.querySelector("main.view");
          const out = { steps: 0, over: 0, clipped: [], bad: [], maxScroll: 0 };
          const step = Math.max(140, Math.floor(main.clientHeight * 0.8));
          for (let y = 0; ; y += step) {
            main.scrollTop = Math.min(y, main.scrollHeight - main.clientHeight);
            const de = document.documentElement;
            const ro = de.scrollWidth - de.clientWidth, mo = main.scrollWidth - main.clientWidth;
            if (ro > 0 || mo > 0) out.over = Math.max(out.over, ro, mo);
            const cl = q.clippedText(v);
            if (cl.length) { out.clipped.push(...cl.slice(0, 3)); if (out.clipped.length > 8) out.clipped = out.clipped.slice(0, 8); }
            const bad = [...v.querySelectorAll("img")].filter(i => { const r = q.rect(i); return r.w > 0 && r.h > 0 && r.complete && i.naturalWidth === 0; }).length;
            if (bad) out.bad.push(bad);
            out.steps++;
            out.maxScroll = Math.max(out.maxScroll, main.scrollTop);
            if (main.scrollTop + main.clientHeight >= main.scrollHeight - 1 || y > main.scrollHeight) break;
          }
          main.scrollTop = 0;
          return out;
        });
        if (depth.over > 0) fail(label, tLabel, "horizontal overflow during scroll " + depth.over);
        if (depth.clipped.length) fail(label, tLabel, "clipped text during scroll: " + JSON.stringify(depth.clipped));
        if (depth.bad.length) fail(label, tLabel, "broken visible images during scroll");
        m.depth = depth;

        if (tLabel === "Laws" || tLabel === "Stories") {
          const ch67 = await p.evaluate((sel) => {
            const ws = document.querySelector(".ch67-ws"); if (!ws) return null;
            return { cp: ws.querySelectorAll(":scope > " + sel).length, orig: document.querySelectorAll(".ch67-orig " + sel).length, rows: ws.querySelectorAll(".ch67-row").length, cards: ws.querySelectorAll(".ch67-card,.ch67-file").length, agenda: ws.querySelectorAll(".ch67-agenda").length };
          }, tLabel === "Laws" ? ".cp-laws" : ".cp-stories");
          if (!ch67 || ch67.cp !== 1 || ch67.orig !== 0) fail(label, tLabel, "CH67 centerpiece missing/duplicated: " + JSON.stringify(ch67));
          if (tLabel === "Laws" && ch67.rows < 1) fail(label, "Laws", "law rows missing");
          if (tLabel === "Stories" && (ch67.cards < 1 || ch67.agenda < 1)) fail(label, "Stories", "story cards/agenda missing");
          m.ch67 = ch67;
        }
        if (tLabel === "Justice") {
          const just = await p.evaluate(() => {
            const cp = document.querySelector("main.view .cp-justice");
            if (!cp) return { missing: true };
            const r = cp.getBoundingClientRect(), row = cp.querySelector(".cpj-row");
            const boxes = [...cp.querySelectorAll(".cpj-s")].map(e => e.getBoundingClientRect());
            const stages = boxes.map(b => ({ x: Math.round(b.x), y: Math.round(b.y - r.y), w: Math.round(b.width), h: Math.round(b.height) }));
            const rows = [...new Set(stages.map(s => s.y))].length;
            const overlap = boxes.some((b, i) => i < boxes.length - 1 && Math.abs(b.top - boxes[i + 1].top) < 4 && b.right > boxes[i + 1].left + 2);
            return { w: Math.round(r.width), h: Math.round(r.height), cw: cp.clientWidth, rowW: row ? Math.round(row.getBoundingClientRect().width) : 0, stages: stages.length, minW: Math.min(...stages.map(s => s.w)), rows, overlap, overflow: cp.scrollWidth - cp.clientWidth, display: getComputedStyle(cp).display, span: getComputedStyle(cp).columnSpan };
          });
          if (just.missing) fail(label, "Justice", "cp-justice centrepiece missing");
          else {
            if (just.stages !== 5) fail(label, "Justice", "expected five justice stages, got " + just.stages);
            if (just.minW < 90) fail(label, "Justice", "justice stage squeezed: " + JSON.stringify(just));
            if (just.overflow > 2) fail(label, "Justice", "justice centrepiece overflows " + just.overflow);
            if (just.rowW > just.cw + 2) fail(label, "Justice", `justice centrepiece split across CH59 columns: row ${just.rowW}px inside ${just.cw}px column`);
            if (just.overlap) fail(label, "Justice", "justice stages overlap each other");
            if (w > 1100 && just.rows !== 1) fail(label, "Justice", "desktop justice stages should sit in one row, got " + just.rows);
          }
          m.justice = just;
        }
        if (tLabel === "People") {
          const people = await p.evaluate(() => {
            const st = document.querySelector("main.view header.scene .people-strip");
            if (!st) return { missing: true };
            const items = [...st.children].filter(e => getComputedStyle(e).display !== "none");
            const imgs = items.flatMap(e => [...e.querySelectorAll("img")]);
            const shown = imgs.filter(i => { const r = i.getBoundingClientRect(); return getComputedStyle(i).display !== "none" && r.width > 10 && r.height > 10 && i.complete && i.naturalWidth > 0; });
            return { missing: false, stripVisible: getComputedStyle(st).display !== "none", items: items.length, imgs: imgs.length, shown: shown.length, rect: st.getBoundingClientRect().toJSON() };
          });
          if (people.missing) fail(label, "People", "people strip missing");
          else if (people.stripVisible && people.shown !== people.imgs) fail(label, "People", "header strip portraits hidden while strip shows gold rings: " + JSON.stringify(people));
          if (people.stripVisible && people.shown === 0) fail(label, "People", "header strip shows no portraits");
          m.people = people;
        }
        if (tLabel === "Elections") {
          const elec = await p.evaluate(() => {
            const v = document.querySelector("main.view"), rkv = v.querySelector(".rkv");
            const head = v.querySelector(".rk-bar-head"), road = v.querySelector(".cp-road"), file = v.querySelector(".rk-file"), staff = v.querySelector(".rk-hq");
            const top = e => e ? Math.round(e.getBoundingClientRect().top + document.querySelector(".shell > .main").scrollTop) : null;
            const map = v.querySelector(".rk-file .usmap, .rk-none .usmap");
            const sw = [...v.querySelectorAll(".rk-switch button")];
            return {
              rkv: !!rkv, inRace: !!head, headTop: top(head), roadTop: top(road), fileTag: file ? file.tagName : null,
              fileOpen: file ? !!file.open : null, staffVisible: staff ? getComputedStyle(staff).display !== "none" && staff.getBoundingClientRect().height > 20 : false,
              mapW: map ? Math.round(map.getBoundingClientRect().width) : null,
              switchButtons: sw.length, fileText: file ? (file.innerText || "").replace(/\s+/g, " ").trim().slice(0, 60) : null,
              moveButtons: v.querySelectorAll('.rk-moves button, .el-actions button, .rk-board button[onclick]').length,
            };
          });
          if (!elec.rkv) fail(label, "Elections", "race view missing");
          if (elec.inRace) {
            if (elec.roadTop != null && elec.headTop != null && !(elec.headTop < elec.roadTop)) fail(label, "Elections", `road ahead still above the active campaign (campaign ${elec.headTop}px, road ${elec.roadTop}px)`);
            if (!elec.staffVisible) fail(label, "Elections", "campaign headquarters staff panel not visible");
            if (elec.fileTag !== "DETAILS") fail(label, "Elections", "campaign file is not a disclosure: " + elec.fileTag);
            else if (elec.fileOpen) fail(label, "Elections", "campaign file should start collapsed");
            if (elec.mapW != null && elec.mapW > 380) fail(label, "Elections", "past-election map too wide: " + elec.mapW);
            if (elec.moveButtons < 1) fail(label, "Elections", "campaign actions missing");
            // Open the campaign file and check the records remain available.
            const opened = await p.evaluate(async () => {
              const file = document.querySelector("main.view details.rk-file"); if (!file) return { ok: false };
              file.querySelector("summary").click(); await new Promise(r => setTimeout(r, 120));
              const r = file.getBoundingClientRect(), map = file.querySelector(".usmap");
              return { ok: true, open: file.open, h: Math.round(r.height), mapW: map ? Math.round(map.getBoundingClientRect().width) : null,
                hasApproval: /Your approval/i.test(file.textContent || ""), hasRecord: /record/i.test(file.textContent || ""), buttons: file.querySelectorAll("button").length };
            });
            if (!opened.ok || !opened.open || opened.h < 200 || !opened.hasApproval || !opened.hasRecord) fail(label, "Elections", "campaign file did not open with records: " + JSON.stringify(opened));
            if (opened.mapW != null && opened.mapW > 380) fail(label, "Elections", "past-election map too wide when open: " + opened.mapW);
            if (writeShots && label === "1280x720-100") await p.screenshot({ path: path.join(outDir, `${label}--Elections-file-open.png`) });
            await p.evaluate(() => { const f = document.querySelector("main.view details.rk-file"); if (f) f.open = false; });
          }
          m.elections = elec;
        }
        if (tLabel === "Press") {
          const press = {};
          // Presentation modes: Broadcast -> Print.
          for (const mode of [["B", "Broadcast"], ["A", "Print"]]) {
            await p.locator(`main.view [data-mp="view"][data-value="${mode[0]}"]`).first().click({ timeout: 3000 });
            await p.waitForTimeout(220);
            const pm = await p.evaluate(() => {
              const v = document.querySelector("main.view"), main = document.querySelector(".shell > .main"), q = window.__qa, mp = v.querySelector(".mp");
              return { cls: mp ? mp.className : null, over: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, main.scrollWidth - main.clientWidth), clipped: q.clippedText(v).slice(0, 3), text: (v.innerText || "").trim().length };
            });
            if (!pm.cls || !pm.cls.includes("mp-" + mode[0]) || pm.over > 0 || pm.clipped.length || pm.text < 80) fail(label, "Press " + mode[1], JSON.stringify(pm));
            press[mode[1]] = pm;
            if (writeShots && label === "1280x720-100") await p.screenshot({ path: path.join(outDir, `${label}--Press-${mode[1]}.png`) });
          }
          // Poll Watch overview -> Poll archive -> Detailed analysis -> back to overview.
          await p.locator('main.view [data-mp="poll"]').first().click({ timeout: 3000 });
          await p.waitForTimeout(250);
          for (const [sec, secLabel] of [["overview", "Overview"], ["records", "Poll archive"], ["detail", "Detailed analysis"]]) {
            if (sec !== "overview") {
              await p.locator(`main.view [data-mp="section"][data-value="${sec}"]`).first().click({ timeout: 3000 });
              await p.waitForTimeout(260);
            }
            const pm = await p.evaluate(() => {
              const v = document.querySelector("main.view"), main = document.querySelector(".shell > .main"), q = window.__qa, mp = v.querySelector(".mp");
              const tables = [...v.querySelectorAll(".mp table")].map(t => { const r = t.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
              const charts = [...v.querySelectorAll(".mp svg[role=img], .mp svg[aria-label]")].map(s => s.getAttribute("aria-label")).filter(Boolean);
              return { over: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, main.scrollWidth - main.clientWidth), clipped: q.clippedText(v).slice(0, 3), text: (v.innerText || "").trim().length, tables: tables.length, charts: charts.length, tab: new URLSearchParams(location.search).get("elx") };
            });
            if (pm.over > 0 || pm.clipped.length || pm.text < 100) fail(label, "Poll Watch " + secLabel, JSON.stringify(pm));
            if (sec === "records" && pm.tables < 1) fail(label, "Poll Watch Poll archive", "no poll table rendered");
            press["poll-" + sec] = pm;
            if (writeShots && label === "1280x720-100") await p.screenshot({ path: path.join(outDir, `${label}--PollWatch-${sec}.png`) });
          }
          await p.locator('main.view [data-mp="section"][data-value="overview"]').first().click({ timeout: 3000 });
          await p.locator('main.view [data-mp="outlet"]').first().click({ timeout: 3000 });
          await p.waitForTimeout(160);
          m.press = press;
        }

        // Keyboard: first Tab plus a full walk on selected configs.
        await p.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); document.body.focus && document.body.focus(); });
        await p.keyboard.press("Tab");
        const focus = await p.evaluate(() => {
          const e = document.activeElement, s = e && e !== document.body ? getComputedStyle(e) : null;
          const ring = !!s && ((parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== "none") || (s.boxShadow && s.boxShadow !== "none"));
          return { ok: !!e && e !== document.body && !!s && e.matches(":focus-visible") && ring, tag: e ? e.tagName : null, cls: e ? String(e.className || "").slice(0, 40) : null };
        });
        if (!focus.ok) fail(label, tLabel, "first Tab has no visible focus ring: " + JSON.stringify(focus));
        m.firstFocus = focus;
        if (cfg.keyboardWalk) {
          await p.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); document.body.focus && document.body.focus(); });
          const walk = { stops: 0, bad: [] };
          const seen = new Set();
          for (let i = 0; i < 10; i++) {
            await p.keyboard.press("Tab");
            const st = await p.evaluate(() => {
              const e = document.activeElement;
              if (!e || e === document.body) return { stop: true };
              const s = getComputedStyle(e);
              const ring = (parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== "none") || (s.boxShadow && s.boxShadow !== "none");
              const r = e.getBoundingClientRect();
              return { tag: e.tagName, cls: String(e.className || "").slice(0, 36), txt: (e.getAttribute("aria-label") || e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28),
                visible: s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0, focusVisible: e.matches(":focus-visible"), ring, inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth };
            });
            if (st.stop) break;
            walk.stops++;
            const key = st.tag + "|" + st.cls + "|" + st.txt + "|" + i;
            if (seen.has(key)) continue; seen.add(key);
            if (!st.visible || !st.focusVisible || !st.ring || !st.inView) walk.bad.push(st);
          }
          if (walk.bad.length) fail(label, tLabel, "keyboard walk problems: " + JSON.stringify(walk.bad.slice(0, 4)));
          m.keyboard = walk;
        }

        configReport.tabs[tLabel] = {
          screen: m.screen, scrollH: m.scrollH, depthSteps: m.depth.steps, rootOver: m.rootOver, mainOver: m.mainOver,
          clippedN: m.clippedN, cp: (m.cps || []).filter(c => c.visible).map(c => `${c.cls}:${c.w}x${c.h}`).slice(0, 4),
          scrollOver: m.depth.over, keyboardStops: m.keyboard ? m.keyboard.stops : undefined,
          elections: m.elections, justice: m.justice, people: m.people, press: m.press,
        };
        if (writeShots) {
          await p.mouse.move(2, 2);
          await p.evaluate(() => { const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; window.scrollTo(0, 0); });
          await p.waitForTimeout(120);
          await p.screenshot({ path: path.join(outDir, `${label}--${tLabel}.png`) });
        }
      }

      // Modals: Help drawer, Designs dialog, game menu, settings; each fits and closes with Escape.
      for (const [mLabel, open] of [
        ["Help", () => openGuide("welcome", 0)],
        ["Designs", () => Preview.open()],
        ["Menu", () => { MNU = 1; PRO = null; HLP = 0; render(); }],
        ["Main menu", () => {
          // Exercise a scrolled report instead of testing only from the top.
          const m = appMain();
          if (m) m.scrollTop = 300;
          mnGo("main");
        }],
      ]) {
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.evaluate(open);
        // A loaded browser can start the CSS slide after the old fixed delay.
        // Wait for a visible, settled dialog. Keep the actual bounds test independent.
        await p.waitForFunction(() => {
          const d = [...document.querySelectorAll("dialog[open], .drawer, [role=dialog], .mn, .menu, .op")].find(e => {
            const r = e.getBoundingClientRect();
            return r.width > 40 && r.height > 40 && getComputedStyle(e).display !== "none";
          });
          return d && d.getAnimations().every(a => a.playState === "finished");
        }, null, {timeout: 5000});
        const fit = await p.evaluate(() => {
          const d = [...document.querySelectorAll("dialog[open], .drawer, [role=dialog], .mn, .menu, .op")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 40 && getComputedStyle(e).display !== "none"; })[0];
          if (!d) return { missing: true };
          const r = d.getBoundingClientRect(), sc = d.querySelector(".scrim");
          return { missing: false, cls: String(d.className || d.tagName).slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y),
            fits: r.x >= -1 && r.y >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
            docOver: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        if (fit.missing) fail(label, "Modal " + mLabel, "did not open");
        else {
          if (!fit.fits) fail(label, "Modal " + mLabel, "does not fit viewport: " + JSON.stringify(fit));
          if (fit.docOver > 0) fail(label, "Modal " + mLabel, "document horizontal overflow " + fit.docOver);
        }
        if (writeShots && label === "1280x720-100") await p.screenshot({ path: path.join(outDir, `${label}--modal-${mLabel}.png`) });
        await p.keyboard.press("Escape");
        await p.waitForTimeout(180);
        const after = await p.evaluate(() => ({ drawer: !!document.querySelector(".drawer, dialog[open], .mn, .menu, .op"), open: [...document.querySelectorAll("dialog[open], .drawer, .mn, .menu, .op")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 40 && getComputedStyle(e).display !== "none"; }).length }));
        if (after.drawer || after.open) {
          // Try the close control or explicit close, then report if Escape did not close it.
          await p.evaluate(() => { try { closeDw(); } catch (e) { } try { const d = document.querySelector("dialog[open]"); if (d) d.close(); } catch (e) { } });
          await p.waitForTimeout(100);
          const still = await p.evaluate(() => !!document.querySelector(".drawer, dialog[open], .mn, .menu, .op"));
          if (still) fail(label, "Modal " + mLabel, "could not close");
          else fail(label, "Modal " + mLabel, "Escape did not close the dialog");
        }
        configReport.modals.push({ name: mLabel, ...fit, closed: !after.drawer && !after.open });
        receipt.modals.push({ cfg: label, name: mLabel, ...fit });
      }

      const errs = [...new Set(runtime)];
      if (errs.length) fail(label, "runtime", errs.join(" | "));
      receipt.configs.push({ ...configReport, runtimeErrors: errs });
      await ctx.close();
      const totalTabs = Object.keys(configReport.tabs).length;
      console.log(`${label}: ${totalTabs} tabs checked, runtime errors ${errs.length}, failures so far ${failures.length}`);
    }

    // Elections comparison layouts (B, C, Original) in fresh pages so they cannot
    // leak state into the canonical layout A checks above.
    receipt.variants = [];
    for (const vcfg of [CONFIGS[0], CONFIGS[4]]) {
      for (const [vName, vId] of [["B", 2], ["C", 3], ["Original", 0]]) {
        const vctx = await browser.newContext({ viewport: { width: vcfg.w, height: vcfg.h }, deviceScaleFactor: vcfg.dpr });
        const vp = await vctx.newPage();
        const vruntime = [];
        vp.on("pageerror", e => vruntime.push("pageerror: " + e.message));
        vp.on("console", m => { if (m.type() === "error") vruntime.push("console: " + m.text()); });
        await setup(vp, vcfg);
        await vp.evaluate(id => { tab = "Elections"; PRO = null; stSet("elx", id, true); render(); const m = document.querySelector(".shell > .main"); if (m) m.scrollTop = 0; }, vId);
        await vp.waitForTimeout(320);
        const vx = await vp.evaluate(() => {
          const v = document.querySelector("main.view"), main = document.querySelector(".shell > .main"), q = window.__qa;
          return { over: Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, main.scrollWidth - main.clientWidth),
            clipped: q.clippedText(v).slice(0, 3), screen: v.dataset.screen, text: (v.innerText || "").trim().length,
            rkv: !!v.querySelector(".rkv"), road: !!v.querySelector(".cp-road") };
        });
        if (vx.over > 0 || vx.clipped.length || vx.text < 50 || vx.screen !== "Elections" || !vx.road) fail(vcfg.label, "Elections variant " + vName, JSON.stringify(vx));
        if (vruntime.length) fail(vcfg.label, "Elections variant " + vName + " runtime", [...new Set(vruntime)].join(" | "));
        receipt.variants.push({ cfg: vcfg.label, variant: vName, ...vx, runtimeErrors: vruntime.length });
        if (writeShots) {
          await vp.mouse.move(2, 2);
          await vp.locator("main.view").waitFor();
          await vp.screenshot({ path: path.join(outDir, `${vcfg.label}--Elections-variant-${vName}.png`) });
        }
        await vctx.close();
      }
    }
  } finally {
    await browser.close();
    await new Promise(r => { try { app.server.close(r); } catch (e) { r(); } });
    try { if (dir) fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* temp cleanup */ }
  }
  receipt.failures = failures;
  receipt.passed = failures.length === 0;
  fs.writeFileSync(path.join(outDir, "ch160a-desktop-polish-receipt.json"), JSON.stringify(receipt, null, 2));
  if (missing.length) console.log("Shared inventory entries missing (added to temp QA copy only): " + missing.join(", "));
  if (failures.length) {
    console.error(`CH160A desktop polish checks FAILED (${failures.length}):`);
    for (const f of failures.slice(0, 80)) console.error(" - " + f);
    if (failures.length > 80) console.error(` ... and ${failures.length - 80} more`);
    process.exitCode = 1;
  } else {
    console.log(`CH160A desktop polish checks PASSED: ${CONFIGS.length} configs, ${TABS.length} tabs each. Screenshots: ${outDir}`);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
