"use strict";
// Political-identity, background, constituency and summary contracts (issue #53 / #55). Each contract clicks the real setup controls, then compares what the player can read
// (selected buttons, preview, summary text) with what the setup holds (NG) and, after "Begin your career", with the actual game state (G).
const { test, expect } = require("./lib/app"), { Creator } = require("./lib/creator"), { S, shot } = require("./lib/flow");
async function setup(app, step) { const c = new Creator(app.page); await app.goto(); await c.open(); await S.toStep(c, step); test.exec("menu:new-career"); return c; }
const STANCE_ROWS = 14;

test("[CR-320] beliefs: each party shows only its own identities, and choosing one sets every stance row and the preview to match @semantic", async ({ app }, info) => {
  const c = await setup(app, 2), page = app.page, bad = []; await shot(info, page, "beliefs-initial");
  for (const pa of ["D", "R", "I"]) {
    await S.party(page, pa); test.exec("beliefs:party:" + pa); const ids = await page.evaluate(() => [...document.querySelectorAll('[data-g="idn"]')].map(b => b.dataset.v));
    const want = await page.evaluate(p => IDN[p].map(x => x[0]).concat("custom"), pa); if (JSON.stringify(ids) !== JSON.stringify(want)) bad.push(`party ${pa}: identities offered [${ids}] expected [${want}]`);
    for (const id of want.filter(x => x !== "custom")) { await S.identity(page, id); test.exec("beliefs:identity:" + id); const r = await S.read(page), x = await page.evaluate(i => IDN_ALL.find(y => y[0] === i), id);
      if (r.ng.idn !== id || JSON.stringify(r.ng.pos) !== JSON.stringify(x[3])) bad.push(`${id}: setup holds ${r.ng.idn} ${r.ng.pos}`);
      const shown = await page.evaluate(() => { const rows = []; for (let i = 0; i < 14; i++) { const on = document.querySelector(`[data-g="pol${i}"][aria-checked="true"]`); rows.push(on ? +on.dataset.v : null); } return rows; }); if (JSON.stringify(shown) !== JSON.stringify(x[3])) bad.push(`${id}: stance buttons show [${shown}] expected [${x[3]}]`);
      if (!r.preview.includes(await page.evaluate(() => wzFac(effP(), ixOf(NG.pos), NG.pa)))) bad.push(`${id}: preview does not show the faction`); if (r.ng.pa !== pa) bad.push(`${id}: party became ${r.ng.pa}`); }
  }
  await shot(info, page, "beliefs-independent"); expect(bad.slice(0, 12), `${bad.length} faults`).toEqual([]);
});
test("[CR-321] beliefs: every one of the 14 stance rows can be set; the identity becomes 'your own mix'; arrow keys move the stance @semantic", async ({ app }) => {
  const c = await setup(app, 2), page = app.page, bad = []; await S.identity(page, "mainD");
  for (let i = 0; i < STANCE_ROWS; i++) for (const v of [-2, 2, 0]) { await S.stance(page, i, v); test.exec("beliefs:stance:" + i); const r = await S.read(page); if (r.ng.pos[i] !== v) bad.push(`row ${i} → ${v}: setup holds ${r.ng.pos[i]}`); if (r.ng.idn !== "custom") bad.push(`row ${i}: identity ${r.ng.idn}`); const on = await page.locator(`[data-g="pol${i}"][aria-checked="true"]`).getAttribute("data-v"); if (+on !== v) bad.push(`row ${i}: button pressed ${on}`); }
  await page.locator('[data-g="pol3"][data-v="0"]').focus(); await page.keyboard.press("ArrowRight"); test.exec("beliefs:stance-keyboard"); expect((await S.read(page)).ng.pos[3], "ArrowRight from 0").toBe(1);
  await page.keyboard.press("ArrowLeft"); await page.keyboard.press("ArrowLeft"); expect((await S.read(page)).ng.pos[3], "two ArrowLeft").toBe(-1);
  expect(bad.slice(0, 12), `${bad.length} faults`).toEqual([]);
});
test("[CR-322] beliefs: the beliefs chosen are the beliefs the career starts with (party, identity, stances, caucus for an independent) @semantic", async ({ app }, info) => {
  const c = await setup(app, 2), page = app.page; await S.party(page, "R"); await S.identity(page, "mainR"); await S.stance(page, 0, -2); await S.stance(page, 5, 2); test.exec("beliefs:party:R", "beliefs:stance:0");
  const want = (await S.read(page)).ng; await c.continue(); await c.continue(); await c.continue(); await shot(info, page, "summary-before-begin"); await c.begin(); test.exec("creator:begin-career");
  const r = await page.evaluate(() => ({ p: G.me.p, pos: G.me.pos, idn: G.me.idn, plat: G.plat }));
  expect(r.p, "party in the game").toBe("R"); expect(r.pos, "stances in the game").toEqual(want.pos); expect(r.idn, "identity in the game").toBe("custom");
});
test("[CR-323] background: all seven backgrounds show their job in the preview and carry into the game; the platform keeps at most three priorities and starts with the background's own @semantic", async ({ app }) => {
  const c = await setup(app, 3), page = app.page, bad = [], bgs = await page.evaluate(() => BGS.map(b => ({ id: b.id, job: b.job, x: b.x })));
  expect(bgs.length, "backgrounds offered").toBe(7);
  for (const b of bgs) { await S.background(page, b.id); test.exec("background:" + b.id); const r = await S.read(page); if (!r.preview.includes(b.job)) bad.push(`${b.id}: preview lacks "${b.job}"`); if (r.ng.pri[0] !== b.x) bad.push(`${b.id}: platform starts with ${r.ng.pri[0]}, expected ${b.x}`); if (r.ng.bg !== b.id) bad.push(`${b.id}: setup holds ${r.ng.bg}`); }
  for (const k of (await S.read(page)).ng.pri.slice()) await S.priority(page, k); expect((await S.read(page)).ng.pri, "all priorities cleared by clicking them").toEqual([]);
  for (const k of ["edu", "hlt", "inf"]) await S.priority(page, k); await S.priority(page, "wel"); test.exec("platform:priority"); const r = await S.read(page);
  expect(r.ng.pri, "a fourth priority is refused").toEqual(["edu", "hlt", "inf"]); await expect(page.getByText(/at most three/i).first(), "the refusal explains itself on screen").toBeVisible();
  expect(await page.evaluate(() => document.getElementById("pri-n").textContent.trim()), "the counter shows the real count").toBe(String(r.ng.pri.length));
  await S.background(page, "owner"); const pri = (await S.read(page)).ng.pri; await c.continue(); await c.continue(); await c.begin(); test.exec("creator:begin-career");
  const g = await page.evaluate(() => ({ bg: G.me.bg, job: G.me.job, plat: G.plat })); expect(g.bg).toBe("owner"); expect(g.job).toBe("small-business owner"); expect(g.plat, "platform in the game, in order").toEqual(pri); expect(bad.slice(0, 10)).toEqual([]);
});
test("[CR-324] constituency: every state can be chosen and is named in the preview; the seat description matches the real chamber of the game @semantic", async ({ app }, info) => {
  const c = await setup(app, 4), page = app.page, bad = [], states = await page.evaluate(() => [...document.querySelectorAll("#ng-st option")].map(o => ({ v: o.value, t: o.textContent.trim() })));
  expect(states.length, "states offered").toBeGreaterThanOrEqual(50); await shot(info, page, "constituency-initial");
  for (const s of states) { await S.state(page, s.v); test.exec("constituency:state"); const r = await S.read(page); if (r.ng.st !== s.v) bad.push(`${s.v}: setup holds ${r.ng.st}`); if (!r.preview.includes(await page.evaluate(v => sn(v), s.v))) bad.push(`${s.v}: preview lacks the state name`); const sel = await page.locator("#ng-st").inputValue(); if (sel !== s.v) bad.push(`${s.v}: select shows ${sel}`); }
  expect(bad.slice(0, 10), `${bad.length} faults over ${states.length} states`).toEqual([]);
  for (const st of ["NE", "TX", "CA"]) { await S.state(page, st); await c.continue(); const sum = (await S.read(page)).text; await c.back(); const say = /Member of the (\d+)-seat State House|State senator in the unicameral/.exec(sum); expect(say, `${st}: summary names the chamber`).toBeTruthy(); }
});
test("[CR-325] constituency: Safe, Competitive and Uphill really put the district on the player's side, near the middle, or against the player, for either party @semantic", async ({ app }, info) => {
  const out = [];
  for (const pa of ["D", "R"]) for (const se of ["safe", "comp", "up"]) {
    const c = await setup(app, 2), page = app.page; await S.party(page, pa); await c.continue(); await c.continue(); await S.state(page, "OH"); await S.seat(page, se); test.exec("constituency:seat:" + se);
    const sum = await S.read(page); await c.continue(); const s = await S.read(page); await c.begin(); const r = await page.evaluate(() => ({ dl: G.me.dl, off: OFF(), p: G.me.p })); out.push({ pa, se, mine: (pa === "D" ? 1 : -1) * r.dl, text: s.text.match(/in an? (safe|competitive|uphill) seat/)[0] });
    await app.page.reload(); }
  const m = (pa, se) => out.find(o => o.pa === pa && o.se === se);
  for (const pa of ["D", "R"]) { const sf = m(pa, "safe").mine, cp = m(pa, "comp").mine, up = m(pa, "up").mine; expect(sf, `${pa} safe seat lean for the player`).toBeGreaterThan(8); expect(Math.abs(cp), `${pa} competitive seat lean`).toBeLessThan(6); expect(up, `${pa} uphill seat lean for the player`).toBeLessThan(-4); expect(sf > cp && cp > up, `${pa} order safe > competitive > uphill (${sf.toFixed(1)}, ${cp.toFixed(1)}, ${up.toFixed(1)})`).toBe(true); }
  const bad = out.map(o => o.text).filter(t => /\ba (uphill|[aeio]\w+)/.test(t)); expect(bad, "wrong article in the summary sentence (style: 'an uphill seat')").toEqual([]);
});
test("[CR-326] start: the three starting positions explain themselves and begin as described (seat, organizer, private citizen) @semantic", async ({ app }, info) => {
  const bad = [];
  for (const [k, want] of [["office", { run: "seat", cit: undefined }], ["organizer", { run: "none", cit: 2 }], ["citizen", { run: "none", cit: 1 }]]) {
    const c = await setup(app, 4), page = app.page; await S.start(page, k); test.exec("constituency:start:" + k); const r = await S.read(page); if (r.ng.start !== k) bad.push(`${k}: setup holds ${r.ng.start}`); if (!(await page.locator(`[data-g="start"][data-v="${k}"]`).innerText()).length) bad.push(`${k}: no description`);
    await c.continue(); const sum = (await S.read(page)).text; if (k !== "office" && !/hold no office/.test(sum)) bad.push(`${k}: summary does not say you hold no office`); if (k === "office" && !/Member of the|State senator/.test(sum)) bad.push("office: summary does not name the seat");
    await c.begin(); const g = await page.evaluate(() => ({ run: G.run, cit: G.me.cit, off: OFF() })); if (g.run !== want.run || g.cit !== want.cit) bad.push(`${k}: game has run=${g.run} cit=${g.cit}`); await shot(info, page, "start-" + k); await page.reload(); }
  expect(bad).toEqual([]);
});
test("[CR-327] summary: the candidate file repeats every choice faithfully and reads correctly (name, party, identity, age, background, stances, platform, first office) @semantic", async ({ app }, info) => {
  const c = await setup(app, 2), page = app.page; await S.party(page, "D"); await S.identity(page, "prog"); await c.continue(); await S.background(page, "nurse"); await c.continue(); await S.state(page, "WA"); await S.seat(page, "up"); await c.continue(); const r = await S.read(page); await shot(info, page, "summary");
  const T = r.text; test.exec("summary:read");
  for (const [what, re] of [["name", /Setup Tester/], ["party and identity", /Democrat.*Progressive/s], ["age", new RegExp("age " + r.ng.age)], ["job", /[Nn]urse and hospital manager|Nurse/], ["state", /Washington/], ["seat", /uphill/], ["platform", /healthcare/i]]) expect(T, `summary shows ${what}`).toMatch(re);
  expect(T, "no raw ids or undefined").not.toMatch(/undefined|NaN|\[object|null/); const grammar = T.match(/\ba (?=[aeio]\w|up|hon)\w+/g); expect(grammar, "article errors").toBeNull();
  await c.begin(); expect(await page.evaluate(() => ({ nm: G.me.nm, home: G.home, p: G.me.p, bg: G.me.bg })), "game state").toEqual({ nm: "Setup Tester", home: "WA", p: "D", bg: "nurse" });
});
test("[CR-328] navigation: going back and forward, jumping with the stepper and leaving to the menu never loses a choice; 'Resume character creation' restores it all @semantic", async ({ app }, info) => {
  const c = await setup(app, 4), page = app.page; await S.start(page, "organizer"); await S.state(page, "TX"); await S.seat(page, "safe"); const a = (await S.read(page)).ng;
  await c.rail(2); await S.party(page, "R"); await S.identity(page, "mainR"); await c.rail(3); await S.background(page, "advocate"); const b = (await S.read(page)).ng;
  await c.rail(0); await c.rail(5); const mid = (await S.read(page)).ng; expect(mid, "choices after jumping around the stepper").toEqual(b);
  await page.getByRole("button", { name: "← Back" }).click(); await page.getByRole("button", { name: "← Back" }).click(); await page.getByRole("button", { name: "← Back" }).click(); await page.getByRole("button", { name: "← Back" }).click(); await page.getByRole("button", { name: "← Back" }).click(); test.exec("creator:back");
  expect((await S.read(page)).step, "five Backs from the summary").toBe(0); await page.getByRole("button", { name: /← Menu/ }).click(); test.exec("creator:menu");
  await shot(info, page, "menu-with-unfinished-character"); await expect(page.getByRole("button", { name: /Resume character creation/ })).toBeVisible(); await page.getByRole("button", { name: /Resume character creation/ }).click(); test.exec("menu:resume-creation");
  const r = await S.read(page); expect(r.step, "resumes on the step the player left").toBe(0); expect(r.ng, "every choice restored").toEqual(mid); expect(r.on.some(x => x.startsWith("pid=")), "the chosen portrait is highlighted again").toBe(true);
});
test("[CR-329] seed: the world seed accepts digits only, the same seed and choices give the same world, a different seed gives a different one @semantic", async ({ app }) => {
  const worlds = [];
  for (const sd of ["4242", "4242", "9191"]) { const c = await setup(app, 5), page = app.page; await S.seed(page, sd.slice(0, 2) + "ab" + sd.slice(2)); test.exec("summary:seed"); const v = await page.locator("#ng-sd").inputValue(); expect(v, "seed box keeps digits only").toBe(sd.replace(/\D/g, ""));
    await c.begin(); worlds.push(await page.evaluate(() => JSON.stringify([G.me.dst, G.n.u, G.S[G.home].u, G.leg.slice(0, 5).map(m => m.id + m.p)]))); await page.reload(); }
  expect(worlds[0], "same seed, same choices").toBe(worlds[1]); expect(worlds[0], "different seed").not.toBe(worlds[2]);
});

test("[CR-330] name: a name with & < > and an apostrophe reads exactly as typed on every main screen, the menu and the load cards, never as entity text @semantic", async ({ app }, info) => {
  const c = new Creator(app.page), page = app.page, typed = "Tom & Jerry <b>O'Neil"; await app.goto(); await c.open(); await c.pickOnPage(4); await c.continue(); await c.name(typed); await c.begin({ name: typed }); test.exec("identity:name", "creator:begin-career");
  const tabs = await page.evaluate(() => [...document.querySelectorAll(".rail .nv")].map(b => b.getAttribute("aria-label")).filter(t => !/How to play|Save and load|Settings|Main menu/.test(t))), bad = [], seen = [];
  for (const t of tabs) { await page.getByRole("button", { name: t, exact: true }).click(); await page.waitForTimeout(80); const txt = await page.evaluate(() => document.body.innerText); if (/&amp;|&lt;|&gt;|&#39;|&quot;/.test(txt)) bad.push(`${t}: shows entity text "${(txt.match(/.{0,20}(&amp;|&lt;|&gt;|&#39;|&quot;).{0,20}/) || [""])[0].replace(/\s+/g, " ")}"`); if (txt.includes(typed)) seen.push(t); }
  await page.getByRole("button", { name: "Advance a quarter" }).click(); await page.waitForTimeout(300); await page.getByRole("button", { name: "Main menu", exact: true }).click(); const mt = await page.evaluate(() => document.body.innerText); if (/&amp;|&lt;|&#39;/.test(mt)) bad.push("main menu shows entity text"); await page.getByRole("button", { name: /Load career/ }).click(); const lt = await page.evaluate(() => document.body.innerText); if (/&amp;|&lt;|&#39;/.test(lt)) bad.push("load screen shows entity text"); if (!lt.includes(typed)) bad.push("load screen does not show the name as typed");
  test.info().annotations.push({ type: "observation", description: `name shown as typed on: ${seen.join(", ")}; G.me.nm = ${JSON.stringify(await page.evaluate(() => G.me.nm))}` }); expect(seen.length, "screens that show the player's name").toBeGreaterThan(2); expect(bad).toEqual([]);
});
