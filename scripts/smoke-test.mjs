// 執行方式：WORKER_URL=http://127.0.0.1:8765 node scripts/smoke-test.mjs
import { createHash, randomUUID } from 'node:crypto';

const BASE_URL = process.env.WORKER_URL ?? 'http://127.0.0.1:8765';

function sha256(input) {
  return createHash('sha256').update(input).digest('hex');
}

async function run() {
  console.log(`🔍 開始 E2E 冒煙測試：${BASE_URL}`);

  // 1. 健康檢查
  const healthRes = await fetch(`${BASE_URL}/health`);
  if (!healthRes.ok) throw new Error(`Health check failed: ${healthRes.status}`);
  console.log('✅ [1/4] /health 通過');

  // 2. 合法寫入測試
  const uuid = randomUUID();
  const now = Date.now();
  const title = 'Smoke Test 碳盤查項目';
  const payloadHash = sha256(JSON.stringify({ uuid, title, version: 1 }));

  const commitRes = await fetch(`${BASE_URL}/api/v1/sync/commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uuid,
      version: 1,
      updatedAt: now,
      sourceOrigin: 'smoke-test-cli',
      payloadHash,
      title,
      deletedAt: null,
    }),
  });
  if (commitRes.status !== 200) {
    throw new Error(`Expected 200, got ${commitRes.status}: ${await commitRes.text()}`);
  }
  console.log('✅ [2/4] /api/v1/sync/commit 合法寫入通過 (200)');

  // 3. 竄改雜湊阻擋測試 (應回傳 422)
  const tamperedRes = await fetch(`${BASE_URL}/api/v1/sync/commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uuid,
      version: 1,
      updatedAt: now,
      sourceOrigin: 'smoke-test-cli',
      payloadHash: '0'.repeat(64),
      title: '被竄改的標題',
      deletedAt: null,
    }),
  });
  if (tamperedRes.status !== 422) {
    throw new Error(`Expected 422 for tampered hash, got ${tamperedRes.status}`);
  }
  console.log('✅ [3/4] 竄改雜湊防禦通過 (422 HASH_MISMATCH)');

  // 4. 增量拉取測試
  const pullRes = await fetch(`${BASE_URL}/api/v1/sync/pull?since=${now - 5000}`);
  if (pullRes.status !== 200) {
    throw new Error(`Pull failed: ${pullRes.status}`);
  }
  console.log('✅ [4/4] /api/v1/sync/pull 增量拉取通過 (200)');
  console.log('🎉 全部 E2E 冒煙測試通過！');
}

run().catch((err) => {
  console.error('❌ 冒煙測試失敗：', err.message);
  process.exit(1);
});
