#!/usr/bin/env python3
"""JunAiKey Dashboard 系統自檢。

檢查：manifest 必填欄位與圖示、HTML 資源引用、?v= 與 SW CACHE_VERSION 一致、無外部 script/style、
SW 預快取清單檔案存在、JS 語法。用法：python3 tools/check.py
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
errors = []
oks = []


def ok(msg):
    oks.append(msg)


def fail(msg):
    errors.append(msg)


def check_manifest():
    try:
        m = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        fail(f"manifest.json 無法解析：{e}")
        return None
    required = ["id", "name", "short_name", "start_url", "scope", "display",
                "background_color", "theme_color", "icons"]
    for k in required:
        if k not in m:
            fail(f"manifest.json 缺欄位 {k}")
    for icon in m.get("icons", []):
        if not (ROOT / icon["src"]).is_file():
            fail(f"manifest 圖示缺檔：{icon['src']}")
    for sc in m.get("shortcuts", []):
        if not (ROOT / sc["url"]).is_file():
            fail(f"manifest 捷徑目標缺檔：{sc['url']}")
    for shot in m.get("screenshots", []):
        if not (ROOT / shot["src"]).is_file():
            fail(f"manifest 截圖缺檔：{shot['src']}")
    ok(f"manifest.json 欄位齊備（icons×{len(m.get('icons', []))}, shortcuts×{len(m.get('shortcuts', []))}, screenshots×{len(m.get('screenshots', []))}）")
    return m


def check_html(path):
    text = (ROOT / path).read_text(encoding="utf-8")
    refs = re.findall(r'(?:src|href)="([^"#?]+)(?:\?[^"]*)?"', text)
    for ref in refs:
        if ref.startswith(("http://", "https://", "data:", "mailto:")):
            continue
        target = ROOT / ref
        if ref.endswith("/"):
            if not (target / "index.html").is_file():
                fail(f"{path} 目錄引用缺首頁：{ref}")
        elif not target.is_file():
            fail(f"{path} 引用缺檔：{ref}")
    ok(f"{path} 本地引用 {len(refs)} 筆皆存在")


def check_offline_assets():
    for name in ("index.html", "ai-chat.html", "canon.html"):
        text = (ROOT / name).read_text(encoding="utf-8")
        if "cdn.tailwindcss.com" in text:
            fail(f"{name} 仍引用 Tailwind CDN（應改用本地 css/tailwind.css）")
            continue
        ext = re.findall(r'<(?:script|link)[^>]+(?:src|href)="(https?://[^"]+)"', text)
        if ext:
            fail(f"{name} 有外部 script/style：{ext[0]}")
    tw = ROOT / "css" / "tailwind.css"
    if not tw.is_file() or tw.stat().st_size < 1000:
        fail("css/tailwind.css 缺失或過小，請先建置")
    else:
        ok(f"樣式本地化（tailwind.css {tw.stat().st_size}B，無 CDN）")


def check_versions():
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    m = re.search(r"const CACHE_VERSION = '([^']+)'", sw)
    if not m:
        fail("sw.js 找不到 CACHE_VERSION")
        return None
    ver = m.group(1)
    for path in ("index.html", "ai-chat.html", "canon.html"):
        text = (ROOT / path).read_text(encoding="utf-8")
        vers = set(re.findall(r"\?v=([0-9a-f]{8})\b", text))
        if vers != {ver}:
            fail(f"{path} 版本 {sorted(vers)} 與 CACHE_VERSION {ver} 不一致")
    ok(f"版本一致：{ver}")


def check_precache():
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    block = re.search(r"const PRECACHE_URLS = \[(.*?)\];", sw, re.S)
    if not block:
        fail("sw.js 找不到 PRECACHE_URLS")
        return
    urls = re.findall(r"'([^']+)'", block.group(1))
    for u in urls:
        if u == "./":
            continue
        if not (ROOT / u.lstrip("./")).is_file():
            fail(f"SW 預快取缺檔：{u}")
    ok(f"SW 預快取 {len(urls)} 筆路徑皆存在")


def check_js():
    for f in ("js/app.js", "js/chat.js", "js/utils.js", "sw.js", "tools/test-chat.mjs", "tools/test-status.mjs"):
        r = subprocess.run(["node", "--check", str(ROOT / f)],
                           capture_output=True, text=True)
        if r.returncode != 0:
            fail(f"{f} 語法錯誤：{r.stderr.strip()[:200]}")
    ok("JS/SW 語法檢查通過")


def check_py():
    import py_compile
    for f in sorted((ROOT / "tools").glob("*.py")):
        try:
            py_compile.compile(str(f), cfile="/tmp/_chk_" + f.stem + ".pyc", doraise=True)
        except py_compile.PyCompileError as e:
            fail(f"{f.name} 語法錯誤：{e.msg[:200]}")
    ok("Python 工具語法檢查通過")


def main():
    check_manifest()
    for p in ("index.html", "ai-chat.html", "canon.html"):
        check_html(p)
    check_versions()
    check_offline_assets()
    check_precache()
    check_js()
    check_py()

    for line in oks:
        print(f"ok   {line}")
    for line in errors:
        print(f"FAIL {line}")
    print(f"\n{'PASS' if not errors else 'FAILED'} — {len(oks)} ok, {len(errors)} fail")
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())