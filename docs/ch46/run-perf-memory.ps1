param(
  [Parameter(Mandatory=$true)][string]$NodeExe,
  [Parameter(Mandatory=$true)][string]$Script,
  [Parameter(Mandatory=$true)][string]$Out,
  [Parameter(Mandatory=$true)][string]$Game,
  [Parameter(Mandatory=$true)][string]$Log,
  [Parameter(Mandatory=$true)][string]$ErrLog,
  [Parameter(Mandatory=$true)][string]$Result
)
$ErrorActionPreference = "Stop"
$root = (Get-Location).Path
$proc = Start-Process -FilePath $NodeExe -ArgumentList @($Script, $Out, $Game) -WorkingDirectory $root -PassThru -RedirectStandardOutput $Log -RedirectStandardError $ErrLog -WindowStyle Hidden
$myPid = [int]$proc.Id
$sw = [System.Diagnostics.Stopwatch]::StartNew()
$peak = [int64]0; $peakCount = 0; $peakAtMs = 0; $samples = 0; $peakNames = @()
while (-not $proc.HasExited) {
  try {
    $all = @(Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,WorkingSetSize,Name)
    $byId = @{}
    foreach ($p in $all) { $byId[[int]$p.ProcessId] = $p }
    $children = @{}
    foreach ($p in $all) { $pp = [int]$p.ParentProcessId; if (-not $children.ContainsKey($pp)) { $children[$pp] = New-Object System.Collections.ArrayList }; [void]$children[$pp].Add([int]$p.ProcessId) }
    $seen = @{}; $queue = New-Object System.Collections.Queue; $queue.Enqueue($myPid); $sum = [int64]0; $count = 0; $names = @()
    while ($queue.Count -gt 0) {
      $id = [int]$queue.Dequeue(); if ($seen.ContainsKey($id)) { continue }; $seen[$id] = $true
      if ($byId.ContainsKey($id)) { $p = $byId[$id]; $sum += [int64]$p.WorkingSetSize; $count++; $names += [string]$p.Name }
      if ($children.ContainsKey($id)) { foreach ($c in $children[$id]) { $queue.Enqueue([int]$c) } }
    }
    $samples++
    if ($sum -gt $peak) { $peak = $sum; $peakCount = $count; $peakAtMs = [int]$sw.ElapsedMilliseconds; $peakNames = @($names | Sort-Object -Unique) }
  } catch { }
  Start-Sleep -Milliseconds 150
}
$sw.Stop(); $proc.WaitForExit()
$res = [ordered]@{
  schema = "republic-ch46-memory-sample/1"
  node = (& $NodeExe -v)
  game = $Game
  startedAt = (Get-Date).ToUniversalTime().ToString("o")
  elapsedMs = [int]$sw.ElapsedMilliseconds
  childExitCode = $proc.ExitCode
  samples = $samples
  sampleIntervalMs = 150
  metric = "sum of Win32_Process WorkingSetSize for the launched node process tree (includes node + Chromium children); shared pages may be double-counted; sampled, not exact high-water mark"
  peakWorkingSetBytes = $peak
  peakWorkingSetMiB = [math]::Round($peak / 1MB, 2)
  peakProcessCount = $peakCount
  peakAtMs = $peakAtMs
  peakProcessNames = $peakNames
}
[System.IO.File]::WriteAllText([System.IO.Path]::GetFullPath($Result), ($res | ConvertTo-Json -Depth 5) + [Environment]::NewLine, (New-Object System.Text.UTF8Encoding($false)))
Write-Output ("exit=" + $proc.ExitCode + " peakMiB=" + $res.peakWorkingSetMiB + " samples=" + $samples + " elapsedMs=" + $res.elapsedMs)
