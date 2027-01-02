@echo off
setlocal
rem Uses the Node.js that ships with the game (runtime\node.exe) when present, otherwise one installed on this computer.
set "NODE_EXE=%~dp0runtime\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=node.exe"
"%NODE_EXE%" --version >nul 2>nul
if errorlevel 1 (
  echo Federalis needs Node.js 22 or newer, which is not installed on this computer.
  echo Download the LTS version from https://nodejs.org , install it, then double-click this file again.
  echo Your saved careers are not affected.
  pause
  exit /b 1
)
"%NODE_EXE%" "%~dp0tools\runtime-profile\desktop.cjs" %*
set "FEDERALIS_EXIT=%ERRORLEVEL%"
if not "%FEDERALIS_EXIT%"=="0" pause
exit /b %FEDERALIS_EXIT%
