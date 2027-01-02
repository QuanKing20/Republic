"use strict";
// The two copies of the game were joined on 2027-01-02 (docs/JOINED-COPIES.md). These hold the join: one sound system, one look, and the rules of both sides.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), http = require("node:http");
const { newGame } = require("./desktop-hourly-harness.js");
const D = path.join(__dirname, "../desktop-preview"), read = f => fs.readFileSync(path.join(D, f), "utf8"), html = read("index.html");

test("there is one sound system and one look", () => {
  for (const f of ["score.js", "ambience.js", "folio.js", "decision-art.js", "crisis-art.js", "president-desk.js", "capitol.css", "gallery.css", "union.css", "civic.css", "floor.css"]) {
    assert.ok(!fs.existsSync(path.join(D, "src", f)), f); assert.ok(!html.includes("src/" + f), f); }
  assert.ok(html.includes("src/sound.js"));
  assert.ok(!fs.existsSync(path.join(D, "assets/chronicle")));
  for (const f of ["chamber-ambience", "election-orchestra", "ensemble", "title-orchestra"]) assert.ok(!fs.existsSync(path.join(D, "assets/audio", f + ".ogg")), f);
});
test("no page still calls a part that was left out", () => {
  for (const f of fs.readdirSync(path.join(D, "src")).filter(f => f.endsWith(".js")))
    assert.doesNotMatch(read("src/" + f), /\b(campaignAnswer|syncScore|toggleScore|toggleAmbience|toggleStreamMute|toggleNightTheme|prepareScoreTransition|fieldPlate|returnsPlate|sessionPrint|studioArt|Folio\.|CrisisArt|DecisionArt|PresidentDesk)\b/, f);
  for (const f of fs.readdirSync(path.join(D, "src")).filter(f => f.endsWith(".css"))) {
    assert.doesNotMatch(read("src/" + f), /assets\/chronicle/, f);
    assert.doesNotMatch(read("src/" + f), /"Republic (Serif|Sans)"/, f + ": the type is called Federalis now, so this text would fall back to another face"); }
});
test("the campaign rules of both copies are in the same race", () => {
  const { run } = newGame("OH", "D", 11);
  for (const f of ["electorate", "campaignReach", "campaignContact", "senateCoalition", "affordsAd", "congressionalDesk", "debateDesk", "studioView", "callDesk", "hearingDesk", "validSeatRosters", "blocsOf", "cdOpen", "officeWork"]) assert.equal(run("typeof " + f), "function", f);
  assert.equal(run('Object.keys(blocsOf("OH")).length>0'), true);
  for (const t of ["Campaign reach", "Statewide crossover", "Name recognition", "Voters you met"]) assert.equal(run(`CAMP_TERMS.includes(${JSON.stringify(t)})`), true, t);
  assert.equal(run('typeof DeskTools.bills+typeof RecordTools.install+typeof CivicTools.install'), "functionfunctionfunction");
});
test("a running copy can be asked and stopped under the new address and the old one", async () => {
  const { start } = require(path.join(D, "tools/runtime-profile/launch.cjs"));
  const g = start(D, { desktop: false, testPort: 30977 }); await g.listen();
  const ask = (p, o = {}) => new Promise((ok, no) => http.request({ host: "127.0.0.1", port: 30977, path: p, ...o }, r => { let b = ""; r.on("data", d => b += d); r.on("end", () => ok({ status: r.statusCode, body: b })); }).on("error", no).end());
  try {
    const a = JSON.parse((await ask("/__federalis/status")).body), b = JSON.parse((await ask("/__republic/status")).body);
    assert.equal(a.app, "federalis"); assert.equal(b.app, "republic"); assert.equal(a.build, b.build);
    assert.equal((await ask("/__republic/stop", { method: "POST" })).status, 403);
    assert.equal((await ask("/__republic/stop", { method: "POST", headers: { "x-republic-stop": "1" } })).status, 200);
  } finally { g.server.close(); }
});
test("the launcher stops a copy from before the rename by its own address", async () => {
  const { handleBusy } = require(path.join(D, "tools/runtime-profile/desktop.cjs")); let up = true; const asked = [];
  const out = await handleBusy("aaaaaaaa", { log() {}, wait: async () => {}, ask: async () => assert.fail("no question is needed"), stopOld: () => assert.fail("no force is needed"),
    probeFn: async (p, o) => { asked.push(p); if (!up) return null; if (p === "/__republic/status") return { status: 200, body: JSON.stringify({ app: "republic", build: "bbbbbbbb", stop: true }) };
      if (p === "/__republic/stop") { assert.equal(o.headers["x-republic-stop"], "1"); up = false; return { status: 200, body: "" }; } return { status: 404, body: "" }; } });
  assert.equal(out, "switched"); assert.ok(asked.includes("/__republic/stop"));
});
