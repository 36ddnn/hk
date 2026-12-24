@echo off
setlocal EnableExtensions

rem ASCII-only launcher: fetch_data.py prints the Chinese progress and summary.
if not exist "%~dp0tools\fetch_data.py" goto :no_dir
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
%PYTHON% "%~dp0tools\fetch_data.py" --fresh
if errorlevel 1 goto :failed
if not defined NO_PAUSE pause
exit /b 0

:failed
echo.
echo [ERROR] Update failed. Previous data was kept.
if not defined NO_PAUSE pause
exit /b 1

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
