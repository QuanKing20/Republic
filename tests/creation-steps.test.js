"use strict";
// Steps 2 to 6 of character creation (steps.js, printart.js): every choice is still there, says what is true, and works by mouse and keyboard in every window size.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");
const wiz = () => { const run = runtime(ROOT, "?pid75=1&ch102=1&ch57cat=1"); run("render=()=>{};startFresh();MN.on=1;ngPid('pilot3009');NG.nm='Dana <b>Reyes';NG.age=40"); return run; };
const J = (run, c) => JSON.parse(run("JSON.stringify(" + c + ")"));
const vals = (h, g) => [...h.matchAll(new RegExp(`data-g="${g}" data-v="([^"]*)"`, "g"))].map(m => m[1]);
test("every choice of the older pages is on the new ones, once", () => {
  const run = wiz();
  assert.deepEqual(vals(run("pzPast()"), "bg"), J(run, "BGS.map(b=>b.id)")); assert.deepEqual(vals(run("MN.step=3;prFxH()"), "pri"), J(run, "Object.keys(CATS)"), "the promises lie on the desk under the jobs"); assert.deepEqual(vals(run("pzPast()"), "pri"), []);
  const home = run("pzHome()"); assert.deepEqual(vals(home, "start"), J(run, "STARTS.map(x=>x[0])")); assert.deepEqual(vals(home, "se"), ["safe", "comp", "up"]); assert.equal((home.match(/<option /g) || []).length, 50);
  for (const p of ["D", "R", "I"]) { run(`ngParty("${p}")`); const h = run("pzPolitics()"); assert.deepEqual(vals(h, "pa"), ["D", "R", "I"]); const ids = vals(h, "idn"), ix = ids.slice(0, -1).map(k => run(`ixOf(IDN.${p}.find(x=>x[0]==="${k}")[3])`)); assert.deepEqual([...ids].sort(), [...J(run, `IDN.${p}.map(x=>x[0])`), "custom"].sort()); assert.equal(ids.at(-1), "custom"); assert.deepEqual(ix, [...ix].sort((a, b) => a - b), p + ": the identities stand from left to right"); assert.equal(vals(h, "sty").length, 3); assert.equal(h.includes("You caucus with"), p === "I"); }
  const seen = new Set(); for (const t of [0, 1, 2]) { run(`PZT=${t}`); const h = run("pzQuiz()"); for (let i = 0; i < 14; i++) { const v = vals(h, "pol" + i); if (v.length) { assert.deepEqual(v, ["-2", "-1", "0", "1", "2"]); assert.equal(seen.has(i), false); seen.add(i); } } }
  assert.equal(seen.size, 14, "all fourteen issues can be answered");
});
test("a typed name is always escaped, and every picture is drawn in the colors of the party", () => {
  const run = wiz();
  for (let i = 1; i < 6; i++) assert.equal(run(`pzStep(${i})`).includes("Dana <b>Reyes"), false, "step " + (i + 1));
  assert.deepEqual(J(run, "BGS.filter(b=>!paArt(b.id)).concat(STARTS.filter(x=>!paArt(PZ_ST[x[0]][0])))"), []);
  const all = run("Object.keys(PA_ART).map(k=>paArt(k)).join('')"); assert.equal(/undefined|NaN|#[0-9a-f]{6}/.test(all), false, "tones only, no fixed colors");
  run('MN.step=3;ngParty("R")'); assert.ok(run("pzPast()").includes(run("PP_PAL.R[1]"))); run('ngParty("D")'); assert.ok(run("pzPast()").includes(run("PP_PAL.D[1]")));
});
test("the pages say what is true: years, ages, seats and the ballot's own rules", () => {
  const run = wiz();
  assert.match(run("pzTimeline()"), /45–54<\/b><small>from 2032/, "40 in 2027 is 45 in 2032"); assert.match(run("pzTimeline()"), /data-k="pz-age6"[^>]*disabled/, "nobody starts at 75");
  const b = run("pzName()"); assert.ok(b.indexOf("State Representative") < b.indexOf("Vote for not more than one") && b.indexOf("Vote for not more than one") < b.indexOf('id="ng-nm"'), "office, then how many, then the line for the name");
  run("NG.age=19;NG.start='citizen';NG.st='AZ'"); assert.match(run("pzHome()"), /data-v="office"[^>]*disabled/); assert.match(run("pzHome()"), /Arizona asks for age 25, you are 19\./);
  assert.equal(J(run, "PZ_SE.map(x=>x[1])").join(), "20,0,-10", "the same leans as seatLean and sim.js");
  run("NG.age=40;NG.start='office';NG.st='NE'"); assert.match(run("pzReview()"), /State senator in the unicameral Legislature/); assert.doesNotMatch(run("pzHome()"), /undefined|NaN/);
});
test("the caucus on the page is the caucus the career gives, for every identity", () => {
  for (const pa of ["D", "R"]) for (const id of J(wiz(), `IDN.${pa}.map(x=>x[0])`)) {
    const run = wiz(); run(`NG.nm="Dana Reyes";ngParty("${pa}");ngIdn("${id}")`); const said = run(`wzFac(effP(),ixOf(NG.pos),NG.pa)`); assert.ok(run("prEffects(2)[1][0]").includes(said)); assert.ok(run("prEffects(5)[1][0]").includes(said));
    run("wzBegin()"); assert.equal(said, run("FACS[facOf(G.me)][0]"), id);
  }
});
test("trying an identity keeps the answers given by hand", () => {
  const run = wiz(); run("NG.idn='custom';NG.pos=NG.pos.map((v,i)=>i%2?2:-2);var mine=NG.pos.slice();pzIdn('prog')"); assert.equal(run("NG.idn"), "prog"); assert.match(run("pzPolitics()"), /Your earlier answers are kept here/);
  run("pzMix()"); assert.equal(run("NG.idn+(''+NG.pos===''+mine)"), "customtrue");
});
test("what the player promised is theirs: another job never changes it, and a fourth is refused", () => {
  const run = wiz(); run("ngBg('nurse');ngBg('owner')"); assert.deepEqual(J(run, "NG.pri"), ["inf", "edu", "hlt"], "an untouched card follows the job"); run("ngPri('inf')"); assert.deepEqual(J(run, "NG.pri"), ["edu", "hlt"]);
  for (const b of J(run, "BGS.map(b=>b.id)")) { run(`ngBg("${b}")`); assert.deepEqual(J(run, "NG.pri"), ["edu", "hlt"], b); }
  run("NG.pri=['edu','hlt','inf'];ngPri('wel')"); assert.deepEqual(J(run, "NG.pri"), ["edu", "hlt", "inf"]);
  assert.ok(+run('pzNmFit("Bo Li")') > +run('pzNmFit("Montgomeryfeatherstonehaughwhit")'), "a long name is written smaller");
});
test("the Politics page counts beliefs alone, and the parties' figures come from the game's chambers", () => {
  const run = wiz(); run("NG.st='TX';ngParty('D')"); const at = () => run("prEffects(2)[1].join('|')"), was = at(); run("NG.bg='broker'"); assert.equal(at(), was, "the job is not counted before it is chosen");
  assert.match(at(), /<em>(?:Slightly pleased|Pleased|Very pleased)<\/em> [^|]+ <b class="pos">\+\d+<\/b>/); assert.match(at(), /<em>(?:Slightly annoyed|Annoyed|Very annoyed)<\/em> [^|]+ <b class="neg">−\d+<\/b>/); const split = J(run, "Object.entries(LEGSPLIT).filter(x=>x[0]!=='NE').map(x=>x[1].H).filter(Boolean)");
  for (const p of ["D", "R"]) assert.ok(run("pzPolitics()").match(new RegExp(`(controls|and) ${split.filter(h => h[0] === p && h[1] > h[2]).length} state House chambers\\.`)));
  assert.match(require("node:fs").readFileSync(path.join(ROOT, "src/sim.js"), "utf8"), /G=\{S,home:st,n:\{q:0,[^}]*pp:"R"/, "a career opens with a Republican president");
  assert.match(run("prEffects(4)[1].join()"), /The state votes Republican for president/, "a split state says so"); assert.doesNotMatch(run("NG.st='OH';prEffects(4)[1].join()"), /votes/); assert.match(run("NG.st='AK';pzHome()+prEffects(4)[1][0]"), /A bipartisan coalition holds about <b>25 of 40/); assert.match(run("NG.st='VT';prEffects(4)[1][0]"), /Democrats and allies hold about <b>112 of 150/); assert.match(run("NG.pa='I';NG.cp='R';const c=prEffects(4)[1][0];NG.pa='D';c"), /your Republican caucus <b class="neg">trails/); assert.match(run("NG.st='NE';prEffects(4)[1][0]"), /Nonpartisan, but about <b>31 of 49/); run("NG.st='TX'");
  assert.match(run("prEffects(4)[1][0]"), /Democrats hold about <b>83 of 150/, "Texas elected a Democratic House in 2026 (82, and a vacancy the game fills)"); assert.match(run("pzHome()"), /Leans for president: <b class="d">blue<\/b> Democratic, <b class="r">red<\/b> Republican/, "so the map says what its colors mean");
});
test("drawing the pages changes nothing: no seeded random draw, no change to an open career", () => {
  const run = wiz(); run("NG.nm='Dana Reyes';wzBegin();var before=JSON.stringify(G),ng=JSON.stringify(NG)"); run("for(let i=1;i<6;i++)pzStep(i)");
  assert.equal(run("JSON.stringify(G)===before&&JSON.stringify(NG)===ng"), true);
});
test("shares on the Home state page are the state's own largest, in order, in every state", () => {
  const run = wiz(); for (const st of J(run, "Object.keys(LEGSPLIT)")) { run(`NG.st="${st}"`); const L = [...run("pzHome()").replace(/<span class="pz-2nd">s<\/span>/g, "").matchAll(/<p class="pz-say"><b>(Largest field|Largest area)<\/b> ([^]*?)<\/p>/g)]; assert.deepEqual(L.map(m => m[1]), ["Largest field", "Largest area"], st);
    for (const m of L) { const v = [...m[2].matchAll(/<b>(\d+)%<\/b>/g)].map(x => +x[1]); assert.equal(v.length, 2, st + " " + m[2]); assert.ok(v[0] >= v[1] && v[1] > 0 && v[0] + v[1] <= 100, st + " " + m[2]); }
    assert.equal([...L[0][2].matchAll(/<b>(\d+)%/g)][0][1], run(`Math.round(ngEcon("${st}").ind[0][1]*100)`) + "", st); }
});
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
test("launcher: the whole way by mouse and keyboard, readable and inside the window at every size", { skip: chromium ? false : "playwright is not installed", timeout: 240000 }, async () => {
  const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs"), game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30931, desktop: true }); await game.listen();
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await browser.newPage(), errs = []; p.on("pageerror", e => errs.push(String(e)));
    const look = async () => { await p.waitForTimeout(350); return p.evaluate(() => {
      const st = document.querySelector("#stp"), out = [], box = st.getBoundingClientRect();
      const lum = c => { const v = c.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
      if (document.documentElement.scrollHeight > innerHeight) out.push("the window itself scrolls");
      if (st.scrollWidth > st.clientWidth + 1) out.push("the page scrolls sideways");
      for (const e of st.querySelectorAll("*")) { if (e.closest("svg,option") || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).clipPath === "inset(50%)") continue; /* for screen readers only; the chosen line is printed in full below */
        if (r.right > box.right + 1) out.push("outside: " + e.textContent.slice(0, 40)); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline") out.push("cut: " + e.textContent.slice(0, 40));
        const h = e.closest("button,.pz-top,.pz-ballot"); if (h && r.right > h.getBoundingClientRect().right + 1) out.push("off its card: " + e.textContent.slice(0, 40));
        let b = e, bg = null; while (b && b !== document.body) { const c = rgb(getComputedStyle(b).backgroundColor); if (c.length === 3 || c[3] > .8) { bg = c.slice(0, 3); break; } b = b.parentElement; } bg = bg || [10, 14, 21];
        const a = lum(rgb(getComputedStyle(e).color)), z = lum(bg), k = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (k < 4.5 && !e.closest(":disabled")) out.push("contrast " + k.toFixed(1) + ": " + e.textContent.slice(0, 40)); }
      return out; }); };
    for (const [width, height] of [[1706, 919], [1440, 900], [1280, 720], [960, 600], [778, 745]]) {
      await p.setViewportSize({ width, height }); await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof pzStep === "function" && typeof MN !== "undefined"); await p.evaluate(() => document.fonts.ready);
      const at = width + "x" + height; await p.evaluate(() => { startFresh(); });
      for (const tab of [0, 1]) { const low = await p.evaluate(tab => { const seen = []; for (const i of CW_LOOKS.map(r => r.split(" ")).filter(r => r.length > 1).slice(0, 6).map(r => r[0].split(":")[0]).filter(i => pfIdx().has(i) && !PF_OUT.has(i))) { ngPid(i); if (document.querySelector('[data-k="cw-tab' + tab + '"]')) cwTab(tab); const b = document.querySelector(".cw-info").getBoundingClientRect(), e = Math.max(...[...document.querySelectorAll(".cw-info *")].map(x => x.getBoundingClientRect().bottom)); if (e > b.bottom - 4) seen.push(i + " " + Math.round(e - b.bottom)); } cwTab(0); return seen; }, tab); assert.deepEqual(low, [], at + ": everything under the portrait is whole, tab " + tab); }
      await p.evaluate(() => ngPid("pilot3009")); await p.locator("#wnext").click();
      await p.locator("#ng-nm").fill("Alexandria Montgomery-Whitfiel"); assert.equal(await p.evaluate(() => { const e = $("ng-nm"); return e.closest(".pz-ballot") && e.scrollWidth <= e.clientWidth + 1 ? NG.nm : "cut: " + e.scrollWidth + " of " + e.clientWidth; }), "Alexandria Montgomery-Whitfiel", at + ": the longest name fits on the ballot line"); assert.deepEqual(await look(), [], at + " name");
      await p.locator('[data-k="pz-age4"]').click(); assert.equal(await p.evaluate(() => NG.age + $("ng-agev").textContent + $("ng-age").value + document.activeElement.dataset.k), "606060pz-age4");
      await p.locator("#wnext").click(); assert.deepEqual(await p.evaluate(() => [MN.step, $("wnext").disabled, document.querySelectorAll('[data-g="pa"].on').length, ppNew(), document.querySelector('[data-k="op-step5"]').disabled]), [2, true, 0, "U", true], at + ": no party is chosen for the player, and the poster stays gray"); assert.deepEqual(await look(), [], at + " before a party");
      await p.locator('[data-g="pa"][data-v="R"]').click(); assert.equal(await p.locator("#wnext").isEnabled(), true); assert.equal(await p.evaluate(() => NG.pa + document.activeElement.dataset.v), "RR", "the keyboard stays on the chosen party"); assert.deepEqual(await look(), [], at + " politics");
      const was = await p.evaluate(() => $("pz-where").querySelector("i").style.left); if (!await p.locator('[data-k="pz-t1"]').isVisible()) await p.locator('[data-g="idn"][data-v="custom"]').click(); await p.locator('[data-k="pz-t1"]').click(); await p.locator('[data-g="pol3"][aria-checked="true"]').focus(); await p.keyboard.press("ArrowLeft"); await p.keyboard.press("ArrowLeft");
      assert.equal(await p.evaluate(() => NG.idn), "custom"); assert.notEqual(await p.evaluate(() => $("pz-where").querySelector("i").style.left), was, "the line moves with the answers"); assert.deepEqual(await look(), [], at + " answers");
      await p.locator('[data-g="pa"][data-v="I"]').click(); assert.deepEqual(await look(), [], at + " independent");
      await p.locator("#wnext").click(); assert.equal(await p.evaluate(() => $("stp").scrollTop), 0, "a new page opens at its top"); await p.locator('[data-g="bg"][data-v="nurse"]').click(); await p.locator('[data-g="pri"][data-v="hou"]').click(); assert.match(await p.locator("#pri-n").textContent(), /^\d of 3 chosen$/); assert.deepEqual(await look(), [], at + " past");
      await p.locator("#wnext").click(); assert.deepEqual(await p.evaluate(() => { const s = $("ng-st"), c = getComputedStyle(s), x = document.createElement("canvas").getContext("2d"); x.font = c.font; const room = s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); return [...s.options].filter(o => x.measureText(o.text).width > room).map(o => o.text); }), [], at + ": every state's name stands whole in its box"); await p.locator("#ng-st").selectOption("TX"); await p.locator('[data-g="se"][data-v="up"]').click(); await p.locator('[data-g="start"][data-v="organizer"]').click(); assert.equal(await p.evaluate(() => NG.st + NG.se + NG.start), "TXuporganizer"); assert.deepEqual(await look(), [], at + " home");
      await p.locator("#wnext").click(); assert.match(await p.locator(".pz-fly").innerText(), /Alexandria Montgomery-Whitfiel[\s\S]*Texas/); assert.deepEqual(await look(), [], at + " review");
      await p.locator('[data-k="rv-life"]').click(); assert.equal(await p.evaluate(() => MN.step), 3, "Change goes to the page it names");
      const pr = p.locator('[data-g="pri"]'); await p.evaluate(() => { NG.pri = []; stpUp(); }); for (let i = 0; i < 4; i++) await pr.nth(i).click(); assert.match(await p.locator("#pri-n").textContent(), /Three is the limit/); assert.equal(await p.locator('[data-g="pri"][aria-pressed="true"]').count(), 3);
      const rv = await p.evaluate(() => { const d = $("pz-down"), was = d.hidden; d.hidden = false; const a = d.getBoundingClientRect(), hit = [...document.querySelectorAll("#wnav button")].filter(e => { const r = e.getBoundingClientRect(); return r.left < a.right + 6 && r.right > a.left - 6 && r.top < a.bottom && r.bottom > a.top; }).map(e => e.textContent); d.hidden = was; return hit; }); assert.deepEqual(rv, [], at + ": the sign for more below stands clear of Back to review");
      await p.locator(".op-rv").click(); assert.equal(await p.evaluate(() => MN.step), 5, "one button leads back to the review"); assert.equal(await p.locator(".op-rv").count(), 0);
      for (let i = 1; i < 6; i++) { await p.evaluate(i => wzSet(i), i); await p.waitForTimeout(120); const [more, sign] = await p.evaluate(() => { const s = $("stp"), f = s.querySelector(".pz-fly"); return [f ? f.getBoundingClientRect().bottom > s.getBoundingClientRect().bottom : s.scrollHeight - s.clientHeight >= 30, !$("pz-down").hidden]; }); assert.equal(sign, more, at + " step " + (i + 1) + ": the sign tells whether the page goes on"); }
      const box = []; for (let i = 0; i < 6; i++) { await p.evaluate(i => wzSet(i), i); await p.waitForTimeout(80); box.push(await p.evaluate(() => { const r = document.querySelector("#pv :is(.cw-big,.pr-face)>img").getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); })); } assert.equal(new Set(box).size, 1, at + ": the big portrait never moves or changes size: " + box.join(" | "));
      if (width > 1000 && height > 700) for (const pa of ["D", "R", "I"]) { await p.evaluate(pa => { wzSet(2); ngParty(pa); }, pa); await p.waitForTimeout(200); const cut = await p.evaluate(() => { const s = $("stp"), b = s.getBoundingClientRect().bottom - 26; return [...document.querySelectorAll('[data-g="idn"]')].filter(e => e.getBoundingClientRect().bottom > b).map(e => e.textContent); }); assert.deepEqual(cut, [], at + " " + pa + ": every identity shows in full"); }
      for (const none of [false, true]) { const hit = await p.evaluate(none => { wzSet(2); if (none) { NG.paOk = 0; NG.prm = null; render(); } const d = $("pz-down"); d.hidden = false; const a = d.getBoundingClientRect(); return [...document.querySelectorAll("#stp,#prfx,#wnav button,#wnav .op-stat")].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== "hidden" && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; }).map(e => e.className + e.id); }, none); assert.deepEqual(hit, [], at + ": More below covers nothing"); }
      await p.evaluate(() => { NG.paOk = 1; render(); });
      if (width > 1000 && height > 700) { const low = await p.evaluate(async () => { const at = new Set(), out = [], over = n => { const s = $("stp"), d = s.scrollHeight - s.clientHeight; if (d > 0) out.push(n + " " + d); }, wait = () => new Promise(r => setTimeout(r, 40)); ngParty("I");
        wzSet(3); NG.priT = 1; for (const x of BGS) { NG.pri = ["edu", "hlt", "hou"]; ngBg(x.id); ngPri("inf"); await wait(); over(x.id); } wzSet(4); for (const st of ["TX", "MA", "ME", "VT", "NE", "HI"]) for (const k of ["office", "organizer", "citizen"]) { NG.st = st; NG.start = k; render(); await wait(); over(st + k); at.add([".pz-map svg", ".pz-seats"].map(q => { const r = $("stp").querySelector(q).getBoundingClientRect(); return [r.top, r.height].map(Math.round); }).join()); } if (at.size > 1) out.push("the map or the seat cards move: " + [...at].join(" / ")); return out; }); assert.deepEqual(low, [], at + ": no job, promise or start pushes a line out of view"); }
      await p.evaluate(() => wzSet(4)); await p.waitForTimeout(120); if (width > 1000 && height > 700) assert.equal(await p.locator("#pz-down").isVisible(), false, at + ": the seat is in view without scrolling");
    }
    assert.deepEqual(errs, []);
  } finally { await browser.close(); game.server.close(); if (game.server.closeAllConnections) game.server.closeAllConnections(); }
});

