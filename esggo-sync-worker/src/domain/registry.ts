import { Type, type Static, type TObject } from '@sinclair/typebox';
import { TypeCompiler, type TypeCheck } from '@sinclair/typebox/compiler';
import { Result, ok, err } from 'neverthrow';

// ============================================================
// 0. 共用基礎契約（沿用本質層與運行層）
// ============================================================

export const NodeAddressSchema = Type.Object({
  region: Type.String({ minLength: 1 }),
  nodeId: Type.String({ minLength: 1 }),
});

export type DomainError =
  | { readonly code: 'UNKNOWN_ENTITY_TYPE'; readonly message: string }
  | { readonly code: 'VALIDATION_ERROR'; readonly message: string; readonly paths: readonly string[] }
  | { readonly code: 'TRANSPORT_ERROR'; readonly message: string }
  | { readonly code: 'INTERNAL_ERROR'; readonly message: string }
  | { readonly code: 'CONFLICT'; readonly message: string };

export type Immutable<T> = {
  readonly [K in keyof T]: T[K] extends object ? Immutable<T[K]> : T[K];
};

// ============================================================
// 1. 四大實體 Schema 定義（omniesggo_master 單表多實體）
// ============================================================

/** 實體 1：task（任務） */
export const TaskMetaSchema = Type.Object({
  title: Type.String({ minLength: 1 }),
  status: Type.Union([
    Type.Literal('todo'),
    Type.Literal('in_progress'),
    Type.Literal('done'),
  ]),
  assigneeId: Type.Optional(Type.String()),
  dueAt: Type.Optional(Type.Number()),
});

/** 實體 2：esg_metric（ESG 指標） */
export const EsgMetricMetaSchema = Type.Object({
  metricCode: Type.String({ minLength: 1 }), // e.g., ISO-14064-1 / Scope 1
  value: Type.Number(),
  unit: Type.String({ minLength: 1 }),
  reportingPeriod: Type.String({ minLength: 1 }),
  sourceOrigin: Type.String({ minLength: 1 }), // 可溯源
});

/** 實體 3：space_template（空間模板：bento / canvas） */
export const SpaceTemplateMetaSchema = Type.Object({
  name: Type.String({ minLength: 1 }),
  mode: Type.Union([Type.Literal('bento'), Type.Literal('canvas')]),
  slotCount: Type.Integer({ minimum: 1 }),
  locked: Type.Boolean(), // 防止誤刪／誤覆寫保護
});

/** 實體 4：tcg_card（TCG 卡牌：ROOT / CORE / PEAK 三大聖階） */
export const TcgCardMetaSchema = Type.Object({
  cardName: Type.String({ minLength: 1 }),
  tier: Type.Union([
    Type.Literal('ROOT'), // 根源
    Type.Literal('CORE'), // 核心
    Type.Literal('PEAK'), // 巔峰
  ]),
  elementIndex: Type.Integer({ minimum: 0, maximum: 11 }), // 12 色元素系統 (0-11)
  cost: Type.Integer({ minimum: 0 }),
});

/** 實體 5：esg_audit_log（ESG 稽核紀錄） */
export const EsgAuditLogMetaSchema = Type.Object({
  action: Type.Union([
    Type.Literal('CREATE'),
    Type.Literal('UPDATE'),
    Type.Literal('VERIFY'),
    Type.Literal('DELETE'),
  ]),
  targetEntityId: Type.String({ minLength: 1 }),
  actorId: Type.String({ minLength: 1 }),
  sourceOrigin: Type.String({ minLength: 1 }),
  summary: Type.Optional(Type.String()),
});

export type EsgAuditLogMeta = Static<typeof EsgAuditLogMetaSchema>;

/** 實體 6：omni_memory（個人第二大腦） */
export const OmniMemoryMetaSchema = Type.Object({
  kind: Type.Union([
    Type.Literal('episodic'),   // 會議逐字稿、靈感閃念、每日日誌
    Type.Literal('semantic'),   // 技術筆記、書摘、架構決策
    Type.Literal('emotion'),    // 專注度、疲勞度與情緒快照
  ]),
  content: Type.String({ minLength: 1 }),
  tags: Type.Array(Type.String()),
  importance: Type.Number({ minimum: 0, maximum: 1 }),
  valence: Type.Optional(Type.Number({ minimum: -1, maximum: 1 })), // 情緒快照 valence
});

