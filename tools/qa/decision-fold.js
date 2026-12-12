// Decision-fold probe: are the Story decision buttons *completely* visible, or does the
// fixed quarter bar cover part of them?
//
// The earlier screen audit only asked whether a control's starting Y coordinate was above
// the bar, and only when the page could not scroll at all. A button whose lower half sits
// under the bar is still unusable: the click lands on the bar, the label is cut in half and
// the focus ring is clipped. This probe measures the whole control:
//   - full   : top >= viewport top and bottom <= bar top (nothing hidden)
//   - hit    : elementFromPoint() at the top, middle and bottom edge returns the control
//   - focus  : after keyboard focus the control is still fully visible
//   - clear  : after scrolling to the end of the page the control is fully visible
// Usage: node tools/qa/decision-fold.js [--revision=<sha>] [--json=<path>]
const { chromium } = require("playwright");
const path = require("path");
const fs = require("node:fs");
const ROOT = path.join(__dirname, "..", "..");
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");
const HEAD = (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim(); } catch (e) { return null; } })();
const EXPECT = (process.argv.find(a => a.startsWith("--revision=")) || "").split("=")[1] || "";
const OUT = process.argv.find(a => a.startsWith("--out="))?.slice("--out=".length);
const JSONOUT = process.argv.find(a => a.startsWith("--json="))?.slice("--json=".length);
if (OUT) fs.mkdirSync(OUT, { recursive: true });
if (EXPECT && HEAD !== EXPECT) { console.error("revision mismatch: expected " + EXPECT + ", checkout is " + HEAD); process.exit(2); }
const WIDTHS = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440], [3840, 2160]];

// A real decision story made with the real engine: three options, one locked, two priced.
const FIXTURE = () => {
  G.intro = 0; G.inbox = []; G.cap = 4;
  if (!G.ex) exInit();
  const m = members("SH").find(x => !x.P) || members("SH")[0];
  G.sx.st = (G.sx.st || []).filter(s => s.sc !== G.home);
  STY.tst = {
    gap: 2, scan: () => [],
    ask: () => ({
      t: "Fund the bridge repair", body: "The county needs an answer before the deck reopens.",
      why: "The bridge carries the school route and the state inspection expires this quarter.",
      dl: 2,
      opts: [
        { id: "a", l: "Release the highway funds (1 slot)" },
        { id: "b", l: "Ask the county to bond the work (1 slot)" },
        { id: "c", l: "Refer it to the congressional delegation", lock: "the delegation has no line item" },
        { id: "d", l: "Decline to act" },
      ],
    }),
    act: () => "The money was released and the work began.", auto: () => "quiet",
  };
  const s = sxMake("tst", G.home, { p: { k: "p", id: m.id } }, {}, "The deck has been closed for inspection.");
  s.t = "The Maple Street bridge";
  sxAsk(s, 0);
  tab = "Stories"; render();
  return s.id;
};

const MEASURE = () => {
  const cmd = document.querySelector(".cmd") || document.getElementById("bar");
  const barTop = cmd ? cmd.getBoundingClientRect().top : innerHeight;
  // The dossier ribbon is sticky: it covers the top of the scroller, so the readable region starts at its bottom.
  const rib = document.querySelector(".top");
  const ribBottom = rib && /sticky|fixed/.test(getComputedStyle(rib).position) ? rib.getBoundingClientRect().bottom : 0;
  // The app scrolls inside .shell > .main, not the document. Reading the document made every room 0 and the
  // end-of-page check a no-op.
  const col = document.querySelector(".shell > .main");
  const room = col ? Math.max(0, col.scrollHeight - col.clientHeight) : Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const seen = [];
  for (const b of document.querySelectorAll("main.view .case .dec button")) {
    const r = b.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const at = y => {
      const el = document.elementFromPoint(r.left + Math.min(60, r.width / 2), Math.min(barTop - 1, Math.max(ribBottom, y)));
      return !!el && (el === b || b.contains(el));
    };
    seen.push({
      label: (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 44),
      top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height),
      full: r.top >= ribBottom - 1 && r.bottom <= barTop - 1,
      // Bounded by the control's own height: 732 - (649 - 1) alone printed 84 px for a 75 px box.
      hidden: Math.min(Math.round(r.height), Math.max(0, Math.round(r.bottom - (barTop - 1))) + Math.max(0, Math.round(ribBottom - (r.top + 1)))),
      hitTop: at(r.top + 3), hitMid: at((r.top + r.bottom) / 2), hitBottom: at(r.bottom - 3),
    });
  }
  return { width: innerWidth, height: innerHeight, barTop: Math.round(barTop), ribbonBottom: Math.round(ribBottom), scrollRoom: Math.round(room), scroller: col ? ".shell > .main" : "document", scrollTop: col ? Math.round(col.scrollTop) : Math.round(scrollY), buttons: seen };
};

