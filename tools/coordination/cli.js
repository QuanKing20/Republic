#!/usr/bin/env node
"use strict";
// node tools/coordination/cli.js <command> [args] [--store=git:<remote>#<branch> | --file=F] [--now=ISO] [--as=dev] [--json]
// The shared registry is a branch of the remote (--store or REPUBLIC_COORD_STORE). Without it the CLI uses a local file, which works for trying things out
// but is labelled LOCAL and can never record acceptance. Commands that call the GitHub API need --online; nothing else touches the network except the store's own git fetch/push.
// Read-only: validate status ready blocked order report notices context presence ci metrics contract
// Writes (retry on conflict): add claim renew release sweep notice takeover move block unblock revision evidence review complete consolidate touch ingest signal sync ingest-run
// Setup: store-init --confirm
// Hooks (local, never block): hook SessionStart | Stop | Notification
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { Registry, CoordError } = require("./registry"), { FileStore, GitStore, update, view, dataDir, resolveRemote } = require("./store"), { analyze } = require("./graph");
const Rep = require("./report"), H = require("./handoff"), Hk = require("./hooks"), CI = require("./ci"), Gh = require("./github"), Ing = require("./ingest"), Nt = require("./notify"), Pr = require("./presence"), Mx = require("./metrics");
const args = process.argv.slice(2), cmd = args.find(a => !a.startsWith("--")) || "status", pos = args.filter(a => !a.startsWith("--")).slice(1);
const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const SPOOL = () => path.resolve(opt.spool || process.env.REPUBLIC_COORD_SPOOL || path.join(dataDir(), "spool.jsonl"));
// `--now` exists so tests are reproducible. Without the test switch it is refused: a person must not be able to back-date or future-date a registry event.
if (opt.now && process.env.REPUBLIC_COORD_TEST_CLOCK !== "1") { console.error("--now is only for tests (set REPUBLIC_COORD_TEST_CLOCK=1); the clock is read from this computer"); process.exit(2); }
const now = () => opt.now || new Date().toISOString(), who = () => opt.as || process.env.REPUBLIC_DEV || "";
const out = x => console.log(typeof x === "string" ? x : JSON.stringify(x, null, opt.json === true || opt.compact ? 0 : 1));
const fail = e => { const c = e instanceof CoordError ? e : null; console.error(JSON.stringify({ error: c ? c.code : "ERROR", message: e.message, details: c && c.details })); process.exit(c ? 2 : 1); };
const needOnline = w => { if (!opt.online) { console.error(JSON.stringify({ error: "OFFLINE", message: `${w} calls the network; add --online to allow it` })); process.exit(2); } };
const need = (n, w) => { if (pos.length < n) { console.error(`usage: ${w}`); process.exit(2); } };

function openStore() {
  const spec = String(opt.store || process.env.REPUBLIC_COORD_STORE || "");
  if (spec.startsWith("git:")) { const [remote, branch] = spec.slice(4).split("#"); return new GitStore({ remote: resolveRemote(remote, process.cwd()), branch: branch || undefined, cacheDir: opt.cache || process.env.REPUBLIC_COORD_CACHE || undefined }); }
  return new FileStore(opt.file || process.env.REPUBLIC_COORD_FILE || path.join(__dirname, "registry.json"));
}
let store;
const mutate = fn => update(store, fn, { at: now() }).result;
const look = (o = {}) => view(store, o);
const etagFile = () => path.resolve(opt["etag-cache"] || path.join(store.cache || __dirname, "etag-cache.json"));
const loadCache = () => { try { return new Gh.Cache(JSON.parse(fs.readFileSync(etagFile(), "utf8"))); } catch (e) { return new Gh.Cache(); } };
const saveCache = c => { try { fs.mkdirSync(path.dirname(etagFile()), { recursive: true }); fs.writeFileSync(etagFile(), JSON.stringify(c.toJSON())); } catch (e) { } };
const readJson = f => JSON.parse(fs.readFileSync(path.resolve(f), "utf8"));

