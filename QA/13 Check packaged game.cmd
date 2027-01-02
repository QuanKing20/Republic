@echo off
title Federalis QA - check the packaged game
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\windows\accept-package.ps1"
echo.
echo Finished (exit code %ERRORLEVEL%). You can close this window.
pause
