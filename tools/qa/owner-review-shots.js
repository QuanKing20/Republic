// Owner-review captures: the citizen petition drive as a story (trigger) and on Elections (where
// the work happens), and a normal Office decision, with a rendered-contrast check of the text
// that actually draws on each screen.
// Usage: node tools/qa/owner-review-shots.js [--tag=owner] [--only=stories,elections,decision]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), { pathToFileURL } = require("url");
const ROOT = path.join(__dirname, "..", "..");
const TAG = (process.argv.find(a => a.startsWith("--tag=")) || "--tag=owner").split("=")[1];
const ONLY = ((process.argv.find(a => a.startsWith("--only=")) || "").split("=")[1] || "").split(",").filter(Boolean);
const OUT = path.join(ROOT, "QA", "screenshots", "screens", "owner", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = pathToFileURL(path.join(ROOT, "index.html")).href;
const WIDTHS = [[1440, 900], [1920, 1080]];

const CITIZEN = (screen) => `
  newGame({ st: "OH", pt: "D", sd: 31, ix: -20, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "citizen" });
  G.intro = 0; G.inbox = []; G.cap = 4; G.sx.st = []; G.me.gr = { sig: 62, acc: [], ev: {} };
  const t = STY.grd.mk(); sxLog(t, "62 of 100 signatures in hand");
  tab = "${screen}"; render();
`;

const DECISION = () => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.inbox = []; G.cap = 4;
  const m = members("SH").find(x => !x.P) || members("SH")[0];
  G.sx.st = (G.sx.st || []).filter(s => s.sc !== G.home);
  STY.tst = { gap: 2, scan: () => [], ask: () => ({ t: "Fund the bridge repair", body: "The county needs an answer before the deck reopens.", why: "The bridge carries the school route and the state inspection expires this quarter.", dl: 2, opts: [{ id: "a", l: "Release the highway funds (1 slot)" }, { id: "b", l: "Ask the county to bond the work (1 slot)" }, { id: "c", l: "Refer it to the congressional delegation", lock: "the delegation has no line item" }, { id: "d", l: "Decline to act" }] }), act: () => "The money was released and the work began.", auto: () => "quiet" };
  const s = sxMake("tst", G.home, { p: { k: "p", id: m.id } }, {}, "The deck has been closed for inspection.");
  s.t = "The Maple Street bridge"; sxAsk(s, 0);
  tab = "Stories"; render();
};

// Contrast of what is actually painted: computed ink over the nearest painted background.
const CONTRAST = `(() => {
  const rgb = c => { const m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(",").map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = c => [c.r, c.g, c.b].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  const L = c => { const [r, g, b] = lum(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const isTransparent = c => !c || c.a === 0;
  const bgOf = el => { let n = el; while (n && n !== document.documentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (!isTransparent(c)) return c; n = n.parentElement; } return rgb(getComputedStyle(document.body).backgroundColor) || { r: 0, g: 0, b: 0, a: 1 }; };
  const ratio = (f, b) => { const a = L(f), c = L(b); return (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05); };
  const picks = [["body", ".view p"], ["secondary", ".view small.m"], ["card label", ".view .k b"], ["card note", ".view .k small"], ["kicker", ".view .command-kicker"], ["locked", ".view button:disabled"]];
  return picks.map(([name, sel]) => { const el = [...document.querySelectorAll(sel)].find(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && (e.textContent || "").trim(); }); if (!el) return { name, skip: true }; const fg = rgb(getComputedStyle(el).color), bg = bgOf(el); return { name, fg: getComputedStyle(el).color, bg: [bg.r, bg.g, bg.b, bg.a].join(","), ratio: +ratio(fg, bg).toFixed(2), text: (el.textContent || "").trim().slice(0, 28) }; });
})()`;

(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const errors = [], low = [];
  const modes = [["stories", CITIZEN("Stories")], ["elections", CITIZEN("Elections")], ["decision", "(" + DECISION.toString() + ")()"]].filter(m => !ONLY.length || ONLY.includes(m[0]));
  for (const [mode, setup] of modes) {
    for (const [w, h] of WIDTHS) {
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      p.on("pageerror", e => errors.push(mode + "@" + w + ": " + e.message));
      await p.goto(url);
      await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
      await p.evaluate(setup);
      await p.evaluate(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const imgs = [...document.images].filter(i => i.getBoundingClientRect().width > 1);
        await Promise.all(imgs.map(i => Promise.race([i.decode ? i.decode().catch(() => {}) : 0, new Promise(r => setTimeout(r, 1200))])));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
      await p.screenshot({ path: path.join(OUT, `${mode}-${w}.png`), animations: "disabled", timeout: 45000 });
      const rows = await p.evaluate(CONTRAST);
      for (const r of rows) {
        if (r.skip) continue;
        if (r.ratio < 4.5) low.push(`${mode}@${w} ${r.name} ${r.ratio}:1 “${r.text}”`);
      }
      console.log(`${mode}@${w}: ` + rows.filter(r => !r.skip).map(r => `${r.name} ${r.ratio} [${r.fg} on ${r.bg}]`).join(", "));
      await p.close();
    }
  }
  console.log("captures:", modes.length * WIDTHS.length, "page errors:", errors.length ? errors : "none");
  console.log(low.length ? "below 4.5:1 — " + low.join(" | ") : "every measured text sample clears 4.5:1");
  await b.close();
  if (errors.length || low.length) process.exitCode = 1;
})();
