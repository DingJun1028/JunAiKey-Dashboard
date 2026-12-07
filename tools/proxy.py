#!/usr/bin/env python3
"""同源代理 + 靜態伺服器，供本機測試 AI 對話頁。

用法：
    python3 tools/proxy.py            # http://127.0.0.1:8080/
    python3 tools/proxy.py 9000       # 自訂埠

瀏覽器開 http://127.0.0.1:8080/ai-chat.html，端點欄可留預設
（頁面偵測 localhost 會自動走同源 /api/*，沒有 CORS 問題；金鑰仍只留在瀏覽器）。
"""
import json
import os
import sys
import urllib.request
import urllib.error
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

UPSTREAM = (
    os.environ.get("NANOMUSE_UPSTREAM")
    or os.environ.get("JUNaiKEY_UPSTREAM")
    or "https://cloud.nanomuse.cn/v1"
)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API_PREFIX = "/api/"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_POST(self):
        if not self.path.startswith(API_PREFIX):
            self.send_error(404, "Only /api/* is proxied")
            return
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length)
        target = UPSTREAM.rstrip("/") + "/" + self.path[len(API_PREFIX):]
        req = urllib.request.Request(target, data=body, method="POST")
        for key in ("Content-Type", "Authorization"):
            if self.headers.get(key):
                req.add_header(key, self.headers[key])
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = resp.read()
                self.send_response(resp.status)
                self.send_header("Content-Type", resp.headers.get("Content-Type", "application/json"))
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
        except urllib.error.HTTPError as e:
            data = e.read()
            self.send_response(e.code)
            self.send_header("Content-Type", e.headers.get("Content-Type", "application/json"))
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:  # noqa: BLE001
            msg = json.dumps({"error": {"message": str(e), "type": "proxy"}}).encode()
            self.send_response(502)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)

    def log_message(self, fmt, *args):
        sys.stderr.write("[proxy] %s\n" % (fmt % args))


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"proxy + static on http://127.0.0.1:{port}/  (upstream: {UPSTREAM})")
    srv.serve_forever()