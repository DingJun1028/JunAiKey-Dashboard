import { Type, type Static } from '@sinclair/typebox';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { Value } from '@sinclair/typebox/value';

const UUID_PATTERN = '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';

export const SyncEntityInputSchema = Type.Object({
  uuid: Type.String({ pattern: UUID_PATTERN }),
  version: Type.Integer({ minimum: 1 }),
  updatedAt: Type.Integer({ minimum: 0 }),
  sourceOrigin: Type.String({ minLength: 1 }),
  payloadHash: Type.String({ pattern: '^[a-f0-9]{64}$' }),
  title: Type.String({ minLength: 1, maxLength: 200 }),
  deletedAt: Type.Union([Type.Integer(), Type.Null()], { default: null }),
});

export type SyncEntityInput = Static<typeof SyncEntityInputSchema>;

// 模組頂層 AOT 編譯（僅執行一次）
export const SyncEntityValidator = TypeCompiler.Compile(SyncEntityInputSchema);

// 淨化並回傳標準化結構的輔助函式
export function cleanSyncEntity(raw: unknown): unknown {
  return Value.Clean(SyncEntityInputSchema, raw);
}
