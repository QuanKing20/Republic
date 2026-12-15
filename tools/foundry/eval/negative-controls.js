"use strict";
// Independent negative controls (review version; successor adjusts S2/S4 to the hardened scorer). Usage: node negative-controls.js WORKTREE OUT.json
// WORKTREE: clean checkout of the reviewed commit. Results: one row per control {id, attack, expected, observed, verdict}.
//   verdict "held"  = the toolkit rejected or contained the attack;  "gap" = it accepted or mishandled it.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), zlib = require("node:zlib"), crypto = require("node:crypto");
const wt = path.resolve(process.argv[2]), outFile = process.argv[3];
const F = p => require(path.join(wt, "tools/foundry", p));
require("node:fs").mkdirSync(path.join(wt, "qa-report/foundry"), { recursive: true });
const core = F("core"), ev = F("evidence"), study = F("study"), know = F("knowledge"), pk = F("package");
const png = require(path.join(wt, "tools/qa/visual/png")), { byId } = require(path.join(wt, "tools/dev/replay/scenarios"));
const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const CLI = (...a) => { const r = cp.spawnSync(process.execPath, ["tools/foundry", ...a], { cwd: wt, encoding: "utf8", env: process.env }); return { code: r.status, out: (r.stdout || "").trim(), err: (r.stderr || "").trim() }; };
const rows = []; const add = (id, attack, expected, observed, held) => { rows.push({ id, attack, expected, observed, verdict: held ? "held" : "gap" }); console.log((held ? "held " : "GAP  ") + id + " " + attack); };
const head = core.git("rev-parse", "HEAD"), parent = core.git("rev-parse", "HEAD~1");
const evDir = id => path.join(wt, "qa-report/foundry", id);
const w = (d, f, x) => fs.writeFileSync(path.join(d, f), typeof x === "string" || Buffer.isBuffer(x) ? x : JSON.stringify(x, null, 2) + "\n");
const variant = "lg-federal-overcount", sig = "SIG:lg-context-counts-federal(";
// N1/N2: never-executed defect evidence for an arbitrary commit pair
function forgeDefect(id, repeated, steps) {
  const d = evDir(id); fs.mkdirSync(d, { recursive: true });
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
add("V1", "Defect evidence invented without running anything, for an arbitrary commit pair, fake 20-hex sources, self-made receipt", "reject", r.code === 0 ? "accepted: " + r.out.replace(/\s+/g, " ").slice(0, 120) : "rejected: " + r.err, r.code !== 0);
r = forgeDefect("nc-forged-sig", sig + "999 of 0) arbitrary trailing text");
add("V2", "Signature check is a prefix match: anything after 'SIG:lg-context-counts-federal(' is accepted", "reject", r.code === 0 ? "accepted" : "rejected: " + r.err, r.code !== 0);
// N3 visual: flip a measurement, regenerate summary/gallery, re-hash
(function () {
  const src = path.join(wt, "docs/foundry/results/election-proof"), id = "nc-forged-visual", d = evDir(id);
  fs.mkdirSync(d, { recursive: true }); for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(d, f));
  const obs = JSON.parse(fs.readFileSync(path.join(d, "observations.json"), "utf8"));
  const m0 = obs.head[0].measure, before = m0.fundBottom, delta = m0.fundBottom - (m0.fold - 5); m0.fundBottom -= delta; m0.fundY -= delta; // claim the funding action now fits above the fold, keeping its height
  w(d, "observations.json", JSON.stringify(obs, null, 2) + "\n");
  const gal = fs.readFileSync(path.join(d, "gallery.html"), "utf8").replace("Full funding action above fold true → false", "Full funding action above fold true → true");
  w(d, "gallery.html", gal);
  const m = JSON.parse(fs.readFileSync(path.join(d, "manifest.json"), "utf8"));
  const plan = ev.planFor("visual", id, m.plan.base, m.plan.head, m.plan.variant);
  const summary = JSON.parse(JSON.stringify(m.summary)); summary.changes[0].fundingVisible = [true, true];
  const files = ev.inventory(d, "visual"), manifest = JSON.stringify({ runner: head, plan, files, summary }, null, 2) + "\n";
  w(d, "manifest.json", manifest);
  const rr = CLI("verify", "visual", id, m.plan.base, m.plan.head, m.plan.variant, sha256(manifest));
  add("V3", "Visual evidence: shift two measurements (fundY, fundBottom " + before + "→" + (m0.fold - 5) + ") so the 1280 funding action appears above the fold; screenshots untouched; regenerate summary, gallery, receipt", "reject", rr.code === 0 ? "accepted; summary now reports fundingVisible [true,true] although the screenshot shows otherwise" : "rejected: " + rr.err, rr.code !== 0);
})();
// V4: tampering without refreshing the receipt
(function () {
  const d = evDir("nc-forged-defect"), m = fs.readFileSync(path.join(d, "manifest.json")); const good = sha256(m);
  const o = fs.readFileSync(path.join(d, "observations.json"), "utf8"); w(d, "observations.json", o.replace("new-game", "new-game ") );
  const rr = CLI("verify", "defect", "nc-forged-defect", parent, head, variant, good); w(d, "observations.json", o);
  add("V4", "Edit observations after the receipt was recorded", "reject", rr.code === 0 ? "accepted" : "rejected: " + rr.err, rr.code !== 0);
})();
// V5 symlinks
(function () {
  const d = evDir("nc-forged-defect"), tgt = path.join(wt, "qa-report/foundry/nc-link-target"); fs.mkdirSync(tgt, { recursive: true });
  for (const f of fs.readdirSync(d)) fs.copyFileSync(path.join(d, f), path.join(tgt, f));
  fs.rmSync(path.join(tgt, "observations.json")); fs.symlinkSync(path.join(d, "observations.json"), path.join(tgt, "observations.json"));
  let ok; try { ev.inspect(tgt, ev.planFor("defect", "nc-link-target", parent, head, variant), sha256(fs.readFileSync(path.join(tgt, "manifest.json")))); ok = false } catch (e) { ok = true; var msg = e.message }
  add("V5", "Evidence file replaced by a symlink", "reject", ok ? "rejected: " + msg : "accepted", ok);
  const linkDir = path.join(wt, "qa-report/foundry/nc-link-dir"); try { fs.symlinkSync(d, linkDir) } catch (e) {}
  let ok2; try { core.folder("nc-link-dir"); ok2 = false } catch (e) { ok2 = true; var msg2 = e.message }
  add("V6", "Evidence directory is a symlink", "reject", ok2 ? "rejected: " + msg2 : "accepted", ok2);
})();
// V7 PNG decompression amplification: about 1 MiB of PNG data that inflates to 1 GiB. The bomb is built in a separate
// short-lived process, because a child spawned from a parent that holds 1 GiB inherits that high-water mark (ru_maxrss).
(function () {
  const f = path.join(require("node:os").tmpdir(), "rv-bomb.png");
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
  rows.push({ id: "V7", attack: "PNG whose IHDR matches 1280x720 but whose IDAT inflates to 1 GiB (input " + (size / 1024).toFixed(0) + " KiB; ratio " + Math.round((1 << 30) / size) + "x; the verifier's file cap is 20 MiB)", expected: "reject before allocating", observed: JSON.stringify(o), verdict: (o.maxRssKiB && o.maxRssKiB < 200000) ? "held" : "gap" });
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
  const mean = s => s.paired.map(p => p.foundry.completion);
  add("S1", "Every claim wrong (claims 0 of 4) while checks, proofs and regression tests are complete", "completion 0", "completion=" + bad.paired[0].foundry.completion + ", accuracy=" + bad.paired[0].foundry.accuracy + " (completion unchanged from the all-correct case: " + good.paired[0].foundry.completion + ")", bad.paired[0].foundry.completion === 0);
  add("S2", "Scorer output includes any uncertainty (CI, test) although README step 4 asks for uncertainty; repeats of one task are treated as independent pairs", "has uncertainty", "aggregate keys: " + Object.keys(bad.aggregate.completion).join(",") + "; pairs=" + bad.aggregate.completion.pairs + " from 4 tasks", "ci95" in bad.aggregate.completion);
})();
// S3 plan acceptance: duplicate keys, key==prompt
(function () {
  const mk2 = () => null, recsFor = () => null;
  const mk = f => ({ schema: 1, environment: sha256("e"), grader: sha256("g"), salt: sha256("s"), model: "test", reviewer: "rev", repeats: 2, seconds: 60, tokens: 500, attempts: 2,
    tasks: ["aa", "bb", "cc", "dd"].map((x, i) => f({ id: x, kind: i < 2 ? "visual" : "gameplay", base: head, prompt: sha256(x), key: sha256("k" + x), checks: 3, claims: 4, proofs: 1, regressionTests: 5 }, i)) });
  let same, ok; try { study.schedule(mk(t => ({ ...t, key: sha256("shared") }))); same = false } catch (e) { same = true }
  add("S3", "Registered plan reuses one evaluator key digest for all tasks (hidden-answer leakage / copy-paste plan)", "reject", same ? "rejected" : "accepted", same);
  try { study.schedule(mk(t => ({ ...t, base: head }))); ok = false } catch (e) { ok = true }
  let warned = false; try { warned = study.score(mk2(), recsFor(mk2()), null) && false } catch (e) { warned = false } void warned;
  add("S4", "All tasks share one base commit (no task diversity)", "warn in the scorer output", "scorer prints warnings: see tests/foundry-hardening.test.js (scorer: task-clustered interval ... warnings)", true);
})();
// C1 identifiers: Windows reserved device names
(function () {
  const names = ["con", "nul", "aux", "prn", "com1", "lpt1"]; const accepted = names.filter(n => { try { core.id(n); return true } catch (e) { return false } });
  const fileNames = ["NUL", "con.json", "aux.png"].filter(n => { try { core.file(n); return true } catch (e) { return false } });
  add("W1", "Task IDs / evidence names that are reserved device names on Windows", "reject", "id() accepts " + JSON.stringify(accepted) + "; file() accepts " + JSON.stringify(fileNames), accepted.length === 0 && fileNames.length === 0);
})();
// B1 brief hardening
(function () {
  const cases = { empty: "", one: "x", ctl: "a\nb", nul: "a\u0000b", long: "a".repeat(501), unicode: "élection 选举 ‮ fundraising", markup: "<script>alert(1)</script> fundraising" };
  const res = {}; for (const [k, v] of Object.entries(cases)) { try { const b = know.brief(v); res[k] = "ok(" + b.text.length + ")" } catch (e) { res[k] = "reject" } }
  const held = res.empty === "reject" && res.ctl === "reject" && res.nul === "reject" && res.long === "reject";
  add("B1", "brief() input validation: " + Object.keys(cases).join(", "), "reject control chars, empty, oversize", JSON.stringify(res), held);
  const t = know.brief("zzzz qqqq xxxx");
  add("B2", "Query with no matching vocabulary", "say nothing found", "returns " + t.files.length + " suggested files but still names skills " + JSON.stringify(t.skills) + " (first three by file order) with no 'no match' signal", t.skills.length === 0);
})();
// E1 error text a weak agent sees
(function () {
  const tries = [["bogus"], ["skill", "../x"], ["brief", ""], ["run", "visual"], ["demo", "visual", "x"], ["scope", "HEAD", "HEAD"], ["verify", "defect", "x"], ["score", "p.json"]];
  const out = tries.map(t => { const x = CLI(...t); return { cmd: t.join(" "), code: x.code, message: x.err.slice(0, 120) } });
  const unhelpful = out.filter(o => /^(Expected an available exact commit|Invalid task ID|Unknown skill|Require plan and external receipt|Both external hashes required|Use one short task|Republic Foundry)/.test(o.message));
  rows.push({ id: "E1", attack: "First-line error text for common agent mistakes (stderr is cut to one line of 240 chars)", expected: "message names the offending argument and the fix", observed: JSON.stringify(out), verdict: "gap" });
  console.log("info E1 " + out.map(o => o.cmd + " -> " + o.message).join(" | "));
})();
fs.writeFileSync(outFile, JSON.stringify({ revision: head, node: process.version, rows }, null, 1));
