#!/usr/bin/env bash
set -euo pipefail

WORKER_URL="${1:-https://<YOUR_WORKER_URL>}"
JWT_TOKEN="${SUPABASE_JWT:-}"

if [[ -z "$JWT_TOKEN" ]]; then
  echo "錯誤：請先設定 SUPABASE_JWT 環境變數"
  exit 1
fi

echo "1/3 驗證未授權請求應被攔截 (預期 401)..."
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${WORKER_URL}/api/sync/task")
echo "    HTTP ${STATUS}"
[[ "$STATUS" -eq 401 ]] || { echo "失敗：未授權請求未被攔截"; exit 1; }

echo "2/3 帶入 JWT 寫入測試 task (預期 202)..."
curl -sf -X POST "${WORKER_URL}/api/sync" \
  -H "Content-Type: application/json" \
  -H "Origin: https://esggo.co" \
  -H "Authorization: Bearer ${JWT_TOKEN}" \
  -d '{
    "id": "smoke-task-jwt-001",
    "entityType": "task",
    "origin": { "region": "ap-east-1", "nodeId": "cli-smoke" },
    "timestamp": 1734849360000,
    "meta": { "title": "JWT 煙霧測試", "status": "done" }
  }' | jq .

echo "3/3 讀取 task 確認已落盤..."
curl -sf "${WORKER_URL}/api/sync/task" \
  -H "Authorization: Bearer ${JWT_TOKEN}" | jq '{ ok, count }'
