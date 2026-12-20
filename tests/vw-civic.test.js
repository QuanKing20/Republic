// Elections, Office and Press visual overhaul: the hero helpers and the scoped stylesheet.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8");
test("stylesheet is attached last by scenes.js and scoped to the three screens", () => {
  assert.match(read("src/scenes.js"), /data-vw-civic[\s\S]*src\/vw-civic\.css|src\/vw-civic\.css[\s\S]*data-vw-civic/);
  assert.doesNotMatch(read("index.html"), /vw-civic/, "index.html is pinned by the V7/V8 manifests");
  const css = read("src/vw-civic.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = css.split("}").map(b => b.split("{")[0].trim()).filter(Boolean).filter(s => !s.startsWith("@"));
  for (const sel of selectors) for (const part of sel.split(",")) {
    const p = part.trim();
    assert.ok(/data-screen=|\.hq-facts|\.editorial-hero\[data-k="(hq|press)"\]|\.cdc|\.view\[data-screen/.test(p) || /^\.(hq-facts|map-legend)/.test(p) || p.startsWith(".shell .editorial-hero[data-k"), "unscoped selector: " + p);
  }
});
test("Press hero draws a procedural newsprint plate, not the trading-floor painting", () => {
  const src = read("src/scenes.js");
  assert.match(src, /function pressPlateH\(/);
  assert.match(src, /kind==="press"&&title\?pressPlateH\(\)/);
  assert.doesNotMatch(read("src/scenes.js").match(/function sceneH[\s\S]*?\n}\n/)[0], /news-room/);
});
test("Campaign hero shows facts from live state and Elections map has a legend", () => {
  assert.match(read("src/scenes.js"), /function hqFactsH\(/);
  assert.doesNotMatch(read("src/hq.js"), /map-legend/, "hq.js is pinned by the CH68 manifest");
  assert.match(read("src/vw-civic.css"), /Republican Democratic/);
});
