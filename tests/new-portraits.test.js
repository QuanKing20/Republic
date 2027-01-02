"use strict";
// The new angular portraits (docs/research/new-portraits.md) are the portraits of the game: everybody at the right age, true labels, older careers keep their people,
// the original paintings stay behind a setting, and the campaign posters are gone.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { runtime, ROOT } = require("./lib/desktop-runtime.js"), flags = require("../tools/casting/flags.js"), { read, text } = require("../tools/new-portraits/index.js");
const dir = path.join(ROOT, "assets/portraits-new"), { labels: people, judges, retired } = read(), ids = Object.keys(people);
const start = (pid = "cast302") => { const run = runtime(ROOT, flags); run(`render=()=>{};startFresh();MN.on=1;ngPid('${pid}');NG.nm='Marcus Reyes Jr.';NG.age=44`); return run; };

test("the game ships exactly the 1,852 approved pictures, and 99 made from the paintings of retired people", () => {
  assert.equal(ids.length, 256); assert.equal(judges.length, 15); assert.equal(fs.readFileSync(path.join(dir, "index.js"), "utf8"), text());
  const files = fs.readdirSync(dir).filter(f => f.endsWith(".webp")).sort(), out = new Set(retired), digest = crypto.createHash("sha256");
  assert.equal(files.length, 256 * 7 + 15 * 4 + 13 * 7 + 2 * 4);
  for (const f of files) {
    const b = fs.readFileSync(path.join(dir, f)), at = b.indexOf("VP8 ") + 14, h = crypto.createHash("sha256").update(b).digest("hex");
    assert.deepEqual([b.readUInt16LE(at) & 0x3fff, b.readUInt16LE(at + 2) & 0x3fff], [768, 960], f);
    if (!out.has(f.slice(0, -6))) digest.update(f + " " + h + "\n");
  }
  // Sorted name and SHA-256 of every approved master (newest batch of each person) after WebP quality 90, method 6.
  assert.equal(digest.digest("hex"), "3fc43a10e6deb3e381bcb974a55a83b27ef410b2f992bdbabe9929e89332c7eb");
  const run = start(); assert.deepEqual(JSON.parse(run("JSON.stringify([...PF_OUT,...courtRetired].sort())")), retired);
});

test("everybody in the library and on the bench has a new picture at every age, and no poster is left in the game", () => {
  const run = start(), src = JSON.parse(run("JSON.stringify([...PFL,...courtPortraits.values()].flatMap(e=>[22,30,40,50,60,70,80].map(a=>/src=\"([^\"]+)\"/.exec(pfThumb(e,a,640))[1])))"));
  assert.equal(src.length, (269 + 17) * 7); for (const f of src) assert.ok(f.startsWith("assets/portraits-new/") && fs.existsSync(path.join(ROOT, f)), f);
  for (const id of ids) assert.deepEqual(JSON.parse(run(`JSON.stringify([22,30,40,50,60,70,80].map(a=>pfBand(a,pfKnown('${id}'))))`)).join(""), people[id].ages, id);
  assert.ok(!fs.existsSync(path.join(ROOT, "assets/posters")) && !fs.existsSync(path.join(ROOT, "assets/judges/posters")));
  for (const f of fs.readdirSync(path.join(ROOT, "src"))) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "src", f), "utf8"), /assets\/posters/, f);
});

test("Settings switches to the original paintings and back; an earlier choice of paintings starts with the new portraits", () => {
  const run = start(), one = () => run("pfThumb(pfKnown('cast302'),44,640)");
  assert.match(one(), /portraits-new\/cast302/); run("ST.pst='paint'"); assert.match(one(), /portraits-new\/cast302/);
  run("ST.pst='old'"); assert.match(one(), /assets\/portraits\/cast302/); assert.equal(run("naHas('bench0008')"), false); run("ST.pst='new'"); assert.match(one(), /portraits-new\/cast302/);
  assert.match(run("setH()"), /New portraits<\/option><option value="old"/); assert.doesNotMatch(run("setH()"), /poster/i);
});

test("the words and the filters say what the new drawing shows", () => {
  const run = start(), say = (i, a) => run(`cwDesc(pfKnown('${i}'),${a})`);
  assert.equal(say("cast169", 40), "Medium-length dark hair, glasses");
  assert.equal(say("cast080", 40), "Short dark hair"); // the painting has a beard, the drawing does not
  assert.equal(say("cast028", 80), "Curly white hair, facial hair");
  assert.equal(say("c102_18", 80), "White hair in braids or locs, glasses");
  const listed = f => JSON.parse(run(`JSON.stringify(pfList({...PFF_DEF(),${f}}).map(e=>e.i))`));
  const beards = listed("fh:1"), specs = listed("gl:1");
  for (const id of ids) { assert.equal(beards.includes(id), people[id].f !== null && people[id].f <= 44, id); assert.equal(specs.includes(id), !!people[id].g, id); }
});

