@echo off
setlocal
if exist "%~dp0tools\dev\portrait-desktop.cjs" if exist "%~dp0desktop-preview\assets\portraits-new\" goto dev
rem Preview-only checkouts omit the original assets. Full checkouts keep their own runtime.
if not exist "%~dp0assets\" if exist "%~dp0desktop-preview\START-FEDERALIS.cmd" "%~dp0desktop-preview\START-FEDERALIS.cmd" %*
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Federalis requires Node.js 22 or newer on this computer.
  pause
  exit /b 1
)
node "%~dp0tools\runtime-profile\desktop.cjs" %*
set "FEDERALIS_EXIT=%ERRORLEVEL%"
if not "%FEDERALIS_EXIT%"=="0" pause
exit /b %FEDERALIS_EXIT%

:dev
node.exe "%~dp0tools\dev\portrait-desktop.cjs" %*
set "FEDERALIS_EXIT=%ERRORLEVEL%"
if not "%FEDERALIS_EXIT%"=="0" pause
exit /b %FEDERALIS_EXIT%
