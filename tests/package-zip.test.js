// The playable package must be a real ZIP on every platform: Windows tar used to write a tar archive
// named Republic.zip, which Explorer, Expand-Archive and the acceptance check all reject.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const { verifyZip, writeZip } = require("../tools/zip-write");
const ROOT = path.join(__dirname, "..");

test("the package build writes a ZIP that begins with the ZIP signature and reads back", () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "republic-package-"));
  cp.execFileSync(process.execPath, [path.join(ROOT, "tools/package.js"), "--out=" + dist], { cwd: ROOT, stdio: "pipe" });
  const zip = fs.readFileSync(path.join(dist, "Republic.zip"));
  assert.strictEqual(zip.subarray(0, 2).toString("latin1"), "PK", "the archive must start with the ZIP signature");
  const names = verifyZip(zip);
  assert.ok(names.includes("Republic/index.html"), "the package must carry index.html at its top");
  assert.ok(names.filter(n => n.startsWith("Republic/src/")).length > 40, "the package must carry the game's source files");
  assert.ok(!names.some(n => /portraits_wip|(^|\/)(tests|tools|qa-report)\//.test(n)), "nothing that must not ship may be inside");
  // Every entry must be reachable through the central directory, not just listed in it.
  assert.strictEqual(new Set(names).size, names.length, "entry names must be unique");
  fs.rmSync(dist, { recursive: true, force: true });
});

test("the writer refuses entry names a ZIP cannot store safely", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-zip-"));
  assert.throws(() => writeZip(path.join(dir, "a.zip"), [{ name: "../escape.txt", data: "x" }]), /unsafe/);
  assert.throws(() => writeZip(path.join(dir, "b.zip"), [{ name: "C:/Windows/x.txt", data: "x" }]), /unsafe/);
  const ok = path.join(dir, "c.zip");
  const built = writeZip(ok, [{ name: "Republic/a.txt", data: "hello" }, { name: "Republic/b.txt", data: Buffer.alloc(4000, 7) }]);
  assert.strictEqual(built.count, 2);
  assert.deepStrictEqual(verifyZip(fs.readFileSync(ok)), ["Republic/a.txt", "Republic/b.txt"]);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("the package build preserves existing files in a custom output directory", t => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "republic-package-sentinel-"));
  t.after(() => fs.rmSync(dist, { recursive: true, force: true }));
  const sentinel = path.join(dist, "keep.txt");
  fs.writeFileSync(sentinel, "retain");
  const result = cp.spawnSync(process.execPath, [path.join(ROOT, "tools/package.js"), "--out=" + dist], { cwd: ROOT, encoding: "utf8" });
  assert.notStrictEqual(result.status, 0);
  assert.match(result.stderr, /Custom package output must be empty/);
  assert.strictEqual(fs.readFileSync(sentinel, "utf8"), "retain");
});
