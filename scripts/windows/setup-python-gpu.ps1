<#
.SYNOPSIS  Create a Python venv with CUDA 12.8 PyTorch for the GPU art tools, only if you do not already have a working one.
           (If check-gpu.ps1 already says GPU READY, you do not need this.)
.EXAMPLE   .\scripts\windows\setup-python-gpu.ps1
#>
param([string]$Venv = ".venv-gpu")
$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$venv = Join-Path $root $Venv
if (-not (Test-Path (Join-Path $venv "Scripts\python.exe"))) {
  $py = Get-Command py -ErrorAction SilentlyContinue
  if ($py) { & py -3.12 -m venv $venv } else { & python -m venv $venv }
}
$python = Join-Path $venv "Scripts\python.exe"
& $python -m pip install --upgrade pip
$lock = Join-Path $root "tools\gpu\requirements-lock.txt"
if (Test-Path $lock) { Write-Host "Using the recorded known-good set: $lock"; & $python -m pip install -r $lock }
else { Write-Host "No lock file; using reference pins (tools\gpu\requirements-gpu.txt)."; & $python -m pip install -r (Join-Path $root "tools\gpu\requirements-gpu.txt") }
& (Join-Path $PSScriptRoot "check-gpu.ps1") -Python $python
