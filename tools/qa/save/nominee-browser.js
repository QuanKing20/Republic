"use strict";
// NOMINEE SAVE — browser interface pass.
//
//   node tools/qa/save/nominee-browser.js
//
// The Node tests call the game's functions directly. A person must also survive the path a player takes: the Save &
// Load panel, its slot picker, its Save and Load buttons. This runner starts a career, confirms one executive and one
// judicial nominee through the game's own nomination paths, then saves and loads the career five times through the
// interface and checks after every cycle that the save text, the quarter, both nominee records and the set of people
// are unchanged. It writes QA/screenshots/save-integrity/nominee-browser.json.
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/save-integrity");
const GAME = "file://" + path.join(ROOT, "index.html").split(path.sep).join("/");

// A person is one object after a load. Same definition as tests/nominee-save.test.js.
const DUP = `(()=>{const by=new Map(),seen=new Set();const walk=(o,p,d)=>{if(!o||typeof o!="object"||d>14||seen.has(o))return;seen.add(o);
  if(!Array.isArray(o)&&typeof o.id=="number"&&o.id>0&&typeof o.nm=="string"&&o.ideo!=null){const a=by.get(o.id)||[];a.push(p);by.set(o.id,a)}
  if(Array.isArray(o))o.forEach((v,i)=>walk(v,p+"."+i,d+1));else for(const k in o)walk(o[k],p+"."+k,d+1)};walk(G,"G",0);
  return [...by.entries()].filter(([id,a])=>a.length>1).map(([id,a])=>id+": "+a.slice(0,3).join(" | "))})()`;

// The evidence must say which tree produced it. A dirty tree is recorded, not hidden.
function gitInfo() {
  try {
    const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
    const dirty = !!execFileSync("git", ["status", "--porcelain", "--", "src", "tests", "tools"], { cwd: ROOT, encoding: "utf8" }).trim();
    return { revision, dirty };
  } catch (e) { return { revision: null, dirty: null }; }
}

async function run(opts) {
  const o = opts || {};
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(String((e && e.message) || e).split("\n")[0]));
  const report = { schema: "republic.save.nominee-browser/1", at: new Date().toISOString(), ...gitInfo(), url: GAME, cycles: [], errors, ok: false };
  try {
    await page.goto(GAME);
    await page.waitForFunction(() => typeof newGame === "function" && typeof sv === "function" && typeof loadText === "function", null, { timeout: 30000 });
    const setup = await page.evaluate(() => {
      newGame({ st: "CA", pt: "D", sd: 1, ix: -40, se: "comp", nm: "Dana Whitfield", start: "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = []; G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 9;
      // the executive path the existing tests use: a real vacancy, then the staff's choice
      vacate("S", agOf("S", "edu"), "resigned");
      const en = appoint(G.ex.nom.find(n => n.st == "pick" && !n.jud).id, null);
      // the judicial path: a real court vacancy, a shortlist, the first candidate the Senate accepts
      ctNom("S", { lv: "S", i: 0 });
      const jn = G.ex.nom.find(n => n.jud);
      const jury = appoint(jn.id, 0);
      return { en, jn: jury, exec: !!/confirmed/.test(en), judge: jn.st == "done" && !!G.pool[jn.cands[jn.pick].id], q: G.n.q, tab };
    });
    report.setup = setup;
    if (!setup.exec || !setup.judge) throw Error("the setup did not confirm both a nominee and a justice: " + JSON.stringify(setup));

    const first = await page.evaluate((DUP) => ({
      text: saveText(), q: G.n.q,
      execId: (() => { const n = G.ex.nom.find(x => x.st == "done" && !x.jud); return n ? n.cands[n.pick].id : null; })(),
      judgeId: (() => { const n = G.ex.nom.find(x => x.jud && x.st == "done"); return n ? n.cands[n.pick].id : null; })(),
    }), DUP);
    if (!first.execId || !first.judgeId) throw Error("a confirmed nominee is missing before the first save");
    report.nomineeIds = { executive: first.execId, judicial: first.judgeId };

    for (let i = 1; i <= (o.cycles || 5); i++) {
      // real interface: the rail button, the slot picker, the Save and Load buttons
      await page.click('button[aria-label="Save and load"]');
      await page.waitForSelector("#sl", { timeout: 5000 });
      await page.selectOption("#sl", "2");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await page.waitForFunction(() => /Saved to slot 2/.test((document.querySelector('.toast') || {}).textContent || ''), null, { timeout: 10000 });
      const saved = await page.evaluate(() => saveText());
      // the panel is re-rendered after a save, so its slot picker returns to the first option: pick the slot again
      await page.selectOption("#sl", "2");
      await page.getByRole("button", { name: "Load", exact: true }).click();
      await page.waitForFunction(() => /Loaded slot 2/.test((document.querySelector('.toast') || {}).textContent || ''), null, { timeout: 10000 });
      const state = await page.evaluate((src) => {
        const dup = () => eval(src);
        const execN = G.ex.nom.find(x => x.st == "done" && !x.jud);
        const judN = G.ex.nom.find(x => x.jud && x.st == "done");
        return {
          text: saveText(), q: G.n.q, view: !!document.querySelector("main.view"), tab,
          execShared: !!(execN && execN.cands[execN.pick] === G.pool[execN.cands[execN.pick].id]),
          judgeShared: !!(judN && judN.cands[judN.pick] === G.pool[judN.cands[judN.pick].id]),
          duplicates: JSON.parse(JSON.stringify(dup())),
        };
      }, DUP);
      report.cycles.push({
        cycle: i, sameText: state.text === first.text, quarter: state.q, sameQuarter: state.q === first.q,
        viewRendered: state.view, execShared: state.execShared, judgeShared: state.judgeShared,
        duplicates: state.duplicates, savedStable: saved === first.text,
      });
      // close the drawer before the next cycle so the rail button is clickable again
      await page.click('aside.drawer button[aria-label="Close"]');
    }
    report.people = await page.evaluate(() => Object.keys(G.pool).length);
    report.ok = errors.length === 0 && report.cycles.every(c => c.sameText && c.sameQuarter && c.viewRendered && c.execShared && c.judgeShared && c.duplicates.length === 0);
    fs.mkdirSync(OUT, { recursive: true });
    // Only a passing run may touch the accepted evidence image.
    if (report.ok && o.write !== false) await page.screenshot({ path: path.join(OUT, "nominee-browser.png") });
    return report;
  } finally {
    await browser.close();
    // A failed run must never overwrite accepted evidence: it writes a sibling file whose name ends in .failed.
    // Tests pass write:false, so a test run cannot change the committed evidence either.
    if (o.write !== false) {
      fs.mkdirSync(OUT, { recursive: true });
      const file = report.ok ? "nominee-browser.json" : "nominee-browser.failed.json";
      fs.writeFileSync(path.join(OUT, file), JSON.stringify(report, null, 1) + "\n");
      report.written = file;
    }
  }
}

module.exports = { run, DUP };
if (require.main === module) {
  run().then(r => {
    console.log(JSON.stringify({ ok: r.ok, written: r.written, revision: r.revision, dirty: r.dirty, cycles: r.cycles.length, nomineeIds: r.nomineeIds, errors: r.errors, first: r.cycles[0] }, null, 1));
    if (!r.ok) process.exitCode = 1;
  }).catch(e => { console.error(e); process.exit(1); });
}
