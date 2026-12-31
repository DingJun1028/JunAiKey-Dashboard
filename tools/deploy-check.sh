#!/bin/sh
# 部署後煙霧測試：確認 URL 回 200；若給本地檔，另比對 md5 是否一致。
# 用法：
#   sh tools/deploy-check.sh <url> [本地檔] [重試次數]
# 離開碼：0 通過／1 HTTP 非 200／2 md5 不一致
set -u

URL="${1:?usage: deploy-check.sh <url> [local-file] [tries]}"
LOCAL="${2:-}"
TRIES="${3:-8}"
TMP="/tmp/deploy-check.$$"

i=0
while [ "$i" -lt "$TRIES" ]; do
  code=$(curl -s -m 15 -o "$TMP" -w '%{http_code}' -L "$URL" 2>/dev/null || echo 000)
  if [ "$code" = "200" ]; then
    if [ -n "$LOCAL" ] && [ -f "$LOCAL" ]; then
      a=$(md5sum "$LOCAL" | cut -d' ' -f1)
      b=$(md5sum "$TMP"   | cut -d' ' -f1)
      if [ "$a" != "$b" ]; then
        echo "FAIL md5 mismatch: local=$a remote=$b $URL"
        rm -f "$TMP"
        exit 2
      fi
      echo "OK 200 md5=$a $URL"
    else
      echo "OK 200 $URL"
    fi
    rm -f "$TMP"
    exit 0
  fi
  i=$((i + 1))
  echo "wait http=$code ($i/$TRIES) $URL"
  sleep 10
done

rm -f "$TMP"
echo "FAIL http=$code after $TRIES tries: $URL"
exit 1