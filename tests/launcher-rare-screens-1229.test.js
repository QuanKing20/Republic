// Office picker, bill desk, law book, layout settings, rare pop-ups, meetings in small windows and save faults, in the real launcher at 1280x720.
const { test: nodeTest } = require("node:test"); const assert = require("node:assert/strict");
const { openLauncher } = require("./helpers/launcher.js");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { chromium = null; }
const test = (n, f) => nodeTest(n, { skip: chromium ? false : "playwright is not installed", timeout: 110000 }, f);
async function game(fn) {
  const g = await openLauncher(), b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), faults = []; p.on("pageerror", e => faults.push(e.message));
    await p.goto(g.url); await p.waitForFunction(() => typeof newGame === "function" && SB.ready, null, { timeout: 30000 }); await p.waitForTimeout(500);
    await fn(p); assert.deepEqual(faults, []);
  } finally { await b.close(); await g.close(); }
}
const career = p => p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 7, ix: 0, se: "comp", nm: "Walter Haas", age: 45, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; PRO = null; render(); });
const show = (p, t) => p.evaluate(t => { QREP = null; PRO = null; MNU = 0; G.mm = []; tab = t; render(); }, t).then(() => p.waitForTimeout(450));
const top = (p, s) => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(e => e.offsetHeight); return e ? e.getBoundingClientRect().top : null; }, s);
test("the unsaved notice stands in its own row above the page title, never over it", () => game(async p => {
  await career(p); await p.evaluate(() => { SBUnsavedAutosaves.set(G, 1); });
  for (const t of ["State", "Office", "Laws", "News", "Legislature"]) {
    await show(p, t);
    const r = await p.evaluate(() => { const n = [...document.querySelectorAll("#main-content > .c")].find(e => /latest progress is not saved/.test(e.textContent)), h = [...document.querySelectorAll("#main-content h1, #main-content h2")].find(e => e.offsetHeight); return n && h ? { b: n.getBoundingClientRect().bottom, t: h.getBoundingClientRect().top, btn: n.querySelectorAll("button").length } : null; });
    assert.ok(r && r.btn, t + ": the notice shows with its button"); assert.ok(r.b <= r.t + 1, `${t}: notice ends at ${r.b}, title starts at ${r.t}`);
  }
}));
test("Settings: choosing another Chamber layout changes the Chamber, and it stays", () => game(async p => {
  await career(p); await show(p, "Legislature"); const a = await p.evaluate(() => document.querySelector("#main-content").innerHTML.length + "|" + ST.lg);
  await p.evaluate(() => { stSet("lg", 4); }); await show(p, "Legislature"); const b = await p.evaluate(() => [ST.lg, document.querySelector("#main-content").innerHTML.length + "|" + ST.lg]);
  assert.equal(b[0], 4, "the choice was thrown away before"); assert.notEqual(b[1], a); await show(p, "Office"); await show(p, "Legislature"); assert.equal(await p.evaluate(() => ST.lg), 4);
}));
test("Elections: the offices are cards with their rooms, one opens above the race, and Back returns to the campaign", () => game(async p => {
  await career(p); await p.evaluate(() => { for (let i = 0; i < 3; i++) tick(1); QREP = null; }); await show(p, "Elections"); await p.getByRole("button", { name: "Look at another office" }).first().click(); await p.waitForTimeout(400);
  const n = await p.locator("#main-content .cdp-card, #main-content [class*=cdp-] img").count(); assert.ok(n >= 4, "offices with pictures: " + n);
  assert.match(await p.locator("#main-content").innerText(), /Which office do you want in \d{4}\?|Look at another office/);
  const back = p.getByRole("button", { name: "Back to the campaign" }).first(); assert.ok(await back.count()); await back.click(); await p.waitForTimeout(300); assert.equal(await p.getByRole("button", { name: "Back to the campaign" }).count(), 0);
}));
test("Drafting: text the game cannot use is named first, with its reason, above the figures", () => game(async p => {
  await career(p); await show(p, "Draft"); await p.evaluate(() => { TXT = "Spend $5 million on police. Build a moon base."; an(); render(); }); await p.waitForTimeout(400);
  const t = await p.locator(".df-bad").innerText(); assert.match(t, /One sentence cannot be used/); assert.match(t, /moon base/); assert.match(t, /Accept the revised bill/);
  const y = await top(p, ".df-bad"), l = await p.evaluate(() => [...document.querySelectorAll(".doc")].find(e => /Legal review/.test(e.textContent) && !e.matches(".df-bad")).getBoundingClientRect().top); assert.ok(y < l);
}));
test("big moments: a price in a bill's title is never drawn as a vote; a real vote is", () => game(async p => {
  await career(p);
  const bars = async lines => { await p.evaluate(L => { G.mm = []; moment("veto1", "Your bill was vetoed", "A bill", L); render(); }, lines); const n = await p.locator(".mm .mmt-bar").count(), b = (await p.locator(".mm .mmc").boundingBox()); assert.ok(b.y >= 0 && b.y + b.height <= 720, "the card fits the window"); return n; };
  assert.equal(await bars([["Who vetoed it:", "Governor Ruiz returned Build 500 homes over 3 years at $200,000 each unsigned."]]), 0);
  assert.equal(await bars([["The vote it passed by:", "State House 52–47."]]), 1); assert.equal(await bars([["The vote:", "30 to convict, 8 to acquit; two thirds were needed."]]), 1);
  await p.evaluate(() => { G.mm = []; moment("veto2", "Your bill was vetoed", "Build 500 homes over 3 years at $200,000 each", [["What next:", "Try again."]]); render(); });
  const o = await p.evaluate(() => { const a = document.querySelector(".mmh .folio-mark, .mmh .mmh-seal").getBoundingClientRect(), b = document.querySelector(".mmh .kick").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(document.querySelector(".mmh .kick")); const c = r.getBoundingClientRect(); return !(a.right <= c.left || a.left >= c.right || a.bottom <= c.top || a.top >= c.bottom); }); assert.equal(o, false, "the seal covers no words");
}));
test("a save that failed says so and offers both ways out; quiet storage says nothing", () => game(async p => {
  await career(p); await p.evaluate(() => { SVFAIL = "Browser storage is full."; }); await show(p, "Office");
  const t = await p.locator(".sv-fail").innerText(); assert.match(t, /This career was not saved/); assert.match(t, /Export this career/); assert.match(t, /Retry autosave/);
  await p.evaluate(() => { SVFAIL = ""; SB.pending = 0; mnGo("load"); }); await p.waitForTimeout(300); assert.equal(await p.locator("#sb-status").count(), 0);
  await p.evaluate(() => { SB.pending = 1; render(); }); assert.match(await p.locator("#sb-status").innerText(), /Saving your career/); await p.evaluate(() => { SB.pending = 0; });
}));
test("meetings: every answer is in view without scrolling, at 778x745, 1138x613, 1280x720 and 1024x768", () => game(async p => {
  await career(p); await p.evaluate(() => { tab = "Draft"; render(); starterUse(0); an(); DRC = 1; intro(); tab = "Legislature"; const x = G.bills.find(b => b.sp && b.sp.id === 0); G.foc = x.id; CHV = x.ch; render(); });
  for (const [w, h] of [[778, 745], [1138, 613], [1280, 720], [1024, 768]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400);
    const r = await p.evaluate(async () => { const x = G.bills.find(b => b.sp && b.sp.id === 0), cut = []; let n = 0, six = 0, talk0 = 0, hid = 0;
      for (const m of members("SH").filter(m => !m.P).slice(0, 36)) { G.cap = 4; G.met = {}; G.cv = null; talk(m.id, x.id); if (!G.cv) continue;
        // who offers a trade or a hand-over depends on the career, so every sixth meeting gets both, in the game's own long words: five answers beside "leave"
        if (n % 6 === 0 && G.cv.opts.some(o => o.id === "leave")) { const o = G.cv.opts.filter(o => !["tradepress", "handover", "leave"].includes(o.id)).slice(0, 3); while (o.length < 3) o.push({ id: "push", l: "Press for a yes, right now" }); G.cv.opts = [...o, { id: "tradepress", l: `Trade: change their “${x.t}” and back it if they back yours`, n: `To satisfy Chair ${m.nm}: phase it in over three years.` }, { id: "handover", l: `Ask ${m.nm} (${m.p}) to sponsor it`, n: `Then Chair ${m.nm} will hear it. You stay a co-sponsor; the new sponsor gets the credit.` }, { id: "leave", l: "Leave it there" }]; render(); }
        for (const step of [0, 1]) { if (step) { if (!G.cv.opts.some(o => o.id === "counter")) break; cvAct("counter"); } await new Promise(r => setTimeout(r, 40)); n++;
          const bar = document.querySelector("#bar").getBoundingClientRect().top, bs = [...document.querySelectorAll(".meeting-response .cho button")].filter(e => e.offsetHeight); if (bs.length >= 5) six++; const tr = document.querySelector(".mt2 .meeting-transcript"); if (!step && tr && bs.length >= 4) { talk0++; if (tr.scrollHeight > tr.clientHeight + 4) hid++; } const low = Math.max(...bs.map(e => e.getBoundingClientRect().bottom)); if (low > bar + 1) cut.push([m.nm, step, bs.length, Math.round(low - bar)]); const pic = document.querySelector(".mt2 .meeting-portrait").getBoundingClientRect(); if (!step && pic.width && pic.height < pic.width * .6) cut.push([m.nm, "the portrait shows only half a face", Math.round(pic.width), Math.round(pic.height)]); } cvAct("leave"); }
      return { n, six, cut, talk0, hid }; });
    assert.ok(r.n >= 30 && r.six >= 1, `measured ${r.n} meetings, ${r.six} with five or more answers`); assert.deepEqual(r.cut, [], `${w}x${h}: answers under the bottom bar`); assert.ok(r.talk0 >= 3 && r.hid === 0, `${w}x${h}: what the other person said is cut in ${r.hid} of ${r.talk0} meetings`);
  }
}));
test("a co-sponsor's yes leaves the page where it was and the keyboard on the list, not at the top", () => game(async p => {
  await career(p); await p.evaluate(() => { tab = "Draft"; render(); starterUse(0); an(); DRC = 1; intro(); tab = "Legislature"; const x = G.bills.find(b => b.sp && b.sp.id === 0); G.foc = x.id; CHV = x.ch; for (const m of members("SH")) m.rel = 60; render(); });
  await p.waitForTimeout(500); const ask = p.locator("#main-content button[onclick^=cosAsk]:visible").first(); await ask.scrollIntoViewIfNeeded(); await p.waitForTimeout(150);
  // at this width the co-sponsors stand in one row under both vote columns; on the right alone they left the left half empty
  const box = await p.evaluate(() => { const r = e => e.getBoundingClientRect(), c = [...document.querySelectorAll(".ch70-work .cmp>.cmp-col")].map(r), o = r(document.querySelector(".cmp-co")), w = r(document.querySelector(".ch70-work .cmp")); return { n: c.length, wide: o.width / w.width, below: c.slice(0, -1).every(x => x.bottom <= o.top + 1), names: [...document.querySelectorAll(".cmp-co .lnk")].map(e => e.getClientRects().length) }; });
  assert.ok(box.n >= 2 /* the middle column lists undecided members, and a warm committee has none */ && box.wide > .98 && box.below, JSON.stringify(box)); assert.ok(box.names.length && box.names.every(n => n === 1), "names on one line");
  const at = () => p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return { y: appMain().scrollTop, cos: (G.bills.find(b => b.sp && b.sp.id === 0).cos || []).length, list: a.matches(".cos-list"), tag: a.tagName + "#" + a.id, seen: r.bottom > 0 && r.top < innerHeight }; });
  const a = await at(); await ask.click(); await p.waitForTimeout(800); const b = await at();
  assert.equal(b.cos, a.cos + 1, "they signed"); assert.ok(Math.abs(b.y - a.y) < 60, `the page moved from ${a.y} to ${b.y}`); assert.ok(b.list && b.seen, "the keyboard is at " + b.tag);
}));
test("Elections at 1280x720: every campaign plan and its button are in view, and low recognition is explained", () => game(async p => {
  await career(p); await p.evaluate(() => { for (let i = 0; i < 6; i++) { tick(1); if (G.en) enClose(); } cs(G.camp, G.me).nid = 8; /* a sitting member starts far better known; this checks the words for one who is not */ }); await show(p, "Elections"); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const b = [...document.querySelectorAll("#main-content button")].filter(e => /^Choose this plan/.test(e.innerText)); return { n: b.length, low: Math.max(...b.map(e => e.getBoundingClientRect().bottom)), bar: document.querySelector("#bar").getBoundingClientRect().top, t: (document.querySelectorAll("#main-content details").forEach(d => { d.open = true; }), document.querySelector("#main-content").innerText), map: document.querySelector(".trail-map .trail-label [data-t]").dataset.t }; });
  assert.ok(r.n >= 3 && r.low <= r.bar, `buttons end at ${r.low}, the bar starts at ${r.bar}`); assert.match(r.t, /8% of voters know your name/); assert.match(r.map, /Your ground game: volunteers and organizers who .* bring your voters out/);
}));
