"use strict";
const comparisonRoot = require("../tools/qa/historical-chamber.cjs").historicalRoot();
// CHAMBER 18: checkout-independent source-integrity guard, pinned source attributes, V7 preservation and CH19 scoped integration.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = comparisonRoot;
const integrity = require("../tools/qa/source-integrity");
const CH19 = "b0e8203a6519f23cc7668857ae49bd101a2be53a";
const CH22 = "055c5c4ba0ca571cbecc894db7a48113a9994a49";
const V7 = "e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b";

test("V8 source integrity validates LF and complete CRLF checkouts of every pinned V7/V8 source", () => {
  for (const [f, entry] of Object.entries(integrity.manifest.files)) {
    const raw = fs.readFileSync(path.join(root, f));
    const actual = integrity.verify(raw, entry, f);
    const lf = integrity.canonicalLf(raw, f);
    const crlf = integrity.toCrlf(lf);
    assert.equal(actual.sha256, entry.lfSha256, f + " working-tree canonical LF hash");
    assert.equal(actual.gitBlob, entry.gitBlob, f + " working-tree Git blob");
    assert.equal(integrity.verify(lf, entry, f).sha256, entry.lfSha256, f + " LF checkout");
    const crlfResult = integrity.verify(crlf, entry, f);
    assert.equal(crlfResult.sha256, entry.lfSha256, f + " CRLF checkout canonicalizes to the LF hash");
    assert.equal(crlfResult.gitBlob, entry.gitBlob, f + " CRLF checkout canonicalizes to the LF Git blob");
    assert.equal(crlfResult.eol, "crlf", f + " CRLF form detected");
    assert.equal(integrity.sha256(crlf), entry.crlfSha256, f + " recorded CRLF raw hash");
    assert.notEqual(integrity.sha256(lf), integrity.sha256(crlf), f + " raw byte hashes differ by checkout EOL");
  }
});

