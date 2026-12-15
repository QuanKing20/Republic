"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { newGame } = require("./harness.js");
const { runToNight } = require("../tools/qa/election-night-fixtures.js");
const f1 = v => Number(v).toFixed(1);
function setVariant(g, v) { if (v == null) delete g.ctx.__NIGHT_VARIANT__; else g.ctx.__NIGHT_VARIANT__ = v; }
function text(html) { return String(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "); }
function noBad(html, label) {
  assert.doesNotMatch(String(html), /undefined|NaN|\[object Object\]/, label + " must not render undefined/NaN");
}
function controlsOk(html, variant) {
  assert.match(html, /role="dialog"/);
  assert.match(html, /aria-modal="true"/);
  assert.match(html, /aria-label="Election night"/);
  const described = html.match(/aria-describedby="([^"]+)"/);
  assert.ok(described, variant + " has aria-describedby");
  assert.ok(html.includes('id="' + described[1] + '"'), variant + " describedby points at a real heading");
  assert.match(html, /role="progressbar"[^>]*aria-valuenow="\d+"/);
  assert.match(html, /id="election-step"[^>]*onclick="electionReportStep\(\)"/);
  assert.match(html, /id="election-skip"[^>]*onclick="enSkip\(\)"/);
  assert.match(html, />Next report</);
  assert.match(html, />Skip to results</);
}
function closeOk(html, variant) {
  assert.match(html, /class="[^"]*broadcast-result[^"]*"/, variant + " keeps the result container");
  assert.match(html, /class="[^"]*broadcast-result[\s\S]*?onclick="enClose\(\)"[\s\S]*?>Continue</, variant + " Continue sits in the result container");
  assert.doesNotMatch(html, /id="election-step"/);
  assert.doesNotMatch(html, /id="election-skip"/);
}

test("default nightH is delegated unchanged and preview variants do not mutate the stored night", () => {
  const r = runToNight(1, "OH", "D", "seat", "strong");
  const g = r.g;
  // Baseline: the same real fixture in a harness context that does not load nightview.
  const plain = newGame("OH", "D", 1, ["nightview"]);
  plain.run("render=function(){};loadText(" + JSON.stringify(r.g.run("saveText()")) + ")");
  const base = plain.run("nightH()");
  assert.match(g.run("nightH.toString()"), /nightViewH/, "the harness loads the nightview wrapper");
  assert.equal(g.run("nightH()"), base, "harness-loaded default output is identical to the shipped renderer");
  setVariant(g, "base");
  assert.equal(g.run("nightH()"), base, "explicit base preview still delegates");
  const before = g.run("JSON.stringify(G.en)");
  setVariant(g, "A");
  const a = g.run("nightH()");
  setVariant(g, "B");
  const b = g.run("nightH()");
  assert.equal(g.run("JSON.stringify(G.en)"), before, "rendering A or B must not change G.en");
  assert.notEqual(a, b, "A and B are genuinely different presentations");
  assert.equal(g.run("nightH()").length > 1000, true);
  setVariant(g, null);
  assert.equal(g.run("nightH()"), base, "removing the variant restores the original output exactly");
});

test("A is a live broadcast with real candidates, reporting, controls and a results graphic", () => {
  const r = runToNight(1, "OH", "D", "ush", "strong");
  const g = r.g; setVariant(g, "A");
  const html = g.run("nightH()");
  noBad(html, "A counting");
  controlsOk(html, "A");
  assert.match(html, /data-night-variant="A"/);
  assert.match(html, /Republic Election Desk/);
  assert.match(html, /Precincts reporting/);
  assert.match(html, /LIVE/);
  const en = g.run("JSON.parse(JSON.stringify(G.en))");
  assert.ok(html.includes("Tester"), "shows the real player candidate");
  assert.ok(html.includes("Stan Pruitt"), "shows the real Republican candidate");
  assert.ok(html.includes("Pat Nguyen"), "shows the real independent candidate");
  assert.ok(html.includes("The vote-share trend") || html.includes("Vote shares are plotted"), "trend placeholder before reports");
  // a real reporting batch
  g.run("G.en.t=3;render=function(){}");
  const mid = g.run("nightH()");
  noBad(mid, "A mid count");
  const f = en.fr[2];
  assert.match(mid, new RegExp('aria-valuenow="' + Math.round(f.pct) + '"'));
  assert.ok(mid.includes(f.note));
  assert.ok(mid.includes(f1(f.D) + "%"), "shows the actual reported Democratic share");
  assert.ok(mid.includes("Vote comparison"));
  assert.ok(mid.includes("nva-chart-svg"), "draws an actual vote-share trend");
  // real Next report control advances by one, then skip reaches the final result
  g.run("electionReportStep()");
  assert.equal(g.run("G.en.t"), 4);
  g.run("enSkip()");
  const fin = g.run("nightH()");
  noBad(fin, "A final");
  closeOk(fin, "A");
  assert.ok(fin.includes(en.w + " wins"));
  assert.ok(fin.includes("FINAL"));
  assert.ok(text(fin).includes("You won this race."));
  assert.ok(fin.includes(en.cons.slice(0, 40)) || text(fin).includes(en.cons.slice(0, 40)));
  assert.match(fin, /National and other results/);
  assert.match(fin, /Political outcome/);
  g.run("enClose()");
  assert.equal(g.run("nightH()"), "");
});

