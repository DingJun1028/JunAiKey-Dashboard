#!/bin/sh
# 檢查 sw 快取名、前端版本是否與線上一致（本地 vs Pages）。
# 用法：sh tools/version-check.sh [BASE_URL]
# 離開碼 0 一致／1 不一致／2 本機缺檔或用法錯
set -u
BASE="${1:-https://dingjun1028.github.io/JunAiKey-Dashboard/}"
cd "$(git rev-parse --show-toplevel)" 2>/dev/null || { echo "not a git repo"; exit 2; }
SW=frontend/sw.js
[ -f "$SW" ] || { echo "missing $SW"; exit 2; }
get_cache() { grep -oE 'const CACHE = "[^"]+"' "$1" 2>/dev/null | head -1 | sed 's/.*"\(.*\)"/\1/'; }
L=$(get_cache $SW)
[ -n "$L" ] || { echo "sw.js has no const CACHE"; exit 2; }
R=$(curl -s -m 20 "$BASE/sw.js" | grep -oE 'const CACHE = "[^"]+"' | head -1 | sed 's/.*"\(.*\)"/\1/')
[ -n "$R" ] || { echo "FAIL: live sw.js unreachable ($BASE)"; exit 1; }
ok=0
case "$R" in "$L"|"$L"-*) echo "PASS sw: local=$L live=$R";; *) echo "FAIL sw: local=$L live=$R"; ok=1;; esac
REG=$(grep -rl 'serviceWorker' frontend --include='*.html' 2>/dev/null || grep -rl 'serviceWorker' frontend | head -3)
if [ -n "$REG" ]; then
  echo "PASS registration in: $(printf '%s' "$REG" | tr '\n' ' ')"
  # shellcheck disable=SC2086
  if grep -l 'sw\.js' $REG >/dev/null 2>&1; then
    echo "PASS sw.js named in registration file"
  else
    echo "FAIL registration file never names sw.js"; ok=1
  fi
else
  echo "FAIL no file registers a serviceWorker"; ok=1
fi
DUP=$(grep -rho 'omnicitadel-v[0-9][a-z0-9-]*' frontend 2>/dev/null | sort -u | wc -l)
[ "$DUP" -le 1 ] && echo "PASS cache name single source" || { echo "FAIL $DUP distinct cache names in frontend"; ok=1; }
exit $ok
