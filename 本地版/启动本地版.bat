@echo off
setlocal EnableExtensions

rem ASCII-only launcher for the local edition server.
if not exist "%~dp0server.py" goto :no_dir
cd /d "%~dp0"

set "PYTHON="
set "PYTHON_FLAGS="
if exist "%~dp0..\runtime\python\python.exe" set "PYTHON=%~dp0..\runtime\python\python.exe"
if defined PYTHON goto :python_ready
python -S -c "import socket, ssl" >nul 2>nul
if not errorlevel 1 (
  set "PYTHON=python"
  set "PYTHON_FLAGS=-S"
)
if not defined PYTHON (
  py -3 -S -c "import socket, ssl" >nul 2>nul
  if not errorlevel 1 (
    set "PYTHON=py"
    set "PYTHON_FLAGS=-3 -S"
  )
)
if not defined PYTHON goto :no_python

:python_ready
set "PYTHONUTF8=1"
"%PYTHON%" %PYTHON_FLAGS% "%~dp0server.py"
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
echo [ERROR] Python 3 runtime not found or unusable. Keep the runtime folder in the project, or install a working Python 3 and add it to PATH.
pause
exit /b 1
