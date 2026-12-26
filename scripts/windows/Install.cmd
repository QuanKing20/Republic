@echo off
setlocal
cd /d "%~dp0"
if exist "tools\local-workers\manage.cjs" goto launch
cd /d "%~dp0..\.."
:launch
node.exe "tools\local-workers\manage.cjs" Install %1
set "result=%ERRORLEVEL%"
if not "%result%"=="0" echo Republic Install failed. See the message above.
if /i not "%~1"=="--check" pause
exit /b %result%
