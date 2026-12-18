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
  echo [error] Project folder not found. Keep it at D:\号卡 or put this file inside the project folder.
  pause
  exit /b 1
)
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
cd /d "%ROOT%"

title Sync package data to repository

set "NO_PUSH=0"
if /i "%~1"=="--no-push" set "NO_PUSH=1"

where python >nul 2>nul
if errorlevel 1 (
  echo [error] Python not found. Please install Python 3 first.
  pause
  exit /b 1
)
where git >nul 2>nul
if errorlevel 1 (
  echo [error] Git not found. Please install Git first.
  pause
  exit /b 1
)
git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo [error] This folder is not a Git repository.
  pause
  exit /b 1
)

set "CRED_FILE=%ROOT%\.git-credentials"
if not exist "%CRED_FILE%" (
  echo [error] GitHub token credential file not found: %CRED_FILE%
  echo Save your access token as https://USER:TOKEN@github.com, then run again.
  pause
  exit /b 1
)
git config --local --replace-all credential.helper "store --file=%CRED_FILE%"
set "GIT_TERMINAL_PROMPT=0"

echo [1/4] Fetching latest package data from all sources...
set "PYTHONIOENCODING=utf-8"
set "PYTHONUTF8=1"
python "tools\fetch_data.py" --fresh
if errorlevel 1 (
  echo [error] Fetch failed. data/packages.js was not committed or pushed.
  pause
  exit /b 1
)

git diff --quiet HEAD -- "data/packages.js"
if errorlevel 1 goto :changed
echo [2/4] No changes in data/packages.js. Nothing to commit.
goto :done

:changed
echo [2/4] Committing data/packages.js only...
git add -- "data/packages.js"
git commit --only -m "Update package data (%date% %time%)" -- "data/packages.js"
if errorlevel 1 (
  echo [error] Git commit failed. Nothing was pushed.
  pause
  exit /b 1
)

if "%NO_PUSH%"=="1" (
  echo [3/4] Commit created locally; push skipped.
  goto :done
)

echo [3/4] Pushing to the remote repository...
git push origin HEAD
if not errorlevel 1 goto :pushed
echo [warn] Push failed; trying to rebase on the remote and retry...
git pull --rebase --autostash
if errorlevel 1 (
  echo [error] Automatic rebase failed. Resolve the Git conflict, then run this file again.
  pause
  exit /b 1
)
git push origin HEAD
if errorlevel 1 (
  echo [error] Push failed again. Check your network and GitHub token credentials.
  pause
  exit /b 1
)

:pushed
echo [4/4] Done. Latest data/packages.js was pushed to the repository.
:done
exit /b 0
