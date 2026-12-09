<#
.SYNOPSIS  Republic Art Director: one command for the whole review loop (session -> open -> import -> review).
.EXAMPLE   .\scripts\windows\art-director.ps1 -Action session
.EXAMPLE   .\scripts\windows\art-director.ps1 -Action session -Only Economy,Energy -Open
.EXAMPLE   .\scripts\windows\art-director.cmd -Action import -Verdicts "$env:USERPROFILE\Downloads\verdicts.json"
.EXAMPLE   .\scripts\windows\art-director.ps1 -Action review
.NOTES  ASCII only on purpose (Windows PowerShell 5.1 reads files without a byte-order mark as ANSI). No ternary, no ?? and no && (PowerShell 7 only). Nothing here edits the game or uploads an image.
#>
param(
  [ValidateSet("check", "session", "gallery", "prototypes", "open", "import", "review")]
  [string]$Action = "session",
  [int]$Quarters = 6,
  [string]$Only = "",
  [string]$Verdicts = "",
  [ValidateSet("session", "executive", "executive-v1")]
  [string]$Pack = "session",
  [switch]$Open
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $root
# Two packs share one studio engine: the seven-workspace stylesheet session, and the Executive structural pack.
$packsRoot = Join-Path $root "qa-report/art-director/packs/executive"
$latestPack = $null
if (Test-Path $packsRoot) {
  $latestPack = Get-ChildItem $packsRoot -Directory | Where-Object { $_.Name -match "^v[0-9]+$" } |
    Sort-Object { [int]($_.Name.Substring(1)) } | Select-Object -Last 1
}
$packDir = "session"
if ($Pack -eq "executive-v1") { $packDir = "packs/executive/v1" }
elseif ($Pack -eq "executive") { if ($latestPack) { $packDir = "packs/executive/" + $latestPack.Name } else { $packDir = "pack-executive" } }
$studio = Join-Path $root ("qa-report/art-director/" + $packDir + "/index.html")

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js was not found. Install the LTS version from https://nodejs.org, then run this again." -ForegroundColor Red
  exit 10
}
# npm on Windows is npm.cmd. Calling `npm` resolves to npm.ps1, which the default execution policy blocks.
$npmCmd = (Get-Command npm.cmd -ErrorAction SilentlyContinue)
$hasBrowser = Test-Path (Join-Path $root "node_modules\playwright")

if ($Action -eq "check") {
  Write-Host "Republic Art Director - environment check" -ForegroundColor Cyan
  Write-Host ("  node:            " + (& node --version))
  Write-Host ("  npm.cmd:         " + $(if ($npmCmd) { $npmCmd.Source } else { "NOT FOUND (install Node.js LTS)" }))
  Write-Host ("  playwright:      " + $(if ($hasBrowser) { "installed in this folder" } else { "not installed yet (the launcher installs it once)" }))
  Write-Host ("  policy (this run): " + (Get-ExecutionPolicy))
  Write-Host ("  policy (machine):  " + (Get-ExecutionPolicy -Scope LocalMachine) + " - a .ps1 is refused under Restricted, which is why the .cmd wrapper bypasses it")
  Write-Host ("  studio page:     " + $studio + " (" + $(if (Test-Path $studio) { "built" } else { "not built yet" }) + ")")
  Write-Host ""
  Write-Host "Single command for the owner (double-click also works):"
  Write-Host ("  " + (Join-Path $PSScriptRoot "art-director.cmd"))
  exit 0
}

if (-not $hasBrowser) {
  Write-Host "Installing the browser test library into this folder only (one time, free)..." -ForegroundColor Yellow
  if (-not $npmCmd) { Write-Host "npm.cmd was not found. Install the LTS version of Node.js from https://nodejs.org, then run this again." -ForegroundColor Red; exit 11 }
  & $npmCmd.Source install --no-save --no-audit --no-fund playwright
  if ($LASTEXITCODE -ne 0) { Write-Host "npm install failed (code $LASTEXITCODE)." -ForegroundColor Red; exit 11 }
}

if ($Action -eq "session") {
  Write-Host "Rendering the seven workspaces and the candidate directions. This takes a few minutes and changes nothing in the game." -ForegroundColor Yellow
  $nodeArgs = @("tools\qa\art-director\session.js", "--quarters=$Quarters")
  if ($Only -ne "") { $nodeArgs += "--only=$Only" }
  & node @nodeArgs
  if ($LASTEXITCODE -ne 0) { Write-Host "The session could not be built (code $LASTEXITCODE)." -ForegroundColor Red; exit 12 }
  # A session can look complete and still be useless (a candidate that changed nothing, a repeated pair). Check it
  # before the owner spends attention on it.
  & node tools/qa/art-director/verify-session.js
  if ($LASTEXITCODE -ne 0) { Write-Host "The built session failed its own check (identical or repeated comparisons). Do not answer it; report the output." -ForegroundColor Red; exit 16 }
  Write-Host ""
  Write-Host "The comparison studio is ready:" -ForegroundColor Green
  Write-Host "  $studio"
  Write-Host "Answer with 1 / 2 / 3 / 0, then Save. The downloaded verdicts.json comes back here:"
  Write-Host ("  " + (Join-Path $PSScriptRoot "art-director.cmd") + " -Action import -Verdicts " + [char]34 + "<path to gallery-verdicts.json>" + [char]34)
  if ($Open) { Start-Process $studio }
  exit 0
}

if ($Action -eq "gallery" -or $Action -eq "prototypes") {
  Write-Host "Rendering every Executive direction from the same state, at two desktop widths, into a new immutable gallery version. Nothing in the game changes." -ForegroundColor Yellow
  & node tools/qa/art-director/gallery.js
  if ($LASTEXITCODE -ne 0) { Write-Host "The prototype pack was rejected by its own checks (near-duplicate, inaccessible or broken control). Do not answer it; report the output." -ForegroundColor Red; exit 17 }
  & node tools/qa/art-director/verify-gallery.js
  if ($LASTEXITCODE -ne 0) { Write-Host "The pack failed its page/functional check (blindness, copies, or a control that does not move the model)." -ForegroundColor Red; exit 18 }
  Write-Host ""
  Write-Host "The Executive design gallery is ready:" -ForegroundColor Green
  Write-Host ("  " + $studio)
  Write-Host "Shortlist as many designs as you like, add notes if you want, then Save and hand the file back:"
  Write-Host ("  " + (Join-Path $PSScriptRoot "art-director.cmd") + " -Action import -Verdicts " + [char]34 + "<path to gallery-verdicts.json>" + [char]34)
  if ($Open) { Start-Process $studio }
  exit 0
}

if ($Action -eq "open") {
  if (-not (Test-Path $studio)) {
    Write-Host "No session has been built yet. Run -Action session first." -ForegroundColor Red
    exit 13
  }
  Start-Process $studio
  exit 0
}

if ($Action -eq "import") {
  if ($Verdicts -eq "") {
    Write-Host "Give the downloaded file, for example -Verdicts `"$env:USERPROFILE\Downloads\verdicts.json`"." -ForegroundColor Red
    exit 14
  }
  if (-not (Test-Path $Verdicts)) { Write-Host "That file does not exist: $Verdicts" -ForegroundColor Red; exit 15 }
  & node tools\qa\art-director\review.js "--import=$Verdicts"
  exit $LASTEXITCODE
}

Write-Host "Learning from every recorded verdict and reporting what the evidence can and cannot support." -ForegroundColor Yellow
& node tools\qa\art-director\review.js --train
exit $LASTEXITCODE
