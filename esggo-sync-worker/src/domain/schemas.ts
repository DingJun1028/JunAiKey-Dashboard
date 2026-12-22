import { Type, Static } from '@sinclair/typebox';
import { EntityTypeSchema } from './registry';
import { TypeCompiler } from '@sinclair/typebox/compiler';
import { Value } from '@sinclair/typebox/value';

export const HLCSchema = Type.String({ pattern: '^\\d{13}:\\d{4}:[a-zA-Z0-9_-]+$' });

export const SyncFieldsSchema = Type.Object({
  title: Type.String({ minLength: 1, maxLength: 200 }),
  sourceOrigin: Type.String({ minLength: 1 }),
  deletedAt: Type.Union([Type.Integer(), Type.Null()], { default: null }),
});

export const SyncClocksSchema = Type.Object({
  title: Type.Optional(HLCSchema),
  sourceOrigin: Type.Optional(HLCSchema),
  deletedAt: Type.Optional(HLCSchema),
});

export const SyncEntitySchema = Type.Object({
  uuid: Type.String({ pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' }),
  entityType: EntityTypeSchema,
  fields: SyncFieldsSchema,
  clocks: SyncClocksSchema,
  meta: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
  payloadHash: Type.String({ pattern: '^[a-f0-9]{64}$' }),
  updatedAt: Type.Integer({ minimum: 0 }),
});

export type SyncFields = Static<typeof SyncFieldsSchema>;
export type SyncClocks = Static<typeof SyncClocksSchema>;
export type SyncEntity = Static<typeof SyncEntitySchema>;

export const SyncEntityValidator = TypeCompiler.Compile(SyncEntitySchema);

export function cleanSyncEntity(raw: unknown): unknown {
  return Value.Clean(SyncEntitySchema, raw);
}