export type OmniMemoryMeta = Static<typeof OmniMemoryMetaSchema>;

/** 實體 7：omni_comm（對外輸出與多語溝通） */
export const OmniCommMetaSchema = Type.Object({
  operation: Type.Union([
    Type.Literal('inbound'),
    Type.Literal('outbound'),
  ]),
  content: Type.String({ minLength: 1 }),
  language: Type.Optional(Type.String()),
  style: Type.Optional(Type.String()),
  status: Type.Optional(Type.Union([
    Type.Literal('draft'),
    Type.Literal('sent'),
    Type.Literal('archived'),
  ])),
});

export type OmniCommMeta = Static<typeof OmniCommMetaSchema>;

/** 實體 8：omni_evolution（每週熵減報告） */
export const OmniEvolutionMetaSchema = Type.Object({
  period: Type.String({ minLength: 1 }), // e.g., "2026-W51"
  metrics: Type.Object({
    tasksCompleted: Type.Integer({ minimum: 0 }),
    deepWorkHours: Type.Number({ minimum: 0 }),
    knowledgeOutput: Type.Integer({ minimum: 0 }),
    apiCost: Type.Number({ minimum: 0 }),
  }),
  improvements: Type.Array(Type.String()),
  technicalDebt: Type.Number({ minimum: 0, maximum: 1 }),
  delta: Type.Optional(Type.Number()),
});

export type OmniEvolutionMeta = Static<typeof OmniEvolutionMetaSchema>;

// ============================================================
// 2. 泛型 Envelope 工廠（無相可執）
// ============================================================

export const EntityTypeSchema = Type.Union([
  Type.Literal('task'),
  Type.Literal('esg_metric'),
  Type.Literal('space_template'),
  Type.Literal('tcg_card'),
  Type.Literal('esg_audit_log'),
  Type.Literal('omni_memory'),
  Type.Literal('omni_comm'),
  Type.Literal('omni_evolution'),
]);

export type EntityType = Static<typeof EntityTypeSchema>;

export const createEnvelopeSchema = <TType extends EntityType, TMeta extends TObject>(
  entityType: TType,
  metaSchema: TMeta
) =>
  Type.Object({
    id: Type.String({ minLength: 1 }),
    entityType: Type.Literal(entityType),
    origin: NodeAddressSchema,
    timestamp: Type.Number(),
    meta: metaSchema,
  });

// ============================================================
// 3. AOT 編譯驗證器註冊表（無作妙德 + 無生法忍）
// ============================================================

export const META_SCHEMAS = {
  task: TaskMetaSchema,
  esg_metric: EsgMetricMetaSchema,
  space_template: SpaceTemplateMetaSchema,
  tcg_card: TcgCardMetaSchema,
  esg_audit_log: EsgAuditLogMetaSchema,
  omni_memory: OmniMemoryMetaSchema,
  omni_comm: OmniCommMetaSchema,
  omni_evolution: OmniEvolutionMetaSchema,
} as const;

export const ENVELOPE_SCHEMAS = {
  task: createEnvelopeSchema('task', TaskMetaSchema),
  esg_metric: createEnvelopeSchema('esg_metric', EsgMetricMetaSchema),
  space_template: createEnvelopeSchema('space_template', SpaceTemplateMetaSchema),
  tcg_card: createEnvelopeSchema('tcg_card', TcgCardMetaSchema),
  esg_audit_log: createEnvelopeSchema('esg_audit_log', EsgAuditLogMetaSchema),
  omni_memory: createEnvelopeSchema('omni_memory', OmniMemoryMetaSchema),
  omni_comm: createEnvelopeSchema('omni_comm', OmniCommMetaSchema),
  omni_evolution: createEnvelopeSchema('omni_evolution', OmniEvolutionMetaSchema),
} as const;

export type EntityMetaMap = {
  readonly [K in EntityType]: Static<(typeof META_SCHEMAS)[K]>;
};

export type EntityEnvelopeMap = {
  readonly [K in EntityType]: Static<(typeof ENVELOPE_SCHEMAS)[K]>;
};

