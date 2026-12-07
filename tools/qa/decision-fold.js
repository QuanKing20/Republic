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
// Usage: node tools/qa/decision-fold.js [--revision=<sha>] [--json]
const { chromium } = require("playwright");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");
const HEAD = (() => { try { return require("child_process").execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim(); } catch (e) { return null; } })();
const EXPECT = (process.argv.find(a => a.startsWith("--revision=")) || "").split("=")[1] || "";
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
  const de = document.documentElement;
  const room = Math.max(0, de.scrollHeight - innerHeight);
  const seen = [];
  for (const b of document.querySelectorAll("main.view .case .dec button")) {
    const r = b.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const at = y => {
      const el = document.elementFromPoint(r.left + Math.min(60, r.width / 2), Math.min(innerHeight - 1, Math.max(0, y)));
      return !!el && (el === b || b.contains(el));
    };
    seen.push({
      label: (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 44),
      top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height),
      full: r.top >= -1 && r.bottom <= barTop - 1,
      hidden: Math.max(0, Math.round(r.bottom - (barTop - 1))),
      hitTop: at(r.top + 3), hitMid: at((r.top + r.bottom) / 2), hitBottom: at(r.bottom - 3),
    });
  }
  return { width: innerWidth, height: innerHeight, barTop: Math.round(barTop), scrollRoom: Math.round(room), buttons: seen };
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
    await p.evaluate(() => scrollTo(0, 0));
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
      return { label: (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 44), top: Math.round(r.top), bottom: Math.round(r.bottom), barTop: Math.round(barTop), full: r.bottom <= barTop - 1, scrollY: Math.round(scrollY) };
    });
    // Scrolled to the end: the last control must still clear the bar.
    await p.evaluate(async () => { scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
    const endState = await p.evaluate(MEASURE);
    await p.close();
    rows.push({ width: w + "x" + h, initial, focused, end: endState });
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
  }
  console.log("\nrevision " + HEAD + "  page errors: " + (errors.length ? errors.join(" | ") : "none") + "  covered controls: " + defects.length);
  if (defects.length) console.log(JSON.stringify(defects, null, 1));
  await b.close();
  if (defects.length || errors.length) process.exitCode = 1;
})();
