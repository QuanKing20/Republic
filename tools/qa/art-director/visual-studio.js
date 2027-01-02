"use strict";
// FEDERALIS VISUAL STUDIO — representative gameplay, measured, in one page.
//
// The owner reviews art in a gallery: a painting on a dark page, next to a number. That is not where the art lives. A
// painted room is seen inside the editorial banner, under a caption, behind a scrim, below a dark bar. A portrait is seen
// at 96 px in a grid. The gallery can say a frame is good; it cannot say what the game does with it.
//
// This module extends the artwork gallery with four things it did not have:
//
//   1. **Instant access to a real screen.** Seventeen representative scenarios, early and late in a career, each booted
//      from the game's own functions in the shipped `index.html`, served on loopback by the gallery server. One click, no
//      build, no second copy of the interface.
//   2. **Defect inspection where the game puts the art.** Every scenario names the capture region that `ingame-art.js`
//      recorded, and the row shows that region's readings against the house bounds, including a size-calibrated bound
//      for a region the game draws small.
//   3. **Before and after, with the pair reading.** A corrected frame is shown over the frame it was made from, with a
//      wipe control, so the change is inspected at the same place rather than trusted.
//   4. **A vote that is separate from the measurement.** Keep / not sure / no, on the keyboard or the mouse, kept in this
//      browser and exported as a file.
//
// Nothing here is part of the shipped game. The studio serves the game and injects its boot script into the response;
// `index.html` and every file under `src/` stay as they are on disk.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..", "..");

// A story file that needs a decision. The fixture is built through the game's own story constructors, so the screen is
// the one the player gets, not a mock.
const DECISION = `
  G.inbox = []; G.cap = 4; if (!G.ex) exInit();
  const m = members("SH").find(x => !x.P) || members("SH")[0];
  G.sx.st = (G.sx.st || []).filter(s => s.sc !== G.home);
  STY.tst = { gap: 2, scan: () => [], ask: () => ({ t: "Fund the bridge repair", body: "The county needs an answer before the deck reopens.", why: "The bridge carries the school route and the state inspection expires this quarter.", dl: 2, opts: [{ id: "a", l: "Release the highway funds (1 slot)" }, { id: "b", l: "Ask the county to bond the work (1 slot)" }, { id: "c", l: "Refer it to the congressional delegation", lock: "the delegation has no line item" }, { id: "d", l: "Decline to act" }] }), act: () => "The money was released and the work began.", auto: () => "quiet" };
  const s = sxMake("tst", G.home, { p: { k: "p", id: m.id } }, {}, "The deck has been closed for inspection.");
  s.t = "The Maple Street bridge"; sxAsk(s, 0);
`;

// Election night with the count still coming in. Rendering is suppressed while the count is tallied, so the capture is a
// settled night screen and not a frame of the animation.
const NIGHT = `
  G.me.gr = { sig: 10000 }; G.cash = 120;
  const r = render; render = function () { };
  setRun("seat"); campElection(G.camp.yr, [], 0);
  render = r;
  if (G.en) { G.en.t = 1; G.en.seen = 0; }
`;

// The candidacy ladder with the declaration card for the state seat open.
const CANDIDACY = `
  if (typeof CD === "object" && CD) { CD.open = 1; CD.sel = "seat"; }
  if (typeof cdAsk === "function") cdAsk("seat"); else if (typeof cdSel === "function") cdSel("seat");
`;

// A lead story that names a member. The Press screen draws its large portrait from the person the lead story names; without
// one, the screen shows no lead portrait at all and the largest face left is a 42 px thumbnail. This is a story the game
// itself can print, not a new art path.
const PRESS = `
  G.news = [{ h: G.me.nm + " calls for a vote on the " + G.home + " highway bill",
    b: "The member said " + sn(G.home) + " cannot wait another quarter for the deck to reopen. (D)", q: G.n.q },
    ...(G.news || [])].slice(0, 24);
`;

// A bill on the floor: the draft screen with committee work in progress, if the drafting module is present.
const DRAFT = `
  if (typeof DF === "object" && DF) { DF.id = DF.id || "hb"; }
  if (typeof draftOpen === "function") { try { draftOpen(); } catch (e) { } }
`;

