"use strict";
// Capture the actual Executive Candidate J (ART-EVOLVE-DEC9) and one minimal repair, then measure the DOM that
// the critic reads. Candidate J is not a mock-up: the runner injects the real prototype into a real game page at
// the same state the producing lane used (OH/D/21, president, six quarters). The repair applies only the critic's
// own actions: every decision exposes all of its options with explicit labels, the duplicate president is shown
// once, the paper is framed against the shell, the short column gets its own record, body type reaches 14px, and
// the workspace scrolls clear of the fixed footer. It is a calibrated control, not an owner-facing design.
//
//   node tools/qa/art-critic/candidate-j-evidence.js --game=<game root> [--out=qa-report/art-critic/candidate-j]
//        [--prototype=tools/qa/art-critic/prototype] [--publish]
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { chromium } = require("playwright");
const { evaluate, typeScale } = require("./rubric");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = buf => crypto.createHash("sha256").update(buf).digest("hex");
const GAME = path.resolve(arg("game") || process.env.REPUBLIC_GAME || ROOT);
const PROT = path.resolve(arg("prototype") || path.join(__dirname, "prototype"));
const OUT = path.resolve(arg("out") || path.join(ROOT, "qa-report", "art-critic", "candidate-j"));
const PUBLISH = process.argv.includes("--publish") || arg("publish") === "true";
const STATE = { st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office", quarters: 6 };

function provenance() {
  const files = ["index.html", "src/exec.js", "src/ui.js", "assets/portraits/index.js"];
  const game = {};
  for (const f of files) { const p = path.join(GAME, f); if (fs.existsSync(p)) game[f] = sha(fs.readFileSync(p)); }
  const proto = {};
  for (const f of ["executive.css", "executive.js"]) { const p = path.join(PROT, f); if (fs.existsSync(p)) proto[f] = sha(fs.readFileSync(p)); }
  const label = path.basename(GAME) === "Republic" ? path.basename(path.dirname(GAME)) + "/Republic" : path.basename(GAME);
  return {
    candidate: { assignment: "ART-EVOLVE-DEC9", commit: "a7819c682e88949f574bd83584465a5d90608a1e", handoff: "QA/screenshots/art-evolve-dec9/critic-handoff.md" },
    game: { label, files: game }, prototype: { label: path.basename(PROT), files: proto },
  };
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled([...document.images].map(i => i.decode()));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
}

async function boot(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.goto("file://" + path.join(GAME, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  await page.evaluate(st => {
    newGame({ st: st.st, pt: st.pt, sd: st.sd, ix: st.ix, se: st.se, nm: st.nm, age: st.age, bg: st.bg, pri: st.pri, start: st.start });
    G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
    G.off = 2; syncSeat(); setExec("pres", G.me);
    for (let i = 0; i < st.quarters; i++) tick(1);
    G.en = null; tab = "Executive"; render();
  }, STATE);
  await page.addStyleTag({ path: path.join(PROT, "executive.css") });
  await page.addScriptTag({ path: path.join(PROT, "executive.js") });
  const ok = await page.evaluate(() => window.EXPROTO.render("J"));
  if (!ok) throw new Error("Candidate J did not render");
  await settle(page);
}

// One pass of the same measurements the general adapter makes, plus the decision, material, column and
// duplication evidence that Candidate J's review requires.
async function collect(page) {
  const e = await page.evaluate(() => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = c => rgb(c).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); })
      .reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
    const contrast = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05); };
    const bgOf = el => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && !/rgba?\(0, 0, 0, 0\)|transparent/.test(b)) return b; n = n.parentElement; } return "rgb(0,0,0)"; };
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.display !== "none"; };
    const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
    const text = el => (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    const cls = el => typeof el.className === "string" ? el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    const mainRect = view.getBoundingClientRect();
    const viewText = text(view);

    const textEls = [...view.querySelectorAll("p,span,small,b,h1,h2,h3,h4,li,td,button,dt,dd")].filter(x => visible(x) && inView(x) && text(x).length >= 8);
    const body = textEls.filter(x => text(x).length >= 40).map(x => { const s = getComputedStyle(x); return { c: contrast(s.color, bgOf(x)), size: parseFloat(s.fontSize) }; }).filter(x => x.size > 0);
    const bodyMin = body.length ? Math.min(...body.map(x => x.c)) : null;
    const bodySize = body.length ? body.map(x => x.size).sort((a, b) => a - b)[Math.floor(body.length / 2)] : null;
    const heads = [...view.querySelectorAll("h1,h2,h3,h4")].filter(x => visible(x) && text(x));
    const headingSize = heads.length ? Math.max(...heads.map(x => parseFloat(getComputedStyle(x).fontSize))) : null;
    const typeSizes = [...new Set(textEls.map(x => Math.round(parseFloat(getComputedStyle(x).fontSize) * 10) / 10))].sort((a, b) => a - b);

    // A cropped portrait inside a fixed frame is intentional art, not hidden content. Only clipped text counts.
    const clipped = [...view.querySelectorAll("*")].filter(x => { const s = getComputedStyle(x); return /(hidden|clip)/.test(s.overflow + s.overflowY) && x.scrollHeight > x.clientHeight + 2 && x.clientHeight > 0 && text(x).length >= 20; })
      .slice(0, 8).map(x => ({ selector: x.tagName.toLowerCase() + (cls(x) ? "." + cls(x) : ""), scrollHeight: x.scrollHeight, clientHeight: x.clientHeight }));

    const imgs = [...view.querySelectorAll("img")].filter(x => visible(x) && inView(x));
    const visibleImgs = imgs.filter(x => { const r = x.getBoundingClientRect(); return r.width >= 24 && r.height >= 24; });

    const cards = [...view.querySelectorAll(".c, article, section")].filter(x => visible(x) && text(x).length > 15);
    const sig = x => (typeof x.className === "string" ? x.className.trim().split(/\s+/).slice(0, 2).join(".") : "") + "|" + text(x).slice(0, 120);
    const counts = new Map(); for (const c of cards) counts.set(sig(c), (counts.get(sig(c)) || 0) + 1);
    const bigHeads = [...view.querySelectorAll("h1,h2,h3")].filter(x => visible(x) && inView(x) && parseFloat(getComputedStyle(x).fontSize) >= 26);
    const loud = new Set(bigHeads.map(x => x.closest(".c,section,article") || x));
    const sizes = cards.map(c => ({ w: c.getBoundingClientRect().width, h: c.getBoundingClientRect().height }));
    const equal = sizes.filter(x => x.w > 180 && x.h > 60);
    const gridScore = equal.length >= 8 ? 1 : equal.length >= 6 ? .6 : 0;
    const longParas = [...view.querySelectorAll("p")].filter(p => visible(p) && text(p).length >= 180).length;
    const portraits = [...view.querySelectorAll("img")].filter(x => visible(x) && x.getBoundingClientRect().width >= 24).length;
    const kinds = new Set();
    for (const x of view.querySelectorAll(".c, table, ul, ol, img, svg, details, p")) if (visible(x)) kinds.add(x.tagName + ":" + (x.className || "").toString().slice(0, 12));
    const story = longParas > 0 || portraits > 0;
    const genericScore = gridScore * (story ? .35 : 1) * (kinds.size <= 3 ? 1 : .6);

    // Decision truth: compare every open matter with the controls actually rendered for it.
    const inbox = (typeof openI === "function" ? openI().filter(i => i.k === "exec") : []).map(i => ({
      id: i.id, title: i.t, body: String(i.body || ""), due: i.due,
      opts: (i.opts || []).map(o => ({ id: o.id, label: o.l })),
    }));
    const inboxButtons = [...view.querySelectorAll("button")].filter(visible).map(b => {
      const m = (b.getAttribute("onclick") || "").match(/inboxAct\(\s*(\d+)\s*,\s*'([^']+)'\s*\)/);
      return { id: m ? Number(m[1]) : null, opt: m ? m[2] : null, label: text(b), onclick: b.getAttribute("onclick") || "" };
    });
    const generic = /^(decide|confirm|continue|ok|okay|submit|yes|approve|accept|go)$/i;
    const actions = inbox.map(it => {
      const buttons = inboxButtons.filter(b => b.id === it.id);
      const rendered = [...new Set(buttons.map(b => b.opt).filter(Boolean))];
      const missing = it.opts.filter(o => !rendered.includes(o.id));
      const genericButtons = buttons.filter(b => generic.test((b.label || "").trim()));
      const bodyHead = it.body.replace(/\s+/g, " ").trim().slice(0, 40);
      const bodyShown = bodyHead.length < 12 || viewText.includes(bodyHead);
      return {
        id: it.id, title: it.title, options: it.opts.length, rendered: rendered.length,
        missingOptions: missing.length > 0, hidden: missing.map(o => o.label),
        genericHiddenChoice: genericButtons.length > 0 && it.opts.length > 1 && missing.length > 0,
        titleOnly: rendered.length === 0,
        bodyHidden: !bodyShown && it.body.length >= 40,
        genericLabels: genericButtons.map(b => b.label),
      };
    });
    const genericButtons = [...view.querySelectorAll("button")].filter(visible).filter(b => generic.test(text(b).trim()))
      .map(b => ({ label: text(b), onclick: b.getAttribute("onclick") || "" }));

    // Material, columns, repeated plates.
    const paper = view.querySelector(".xp-J");
    const paperRect = paper ? paper.getBoundingClientRect() : null;
    const paperBg = paper ? getComputedStyle(paper).backgroundColor : null;
    const shellBg = bgOf(view.parentElement || document.body);
    const paperLum = paperBg ? lum(paperBg) : null;
    const shellLum = shellBg ? lum(shellBg) : null;
    const border = paper ? getComputedStyle(paper) : null;
    const borderW = border ? ["Top", "Right", "Bottom", "Left"].reduce((s, k) => s + (parseFloat(border["border" + k + "Width"]) || 0), 0) : 0;
    const borderLum = border && borderW ? lum(border.borderTopColor) : null;
    // A drop shadow alone does not join two materials; a visible contrasting edge does.
    const framed = !!paper && borderW > 0 && borderLum != null && borderLum < paperLum - 0.25;
    const desk = view.querySelector(".xp-J-desk"), cab = view.querySelector(".xp-J-cab");
    const dh = desk ? desk.getBoundingClientRect().height : null;
    const ch = cab ? cab.getBoundingClientRect().height : null;
    const columnGap = dh && ch ? Math.abs(dh - ch) / Math.max(dh, ch) : null;
    const seats = [...view.querySelectorAll(".xp-J-seat")];
    const seatHeights = seats.map(s => Math.round(s.getBoundingClientRect().height));

    // Same visible subject in the shell and the workspace, or twice inside it.
    const allImgs = [...document.querySelectorAll("img")].filter(x => visible(x) && x.getBoundingClientRect().width >= 24);
    const bySrc = new Map();
    for (const i of allImgs) {
      const key = i.getAttribute("src") || "";
      if (!key) continue;
      const row = bySrc.get(key) || { src: key, alt: i.getAttribute("alt") || "", places: [] };
      row.places.push(i.closest("main.view") ? "view" : "shell");
      bySrc.set(key, row);
    }
    const duplicateArt = [...bySrc.values()].filter(r => r.places.length > 1).map(r => ({ src: r.src, alt: r.alt, count: r.places.length, places: r.places }));

    const buttons = [...view.querySelectorAll("button")].filter(visible).map(b => ({
      label: text(b), cls: cls(b), onclick: b.getAttribute("onclick") || "",
      rect: (r => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) }))(b.getBoundingClientRect()),
    }));
    // The fixed footer bar sits outside main.view and can cover the last control even when the view is not
    // scrollable. Record the bar and the initial overlap; reachability is judged separately.
    const hitBottom = document.elementFromPoint(Math.round(innerWidth / 2), innerHeight - 8);
    const footerEl = hitBottom && !hitBottom.closest("main.view") && hitBottom !== document.body && hitBottom !== document.documentElement ? hitBottom : null;
    const footer = footerEl ? (r => ({ tag: footerEl.tagName.toLowerCase(), cls: cls(footerEl), top: Math.round(r.top), height: Math.round(r.height) }))(footerEl.getBoundingClientRect()) : null;
    const scrollable = view.scrollHeight > view.clientHeight + 2;
    const footerOverlaps = footer ? buttons.filter(b => b.rect.bottom > footer.top + 1 && b.rect.y < innerHeight).map(b => b.label) : [];

    return {
      applicability: { actions: true, reach: true },
      viewport: { width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, innerWidth },
      view: { width: Math.round(mainRect.width), height: Math.round(mainRect.height), scrollHeight: view.scrollHeight, clientHeight: view.clientHeight },
      textChars: viewText.length,
      // Desktop candidate policy used by the art-evolve review. The general adapter leaves this unset, so older
      // catalog screens abstain instead of being judged by a floor they predate.
      minBodySize: 14,
      bodySize, headingSize, typeSizes, contrast: { bodyMin },
      clipped, images: { visible: visibleImgs.length, broken: visibleImgs.filter(i => !i.complete || i.naturalWidth === 0).length },
      loud: loud.size, maxRepeat: Math.max(1, ...counts.values()), genericScore,
      components: kinds.size, density: mainRect.width * mainRect.height ? viewText.length / (mainRect.width * mainRect.height / 1000) : null,
      actions, genericButtons, inbox: inbox.map(i => ({ id: i.id, title: i.title, options: i.opts.length, bodyLength: i.body.length })),
      surface: paperRect ? { share: Math.min(1, Math.round((paperRect.width * paperRect.height) / (mainRect.width * mainRect.height) * 1000) / 1000), lumGap: paperLum != null && shellLum != null ? Math.round(Math.abs(paperLum - shellLum) * 100) / 100 : null, framed, paper: paperBg, shell: shellBg } : null,
      columnGap: columnGap == null ? null : Math.round(columnGap * 1000) / 1000,
      columns: dh && ch ? { desk: Math.round(dh), cabinet: Math.round(ch) } : null,
      seats: seatHeights.length, seatHeights, duplicateArt, buttons, controls: buttons.length, footer, scrollable, footerOverlaps,
      inboxBefore: JSON.stringify(inbox.map(i => [i.id, i.opts.map(o => o.id)])),
    };
  });

  // Reachability: a control under a fixed bar is a real defect only if scrolling cannot bring it out.
  const reach = await page.evaluate(async () => {
    const view = document.querySelector("main.view") || document.querySelector(".view");
    const buttons = [...view.querySelectorAll("button")].filter(b => { const r = b.getBoundingClientRect(); return r.width > 1 && r.height > 1; });
    const bad = [];
    for (const b of buttons) {
      const label = (b.innerText || b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
      b.scrollIntoView({ block: "center", inline: "center" });
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const r = b.getBoundingClientRect();
      const x = Math.max(0, Math.min(innerWidth - 1, r.left + r.width / 2));
      const y = Math.max(0, Math.min(innerHeight - 1, r.top + r.height / 2));
      const hit = document.elementFromPoint(x, y);
      if (hit && hit !== b && !b.contains(hit) && !hit.contains(b)) bad.push({ label, hit: hit.tagName.toLowerCase() + (typeof hit.className === "string" && hit.className ? "." + hit.className.trim().split(/\s+/).slice(0, 2).join(".") : "") });
    }
    view.scrollTop = 0;
    return { obscured: bad.length, obscuredControls: bad };
  });
  // A control behind the fixed footer is unreachable only when the workspace cannot scroll it clear. If the
  // workspace scrolls, ordinary below-fold content is not a defect and the footer is not a blocker.
  e.obscuredControls = (e.scrollable ? 0 : (e.footerOverlaps || []).length) + (reach.obscured || 0);
  e.obscuredDetail = { footer: e.footerOverlaps || [], element: reach.obscuredControls || [] };
  e.typeScale = typeScale(e.typeSizes, e.bodySize);
  e.bodySource = e.bodySize ? "median of visible text runs >= 40 chars" : null;
  return e;
}

