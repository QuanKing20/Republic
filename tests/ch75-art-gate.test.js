"use strict";
// CH75: the art import gate fails closed. Uses synthetic fixtures only (generated gradients, not portraits) in a temp directory.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.join(__dirname, ".."), Q = path.join(ROOT, "docs/ch75/portrait-queue.json"), PY = path.join(ROOT, "tools/qa/ch75/art-import.py");
const py = (args) => cp.spawnSync("python3", ["-I", PY, ...args], { encoding: "utf8" });
const havePil = cp.spawnSync("python3", ["-c", "import PIL"]).status === 0;
const queue = JSON.parse(fs.readFileSync(Q, "utf8"));
function fixture(dir, ids, w = 640, h = 800) {
  const spec = ids.map((id, k) => ({ id, k }));
  const r = cp.spawnSync("python3", ["-I", "-c", `
import sys,json,random
from PIL import Image,ImageDraw
spec=json.loads(sys.argv[2]);W,H=int(sys.argv[3]),int(sys.argv[4])
for s in spec:
    for si,l in enumerate("abcde"):
        rnd=random.Random(s["k"]*10+si);im=Image.new("RGB",(W,H),(rnd.randint(0,255),rnd.randint(0,255),rnd.randint(0,255)));d=ImageDraw.Draw(im)
        for _ in range(40): x,y=rnd.randint(0,W),rnd.randint(0,H);d.ellipse([x,y,x+rnd.randint(10,200),y+rnd.randint(10,200)],fill=(rnd.randint(0,255),rnd.randint(0,255),rnd.randint(0,255)))
        im.save(sys.argv[1]+"/"+s["id"]+l+".webp","WEBP")
`, dir, JSON.stringify(spec), String(w), String(h)], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ch75-art-"));
test("queue: 150+ unique identities, 5 stages each, stable names, quotas sum, no real-person wording", () => {
  assert.ok(queue.identities.length >= 150);
  assert.equal(new Set(queue.identities.map(i => i.id)).size, queue.identities.length);
  for (const i of queue.identities) { assert.match(i.id, /^cx75\d{3}$/); assert.equal(i.stageFiles.length, 5); assert.equal(i.stages.length, 5); assert.equal(new Set(i.stages.map(s => s.seed)).size, 5); assert.ok(i.stages.every(s => /original|portrait/.test(s.prompt) && !/\b(president|senator|governor)\b/i.test(s.prompt))); }
  assert.equal(Object.values(queue.quotas).reduce((a, b) => a + b, 0), queue.identities.length);
  assert.equal(queue.measured.currentLibrary + queue.measured.newIdentities, queue.measured.target);
  const lib = fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8"); for (const i of queue.identities) assert.ok(!lib.includes('"' + i.id + '"'), "queued id already exists");
});
test("gate accepts a complete valid batch and emits catalog entries without editing the library", { skip: !havePil }, () => {
  const d = tmp(), before = fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8"); fixture(d, queue.identities.slice(0, 2).map(i => i.id));
  const out = path.join(d, "..", path.basename(d) + ".json"), r = py(["validate", d, "--emit", out]);
  assert.equal(r.status, 0, r.stdout + r.stderr); const e = JSON.parse(fs.readFileSync(out, "utf8")); assert.equal(e.length, 2); assert.deepEqual(Object.keys(e[0]).sort(), ["b", "fh", "g", "gl", "hc", "i", "n", "sk"]);
  assert.equal(fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8"), before);
});
test("gate rejects (exit 2, nothing written): missing stage, unqueued file, wrong size, fake webp, exact duplicate", { skip: !havePil }, () => {
  const id = queue.identities[3].id, mk = (m) => { const d = tmp(); fixture(d, [id]); m(d); return d; }, bad = (d, re) => { const out = path.join(d, "x.json"), r = py(["validate", d, "--emit", out]); assert.equal(r.status, 2, r.stdout); assert.match(r.stdout, re); assert.ok(!fs.existsSync(out)); };
  bad(mk(d => fs.unlinkSync(path.join(d, id + "c.webp"))), /missing stages/);
  bad(mk(d => fs.copyFileSync(path.join(d, id + "a.webp"), path.join(d, "intruder.webp"))), /unqueued file/);
  { const d = tmp(); fixture(d, [id], 300, 375); bad(d, /outside 575-1024/); }
  bad(mk(d => fs.writeFileSync(path.join(d, id + "d.webp"), "not an image")), /(not a real WebP|Traceback|cannot identify)|REJECT/);
  bad(mk(d => fs.copyFileSync(path.join(d, id + "a.webp"), path.join(d, id + "b.webp"))), /byte-identical|identical/);
});
test("gate rejects a near-duplicate of an existing library portrait", { skip: !havePil }, () => {
  const d = tmp(), id = queue.identities[5].id, lib = path.join(ROOT, "assets/portraits");
  const r0 = cp.spawnSync("python3", ["-I", "-c", `
import sys
from PIL import Image
for l in "abcde":
    im=Image.open(sys.argv[1]+"/cast025"+l+".webp").convert("RGB").resize((640,800));im.save(sys.argv[2]+"/"+sys.argv[3]+l+".webp","WEBP",quality=70)`, lib, d, id], { encoding: "utf8" });
  assert.equal(r0.status, 0, r0.stderr); const r = py(["validate", d]); assert.equal(r.status, 2); assert.match(r.stdout, /(near|exact) duplicate/);
});
