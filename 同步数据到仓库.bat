@echo off
chcp 65001 >nul
setlocal EnableExtensions

set "REPO_URL=https://github.com/36ddnn/hk.git"

rem 定位项目目录：只依赖脚本自身位置和常见用户目录，不绑定盘符或用户名
set "ROOT="
if exist "%~dp0tools\fetch_data.py" set "ROOT=%~dp0"
if not defined ROOT if exist "%~dp0..\tools\fetch_data.py" set "ROOT=%~dp0.."
if not defined ROOT for /d %%D in ("%~dp0*") do if not defined ROOT if exist "%%~fD\tools\fetch_data.py" set "ROOT=%%~fD"
if not defined ROOT call :find_under "%USERPROFILE%\Desktop"
if not defined ROOT call :find_under "%USERPROFILE%\OneDrive\Desktop"
if not defined ROOT call :find_under "%USERPROFILE%\桌面"
if not defined ROOT call :find_under "%USERPROFILE%\OneDrive\桌面"
if not defined ROOT call :find_under "%USERPROFILE%\Documents"
if not defined ROOT call :find_under "%USERPROFILE%\Documents\我最近的文档"
if not defined ROOT call :find_under "%USERPROFILE%\Downloads"
if not defined ROOT call :find_under "%USERPROFILE%\下载"

if defined ROOT goto :root_ready
echo.
echo 未自动找到项目目录。请输入包含 tools\fetch_data.py 的项目文件夹完整路径，然后按回车。
set "ROOT="
set /p "ROOT=项目路径："
if not defined ROOT goto :no_root

:root_ready
set "ROOT=%ROOT:"=%"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
if not exist "%ROOT%\tools\fetch_data.py" goto :no_root
cd /d "%ROOT%"

title 同步套餐数据到仓库

set "NO_PUSH=0"
if /i "%~1"=="--no-push" set "NO_PUSH=1"

set "PYTHON="
python --version >nul 2>nul
if not errorlevel 1 set "PYTHON=python"
if not defined PYTHON (
  py -3 --version >nul 2>nul
  if not errorlevel 1 set "PYTHON=py -3"
)
if not defined PYTHON goto :no_python

git --version >nul 2>nul
if errorlevel 1 goto :no_git

rem 没有 .git 时自动初始化，并按远程 main 恢复索引（不改动已有文件）
set "NEW_REPO=0"
git rev-parse --is-inside-work-tree >nul 2>nul
if not errorlevel 1 goto :repo_ready
echo 当前目录还不是 Git 仓库，正在初始化并关联远程仓库...
git init >nul
git symbolic-ref HEAD refs/heads/main
set "NEW_REPO=1"
:repo_ready
git remote get-url origin >nul 2>nul
if errorlevel 1 git remote add origin "%REPO_URL%"

set "CRED_FILE=%ROOT%\.git-credentials"
if exist "%CRED_FILE%" goto :creds_ready
echo.
echo 首次在此电脑使用需要 GitHub 访问令牌（需要该仓库的写入权限）。
echo 令牌只保存在本机项目目录的 .git-credentials 中，不会上传到仓库。
echo 生成地址：https://github.com/settings/tokens
if not defined GH_TOKEN set /p "GH_TOKEN=请输入 GitHub 访问令牌后按回车："
if not defined GH_TOKEN goto :no_token
%PYTHON% -c "import os; open(os.environ['CRED_FILE'],'w',encoding='ascii',newline='').write('https://36ddnn:' + os.environ['GH_TOKEN'].strip() + '@github.com')"
if errorlevel 1 goto :save_token_failed
set "GH_TOKEN="
echo 令牌已保存到本机项目目录。
:creds_ready
git config --local --replace-all credential.helper "store --file=.git-credentials"
set "GIT_TERMINAL_PROMPT=0"

if "%NO_PUSH%"=="1" goto :remote_ready
echo 正在验证 GitHub 访问权限...
git ls-remote origin main >nul 2>nul
if errorlevel 1 goto :remote_failed
:remote_ready

if "%NEW_REPO%"=="1" goto :fetch_new_repo
echo 正在同步远程仓库的最新提交...
git pull --rebase --autostash origin main
if errorlevel 1 goto :pull_failed
goto :remote_synced

:fetch_new_repo
echo 正在获取远程仓库的提交信息...
git fetch origin main
if errorlevel 1 goto :remote_failed
git reset --mixed origin/main >nul
git branch --set-upstream-to=origin/main main >nul 2>nul
echo 已完成远程仓库关联。
:remote_synced

echo [1/4] 正在从全部来源获取最新套餐数据...
set "PYTHONIOENCODING=utf-8"
set "PYTHONUTF8=1"
%PYTHON% "tools\fetch_data.py" --fresh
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
git pull --rebase --autostash origin main
if errorlevel 1 goto :rebase_failed
git push origin HEAD
if errorlevel 1 goto :push_failed

:pushed
echo [4/4] 完成，最新的 data/packages.js 已推送到仓库。
:done
exit /b 0

:find_under
if defined ROOT goto :eof
if not exist "%~1" goto :eof
for /d %%D in ("%~1\*") do if not defined ROOT if exist "%%~fD\tools\fetch_data.py" set "ROOT=%%~fD"
goto :eof

:no_root
echo.
echo [错误] 未找到项目目录。请把本文件放在项目根目录内运行，或在提示时输入正确路径。
echo 项目目录需要包含 tools\fetch_data.py。
pause
exit /b 1

:no_python
echo.
echo [错误] 未找到 Python 3，请先安装 Python 3 并勾选 Add Python to PATH。
pause
exit /b 1

:no_git
echo.
echo [错误] 未找到 Git，请先安装 Git for Windows。
pause
exit /b 1

:no_token
echo.
echo [错误] 未输入 GitHub 访问令牌，已取消。
pause
exit /b 1

:save_token_failed
echo.
echo [错误] 保存 GitHub 访问令牌失败，请检查项目目录的写入权限。
pause
exit /b 1

:remote_failed
echo.
echo [错误] 无法连接远程仓库，或 GitHub 访问令牌无效、没有写入权限。
echo 请检查网络；如果令牌已更换，请删除 .git-credentials 后重新运行。
pause
exit /b 1

:pull_failed
echo.
echo [错误] 同步远程仓库最新提交失败，请解决 Git 提示的问题后重试。
pause
exit /b 1

:rebase_failed
echo.
echo [错误] 自动变基失败，请解决 Git 冲突后重新运行本文件。
pause
exit /b 1

:push_failed
echo.
echo [错误] 再次推送失败，请检查网络和 GitHub 令牌凭据。
pause
exit /b 1
