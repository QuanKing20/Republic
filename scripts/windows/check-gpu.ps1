<#
.SYNOPSIS  Check that the GPU tools work on this Windows machine (NVIDIA driver, Python venv, PyTorch + CUDA). Changes nothing unless -Freeze is given.
.EXAMPLE   .\scripts\windows\check-gpu.ps1
.EXAMPLE   .\scripts\windows\check-gpu.ps1 -Python C:\path\to\venv\Scripts\python.exe
.EXAMPLE   .\scripts\windows\check-gpu.ps1 -Freeze     # also writes tools\gpu\requirements-lock.txt (the exact package versions that work here)
#>
param([string]$Python = "", [switch]$Freeze)
$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Write-Host "== NVIDIA driver (nvidia-smi) =="
$smi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($smi) { & nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader } else { Write-Warning "nvidia-smi not found. Install the current NVIDIA driver (RTX 50-series laptops need driver 570 or newer)." }
if (-not $Python) {
  foreach ($c in @(".venv-gpu", ".venv", "venv", "env")) { $p = Join-Path $root "$c\Scripts\python.exe"; if (Test-Path $p) { $Python = $p; break } }
}
if (-not $Python) { $cmd = Get-Command python -ErrorAction SilentlyContinue; if ($cmd) { $Python = $cmd.Source } }
if (-not $Python) { Write-Error "No Python found. Pass -Python <path to your venv's python.exe>."; exit 2 }
Write-Host "== Python: $Python =="
& $Python (Join-Path $root "tools\gpu\verify_gpu.py")
$code = $LASTEXITCODE
if ($Freeze -and $code -eq 0) {
  $out = Join-Path $root "tools\gpu\requirements-lock.txt"
  & $Python -m pip freeze | Out-File -Encoding ascii $out
  Write-Host "Wrote $out (commit it so every machine can reproduce this environment)."
}
exit $code
