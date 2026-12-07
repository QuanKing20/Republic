// Claude 2 QA lane (issue #65): the secret scan must find real token shapes, stay quiet on ordinary text, never print the value and
// never report "clean" because git failed. Fake tokens are assembled at run time so this file itself holds no token-shaped string.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const S = require("../tools/qa/secret-scan"), x = (n, c = "a") => c.repeat(n);
const fake = { github: "gh" + "p_" + x(36, "A"), anthropic: "sk" + "-ant-" + x(40, "b"), aws: "AK" + "IA" + x(16, "Q"), google: "AI" + "za" + x(35, "c"), slack: "xo" + "xb-" + x(24, "1"), hf: "hf" + "_" + x(34, "d"), pem: "-----BEGIN " + "RSA PRIVATE KEY-----", url: "https://deploy:" + "hunter22secret@example.com/x" };
function repo(files) { const d = fs.mkdtempSync(path.join(os.tmpdir(), "sec-")); for (const [f, s] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); } const g = a => cp.execFileSync("git", a, { cwd: d, stdio: "pipe" }); g(["init", "-q"]); g(["add", "-A"]); g(["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "c"]); return { d, g }; }

test("every rule finds its token shape and reports file, line and rule but not the value", () => {
  for (const [name, v] of Object.entries(fake)) { const r = S.scanText("ok\nkey = " + v + "\n", "a.js"); assert.equal(r.length, 1, name); assert.equal(r[0].line, 2); assert.ok(!JSON.stringify(r).includes(v.slice(8)), "the value is never echoed"); }
});
test("ordinary text, short strings, hashes and placeholder URLs are not findings", () => {
  const quiet = ["const sha = '" + x(64, "e") + "';", "see https://example.com/path and http://localhost:3000/x", "token = process.env.GITHUB_TOKEN", "ghp_short", "Authorization: Bearer ${{ github.token }}", "const key = 'sk-' + id;", "hf_model = 'facebook/dinov2-small'", "https://user@host.example/x"];
  for (const line of quiet) assert.deepEqual(S.scanText(line, "a.js"), [], line);
});
test("the tree scan reads tracked files only, skips binary extensions and flags a tracked .env", () => {
  const { d } = repo({ "src/a.js": "const t = '" + fake.github + "';\n", "assets/p.webp": fake.github, ".env": "A=1\n", ".env.example": "A=\n", "docs/n.md": "clean\n" });
  const r = S.scanTree(d), key = r.map(f => f.file + ":" + f.rule).sort();
  assert.deepEqual(key, [".env:tracked-env-file", "src/a.js:github-token"]);
});
test("the history scan finds a token that was added and later removed, on any branch, and fails loudly when git cannot run", () => {
  const { d, g } = repo({ "a.js": "let a = 1;\n" });
  g(["checkout", "-q", "-b", "side"]); fs.writeFileSync(path.join(d, "a.js"), "let a = '" + fake.anthropic + "';\n"); g(["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qam", "oops"]);
  fs.writeFileSync(path.join(d, "a.js"), "let a = 1;\n"); g(["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qam", "removed"]); g(["checkout", "-q", "-"]);
  assert.deepEqual(S.scanTree(d), [], "the tree is clean");
  const h = S.scanHistory(d); assert.deepEqual(h.map(x => x.file + ":" + x.rule), ["a.js:anthropic-key"], "but the history is not");
  assert.throws(() => S.scanHistory(path.join(d, "no-such-dir")), /ENOENT|spawn|Command failed|not a git/i);
});
test("the repository itself has no tracked secret-shaped text", () => { assert.deepEqual(S.scanTree(path.join(__dirname, "..")), []); });

test("long generated lines are scanned, and allowlisted text cannot conceal another token",()=>{const v="x".repeat(5001)+" "+fake.github;assert.equal(S.scanText(v,"generated.js").length,1);assert.equal(S.scanText(v,"generated.js",["x".repeat(5001)]).length,1)});
