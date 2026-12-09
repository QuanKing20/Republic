// The cross-workspace review page is published evidence: its manifest must resolve on any checkout, its
// hashes must match the images beside it, and the build it names must be a build this candidate descends
// from. Two questions are kept apart on purpose. Historical integrity — was this capture made from the
// commit it names, and are its images intact? — is true forever, so it must not fail because the branch
// moved on afterwards. Candidate freshness — does this checkout descend from the reviewed build, and is
// the page labelled once the game has moved on? — is asked of the checkout, never assumed of the evidence.
// The manifest is untrusted input on a public page: a recorded image path must be a repository-relative
// path that cannot leave the evidence root.
const test = require("node:test"), assert = require("node:assert");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), os = require("node:os");
const { execFileSync } = require("node:child_process"), { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "QA", "screenshots", "visual-preview");
const manifest = () => JSON.parse(fs.readFileSync(path.join(DIR, "preview.json"), "utf8"));
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const SHA = /^[0-9a-f]{40}$/;

// Arguments go to git as an array, never interpolated into a shell, and a revision is accepted only as a
// full commit SHA: the manifest is untrusted input on a public page.
function gitIn(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
const gitOkIn = (cwd, args) => { try { gitIn(cwd, args); return true; } catch { return false; } };
const git = args => gitIn(ROOT, args);
const gitOk = args => gitOkIn(ROOT, args);
const checked = rev => { assert.match(String(rev), SHA, "a full commit SHA, not a branch name"); return rev; };
const isShallow = cwd => gitIn(cwd, ["rev-parse", "--is-shallow-repository"]) === "true";

// A recorded path is repository-relative. The old test looked for two backslashes in one string literal,
// so a single `\` passed; a parent segment could also step out of the evidence root while still resolving.
// Every recorded image must name a file inside the evidence root and nowhere else.
function evidenceFile(rel) {
  assert.equal(typeof rel, "string", "a recorded image path is a string");
  assert.ok(rel.length > 0, "a recorded image path is not empty");
  assert.ok(!path.isAbsolute(rel), "no absolute path: " + rel);
  assert.doesNotMatch(rel, /^[A-Za-z]:/, "no drive letter: " + rel);
  assert.ok(!rel.includes("\\"), "no Windows separators: " + rel);
  assert.doesNotMatch(rel, /(^|\/)\.\.(\/|$)/, "no parent-directory segment: " + rel);
  const file = path.resolve(ROOT, rel);
  assert.ok(file.startsWith(ROOT + path.sep), "the image stays inside the evidence root: " + rel);
  return file;
}

// Hosted CI checks out a single commit, so the commits the manifest names are not in the clone. Fetch
// exactly those commits from origin: depth one and trees only, because every check here reads source
// trees and never the repository's image blobs (a tree-only history of 358 commits measured 2 MB against
// ~370 MB for the snapshot a checkout already carries). Origin answering a by-SHA request is only proof
// that the commit is reachable from some ref — a sibling branch's tip is served too — so it is used to
// obtain objects, never to establish ancestry.
function requireCommit(rev, cwd = ROOT) {
  checked(rev);
  if (gitOkIn(cwd, ["cat-file", "-e", rev + "^{commit}"])) return "present";
  assert.ok(gitOkIn(cwd, ["remote", "get-url", "origin"]), `this checkout has no ${rev} and no origin to fetch it from`);
  if (!gitOkIn(cwd, ["fetch", "--quiet", "--depth=1", "--filter=blob:none", "origin", rev])) {
    gitIn(cwd, ["fetch", "--quiet", "--depth=1", "origin", rev]); // a server without partial-clone support
  }
  assert.ok(gitOkIn(cwd, ["cat-file", "-e", rev + "^{commit}"]), `origin did not serve ${rev}; the manifest names a commit nobody can inspect`);
  return "fetched";
}

// Ancestry is a property of this checkout's history, and merge-base answers it only once the graph
// reaches the reviewed commit. A one-commit clone does not carry that graph, so the candidate's own
// history is deepened in bounded steps — trees only, never blobs — and, if the boundary still hides the
// commit, once without a boundary at all. If the relation cannot be proved, the test fails: a commit
// origin will serve is not a commit this candidate contains.
const DEEPEN = [128, 512, 2048];
const deepen = (cwd, n) =>
  gitOkIn(cwd, ["fetch", "--quiet", "--filter=blob:none", "--deepen=" + n, "origin"]) ||
  gitOkIn(cwd, ["fetch", "--quiet", "--deepen=" + n, "origin"]);
const unshallow = cwd =>
  gitOkIn(cwd, ["fetch", "--quiet", "--filter=blob:none", "--unshallow", "origin"]) ||
  gitOkIn(cwd, ["fetch", "--quiet", "--unshallow", "origin"]);

function requireAncestor(rev, { cwd = ROOT, head = "HEAD" } = {}) {
  checked(rev);
  const ancestor = () => gitOkIn(cwd, ["merge-base", "--is-ancestor", rev, head]);
  if (ancestor()) return "local";
  if (isShallow(cwd)) {
    for (const n of DEEPEN) {
      if (!deepen(cwd, n)) break;
      if (ancestor()) return "deepened " + n;
      if (!isShallow(cwd)) break;
    }
    if (isShallow(cwd) && unshallow(cwd) && ancestor()) return "unshallowed";
  }
  assert.fail(`${rev} is not an ancestor of ${head}: the candidate does not descend from the reviewed build`);
}

test("the preview manifest stores repository paths inside the evidence root", () => {
  const p = manifest();
  const shots = [...p.screens.flatMap(s => s.shots), ...(p.alternates || [])];
  assert.ok(shots.length >= 17, "the five workspaces and their alternates are recorded: " + shots.length);
  for (const s of shots) assert.ok(fs.existsSync(evidenceFile(s.file)), "the recorded image exists: " + s.file);
});

// Fixtures, so the rule is proved rather than described: each of these was accepted by the previous
// check (two backslashes, or a path that resolves outside the evidence root) and must now be rejected.
test("a recorded path cannot smuggle a separator or step out of the evidence root", () => {
  assert.ok(evidenceFile(manifest().screens[0].shots[0].file).startsWith(ROOT + path.sep), "a real recorded image resolves inside the root");
  const bad = ["QA\\shots\\one.png", "QA\\shots\\\\one.png", "\\\\server\\share\\one.png", "../one.png",
    "QA/../../one.png", "QA/screens/..", "qa/screens/./one.png/../../..", "/etc/passwd", "C:/Windows/one.png", ""];
  for (const rel of bad) assert.throws(() => evidenceFile(rel), /recorded image path|absolute path|drive letter|Windows separators|parent-directory|evidence root/, JSON.stringify(rel));
  assert.equal(evidenceFile("QA/screenshots/visual-preview/shots/executive-1440.png"), path.join(DIR, "shots", "executive-1440.png"), "a repository path resolves relative to the root");
});

test("every recorded image hash matches its file", () => {
  const p = manifest();
  const shots = [...p.screens.flatMap(s => s.shots), ...(p.alternates || [])];
  for (const s of shots) {
    const f = evidenceFile(s.file);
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

// The counterexample that a by-SHA fetch cannot rule out, built from scratch so it runs in every checkout:
// a depth-one clone of main whose origin also carries a sibling branch. Origin serves the sibling tip by
// SHA and cat-file resolves it — the previous check's acceptance — while merge-base says it is not an
// ancestor. Both the shallow and the full checkout must reject it, and the shallow checkout must still
// prove a real ancestor by deepening.
test("a sibling branch served by origin is not accepted as this candidate's history", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rp-provenance-"));
  const src = path.join(tmp, "origin"), full = path.join(tmp, "full"), shallow = path.join(tmp, "shallow");
  try {
    gitIn(tmp, ["init", "-q", "-b", "main", src]);
    gitIn(src, ["config", "user.name", "Provenance fixture"]);
    gitIn(src, ["config", "user.email", "fixture@example.invalid"]);
    const commit = name => {
      fs.writeFileSync(path.join(src, name), name + "\n");
      gitIn(src, ["add", "--", name]);
      gitIn(src, ["commit", "-qm", name]);
      return gitIn(src, ["rev-parse", "HEAD"]);
    };
    const root = commit("root.txt"), captured = commit("captured.txt");
    gitIn(src, ["checkout", "-q", "-b", "sibling", root]);
    const sibling = commit("sibling.txt");
    gitIn(src, ["checkout", "-q", "main"]);
    const candidate = commit("candidate.txt");
    const url = pathToFileURL(src).href;
    gitIn(tmp, ["clone", "-q", "--depth=1", url, shallow]);
    gitIn(tmp, ["clone", "-q", url, full]);

    // The premise of the defect: the server and the object store both say yes about a sibling commit.
    assert.ok(gitOkIn(shallow, ["fetch", "--quiet", "--depth=1", "origin", sibling]), "origin serves the sibling tip by SHA");
    assert.ok(gitOkIn(shallow, ["cat-file", "-e", sibling + "^{commit}"]), "the served sibling commit resolves locally");
    assert.equal(gitIn(shallow, ["rev-parse", "HEAD"]), candidate, "the shallow clone holds one commit of main");
    assert.equal(gitOkIn(shallow, ["merge-base", "--is-ancestor", sibling, "HEAD"]), false, "the sibling is not in the candidate's history");

    // A real ancestor is proved by deepening this checkout; the sibling stays rejected in both.
    assert.match(requireAncestor(captured, { cwd: shallow }), /^deepened /, "the shallow checkout deepens to prove ancestry");
    assert.throws(() => requireAncestor(sibling, { cwd: shallow }), /not an ancestor/, "the shallow checkout rejects the sibling");
    assert.equal(requireAncestor(captured, { cwd: full }), "local", "the full checkout needs no fetch");
    assert.throws(() => requireAncestor(sibling, { cwd: full }), /not an ancestor/, "the full checkout rejects the sibling");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// Candidate freshness is a question about this checkout, not about the evidence. The reviewed build must
// be an ancestor of the candidate, so the page describes code this candidate actually contains. When the
// candidate's game source has moved past the capture, the capture is historical — which is legitimate — and
// the page must then name the revision it shows instead of passing stale images off as the current build.
test("the candidate descends from the reviewed capture and the page is labelled when the game moved on", () => {
  const s = manifest().source;
  requireCommit(s.revision);
  requireAncestor(s.revision);
  const headSrc = git(["rev-parse", "HEAD:src"]);
  if (headSrc === s.srcTree) {
    assert.equal(git(["rev-parse", "HEAD:index.html"]), s.htmlBlob, "a capture of the current build matches it exactly");
    return;
  }
  const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  assert.ok(html.includes(s.short || s.revision.slice(0, 12)), "the page names the revision it captured");
  assert.doesNotMatch(html, /current build|working tree/i, "no claim that a historical capture is the current build");
});
