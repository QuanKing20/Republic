<#
.SYNOPSIS  The one entry point behind every QA double-click launcher (the .cmd files in the QA folder). Works in Windows PowerShell 5.1 and PowerShell 7.
.PARAMETER Task  doctor | quick | full | long | fixes | props | perf | compare | dashboard | publish | status | test | bench | gpu
.PARAMETER Publish  After quick/full/long/fixes/perf, publish the report to the qa-results branch.
.PARAMETER Mode  For -Task publish: which report to publish (quick, full, long, perf). Default: the newest one.
.NOTES  ASCII only on purpose (Windows PowerShell 5.1 reads files without a byte-order mark as ANSI). No ternary, no ?? and no && (PowerShell 7 only).
        Never touches the portrait environment (portraits_ai) or the GPU jobs; QA lowers its own priority and worker count while they run.
#>
param(
  [ValidateSet("doctor","quick","full","long","fixes","props","perf","compare","dashboard","publish","status","test","changed","bench","gpu")][string]$Task = "quick",
  [string]$Mode = "",
  [switch]$Publish,
  [switch]$NoOpen,
  [int]$Jobs = 0
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $root

function Say([string]$text, [string]$color) { if ($color) { Write-Host $text -ForegroundColor $color } else { Write-Host $text } }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Say "Node.js was not found. Install the LTS version from https://nodejs.org, then double-click this again." "Red"
  exit 10
}

function Explain-Publish([int]$code) {
  switch ($code) {
    0 { Say "Published and verified on GitHub (branch qa-results)." "Green" }
    2 { Say "Publish could not start: the report folder was not found. Run QA first." "Yellow" }
    4 { Say "NOT published: this report is out of date. The game or the QA tools changed after it was made. Run QA again, then publish." "Yellow" }
    5 { Say "Pushed, but GitHub does not show the new report yet. Wait a minute and publish again; nothing was lost." "Yellow" }
    6 { Say "NOT published: could not push to GitHub. Check the internet connection and that you are signed in to GitHub. The report is still on this PC." "Yellow" }
    default { Say "Publishing failed with code $code. Details are in qa-report\publish-status.json." "Yellow" }
  }
}

function Publish-Report([string]$name) {
  $dir = Join-Path $root ("qa-report\" + $name)
  if (-not (Test-Path $dir)) { Say "There is no $name report yet. Run that QA first." "Yellow"; return 2 }
  node tools/qa/publish.js --dir="$dir" --name=$name | Out-Host
  $c = $LASTEXITCODE
  Explain-Publish $c
  return $c
}

$j = @()
if ($Jobs -gt 0) { $j = @("--jobs=$Jobs") }
$w = @()
if ($Jobs -gt 0) { $w = @("--workers=$Jobs") }
$code = 0
$report = ""

switch ($Task) {
  "doctor"    { node tools/qa/qa.js doctor --network; $code = $LASTEXITCODE }
  # Development tasks: how much of this machine a run may use, and what it costs. See docs/RESOURCES.md.
  "status"    { node tools/dev/plan.js; node tools/dev/gpu.js status; $code = $LASTEXITCODE }
  "test"      { node tools/dev/run.js test --cache @w; $code = $LASTEXITCODE }
  "changed"   { node tools/dev/run.js test --cache --changed @w; $code = $LASTEXITCODE }
  "bench"     { node tools/dev/bench.js --workers=4,8,15 --suite=all; $code = $LASTEXITCODE }
  "gpu"       { node tools/dev/gpu.js status; $code = $LASTEXITCODE }
  "quick"     { node tools/qa/qa.js quick @j; $code = $LASTEXITCODE; $report = "quick" }
  "full"      { node tools/qa/qa.js full @j; $code = $LASTEXITCODE; $report = "full" }
  "long"      { node tools/qa/qa.js long --resume @j; $code = $LASTEXITCODE; $report = "long" }
  "fixes"     { node tools/qa/qa.js fixes @j; $code = $LASTEXITCODE; $report = "full" }
  "props"     { node tools/qa/qa.js props --runs=30; $code = $LASTEXITCODE }
  "perf"      { node tools/qa/qa.js perf; $code = $LASTEXITCODE; $report = "perf" }
  "compare"   { node tools/qa/qa.js compare --remote; $code = $LASTEXITCODE }
  "dashboard" { node tools/qa/lab/dashboard.js --open; $code = $LASTEXITCODE }
  "publish"   {
    $name = $Mode
    if (-not $name) {
      $newest = Get-ChildItem (Join-Path $root "qa-report") -Directory -ErrorAction SilentlyContinue |
        Where-Object { Test-Path (Join-Path $_.FullName "report.json") } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
      if ($newest) { $name = $newest.Name }
    }
    if (-not $name) { Say "There is no report to publish yet. Run QA first." "Yellow"; exit 2 }
    Say "Publishing the $name report..."
    $code = Publish-Report $name
  }
}

if ($Publish -and $report) {
  $pubCode = Publish-Report $report
  if ($pubCode -ne 0 -and $code -eq 0) { $code = $pubCode }
}
if ($report -and -not $NoOpen) {
  $html = Join-Path $root ("qa-report\" + $report + "\report.html")
  if (Test-Path $html) { Start-Process $html }
}
exit $code
