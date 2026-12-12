"use strict";
// CROSS-BROWSER SAVE INTEGRITY
//
//   node tools/qa/save/cross-browser-save.js --root=<tree> --label=<name> --browser=all
//
// One tool, one candidate tree, three engines. It serves the tree over http://127.0.0.1 (Firefox and WebKit restrict
// storage on file://), plays a real career, and checks both storage paths the game ships:
//
//   localStorage (default): save/load cycles, the Save & load panel, format-9 and format-10 legacy saves, packed
//   legacy saves, damaged slots, an interrupted write, a full quota, a long career that only fits packed, and a reload.
//   IndexedDB (opt-in ?storage=idb): exact writes, legacy fallback, interrupted writes, a reload, a database open that
//   never answers, and a browser with no IndexedDB at all (the default path must still save).
//   Nominee identity: after a load a confirmed executive nominee and a confirmed justice must be one record (PR #198).
//
// It reuses the game's own functions (sv, ld, mnLoad, saveText, slotText, SB) rather than a second storage layer.
// Evidence names the exact revision and file hashes of the tree it measured, and the engine version.
//
//   --root=<path>      tree to serve (default: this tool's tree)
//   --label=<name>     evidence file suffix; the target revision is recorded, the label is only a name
//   --browser=all|chromium|firefox|webkit (comma separated)
//   --cycles=<n>       save/load cycles per engine (default 5)
//   --quarters=<n>     career length for the storage-limit check (default 160)
//   --json=<path>      write the evidence to this file instead of QA/screenshots/save-integrity/
//   --mode=local|idb|both  storage paths to test (default local; both runs the localStorage suite and the adapter suite)
const fs = require("fs"), path = require("path"), http = require("http"), os = require("os"), crypto = require("crypto");
const { execFileSync } = require("child_process");

const arg = (n, d) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a === undefined ? d : a.slice(n.length + 3); };
const RUNNER_ROOT = path.resolve(__dirname, "..", "..", "..");
const ROOT = path.resolve(arg("root", RUNNER_ROOT));
const LABEL = arg("label", "current");
const CYCLES = Math.max(1, Number(arg("cycles", 5)) || 5);
const QUARTERS = Math.max(40, Number(arg("quarters", 160)) || 160);
const WANT = arg("browser", "all");
const BROWSERS = WANT === "all" ? ["chromium", "firefox", "webkit"] : WANT.split(",").map(s => s.trim()).filter(Boolean);
const MODE = arg("mode", "local");
const MODES = MODE === "both" ? ["local", "idb"] : MODE.split(",").map(s => s.trim()).filter(Boolean);
const OUT = path.resolve(arg("json", path.join(ROOT, "QA/screenshots/save-integrity", "cross-browser-save-" + LABEL + ".json")));

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };

function serve(root) {
  const server = http.createServer((req, res) => {
    try {
      const u = new globalThis.URL(req.url, "http://127.0.0.1");
      const f = path.resolve(root, "." + decodeURIComponent(u.pathname));
      if (!f.startsWith(root + path.sep) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
      res.setHeader("Content-Type", TYPES[path.extname(f).toLowerCase()] || "application/octet-stream");
      res.setHeader("Cache-Control", "no-store");
      fs.createReadStream(f).pipe(res);
    } catch (e) { res.writeHead(404).end(); }
  });
  return new Promise((ok, no) => { server.once("error", no); server.listen(0, "127.0.0.1", () => ok({ server, url: "http://127.0.0.1:" + server.address().port + "/index.html" })); });
}

function gitInfo(dir) {
  try {
    const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
    const dirty = !!execFileSync("git", ["status", "--porcelain", "--", "src", "index.html", "tests", "tools"], { cwd: dir, encoding: "utf8" }).trim();
    return { revision, dirty };
  } catch (e) { return { revision: null, dirty: null }; }
}
const digest = f => { try { return crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 16); } catch (e) { return null; } };

// A person is one object after a load. Same definition as tests/nominee-save.test.js.
const DUP = `(()=>{const by=new Map(),seen=new Set();const walk=(o,p,d)=>{if(!o||typeof o!="object"||d>14||seen.has(o))return;seen.add(o);
  if(!Array.isArray(o)&&typeof o.id=="number"&&o.id>0&&typeof o.nm=="string"&&o.ideo!=null){const a=by.get(o.id)||[];a.push(p);by.set(o.id,a)}
  if(Array.isArray(o))o.forEach((v,i)=>walk(v,p+"."+i,d+1));else for(const k in o)walk(o[k],p+"."+k,d+1)};walk(G,"G",0);
  return [...by.entries()].filter(([id,a])=>a.length>1).map(([id,a])=>id+": "+a.slice(0,3).join(" | "))})()`;