function hook(event) {
  // A hook must never break or slow a session: any problem prints nothing and exits 0. It uses only the LOCAL cache and a local spool file; no network.
  try {
    let input = {}; try { if (!process.stdin.isTTY) { const s = fs.readFileSync(0, "utf8"); if (s.trim()) input = JSON.parse(s); } } catch (e) { }
    const t = now(), dev = who(), spool = SPOOL();
    fs.mkdirSync(path.dirname(spool), { recursive: true }); Hk.spoolAppend(spool, Hk.spoolLine(event, input, t));
    if (event === "SessionStart") { if (!dev) return; const reg = store instanceof GitStore ? view(store, { cacheOnly: true }) : look(); out(Hk.sessionStart(reg, dev, t)); }
  } catch (e) { }
}
try {
  store = openStore();
  if (cmd === "hook") hook(pos[0]);
  else if (cmd === "validate") { const r = look(), an = analyze(r.toJSON(), now()); out({ ok: !an.cycles.length && !an.missing.length, tasks: Object.keys(r.tasks).length, rev: r.rev, authority: r.authority.kind, cycles: an.cycles, missing: an.missing }); }
  else if (cmd === "status") { const r = look(opt.offline ? { cacheOnly: true } : {}), rep = Rep.build(r, now()); if (opt.json) out(rep); else out(`rev ${rep.registryRev} [${rep.authority.kind}${rep.authority.kind !== "remote" ? " — NOT the shared registry" : ""}] ${rep.freshness}  ` + Object.entries(rep.counts).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(" · ") + `\nrelease check (advisory, does not authorize a release): ${rep.release.noRecordedBlockers ? "no recorded blockers" : rep.release.blockers.length + " recorded blocker(s)"}   integration-first: ${rep.integration.pending ? "work waiting" : "clear"}\ndevelopers: ${rep.developers.map(d => `${d.id} ${d.state}`).join(", ")}\nnext: ${rep.actions.slice(0, 5).map(a => `${a.type} ${a.task}`).join("; ") || "nothing"}`); }
  else if (cmd === "ready") out(analyze(look().toJSON(), now()).suggestions);
  else if (cmd === "blocked") out(analyze(look().toJSON(), now()).blocked);
  else if (cmd === "order") out(analyze(look().toJSON(), now()).integrationOrder);
  else if (cmd === "brief") { need(1, "brief ID"); const reg=look(), task=reg.task(pos[0]); out(H.brief(task, reg.authority)); }
  else if (cmd === "presence") { const r = look(), d = r.toJSON(); out(Object.fromEntries(Object.keys(d.developers).map(id => [id, Pr.presence(r, id, now())]))); }
  else if (cmd === "context") { const dev = who(); if (!dev) { console.error("context needs --as=<developer> or REPUBLIC_DEV"); process.exit(2); } out(Hk.sessionStart(store instanceof GitStore && opt.offline ? view(store, { cacheOnly: true }) : look(), dev, now())); }
  else if (cmd === "report") { const r = look(opt.offline ? { cacheOnly: true } : {}), rep = Rep.build(r, now(), { ci: opt.ci ? readJson(opt.ci) : undefined }), p = Rep.validate(rep); if (p.length) { console.error(JSON.stringify({ error: "INVALID_REPORT", problems: p })); process.exit(2); } if (opt.out) { fs.mkdirSync(path.dirname(path.resolve(opt.out)), { recursive: true }); const target = path.resolve(opt.out), tmp = target + "." + process.pid + ".tmp"; try { fs.writeFileSync(tmp, JSON.stringify(rep, null, 1) + "\n"); fs.renameSync(tmp, target); } finally { fs.rmSync(tmp, { force: true }); } } else out(rep); }
  else if (cmd === "notices") { const r = look(), ns = Nt.plan(r, now()); out(opt.markdown ? ns.map(H.render).join("\n\n===\n\n") : ns); }
  else if (cmd === "notify") { const r = look(); if (opt.deliver) { needOnline("notify --deliver"); if (!opt.repo || !opt.issue) { console.error("notify --deliver needs --repo=owner/name --issue=N"); process.exit(2); } if (!(store instanceof GitStore)) { console.error(JSON.stringify({ error: "NOT_SHARED", message: "delivery claims notices in the shared registry; use --store=git:<remote>#<branch>" })); process.exit(2); } const token = require("node:crypto").createHash("sha1").update([os.hostname(), process.pid, now(), Math.random()].join("|")).digest("hex").slice(0, 16), t = now();
      const ledger = { claim: keys => mutate(x => x.claimDelivery(keys, token, t)).claimed, confirm: keys => mutate(x => x.confirmDelivery(keys, token, t)), release: keys => mutate(x => x.releaseDelivery(keys, token, t)) }; out(Nt.deliver(r, t, Nt.ghPoster(opt.repo, +opt.issue), { ledger })); } else out(Nt.deliver(r, now(), { list: () => [], post() { } }, { dryRun: true })); }
  else if (cmd === "ci") { const ws = CI.workflows(), o = { workflows: ws.length, findings: CI.findings(ws), shardPrediction: CI.shardPrediction(+opt.shards || 4) };
    if (opt.runs) o.redundancy = CI.redundancy(readJson(opt.runs), { workflows: ws }); else if (opt.online) { needOnline("ci"); const f = Gh.ghFetcher(), c = new Gh.Cache(); let runs = []; for (let p = 1; p <= (+opt.pages || 3); p++) runs = runs.concat(((Gh.get(f, `repos/${opt.repo}/actions/runs?per_page=100&page=${p}`, c) || {}).workflow_runs || [])); o.redundancy = CI.redundancy(runs, { workflows: ws }); } out(o); }
  else if (cmd === "metrics") { const o = {}; if (opt.comments) o.thread = Mx.thread(readJson(opt.comments)); const r = look(); o.registry = Mx.registryLatencies(r); o.context = Mx.contextRatio(o.thread ? o.thread.chars : null, opt.as ? Buffer.byteLength(Hk.sessionStart(r, who(), now())) : null); out(o); }
  else if (cmd === "contract") out(fs.readFileSync(path.join(__dirname, "contract.json"), "utf8"));
  else if (cmd === "store-init") { if (!opt.confirm) { console.error("store-init creates the shared registry branch once; add --confirm after the owner has approved it"); process.exit(2); } if (!(store instanceof GitStore)) { console.error("store-init needs --store=git:<remote>#<branch>"); process.exit(2); } const seed = opt.seed ? fs.readFileSync(path.resolve(opt.seed), "utf8") : require("./seed").build().text(); const validated = Registry.parse(seed); const r = store.init(validated.text(), "initialise coordination registry"); out({ ok: true, branch: store.branch, version: r.version }); }
  else if (cmd === "add") { need(1, "add '<task json>' --as dev"); mutate(r => { r.addTask(JSON.parse(pos[0]), who(), now()); out({ ok: true, rev: r.rev }); }); }
  else if (cmd === "claim") { need(1, "claim ID --as dev [--ack=ID,ID]"); mutate(r => { const t = r.claim(pos[0], who(), now(), { overlapAck: opt.ack ? String(opt.ack).split(",") : [] }); out({ ok: true, id: t.id, expires: t.lease.expires }); }); }
  else if (cmd === "renew") { need(1, "renew ID --as dev"); mutate(r => out({ ok: true, expires: r.renew(pos[0], who(), now()).lease.expires })); }
  else if (cmd === "release") { need(1, "release ID --as dev"); mutate(r => { r.release(pos[0], who(), now()); out({ ok: true }); }); }
  else if (cmd === "sweep") mutate(r => out({ expired: r.sweep(now()) }));
  else if (cmd === "notice") { need(1, "notice ID --as dev [text]"); mutate(r => { r.notice(pos[0], who(), now(), pos.slice(1).join(" ")); out({ ok: true }); }); }
  else if (cmd === "takeover") { need(1, "takeover ID --as dev [reason]"); mutate(r => out({ ok: true, owner: r.takeover(pos[0], who(), now(), pos.slice(1).join(" ")).owner })); }
  else if (cmd === "move") { need(2, "move ID STATE --as dev"); mutate(r => out({ ok: true, duplicate: r.transition(pos[0], pos[1], who(), now()).duplicate })); }
  else if (cmd === "block") { need(2, "block ID 'reason' --as dev"); mutate(r => { r.block(pos[0], pos.slice(1).join(" "), who(), now()); out({ ok: true }); }); }
  else if (cmd === "unblock") { need(2, "unblock ID BLOCKER --as dev"); mutate(r => { r.unblock(pos[0], pos[1], who(), now()); out({ ok: true }); }); }
  else if (cmd === "revision") { need(2, "revision ID SHA --as dev [--branch=b]"); mutate(r => { const x = r.setRevision(pos[0], pos[1], who(), now(), opt.branch || null); out({ ok: true, duplicate: x.duplicate, movedBackFrom: x.movedBackFrom || null }); }); }
  else if (cmd === "evidence") { need(4, "evidence ID KIND RESULT SHA --as dev [--run=ID] [--url=U] [--check=NAME]"); mutate(r => out({ ok: true, ...r.addEvidence(pos[0], { kind: pos[1], result: pos[2], revision: pos[3], runId: opt.run, url: opt.url, check: opt.check }, who(), now()) })); }
  else if (cmd === "review") { need(3, "review ID VERDICT SHA --as reviewer"); mutate(r => out({ ok: true, ...r.addReview(pos[0], { reviewer: who(), verdict: pos[1], revision: pos[2] }, now()) })); }
  else if (cmd === "complete") { need(1, "complete ID --as dev"); mutate(r => out({ ok: true, duplicate: r.complete(pos[0], who(), now(), opt.event).duplicate })); }
  else if (cmd === "consolidate") { need(2, "consolidate ID SHA --as dev"); mutate(r => out({ ok: true, ...r.consolidate(pos[0], pos[1], who(), now()) })); }
  else if (cmd === "touch") { need(1, "touch ID --as dev"); mutate(r => out({ ok: true, ...r.touch(pos[0], who(), now(), "cli") })); }
  else if (cmd === "signal") { need(1, "signal working|stopped|waiting --as dev"); mutate(r => out({ ok: true, ...r.signal(who(), pos[0], now(), "cli") })); }
  else if (cmd === "ingest") { mutate(r => out(Hk.ingest(r, SPOOL(), who(), now()))); }
  else if (cmd === "reconcile") { needOnline("reconcile"); if (!opt.repo) { console.error("reconcile needs --repo=owner/name"); process.exit(2); } const cache = loadCache(), f = Gh.ghFetcher(); const res = mutate(r => Ing.reconcile(r, { repo: opt.repo, fetcher: f, cache, now: now(), maxCalls: +opt["max-calls"] || 60, logins: opt.logins ? readJson(opt.logins) : {} })); saveCache(cache); out(res); }
  else if (cmd === "gaps") { out(Ing.gaps(look(opt.offline ? { cacheOnly: true } : {}))); }
  else if (cmd === "sync") { needOnline("sync"); if (!opt.repo) { console.error("sync needs --repo=owner/name"); process.exit(2); } const cache = loadCache(), f = Gh.ghFetcher(); const res = mutate(r => Ing.syncAll(r, { repo: opt.repo, fetcher: f, cache, now: now(), maxCalls: +opt["max-calls"] || 40, logins: opt.logins ? readJson(opt.logins) : {} })); saveCache(cache); out(res); }
  else if (cmd === "ingest-run") { if (!opt.event) { console.error("ingest-run needs --event=<workflow_run payload file>"); process.exit(2); } const ev = Gh.fromWorkflowRun(readJson(opt.event)); out(mutate(r => Ing.ingestRun(r, ev, now()))); }
  else { console.error("commands: validate status ready blocked order report notices notify context presence ci metrics contract | add claim renew release sweep notice takeover move block unblock revision evidence review complete consolidate touch signal ingest sync reconcile gaps ingest-run | store-init | hook <Event>"); process.exit(2); }
} catch (e) { if (cmd === "hook") process.exit(0); fail(e); }
