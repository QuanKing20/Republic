// Browser check of the simulation-lane screens (Economy: nation / your state / federal budget, Executive, the war-powers decision) at desktop and phone width.
// Starts a game through newGame(cfg) directly (the wizard flow changed; see issue #65), builds the scenarios, takes screenshots and reports page errors,
// horizontal overflow and malformed text ("$-", "NaN", "undefined", "[object"). Usage: node tools/sim-ui-check.js [outDir=sim-ui-shots]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.resolve(process.argv[2] || "sim-ui-shots"); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.resolve(__dirname, "..", "index.html");
(async () => {
  const b = await chromium.launch(), problems = [], shots = [];
  for (const [w, h] of [[1440, 900], [420, 860]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    p.on("pageerror", e => problems.push(`${w}: pageerror ${String(e.message).slice(0, 160)}`));
    p.on("console", m => { if (m.type() === "error") problems.push(`${w}: console ${m.text().slice(0, 160)}`); });
    await p.goto(url); await p.waitForTimeout(400);
    await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, se: "safe", nm: "Dana Whitfield", ix: -45, bg: "owner" }); MNU = 0; for (let i = 0; i < 6; i++) tick(1); if (G.en) G.en.seen = 1; if (typeof enClose === "function") try { enClose() } catch (e) { } render(); });
    const snap = async (name, js) => {
      if (js) await p.evaluate(js);
      await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const t = document.body.innerText, de = document.documentElement; return { over: de.scrollWidth - de.clientWidth, bad: [/\$-\d/, /NaN/, /undefined/, /\[object/].filter(x => x.test(t)).map(String) } });
      if (r.over > 2) problems.push(`${w}: ${name} overflows horizontally by ${r.over}px`);
      if (r.bad.length) problems.push(`${w}: ${name} malformed text ${r.bad.join(",")}`);
      const f = `${name}-${w}.png`; await p.screenshot({ path: path.join(out, f), fullPage: true }); shots.push(f);
    };
    await snap("economy-nation", "tab='Economy';ESUB='ov';render()");
    await snap("economy-state", "ESUB='st';render()");
    await snap("economy-federal", "ESUB='fed';render()");
    await snap("economy-state-arrears", "{const s=G.S[G.home];s.res=-.3*s.rv;s.bd=.25*s.rv;s.by=6.5;s.cg='BBB';s.arq=3}ESUB='st';render()");
    await snap("executive-governor", "{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,'defeated');G.off=1;tick(1);if(G.en)G.en.seen=1;try{enClose()}catch(e){}tab='Executive';render()}");
    await snap("war-powers-question", "{G.off=2;G.prs=G.me;G.me.P=1;frInit();G.fr.tn=60;G.fr.rd=60;G.fr.al=60;G.cap=4;const s=STY.frc.mk();STY.frc.act(s,'deploy');tick(1);if(G.en)G.en.seen=1;try{enClose()}catch(e){}tab='Stories';render()}");
    await snap("war-powers-inbox", "tab='Office';render()");
    await p.close();
  }
  await b.close();
  console.log(JSON.stringify({ out, shots, problems }, null, 1));
  process.exit(problems.length ? 1 : 0);
})();
