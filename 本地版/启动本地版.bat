@echo off
setlocal EnableExtensions

rem ASCII-only launcher for the local edition server.
if not exist "%~dp0server.py" goto :no_dir
cd /d "%~dp0"

set "PYTHON="
python -S -c "pass" >nul 2>nul
if not errorlevel 1 set "PYTHON=python -S"
if not defined PYTHON (
  py -3 -S -c "pass" >nul 2>nul
  if not errorlevel 1 set "PYTHON=py -3 -S"
)
if not defined PYTHON goto :no_python

set "PYTHONUTF8=1"
%PYTHON% "%~dp0server.py"
if errorlevel 1 (
  echo.
  echo [ERROR] Local server failed to start. See the message above.
  pause
)
exit /b 0

:no_dir
echo.
echo [ERROR] Keep this file inside the local edition folder next to server.py.
pause
exit /b 1

:no_python
echo.
echo [ERROR] Python 3 was not found. Install Python 3 and check "Add Python to PATH".
pause
exit /b 1
