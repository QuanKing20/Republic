"use strict";
// CH131 second-pass desktop presentation overlay verifier.
// Toggles desktop-preview/src/ch131-refinement.css off/on in the same save
// and checks presentation-only parity (save text, RNG state, visible text,
// no overflow) plus the measured corrections on the six priority tabs and
// the shared masthead ramp. No gameplay, save schema or RNG code is touched.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const receipt = path.resolve(process.argv[3] || "candidate-qa/ch131-refinement/receipt.json");
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 32052 });
const configs = [[1280, 800, 100, 100], [1440, 900, 100, 100], [1920, 1080, 100, 100], [1280, 800, 125, 120], [1440, 900, 125, 120], [1920, 1080, 125, 120]];
const tabs = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const priority = ["Office", "Stories", "People", "Elections", "Executive", "Economy"];
const mastheadTabs = ["Stories", "Laws", "Draft", "People", "Executive"];
const rows = [], mastheads = [], errors = [];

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
          newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "Federalis browser QA", start: "office", pri: ["edu", "hlt"] });
          G.intro = 0; MN.on = 0; stSet("sc", sc, true); stSet("ts", ts, true); tab = "Office"; render();
        }, [scale, text]);
        await p.evaluate(() => document.fonts.ready);
        for (let q = 1; q <= 2; q++) {
          await p.locator("nav button.nv").nth(0).click();
          await p.getByRole("button", { name: /Advance a quarter/ }).click();
          await p.waitForFunction(q => G.n.q === q, q);
          await p.waitForTimeout(140);
        }
        const go = async t => {
          await p.locator("nav button.nv").nth(tabs.indexOf(t)).click();
          await p.locator('main.view[data-screen="' + t + '"]').waitFor();
          await p.waitForTimeout(240);
        };
        const toggle = async enabled => {
          await p.evaluate(enabled => {
            const sheet = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/ch131-refinement.css"));
            if (!sheet) throw Error("CH131 stylesheet missing");
            sheet.disabled = !enabled;
            if (sheet.disabled === enabled) throw Error("overlay toggle failed");
            document.querySelector(".main").scrollTop = 0;
          }, enabled);
          await p.waitForTimeout(280);
        };
        for (const screen of priority) {
          await go(screen);
          const measure = async () => p.evaluate(screen => {
            const v = document.querySelector("main.view");
            const R = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { t: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) }; };
            const out = {
              save: saveText(), rng: R, text: v.textContent,
              rootOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              viewOverflow: v.scrollWidth - v.clientWidth
            };
            if (screen === "Office") {
              const face = v.querySelector(".dk-face"), img = face?.querySelector("img");
              out.face = R(face); out.faceImg = R(img); out.fit = img ? getComputedStyle(img).objectFit : null;
            }
            if (screen === "Elections") {
              const head = v.querySelector(".rk-bar-head");
              let kids = head ? [...head.children] : [];
              if (head && kids[0] && getComputedStyle(kids[0]).display === "contents") kids = [...kids[0].children, ...kids.slice(1)];
              const rects = kids.map(k => k.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
              let overlaps = 0;
              for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
                const a = rects[i], b = rects[j];
                const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                if (x * y > 4) overlaps++;
              }
              const h2 = head?.querySelector("h2"), h2s = h2 ? getComputedStyle(h2) : null, h2r = h2?.getBoundingClientRect();
              const sw = v.querySelector(".rk-switch"), swr = sw?.getBoundingClientRect();
              const board = v.querySelector(".rk-board"), bs = board ? getComputedStyle(board) : null;
              const panes = board ? [...board.querySelectorAll(":scope > .rk-pane")].map(pa => { const r = pa.getBoundingClientRect(); const kk = [...pa.children]; const last = kk.length ? kk[kk.length - 1].getBoundingClientRect() : r; return { cls: pa.className.split(" ").pop(), h: Math.round(r.height), gap: Math.round(r.bottom - last.bottom) }; }) : [];
              const br = v.querySelector(".rk-cd .c:has(> p:nth-of-type(3))");
              out.elections = {
                rows: new Set(kids.map(k => { const r = k.getBoundingClientRect(); return r.width ? Math.round(r.top) : null; }).filter(x => x !== null)).size,
                titleFs: h2s ? parseFloat(h2s.fontSize) : null,
                titleLineH: h2s ? parseFloat(h2s.lineHeight) : null,
                titleH: h2r ? h2r.height : null,
                overlaps, heroH: R(head)?.h, bannerH: R(br)?.h, bannerDisplay: br ? getComputedStyle(br).display : null,
                switchW: swr ? Math.round(swr.width) : null, viewW: Math.round(v.getBoundingClientRect().width),
                boardAreas: bs ? bs.gridTemplateAreas : null, panes,
                plotFs: Math.min(...[...v.querySelectorAll(".rkv .viz-chart svg text")].map(e => parseFloat(getComputedStyle(e).fontSize)))
              };
            }
            if (screen === "People") {
              const head = v.querySelector(".r80-head"), nod = v.querySelector(".r80-nodoss > b");
              const quick = [...v.querySelectorAll(".r80-quick")].map(b => Math.round(b.getBoundingClientRect().height));
              out.people = { headPos: head ? getComputedStyle(head).position : null, nodFs: nod ? parseFloat(getComputedStyle(nod).fontSize) : null, quickMin: quick.length ? Math.min(...quick) : null };
              const sc = document.querySelector(".main");
              const max = sc.scrollHeight - sc.clientHeight;
              sc.scrollTop = Math.min(max, 640);
              const hr = head?.getBoundingClientRect();
              out.people.scrollTop = sc.scrollTop; out.people.headTopAfterScroll = hr ? Math.round(hr.top) : null;
              sc.scrollTop = 0;
            }
            if (screen === "Executive") {
              const side = v.querySelector(".xg-side"), pf = v.querySelector(".xg-pf img");
              const heads = [...v.querySelectorAll(".xg-side .xg-sh h3")].map(h => { const s = getComputedStyle(h), r = h.getBoundingClientRect(); const lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2; return { txt: h.textContent.trim(), lines: Math.round(r.height / lh) }; });
              out.executive = { sidePos: side ? getComputedStyle(side).position : null, sideTop: side ? getComputedStyle(side).top : null, sideHeadings: heads, sideWrapped: heads.filter(h => h.lines > 1).length, pf: R(pf), pfFit: pf ? getComputedStyle(pf).objectFit : null };
            }
            if (screen === "Economy") {
              const hs = [...v.querySelectorAll(".economic-report .ch76-head h3, .economic-report .c > h3, .economic-report summary h3")].filter(h => h.getBoundingClientRect().height > 0);
              const all = hs.map(h => ({ txt: h.textContent.trim().replace(/\s+/g, " "), fs: Math.round(parseFloat(getComputedStyle(h).fontSize) * 10) / 10 }));
              const peers = all.filter(h => h.txt !== "Economic trajectory").map(h => h.fs);
              out.economy = { primaryFs: all.length ? Math.max(...all.map(h => h.fs)) : null, peerSpread: peers.length ? +(Math.max(...peers) - Math.min(...peers)).toFixed(1) : null, headingSpread: all.length ? +(Math.max(...all.map(h => h.fs)) - Math.min(...all.map(h => h.fs))).toFixed(1) : null, count: all.length };
            }
            if (screen === "Stories") {
              const head = v.querySelector('main.view[data-screen="Stories"] > header.scene'), h2 = head?.querySelector("h2"), sm = head?.querySelector(".scene-heading small");
              const ws = v.querySelector(".ch67-ws"), feed = v.querySelector(".ch67-feed"), agenda = v.querySelector(".ch67-agenda");
              const wr = ws?.getBoundingClientRect(), fr = feed?.getBoundingClientRect(), ar = agenda?.getBoundingClientRect();
              const sc = document.querySelector(".main");
              sc.scrollTop = 420;
              const ft = feed?.getBoundingClientRect();
              const feedState = feed ? { topAfterScroll: ft ? Math.round(ft.top) : null, pos: getComputedStyle(feed).position } : null;
              sc.scrollTop = 0;
              const lk = feed?.lastElementChild?.getBoundingClientRect();
              const feedSlack = fr && lk ? Math.round(fr.bottom - lk.bottom) : null;
              out.stories = {
                titleFs: h2 ? parseFloat(getComputedStyle(h2).fontSize) : null, titleWeight: h2 ? getComputedStyle(h2).fontWeight : null, titleDisplay: h2 ? getComputedStyle(h2).display : null, titleHeight: h2 ? Math.round(h2.getBoundingClientRect().height) : null,
                kickerFs: sm ? parseFloat(getComputedStyle(sm).fontSize) : null, kickerDisplay: sm ? getComputedStyle(sm).display : null,
                headerOverlap: h2 && wr ? Math.round(h2.getBoundingClientRect().bottom - wr.top) : null,
                feedFill: fr && ar ? +(fr.height / ar.height).toFixed(2) : null, feedDisplay: feed ? getComputedStyle(feed).display : null,
                feedMinH: feed ? getComputedStyle(feed).minHeight : null, feedPos: feed ? getComputedStyle(feed).position : null,
                feedSlack, maxScroll: sc.scrollHeight - sc.clientHeight, feedState
              };
            }
            return out;
          }, screen);
          await toggle(false);
          const before = await measure();
          await toggle(true);
          const after = await measure();
          assert.equal(after.save, before.save, screen + " save parity");
          assert.equal(after.rng, before.rng, screen + " RNG parity");
          assert.equal(after.text, before.text, screen + " DOM text parity");
          assert.ok(after.rootOverflow <= 3 && after.viewOverflow <= 3, screen + " horizontal fit");
          if (screen === "Elections") {
            const e = after.elections;
            assert.equal(e.overlaps, 0, screen + " hero overlaps");
            assert.ok(e.titleH <= e.titleLineH * 1.35, screen + " hero title one line");
            assert.equal(e.bannerDisplay, "grid", screen + " lock banner grid");
            assert.ok(e.bannerH <= (width === 1280 && scale === 125 ? 200 : (width === 1440 && scale === 125 ? 200 : (width === 1920 && scale === 125 ? 175 : 130))), screen + " compact banner " + e.bannerH);
            assert.ok(e.heroH <= (width === 1280 && scale === 125 ? 130 : (width === 1440 && scale === 125 ? 135 : (width === 1920 && scale === 125 ? 115 : 82))), screen + " compact hero " + e.heroH);
            assert.ok(e.switchW >= e.viewW * 0.85, screen + " full-width layout switch");
            assert.ok(/stand/.test(e.boardAreas) && /moves/.test(e.boardAreas) && e.boardAreas.includes("\"stand moves\""), screen + " two-column race board " + e.boardAreas);
            assert.ok(e.panes.length >= 3 && e.panes.every(p => p.gap <= 45), screen + " pane ends near content " + JSON.stringify(e.panes));
            assert.ok(e.plotFs >= 12, screen + " chart labels >=12px");
          }
          if (screen === "People") {
            const q = after.people;
            assert.equal(q.headPos, "sticky", "People roster header sticky");
            assert.ok(q.nodFs >= 20, "People empty dossier heading " + q.nodFs);
            assert.ok(q.quickMin >= 36, "People quick buttons " + q.quickMin);
            if (width >= 1440 && scale === 100) assert.ok(q.scrollTop > 0 && q.headTopAfterScroll >= -1 && q.headTopAfterScroll <= 20, "People roster head stays visible " + JSON.stringify(q));
          }
          if (screen === "Executive") {
            const e = after.executive;
            assert.equal(e.sideWrapped, 0, screen + " side heading wrapping");
            assert.ok(e.pf && e.pf.w > 0 && e.pf.h > 0, screen + " cabinet portrait present");
            if (((width === 1440 || width === 1920) && scale === 100) || (width === 1920 && scale === 125)) assert.ok(e.pf.w >= 70 && e.pf.h >= 88, screen + " larger cabinet portrait " + JSON.stringify(e.pf));
            assert.equal(e.pfFit, "cover", screen + " portrait fit");
            if ((width === 1440 || width === 1920) && scale === 100) {
              assert.equal(e.sidePos, "sticky", screen + " sticky side cards");
              assert.equal(e.sideTop, "12px", screen + " side sticky offset");
            }
          }
          if (screen === "Economy") {
            const e = after.economy;
            assert.ok(e.peerSpread <= 0.2, screen + " peer section headings equal " + JSON.stringify(e));
            assert.ok(e.headingSpread <= (scale === 125 ? 6.6 : 5.5), screen + " report heading spread " + JSON.stringify(e));
          }
          if (screen === "Stories") {
            const s = after.stories;
            assert.ok(s.headerOverlap <= 0, screen + " masthead not overlapped " + s.headerOverlap);
            assert.notEqual(s.titleDisplay, "none", screen + " masthead title visible");
            assert.ok(s.titleHeight >= 30, screen + " masthead title height " + s.titleHeight);
            assert.equal(s.kickerDisplay, "block", screen + " masthead kicker visible");
            assert.ok(s.kickerFs >= 12 && s.titleFs >= 24, screen + " masthead type " + JSON.stringify(s));
            // CH140 supersedes the tall forced fill: the rail sizes to its entries (no dead space)
            // and keeps position: sticky from ch67.
            assert.equal(s.feedDisplay, "flex", screen + " chronology panel");
            assert.ok(/px/.test(s.feedMinH || ""), screen + " chronology min-height");
            assert.equal(s.feedPos, "sticky", screen + " chronology sticky position");
            assert.ok(s.feedSlack !== null && s.feedSlack <= 48, screen + " chronology fits entries " + s.feedSlack);
            if ((width === 1440 || width === 1920) && scale === 100) {
              assert.ok(s.feedState && s.feedState.pos === "sticky" && s.feedState.topAfterScroll >= 0 && s.feedState.topAfterScroll <= 16, screen + " chronology sticky " + JSON.stringify(s.feedState));
            }
          }
          if (screen === "Office") {
            const w = after.faceImg.w, h = after.faceImg.h;
            assert.ok(w / h >= 0.74 && w / h <= 0.85, screen + " portrait frame aspect " + w + "x" + h);
            if ((width === 1440 || width === 1920) && scale === 100) assert.ok(w >= 104 && h >= 130, screen + " larger hero portrait " + w + "x" + h);
          }
          const slim = o => { const x = JSON.parse(JSON.stringify(o)); delete x.save; delete x.text; delete x.rng; return x; };
          rows.push({ screen, width, height, scale, text, before: slim(before), after: slim(after) });
        }
        // Shared masthead ramp across the screen headers that use header.scene.
        const mh = {};
        for (const t of mastheadTabs) {
          await go(t);
          mh[t] = await p.evaluate(t => {
            const h2 = document.querySelector('main.view[data-screen="' + t + '"] > header.scene .scene-heading h2');
            const s = h2 ? getComputedStyle(h2) : null;
            return s ? { fs: parseFloat(s.fontSize), fw: s.fontWeight } : null;
          }, t);
        }
        const sizes = [...new Set(mastheadTabs.map(t => mh[t]?.fs).filter(Boolean))];
        assert.equal(sizes.length, 1, "masthead title sizes equal: " + JSON.stringify(mh));
        assert.equal(mh.Stories.fw, "700", "masthead weight");
        mastheads.push({ width, scale, text, titles: mh });
        console.log("CH131", JSON.stringify({ cfg: [width, scale, text].join("/"), probes: priority.length, mastheadFs: sizes[0] }));
      } finally { await c.close(); }
    }
  } finally {
    await browser.close();
    await new Promise(r => server.server.close(r));
  }
  assert.equal(rows.length, priority.length * configs.length);
  assert.equal(mastheads.length, configs.length);
  assert.deepEqual(errors, []);
  fs.mkdirSync(path.dirname(receipt), { recursive: true });
  fs.writeFileSync(receipt, JSON.stringify({ task: "CH131", rows, mastheads, errors }, null, 2) + "\n");
  console.log("PASS " + rows.length + " same-save overlay probes across " + configs.length + " desktop configs, DOM text/save/RNG parity, " + mastheads.length + " masthead checks");
})().catch(e => { console.error(e); try { server.server.close(); } catch { } process.exitCode = 1; });
