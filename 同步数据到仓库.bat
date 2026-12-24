@echo off
setlocal EnableExtensions

rem ASCII-only launcher: old cmd.exe cannot safely print UTF-8 Chinese after chcp 65001.
rem The Python helper prints all Chinese messages and performs the Git work.
set "ROOT="
if exist "%~dp0tools\fetch_data.py" set "ROOT=%~dp0"
if not defined ROOT if exist "%~dp0..\tools\fetch_data.py" set "ROOT=%~dp0.."
if not defined ROOT for /d %%D in ("%~dp0*") do if not defined ROOT if exist "%%~fD\tools\fetch_data.py" set "ROOT=%%~fD"
if not defined ROOT call :find_under "%USERPROFILE%\Desktop"
if not defined ROOT call :find_under "%USERPROFILE%\OneDrive\Desktop"
if not defined ROOT call :find_under "%USERPROFILE%\Documents"
if not defined ROOT call :find_under "%USERPROFILE%\Downloads"
if not defined ROOT goto :ask_root
goto :root_ready

:ask_root
echo.
echo Project folder not found automatically.
echo Enter the full path of the folder that contains tools\fetch_data.py and press Enter.
set "ROOT="
set /p "ROOT=Project folder: "
if not defined ROOT goto :no_root

:root_ready
set "ROOT=%ROOT:"=%"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
if not exist "%ROOT%\tools\fetch_data.py" goto :no_root
cd /d "%ROOT%"

set "PYTHON="
set "PYTHON_FLAGS="
if exist "%ROOT%\runtime\python\python.exe" set "PYTHON=%ROOT%\runtime\python\python.exe"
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
"%PYTHON%" %PYTHON_FLAGS% "tools\sync_repo.py" %*
set "RC=%ERRORLEVEL%"
if not "%RC%"=="0" if not defined NO_PAUSE pause
exit /b %RC%

:find_under
if defined ROOT goto :eof
if not exist "%~1" goto :eof
for /d %%D in ("%~1\*") do if not defined ROOT if exist "%%~fD\tools\fetch_data.py" set "ROOT=%%~fD"
goto :eof

:no_root
echo.
echo [ERROR] Project folder not found. Put this file in the project folder,
echo or enter a valid path that contains tools\fetch_data.py.
pause
exit /b 1

:no_python
echo.
echo [ERROR] Python 3 runtime not found or unusable. Keep the runtime folder in the project, or install a working Python 3 and add it to PATH.
pause
exit /b 1