test("V8 source-integrity manifest records the exact upstream pins and the three minimal CH19 hook deltas", () => {
  const unchanged = {
    "src/lg-paper.css": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/screens.js": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/ui3.css": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f",
    "src/ui4.css": "7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f"
  };
  const hooked = {
    "src/ui.js": "b675aec7032612cf0b556a493f6968b900bec7fa08ca6c45f999a2a70a2dbaeb",
    "src/menu.js": "9b8c248a37e6af19445a84ba1c5eebfc7ef25b0e24316a1e0d1202ac9a9f129c",
    "index.html": "5f6b8d061deaafc5d0d6210e15a1717cfe9dcc642154466827e2d4b983fd6825"
  };
  const natview = ["src/natview.js", "src/natview.css"];
  assert.deepEqual(Object.keys(integrity.manifest.files).sort(), [...Object.keys(unchanged), ...Object.keys(hooked), ...natview].sort());
  for (const [f, commit] of Object.entries(unchanged)) {
    assert.equal(integrity.manifest.files[f].upstream.commit, commit, f + " upstream commit pin");
    assert.equal(integrity.manifest.files[f].v7, undefined, f + " must not carry a hook delta");
  }
  for (const [f, v7sha] of Object.entries(hooked)) {
    const entry = integrity.manifest.files[f];
    assert.equal(entry.upstream.base, V7, f + " V7 base recorded");
    assert.equal(entry.upstream.ch19, CH19, f + " CH19 commit recorded");
    assert.equal(entry.v7.lfSha256, v7sha, f + " exact V7 base LF hash recorded");
    assert.equal(entry.v7.gitBlob.length, 40, f + " V7 base Git blob recorded");
  }
  {
    const css = integrity.manifest.files["src/natview.css"];
    assert.equal(css.upstream.base, CH22, "natview.css records CH22 base");
    assert.equal(css.ch22.gitBlob, "a3440f401b5c64fa463dd1ab0639ccc85c9a28a8", "natview.css preserves exact CH22 blob");
    assert.equal(css.ch22.lfSha256, "432ab2840b384d786c9dcaed3059044cb3a42abc41882dd3b5318ad0bec90dc6", "natview.css preserves exact CH22 LF hash");
    assert.equal(css.ch22.upstream.commit, CH22, "natview.css CH22 upstream commit pin");
    assert.equal(css.ch22.upstream.pr, 309, "natview.css CH22 PR pin");
    assert.equal(css.ch19.gitBlob, "8af96b90f968c86e1eee0db0a641430d3322258d", "natview.css preserves exact CH19 blob");
    assert.equal(css.ch19.lfSha256, "3fb70c03de30cfd3aa0039893e09c3f74a48f5453bd7084f933b4b5d3a9247b6", "natview.css preserves exact CH19 LF hash");
    assert.equal(css.ch19.upstream.commit, CH19, "natview.css CH19 upstream commit pin");
    assert.equal(css.ch19.upstream.pr, 306, "natview.css CH19 PR pin");
    assert.equal(css.v7, undefined, "natview.css carries no V7 hook delta");
    const js = integrity.manifest.files["src/natview.js"];
    assert.equal(js.upstream.base, CH22, "natview.js records CH22 base");
    assert.equal(js.ch22.gitBlob, "6d4cbdd02906e24fb6c0242707b468421f5d3f58", "natview.js preserves exact CH22 blob");
    assert.equal(js.ch22.lfSha256, "c06ddb6aabb89eb4a688797f5ddfbfe2f6caeec9f0951cfe1e82dc63cdb945d7", "natview.js preserves exact CH22 LF hash");
    assert.equal(js.ch22.upstream.commit, CH22, "natview.js CH22 upstream commit pin");
    assert.equal(js.ch22.upstream.pr, 309, "natview.js CH22 PR pin");
    assert.equal(js.ch19.gitBlob, "4e1d373fc3d12232049da15f178201e170369972", "natview.js preserves exact CH19 blob");
    assert.equal(js.ch19.lfSha256, "539e4ab5e28eaab0f82ada47e1347adc230feb78e7c0a588f7e04b3665368d84", "natview.js preserves exact CH19 LF hash");
    assert.equal(js.ch19.upstream.commit, CH19, "natview.js CH19 upstream commit pin");
  }
  assert.equal(integrity.manifest.ch19Integration.commit, CH19);
  assert.equal(integrity.manifest.ch19Integration.pr, 306);
  assert.equal(integrity.manifest.ch19Integration.releaseMarker, false);
  assert.equal(integrity.manifest.ch19Integration.a11yFix.file, "src/natview.js");
  assert.equal(integrity.manifest.ch19Integration.a11yFix.defects.length, 2);
  assert.equal(integrity.manifest.ch19Integration.cssScopeFix.file, "src/natview.css");
  assert.equal(integrity.manifest.ch19Integration.cssScopeFix.preserved.gitBlob, "8af96b90f968c86e1eee0db0a641430d3322258d");
  assert.equal(integrity.manifest.ch19Integration.themeCompatibilityFix.file, "tools/qa/comparison-v8/chamber-foundation.css");
  assert.equal(integrity.manifest.ch19Integration.ch22Integration.commit, CH22);
  assert.equal(integrity.manifest.ch19Integration.ch22Integration.pr, 309);
  assert.equal(integrity.manifest.ch19Integration.ch22Integration.releaseMarker, false);
  assert.equal(integrity.manifest.ch19Integration.ch22Integration.preserved["src/natview.js"].gitBlob, "6d4cbdd02906e24fb6c0242707b468421f5d3f58");
  assert.equal(integrity.manifest.ch19Integration.ch22Integration.preserved["src/natview.css"].gitBlob, "a3440f401b5c64fa463dd1ab0639ccc85c9a28a8");
  const build = fs.readFileSync(path.join(root, "tools/qa/comparison-v7/build.py"), "utf8");
  for (const commit of Object.values(unchanged)) assert.ok(build.includes("'" + commit + "'"), "V7 build pin " + commit);
  assert.ok(build.includes("b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461"), "V7 menu upstream pin recorded in the preserved V7 build");
});

