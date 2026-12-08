#!/usr/bin/env bash
set -euo pipefail

browser=${1:?expected chromium, firefox or webkit}
case "$browser" in chromium|firefox|webkit) ;; *) exit 2 ;; esac
mode=${2:-probe}
case "$mode" in probe|cache|fallback) ;; *) exit 2 ;; esac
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

install_locked_fonts() {
  [[ "$browser" == chromium ]] || return 1
  [[ "$(dpkg --print-architecture)" == amd64 ]] || return 1
  grep -qx 'VERSION_CODENAME=noble' /etc/os-release || return 1
  local lock="$PWD/tools/ci/playwright-noble-chromium-fonts.sha256"
  local cache="${PLAYWRIGHT_FONT_CACHE:-}"
  [[ "$cache" == /* && ! -L "$cache" ]] || return 1
  local hash relative file expected temp name version installed plan action
  local failed=0 download
  local -a packages=() downloads=()
  local -A locked_names=()
  mkdir -p "$cache" || return 1
  while read -r hash relative; do
    file="$cache/${relative##*/}"
    packages+=("$file")
    expected="$hash  $file"
    if [[ -e "$file" || -L "$file" ]]; then
      if [[ ! -f "$file" || -L "$file" ]] || ! sha256sum -c --status <<< "$expected"; then
        echo "PLAYWRIGHT_FONT_CACHE rejected invalid package: ${relative##*/}"
        failed=1
      fi
      continue
    fi
    (
      temp=$(mktemp "$cache/.download.XXXXXX") || exit 1
      trap 'rm -f -- "$temp"' EXIT
      curl --proto '=https' --fail --silent --show-error --connect-timeout 5 --max-time 15 \
        --output "$temp" "https://archive.ubuntu.com/ubuntu/$relative" &&
      sha256sum -c --status <<< "$hash  $temp" &&
      mv -- "$temp" "$file"
    ) &
    downloads+=("$!")
  done < "$lock"
  for download in "${downloads[@]}"; do
    wait "$download" || failed=1
  done
  [[ "$failed" == 0 && "${#packages[@]}" == 9 ]] || return 1
  for file in "${packages[@]}"; do
    name=$(dpkg-deb -f "$file" Package) || return 1
    version=$(dpkg-deb -f "$file" Version) || return 1
    installed=$(dpkg-query -W -f='${Version}' "$name" 2>/dev/null) || installed=
    if [[ -n "$installed" ]] && dpkg --compare-versions "$installed" gt "$version"; then
      echo "PLAYWRIGHT_FONT_CACHE refused downgrade: $name"
      return 1
    fi
    locked_names["$name"]=1
  done
  plan=$(LC_ALL=C apt-get -s --no-remove --no-install-recommends install "${packages[@]}") || return 1
  while read -r action name _; do
    case "$action" in
      Remv) return 1 ;;
      Inst)
        [[ -n "${locked_names[${name%%:*}]:-}" ]] || return 1
        ;;
    esac
  done <<< "$plan"
  sudo dpkg --install "${packages[@]}" || return 1
  "$cli" install-deps --dry-run "$browser"
}

setup_path=preinstalled
if [[ "$mode" != fallback ]] && ! "$cli" install-deps --dry-run "$browser"; then
  setup_path=
  if [[ "$mode" == cache ]] && install_locked_fonts; then
    setup_path=pinned-fonts
  fi
fi

if [[ "$mode" != fallback && -n "$setup_path" ]]; then
  install_started=$SECONDS
  if "$cli" install "$browser" && probe_browser; then
    echo "PLAYWRIGHT_SETUP mode=$setup_path browser=$browser browser_seconds=$((SECONDS - install_started)) total_seconds=$((SECONDS - started))"
    exit 0
  fi
fi

install_started=$SECONDS
echo "PLAYWRIGHT_FALLBACK starting the original dependency installation"
"$cli" install --with-deps "$browser"
probe_browser
echo "PLAYWRIGHT_SETUP mode=fallback browser=$browser browser_seconds=$((SECONDS - install_started)) total_seconds=$((SECONDS - started))"
