"use strict";
// CH63-R1: authentic law-state transitions through the real engine (enact, tick/sched, ctFile/ctSet, a real repeal provision),
// read back from the rendered Laws screen. Usage: node tools/qa/ch63/transitions.cjs [out.json] [shotsDir]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const root = path.resolve("dist/ChamberV844/Game"), out = process.argv[2] || "docs/ch63/transitions.json", shots = process.argv[3] || "";
const BOOT = seed => `newGame({st:"OH",pt:"D",sd:${seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];
for(let i=0;i<4;i++){tick(1);G.inbox=[]}G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;Preview.theme="foundation";
window.T={s:G.S[G.home],law:t=>T.s.laws.find(l=>l.title===t),mk:(t,P,dl)=>enact(T.s,{p:P,dl:dl||0},t,G.n.q),adv:n=>{for(let i=0;i<n;i++){tick(1);G.inbox=[];G.en=null}},
 sue:L=>ctFile({src:"law",lv:"S",t:L.title,refs:[[T.s.id,L.id]],P:L.items.map(i=>i.p),pl:"state"})};`;
const J = (k, d, extra) => JSON.stringify({ t: "jus", k, d, ...(extra || {}) });
// independent expectation of a provision's status from engine records alone (written separately from the overlay's classifier)
const expect = (L, it) => {
  if (it.st === "active") return "In force"; if (it.st === "pending") return "Scheduled"; if (it.st === "enj") return "Suspended"; if (it.st === "done") return "Carried out";
  const repealed = L.st === "repealed" || it.rep;
  if (it.st === "void") return repealed ? "Repealed" : (it.blk || []).some(b => b.m === "void") ? "Struck down" : "Unresolved";
  if (it.st === "ended") return repealed ? "Repealed" : "Expired or ended";
  return "Unresolved";
};
(async () => {
  const b = await chromium.launch(), R = { schema: "federalis-ch63-transitions/1", seeds: [], failures: [] };
  for (const seed of [5, 11, 23]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
    await p.goto("file://" + root + "/index.html?look=dusk&theme=foundation&ch63=on"); await p.waitForTimeout(250);
    await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), BOOT(seed));
    const steps = [], snap = async label => {
      await p.evaluate(() => { tab = "Laws"; render(); }); await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const out = {}, L = [...T.s.laws].filter(l => /^TX /.test(l.title)).reverse();
        const docs = [...document.querySelectorAll(".doc.ch52-law")];
        for (const l of L) { const d = docs.find(x => x.querySelector(":scope > h3").firstChild.textContent.trim() === l.title); if (!d) { out[l.title] = null; continue; }
          out[l.title] = { st: l.st, chip: d.querySelector(".ch52-chip").textContent, items: [...d.querySelectorAll(":scope > .n")].map(n => ({ cat: n.dataset.ch52Item, why: (n.querySelector(".ch52-why") || {}).textContent || "" })),
            engine: l.items.map(i => ({ st: i.st, rep: i.rep || 0, blk: (i.blk || []).map(x => x.m), end: i.end, sup: !!(i.out && i.out.superseded) })) }; }
        const tiles = Object.fromEntries([...document.querySelectorAll(".ch52-tile")].map(t => [t.querySelector("small").textContent, +t.querySelector("b").textContent]));
        return { laws: out, tiles, state: JSON.stringify(G).length + ":" + rnd() };
      });
      steps.push({ label, ...r }); if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, `transition-s${seed}-${steps.length}-${label.replace(/\W+/g, "-")}.jpg`), type: "jpeg", quality: 70 }); }
    };
    await p.evaluate(`(()=>{T.mk("TX One",[${J("courts", 1)},${J("police", 1)},${J("rehab", 1)}]);T.mk("TX Delayed",[${J("prev", 1)},${J("courts", 1)}],6);T.mk("TX Short",[${J("police", 1, { len: 2 })}]);T.adv(1)})()`);
    await snap("enacted: in force and scheduled");
    await p.evaluate(`(()=>{const L=T.law("TX One");T.c1=T.sue(L);ctSet(T.c1,[0],"enj")})()`); await snap("court pauses provision 1");
    await p.evaluate(`(()=>{const L=T.law("TX One");ctSet(T.c1,[1],"void");})()`); await snap("court strikes provision 2");
    await p.evaluate(`(()=>{ctSet(T.c1,[0],"act")})()`); await snap("ruling on provision 1 reversed: back in force");
    await p.evaluate(`(()=>{const D=T.law("TX Delayed");T.mk("TX Repeal Delayed",[{t:"repeal",law:D.id,title:D.title}]);T.adv(1)})()`); await snap("repeal cancels a scheduled law; repeal runs");
    await p.evaluate(`T.adv(3)`); await snap("short-term provision expires");
    await p.evaluate(`(()=>{const O=T.law("TX One");T.mk("TX Repeal One",[{t:"repeal",law:O.id,title:O.title}]);T.adv(1)})()`); await snap("repeal of a law with paused/struck provisions");
    await p.evaluate(`(()=>{const U=T.mk("TX Legacy",[${J("courts", 1)}]);U.items[0].st="void";U.items[0].blk=[]})()`); await snap("hand-built: void with no record");
    // checks
    for (const [i, st] of steps.entries()) for (const [t, d] of Object.entries(st.laws)) {
      if (!d) { R.failures.push({ seed, step: st.label, law: t, why: "law not rendered" }); continue; }
      const L = await p.evaluate(t => { const l = T.law(t); return { st: l.st, items: l.items.map(i => ({ st: i.st, rep: i.rep, blk: (i.blk || []).map(x => ({ m: x.m })) })) }; }, t);
      // the last step is the only one whose engine state still equals the live law; earlier steps are checked from their own recorded engine rows
      d.engine.forEach((e, k) => { const want = expect({ st: d.st }, { st: e.st, rep: e.rep, blk: e.blk.map(m => ({ m })) }); if (d.items[k].cat === undefined) return;
        const label = { inforce: "In force", sched: "Scheduled", susp: "Suspended", struck: "Struck down", repealed: "Repealed", ended: "Expired or ended", carried: "Carried out", unres: "Unresolved" }[d.items[k].cat];
        if (label !== want) R.failures.push({ seed, step: st.label, law: t, item: k, shown: label, expected: want }); });
    }
    const find = (label, t, k) => steps.find(s => s.label === label).laws[t].items[k].cat;
    const want = [["enacted: in force and scheduled", "TX One", 0, "inforce"], ["enacted: in force and scheduled", "TX Delayed", 0, "sched"], ["court pauses provision 1", "TX One", 0, "susp"],
      ["court strikes provision 2", "TX One", 1, "struck"], ["ruling on provision 1 reversed: back in force", "TX One", 0, "inforce"], ["repeal cancels a scheduled law; repeal runs", "TX Delayed", 0, "repealed"],
      ["repeal cancels a scheduled law; repeal runs", "TX Repeal Delayed", 0, "carried"], ["short-term provision expires", "TX Short", 0, "ended"], ["repeal of a law with paused/struck provisions", "TX One", 1, "repealed"],
      ["hand-built: void with no record", "TX Legacy", 0, "unres"]];
    for (const [l, t, k, c] of want) if (find(l, t, k) !== c) R.failures.push({ seed, step: l, law: t, item: k, shown: find(l, t, k), expected: c });
    const why = steps.find(s => s.label === "court strikes provision 2").laws["TX One"].items[1].why; if (!/struck down by a court \(case #\d+\)/.test(why)) R.failures.push({ seed, why: "strike reason lacks case id: " + why });
    const shortWhy = steps.find(s => s.label === "short-term provision expires").laws["TX Short"].items[0].why; if (!/^· expired Q/.test(shortWhy.trim()) && !/expired/.test(shortWhy)) R.failures.push({ seed, why: "expiry reason: " + shortWhy });
    const noRec = steps[steps.length - 1].laws["TX Legacy"].items[0].why; if (!/no court record or repeal explains it/.test(noRec) || /struck/i.test(noRec)) R.failures.push({ seed, why: "unresolved reason: " + noRec });
    // tile counts against an independent count over the real lawbook at the last step
    const cnt = await p.evaluate(() => [...T.s.laws].map(l => ({ st: l.st, items: l.items.map(i => ({ st: i.st, rep: i.rep || 0, blk: (i.blk || []).map(x => x.m) })) })));
    const names = { "In force": [], "Scheduled": [], "Suspended": [], "Struck down": [], "Repealed": [], "Expired or ended": [], "Carried out": [], "Unresolved": [] };
    for (const l of cnt) { const set = new Set(l.items.map(it => expect({ st: l.st }, { st: it.st, rep: it.rep, blk: it.blk.map(m => ({ m })) }))); if (l.st === "repealed") set.add("Repealed"); for (const k of set) names[k] && names[k].push(1); }
    const last = steps[steps.length - 1].tiles; for (const [k, v] of Object.entries(names)) if (last[k] !== v.length) R.failures.push({ seed, tile: k, shown: last[k], expected: v.length });
    // filter clicks show exactly the laws with that status
    for (const k of ["Struck down", "Repealed", "Unresolved", "Carried out"]) { if (!last[k]) continue; await p.click(`.ch52-tile:has-text("${k}")`); await p.waitForTimeout(250);
      const shown = await p.evaluate(() => document.querySelectorAll(".doc.ch52-law").length); if (shown !== last[k]) R.failures.push({ seed, filter: k, shown, expected: last[k] }); await p.click('.ch52-tile:has-text("All laws")'); await p.waitForTimeout(150); }
    R.seeds.push({ seed, steps: steps.length, errors: p.errs.length, finalTiles: last, log: steps.map(s => ({ step: s.label, laws: Object.fromEntries(Object.entries(s.laws).map(([t, d]) => [t, d && { law: d.st, chip: d.chip, items: d.items.map(i => i.cat + (i.why ? " " + i.why.trim() : "")) }])) })) }); if (p.errs.length) R.failures.push({ seed, errors: p.errs }); await ctx.close();
  }
  await b.close(); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(R, null, 1));
  console.log("transitions: seeds", R.seeds.length, "failures", R.failures.length); if (R.failures.length) console.log(JSON.stringify(R.failures.slice(0, 8), null, 1));
})();