test("the seat comes back when the age does, unless another start was picked", () => {
  const run = wiz(); run("NG.start='office';NG.st='AZ';ngAge({value:19,min:18,max:70,style:{setProperty(){}}})"); assert.equal(run("NG.start"), "citizen");
  run("ngAge({value:40,min:18,max:70,style:{setProperty(){}}})"); assert.equal(run("NG.start"), "office");
  run("ngAge({value:19,min:18,max:70,style:{setProperty(){}}});ngStart('organizer');ngAge({value:40,min:18,max:70,style:{setProperty(){}}})"); assert.equal(run("NG.start"), "organizer");
});

test("the age for a first seat follows the state, and pages before Home state speak for every state", () => {
  const run = wiz();
  const slide = a => run(`ngAge({value:${a},min:18,max:70,style:{setProperty(){}}})`);
  run("NG.start='office';NG.st='OH';NG.stOk=0;NG.prm=null;MN.step=1"); slide(23); assert.match(run("prEffects(1)[1][0]"), /State House <b>at 18 to 25, by state/); assert.match(run("ngAgeHelp()"), /Some states/); assert.equal(run("NG.start"), "office");
  run("ngState('AZ')"); assert.equal(run("NG.start"), "citizen", "too young there"); assert.match(run("pzHome()"), /Arizona asks for age 25, you are 23\./); assert.match(run("prEffects(1)[1][0]"), /from 2029/);
  run("ngState('OH')"); assert.equal(run("NG.start"), "office", "the seat comes back with another state"); run("ngState('AZ')"); slide(25); assert.equal(run("NG.start"), "office"); assert.match(run("prEffects(1)[1][0]"), /now/);
});
// Article I, sections 8 and 10: war, armies, the navy and treaties are not for the states (read 2027-01-02, https://www.law.cornell.edu/constitution/articlei).
test("the flyer keeps to what a state decides, and every old job is trusted on the field it brings", () => {
  const run = wiz();
  for (const id of J(run, "IDN_ALL.map(x=>x[0])")) { run(`ngIdn("${id}")`); const t = J(run, "pzTop().map(i=>POL[i][0])"); assert.ok(t.length <= 3 && !t.includes("defense") && !t.includes("foreign"), id + ": " + t); const h = run("pzReview()"); assert.doesNotMatch(h, /<dt>(Defense|Foreign)/, id); }
  run('ngIdn("mainR")'); assert.ok(J(run, "posTop(NG.pos,3).map(i=>POL[i][0])").includes("defense"), "the strongest belief of this one is defense, so the rule is needed");
  assert.match(run("pzPast()"), /data-v="cpa"[^]*?Trusted on infrastructure/); assert.equal(run('BGS.find(b=>b.id==="cpa").x'), "inf");
});
test("an independent is never told of a party of their own: work styles name the caucus, and each seat says whom it favors", () => {
  const run = wiz(); run("ngParty('I');NG.st='PA';NG.start='office'"); const pol = run("pzPolitics()"), home = run("pzHome()");
  assert.match(pol, /Inside the caucus\. Whips trust you\./); assert.match(pol, /even the caucus/); assert.doesNotMatch(pol, /Inside the party|even the party/);
  assert.match(home, new RegExp(`${run("effP()")} \\+20<`)); assert.match(home, new RegExp(`${run("effP()")==="D"?"R":"D"} \\+10<`), "the seat leans with the caucus or against it"); assert.match(home, /<small>Leans<\/small><b class="">Even</, "a lean that rounds to nothing is not given to a party");
  run("ngParty('D')"); assert.match(run("pzPolitics()"), /Inside the party\. The whips trust you\./); assert.match(run("pzHome()"), /D \+20</);
});