/**
 * The scenarios. `region` names the capture row in `ingame-faults.json`, so every scenario that shows artwork carries
 * the measurement of the thing it shows. `quarter` is how far the fixture is advanced before the screen is drawn.
 *
 * `stage` groups the list. "early" is the first terms of a legislative career; "late" is a career that has already
 * reached a governorship or the presidency, or a screen a player reaches rarely. The late rows are the ones a review of
 * the opening hour never sees.
 */
const SCENARIOS = [
  { id: "office", stage: "early", label: "Office — the career desk", tab: "Office", role: "legislator", quarter: 9, region: "office",
    purpose: "The painted hero, its caption and the paper around it. This is where a bright painting costs legibility." },
  { id: "legislature", stage: "early", label: "Legislature — a session in progress", tab: "Legislature", role: "legislator", quarter: 9,
    region: "legislature", purpose: "The chamber plan and the bill stages. The only art here is a vector diagram." },
  { id: "draft", stage: "early", label: "Draft — a bill on the floor", tab: "Draft", role: "legislator", quarter: 9, prep: DRAFT,
    region: null, purpose: "The drafting workspace: the thinnest reading surface in the game, with no artwork at all." },
  { id: "people", stage: "early", label: "People — the cast", tab: "People", role: "legislator", quarter: 9,
    region: "people", purpose: "The portrait grid at the size the player sees it, before any campaign." },
  { id: "elections", stage: "early", label: "Elections — before a filing", tab: "Elections", role: "legislator", quarter: 9,
    region: "elections", purpose: "The portrait grid under the election tools, with a seat open." },
  { id: "candidacy", stage: "early", label: "Elections — the declaration card", tab: "Elections", role: "legislator", quarter: 9,
    prep: CANDIDACY, region: "elections", purpose: "The decision to run, with the ladder open over the grid." },
  { id: "election-night", stage: "early", label: "Election night — the count", tab: "Elections", role: "legislator", quarter: 9,
    prep: NIGHT, region: "elections", purpose: "A count in progress. Dense numbers over dark panels." },
  { id: "stories", stage: "early", label: "Stories — a file that needs a decision", tab: "Stories", role: "legislator", quarter: 9,
    prep: DECISION, region: null, purpose: "A story file with a portrait and four options. The densest reading screen." },
  { id: "press", stage: "early", label: "Press — the lead story", tab: "News", role: "legislator", quarter: 9,
    prep: PRESS, region: "press", purpose: "The largest portrait crop in the interface, beside body text." },
  { id: "state", stage: "early", label: "Nation — the map", tab: "State", role: "legislator", quarter: 12, region: null,
    purpose: "The national map, drawn as vector shapes. It shares the house palette and none of its paint." },
  { id: "executive", stage: "late", label: "Executive — the governor's desk", tab: "Executive", role: "governor", quarter: 11,
    region: "executive", purpose: "The governor's powers, under the painted command hero." },
  // Measured, not assumed: this screen carries a vector facade and the docket strip, and no painted hero. The inventory
  // says so rather than expecting paint that is not drawn.
  { id: "courts", stage: "late", label: "Courts — a case on the docket", tab: "Courts", role: "president", quarter: 13,
    region: "courts", purpose: "The docket and the vector facade, on the darkest screen in the game." },
  { id: "justice", stage: "late", label: "Justice — the department at work", tab: "Justice", role: "president", quarter: 26,
    region: null, purpose: "Investigations and appointments. A late screen, with a long record behind it." },
  { id: "laws", stage: "late", label: "Laws — the code after two terms", tab: "Laws", role: "president", quarter: 34,
    region: null, purpose: "Every law on the books. The longest list the interface has to lay out." },
  { id: "economy", stage: "late", label: "Economy — a downturn", tab: "Economy", role: "president", quarter: 36,
    region: null, purpose: "A late economy screen, with debt and unemployment on the same panel." },
  { id: "energy", stage: "late", label: "Energy — the grid", tab: "Energy", role: "governor", quarter: 22,
    region: null, purpose: "The grid and its reserve margin: a rare screen, and the most diagram-heavy." },
  { id: "history", stage: "late", label: "History — the record", tab: "History", role: "president", quarter: 44,
    region: null, purpose: "The career record at the end of a long game, where the archive is longest." },
];