// Grow the career without the election overlay or a render pass.
const GROW = (n) => `for(let i=0;i<${n};i++){tick(1);if(G.en){G.en.seen=1;G.en=null}}`;

const BOOT = `newGame({st:"CA",pt:"D",sd:1,ix:-40,se:"comp",nm:"Dana Whitfield",start:"office"});
 G.intro=0;G.plat=["edu","hlt"];G.inbox=[];G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=9;`;

async function runBrowser(pw, name, url) {
  const engine = pw[name];
  if (!engine) throw Error("unknown browser " + name);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-xb-" + name + "-"));
  const checks = [], errors = [], consoleErrors = [];
  const opts = { headless: true, viewport: { width: 1440, height: 900 } };
  if (name === "chromium") opts.args = ["--no-sandbox", "--hide-scrollbars"];
  const rec = (name, ok, detail, known, mode) => { checks.push({ name, ok: !!ok, ...(known ? { known: true } : {}), ...(mode ? { mode } : {}), detail }); console.log("CHECK", name, check(ok, known), JSON.stringify(detail).slice(0, 500)); };
  const check = (ok, known) => (ok ? "ok" : known ? "known-gap" : "FAIL");
  const stepLocal = async (label, fn, { known = false, mode = "local" } = {}) => {
    if (!MODES.includes(mode)) { console.log("SKIP", label, "(" + mode + " path not requested)"); return null; }
    try { const r = await fn(); rec(label, r === true || (r && r.ok !== false), r === true ? undefined : r, known, mode); return r; }
    catch (e) { rec(label, false, { error: String((e && e.message) || e).split("\n")[0] }, known, mode); return null; }
  };
  const step = stepLocal;
  let ctx = await engine.launchPersistentContext(dir, opts);
  const watch = p => { p.on("pageerror", e => errors.push(name + ": " + String((e && e.message) || e).split("\n")[0])); p.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); }); };
  const ready = (p, idb) => p.waitForFunction(idb => typeof newGame === "function" && typeof sv === "function" && typeof saveText === "function" &&
    (!idb || (typeof SB !== "undefined" && SB.ready === true && !SB.busy)), idb, { timeout: 60000 });
  const report = { browser: name, version: null, userAgent: null, checks, errors: [], consoleErrors: [], ok: false };
  try {
    const { server, url: base } = await serve(ROOT);
    let page = ctx.pages()[0] || await ctx.newPage(); watch(page);
    await page.goto(base); await ready(page, false);
    if (!MODES.includes("local")) await page.evaluate("(()=>{" + BOOT + "return true})()");
    report.version = await (async () => { try { const b = await engine.launch({ headless: true }); const v = b.version(); await b.close(); return v; } catch (e) { return null; } })(); report.userAgent = await page.evaluate(() => navigator.userAgent);

    // ---- localStorage (default path) ----
    await step("localStorage is available", async () => page.evaluate(() => {
      const k = "__xbprobe"; localStorage.setItem(k, "1"); const v = localStorage.getItem(k); localStorage.removeItem(k);
      return { ok: v === "1" };
    }));

    await step("career starts and saves", async () => page.evaluate(`(()=>{` + BOOT + `
      for(let i=0;i<4;i++){tick(1);if(G.en){G.en.seen=1;G.en=null}}
      const saved=sv("1",1),raw=localStorage.getItem("rps1");
      return { ok:saved===true&&raw!=null, quarter:G.n.q, bytes:raw==null?0:raw.length };})()`));

    // The real controls, once, in this engine: rail button, slot picker, Save, Load.
    await step("Save & load panel writes and reads a slot", async () => {
      await page.click('button[aria-label="Save and load"]');
      await page.waitForSelector("#sl", { timeout: 10000 });
      await page.selectOption("#sl", "2");
      const before = await page.evaluate(() => saveText());
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await page.waitForFunction(() => /Saved to slot 2/.test((document.querySelector(".toast") || {}).textContent || ""), null, { timeout: 15000 });
      await page.evaluate(() => { for (let i = 0; i < 4; i++) { tick(1); if (G.en) { G.en.seen = 1; G.en = null } } });
      await page.selectOption("#sl", "2");
      await page.getByRole("button", { name: "Load", exact: true }).click();
      await page.waitForFunction(() => /Loaded slot 2/.test((document.querySelector(".toast") || {}).textContent || ""), null, { timeout: 15000 });
      const after = await page.evaluate(() => ({ text: saveText(), view: !!document.querySelector("main.view"), tab }));
      await page.click('aside.drawer button[aria-label="Close"]');
      return { ok: after.text === before && after.view, sameText: after.text === before, viewRendered: after.view, quarter: JSON.parse(after.text).G.n.q };
    });

    // Repeated save/load cycles: save, play on, load, and require the save back byte for byte.
    await step("save and load cycles keep the exact save", async () => {
      const cycles = await page.evaluate(async ({ n, grow, dup }) => {
        render = function () { };
        const out = [];
        for (let i = 0; i < n; i++) {
          eval(grow);
          const ok = sv("2", 1), raw = localStorage.getItem("rps2"), written = slotText("2"), at = saveText();
          eval(grow);
          ld("2");
          const loaded = saveText();
          out.push({ cycle: i + 1, saved: ok === true, packed: isPacked(raw), writtenExact: written === at, sameText: loaded === at, quarter: JSON.parse(loaded).G.n.q, view: !!document.querySelector("main.view"), duplicates: eval("(" + dup + ")") });
        }
        return out;
      }, { n: CYCLES, grow: GROW(4), dup: DUP });
      // Duplicate people are recorded here but judged by the nominee check: PR #200 does not carry PR #198's relink yet.
      const bad = cycles.filter(c => !(c.saved && c.writtenExact && c.sameText && c.view));
      return { ok: bad.length === 0, cycles: cycles.length, duplicates: cycles.filter(c => c.duplicates.length).length, firstBad: bad[0] || null };
    });

    // Start every remaining case from an empty origin, so a small engine quota (WebKit) cannot make one case fail the next.
    const free = () => page.evaluate(() => {
      for (const k of ["A", "1", "2", "3"]) { localStorage.removeItem("rps" + k); localStorage.removeItem("rpm" + k); }
      return { ok: ["A", "1", "2", "3"].every(k => localStorage.getItem("rps" + k) == null) };
    });
    await step("the slots are released for the next cases", free);

    // Legacy: a format-10 save (the v11 field removed) and a format-9 save both load and migrate.
    await step("format-10 legacy save loads and migrates", async () => page.evaluate(() => {
      const live = saveText(), o = JSON.parse(live);
      o.v = 10; delete o.G.cau;
      localStorage.setItem("rps1", JSON.stringify(o));
      const ok = (ld("1"), saveText());
      const now = JSON.parse(ok);
      return { ok: now.v === 11 && now.G.n.q === o.G.n.q && Array.isArray(now.G.cau) && now.G.me.nm === "Dana Whitfield", version: now.v, quarter: now.G.n.q, hadCau: Array.isArray(now.G.cau) };
    }));

    await free();

    await step("format-9 legacy save loads and migrates", async () => page.evaluate(() => {
      const live = saveText(), o = JSON.parse(live);
      o.v = 9; delete o.G.ex; delete o.G.ct; delete o.G.cau;
      localStorage.setItem("rps1", JSON.stringify(o));
      ld("1");
      const now = JSON.parse(saveText());
      return { ok: now.v === 11 && now.G.n.q === o.G.n.q && !!now.G.ex && !!now.G.ct, version: now.v, quarter: now.G.n.q };
    }));

    await free();

    await step("packed legacy save loads", async () => page.evaluate(() => {
      const live = saveText(), packed = packText(live);
      if (!packed) return { ok: false, error: "the game refused to pack its own save" };
      localStorage.setItem("rps3", packed);
      ld("3");
      return { ok: slotText("3") === live && saveText() === live, packedBytes: packed.length, plainBytes: live.length };
    }));

    await free();

    await step("a damaged slot is refused and the career stays", async () => page.evaluate(() => {
      const live = saveText(), packed = packText(live);
      localStorage.setItem("rps3", packed.slice(0, packed.length - 24));
      ld("3");
      return { ok: saveText() === live && /could not be read|untouched/i.test(String(msg || "")), message: String(msg || "").slice(0, 90) };
    }));

    // An interrupted write: the browser refuses the next write. The previous save must survive and load.
    await free();

    await step("an interrupted write keeps the previous save", async () => page.evaluate(() => {
      sv("1", 1);
      const live = saveText(), prior = localStorage.getItem("rps1");
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (String(k).indexOf("rps") === 0) { const e = new Error("The quota has been exceeded."); e.name = "QuotaExceededError"; throw e; }
        return orig.call(this, k, v);
      };
      let ok, message, warned;
      try { ok = sv("1", 1); message = String(msg || ""); warned = SVWARN; }
      finally { Storage.prototype.setItem = orig; }
      ld("1");
      return { ok: ok === false && localStorage.getItem("rps1") === prior && saveText() === live && /full|storage|save/i.test(message), saved: ok, warned, preserved: localStorage.getItem("rps1") === prior, loadStillWorks: saveText() === live, message: message.slice(0, 110) };
    }));

    // A full quota is the real storage limit, not a simulated one: from an empty origin, fill it, then save.
    await free();
    await step("a full quota refuses the save and keeps the slots", async () => {
      const filled = await page.evaluate(() => {
        // Small chunks leave less than 64 KB of headroom, so the next save cannot fit.
        const chunk = "x".repeat(64 * 1024); let n = 0;
        try { for (; n < 400; n++) localStorage.setItem("__xffill" + n, chunk); } catch (e) { return { chunks: n, error: e.name, remaining: n * 64 * 1024 }; }
        return { chunks: n, error: null };
      });
      // Slot A has no previous value to replace, so a full quota must refuse this write outright.
      const refused = await page.evaluate(() => {
        const live = saveText(), prior = localStorage.getItem("rps1");
        const ok = sv("A", 0);
        return { ok, warned: SVWARN, fail: String(SVFAIL || "").slice(0, 110), message: String(msg || "").slice(0, 110), preserved: localStorage.getItem("rps1") === prior, autosaveEmpty: localStorage.getItem("rpsA") == null, live: saveText() === live };
      });
      const cleaned = await page.evaluate(() => { for (let i = 0; i < 400; i++) localStorage.removeItem("__xffill" + i); return sv("A", 1) === true; });
      return { ok: filled.chunks > 0 && refused.ok === false && refused.preserved && refused.autosaveEmpty && /full|storage|Export/i.test(refused.message) && cleaned, fillError: filled.error, chunks: filled.chunks, refused: refused.ok, message: refused.message, autosaveNotice: refused.fail, cleanedSaveWorks: cleaned };
    });

    // A long career is larger than the whole quota as plain JSON; the packed slot must still round-trip.
    const long = await step("a long career fits only packed and loads exactly", async () => page.evaluate(({ q, grow }) => {
      render = function () { };
      // Free every slot first: the point is one long career against the whole origin quota.
      for (const k of ["A", "1", "2", "3"]) { localStorage.removeItem("rps" + k); localStorage.removeItem("rpm" + k); }
      while (G.n.q < q) eval(grow);
      const plain = saveText();
      let plainWouldFit = true; try { localStorage.setItem("__xbplain", plain); localStorage.removeItem("__xbplain"); } catch (e) { plainWouldFit = false; }
      const ok = sv("3", 1), raw = localStorage.getItem("rps3");
      return { ok: ok === true && isPacked(raw) === true && slotText("3") === plain, quarters: G.n.q, plainBytes: plain.length, storedBytes: raw ? raw.length : 0, packed: isPacked(raw), exact: slotText("3") === plain, plainWouldFit, loadOk: loadText(slotText("3")) === true && saveText() === plain };
    }, { q: QUARTERS, grow: GROW(12) }));

    // Reload: the browser keeps the slot, the menu finds it, and the career comes back byte for byte.
    await step("a reload keeps the packed save", async () => {
      const before = await page.evaluate(() => saveText());
      await page.reload(); await ready(page, false);
      const got = await page.evaluate(() => {
        const b = bestSlot(), k = b ? b[0] : null;
        if (!k) return { ok: false, error: "the menu found no slot after a reload" };
        mnLoad(k, 1);
        return { ok: saveText() === undefined ? false : true, slot: k, quarter: G.n.q, text: saveText() };
      });
      return { ok: got.ok && got.text === before, slot: got.slot, quarter: got.quarter, sameText: got.text === before };
    });

    // District identity (#191 / BL-047): a load returns the stored district exactly, and a second save is identical.
    await step("a saved district survives a load", async () => page.evaluate(() => {
      const before = JSON.stringify(G.me.dst), text = saveText();
      const saved = sv("1", 1); ld("1");
      const after = JSON.stringify(G.me.dst);
      return { ok: saved === true && after === before && saveText() === text, sameDistrict: after === before, sameText: saveText() === text, district: String(before).slice(0, 100) };
    }));

    // ---- nominee identity (PR #198): after a load a confirmed nominee is the pool record ----
    // A fresh page, so the seeded random draws are the same on every engine and this probe is comparable.
    const np = await ctx.newPage(); watch(np); await np.goto(base); await ready(np, false);
    const relink = await np.evaluate(() => typeof relinkNominees === "function");
    await step("a confirmed nominee survives a load as one record", async () => np.evaluate(({ boot, dup }) => {
      render = function () { };
      eval(boot);
      let setup;
      try {
        vacate("S", agOf("S", "edu"), "resigned");
        const en = appoint(G.ex.nom.find(n => n.st == "pick" && !n.jud).id, null);
        ctNom("S", { lv: "S", i: 0 });
        const jn = G.ex.nom.find(n => n.jud), jury = appoint(jn.id, 0);
        setup = { executive: /confirmed/.test(String(en)), judicial: jn.st == "done" && !!G.pool[jn.cands[jn.pick].id] };
      } catch (e) { return { ok: false, error: "the nomination path failed: " + String(e && e.message || e).slice(0, 120) }; }
      if (!setup.executive || !setup.judicial) return { ok: false, error: "setup did not confirm both kinds", setup };
      const ids = () => {
        const e = G.ex.nom.find(x => x.st == "done" && !x.jud), j = G.ex.nom.find(x => x.jud && x.st == "done");
        return { executive: e ? e.cands[e.pick].id : null, judicial: j ? j.cands[j.pick].id : null };
      };
      const id = ids(), first = saveText();
      const shared = () => {
        const e = G.ex.nom.find(x => x.st == "done" && !x.jud), j = G.ex.nom.find(x => x.jud && x.st == "done");
        return { executive: !!(e && e.cands[e.pick] === G.pool[e.cands[e.pick].id]), judicial: !!(j && j.cands[j.pick] === G.pool[j.cands[j.pick].id]) };
      };
      const cycles = [];
      for (let i = 1; i <= 3; i++) {
        sv("2", 1); ld("2");
        const s = shared();
        cycles.push({ cycle: i, sameText: saveText() === first, executive: s.executive, judicial: s.judicial, quarter: G.n.q });
      }
      const duplicates = eval("(" + dup + ")");
      return { ok: cycles.every(c => c.sameText && c.executive && c.judicial) && duplicates.length === 0, ids: id, cycles, duplicates, relink: typeof relinkNominees === "function" };
    }, { boot: BOOT, dup: DUP }), { known: !relink });

    // ---- opt-in IndexedDB path ----
    await np.close();

    if (MODES.includes("idb")) {
    // The same integrity themes, driven through the adapter. Every check in this block is tagged mode "idb".
    const step = (label, fn, opts = {}) => stepLocal(label, fn, { ...opts, mode: "idb" });

    const idb = await ctx.newPage(); watch(idb);
    await idb.goto(base + "?storage=idb"); await ready(idb, true);
    const settle = () => idb.waitForFunction(() => SB.ready && !SB.busy, null, { timeout: 120000 });
    const iSave = async k => { const r = await idb.evaluate(k => sv(k, 1), k); await settle(); return r; };
    const iLoad = async k => { const r = await idb.evaluate(k => { MN.on = 1; return mnLoad(k, 1); }, k); await settle(); return r; };
    await step("IndexedDB is available and the adapter is ready", async () => idb.evaluate(() => ({ ok: !!SB.store && SB.ready === true, enabled: SB.enabled })));

    await step("the adapter reads a localStorage save as legacy", async () => idb.evaluate(async () => {
      // A packed legacy slot, as a player who saved before IndexedDB was offered has on disk.
      const text = saveText(), stored = packText(text) || text;
      localStorage.setItem("rps1", stored);
      const r = await SB.store.read("1");
      return { ok: !!r && r.source === "legacy" && r.text === text && localStorage.getItem("rps1") === stored, source: r ? r.source : null, packed: isPacked(stored), storedBytes: stored.length };
    }));

    await step("a career starts on the IndexedDB path", async () => idb.evaluate(`(()=>{` + BOOT + `
      for(let i=0;i<4;i++){tick(1);if(G.en){G.en.seen=1;G.en=null}}
      return { ok:!!G&&G.n.q===4, quarter:G.n.q };})()`));

    await step("IndexedDB save and load cycles keep the exact save", async () => {
      const cycles = [];
      for (let i = 0; i < 3; i++) {
        const saved = await idb.evaluate(async () => saveText());
        const wrote = await idb.evaluate(() => sv("2", 1));
        const record = await idb.evaluate(async () => { const r = await SB.store.read("2"); return r ? { source: r.source, text: r.text, revision: r.revision } : null; });
        const grown = await idb.evaluate(() => { for (let i = 0; i < 4; i++) { tick(1); if (G.en) { G.en.seen = 1; G.en = null } } return true; });
        const loaded = await idb.evaluate(() => { mnLoad("2", 1); return null; });
        await idb.waitForFunction(() => SB.ready && !SB.busy, null, { timeout: 30000 });
        const now = await idb.evaluate(() => ({ text: saveText(), q: G.n.q }));
        cycles.push({ cycle: i + 1, wrote: wrote === true, exact: !!record && record.text === saved && record.source === "indexeddb", sameText: now.text === saved, quarter: now.q });
      }
      const bad = cycles.filter(c => !(c.wrote && c.exact && c.sameText));
      return { ok: bad.length === 0, cycles };
    });

    await step("an interrupted IndexedDB write keeps the committed save", async () => idb.evaluate(async () => {
      const before = (await SB.store.read("2"));
      const prior = before ? before.text : null;
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function () { throw Error("controlled failed write"); };
      let ok; try { ok = await sv("2", 1); } finally { IDBObjectStore.prototype.put = put; }
      const after = await SB.store.read("2");
      return { ok: ok === false && !!after && after.text === prior && /preserved|failed|storage/i.test(String(SB.errors["2"] || "")), saved: ok, preserved: !!after && after.text === prior, error: String(SB.errors["2"] || "").slice(0, 110) };
    }));

    await step("IndexedDB keeps the save across a reload", async () => {
      const before = await idb.evaluate(async () => (await SB.store.read("2")).text);
      await idb.reload(); await ready(idb, true);
      const got = await idb.evaluate(async () => { const r = await SB.store.read("2"); return { text: r ? r.text : null, loaded: r ? loadText(r.text) : false, quarter: G ? G.n.q : null, exactAfterLoad: false }; });
      if (got.loaded) got.exactAfterLoad = await idb.evaluate(t => saveText() === t, got.text);
      return { ok: got.text === before && got.loaded === true && got.exactAfterLoad === true, sameText: got.text === before, loadAccepted: got.loaded, exactAfterLoad: got.exactAfterLoad, quarter: got.quarter };
    });

    // A confirmed nominee is one record after a load on the adapter path (PR #198).
    await step("a confirmed nominee survives a load as one record", async () => idb.evaluate(async ({ boot, dup }) => {
      render = function () { };
      eval(boot);
      let setup;
      try {
        vacate("S", agOf("S", "edu"), "resigned");
        const en = appoint(G.ex.nom.find(n => n.st == "pick" && !n.jud).id, null);
        ctNom("S", { lv: "S", i: 0 });
        const jn = G.ex.nom.find(n => n.jud), jury = appoint(jn.id, 0);
        setup = { executive: /confirmed/.test(String(en)), judicial: jn.st == "done" && !!G.pool[jn.cands[jn.pick].id] };
      } catch (e) { return { ok: false, error: "the nomination path failed: " + String(e && e.message || e).slice(0, 120) }; }
      if (!setup.executive || !setup.judicial) return { ok: false, error: "setup did not confirm both kinds", setup };
      const first = saveText(), cycles = [];
      for (let i = 1; i <= 3; i++) {
        const wrote = await sv("2", 1);
        const rec = await SB.store.read("2");
        MN.on = 1; await mnLoad("2");
        const ex = G.ex.nom.find(x => x.st == "done" && !x.jud), ju = G.ex.nom.find(x => x.jud && x.st == "done");
        cycles.push({ cycle: i, wrote: wrote === true, exact: !!rec && rec.text === first, sameText: saveText() === first,
          executive: !!(ex && ex.cands[ex.pick] === G.pool[ex.cands[ex.pick].id]), judicial: !!(ju && ju.cands[ju.pick] === G.pool[ju.cands[ju.pick].id]) });
      }
      const duplicates = eval("(" + dup + ")");
      return { ok: cycles.every(c => c.wrote && c.exact && c.sameText && c.executive && c.judicial) && duplicates.length === 0, cycles, duplicates };
    }, { boot: BOOT, dup: DUP }));

    // District identity through the adapter (#191 / BL-047).
    await step("a saved district survives a load", async () => {
      const before = await idb.evaluate(() => ({ district: JSON.stringify(G.me.dst), text: saveText() }));
      const wrote = await iSave("1");
      const rec = await idb.evaluate(async () => { const r = await SB.store.read("1"); return r ? { text: r.text, revision: r.revision, source: r.source } : null; });
      await iLoad("1");
      const after = await idb.evaluate(() => ({ district: JSON.stringify(G.me.dst), text: saveText() }));
      return { ok: wrote === true && !!rec && rec.text === before.text && after.district === before.district && after.text === before.text, sameDistrict: after.district === before.district, exact: !!rec && rec.text === before.text, revision: rec ? rec.revision : null };
    });

    // A long career on the adapter: the stored record is the exact save and it loads back.
    await step("a long career is stored exactly on IndexedDB", async () => {
      const grew = await idb.evaluate(({ q, grow }) => {
        render = function () { };
        while (G.n.q < q) eval(grow);
        return { quarter: G.n.q, plainBytes: saveText().length };
      }, { q: QUARTERS, grow: GROW(12) });
      const wrote = await iSave("1");
      const rec = await idb.evaluate(async () => { const r = await SB.store.read("1"); return r ? { text: r.text, revision: r.revision } : null; });
      const exact = await idb.evaluate(t => saveText() === t, rec ? rec.text : null);
      await iLoad("1");
      const loaded = await idb.evaluate(t => saveText() === t, rec ? rec.text : null);
      return { ok: wrote === true && exact === true && loaded === true, quarters: grew.quarter, plainBytes: grew.plainBytes, storedBytes: rec ? rec.text.length : 0, revision: rec ? rec.revision : null, exact, loadExact: loaded };
    });

    // A full quota on the adapter. IndexedDB quota cannot be filled in a test run (it is a share of the disk), so the
    // engine's own QuotaExceededError is raised at the put. The case is marked simulated in its detail.
    await step("a full quota refuses the save and keeps the committed save", async () => {
      const prior = await idb.evaluate(async () => { const r = await SB.store.read("1"); return r ? r.text : null; });
      const out = await idb.evaluate(async () => {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function () { const e = Error("The quota has been exceeded."); e.name = "QuotaExceededError"; throw e; };
        let saved; try { saved = await sv("1", 1); } finally { IDBObjectStore.prototype.put = put; }
        return { saved, error: String(SB.errors["1"] || "").slice(0, 120) };
      });
      await settle();
      const after = await idb.evaluate(async () => { const r = await SB.store.read("1"); return r ? r.text : null; });
      return { ok: out.saved === false && after === prior && /preserved|failed/i.test(out.error), simulated: true, saved: out.saved, preserved: after === prior, error: out.error };
    });

    // A record that is not a save: the adapter may read it, the game must refuse it and keep the live career.
    await step("a damaged IndexedDB record is refused and the career stays", async () => {
      const live = await idb.evaluate(() => saveText());
      await idb.evaluate(async () => {
        const db = await new Promise((ok, no) => { const r = indexedDB.open("republic-careers-v1", 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(Error("blocked")); });
        await new Promise((ok, no) => { const tx = db.transaction("slots", "readwrite"); tx.objectStore("slots").put({ format: 1, text: "{\"app\":\"republic\",\"truncated\":true", revision: 99 }, "2"); tx.oncomplete = () => ok(); tx.onabort = () => no(tx.error || Error("aborted")); });
        db.close();
      });
      await iLoad("2");
      const after = await idb.evaluate(() => ({ text: saveText(), error: String(SB.errors["2"] || "") }));
      return { ok: after.text === live && /could not be read/i.test(after.error), careerKept: after.text === live, error: after.error.slice(0, 120) };
    });

    // A database open that never answers: the adapter must time out and the game must stay usable.
    const stuck = await ctx.newPage(); watch(stuck);
    await stuck.addInitScript(() => {
      const fake = () => ({ onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null, result: null, error: null });
      Object.defineProperty(window, "indexedDB", { configurable: true, value: { open: fake } });
    });
    await stuck.goto(base + "?storage=idb");
    await stuck.waitForFunction(() => typeof SB !== "undefined" && SB.ready === true && !SB.busy, null, { timeout: 40000 });
    await step("a database that never opens fails the save, not the game", async () => {
      const r = await stuck.evaluate(async () => {
        const bad = ["A", "1", "2", "3"].filter(k => SB.metas[k] && SB.metas[k].bad).length;
        const ok = await sv("3", 1);
        return { ok: ok === false && bad === 4 && /unavailable|failed|could not be read/i.test(String(SB.errors["3"] || "")), badSlots: bad, saved: ok, error: String(SB.errors["3"] || "").slice(0, 110) };
      });
      const fallback = await page.evaluate(() => sv("3", 1) === true);
      return { ok: r.ok && fallback, adapter: r, defaultPathStillSaves: fallback };
    });

    // No IndexedDB at all: the opt-in path refuses cleanly, the default path still saves.
    const absent = await ctx.newPage(); watch(absent);
    await absent.addInitScript(() => { Object.defineProperty(window, "indexedDB", { configurable: true, value: undefined }); });
    await absent.goto(base + "?storage=idb");
    await absent.waitForFunction(() => typeof SB !== "undefined" && SB.ready === true && !SB.busy, null, { timeout: 40000 });
    await step("without IndexedDB the default save path still works", async () => {
      const r = await absent.evaluate(async () => {
        const ok = await sv("3", 1);
        return { ok: ok === false, saved: ok, error: String(SB.errors["3"] || "").slice(0, 110) };
      });
      const fallback = await page.evaluate(() => { const ok = sv("3", 1); return ok === true && slotText("3") === saveText(); });
      return { ok: r.ok && fallback, adapterRefused: r.saved === false, defaultPathSaved: fallback };
    });

    }

    report.errors = errors;
    report.consoleErrors = consoleErrors.slice(0, 8);
    report.ok = checks.every(c => c.ok || c.known) && errors.length === 0;
    await ctx.close(); ctx = null;
    await new Promise(r => server.close(r));
    report.longCareer = long;
    return report;
  } finally {
    if (ctx) await ctx.close().catch(() => { });
    fs.rmSync(dir, { recursive: true, force: true });
    report.ok = checks.every(c => c.ok || c.known) && errors.length === 0;
    report.errors = errors; report.consoleErrors = consoleErrors.slice(0, 8);
    report.gaps = checks.filter(c => !c.ok).map(c => c.name);
    report.passed = checks.filter(c => c.ok).length; report.failed = checks.filter(c => !c.ok && !c.known).length; report.knownGaps = checks.filter(c => c.known && !c.ok).length;
  }
}

