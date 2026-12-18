#!/usr/bin/env python3
"""Local edition server.

Serves the local-edition static files. Every request for /data/packages.js
runs tools/fetch_data.py --fresh, so each page visit gets the latest packages
from the three source sites.
"""
import argparse
import os
import subprocess
import sys
import threading
import time
import urllib.parse
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "data" / "packages.js"
REFRESH_LOCK = threading.Lock()
REFRESH_TIMEOUT = 300


def refresh_data():
    env = os.environ.copy()
    env["PYTHONIOENCODING"] = "utf-8"
    started = time.time()
    print("[refresh] fetching latest packages from all sources...", flush=True)
    proc = subprocess.run(
        [sys.executable, str(ROOT / "tools" / "fetch_data.py"), "--fresh"],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=env,
        timeout=REFRESH_TIMEOUT,
    )
    if proc.stdout.strip():
        print(proc.stdout.strip(), flush=True)
    if proc.stderr.strip():
        print(proc.stderr.strip(), file=sys.stderr, flush=True)
    if proc.returncode != 0:
        raise RuntimeError("fetch_data.py exited with code %s" % proc.returncode)
    print("[refresh] done in %.1fs" % (time.time() - started), flush=True)
    return DATA_FILE.read_text(encoding="utf-8")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path
        if path != "/data/packages.js":
            return super().do_GET()

        with REFRESH_LOCK:
            try:
                body = refresh_data()
                failed = False
            except Exception as exc:  # noqa: BLE001
                print("[refresh] failed: %s" % exc, file=sys.stderr, flush=True)
                if not DATA_FILE.exists():
                    self.send_error(503, "Package data unavailable")
                    return
                body = DATA_FILE.read_text(encoding="utf-8")
                failed = True

        data = body.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/javascript; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        if failed:
            self.send_header("X-Refresh-Failed", "1")
        self.end_headers()
        self.wfile.write(data)

    def end_headers(self):
        if self.path and urllib.parse.urlparse(self.path).path != "/data/packages.js":
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("[http] " + fmt % args, flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8787)
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()

    try:
        server = ThreadingHTTPServer((args.host, args.port), Handler)
    except OSError as exc:
        print("Cannot start local server on %s:%s: %s" % (args.host, args.port, exc))
        return 1

    url = "http://%s:%s/" % (args.host, args.port)
    print("Local edition: " + url)
    print("Close this window to stop the server.")
    if not args.no_open:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
