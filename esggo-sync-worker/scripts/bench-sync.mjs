// 執行方式：npx tsx scripts/bench-sync.mjs
import { performance } from 'node:perf_hooks';
import { pack, unpack } from 'msgpackr';
import { SyncEntityValidator, cleanSyncEntity } from '../src/domain/schemas.ts';

const COUNT = 10_000;

const sampleBatch = Array.from({ length: COUNT }, (_, i) => ({
  uuid: `550e8400-e29b-41d4-a716-${String(i).padStart(12, '0')}`,
  entityType: 'quest_dispatch',
  fields: {
    title: `ESG 碳盤查指標 #${i}`,
    sourceOrigin: 'bench-cli',
    deletedAt: null,
  },
  clocks: {
    title: `1734840000100:${String(i % 10000).padStart(4, '0')}:bench-01`,
    sourceOrigin: `1734840000100:${String(i % 10000).padStart(4, '0')}:bench-01`,
    deletedAt: `1734840000100:${String(i % 10000).padStart(4, '0')}:bench-01`,
  },
  payloadHash: 'a'.repeat(64),
  updatedAt: 1734840000100 + i,
  isSelected: i % 2 === 0, // 模擬前端 UI 暫存雜訊欄位
}));

// 1. Value.Clean + AOT 驗證
const t0 = performance.now();
let validCount = 0;
for (const item of sampleBatch) {
  const cleaned = cleanSyncEntity(item);
  if (SyncEntityValidator.Check(cleaned)) validCount += 1;
}
const validateMs = performance.now() - t0;

// 2. JSON 序列化與反序列化
const t1 = performance.now();
const jsonStr = JSON.stringify(sampleBatch);
const jsonBytes = Buffer.byteLength(jsonStr, 'utf8');
JSON.parse(jsonStr);
const jsonMs = performance.now() - t1;

// 3. msgpackr 二進位序列化與反序列化
const t2 = performance.now();
const packed = pack(sampleBatch);
const packBytes = packed.byteLength;
unpack(packed);
const packMs = performance.now() - t2;

console.table([
  { 項目: 'Value.Clean + AOT (10K)', 耗時: `${validateMs.toFixed(1)} ms`, 體積: `${validCount} 筆通過` },
  { 項目: 'JSON encode+decode (10K)', 耗時: `${jsonMs.toFixed(1)} ms`, 體積: `${(jsonBytes / 1024).toFixed(1)} KB` },
  { 項目: 'msgpackr encode+decode (10K)', 耗時: `${packMs.toFixed(1)} ms`, 體積: `${(packBytes / 1024).toFixed(1)} KB` },
]);
