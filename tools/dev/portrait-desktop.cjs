"use strict";
// Starts the game from a source checkout: npm run dev. The new portraits are part of desktop-preview, so nothing is assembled first.
const path = require("node:path"), fs = require("node:fs");
const out = path.resolve(__dirname, "../../desktop-preview"), profile = path.join(out, "tools/runtime-profile");
async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--build-only") || args.includes("--verify-baseline");
  if (!only) return require(path.join(profile, "desktop.cjs")).launch(args);
  // Reading every listed file also proves that none is missing or changed.
  const { receipt, server } = require(path.join(profile, "launch.cjs")).start(out, { desktop: true, testPort: 31078 });
  server.close();
  const portraits = fs.readdirSync(path.join(out, "assets/portraits-new")).filter(f => f.endsWith(".webp")).length;
  console.log(JSON.stringify({ out, receipt, portraits }));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
