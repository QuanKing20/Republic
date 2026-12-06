<#
.SYNOPSIS  Install what the browser tests need (Node.js is required; Playwright and its Chromium are downloaded into this folder only).
.EXAMPLE   .\scripts\windows\setup-qa-tools.ps1
#>
$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $root
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Error "Node.js 22 or newer is required. Install it from https://nodejs.org (or: winget install OpenJS.NodeJS.LTS), then open a new terminal."; exit 2 }
$v = (node --version).TrimStart("v").Split(".")[0]; if ([int]$v -lt 20) { Write-Error "Node $v is too old; install Node 22 LTS."; exit 2 }
Write-Host "Node $(node --version)"
npm ci --ignore-scripts --no-audit --no-fund   # exact versions from package-lock.json (Playwright, axe-core, pngjs, pixelmatch)
npx playwright install chromium
Write-Host "Done. Run .\scripts\windows\qa.ps1 quick"
