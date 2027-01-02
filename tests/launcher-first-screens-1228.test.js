// Pictures and checks through the real launcher with its default flags (the build players get), not index.html alone.
const { advQ } = require("./_adv");
const nodeTest = require("node:test"), assert = require("node:assert/strict"), path = require("path");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
// The 64 checks took 484 of the runner's 600 seconds in one file, and a slower machine stopped it before a result. Half run here,
// the other half from launcher-first-screens-b-1228.test.js, which loads this file with FIRST_SCREENS_PART=b. Nothing is left out.
const PART = process.env.FIRST_SCREENS_PART === "b" ? 1 : 0; let NTH = 0;
const test = (n, f) => { if (NTH++ % 2 === PART) nodeTest(n, { skip: chromium ? false : "playwright is not installed", timeout: 300000 }, f); };
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
let GAME = null;
// Advancing with decisions open first shows a warning (PR 1049); these tests mean to advance, so they press "Advance anyway" when it shows.
async function withGame(w, h, fn) {
  if (!GAME) { GAME = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30862 + PART * 1000, desktop: true }); await GAME.listen(); }
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    await p.goto(GAME.origin + "/"); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined", null, { timeout: 30000 }); await p.waitForTimeout(800);
    await fn(p, GAME);
  } finally { await browser.close(); }
}
nodeTest.after(() => { if (GAME) { GAME.server.close(); if (GAME.server.closeAllConnections) GAME.server.closeAllConnections(); } });
const fresh = (st, sd, se) => (a) => a;
const newCareer = p => p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "TX", pt: "D", sd: 2, ix: -40, se: "safe", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 3; i++) { if (G.en) enClose(); G.inbox = []; tick(1); } G.mm = []; });
test("launcher Office: portrait hero first, first decision above the fold, scene painting served", async () => {
  await withGame(1440, 900, async (p, game) => {
    await newCareer(p); await p.evaluate(() => { members("SH").find(m => !m.P).rel = 12; /* the head shows figures once there is a tie or a change to show */ tab = "Office"; render(); }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const f = document.querySelector(".dk-hero .dk-face"), h = document.querySelector(".dk-hero"), b = document.querySelector(".dk-main button"); return { art: (document.querySelector(".dk-staged .bst-pic,.dk-lead-art") || h).getBoundingClientRect().width, hero: h && h.getBoundingClientRect().height, btn: b && b.getBoundingClientRect().top, figs: !!document.querySelector(".dk-hero .office-head-figs"), flags: location.search }; });
    assert.ok(r.flags.includes("ofx=1"), "running with the launcher's flags " + r.flags);
    assert.ok(r.hero <= 220 && r.art >= 150, "a low head, and the matter on the desk has the large picture " + JSON.stringify(r)); assert.ok(r.figs); assert.ok(r.btn !== null && r.btn < 700, "first decision button at " + r.btn);
  });
});
test("launcher: every screen's painting is actually served", async () => {
  await withGame(1440, 900, async (p, game) => {
    await newCareer(p);
    for (const t of ["Office", "People", "Elections", "Legislature", "Draft", "Stories"]) {
      await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(700);
      const url = await p.evaluate(() => { const m = (document.querySelector("main.view").style.getPropertyValue("--office-bg").match(/url\("([^"]+)"\)/) || [])[1]; return m || ""; });
      assert.ok(url, t + " has a painted page"); const res = await fetch(url); assert.equal(res.status, 200, t + " painting " + url);
    }
  });
});
for (const [w, h] of [[1440, 900], [1280, 720]]) test("launcher Chamber meeting room at " + w + " keeps its width and End meeting inside it", async () => {
  await withGame(w, h, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Legislature"; render(); const ch = pch(), m = members(ch).find(x => !x.P); talk(m.id, (G.bills.find(x => x.ch == ch) || G.bills[0]).id); render(); }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const room = document.querySelector(".meeting-room").getBoundingClientRect(), bt = document.querySelector(".meeting-heading button").getBoundingClientRect(); return { w: room.width, h: room.height, right: room.right, bl: bt.left, br: bt.right }; });
    assert.ok(r.w >= 700 && r.h < 1400, JSON.stringify(r)); assert.ok(r.br <= r.right + 1 && r.bl >= 0, "button inside the room " + JSON.stringify(r));
  });
});
test("launcher: layout pickers are not on the page, Stories counts and Chamber columns sit on glass", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const vis = async (t, sel) => { await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(600); return p.evaluate(sel => { const e = document.querySelector(sel); return e ? getComputedStyle(e).display : "missing"; }, sel); };
    assert.equal(await vis("Office", ".dk-switch"), "none"); assert.equal(await vis("Elections", ".rk-switch"), "none");
    await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForTimeout(600);
    const c = await p.evaluate(() => { const e = document.querySelector(".ch67-counts"); return e ? getComputedStyle(e).backgroundColor : "missing"; });
    assert.notEqual(c, "missing", "Stories counts exist"); assert.notEqual(c, "rgba(0, 0, 0, 0)", "counts have a glass background " + c);
    await p.evaluate(() => { tab = "Legislature"; render(); }); await p.waitForTimeout(600);
    const g = await p.evaluate(() => [...document.querySelectorAll(".ch70-col > .lgx-biz, .ch70-col > .lgx-own, .ch70-col > section")].filter(e => !e.matches(".lgx-seating") && !e.querySelector(":scope > .lgx-seating"))/* the floor itself stands on the page */.map(e => getComputedStyle(e).backgroundImage + " " + getComputedStyle(e).backgroundColor));
    assert.ok(g.length >= 2 && g.every(x => /gradient|rgb\(/.test(x)), "Chamber columns have a backing, glass or solid " + JSON.stringify(g));
  });
});
test("launcher Elections: campaign headquarters hero with portrait, name recognition and funds", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Elections"; render(); }); await p.waitForTimeout(700);
    // with an opponent the head-to-head opens the page and shows the player's portrait; without one the hero does
    const r = await p.evaluate(() => { const h = [...document.querySelectorAll("#main-content :is(.el-hero,.el-vs)")].find(e => e.offsetHeight > 0), f = h && h.querySelector("img.pt"); return { has: !!h, face: f && f.getBoundingClientRect().width, top: h && h.getBoundingClientRect().top  }; });
    assert.ok(r.has && r.face >= 80 && r.top < 200, JSON.stringify(r));
    // Money is one press away in a race (the sum stands in the top bar); without a race the head itself gives it.
    const see = () => p.evaluate(() => document.querySelector("#main-content").innerText);
    assert.match(await see(), (await p.evaluate(() => !!G.camp)) ? /Raise money/ : /campaign funds/i); assert.match(await p.evaluate(() => document.body.innerText), /Campaign funds/i);
    await p.evaluate(() => document.querySelectorAll("#main-content details").forEach(d => { d.open = true; })); assert.match(await see(), /\d+% of voters know your name/); // under "Why"
  });
});
// The president's desk is opened on the cabinet choice, whose candidates carry party badges; which crisis tops the desk otherwise varies with the simulation.
// Every text colour on the cream request paper must read on it (WCAG AA 4.5), for a legislator, a governor and a president.
for (const [label, setup] of [["legislator", ""], ["governor", "G.off=1;syncSeat();setExec('gov',G.me);"], ["president", "const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('pres',w,'defeated');G.off=2;tick(1);G.inbox=G.inbox.filter(i=>i.sub==='cab');"]]) test("launcher Office paper is readable for a " + label, async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    await p.evaluate(s => { if (s) { new Function(s)(); } }, "");
    await p.evaluate(s => { (0, eval)("(()=>{" + s + "})()"); tab = "Office"; render(); }, setup); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
      const papers = [...document.querySelectorAll(".dk-main .dk-read:not(.dk-clear)")], bad = [];
      for (const pp of papers) for (const e of pp.querySelectorAll("*")) { if (e.closest("svg.pa")) continue; /* lettering inside a drawing is part of the picture */
        if (!(e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))) continue;
        const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue;
        let bg = null, n = e; while (n && n !== pp && !bg) { const b = getComputedStyle(n).backgroundColor; if (b && !/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(b)) bg = b; n = n.parentElement; }
        if (!bg) bg = "rgb(229, 215, 184)"; /* the paper is a gradient from #f0e6cf to #e5d7b8: test against the darker end */ const a = lum(cs.color), b2 = lum(bg), cr = (Math.max(a, b2) + .05) / (Math.min(a, b2) + .05);
        if (cr < 4.5) bad.push(e.tagName + "." + e.className + " " + cr.toFixed(2) + " '" + e.textContent.trim().slice(0, 30) + "'");
      }
      return { n: papers.length, bad, badges: papers.reduce((a, pp) => a + pp.querySelectorAll(".pb").length, 0) };
    });
    assert.ok(r.n >= 1, "request paper present for " + "a " + JSON.stringify(r)); assert.deepEqual(r.bad, [], "low-contrast text on the paper"); if (label === "president") assert.ok(r.badges >= 1, "the president's paper shows party badges, so they are covered by this check");
  });
});
test("launcher Justice: all five figures of the case file show whole, and none lies over another", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Justice"; render(); }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const t = [...document.querySelectorAll(".cpj-s")].map(l => { const b = l.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, over: l.scrollWidth - l.clientWidth }; }); const h = document.querySelector(".economic-report > header.report-hero"); return { t, hero: h ? getComputedStyle(h).display : "gone" }; });
    assert.equal(r.t.length, 5); assert.ok(r.t.every(x => x.r - x.l >= 150 && x.over <= 1), JSON.stringify(r)); assert.notEqual(r.hero, "none", "the masthead shows the title");
    for (const a of r.t) for (const b of r.t) if (a !== b) assert.ok(a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1, "two figures overlap: " + JSON.stringify([a, b]));
  });
});
test("launcher Laws: the Level column shows the whole word, Press archive labels are readable", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Laws"; render(); }); await p.waitForTimeout(800);
    // a fresh career has no laws yet, so test the register's column rule on a probe row inside the Laws page
    const cols = await p.evaluate(() => { const v = document.querySelector("main.view"), r = document.createElement("div"); r.className = "ch67-row"; v.append(r); const c = getComputedStyle(r).gridTemplateColumns.split(" ").map(parseFloat); r.remove(); return c; });
    assert.equal(cols.length, 6, JSON.stringify(cols)); assert.ok(cols[2] >= 60 && cols[3] >= 60, "Level column wide enough for 'Federal': " + JSON.stringify(cols));
    await p.evaluate(() => { tab = "News"; render(); }); await p.waitForTimeout(800);
    const c = await p.evaluate(() => { const e = document.querySelector(".c105-search label"); return e ? getComputedStyle(e).color : "missing"; });
    const m = c.match(/\d+/g).map(Number); assert.ok(m[0] < 80 && m[1] < 80 && m[2] < 60, "label ink must be dark on the grey panel, got " + c);
  });
});
// Form fields, placeholders, selects and buttons (disabled ones too) must read on their own background on every screen.
test("launcher: controls and placeholders are readable on every screen (4.5:1 where the fill is solid)", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); const bad = []; let checked = 0;
    for (const t of ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]) {
      await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(700);
      const r = await p.evaluate(() => {
        const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
        const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
        const solid = e => { for (let n = e; n && n.tagName !== "HTML"; n = n.parentElement) { const cs = getComputedStyle(n), c = rgb(cs.backgroundColor); if (cs.backgroundImage !== "none") return null; if (c.a > .95) return c; if (c.a > 0) return null; } return null; };
        const out = []; window.__chk = 0;
        for (const e of document.querySelectorAll("main.view button, main.view input, main.view select, main.view textarea")) {
          const b = e.getBoundingClientRect(); if (b.width < 8 || b.height < 8 || getComputedStyle(e).visibility === "hidden") continue;
          const bg = solid(e); if (!bg) continue;
          const cs = getComputedStyle(e); let col = rgb(cs.color); const txt = (e.value && e.tagName !== "SELECT" ? e.value : e.textContent || "").trim();
          let c = col; if (e.tagName === "INPUT" && !e.value && e.placeholder) { c = rgb(getComputedStyle(e, "::placeholder").color); }
          else if (!txt && e.tagName !== "SELECT") continue;
          const a = c.a < 1 ? { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) } : c;
          const L1 = lum(a), L2 = lum(bg), cr = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
          window.__chk++; if (cr < 4.5) out.push(e.tagName + "." + String(e.className).slice(0, 30) + " " + cr.toFixed(2) + " '" + (txt || e.placeholder || "").slice(0, 24) + "'");
        }
        return out;
      });
      r.forEach(x => bad.push(t + ": " + x)); checked += await p.evaluate(() => window.__chk);
    }
    assert.deepEqual(bad, [], "low-contrast controls"); assert.ok(checked >= 40, "the check really looked at controls: " + checked);
  });
});
test("launcher: dead people are marked on their story's face; Elections headquarters wording fits the career; Justice says 'No change yet'", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const found = await p.evaluate(() => { for (let i = 0; i < 12; i++) { const s = G.sx.st.find(x => Object.values(x.cast || {}).some(c => c.k == "p" && who(c.id))); if (s) { const c = Object.values(s.cast).find(c => c.k == "p" && who(c.id)); who(c.id).out = { how: "died", q: G.n.q }; return true; } tick(1); } return false; });
    assert.ok(found, "a story with a person turned up");
    await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForTimeout(800);
    const d = await p.evaluate(() => { return [...document.querySelectorAll(".ch67-face.dead")].map(f => f.textContent.trim()).join("|"); });
    assert.match(d, /Died/);
    await p.evaluate(() => { G.run = "none"; tab = "Elections"; render(); }); await p.waitForTimeout(700);
    const h = await p.evaluate(() => document.querySelector(".el-hero .elh-t") ? document.querySelector(".el-hero .elh-t").textContent : "none");
    assert.ok(/No campaign declared|You hold no office/.test(h) && !/legislative seat\./.test(h), h);
    await p.evaluate(() => { tab = "Justice"; render(); }); await p.waitForTimeout(700);
    const j = await p.evaluate(() => document.querySelector(".cpj-s").textContent);
    assert.ok(!/Down 0%|Up 0%/.test(j), j);
  });
});
test("launcher Elections: rendering the headquarters never changes game state, and wording follows office", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const before = await p.evaluate(() => { G.run = "none"; delete G.me.oo; const s = JSON.stringify(G.me.oo === undefined); tab = "Elections"; render(); return s; });
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({ oo: G.me.oo === undefined, t: document.querySelector(".el-hero .elh-t").textContent }));
    assert.equal(before, "true"); assert.ok(r.oo, "rendering must not create G.me.oo"); assert.ok(/No campaign declared/.test(r.t) && !/hold no office/.test(r.t), r.t);
    await p.evaluate(() => { G.off = -1; render(); }); await p.waitForTimeout(500);
    const t2 = await p.evaluate(() => document.querySelector(".el-hero .elh-t").textContent);
    assert.ok(/You hold no office/.test(t2), t2);
  });
});
test("launcher first year: History shows your portrait milestone on the chart; Energy opens with a one-sentence verdict", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    await p.evaluate(() => { tab = "History"; render(); }); await p.waitForTimeout(800);
    assert.ok(await p.evaluate(() => { const c = document.querySelector(".cp-first"); return !!c && !!c.querySelector("img,svg") && /The road ahead/.test(c.textContent) && !document.querySelector(".cpr-plot"); }), "the first weeks show your face and the road ahead, not a line of one point");
    await p.evaluate(() => { for (let i = 0; i < 4; i++) { if (G.en) enClose(); tick(1); } G.mm = []; QREP = null; tab = "History"; render(); }); await p.waitForTimeout(800);
    const h = await p.evaluate(() => { const m = document.querySelector(".cpr-plot .cpr-mk"); return m ? { face: !!m.querySelector(".cpr-face svg,.cpr-face img"), t: m.textContent } : null; });
    assert.ok(h && h.face && /Your record begins|After your first quarter|Won|Took/.test(h.t), JSON.stringify(h));
    await p.evaluate(() => { tab = "Energy"; render(); }); await p.waitForTimeout(800);
    const e = await p.evaluate(() => { const l = document.querySelector(".ch76-lead"); return l ? l.textContent : "none"; });
    assert.ok(/supplies \d+% of Ohio’s electricity/.test(e) || /supplies \d+% of Texas’s electricity/.test(e) || /^The grid nowExtreme weather/.test(e), e);
  });
});
test("launcher Elections: the headquarters panel shows for a governor who ticked on and for bare out-of-office, even when the race object has no campaign", async () => {
  await withGame(1440, 900, async p => {
    await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; tick(1); const r0 = render; render = function () { }; (0, eval)("(()=>{G.off=1;syncSeat();setExec('gov',G.me);})()"); for (let i = 0; i < 4; i++) { if (G.en) enClose(); G.inbox = []; tick(1); } render = r0; tab = "Elections"; render(); });
    await p.waitForTimeout(800);
    assert.ok(await p.evaluate(() => !!document.querySelector(".el-hero .elh-face")), "governor has the headquarters panel");
    await p.evaluate(() => { G.off = -1; render(); }); await p.waitForTimeout(500);
    assert.ok(await p.evaluate(() => !!document.querySelector(".el-hero .elh-face")), "out of office has the headquarters panel");
  });
});
test("launcher election night: live stage with both candidates and running shares; final margin equals the difference of the shown shares; place is named", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    await p.evaluate(() => { let n = 0; while (!G.en && n < 20) { G.inbox = []; tick(1); n++; } render(); }); await p.waitForTimeout(900);
    const live = await p.evaluate(() => ({ st: document.querySelectorAll(".nva-stage .nva-st").length, big: parseFloat(getComputedStyle(document.querySelector(".nva-st-pct")).fontSize), place: (document.querySelector(".nva-place") || {}).textContent, fit: document.querySelector(".nva-desk").getBoundingClientRect().height }));
    assert.equal(live.st, 2); assert.ok(live.big >= 40, JSON.stringify(live)); assert.equal(live.place, "Texas"); assert.ok(live.fit <= 900, "the live desk fits a 900px window " + live.fit);
    await p.click("text=Next report"); await p.waitForTimeout(500);
    const mid = await p.evaluate(() => [...document.querySelectorAll(".nva-st-pct")].map(e => e.textContent));
    assert.ok(mid.every(t => /^\d+\.\d%$/.test(t)), JSON.stringify(mid));
    await p.click("text=Skip to results"); await p.waitForSelector(".nva-split-d", { timeout: 8000 });
    const fin = await p.evaluate(() => { const sh = [...document.querySelectorAll(".nva-split-d, .nva-split-r")].map(e => parseFloat(e.textContent)); const m = document.querySelector(".nva-margin b:last-of-type"); return { sh, m: m ? parseFloat(m.textContent) : null }; });
    assert.ok(fin.m !== null && fin.sh.length >= 2, JSON.stringify(fin));
    for (let i = 0; i < 12; i++) { const st = await p.evaluate(() => { const s = document.querySelector(".nva-final-stamp"), c = s && s.closest(".nva-result, .nva-card, .night > *"); if (!s) return null; const a = s.getBoundingClientRect(), b = (s.closest("[class*=nva-]:not(.nva-result-head):not(.nva-final-stamp)") || document.body).getBoundingClientRect(); return { r: a.right, lim: document.querySelector(".night .nva-result, .night .nva-final, .nva-result-head").parentElement.getBoundingClientRect().right }; }); if (st) assert.ok(st.r <= st.lim + 1, "the FINAL stamp stays inside its card " + JSON.stringify(st)); await p.waitForTimeout(120); }
    const top = fin.sh.slice(0, 2); assert.ok(Math.abs(Math.abs(top[0] - top[1]) - fin.m) < 0.051, "margin " + fin.m + " vs shown shares " + top);
  });
});
const calm = p => p.waitForFunction(() => !saveBrowserQueueFull(), null, { timeout: 30000 });
test("launcher: the quarter report is its own panel with old to new numbers, one count, dismissed by click or Escape, and drawing it changes nothing", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(500);
    await advQ(p); await p.waitForSelector(".qr", { timeout: 8000 });
    const r = await p.evaluate(() => ({ kick: document.querySelector(".qr .qr-ht small").textContent, figs: [...document.querySelectorAll(".qr-fig")].map(x => x.textContent), desk: document.querySelector(".qr-desk").textContent, toast: !!document.querySelector(".toast-q"), box: document.querySelector(".qr").getBoundingClientRect().toJSON() }));
    assert.equal(r.kick, "Quarter report"); assert.ok(r.figs.length >= 1 && r.figs.every(x => /was /.test(x) || /unchanged/.test(x)), JSON.stringify(r.figs));
    assert.ok(!r.toast, "no second overlay"); assert.match(r.desk, /decisions? (is|are) waiting|desk is clear/);
    const a = await p.evaluate(() => { const j = JSON.stringify(G); render(); render(); return j === JSON.stringify(G); }); assert.ok(a, "drawing the report changed G");
    await p.keyboard.press("Escape"); await p.waitForTimeout(200); assert.equal(await p.locator(".qr").count(), 0, "Escape closes it");
    await calm(p); await advQ(p); await p.waitForSelector(".qr"); await p.click("#qr-ok"); assert.equal(await p.locator(".qr").count(), 0, "Continue closes it");
    await p.evaluate(() => stSet("qr", "brief")); await calm(p); await advQ(p); await p.waitForSelector(".toast-q", { timeout: 8000 }); assert.equal(await p.locator(".qr").count(), 0, "short notice setting");
  });
});
test("launcher: report numbers equal the top bar, Tab stays inside the panel, Open goes to that exact story, focus returns", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(500);
    await calm(p); await advQ(p); await p.waitForSelector(".qr");
    const r = await p.evaluate(() => { const bar = [...document.querySelectorAll(".ribbon *, header *, .topbar *")].map(x => x.textContent.trim()); const top = document.body.innerText; const out = {}; for (const f of document.querySelectorAll(".qr-fig")) out[f.querySelector("small").textContent] = f.querySelector("b").textContent; return { out, budTop: omny(G.bud || 0), cashTop: mny(Math.round(G.cash)), appr: Math.round(appr()) + "%" }; });
    if (r.out["Office budget"]) assert.equal(r.out["Office budget"], r.budTop); if (r.out["Campaign funds"]) assert.equal(r.out["Campaign funds"], r.cashTop); assert.equal(r.out["Job approval"], r.appr);
    const bar = await p.evaluate(() => document.querySelector(".ribbon, .topbar, header.top")?.innerText || ""); if (r.out["Office budget"]) assert.ok(bar.includes(r.out["Office budget"]), "top bar shows " + r.out["Office budget"] + ": " + bar.slice(0, 200));
    for (let i = 0; i < 14; i++) { await p.keyboard.press("Tab"); assert.ok(await p.evaluate(() => !!document.activeElement.closest(".qr")), "Tab escaped the panel at press " + i); }
    for (let i = 0; i < 14; i++) { await p.keyboard.press("Shift+Tab"); assert.ok(await p.evaluate(() => !!document.activeElement.closest(".qr")), "Shift+Tab escaped at press " + i); }
    const sid = await p.evaluate(() => { const e = QREP.ev.find(x => x.sid != null); return e ? e.sid : null; });
    if (sid != null) { await p.locator(".qr-open").first().click(); assert.equal(await p.evaluate(() => SXV), sid, "Open selects that story"); assert.equal(await p.evaluate(() => tab), "Stories"); assert.equal(await p.locator(".qr").count(), 0); }
    else { await p.keyboard.press("Escape"); }
    assert.ok(await p.evaluate(() => !document.activeElement.closest(".qr")), "focus left the panel");
  });
});
for (const kind of ["home", "other", "closed"]) test("launcher: the report's Open button shows the clicked " + kind + " story on screen", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(500);
    await calm(p); await advQ(p); await p.waitForSelector(".qr");
    const sid = await p.evaluate(kind => { const st = G.sx.st.filter(s => s.sc === G.home); const s = st[st.length - 1]; if (kind === "other") s.sc = G.home === "OH" ? "CA" : "OH"; if (kind === "closed") { s.open = false; s.end = G.n.q; } QREP.ev = [{ sid: s.id, t: s.t || "x", x: "", id: null, w: 1 }]; render(); return s.id; }, kind);
    await p.locator(".qr-open").first().click(); await p.waitForTimeout(500);
    const r = await p.evaluate(sid => { const c = document.querySelector('main.view [data-sid="' + sid + '"]'); if (!c) return { found: false }; const b = c.getBoundingClientRect(); return { found: true, top: b.top, bottom: b.bottom, h: innerHeight, sel: SXV, hit: c.classList.contains("qr-hit") || !!c.closest(".qr-hit") }; }, sid);
    assert.ok(r.found, "card for story " + sid + " is on the page: " + await p.evaluate(() => tab + " " + SXV + " " + typeof SXV + " " + [...document.querySelectorAll("[data-sid]")].map(e => e.dataset.sid) + " " + JSON.stringify(G.sx.st.map(s => [s.id, s.open, s.end])) + (document.querySelector(".qr") ? " report still open" : ""))); assert.ok(r.top >= 0 && r.top < r.h - 40, "visible " + JSON.stringify(r));
  });
});
test("launcher Elections: 'Look at another office' opens a readable panel (no text squeezed to zero width)", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Elections"; render(); }); await p.waitForTimeout(700);
    const btn = p.locator("text=Look at another office").first(); if (await btn.count()) await btn.click(); else await p.evaluate(() => cdOpen());
    await p.waitForTimeout(700);
    const r = await p.evaluate(() => [...document.querySelectorAll("main.view p")].filter(e => e.textContent.trim().length > 20 && e.getClientRects().length).map(e => { const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), t: e.textContent.slice(0, 30), per: b.width ? b.height / (e.textContent.length / (b.width / 7)) : 99 }; }).filter(x => x.w < 160 || x.h > 600));
    assert.deepEqual(r, [], "squeezed or oversized paragraphs " + JSON.stringify(r));
  });
});
test("launcher Stories: the stamp never overlaps a long story title", async () => {
  await withGame(1280, 720, async p => {
    await newCareer(p); await p.evaluate(() => { G.sx.st.forEach(s => { if (s.sc === G.home) s.t = "A very long story title that runs across several lines of the card to test the stamp placement here"; }); tab = "Stories"; render(); }); await p.waitForTimeout(700);
    const r = await p.evaluate(() => [...document.querySelectorAll(".ch67-card")].map(c => { const s = c.querySelector(".stamp"), h = c.querySelector("h3"); if (!s || !h) return null; const a = s.getBoundingClientRect(), t = h.getBoundingClientRect(); return !(a.bottom <= t.top || a.top >= t.bottom || a.right <= t.left || a.left >= t.right); }).filter(x => x !== null));
    assert.ok(r.length >= 1, "cards with stamps exist"); assert.ok(r.every(x => x === false), JSON.stringify(r));
  });
});
test("launcher dossier: wider drawer, large portrait, close button clear of the header, drawing it changes nothing", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const j0 = await p.evaluate(() => JSON.stringify(G));
    await p.evaluate(() => { const m = members(pch()).find(x => !x.P); openPro(m.id); }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const d = document.querySelector('.drawer[aria-label="Profile"]'), x = d.querySelector(".x").getBoundingClientRect(), h = d.querySelector(".profile-identity").getBoundingClientRect(), pt = d.querySelector(".profile-portrait img, .profile-portrait svg, .profile-portrait .pt").getBoundingClientRect(); return { w: d.getBoundingClientRect().width, xb: x.bottom, ht: h.top, pw: pt.width }; });
    assert.ok(r.w >= 580, JSON.stringify(r)); assert.ok(r.xb <= r.ht + 1, "close button above the header " + JSON.stringify(r)); assert.ok(r.pw >= 120, "portrait " + JSON.stringify(r));
    assert.equal(await p.evaluate(() => JSON.stringify(G)), j0, "opening the dossier changed the career");
  });
});
test("launcher arrival: portrait and place first, two sentences, three first steps, platform still choosable, detail folded", async () => {
  await withGame(1440, 900, async p => {
    await p.evaluate(() => 0); await newCareer(p); await p.evaluate(() => { G.intro = 1; tab = "Office"; render(); }); await p.waitForTimeout(700);
    const r = await p.evaluate(() => { const a = document.querySelector(".arrival"); if (!a) return null; return { steps: a.querySelectorAll(".ar-step").length, lede: a.querySelector(".ar-lede").textContent, face: a.querySelector(".ar-face").getBoundingClientRect().width, chips: a.querySelectorAll(".ar-step.ar-wide button").length, more: a.querySelector(".fd-more").open, h: a.getBoundingClientRect().height, name: a.querySelector("h2").textContent, noHero: getComputedStyle(document.querySelector(".dk-hero")).display === "none", paintW: a.querySelector(".ar-scene img") ? a.querySelector(".ar-scene img").getBoundingClientRect().width : 0, aw: a.getBoundingClientRect().width }; });
    assert.ok(r, "arrival card exists"); assert.equal(r.steps, 3); assert.ok(r.face >= 100, "portrait " + r.face); assert.ok(r.chips >= 5 && r.noHero, "platform issues can still be chosen " + r.chips); assert.equal(r.more, false); assert.ok(r.paintW >= r.aw - 4, "the painting fills the panel " + r.paintW + " of " + r.aw);
    assert.ok((r.lede.match(/[.!?](\s|$)/g) || []).length <= 2, "two sentences: " + r.lede); assert.match(r.name, /Dana Whitfield/); assert.ok(r.h < 660, "compact " + r.h);
    await p.getByRole("button", { name: "Open the Drafting desk" }).click(); assert.equal(await p.evaluate(() => tab), "Draft");
  });
});
test("launcher dossier: who, where you stand, what they want (full sentence), allies as faces, what you can do, a place for how they deal with people", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const j0 = await p.evaluate(() => JSON.stringify(G));
    await p.evaluate(() => { const m = members(pch()).find(x => !x.P); openPro(m.id); }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => { const d = document.querySelector('.drawer[aria-label="Profile"]'), q = s => d.querySelector(s); return { style: !!q('[data-slot="personality"]'), stand: !!q(".pro-meter"), want: q(".pro-want p") && q(".pro-want p").textContent, act: !!q(".pro-act"), more: !!q("details.pro-more"), nm: d.querySelector("h2").textContent, faces: d.querySelectorAll(".pro-face").length, votes: /Recent votes/i.test(d.textContent), mem: /What (?:she|he) remembers about you/i.test(d.textContent) }; });
    assert.ok(r.style && r.stand && r.act && r.more && r.votes && r.mem, JSON.stringify(r)); assert.ok(r.want.startsWith(r.nm.split(" ")[0] + " "), "full sentence: " + r.want);
    if (r.faces) { await p.locator(".pro-face").first().click(); await p.waitForTimeout(500); assert.notEqual(await p.evaluate(() => document.querySelector('.drawer[aria-label="Profile"] h2').textContent), r.nm, "clicking an ally opens that person"); }
    await p.evaluate(() => { PRO = null; render(); }); assert.equal(await p.evaluate(() => JSON.stringify(G)), j0, "opening dossiers changed the career");
  });
});
test("launcher: someone without a painting shows readable initials; paper headings have no dark glow", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { G.off = 2; tab = "Office"; render(); }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => new Promise(res => { const m = document.querySelector("main.view"); m.insertAdjacentHTML("afterbegin", '<section class="c office-desk office-decide"><header class="office-sec-head"><div><small class="command-kicker">Executive desk</small><h2>Name your Secretary</h2></div></header><div class="office-choice"><img class="pt pf" src="assets/portraits/nope999a.webp" width="40" height="48" alt="Portrait of Lee Ramirez" onerror="pfRecover(this)"><div><b>Lee Ramirez</b></div></div></section>');
      setTimeout(() => { const f = document.querySelector(".office-choice > .portrait-error"), b = f && f.querySelector("b"), h = document.querySelector(".office-decide h2"), k = document.querySelector(".office-decide .command-kicker"); const lum = c => { const v = c.match(/\d+/g).slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
        res(f ? { txt: b.textContent, fg: getComputedStyle(b).color, bg: getComputedStyle(f).backgroundColor, ratio: (Math.max(lum(getComputedStyle(b).color), lum(getComputedStyle(f).backgroundColor)) + .05) / (Math.min(lum(getComputedStyle(b).color), lum(getComputedStyle(f).backgroundColor)) + .05), sh: getComputedStyle(h).textShadow, ksh: getComputedStyle(k).textShadow } : null); }, 600); }));
    assert.ok(r, "fallback appears"); assert.equal(r.txt, "LR"); assert.ok(r.ratio >= 4.5, "initials contrast " + JSON.stringify(r)); assert.equal(r.sh, "none"); assert.equal(r.ksh, "none");
  });
});
const DOSSIER_INK = () => { const d = document.querySelector('.drawer[aria-label="Profile"], .r80-doss .drawer'); if (!d) return ["no drawer"]; const rgb = c => (c.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number), lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const bg = e => { for (let n = e; n && n !== document.body; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length < 4 || c[3] > .5) return c; } return [22, 35, 46, 1]; };
  const bad = []; for (const e of d.querySelectorAll("*")) { if (!e.offsetParent && e !== d) continue; let own = ""; for (const n of e.childNodes) if (n.nodeType === 3) own += n.textContent; own = own.trim(); if (own.length < 2) continue; const f = rgb(getComputedStyle(e).color), b = bg(e), L1 = lum(f), L2 = lum(b), r = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); if (r < 4.5) bad.push(e.tagName + "." + (e.className + "").slice(0, 24) + " " + r.toFixed(1) + " “" + own.slice(0, 22) + "”"); } return bad; };