test("B is a results dossier with victory, performance, consequences and career context", () => {
  const r = runToNight(1, "OH", "D", "seat", "strong");
  const g = r.g; setVariant(g, "B");
  const html = g.run("nightH()");
  noBad(html, "B counting");
  controlsOk(html, "B");
  assert.match(html, /data-night-variant="B"/);
  assert.match(html, /Political Results Dossier/);
  assert.match(html, /Reporting ledger/);
  assert.match(html, /Count at this stage/);
  assert.doesNotMatch(html, /usmap|scene-paint|Republic Election Desk/, "dossier uses no map, scene or broadcast masthead");
  const en = g.run("JSON.parse(JSON.stringify(G.en))");
  assert.ok(html.includes("Jerome Thatcher"));
  g.run("G.en.t=2;render=function(){}");
  const mid = g.run("nightH()");
  noBad(mid, "B mid count");
  assert.ok(mid.includes(en.fr[0].note), "ledger replays real batch notes");
  assert.ok(mid.includes(en.fr[1].note));
  g.run("enSkip()");
  const fin = g.run("nightH()");
  noBad(fin, "B final");
  closeOk(fin, "B");
  assert.ok(fin.includes("Tester wins"));
  assert.match(fin, /Victory/);
  assert.ok(text(fin).includes("You won this race."));
  assert.match(fin, /Electoral performance/);
  assert.match(fin, /Political consequences and record/);
  assert.ok(fin.includes("Your final share"));
  assert.ok(fin.includes(f1(en.myShare) + "%"));
  assert.ok(fin.includes("Enacted laws on record"));
  assert.ok(fin.includes("State Representative"));
  assert.ok(fin.includes("Elected: legislative seat, 2028"), "shows the real career record");
  assert.ok(fin.includes("National and other results"));
  assert.ok(fin.includes("Last published poll"));
  g.run("enClose()");
  assert.equal(g.run("nightH()"), "");
});

test("defeat, lost primary and uncontested nomination use the real result state", () => {
  const loss = runToNight(2, "OH", "D", "seat", "none");
  assert.equal(loss.info.playerPrimary, false, "fixture had no primary contest");
  const g = loss.g; setVariant(g, "B");
  g.run("G.en.t=99;render=function(){}");
  const lh = g.run("nightH()");
  noBad(lh, "defeat");
  assert.match(lh, /Defeat/);
  assert.ok(lh.includes("Ingrid Barlow wins"));
  assert.ok(text(lh).includes("You lost this race."));
  assert.ok(lh.includes(loss.en.cons.slice(0, 30)) || text(lh).includes(loss.en.cons.slice(0, 30)));
  assert.match(lh, /Election defeats on record/);
  g.run("enClose()");

  const prim = runToNight(4, "OH", "D", "pres", "none");
  assert.equal(prim.info.playerPrimary, true, "fixture really contested a primary");
  assert.equal(prim.info.myShare, null, "player was not on the November ballot");
  const pg = prim.g; setVariant(pg, "B");
  pg.run("G.en.t=99;render=function(){}");
  const ph = pg.run("nightH()");
  noBad(ph, "primary defeat");
  assert.match(ph, /Primary defeat/);
  assert.match(ph, /Eliminated in the primary/);
  assert.ok(text(ph).includes("were not on the November ballot"));
  assert.doesNotMatch(ph, /Your final share was/, "no fabricated November vote share");
  assert.ok(ph.includes(prim.en.cons.slice(0, 30)) || text(ph).includes(prim.en.cons.slice(0, 30)));
  pg.run("G.en.t=3;render=function(){}");
  setVariant(pg, "A");
  const pA = pg.run("nightH()");
  noBad(pA, "primary defeat broadcast");
  assert.match(pA, /eliminated in the primary/i);
  assert.match(pA, /Skip to results/);
  pg.run("enSkip()");
  const pAf = pg.run("nightH()");
  noBad(pAf, "primary defeat broadcast final");
  assert.match(pAf, /eliminated in the primary/i);
  closeOk(pAf, "A");
  pg.run("enClose()");

  const unc = runToNight(1, "OH", "D", "seat", "modest");
  assert.equal(unc.info.playerPrimary, false, "the real run had an unopposed nomination");
  assert.equal(unc.info.mine, true);
  const ug = unc.g; setVariant(ug, "A");
  const uh = ug.run("nightH()");
  noBad(uh, "uncontested nomination");
  assert.ok(uh.includes("Tester") && uh.includes("Jerome Thatcher"), "the general election is real and contested");
  setVariant(ug, "B");
  const ub = ug.run("nightH()");
  noBad(ub, "uncontested nomination dossier");
  assert.ok(ub.includes("Tester") && ub.includes("Jerome Thatcher"));
});

