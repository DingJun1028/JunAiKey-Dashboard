#!/usr/bin/env bash
set -euo pipefail

WORKER_URL="${OMNIESGGO_WORKER_URL:-https://<YOUR_WORKER_URL>}"
JWT_TOKEN="${SUPABASE_JWT:-}"
CONTENT="${1:-}"

if [[ -z "$JWT_TOKEN" || -z "$CONTENT" ]]; then
  echo "用法：SUPABASE_JWT=<token> ./scripts/quick_capture.sh \"你的靈感或筆記內容\""
  exit 1
fi

NOW_MS="$(date +%s)000"
ID="cli-${NOW_MS}"

curl -sf -X POST "${WORKER_URL}/api/sync" \
  -H "Content-Type: application/json" \
  -H "Origin: https://esggo.co" \
  -H "Authorization: Bearer ${JWT_TOKEN}" \
  -d "{
    \"id\": \"${ID}\",
    \"entityType\": \"omni_memory\",
    \"origin\": { \"region\": \"ap-east-1\", \"nodeId\": \"cli-capture\" },
    \"timestamp\": ${NOW_MS},
    \"meta\": {
      \"kind\": \"episodic\",
      \"content\": \"${CONTENT}\",
      \"tags\": [\"inbox\", \"cli\"],
      \"importance\": 0.5
    }
  }" | (command -v jq >/dev/null 2>&1 && jq . || cat)