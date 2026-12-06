// Office screen capture: every role, desktop/mobile/large-text. Controlled scenarios are labelled.
// Usage: node tools/qa/office-shots.js --tag=before [--only=legislator]
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const TAG = (process.argv.find(a => a.startsWith("--tag=")) || "--tag=before").split("=")[1];
const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").split("=")[1] || "";
const OUT = path.join(ROOT, "qa", "screenshots", "office", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");

const ROLES = [
  { id: "citizen", label: "Private citizen (natural start)", mode: "citizen", setup: "", q: 4 },
  { id: "organizer", label: "Community organizer (natural start)", mode: "organizer", setup: "", q: 6 },
  { id: "legislator", label: "State representative (natural start)", mode: "office", setup: "", q: 5 },
  { id: "senator", label: "State senator", mode: "office", setup: "G.off=3;syncSeat()", q: 7 },
  { id: "governor", label: "Governor (controlled scenario)", mode: "office", setup: "G.off=1;syncSeat();setExec('gov',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 9 },
  { id: "president", label: "President (controlled scenario)", mode: "office", setup: "G.off=2;syncSeat();setExec('pres',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)", q: 13 },
  { id: "former", label: "Former officeholder (controlled scenario)", mode: "former", setup: "", q: 15 },
];

(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const role of ROLES) {
    if (ONLY && role.id !== ONLY) continue;
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", e => errs.push(role.id + ": " + e.message));
    await p.goto(url);
    await p.waitForTimeout(200);
    const info = await p.evaluate(({ setup, mode, q }) => {
      newGame({ st: "OH", pt: "D", se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: mode === "citizen" ? "citizen" : mode === "organizer" ? "organizer" : "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < q; i++) tick(1);
      if (mode === "former") { G.off = -1; G.me.cit = 0; G.me.held = 1; syncSeat(); }
      try { eval(setup); } catch (e) { return { err: e.message }; }
      G.en = null; G.intro = 0; tab = "Office"; PRO = null; HLP = 0; MNU = 0; render();
      return { off: G.off, role: OFFN(), name: G.me.nm, q: G.n.q, cap: G.cap, open: openI().length, bills: G.bills.length, intro: !!G.intro };
    }, role);
    for (const [vpName, vp, ts] of [["desktop", { width: 1440, height: 900 }, 100], ["mobile", { width: 390, height: 844 }, 100], ["text140", { width: 1440, height: 900 }, 140]]) {
      await p.setViewportSize(vp);
      await p.evaluate(ts => { stSet("ts", ts, 1); }, ts);
      await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(OUT, `${role.id}-${vpName}.png`) });
      if (vpName === "desktop") await p.screenshot({ path: path.join(OUT, `${role.id}-desktop-full.png`), fullPage: true });
    }
    await p.evaluate(() => stSet("ts", 100, 1));
    console.log(role.id.padEnd(10), JSON.stringify(info));
    await p.close();
  }
  console.log("page errors:", errs.length ? errs : "none");
  await b.close();
})();
