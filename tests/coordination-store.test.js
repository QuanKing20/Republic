"use strict";
process.env.REPUBLIC_COORD_TEST_CLOCK = "1"; // lets spawned CLI processes take --now, which is refused otherwise
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const { Registry, rec, DEVS, throwsCode, at, H, A, B, SHA } = require("./coordination-helpers"), { GitStore, FileStore, update, view } = require("../tools/coordination/store"), Rep = require("../tools/coordination/report");
const ROOT = path.join(__dirname, ".."), CLI = path.join(ROOT, "tools/coordination/cli.js"), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "coord-st-"));
const devs = () => JSON.parse(JSON.stringify(DEVS));
function remote(tasks = []) {
  const dir = tmp(), bare = path.join(dir, "remote.git"); cp.execFileSync("git", ["init", "--bare", "-q", bare]);
  const mk = n => new GitStore({ remote: bare, cacheDir: path.join(dir, "cache-" + n) }), s = mk("a"), r = Registry.empty(devs()); for (const t of tasks) { r.addTask(t, "dev-a", at(0)); r.transition(t.id, "ready", "dev-a", at(0)); } s.init(r.text());
  return { dir, bare, mk, store: s, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}
const spawn = (args, env = {}) => new Promise(res => { const c = cp.spawn(process.execPath, [CLI, ...args], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] }); let o = "", e = ""; c.stdout.on("data", d => o += d); c.stderr.on("data", d => e += d); c.on("close", code => res({ code, out: o, err: e })); });

test("five real processes race for one task: exactly one wins, the others are refused with the winner's name, and nothing is lost", async () => {
  const R = remote([rec("AA-001")]), base = [`--store=git:${R.bare}#coordination/registry`];
  const who = ["dev-a", "dev-b", "dev-c", "dev-d", "boss"], res = await Promise.all(who.map((d, i) => spawn(["claim", "AA-001", ...base, `--cache=${path.join(R.dir, "c" + i)}`, `--as=${d}`, `--now=${at(1)}`])));
  const won = res.filter(r => r.code === 0), lost = res.filter(r => r.code !== 0); assert.equal(won.length, 1, JSON.stringify(res.map(r => [r.code, r.err.slice(0, 80)])));
  for (const l of lost) assert.match(l.err, /LEASE_HELD/, "the losers are told the task is held, not that something crashed");
  const fin = view(R.mk("v")), claims = fin.toJSON().events.filter(e => e.type === "claimed"); assert.equal(claims.length, 1); assert.equal(fin.task("AA-001").owner, claims[0].actor); R.done();
});

test("five real processes update different tasks at once: every update survives (no lost writes)", async () => {
  const ids = ["AA-001", "AA-002", "AA-003", "AA-004", "AA-005"], R = remote(ids.map(i => rec(i, { files: [`src/${i}.js`] }))), base = [`--store=git:${R.bare}#coordination/registry`], who = ["dev-a", "dev-b", "dev-c", "dev-d", "boss"];
  const res = await Promise.all(ids.map((id, i) => spawn(["claim", id, ...base, `--cache=${path.join(R.dir, "c" + i)}`, `--as=${who[i]}`, `--now=${at(1)}`])));
  assert.deepEqual(res.map(r => r.code), [0, 0, 0, 0, 0], res.map(r => r.err).join("|")); const fin = view(R.mk("v"));
  assert.deepEqual(ids.map(i => fin.task(i).owner), who, "all five claims are in the shared registry"); assert.equal(fin.toJSON().events.filter(e => e.type === "claimed").length, 5);
  const log = cp.execFileSync("git", ["--git-dir=" + R.bare, "log", "--format=%s", "coordination/registry"], { encoding: "utf8" }).trim().split("\n"); assert.equal(log.length, 6, "one commit for the init and one per update: " + log.join(" / ")); R.done();
});

