#!/usr/bin/env bash
set -euo pipefail

browser=${1:?expected chromium, firefox or webkit}
case "$browser" in chromium|firefox|webkit) ;; *) exit 2 ;; esac
mode=${2:-probe}
case "$mode" in probe|fallback) ;; *) exit 2 ;; esac
started=$SECONDS
npm install --no-save --no-audit --no-fund playwright@1.65.2
cli=./node_modules/.bin/playwright
echo "PLAYWRIGHT_NPM_SECONDS=$((SECONDS - started)) IMAGE=${ImageOS:-unknown}/${ImageVersion:-unknown} KERNEL=$(uname -r)"

probe_browser() {
  timeout 30s node - "$browser" <<'NODE'
const assert = require("node:assert/strict");
const engine = process.argv[2];
(async () => {
  const browser = await require("playwright")[engine].launch({ timeout: 15000 });
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas id="probe" width="16" height="16"></canvas>');
    await page.evaluate(() => {
      const context = document.querySelector("canvas").getContext("2d");
      context.fillText("CI", 0, 10);
    });
    assert.ok((await page.screenshot()).length > 0);
    console.log("PLAYWRIGHT_BROWSER", engine, browser.version());
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
NODE
}

if [[ "$mode" == probe ]] && "$cli" install-deps --dry-run "$browser"; then
  install_started=$SECONDS
  if "$cli" install "$browser" && probe_browser; then
    echo "PLAYWRIGHT_SETUP mode=preinstalled browser=$browser browser_seconds=$((SECONDS - install_started)) total_seconds=$((SECONDS - started))"
    exit 0
  fi
fi

install_started=$SECONDS
"$cli" install --with-deps "$browser"
probe_browser
echo "PLAYWRIGHT_SETUP mode=fallback browser=$browser browser_seconds=$((SECONDS - install_started)) total_seconds=$((SECONDS - started))"
