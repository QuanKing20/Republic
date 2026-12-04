<#
.SYNOPSIS  One command for every QA pass. Opens the HTML report when finished.
.PARAMETER Mode  quick (about 15 s) | pr (what GitHub runs on a pull request) | full (about 6 min, with browser checks) | long (an hour or more) | gui (browser checks only) | tests (npm test)
.EXAMPLE   .\scripts\windows\qa.ps1 quick
.EXAMPLE   .\scripts\windows\qa.ps1 full -Jobs 8
#>
param([ValidateSet("quick","pr","full","long","gui","tests")][string]$Mode = "quick", [int]$Jobs = 0, [switch]$NoOpen)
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
$report = Join-Path $root "qa-report\$sub\report.html"
if (-not $NoOpen -and (Test-Path $report)) { Start-Process $report }
exit $code