test("launcher dossier: readable ink for a friend, a rival, a stranger, someone who died and yourself; nothing to ask of the dead; an executive is not told to draft a bill", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const ids = await p.evaluate(() => { const M = members(pch()).filter(x => !x.P), a = M[3], r = M[7], s = M[12], d = M[15]; remember(a, "help", 12, "You backed their bill"); a.kept = 2; remember(r, "hurt", -14, "You voted against their amendment"); r.rv = 1; r.wb = 2; d.out = { q: G.n.q, how: "died" }; const ag = (G.ex && G.ex.ag || [])[0]; return { a: a.id, r: r.id, s: s.id, d: d.id }; });
    for (const [k, id] of Object.entries(ids)) { await p.evaluate(id => { openPro(id); }, id); await p.waitForTimeout(700); const bad = await p.evaluate(DOSSIER_INK); assert.deepEqual(bad, [], "unreadable ink in the " + k + " dossier"); const hov = p.locator(".pro-face").first(); if (await hov.count()) { await hov.hover(); await p.waitForTimeout(150); assert.deepEqual(await p.evaluate(DOSSIER_INK), [], "unreadable ink while hovering an ally in " + k); } await p.evaluate(() => { PRO = null; render(); }); }
    await p.evaluate(id => openPro(id), ids.d); await p.waitForTimeout(600);
    const dead = await p.evaluate(() => { const d = document.querySelector('.drawer[aria-label="Profile"]'); return { tag: !!d.querySelector(".pro-gone"), talk: d.querySelectorAll(".pro-talk").length, txt: d.querySelector(".pro-act").textContent }; });
    assert.ok(dead.tag, "says they died near the name"); assert.equal(dead.talk, 0); assert.match(dead.txt, /died/);
    const before = await p.evaluate(id => { const c = G.cap; const b = G.bills[0]; talk(id, b ? b.id : 1); return { c, c2: G.cap }; }, ids.d); assert.equal(before.c, before.c2, "talking to the dead spent a schedule slot");
    const fonts = await p.evaluate(id => { openPro(id); const d = document.querySelector('.drawer[aria-label="Profile"]'); const ff = e => e ? getComputedStyle(e).fontFamily : "none"; return { drawer: ff(d.querySelector("h2")), bio: ff(d.querySelector(".profile-identity + p, .pro-bio, .profile-bio") || d.querySelectorAll("p")[0]), stand: ff(d.querySelector(".pro-stand h3")), page: ff(document.querySelector(".shell main h1, .shell main h2")) }; }, ids.d);
    assert.equal(fonts.drawer, fonts.page, "dossier heading uses the page serif"); assert.equal(fonts.stand, fonts.page, "dossier standing line uses the page serif"); assert.equal(fonts.bio, fonts.page, "dossier biography uses the page serif");
    const bio = await p.evaluate(() => document.querySelector('.drawer[aria-label="Profile"] p.memo').textContent);
    assert.ok(bio.length > 80, "a biography was read: " + bio); assert.doesNotMatch(bio, /\b(still|says|is a|is an|cares most|worked as a retired)\b/, "biography of someone who died is past tense: " + bio);
    assert.doesNotMatch(await p.evaluate(() => document.querySelector(".pro-act").textContent), /Nothing can be asked/);
    await p.evaluate(() => { G.off = 1; PRO = null; render(); }); await p.evaluate(id => openPro(id), ids.a); await p.waitForTimeout(600);
    assert.doesNotMatch(await p.evaluate(() => document.querySelector(".pro-act").textContent), /no bill before the chamber|Write one in the Drafting desk/, "an executive is not told to draft a bill");
    await p.evaluate(() => { PRO = null; tab = "Office"; render(); }); await p.waitForTimeout(500);
    const counts = await p.evaluate(() => ({ list: +(document.querySelector('nav[aria-label="Waiting on you"] h3 b') || {}).textContent, nav: +(((document.querySelector('.nav button[aria-current], .nav .on, nav button.on') || {}).textContent || "").match(/\d+/) || [NaN])[0], bar: +((document.querySelector("#bar .dec, .dec") || {}).textContent || "").match(/\d+/) }));
    assert.equal(counts.list, counts.bar, "as governor the desk list and the bottom bar count the same things");
    await p.evaluate(() => { PRO = null; G.off = 0; render(); });
    await p.evaluate(() => openPro(0)); await p.waitForTimeout(500); assert.deepEqual(await p.evaluate(DOSSIER_INK), [], "unreadable ink in your own dossier");
  });
});
for (const W of [1440, 1280]) test("launcher dossier in the People pane at " + W + ": readable on every line, nothing repeated, header on few lines", async () => {
  await withGame(W, 900, async p => {
    await newCareer(p);
    const ids = await p.evaluate(() => { const M = members(pch()).filter(x => !x.P), a = M[3], r = M[7], s = M[12], d = M[15]; remember(a, "help", 12, "You backed their bill"); remember(a, "kept", 4, "you kept your word on a vote"); a.fd = M[9].id; remember(r, "hurt", -14, "You voted against their amendment"); r.rv = 1; r.wb = 2; d.out = { q: G.n.q, how: "died" }; tab = "People"; render(); return { a: a.id, r: r.id, s: s.id, d: d.id }; });
    await p.waitForTimeout(1200);
    for (const [k, id] of Object.entries(ids)) {
      await p.evaluate(id => S80open(id), id); await p.waitForTimeout(700);
      const info = await p.evaluate(() => { const d = document.querySelector(".r80-doss .drawer"); if (!d) return null; const r = d.getBoundingClientRect(), h = d.querySelector(".profile-identity h2").getBoundingClientRect(), txt = d.textContent; return { w: Math.round(r.width), h2: Math.round(h.height), glance: !!d.querySelector(".r80-glance"), born: (txt.match(/born \d{4}/gi) || []).length, bars: d.querySelectorAll(".pro-track").length, mem: (txt.match(/you backed their bill/gi) || []).length }; });
      assert.ok(info, "the pane opened for " + k); assert.ok(info.w >= 380, "pane is wide enough: " + info.w); assert.ok(info.h2 < 90, "name does not wrap over many lines: " + info.h2);
      assert.equal(info.glance, false, "no second facts table"); assert.ok(info.born <= 1, "age/birth stated once"); assert.equal(info.bars, 1, "one standing bar"); assert.ok(info.mem <= 1, "each dealing listed once in " + k);
      assert.deepEqual(await p.evaluate(DOSSIER_INK), [], "unreadable ink in the pane for " + k + " at " + W);
      for (const f of await p.$$(".r80-doss .pro-face")) { await f.hover(); await p.waitForTimeout(120); assert.deepEqual(await p.evaluate(DOSSIER_INK), [], "unreadable ink hovering an ally in the pane"); }
    }
  });
});
for (const W of [1440, 1280]) test("launcher People page at " + W + ": one compact top band with the leaders' paintings, roster starts high, header has no stray dot or birth year", async () => {
  await withGame(W, 900, async p => {
    await newCareer(p);
    await p.evaluate(() => { tab = "People"; render(); }); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const ps = [...document.querySelectorAll(".r80-row")].slice(0, 6).map(i => { const e = i.querySelector("img"); return e ? Math.round(e.getBoundingClientRect().width) : 0; }), strip = document.querySelector(".people-strip").getBoundingClientRect().width, rs = document.querySelector(".r80-main, .r80-grid"), sc = document.querySelector('main.view[data-screen="People"] header.scene').getBoundingClientRect(); return { ps, strip, scene: Math.round(sc.height), roster: Math.round(rs.getBoundingClientRect().top) }; });
    assert.ok(r.ps.length === 6 && r.ps.every(w => w >= 40), "the leaders open the list with their paintings: " + r.ps); assert.equal(r.strip, 0, "the same leaders are not shown a second time above it"); assert.ok(r.scene <= 120, "top band is compact: " + r.scene); assert.ok(r.roster <= 850, /* one person stands on the page first; the list still begins in the window */ "the list starts high: " + r.roster);
    // A narrow window keeps the same list: the row of leaders above it repeated its first rows.
    const ink = () => p.evaluate(() => { const e = document.querySelector(".r80-row b"), c = getComputedStyle(e).color.match(/[\d.]+/g).map(Number); return Math.min(c[0], c[1], c[2]); });
    await p.setViewportSize({ width: 860, height: 900 }); await p.waitForTimeout(500);
    assert.ok(await p.evaluate(() => Math.min(...[...document.querySelectorAll(".r80-row")].slice(0, 6).map(e => (e.querySelector("img") || document.head).getBoundingClientRect().width))) >= 40, "leaders are painted in a narrow window");
    assert.equal(await p.evaluate(() => [...document.querySelectorAll(".r80-row .r80-badge")].slice(0, 6).every(s => s.clientHeight > 0 && s.scrollHeight <= s.clientHeight + 1)), true, "no leader title is cut off");
    assert.ok(await ink() >= 200, "leader name readable at rest");
    await p.hover(".r80-row"); await p.waitForTimeout(250); assert.ok(await ink() >= 200, "leader name readable on hover");
    await p.mouse.move(2, 2); assert.ok(await p.evaluate(() => { const e = document.querySelector(".r80-row"), f = e.matches("button,a,[tabindex]") ? e : e.querySelector("button,a,[tabindex]"); f.focus(); return e.contains(document.activeElement); }), "a row takes keyboard focus"); await p.waitForTimeout(250); assert.ok(await ink() >= 200, "leader name readable on keyboard focus");
    await p.setViewportSize({ width: W, height: 900 }); await p.waitForTimeout(500);
    const id = await p.evaluate(() => members(pch()).filter(x => !x.P)[3].id); await p.evaluate(id => S80open(id), id); await p.waitForTimeout(700);
    const h = await p.evaluate(() => { const d = document.querySelector(".r80-doss .drawer"), m = d.querySelector(".profile-identity .m"), x = d.querySelector(".x").getBoundingClientRect(), c = d.querySelector(".profile-identity"), W = document.createTreeWalker(c, NodeFilter.SHOW_TEXT), B = [c.querySelector(".profile-portrait").getBoundingClientRect()]; while (W.nextNode()) if (W.currentNode.data.trim()) { const g = document.createRange(); g.selectNodeContents(W.currentNode); B.push(...g.getClientRects()); } const txt = m.textContent, lines = [...m.querySelectorAll(".nw")].map(e => Math.round(e.getBoundingClientRect().left)); return { txt, startDot: /^\s*·/.test(txt), born: /born/i.test(d.textContent.slice(0, 600)), overlap: B.some(c => !(x.right <= c.left || x.left >= c.right || x.bottom <= c.top || x.top >= c.bottom)) }; });
    assert.equal(h.born, false, "age only, no birth year"); assert.equal(h.startDot, false); assert.equal(await p.evaluate(() => { const d = document.querySelector(".r80-doss .drawer").getBoundingClientRect(), x = document.querySelector(".r80-doss .drawer .x").getBoundingClientRect(); return x.left >= d.left && x.right <= d.right + 1 && x.top >= d.top && x.bottom <= d.bottom; }), true, "the close button sits inside the pane");
    assert.equal(h.overlap, false, "the close button covers neither the portrait nor any words of the header card");
    assert.doesNotMatch(await p.evaluate(() => document.querySelector(".r80-doss .pro-style").textContent), /record is below/, "the line says something true about the dealings");
  });
});
test("launcher dossier: a broken promise of yours shows next to theirs", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const id = await p.evaluate(() => { const m = members(pch()).filter(x => !x.P)[5]; remember(m, "betray", -14, "you broke your word: Schools Investment Act"); remember(m, "kept", 6, "you kept your word: Roads Bill"); remember(m, "kept", 6, "you kept your word: Water Bill"); return m.id; });
    await p.evaluate(id => openPro(id), id); await p.waitForTimeout(600);
    const txt = await p.evaluate(() => [...document.querySelectorAll('.drawer[aria-label="Profile"] .pro-kept')].map(e => e.textContent.replace(/\s+/g, " ")).join(" | "));
    assert.match(txt, /(?:His|Her) promises, to you and to colleagues: 0 kept · 0 broken/); assert.match(txt, /Your promises to (?:him|her): 2 kept · 1 broken/);
  });
});
for (const W of [1440, 1280]) test("launcher Courts at " + W + ": the bench is one row of poster paintings and the docket comes first when cases are pending", async () => {
  await withGame(W, 720, async p => {
    await newCareer(p);
    const geo = async () => p.evaluate(() => { const b = document.querySelector(".judicial-bench"), d = document.querySelector(".court-docket"), im = [...b.querySelectorAll(".jus .pf img, .jus .pf .pt")].map(i => Math.round(i.getBoundingClientRect().width)), seats = [...b.querySelectorAll(".jus-more")].length, br = b.getBoundingClientRect(), dr = d.getBoundingClientRect(); return { bh: Math.round(br.height), bt: Math.round(br.top), dt: Math.round(dr.top), im, seats, hasCases: d.classList.contains("has-cases"), cols: getComputedStyle(b.querySelector(".bench")).gridTemplateColumns.split(" ").length }; });
    await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); tab = "Courts"; PRO = null; render(); }); await p.waitForTimeout(800);
    const a = await geo();
    assert.ok(a.bh <= 640, "the bench is compact: " + a.bh); assert.ok(a.im.length >= 5 && a.im.every(w => w >= 78 && w <= 172), "poster paintings 78-172px: " + a.im); /* the whole executive bench is available before the first case */ assert.ok(await p.evaluate(() => { const J = [...document.querySelectorAll(".judicial-bench .jus")]; return J.length >= 5 && !J.some(j => j.querySelector(".pf-plate")); }), "no judge is shown by initials"); assert.ok(a.seats >= 5, "how each justice was seated is still there"); assert.ok(a.cols >= 2, "judges sit in columns");
    assert.equal(a.hasCases, false); assert.ok(a.dt === 0 || a.bt < a.dt, "with no case pending the docket is not shown, or the bench stays first"); assert.ok(await p.evaluate(() => /No law is being challenged now/.test(document.querySelector("#main-content").innerText)), "the page still says that nothing is before the court");
    await p.evaluate(() => { ctOpen({ lv: "S", src: "law", t: "Fast-track permits", claim: "fed", own: 1, pl: "state" }, null); render(); }); await p.waitForTimeout(600);
    await p.evaluate(() => { pid75Sync("test"); render(); }); await p.waitForTimeout(500);
    const c = await geo(); assert.ok(c.im.length >= 5 && c.im.every(w => w >= 78 && w <= 172), "with a case of the player's pending every judge is painted: " + c.im);
    assert.equal(c.hasCases, true); // the headline over the bench names the coming ruling, so a pending case is still the first thing read; the docket itself follows the judges
    const first = await p.evaluate(() => { const top = e => e ? e.getBoundingClientRect().top : null, l = document.querySelector(".ct-lead"), x = [...document.querySelectorAll("#main-content *")].find(e => /Lawsuit: .* No\. \d/.test(e.textContent) && e.children.length === 0 && e.offsetWidth); return { ly: top(l), lead: l && l.innerText, cy: top(x) }; }); // the decision on the case comes first, then what the courts could change, then the judges
    assert.ok(first.cy !== null && first.cy < 400, "your decision on the lawsuit opens the page: " + JSON.stringify(first)); assert.ok(/ruling/i.test(first.lead) && first.ly > first.cy && first.ly < c.bt, "the coming ruling is told above the bench: " + JSON.stringify([first, c]));
    await p.evaluate(() => { const B = benchOf("S").filter(Boolean); G.ct.cs.push({ id: 9001, lv: "S", st: "closed", own: 1, nm: "Test v. State", sub: "Fast-track permits", claim: "fed", q: G.n.q, provs: [], hist: [{ tier: 2, k: "Supreme Court ruling", inv: [], vt: [{ d: "x", y: 1, n: 1, j: [{ id: B[0].id, inv: true }, { id: B[1].id, inv: false }] }, { d: "y", y: 2, n: 0, j: [{ id: B[0].id, inv: false }, { id: B[1].id, inv: false }] }] }] }); window.__J = [B[0].id, B[1].id, B[2].id]; render(); }); await p.waitForTimeout(500);
    const rec = await p.evaluate(() => __J.map(id => { const j = document.querySelector(`.judicial-bench .jus [onclick="openPro(${id})"]`).closest(".jus"); return (j.querySelector(".jus-rec") || {}).textContent || ""; }));
    assert.match(rec[0], /voted to strike 1 provision, to uphold 1/); assert.match(rec[1], /voted to strike 0 provisions, to uphold 2/); assert.equal(rec[2], "", "a justice with no vote on your laws gets no line");
  });
});
test("launcher: every heading on every page is in the game's own fonts, the Georgia name draws as the game's serif, icons sit in the middle of their circles, the drafting label is readable and Laws shows what is before the legislature", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); QREP = null; });
    const bad = [], icon = [];
    for (const t of ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]) {
      await p.evaluate(t => { PRO = null; QREP = null; tab = t; render(); }, t); await p.waitForTimeout(450);
      const r = await p.evaluate(() => { const o = []; for (const h of document.querySelectorAll("main.view h1, main.view h2, main.view h3, main.view h4")) { if (!h.offsetParent) continue; const f = getComputedStyle(h).fontFamily; if (!/^"?(Republic (Serif|Sans)|IBM Plex|Georgia)/.test(f)) o.push(f.slice(0, 30) + " " + h.textContent.trim().slice(0, 24)); } const em = document.querySelector(".report-hero-emblem"), c = em && em.querySelector("svg, .ic"); let off = 0; if (em && c) { const a = em.getBoundingClientRect(), b = c.getBoundingClientRect(); off = Math.max(Math.abs((a.left + a.width / 2) - (b.left + b.width / 2)), Math.abs((a.top + a.height / 2) - (b.top + b.height / 2))); } return { o, off }; });
      bad.push(...r.o.map(x => t + ": " + x)); if (r.off > 2.5) icon.push(t + " " + r.off.toFixed(1));
    }
    assert.deepEqual(bad, [], "headings outside the game's fonts"); assert.deepEqual(icon, [], "icon off centre in its circle");
    const alias = await p.evaluate(async () => { await document.fonts.ready; const f = [...document.fonts].filter(x => x.family.replace(/"/g, "") === "Georgia"); return { n: f.length, ok: f.length > 0 && document.fonts.check("20px Georgia"), loaded: f.some(x => x.status === "loaded") }; });
    assert.ok(alias.n >= 2, "Georgia is mapped to the game's serif faces"); assert.ok(alias.loaded, "the serif faces behind the Georgia name load");
    await p.evaluate(() => { tab = "Draft"; render(); }); await p.waitForTimeout(500);
    const lab = await p.evaluate(() => { const rgb = c => (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number), lum = c => { const v = c.slice(0, 3).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, e = document.querySelector(".draft-actions"), f = rgb(getComputedStyle(e).color); let n = e, b = [22, 35, 46]; for (; n && n !== document.body; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length < 4 || c[3] > .5) { b = c; break; } } const L1 = lum(f), L2 = lum(b); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); });
    assert.ok(lab >= 4.5, "drafting label contrast " + lab.toFixed(1));
    await p.evaluate(() => { tab = "Laws"; render(); }); await p.waitForTimeout(600);
    const pend = await p.evaluate(() => ({ n: document.querySelectorAll(".law-pending .law-pending-row").length, bills: G.bills.filter(b => ["exec", "conference", "calendar", "committee"].includes(b.st)).length }));
    assert.ok(pend.bills > 0 && pend.n > 0 && pend.n <= 6, "Laws lists bills before the legislature: " + JSON.stringify(pend));
  });
});
test("launcher: governor years read correctly: no state sues itself, Laws shows bills beside the lawbook, plain receipts, named roles on a bill, a request goes through a member, prison sparkline matches its load", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); QREP = null; G.bud = Math.max(G.bud || 0, OFFB[G.off] || 0);
      ctOpen({ lv: "S", src: "law", t: "Fast-track permits", claim: "fed", own: 1, pl: "state" }, null); ctOpen({ lv: "S", src: "law", t: "Safe Streets Act", claim: "dueproc", own: 1, pl: "state" }, null); });
    const cs = await p.evaluate(() => G.ct.cs.map(c => c.nm));
    assert.ok(cs.length >= 2); for (const n of cs) { const [a, b] = n.split(" v. "); assert.notEqual(a, b, "a state cannot sue itself: " + n); assert.ok(!/\bTX\b/.test(n), "state written in full: " + n); }
    const cl = await p.evaluate(() => { const mk = (id, res, y, n) => ({ id, lv: "S", st: "closed", res, own: 1, nm: "Test Group v. State of Texas", sub: "Act " + id, claim: "commerce", q: G.n.q - 3, end: G.n.q - 1, claim_: 1, provs: [{ i: 0, desc: "x", t: "sp" }], inv: [], lines: [], hist: [{ tier: 2, k: "Supreme Court ruling", inv: y > n ? [0] : [], vt: [{ d: "x", y, n }] }] });
      G.ct.cs.push(mk(9101, "upheld", 0, 7), mk(9102, "struck", 5, 2), mk(9103, "partial", 2, 5)); tab = "Courts"; render();
      const x = document.body.innerText; return { up: /Upheld 7–0/.test(x), st: /Struck down 5–2/.test(x), pa: /Partly struck down · lead provision upheld 5–2/.test(x), old: /lead vote|measure upheld/.test(x) }; });
    assert.deepEqual(cl, { up: true, st: true, pa: true, old: false }, "the winning side's number comes first in every closed ruling");
    await p.evaluate(() => { const s = G.S[G.home], text = "raise minimum wage by $1", r = parse(text, s, false); enact(s, { t: "Minimum Wage Act", p: r.P, dl: r.dl }, text, G.n.q); tab = "Laws"; render(); }); await p.waitForTimeout(700);
    const L = await p.evaluate(() => { const pe = document.querySelector(".ch67-left .law-pending"); const q = [...document.querySelectorAll(".ch67-prov p")].map(x => x.textContent.trim()); return { inLeft: !!pe, rows: document.querySelectorAll(".law-pending-row").length, fedInState: /U\.S\./.test(pe ? pe.textContent : ""), lower: q.filter(x => /^[a-z]/.test(x)), h2: [...document.querySelectorAll(".ch67-detail h2")].map(x => x.textContent), notes: [...document.querySelectorAll(".law-record-applied")].map(x => x.textContent) }; });
    assert.ok(L.inLeft, "bills before the legislature sit under the lawbook list, not below the fold"); assert.ok(L.rows >= 1); assert.ok(!L.fedInState, "a governor sees the state's bills");
    assert.deepEqual(L.lower, [], "provisions start with a capital"); assert.ok(L.h2.every(x => !/^\[Federal\]/.test(x)), "no [Federal] repeated in the title");
    assert.ok(L.notes.every(x => !/policy bounds|Last activation/.test(x)), "receipts in plain words: " + L.notes.join("|"));
    await p.evaluate(() => { tab = "Elections"; render(); }); await p.waitForTimeout(600);
    const vs = await p.evaluate(() => { const C = G.camp, d = elPollData(C), h = d ? elVersusH(C, d) : "", other = cand(C, G.me.p === "D" ? "R" : "D"); return { ph: C && C.ph, has: !!h, otherName: other && other.nm, inHtml: !!other && h.includes(other.nm.replace(/&/g, "&amp;")), sameParty: [...h.matchAll(/vs-c vs-(?!me)/g)].length };
    });
    assert.equal(vs.ph, "prim", "the staged race is in its primary"); assert.ok(vs.has, "head to head is shown"); assert.ok(vs.inHtml, "before the primary the head-to-head names the other party's likely nominee: " + vs.otherName);
    const wd = await p.evaluate(() => ({ fed: D({ t: "tax", k: "sal", d: .25 }, G.S[G.home], true), st: D({ t: "tax", k: "sal", d: .25 }, G.S[G.home], false), note: lawRecordBoundedNote({ p: { t: "sp" }, rt: { boundedDelta: 52.1 } }) }));
    assert.match(wd.fed, /federal excise taxes/); assert.ok(!/sales/.test(wd.fed)); assert.match(wd.st, /sales tax/); assert.match(wd.note, /\$52\.10 per resident/);
    const el = await p.evaluate(() => { const a = s => { const e = document.querySelector(s); return e ? +(getComputedStyle(e).backgroundColor.match(/[\d.]+/g)[3] ?? 1) : null; }; const c = document.querySelector(".rk-cd > .c"); return { road: a(".cp-road"), box: c ? getComputedStyle(c).borderTopWidth : "none" }; });
    assert.ok(el.road >= .9, "the road-ahead table sits on a solid panel, not the photograph: " + el.road); assert.ok(el.box === "none" || el.box === "0px", "no frame inside a frame on the campaign box");
    await p.evaluate(() => { tab = "Draft"; render(); }); await p.waitForTimeout(500);
    const d = await p.evaluate(() => document.querySelector(".dfstart") ? document.querySelector(".dfstart").textContent : "");
    if (d) { assert.ok(!/You have not filed a bill yet/.test(d)); assert.match(d, /files it for you/); assert.ok(!/your district/.test(d)); }
    const desk = await p.evaluate(() => { const b = G.bills.find(x => x.st === "committee" && x.sp && x.sp.id); b.st = "exec"; b.lvl = "S"; b.carry = (members("SS").find(m => !m.P && m.id !== b.sp.id) || {}).id; return deskH(b).join ? deskH(b).join(" ") : String(deskH(b)); });
    assert.match(desk, /Introduced by .*carried in the other chamber by/s, "sponsor and second-chamber carrier named as different roles");
    const tone = await p.evaluate(() => { const s = G.S[G.home], J = s.jx; J.oc = .98; return /#e6b45c/.test(jMine(s, J)); });
    assert.ok(tone, "a prison at 98% full draws in amber");
  });
});
test("launcher: after a defeat the office closes its letters at once and the desk offers a comeback, not the chamber", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const r = await p.evaluate(() => { G.inbox.push({ id: G.iid++, k: "con", q: G.n.q, due: G.n.q + 3, st: "open", t: "Letter from Test", body: "x" }); G.off = -1; G.bud = 0; closeOfficeItems(); QREP = null; tab = "Office"; render(); const open = G.inbox.filter(i => i.k === "con" && i.st === "open").length; return { open, txt: document.body.innerText }; });
    assert.equal(r.open, 0, "a letter to a seat the player no longer holds is closed immediately");
    assert.match(r.txt, /You are out of office\./); assert.match(r.txt, /Plan your comeback/); assert.ok(!/Open the Chamber/.test(r.txt), "no chamber shortcut without a seat");
    assert.match(r.txt, /name recognition/i, "how many voters know the name stands in the top bar"); assert.ok(!/your first quarters/i.test(r.txt), "not labelled as a first quarter");
  });
});
test("launcher: after a real defeat the desk says who won, by how much and what the player leaves behind; popups use the game's own faces; the signed bill lists every provision", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const r = await p.evaluate(() => {
      G.me.acc = [{ q: 1, t: "Safe Streets Act", iss: [], ch: "SH" }]; G.me.loss = { yr: 2028, ok: "seat", w: "Luis Yoder", wp: "R", prim: false, ws: 54.2, sh: 45.8, of: "state legislative" }; G.off = -1; G.bud = 0; closeOfficeItems(); QREP = null; tab = "Office"; render();
      const t = document.querySelector(".dk-clear") ? document.querySelector(".dk-clear").innerText : "";
      G.off = 1; G.mm = []; G.me.loss = null;
      moment("law9", "You signed it into law", "Safe Streets Act", [["What it does:", provSent([{ t: "jus", k: "police", d: .14 }, { t: "sent", cat: "v", m: 1.2 }], false)], ["Your term:", `x`]]); render();
      const mm = document.querySelector(".mmc"), f = s => getComputedStyle(mm.querySelector(s)).fontFamily, shell = getComputedStyle(document.querySelector(".shell")).fontFamily;
      return { t, txt: mm.innerText, kick: f(".kick"), btn: f("button"), shell, h2: f(".mmh-t h2") };
    });
    assert.match(r.t, /You lost the state legislative race to Luis Yoder/); assert.match(r.t, /54\.2% to your 45\.8%, a margin of 8\.4 points/); assert.match(r.t, /Safe Streets Act/);
    assert.match(r.txt, /Increase funding for policing[^.]*\. Lengthen sentences for violent crime by 20%\./, "every provision, each starting with a capital: " + r.txt);
    assert.equal(r.kick, r.shell, "popup labels use the page's sans"); assert.equal(r.btn, r.shell); assert.match(r.h2, /Republic Serif/);
    assert.ok(!/the game starts your term/i.test(JSON.stringify(r)));
  });
});
test("launcher: the review step is a titled file (beliefs table, platform chips, first office with the state) and its seat promise matches the district the game deals", async () => {
  await withGame(1440, 900, async p => {
    const r = await p.evaluate(() => { MN.on = 1; MN.v = "new"; MN.step = 5; NG.nm = "Marcus Hale"; NG.st = "OH"; NG.pa = "D"; NG.pri = ["edu", "hlt"]; NG.start = "office"; NG.se = "up"; render(); return { h: document.querySelector("#stp h2").textContent, dt: [...document.querySelectorAll("#stp .wz-tbl dt")].map(x => x.textContent), dd: document.querySelector("#stp .wz-tbl dd").textContent, chips: document.querySelectorAll("#stp .wz-chips .plat-chip").length, map: !!document.querySelector("#stp .wz-map svg path"), txt: document.querySelector("#stp .wz-office").innerText }; });
    assert.match(r.h, /^Review your candidacy$/); assert.ok(r.dt.length === 3 && r.dt.every(x => /^[A-Z]/.test(x)), "capital labels " + r.dt); assert.match(r.dd, /^[A-Z]/); assert.equal(r.chips, 2); assert.ok(r.map, "the state is drawn");
    assert.match(r.txt, /uphill seat, leaning about 10 points against my party/);
    // the wording is true: the game deals the district it promises
    const lean = await p.evaluate(() => { const o = {}; for (const se of ["safe", "comp", "up"]) { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 4, ix: -40, se, nm: "A B", age: 40, bg: "teacher", pri: [], start: "office" }); o[se] = G.me.dl; } return o; });
    assert.ok(lean.safe > 15 && lean.safe < 26, "safe about +20: " + lean.safe); assert.ok(Math.abs(lean.comp) < 3, "competitive close to even: " + lean.comp); assert.ok(lean.up < -7 && lean.up > -13, "uphill about -10: " + lean.up);
  });
});
test("launcher: a lost primary is announced in the quarter it happens, and November only says who won; the Office hero names the winner after a defeat", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const r = await p.evaluate(() => {
      render = (o => o)(render); G.bills = []; G.me.acc = G.me.acc || []; G.cash = 900; G.run = "ush"; G.camp = null; ensureCamp();
      const C = G.camp, pp = G.me.p, rv = freshFor("USH", C.dl, pp); regCand(C, rv); C.hop[pp] = [G.me, rv]; cs(C, rv).nid = 99; cs(C, rv).gnd = 90; cs(C, rv).end = 3; cs(C, G.me).nid = 5; cs(C, G.me).gnd = 2; C.ph = "prim"; G.mm = []; primResolve(C);
      const m = (G.mm || []).find(x => /^primlose/.test(x.k));
      const out = { m: m ? m.kicker + "|" + m.lines.map(l => l.join(" ")).join(" ") : null, outk: G.camp && G.camp.out, win: rv.nm, ms: (G.ms || []).filter(x => /^primlose/.test(x.k)).map(x => x.t) };
      G.me.loss = { yr: 2028, ok: "seat", w: "Opal Keane", wp: "R", prim: false, ws: 56.2, sh: 43.8, of: "state legislative" }; G.off = -1; QREP = null; G.mm = []; tab = "Office"; render();
      out.hero = (document.querySelector(".office-head-line") || document.querySelector(".dk-hero") || {}).innerText || ""; return out;
    });
    assert.ok(r.m, "the primary loss has its own card at the primary: " + JSON.stringify(r)); assert.match(r.m, /^Lost the primary\|/); assert.equal(r.ms.length, 1, "the history records the lost primary once: " + JSON.stringify(r.ms)); assert.match(r.ms[0], /^Lost the (Democratic|Republican) primary for the U\.S\. House$/, r.ms[0]); assert.ok(r.m.includes(r.win), "names the winner of the nomination");
    assert.match(r.hero, /You lost the state legislative race to Opal Keane, 56\.2% to 43\.8%/, r.hero);
  });
});
test("launcher: wizard polish — professions say what they give, the state map is tinted by lean, side facts start with capitals, the seed is folded under Advanced", async () => {
  await withGame(1440, 900, async p => {
    const r = await p.evaluate(() => { MN.on = 1; MN.v = "new"; MN.step = 3; NG.nm = "Marcus Hale"; NG.pl = 1; NG.app.pid = [...pfIdx().keys()][0]; render(); const lines = [...document.querySelectorAll("#stp .pz-job .pz-jt")].map(x => x.innerText.replace(/\s*\n\s*/g, " / ")); const side = document.querySelector("#pv").innerText;
      MN.step = 4; render(); const fills = new Set([...document.querySelectorAll("#stp .usmap path[data-id]")].map(e => e.getAttribute("fill"))).size, tiles = document.querySelectorAll("#stp .stat3>div").length;
      MN.step = 5; render(); const adv = document.querySelector(".pr details.wz-adv"), sd = !!document.querySelector("#ng-sd"); return { lines, side, fills, tiles, adv: !!adv && !adv.open, sd }; });
    assert.ok(r.lines.length >= 7 && r.lines.every(l => /Trusted on [a-z ,&]+ \/ (Friends: |\+\d+ )?[A-Z][\w’'& ]+(Union|Federation|Commerce|Builders|Alliance|Association|Advocates)/.test(l)), "each profession names its field and an ally " + JSON.stringify(r.lines)); assert.match(r.side, /Public school teacher/); assert.ok(r.fills > 10, "the state map is tinted by lean, not one grey");
    assert.equal(r.tiles, 4); assert.ok(r.adv && r.sd, "world seed is in a closed Advanced section");
  });
});
test("launcher: shared choose-a-person layout works on an inbox card and a story card, with faces, party, role, want, own button and price", async () => {
  await withGame(1440, 900, async p => {
    await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 7, ix: -40, se: "safe", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: [], start: "office" }); G.intro = 0; QREP = null; G.mm = []; });
    const r = await p.evaluate(() => {
      const M = members("SH").filter(m => !m.P && m.p == "R").slice(0, 3);
      G.inbox = [{ id: G.iid++, k: "ask", sub: "x", q: G.n.q, due: G.n.q + 3, st: "open", t: "Who carries it?", body: "A body.", opts: [...M.map((m, i) => ({ id: "c" + i, l: `Ask Rep. ${m.nm} to carry it (1 slot)`, pick: { mid: m.id, role: "Role " + i, want: "Want " + i } })), { id: "no", l: "Not now" }] }];
      G.intro = 0; QREP = null; G.mm = []; tab = "Office"; render();
      const cards = [...document.querySelectorAll(".pp .pp-c")].map(c => ({ n: c.querySelector(".pp-n").textContent, party: c.querySelector(".pb").textContent, face: !!c.querySelector("svg,img"), role: c.querySelector(".pp-role").textContent, want: c.querySelector(".pp-want").textContent, btn: c.querySelector("button").textContent, tab: c.querySelector("button").tabIndex }));
      const plain = [...document.querySelectorAll(".it > div > button")].map(b => b.textContent);
      const m0 = M[0], st = sxOptsH({ id: 1, stg: 0, due: G.n.q + 1, askId: null }, { t: "Pick", opts: [{ id: "sa", l: `Back ${m0.nm}`, pick: { mid: m0.id, role: "R1", want: "W1" } }, { id: "sb", l: `Back ${M[1].nm} (1 slot)`, pick: { mid: M[1].id, role: "R2", want: "W2" } }, { id: "ign", l: "Stay out of it" }] });
      return { auto: pickRole(M[0]), outLight: !!document.querySelector(".it button.pp-out"), cards, plain, names: M.map(m => m.nm), story: st, solo: pickPeopleH([{ m: m0, go: "x" }]) };
    });
    assert.equal(r.cards.length, 3, JSON.stringify(r).slice(0, 900)); r.cards.forEach((c, i) => { assert.equal(c.n, r.names[i]); assert.match(c.party, /^[DRI]$/); assert.ok(c.face, "a face"); assert.equal(c.role, "Role " + i); assert.match(c.want, new RegExp("Want " + i)); assert.match(c.btn, /1 slot/); assert.ok(!c.btn.includes(r.names[i]) && /^Ask to carry it/.test(c.btn), "the name is above, the button keeps the action: " + c.btn); });
    assert.match(r.auto, /^[A-Z].* · \d+ years? in the State House$/, "default role is job and years, no party letter: " + r.auto); assert.ok(r.outLight, "the way out is the light button");
    assert.deepEqual(r.plain, ["Not now"], "only the non-person options stay as plain buttons: " + JSON.stringify(r.plain));
    assert.match(r.story, /class="pp pp-2"/); assert.match(r.story, /Stay out of it/); assert.ok((r.story.match(/class="pp-c"/g) || []).length === 2); assert.match(r.story, /sxDo\(1,'sa'/);
    assert.equal(r.solo, "", "one person is not a choice");
  });
});
test("launcher: the first-day page describes the district the player really got (safe, competitive, uphill), and a governor who loses the primary for their own seat is told when the term ends", async () => {
  await withGame(1440, 900, async p => {
    const r = await p.evaluate(() => { const o = {}; for (const pt of ["D", "R"]) for (const se of ["safe", "comp", "up"]) { MN.on = 0; startFresh(); newGame({ st: "OH", pt, sd: 4, ix: pt == "D" ? -40 : 40, se, nm: "A B", age: 40, bg: "teacher", pri: [], start: "office" }); G.intro = 1; const t = firstDay().replace(/<[^>]+>/g, " "); o[pt + se] = { dl: +(G.me.dl * (pt == "D" ? 1 : -1)).toFixed(1), t: (t.match(/where [^.]*\./) || [""])[0] }; } return o; });
    for (const pt of ["D", "R"]) {
      assert.match(r[pt + "safe"].t, /a safe seat for your party/, JSON.stringify(r[pt + "safe"])); assert.match(r[pt + "comp"].t, /nearly even/, JSON.stringify(r[pt + "comp"])); assert.match(r[pt + "up"].t, /against your party, so every win has to be earned/, JSON.stringify(r[pt + "up"]));
      assert.ok(!/which is against your party/.test(r[pt + "safe"].t), "a safe seat is never called against the party");
    }
    const g = await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 7, ix: -40, se: "safe", nm: "G G", age: 50, bg: "teacher", pri: [], start: "office" }); G.off = 1; syncSeat(); setExec("gov", G.me); G.mm = [];
      G.cash = 900; G.off = 4; G.run = "ush"; G.camp = null; ensureCamp(); const C = G.camp, pp = G.me.p, rv = freshFor("USH", C.dl, pp); C.k = "gov"; G.off = 1; regCand(C, rv); C.hop[pp] = [G.me, rv]; cs(C, rv).nid = 99; cs(C, rv).gnd = 90; cs(C, rv).end = 3; cs(C, G.me).nid = 5; cs(C, G.me).gnd = 2; C.ph = "prim"; primResolve(C); const m = (G.mm || []).find(x => /^primlose/.test(x.k)); return { k: C.k, t: m ? m.lines.map(l => l.join(" ")).join(" ") : null }; });
    assert.ok(g.t, JSON.stringify(g)); assert.match(g.t, /You remain Governor until your term ends in January \d{4}; you are not on the November ballot/, g.t);
  });
});
test("launcher: choose-a-person never breaks a name inside a word, with the longest name in the game, in a wide card and in a narrow column (which becomes a list)", async () => {
  await withGame(1280, 720, async p => {
    const r = await p.evaluate(() => {
      MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 7, ix: -40, se: "safe", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: [], start: "office" }); G.intro = 0; QREP = null; G.mm = [];
      const all = []; for (const c of CHALL) for (const m of members(c)) if (m && !m.P && m.nm) all.push(m); all.sort((a, b) => b.nm.length - a.nm.length);
      const longest = all[0], two = all.filter(m => m !== longest).slice(0, 2), people = [longest, ...two].map(m => ({ m, role: "Formerly a county accountant", want: "a dove on defense", btn: "Name them" }));
      const out = {}; tab = "Stories"; render();
      for (const w of [330, 420, 900]) { const host = document.createElement("div"); host.className = "dec"; host.style.cssText = "position:fixed;left:10px;top:80px;width:" + w + "px;z-index:99999;background:#101820"; host.innerHTML = pickPeopleH(people); document.body.append(host);
        const pp = host.querySelector(".pp"), bad = []; host.querySelectorAll(".pp-n").forEach(n => { const tn = n.firstChild, txt = tn.textContent; let i = 0; for (const wd of txt.split(" ")) { const rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + wd.length); if (rg.getClientRects().length > 1) bad.push(wd); i += wd.length + 1; } if (n.scrollWidth > n.clientWidth + 1) bad.push("overflow " + txt); });
        const cols = getComputedStyle(pp).gridTemplateColumns.split(" ").length, cards = [...host.querySelectorAll(".pp-c")].map(c => { const q = c.getBoundingClientRect(); return q.right <= host.getBoundingClientRect().right + 1 && q.left >= host.getBoundingClientRect().left - 1; });
        out[w] = { bad, cols, inside: cards.every(Boolean), name: longest.nm }; host.remove(); }
      return out;
    });
    for (const w of [330, 420, 900]) { assert.deepEqual(r[w].bad, [], "no word is split at " + w + " px: " + JSON.stringify(r[w])); assert.ok(r[w].inside, "cards inside the column at " + w); }
    assert.equal(r[330].cols, 1, "a narrow column is a list"); assert.equal(r[420].cols, 1); assert.equal(r[900].cols, 3, "a wide card keeps three side by side");
  });
});
test("launcher: Advance a year gives one report covering the year (election night, when due, comes first and the report follows)", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(500);
    await calm(p); await p.evaluate(() => { G.inbox = []; G.bills = []; /* a floor vote on the player's desk rightly stops the year */ if (G.camp) G.camp.sn = 1; nq(4); }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ k: QREP && QREP.k, title: QREP && QREP.title, night: !!nightH(), n: document.querySelectorAll(".qr").length }));
    assert.ok(r.k >= 2, "one report object covering several quarters " + JSON.stringify(r)); assert.match(r.title, / to /);
    assert.equal(r.n, r.night ? 0 : 1, "exactly one report on screen unless election night is showing " + JSON.stringify(r));
  });
});
test("launcher: the quarter message is a quarter report with one line per item, never cut short", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(500);
    await p.evaluate(() => stSet("qr", "brief")); await calm(p); await advQ(p); await p.waitForSelector(".toast-q", { timeout: 8000 });
    const r = await p.evaluate(() => ({ h: document.querySelector(".toast-q h3").textContent, li: [...document.querySelectorAll(".toast-q li")].map(x => x.textContent), kick: document.querySelector(".toast-q small").textContent }));
    assert.match(r.h, /^Q\d \d{4}/); assert.equal(r.kick, "Quarter report"); assert.ok(r.li.length >= 1 && r.li.every(x => /[.!?”"]$/.test(x.trim())), JSON.stringify(r));
  });
});