export type AnyEntityEnvelope = EntityEnvelopeMap[EntityType];

/** 啟動時一次性 AOT 編譯，避免每次請求重複編譯 Schema */
const COMPILED_VALIDATORS: {
  readonly [K in EntityType]: TypeCheck<(typeof ENVELOPE_SCHEMAS)[K]>;
} = {
  task: TypeCompiler.Compile(ENVELOPE_SCHEMAS.task),
  esg_metric: TypeCompiler.Compile(ENVELOPE_SCHEMAS.esg_metric),
  space_template: TypeCompiler.Compile(ENVELOPE_SCHEMAS.space_template),
  tcg_card: TypeCompiler.Compile(ENVELOPE_SCHEMAS.tcg_card),
  esg_audit_log: TypeCompiler.Compile(ENVELOPE_SCHEMAS.esg_audit_log),
  omni_memory: TypeCompiler.Compile(ENVELOPE_SCHEMAS.omni_memory),
  omni_comm: TypeCompiler.Compile(ENVELOPE_SCHEMAS.omni_comm),
  omni_evolution: TypeCompiler.Compile(ENVELOPE_SCHEMAS.omni_evolution),
};

// ============================================================
// 4. 統一驗證入口（validateWithMeta）
// ============================================================

export function validateWithMeta<K extends EntityType>(
  entityType: K,
  rawEnvelope: unknown
): Result<Immutable<EntityEnvelopeMap[K]>, DomainError> {
  const validator = COMPILED_VALIDATORS[entityType];

  if (!validator) {
    return err({
      code: 'UNKNOWN_ENTITY_TYPE',
      message: `Unsupported entityType: ${String(entityType)}`,
    });
  }

  if (validator.Check(rawEnvelope)) {
    return ok(Object.freeze(structuredClone(rawEnvelope)) as Immutable<EntityEnvelopeMap[K]>);
  }

  const paths = [...validator.Errors(rawEnvelope)].map((e) => `${e.path}: ${e.message}`);
  return err({
    code: 'VALIDATION_ERROR',
    message: `AOT validation failed for entityType "${entityType}"`,
    paths,
  });
}

// ============================================================
// 5. 使用範例（可直接放入 SyncService 或 Hono Worker）
// ============================================================

export function routeIncomingSync(raw: unknown): Result<Immutable<AnyEntityEnvelope>, DomainError> {
  if (typeof raw !== 'object' || raw === null || !('entityType' in raw)) {
    return err({
      code: 'VALIDATION_ERROR',
      message: 'Missing entityType discriminator in payload',
      paths: ['/entityType'],
    });
  }

  const type = (raw as { entityType: string }).entityType;

  if (type === 'task' || type === 'esg_metric' || type === 'space_template' || type === 'tcg_card' || type === 'esg_audit_log' || type === 'omni_memory' || type === 'omni_comm' || type === 'omni_evolution') {
    return validateWithMeta(type, raw);
  }

  return err({
    code: 'UNKNOWN_ENTITY_TYPE',
    message: `Unknown entityType: ${type}`,
  });
}

// ============================================================
// 6. 向後相容：validateEntityMeta（供 SyncService meta 驗證使用）
// ============================================================

const COMPILED_META_VALIDATORS = {
  task: null,
  esg_metric: TypeCompiler.Compile(META_SCHEMAS.esg_metric),
  space_template: TypeCompiler.Compile(META_SCHEMAS.space_template),
  tcg_card: TypeCompiler.Compile(META_SCHEMAS.tcg_card),
  esg_audit_log: TypeCompiler.Compile(META_SCHEMAS.esg_audit_log),
  omni_memory: TypeCompiler.Compile(META_SCHEMAS.omni_memory),
  omni_comm: TypeCompiler.Compile(META_SCHEMAS.omni_comm),
  omni_evolution: TypeCompiler.Compile(META_SCHEMAS.omni_evolution),
} as const;

export function validateEntityMeta(entityType: string, meta: unknown): string[] | null {
  const validator = COMPILED_META_VALIDATORS[entityType as keyof typeof COMPILED_META_VALIDATORS];
  if (!validator) return null;
  if (validator.Check(meta)) return null;
  return [...validator.Errors(meta)].map((e) => `${e.path || '/'}: ${e.message}`);
}
