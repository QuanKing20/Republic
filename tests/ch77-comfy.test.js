"use strict";
// CH77: the local ComfyUI handoff, exercised against a local MOCK server (tools/qa/ch77/mock_comfy.py). The mock makes synthetic gradients: nothing here is art and no art is claimed.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.join(__dirname, ".."), RUN = path.join(ROOT, "tools/qa/ch75/comfy/run.py"), MOCK = path.join(ROOT, "tools/qa/ch77/mock_comfy.py"), IMPORT = path.join(ROOT, "tools/qa/ch75/art-import.py");
const havePil = cp.spawnSync("python3", ["-c", "import PIL"]).status === 0;
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "ch77-comfy-"));
const py = (args, o = {}) => cp.spawnSync("python3", ["-I", ...args], { encoding: "utf8", ...o });
const run = (args) => py([RUN, ...args]);
function mock(root, extra = []) {
  return new Promise((res, rej) => { const p = cp.spawn("python3", ["-I", MOCK, "--root", root, ...extra]); let b = ""; p.stdout.on("data", d => { b += d; const m = b.match(/^(\d+)\n/); if (m) res({ p, port: +m[1] }) }); p.on("error", rej); setTimeout(() => rej(new Error("mock did not start")), 8000); });
}
const posts = root => (fs.existsSync(path.join(root, "requests.log")) ? fs.readFileSync(path.join(root, "requests.log"), "utf8").split("\n").filter(l => l === "POST /prompt").length : 0);

