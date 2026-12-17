"use strict";
// CH38 browser-realm fail-closed controls for the same router source used by trials.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { createHash } = require("node:crypto");
const { root } = require("../../tools/qa/ch20-lib.cjs");
const { chromium } = require("playwright");
const hash = x => createHash("sha256").update(x).digest("hex");
const routerSrc = fs.readFileSync(path.join(root, "docs/ch38/router.cjs"), "utf8");

const payload = JSON.stringify({ app: "republic", v: 11, G: { S: {}, home: "PA", leg: [], n: { q: 0 }, me: {}, cap: 4 }, R: 123456789 });
const meta = { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 };
const envObj = { app: "republic-route", schema: "republic-route/1", route: meta, payload };
const env = JSON.stringify(envObj);
const clone = x => JSON.parse(JSON.stringify(x));
const envWith = fn => { const o = clone(envObj); fn(o); return JSON.stringify(o); };
const payWith = fn => { const o = clone(JSON.parse(payload)); fn(o); return JSON.stringify(o); };
const cases = [
  ["legacy-default", payload, null, true, null, "legacy"],
  ["portable-explicit", env, { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 }, true, null, "portable"],
  ["unknown-schema", envWith(o => { o.schema = "republic-route/2"; }), null, false, "UNKNOWN_SCHEMA", null],
  ["unknown-ruleset", envWith(o => { o.route.ruleset = "future"; }), null, false, "UNKNOWN_RULESET", null],
  ["unknown-version", envWith(o => { o.route.version = "ch32-experiment-2"; }), null, false, "UNKNOWN_VERSION", null],
  ["bad-seed-zero", envWith(o => { o.route.seed = 0; }), null, false, "INVALID_SEED", null],
  ["bad-seed-string", envWith(o => { o.route.seed = "520219"; }), null, false, "INVALID_SEED", null],
  ["extra-route-key", envWith(o => { o.route.extra = 1; }), null, false, "ROUTE_METADATA_UNKNOWN", null],
  ["extra-envelope-field", envWith(o => { o.extra = 1; }), null, false, "ENVELOPE_UNKNOWN_FIELD", null],
  ["payload-v12", envWith(o => { o.payload = payWith(p => { p.v = 12; }); }), null, false, "PAYLOAD_VERSION_MISMATCH", null],
  ["payload-route-conflict", envWith(o => { o.payload = payWith(p => { p.route = { ruleset: "portable" }; }); }), null, false, "PAYLOAD_METADATA_CONFLICT", null],
  ["legacy-injected-metadata", payWith(p => { p.route = { ruleset: "portable" }; }), null, false, "LEGACY_METADATA_INJECTED", null],
  ["legacy-extra-key", payWith(p => { p.notes = "x"; }), null, false, "UNKNOWN_METADATA", null],
  ["legacy-where-portable-required", payload, { ruleset: "portable" }, false, "MISSING_ROUTE_METADATA", null],
  ["portable-where-legacy-required", env, { ruleset: "legacy" }, false, "RULESET_MISMATCH", null],
  ["expected-version-mismatch", env, { ruleset: "portable", version: "ch33-cache-1" }, false, "VERSION_MISMATCH", null],
  ["expected-seed-mismatch", env, { ruleset: "portable", version: "ch32-experiment-1", seed: 520220 }, false, "SEED_MISMATCH", null]
];
const script = "window.__ch38Cases=" + JSON.stringify(cases) + ";\nwindow.__ch38Payload=" + JSON.stringify(payload) + ";\n" +
  "window.__ch38Meta=" + JSON.stringify(meta) + ";\n" +
  "window.__ch38Router=(function(){const module={exports:{}};" + routerSrc + "\nreturn module.exports;})();\n" +
  "(function(){\n" +
  " const R=window.__ch38Router;\n" +
  " window.__ch38Result={cases:[],calls:{legacy:0,portable:0},activeUnchanged:true,backendRejectCalls:0};\n" +
  " const res=window.__ch38Result;\n" +
  " const router=R.createRouter({\n" +
  "  loadLegacy:p=>{res.calls.legacy++;return {backend:'legacy',exact:p===window.__ch38Payload,sha256:R.hash?R.hash(p):null};},\n" +
  "  loadPortable:(p,m)=>{res.calls.portable++;return {backend:'portable',exact:p===window.__ch38Payload,meta:m};}\n" +
  " });\n" +
  " const before=window.__ch38Payload;\n" +
  " for(const [id,text,expected,wantOk,wantCode,wantRoute] of window.__ch38Cases){\n" +
  "  const l0=res.calls.legacy,p0=res.calls.portable;\n" +
    " const o=router.open(text,expected===null?undefined:{expected});\n" +
  "  const delta=(res.calls.legacy-l0)+(res.calls.portable-p0);\n" +
  "  if(!wantOk)res.backendRejectCalls+=delta;\n" +
  "  const passed=!!o.ok===!!wantOk&&(wantOk?o.route===wantRoute:o.code===wantCode)&&(wantOk||delta===0)&&before===window.__ch38Payload;\n" +
  "  res.cases.push({id,passed,code:o.ok?null:o.code,route:o.ok?o.route:null});\n" +
  " }\n" +
  " const bad=router.open(window.__ch38Cases.find(c=>c[0]==='unknown-version')[1]);\n" +
  " const goodLegacy=router.open(before);\n" +
  " const env=window.__ch38Cases.find(c=>c[0]==='portable-explicit')[1];\n" +
  " const goodPortable=router.open(env,{expected:{ruleset:'portable',version:'ch32-experiment-1',seed:520219}});\n" +
  " res.validDispatch={legacyOk:goodLegacy.ok&&goodLegacy.route==='legacy',portableOk:goodPortable.ok&&goodPortable.route==='portable'&&goodPortable.seed===520219};\n" +
  " res.callsAfterValid={legacy:res.calls.legacy,portable:res.calls.portable};\n" +
  " res.activeUnchanged=before===window.__ch38Payload&&!bad.ok;\n" +
  " res.saveLegacyExact=router.save(window.__ch38Payload).text===window.__ch38Payload;\n" +
  " const wrapped=router.save(window.__ch38Payload,window.__ch38Meta);\n" +
  " res.savePortableRoundtrip=wrapped.ok&&router.open(wrapped.text).ok&&router.open(wrapped.text).payload===window.__ch38Payload;\n" +
  " res.routerSha256OnlyMarker=null;\n" +
  "})();";
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || chromium.executablePath(), args: ["--disable-gpu"] });
  try {
    const ctx = await browser.newContext({ offline: true, serviceWorkers: "block" });
    const p = await ctx.newPage();
    await p.setContent("<!doctype html><meta charset=\"utf-8\"><title>CH38 controls</title><body></body>");
    await p.addScriptTag({ content: script });
    const result = await p.evaluate(() => window.__ch38Result);
    await ctx.close();
    const failed = result.cases.filter(c => !c.passed);
    assert.equal(failed.length, 0, "browser router control failures: " + JSON.stringify(failed));
    assert.equal(result.backendRejectCalls, 0, "browser rejected metadata reached backend");
    assert(result.validDispatch.legacyOk && result.validDispatch.portableOk, "browser valid dispatch failed");
    assert(result.callsAfterValid.legacy === 2 && result.callsAfterValid.portable === 2, "browser backend call counts wrong");
    assert(result.activeUnchanged && result.saveLegacyExact && result.savePortableRoundtrip, "browser active/save checks failed");
    const out = { generatedAt: new Date().toISOString(), browser: browser.version(), runtime: process.version, platform: process.platform, arch: process.arch,
      routerLfSha256: hash(Buffer.from(routerSrc.replace(/\r\n/g, "\n"))), routerRawSha256: hash(Buffer.from(routerSrc)),
      cases: result.cases, caseCount: result.cases.length, passedCount: result.cases.length,
      backendRejectCalls: result.backendRejectCalls, validDispatch: result.validDispatch, callsAfterValid: result.callsAfterValid,
      activeUnchanged: result.activeUnchanged, saveLegacyExact: result.saveLegacyExact, savePortableRoundtrip: result.savePortableRoundtrip };
    fs.writeFileSync(path.join(root, "docs/ch38/browser-controls.json"), JSON.stringify(out, null, 1) + "\n");
    console.log(JSON.stringify({ cases: out.caseCount, passed: out.passedCount, browser: out.browser, backendRejectCalls: out.backendRejectCalls }));
  } finally { await browser.close().catch(() => {}); }
})().catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
