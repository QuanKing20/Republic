"use strict";
// Builds dist/ChamberV84-CH52/Game = V8.4 Game plus the default-off CH52 overlay. The V8.4 build is not modified.
const fs = require("fs"), path = require("path");
const src = path.resolve(process.argv[2] || "dist/ChamberV84/Game"), out = path.resolve(process.argv[3] || "dist/ChamberV84-CH52/Game");
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
for (const [f, t] of [["ch52.js", "chamber-ch52.js"], ["ch52.css", "chamber-ch52.css"]]) fs.copyFileSync(path.join(__dirname, f), path.join(out, "src", t));
let h = fs.readFileSync(path.join(out, "index.html"), "utf8");
const rep = (a, b) => { if (h.split(a).length !== 2) throw new Error("anchor " + a); h = h.replace(a, b); };
rep('<script src="src/main.js">', '<script src="src/chamber-ch52.js"></script>\n<script src="src/main.js">');
rep("</head>", '<link rel="stylesheet" href="src/chamber-ch52.css">\n</head>');
fs.writeFileSync(path.join(out, "index.html"), h);
console.log("built", out);
