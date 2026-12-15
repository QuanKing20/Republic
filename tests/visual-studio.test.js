"use strict";
// Visual studio tests. No GPU: the boot script, the served page, the storage shim, the allowlist and the server, on
// fixtures and on the real repository files.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const vm = require("vm");
const VS = require("../tools/qa/art-director/visual-studio.js");
const GALLERY = require("../tools/qa/art-director/artwork-lab-gallery.js");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));

// Check the exact served wrapper before running the same shim in the fixture realm.
function runIsolation(ctx) {
  const body = `(${VS.studioIsolate.toString()})(window);`;
  assert.strictEqual(VS.isolateScript(), `<script data-studio-isolation>${body}</script>`);
  vm.runInContext(body, ctx);
}

test("every scenario boots a real screen through the game's own functions", () => {
  const ids = VS.SCENARIOS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, "two scenarios share an id");
  for (const s of VS.SCENARIOS) {
    assert.ok(s.label && s.tab && s.purpose, s.id + " is missing a label, tab or purpose");
    assert.ok(VS.STAGES.some((g) => g.id === s.stage), s.id + " has no career stage");
    const src = VS.sceneScript(s.id);
    assert.match(src, /newGame\(/, s.id + " does not start a real game");
    assert.ok(src.includes('tab = "' + s.tab + '"'), s.id + " does not open its tab");
    assert.ok(src.includes("render()"), s.id + " never draws");
    assert.ok(!/location\.(href|assign)/.test(src), s.id + " navigates away instead of using the game's own state");
  }
  assert.equal(VS.sceneScript("no-such-screen"), null);
});

test("advanced careers and rare screens are covered, not only the opening terms", () => {
  const late = VS.SCENARIOS.filter((s) => s.stage === "late");
  assert.ok(late.length >= 6, "only " + late.length + " late-career screens");
  const tabs = new Set(VS.SCENARIOS.map((s) => s.tab));
  for (const tab of ["Executive", "Courts", "Laws", "Justice", "Economy", "Energy", "History"]) {
    assert.ok(tabs.has(tab), "no scenario opens the " + tab + " screen");
  }
  // A late scenario must actually be late: a fixture advanced nine quarters is an early-career screen with a new tab.
  for (const s of late) assert.ok(s.quarter >= 11, s.id + " is grouped as late at quarter " + s.quarter);
  assert.ok(Math.max(...VS.SCENARIOS.map((s) => s.quarter)) >= 40, "no scenario reaches the end of a long career");
});

test("the served page is the shipped page plus a base, a storage shim and one boot script, and nothing else", () => {
  const page = VS.scenePage("office", HTML);
  assert.match(page, /<base href="\/game\/">/);
  assert.match(page, /<script data-studio-isolation>/);
  assert.match(page, /<script data-studio-scene="office">/);
  assert.ok(page.includes("newGame("));
  // The shim must be in the head: every game script is at the end of the body, so a head script cannot be overtaken.
  assert.ok(page.indexOf("data-studio-isolation") < page.indexOf("src/util.js"), "the shim runs after game code");
  // Strip the three additions: the shipped markup must be byte-identical, so the studio cannot change the game it shows.
  const stripped = page
    .replace(/<base href="\/game\/">/, "")
    .replace(/<script data-studio-isolation>[\s\S]*?<\/script>/, "")
    .replace(/<script data-studio-scene="office">[\s\S]*?<\/script>/, "");
  assert.equal(stripped, HTML);
});

