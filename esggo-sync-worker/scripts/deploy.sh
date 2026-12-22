#!/usr/bin/env bash
set -euo pipefail

echo "1/4 執行 TypeScript 嚴格型別檢查..."
npm run typecheck

echo "2/4 執行 Vitest 單元與整合測試..."
npm test

echo "3/4 部署至 Cloudflare Workers..."
npx wrangler deploy

echo "4/4 部署完成！請使用 Smoke Test 驗證邊緣端點。"
