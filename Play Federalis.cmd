@echo off
rem Owner launcher: builds the spoiler-free package when Node is available, then opens it.
rem The package holds only index.html, src and assets. Tests, tools and QA material stay out.
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto open

node tools\package.js
if errorlevel 1 (
  echo.
  echo The package could not be built. Run "QA\13 Check packaged game.cmd" for details.
  pause
  exit /b 1
)

:open
if not exist "dist\Federalis\index.html" (
  echo.
  echo No packaged game was found. Install Node.js from https://nodejs.org, then run this file again.
  pause
  exit /b 1
)
start "" "%~dp0dist\Federalis\index.html"
endlocal
