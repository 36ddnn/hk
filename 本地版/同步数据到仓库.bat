@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "SYNC="
if exist "%~dp0..\同步数据到仓库.bat" set "SYNC=%~dp0..\同步数据到仓库.bat"
if not defined SYNC if exist "D:\号卡\同步数据到仓库.bat" set "SYNC=D:\号卡\同步数据到仓库.bat"
if not defined SYNC if exist "%USERPROFILE%\Desktop\号卡\同步数据到仓库.bat" set "SYNC=%USERPROFILE%\Desktop\号卡\同步数据到仓库.bat"
if not defined SYNC if exist "%USERPROFILE%\OneDrive\Desktop\号卡\同步数据到仓库.bat" set "SYNC=%USERPROFILE%\OneDrive\Desktop\号卡\同步数据到仓库.bat"
if not defined SYNC if exist "%USERPROFILE%\OneDrive\桌面\号卡\同步数据到仓库.bat" set "SYNC=%USERPROFILE%\OneDrive\桌面\号卡\同步数据到仓库.bat"
if not defined SYNC if exist "%USERPROFILE%\桌面\号卡\同步数据到仓库.bat" set "SYNC=%USERPROFILE%\桌面\号卡\同步数据到仓库.bat"
if not defined SYNC (
  echo [错误] 未找到同步脚本，请将项目放在 D:\号卡，或将本文件放在项目目录内。
  pause
  exit /b 1
)
call "%SYNC%" %*