const STAGES = [
  { id: "early", label: "First terms — the screens a new player meets" },
  { id: "late", label: "Advanced career and rare states — governors, the presidency, the late desks" },
];

const ROLE_SETUP = {
  legislator: 'G.off = 0; syncSeat();',
  governor: 'G.off = 1; syncSeat(); if (typeof setExec === "function") setExec("gov", G.me); G.bud = Math.max(G.bud || 0, OFFB[G.off] || 0);',
  president: 'G.off = 2; syncSeat(); setExec("pres", G.me); G.bud = Math.max(G.bud || 0, (typeof OFFB !== "undefined" && OFFB[2]) || 0);',
};

const byId = (id) => SCENARIOS.find((s) => s.id === id) || null;

// ----------------------------------------------------------------------------------------------------------- isolation

/**
 * The studio's storage, installed before any game script runs.
 *
 * A scenario starts a new game, and a new game autosaves to slot `A`. Serving the studio against the real origin would
 * then overwrite the owner's career with a test fixture. The shim below gives the page a `localStorage` and a
 * `sessionStorage` that live in memory for the life of the frame and vanish with it: the game reads nothing from the
 * player's saves and writes nothing to them. IndexedDB is the other durable store and is removed rather than left
 * reachable, because the studio never needs a save that outlives the tab.
 *
 * The function is serialised into the served page, so it must not close over anything.
 */
function studioIsolate(win) {
  function memory() {
    var m = new Map();
    return {
      getItem: function (k) { k = String(k); return m.has(k) ? m.get(k) : null; },
      setItem: function (k, v) { m.set(String(k), String(v)); },
      removeItem: function (k) { m.delete(String(k)); },
      clear: function () { m.clear(); },
      key: function (i) { var ks = Array.from(m.keys()); return i >= 0 && i < ks.length ? ks[i] : null; },
      get length() { return m.size; },
    };
  }
  var local = memory(), session = memory();
  // Replace one global and prove the replacement took: a store that silently stays real is the failure this shim exists
  // to prevent, so the read-back is the answer, not the absence of an exception.
  function put(target, name, value) {
    try { Object.defineProperty(target, name, { value: value, configurable: true, writable: false }); }
    catch (e) { try { target[name] = value; } catch (e2) { /* both ways refused */ } }
    try { return target[name] === value; } catch (e) { return false; }
  }
  var ok = {
    localStorage: put(win, "localStorage", local),
    sessionStorage: put(win, "sessionStorage", session),
    indexedDB: put(win, "indexedDB", undefined),
    caches: put(win, "caches", undefined),
  };
  // A cookie is a durable store on the same origin and survives the tab, so it is replaced on the document as well.
  try {
    var doc = win.document;
    Object.defineProperty(doc, "cookie", { configurable: true, get: function () { return ""; }, set: function () { } });
    ok.cookie = doc.cookie === "";
  } catch (e) { ok.cookie = false; }
  // The origin-private file system is another durable store; the game does not use it, so it is removed with IndexedDB.
  try { ok.storage = put(win.navigator, "storage", undefined); } catch (e) { ok.storage = false; }
  // Every durable store the shim answers decides the flag. A failure in any one of them fails closed; the sandboxed
  // frame is the second layer behind it.
  var core = ok.localStorage && ok.sessionStorage && ok.indexedDB && ok.caches && ok.cookie && ok.storage;
  try { win.__studioStorage = { local: local, session: session, ok: ok }; } catch (e) { /* a read-only global is not fatal */ }
  try {
    win.document.documentElement.dataset.studioStorage = core ? "isolated" : "failed";
    if (!core) {
      win.document.documentElement.dataset.studioStorageWhy = Object.keys(ok)
        .filter(function (k) { return !ok[k]; }).join(",") + " could not be replaced";
    }
  } catch (e) { /* set before the document exists */ }
  return local;
}

/** The one-line script the served page carries, built from the function above so the test can run the same code. */
function isolateScript() {
  return `<script data-studio-isolation>(${studioIsolate.toString()})(window);</script>`;
}

// -------------------------------------------------------------------------------------------------------- the page