test("a scenario cannot read or overwrite the player's storage", () => {
  // A stand-in for the browser: real stores with one saved career and real sentinel durable stores, plus a document
  // for the cookie and flag. The sentinels distinguish "removed" from "never present".
  const saved = new Map([["rpsA", "CAREER"], ["rpsSet", "{\"toast\":1}"]]);
  const sessionSaved = new Map([["rps1", "SESSION_CAREER"]]);
  let writes = 0, sessionWrites = 0;
  const store = (map, onWrite) => ({
    getItem: (k) => (map.has(String(k)) ? map.get(String(k)) : null),
    setItem: (k, v) => { onWrite(); map.set(String(k), String(v)); },
    removeItem: (k) => { onWrite(); map.delete(String(k)); },
    clear: () => { onWrite(); map.clear(); },
    key: () => null,
    length: map.size,
  });
  const sentinel = (name) => ({ durableStore: name });
  const win = {
    localStorage: store(saved, () => writes++),
    sessionStorage: store(sessionSaved, () => sessionWrites++),
    indexedDB: sentinel("indexedDB"),
    caches: sentinel("caches"),
    navigator: { storage: sentinel("navigator.storage") },
    document: { documentElement: { dataset: {} }, cookie: "real=1" },
  };
  const ctx = vm.createContext({ window: win });
  runIsolation(ctx);

  // The game's own calls, made against the studio's page: every one of them must land in memory only.
  win.localStorage.setItem("rpsA", "FIXTURE");
  win.localStorage.setItem("rpmA", "{}");
  win.localStorage.removeItem("rpsSet");
  const seen = win.localStorage.getItem("rpsA");
  win.localStorage.clear();
  win.sessionStorage.setItem("rps2", "FIXTURE");
  const sessionSeen = win.sessionStorage.getItem("rps2");
  win.document.cookie = "leak=1";

  assert.equal(writes, 0, "the scenario wrote to the player's storage");
  assert.equal(sessionWrites, 0, "the scenario wrote to the player's session storage");
  assert.equal(saved.get("rpsA"), "CAREER", "the saved career was changed");
  assert.equal(saved.get("rpsSet"), "{\"toast\":1}");
  assert.equal(sessionSaved.get("rps1"), "SESSION_CAREER", "the saved session career was changed");
  assert.equal(seen, "FIXTURE", "the scenario could not read back its own write");
  assert.equal(sessionSeen, "FIXTURE", "the scenario could not read back its own session write");
  assert.equal(win.localStorage.length, 0, "clear did not empty the studio's own store");
  assert.equal(win.localStorage.getItem("rpsSet"), null, "the studio inherited the player's settings");
  assert.strictEqual(win.indexedDB, undefined, "IndexedDB is still reachable from a scenario");
  assert.strictEqual(win.caches, undefined, "CacheStorage is still reachable from a scenario");
  assert.strictEqual(win.navigator.storage, undefined, "navigator.storage is still reachable from a scenario");
  assert.equal(win.document.cookie, "", "a scenario could keep a cookie");
  assert.equal(win.document.documentElement.dataset.studioStorage, "isolated");
  assert.equal(win.__studioStorage.ok.sessionStorage, true, "sessionStorage is not shimmed");
  assert.equal(typeof win.sessionStorage.setItem, "function", "sessionStorage has no setItem");
  assert.deepEqual(win.__studioStorage.ok, { localStorage: true, sessionStorage: true, indexedDB: true,
    caches: true, cookie: true, storage: true }, "a durable store was reported missing or left unreplaced");
});

test("the isolation shim answers every durable store, and says so", () => {
  const win = { navigator: {}, document: { documentElement: { dataset: {} } } };
  win.document.cookie = "real=1";
  const ctx = vm.createContext({ window: win });
  runIsolation(ctx);

  assert.equal(win.document.documentElement.dataset.studioStorage, "isolated",
    "the shim did not install: " + win.document.documentElement.dataset.studioStorageWhy);
  // A cookie is a durable store on the same origin and outlives the tab.
  win.document.cookie = "leak=1";
  assert.equal(win.document.cookie, "", "a scenario could write a cookie");
  // The other durable stores the game does not use are removed, not left reachable.
  assert.equal(win.caches, undefined, "CacheStorage is reachable from a scenario");
  assert.equal(win.navigator.storage, undefined, "the origin-private file system is reachable");
  assert.deepEqual(win.__studioStorage.ok, { localStorage: true, sessionStorage: true, indexedDB: true,
    caches: true, cookie: true, storage: true });
  // A Storage method called on the shim cannot reach the real store: the shim is not a Storage object, so the browser's
  // own brand check refuses it. The stand-in below keeps the same check, so the test proves the shim is not one.
  class Storage {
    setItem() { if (!(this instanceof Storage)) throw new TypeError("Illegal invocation"); }
  }
  const scoped = vm.createContext({ window: win, Storage });
  assert.throws(() => vm.runInContext("Storage.prototype.setItem.call(window.localStorage, 'rpsA', 'X')", scoped),
    /Illegal invocation/);
});