test("a writer holding an old read is rejected by the remote; update() re-applies the change to the new state", () => {
  const R = remote([rec("AA-001"), rec("AA-002")]), s1 = R.mk("1"), s2 = R.mk("2"), r1 = s1.read(), r2 = s2.read();
  const a = Registry.parse(r1.text, { authority: s1.authority(r1) }); a.claim("AA-001", "dev-a", at(1)); s1.write(a.text(), r1.version, "first");
  const b = Registry.parse(r2.text, { authority: s2.authority(r2) }); b.claim("AA-001", "dev-b", at(1)); throwsCode(() => s2.write(b.text(), r2.version, "second"), "REV_CONFLICT");
  assert.equal(view(R.mk("v")).task("AA-001").owner, "dev-a", "the loser's write never landed");
  throwsCode(() => update(s2, r => r.claim("AA-001", "dev-b", at(2))), "LEASE_HELD");                                  // re-applied to the new state: a normal refusal
  const ok = update(s2, r => r.claim("AA-002", "dev-b", at(2))); assert.equal(ok.written, true); assert.equal(view(R.mk("w")).task("AA-002").owner, "dev-b"); R.done();
});

test("only the shared registry can record acceptance: a local seed or a cached copy refuses with NOT_AUTHORITATIVE", () => {
  const prep = reg => { reg.addTask(rec("AA-001"), "dev-a", at(0)); reg.transition("AA-001", "ready", "dev-a", at(0)); reg.claim("AA-001", "dev-a", at(1)); reg.transition("AA-001", "active", "dev-a", at(1)); reg.setRevision("AA-001", A, "dev-a", at(1)); reg.addEvidence("AA-001", { kind: "tests", result: "pass", revision: A, runId: "1" }, "github", at(1)); reg.complete("AA-001", "dev-a", at(1)); reg.transition("AA-001", "review-ready", "dev-a", at(2)); reg.addReview("AA-001", { reviewer: "dev-c", verdict: "approve", revision: A }, at(3)); reg.transition("AA-001", "integration-ready", "boss", at(4)); };
  const local = Registry.empty(devs()); prep(local); throwsCode(() => local.transition("AA-001", "accepted", "boss", at(5)), "NOT_AUTHORITATIVE");
  const dir = tmp(), f = path.join(dir, "r.json"), loc = Registry.empty(devs()); prep(loc); fs.writeFileSync(f, loc.text()); throwsCode(() => update(new FileStore(f), r => r.transition("AA-001", "accepted", "boss", at(5))), "NOT_AUTHORITATIVE");
  const R = remote(); update(R.store, r => prep(r)); const cached = view(R.mk("a"), { cacheOnly: true }); assert.equal(cached.authority.kind, "cache"); throwsCode(() => cached.transition("AA-001", "accepted", "boss", at(5)), "NOT_AUTHORITATIVE");
  update(R.store, r => r.transition("AA-001", "accepted", "boss", at(5))); assert.equal(view(R.mk("v")).task("AA-001").status, "accepted"); R.done(); fs.rmSync(dir, { recursive: true, force: true });
});

test("a stale seed cannot open the gate: reports from local or cached copies show a closed release gate and say why", () => {
  const R = remote(); const cur = view(R.store), rep = Rep.build(cur, at(1)); assert.equal(rep.authority.kind, "remote"); assert.equal(rep.release.noRecordedBlockers, true, "an empty shared registry has nothing blocking");
  const loc = Registry.parse(cur.text()), lrep = Rep.build(loc, at(1)); assert.equal(lrep.release.noRecordedBlockers, false); assert.match(lrep.release.blockers[0].why, /local copy/);
  const cache = view(R.mk("a"), { cacheOnly: true }), crep = Rep.build(cache, at(1)); assert.equal(crep.release.noRecordedBlockers, false); assert.equal(crep.freshness, "stale"); assert.match(crep.release.blockers[0].why, /cache copy/);
  const old = Rep.build(Registry.parse(cur.text(), { authority: { kind: "remote", store: "x", fetchedAt: at(0) } }), at(2)); assert.equal(old.freshness, "stale", "a shared copy older than the report window is stale");
  R.done();
});

