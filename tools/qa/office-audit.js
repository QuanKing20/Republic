// Office control audit: for every role, click every enabled control and prove the outcome.
// Verdicts: state-change | dialog | navigated | election-night | feedback | ui-change | no-op | error
// Also records disabled controls that fail to explain themselves, keyboard shortcuts and dialogs.
// Usage: node tools/qa/office-audit.js --tag=before
const { chromium } = require("playwright");
const path = require("path"), fs = require("fs");
const ROOT = path.join(__dirname, "..", "..");
const TAG = (process.argv.find(a => a.startsWith("--tag=")) || "--tag=before").split("=")[1];
const OUT = path.join(ROOT, "qa", "screenshots", "office", "audit", TAG);
fs.mkdirSync(OUT, { recursive: true });
const url = "file://" + path.join(ROOT, "index.html").replace(/\\/g, "/");

const ROLES = [
  { id: "citizen", mode: "citizen", q: 4 },
  { id: "organizer", mode: "organizer", q: 6 },
  { id: "legislator", mode: "office", q: 5 },
  { id: "senator", mode: "office", q: 7, setup: "G.off=3;syncSeat()" },
  { id: "governor", mode: "office", q: 9, setup: "G.off=1;syncSeat();setExec('gov',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)" },
  { id: "president", mode: "office", q: 13, setup: "G.off=2;syncSeat();setExec('pres',G.me);G.bud=Math.max(G.bud||0,OFFB[G.off]||0)" },
  { id: "former", mode: "former", q: 15 },
];
const SKIP = /advance a quarter|advance a year|main menu|save & load|settings|how to play|guide\b/i;

async function state(p) {
  return p.evaluate(() => {
    const g = G ? JSON.stringify(G) : "", v = document.querySelector("main.view");
    const html = v ? v.innerHTML : "";
    let h = 5381; for (let i = 0; i < g.length; i++) h = ((h * 33) ^ g.charCodeAt(i)) >>> 0;
    let hv = 0; for (let i = 0; i < html.length; i += 5) hv = ((hv * 33) ^ html.charCodeAt(i)) >>> 0;
    return { tab, screen: v ? v.getAttribute("data-screen") : "", g: g.length + ":" + h, ui: html.length + ":" + hv, drawer: document.querySelectorAll("aside.drawer").length, night: !!document.querySelector(".night"), toast: (document.querySelector(".toast") || {}).textContent || "" };
  });
}
async function reset(p) {
  await p.evaluate(() => {
    PRO = null; HLP = 0; MNU = 0; MN.on = 0; MN.v = "main"; G.en = null;
    loadText(window.__base); tab = "Office"; render(); window.scrollTo(0, 0);
  });
  await p.waitForTimeout(90);
}

