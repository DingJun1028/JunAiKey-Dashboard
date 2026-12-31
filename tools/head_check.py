#!/usr/bin/env python3
"""Head meta guard: every indexable page must ship a complete share/SEO head.

Rules
1. Pages carrying <meta name="robots" content="noindex..."> are exempt from
   OG/Twitter requirements but must keep a <title>.
2. All other pages must have: description, canonical, og:title, og:description,
   og:url, og:type, og:site_name, og:image, twitter:card, twitter:image.
3. canonical must equal og:url.
4. og:url must equal BASE + the page's deployed path.
5. og:image / twitter:image must be absolute https and, when they point at this
   site, the referenced file must exist in the tree.

Exit 1 on any violation so CI can block the deploy.
"""
import os
import re
import sys

BASE = "https://dingjun1028.github.io/JunAiKey-Dashboard/"
ROOT = sys.argv[1] if len(sys.argv) > 1 else "frontend"
REQUIRED = [
    "description", "og:title", "og:description", "og:url", "og:type",
    "og:site_name", "og:image", "twitter:card", "twitter:image",
]
SKIP_DIRS = {"assets", "node_modules", "dist", "img", "brand", "css", "js", "og"}


def deployed_path(rel):
    """frontend/a/index.html -> a/ ; frontend/os.html -> os.html"""
    d = os.path.dirname(rel).replace(os.sep, "/")
    if rel.endswith("index.html"):
        return (d + "/") if d else ""
    return rel.replace(os.sep, "/")


def meta(content, key, attr="property"):
    m = re.search(r'<meta\s+%s="%s"\s+content="([^"]*)"' % (attr, re.escape(key)), content)
    if not m:
        m = re.search(r'<meta\s+content="([^"]*)"\s+%s="%s"' % (attr, re.escape(key)), content)
    return m.group(1) if m else None


def main():
    pages = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for f in filenames:
            if f.endswith(".html"):
                pages.append(os.path.join(dirpath, f))

    problems = []
    checked = 0
    for path in sorted(pages):
        rel = os.path.relpath(path, ROOT)
        raw = open(path, encoding="utf-8", errors="replace").read()
        title = re.search(r"<title>([^<]*)</title>", raw)
        has_title = bool(title and title.group(1).strip())
        has_canonical = 'rel="canonical"' in raw
        robots = (meta(raw, "robots", attr="name") or "").lower()

        if "noindex" in robots:
            if not has_title:
                problems.append("%s: noindex 頁仍缺 <title>" % rel)
            continue

        checked += 1
        missing = [k for k in REQUIRED if not meta(raw, k, attr="name") and not meta(raw, k, attr="property")]
        if missing:
            problems.append("%s: 缺 %s" % (rel, ", ".join(missing)))
        if not has_canonical:
            problems.append("%s: 缺 canonical" % rel)
        if not has_title:
            problems.append("%s: 缺 <title>" % rel)

        canon = re.search(r'<link\s+rel="canonical"\s+href="([^"]+)"', raw)
        og_url = meta(raw, "og:url")
        if canon and og_url and canon.group(1) != og_url:
            problems.append("%s: canonical 與 og:url 不一致" % rel)
        expected = BASE + deployed_path(rel)
        if og_url and og_url != expected:
            problems.append("%s: og:url 應為 %s（現為 %s）" % (rel, expected, og_url))

        for key in ("og:image", "twitter:image"):
            img = meta(raw, key)
            if not img:
                continue
            if not img.startswith("https://"):
                problems.append("%s: %s 非絕對網址" % (rel, key))
            elif img.startswith(BASE):
                local = os.path.join(ROOT, img[len(BASE):])
                if not os.path.isfile(local):
                    problems.append("%s: %s 指向不存在的檔案 %s" % (rel, key, img[len(BASE):]))

    for p in problems:
        print("HEAD-FAIL", p)
    print("head_check: %d 個可索引頁面, %d 個問題" % (checked, len(problems)))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())