test("launcher Energy page: the picture opens the page and every figure sits on solid paper, not on the picture", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Energy"; render(); }); await p.waitForTimeout(700);
    // 2027-01-01: the painting behind the page gave way to one wide drawn picture (back.js). Words on it get their own dark side; the shares of power sit on a sheet.
    const r = await p.evaluate(() => { const b = document.querySelector('main.view[data-screen="Energy"] .bk-stage[data-room="power"] .bk-pic'), q = b && b.getBoundingClientRect();
      const bar = document.querySelector(".ch76-sbar"); let e = bar, bg = ""; while (e && !bg) { const c = getComputedStyle(e).backgroundColor, a = c.match(/[\d.]+/g); if (a && (a.length < 4 || +a[3] > .9)) bg = c; e = e.parentElement; if (e && e.id === "main-content") break; }
      return { img: b && getComputedStyle(b).backgroundImage, top: q && q.top, w: q && q.width, bg }; });
    assert.ok(r.img && /wide-power/.test(r.img), "the power line picture opens the page: " + JSON.stringify(r)); assert.ok(r.top < 60 && r.w > 1100, "it runs across the page from the top: " + JSON.stringify(r));
    assert.ok(r.bg, "the shares of power sit on a solid sheet: " + JSON.stringify(r));
  });
});

