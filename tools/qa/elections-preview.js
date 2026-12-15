"use strict";
// GRAPHICS RECOVERY 01 — Elections preview harness (development tool only).
//
//   node tools/qa/elections-preview.js [--port=8020] [--open]
//
// Serves the real game on loopback with a deterministic seed and one Elections design selected:
//   /preview/baseline?state=active | /preview/A | /preview/B | /preview/C
//   /preview/<variant>?state=open   (a citizen before filing)
// The shipped game is never modified on disk: a boot script is injected into the served HTML.
// It also serves the owner review gallery at / and the captured evidence under /screenshots/.
const fs = require("fs");
const http = require("http");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const EVIDENCE = path.resolve(process.env.EL_EVIDENCE || path.join(ROOT, "QA", "screenshots", "graphics-elections-refine"));
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const VARIANTS = ["baseline", "A", "B", "C"];
const STATE_NAMES = ["active", "open"];

function bootScript(variant, state) {
  return `
(function(){
  var variant=${JSON.stringify(variant)},state=${JSON.stringify(state)};
  window.__EL_FORCE_VARIANT__=variant==="baseline"?"base":variant;
  try{localStorage.removeItem("rpsSet");}catch(e){}
  var r0=render;render=function(){};
  if(state==="open"){
    newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"citizen"});
    G.intro=0;G.plat=["edu","hlt"];G.inbox=[];G.cap=4;
    for(var i=0;i<3;i++){tick(1);G.inbox=[];try{if(G.en&&!G.en.seen){G.en.seen=1}}catch(e){}}
    G.cap=4;try{fund();}catch(e){}try{if(G.cap>0)fund();}catch(e){}
    msg="";
  }else{
    newGame({st:"OH",pt:"D",sd:21,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});
    G.intro=0;G.plat=["edu","hlt"];G.inbox=[];
    setRun("seat");
    for(var q=0;q<5;q++){
      try{
        if(G.cap>0)fund();
        if(G.cap>0)fund();
        if(!HQ().pol&&G.cash>=hqQuote("pol",G.camp).hire+20)hqHire("pol",true);
        if(!HQ().mgr&&G.cash>=hqQuote("mgr",G.camp).hire+15)hqHire("mgr",true);
        if(G.cap>0&&G.cash>=adAmt(G.camp,1,"nat")+10)adBuy("rec",1);
        if(G.cap>0&&G.cash>=adAmt(G.camp,1,"nat")+10)fieldBuy(1);
        if(G.cap>0)outreach();
        if(G.cap>0)prepDebate();
      }catch(e){}
      if(q===2){try{var ts=endTargets();if(ts.length)askEnd(ts[0].id);}catch(e){}}
      G.inbox=[];try{tick(1);if(G.en&&!G.en.seen)G.en.seen=1;}catch(e){}
    }
    try{G.cap=4;fund();fund();msg="";}catch(e){}
  }
  PRO=null;HLP=0;MNU=0;tab="Elections";render=r0;render();window.__EL_READY__=true;
})();`;
}

function previewPage(variant, state) {
  const page = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  return page.replace("<head>", '<head>\n<base href="/game/">')
    .replace("</body>", `<script>${bootScript(variant, state)}</script>\n</body>`);
}

function serve(port = 8020) {
  const server = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end("read only\n"); return; }
    const u = new URL(req.url || "/", "http://127.0.0.1");
    const p = decodeURIComponent(u.pathname);
    if (p === "/" || p === "/gallery.html") {
      const f = path.join(EVIDENCE, "gallery.html");
      if (fs.existsSync(f)) return send(req, res, f);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(
        `<meta charset="utf-8"><title>Elections review</title><body style="font:16px system-ui;background:#111a24;color:#e7edf4;padding:30px"><h1>Elections review previews</h1><p>No gallery built yet. Live previews: ${VARIANTS.map(v => `<a style="color:#ecd08f" href="/preview/${v}">${v}</a>`).join(" · ")}</p></body>`);
      return;
    }
    if (p.startsWith("/screenshots/")) {
      const f = path.resolve(EVIDENCE, p.slice("/screenshots/".length));
      if (f.startsWith(EVIDENCE + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return send(req, res, f);
    }
    // Captured evidence and the review gallery are also served at the root so gallery.html can use same-folder paths.
    if (p !== "/" && !p.startsWith("/preview/") && !p.startsWith("/game/")) {
      const f = path.resolve(EVIDENCE, p.slice(1));
      if (f.startsWith(EVIDENCE + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) return send(req, res, f);
    }
    if (p.startsWith("/preview/")) {
      const bits = p.slice("/preview/".length).split("/");
      const variant = bits[0], state = STATE_NAMES.includes(u.searchParams.get("state")) ? u.searchParams.get("state") : "active";
      if (VARIANTS.includes(variant)) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
        return res.end(req.method === "HEAD" ? undefined : previewPage(variant, state));
      }
    }
    if (p.startsWith("/game/")) {
      const rel = p.slice("/game/".length);
      if (/^(index\.html|src\/[A-Za-z0-9_.-]+\.(js|css)|assets\/(scenes|portraits)\/[A-Za-z0-9_.-]+(\.webp|\.js|\.json))$/.test(rel)) {
        return send(req, res, path.join(ROOT, rel), { "cache-control": "no-store" });
      }
    }
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found\n");
  });
  server.listen(port, "127.0.0.1", () => console.log(`ELECTIONS REVIEW: http://127.0.0.1:${server.address().port}/`));
  return server;
}
function send(req, res, file, extra = {}) {
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404).end("not found\n"); return; }
    res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", ...extra });
    res.end(req.method === "HEAD" ? undefined : body);
  });
}

if (require.main === module) {
  const portArg = process.argv.find(x => x.startsWith("--port="));
  const port = portArg ? Number(portArg.split("=")[1]) : 8020;
  serve(port);
}
module.exports = { serve, VARIANTS, STATE_NAMES, bootScript };