test("server address: exact loopback host only; lookalikes, https, credentials, other paths and other interfaces are refused", () => {
  const chk = u => py(["-c", `import sys;sys.path.insert(0,${JSON.stringify(path.dirname(RUN))});import run;print(run.local_base(sys.argv[1]))`, u]);
  for (const [u, want] of [["http://127.0.0.1:8188", "http://127.0.0.1:8188"], ["http://localhost:9000/", "http://localhost:9000"], ["http://[::1]:8188", "http://[::1]:8188"], ["http://127.0.0.1", "http://127.0.0.1:8188"]]) { const r = chk(u); assert.equal(r.status, 0, u + r.stderr); assert.equal(r.stdout.trim(), want); }
  for (const u of ["http://localhost.evil.com:8188", "http://127.0.0.1.evil.com", "http://localhost@evil.com", "http://user:pw@127.0.0.1:8188", "https://127.0.0.1:8188", "http://0.0.0.0:8188", "http://192.168.1.5:8188", "http://127.0.0.1:8188/x", "http://127.0.0.1:99999", "ftp://127.0.0.1", "//127.0.0.1", "127.0.0.1:8188", "http://[::ffff:8.8.8.8]:8188"]) {
    const r = chk(u); assert.notEqual(r.status, 0, "accepted " + u); assert.match(r.stdout + r.stderr, /Refused|refus|must be|not allowed|unparseable|Invalid|ValueError/i, u);
  }
  const r = run(["check", "--server", "http://localhost.evil.com:8188", "--checkpoint", "x"]); assert.equal(r.status, 2); assert.match(r.stdout, /REFUSED.*non-local/);
});
test("plan and dry-run send nothing and write nothing", () => {
  const sd = path.join(tmp(), "stage"), p = run(["plan", "--first", "3"]); assert.equal(p.status, 0, p.stderr); assert.match(p.stdout, /cx75001/); assert.match(p.stdout, /nothing sent/);
  const d = run(["bases", "--dry-run", "--first", "2", "--checkpoint", "x.safetensors", "--server", "http://127.0.0.1:1", "--stage-dir", sd]); assert.equal(d.status, 0, d.stdout + d.stderr);
  assert.equal((d.stdout.match(/DRY-RUN would queue/g) || []).length, 2); assert.ok(!fs.existsSync(sd));
});
test("a server that redirects off the machine is refused; so is a missing checkpoint", { skip: !havePil }, async () => {
  const root = tmp(), m = await mock(root, ["--redirect"]);
  try { const r = run(["check", "--server", "http://127.0.0.1:" + m.port, "--checkpoint", "mock-open-licence.safetensors"]); assert.equal(r.status, 2); assert.match(r.stdout, /redirect/i); } finally { m.p.kill(); }
  const root2 = tmp(), m2 = await mock(root2);
  try {
    const r = run(["check", "--server", "http://127.0.0.1:" + m2.port, "--checkpoint", "not-installed.safetensors"]); assert.equal(r.status, 2); assert.match(r.stdout, /not installed/);
    const ok = run(["check", "--server", "http://127.0.0.1:" + m2.port, "--checkpoint", "mock-open-licence.safetensors"]); assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  } finally { m2.p.kill(); }
});
test("end to end on the mock: bases, approval gate, ages from the uploaded approved base, actual returned filenames, resume, finalize, gate accepts", { skip: !havePil }, async () => {
  const root = tmp(), sd = path.join(root, "stage"), m = await mock(root), S = ["--server", "http://127.0.0.1:" + m.port, "--checkpoint", "mock-open-licence.safetensors", "--stage-dir", sd, "--poll", "0.05", "--first", "2"];
  try {
    let r = run(["bases", ...S]); assert.equal(r.status, 0, r.stdout + r.stderr); assert.equal(posts(root), 2);
    const st = JSON.parse(fs.readFileSync(path.join(sd, "cx75001", "state.json"), "utf8")); assert.equal(st.stages.b.status, "done");
    assert.match(st.stages.b.returned.filename, /^cx75001b_\d{5}_\.png$/, "records the filename the server actually chose"); assert.notEqual(st.stages.b.returned.filename, "cx75001b_00001_.png");
    assert.ok(fs.existsSync(path.join(sd, "cx75001", "raw", "cx75001b.png")));
    r = run(["bases", ...S]); assert.equal(posts(root), 2, "resume does not queue finished stages again"); assert.match(r.stdout, /already done/);
    r = run(["ages", ...S]); assert.match(r.stdout, /skipped: base not approved/); assert.equal(posts(root), 2);
    assert.equal(run(["approve", "cx75001", "cx75002", "--stage-dir", sd]).status, 0);
    r = run(["ages", ...S]); assert.equal(r.status, 0, r.stdout + r.stderr); assert.equal(posts(root), 10);
    assert.ok(fs.existsSync(path.join(root, "input", "cx75001b.png")), "approved base was uploaded to ComfyUI's INPUT folder");
    for (const id of ["cx75001", "cx75002"]) for (const l of "abcde") { const f = path.join(sd, id, "raw", id + l + ".png"); assert.ok(fs.readFileSync(f).subarray(0, 4).toString("hex") === "89504e47", f); }
    r = run(["finalize", ...S, "--out", path.join(root, "webp")]); assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(fs.readdirSync(path.join(root, "webp")).length, 10); assert.ok(fs.existsSync(path.join(sd, "contact", "cx75001.jpg")));
    const rep = path.join(root, "report.json"), em = path.join(root, "entries.json"), g = py([IMPORT, "validate", path.join(root, "webp"), "--identity-qa", "--emit", em, "--report", rep]);
    assert.equal(g.status, 0, g.stdout + g.stderr); const R = JSON.parse(fs.readFileSync(rep, "utf8")); assert.equal(R.accepted, 2); assert.equal(R.libraryAfter, R.libraryBefore + 2);
    r = run(["bases", ...S]); assert.equal(posts(root), 10);
  } finally { m.p.kill(); }
});
test("a base that changes after approval is refused", { skip: !havePil }, async () => {
  const root = tmp(), sd = path.join(root, "stage"), m = await mock(root), S = ["--server", "http://127.0.0.1:" + m.port, "--checkpoint", "mock-open-licence.safetensors", "--stage-dir", sd, "--poll", "0.05", "--first", "1"];
  try {
    assert.equal(run(["bases", ...S]).status, 0); assert.equal(run(["approve", "cx75001", "--stage-dir", sd]).status, 0);
    fs.appendFileSync(path.join(sd, "cx75001", "raw", "cx75001b.png"), Buffer.from([0])); const r = run(["ages", ...S]); assert.equal(r.status, 2); assert.match(r.stdout, /changed after approval/);
    assert.equal(posts(root), 1);
  } finally { m.p.kill(); }
});
test("approve refuses an identity with no finished base; queue validation rejects ids that collide with the shipped library", () => {
  const r = run(["approve", "cx75003", "--stage-dir", path.join(tmp(), "none")]); assert.equal(r.status, 2); assert.match(r.stdout, /no finished b image/);
  const r2 = run(["plan", "--ids", "cast001"]); assert.equal(r2.status, 2);
});
test("identity QA rejects a stage that is a different picture (gate fail-closed)", { skip: !havePil }, () => {
  const d = tmp(), q = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch75/portrait-queue.json"), "utf8")), id = q.identities[7].id;
  const r0 = py(["-c", `
import sys,random
from PIL import Image
d=sys.argv[1];i=sys.argv[2]
def img(k):
    r=random.Random(k);im=Image.new("RGB",(640,800),(r.randint(0,255),)*3);px=im.load()
    for y in range(800):
        for x in range(640): px[x,y]=((x*k+y)%255,(x//(k+3))%255,(y*k)%255) if k%2 else ((x+y*k)%255,)*3
    return im
for si,l in enumerate("abcde"):
    img(si+3 if l!="e" else 40).save(d+"/"+i+l+".webp","WEBP")`, d, id]); assert.equal(r0.status, 0, r0.stderr);
  const without = py([IMPORT, "validate", d]), withQa = py([IMPORT, "validate", d, "--identity-qa"]);
  assert.equal(withQa.status, 2, withQa.stdout); assert.match(withQa.stdout, /differs from base b/); void without;
});
