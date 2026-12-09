// The cross-workspace review page is published evidence: its manifest must resolve on any checkout, its
// hashes must match the images beside it, and its revision must name a real commit rather than "working
// tree". A public manifest carrying a developer's machine path is a provenance defect, not a cosmetic one.
const test = require("node:test"), assert = require("node:assert");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { execSync } = require("node:child_process");

const DIR = path.join(__dirname, "..", "QA", "screenshots", "visual-preview");
const ROOT = path.join(__dirname, "..");
const manifest = () => JSON.parse(fs.readFileSync(path.join(DIR, "preview.json"), "utf8"));
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const git = c => execSync(c, { cwd: ROOT, encoding: "utf8" }).trim();

test("the preview manifest stores repository paths, not machine paths", () => {
  const p = manifest();
  const shots = [...p.screens.flatMap(s => s.shots), ...(p.alternates || [])];
  assert.ok(shots.length >= 17, "the five workspaces and their alternates are recorded: " + shots.length);
  for (const s of shots) {
    assert.ok(!path.isAbsolute(s.file), "no absolute path: " + s.file);
    assert.ok(!/^[A-Za-z]:[\\/]/.test(s.file), "no drive letter: " + s.file);
    assert.ok(!s.file.includes("\\"), "no Windows separators: " + s.file);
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
  assert.match(p.source.revision, /^[0-9a-f]{40}$/, "a full commit SHA, not a working tree");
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
// code. The recorded content hashes settle which source drew the images, and `git rev-parse <rev>:src` lets a
// reviewer confirm it without trusting this test.
test("the recorded revision really contains the source tree that was captured", () => {
  const s = manifest().source;
  assert.equal(git(`git cat-file -t ${s.revision}`), "commit", "the manifest names an existing commit");
  assert.equal(git(`git rev-parse ${s.revision}:src`), s.srcTree, "the recorded src tree is that commit's src tree");
  assert.equal(git(`git rev-parse ${s.revision}:index.html`), s.htmlBlob, "the recorded entry point is that commit's index.html");
  assert.match(s.subject, /\S/, "the manifest names the commit's subject, so the capture can be identified");
  // The revision must be reachable from this checkout, or the evidence describes code nobody can inspect.
  execSync(`git merge-base --is-ancestor ${s.revision} HEAD`, { cwd: ROOT });
  if (s.revision !== git("git rev-parse HEAD")) {
    // Published after the source commit: every commit since must leave the game untouched.
    assert.equal(git(`git diff --name-only ${s.revision} HEAD -- src index.html`), "", "only evidence changed after the capture");
  }
});

test("the before set is a real revision with its own recorded source tree", () => {
  const s = manifest().source;
  assert.match(s.beforeRevision, /^[0-9a-f]{40}$/, "the before set names a full commit SHA");
  assert.equal(git(`git cat-file -t ${s.beforeRevision}`), "commit", "the before revision exists");
  assert.equal(git(`git rev-parse ${s.beforeRevision}:src`), s.beforeSrcTree, "the before set records its own src tree");
  assert.notEqual(s.beforeSrcTree, s.srcTree, "before and after are different source, so the pair shows the change");
});
