const BASE_URL = process.env.WORKER_URL ?? 'http://127.0.0.1:8787';

async function run() {
  console.log(`🔍 開始 E2E 冒煙測試：${BASE_URL}`);

  const healthRes = await fetch(`${BASE_URL}/health`);
  if (!healthRes.ok) throw new Error(`Health check failed: ${healthRes.status}`);
  const health = await healthRes.json();
  if (!health?.ok) throw new Error(`Health payload invalid: ${JSON.stringify(health)}`);
  console.log(`✅ [1/4] /health 通過 (${health.region} / ${health.nodeId})`);

  const syncUnauthRes = await fetch(`${BASE_URL}/api/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (syncUnauthRes.status !== 401) {
    throw new Error(`Expected 401 for /api/sync without JWT, got ${syncUnauthRes.status}`);
  }
  console.log('✅ [2/4] /api/sync JWT 認證守衛通過 (401)');

  const rpgUnauthRes = await fetch(`${BASE_URL}/api/rpg/character`);
  if (rpgUnauthRes.status !== 401) {
    throw new Error(`Expected 401 for /api/rpg/character without JWT, got ${rpgUnauthRes.status}`);
  }
  console.log('✅ [3/4] /api/rpg/character JWT 認證守衛通過 (401)');

  const gennieUnauthRes = await fetch(`${BASE_URL}/api/gennie/think`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'ping', valence: 0 }),
  });
  if (gennieUnauthRes.status !== 401) {
    throw new Error(`Expected 401 for /api/gennie/think without JWT, got ${gennieUnauthRes.status}`);
  }
  console.log('✅ [4/4] /api/gennie/think JWT 認證守衛通過 (401)');
  console.log('🎉 全部 E2E 冒煙測試通過！');
}

run().catch((err) => {
  console.error('❌ 冒煙測試失敗：', err.message);
  process.exit(1);
});
