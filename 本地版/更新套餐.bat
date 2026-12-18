@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "APP_DIR="
if exist "%~dp0tools\fetch_data.py" set "APP_DIR=%~dp0"
if not defined APP_DIR if exist "%~dp0本地版\tools\fetch_data.py" set "APP_DIR=%~dp0本地版"
if not defined APP_DIR if exist "D:\号卡\本地版\tools\fetch_data.py" set "APP_DIR=D:\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\Desktop\号卡\本地版\tools\fetch_data.py" set "APP_DIR=%USERPROFILE%\Desktop\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\Desktop\本地版\tools\fetch_data.py" set "APP_DIR=%USERPROFILE%\Desktop\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\OneDrive\Desktop\号卡\本地版\tools\fetch_data.py" set "APP_DIR=%USERPROFILE%\OneDrive\Desktop\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\OneDrive\桌面\号卡\本地版\tools\fetch_data.py" set "APP_DIR=%USERPROFILE%\OneDrive\桌面\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\桌面\号卡\本地版\tools\fetch_data.py" set "APP_DIR=%USERPROFILE%\桌面\号卡\本地版"
if not defined APP_DIR if exist "%USERPROFILE%\桌面\本地版\tools\fetch_data.py" set "APP_DIR=%USERPROFILE%\桌面\本地版"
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
echo Fetching latest packages...
python "%APP_DIR%\tools\fetch_data.py" --fresh
if errorlevel 1 (
  echo Failed to fetch latest packages. Previous data was kept.
  pause
  exit /b 1
)
echo Package data updated.
pause