test("V8 CH19 changes only the recorded hooks relative to the pinned V7 base in ui.js, menu.js and index.html", () => {
  const V7_UI_LINE = " const V={Office:vOf,Stories:vSt,State:vO,Economy:vEc,Justice:vJust,Energy:vEnergy,Legislature:vL,People:vP,Draft:vD,Laws:vLaws,Elections:vE,News:vN,Executive:vX,Courts:vCt,History:vHist};";
  const text = f => integrity.canonicalLf(fs.readFileSync(path.join(root, f)), f).toString("utf8");
  const checkBase = (f, reversed) => {
    const lf = Buffer.from(reversed, "utf8");
    assert.equal(integrity.sha256(lf), integrity.manifest.files[f].v7.lfSha256, f + " reversed hooks must equal the exact V7 LF hash");
    assert.equal(integrity.gitBlob(lf), integrity.manifest.files[f].v7.gitBlob, f + " reversed hooks must equal the exact V7 Git blob");
  };

  let ui = text("src/ui.js").split("\n");
  const uiHooks = ui.filter(l => l.includes("const nv_=(t,f)=>"));
  assert.equal(uiHooks.length, 1, "ui.js has exactly one CH19 dispatch line");
  const uiIdx = ui.indexOf(uiHooks[0]);
  ui[uiIdx] = V7_UI_LINE;
  checkBase("src/ui.js", ui.join("\n"));

  let menu = text("src/menu.js").split("\n");
  const natRows = menu.filter(l => l.includes('setRow("National screens (preview)"'));
  assert.equal(natRows.length, 1, "menu.js has exactly one CH19 Settings row");
  menu = menu.filter(l => !l.includes('setRow("National screens (preview)"'));
  let menuText = menu.join("\n");
  assert.equal(menuText.split("ex2:0,lg:0,nat:0};").length, 2, "one ST.nat default");
  menuText = menuText.replace("ex2:0,lg:0,nat:0};", "ex2:0,lg:0};");
  const guard = 'if(typeof natOn==="function"&&natOn(tab))return"";';
  assert.equal(menuText.split(guard).length, 2, "one natOn banner guard");
  menuText = menuText.replace(guard, "");
  checkBase("src/menu.js", menuText);

  let html = text("index.html").split("\n");
  const natCss = html.filter(l => l === '<link rel="stylesheet" href="src/natview.css">');
  const natJs = html.filter(l => l === '<script src="src/natview.js"></script>');
  assert.equal(natCss.length, 1, "index.html has exactly one natview.css link");
  assert.equal(natJs.length, 1, "index.html has exactly one natview.js script");
  html = html.filter(l => l !== natCss[0] && l !== natJs[0]);
  checkBase("index.html", html.join("\n"));

  // CH19 natview.js: one accessible-name fix over the exact transferred CH19 blob.
  const natOld = 'aria-label="${esc(NVM[k][0]+": "+NVM[k][2](v)+(rk?", "+nvOrd(rk.hi)+" highest of "+rk.n:"")+". Show on the map")}"><span class="nv-ml">${esc(NVM[k][0])}</span><b>${esc(NVM[k][2](v))}</b><span class="nv-mr">';
  const natNew = 'aria-label="${esc(NVM[k][0]+" "+NVM[k][2](v)+(rk? " "+nvOrd(rk.hi)+" highest of "+rk.n:"")+". Show on the map")}"><span class="nv-ml">${esc(NVM[k][0])}</span> <b>${esc(NVM[k][2](v))}</b> <span class="nv-mr">';
  const nat = text("src/natview.js");
  assert.equal(nat.split(natNew).length, 2, "natview.js has exactly one metric-row accessibility fix");
  assert.equal(nat.split('aria-label="${esc(id+" "+sh(id)+" · "+sn(id))}"').length, 2, "natview.js has exactly one tile accessibility fix");
  assert.equal(nat.split('</text> <text class="nv-tv').length, 2, "natview.js tile whitespace separation present");
  const natBase = Buffer.from(nat.replace(natNew, natOld)
    .replace('aria-label="${esc(id+" "+sh(id)+" · "+sn(id))}" onclick="selSt(\'${id}\')"', 'aria-label="${esc(sn(id)+": "+sh(id))}" onclick="selSt(\'${id}\')"')
    .replace('</text> <text class="nv-tv', '</text><text class="nv-tv'), "utf8");
  const ch22 = integrity.manifest.files["src/natview.js"].ch22;
  assert.equal(integrity.sha256(natBase), ch22.lfSha256, "natview.js reversed fix equals exact CH22 LF hash");
  assert.equal(integrity.gitBlob(natBase), ch22.gitBlob, "natview.js reversed fix equals exact CH22 Git blob");

  // CH19 natview.css: the .nv-b bar selectors are scoped under .nvr; reverse to the exact CH19 blob.
  const natCssText = text("src/natview.css");
  assert.equal(natCssText.split(".nvr .nv-b{").length, 2, "natview.css scopes the bar selector under .nvr");
  assert.equal(natCssText.split(".nvr .nv-b i{").length, 2, "natview.css scopes the bar fill selector under .nvr");
  assert.equal(/(^|[},])\s*\.nv-b(?![a-zA-Z0-9_-])/.test(natCssText), false, "natview.css has no global .nv-b selector");
  const cssBase = Buffer.from(natCssText.replace(".nvr .nv-b{", ".nv-b{").replace(".nvr .nv-b i{", ".nv-b i{"), "utf8");
  const ch22Css = integrity.manifest.files["src/natview.css"].ch22;
  assert.equal(integrity.sha256(cssBase), ch22Css.lfSha256, "natview.css reversed scope fix equals exact CH22 LF hash");
  assert.equal(integrity.gitBlob(cssBase), ch22Css.gitBlob, "natview.css reversed scope fix equals exact CH22 Git blob");
});

