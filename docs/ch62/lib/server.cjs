"use strict";
// Tiny local static server for real Chromium. Candidate builds are served as their own root
// (/index.html, /src/* from docs/ch62/candidate/<arm>), with /assets mapped to production assets.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), url = require("node:url");
const ROOT = path.resolve(__dirname, "../../..");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
function startServer(arm) {
  const candDir = path.join(ROOT, arm === "ct" ? "docs/ch60/candidate/ct" : `docs/ch62/candidate/${arm}`);
  if (!fs.existsSync(path.join(candDir, "index.html"))) throw Error("Candidate build missing for arm " + arm + "; run node docs/ch62/build.cjs");
  const server = http.createServer((req, res) => {
    try {
      const p = decodeURIComponent(url.parse(req.url).pathname);
      let file;
      if (p === "/" || p === "/index.html") file = path.join(candDir, "index.html");
      else if (p.startsWith("/src/")) file = path.join(candDir, p);
      else if (p.startsWith("/assets/")) file = path.join(ROOT, p);
      else { res.writeHead(404); res.end("not found"); return; }
      if (!path.resolve(file).startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end("forbidden"); return; }
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
      fs.createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(500); res.end(String(e && e.message || e)); }
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port, url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(r => server.close(r)) }));
  });
}
function startProductionServer() {
  const server = http.createServer((req, res) => {
    try {
      const p = decodeURIComponent(url.parse(req.url).pathname);
      let file;
      if (p === "/" || p === "/index.html") file = path.join(ROOT, "index.html");
      else if (p.startsWith("/src/") || p.startsWith("/assets/")) file = path.join(ROOT, p);
      else { res.writeHead(404); res.end("not found"); return; }
      if (!path.resolve(file).startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end("forbidden"); return; }
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
      fs.createReadStream(file).pipe(res);
    } catch (e) { res.writeHead(500); res.end(String(e && e.message || e)); }
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port, url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(r => server.close(r)) }));
  });
}
module.exports = { startServer, startProductionServer };
