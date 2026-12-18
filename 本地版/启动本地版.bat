@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "APP_DIR="
if exist "%~dp0server.py" set "APP_DIR=%~dp0"
if not defined APP_DIR if exist "%~dp0本地版\server.py" set "APP_DIR=%~dp0本地版"
if not defined APP_DIR if exist "%~dp0..\本地版\server.py" set "APP_DIR=%~dp0..\本地版"
if not defined APP_DIR if exist "D:\号卡\本地版\server.py" set "APP_DIR=D:\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\Desktop\号卡\本地版\server.py" set "APP_DIR=%USERPROFILE%\Desktop\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\Desktop\本地版\server.py" set "APP_DIR=%USERPROFILE%\Desktop\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\OneDrive\Desktop\号卡\本地版\server.py" set "APP_DIR=%USERPROFILE%\OneDrive\Desktop\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\OneDrive\桌面\号卡\本地版\server.py" set "APP_DIR=%USERPROFILE%\OneDrive\桌面\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\桌面\号卡\本地版\server.py" set "APP_DIR=%USERPROFILE%\桌面\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\桌面\本地版\server.py" set "APP_DIR=%USERPROFILE%\桌面\本地版"
if not defined APP_DIR (
  echo [error] Local edition folder not found. Keep it at D:\号卡 or put this file inside the local edition folder.
  pause
  exit /b 1
)
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
cd /d "%APP_DIR%"

where python >nul 2>nul
if errorlevel 1 (
  echo Python not found. Please install Python 3 first.
  pause
  exit /b 1
)
echo Starting local edition server...
python "%APP_DIR%\server.py"
if errorlevel 1 (
  echo Failed to start local edition server.
  pause
)