/**
 * The boot script for one scenario, as a string that runs in the game's own global scope.
 *
 * It waits for the load event, then starts. `main.js` draws its own opening screen on load, so a script that ran before
 * that would be overwritten; the delay puts the scenario last, which is also why the Playwright tools call the same
 * functions after `waitForFunction`.
 */
function sceneScript(id) {
  const s = byId(id);
  if (!s) return null;
  const q = Number(s.quarter) || 9;
  const setup = ROLE_SETUP[s.role] || ROLE_SETUP.legislator;
  return `(function(){
  function start(){
    // Fail closed. A scenario starts a career and ticks it, and a tick autosaves. If the shim above did not take, the
    // page is on the real store and booting would write a fixture over a saved career, so it does not boot.
    if (document.documentElement.dataset.studioStorage !== "isolated") {
      document.documentElement.dataset.studioError = "storage isolation is not in force: " +
        (document.documentElement.dataset.studioStorageWhy || "the shim did not install") + ". The scenario did not start.";
      return;
    }
    try {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; G.plat = ["edu", "hlt"]; G.foc = null;
      for (let i = 0; i < ${q}; i++) tick(1);
      G.en = null; PRO = null; HLP = 0; MNU = 0;
      ${setup}
      ${s.prep || ""}
      tab = ${JSON.stringify(s.tab)}; render();
      document.documentElement.dataset.studioScene = ${JSON.stringify(s.id)};
    } catch (e) {
      document.documentElement.dataset.studioError = (e && e.message) || "the scenario did not boot";
    }
  }
  if (document.readyState === "complete") setTimeout(start, 30);
  else window.addEventListener("load", function(){ setTimeout(start, 30); });
})();`;
}

/**
 * The served scenario page: the shipped `index.html`, a base URL for its relative files, the storage shim, and the boot
 * script.
 *
 * The base is `/game/`, which the gallery server maps to the repository root through an allowlist. A base of `/` would
 * collide with the gallery's own copied images, which also live under `assets/`; separate prefixes mean neither can
 * shadow the other. The shim goes into the head because every game script is at the end of the body: a scenario must
 * never run a line of game code against the owner's saved career.
 */
function injectScenePage(html, id, script) {
  const body = String(html);
  if (!/<head[^>]*>/i.test(body) || !/<\/body>/i.test(body)) throw new Error("index.html has no head or body to inject into");
  // Function replacers: a script or shim containing `$&`, `$'` or `$$` must be inserted literally, not expanded.
  return body
    .replace(/<head([^>]*)>/i, (_, attrs) => `<head${attrs}><base href="/game/">${isolateScript()}`)
    .replace(/<\/body>/i, () => `<script data-studio-scene="${id}">${script}</script></body>`);
}

function scenePage(id, html) {
  const script = sceneScript(id);
  if (!script) return null;
  return injectScenePage(html, id, script);
}

// ------------------------------------------------------------------------------------------------- permitted files

/**
 * The only game files the studio serves. The game needs its page, its scripts and styles, and the portraits and painted
 * scenes its manifests name. Everything else in the repository — saves, screenshots, tools, the git directory, the
 * environment file — has no route at all, so a traversal attempt is refused before it can be a file read.
 */
const GAME_ALLOW = [
  { file: "index.html", ext: [".html"] },
  { prefix: "src/", ext: [".js", ".css"] },
  { prefix: "assets/portraits/", ext: [".webp", ".png", ".jpg", ".jpeg", ".js", ".json"] },
  { prefix: "assets/scenes/", ext: [".webp", ".png", ".jpg", ".jpeg", ".js", ".json"] },
];

/** The only file types the gallery folder may contain. Its build writes nothing else. */
const GALLERY_EXT = [".html", ".json", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".css"];

/**
 * Decode once and cut the path into plain names. Anything that could name a second path is refused, not normalised: a
 * `..`, a backslash, a drive letter, a colon or a control byte in the request is a request the studio does not answer.
 */
function names(raw) {
  let text;
  try { text = decodeURIComponent(String(raw == null ? "" : raw)); } catch (e) { return null; }
  if (!text || /[\\\u0000-\u001f]/.test(text) || text.includes(":")) return null;
  const parts = text.split("/").filter((s) => s.length > 0);
  for (const p of parts) if (p === "." || p === ".." || p.startsWith(".")) return null;
  return parts;
}

const inside = (real, base) => real === base || real.startsWith(base + path.sep);

