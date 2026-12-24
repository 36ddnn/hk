@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "SYNC="
if exist "%~dp0..\同步数据到仓库.bat" set "SYNC=%~dp0..\同步数据到仓库.bat"
if not defined SYNC if exist "%~dp0..\..\同步数据到仓库.bat" set "SYNC=%~dp0..\..\同步数据到仓库.bat"
if not defined SYNC (
  echo [错误] 未找到项目根目录的同步脚本，请将本文件保留在项目的 本地版 文件夹内运行。
  pause
  exit /b 1
)
call "%SYNC%" %*