test("launcher History: only the first and last markers carry your portrait; events in between are medals", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { for (let i = 0; i < 24; i++) tick(); G.ms = G.ms || []; G.ms.push({ q: qlab(G.n.q - 14), t: "Won the state legislative race" }, { q: qlab(G.n.q - 8), t: "Lost the primary" }); tab = "History"; render(); }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const m = [...document.querySelectorAll(".cpr-mk")]; return { n: m.length, faces: m.filter(e => e.querySelector(".cpr-face img, .cpr-face svg") && !e.querySelector(".cpr-badge")).length, badges: m.filter(e => e.querySelector(".cpr-badge i")).length }; });
    assert.ok(r.n >= 4, JSON.stringify(r)); assert.equal(r.faces, 2, JSON.stringify(r)); assert.equal(r.badges, r.n - 2, JSON.stringify(r));
    const g = await p.evaluate(() => {
      const h2 = document.querySelector("#cp-rec-t").textContent, sub = document.querySelector(".cpr-sub").textContent, sec = document.querySelector(".cp-record .cpr-plot").getBoundingClientRect();
      const pts = [...document.querySelectorAll(".cpr-pt")], lines = [...document.querySelectorAll(".cpr-ln")], mk = [...document.querySelectorAll(".cpr-mk")];
      const gaps = lines.map((l, i) => { const a = l.getBoundingClientRect(), b = pts[i].getBoundingClientRect(); return { dy: Math.round(b.top + b.height / 2 - a.bottom), dx: Math.round((b.left + b.width / 2) - (a.left + a.width / 2)), h: Math.round(a.height) }; });
      return { h2, sub, bottom: Math.round(sec.bottom), gaps, n: mk.length };
    });
    assert.ok(!/job approval/i.test(g.h2) && /lost|win|defeat|milestone|race/i.test(g.h2), "headline tells the career: " + g.h2);
    assert.ok(/Job approval is/.test(g.sub), g.sub);
    assert.ok(g.bottom <= 850, "timeline and chart fit the first screen at 1440x900, bottom at " + g.bottom);
    for (const q of g.gaps) assert.ok(Math.abs(q.dx) <= 2 && q.dy >= -2 && q.dy <= 8 && q.h >= 6, "each caption hangs on a line that reaches its point: " + JSON.stringify(g.gaps));
  });
});

