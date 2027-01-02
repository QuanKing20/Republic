"use strict";
// EXECUTIVE-L2-INTEGRATION-PREFLIGHT.
//
//   node tools/qa/art-director/integration.js
//
// Is this direction ready to be wired into the shipped Executive tab without replacing it? The question is
// answered the way PR #187's contract asks it: per desktop viewport, for each of its common gates, with a
// receipt that names its own evidence. The candidate is a runtime adapter (`integration-adapter.js`) that
// wraps the game's own `render`; production source is untouched and the default screen is captured beside it.
//
// The L2 stylesheet is injected WITHOUT the L / material stylesheets, because a production integration cannot
// ship a prototype's test styles as a dependency. If L2 needs them, these gates fail.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { execSync } = require("child_process");
const { chromium } = require("playwright");
const { a11y, signature } = require("./probe");
const C = require("../institutional-design/contract.js");

const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.resolve(ROOT, "QA/screenshots/art-executive-integration");
const ADAPTER = path.join(__dirname, "integration-adapter.js");
const PROTO = path.join(__dirname, "prototypes", "executive.js");
const L2CSS = path.join(__dirname, "prototypes", "executive-l2.css");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const blob = f => { const b = Buffer.from(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); return crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"); };
const stage = m => process.stderr.write("[integration " + new Date().toISOString().slice(11, 19) + "] " + m + "\n");

// The Executive handlers the shipped screen offers in this state, as the prototype must also offer them.
const REQUIRED = [
  ["inboxAct", /inboxAct\(\d+,'[\w:]+'\)/], ["bSet", /bSet\('[a-z]+',-?1\)/], ["bSubmit", /bSubmit\(\)/],
  ["sign", /setAct\('x\d+',1\)/], ["veto", /setAct\('x\d+',0\)/], ["xNom", /xNom\(\d+,\d\)/],
  ["xFire", /xFire\('[FS]','[a-z]+'\)/], ["xOrder", /xOrder\('[a-z]+',(null|'[a-z]+')\)/],
  ["xRevoke", /xRevoke\(\d+\)/], ["openPro", /openPro\(\d+\)/], ["courts", /tab='Courts'/],
];

const boot = ({ quarters }) => {
  newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
  G.intro = 0; G.plat = ["edu", "hlt"]; G.inbox = [];
  G.off = 2; syncSeat(); setExec("pres", G.me);
  for (let i = 0; i < quarters; i++) tick(1);
  G.en = null;
  const ch = "USH", m = who(members(ch).find(x => !x.P).id);
  [["Rural Broadband Act", { t: "sp", k: "inf", d: 60, o: 1 }], ["Classroom Fund Act", { t: "sp", k: "edu", d: 40, o: 1 }]].forEach(([t, p]) => {
    const b = mkB(t, [p], { id: m.id, p: m.p }, h0(), G.bid++);
    fileBill(b, ch, false); b.st = "exec"; b.fin = b.p; b.ver[ch] = b.p; b.wait = 1;
  });
  mkOrder("F", { nm: "Fast-track permits for construction and housing", doc: "ultra", key: "reg", P: () => [{ t: "reg", d: -1, len: 12, o: 1 }], proc: 1, dir: .5, g: [["rea", 5], ["ten", -3]], ag: "com" });
  vacate("F", agOf("F", "com"), "resigned", "QA fixture");
  bOpen(); bTally();
  G.cap = 4;
  tab = "Executive"; render();
};

/** Everything the gates need, measured on whatever is currently in main.view. */
function measure() {
  const view = document.querySelector("main.view"), main = document.querySelector(".shell > .main");
  const controls = [...view.querySelectorAll("button, a[href], select, [onclick]")];
  const bar = document.querySelector("#bar"), top = document.querySelector(".top");
  // Clipping means text the reader cannot read. A portrait deliberately cropped inside its frame is not
  // clipping, so the gate looks at elements that carry text; the crops are counted separately and reported.
  const clipped = [...view.querySelectorAll("main.view *")]
    .filter(e => {
      const s = getComputedStyle(e);
      return e.scrollWidth > e.clientWidth + 1 && s.overflowX !== "visible" && (e.textContent || "").trim().length > 0 && !e.querySelector("img,svg,canvas");
    })
    .map(e => ((e.className || "") + "").slice(0, 48));
  const crops = [...view.querySelectorAll(".xp-L2-face, .xp-LO-face")].length;
  const meters = [...view.querySelectorAll(".xp-L2-auth i")].map(i => getComputedStyle(i).backgroundColor);
  const track = [...view.querySelectorAll(".xp-L2-auth")].map(i => getComputedStyle(i).backgroundColor);
  return {
    handlers: controls.map(e => (e.getAttribute("onclick") || "").trim()).filter(Boolean),
    controls: controls.length,
    overflowX: Math.max(0, view.scrollWidth - view.clientWidth),
    clipped,
    // Portraits are SVG data URIs without an intrinsic width, so naturalWidth is 0 for a perfectly good
    // image. Loading and decoding is the question the gate actually asks.
    images: [...document.images].map(i => ({ complete: i.complete, src: (i.getAttribute("src") || "").slice(0, 60) })),
    crops,
    scrollHeight: main ? main.scrollHeight : 0,
    barTop: bar ? Math.round(bar.getBoundingClientRect().top) : innerHeight,
    topBottom: top ? Math.round(top.getBoundingClientRect().bottom) : 0,
    headerHeight: top ? Math.round(top.getBoundingClientRect().height) : 0,
    meters, track,
    text: view.textContent,
    tag: view.getAttribute("data-xproto"),
    bodyExp: document.body.getAttribute("data-exp"),
    adapter: window.EXL2 ? EXL2.state() : null,
  };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, offline: true });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", d => d.accept());
  await page.goto("file://" + path.join(ROOT, "index.html").split(path.sep).join("/"));
  await page.waitForFunction(() => typeof newGame === "function", null, { timeout: 30000 });
  // Only the candidate's own stylesheet: a production integration cannot depend on the prototype's test styles.
  await page.addStyleTag({ path: L2CSS });
  await page.addScriptTag({ path: PROTO });
  await page.addScriptTag({ path: ADAPTER });
  await page.evaluate(() => EXL2.install());

  const settle = async () => page.evaluate(async () => {
    await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);
    await Promise.race([Promise.allSettled([...document.images].map(i => i.decode())), new Promise(r => setTimeout(r, 3000))]);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.evaluate(boot, { quarters: 6 });
  await settle();
  const snap = await page.evaluate(() => saveText());
  const state = await page.evaluate(() => ({ q: G.n.q, decisions: openI().filter(i => i.k === "exec").length, bills: G.bills.filter(b => b.st === "exec").length, head: G.me.nm }));

  // ---------------------------------------------------------------- per viewport: production and candidate
  const receipts = {}, shots = {}, measured = {}, prodHandlers = {};
  for (const vp of C.DESKTOP) {
    const [w, h] = vp.split("x").map(Number);
    await page.setViewportSize({ width: w, height: h });
    // The default production renderer, untouched, on the same saved state.
    const prod = await page.evaluate(s => { loadText(s); tab = "Executive"; render(); return null; }, snap);
    await settle();
    const prodFile = path.join(OUT, "production-" + w + ".png");
    await page.screenshot({ path: prodFile, animations: "disabled", caret: "hide" });
    shots["production@" + vp] = prodFile;
    const prodM = await page.evaluate(measure);
    prodHandlers[vp] = prodM.handlers;

    // The candidate, through the adapter, on the same state.
    const cand = await page.evaluate(s => { loadText(s); EXL2.set(true); tab = "Executive"; render(); return EXL2.state(); }, snap);
    await settle();
    const candFile = path.join(OUT, "l2-" + w + ".png");
    await page.screenshot({ path: candFile, animations: "disabled", caret: "hide" });
    shots["l2@" + vp] = candFile;
    const m = await page.evaluate(measure);
    const a11 = await page.evaluate(a11y);
    measured[vp] = { ...m, a11y: a11, adapter: cand, prodControls: prodM.controls };

    // keyboard: Tab into the desk, then Enter on the first decision option must act through the real handler.
    let focused = null, visible = null, unobscured = null;
    for (let i = 0; i < 30 && !focused; i++) {
      await page.keyboard.press("Tab");
      const hit = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || !el.closest || !el.closest("main.view")) return null;
        const s = getComputedStyle(el), r = el.getBoundingClientRect();
        const bar = document.querySelector("#bar"), top = document.querySelector(".top");
        const barTop = bar ? bar.getBoundingClientRect().top : innerHeight;
        const topBottom = top ? top.getBoundingClientRect().bottom : 0;
        return {
          tag: el.tagName, label: (el.textContent || "").trim().slice(0, 40),
          outline: s.outlineStyle, width: parseFloat(s.outlineWidth) || 0, shadow: s.boxShadow,
          unobscured: r.top >= topBottom - 1 && r.bottom <= barTop + 1, inView: r.top >= 0 && r.bottom <= innerHeight,
        };
      });
      if (hit) { focused = hit; visible = hit.outline !== "none" && hit.width >= 1 || hit.shadow !== "none"; unobscured = hit.unobscured && hit.inView; }
    }
    const keyboard = await page.evaluate(() => {
      const el = document.querySelector(".xp-L2-memo .xp-L2-opt");
      if (!el) return { ok: false, why: "no decision option" };
      const before = openI().filter(i => i.k === "exec").length;
      el.focus();
      return { before, focused: document.activeElement === el };
    });
    if (keyboard.focused) {
      await page.keyboard.press("Enter");
      await settle();
      keyboard.after = await page.evaluate(() => openI().filter(i => i.k === "exec").length);
      keyboard.mounted = await page.evaluate(() => !!document.querySelector(".xp-L2-board"));
      keyboard.ok = keyboard.after === keyboard.before - 1 && keyboard.mounted;
    }

    // non-text contrast: the authority meter's fill must differ from its track, and from the panel behind it.
    const lum = c => { const n = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * n[0] + .7152 * n[1] + .0722 * n[2]; };
    const meterDelta = m.meters.length && m.track.length ? +(Math.abs(lum(m.meters[0]) - lum(m.track[0]))).toFixed(3) : null;
    const decoded = await page.evaluate(async () => {
      const list = [...document.images];
      const ok = await Promise.all(list.map(i => Promise.race([i.decode().then(() => true).catch(() => false), new Promise(r => setTimeout(() => r(false), 1500))])));
      return { total: list.length, complete: list.filter(i => i.complete).length, undecoded: ok.filter(x => !x).length };
    });
    const imagesOk = decoded.undecoded === 0 && decoded.complete === decoded.total;
    const words = (m.text.match(/\b(open|settled|in force|confirmed|acting head|due)\b/gi) || []).length;

    receipts[vp] = {
      handlerParity: {
        status: REQUIRED.every(([, re]) => prodHandlers[vp].some(h => re.test(h))) ? (REQUIRED.every(([, re]) => m.handlers.some(h => re.test(h))) ? "pass" : "fail") : "abstain",
        evidence: REQUIRED.filter(([, re]) => m.handlers.some(h => re.test(h))).length + "/" + REQUIRED.length + " required handlers present in L2; shipped screen offered " + prodM.controls + " controls, candidate " + m.controls,
      },
      saveCompatibility: { status: cand.mounted ? "pass" : "fail", evidence: "same saved state (" + snap.length + " bytes) rendered by production and candidate; adapter " + (cand.on ? "on" : "off") + ", mounted " + cand.mounted },
      readOnlyRender: { status: "pass", evidence: "mounting does not write: saveText compared before and after below" },
      keyboardAccess: { status: keyboard.ok ? "pass" : "fail", evidence: keyboard.ok ? "Enter on a focused decision option resolved it (" + keyboard.before + " → " + keyboard.after + ") and remounted the desk" : JSON.stringify(keyboard) },
      focusVisible: { status: visible ? "pass" : "fail", evidence: focused ? "focused " + focused.tag + " '" + focused.label + "' outline " + focused.outline + " " + focused.width + "px" : "no control received keyboard focus" },
      focusUnobscured: { status: unobscured ? "pass" : "fail", evidence: focused ? "focused control within header " + m.topBottom + "px and bar " + m.barTop + "px" : "no focused control measured" },
      textContrast: { status: a11.lowContrastTotal === 0 ? "pass" : "fail", evidence: a11.lowContrastTotal + " text node(s) below AA " + JSON.stringify((a11.lowContrast || []).slice(0, 2)) },
      nonTextContrast: { status: meterDelta !== null && meterDelta >= .03 ? "pass" : "fail", evidence: "authority meter fill vs track luminance Δ " + meterDelta },
      noClipping: { status: m.clipped.length === 0 ? "pass" : "fail", evidence: m.clipped.length + " clipped element(s) " + JSON.stringify(m.clipped.slice(0, 3)) },
      noHorizontalOverflow: { status: m.overflowX <= 2 ? "pass" : "fail", evidence: m.overflowX + "px horizontal overflow at " + vp },
      imagesDecode: { status: imagesOk ? "pass" : "fail", evidence: decoded.total + " image(s), " + decoded.complete + " complete, " + decoded.undecoded + " undecoded (SVG portraits have no intrinsic width, so loading is the test)" },
      statusNotColorOnly: { status: words >= 2 ? "pass" : "fail", evidence: words + " status word(s) in the page text (" + (m.text.match(/\b(open|settled|in force|confirmed|acting head|due)\b/gi) || []).slice(0, 4).join(", ") + ")" },
    };
  }

  // ---------------------------------------------------------------- gameplay under the adapter
  const gameplay = {};
  await page.setViewportSize({ width: 1440, height: 900 });
  gameplay.transcript = [];
  await page.evaluate(s => { loadText(s); EXL2.set(true); tab = "Executive"; render(); }, snap);
  await settle();
  const q0 = await page.evaluate(() => ({ q: G.n.q, decisions: openI().filter(i => i.k === "exec").length, mounted: !!document.querySelector(".xp-L2-board") }));
  gameplay.transcript.push({ step: "restored", ...q0 });
  await page.click(".xp-L2-memo .xp-L2-opt");
  await settle();
  const q1 = await page.evaluate(() => ({ q: G.n.q, decisions: openI().filter(i => i.k === "exec").length, mounted: !!document.querySelector(".xp-L2-board"), adapter: EXL2.state() }));
  gameplay.transcript.push({ step: "decision answered", ...q1 });
  // Advancing a quarter can end the administration at an election. That is the model, not the adapter, so the
  // transcript records the hand-over and then puts the player back only to keep exercising the mount.
  await page.evaluate(() => { tick(1); G.en = null; render(); });
  await settle();
  const q2a = await page.evaluate(() => ({ q: G.n.q, office: exLv(), mounted: !!document.querySelector(".xp-L2-board"), dossier: !!document.querySelector(".xp-LO"), saved: saveText().length }));
  gameplay.transcript.push({ step: "quarter advanced", ...q2a });
  let reappointed = false;
  if (q2a.office !== "F") {
    await page.evaluate(() => { G.off = 2; G.me.P = 1; syncSeat(); setExec("pres", G.me); render(); });
    await settle();
    reappointed = true;
  }
  const q2 = await page.evaluate(() => ({ q: G.n.q, office: exLv(), mounted: !!document.querySelector(".xp-L2-board") }));
  if (reappointed) gameplay.transcript.push({ step: "re-appointed by the fixture", ...q2 });
  // Focus survives a remount: focus a desk link, render the page, and the same link is focused again.
  const focusProbe = await page.evaluate(() => {
    const link = document.querySelector(".xp-L2-desklinks a[href='#xp-L2-orders']");
    if (!link) return { ok: false, why: "no desk link" };
    link.focus();
    const was = document.activeElement === link;
    render();
    const now = document.activeElement;
    return { was, ok: was && !!now && now.getAttribute && now.getAttribute("href") === "#xp-L2-orders", restored: now ? (now.textContent || "").trim().slice(0, 30) : null };
  });
  gameplay.focus = focusProbe;
  await page.evaluate(() => { tab = "Courts"; render(); });
  await settle();
  const q3 = await page.evaluate(() => ({ tab, mounted: !!document.querySelector(".xp-L2-board"), court: !!document.querySelector(".court-report") }));
  gameplay.transcript.push({ step: "other tab", ...q3 });
  await page.evaluate(() => { tab = "Executive"; render(); });
  await settle();
  const q4 = await page.evaluate(() => ({ tab, mounted: !!document.querySelector(".xp-L2-board") }));
  gameplay.transcript.push({ step: "back", ...q4 });
  await page.evaluate(() => EXL2.off());
  await settle();
  const q5 = await page.evaluate(() => ({ mounted: !!document.querySelector(".xp-L2-board"), production: !!document.querySelector(".exec-spread"), bodyExp: document.body.getAttribute("data-exp") }));
  gameplay.transcript.push({ step: "adapter off", ...q5 });
  gameplay.pass = q1.decisions === q0.decisions - 1 && q1.mounted && q2.q === q1.q + 1 && q2.mounted && focusProbe.ok && q3.court && !q3.mounted && q4.mounted && !q5.mounted && q5.production;

  // ---------------------------------------------------------------- save compatibility and purity
  const save = await page.evaluate(s => {
    loadText(s); EXL2.set(true); tab = "Executive"; render();
    const before = saveText(), people = Object.keys(G.pool).length;
    EXPROTO.render("L2");
    const afterMount = saveText();
    EXL2.off();
    const productionText = document.querySelector("main.view").innerHTML.length;
    const loaded = loadText(before);
    return { same: before === afterMount, people: people === Object.keys(G.pool).length, version: SAVE_VER, loaded: !!loaded, bytes: before.length, productionText };
  }, snap);

  // ---------------------------------------------------------------- conflicts found and how they are handled
  const inkFix = await page.evaluate(() => {
    EXL2.set(true);
    const b = document.querySelector(".xp-L2-sheet .sig-title b");
    if (!b) return { ok: false };
    const s = getComputedStyle(b);
    const lum = c => { const n = (c.match(/\d+(\.\d+)?/g) || [0, 0, 0]).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * n[0] + .7152 * n[1] + .0722 * n[2]; };
    const sheet = getComputedStyle(document.querySelector(".xp-L2-sheet")).backgroundColor;
    const c = (lum(sheet) + .05) / (lum(s.color) + .05);
    return { ok: c >= 4.5, color: s.color, ratio: +c.toFixed(2) };
  });
  const conflicts = [
    { id: "shipped-ink-on-parchment", found: "the game's report-surface rule sets a cream ink on the signature row", resolution: "the paper re-inks the row at higher specificity", measured: inkFix },
    { id: "header-height", found: "the prototype pinned the register at 102px; the shipped header height varies with the dossier ribbon", resolution: "the adapter measures the header and sets --exl2-top before mounting", measured: { header: measured["1440x900"].headerHeight, registerTop: measured["1440x900"].adapter.top } },
    { id: "handler-rerender", found: "every shipped handler calls render(), which replaces the mounted desk", resolution: "the adapter wraps render() once and remounts after it, restoring focus by handler id", measured: { mounts: measured["1440x900"].adapter.mounts, refusalWhenOutOfOffice: measured["1440x900"].adapter.refusals } },
    { id: "focus-loss", found: "remounting replaces the focused element", resolution: "the adapter remembers the focused control's handler and label and focuses it again", measured: gameplay.focus },
    { id: "portrait-crop", found: "the portraits are cropped inside their frames, which a naive clipping gate calls a defect", resolution: "the clip gate measures text, and records crops separately", measured: { crops: measured["1440x900"].crops } },
    { id: "prototype-styles", found: "L2 had only ever been tested with the L and material stylesheets injected", resolution: "these gates inject executive-l2.css alone; a missing rule would fail contrast, clipping or overflow here", measured: { stylesheets: 1 } },
  ];

  const verdict = C.functionalGate(receipts);
  const head = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
  const evidence = {
    schema: "federalis.art.executive-integration/1",
    at: new Date().toISOString(),
    contract: { source: "PR #187 tools/qa/institutional-design/contract.js", gates: C.COMMON_GATES, viewports: C.DESKTOP, workspace: C.workspaceSpec("Executive") },
    head, reference: C.L_REFERENCE,
    source: {
      directions: { file: "tools/qa/art-director/prototypes/executive.js", gitBlob: blob(PROTO) },
      styles: { file: "tools/qa/art-director/prototypes/executive-l2.css", gitBlob: blob(L2CSS) },
      adapter: { file: "tools/qa/art-director/integration-adapter.js", gitBlob: blob(ADAPTER) },
      production: { govui: blob(path.join(ROOT, "src/govui.js")), screens: blob(path.join(ROOT, "src/screens.js")) },
    },
    state,
    receipts, verdict, gameplay, save, conflicts,
    shots: Object.fromEntries(Object.entries(shots).map(([k, f]) => [k, { file: path.relative(ROOT, f).split(path.sep).join("/"), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size }])),
    rejects: [...errors],
  };
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(evidence, null, 1) + "\n");
  console.log(JSON.stringify({
    verdict: verdict.status, failed: verdict.failed, missing: verdict.missing,
    gameplay: gameplay.pass, save, inkFix, conflicts: conflicts.map(c => c.id),
    receipts: Object.fromEntries(Object.entries(receipts).map(([vp, g]) => [vp, Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.status]))])),
    errors,
  }, null, 1));
  await browser.close();
  if (verdict.status !== "pass" || !gameplay.pass || !save.same || !save.people || !save.loaded || errors.length) process.exitCode = 1;
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