async function measureCase(page, id, width, height, variant, image, prepare) {
  await boot(page, width, height);
  if (prepare) await prepare(page);
  const evidence = await collect(page);
  const r = evaluate({ ...evidence, screen: "Executive", variant, image });
  const fails = r.findings.filter(f => f.status === "fail").map(f => f.id);
  return { id, width, height, variant, image, decision: r.decision, functional: r.functional, artistic: r.artistic, score: r.artisticScore, fails, evidence, findings: r.findings };
}

async function repair(page) {
  await page.evaluate(() => {
    const view = document.querySelector("main.view");
    const desk = view.querySelector(".xp-J-desk");
    const decisions = openI().filter(i => i.k === "exec");
    // Replace the compact third and title-only tail with full decision surfaces: body, why and every option.
    desk.querySelectorAll(".xp-J-memo,.xp-J-late,.xp-J-also").forEach(x => x.remove());
    const host = document.createElement("div");
    host.innerHTML = decisions.map((it, i) => {
      const body = String(it.body || "").replace(/\s+/g, " ").trim();
      const due = it.due - G.n.q <= 0 ? "Decision due this quarter" : "Decision due in " + (it.due - G.n.q) + " quarter" + (it.due - G.n.q === 1 ? "" : "s");
      const opts = (it.opts || []).map((o, k) => `<button class="${k ? "s" : ""}" onclick="inboxAct(${it.id},'${o.id}')">${esc(o.l)}</button>`).join("");
      return `<article class="xp-J-memo"><span class="xp-J-num">${String(i + 1).padStart(2, "0")}</span><div class="xp-J-memo-body"><h4>${esc(it.t)}</h4><p class="xp-J-due">${due}</p><p class="xp-J-copy">${esc(body)}</p><div class="xp-J-act">${opts}</div></div></article>`;
    }).join("");
    desk.insertBefore(host, desk.querySelector(".xp-J-sub"));
    // Show the president once: the masthead carries the portrait, the shell chip is suppressed on this screen.
    [...document.querySelectorAll("img")].filter(i => !i.closest("main.view") && /Dana Whitfield/.test(i.getAttribute("alt") || "")).forEach(i => { i.style.display = "none"; });
    // End the cabinet column with its own record, frame the paper, raise the reading size, and clear the footer.
    const cab = view.querySelector(".xp-J-cab");
    const perf = [...view.querySelectorAll(".xp-J-perf b")].map(b => Number(b.textContent.trim())).filter(Number.isFinite);
    const avg = perf.length ? Math.round(perf.reduce((a, b) => a + b, 0) / perf.length) : null;
    const foot = document.createElement("div");
    foot.className = "xp-J-money";
    foot.innerHTML = `<div><small>THE CABINET AT A GLANCE</small><p>${avg == null ? "" : "Average performance " + avg + " · "}confirmed heads carry the departments; acting seats are marked.</p><ul class="xp-J-record"><li>1 of 7 confirmed</li><li>6 acting</li><li>Next confirmation pending</li></ul></div>`;
    cab.appendChild(foot);
    const st = document.createElement("style");
    st.id = "cj-repair";
    st.textContent = "main.view{overflow-y:auto!important;background:#0b1015!important;max-height:calc(100vh - 170px)!important}" +
      ".xp-J{margin:16px auto!important;border:1px solid #3b342a!important;box-shadow:0 18px 46px #0009!important;padding-bottom:120px!important}" +
      ".xp-J p,.xp-J .xp-J-copy{font-size:14px!important;line-height:1.55!important}" +
      ".xp-J .xp-J-copy{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}" +
      ".xp-J small,.xp-J dt,.xp-J .xp-J-due,.xp-J .xp-J-record li{font-size:10.5px!important}" +
      ".xp-J .xp-J-seat small{font-size:11.5px!important}" +
      ".xp-J-seat{min-height:70px!important;padding:10px 0!important;grid-template-columns:46px minmax(0,1fr) 70px!important}" +
      ".xp-J-face{width:46px!important;height:58px!important}";
    document.head.appendChild(st);
  });
  await settle(page);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined, args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const cases = [];

  const j1440 = await measureCase(page, "candidate-j-1440", 1440, 900, "candidate-J", "candidate-j-1440.png");
  await page.screenshot({ path: path.join(OUT, "candidate-j-1440.png") });
  cases.push(j1440);

  const j1920 = await measureCase(page, "candidate-j-1920", 1920, 1080, "candidate-J", "candidate-j-1920.png");
  await page.screenshot({ path: path.join(OUT, "candidate-j-1920.png") });
  cases.push(j1920);

  const repaired = await measureCase(page, "candidate-j-repaired-1440", 1440, 900, "candidate-J-repaired", "candidate-j-repaired-1440.png", repair);
  await page.screenshot({ path: path.join(OUT, "candidate-j-repaired-1440.png") });
  cases.push(repaired);

  await browser.close();
  const report = {
    schema: "republic.art.critic.candidate-j/1", at: new Date().toISOString(),
    state: STATE, viewport: { 1440: 900, 1920: 1080 },
    provenance: provenance(),
    note: "Candidate J is the real ART-EVOLVE-DEC9 prototype injected into a real game page. The repaired case applies only the critic's actions and is a calibration control, not an owner-facing design.",
    cases: cases.map(({ findings, ...c }) => c),
    findings: Object.fromEntries(cases.map(c => [c.id, c.findings.filter(f => f.status === "fail").map(f => ({ id: f.id, kind: f.kind, value: f.value, reason: f.reason, action: f.action }))])),
    errors,
  };
  fs.writeFileSync(path.join(OUT, "candidate-j.json"), JSON.stringify(report, null, 1) + "\n");
  if (PUBLISH) {
    const ev = path.join(__dirname, "evidence");
    fs.mkdirSync(ev, { recursive: true });
    fs.copyFileSync(path.join(OUT, "candidate-j.json"), path.join(ev, "candidate-j.json"));
    for (const f of ["candidate-j-1440.png", "candidate-j-1920.png", "candidate-j-repaired-1440.png"]) fs.copyFileSync(path.join(OUT, f), path.join(ev, f));
  }
  console.log(JSON.stringify({ out: path.relative(ROOT, OUT).split(path.sep).join("/"), cases: cases.map(c => ({ id: c.id, decision: c.decision, functional: c.functional, artistic: c.artistic, score: c.score, fails: c.fails })), errors }, null, 1));
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
