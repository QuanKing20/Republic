"use strict";
// COURTS-VISUAL-GALLERY — keep an owner-selection page reachable on this machine.
//
//   node tools/qa/art-director/serve.js [--dir=QA/screenshots/courts-visual] [--port=8642]
//
// The gallery is plain files, but a browser will not always load them from a `file://` path with the same result:
// relative links, fetch of the manifest and the studio's export all want an origin. This is a read-only static
// server for one folder, on the loopback address only, with no dependency and nothing outside the folder reachable.
// It is what keeps the page up after the shell that started it is gone: run it in the background and it stays.
//
//   $ node tools/qa/art-director/serve.js --port=8642
//   gallery        http://127.0.0.1:8642/gallery/index.html
//   labelled sheet http://127.0.0.1:8642/gallery/compare.html
//   reliability    http://127.0.0.1:8642/gallery/bench.html
//
// The folder served is the record's own folder, not the `gallery` subfolder: the contact sheet links to the captures
// beside the record, and a page whose images cannot be reached is not a page the owner can inspect.
//
// Loopback only, on purpose: an owner-selection page is evidence of an unfinished decision, and it is not published.

const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };

const TYPES = {
  ".html": "text/html; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2",
};

function main() {
  const dir = path.resolve(ROOT, arg("dir") || "QA/screenshots/courts-visual");
  const port = Number(arg("port") || 8642);
  if (!fs.existsSync(dir)) throw new Error("no such folder: " + dir);
  if (!fs.statSync(dir).isDirectory()) throw new Error("not a folder: " + dir);

  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || "/").split("?")[0]);
    // Resolve inside the served folder and refuse anything that escapes it: `..` is not a file here.
    const target = path.resolve(dir, "." + (url === "/" ? "/index.html" : url));
    if (!target.startsWith(dir + path.sep) && target !== dir) { res.writeHead(403).end("outside the folder"); return; }
    fs.readFile(target, (err, buf) => {
      if (err) { res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found: " + url); return; }
      res.writeHead(200, {
        "content-type": TYPES[path.extname(target).toLowerCase()] || "application/octet-stream",
        "content-length": buf.length, "cache-control": "no-store",
        "x-evidence-sha256": crypto.createHash("sha256").update(buf).digest("hex"),
      });
      res.end(buf);
    });
  });
  server.on("error", e => { console.error("could not listen on 127.0.0.1:" + port + ": " + e.message); process.exitCode = 1; });
  server.listen(port, "127.0.0.1", () => {
    const base = "http://127.0.0.1:" + port;
    const has = f => fs.existsSync(path.join(dir, f));
    // Pages live in `gallery/` beside the record; if the server was pointed at that folder itself, say so plainly.
    const at = has("gallery/index.html") ? "/gallery" : "";
    console.log("serving " + path.relative(ROOT, dir).split(path.sep).join("/") + " on " + base);
    if (has(at + "/index.html")) console.log("  gallery        " + base + at + "/index.html");
    if (has(at + "/compare.html")) console.log("  labelled sheet " + base + at + "/compare.html");
    if (has(at + "/bench.html")) console.log("  reliability    " + base + at + "/bench.html");
    console.log("loopback only; stop with Ctrl-C");
  });
  for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.close(() => process.exit(0)));
}

module.exports = { TYPES };
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; } }