test("launcher Energy page: the mix is shown once from the game's own grid, small parts named, with its EIA source; plants under way are listed once beside what the player can change", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Energy"; ENSUB = "st"; render(); }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const E = G.S[G.home].en, q = s => [...document.querySelectorAll("#main-content " + s)], named = q(".ch76-seg b, .ch76-legend li").filter(e => e.offsetHeight).map(e => e.textContent.trim().replace(/\s+/g, " ")).sort();
      const say = k => { const v = enPct(E.g, [k]); return ENN[k] + " " + (E.g[k] > 0 && v === 0 ? "under 1%" : v + "%"); };
      const pj = E.pj.filter(j => j.st === "permit" || j.st === "build").map(j => j.nm), text = document.querySelector("#main-content").textContent;
      return { named, want: ENS.map(say).sort(), dup: q(".ch76-bars, .gv-mix").length, note: (q(".ch76-stack small")[0] || {}).textContent || "", colors: q(".ch76-seg").every(e => { const d = document.createElement("i"); d.style.background = ENC[e.dataset.src]; return d.style.backgroundColor === e.style.backgroundColor; }), pipes: q(".cpe-pipe").length, rows: q(".ch76-next .cpe-pipe li").length, pj: pj.length, once: pj.every(n => text.split(n).length === 2 || pj.filter(x => x === n).length > 1), old: q("h3").some(h => /Projects in the pipeline/.test(h.textContent)), btn: q(".ch76-act button").length };
    });
    assert.deepEqual(r.named, r.want, "every source is named once with the grid's own share"); assert.equal(r.dup, 0, "no second copy of the mix"); assert.ok(r.colors, "same colors as the rest of the page");
    assert.match(r.note, /Energy Information Administration.*2024.*25 December 2026/); assert.ok(!/Hawaii/.test(r.note));
    assert.equal(r.pipes, 1); assert.equal(r.rows, r.pj); assert.ok(r.once && !r.old, "each plant is listed once: " + JSON.stringify(r));
    await p.click(".ch76-act .en-all"); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => ENSUB + document.querySelectorAll(".energy-policy-card").length > "law0"), true, "the button opens the energy bills");
    const w = await p.evaluate(() => { const seat = klObj("seat"), gov = klObj("gov"); ENSUB = "st"; G.home = "HI"; render(); return { seat, gov }; }); await p.waitForTimeout(900);
    assert.match(await p.evaluate(() => (document.querySelector(".ch76-stack small") || {}).textContent || ""), /Hawaii’s oil-fired power is counted under natural gas/); assert.equal(w.seat, "a state legislative seat"); assert.equal(w.gov, "governor");
  });
});

