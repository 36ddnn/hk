#!/usr/bin/env python3
"""采集最新套餐并提交、推送 data/packages.js。

批处理入口只负责定位项目和 Python，保持纯 ASCII；这里负责全部中文提示和
Git 流程。这样可以避开旧版 Windows cmd 在 chcp 65001 下输出 UTF-8 时出现
"The system cannot write to the specified device." 的问题。
"""
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO_URL = "https://github.com/36ddnn/hk.git"
CRED_FILE = ROOT / ".git-credentials"


def say(text=""):
    print(text, flush=True)


def set_title(text):
    if os.name != "nt":
        return
    try:
        import ctypes
        ctypes.windll.kernel32.SetConsoleTitleW(text)
    except Exception:
        pass


def git_env():
    env = os.environ.copy()
    env["GIT_TERMINAL_PROMPT"] = "0"
    return env


def git(args, quiet=False):
    if quiet:
        result = subprocess.run(
            ["git", *args],
            cwd=str(ROOT),
            env=git_env(),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return result.returncode
    return subprocess.run(["git", *args], cwd=str(ROOT), env=git_env()).returncode


def save_credentials():
    say()
    say("首次在此电脑使用需要 GitHub 访问令牌（需要该仓库的写入权限）。")
    say("令牌只保存在本机项目目录的 .git-credentials 中，不会上传到仓库。")
    say("生成地址：https://github.com/settings/tokens")
    token = os.environ.get("GH_TOKEN", "").strip()
    if not token:
        try:
            token = input("请输入 GitHub 访问令牌后按回车：").strip()
        except EOFError:
            token = ""
    if not token:
        say()
        say("[错误] 未输入 GitHub 访问令牌，已取消。")
        return False
    try:
        with open(CRED_FILE, "w", encoding="ascii", newline="") as handle:
            handle.write("https://36ddnn:" + token + "@github.com")
    except Exception:
        say()
        say("[错误] 保存 GitHub 访问令牌失败，请检查项目目录的写入权限。")
        return False
    os.environ.pop("GH_TOKEN", None)
    say("令牌已保存到本机项目目录。")
    return True


def main():
    no_push = "--no-push" in sys.argv[1:]
    set_title("同步套餐数据到仓库")

    if shutil.which("git") is None:
        say()
        say("[错误] 未找到 Git，请先安装 Git for Windows。")
        return 1

    new_repo = False
    if git(["rev-parse", "--is-inside-work-tree"], quiet=True) != 0:
        say("当前目录还不是 Git 仓库，正在初始化并关联远程仓库...")
        if git(["init"], quiet=True) != 0:
            say("[错误] Git 仓库初始化失败。")
            return 1
        git(["symbolic-ref", "HEAD", "refs/heads/main"], quiet=True)
        new_repo = True

    if git(["remote", "get-url", "origin"], quiet=True) != 0:
        if git(["remote", "add", "origin", REPO_URL], quiet=True) != 0:
            say("[错误] 无法关联远程仓库 origin。")
            return 1

    if not CRED_FILE.exists() and not save_credentials():
        return 1

    git(["config", "--local", "--replace-all", "credential.helper", "store --file=.git-credentials"], quiet=True)

    if not no_push:
        say("正在验证 GitHub 访问权限...")
        if git(["ls-remote", "origin", "main"], quiet=True) != 0:
            show_remote_failed()
            return 1

    if new_repo:
        say("正在获取远程仓库的提交信息...")
        if git(["fetch", "origin", "main"]) != 0:
            show_remote_failed()
            return 1
        git(["reset", "--mixed", "origin/main"], quiet=True)
        git(["branch", "--set-upstream-to=origin/main", "main"], quiet=True)
        say("已完成远程仓库关联。")
    else:
        say("正在同步远程仓库的最新提交...")
        if git(["pull", "--rebase", "--autostash", "origin", "main"]) != 0:
            say()
            say("[错误] 同步远程仓库最新提交失败，请解决 Git 提示的问题后重试。")
            return 1

    say("[1/4] 正在从全部来源获取最新套餐数据...")
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    env["PYTHONUTF8"] = "1"
    proc = subprocess.run(
        [sys.executable, str(ROOT / "tools" / "fetch_data.py"), "--fresh"],
        cwd=str(ROOT),
        env=env,
    )
    if proc.returncode != 0:
        say("[错误] 数据获取失败，data/packages.js 未提交也未推送。")
        return 1

    if git(["diff", "--quiet", "HEAD", "--", "data/packages.js"], quiet=True) == 0:
        say("[2/4] data/packages.js 没有变化，无需提交。")
        return 0

    say("[2/4] 正在提交 data/packages.js...")
    if git(["add", "--", "data/packages.js"]) != 0:
        say("[错误] Git 暂存失败，未推送任何内容。")
        return 1
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    if git(["commit", "--only", "-m", "Update package data (" + stamp + ")", "--", "data/packages.js"]) != 0:
        say("[错误] Git 提交失败，未推送任何内容。")
        return 1

    if no_push:
        say("[3/4] 已在本地创建提交，跳过推送。")
        return 0

    say("[3/4] 正在推送到远程仓库...")
    if git(["push", "origin", "HEAD"]) == 0:
        say("[4/4] 完成，最新的 data/packages.js 已推送到仓库。")
        return 0

    say("[警告] 推送失败，正在基于远程仓库变基后重试...")
    if git(["pull", "--rebase", "--autostash", "origin", "main"]) != 0:
        say()
        say("[错误] 自动变基失败，请解决 Git 冲突后重新运行本文件。")
        return 1
    if git(["push", "origin", "HEAD"]) != 0:
        say()
        say("[错误] 再次推送失败，请检查网络和 GitHub 令牌凭据。")
        return 1
    say("[4/4] 完成，最新的 data/packages.js 已推送到仓库。")
    return 0


def show_remote_failed():
    say()
    say("[错误] 无法连接远程仓库，或 GitHub 访问令牌无效、没有写入权限。")
    say("请检查网络；如果令牌已更换，请删除 .git-credentials 后重新运行。")


if __name__ == "__main__":
    sys.exit(main())