test("when the shim cannot install, the scene is marked failed and does not boot", () => {
  // A window that refuses both ways: the property cannot be redefined and cannot be assigned.
  const real = { getItem: () => "CAREER", setItem: () => { }, removeItem: () => { }, clear: () => { }, key: () => null, length: 1 };
  const win = { document: { documentElement: { dataset: {} } }, navigator: {} };
  Object.defineProperty(win, "localStorage", { value: real, configurable: false, writable: false });
  const ctx = vm.createContext({ window: win });
  runIsolation(ctx);

  assert.equal(win.document.documentElement.dataset.studioStorage, "failed", "a failed shim was reported as isolated");
  assert.match(win.document.documentElement.dataset.studioStorageWhy, /localStorage/);
  // The boot script refuses to start, so no fixture can be written over the career that is still reachable.
  const script = VS.sceneScript("office");
  const guard = script.indexOf('dataset.studioStorage !== "isolated"');
  assert.ok(guard > 0 && guard < script.indexOf("newGame("), "the boot script starts before it checks isolation");
  assert.match(script, /The scenario did not start/);
});

test("the shim fails closed when any durable store cannot be replaced", () => {
  const sentinel = (name) => ({ durableStore: name });
  const cases = [
    ["indexedDB", (win) => { Object.defineProperty(win, "indexedDB", { value: sentinel("indexedDB"), configurable: false, writable: false }); }, /indexedDB/],
    ["caches", (win) => { Object.defineProperty(win, "caches", { value: sentinel("caches"), configurable: false, writable: false }); }, /caches/],
    ["navigator.storage", (win) => { Object.defineProperty(win.navigator, "storage", { value: sentinel("navigator.storage"), configurable: false, writable: false }); }, /storage/],
    ["cookie", (win) => { Object.defineProperty(win.document, "cookie", { get: () => "real=1", set: () => { }, configurable: false }); }, /cookie/],
  ];
  for (const [name, lock, why] of cases) {
    const win = { navigator: {}, document: { documentElement: { dataset: {} } } };
    lock(win);
    const ctx = vm.createContext({ window: win });
    runIsolation(ctx);
    assert.equal(win.document.documentElement.dataset.studioStorage, "failed", name + " was not failed closed");
    assert.match(win.document.documentElement.dataset.studioStorageWhy, why, name + " is not named as the failed store");
    if (name === "indexedDB") assert.strictEqual(win.indexedDB.durableStore, "indexedDB", "the sentinel did not survive the fixture");
    if (name === "caches") assert.strictEqual(win.caches.durableStore, "caches", "the sentinel did not survive the fixture");
    if (name === "navigator.storage") assert.strictEqual(win.navigator.storage.durableStore, "navigator.storage");
    if (name === "cookie") assert.equal(win.document.cookie, "real=1");
  }
});

test("the live frame is sandboxed, so the storage shim is the second layer and not the only one", () => {
  const html = VS.studioSection({ base: ROOT, ...record, h });
  const tag = (html.match(/<iframe\b[^>]*\bid="studioLive"[^>]*>/) || [])[0];
  assert.ok(tag, "the live frame is missing");
  const attrs = tag.match(/\ssandbox="([^"]*)"/g) || [];
  assert.equal(attrs.length, 1, "the frame must carry exactly one sandbox attribute: " + tag);
  assert.equal(attrs[0].trim(), 'sandbox="allow-scripts"', "the frame sandbox must be exactly allow-scripts: " + tag);
  assert.doesNotMatch(tag, /allow-same-origin/, "the frame was given same-origin access");
  // The served page carries the same policy as a header, so opening a scenario in its own tab is sandboxed too.
  const src = fs.readFileSync(path.join(ROOT, "tools", "qa", "art-director", "artwork-lab-gallery.js"), "utf8");
  assert.match(src, /"content-security-policy": "sandbox allow-scripts"/);
});

