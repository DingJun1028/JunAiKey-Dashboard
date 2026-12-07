#!/bin/sh
# 發佈前處理：為靜態資源產生內容雜湊查詢參數，並同步 Service Worker 版本
# 用法：./tools/release.sh  （在專案根目錄執行）
set -eu

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

hash_of() {
  # 取檔案前 8 碼 SHA-256
  sha256sum "$1" | cut -c1-8
}

CSS_HASH=$(hash_of css/styles.css)
JS_HASH=$(hash_of js/app.js)
UTILS_HASH=$(hash_of js/utils.js)
CHAT_HASH=$(hash_of js/chat.js)
# HTML 先去除版本查詢參數再算，避免雜湊自我遞迴
HTML_HASH=$(sed -E 's/\?v=[0-9a-f]+//g' index.html | sha256sum | cut -c1-8)
CHAT_HTML_HASH=$(sed -E 's/\?v=[0-9a-f]+//g' ai-chat.html | sha256sum | cut -c1-8)
COMBINED=$(printf '%s%s%s%s%s%s' "$CSS_HASH" "$JS_HASH" "$UTILS_HASH" "$CHAT_HASH" "$HTML_HASH" "$CHAT_HTML_HASH" | sha256sum | cut -c1-8)

echo "asset hash: $COMBINED (css=$CSS_HASH js=$JS_HASH utils=$UTILS_HASH chat=$CHAT_HASH html=$HTML_HASH chat-html=$CHAT_HTML_HASH)"

# 1. 更新 HTML 中的資源版本（app.js 會間接載入 utils.js，故用合併雜湊）
sed -i "s|css/styles.css?v=[0-9a-f]*|css/styles.css?v=$COMBINED|g" index.html ai-chat.html 2>/dev/null || true
sed -i "s|css/styles.css\"|css/styles.css?v=$COMBINED\"|g" index.html ai-chat.html 2>/dev/null || true
sed -i "s|js/app.js?v=[0-9a-f]*|js/app.js?v=$COMBINED|g" index.html 2>/dev/null || true
sed -i "s|js/app.js\"|js/app.js?v=$COMBINED\"|g" index.html 2>/dev/null || true
sed -i "s|js/chat.js?v=[0-9a-f]*|js/chat.js?v=$COMBINED|g" ai-chat.html 2>/dev/null || true
sed -i "s|js/chat.js\"|js/chat.js?v=$COMBINED\"|g" ai-chat.html 2>/dev/null || true

# 2. 同步 Service Worker 快取版本
sed -i "s|const CACHE_VERSION = '[^']*'|const CACHE_VERSION = '$COMBINED'|" sw.js

echo "updated:"
grep -n "styles.css\|app.js" index.html | sed 's/^/  /'
grep -n "CACHE_VERSION" sw.js | sed 's/^/  /'