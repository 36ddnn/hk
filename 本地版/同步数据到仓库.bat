@echo off
setlocal EnableExtensions

rem ASCII-only launcher for the repository sync helper.
if not exist "%~dp0..\tools\sync_repo.py" goto :no_dir
cd /d "%~dp0.."

set "PYTHON="
python -S -c "pass" >nul 2>nul
if not errorlevel 1 set "PYTHON=python -S"
if not defined PYTHON (
  py -3 -S -c "pass" >nul 2>nul
  if not errorlevel 1 set "PYTHON=py -3 -S"
)
if not defined PYTHON goto :no_python

set "PYTHONUTF8=1"
%PYTHON% "tools\sync_repo.py" %*
set "RC=%ERRORLEVEL%"
if not defined NO_PAUSE pause
exit /b %RC%

:no_dir
echo.
echo [ERROR] Keep this file inside the project's local edition folder.
pause
exit /b 1

:no_python
echo.
echo [ERROR] Python 3 was not found. Install Python 3 and check "Add Python to PATH".
pause
exit /b 1
