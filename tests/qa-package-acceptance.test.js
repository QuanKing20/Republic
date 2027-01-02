// Claude 2 QA lane (issue #65): tools/qa/package-acceptance.js checks the zip a player receives. These tests prove it can fail: damaged bytes, non-portable names,
// files that must not ship, a package that references a file it does not contain, and the exit code of the command line.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process"), zlib = require("node:zlib");
const PA = require("../tools/qa/package-acceptance.js");
/** a minimal zip writer (deflate or stored), enough to build test archives without any platform tool */
function makeZip(files, { store = false } = {}) {
  const parts = [], central = []; let off = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content), comp = store ? data : zlib.deflateRawSync(data), nm = Buffer.from(name, "utf8"), crc = PA.crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x800, 6); lh.writeUInt16LE(store ? 0 : 8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x800, 8); ch.writeUInt16LE(store ? 0 : 8, 10); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(off, 42);
    parts.push(lh, nm, comp); central.push(ch, nm); off += 30 + nm.length + comp.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}
const INDEX = '<script src="src/a.js"></script><img src="assets/x.png">', GOOD = { "Federalis/index.html": INDEX, "Federalis/src/a.js": "var a=1;", "Federalis/assets/x.png": "PNG", "Federalis/HOW_TO_PLAY.txt": "play" };
test("crc32 matches the standard check value", () => assert.equal(PA.crc32(Buffer.from("123456789")), 0xCBF43926));
test("a good package reads back byte for byte and passes the structure check (deflate and stored)", () => {
  for (const store of [false, true]) { const z = makeZip(GOOD, { store }), es = PA.readZip(z); assert.equal(es.length, 4);
    assert.equal(PA.entryData(z, es.find(e => e.name === "Federalis/src/a.js")).toString(), "var a=1;"); assert.deepEqual(PA.structure(es, INDEX), []); }
});
test("a flipped byte inside a file is caught by the CRC (and an invalid zip is refused)", () => {
  const z = makeZip(GOOD, { store: true }), es = PA.readZip(z), en = es.find(e => e.name === "Federalis/src/a.js"); z[en.offset + 30 + Buffer.byteLength(en.name) + 2] ^= 1;
  assert.throws(() => PA.entryData(z, en), /CRC mismatch/); assert.throws(() => PA.readZip(Buffer.from("not a zip at all, just text")), /not a zip/);
});
test("the structure check reports each kind of bad package, and each report is specific", () => {
  const names = o => Object.keys(o).map(name => ({ name })), bad = (files, idx = INDEX) => PA.structure(names(files), idx).join("|");
  assert.match(bad({ ...GOOD, "Federalis\\src\\b.js": "" }), /backslash in entry name/);
  assert.match(bad({ ...GOOD, "Federalis/../evil.js": "" }), /unsafe entry name/);
  assert.match(bad({ ...GOOD, "Federalis/tests/a.test.js": "" }), /must not ship: Federalis\/tests\/a\.test\.js/);
  assert.match(bad({ ...GOOD, "Federalis/assets/portraits_wip/p.png": "" }), /must not ship/);
  assert.match(bad({ ...GOOD, "Other/index.html": "" }), /one top folder/);
  assert.match(bad({ "Federalis/src/a.js": "", "Federalis/assets/x.png": "" }), /no index\.html/);
  assert.match(bad(GOOD, INDEX + '<script src="src/missing.js"></script>'), /references a file the package does not hold: src\/missing\.js/);
});
test("the command line exits 1 for a package that references a missing file and 0 for a good one (no browser needed)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pkgacc-test-")), run = (files, name) => { const z = path.join(dir, name + ".zip"); fs.writeFileSync(z, makeZip(files)); return cp.spawnSync(process.execPath, [path.join(__dirname, "../tools/qa/package-acceptance.js"), "--zip=" + z, "--browsers=", "--out=" + path.join(dir, name)], { encoding: "utf8" }); };
  const ok = run(GOOD, "good"), bad = run({ ...GOOD, "Federalis/index.html": INDEX + '<link href="src/gone.css">' }, "bad");
  assert.equal(ok.status, 0, ok.stdout + ok.stderr); assert.match(ok.stdout, /STRUCTURE_ONLY: 3 of 3 steps passed/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "good", "report.json"), "utf8")).verdict, "STRUCTURE_ONLY");
  assert.equal(bad.status, 1, bad.stdout); assert.match(bad.stdout, /FAIL {2}structure.*src\/gone\.css/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "bad", "report.json"), "utf8")).verdict, "FAIL");
});

test("reject ambiguous or nonportable ZIP names before extraction",()=>{
  const base=Object.keys(GOOD).map(name=>({name}));
  for(const leaf of ["src/a.js","SRC/A.JS","src/a.js.","src//x.js","src/./x.js","src/COM1.js","src/x:y.js"])
    assert.ok(PA.structure([...base,{name:"Federalis/"+leaf}],INDEX).length,leaf);
});