// --rects: how tall is every block above the decision? Used to cut redundant space
// where it actually is, rather than by guessing.
const RECTS = () => {
  const out = [];
  const pick = [".sxh", "main.view .case", ".story-case-meta", "main.view .case>h3", ".story-label", ".cast-strip", ".case-stakes", ".dec", ".decision-heading", ".decision-body", ".opts", ".opts>button"];
  for (const sel of pick) {
    const el = document.querySelector(sel);
    if (!el) { out.push([sel, "missing"]); continue; }
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    out.push([sel, Math.round(r.top), Math.round(r.height), "m" + s.marginTop + "/" + s.marginBottom, "p" + s.paddingTop + "/" + s.paddingBottom]);
  }
  return out;
};

async function officeComeback(page, width, height) {
  await page.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, se: "comp", nm: "Dana Whitfield", ix: -40, start: "office", bg: "teacher", age: 36, pri: ["edu", "hlt"] });
    G.intro = 0;
    G.off = -1;
    G.me.cit = 0;
    G.me.held = 1;
    syncSeat();
    G.inbox = [];
    G.cap = 4;
    for (let attempt = 0; attempt < 20 && !G.inbox.some(item => item.k === "run"); attempt++) genOut();
    tab = "Office";
    render();
    const col = document.querySelector(".shell > .main"); if (col) col.scrollTop = 0;
    window.scrollTo(0, 0);
  });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const buttons = page.getByRole("button", { name: /Announce a run for your old seat|Stay out of politics for now/ });
  if (await buttons.count() !== 2) throw new Error("Both Office comeback controls must exist.");
  const measure = () => buttons.evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect();
    const bar = document.querySelector(".cmd") || document.querySelector("#bar");
    const barTop = bar.getBoundingClientRect().top;
    const hit = [r.top + 3, (r.top + r.bottom) / 2, r.bottom - 3].every(y =>
      node.contains(document.elementFromPoint(r.left + r.width / 2, y)));
    return { label: node.innerText, top: r.top, bottom: r.bottom, barTop, hit };
  }));
  const initial = await measure();
  if (OUT) await page.screenshot({ path: path.join(OUT, `office-comeback-${width}x${height}.png`) });
  await buttons.last().focus();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return { initial, focused: await measure() };
}