test("Politics shows three signs in three colors, never one face three times, and the name plate takes the party color", () => {
  const run = start(); run("MN.step=2");
  const h = run("pzPolitics()"); assert.equal((h.match(/class="pz-yard pz-far"/g) || []).length, 3); assert.ok(!/pz-pface"><img/.test(h));
  assert.equal((h.match(/>Reyes<\/text>/g) || []).length, 6, "the family name without Jr., on the large and the small sign");
  assert.match(run("prPersonH(2)"), /class="pr-plate" data-pp="U"/); run("NG.paOk=1;NG.pa='R'"); assert.match(run("prPersonH(2)"), /class="pr-plate" data-pp="R"/);
  run("NG.nm='A <b>'"); assert.match(run("pzSign()"), /&lt;b&gt;<\/text>/);
});

test("older careers open with everybody's own face, drawn anew, retired people included", () => {
  const fx = path.join(__dirname, "fixtures/casting"), zlib = require("node:zlib");
  for (const n of ["oh-40q", "tx-80q"]) {
    const run = runtime(ROOT, flags), want = JSON.parse(fs.readFileSync(path.join(fx, n + ".faces.json"), "utf8")).faces;
    run("render=()=>{}"); assert.equal(run("!!loadText(__qaData)", zlib.gunzipSync(fs.readFileSync(path.join(fx, n + ".save.gz"))).toString()), true);
    const got = JSON.parse(run("JSON.stringify(Object.fromEntries(__qaData.map(i=>[i,(pfPick(who(+i))||{}).i])))", Object.keys(want))); assert.deepEqual(got, want);
    const src = JSON.parse(run("JSON.stringify(__qaData.map(i=>pfImg(who(+i),60,'')))", Object.keys(want))); assert.ok(src.filter(Boolean).length > 40 && src.every(h => !h || h.includes("assets/portraits-new/")), n);
    const id = Object.keys(want)[0]; run(`G.pf={...G.pf,[${id}]:'studio0015'}`); assert.match(run(`pfImg(who(${id}),60,'')`), /portraits-new\/studio0015/);
  }
});

test("a new picture that does not load falls back to the same person's painting", () => {
  const run = start();
  assert.equal(run('(()=>{const a={src:"assets/portraits-new/cast302b.webp",width:"640"},i={parentNode:1,dataset:{},style:{setProperty(){}},getAttribute:k=>a[k],set src(v){a.src=v}};pfRecover(i);return a.src})()'), "assets/portraits/cast302b.webp");
});

test("the portrait wall filters match the approved glasses, hair, skin and facial hair", () => {
  const run = start();
  const listed = (id, filter) => run(`pfList({...PFF_DEF(),${filter}}).some(e=>e.i==='${id}')`);
  for (const id of ["studio2003","studio2042"]) assert.ok(listed(id,"gl:1"));
  assert.ok(listed("pilot3009","h:'R'"));
  assert.ok(listed("studio0001","h:'C'"));
  assert.ok(listed("studio2017","sk:'d'"));
  run("NG.age=22");
  for (const id of ["c102_32","cast272","civic4201","c102_08"]) assert.ok(listed(id,"fh:1"), id);
  for (const id of ["cast220","cast242"]) {
    run("NG.age=22");
    assert.ok(!listed(id,"fh:1"));
    run("NG.age=30");
    assert.ok(listed(id,"fh:1"));
  }
});

test("a zip that cannot start on a PC without Node is refused", () => {
  const { missingRuntime } = require("../tools/qa/check-zip.js"), out = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "zip-"));
  assert.equal(missingRuntime(out).length, 1); fs.mkdirSync(path.join(out, "runtime")); fs.writeFileSync(path.join(out, "runtime/node.exe"), Buffer.alloc(2e6)); assert.deepEqual(missingRuntime(out), []);
  fs.rmSync(out, { recursive: true });
});

test("on election night both nominees for President have a portrait, also for a player who is not in politics yet", () => {
  const run = runtime(ROOT, flags); run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:21,start:"citizen",age:44,se:"comp",nm:"Marcus Reyes"});MN.on=0');
  for (let i = 0; i < 12 && !run("!!G.en&&G.en.k==='pres'"); i++) { run("if(G.en){enSkip();enClose()}nq(1);if(ADV)advGo()"); }
  assert.equal(run("G.en.k"), "pres"); assert.equal(run("[G.en.D,G.en.R].every(n=>pfImg(cpNamed(n),72,'')?.includes('portraits-new/'))"), true);
});

test("every label is one the face menu has a button for, and the two that were wrong are right", () => {
  const run = start(), hair = JSON.parse(run("JSON.stringify(Object.keys(CW_HAIR))")).filter(k => k >= "A" && k <= "Z"), skin = JSON.parse(run("JSON.stringify(CW_SKIN.map(x=>x[0]))"));
  for (const id of ids) { const h = people[id].h; assert.ok(h.length === 3 && hair.includes(h[0]) && skin.includes(h[1]) && "krb".includes(h[2]), id + " " + h); }
  run("pfClear();pfFilter('gl',1)"); assert.equal(run("pfList().some(e=>e.i==='civic4203')"), true);
  run("pfClear();pfFilter('sk','l')"); assert.equal(run("pfList().some(e=>e.i==='studio2004')"), true);
});
