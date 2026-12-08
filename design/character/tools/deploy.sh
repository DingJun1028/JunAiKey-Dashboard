#!/bin/sh
# 角色站發佈：複製靜態檔到 JunAiKey-Dashboard/character，並改寫社群標記為絕對網址
set -eu
SRC=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
DEST=${1:-/var/minis/workspace/JunAiKey-Dashboard/character}
BASE=${SITE_BASE:-https://dingjun1028.github.io/JunAiKey-Dashboard/character/}

rm -rf "$DEST"
mkdir -p "$DEST"
cp -R "$SRC/index.html" "$SRC/app.js" "$SRC/styles.css" "$SRC/assets" "$SRC/data" "$DEST/"

python3 - "$DEST/index.html" "$BASE" <<'PY'
import sys
p, u = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf-8').read()
anchor = '<meta property="og:type" content="website">'
assert anchor in s, 'og:type anchor missing'
extra = anchor + f'\n  <meta property="og:url" content="{u}">\n  <link rel="canonical" href="{u}">'
s = s.replace(anchor, extra, 1)
s = s.replace('content="assets/brand/og-card.jpg"', f'content="{u}assets/brand/og-card.jpg"')
open(p, 'w', encoding='utf-8').write(s)
print('meta rewritten:', u)
PY

echo "staged -> $DEST"
# 來源快照回寫（若倉庫有 design/character）
REPO=${DEST%/character}
SNAP="$REPO/design/character"
if [ -d "$SNAP" ]; then
  cp "$SRC/README.md" "$SRC/index.html" "$SRC/app.js" "$SRC/styles.css" "$SNAP/"
  mkdir -p "$SNAP/data" "$SNAP/tools"
  cp "$SRC/data/actions.json" "$SNAP/data/"
  cp "$SRC/tools/"*.py "$SRC/tools/deploy.sh" "$SNAP/tools/"
  echo "source snapshot -> $SNAP（記得 commit）"
fi