test("other offices render with their real titles and outcomes", () => {
  const cases = [
    [1, "VT", "D", "gov", "strong", "Governor", /Victory/],
    [1, "OH", "D", "uss", "strong", "U.S. Senate", /Victory/],
    [1, "OH", "D", "ush", "strong", "U.S. House", /Victory/],
    [2, "OH", "D", "seat", "none", "State legislative seat", /Defeat/]
  ];
  for (const [seed, st, pt, office, effort, title, verdict] of cases) {
    const r = runToNight(seed, st, pt, office, effort);
    assert.ok(r && r.en, office + " fixture exists");
    const g = r.g;
    g.run("G.en.t=99;render=function(){}");
    setVariant(g, "A");
    const a = g.run("nightH()");
    noBad(a, office + " A");
    assert.ok(a.includes(title), office + " A title");
    assert.ok(a.includes(r.en.w + " wins"), office + " A winner");
    assert.doesNotMatch(a, /usmap/, office + " non-presidential A must not show a presidential map");
    setVariant(g, "B");
    const b = g.run("nightH()");
    noBad(b, office + " B");
    assert.ok(b.includes(title), office + " B title");
    assert.match(b, verdict);
    assert.ok(b.includes(r.en.w + " wins"));
  }
});

test("presidential night shows real electoral votes, called states, map in A and dossier tables in B", () => {
  const r = runToNight(1, "OH", "D", "pres", "strong");
  const en = r.en;
  assert.equal(en.k, "pres");
  const g = r.g; setVariant(g, "A");
  const a0 = g.run("nightH()");
  noBad(a0, "pres A start");
  controlsOk(a0, "A");
  assert.match(a0, /class="usmap/, "A shows the real US map");
  assert.match(a0, /270 to win/);
  assert.match(a0, /States reporting/);
  assert.match(a0, /presidential race/i);
  g.run("G.en.t=5;render=function(){}");
  const a5 = g.run("nightH()");
  noBad(a5, "pres A mid");
  assert.match(a5, /Latest state calls/);
  assert.match(a5, /Closest called states/);
  const frameIds = en.fr[4].ids.slice(-3);
  for (const id of frameIds) assert.ok(a5.includes(g.run("sn(" + JSON.stringify(id) + ")")), "called state " + id + " is shown");
  assert.ok(a5.includes(String(en.fr[4].ev.D)), "shows the actual Democratic electoral vote count");
  g.run("enSkip()");
  const af = g.run("nightH()");
  noBad(af, "pres A final");
  closeOk(af, "A");
  assert.ok(af.includes(en.w + " wins"));
  assert.ok(af.includes("National popular vote"));
  assert.ok(af.includes(en.close[0]));
  assert.ok(af.includes(String(en.ev.D)));
  assert.ok(af.includes("FINAL"));

  const bg = g; bg.run("G.en.seen=0;G.en.t=0;render=function(){}"); setVariant(bg, "B");
  const b0 = bg.run("nightH()");
  noBad(b0, "pres B start");
  controlsOk(b0, "B");
  assert.doesNotMatch(b0, /usmap/);
  bg.run("G.en.t=5;render=function(){}");
  const b5 = bg.run("nightH()");
  noBad(b5, "pres B mid");
  assert.match(b5, /state calls reported so far/i);
  assert.match(b5, /Showing the latest 6 of 30 state calls reported so far/);
  assert.match(b5, /Electoral votes called/);
  bg.run("enSkip()");
  const bf = bg.run("nightH()");
  noBad(bf, "pres B final");
  closeOk(bf, "B");
  assert.match(bf, /Electoral performance/);
  assert.match(bf, /Final electoral and popular vote/);
  assert.ok(bf.includes(en.close[0]));
  assert.ok(bf.includes(String(en.ev.D)));
  assert.ok(bf.includes(f1(en.myShare) + "%"));
});

test("minimal, missing and no-data night fixtures do not crash or fabricate", () => {
  const g = newGame("OH", "D", 42); g.run("render=function(){}");
  setVariant(g, "A");
  g.run('G.en={k:"leg",title:"House election",w:"Taylor",fr:[],t:1,sum:[["Other result","Details"]]}');
  const a = g.run("nightH()");
  noBad(a, "minimal A");
  assert.ok(a.includes("Taylor wins"));
  assert.ok(a.includes("Other result"));
  closeOk(a, "A");
  setVariant(g, "B");
  const b = g.run("nightH()");
  noBad(b, "minimal B");
  assert.ok(b.includes("Taylor wins"));
  closeOk(b, "B");
  assert.doesNotMatch(b, /Your final share/);
  assert.doesNotMatch(a, /Vote comparison/, "no fabricated candidate rows without candidate data");

  g.run('G.en={yr:2028,fr:[],t:0,sum:[]}');
  const a2 = g.run("nightH()");
  const b2 = g.run("nightH()");
  noBad(a2, "missing-fields A"); noBad(b2, "missing-fields B");
  assert.match(a2, /Result recorded/);
  assert.match(b2, /Result recorded/);

  g.run('G.en={yr:2028,fr:[],sum:[],seen:0,t:0,none:1}');
  setVariant(g, "A"); assert.equal(g.run("nightH()"), "", "no-data night renders nothing");
  setVariant(g, "B"); assert.equal(g.run("nightH()"), "");
  assert.equal(g.run("nightH()"), "");
  g.run('G.en={yr:2028,fr:[],sum:[],seen:1,t:0}');
  assert.equal(g.run("nightH()"), "", "a closed night renders nothing");
});

test("names and result text are escaped in both presentations", () => {
  const g = runToNight(1, "OH", "D", "seat", "strong").g;
  const saved = g.run("JSON.stringify(G.en)");
  g.run(`(()=>{G.en.title='<img src=x onerror="window.x=1">';G.en.w='<b>X</b>';G.en.D='<script>window.y=1</script>';G.en.cons='<i>unsafe</i>';G.en.t=99;})()`);
  for (const v of ["A", "B"]) {
    setVariant(g, v);
    const h = g.run("nightH()");
    assert.doesNotMatch(h, /<img src=x|<script>window\.y|<i>unsafe<\/i>/, v + " escapes injected markup");
    assert.ok(h.includes("&lt;img src=x"), v + " keeps escaped title visible");
    assert.ok(h.includes("&lt;b&gt;X&lt;/b&gt; wins"), v + " escapes the winner name");
  }
  g.run("G.en=" + saved);
});

test("nightview is registered in the test harness at the game's load position", () => {
  const har = fs.readFileSync(path.join(__dirname, "..", "tests", "harness.js"), "utf8");
  const order = JSON.parse("[" + har.match(/ORDER = \[([^\]]*)\]/)[1] + "]");
  assert.ok(order.includes("nightview"), "harness ORDER includes nightview");
  assert.equal(order.indexOf("nightview"), order.indexOf("hq") + 1, "nightview follows hq.js as in index.html");
  const g = newGame("OH", "D", 42);
  assert.match(g.run("nightH.toString()"), /nightViewH/, "harness-loaded game exposes the real wrapper");
  g.run("render=function(){}");
  g.run('G.en={k:"leg",title:"Harness check",w:"Taylor",fr:[],t:1,sum:[]}');
  g.ctx.__NIGHT_VARIANT__ = "A";
  const a = g.run("nightH()");
  assert.match(a, /data-night-variant="A"/, "opt-in A renders through the harness");
  g.ctx.__NIGHT_VARIANT__ = "B";
  assert.match(g.run("nightH()"), /data-night-variant="B"/, "opt-in B renders through the harness");
  delete g.ctx.__NIGHT_VARIANT__;
  assert.notEqual(g.run("nightH()"), a, "default delegates to the shipped renderer");
});

