// The cross-workspace review page is published evidence: its manifest must resolve on any checkout, its
// hashes must match the images beside it, and its revision must name a real commit rather than "working
// tree". Two questions are kept apart on purpose. Historical integrity — was this capture made from the
// commit it names, and are its images intact? — is true forever, so it must not fail because the branch
// moved on afterwards. Candidate freshness — does this checkout descend from the reviewed build, and is
// the page labelled once the game has moved on? — is asked of the checkout, never assumed of the evidence.
const test = require("node:test"), assert = require("node:assert");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const DIR = path.join(__dirname, "..", "QA", "screenshots", "visual-preview");
const ROOT = path.join(__dirname, "..");
const manifest = () => JSON.parse(fs.readFileSync(path.join(DIR, "preview.json"), "utf8"));
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const SHA = /^[0-9a-f]{40}$/;

// Arguments go to git as an array, never interpolated into a shell, and a revision is accepted only as a
// full commit SHA: the manifest is untrusted input on a public page.
function git(args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
const gitOk = args => { try { git(args); return true; } catch { return false; } };
const checked = rev => { assert.match(String(rev), SHA, "a full commit SHA, not a branch name"); return rev; };

// Hosted CI checks out a single commit, so the commits the manifest names are not in the clone. Fetch
// exactly those commits from origin: depth one and trees only, because every check here reads source
// trees and never the repository's image blobs (a tree-only fetch of one commit is ~0.3 MB against
// ~700 MB for the same commit's full snapshot; see docs/DEVELOPMENT.md). A host answers a by-SHA fetch
// only for commits reachable from a ref, so the server's answer is the reachability proof that a full
// clone gets by walking ancestry. Nothing is relaxed: the same trees and hashes are compared either way.
function requireCommit(rev) {
  checked(rev);
  if (gitOk(["cat-file", "-e", rev + "^{commit}"])) return "present";
  assert.ok(gitOk(["remote", "get-url", "origin"]), `this checkout has no ${rev} and no origin to fetch it from`);
  if (!gitOk(["fetch", "--quiet", "--depth=1", "--filter=blob:none", "origin", rev])) {
    git(["fetch", "--quiet", "--depth=1", "origin", rev]); // a server without partial-clone support
  }
  assert.ok(gitOk(["cat-file", "-e", rev + "^{commit}"]), `origin did not serve ${rev}; the manifest names a commit nobody can inspect`);
  return "fetched";
}
const shallow = () => git(["rev-parse", "--is-shallow-repository"]) === "true";
function assertReachable(rev) {
  checked(rev);
  // A full clone walks the local ancestry. A one-commit clone has none, so origin is asked for the commit
  // by SHA: that succeeds only when the commit is reachable from a branch or tag, the same property.
  if (!shallow()) return git(["merge-base", "--is-ancestor", rev, "HEAD"]);
  requireCommit(rev);
  if (!gitOk(["fetch", "--quiet", "--depth=1", "--filter=blob:none", "origin", rev])) {
    git(["fetch", "--quiet", "--depth=1", "origin", rev]);
  }
}

test("the preview manifest stores repository paths, not machine paths", () => {
  const p = manifest();
  const shots = [...p.screens.flatMap(s => s.shots), ...(p.alternates || [])];
  assert.ok(shots.length >= 17, "the five workspaces and their alternates are recorded: " + shots.length);
  for (const s of shots) {
    assert.ok(!path.isAbsolute(s.file), "no absolute path: " + s.file);
    assert.ok(!/^[A-Za-z]:[\\\\/]/.test(s.file), "no drive letter: " + s.file);
    assert.ok(!s.file.includes("\\\\"), "no Windows separators: " + s.file);
    assert.ok(fs.existsSync(path.join(DIR, "..", "..", "..", s.file)), "the recorded image exists: " + s.file);
  }
});

test("every recorded image hash matches its file", () => {
  const p = manifest();
  const shots = [...p.screens.flatMap(s => s.shots), ...(p.alternates || [])];
  for (const s of shots) {
    const f = path.join(DIR, "..", "..", "..", s.file);
    assert.equal(sha(f), s.sha, "hash for " + s.file);
    assert.equal(fs.statSync(f).size, s.bytes, "size for " + s.file);
  }
});

test("the manifest names a committed revision and a measured state, and the page has no blank captions", () => {
  const p = manifest();
  checked(p.source.revision);
  checked(p.source.beforeRevision);
  assert.equal(p.source.dirty, false, "captured from a clean tree");
  assert.match(p.state.digest, /^[0-9a-f]{64}$/, "the seeded state is pinned");
  assert.deepEqual(p.errors, [], "no page errors");
  assert.equal(p.external, 0, "no external requests");
  assert.deepEqual(p.missingArt, [], "every screen drew its painted plate");
  const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  assert.doesNotMatch(html, /undefined/, "captions do not print undefined");
  assert.doesNotMatch(html, /working tree/i, "the page does not claim an uncommitted source");
  for (const s of p.screens.filter(x => x.before)) {
    for (const w of [1440, 1920]) {
      const before = path.join(DIR, "before", s.slug + "-" + w + ".png");
      assert.ok(fs.existsSync(before), "a before image exists for " + s.slug + " at " + w);
    }
  }
});

// A commit hash is not provenance on its own: evidence is published in commits after the one that made the
// code. The recorded content hashes settle which source drew the images, and `git rev-parse <rev>:src` lets
// a reviewer confirm it without trusting this test. This is true of the capture forever: it says nothing
// about where the branch has gone since, so later integration work cannot invalidate it.
test("the recorded revision really contains the source tree that was captured", () => {
  const s = manifest().source;
  requireCommit(s.revision);
  assert.equal(git(["cat-file", "-t", s.revision]), "commit", "the manifest names an existing commit");
  assert.equal(git(["rev-parse", s.revision + ":src"]), s.srcTree, "the recorded src tree is that commit's src tree");
  assert.equal(git(["rev-parse", s.revision + ":index.html"]), s.htmlBlob, "the recorded entry point is that commit's index.html");
  assert.match(s.subject, /\S/, "the manifest names the commit's subject, so the capture can be identified");
});

test("the before set is a real revision with its own recorded source tree", () => {
  const s = manifest().source;
  requireCommit(s.beforeRevision);
  assert.equal(git(["cat-file", "-t", s.beforeRevision]), "commit", "the before revision exists");
  assert.equal(git(["rev-parse", s.beforeRevision + ":src"]), s.beforeSrcTree, "the before set records its own src tree");
  assert.notEqual(s.beforeSrcTree, s.srcTree, "before and after are different source, so the pair shows the change");
});

// Candidate freshness is a question about this checkout, not about the evidence. The reviewed build must
// be an ancestor of the candidate, so the page describes code this candidate actually contains. When the
// candidate's game source has moved past the capture, the capture is historical — which is legitimate — and
// the page must then name the revision it shows instead of passing stale images off as the current build.
test("the candidate descends from the reviewed capture and the page is labelled when the game moved on", () => {
  const s = manifest().source;
  requireCommit(s.revision);
  assertReachable(s.revision);
  const headSrc = git(["rev-parse", "HEAD:src"]);
  if (headSrc === s.srcTree) {
    assert.equal(git(["rev-parse", "HEAD:index.html"]), s.htmlBlob, "a capture of the current build matches it exactly");
    return;
  }
  const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  assert.ok(html.includes(s.short || s.revision.slice(0, 12)), "the page names the revision it captured");
  assert.doesNotMatch(html, /current build|working tree/i, "no claim that a historical capture is the current build");
});
