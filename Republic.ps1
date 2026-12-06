<#
  Republic development launcher - one window, one command.

    .\Republic.ps1 status          what the machine is doing, and how many test workers it can afford now
    .\Republic.ps1 test            full regression suite at the planned worker count (skips a duplicate run on an unchanged tree)
    .\Republic.ps1 quick           the fast subset (16 files), same planning and logging
    .\Republic.ps1 bench           4 / 8 / 15 workers on the identical suite, with memory and paging measured
    .\Republic.ps1 qa              interaction audit; holds the GPU lease while it runs
    .\Republic.ps1 art -- <cmd>    artwork batch; takes the GPU, runs the command, hands the card back and unloads Ollama
    .\Republic.ps1 gpu             who holds the GPU, and which models Ollama is keeping loaded
    .\Republic.ps1 report          aggregate timings into a shareable page
    .\Republic.ps1 sweep           remove a stale GPU lease and list stray test processes (never kills anything)

  Everything writes to D:\Documents\Republic\Republic-Resources when that volume exists, otherwise .\resources.
  Override with $env:REPUBLIC_RESOURCES.
#>
param(
  [Parameter(Position = 0)][string]$Command = "status",
  [Parameter(ValueFromRemainingArguments = $true)][string[]]$Rest
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root
function Say($text) { Write-Host $text -ForegroundColor Cyan }
# Runs node and stops the launcher on failure. Emits nothing itself: a returned exit code would be printed by PowerShell.
function NodeRun([string[]]$a, [switch]$AllowFail) {
  & node.exe @a
  $code = $LASTEXITCODE
  if ($code -ne 0 -and -not $AllowFail) { Write-Host "failed (exit $code)" -ForegroundColor Red; exit $code }
}
switch ($Command.ToLower()) {
  "status" {
    NodeRun @("tools/dev/plan.js")
    Say ""
    NodeRun @("tools/dev/gpu.js", "status") -AllowFail
    $base = Join-Path $root "resources"
    if (Test-Path "D:") { $base = "D:DocumentsRepublicRepublic-Resources" }
    if ($env:REPUBLIC_RESOURCES) { $base = $env:REPUBLIC_RESOURCES }
    $summary = Join-Path $base "reportssummary.md"
    if (Test-Path $summary) { Say ""; Say "Last report: $summary" }
    NodeRun @("tools/dev/guard.js", "status") -AllowFail
  }
  "test" { Node (@("tools/dev/run.js", "test", "--cache") + $Rest) }
  "quick" { Node (@("tools/dev/run.js", "test", "--cache", "--suite=quick") + $Rest) }
  "bench" { Node (@("tools/dev/bench.js", "--workers=4,8,15", "--suite=all") + $Rest) }
  "plan" { Node (@("tools/dev/plan.js") + $Rest) }
  "gpu" { Node (@("tools/dev/gpu.js", "status") + $Rest) -AllowFail }
  "qa" {
    NodeRun @("tools/dev/gpu.js", "acquire", "--job=qa", "--need=4", "--ttl=1200", "--wait=600") -AllowFail
    try { NodeRun @("tools/dev/run.js", "cmd", "--label=qa", "--", "node", "tools/audit-m16.js") }
    finally { NodeRun @("tools/dev/gpu.js", "release") -AllowFail }
  }
  "art" {
    $at = [Array]::IndexOf($Rest, "--")
    if ($at -lt 0 -or $at -ge $Rest.Length - 1) { Write-Host 'usage: .\Republic.ps1 art -- <command ...>' -ForegroundColor Yellow; exit 2 }
    $cmdArgs = $Rest[($at + 1)..($Rest.Length - 1)]
    NodeRun @("tools/dev/gpu.js", "acquire", "--job=art", "--need=6", "--ttl=3600", "--wait=1800")
    try { Node (@("tools/dev/run.js", "cmd", "--label=art-batch", "--") + $cmdArgs) }
    finally {
      # free the VRAM as soon as the batch ends; the model files stay on disk, so the next batch reloads from cache
      NodeRun @("tools/dev/release-art.js") -AllowFail
      NodeRun @("tools/dev/gpu.js", "release", "--unload") -AllowFail
    }
  }
  "report" { NodeRun @("tools/dev/report.js") }
  "sweep" {
    NodeRun @("tools/dev/gpu.js", "sweep") -AllowFail
    NodeRun @("tools/dev/guard.js", "status") -AllowFail
  }
  default { Get-Help $MyInvocation.MyCommand.Path -Detailed; exit 2 }
}