test("launcher Stories: long story text reads as short paragraphs and never breaks inside an abbreviation", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const r = await p.evaluate(() => ({
      a: sxParas("Your successor is settling in. Nothing here is automatic. Where you stand: about 15% of voters know your name. They are on the ballot in 2036. A run is a rematch."),
      b: sxParas("Sen. Ada Cole of the U.S. Senate said no. Dr. Lee agreed. The vote is Tuesday."),
      c: sxParas("One short sentence with no end"), d: sxParas(""),
      html: sxDecisionBody({ why: "x" }, { body: "First <b>sentence</b> here. Second one there. Third sentence now." })
    }));
    assert.equal(r.a.length, 3, JSON.stringify(r.a)); assert.ok(r.a[1].startsWith("Where you stand:"), "a label starts its own paragraph: " + JSON.stringify(r.a));
    assert.ok(r.a.every(q => q.split(/(?<=[.!?])\s+(?=[A-Z])/).length <= 3), JSON.stringify(r.a));
    assert.ok(r.b.join(" ").includes("Sen. Ada Cole of the U.S. Senate") && r.b[0].includes("U.S. Senate said no."), JSON.stringify(r.b));
    assert.equal(r.c.length, 1); assert.deepEqual(r.d, []);
    assert.equal((r.html.match(/<p class="decision-body">/g) || []).length, 2); assert.ok(!r.html.includes("<b>sentence") && r.html.includes("&lt;b&gt;"), "player text stays escaped: " + r.html);
  });
});