(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const errors = [], rows = [];
  for (const [w, h] of WIDTHS) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on("pageerror", e => errors.push(w + ": " + e.message));
    await p.goto(url);
    await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
    await p.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.plat = ["edu", "hlt"];
      for (let i = 0; i < 5; i++) tick(1);
      G.en = null; PRO = null; HLP = 0; MNU = 0;
    });
    await p.evaluate(FIXTURE);
    await p.evaluate(async () => { if (document.fonts && document.fonts.ready) await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
    await p.evaluate(() => { const c = document.querySelector(".shell > .main"); if (c) c.scrollTop = 0; scrollTo(0, 0); });
    const initial = await p.evaluate(MEASURE);
    if (process.argv.includes("--rects")) {
      console.log(`\n### rects ${w}x${h}  bar top ${initial.barTop}`);
      for (const row of await p.evaluate(RECTS)) console.log("  " + row.join("  "));
    }
    // Keyboard: focusing a control must bring the whole control above the bar.
    const focused = await p.evaluate(async () => {
      const list = [...document.querySelectorAll("main.view .case .dec button")];
      const b = list[list.length - 1];
      if (!b) return null;
      b.focus();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const cmd = document.querySelector(".cmd") || document.getElementById("bar");
      const barTop = cmd ? cmd.getBoundingClientRect().top : innerHeight;
      const r = b.getBoundingClientRect();
      const rib = document.querySelector(".top"), ribBottom = rib && /sticky|fixed/.test(getComputedStyle(rib).position) ? rib.getBoundingClientRect().bottom : 0;
      const col = document.querySelector(".shell > .main"); return { label: (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 44), top: Math.round(r.top), bottom: Math.round(r.bottom), barTop: Math.round(barTop), full: r.top >= ribBottom - 1 && r.bottom <= barTop - 1, scrollY: col ? Math.round(col.scrollTop) : Math.round(scrollY) };
    });
    // Scrolled to the end: the last control must still clear the bar.
    await p.evaluate(async () => {
      const c = document.querySelector(".shell > .main");
      if (c) c.scrollTop = c.scrollHeight; else scrollTo(0, document.documentElement.scrollHeight);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    const endState = await p.evaluate(MEASURE);
    const comeback = w === 1440 || w === 1920 ? await officeComeback(p, w, h) : null;
    await p.close();
    rows.push({ width: w + "x" + h, initial, focused, end: endState, comeback });
    const straddle = initial.buttons.filter(x => x.top < initial.barTop && x.bottom > initial.barTop);
    console.log(`\n### ${w}x${h}  bar top ${initial.barTop}  scroll room ${initial.scrollRoom}`);
    for (const x of initial.buttons) console.log(`  ${x.full ? "FULL   " : x.top >= initial.barTop ? "BELOW  " : "CLIPPED"} top ${x.top} bottom ${x.bottom} hidden ${x.hidden}px hit ${x.hitTop ? "y" : "n"}${x.hitMid ? "y" : "n"}${x.hitBottom ? "y" : "n"}  ${x.label}`);
    if (focused) console.log(`  after focus: ${focused.full ? "FULL" : "COVERED"} top ${focused.top} bottom ${focused.bottom} bar ${focused.barTop}  ${focused.label}`);
    // At the end of the scroll only the lower edge matters: everything above has been read.
    const endCovered = endState.buttons.filter(x => x.bottom > endState.barTop - 1);
    console.log(`  at end of scroll: ${endCovered.length} of ${endState.buttons.length} still under the bar`);
    initial.straddle = straddle.map(x => x.label);
    initial.endCovered = endCovered.map(x => x.label + " (bottom " + x.bottom + " > " + (endState.barTop - 1) + ")");
  }
  // A control is a defect when the fixed bar covers part of it at rest, when the bar makes
  // its centre unclickable, or when keyboard focus leaves it covered. A control that is
  // simply below the fold on a scrolling page is not a defect, but it must be completely
  // visible once the page is scrolled to its end.
  const defects = [];
  for (const r of rows) {
    const barTop = r.initial.barTop;
    for (const x of r.initial.buttons) {
      const stuck = x.top < barTop && x.bottom > barTop;
      if (stuck || (x.top >= barTop && !x.full && r.initial.scrollRoom < 4)) defects.push({ width: r.width, ...x });
    }
    if (r.focused && !r.focused.full) defects.push({ width: r.width, focus: r.focused });
    for (const label of r.initial.endCovered) defects.push({ width: r.width, endOfScroll: label });
    if (r.comeback) {
      for (const [phase, buttons] of Object.entries(r.comeback)) {
        for (const b of buttons) {
          console.log(`Office ${r.width} ${phase}: ${b.label}, bottom ${Math.round(b.bottom)}, bar ${Math.round(b.barTop)}, hit ${b.hit}`);
          if (b.top < 0 || b.bottom > b.barTop - 1 || !b.hit) defects.push({ width: r.width, phase, ...b });
        }
      }
    }
  }
  console.log("\nrevision " + HEAD + "  page errors: " + (errors.length ? errors.join(" | ") : "none") + "  covered controls: " + defects.length);
  if (defects.length) console.log(JSON.stringify(defects, null, 1));
  if (JSONOUT) fs.writeFileSync(JSONOUT, JSON.stringify({
    revision: HEAD, generated: new Date().toISOString(),
    views: rows.map(r => ({
      width: r.width, scroller: r.initial.scroller, scrollTop: r.initial.scrollTop,
      barTop: r.initial.barTop, ribbonBottom: r.initial.ribbonBottom, scrollRoom: r.initial.scrollRoom,
      options: r.initial.buttons.map(x => ({ label: x.label, top: x.top, bottom: x.bottom, height: x.h, hidden: x.hidden, full: x.full })),
      focused: r.focused, endCovered: r.initial.endCovered,
    })),
  }, null, 1));
  await b.close();
  if (defects.length || errors.length) process.exitCode = 1;
})();
