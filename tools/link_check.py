#!/usr/bin/env python3
"""frontend/ 內部連結掃描（無外部依賴）。

規則：
- 只掃 frontend/**/*.html，抽 href/src 屬性
- 跳過外連（http/https/mailto/data/javascript/tel）、空值、純 #、JS 模板 ${...}
- 以 / 開頭 → 視為站台根（frontend/）；其餘相對頁面目錄解析
- 目標是目錄時檢查 index.html
- 有 --online 時，對本地不存在的目標改打線上網址（抓「宣告了但沒部署」）
exit 0 全通、exit 1 有斷鏈
"""
import argparse
import posixpath
import re
import sys
import urllib.request
from pathlib import Path

SITE = "https://dingjun1028.github.io/JunAiKey-Dashboard/"
PAT = re.compile(r'(?:href|src)="([^"]+)"')
SKIP = ("http://", "https://", "mailto:", "data:", "javascript:", "tel:", "#")


def targets(root: Path):
    out = set()
    for f in sorted(root.rglob("*.html")):
        rel_dir = posixpath.dirname(f.relative_to(root).as_posix())
        for m in PAT.finditer(f.read_text(encoding="utf-8", errors="ignore")):
            u = m.group(1).strip()
            if not u or u.startswith(SKIP) or "${" in u:
                continue
            u = u.split("#")[0].split("?")[0]
            if not u:
                continue
            if u.startswith("/"):
                rel = posixpath.normpath(u.lstrip("/"))
            else:
                rel = posixpath.normpath(posixpath.join(rel_dir or ".", u))
            out.add((rel, u, f.relative_to(root).as_posix()))
    return out


def exists(root: Path, rel: str) -> bool:
    """frontend/ 為主；`frontend/dist/` 是 CI 疊加層（assets、css 由建置產生）。"""
    for base in (root, root / "dist"):
        p = base / rel
        if p.exists() or (p / "index.html").exists():
            return True
    return False


BUILD = re.compile(r"^(?:assets/[^/]+\.js|css/[^/]+\.css)$")


def online(code_url: str) -> bool:
    try:
        with urllib.request.urlopen(code_url, timeout=15) as r:
            return r.status == 200
    except Exception:
        return False


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("root", nargs="?", default="frontend")
    ap.add_argument("--online", action="store_true")
    a = ap.parse_args()
    root = Path(a.root)
    items = targets(root)
    bad = []
    artifacts = 0
    for rel, raw, src in sorted(items):
        if exists(root, rel):
            continue
        if BUILD.match(rel):
            # 建置產物（vite／tailwind）只在 CI 的 frontend/dist 產生
            artifacts += 1
            if a.online and not (online(SITE + rel)):
                bad.append((raw, rel, src, "build-artifact-missing-online"))
            continue
        if a.online and (online(SITE + rel) or online(SITE + rel.rstrip("/") + "/")):
            bad.append((raw, rel, src, "local-missing/online-ok"))
        else:
            bad.append((raw, rel, src, "broken"))
    broken = [b for b in bad if b[3] == "broken"]
    print(f"link_check: {len(items)} targets from {len(list(root.rglob('*.html')))} pages, "
          f"{artifacts} build-artifact(s), {len(broken)} broken")
    for raw, rel, src, kind in bad:
        print(f"  {kind}: {raw} -> {rel} (in {src})")
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main())