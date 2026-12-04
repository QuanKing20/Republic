<#
.SYNOPSIS  Run a QA pass and publish its report to the "qa-results" branch on GitHub (one command).
.EXAMPLE   .\scripts\windows\qa-publish.ps1            # quick pass (about 15 s)
.EXAMPLE   .\scripts\windows\qa-publish.ps1 full       # full pass with the browser checks
.NOTES     Publishes only QA output (reports and screenshots) through git. Nothing else is uploaded. If the repository is public the branch is public too.
#>
param([ValidateSet("quick","pr","full","long","gui","verify")][string]$Mode = "quick", [int]$Jobs = 0)
& (Join-Path $PSScriptRoot "qa.ps1") $Mode -Jobs $Jobs -NoOpen -Publish
exit $LASTEXITCODE
