#!/usr/bin/env python3
"""采集最新套餐并提交、推送 data/packages.js。

批处理入口只负责定位项目和 Python，保持纯 ASCII；这里负责全部中文提示和
Git 流程。这样可以避开旧版 Windows cmd 在 chcp 65001 下输出 UTF-8 时出现
"The system cannot write to the specified device." 的问题。
"""
import base64
import json
import os
import shutil
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO_URL = "https://github.com/36ddnn/hk.git"
CRED_FILE = ROOT / ".git-credentials"
REPO_OWNER = "36ddnn"
REPO_NAME = "hk"
BRANCH = "main"
DATA_REL = "data/packages.js"
API_BASE = os.environ.get("GITHUB_API_BASE", "https://api.github.com").rstrip("/")
CA_BUNDLE = ROOT / "runtime" / "certs" / "cacert.pem"


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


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


def find_git():
    """找到 Git；没有时返回 None，交给 GitHub 接口方案。"""
    path = shutil.which("git")
    if path:
        return path
    bases = []
    for name in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
        value = os.environ.get(name)
        if value:
            bases.extend([Path(value) / "Git", Path(value) / "Programs" / "Git"])
    for base in bases:
        candidate = base / "cmd" / "git.exe"
        if candidate.is_file():
            os.environ["PATH"] = str(candidate.parent) + os.pathsep + os.environ.get("PATH", "")
            return str(candidate)
    return None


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


def saved_token():
    try:
        text = CRED_FILE.read_text(encoding="ascii").strip()
    except Exception:
        return ""
    prefix = "https://36ddnn:"
    suffix = "@github.com"
    if text.startswith(prefix) and text.endswith(suffix):
        return text[len(prefix):-len(suffix)].strip()
    return ""


def ensure_token():
    token = os.environ.get("GH_TOKEN", "").strip() or saved_token()
    if token:
        return token
    if not save_credentials():
        return ""
    return saved_token()


def api_request(method, url, token, payload=None, timeout=45):
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + token,
        "User-Agent": "haoka-sync",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    data = None
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        context = ssl.create_default_context(cafile=str(CA_BUNDLE)) if CA_BUNDLE.is_file() else None
        with urllib.request.urlopen(request, timeout=timeout, context=context) as response:
            raw = response.read()
            return response.status, json.loads(raw.decode("utf-8") or "null")
    except urllib.error.HTTPError as exc:
        message = ""
        try:
            message = json.loads(exc.read().decode("utf-8")).get("message", "")
        except Exception:
            pass
        raise ApiError(exc.code, message or ("HTTP %s" % exc.code))
    except Exception as exc:
        raise ApiError(0, str(exc))


def show_api_failed(status, message):
    say()
    if status in (401, 403):
        say("[错误] GitHub 访问令牌无效，或没有该仓库的写入权限。")
        say("请确认令牌包含 repo 权限；如果令牌已更换，请删除 .git-credentials 后重新运行。")
    elif status == 404:
        say("[错误] 在 GitHub 上找不到仓库或 data/packages.js，请检查仓库是否可访问。")
    elif status == 0:
        say("[错误] 无法连接 GitHub：%s" % message)
    else:
        say("[错误] GitHub 返回错误（%s）：%s" % (status, message))


def fetch_latest():
    say("[1/4] 正在从全部来源获取最新套餐数据...")
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    env["PYTHONUTF8"] = "1"
    proc = subprocess.run(
        [sys.executable, "-S", str(ROOT / "tools" / "fetch_data.py"), "--fresh"],
        cwd=str(ROOT),
        env=env,
    )
    if proc.returncode != 0:
        say("[错误] 数据获取失败，data/packages.js 未提交也未推送。")
        return False
    return True


def sync_via_api(no_push):
    """没装 Git 时，用 GitHub Contents API 直接更新 data/packages.js。"""
    say("未检测到 Git，将使用 GitHub 网页接口直接更新 data/packages.js。")
    token = ""
    remote_url = "%s/repos/%s/%s/contents/%s" % (API_BASE, REPO_OWNER, REPO_NAME, DATA_REL)
    sha = ""
    if not no_push:
        token = ensure_token()
        if not token:
            return 1
        say("正在验证 GitHub 访问权限...")
        try:
            _, meta = api_request("GET", remote_url + "?ref=" + BRANCH, token)
            sha = str(meta.get("sha") or "")
        except ApiError as exc:
            show_api_failed(exc.status, exc.message)
            return 1
        if not sha:
            say("[错误] 无法读取远程 data/packages.js 的版本信息。")
            return 1
    if not fetch_latest():
        return 1
    if no_push:
        say("[2/4] 已更新本地 data/packages.js，跳过上传。")
        return 0

    content = (ROOT / DATA_REL).read_bytes()
    stamp = time.strftime("%Y-%m-%d %H:%M:%S")
    payload = {
        "message": "Update package data (" + stamp + ")",
        "content": base64.b64encode(content).decode("ascii"),
        "sha": sha,
        "branch": BRANCH,
    }
    for attempt in range(3):
        say("[2/4] 正在上传 data/packages.js...")
        try:
            api_request("PUT", remote_url, token, payload)
            say("[4/4] 完成，最新的 data/packages.js 已上传到仓库。")
            return 0
        except ApiError as exc:
            if exc.status in (409, 422) and attempt < 2:
                say("[警告] 远程数据刚刚更新，正在重新读取版本信息后重试...")
                try:
                    _, meta = api_request("GET", remote_url + "?ref=" + BRANCH, token)
                    payload["sha"] = str(meta.get("sha") or "")
                except ApiError as retry_exc:
                    show_api_failed(retry_exc.status, retry_exc.message)
                    return 1
                continue
            show_api_failed(exc.status, exc.message)
            return 1
    return 1


def main():
    no_push = "--no-push" in sys.argv[1:]
    set_title("同步套餐数据到仓库")

    if find_git() is None:
        return sync_via_api(no_push)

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

    if not fetch_latest():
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