test("V8 pinned source files carry -text attributes so fresh Windows and Linux checkouts preserve the LF blob", () => {
  const lines = fs.readFileSync(path.join(root, ".gitattributes"), "utf8").split(/\r?\n/).map(line => line.trim());
  for (const f of Object.keys(integrity.manifest.files)) {
    assert.ok(lines.includes(f + " -text"), f + " must be pinned -text in .gitattributes");
  }
});

test("V8 source integrity rejects changed content, mixed endings, lone CR, invalid UTF-8 and wrong Git blobs", () => {
  const file = "src/lg-paper.css", entry = integrity.manifest.files[file];
  const canonical = integrity.canonicalLf(fs.readFileSync(path.join(root, file)), file);
  const text = canonical.toString("utf8");
  assert.throws(() => integrity.verify(Buffer.from(text.replace("\n", "\r\n"), "utf8"), entry, file), /mixed line endings/);
  assert.throws(() => integrity.verify(Buffer.from(text.replace("\n", "\r"), "utf8"), entry, file), /lone carriage return/);
  assert.throws(() => integrity.verify(Buffer.from([0xff, 0xfe, 0x00]), entry, file), /not valid UTF-8/);
  assert.throws(() => integrity.verify(Buffer.concat([canonical, Buffer.from("/* tampered */\n")]), entry, file), /SHA-256 mismatch/);
  for (const [f, e] of Object.entries(integrity.manifest.files)) {
    const base = Buffer.from(integrity.canonicalLf(fs.readFileSync(path.join(root, f)), f));
    const tampered = Buffer.from(base);
    tampered[0] ^= 1;
    assert.throws(() => integrity.verify(tampered, e, f), /SHA-256 mismatch/, f + " one-byte content change must fail");
    assert.throws(() => integrity.verify(base, { ...e, gitBlob: "0".repeat(40) }, f), /Git blob SHA-1 mismatch/, f + " wrong blob pin must fail");
  }
});
