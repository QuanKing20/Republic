@echo off
title Federalis QA - development status
cd /d "%~dp0.."
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\windows\qa-lab.ps1" -Task status
echo.
echo Finished (exit code %ERRORLEVEL%). You can close this window.
pause