(async () => {
  const b = await chromium.launch();
  const report = { tag: TAG, started: new Date().toISOString(), roles: [], dialogs: [], keyboard: [], errors: [] };
  for (const role of ROLES) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(url); await p.waitForTimeout(200);
    const info = await p.evaluate(({ mode, q, setup }) => {
      newGame({ st: "OH", pt: "D", se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: mode === "office" ? "office" : mode });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < q; i++) tick(1);
      if (mode === "former") { G.off = -1; G.me.cit = 0; G.me.held = 1; syncSeat(); }
      if (setup) eval(setup);
      G.en = null; tab = "Office"; PRO = null; HLP = 0; MNU = 0; render();
      window.__base = saveText();
      return { off: G.off, role: OFFN(), q: G.n.q, decision: G.inbox.filter(i => i.st === "open").length, stories: sxOpen().filter(s => s.sc === G.home).length, cap: G.cap, bud: G.bud };
    }, role);
    const r = { id: role.id, info, controls: [], disabled: [], summary: {} };
    const cs = await p.evaluate(() => {
      const root = document.querySelector("main.view");
      const els = Array.from(new Set([...root.querySelectorAll('button,a[href],input,select,textarea,summary,[onclick],[role="button"]')]));
      return els.map((e, i) => ({ i, tag: e.tagName, type: e.type || "", txt: (e.innerText || e.value || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 70), dis: !!e.disabled, vis: !!(e.offsetWidth || e.offsetHeight), title: e.getAttribute("title") || "", aria: e.getAttribute("aria-label") || "", oc: e.getAttribute("onclick") || "" }));
    });
    for (const c of cs) {
      if (!c.vis) continue;
      if (c.dis) {
        // a disabled control must say why: title, aria-label, adjacent hint, or a nearby explanation
        const why = await p.evaluate(idx => {
          const root = document.querySelector("main.view");
          const els = Array.from(new Set([...root.querySelectorAll('button,a[href],input,select,textarea,summary,[onclick],[role="button"]')]));
          const e = els[idx]; if (!e) return "";
          const par = e.closest(".c,.row,.career-task,.ordc,.k") || e.parentElement;
          return [e.getAttribute("title"), e.getAttribute("aria-label"), par ? par.innerText : ""].filter(Boolean).join(" | ").slice(0, 300);
        }, c.i);
        r.disabled.push({ label: c.txt, why });
        continue;
      }
      if (!c.txt || SKIP.test(c.txt)) continue;
      await reset(p);
      const before = await state(p);
      errs.length = 0;
      let fail = "";
      try {
        await p.locator("main.view").evaluate((root, idx) => {
          const els = Array.from(new Set([...root.querySelectorAll('button,a[href],input,select,textarea,summary,[onclick],[role="button"]')]));
          const el = els[idx]; if (!el) throw new Error("missing");
          el.scrollIntoView({ block: "center" }); el.click();
        }, c.i);
      } catch (e) { fail = e.message.split("\n")[0].slice(0, 80); }
      await p.waitForTimeout(220);
      const after = await state(p);
      let verdict = "no-op";
      if (fail) verdict = "actionability-failed";
      else if (errs.length) verdict = errs.some(e => /is not defined|is not a function/.test(e)) ? "handler-error" : "error";
      else if (after.drawer > before.drawer) verdict = "dialog";
      else if (after.night && !before.night) verdict = "election-night";
      else if (after.tab !== before.tab) verdict = "navigated";
      else if (after.g !== before.g) verdict = "state-change";
      else if (after.ui !== before.ui) verdict = "ui-change";
      else if (after.toast) verdict = "feedback";
      r.controls.push({ label: c.txt, kind: c.tag.toLowerCase() + (c.type ? ":" + c.type : ""), verdict, err: errs[0] ? errs[0].slice(0, 120) : "", fail });
    }
    // dialogs and drawers from Office
    await reset(p);
    for (const [name, open] of [["guide", () => p.keyboard.press("h")], ["save", () => p.keyboard.press("m")], ["escape-menu", () => p.keyboard.press("Escape")], ["profile", () => p.locator("main.view .office-head-portrait").first().click({ force: true }).catch(() => {})]]) {
      await reset(p);
      await open(); await p.waitForTimeout(250);
      const s = await state(p);
      report.dialogs.push({ role: role.id, name, opened: s.drawer > 0 || s.tab !== "Office", drawer: s.drawer, tab: s.tab });
      if (s.drawer) { await p.keyboard.press("Escape"); await p.waitForTimeout(120); const s2 = await state(p); report.dialogs.push({ role: role.id, name: name + "-close", closed: s2.drawer === 0 }); }
    }
    // quarter advance must change time and never leave the player stranded
    await reset(p);
    const q0 = await p.evaluate(() => G.n.q);
    await p.click("#bar button.big");
    await p.waitForTimeout(400);
    const q1 = await p.evaluate(() => G.n.q);
    r.advance = { before: q0, after: q1, advanced: q1 > q0 };
    r.summary = r.controls.reduce((a, x) => (a[x.verdict] = (a[x.verdict] || 0) + 1, a), {});
    report.roles.push(r);
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
  for (const r of report.roles) console.log(r.id.padEnd(10), JSON.stringify(r.summary), "disabled", r.disabled.length, "advance", JSON.stringify(r.advance));
  const noop = report.roles.flatMap(r => r.controls.filter(c => c.verdict === "no-op").map(c => r.id + " · " + c.label));
  const bad = report.roles.flatMap(r => r.controls.filter(c => /error|failed/.test(c.verdict)).map(c => `${r.id} · ${c.label} · ${c.verdict} ${c.err || c.fail}`));
  const unexplained = report.roles.flatMap(r => r.disabled.filter(d => !d.why || d.why.length < 4).map(d => r.id + " · " + d.label));
  console.log("\nNO-OP (" + noop.length + "):"); noop.forEach(x => console.log("  " + x));
  console.log("\nBROKEN (" + bad.length + "):"); bad.forEach(x => console.log("  " + x));
  console.log("\nDISABLED WITHOUT REASON (" + unexplained.length + "):"); unexplained.forEach(x => console.log("  " + x));
  console.log("\nDIALOGS:", JSON.stringify(report.dialogs.filter(d => !d.closed && d.name.endsWith("-close"))));
  await b.close();
})();
