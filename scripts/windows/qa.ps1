<#
.SYNOPSIS  One command for every QA pass. Opens the HTML report when finished.
.PARAMETER Publish  After the run, publish the report (REPORT.md, report.json, screenshots) to the "qa-results" branch on GitHub so ChatGPT and Claude can read it. Needs git push rights; uses no other service.
.PARAMETER Mode  quick (about 15 s) | pr (what GitHub runs on a pull request) | full (about 6 min, with browser checks) | long (an hour or more) | gui (browser checks only) | tests (npm test)
.EXAMPLE   .\scripts\windows\qa.ps1 quick
.EXAMPLE   .\scripts\windows\qa.ps1 full -Jobs 8
.EXAMPLE   .\scripts\windows\qa.ps1 full -Publish     (one command: run everything, then publish the results)
#>
param([ValidateSet("quick","pr","full","long","gui","tests","verify")][string]$Mode = "quick", [int]$Jobs = 0, [switch]$NoOpen, [switch]$Publish)
$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $root
$j = @(); if ($Jobs -gt 0) { $j = @("--jobs=$Jobs") }
switch ($Mode) {
  "tests" { npm test; exit $LASTEXITCODE }
  "pr"    { node --test tests/qa-diag.test.js; if ($LASTEXITCODE) { exit $LASTEXITCODE }; node tools/qa/qa.js quick @j }
  "gui"   { node tools/qa/qa.js gui }
  default { node tools/qa/qa.js $Mode @j }
}
$code = $LASTEXITCODE
$sub = if ($Mode -eq "pr") { "quick" } else { $Mode }
if ($Publish -and $Mode -ne "tests") {
  $dir = Join-Path $root "qa-report\$sub"
  node tools/qa/publish.js --dir="$dir" --name=$sub
  if ($LASTEXITCODE) { Write-Host "Publishing failed (see the message above). The report is still in $dir." -ForegroundColor Yellow }
}
$report = Join-Path $root "qa-report\$sub\report.html"
if (-not $NoOpen -and (Test-Path $report)) { Start-Process $report }
exit $code
