@echo off
cd /d "%~dp0" || exit /b 1
"runtime\node.exe" "desktop\start.js" %*
if errorlevel 1 (
  if "%~1"=="" pause
  exit /b 1
)