/**
 * One file under `root`, if the allowlist permits it and its real path is under `root`.
 *
 * The check is on the resolved real path, so a symbolic link placed inside a permitted folder cannot point at a file
 * outside it. A missing root or a missing file is 404; a permitted folder with a refused name or type is 403. The two
 * are kept apart so a test can prove a refusal is a decision rather than an accident.
 */
function resolveIn(root, raw, allow) {
  const parts = names(raw);
  if (!parts || !parts.length) return { status: 400, why: "the path is not a plain relative name" };
  const rel = parts.join("/");
  const rule = allow.find((r) => (r.file ? r.file === rel : rel.startsWith(r.prefix) && rel.length > r.prefix.length));
  if (!rule) return { status: 403, why: "not a permitted file" };
  if (rule.ext && !rule.ext.includes(path.extname(rel).toLowerCase())) return { status: 403, why: "not a permitted file type" };
  let base;
  try { base = fs.realpathSync(root); } catch (e) { return { status: 404, why: "the root is not there" }; }
  let real;
  try { real = fs.realpathSync(path.join(base, ...parts)); } catch (e) { return { status: 404, why: "not found" }; }
  if (!inside(real, base)) return { status: 403, why: "the file resolves outside the root" };
  let st;
  try { st = fs.statSync(real); } catch (e) { return { status: 404, why: "not found" }; }
  if (!st.isFile()) return { status: 404, why: "not a file" };
  return { status: 200, file: real, size: st.size };
}

/** A game asset, by its path after `/game/`. */
const gameFile = (root, raw) => resolveIn(root, raw, GAME_ALLOW);

/** A file in the built gallery folder. `/` is its own index; nothing else leaves the folder. */
function galleryFile(root, raw) {
  const wanted = String(raw == null ? "" : raw) === "/" ? "index.html" : raw;
  return resolveIn(root, wanted, [{ prefix: "", ext: GALLERY_EXT }]);
}

// ----------------------------------------------------------------------------------------------------------- the section

const kindLabel = (k) => (k === "portrait" ? "portrait" : k === "painting" ? "painted scene" : k === "vector" ? "vector diagram" : "not measured");

/** "upscaleNearest ×1.31": the fault and how far over its bound. A marginal reading is not dressed up as a gross one. */
const severity = (row) => ((row.material || [])
  .map((k) => k + (row.over && row.over[k] ? " ×" + Number(row.over[k]).toFixed(2) : ""))
  .join(", "));

/** "oversharp → soften (0.45/0.55 blend)": the diagnosis and the correction the retry stage would apply to it. */
const adviceText = (row) => ((row.advice || []).map((a) => a.fault + " → " + a.fix).join("; "));

/**
 * The studio section. Every value is copied from a record; the page measures nothing itself.
 *
 * `h` carries the gallery's own helpers (escape, number format, asset copy), so this file never needs the gallery's
 * module state and the gallery never needs to know how a card is drawn.
 */
