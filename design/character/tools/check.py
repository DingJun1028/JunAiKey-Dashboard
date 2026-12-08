#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""角色集靜態站自檢：資料同步、素材存在、引用完整、版本參數一致。"""
import json
import re
import subprocess
import sys
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
ok = 0
fail = 0
warn = 0


def check(label, cond, detail=""):
    global ok, fail
    if cond:
        ok += 1
        print(f"ok   {label}" + (f" — {detail}" if detail else ""))
    else:
        fail += 1
        print(f"FAIL {label}" + (f" — {detail}" if detail else ""))


html = (ROOT / "index.html").read_text(encoding="utf-8")

# 1. 內嵌動作資料與 data/actions.json 同步
m = re.search(r'<script id="action-data"[^>]*>(.*?)</script>', html, re.S)
check("找到內嵌 action-data", bool(m))
if m:
    inline = json.loads(m.group(1))
    external = json.loads((ROOT / "data/actions.json").read_text(encoding="utf-8"))
    same = inline == external
    check("內嵌與 data/actions.json 一致", same,
          f"{len(inline.get('actions', []))} 式" if same else "兩份資料不同步")
else:
    inline = {"actions": []}

# 2. 每式素材存在
missing = [a["id"] for a in inline["actions"] if not (ROOT / a["source"]).is_file()]
check(f"十四式素材齊全（{len(inline['actions'])}）", not missing, ", ".join(missing))

# 3. 必要欄位
required = {"id", "name", "cat", "source"}
bad = [a.get("id", "?") for a in inline["actions"] if not required <= set(a)]
check("動作必要欄位完整", not bad, ", ".join(bad))

# 4. HTML 本地引用存在
refs = re.findall(r'(?:src|href)="([^"]+)"', html)
local = [r for r in refs if not re.match(r"^(https?:|data:|#|//)", r)]
gone = [r for r in sorted(set(local)) if not (ROOT / r.split("?")[0]).is_file()]
check(f"HTML 本地引用（{len(set(local))} 筆）", not gone, ", ".join(gone))

# 5. 版本參數一致
vers = set(re.findall(r'(?:styles\.css|app\.js)\?v=([0-9A-Za-z._-]+)', html))
check("CSS/JS 版號一致", len(vers) <= 1, ", ".join(sorted(vers)) or "無版號")

# 6. app.js 語法
try:
    subprocess.run(["node", "--check", "app.js"], cwd=ROOT,
                   check=True, capture_output=True)
    check("app.js 語法", True)
except (subprocess.CalledProcessError, FileNotFoundError) as exc:
    check("app.js 語法", False, str(exc))

# 7. 必要錨點與對話框
anchors = [
    ("動作格 #action-grid", 'id="action-grid"'),
    ("篩選容器 .filters", 'class="filters"'),
    ("節奏表 #action-table", 'id="action-table"'),
    ("對話框 #action-dialog", 'id="action-dialog"'),
]
for label, needle in anchors:
    check(label, needle in html)

# 8. 品牌圖示尺寸
from PIL import Image  # noqa: E402

sizes = {
    "favicon-32.png": (32, 32),
    "apple-touch-icon-180.png": (180, 180),
    "icon-192.png": (192, 192),
    "icon-512.png": (512, 512),
    "og-card.jpg": (1200, 630),
}
badbrand = [f for f, wh in sizes.items()
            if not (ROOT / "assets/brand" / f).is_file()
            or Image.open(ROOT / "assets/brand" / f).size != wh]
check(f"品牌圖示（{len(sizes)} 檔，尺寸正確）", not badbrand, ", ".join(badbrand))

svg = ROOT / "assets/brand/favicon.svg"
check("向量圖示 favicon.svg", svg.is_file() and svg.stat().st_size < 2048)

og = ROOT / "assets/brand/og-card.jpg"
if og.is_file():
    im = Image.open(og)
    check("分享卡為基線式 JPEG（預覽器只解首掃描會破圖）",
          not im.info.get("progressive"), "progressive" if im.info.get("progressive") else "")
    check("分享卡檔案大小適中 <300KB", og.stat().st_size < 300 * 1024,
          f"{og.stat().st_size // 1024}KB")

# 9. 社群與圖示 meta
metas = {
    "og:type": 'property="og:type"',
    "og:title": 'property="og:title"',
    "og:description": 'property="og:description"',
    "og:image": 'property="og:image" content="assets/brand/og-card.jpg"',
    "og:image:width": 'property="og:image:width" content="1200"',
    "og:image:height": 'property="og:image:height" content="630"',
    "twitter:card": 'name="twitter:card"',
    "icon svg": 'rel="icon" href="assets/brand/favicon.svg"',
    "apple-touch-icon": 'rel="apple-touch-icon" href="assets/brand/apple-touch-icon-180.png"',
}
missing_meta = [k for k, needle in metas.items() if needle not in html]
check(f"head 標記完整（{len(metas)} 項）", not missing_meta, ", ".join(missing_meta))

print(f"\n{ok} ok, {fail} fail")
sys.exit(1 if fail else 0)