test("offline: reads fall back to the last copy and say so; writes fail without changing anything", () => {
  const R = remote([rec("AA-001")]); view(R.store); const dead = new GitStore({ remote: path.join(R.dir, "gone.git"), cacheDir: path.join(R.dir, "cache-a") });
  const v = view(dead); assert.equal(v.authority.kind, "cache"); assert.ok(v.authority.fetchedAt); assert.equal(v.task("AA-001").status, "ready");
  throwsCode(() => update(dead, r => r.claim("AA-001", "dev-a", at(1))), "UNREACHABLE"); assert.equal(view(R.mk("v")).task("AA-001").owner, null);
  throwsCode(() => view(new GitStore({ remote: path.join(R.dir, "gone.git"), cacheDir: path.join(R.dir, "never") })), "UNREACHABLE");  // nothing cached yet: an error, not an empty success
  R.done();
});

test("a denied push is reported as such and is not retried", () => {
  const R = remote([rec("AA-001")]), hook = path.join(R.bare, "hooks", "pre-receive"); fs.mkdirSync(path.dirname(hook), { recursive: true }); fs.writeFileSync(hook, "#!/bin/sh\necho 'remote: error: denied by protected branch rule' >&2\nexit 1\n", { mode: 0o755 });
  if (process.platform === "win32") { R.done(); return; } const t0 = Date.now();
  throwsCode(() => update(R.mk("w"), r => r.claim("AA-001", "dev-a", at(1))), "PUSH_DENIED"); assert.ok(Date.now() - t0 < 5000, "no backoff loop for a refusal that will never succeed"); R.done();
});

