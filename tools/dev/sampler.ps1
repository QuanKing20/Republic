# Samples system memory, paging and the private commit of one process tree while a test run is in progress.
# Writes one JSON object per line; the parent (tools/dev/bench.js) kills it when the run ends.
# Read-only: it queries performance counters and process tables, and changes nothing.
param(
  [Parameter(Mandatory = $true)][int]$RootPid,
  [Parameter(Mandatory = $true)][string]$Out,
  [int]$IntervalMs = 900
)
$ErrorActionPreference = "SilentlyContinue"
$sw = New-Object System.IO.StreamWriter($Out, $false)
$sw.AutoFlush = $true
while ($true) {
  try {
    $m = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory
    $procs = @(Get-CimInstance Win32_Process)
    $perf = @{}
    foreach ($q in (Get-CimInstance Win32_PerfFormattedData_PerfProc_Process)) { $perf[[int]$q.IDProcess] = [int64]$q.PrivateBytes }
    $byPid = @{}
    $kids = @{}
    foreach ($p in $procs) {
      $byPid[[int]$p.ProcessId] = $p
      $pp = [int]$p.ParentProcessId
      if (-not $kids.ContainsKey($pp)) { $kids[$pp] = New-Object System.Collections.ArrayList }
      [void]$kids[$pp].Add([int]$p.ProcessId)
    }
    $ws = [int64]0; $priv = [int64]0; $n = 0
    $stack = New-Object System.Collections.Stack
    $stack.Push($RootPid)
    $seen = @{}
    while ($stack.Count -gt 0) {
      $id = [int]$stack.Pop()
      if ($seen.ContainsKey($id)) { continue }
      $seen[$id] = 1
      $p = $byPid[$id]
      if ($null -ne $p) { $ws += [int64]$p.WorkingSetSize; $priv += [int64]($perf[$id]); $n++ }
      if ($kids.ContainsKey($id)) { foreach ($c in $kids[$id]) { $stack.Push($c) } }
    }
    $line = [pscustomobject]@{
      t          = [int64]([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())
      availMB    = [int64]$m.AvailableMBytes
      commitMB   = [int64]([int64]$m.CommittedBytes / 1MB)
      pagesPerS  = [int64]$m.PagesPerSec
      faultsPerS = [int64]$m.PageFaultsPerSec
      n          = $n
      wsMB       = [int64]($ws / 1MB)
      privMB     = [int64]($priv / 1MB)
    }
    $sw.WriteLine(($line | ConvertTo-Json -Compress))
  } catch { }
  Start-Sleep -Milliseconds $IntervalMs
}
