param([Parameter(Mandatory=$true)][string]$Pids)
$targets = $Pids.Split(',') | ForEach-Object { [int]$_ }
$all = Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='node.exe'" -ErrorAction SilentlyContinue
foreach ($p in $all) {
  if ($targets -contains $p.ProcessId) {
    $gp = Get-Process -Id $p.ProcessId -ErrorAction SilentlyContinue
    if ($gp) {
      $cmd = ($p.CommandLine -replace "`r|`n", " ")
      Write-Output ("{0}`t{1}`t{2}" -f $p.ProcessId, $gp.PeakWorkingSet64, $cmd)
    }
  }
}
