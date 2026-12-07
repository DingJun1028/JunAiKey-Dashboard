#!/bin/sh
# 發佈前處理：為靜態資源產生內容雜湊，同步更新 HTML 引用與 SW 版本
# 用法：./tools/release.sh（在專案根目錄執行）
set -eu

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

# 取檔案前 8 碼 SHA-256；macOS 用 shasum 備援
hash_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -c1-8
  else
    shasum -a 256 "$1" | cut -c1-8
  fi
}

CSS_HASH=$(hash_of css/styles.css)
TW_HASH=$(hash_of css/tailwind.css)
CANON_HASH=$(sed -E 's/\?v=[0-9a-z]*//g' canon.html | sha256sum | cut -c1-8)
APP_HASH=$(hash_of js/app.js)
UTILS_HASH=$(hash_of js/utils.js)
CHAT_HASH=$(hash_of js/chat.js)
MANIFEST_HASH=$(hash_of manifest.json)

# HTML 先去除既有 ?v= 再算，避免雜湊自我遞迴
calc_html_hash() {
  sed -E 's/\?v=[0-9a-z]*//g' "$1" | sha256sum | cut -c1-8
}
HTML_HASH=$(calc_html_hash index.html)
CHAT_HTML_HASH=$(calc_html_hash ai-chat.html)

# SW 結構雜湊：先抹掉版本行再算，避免自我遞迴（預快取清單一改就會換版）
SW_HASH=$(sed -E "s/const CACHE_VERSION = '[^']*'/const CACHE_VERSION = ''/" sw.js | sha256sum | cut -c1-8)

COMBINED=$(printf '%s%s%s%s%s%s%s%s' \
  "$CSS_HASH" "$TW_HASH" "$APP_HASH" "$CANON_HASH" "$UTILS_HASH" "$CHAT_HASH" "$HTML_HASH" "$CHAT_HTML_HASH" "$SW_HASH" "$MANIFEST_HASH" \
  | sha256sum | cut -c1-8)

echo "asset hash: $COMBINED (css=$CSS_HASH tw=$TW_HASH canon=$CANON_HASH js=$APP_HASH utils=$UTILS_HASH chat=$CHAT_HASH html=$HTML_HASH chat-html=$CHAT_HTML_HASH sw=$SW_HASH manifest=$MANIFEST_HASH)"

# 1. 更新 HTML 資源版本
sed -i "s|css/styles.css?v=[0-9a-z]*|css/styles.css?v=$COMBINED|g" index.html ai-chat.html canon.html
sed -i "s|css/styles.css\"|css/styles.css?v=$COMBINED\"|g" index.html ai-chat.html canon.html
sed -i "s|css/tailwind.css?v=[0-9a-z]*|css/tailwind.css?v=$COMBINED|g" index.html ai-chat.html canon.html
sed -i "s|css/tailwind.css?v=dev|css/tailwind.css?v=$COMBINED|g" index.html ai-chat.html canon.html
sed -i "s|css/tailwind.css\"|css/tailwind.css?v=$COMBINED\"|g" index.html ai-chat.html canon.html
sed -i "s|js/app.js?v=[0-9a-z]*|js/app.js?v=$COMBINED|g" index.html
sed -i "s|js/app.js\"|js/app.js?v=$COMBINED\"|g" index.html
sed -i "s|js/chat.js?v=[0-9a-z]*|js/chat.js?v=$COMBINED|g" ai-chat.html
sed -i "s|js/chat.js\"|js/chat.js?v=$COMBINED\"|g" ai-chat.html

# 2. 同步 Service Worker 版本
sed -i "s|const CACHE_VERSION = '[^']*'|const CACHE_VERSION = '$COMBINED'|" sw.js

echo "updated:"
grep -n "styles.css\|app.js\|chat.js" index.html ai-chat.html canon.html | sed 's/^/  /'
grep -n "CACHE_VERSION" sw.js | sed 's/^/  /'

# 3. 發佈前自檢：JSON/JS 語法、引用檔案、版本一致、SW 預快取
python3 tools/check.py || { echo "自檢失敗，停止發佈" >&2; exit 1; }