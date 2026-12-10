// Verify one built prototype pack: the page is blind and self-contained, every pair is distinct, and each prototype's
// controls actually drive the simulation (a design direction that looks different but cannot act is not a candidate).
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { chromium } = require("playwright");

const ROOT = process.cwd();
const PACK = process.argv.find(a => a.startsWith("--pack="))?.slice(7) || "qa-report/art-director/packs/executive/v1";
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

(async () => {
  const page_file = path.join(ROOT, PACK, "index.html");
  const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const reqs = [], errors = [];
  p.on("request", r => reqs.push(r.url()));
  p.on("pageerror", e => errors.push(e.message));

  await p.goto("file://" + page_file.split(path.sep).join("/"));
  await p.waitForTimeout(500);
  const blind = await p.evaluate(() => {
    const t = document.body.innerText;
    const leaks = ["triage board", "briefing document", "operations console", "xp-", "base", "variant", "direction"].filter(w => t.toLowerCase().includes(w));
    return { total: (t.match(/Comparison \d+ of (\d+)/) || [])[1], leaks, text: t.slice(0, 200) };
  });
  const studio = JSON.parse(fs.readFileSync(path.join(ROOT, PACK, "studio.json"), "utf8"));
  const copies = studio.decisions.flatMap(d => [d.leftCopy, d.rightCopy]);
  const missing = copies.filter(c => !fs.existsSync(path.resolve(ROOT, c)));
  const samePair = studio.decisions.filter(d => d.leftSha === d.rightSha).length;

  // functional check on the real game: each prototype must move the model through the game's own handlers
  await p.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await p.waitForFunction(() => typeof newGame === "function");
  await p.evaluate(() => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    G.off = 2; syncSeat(); setExec("pres", G.me);
    for (let i = 0; i < 6; i++) tick(1);
    G.en = null; tab = "Executive"; render();
  });
  await p.addStyleTag({ path: path.join(ROOT, "tools/qa/art-director/prototypes/executive.css") });
  await p.addScriptTag({ path: path.join(ROOT, "tools/qa/art-director/prototypes/executive.js") });
  const functional = {};
  for (const dir of ["A", "B", "C"]) {
    const res = await p.evaluate(d => {
      window.EXPROTO.render(d);
      const view = document.querySelector("main.view");
      const before = JSON.stringify(G.ex.bud.req);
      const btn = [...view.querySelectorAll("[onclick^='bSet']")].find(b => /^bSet\('edu',1\)/.test(b.getAttribute("onclick") || ""));
      if (!btn) return { dir: d, clicked: false };
      btn.click();
      return { dir: d, clicked: true, changed: JSON.stringify(G.ex.bud.req) !== before, req: G.ex.bud.req.edu };
    }, dir);
    functional[dir] = res;
    await p.evaluate(() => render());
  }
  await b.close();

  const out = {
    pack: PACK,
    comparisons: Number(blind.total),
    decisions: studio.decisions.length,
    blindLeaks: blind.leaks,
    missingCopies: missing.length,
    identicalPairs: samePair,
    network: { total: reqs.length, external: reqs.filter(u => !u.startsWith("file://")).length },
    pageErrors: errors,
    functional,
  };
  console.log(JSON.stringify(out, null, 1));
  const bad = blind.leaks.length || missing.length || samePair || errors.length || out.network.external || Object.values(functional).some(f => !f.clicked || !f.changed);
  process.exitCode = bad ? 1 : 0;
})();
