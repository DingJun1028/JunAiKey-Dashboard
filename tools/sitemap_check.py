#!/usr/bin/env python3
"""sitemap 對帳：每個 <loc> 都要有本地頁、要有 lastmod；可索引頁不得漏收。

用法：
    python3 tools/sitemap_check.py frontend
    python3 tools/sitemap_check.py frontend --online   # 另驗線上 200

exit 0 通過、exit 1 有問題。
"""
import argparse
import re
import sys
import urllib.request
import xml.dom.minidom as minidom
from pathlib import Path

BASE = "https://dingjun1028.github.io/JunAiKey-Dashboard/"


def page_path(root: Path, rel: str) -> Path:
    return root / rel / "index.html" if (rel == "" or rel.endswith("/")) else root / rel


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("root", nargs="?", default="frontend")
    ap.add_argument("--online", action="store_true")
    args = ap.parse_args()
    root = Path(args.root)
    sm = root / "sitemap.xml"

    try:
        doc = minidom.parse(str(sm))
    except Exception as exc:  # well-formed 是第一關
        print(f"sitemap_check: XML 解析失敗 — {exc}")
        return 1

    problems = []
    locs = []
    for url in doc.getElementsByTagName("url"):
        loc = url.getElementsByTagName("loc")[0].firstChild.data.strip()
        locs.append(loc)
        rel = loc.replace(BASE, "")
        if not page_path(root, rel).exists():
            problems.append(f"LOC 無本地頁：{rel or '/'}")
        if not url.getElementsByTagName("lastmod"):
            problems.append(f"缺 lastmod：{rel or '/'}")
        else:
            d = url.getElementsByTagName("lastmod")[0].firstChild.data.strip()
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d):
                problems.append(f"lastmod 格式錯：{rel or '/'} -> {d}")

    # 反向：可索引頁（排除 noindex 與 404）都要在 sitemap
    for f in sorted(root.rglob("*.html")):
        if f.name == "404.html":
            continue
        txt = f.read_text(encoding="utf-8", errors="ignore")
        if "noindex" in txt.lower():
            continue
        rel = str(f.parent.relative_to(root))
        url = BASE + (rel + "/" if rel != "." else "")
        if url not in locs:
            problems.append(f"可索引頁未入 sitemap：{rel or '/'}")

    if len(set(locs)) != len(locs):
        problems.append("sitemap 有重複 <loc>")

    if args.online:
        for loc in locs:
            try:
                with urllib.request.urlopen(loc, timeout=15) as r:
                    if r.status != 200:
                        problems.append(f"線上 {r.status}：{loc}")
            except Exception as exc:
                problems.append(f"線上抓取失敗：{loc} — {exc}")

    print(f"sitemap_check: {len(locs)} 筆 loc、{len(list(root.rglob('*.html')))} 個 html，"
          f"{len(problems)} 個問題")
    for p in problems:
        print("  " + p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())