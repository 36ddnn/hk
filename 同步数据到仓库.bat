@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "ROOT="
if exist "%~dp0tools\fetch_data.py" set "ROOT=%~dp0"
if not defined ROOT if exist "%~dp0..\tools\fetch_data.py" set "ROOT=%~dp0.."
if not defined ROOT if exist "%~dp0号卡\tools\fetch_data.py" set "ROOT=%~dp0号卡"
if not defined ROOT if exist "D:\号卡\tools\fetch_data.py" set "ROOT=D:\号卡"
if not defined ROOT if exist "%USERPROFILE%\Desktop\号卡\tools\fetch_data.py" set "ROOT=%USERPROFILE%\Desktop\号卡"
if not defined ROOT if exist "%USERPROFILE%\OneDrive\Desktop\号卡\tools\fetch_data.py" set "ROOT=%USERPROFILE%\OneDrive\Desktop\号卡"
if not defined ROOT if exist "%USERPROFILE%\OneDrive\桌面\号卡\tools\fetch_data.py" set "ROOT=%USERPROFILE%\OneDrive\桌面\号卡"
if not defined ROOT if exist "%USERPROFILE%\桌面\号卡\tools\fetch_data.py" set "ROOT=%USERPROFILE%\桌面\号卡"
if not defined ROOT (
  echo [错误] 未找到项目目录，请将项目放在 D:\号卡，或将本文件放在项目目录内。
  pause
  exit /b 1
)
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
cd /d "%ROOT%"

title 同步套餐数据到仓库

set "NO_PUSH=0"
if /i "%~1"=="--no-push" set "NO_PUSH=1"

where python >nul 2>nul
if errorlevel 1 (
  echo [错误] 未找到 Python，请先安装 Python 3。
  pause
  exit /b 1
)
where git >nul 2>nul
if errorlevel 1 (
  echo [错误] 未找到 Git，请先安装 Git。
  pause
  exit /b 1
)
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo [错误] 当前目录不是 Git 仓库。
  pause
  exit /b 1
)

set "CRED_FILE=%ROOT%\.git-credentials"
if not exist "%CRED_FILE%" (
  echo [错误] 未找到 GitHub 令牌凭据文件：%CRED_FILE%
  echo 请将访问令牌保存为 https://用户名:令牌@github.com，然后重新运行。
  pause
  exit /b 1
)
git config --local --replace-all credential.helper "store --file=%CRED_FILE%"
set "GIT_TERMINAL_PROMPT=0"

echo [1/4] 正在从全部来源获取最新套餐数据...
set "PYTHONIOENCODING=utf-8"
set "PYTHONUTF8=1"
python "tools\fetch_data.py" --fresh
if errorlevel 1 (
  echo [错误] 数据获取失败，data/packages.js 未提交也未推送。
  pause
  exit /b 1
)

git diff --quiet HEAD -- "data/packages.js"
if errorlevel 1 goto :changed
echo [2/4] data/packages.js 没有变化，无需提交。
goto :done

:changed
echo [2/4] 正在提交 data/packages.js...
git add -- "data/packages.js"
git commit --only -m "Update package data (%date% %time%)" -- "data/packages.js"
if errorlevel 1 (
  echo [错误] Git 提交失败，未推送任何内容。
  pause
  exit /b 1
)

if "%NO_PUSH%"=="1" (
  echo [3/4] 已在本地创建提交，跳过推送。
  goto :done
)

echo [3/4] 正在推送到远程仓库...
git push origin HEAD
if not errorlevel 1 goto :pushed
echo [警告] 推送失败，正在基于远程仓库变基后重试...
git pull --rebase --autostash
if errorlevel 1 (
  echo [错误] 自动变基失败，请解决 Git 冲突后重新运行本文件。
  pause
  exit /b 1
)
git push origin HEAD
if errorlevel 1 (
  echo [错误] 再次推送失败，请检查网络和 GitHub 令牌凭据。
  pause
  exit /b 1
)

:pushed
echo [4/4] 完成，最新的 data/packages.js 已推送到仓库。
:done
exit /b 0
