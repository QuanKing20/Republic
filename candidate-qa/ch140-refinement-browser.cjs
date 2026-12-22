"use strict";
// CH140 third-pass desktop presentation verifier.
// Toggles desktop-preview/src/ch140-refinement.css off/on in the same save and
// checks presentation-only parity (save text, RNG state, DOM text, horizontal
// fit) on all 15 desktop tabs and the five Press views at six desktop configs.
// It also checks the two CH140 corrections: the Elections hero uses a dark
// CSS-only campaign treatment (no office scene URL), and the Stories
// chronology rail sizes to its entries while keeping position: sticky.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const receipt = path.resolve(process.argv[3] || "candidate-qa/ch140-refinement/receipt.json");
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 48053 });
const configs = [[1280, 800, 100, 100], [1440, 900, 100, 100], [1920, 1080, 100, 100], [1280, 800, 125, 120], [1440, 900, 125, 120], [1920, 1080, 125, 120]];
const tabs = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const pressViews = [["print", "A", "mp-A"], ["broadcast", "B", "mp-B"], ["gallery", "C", "ca-press-C"], ["folio", "D", "ca-press-D"], ["original", "original", "original"]];
const tabRows = [], pressRows = [], errors = [];

(async () => {
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
  try {
    for (const [width, height, scale, text] of configs) {
      const c = await browser.newContext({ viewport: { width, height } });
      const p = await c.newPage();
      p.on("pageerror", e => errors.push(String(e)));
      p.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
      try {
        await p.goto(server.url);
        await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
        await p.evaluate(([sc, ts]) => {
          newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "Republic browser QA", start: "office", pri: ["edu", "hlt"] });
          G.intro = 0; MN.on = 0; stSet("sc", sc, true); stSet("ts", ts, true); tab = "Office"; render();
        }, [scale, text]);
        await p.evaluate(() => document.fonts.ready);
        for (let q = 1; q <= 2; q++) {
          await p.locator("nav button.nv").nth(0).click();
          await p.getByRole("button", { name: /Advance a quarter/ }).click();
          await p.waitForFunction(q => G.n.q === q, q);
          await p.waitForTimeout(140);
        }
        const toggle = async enabled => {
          await p.evaluate(enabled => {
            const sheet = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/ch140-refinement.css"));
            if (!sheet) throw Error("CH140 stylesheet missing");
            sheet.disabled = !enabled;
            if (sheet.disabled === enabled) throw Error("overlay toggle failed");
            document.querySelector(".main").scrollTop = 0;
          }, enabled);
          await p.waitForTimeout(240);
        };
        const go = async t => {
          await p.locator("nav button.nv").nth(tabs.indexOf(t)).click();
          await p.locator('main.view[data-screen="' + t + '"]').waitFor();
          await p.waitForTimeout(220);
        };
        const measure = async () => p.evaluate(() => {
          const v = document.querySelector("main.view");
          const out = {
            save: saveText(), rng: R, text: v.textContent, screen: v.dataset.screen,
            rootOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            viewOverflow: v.scrollWidth - v.clientWidth
          };
          const parse = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(",").map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
          const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
          if (out.screen === "Elections") {
            const head = v.querySelector(".rkv-a .rk-bar-head"), h2 = head?.querySelector("h2");
            const s = head ? getComputedStyle(head) : null, bgImg = s ? s.backgroundImage : "", bg = s ? parse(s.backgroundColor) : null, fg = h2 ? parse(getComputedStyle(h2).color) : null;
            let overlap = 0;
            if (head) {
              let kids = [...head.children];
              if (kids[0] && getComputedStyle(kids[0]).display === "contents") kids = [...kids[0].children, ...kids.slice(1)];
              const rects = kids.map(k => k.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
              for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
                const a = rects[i], b = rects[j];
                const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                if (x * y > 4) overlap++;
              }
            }
            const l1 = fg ? lum(fg) : 0, l2 = bg ? lum(bg) : 1;
            out.elections = {
              hasUrl: /url\(/.test(bgImg), gradientLayers: (bgImg.match(/gradient\(/g) || []).length, bgLum: bg ? +lum(bg).toFixed(4) : null,
              textContrast: +(Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), overlap,
              heroH: head ? Math.round(head.getBoundingClientRect().height) : null,
              titleFs: h2 ? parseFloat(getComputedStyle(h2).fontSize) : null,
              titleH: h2 ? Math.round(h2.getBoundingClientRect().height) : null,
              titleLineH: h2 ? parseFloat(getComputedStyle(h2).lineHeight) : null,
              campaignSceneUrl: [...v.querySelectorAll(".rk-bar-head")].some(e => /campaign-hq/.test(getComputedStyle(e).backgroundImage))
            };
          }
          if (out.screen === "Stories") {
            const feed = v.querySelector(".ch67-feed"), agenda = v.querySelector(".ch67-agenda");
            const fr = feed?.getBoundingClientRect(), ar = agenda?.getBoundingClientRect(), lk = feed?.lastElementChild?.getBoundingClientRect();
            const fs = feed ? getComputedStyle(feed) : null;
            const sc = document.querySelector(".main");
            const max = sc.scrollHeight - sc.clientHeight, target = Math.min(max, 420);
            sc.scrollTop = target;
            const ft = feed?.getBoundingClientRect();
            const state = feed ? { pos: fs.position, top: fs.top, scrollTop: sc.scrollTop, max, topAfterScroll: ft ? Math.round(ft.top) : null } : null;
            sc.scrollTop = 0;
            out.stories = {
              feedPos: fs ? fs.position : null, feedTop: fs ? fs.top : null, feedDisplay: fs ? fs.display : null, feedMinH: fs ? fs.minHeight : null,
              feedH: fr ? Math.round(fr.height) : null, agendaH: ar ? Math.round(ar.height) : null,
              feedFill: fr && ar ? +(fr.height / ar.height).toFixed(2) : null,
              feedSlack: fr && lk ? Math.round(fr.bottom - lk.bottom) : null,
              feedContentH: fr && lk ? Math.round(lk.bottom - fr.top) : null,
              entries: feed ? feed.querySelectorAll("ol > li").length : 0,
              scrollH: feed ? feed.scrollHeight : null, clientH: feed ? feed.clientHeight : null, state
            };
          }
          if (out.screen === "News") {
            const ca = v.querySelector(".ca-press"), mp = v.querySelector(".mp");
            const shortBtns = [...v.querySelectorAll("button")].filter(b => {
              const s = getComputedStyle(b);
              if (s.display === "none" || s.visibility === "hidden" || parseFloat(s.opacity) === 0 || !b.getClientRects().length) return false;
              const r = b.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && r.height < 33.5;
            }).length;
            out.press = {
              variant: ca ? "chamber-" + (ca.dataset.caPress || "?") : mp ? "print-broadcast-" + (/\bmp-([AB])\b/.exec(String(mp.className)) || [])[1] : "original",
              rootClass: (ca || mp) ? String((ca || mp).className) : (v.querySelector(".paper.press-edition") ? "paper press-edition" : "original"),
              mastH: (() => { const m = v.querySelector(".mp-mast, .ca-p-mast"); return m ? Math.round(m.getBoundingClientRect().height) : null; })(),
              shortBtns
            };
          }
          return out;
        });
        for (const t of tabs) {
          await go(t);
          await toggle(false);
          const before = await measure();
          await toggle(true);
          const after = await measure();
          assert.equal(after.save, before.save, t + " save parity");
          assert.equal(after.rng, before.rng, t + " RNG parity");
          assert.equal(after.text, before.text, t + " DOM text parity");
          assert.ok(after.rootOverflow <= 3 && after.viewOverflow <= 3, t + " horizontal fit");
          if (t === "Elections") {
            const e = after.elections;
            assert.equal(before.elections.hasUrl, true, "baseline Elections hero still loads the office scene before CH140");
            assert.equal(e.hasUrl, false, "Elections hero background has no image URL");
            assert.equal(e.campaignSceneUrl, false, "campaign-hq scene absent from hero");
            assert.ok(e.gradientLayers >= 4, "Elections hero layered CSS treatment " + e.gradientLayers);
            assert.ok(e.bgLum !== null && e.bgLum < 0.05, "Elections hero dark ground " + e.bgLum);
            assert.ok(e.textContrast >= 7, "Elections hero title contrast " + e.textContrast);
            assert.equal(e.overlap, 0, "Elections hero no overlaps");
            assert.ok(e.titleH <= e.titleLineH * 1.35, "Elections hero title one line");
            assert.ok(e.heroH <= (width === 1280 && scale === 125 ? 130 : (width === 1440 && scale === 125 ? 135 : (width === 1920 && scale === 125 ? 115 : 82))), "Elections hero height " + e.heroH);
            assert.ok(e.titleFs >= 22, "Elections hero title size " + e.titleFs);
          }
          if (t === "Stories") {
            const s = after.stories, b = before.stories;
            assert.equal(s.feedPos, "sticky", "Stories chronology sticky position");
            assert.equal(s.feedTop, "8px", "Stories chronology sticky offset");
            assert.equal(s.feedMinH, "0px", "Stories chronology natural min-height");
            assert.ok(s.entries >= 1, "Stories chronology has entries");
            assert.ok(s.feedSlack !== null && s.feedSlack <= 48, "Stories chronology fits entries " + s.feedSlack);
            assert.ok(s.feedSlack <= b.feedSlack, "Stories chronology removed stretch " + b.feedSlack + " -> " + s.feedSlack);
            assert.ok(s.feedH <= s.feedContentH + 60, "Stories chronology panel height " + s.feedH + " content " + s.feedContentH);
            assert.ok(s.scrollH <= s.clientH + 1 || s.clientH >= 200, "Stories chronology scroll cap " + s.scrollH + "/" + s.clientH);
            if (s.state && s.state.max >= 420) assert.ok(s.state.topAfterScroll >= 0 && s.state.topAfterScroll <= 16, "Stories chronology pins on scroll " + JSON.stringify(s.state));
            assert.ok(b.feedMinH !== "0px", "baseline Stories chronology was stretched before CH140");
          }
          const slim = o => ({ save: o.save, rng: o.rng, text: o.text, rootOverflow: o.rootOverflow, viewOverflow: o.viewOverflow });
          const eq = JSON.stringify(slim(after)) === JSON.stringify(slim(before));
          assert.ok(eq, t + " parity snapshot");
          tabRows.push({ tab: t, width, height, scale, text, before: before.elections || before.stories || null, after: after.elections || after.stories || null });
        }
        // Alternate Press views (News tab): Print A, Broadcast B, Chamber Gallery C, Chamber Folio D, Original.
        for (const [name, value, marker] of pressViews) {
          await p.evaluate(v => { Preview.press = v; if (tab !== "News") tab = "News"; render(); }, value);
          await p.locator('main.view[data-screen="News"]').waitFor();
          await p.waitForTimeout(240);
          await toggle(false);
          const before = await measure();
          await toggle(true);
          const after = await measure();
          assert.equal(after.save, before.save, "Press " + name + " save parity");
          assert.equal(after.rng, before.rng, "Press " + name + " RNG parity");
          assert.equal(after.text, before.text, "Press " + name + " DOM text parity");
          assert.ok(after.rootOverflow <= 3 && after.viewOverflow <= 3, "Press " + name + " horizontal fit");
          if (marker === "original") assert.equal(after.press.variant, "original", "Press original view");
          else assert.ok(after.press.rootClass.includes(marker), "Press " + name + " view present " + after.press.rootClass);
          assert.equal(after.press.shortBtns, 0, "Press " + name + " buttons >=34px");
          if (["gallery", "folio"].includes(name) || (name === "original" && scale === 100 && width < 1920)) assert.ok(before.press.shortBtns > 0, "baseline Press " + name + " had sub-34px buttons");
          pressRows.push({ view: name, width, height, scale, text, before: before.press, after: after.press });
        }
        console.log("CH140", JSON.stringify({ cfg: [width, scale, text].join("/"), tabs: tabs.length, pressViews: pressViews.length }));
      } finally { await c.close(); }
    }
  } finally {
    await browser.close();
    await new Promise(r => server.server.close(r));
  }
  assert.equal(tabRows.length, tabs.length * configs.length);
  assert.equal(pressRows.length, pressViews.length * configs.length);
  assert.deepEqual(errors, []);
  fs.mkdirSync(path.dirname(receipt), { recursive: true });
  fs.writeFileSync(receipt, JSON.stringify({ task: "CH140", tabs: tabRows, pressViews: pressRows, errors }, null, 2) + "\n");
  console.log("PASS " + tabRows.length + " tab probes and " + pressRows.length + " Press view probes across " + configs.length + " desktop configs, same-save parity, Elections campaign hero and Stories chronology checks");
})().catch(e => { console.error(e); try { server.server.close(); } catch { } process.exitCode = 1; });