function studioSection(o) {
  const { base, faults, next, study, judge, ingame, h } = o;
  const { esc, num, kpi, prefButtons, pageAsset } = h;
  const rows = (faults && faults.rows) || [];
  const byScreen = new Map(rows.map((r) => [r.screen, r]));
  const L = [];

  const measured = rows.length;
  const faulty = rows.filter((r) => (r.material || []).length).length;
  const inventory = ((faults || {}).summary || {}).inventory || [];
  const retry = ((next || {}).retry || {});
  const fixed = (retry.rows || []).filter((r) => r.verdict === "corrected" || r.verdict === "repainted");
  const scored = ((study || {}).frames || []).filter((f) => (((judge || {}).ensemble || {}).axesByFrame || {})[f.id]);
  const late = SCENARIOS.filter((s) => s.stage === "late").length;

  L.push(`<div class="kpis">
    ${kpi(String(SCENARIOS.length), "real screens, one click each")}
    ${kpi(String(late), "of them late-career or rare")}
    ${kpi(String(measured), "art regions measured in place")}
    ${kpi(String(faulty), "regions with a material fault")}
    ${kpi(String(fixed.length), "frames a correction kept")}
    ${kpi(String(inventory.length || scored.length), inventory.length ? "screens in the weakness inventory" : "scored frames you can vote on")}
  </div>`);
  L.push(`<div class="sub">Each card boots the shipped game through its own functions and opens it on the right screen. The
  boot is the same sequence the measuring tools use, so the screen you look at is the screen the numbers describe. The
  studio runs on this machine only: the server answers a short list of game files and nothing else. Each scenario runs in
  a <b>sandboxed frame with an opaque origin</b>, and inside it against its own memory store, so it cannot read or
  overwrite a saved career even if one of the two layers were to fail. If the store cannot be replaced the scenario
  <b>does not boot</b>.</div>`);

  // ------------------------------------------------ launcher, grouped by career stage
  for (const stage of STAGES) {
    const list = SCENARIOS.filter((s) => s.stage === stage.id);
    if (!list.length) continue;
    L.push(`<h3 style="margin:22px 0 8px">${esc(stage.label)}</h3>`);
    L.push('<div class="scenes">');
    for (const s of list) {
      const row = s.region ? byScreen.get(s.region) : null;
      // The art region is what is judged, so it is what the card shows. The whole screen is one link away: a card is not
      // the place to read a layout, and the region is not the place to see the caption around it.
      const shot = row ? pageAsset(base, row.shot || row.full) : null;
      const whole = row ? pageAsset(base, row.full) : null;
      const bad = row ? (row.material || []) : [];
      const shotText = shot
        ? `<div class="shot" data-shot><a href="${esc(shot)}" tabindex="-1"><img loading="lazy" src="${esc(shot)}"
            alt="The art region on the ${esc(s.label)} screen, as the game draws it"></a></div>`
        : s.region
          ? `<div class="empty">No capture yet for this screen. Run <code>ingame-art.js --screens=all</code>.</div>`
          : `<div class="empty">No artwork on this screen: the studio still boots it, so the layout can be read where the art is not.</div>`;
      L.push(`<section class="scene" data-card="${esc(s.id)}">
        <div class="head"><h4>${esc(s.label)}</h4>
          <button type="button" data-scene="${esc(s.id)}" aria-controls="studioLive" aria-pressed="false">Open in the studio</button></div>
        <div class="sub">${esc(s.purpose)}</div>
        ${shotText}
        <div class="meas">${row ? `art region <code>${esc(row.selector || row.screen)}</code>, ${esc(kindLabel(row.kind))}, shown at ${esc(row.short)} px of picture.` : "no art region on this screen"}
          ${row && shot ? `<button type="button" class="zoom" data-zoom aria-pressed="false" title="shown fitted to the card">1:1 pixels</button>` : ""}
          ${whole ? `<a href="${esc(whole)}">whole screen</a>` : ""}</div>
        <div class="meas">${bad.length ? `<span class="badge bad" style="white-space:normal">${esc(severity(row))}</span>` : row ? `<span class="badge ok">no material fault</span>` : ""}</div>
        ${prefButtons(s.id, "screen")}
      </section>`);
    }
    L.push("</div>");
  }
  // `sandbox="allow-scripts"` gives the frame an opaque origin: the scenario cannot read this page's storage, cookies or
  // same-origin objects even if the shim inside it failed. It still runs scripts, so the game draws.
  L.push(`<div class="stage"><iframe id="studioLive" title="The real game, playing the chosen scenario" loading="lazy"
    sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>
    <p id="studioStatus" role="status" aria-live="polite" class="meas">Nothing loaded. Choose a screen above; the game runs inside this page.</p></div>`);

  // ------------------------------------------------ inspection
  if (rows.length) {
    const scaled = rows.filter((r) => r.scale && r.scale > 1).length;
    L.push(`<h3 style="margin:26px 0 8px">Defect inspection, where the game puts the art</h3>
    <div class="sub">The same detectors and the same material classes as the paintings. A region under 160 px is judged
    against the approved paintings <b>resized to that size</b>, so a small crop is compared with a small painting and not
    with a large one. <code>surface</code> is the mean relative luminance of the region; the level in brackets is the 99th
    percentile of the approved paintings of the same class, so a region over it is brighter than the house already is.
    ${scaled ? `A retina capture (×${esc(Math.max(...rows.map((r) => r.scale || 1)))}) is judged at its CSS size, not at its pixel size.` : ""}
    <b>shown</b> is the share of the picture the frame displays, and <b>palette</b> is the distance between the region's
    colours and the approved paintings of its class, against the distance the approved paintings already have. The house's
    own bands cut to 23–38%, so a narrow band is a fact about the design, not a fault.</div>
    <table><tr><th>screen</th><th>material</th><th class="n">short side</th><th>bound set</th><th class="n">surface (level)</th><th class="n">shown</th><th class="n">palette (level)</th><th>material faults</th><th>targeted fix</th></tr>
    ${rows.map((r) => `<tr><td><code>${esc(r.screen)}</code></td><td>${esc(kindLabel(r.kind))}</td>
      <td class="n">${esc(r.short)}${r.scale && r.scale > 1 ? ` <span class="badge">×${esc(r.scale)} = ${esc(r.cssShort)} CSS px</span>` : ""}${r.small ? ` <span class="badge">small</span>` : ""}</td>
      <td>${esc(r.boundsFrom || (r.small ? "resized approved" : "approved, full size"))}</td>
      <td class="n"><span class="badge ${r.surfaceBreach ? "bad" : "ok"}">${esc(num(r.luminance, 3))} (${esc(num(r.surfaceLevel, 3))})</span></td>
      <td class="n">${esc(r.shown == null ? "—" : Math.round(Number(r.shown) * 100) + "%")}</td>
      <td class="n">${esc(num((r.style || {}).distance, 3))} (${esc(num((r.style || {}).level, 3))})</td>
      <td>${esc(severity(r) || "—")}</td>
      <td>${esc(adviceText(r) || "—")}</td></tr>`).join("")}</table>`);
  }

  // ------------------------------------------------ the weakness inventory, all screens
  if (inventory.length) {
    L.push(`<h3 style="margin:26px 0 8px">Visual weakness inventory — every screen, worst first</h3>
    <div class="sub">All ${esc(inventory.length)} screens the studio offers, scored by how far each fault is past its bound.
    A screen with no artwork is listed as such, so the list is complete rather than flattering. The advice is the retry
    stage's own correction, or the word <b>repaint</b> when no pixel operation is honest.</div>
    <table><tr><th class="n">rank</th><th>screen</th><th>stage</th><th>art</th><th class="n">priority</th><th>weakness</th><th>next step</th></tr>
    ${inventory.map((x) => `<tr><td class="n">${esc(x.rank)}</td>
      <td><code>${esc(x.screen)}</code></td><td>${esc(x.stage || "—")}</td>
      <td>${esc(x.art ? kindLabel(x.art) : "none")}</td>
      <td class="n">${esc(num(x.priority, 2))}</td>
      <td>${esc((x.faults || []).join(", ") || x.note || "—")}</td>
      <td>${esc((x.advice || []).join("; ") || "—")}</td></tr>`).join("")}</table>`);
  }

  // ------------------------------------------------ before and after
  if (fixed.length) {
    L.push(`<h3 style="margin:26px 0 8px">Before and after, with the pair reading</h3>
    <div class="sub">The damaged frame and the frame the correction produced, in one frame: drag the slider (or use the
    arrow keys) to move the edge between them. The pair reading is the same detector on both: a corrected frame that
    <b>added</b> sharpening to clear a fault is refused, so a pair is shown here only when it did not. A repaint is a new
    painting and has no pair.</div>`);
    let i = 0;
    for (const r of fixed) {
      const before = pageAsset(base, r.source);
      const after = pageAsset(base, (r.correction || {}).file || (r.attempts && r.attempts.length ? r.attempts[r.attempts.length - 1].file : null));
      const pair = (r.correction || {}).paired || null;
      const key = `wipe${++i}`;
      L.push(`<div class="pair">
        <div class="compare" data-compare style="--wipe:60">
          ${before ? `<img class="cmp-before" loading="lazy" src="${esc(before)}" alt="the damaged frame, before correction" data-side="before">` : ""}
          ${after ? `<img class="cmp-after" loading="lazy" src="${esc(after)}" alt="the corrected frame" data-side="after">` : ""}
          <span class="cmp-tag left">before</span><span class="cmp-tag right">after</span>
          <label class="cmp-ctl" for="${key}">how much of the corrected frame</label>
          <input id="${key}" type="range" min="0" max="100" value="60" step="5" data-wipe
            aria-label="How much of the corrected frame to show, in percent">
        </div>
        <div class="body"><h4>${esc(r.case)}</h4>
          <div class="meas">verdict <b>${esc(r.verdict)}</b> · control ${esc(num((r.correction || {}).control, 3))} · cleared ${esc(((r.correction || {}).cleared || []).join(", ") || "—")}</div>
          <div class="meas">pair oversharp ${pair ? esc(pair.oversharp > 0 ? "+" + pair.oversharp : String(pair.oversharp)) : "not read"} ·
            halo ${pair ? esc(pair.halo > 0 ? "+" + pair.halo : String(pair.halo)) : "—"} ·
            added ${esc(pair ? (pair.added || []).join(", ") || "nothing" : "n/a (repaint)")}</div>
          <div class="meas">correction applied ${esc(((r.correction || {}).applied || []).join(", ") || "—")}</div>
          <div class="sub">${esc(r.source || "")}</div></div></div>`);
    }
  }

  // ------------------------------------------------ selection
  if (scored.length) {
    const axes = ((judge || {}).ensemble || {}).axesByFrame || {};
    const rank = (f) => { const a = axes[f.id] || {}; return (a.house || 0) + (a.merit || 0) + (a.technical || 0); };
    const top = scored.slice().sort((a, b) => rank(b) - rank(a)).slice(0, 8);
    L.push(`<h3 style="margin:26px 0 8px">Selection — your choice, kept apart from the measurement</h3>
    <div class="sub">The highest-scoring frames from the guidance study. Click Keep, Not sure or No, or focus a card and press
    <kbd>1</kbd>, <kbd>2</kbd> or <kbd>3</kbd>; press the same key again to clear it. A vote is kept in this browser and
    exported as <code>owner-preference.json</code>; <code>art_prefs.py</code> joins it to the axes and separates a
    rejection the measurements also explain from one they do not. The order is a measurement. Your choice is not.
    <span id="studioChosen" role="status" aria-live="polite">Nothing chosen yet.</span>
    <span id="studioScreens" role="status">No screen judged yet.</span></div>
    <div class="grid">${top.map((f) => {
      const img = pageAsset(base, f.file);
      const a = axes[f.id] || {};
      return `<section class="card" data-id="${esc(f.id)}" tabindex="0"><div class="shot">${img ? `<a href="${esc(img)}" tabindex="-1"><img loading="lazy" src="${esc(img)}" alt="candidate ${esc(f.id)}"></a>` : ""}</div>
        <div class="body"><div class="head"><h3>${esc(f.id)}</h3><span class="badge">${esc(f.scene || "")}</span></div>
        <div class="meas">technical ${esc(num(a.technical, 1))} · house ${esc(num(a.house, 1))} · merit ${esc(num(a.merit, 1))} · semantics ${esc(num(a.semantics, 1))}</div>
        ${prefButtons(f.id)}</div></section>`;
    }).join("")}</div>`);
  }

  if (ingame && ingame.summary) {
    const s = ingame.summary;
    L.push(`<div class="sub" style="margin-top:14px">Banner check: ${esc(s.candidates)} candidate(s) painted into the real
    editorial banner at ${esc(ingame.width)} px, worst caption contrast ${esc(num(s.minRatio, 2))}:1, ${esc(s.captionFails)}
    below the floor. Record: <code>QA/screenshots/art-next/ingame/ingame.json</code>.</div>`);
  }
  return L.join("\n");
}

module.exports = {
  SCENARIOS, STAGES, ROLE_SETUP, sceneScript, scenePage, injectScenePage, studioSection, byId, ROOT,
  studioIsolate, isolateScript, gameFile, galleryFile, names, GAME_ALLOW, GALLERY_EXT,
};

// A direct run prints the scenarios and proves the injection against the real page, without a browser.
if (require.main === module) {
  try {
    const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const page = scenePage(process.argv[2] || "office", html);
    console.log(JSON.stringify({ scenarios: SCENARIOS.map((s) => s.id), injected: !!page,
      base: /<base href="\/game\/">/.test(page || ""), isolated: /data-studio-isolation/.test(page || ""),
      bytes: (page || "").length }, null, 1));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
