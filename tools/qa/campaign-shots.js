// Captures the three states the desktop review asks about: a Story file that needs a
// decision, the election-night broadcast, and the official result once the campaign object
// is gone. Each is a real state produced by the game's own engine with a pinned seed.
// Usage: node tools/qa/campaign-shots.js [--tag=after] [--only=decision,night,result]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs"), { pathToFileURL } = require("url");
const ROOT = path.join(__dirname, "..", "..");
const TAG = (process.argv.find(a => a.startsWith("--tag=")) || "--tag=after").split("=")[1];
const ONLY = ((process.argv.find(a => a.startsWith("--only=")) || "").split("=")[1] || "").split(",").filter(Boolean);
const OUT = path.join(ROOT, "QA", "screenshots", "screens", "campaign", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = pathToFileURL(path.join(ROOT, "index.html")).href;
const WIDTHS = [[1440, 900], [1920, 1080], [2560, 1440], [3840, 2160]];

const BOOT = () => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"];
  for (let i = 0; i < 5; i++) tick(1);
  G.en = null; PRO = null; HLP = 0; MNU = 0;
};

// A file that needs a decision, built with the real story engine and the real option menu.
const DECISION = () => {
  G.inbox = []; G.cap = 4;
  const m = members("SH").find(x => !x.P) || members("SH")[0];
  G.sx.st = (G.sx.st || []).filter(s => s.sc !== G.home);
  STY.tst = { gap: 2, scan: () => [], ask: () => ({ t: "Fund the bridge repair", body: "The county needs an answer before the deck reopens.", why: "The bridge carries the school route and the state inspection expires this quarter.", dl: 2, opts: [{ id: "a", l: "Release the highway funds (1 slot)" }, { id: "b", l: "Ask the county to bond the work (1 slot)" }, { id: "c", l: "Refer it to the congressional delegation", lock: "the delegation has no line item" }, { id: "d", l: "Decline to act" }] }), act: () => "The money was released and the work began.", auto: () => "quiet" };
  const s = sxMake("tst", G.home, { p: { k: "p", id: m.id } }, {}, "The deck has been closed for inspection.");
  s.t = "The Maple Street bridge"; sxAsk(s, 0);
  tab = "Stories"; render();
};

// A real campaign for the state House, resolved by the real contest engine, left as the
// election-night report and then as the official result.
const NIGHT = () => {
  G.me.gr = { sig: 10000 }; G.cash = 120; render = function () {};
  setRun("seat");
  campElection(G.camp.yr, [], 0);
  tab = "Elections"; render = window.__render0; render();
};
const RESULT = () => {
  G.me.gr = { sig: 10000 }; G.cash = 120; render = function () {};
  setRun("seat");
  campElection(G.camp.yr, [], 0);
  G.en.seen = 1; tab = "Elections"; render = window.__render0; render();
};

(async () => {
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const errors = [];
  const modes = [["decision", DECISION], ["night", NIGHT], ["result", RESULT]].filter(m => !ONLY.length || ONLY.includes(m[0]));
  for (const [mode, setup] of modes) {
    for (const [w, h] of WIDTHS) {
      const p = await b.newPage({ viewport: { width: w, height: h } });
      p.on("pageerror", e => errors.push(mode + "@" + w + ": " + e.message));
      await p.goto(url);
      await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
      await p.evaluate(() => { window.__render0 = render; });
      await p.evaluate(BOOT);
      await p.evaluate(setup);
      await p.evaluate(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const imgs = [...document.images].filter(i => i.getBoundingClientRect().width > 1);
        await Promise.all(imgs.map(i => Promise.race([i.decode ? i.decode().catch(() => {}) : 0, new Promise(r => setTimeout(r, 1200))])));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
      await p.screenshot({ path: path.join(OUT, `${mode}-${w}.png`), animations: "disabled", timeout: 45000 });
      // A control under the fixed bar is the defect the review reported. A long page can
      // always have something passing under the bar mid-scroll, so the check that matters is
      // at rest for the screen's own content and at the end of the scroll for everything.
      const measure = () => {
        const bar = document.querySelector(".cmd") || document.getElementById("bar");
        const top = bar ? bar.getBoundingClientRect().top : innerHeight;
        return [...document.querySelectorAll("main.view button, .nbox button")].filter(el => {
          const r = el.getBoundingClientRect();
          return r.height > 1 && r.top < top - 1 && r.bottom > top + 1;
        }).map(el => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 32));
      };
      const cover = await p.evaluate(`(${measure})()`);
      await p.evaluate(async () => { scrollTo(0, document.documentElement.scrollHeight); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
      const endCover = await p.evaluate(`(${measure})()`);
      console.log(`${mode}@${w}: covered ${cover.length}, still covered at end of scroll ${endCover.length}`);
      if (endCover.length) errors.push(mode + "@" + w + " unreachable under the bar: " + JSON.stringify(endCover));
      await p.close();
    }
  }
  console.log("captures:", modes.length * WIDTHS.length, "page errors:", errors.length ? errors : "none");
  await b.close();
  if (errors.length) process.exitCode = 1;
})();