(async () => {
  const pw = require("playwright");
  const started = new Date();
  const evidence = {
    schema: "republic.save.cross-browser/1", label: LABEL, at: started.toISOString(),
    tool: "tools/qa/save/cross-browser-save.js",
    target: { root: ROOT, ...gitInfo(ROOT), files: { "index.html": digest("index.html"), "src/sim.js": digest("src/sim.js"), "src/save-store.js": digest("src/save-store.js"), "src/save-browser.js": digest("src/save-browser.js"), "src/pack.js": digest("src/pack.js") } },
    runner: { root: RUNNER_ROOT, ...gitInfo(RUNNER_ROOT) },
    playwright: require("playwright/package.json").version, modes: MODES,
    origin: "http://127.0.0.1", cycles: CYCLES, quarters: QUARTERS,
    engines: [], ok: false,
  };
  try {
    for (const name of BROWSERS) {
      console.log("ENGINE", name);
      const r = await runBrowser(pw, name, null);
      evidence.engines.push(r);
      console.log("ENGINE DONE", name, r.ok ? "ok" : "FAIL", r.passed + "/" + r.checks.length, "gaps:", (r.gaps || []).join(" | "));
    }
    evidence.ok = evidence.engines.every(e => e.ok) && evidence.engines.length === BROWSERS.length;
  } finally {
    evidence.finishedAt = new Date().toISOString();
    evidence.durationMs = Date.now() - started.getTime();
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(evidence, null, 1) + "\n");
    console.log(JSON.stringify({ ok: evidence.ok, file: OUT, label: LABEL, target: evidence.target.revision, engines: evidence.engines.map(e => ({ browser: e.browser, version: e.version, ok: e.ok, passed: e.passed, failed: e.failed, knownGaps: e.knownGaps, errors: e.errors.length })) }, null, 1));
    if (!evidence.ok) process.exitCode = 1;
  }
})().catch(e => { console.error(e); process.exit(1); });