test("launcher: the 'not saved' warning is visible on every page, Stories and Laws included", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p); await p.waitForTimeout(1200); const bad = [];
    for (const t of ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]) {
      await p.evaluate(t => { tab = t; PRO = null; QREP = null; G.mm = []; SB.pending = 0; SBUnsavedAutosaves.set(G, 99); render(); }, t); await p.waitForTimeout(350);
      const h = await p.evaluate(() => { const e = [...document.querySelectorAll('[role="alert"]')].find(e => /not saved/.test(e.textContent) && e.offsetParent); return e ? e.getBoundingClientRect().height : 0; });
      if (!(h > 20 && h <= 56)) bad.push(t + " " + h);
    }
    assert.deepEqual(bad, []);
  });
});

test("launcher Stories: deadline, choices and slots stay three separate boxes at 150% scaling", async () => {
  await withGame(960, 600, async p => {
    await newCareer(p); await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const c = document.querySelector("#main-content .ch67-ws"); const d = document.createElement("div"); d.className = "dec"; d.innerHTML = '<div class="sx-decision-status"><span><small>Deadline</small><strong>Q2 2035</strong></span><span><small>Available choices</small><strong>11 of 14</strong></span><span><small>Schedule slots</small><strong>4</strong></span></div>'; c.append(d); const s = d.firstChild, k = [...s.children].map(e => e.getBoundingClientRect()); return { disp: getComputedStyle(s).display, w: k.map(q => Math.round(q.width)), apart: k.every((q, i) => !i || q.left >= k[i - 1].right - 1), stacked: [...s.children].every(e => e.children[1].getBoundingClientRect().top >= e.children[0].getBoundingClientRect().bottom - 1) }; });
    assert.ok(r.disp === "grid" && r.apart, "side by side, none over another: " + JSON.stringify(r)); assert.ok(r.stacked && Math.min(...r.w) > 100, JSON.stringify(r));
  });
});

