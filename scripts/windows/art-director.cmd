@echo off
rem Republic Art Director: double-click this file, or pass -Action check|session|open|import|review.
rem It starts PowerShell with the policy bypassed for this one script, because the default Windows policy
rem refuses any .ps1 file (including npm.ps1, which is why the PowerShell launcher never calls `npm`).
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0art-director.ps1" %*
set CODE=%ERRORLEVEL%
if not "%CODE%"=="0" echo.& echo The launcher stopped with code %CODE%.& pause
exit /b %CODE%
