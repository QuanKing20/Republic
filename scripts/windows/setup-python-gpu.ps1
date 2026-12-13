<#
.SYNOPSIS
Test the pinned Windows x64 CPython 3.12 environment separately from existing artwork tools.
Does not activate an environment, reuse a freeze, install drivers or change the working venv.
#>
param([string]$Venv = ".venv-gpu-candidate")
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$target = Join-Path $root $Venv
if (Test-Path -LiteralPath $target) { throw "Choose a fresh -Venv directory. Existing environments are never updated." }
$py = Get-Command py -ErrorAction SilentlyContinue
if ($py) { & py -3.12 -m venv $target } else { & python -m venv $target }
if ($LASTEXITCODE) { throw "Python 3.12 environment creation failed" }
$python = Join-Path $target "Scripts\python.exe"
& $python -I -c "import platform,sys; sys.exit(0 if sys.version_info[:2]==(3,12) and platform.machine().lower()=='amd64' else 1)"
if ($LASTEXITCODE) { throw "Use x64 CPython 3.12" }
& $python -I -m pip --isolated install --disable-pip-version-check --no-cache-dir --require-hashes --only-binary=:all: -r (Join-Path $root "tools\gpu\requirements-gpu.txt")
if ($LASTEXITCODE) { throw "Hashed wheel installation failed" }
& $python -I -m pip check
if ($LASTEXITCODE) { throw "Incompatible dependencies" }
& $python -I (Join-Path $root "tools\gpu\smoke_art.py")
if ($LASTEXITCODE) { throw "Artwork smoke test failed" }
& (Join-Path $PSScriptRoot "check-gpu.ps1") -Python $python
if ($LASTEXITCODE) { throw "GPU verification failed. Keep the current artwork environment." }
