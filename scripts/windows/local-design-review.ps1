param(
  [ValidateSet("Qwen","Preferences")][string]$Mode = "Qwen",
  [string]$PreferenceCsv,
  [ValidateRange(1,3)][int]$Variants = 1,
  [ValidateRange(1,60)][int]$LimitMinutes = 12,
  [string]$PlaywrightModules = "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules"
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
Push-Location $root
try {
  if ($Mode -eq "Preferences") {
    if (!$PreferenceCsv) { throw "Specify -PreferenceCsv with screen, a, b and winner columns." }
    $csv = Get-Item -LiteralPath $PreferenceCsv
    $rows = @(Import-Csv -LiteralPath $csv.FullName)
    if (!$rows.Count) { throw "The preference sheet contains no comparisons." }
    $pairs = foreach ($row in $rows) {
      if (!$row.screen -or $row.winner -notin "a","b") { throw "Each row needs a screen and winner a or b." }
      $images = foreach ($name in @($row.a,$row.b)) {
        if (!$name) { throw "Each row needs both image paths." }
        $loc = if ([IO.Path]::IsPathRooted($name)) { $name } else { Join-Path $csv.DirectoryName $name }
        $item = Get-Item -LiteralPath $loc
        if ($item.PSIsContainer -or $item.Extension -ne ".png") { throw "Each image must be a PNG file." }
        $item.FullName
      }
      if ((Get-FileHash -LiteralPath $images[0]).Hash -eq (Get-FileHash -LiteralPath $images[1]).Hash) {
        throw "A comparison contains two identical PNG files."
      }
      [pscustomobject]@{ Screen=$row.screen; A=$images[0]; B=$images[1]; Winner=$row.winner; Why=$row.why }
    }
    foreach ($pair in $pairs) {
      & node tools/qa/art-director/review.js --add "--a=$($pair.A)" "--b=$($pair.B)" "--winner=$($pair.Winner)" "--screen=$($pair.Screen)" "--why=$($pair.Why)" --source=owner
      if ($LASTEXITCODE) { throw "Could not record an owner comparison." }
    }
    Write-Output "Owner comparisons saved locally in qa-report/art-director/evidence.json."
    return
  }
  if (!(Test-Path -LiteralPath $PlaywrightModules -PathType Container)) { throw "Pass -PlaywrightModules with the existing pinned Playwright modules path." }
  $env:NODE_PATH = $PlaywrightModules
  $ollama = "http://127.0.0.1:11434/api"
  $tags = (Invoke-RestMethod "$ollama/tags" -TimeoutSec 5).models
  $models = @("qwen3-vl:4b-instruct","qwen3-vl:8b-instruct")
  foreach ($model in $models) { if ($model -notin $tags.name) { throw "Local model missing: $model" } }
  $run = "qa-report/local-design-" + [DateTime]::UtcNow.ToString("yyyyMMdd-HHmmss-fff")
  New-Item -ItemType Directory -Path $run | Out-Null
  & node tools/qa/visual-audit.js --design-holdout "--out=$run/holdout"
  if ($LASTEXITCODE) { throw "The objective holdout did not pass. See $run." }
  foreach ($model in $models) {
    $idle = $false
    for ($i=0; $i -lt 45; $i++) {
      $loaded = (Invoke-RestMethod "$ollama/ps" -TimeoutSec 5).models
      if (!$loaded.Count) { $idle = $true; break }
      Start-Sleep -Seconds 2
    }
    if (!$idle) { throw "Ollama still has an active model. Existing reports are in $run." }
    $queue = Invoke-RestMethod "http://127.0.0.1:8188/queue" -TimeoutSec 3 -ErrorAction SilentlyContinue
    if ($queue -and ($queue.queue_running.Count -or $queue.queue_pending.Count)) { throw "ComfyUI has an active job. Reports are in $run." }
    $name = if ($model -match "4b") { "4b" } else { "8b" }
    $out = "$run/$name"
    Copy-Item -LiteralPath "$run/holdout" -Destination $out -Recurse
    $args = @("tools/qa/visual-audit.js","--design-pairs=$out","--model=$model","--variants=$Variants")
    $process = Start-Process -FilePath (Get-Command node).Source -WorkingDirectory $root -ArgumentList $args -WindowStyle Hidden -RedirectStandardOutput "$out/stdout.txt" -RedirectStandardError "$out/stderr.txt" -PassThru
    $finished = $process.WaitForExit($LimitMinutes * 60000)
    if (!$finished) { Stop-Process -Id $process.Id -ErrorAction SilentlyContinue; $process.WaitForExit() }
    [pscustomobject]@{ model=$model; status=if (!$finished) {"timeout"} elseif ($process.ExitCode) {"incomplete"} else {"complete"}; exitCode=$process.ExitCode } |
      ConvertTo-Json | Set-Content -LiteralPath "$out/status.json" -Encoding utf8
    if (!$finished) { throw "Benchmark timed out. Partial evidence is in $out." }
  }
  Write-Output "Reports are in $run. See each model's status.json before comparing results."
} finally { Pop-Location }
