@echo off
setlocal
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Republic requires Node.js 22 or newer on this computer.
  pause
  exit /b 1
)
node "%~dp0tools\runtime-profile\desktop.cjs" %*
set "REPUBLIC_EXIT=%ERRORLEVEL%"
if not "%REPUBLIC_EXIT%"=="0" pause
exit /b %REPUBLIC_EXIT%