test("a missing branch is a clear error, init never overwrites, and URL credentials never reach messages", () => {
  const dir = tmp(), bare = path.join(dir, "r.git"); cp.execFileSync("git", ["init", "--bare", "-q", bare]); const s = new GitStore({ remote: bare, cacheDir: path.join(dir, "c") });
  assert.throws(() => s.read(), e => e.code === "NO_STORE" && /store-init/.test(e.message)); s.init(Registry.empty(devs()).text()); throwsCode(() => s.init(Registry.empty(devs()).text()), "STORE_EXISTS");
  const tok = ["gh", "s_", "abcdefghijklmnopqrstuvwxyz0123"].join(""), withCred = ["https://x-access-token:", tok, "@example.invalid/x.git"].join("");
  try { new GitStore({ remote: withCred, cacheDir: path.join(dir, "c2") }); assert.fail("a credential in the URL must be refused"); } catch (e) { assert.equal(e.code, "CREDENTIAL_IN_URL"); assert.doesNotMatch(JSON.stringify([e.message, e.details]), /abcdefghijklmnopqrstuvwxyz0123|x-access-token/, "the refusal does not repeat the secret"); }
  assert.throws(() => new GitStore({ remote: "https://user@example.invalid/x.git", cacheDir: path.join(dir, "c3") }), e => e.code === "CREDENTIAL_IN_URL"); assert.doesNotThrow(() => new GitStore({ remote: "https://example.invalid/x.git", cacheDir: path.join(dir, "c4") }));
  assert.doesNotThrow(() => new GitStore({ remote: "git@github.com:o/r.git", cacheDir: path.join(dir, "c5") }), "scp-style ssh remotes carry no secret"); assert.doesNotThrow(() => new GitStore({ remote: "C:\\repos\\r.git", cacheDir: path.join(dir, "c6") }));
  const { authEnv } = require("../tools/coordination/store"), env = authEnv("https://github.com/o/r.git", tok);
  assert.deepEqual([env.GIT_CONFIG_COUNT, env.GIT_CONFIG_KEY_0], ["1", "http.https://github.com/.extraheader"]); assert.equal(Buffer.from(env.GIT_CONFIG_VALUE_0.replace("AUTHORIZATION: basic ", ""), "base64").toString(), "x-access-token:" + tok);
  assert.deepEqual(authEnv("https://github.com/o/r.git", ""), {}, "no token, no header"); assert.deepEqual(authEnv("/some/path.git", tok), {}, "a token is never sent to a local path"); assert.deepEqual(authEnv("http://example.invalid/r.git", tok), {}, "a token is never sent over plain http");
  const eff = (url) => { try { return cp.execFileSync("git", ["config", "--get-urlmatch", "http.extraheader", url], { encoding: "utf8", env: { ...process.env, ...env } }).trim(); } catch (e) { return ""; } };
  assert.match(eff("https://github.com/o/r.git"), /^AUTHORIZATION: basic /, "git itself applies the header to the named host"); assert.equal(eff("https://evil.example/o/r.git"), "", "and to no other host");
  const seen = []; const spy = new GitStore({ remote: "https://example.invalid/o/r.git", token: tok, cacheDir: path.join(dir, "c7") }); spy._run = (args, o) => { seen.push(JSON.stringify(args)); throw Object.assign(new Error("stop"), { code: "UNREACHABLE" }); }; try { spy.read(); } catch (e) { }
  assert.ok(seen.length && seen.every(a => !a.includes(tok) && !/x-access-token/.test(a)), "the token is never on a command line");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("Windows-style files: CRLF registry text parses and is rewritten with LF; the store never depends on the path separator", () => {
  const dir = tmp(), f = path.join(dir, "r.json"), r = Registry.empty(devs()); r.addTask(rec("AA-001"), "dev-a", at(0)); fs.writeFileSync(f, r.text().replace(/\n/g, "\r\n"));
  const s = new FileStore(f); update(s, x => x.transition("AA-001", "ready", "dev-a", at(1))); assert.doesNotMatch(fs.readFileSync(f, "utf8"), /\r/); assert.equal(Registry.load(f).task("AA-001").status, "ready"); fs.rmSync(dir, { recursive: true, force: true });
});

test("a 1000-task shared registry round-trips through git and stays small enough to read quickly", () => {
  const big = Registry.empty(devs()); for (let i = 0; i < 1000; i++) big.addTask(rec("TS-" + i.toString(36).padStart(4, "0").toUpperCase(), { files: ["src/f" + i + ".js"] }), "dev-a", at(0));
  const dir = tmp(), bare = path.join(dir, "r.git"); cp.execFileSync("git", ["init", "--bare", "-q", bare]); const s = new GitStore({ remote: bare, cacheDir: path.join(dir, "c") }); s.init(big.text());
  const t0 = Date.now(), v = view(new GitStore({ remote: bare, cacheDir: path.join(dir, "c2") })); const ms = Date.now() - t0; assert.equal(Object.keys(v.tasks).length, 1000); assert.ok(ms < 5000, `clone-free read took ${ms} ms`); fs.rmSync(dir, { recursive: true, force: true });
});

test("git failures are classified by phrase: a lost race is a conflict even when a commit id contains 403; a refusal is denied", () => {
  const { classify } = require("../tools/coordination/store");
  assert.equal(classify("remote: error: cannot lock ref 'refs/heads/x': is at 6906db4c4040c9 but expected f4ce0c79\n ! [remote rejected] 7d5be4d37724f04202dd6463554037f76 -> x (failed to update ref)"), "REV_CONFLICT");
  assert.equal(classify(" ! [rejected] a -> b (fetch first)"), "REV_CONFLICT"); assert.equal(classify(" ! [rejected] a -> b (non-fast-forward)"), "REV_CONFLICT");
  assert.equal(classify("remote: error: denied by protected branch rule"), "PUSH_DENIED"); assert.equal(classify("fatal: Authentication failed for 'https://x'"), "PUSH_DENIED"); assert.equal(classify("remote: Permission denied"), "PUSH_DENIED"); assert.equal(classify("error: The requested URL returned error: 403"), "PUSH_DENIED");
  assert.equal(classify("fatal: couldn't find remote ref refs/heads/nope"), "NO_STORE"); assert.equal(classify("fatal: unable to access 'x': Could not resolve host"), "UNREACHABLE");
});

test("processes on ONE computer share one private cache: five claimants and three readers at once all finish, one claim wins, and the cache lock never leaks", async () => {
  const R = remote([rec("AA-001")]), base = [`--store=git:${R.bare}#coordination/registry`, `--cache=${path.join(R.dir, "shared")}`];
  const who = ["dev-a", "dev-b", "dev-c", "dev-d", "boss"], all = await Promise.all([...who.map(d => spawn(["claim", "AA-001", ...base, `--as=${d}`, `--now=${at(1)}`])), ...[0, 1, 2].map(() => spawn(["status", ...base, "--json"]))]), res = all.slice(0, 5);
  assert.ok(all.slice(5).every(r => r.code === 0), "readers running alongside the writers all succeed: " + all.slice(5).map(r => r.err.slice(0, 80)).join("|"));
  assert.equal(res.filter(r => r.code === 0).length, 1, JSON.stringify(res.map(r => [r.code, r.err.slice(0, 90)])));
  assert.ok(res.filter(r => r.code !== 0).every(r => /LEASE_HELD/.test(r.err)), "every loser is refused for the real reason, never UNREACHABLE: " + res.map(r => r.err.slice(0, 80)).join(" | "));
  assert.equal(fs.existsSync(path.join(R.dir, "shared", "coord.lock")), false, "the lock file is released");
  const readers = await Promise.all(Array.from({ length: 6 }, () => spawn(["status", ...base, "--json"]))); assert.ok(readers.every(r => r.code === 0), "concurrent readers all succeed: " + readers.map(r => r.err.slice(0, 80)).join("|"));
  R.done();
});

test("the cache lock: a crashed holder's old lock is cleared, a live one is waited for and then refused with a clear code, and git's own lock errors are retryable", () => {
  const R = remote(), store = R.mk("lk"); store.read(); const lock = path.join(store.cache, "coord.lock");
  fs.writeFileSync(lock, "999999 0"); const old = new Date(Date.now() - 120e3); fs.utimesSync(lock, old, old); assert.doesNotThrow(() => store.read(), "a lock older than a minute is a crashed process"); assert.equal(fs.existsSync(lock), false);
  const { classify } = require("../tools/coordination/store"); for (const m of ["fatal: Unable to create '/x/shallow.lock': File exists.", "fatal: shallow file has changed since we read it", "Another git process seems to be running in this repository"]) assert.equal(classify(m), "LOCKED", m);
  fs.writeFileSync(lock, `${process.pid} ${Date.now()}`); const t0 = Date.now(), impatient = new GitStore({ remote: R.bare, cacheDir: store.cache, lockWaitMs: 300 });
  throwsCode(() => impatient.read(), "LOCKED"); assert.ok(Date.now() - t0 >= 250, "it waited before giving up"); assert.equal(fs.existsSync(lock), true, "and did not steal a live lock"); fs.unlinkSync(lock);
  R.done();
});

const Nt = require("../tools/coordination/notify");
function sharedLedger(store, token, t) { return { claim: k => update(store, r => r.claimDelivery(k, token, at(t))).result.claimed, confirm: k => update(store, r => r.confirmDelivery(k, token, at(t + 0.01))), release: k => update(store, r => r.releaseDelivery(k, token, at(t + 0.02))) }; }
test("two environments deliver at the same moment: both read the empty thread, only one claim lands, the notice is posted exactly once", () => {
  const R = remote([rec("AA-001")]); const a = R.mk("a"), b = R.mk("b"); update(a, r => r.block("AA-001", "waiting on a decision", "dev-a", at(1)));
  const thread = [], poster = (extra) => ({ list: () => { const seen = thread.slice(); if (extra) extra(); return seen; }, post: body => thread.push(body) });
  // environment A reads the (empty) thread; before it can post, environment B runs its whole delivery. A then goes on with the stale view it already has.
  const viewA = view(a), listedA = [];
  const outB = () => Nt.deliver(view(b), at(10), poster(), { ledger: sharedLedger(b, "env-b", 10) });
  const pa = { list: () => { listedA.push(thread.length); outB(); return []; }, post: body => thread.push(body) };
  const resA = Nt.deliver(viewA, at(10), pa, { ledger: sharedLedger(a, "env-a", 10) });
  assert.deepEqual(listedA, [0], "A listed an empty thread, as in the real race"); assert.equal(thread.length, 1, "exactly one digest was posted: " + JSON.stringify(resA)); assert.equal(resA.posted, false); assert.equal(resA.raced, true);
  const final = view(a).toJSON(); assert.ok(Object.values(final.deliveries).every(v => v.state === "posted"), "every claimed key ended confirmed"); assert.equal(Nt.deliver(view(b), at(11), poster(), { dryRun: true }).notices, 0);
  R.done();
});

test("four real processes run `notify --deliver` at once with a fake gh: exactly one digest is posted", { skip: process.platform === "win32" && "the fake gh is a POSIX script" }, async () => {
  const R = remote([rec("AA-001"), rec("AA-002")]); update(R.store, r => { r.block("AA-001", "waiting on a decision", "dev-a", at(1)); r.block("AA-002", "needs a design call", "dev-b", at(1)); });
  const bin = path.join(R.dir, "bin"), log = path.join(R.dir, "gh.log"); fs.mkdirSync(bin); fs.writeFileSync(log, "");
  fs.writeFileSync(path.join(bin, "gh"), `#!${process.execPath}\nconst fs=require("fs"),a=process.argv.slice(2),log=${JSON.stringify(log)};\nconst posts=fs.readFileSync(log,"utf8").split("\\n").filter(Boolean).map(l=>JSON.parse(l).body);\nif(a.includes("POST")){const i=fs.readFileSync(0,"utf8");fs.appendFileSync(log,JSON.stringify(JSON.parse(i))+"\\n");process.stdout.write("{}");}\nelse if(/comments\\?/.test(a[a.length-1])){process.stdout.write(JSON.stringify(posts.map(b=>({body:b}))));}\nelse process.stdout.write(JSON.stringify({comments:posts.length}));\n`, { mode: 0o755 });
  const env = { PATH: bin + path.delimiter + process.env.PATH }, base = [`--store=git:${R.bare}#coordination/registry`];
  const res = await Promise.all([0, 1, 2, 3].map(i => spawn(["notify", "--deliver", "--online", "--repo=o/r", "--issue=65", ...base, `--cache=${path.join(R.dir, "n" + i)}`, `--now=${at(10)}`], env)));
  assert.ok(res.every(r => r.code === 0), JSON.stringify(res.map(r => [r.code, r.err.slice(0, 120)])));
  const posts = fs.readFileSync(log, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l).body); assert.equal(posts.length, 1, "one digest in the thread, not " + posts.length);
  assert.equal((posts[0].match(/<!-- coord:/g) || []).length, 2, "it carries both notices"); const outs = res.map(r => JSON.parse(r.out)); assert.equal(outs.filter(o => o.posted).length, 1, "exactly one process reports posting");
  const reg = view(R.store).toJSON(); assert.equal(Object.keys(reg.deliveries).length, 2); assert.ok(Object.values(reg.deliveries).every(v => v.state === "posted"));
  R.done();
});

test("stale lock recovery is atomic: many processes recovering one dead lock never remove a live holder's lock", async () => {
  const { takeLock, breakStale } = require("../tools/coordination/registry"), dir = tmp(), lock = path.join(dir, "x.lock");
  fs.writeFileSync(lock, "dead 1 1"); const old = new Date(Date.now() - 120e3); fs.utimesSync(lock, old, old);
  assert.equal(breakStale(lock, 60000), true); assert.equal(fs.existsSync(lock), false, "a dead holder's lock is recovered");
  const rel = takeLock(lock, 60000); assert.equal(typeof rel, "function"); assert.equal(takeLock(lock, 60000), null, "a live lock is respected"); assert.equal(breakStale(lock, 60000), false);
  fs.writeFileSync(lock, "someone else's"); rel(); assert.equal(fs.existsSync(lock), true, "release removes only a lock that is still ours");
  fs.rmSync(lock); fs.writeFileSync(lock, "dead"); fs.utimesSync(lock, old, old);
  const script = `const {takeLock}=require(${JSON.stringify(path.join(ROOT, "tools/coordination/registry"))});const r=takeLock(${JSON.stringify(lock)},60000);if(r){process.stdout.write("won");setTimeout(()=>{},700);}else process.stdout.write("lost");`;
  const outs = await Promise.all([0, 1, 2, 3, 4, 5].map(() => new Promise(res => { const p = cp.spawn(process.execPath, ["-e", script]); let o = ""; p.stdout.on("data", d => o += d); p.on("close", () => res(o)); })));
  assert.equal(outs.filter(o => o === "won").length, 1, "exactly one process takes a recovered lock: " + outs); fs.rmSync(dir, { recursive: true, force: true });
});