test("scenePage inserts the scenario script literally, including dollar replacement patterns", () => {
  const script = 'console.log("$& $` $\' $$");';
  const page = VS.injectScenePage('<html><head></head><body>game</body></html>', "probe", script);
  assert.ok(page.includes(script), "a replacement pattern in the script was expanded");
  assert.equal((page.match(/<head>/g) || []).length, 1, "the head was duplicated by a replacement pattern");
  assert.equal((page.match(/<\/body>/g) || []).length, 1, "the body close was duplicated by a replacement pattern");
  assert.match(page, /<script data-studio-scene="probe">/);
});

test("an unknown scenario and a page with no body are refused, not served blank", () => {
  assert.equal(VS.scenePage("nope", HTML), null);
  assert.throws(() => VS.scenePage("office", "<html><head></head></html>"), /no head or body/);
});

// ------------------------------------------------------------------------------------------------------------- allowlist

test("the game allowlist is a short list of page, code, style and painted pictures", () => {
  const allowed = (p) => VS.gameFile(ROOT, p).status;
  assert.equal(allowed("index.html"), 200);
  assert.equal(allowed("src/main.js"), 200);
  assert.equal(allowed("src/style.css"), 200);
  assert.equal(allowed("assets/portraits/index.js"), 200);
  assert.equal(allowed("assets/scenes/index.js"), 200);
  assert.equal(allowed("src/save-worker.js"), 200);
  // Everything else in the repository has no route: a save, a record, a tool, the git directory, the environment file.
  for (const p of ["package.json", "QA/screenshots/art-next/next.json", "tools/gpu/art_next.py", ".env",
    ".git/config", "assets/portraits_wip/index.js", "README.md"]) {
    const got = VS.gameFile(ROOT, p);
    assert.notEqual(got.status, 200, p + " is served");
    assert.ok(got.status === 400 || got.status === 403, p + " answered " + got.status);
  }
  // A permitted folder still refuses a file type the game does not load.
  assert.equal(VS.gameFile(ROOT, "src/main.json").status, 403);
});

test("traversal and encoded traversal are refused, not normalised into a file", () => {
  const bad = [
    "../package.json", "../../etc/passwd", "src/../index.html", "assets/portraits/../../package.json",
    "src/%2e%2e/index.html", "%2e%2e%2fpackage.json", "..%5cpackage.json", "src\\main.js",
    "C:/Windows/win.ini", "/etc/passwd", "./src/main.js", "src/main.js%00.png",
    "%E0%A4%A", "", ".env",
  ];
  for (const p of bad) {
    const got = VS.gameFile(ROOT, p);
    assert.notEqual(got.status, 200, JSON.stringify(p) + " was served from " + got.file);
    assert.ok(got.status === 400 || got.status === 403 || got.status === 404, JSON.stringify(p) + " answered " + got.status);
  }
  assert.deepEqual(VS.names("src/main.js"), ["src", "main.js"]);
  assert.equal(VS.names(".."), null);
});

test("a symbolic link inside a permitted folder cannot point outside it", (t) => {
  const root = tmp("studio-root-");
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.mkdirSync(path.join(root, "assets", "portraits"), { recursive: true });
  fs.writeFileSync(path.join(root, "index.html"), "<html></html>");
  fs.writeFileSync(path.join(root, "src", "main.js"), "/* game */");
  const secret = path.join(tmp("studio-secret-"), "career.json");
  fs.writeFileSync(secret, "{\"career\":\"private\"}");
  const link = path.join(root, "src", "leak.js");
  try {
    fs.symlinkSync(secret, link, "file");
  } catch (e) {
    t.skip("this machine does not let a test create a symbolic link: " + e.code);
    return;
  }
  const got = VS.gameFile(root, "src/leak.js");
  assert.equal(got.status, 403, "a symlinked file was served: " + JSON.stringify(got));
  assert.match(got.why, /outside the root/);
  // A link that stays inside the permitted folders is still a permitted file.
  fs.symlinkSync(path.join(root, "src", "main.js"), path.join(root, "assets", "portraits", "same.js"));
  assert.equal(VS.gameFile(root, "assets/portraits/same.js").status, 200);
  // A directory is not on the allowlist, and the check is on the real path, not on the link name.
  assert.equal(VS.gameFile(root, "src").status, 403);
});

