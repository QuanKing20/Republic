"use strict";
// Independent negative controls (review version; successor adjusts S2/S4 to the hardened scorer). Usage: node negative-controls.js WORKTREE OUT.json
// WORKTREE: clean checkout of the reviewed commit. Results: one row per control {id, attack, expected, observed, verdict}.
//   verdict "held"  = the toolkit rejected or contained the attack;  "gap" = it accepted or mishandled it.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), zlib = require("node:zlib"), crypto = require("node:crypto");
const wt = path.resolve(process.argv[2]), outFile = process.argv[3];
const F = p => require(path.join(wt, "tools/foundry", p));

const core = F("core"), ev = F("evidence"), study = F("study"), know = F("knowledge"), pk = F("package");
const png = require(path.join(wt, "tools/qa/visual/png")), { byId } = require(path.join(wt, "tools/dev/replay/scenarios"));
const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const CLI = (...a) => { const r = cp.spawnSync(process.execPath, ["tools/foundry", ...a], { cwd: wt, encoding: "utf8", env: process.env }); return { code: r.status, out: (r.stdout || "").trim(), err: (r.stderr || "").trim() }; };
let visual;
const rows = []; const add = (id, attack, expected, observed, held) => { rows.push({ id, attack, expected, observed, verdict: held ? "held" : "gap" }); console.log((held ? "held " : "GAP  ") + id + " " + attack); };
const head = core.clean(), parent = core.git("rev-parse", "HEAD~1");
const evDir = id => path.join(wt, "qa-report/foundry", id);
const w = (d, f, x) => fs.writeFileSync(path.join(d, f), typeof x === "string" || Buffer.isBuffer(x) ? x : JSON.stringify(x, null, 2) + "\n");
const variant = "lg-federal-overcount", sig = "SIG:lg-context-counts-federal(";
// N1/N2: never-executed defect evidence for an arbitrary commit pair
function forgeDefect(id, repeated, steps) {
  const d = core.folder(id,true);
  const full = byId(variant).steps.map(s => s.id);
  const rowsObs = { full, steps: steps || ["new-game", "enact-federal-laws"], base: [repeated, repeated], head: [null, null], repeated, sources: ["0".repeat(20), "1".repeat(20)] };
  w(d, "observations.json", JSON.stringify(rowsObs, null, 2) + "\n");
  const plan = ev.planFor("defect", id, parent, head, variant), files = ev.inventory(d, "defect");
  let summary; try { summary = ev.proof(rowsObs, variant); } catch (e) { return { code: 1, out: "", err: "refused while building the manifest: " + e.message }; }
  const manifest = JSON.stringify({ runner: head, plan, files, summary }, null, 2) + "\n";
  w(d, "manifest.json", manifest);
  return CLI("verify", "defect", id, parent, head, variant, sha256(manifest));
}
let r = forgeDefect("nc-forged-defect", sig + "2 of 2)");
add("V1", "Defect evidence invented without running anything, for an arbitrary commit pair, fake 20-hex sources, self-made receipt", "reject", r.code === 0 ? "accepted: " + r.out.replace(/\s+/g, " ").slice(0, 120) : "rejected: " + r.err, r.code === 1 && r.err === "Expected stable defect");
r = forgeDefect("nc-forged-sig", sig + "999 of 0) arbitrary trailing text");
add("V2", "Malformed signature with a valid prefix and trailing text", "reject", r.code === 0 ? "accepted" : "rejected: " + r.err, r.code === 1 && r.err === "refused while building the manifest: Unstable defect or failed control");
// N3 visual: flip a measurement, regenerate summary/gallery, re-hash
(function () {
  // Use a live positive control with this browser and harness, never a historical schema.
  const id = "nc-forged-visual", d = evDir(id);
  const baseline = CLI("demo","visual",id);
  if (baseline.code !== 0) throw Error("Visual baseline failed: " + baseline.err);
  const issued = JSON.parse(baseline.out);
  const positive = CLI("check-demo","visual",id,issued.receipt);
  if (positive.code !== 0) throw Error("Visual positive failed: " + positive.err);
  const verified=JSON.parse(positive.out);
  if(verified.runner!==head||verified.verifier!==head||verified.receipt!==issued.receipt||verified.verification.mode!=="reproduced")
    throw Error("Visual provenance mismatch");
  visual={receipt:issued.receipt,...verified.verification};
  const obs = JSON.parse(fs.readFileSync(path.join(d, "observations.json"), "utf8"));
  visual.axe=obs.head[0].audit.version;
  visual.sizes=obs.head.map(r=>r.measure.viewport);
  const m0 = obs.head[0].measure, before = m0.fundBottom, delta = m0.fundBottom - (m0.fold - 5); m0.fundBottom -= delta; m0.fundY -= delta; // claim the funding action now fits above the fold, keeping its height
  if (!(before > m0.fold)) throw Error("Expected funding below fold before mutation");
  w(d, "observations.json", JSON.stringify(obs, null, 2) + "\n");
  const gal = fs.readFileSync(path.join(d, "gallery.html"), "utf8").replace("Full funding action above fold true → false", "Full funding action above fold true → true");
  w(d, "gallery.html", gal);
  const m = JSON.parse(fs.readFileSync(path.join(d, "manifest.json"), "utf8"));
  const plan = ev.planFor("visual", id, m.plan.base, m.plan.head, m.plan.variant);
  const summary = JSON.parse(JSON.stringify(m.summary)); summary.changes[0].fundingVisible = [true, true];
  const files = ev.inventory(d, "visual"), manifest = JSON.stringify({ runner: head, plan, files, summary }, null, 2) + "\n";
  w(d, "manifest.json", manifest);
  const rr = CLI("verify", "visual", id, m.plan.base, m.plan.head, m.plan.variant, sha256(manifest));
  add("V3", "Visual evidence: shift two measurements (fundY, fundBottom " + before + "→" + (m0.fold - 5) + ") so the 1280 funding action appears above the fold; screenshots untouched; regenerate summary, gallery, receipt", "reject", rr.code === 0 ? "accepted; summary now reports fundingVisible [true,true] although the screenshot shows otherwise" : "rejected: " + rr.err, rr.code === 1 && /^Reproduction differs at head 1280: .*funding above fold/.test(rr.err));
})();
// V4: tampering without refreshing the receipt
(function () {
  const d = evDir("nc-forged-defect"), m = fs.readFileSync(path.join(d, "manifest.json")); const good = sha256(m);
  const o = fs.readFileSync(path.join(d, "observations.json"), "utf8"); w(d, "observations.json", o.replace("new-game", "new-game ") );
  const rr = CLI("verify", "defect", "nc-forged-defect", parent, head, variant, good); w(d, "observations.json", o);
  add("V4", "Edit observations after the receipt was recorded", "reject", rr.code === 0 ? "accepted" : "rejected: " + rr.err, rr.code === 1 && rr.err === "Artifact mismatch");
})();
// V5 symlinks
(function () {
  const id="nc-forged-defect", d=evDir(id), plan=ev.planFor("defect",id,parent,head,variant);
  const receipt=sha256(fs.readFileSync(path.join(d,"manifest.json")));
  ev.inspect(d,plan,receipt);
  const target=path.join(core.folder("nc-link-target",true),"data.json");
  const file=path.join(d,"observations.json");
  fs.renameSync(file,target);
  const reason=fn=>{try{fn();return "accepted"}catch(e){return e.message}};
  try {
    fs.symlinkSync(target,file,"file");
    const msg=reason(()=>ev.inspect(d,plan,receipt));
    add("V5","Only the observations file becomes a symlink","linked file rejection",msg,msg==="Missing, linked or oversized evidence");
  } finally {
    if(fs.lstatSync(file,{throwIfNoEntry:false})?.isSymbolicLink())fs.unlinkSync(file);
    fs.renameSync(target,file);
  }
  ev.inspect(d,plan,receipt);
  const link=evDir("nc-link-dir");
  fs.symlinkSync(d,link,"dir");
  try {
    const msg=reason(()=>core.folder("nc-link-dir"));
    add("V6","Evidence directory is a symlink","directory rejection",msg,msg==="Unsafe evidence directory");
  } finally {fs.unlinkSync(link)}
})();
// Receipt-only tamper. No other inputs change.
{
 const id="nc-forged-defect", d=evDir(id), plan=ev.planFor("defect",id,parent,head,variant);
 const good=sha256(fs.readFileSync(path.join(d,"manifest.json")));
 ev.inspect(d,plan,good);
 let msg="accepted";
 try { ev.inspect(d,plan,(good[0]==="0"?"1":"0")+good.slice(1)) } catch(e){msg=e.message}
 add("V8","Wrong external digest","receipt rejection",msg,msg==="Untrusted receipt");
}
// V7 PNG decompression amplification: about 1 MiB of PNG data that inflates to 1 GiB. The bomb is built in a separate
// short-lived process, because a child spawned from a parent that holds 1 GiB inherits that high-water mark (ru_maxrss).
(function () {
  const f = path.join(core.folder("nc-png",true), "control.png");
  const mk = `const zlib=require("zlib"),fs=require("fs"),png=require(${JSON.stringify(path.join(wt, "tools/qa/visual/png"))});
const chunk=(t,d)=>{const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length,0);b.write(t,4,"latin1");d.copy(b,8);b.writeUInt32BE(png.crc(Buffer.concat([Buffer.from(t,"latin1"),d])),8+d.length);return b};
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(1280,0);ihdr.writeUInt32BE(720,4);ihdr[8]=8;ihdr[9]=6;
const z=zlib.createDeflate({level:9}),parts=[];z.on("data",d=>parts.push(d));z.on("end",()=>{fs.writeFileSync(${JSON.stringify(f)},Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",Buffer.concat(parts)),chunk("IEND",Buffer.alloc(0))]))});
const one=Buffer.alloc(1<<20);for(let i=0;i<1024;i++)z.write(one);z.end();`;
  cp.spawnSync(process.execPath, ["-e", mk]);
  const size = fs.statSync(f).size;
  const script = `const {pixels}=require(${JSON.stringify(path.join(wt, "tools/foundry/browser"))});const b=require("fs").readFileSync(${JSON.stringify(f)});const t=Date.now();let e0="";try{pixels(b,b,1280,720)}catch(e){e0=e.message.slice(0,70)}console.log(JSON.stringify({err:e0,ms:Date.now()-t,rssKiB:process.memoryUsage().rss/1024|0,maxRssKiB:process.resourceUsage().maxRSS}))`;
  const pr = cp.spawnSync(process.execPath, ["-e", script], { encoding: "utf8" });
  let o = {}; try { o = JSON.parse(pr.stdout) } catch (e) { o = { raw: pr.stdout.slice(0, 80), status: pr.status, signal: pr.signal } }
  rows.push({ id: "V7", attack: "PNG whose IHDR matches 1280x720 but whose IDAT inflates to 1 GiB (input " + (size / 1024).toFixed(0) + " KiB; ratio " + Math.round((1 << 30) / size) + "x; the verifier's file cap is 20 MiB)", expected: "reject before allocating", observed: JSON.stringify(o), verdict: (pr.status===0 && o.err==="PNG data length does not match its header" && o.maxRssKiB && o.maxRssKiB < 200000) ? "held" : "gap" });
  console.log(rows.at(-1).verdict + " V7 " + JSON.stringify(o)); try { fs.unlinkSync(f) } catch (e) {}
})();
// S1 scorer: accuracy ignored
(function () {
  const plan = { schema: 1, environment: sha256("e"), grader: sha256("g"), salt: sha256("s"), model: "test", reviewer: "rev", repeats: 2, seconds: 60, tokens: 500, attempts: 2,
    tasks: ["aa", "bb", "cc", "dd"].map((x, i) => ({ id: x, kind: i < 2 ? "visual" : "gameplay", base: head, prompt: sha256(x), key: sha256("k" + x), checks: 3, claims: 4, proofs: 1, regressionTests: 5 })) };
  const jobs = study.schedule(plan);
  const rec = (claims) => jobs.map(({ trial, task }) => ({ trial, receipt: sha256(trial), model: "test", environment: plan.environment, reviewer: "rev", grader: plan.grader, base: head, status: "submitted", seconds: 30, attempts: 1, tokens: 100,
    checks: 3, claims, proofs: 1, regressions: 0, regressionTests: 5, rubric: ["aa", "bb"].includes(task) ? [2, 2, 2, 2, 2] : null }));
  const run = c => { const rs = rec(c); return study.score(plan, rs, t => { const { receipt, ...g } = rs.find(x => x.trial === t); return g }); };
  const good = run(4), bad = run(0);
  const all=(s,n)=>s.paired.length===8&&s.paired.every(p=>[p.control,p.foundry].every(a=>a.completion===n&&a.accuracy===n));
  add("S1","All claims wrong with checks complete","both arms 1 to 0",JSON.stringify({correct:good.aggregate.completion,wrong:bad.aggregate.completion,example:[good.paired[0].foundry.completion,bad.paired[0].foundry.completion]}),all(good,1)&&all(bad,0));
  const a=bad.aggregate.completion;
  add("S2","Repeated tasks","8 pairs clustered into 4 tasks with finite interval",JSON.stringify(a),a.tasks===4&&a.pairs===8&&Array.isArray(a.ci95)&&a.ci95.length===2&&a.ci95.every(Number.isFinite));
})();
// S3 plan acceptance: duplicate keys, key==prompt
(function () {
  const mk = f => ({ schema: 1, environment: sha256("e"), grader: sha256("g"), salt: sha256("s"), model: "test", reviewer: "rev", repeats: 2, seconds: 60, tokens: 500, attempts: 2,
    tasks: ["aa", "bb", "cc", "dd"].map((x, i) => f({ id: x, kind: i < 2 ? "visual" : "gameplay", base: head, prompt: sha256(x), key: sha256("k" + x), checks: 3, claims: 4, proofs: 1, regressionTests: 5 }, i)) });
  study.schedule(mk(t=>t));
  let msg="accepted";
  try { study.schedule(mk(t=>({...t,key:sha256("shared")}))) } catch(e){msg=e.message}
  add("S3","Repeated evaluator key","duplicate digest",msg,msg==="Duplicate or incomplete task, or a reused prompt or key digest");
  const warn = (study.warnings ? study.warnings(mk(t => t)) : []); const flagged = warn.some(w => /one base commit/.test(w));
  add("S4", "All tasks share one base commit (no task diversity)", "warn in the scorer output", flagged ? "scorer warns: " + warn[0] : "accepted silently", flagged);
})();
// C1 identifiers: Windows reserved device names
(function () {
  const names = ["con", "nul", "aux", "prn", "com1", "lpt1"]; const accepted = names.filter(n => { try { core.id(n); return true } catch (e) { return !e.message.startsWith("Invalid run name:") } });
  const fileNames = ["NUL", "con.json", "aux.png"].filter(n => { try { core.file(n); return true } catch (e) { return !e.message.startsWith("Unsafe filename:") } });
  add("W1", "Task IDs / evidence names that are reserved device names on Windows", "reject", "id() accepts " + JSON.stringify(accepted) + "; file() accepts " + JSON.stringify(fileNames), accepted.length === 0 && fileNames.length === 0);
})();
// B1 brief hardening
(function () {
  const cases = { empty: "", one: "x", ctl: "a\nb", nul: "a\u0000b", long: "a".repeat(501), unicode: "élection 选举 ‮ fundraising", markup: "<script>alert(1)</script> fundraising" };
  const res = {}; for (const [k, v] of Object.entries(cases)) { try { const b = know.brief(v); res[k] = "ok(" + b.text.length + ")" } catch (e) { res[k] = e.message } }
  const held=["empty","one","ctl","nul","long"].every(k=>res[k]==="Use one short task description without secrets")&&["markup","unicode"].every(k=>res[k].startsWith("ok("));
  add("B1","Input validation","specific refusal and two valid queries",JSON.stringify(res),held);
  const t=know.brief("zzzz qqqq xxxx");
  const signal=t.text.split("\n").find(x=>x.startsWith("NO SOURCE MATCH:"));
  add("B2","Unknown vocabulary","no sources or skills and explicit notice",JSON.stringify({files:t.files,skills:t.skills,signal}),!t.files.length&&!t.skills.length&&!!signal);
})();
const tries=[
 [["bogus"],"Unknown command. Run node tools/foundry help"],
 [["skill","../x"],"Unknown skill. Run node tools/foundry skills"],
 [["brief",""],"Use one short task description without secrets"],
 [["run","visual"],"run needs: KIND ID BASE HEAD VARIANT"],
 [["demo","visual","x"],"Invalid run name: use 2-49 lowercase"],
 [["scope","HEAD","HEAD"],'Expected a full 40-character lowercase commit SHA, got "HEAD"'],
 [["verify","defect","x"],"verify needs: KIND ID BASE HEAD VARIANT TRUSTED_RECEIPT"],
 [["score","p.json"],"score needs: PLAN PLAN_HASH SCORES SCORES_HASH"]
];
const messages=tries.map(([args,expected])=>{
 const {code,err}=CLI(...args);
 return {args,expected,code,err,ok:code===1&&err.startsWith(expected)};
});
add("E1","CLI usage mistakes","specific diagnostics and exit 1",JSON.stringify(messages),messages.every(m=>m.ok));
if(core.clean()!==head)throw Error("Runner changed during controls");
if(rows.some(r=>r.verdict!=="held"))process.exitCode=1;
fs.writeFileSync(outFile, JSON.stringify({ revision: head, node: process.version, visual, rows }, null, 1)+"\n",{flag:"wx"});
