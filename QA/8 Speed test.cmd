@echo off
title Republic QA - speed
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\windows\qa-lab.ps1" -Task perf 
echo.
echo Finished (exit code %ERRORLEVEL%). You can close this window.
pause