// --------------------------------------------------------------------------------------------------------------- server

function request(port, urlPath, method = "GET") {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: urlPath, method }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

test("the loopback server answers the studio, the gallery and the game, and refuses everything else", async (t) => {
  const dir = tmp("studio-gallery-");
  fs.writeFileSync(path.join(dir, "index.html"), "<!doctype html><title>gallery</title>");
  fs.writeFileSync(path.join(dir, "gallery.json"), "{}");
  const server = GALLERY.serve(dir, 0);
  t.after(() => server.close());
  if (!server.listening) await new Promise((r) => server.once("listening", r));
  const port = server.address().port;

  const gallery = await request(port, "/");
  assert.equal(gallery.status, 200);
  assert.match(gallery.body, /gallery/);
  assert.equal((await request(port, "/gallery.json")).status, 200);

  const scene = await request(port, "/scene/office");
  assert.equal(scene.status, 200);
  assert.match(scene.body, /data-studio-isolation/);
  assert.match(scene.body, /data-studio-scene="office"/);
  assert.equal((await request(port, "/scene/late-night-special")).status, 404);

  const game = await request(port, "/game/src/main.js");
  assert.equal(game.status, 200, "the game's own script is not served");
  // A script typed as octet-stream is refused by the browser's strict MIME check, and the screen stays blank.
  assert.match(game.headers["content-type"], /^text\/javascript/);
  assert.equal(game.headers["x-content-type-options"], "nosniff");

  // The refusals. Each one is a decision, and each one names its reason.
  assert.equal((await request(port, "/game/package.json")).status, 403);
  assert.equal((await request(port, "/game/src/../index.html")).status, 400);
  assert.equal((await request(port, "/game/%2e%2e/%2e%2e/package.json")).status, 400);
  assert.equal((await request(port, "/game/.git/config")).status, 400);
  assert.equal((await request(port, "/../package.json")).status, 400);
  const post = await request(port, "/game/index.html", "POST");
  assert.equal(post.status, 405);
  assert.equal(post.headers.allow, "GET, HEAD");

  const head = await request(port, "/game/index.html", "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.body, "", "HEAD returned a body");
});

// --------------------------------------------------------------------------------------------------------------- section

const h = {
  esc: (s) => String(s == null ? "" : s),
  num: (v, d = 3) => (v == null || !isFinite(v) ? "—" : Number(v).toFixed(d)),
  kpi: (b, s) => `<div class="kpi"><b>${b}</b><small>${s}</small></div>`,
  prefButtons: (id, kind) => `<div class="pref" data-id="${id}" data-kind="${kind || "frame"}">
    <button type="button" data-val="keep">Keep</button></div>`,
  // Every picture is absent in this fixture: the section must still render its text and its cards.
  pageAsset: () => null,
};

const record = {
  faults: {
    summary: { screens: 2, inventory: [] },
    rows: [{
      screen: "office", kind: "painting", selector: ".office-head", short: 254, luminance: 0.11,
      shot: "office.png", full: "office.png",
      surfaceLevel: 0.3673, surfaceBreach: false, material: [], boundsFrom: "approved paintings at full size",
    }, {
      screen: "people-portrait", kind: "portrait", selector: "img.pt.pf", short: 192, cssShort: 96, scale: 2,
      shot: "people.png", full: "people.png",
      luminance: 0.19, surfaceLevel: 0.2219, surfaceBreach: false, material: ["oversharp", "clipHigh"],
      over: { oversharp: 1.8, clipHigh: 2.1 }, advice: [{ fault: "oversharp", fix: "soften: 0.45 frame + 0.55 gaussian 0.8" }],
      boundsFrom: "approved paintings resized to 96 px",
    }],
  },
  next: {
    retry: {
      rows: [{
        case: "cast025a-oversharp", verdict: "corrected", source: "holdout/cast025a/decoy/oversharp.png",
        correction: { file: "retry/cast025a-oversharp-corrected.png", control: 0.684, cleared: ["oversharp"], added: [],
          applied: ["oversharp"], paired: { oversharp: -0.2, halo: -0.01, added: [] } },
      }],
    },
  },
  study: { frames: [{ id: "guide-citizen-office-adv-060", file: "guide-citizen-office-adv-060.png", scene: "citizen-office" }] },
  judge: { ensemble: { axesByFrame: { "guide-citizen-office-adv-060": { technical: 55, house: 60, merit: 48, semantics: 51 } } } },
  ingame: { width: 1440, summary: { candidates: 3, minRatio: 4.9, captionFails: 0 } },
};

// The same helpers, with a picture available: the pair is drawn only when both frames are on disk, and this test is about\n// the markup a reviewer gets when they are.
const hWithPictures = { ...h, pageAsset: (base, p) => (p ? "picture.png" : null) };

test("the studio section draws both career stages, the inspection table, the wipe and the choices", () => {
  const html = VS.studioSection({ base: ROOT, ...record, h: hWithPictures });
  assert.ok(html.includes('data-scene="office"'), "no scenario button");
  assert.ok(html.includes('data-scene="history"'), "the late-career screens are not in the launcher");
  assert.ok(html.includes("Advanced career and rare states"), "the late stage has no heading");
  assert.ok(html.includes('aria-controls="studioLive"'), "the button does not name the frame it loads");
  assert.ok(html.includes('<iframe id="studioLive"'), "no live screen");
  assert.ok(html.includes('id="studioStatus"') && html.includes('aria-live="polite"'), "the status line is not announced");
  assert.ok(html.includes("approved paintings resized to 96 px"), "the size-calibrated bound is not shown");
  assert.ok(html.includes("×2 = 96 CSS px"), "the retina scale is not shown");
  assert.ok(html.includes("oversharp ×1.80"), "the material fault and its severity are not shown");
  assert.ok(html.includes("soften: 0.45 frame"), "the targeted correction is not shown");
  // Before and after are one frame with a wipe, not two pictures the eye has to align.
  assert.ok(html.includes('data-side="before"') && html.includes('data-side="after"'), "the two sides are not labelled");
  assert.ok(html.includes("data-wipe") && html.includes('type="range"'), "there is no wipe control");
  assert.ok(html.includes('aria-label="How much of the corrected frame to show, in percent"'), "the wipe has no name");
  assert.ok(html.includes("pair oversharp -0.2"), "the pair reading is missing");
  assert.ok(html.includes('data-id="guide-citizen-office-adv-060"'), "the scored frame has no choice buttons");
  assert.ok(html.includes('id="studioChosen"'), "the choice count is not announced");
  assert.ok(html.includes("<kbd>1</kbd>"), "the keyboard vote is not explained");
  // Every screen can be judged, so the review covers the screens and not only the study frames.
  assert.ok(html.includes('data-kind="screen"'), "a screen has no Keep / Not sure / No");
  assert.ok(html.includes('id="studioScreens"'), "the screens judged are not counted");
  // A capture is shown at its own size, with an enlargement that says it is one.
  assert.ok(html.includes("data-zoom"), "the capture cannot be enlarged for inspection");
  assert.ok(html.includes("shown at 254 px of picture"), "the capture size is not stated");
});

test("the weakness inventory lists every screen, worst first, with the next step", () => {
  const faults = {
    summary: { inventory: [
      { rank: 1, screen: "executive", stage: "late", art: "painting", priority: 2.4, faults: ["upscaled"],
        advice: ["no pixel op: the picture is drawn larger than its pixels; supply it at the drawn size"] },
      { rank: 2, screen: "laws", stage: "late", art: null, priority: 0, faults: [], advice: [],
        note: "no artwork on this screen" },
    ] },
    rows: [],
  };
  const html = VS.studioSection({ base: ROOT, faults, next: {}, study: {}, judge: {}, ingame: null, h });
  assert.ok(html.includes("Visual weakness inventory"), "no inventory heading");
  assert.ok(html.includes("<code>executive</code>") && html.includes("<code>laws</code>"), "a screen is missing");
  assert.ok(html.includes("upscaled"), "the weakness is not named");
  assert.ok(html.includes("supply it at the drawn size"), "the next step is not named");
  assert.ok(html.includes("no artwork on this screen"), "the screen with no art is not stated");
  assert.ok(html.indexOf("<code>executive</code>") < html.indexOf("<code>laws</code>"), "the order is not by priority");
});

test("development tools, the studio and its records stay out of the playable package", () => {
  const PA = require("../tools/qa/package-acceptance.js");
  for (const name of ["Republic/tools/qa/art-director/visual-studio.js", "Republic/tools/qa/art-director/ingame-art.js",
    "Republic/tools/gpu/ingame_faults.py", "Republic/tests/visual-studio.test.js",
    "Republic/QA/screenshots/art-next/ingame-faults.json", "Republic/docs/studio-review.md",
    "Republic/.github/workflows/visual-studio.yml"]) {
    assert.ok(PA.NEVER_SHIP.test(name), name + " would ship in the playable package");
  }
  // The build copies three roots, so a file outside them cannot enter the archive by accident.
  const src = fs.readFileSync(path.join(ROOT, "tools", "package.js"), "utf8");
  const copied = [...src.matchAll(/path\.join\(root, "([a-zA-Z_.]+)"\)/g)].map((m) => m[1]);
  assert.ok(copied.includes("index.html") && copied.includes("src"), "the build copies nothing: " + copied);
  for (const root of copied) assert.ok(["index.html", "src", "assets", "dist"].includes(root),
    "the package reads " + root + ", so a development tool could enter it");
});

test("the committed records cover every screen, at both device scales", (t) => {
  const one = path.join(ROOT, "QA", "screenshots", "art-next", "ingame-faults.json");
  const two = path.join(ROOT, "QA", "screenshots", "art-next", "ingame-faults@2x.json");
  if (!fs.existsSync(one)) { t.skip("no committed fault record"); return; }
  const rec = JSON.parse(fs.readFileSync(one, "utf8"));
  assert.equal(rec.scale, 1);
  assert.equal(rec.summary.capturedScreens, VS.SCENARIOS.length, "the inventory does not cover every screen");
  assert.equal(rec.summary.inventory.length, VS.SCENARIOS.length);
  // Worst first, and a rank for each entry.
  for (let i = 1; i < rec.summary.inventory.length; i++) {
    assert.ok(rec.summary.inventory[i - 1].priority >= rec.summary.inventory[i].priority, "the inventory is not sorted");
  }
  assert.deepEqual(rec.summary.inventory.map((x) => x.rank).slice(0, 3), [1, 2, 3]);
  for (const row of rec.rows) {
    assert.ok(VS.byId(row.screen), row.screen + " is not a studio scenario");
    for (const a of row.advice) assert.ok(a.fix && a.fix.length > 4, row.screen + " has advice with no fix");
  }
  // Every scenario that names a region must find it in the record, so a renamed capture cannot leave a card blank.
  for (const s of VS.SCENARIOS) {
    if (!s.region) continue;
    assert.ok(rec.rows.some((r) => r.screen === s.region),
      s.id + " points at region " + s.region + ", which the record does not have");
  }
  if (fs.existsSync(two)) {
    const hi = JSON.parse(fs.readFileSync(two, "utf8"));
    assert.equal(hi.scale, 2, "the retina record does not say its device ratio");
    assert.equal(hi.summary.capturedScreens, rec.summary.capturedScreens);
    // The envelope is read at the CSS size on both records, so a retina capture is judged as the player sees it.
    for (const a of rec.rows) {
      const b = hi.rows.find((x) => x.screen === a.screen);
      if (!b) continue;
      assert.equal(b.cssShort, a.cssShort, a.screen + " is judged at another size on the retina record");
      assert.equal(b.short, a.short * 2, a.screen + " was not captured at twice the pixels");
    }
  }
});

test("the section contains no absolute file link, so the copied folder stays self-contained", () => {
  const html = VS.studioSection({ base: ROOT, ...record, h });
  for (const m of html.matchAll(/(?:src|href)="([^"]*)"/g)) {
    assert.ok(!m[1].startsWith("/"), "absolute link " + m[1] + " would leave the served folder");
    assert.ok(!/^[a-z]+:\/\//i.test(m[1]), "external link " + m[1]);
  }
  assert.ok(html.includes("data-scene="), "the launcher disappeared");
});
