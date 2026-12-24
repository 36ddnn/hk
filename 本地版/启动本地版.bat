@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "APP_DIR="
if exist "%~dp0server.py" set "APP_DIR=%~dp0"
if not defined APP_DIR if exist "%~dp0本地版\server.py" set "APP_DIR=%~dp0本地版"
if not defined APP_DIR if exist "%~dp0..\本地版\server.py" set "APP_DIR=%~dp0..\本地版"
if not defined APP_DIR (
  echo [错误] 未找到本地版目录，请将本文件保留在项目的 本地版 文件夹内运行。
  pause
  exit /b 1
)
if "%APP_DIR:~-1%"=="\" set "APP_DIR=%APP_DIR:~0,-1%"
cd /d "%APP_DIR%"

where python >nul 2>nul
if errorlevel 1 (
  echo [错误] 未找到 Python，请先安装 Python 3。
  pause
  exit /b 1
)
echo 正在启动本地版服务...
python "%APP_DIR%\server.py"
if errorlevel 1 (
  echo 本地版服务启动失败。
  pause
)