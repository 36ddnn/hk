@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "APP_DIR="
if exist "%~dp0tools\fetch_data.py" set "APP_DIR=%~dp0"
if not defined APP_DIR if exist "%~dp0本地版\tools\fetch_data.py" set "APP_DIR=%~dp0本地版"
if not defined APP_DIR if exist "%~dp0..\本地版\tools\fetch_data.py" set "APP_DIR=%~dp0..\本地版"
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
echo 正在获取最新套餐数据...
python "%APP_DIR%\tools\fetch_data.py" --fresh
if errorlevel 1 (
  echo 获取最新套餐数据失败，已保留之前的数据。
  pause
  exit /b 1
)
echo 套餐数据已更新。
pause