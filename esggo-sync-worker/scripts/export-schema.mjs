import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { SyncEntitySchema } from '../src/domain/schemas.ts';

const outPath = process.argv[2] ?? 'schemas/current.schema.json';
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(SyncEntitySchema, null, 2), 'utf8');
console.log(`✅ 已匯出 TypeBox JSON Schema 至：${outPath}`);
