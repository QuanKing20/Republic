@echo off
title Republic QA - full + publish
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\windows\qa-lab.ps1" -Task full -Publish
echo.
echo Finished (exit code %ERRORLEVEL%). You can close this window.
pause