test("launcher Stories: a decision states its deadline once and never repeats the title", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const r = await p.evaluate(() => { const real = sxStatus, mk = (k, left) => { sxStatus = () => ({ k: "decide", left, a: { t: "Ask title", body: "Body text here.", opts: [{ id: "a", l: "Do it" }] } }); return sxDecH({ id: 1, k, due: G.n.q + left, stg: 0, why: "x", act: [] }); }; try { return { out: mk("out", 1), other: mk("rate", 0), far: mk("rate", 3), q: qlab(G.n.q + 1) }; } finally { sxStatus = real; } });
    assert.equal((r.out.match(/next quarter/gi) || []).length, 1, r.out); assert.ok(r.out.includes(r.q + ", next quarter") && !r.out.includes("Ask title"));
    assert.ok(r.other.includes("Ask title") && r.other.includes(", this quarter")); assert.ok(r.far.includes(", in 3 quarters"));
    assert.ok(!(await p.content()).includes("ch67-due"));
  });
});

test("launcher History: the headline counts the whole career, not only the quarters on the chart", async () => {
  await withGame(1440, 900, async p => {
    await newCareer(p);
    const r = await p.evaluate(() => {
      const w = t => ({ t }), won = w("Won the state legislative race"), lost = w("Lost the state legislative race"), prim = w("Lost the Democratic primary for governor"), left = w("Left office at the end of your term");
      const out = { four: cprStory([won, won, won, won, left]), nom: cprStory([w("Won the Democratic nomination for Governor"), won]), many: cprStory([won, lost, won, lost, won, prim]), none: cprStory([w("Passed a first bill")]) };
      const start = () => { const d = document.createElement("div"); d.innerHTML = cpRecordH(); return [d.querySelector(".cpr-first .cpr-t").textContent, d.querySelector("#cp-rec-t").textContent]; };
      G.ms = []; G.n.q = 18; G.yrs = 4.5; /* the first term has its own road, without a chart */ G.apH = Array(18).fill(50); out.young = start();
      G.n.q = 40; G.apH = Array(41).fill(50); G.ms = [{ k: "a", q: qlab(7), t: won.t }, { k: "b", q: qlab(23), t: won.t }]; out.old = start(); G.ms.push({ k: "c", q: qlab(40), t: lost.t }); tab = "History"; render(); return out;
    });
    assert.equal(r.four, "Four election wins, then out of office"); assert.equal(r.many, "Three election wins, one lost primary and two defeats".replace("one lost", "a lost")); assert.equal(r.nom, "One election win so far", "a nomination is not an election win"); assert.equal(r.none, "No race has been won or lost yet");
    await p.waitForTimeout(500); const box = await p.evaluate(() => [document.querySelector(".cpr-last").getBoundingClientRect().right, document.querySelector(".cp-record").getBoundingClientRect().right]);
    assert.ok(box[0] <= box[1] - 8, "the last marker stays inside the panel: " + box);
    assert.equal(r.young[0], "After your first quarter"); assert.deepEqual(r.old, ["The chart starts here", "Two election wins so far"]);
  });
});
