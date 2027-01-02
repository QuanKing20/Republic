"use strict";
// Verify the extracted single-folder Chamber Foundation V5 copy itself without a server.
const assert = require("assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const root = path.resolve(process.argv[2]), m = JSON.parse(fs.readFileSync(path.join(root, "MANIFEST.json")));
assert.equal(m.schema, "federalis-graphics-comparison-v5");
assert.match(m.revision, /^[0-9a-f]{40}$/);
for (const [k, v] of [["286", "d8ba303724e1a4ecb9200b8ad5a18474b6da8274"], ["266", "9c2b61e0a7c558863b8dfaa62545a84e3a303156"], ["283", "aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df"], ["281", "c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96"], ["284", "79e732ca06a77dc5ec2020216ad8f72ecd5db10e"], ["285", "f0adfc9834b11cdc342d61ab4e2223da0193254e"], ["287", "529e9109adaa7ffd057e1694889d9330bdd1f69c"], ["289", "839fbfa1567f5dee7275219ed57f3c6d14489b67"]]) assert.equal(m.inputs.pins[k], v, "pin " + k);
assert.equal(m.inputs.securityClosure.pr, 284); assert.equal(m.inputs.securityClosure.status, "integrated_on_branch");
assert.deepEqual(m.inputs.securityClosure.files, ["tests/courts-judicial-classification.test.js", "tests/desktop-security-closure.test.js", "tools/qa/save/old-save.js"]);
assert.equal(m.inputs.carryFix.pr, 285); assert.equal(m.inputs.carryFix.status, "integrated_on_branch"); assert.equal(m.inputs.carryFix.file, "src/screens.js");
assert.equal(m.inputs.openingC.commit, "9c2b61e0a7c558863b8dfaa62545a84e3a303156"); assert.equal(m.inputs.openingC.status, "approved_artistic_reference");
assert.equal(m.inputs.lanes.schema, "federalis.chamber-lanes/1");
assert.equal(m.inputs.lanes.theme.status, "integrated_in_preview"); assert.equal(m.inputs.lanes.art.status, "integrated_in_preview");
assert.equal(m.inputs.lanes.theme.pr, 287); assert.equal(m.inputs.lanes.art.pr, 289);
assert.equal(m.inputs.chamber01Integration.pr, 287); assert.equal(m.inputs.chamber01Integration.status, "integrated_in_preview");
assert.equal(m.inputs.chamber02Integration.pr, 289); assert.equal(m.inputs.chamber02Integration.status, "integrated_in_preview");
assert.deepEqual(m.inputs.chamber01Integration.transferred, ["src/chamber01.css"]);
assert.deepEqual(m.inputs.chamber02Integration.transferred, ["src/chamber-art.css", "src/chamber-art.js"]);
assert.ok(m.sha256["Game/src/chamber01.css"] && m.sha256["Game/src/chamber-art.css"] && m.sha256["Game/src/chamber-art.js"], "Chamber lane transfers present");
assert.equal(m.inputs.lanes.theme.imported, undefined); assert.equal(m.inputs.lanes.art.imported, undefined);
assert.equal(m.inputs.adapterBoundary.schema, "federalis.chamber-adapter/1");
assert.deepEqual(m.inputs.adapterBoundary.viewSlots, ["office", "elections", "press", "poll", "legislature", "executive", "night"]);
assert.equal(m.inputs.namespace.preview, "federalis.compare09.");
assert.deepEqual(m.inputs.namespace.previousPreviews, ["federalis.compare08.", "federalis.compare07.", "federalis.compare06.", "federalis.compare05."]);
for (const [k, hash] of Object.entries(m.sha256)) {
 const bytes = fs.readFileSync(path.join(root, k));
 assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), hash, k);
 assert(!k.toLowerCase().endsWith(".zip") && bytes.subarray(0, 4).toString("hex") !== "504b0304", k);
}
assert.equal(m.payloadFiles, Object.keys(m.sha256).length + 1);
assert(-1 === Object.keys(m.sha256).findIndex(k => /old-save\.js|courts-judicial-classification|desktop-security-closure\.test/.test(k)), "host tooling is excluded");
assert.ok(m.sha256["Game/src/nightview.js"] && m.sha256["Game/src/night.css"], "Night runtime present");
assert.ok(m.sha256["Game/src/chamber-adapter.js"] && m.sha256["Game/src/chamber-foundation.css"] && m.sha256["Game/src/chamber-lanes.js"], "Chamber adapter/theme present");
assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "Game/src/opening.css"))).digest("hex"), m.inputs.openingC.files["opening.css"].sha256, "Opening C opening.css");
assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "Game/src/opening.js"))).digest("hex"), m.inputs.openingC.files["opening.js"].previewSha256, "Opening C preview dispatcher opening.js");
assert.equal(m.inputs.openingC.files["opening.js"].sha256, "c4eb1a9d302a2e99a1537a9a8564ab2ca04a6793ec29fc44d157930cac0acb30", "Opening C source opening.js pin");
assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "Game/assets/scenes/legislative-chamber.webp"))).digest("hex"), m.inputs.openingC.files["legislative-chamber.webp"].sha256, "Opening C plate");
const presets = ["original", "ink", "studio", "dusk"], scenes = ["title", "office", "elections", "press", "poll", "executive", "legislature", "night"];
for (const w of ["1280", "1440"]) {
 for (const p of presets) for (const s of scenes) assert.ok(m.sha256[`Screens/${w}-${p}-${s}.jpg`], `${w}-${p}-${s}`);
 for (const s of scenes) assert.ok(m.sha256[`Screens/${w}-foundation-${s}.jpg`], `${w}-foundation-${s}`);
 for (const l of ["original", "M1", "M2", "A", "B"]) assert.ok(m.sha256[`Screens/${w}-leg-${l}.jpg`], `${w}-leg-${l}`);
 for (const e of ["original", "a", "b"]) assert.ok(m.sha256[`Screens/${w}-exec-${e}.jpg`], `${w}-exec-${e}`);
 for (const n of ["original", "a", "b"]) assert.ok(m.sha256[`Screens/${w}-night-${n}.jpg`], `${w}-night-${n}`);
 for (const c of ["chamber-a-office", "chamber-b-office"]) assert.ok(m.sha256[`Screens/${w}-${c}.jpg`], `${w}-${c}`);
 for (const c of ["elections-D", "elections-E", "press-C", "press-D", "poll-C", "poll-D"]) assert.ok(m.sha256[`Screens/${w}-${c}.jpg`], `${w}-${c}`);
}
const { runToNight } = require("./election-night-fixtures.js");
const nightSave = runToNight(1, "OH", "D", "ush", "strong").save;
(async () => {
 const b = await require("playwright").chromium.launch({ args: ["--disable-gpu"] });
 try {
  const p = await b.newPage({ offline: true, viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(20000);
  const errors = [];
  p.on("pageerror", e => errors.push(e.message)); p.on("console", e => { if (e.type() === "error") errors.push(e.text()); });
  p.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  const file = pathToFileURL(path.join(root, m.entry)).href;
  const game = pathToFileURL(path.join(root, "Game/index.html")).href;
  await p.goto(file);
  for (const size of ["1440", "1280"]) for (const scene of scenes) {
   await p.selectOption("#size", size); await p.selectOption("#scene", scene);
   assert(await p.evaluate(async () => {
    const groups = ["#presets .shot img", "#found-grid .shot img", "#leg-grid .shot img", "#exec-grid .shot img", "#night-grid .shot img", "#chamber01-grid .shot img", "#chamber02-grid .shot img"];
    const counts = [];
    for (const g of groups) { const imgs = [...document.querySelectorAll(g)]; await Promise.all(imgs.map(i => i.decode())); counts.push(imgs.length); }
    return JSON.stringify(counts) === JSON.stringify([4, 1, 5, 3, 3, 2, 6]) && document.body.scrollWidth <= innerWidth;
   }), `gallery ${size} ${scene}`);
  }
  await p.locator(".shot").first().click(); await p.keyboard.press("ArrowRight");
  assert.equal(await p.locator("dialog[open]").count(), 1, "lightbox opens"); await p.keyboard.press("Escape");
  assert.equal(await p.locator("dialog[open]").count(), 0, "Escape closes the lightbox");
  assert.equal(await p.locator("a.primary").count(), 1);
  assert.equal(await p.locator("a[data-look]").count(), 4); assert.equal(await p.locator("a[data-foundation]").count(), 1);
  assert.equal(await p.locator("a[data-leg]").count(), 5); assert.equal(await p.locator("a[data-exec]").count(), 3); assert.equal(await p.locator("a[data-night]").count(), 3);
  assert.equal(await p.locator("a[data-chamber01]").count(), 2); assert.equal(await p.locator("a[data-chamber02]").count(), 6);
  for (const key of presets) {
   await p.goto(file); await p.locator(`a[data-look="${key}"]`).click(); await p.waitForURL(new RegExp("look=" + key));
   assert(await p.evaluate(k => MN.on && Preview.fields.every((f, i) => Preview[f] === Preview.presets[k][i]) && Preview.fields.length === 8, key), `preset ${key}`);
   if (key === "original") assert(await p.evaluate(() => !document.documentElement.hasAttribute("data-ch-theme") && Chamber.status().theme === null), "original removes foundation theme");
   else assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch-theme") === "foundation" && Chamber.status().theme === "foundation" && window.__NIGHT_VARIANT__ === (Preview.night === "original" ? "" : Preview.night)), `preset ${key} foundation`);
   await p.keyboard.press("Alt+g"); await p.click('#designs [value="original"]'); await p.click('#designs [value="apply"]');
   assert(await p.locator(".mn-title").isVisible(), `${key} original switch`);
   assert(await p.evaluate(() => !document.documentElement.hasAttribute("data-ch-theme") && Chamber.status().theme === null));
   await p.click(".baseline-look"); await p.click('#designs [value="dusk"]'); await p.click('#designs [value="apply"]');
   assert(await p.locator(".op-C").isVisible(), `${key} dusk switch`); assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch-theme") === "foundation"));
  }
  await p.goto(file); await p.locator('a[data-foundation="foundation"]').click(); await p.waitForURL(/theme=foundation/);
  assert(await p.evaluate(() => Preview.theme === "foundation" && Chamber.status().theme === "foundation"), "foundation link applies foundation");
  // Opening C preserved: exactly the approved plate and unmodified tokens with the foundation theme active.
  await p.goto(game + "?look=dusk");
  const opening = await p.evaluate(() => {
   const el = document.querySelector(".op-C"), h = document.querySelector(".op-C h1");
   const read = () => { const c = getComputedStyle(el), hc = getComputedStyle(h); return { plate: /legislative-chamber\.webp/.test(c.backgroundImage), color: c.color, hColor: hc.color, hFont: hc.fontFamily, theme: document.documentElement.getAttribute("data-ch-theme") }; };
   const a = read(); document.documentElement.removeAttribute("data-ch-theme"); const clean = read(); document.documentElement.setAttribute("data-ch-theme", "foundation"); const back = read();
   return { opC: !!el, a, clean, back, same: JSON.stringify(a.plate) === JSON.stringify(clean.plate) && a.color === clean.color && a.hColor === clean.hColor && a.hFont === clean.hFont && JSON.stringify([a.color, a.hColor, a.hFont]) === JSON.stringify([back.color, back.hColor, back.hFont]) };
  });
  assert.equal(opening.opC, true); assert.equal(opening.a.plate, true, "Opening C uses the approved legislative-chamber.webp"); assert.equal(opening.same, true, "Opening C unchanged by foundation tokens");
  const openingCh = await p.evaluate(() => { const read = () => { const el = document.querySelector(".op-C"), h = document.querySelector(".op-C h1"); const c = getComputedStyle(el), hc = getComputedStyle(h); return { plate: /legislative-chamber\.webp/.test(c.backgroundImage), color: c.color, hColor: hc.color, hFont: hc.fontFamily }; }; const a = read(); const out = []; for (const th of ["chamber-a", "chamber-b"]) { document.documentElement.setAttribute("data-ch-theme", "foundation"); Preview.theme = th; render(); out.push({ same: JSON.stringify(read()) === JSON.stringify(a), body: document.body.classList.contains("chm"), chm: document.body.getAttribute("data-chm") }); } Preview.theme = "foundation"; render(); return out; });
  assert(openingCh.every(x => x.same && x.body), "Opening C unchanged under Chamber 01 themes"); assert.equal(openingCh[0].chm, "a"); assert.equal(openingCh[1].chm, "b");
  // Live theme switch through the real Designs dialog.
  await p.keyboard.press("Alt+g");
  assert.match(await p.locator("#lanes-note").innerText(), /Shared theme:.*integrated in this preview \(PR #287\)/);
  assert.match(await p.locator("#lanes-note").innerText(), /Scene art:.*integrated in this preview \(PR #289\)/);
  await p.locator('#designs [name="theme"]').selectOption("original"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => !document.documentElement.hasAttribute("data-ch-theme") && Chamber.status().theme === null), "dialog removes theme");
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="theme"]').selectOption("foundation"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => document.documentElement.getAttribute("data-ch-theme") === "foundation" && Chamber.status().theme === "foundation"), "dialog applies theme");
  // Real carry decision click in the extracted game.
  await p.evaluate(() => {
   newGame({ st: "OH", pt: "D", sd: 41, ix: -40, se: "comp", nm: "Carry Check", start: "office" });
   G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; G.inbox = []; MN.on = 0;
   const b = mkB("Carrier Test Act", [{ t: "sp", k: "inf", d: 40, o: 1 }], { id: 0, p: G.me.p }, h0(), G.bid++);
   fileBill(b, "SH", false); b.org = "SH"; b.ch = "SS"; b.st = "committee"; carryPick(b, "SS"); tab = "Office"; render();
  });
  const carryBtn = p.locator('.office-desk button[onclick^="inboxAct("]').filter({ hasText: /Keep / }).first();
  assert.equal(await carryBtn.count(), 1, "carry decision visible in extracted build");
  await carryBtn.click();
  assert(await p.evaluate(() => { const it = G.inbox.find(i => i.k === "carry" && i.st === "done"); return !!it && /will carry it in the State Senate/.test(it.res); }), "carry decision resolves through the real control");
  // Transferred Chamber 01 Office themes: adapter mounts body.chm/data-chm, save untouched, reversible to Original.
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Dana Whitfield", start: "office" }); G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Office"; Preview.theme = "chamber-a"; render(); });
  for (const th of ["chamber-a", "chamber-b"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="theme"]').selectOption(th); await p.click('#designs [value="apply"]');
   const got = await p.evaluate(() => ({ theme: Chamber.status().theme, attr: document.documentElement.getAttribute("data-ch-theme"), body: document.body.classList.contains("chm"), chm: document.body.getAttribute("data-chm"), office: !!document.querySelector(".view[data-screen=Office] .office-head"), proto: document.documentElement.classList.contains("proto") || document.documentElement.classList.contains("proto-a") || document.documentElement.classList.contains("proto-b") }));
   assert.equal(got.theme, th); assert.equal(got.attr, th); assert.equal(got.body, true); assert.equal(got.chm, th === "chamber-a" ? "a" : "b"); assert.equal(got.office, true, "Chamber 01 Office renders " + th); assert.equal(got.proto, false, "Chamber 01 suppresses older proto shell classes");
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="theme"]').selectOption("original"); await p.click('#designs [value="apply"]');
  assert(await p.evaluate(() => Chamber.status().theme === null && !document.body.classList.contains("chm") && document.body.getAttribute("data-chm") === null && !document.documentElement.hasAttribute("data-ch-theme") && (Preview.shell === "original" || document.documentElement.classList.contains("proto"))), "Original removes Chamber 01 attributes and restores the proto shell");
  // Transferred Chamber 02 Elections D/E and Press/Poll C/D: shape, Real Poll interaction, no body class leakage, save untouched.
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 21, ix: -40, start: "citizen", pri: ["edu", "hlt"], se: "comp" }); G.intro = 0; MN.on = 0; G.me.gr.sig = grSigNeed() + 50; G.cash = 60; setRun("seat"); G.cap = 4; tab = "Elections"; Preview.elections = "D"; Preview.press = "original"; render(); });
  await p.evaluate(() => { window.__s0 = saveText(); });
  for (const mode of ["D", "E"]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="elections"]').selectOption(mode); await p.click('#designs [value="apply"]');
   const info = await p.evaluate(() => ({ console: !!document.querySelector(".ca-el.ca-el-console"), folio: !!document.querySelector(".ca-el.ca-el-folio"), save: saveText() === window.__s0 }));
   assert.equal(info.console, mode === "D", "Elections " + mode + " console shape"); assert.equal(info.folio, mode === "E", "Elections " + mode + " folio shape"); assert.equal(info.save, true, "Elections " + mode + " save untouched");
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="elections"]').selectOption("original"); await p.click('#designs [value="apply"]'); await p.locator('.rail [aria-label="Press"]').click();
  for (const [mode, plate] of [["C", true], ["D", false]]) {
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="press"]').selectOption(mode); await p.click('#designs [value="apply"]');
   const info = await p.evaluate(() => ({ press: !!document.querySelector(".ca-press"), plate: !!document.querySelector(".ca-plate-img"), save: saveText() === window.__s0 }));
   assert(info.press, "Press " + mode + " mounted"); assert.equal(info.plate, plate, "Press " + mode + " plate policy"); assert.equal(info.save, true);
   await p.locator('[data-ca="poll"]').first().click();
   assert(await p.evaluate(() => !!document.querySelector(".ca-press") && !!document.querySelector(".ca-poll-grid") && saveText() === window.__s0), "Poll " + mode + " mounted");
  }
  await p.keyboard.press("Alt+g"); await p.locator('#designs [name="press"]').selectOption("original"); await p.click('#designs [value="apply"]');
  // Extracted Legislature/Executive/Night design links and live switches.
  for (const leg of ["original", "M1", "M2", "A", "B"]) {
   await p.goto(file); await p.locator(`a[data-leg="${leg}"]`).click(); await p.waitForURL(new RegExp("leg=" + leg));
   assert.equal(await p.evaluate(() => Preview.legislature), leg);
   await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Extract Check", age: 36, app: lkRand(42, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Legislature"; CHV = "SH"; HM = "party"; render(); });
   const info = await p.evaluate(() => { const v = document.querySelector("main.view"); return { lgx: v.querySelector(".lgx")?.getAttribute("data-lg") || null, m1: !!v.querySelector(".lgs-M1"), m2: !!v.querySelector(".lgs-M2"), tabs: v.querySelectorAll(".tabs").length, seats: v.querySelectorAll("g.seat").length }; });
   if (leg === "original") assert(info.tabs === 1 && !info.lgx && !info.m1 && !info.m2); if (leg === "M1") assert(info.m1 && !info.m2 && !info.lgx); if (leg === "M2") assert(info.m2 && !info.m1 && !info.lgx); if (leg === "A") assert.equal(info.lgx, "institutional"); if (leg === "B") assert.equal(info.lgx, "operations");
   assert.equal(info.seats, 99, `${leg} seats`);
  }
  for (const ex of ["original", "a", "b"]) {
   await p.goto(file); await p.locator(`a[data-exec="${ex}"]`).click(); await p.waitForURL(new RegExp("executive=" + ex));
   assert.equal(await p.evaluate(() => Preview.executive), ex);
   await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; for (let i = 0; i < 13; i++) tick(1); G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 4; MN.on = 0; tab = "Executive"; render(); });
   const info = await p.evaluate(() => { const v = document.querySelector("main.view"); return { xg: v.querySelector(".xg")?.getAttribute("data-xg") || null, a: !!v.querySelector(".xg-a"), b: !!v.querySelector(".xg-b"), hero: v.querySelectorAll(".xhero").length, stexg: ST.exg }; });
   if (ex === "original") assert(!info.xg && !info.a && !info.b && info.hero >= 1); if (ex === "a") assert(info.a && !info.b && info.xg === "a" && info.hero === 1 && info.stexg === "a"); if (ex === "b") assert(info.b && !info.a && info.xg === "b" && info.hero === 1 && info.stexg === "b");
  }
  for (const key of ["original", "a", "b"]) {
   await p.goto(file); await p.locator(`a[data-night="${key}"]`).click(); await p.waitForURL(new RegExp("night=" + (key === "original" ? "original" : key.toUpperCase())));
   const expect = key === "original" ? "original" : key.toUpperCase(); assert.equal(await p.evaluate(() => Preview.night), expect);
   await p.evaluate(t => { const r0 = render; render = function () {}; try { if (!loadText(t)) throw Error("night fixture"); G.en.seen = 0; G.en.t = 99; tab = "Elections"; MN.on = 0; } finally { render = r0; } render(); if (typeof ENT !== "undefined" && ENT) { clearInterval(ENT); ENT = null; } }, nightSave);
   const info = await p.evaluate(() => ({ variant: document.querySelector(".night")?.getAttribute("data-night-variant") || null, shipped: !!document.querySelector(".night.broadcast-night"), done: !!document.querySelector(".night .broadcast-result button"), text: document.querySelector(".night")?.textContent || "" }));
   if (key === "original") { assert.equal(info.variant, null); assert.ok(info.shipped); } else { assert.equal(info.variant, key.toUpperCase()); assert.ok(!info.shipped); assert.ok(info.text.includes("wins")); }
   assert.ok(info.done, "Night Continue present");
   await p.keyboard.press("Alt+g"); await p.locator('#designs [name="night"]').selectOption(key === "a" ? "B" : "A"); await p.click('#designs [value="apply"]');
   assert.equal(await p.evaluate(() => document.querySelector(".night")?.getAttribute("data-night-variant") || null), key === "a" ? "B" : "A", "dialog applies Election night change in place");
  }
  assert.deepEqual(errors, [], "errors: " + errors.slice(0, 4).join(" | "));
  console.log(m.revision, Object.keys(m.sha256).length, "hashes, 118 images, 4 presets + foundation, Opening C lock, integrated Chamber 01/02 lanes, theme reversibility, carry click, live switches OK");
 } finally { await b.close(); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
