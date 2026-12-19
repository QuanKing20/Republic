<#
.SYNOPSIS  Build the playable zip on THIS Windows PC and check it the way a player would use it (tools/qa/package-acceptance.js).
.PARAMETER Browsers  Comma list: msedge (the Edge that comes with Windows), chromium, firefox, webkit, chrome. Default: msedge,chromium.
.PARAMETER Compare   Optional: a report.json from another run (for example the Linux build); lists every packaged file whose bytes differ.
.NOTES  ASCII only on purpose (Windows PowerShell 5.1 reads files without a byte-order mark as ANSI). No ternary, no ?? and no && (PowerShell 7 only).
#>
param(
  [string]$Browsers = "msedge,chromium",
  [string]$Compare = ""
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $root
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js was not found. Install the LTS version from https://nodejs.org, then double-click this again." -ForegroundColor Red
  exit 10
}
if (-not (Test-Path (Join-Path $root "node_modules\playwright"))) {
  Write-Host "Installing the browser test library into this folder only (one time, free)..." -ForegroundColor Yellow
  & npm install --no-save --no-audit --no-fund playwright
  if ($LASTEXITCODE -ne 0) { Write-Host "npm install failed (code $LASTEXITCODE)." -ForegroundColor Red; exit 11 }
}
$need = @()
foreach ($b in ($Browsers -split ",")) { $b = $b.Trim(); if ($b -eq "chromium" -or $b -eq "firefox" -or $b -eq "webkit") { $need += $b } }
if ($need.Count -gt 0) {
  Write-Host ("Making sure these test browsers are installed: " + ($need -join ", ")) -ForegroundColor Yellow
  & npx playwright install @need
  if ($LASTEXITCODE -ne 0) { Write-Host "Browser install failed (code $LASTEXITCODE)." -ForegroundColor Red; exit 12 }
}
$argList = @("tools\qa\package-acceptance.js", "--build", "--os-extract", "--browsers=$Browsers", "--out=qa-report\package-acceptance")
if ($Compare -ne "") { $argList += "--compare=$Compare" }
& node @argList
$code = $LASTEXITCODE
if ($code -eq 0) { Write-Host "PASS: the zip a player gets builds, extracts, opens offline and keeps a save across a browser restart." -ForegroundColor Green }
else { Write-Host "NOT PASSED (exit code $code). Send qa-report\package-acceptance\report.json to the team." -ForegroundColor Yellow }
exit $code
