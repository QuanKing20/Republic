// Shared harness for the Chamber 08 shell QA: builds the same pinned career per role and variant.
// Playwright is installed by the career-interface workflow (and by hand for local QA); without it the browser tests skip and the unit test still runs.
let chromium = null; try { ({ chromium } = require("playwright")); } catch (e) { }
const path = require("path");
const ROOT = path.join(__dirname, "..", "..", "..");
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");
const ROLES = {
  citizen: { mode: "citizen", setup: "", q: 4 },
  organizer: { mode: "organizer", setup: "", q: 6 },
  legislator: { mode: "office", setup: "", q: 5 },
  senator: { mode: "office", setup: "G.off=3;syncSeat()", q: 7 },
  governor: { mode: "office", setup: "G.off=1;syncSeat();setExec('gov',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 9 },
  president: { mode: "office", setup: "G.off=2;syncSeat();setExec('pres',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 13 },
  former: { mode: "former", setup: "", q: 15 },
};
const SIZES = { "1280x720": [1280, 720], "1440x900": [1440, 900], "1920x1080": [1920, 1080], "2560x1440": [2560, 1440] };
async function open(browser, role, variant, size = [1440, 900], zoom = 100) {
  const r = ROLES[role], p = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  p.errors = []; p.on("pageerror", e => p.errors.push(e.message));
  await p.goto(url);
  await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  const info = await p.evaluate(({ r, variant, zoom }) => {
    ST.pf = 1; const pid = PFL[0]?.i;
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, app: { ...lkRand(21, 0), pid }, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: r.mode === "citizen" ? "citizen" : r.mode === "organizer" ? "organizer" : "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
    for (let i = 0; i < r.q; i++) tick(1);
    if (r.mode === "former") { G.off = -1; G.me.cit = 0; G.me.held = 1; G.bud = 0; G.stf = 0; syncSeat(); }
    eval(r.setup);
    G.en = null; G.intro = 0; tab = "Office"; PRO = null; HLP = 0; MNU = 0;
    if (typeof stSet === "function") { stSet("ts", zoom, 1); if (variant !== undefined) stSet("shell", variant, 1); }
    render();
    return { off: G.off, open: openI().length };
  }, { r, variant, zoom });
  await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.mouse.move(700,400);await p.waitForTimeout(700);
  return { p, info };
}
module.exports = { chromium, ROLES, SIZES, open, ROOT, url };
