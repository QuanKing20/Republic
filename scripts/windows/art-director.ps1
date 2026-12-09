<#
.SYNOPSIS  Republic Art Director: one command for the whole review loop (session -> open -> import -> review).
.EXAMPLE   .\scripts\windows\art-director.ps1 -Action session
.EXAMPLE   .\scripts\windows\art-director.ps1 -Action session -Only Economy,Energy -Open
.EXAMPLE   .\scripts\windows\art-director.ps1 -Action import -Verdicts "$env:USERPROFILE\Downloads\verdicts.json"
.EXAMPLE   .\scripts\windows\art-director.ps1 -Action review
.NOTES  ASCII only on purpose (Windows PowerShell 5.1 reads files without a byte-order mark as ANSI). No ternary, no ?? and no && (PowerShell 7 only). Nothing here edits the game or uploads an image.
#>
param(
  [ValidateSet("session", "open", "import", "review")]
  [string]$Action = "session",
  [int]$Quarters = 6,
  [string]$Only = "",
  [string]$Verdicts = "",
  [switch]$Open
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $root
$studio = Join-Path $root "qa-report\art-director\session\index.html"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js was not found. Install the LTS version from https://nodejs.org, then run this again." -ForegroundColor Red
  exit 10
}
if (-not (Test-Path (Join-Path $root "node_modules\playwright"))) {
  Write-Host "Installing the browser test library into this folder only (one time, free)..." -ForegroundColor Yellow
  & npm install --no-save --no-audit --no-fund playwright
  if ($LASTEXITCODE -ne 0) { Write-Host "npm install failed (code $LASTEXITCODE)." -ForegroundColor Red; exit 11 }
}

if ($Action -eq "session") {
  Write-Host "Rendering the seven workspaces and the candidate directions. This takes a few minutes and changes nothing in the game." -ForegroundColor Yellow
  $nodeArgs = @("tools\qa\art-director\session.js", "--quarters=$Quarters")
  if ($Only -ne "") { $nodeArgs += "--only=$Only" }
  & node @nodeArgs
  if ($LASTEXITCODE -ne 0) { Write-Host "The session could not be built (code $LASTEXITCODE)." -ForegroundColor Red; exit 12 }
  Write-Host ""
  Write-Host "The comparison studio is ready:" -ForegroundColor Green
  Write-Host "  $studio"
  Write-Host "Answer with 1 / 2 / 3 / 0, then Save. The downloaded verdicts.json comes back here:"
  Write-Host "  .\scripts\windows\art-director.ps1 -Action import -Verdicts `"<path to verdicts.json>`""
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
