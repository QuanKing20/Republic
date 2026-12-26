param([ValidateSet('Install','Remove','Pause','Resume','Status','Check')][string]$Mode='Status')
$ErrorActionPreference='Stop'
$taskName='Republic Desktop Workers'
$dest=Join-Path $env:LOCALAPPDATA 'RepublicWorkers'
$state=Join-Path $dest 'worker-data'
$pauseFile=Join-Path $state 'paused'
if($Mode -eq 'Remove'){
  if(Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue){
    Stop-ScheduledTask -TaskName $taskName
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
  }
  Write-Output "Automatic runs stopped. Local reports retained in $state"
  return
}
if($Mode -eq 'Pause'){
  New-Item -ItemType File -Path $pauseFile -Force | Out-Null
  Write-Output 'Paused after current worker.'
  return
}
if($Mode -eq 'Resume'){
  if(Test-Path $pauseFile){Remove-Item -LiteralPath $pauseFile}
  Start-ScheduledTask -TaskName $taskName
  return
}
if($Mode -eq 'Status'){
  Get-ScheduledTask -TaskName $taskName | Select-Object TaskName,State
  Get-ScheduledTaskInfo -TaskName $taskName | Select-Object LastRunTime,LastTaskResult,NextRunTime
  Write-Output ("Paused: "+(Test-Path $pauseFile))
  $log=Join-Path $state 'activity.log'
  if(Test-Path $log){Get-Content -LiteralPath $log -Tail 10}
  Write-Output "Reports: $state\reports"
  return
}
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$node=(Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$git=(Get-Command git.exe -CommandType Application | Select-Object -First 1).Source
$gh=(Get-Command gh.exe -CommandType Application | Select-Object -First 1).Source
if([int](& $node -p 'parseInt(process.versions.node)') -lt 22){throw 'Use Node 22 or later'}
$user=[Security.Principal.WindowsIdentity]::GetCurrent().Name
$run=Join-Path $dest 'tools\local-workers\run.cjs'
$action=New-ScheduledTaskAction -Execute $node -Argument ('"'+$run+'"') -WorkingDirectory $dest
$login=New-ScheduledTaskTrigger -AtLogOn -User $user
$every=New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(15) -RepetitionInterval (New-TimeSpan -Minutes 15)
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal=New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$task=New-ScheduledTask -Action $action -Trigger @($login,$every) -Settings $settings -Principal $principal
if($Mode -eq 'Check'){
  if($task.Triggers.Count -ne 2 -or $task.Actions.Execute -ne $node){throw 'Task definition is invalid'}
  Write-Output 'Task definition OK. Check mode does not register a task.'
  return
}
$loginName=& $gh api user --jq '.login'
if($LASTEXITCODE -ne 0 -or $loginName -ne 'QuanKing20'){throw 'Sign in to GitHub CLI as QuanKing20 first.'}
& $gh api repos/QuanKing20/Republic/issues/856 --silent
if($LASTEXITCODE -ne 0){throw 'Cannot access Republic inbox'}
if((Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue).State -eq 'Running'){throw 'An existing cycle is active. Retry when it finishes.'}
New-Item -ItemType Directory -Force -Path $state | Out-Null
foreach($file in @('tools\republic-inbox.cjs','tools\local-workers\run.cjs','tools\local-workers\worker.cjs','tools\local-workers\core.cjs','scripts\windows\RepublicWorkers.ps1','candidate-qa\local-workers.cjs')){
  $target=Join-Path $dest $file
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $target) | Out-Null
  if((Join-Path $root $file) -ne $target){Copy-Item -LiteralPath (Join-Path $root $file) -Destination $target -Force}
}
& npm.cmd install --prefix $dest --no-save --no-audit --no-fund --ignore-scripts playwright-core@1.57.0
if($LASTEXITCODE -ne 0){throw 'Could not install playwright-core'}
& $node (Join-Path $dest 'candidate-qa\local-workers.cjs') --browser
if($LASTEXITCODE -ne 0){throw 'Preflight failed. No new scheduled task was registered.'}
Register-ScheduledTask -TaskName $taskName -InputObject $task -Force | Out-Null
if(Test-Path $pauseFile){Remove-Item -LiteralPath $pauseFile}
Start-ScheduledTask -TaskName $taskName
Write-Output "Registered and requested first cycle for $user. Open Status.cmd for results."