test("the town on the flyer follows how built up the state is, and the populist card says where it leans left", () => {
  const run = wiz(), kind = st => run(`pzTownKind("${st}")`);
  for (const st of J(run, "Object.keys(URB)")) { const u = run(`URB.${st}`), k = kind(st); assert.ok(k.startsWith(u >= 82 ? "city" : u < 70 ? "farm" : "hill"), st + " " + k); }
  const t = J(run, '[pzTilt("PA"),pzTilt("KS"),pzTilt("WA"),pzTilt("AK")]'); assert.ok(t[0] > 9 && t[0] < 13 && Math.abs(t[1]) < 3 && t[2] < -12 && t[3] === 0, "a state stands straight on its flyer: " + t);
  assert.equal(new Set(J(run, '["D","R","I"].map(k=>pzBand(k))')).size, 3, "each party has its own sign");
  assert.notEqual(kind("OH"), kind("PA")); assert.notEqual(kind("PA"), kind("NC"));
  assert.deepEqual(JSON.parse(run("JSON.stringify(Object.values(IDN).flat().find(x=>x[0]==='modR')[3])")).map((v,i)=>v?[i,v]:0).filter(Boolean), [[0, 1], [7, -1], [9, -1], [10, 1]], "the Moderate line names what the choice sets: tax cuts, privacy, alliances (and more defense)"); assert.doesNotMatch(run("stMany()"), /loading="lazy"|decoding="async"/, "the faces of the choice page are there when the page is"); assert.equal(run("Object.keys(PZ_WING).filter(k=>/undefined|NaN/.test(pzPoster(k))).join()"), "", "every drawing has all its lines"); assert.match(run("PZ_SAY.modR"), /Cuts taxes, guards privacy, keeps alliances/); assert.match(run("PZ_SAY.pop"), /Taxes the wealthy more, limits immigration/); const pop = J(run, 'IDN.R.find(x=>x[0]==="pop")[3]'); assert.ok(pop[0] < 0 && pop[8] > 0);
});
