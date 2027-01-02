"use strict";
// Background pictures: every one is drawn after a named photograph (tools/scenes/photos.json), and the page shows it at the top right, not stretched behind the cards.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const R = path.join(__dirname, ".."), dir = path.join(R, "desktop-preview/assets/scenes"), J = f => JSON.parse(fs.readFileSync(f, "utf8"));
const man = vm.runInNewContext(fs.readFileSync(path.join(dir, "index.js"), "utf8") + ";SCENE_PAINT"), acc = J(path.join(dir, "accuracy.json")).scenes, src = J(path.join(R, "tools/scenes/photos.json")).scenes;
nodeTest("every background picture names its photograph, its page and its rights, and the file is the one that was checked", () => {
  // The wide pictures (back.js) are drawn by wide.js and wide-places.js and compared in accuracy.json, several with a written source instead of a photograph: the next test.
  const old = Object.keys(man).filter(k => !k.startsWith("wide-") && !/^start-(desk|office|street)/.test(k)).sort(); // the desks show no place (accuracy.json says why)
  assert.deepEqual(Object.keys(src).sort(), old);
  assert.deepEqual([...Object.keys(require("../tools/scenes/draw.js").S), ...Object.keys(require("../tools/scenes/wide.js").S).filter(k => k.startsWith("start-") && !/^start-(desk|office|street)/.test(k))].sort(), old, "every picture can be drawn again from code");
  assert.equal(new Set(Object.values(src).map(p => p.id)).size, Object.keys(src).length, "no photograph is used twice");
  for (const [k, p] of Object.entries(src)) {
    assert.match(p.page, new RegExp("^https://www\\.loc\\.gov/item/" + p.id + "/$"), k); assert.ok(p.title.length > 8, k + " title");
    assert.deepEqual([acc[k].links[0], acc[k].photo, acc[k].rights], [p.page, p.file, "No known restrictions on publication."], k);
    const b = fs.readFileSync(path.join(dir, k + ".webp")); assert.equal(crypto.createHash("sha256").update(b).digest("hex"), man[k].sha256, k);
    const big = k.startsWith("start-"); // the pages before the first day stand in the whole window (start-places.js)
    assert.deepEqual([man[k].width, man[k].height], big ? [1920, 1034] : [1600, 900], k); assert.ok(b.length < (big ? 420000 : 120000), k + " is " + b.length);
  }
});
nodeTest("every wide picture is drawn from code, is the file that was checked, and says what it was compared with", () => {
  const keys = Object.keys(man).filter(k => k.startsWith("wide-")), code = fs.readFileSync(path.join(R, "tools/scenes/wide.js"), "utf8") + fs.readFileSync(path.join(R, "tools/scenes/wide-places.js"), "utf8");
  assert.ok(keys.length >= 21, "pictures: " + keys.length);
  for (const k of keys) {
    assert.ok(code.includes(`S["${k}"] =`), k + " can be drawn again"); const b = fs.readFileSync(path.join(dir, k + ".webp"));
    assert.equal(crypto.createHash("sha256").update(b).digest("hex"), man[k].sha256, k); assert.ok(b.length < 400000, k + " is " + b.length);
    if (acc[k].status !== "generic") assert.ok(acc[k].links.length && acc[k].links.every(l => /^https:\/\//.test(l)), k + " has its source");
  }
});
nodeTest("the House chamber picture keeps the black columns, and its flag has 50 stars and 13 stripes", () => {
  const svg = require("../tools/scenes/wide.js").S["wide-address"].s(), n = re => (svg.match(re) || []).length;
  assert.equal(n(/<circle[^>]*r="2\.6" fill="#f3ead2"/g), 50, "stars");
  assert.equal(n(/<rect[^>]*y="48" width="13\.846\d*" height="342" fill="#b43f38"/g), 7, "seven red stripes, with six white between them, make thirteen");
  assert.equal(n(/<rect[^>]*y="60" width="56" height="350" fill="#23252e"/g), 2, "aoc.gov, read 2027-01-01: the columns behind the rostrum are black marble");
});
const { openLauncher } = require("./helpers/launcher");
nodeTest("on every main page one wide picture opens the page, it has loaded, and the Office header does not draw a second one", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const g = await openLauncher(), b = await chromium.launch();
  try {
    const p = await (await b.newContext({ viewport: { width: 1706, height: 919 } })).newPage(); await p.goto(g.url); await p.waitForTimeout(1200);
    await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 7, ix: -40, se: "comp", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: ["edu"], start: "office" }); G.intro = 0; MN.on = 0; G.mm = []; });
    const got = [];
    for (const t of ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]) {
      await p.evaluate(t => { tab = t; G.mm = []; QREP = null; render(); }, t); await p.waitForTimeout(350);
      const r = await p.evaluate(async () => { const m = document.querySelector("main.view"), i = m.querySelector(".office-head>img.scene-paint"), bk = [...m.querySelectorAll(".bk i")].find(e => /wide-/.test(getComputedStyle(e).backgroundImage) && e.getBoundingClientRect().top < 300), q = bk && bk.getBoundingClientRect(), u = bk && getComputedStyle(bk).backgroundImage.match(/url\("([^"]+)"\)/)[1];
        const ok = u ? await new Promise(d => { const x = new Image(); x.onload = () => d(x.naturalWidth); x.onerror = () => d(0); x.src = u; }) : 0;
        return { stage: [...m.querySelectorAll(".bst .bst-pic")].some(e => e.offsetWidth > 150 && e.offsetHeight > 150 && e.querySelector("img,svg")), w: m.clientWidth, old: getComputedStyle(m).backgroundImage, u, ok, pw: q && q.width, twice: i ? getComputedStyle(i).visibility : "hidden" }; });
      got.push(t + ":" + (r.u || "").split("/").pop()); assert.equal(r.twice, "hidden", t); assert.ok(r.u ? r.old === "none" : true, t + " does not keep the older picture under the new one: " + r.old);
      if (!r.u && /scenes\/[a-z-]+\.webp/.test(r.old)) continue; // a page that keeps its older picture: a race for an office in your state
      if (r.stage && !r.u) continue; // a large person stands on the page instead of a place (stage.js)
      assert.ok(r.ok > 1000 && r.pw > r.w * .9, t + " opens on a wide picture: " + JSON.stringify(r));
    }
    console.log(got.join(" ")); assert.ok(new Set(got.map(x => x.split(":")[1])).size >= 10, "the pages do not share one picture: " + got);
  } finally { await b.close(); await g.close(); }
});

nodeTest("every wide picture a page can ask for is in the game, the desk at home included", () => {
  const d = path.join(R, "desktop-preview"), src = fs.readFileSync(path.join(d, "src/back.js"), "utf8");
  const room = /const bkRoom = (.*)/.exec(src)[1], ask = new Set([...room.matchAll(/"([a-z]+)"/g)].map(m => m[1]));
  for (const m of src.matchAll(/(?:bkPlace\(m, ?|BK_WIDE\(|bkRep\()"([a-z]+)"/g)) ask.add(m[1]);
  for (const m of /const BK_STORY = (.*)/.exec(src)[1].matchAll(/, "([a-z]+)"\]/g)) ask.add(m[1]);
  assert.ok(ask.has("home") && ["justice", "economy", "law", "street", "desk"].every(k => ask.has(k)) && ask.size >= 18, "names found: " + [...ask]);
  const gone = [...ask].filter(n => !fs.existsSync(path.join(d, "assets/scenes/wide-" + n + ".webp"))); assert.deepEqual(gone, []);
});
