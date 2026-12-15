"use strict";
// GRAPHICS RECOVERY 07 — election-night interactive preview server (development tool only).
//
//   node tools/qa/election-night-preview.js [--port=8030] [--open]
//
// Serves the real game on loopback with a real simulated night loaded from a saved career state:
//   /preview/baseline?scenario=house-win&step=final&pause=1
//   /preview/A?scenario=house-win          (live count, autoplay as shipped)
//   /preview/B?scenario=primary-loss
//   scenario: seat-win, seat-loss, house-win, house-loss, gov-win, senate-win,
//             pres-win, pres-loss, primary-loss, uncontested, no-data
//   step: 0..N reporting batch, or final. pause=1 disables the timer and transitions for stills.
// The shipped game is not modified on disk: the boot script is injected into the served HTML.
// / also serves the captured comparison gallery when it has been built.
const fs = require("fs");
const http = require("http");
const path = require("path");
const ROOT = path.resolve(process.env.EN_GAME_ROOT || path.join(__dirname, "..", ".."));
const EVIDENCE = path.resolve(process.env.EN_EVIDENCE || path.join(ROOT, "QA", "screenshots", "election-night-1215"));
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };
const VARIANTS = ["baseline", "A", "B"];
const SCENARIOS = {
  "seat-win": { key: "seatWin", label: "State legislative seat — win" },
  "seat-loss": { key: "seatLoss", label: "State legislative seat — defeat" },
  "house-win": { key: "houseWin", label: "U.S. House — win (three-way)" },
  "house-loss": { key: "houseLoss", label: "U.S. House — defeat" },
  "gov-win": { key: "govWin", label: "Governor — win" },
  "senate-win": { key: "senateWin", label: "U.S. Senate — win" },
  "pres-win": { key: "presWin", label: "President — win" },
  "pres-loss": { key: "presLoss", label: "President — defeat" },
  "primary-loss": { key: "primaryLoss", label: "Lost primary — not on the November ballot" },
  "uncontested": { key: "uncontestedNomination", label: "Unopposed nomination -> general" },
  "no-data": { key: "noData", label: "No election-night result" }
};
let cache = null;
function allFixtures() {
  if (cache) return cache;
  const { discover } = require("./election-night-fixtures.js");
  const found = discover();
  cache = {};
  for (const slug of Object.keys(SCENARIOS)) {
    const f = found[SCENARIOS[slug].key];
    if (!f) throw Error("Fixture not produced by simulation: " + SCENARIOS[slug].key);
    cache[slug] = { label: SCENARIOS[slug].label, info: f.info || null, seed: f.seed || null, state: f.state || null,
      office: f.office || null, effort: f.effort || null, save: f.save };
  }
  return cache;
}
function bootScript(variant, scenario, step, pause) {
  const m = SCENARIOS[scenario] || SCENARIOS["house-win"];
  const sc = SCENARIOS[scenario] ? scenario : "house-win";
  return `
(function(){
  var variant=${JSON.stringify(variant)}, scenario=${JSON.stringify(sc)}, step=${JSON.stringify(step == null ? "" : String(step))}, pause=${pause ? 1 : 0};
  window.__NIGHT_VARIANT__=variant==="baseline"?"base":variant;
  try{localStorage.removeItem("rpsSet");}catch(e){}
  fetch("/api/fixture/"+encodeURIComponent(scenario)).then(function(r){ if(!r.ok) throw Error("fixture "+r.status); return r.text(); }).then(function(txt){
    var r0=render; render=function(){};
    try{
      if(pause){ ST.rm=1; try{stApply();}catch(e){} }
      var ok=loadText(txt);
      if(!ok) throw Error("loadText rejected fixture");
      if(G.en){ G.en.seen=0;
        if(step==="final"||step==="99") G.en.t=99;
        else if(step!==""){ var n=Number(step); if(Number.isFinite(n)) G.en.t=Math.max(0,Math.min(n,(G.en.fr||[]).length)); }
      }
      tab="Elections"; PRO=null; HLP=0; MNU=0; MN.on=0;
    } finally { render=r0; }
    render();
    if(pause && typeof ENT!=="undefined" && ENT){ try{clearInterval(ENT);}catch(e){} }
    window.__EN_READY__=true;
  }).catch(function(e){ window.__EN_ERROR__=String((e&&e.message)||e); console.error(e); });
})();`;
}
function previewPage(variant, scenario, step, pause) {
  const page = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  return page.replace("<head>", '<head>\n<base href="/game/">')
    .replace("</body>", `<script>${bootScript(variant, scenario, step, pause)}</script>\n</body>`);
}
function send(req, res, file, extra = {}) {
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found\n"); return; }
    res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", ...extra });
    res.end(req.method === "HEAD" ? undefined : body);
  });
}
function serve(port = 8030) {
  const server = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end("read only\n"); return; }
    const u = new URL(req.url || "/", "http://127.0.0.1");
    const p = decodeURIComponent(u.pathname);
    if (p === "/" || p === "/gallery.html") {
      const f = path.join(EVIDENCE, "gallery.html");
      if (fs.existsSync(f)) return send(req, res, f);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        `<meta charset="utf-8"><title>Election night review</title><body style="font:16px system-ui;background:#111a24;color:#e7edf4;padding:30px"><h1>Election night previews</h1><p>Live previews: ${VARIANTS.map(v => `<a style="color:#ecd08f" href="/preview/${v}?scenario=house-win">${v}</a>`).join(" · ")}</p><p>Other scenarios: ${Object.keys(SCENARIOS).map(s => `<a style="color:#9fc4ea" href="/preview/A?scenario=${s}">${s}</a>`).join(" · ")}</p></body>`);
      return;
    }
    if (p.startsWith("/api/fixture/")) {
      const slug = p.slice("/api/fixture/".length);
      try {
        const data = allFixtures();
        if (!Object.hasOwn(data, slug)) { res.writeHead(404).end("not found\n"); return; }
        res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
        res.end(req.method === "HEAD" ? undefined : data[slug].save);
      } catch (e) { res.writeHead(500, { "content-type": "text/plain" }).end(String(e.stack || e)); }
      return;
    }
    if (p === "/api/scenarios") {
      try {
        const data = allFixtures();
        const out = Object.fromEntries(Object.entries(data).map(([slug, d]) => [slug, { label: d.label, info: d.info }]));
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
        res.end(req.method === "HEAD" ? undefined : JSON.stringify(out));
      } catch (e) { res.writeHead(500, { "content-type": "text/plain" }).end(String(e.stack || e)); }
      return;
    }
    if (p === "/play.html") {
      const wanted = u.searchParams.get("variant");
      const variant = VARIANTS.includes(wanted) ? wanted : "A";
      const scenario = u.searchParams.get("scenario") && SCENARIOS[u.searchParams.get("scenario")] ? u.searchParams.get("scenario") : "house-win";
      const step = u.searchParams.get("step");
      const pause = u.searchParams.get("pause") === "1";
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
      res.end(req.method === "HEAD" ? undefined : previewPage(variant, scenario, step, pause));
      return;
    }
    if (p.startsWith("/preview/")) {
      const variant = p.slice("/preview/".length).split("/")[0];
      const scenario = u.searchParams.get("scenario") && SCENARIOS[u.searchParams.get("scenario")] ? u.searchParams.get("scenario") : "house-win";
      const step = u.searchParams.get("step");
      const pause = u.searchParams.get("pause") === "1";
      if (VARIANTS.includes(variant)) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
        res.end(req.method === "HEAD" ? undefined : previewPage(variant, scenario, step, pause));
        return;
      }
    }
    if (p.startsWith("/game/")) {
      const rel = p.slice("/game/".length);
      if (/^(index\.html|src\/[A-Za-z0-9_.-]+\.(js|css)|assets\/(scenes|portraits)\/[A-Za-z0-9_.-]+(\.webp|\.js|\.json))$/.test(rel)) {
        return send(req, res, path.join(ROOT, rel), { "cache-control": "no-store" });
      }
    }
    if (p.startsWith("/screenshots/")) {
      const f = path.resolve(EVIDENCE, p.slice("/screenshots/".length));
      if (f.startsWith(EVIDENCE + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return send(req, res, f);
    }
    if (p !== "/" && !p.startsWith("/preview/") && !p.startsWith("/game/") && !p.startsWith("/api/")) {
      const f = path.resolve(EVIDENCE, p.slice(1));
      if (f.startsWith(EVIDENCE + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return send(req, res, f);
    }
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found\n");
  });
  server.listen(port, "127.0.0.1", () => console.log(`ELECTION NIGHT REVIEW: http://127.0.0.1:${server.address().port}/`));
  return server;
}
if (require.main === module) {
  const portArg = process.argv.find(x => x.startsWith("--port="));
  const port = portArg ? Number(portArg.split("=")[1]) : 8030;
  serve(port);
}
module.exports = { serve, VARIANTS, SCENARIOS, bootScript, allFixtures };
