// QA: a foreign crisis story seen from the President's desk (state is set up through the page, then every step is a real click).
// Run: NODE_PATH=$(npm root -g) node tools/qa-crisis.js
const { chromium } = require("playwright"), path = require("path"), url = "file://" + path.resolve(__dirname, "../index.html");
const out = path.resolve(__dirname, "../qa/screenshots/m17"); require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [w, h] of [[1440, 900], [420, 860]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
    await p.goto(url); await p.waitForTimeout(300);
    await p.click("text=New career"); await p.fill("#ng-nm", "Elena Park"); for (let i = 0; i < 2; i++) await p.click("#wnext");
    await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"]').catch(() => { }); for (let i = 0; i < 3; i++) await p.click("#wnext"); await p.waitForTimeout(400);
    await p.click("text=Got it").catch(() => { });
    await p.evaluate(() => { G.me.age0 = 55; G.off = 2; G.prs = G.me; G.n.q = 12; frInit(); G.fr.tn = 62; G.fr.rd = 48; G.cap = 4; STY.frc.mk(); const s = G.sx.st[G.sx.st.length - 1]; SXV = s.id; sxAsk(s, false); render(); });
    await p.click('.nv[title="Stories"]'); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `crisis-stories-${w}.png`), fullPage: true });
    console.log(w, "buttons:", await p.$$eval("main button[onclick]", e => e.map(x => x.getAttribute("onclick").slice(0, 30) + " | " + x.innerText.trim().slice(0, 40)).slice(0, 14)));
    await p.close();
  }
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
