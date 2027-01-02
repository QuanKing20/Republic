@echo off
title Federalis QA - tests at planned workers
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\windows\qa-lab.ps1" -Task test
echo.
echo Finished (exit code %ERRORLEVEL%). You can close this window.
pause