test("review gallery generator and output keep controls on static allowlisted local paths", () => {
  const gen = fs.readFileSync(path.join(__dirname, "..", "tools", "qa", "election-night-review.js"), "utf8");
  const galleryPath = path.join(__dirname, "..", "QA", "screenshots", "election-night-1215", "gallery.html");
  assert.ok(fs.existsSync(galleryPath), "generated gallery exists");
  const gallery = fs.readFileSync(galleryPath, "utf8");
  assert.doesNotMatch(gallery, /<script\b/i, "gallery has no inline script");
  assert.doesNotMatch(gallery, /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b/, "gallery uses no HTML injection sink");
  assert.doesNotMatch(gallery, /javascript:/i, "gallery uses no script URLs");
  const form = gallery.match(/<form id="liveform"[\s\S]*?<\/form>/);
  assert.ok(form, "gallery has the live preview form");
  assert.match(form[0], /action="play\.html"/, "form action is the local player path");
  assert.match(form[0], /method="get"/);
  assert.match(form[0], /target="liveframe"/);
  assert.match(form[0], /<input type="hidden" name="pause" value="1">/);
  const selectNames = [...form[0].matchAll(/<select id="([^"]+)" name="([^"]+)"/g)].map(m => m[1] + ":" + m[2]);
  assert.deepEqual(selectNames, ["variant:variant", "scenario:scenario", "step:step"]);
  const iframe = gallery.match(/<iframe[^>]*id="liveframe"[^>]*>/);
  assert.ok(iframe, "gallery has the live preview iframe");
  assert.match(iframe[0], /name="liveframe"/);
  assert.match(iframe[0], /src="play\.html\?variant=A&amp;scenario=house-win"/);
  assert.match(gen, /const variantOptions = \[\["A", "A · Premium broadcast"\], \["B", "B · Results dossier"\], \["baseline", "Default \(shipped\)"\]\]/);
  assert.match(gen, /scenarioOptions\.some\(\(\[k\]\) => !\/\^\[a-z0-9-\]\+\$\/\.test\(k\)\)/);
  const writer = gen.slice(gen.indexOf("function writeGallery"), gen.indexOf("// ---------- main ----------"));
  assert.doesNotMatch(writer, /v\.value|s\.value|st\.value|getElementById\(['"]liveframe/, "generator does not interpolate raw DOM values or write the frame source");
});

test("preview server reflects no request text into its served HTML", async () => {
  const preview = require("../tools/qa/election-night-preview.js");
  const server = preview.serve(0);
  try {
    await new Promise((resolve, reject) => {
      if (server.listening) return resolve();
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const base = "http://127.0.0.1:" + server.address().port;
    const get = url => new Promise((resolve, reject) => {
      http.get(url, res => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", d => { body += d; });
        res.on("end", () => resolve({ status: res.statusCode, body }));
      }).on("error", reject);
    });
    const safe = await get(base + "/play.html?variant=B&scenario=pres-win&step=final&pause=1");
    const attack = await get(base + "/play.html?variant=%3Cscript%3E&scenario=%3Cimg%20src=x%3E&step=%3C%2Fscript%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E");
    assert.equal(safe.status, 200);
    assert.equal(attack.status, 200);
    assert.equal(attack.body, safe.body, "served preview HTML is constant and contains no request text");
    assert.doesNotMatch(attack.body, /alert\(1\)|<img src=x|<script>alert/, "request text is not written into the page");
    assert.match(safe.body, /URLSearchParams\(location\.search\)/, "the constant boot script reads the URL at runtime");
    assert.match(safe.body, /allowedVariant=\["baseline","A","B"\]/, "the runtime variant allowlist is embedded as a constant");
    const pathPreview = await get(base + "/preview/A?scenario=%3Cscript%3E&step=%3C%2Fscript%3E");
    assert.equal(pathPreview.status, 200);
    assert.equal(pathPreview.body, safe.body, "path preview serves the same constant boot page");
    const missing = await get(base + "/preview/not-a-variant");
    assert.equal(missing.status, 404, "unknown preview paths stay rejected");
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
