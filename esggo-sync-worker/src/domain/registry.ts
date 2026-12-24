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
// 1. 八大實體 Schema 定義（omniesggo_master 單表多實體 v2）
// ============================================================

/** 實體 1：quest_dispatch（特急件任務調度與 RPG 獎勵） */
export const QuestDispatchMetaSchema = Type.Object({
  title: Type.String({ minLength: 1 }),
  status: Type.Union([
    Type.Literal('todo'),
    Type.Literal('in_progress'),
    Type.Literal('done'),
    Type.Literal('alchemized'),
  ]),
  quadrant: Type.Optional(
    Type.Union([
      Type.Literal('front'),
      Type.Literal('back'),
      Type.Literal('q1'),
      Type.Literal('q2'),
      Type.Literal('q3'),
      Type.Literal('q4'),
    ])
  ),
  questAttr: Type.Optional(
    Type.Union([
      Type.Literal('str'),
      Type.Literal('int'),
      Type.Literal('vit'),
      Type.Literal('cha'),
      Type.Literal('wis'),
      Type.Literal('luk'),
    ])
  ),
  xpReward: Type.Optional(Type.Integer({ minimum: 0 })),
  shardReward: Type.Optional(Type.Integer({ minimum: 0 })),
  assigneeId: Type.Optional(Type.String()),
  dueAt: Type.Optional(Type.Number()),
});

/** 實體 2：economy_pulse（五大貨幣曲線與 ESG 脈衝指標） */
export const EconomyPulseMetaSchema = Type.Object({
  metricCode: Type.String({ minLength: 1 }),
  currencyType: Type.Optional(
    Type.Union([
      Type.Literal('shards'),
      Type.Literal('starlight'),
      Type.Literal('soulEnergy'),
      Type.Literal('omniElementShards'),
      Type.Literal('starChartShards'),
      Type.Literal('esg'),
    ])
  ),
  value: Type.Number(),
  unit: Type.String({ minLength: 1 }),
  multiplier: Type.Optional(Type.Number({ minimum: 0 })),
  reportingPeriod: Type.String({ minLength: 1 }),
  sourceOrigin: Type.String({ minLength: 1 }),
});

/** 實體 3：citadel_layout（主堡空間佈局、氣象主題與聖物深層連結） */
export const CitadelLayoutMetaSchema = Type.Object({
  name: Type.String({ minLength: 1 }),
  mode: Type.Union([Type.Literal('bento'), Type.Literal('canvas'), Type.Literal('pwa_mobile')]),
  weatherTheme: Type.Optional(
    Type.Union([
      Type.Literal('clear'),
      Type.Literal('aurora'),
      Type.Literal('storm'),
      Type.Literal('solar'),
    ])
  ),
  slotCount: Type.Integer({ minimum: 1 }),
  relicShortcut: Type.Optional(
    Type.Union([Type.Literal('lamp'), Type.Literal('quest'), Type.Literal('vault')])
  ),
  locked: Type.Boolean(),
});

/** 實體 4：omnicard_tcg（OmniCard_TCG 萬能卡牌、星輝召喚與收藏冊） */
export const OmniCardTcgMetaSchema = Type.Object({
  cardCode: Type.String({ minLength: 1 }),
  cardName: Type.String({ minLength: 1 }),
  expansion: Type.String({ minLength: 1 }),
  rarity: Type.Union([
    Type.Literal('C'),
    Type.Literal('R'),
    Type.Literal('SR'),
    Type.Literal('SSR'),
    Type.Literal('UR'),
    Type.Literal('SEC'),
  ]),
  faction: Type.String({ minLength: 1 }),
  manaCost: Type.Integer({ minimum: 0 }),
  summonSource: Type.Optional(
    Type.Union([
      Type.Literal('starlight_gate'),
      Type.Literal('crystal_draw'),
      Type.Literal('alchemy'),
      Type.Literal('codex'),
    ])
  ),
  ownedCount: Type.Optional(Type.Integer({ minimum: 0 })),
});

/** 實體 5：karma_truth_log（5T 真相鎖與業力稽核軌跡） */
export const KarmaTruthLogMetaSchema = Type.Object({
  action: Type.Union([
    Type.Literal('CREATE'),
    Type.Literal('UPDATE'),
    Type.Literal('VERIFY'),
    Type.Literal('DELETE'),
    Type.Literal('SUMMON'),
    Type.Literal('ALCHEMY'),
    Type.Literal('TRUTH_LOCK'),
  ]),
  targetEntityId: Type.String({ minLength: 1 }),
  actorId: Type.String({ minLength: 1 }),
  hashFingerprint: Type.Optional(Type.String()),
  sourceOrigin: Type.String({ minLength: 1 }),
  summary: Type.Optional(Type.String()),
});

export type KarmaTruthLogMeta = Static<typeof KarmaTruthLogMetaSchema>;

/** 實體 6：second_brain（第二大腦記憶琥珀、筆記與精力快照） */
export const SecondBrainMetaSchema = Type.Object({
  kind: Type.Union([
    Type.Literal('episodic'),
    Type.Literal('semantic'),
    Type.Literal('emotion'),
    Type.Literal('chronicle'),
  ]),
  content: Type.String({ minLength: 1 }),
  tags: Type.Array(Type.String()),
  importance: Type.Number({ minimum: 0, maximum: 1 }),
  valence: Type.Optional(Type.Number({ minimum: -1, maximum: 1 })),
  archiveCode: Type.Optional(Type.String()),
});

export type SecondBrainMeta = Static<typeof SecondBrainMetaSchema>;

/** 實體 7：rune_gennie_signal（異界符文串接與 OmniGennie SSE 訊號） */
export const RuneGennieSignalMetaSchema = Type.Object({
  channel: Type.Union([
    Type.Literal('otherworld_rune'),
    Type.Literal('gennie_sse'),
    Type.Literal('broadcast_relay'),
    Type.Literal('outbound'),
  ]),
  runeId: Type.Optional(Type.String()),
  content: Type.String({ minLength: 1 }),
  resonanceTier: Type.Optional(Type.Integer({ minimum: 0, maximum: 6 })),
  language: Type.Optional(Type.String()),
  status: Type.Optional(
    Type.Union([
      Type.Literal('draft'),
      Type.Literal('active'),
      Type.Literal('synced'),
      Type.Literal('archived'),
    ])
  ),
});

export type RuneGennieSignalMeta = Static<typeof RuneGennieSignalMetaSchema>;

/** 實體 8：entropy_evolution（熵減煉金、協力週 Boss 與星盤演化） */
export const EntropyEvolutionMetaSchema = Type.Object({
  period: Type.String({ minLength: 1 }),
  metrics: Type.Object({
    questsCompleted: Type.Integer({ minimum: 0 }),
    starlightSummons: Type.Integer({ minimum: 0 }),
    alchemyShards: Type.Integer({ minimum: 0 }),
    raidBossDamage: Type.Integer({ minimum: 0 }),
    gennieXpGain: Type.Integer({ minimum: 0 }),
  }),
  improvements: Type.Array(Type.String()),
  entropyScore: Type.Number({ minimum: 0, maximum: 1 }),
  delta: Type.Optional(Type.Number()),
});

export type EntropyEvolutionMeta = Static<typeof EntropyEvolutionMetaSchema>;

// ============================================================
// 2. 泛型 Envelope 工廠（無相可執）
// ============================================================

export const EntityTypeSchema = Type.Union([
  Type.Literal('quest_dispatch'),
  Type.Literal('economy_pulse'),
  Type.Literal('citadel_layout'),
  Type.Literal('omnicard_tcg'),
  Type.Literal('karma_truth_log'),
  Type.Literal('second_brain'),
  Type.Literal('rune_gennie_signal'),
  Type.Literal('entropy_evolution'),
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
  quest_dispatch: QuestDispatchMetaSchema,
  economy_pulse: EconomyPulseMetaSchema,
  citadel_layout: CitadelLayoutMetaSchema,
  omnicard_tcg: OmniCardTcgMetaSchema,
  karma_truth_log: KarmaTruthLogMetaSchema,
  second_brain: SecondBrainMetaSchema,
  rune_gennie_signal: RuneGennieSignalMetaSchema,
  entropy_evolution: EntropyEvolutionMetaSchema,
} as const;

export const ENVELOPE_SCHEMAS = {
  quest_dispatch: createEnvelopeSchema('quest_dispatch', QuestDispatchMetaSchema),
  economy_pulse: createEnvelopeSchema('economy_pulse', EconomyPulseMetaSchema),
  citadel_layout: createEnvelopeSchema('citadel_layout', CitadelLayoutMetaSchema),
  omnicard_tcg: createEnvelopeSchema('omnicard_tcg', OmniCardTcgMetaSchema),
  karma_truth_log: createEnvelopeSchema('karma_truth_log', KarmaTruthLogMetaSchema),
  second_brain: createEnvelopeSchema('second_brain', SecondBrainMetaSchema),
  rune_gennie_signal: createEnvelopeSchema('rune_gennie_signal', RuneGennieSignalMetaSchema),
  entropy_evolution: createEnvelopeSchema('entropy_evolution', EntropyEvolutionMetaSchema),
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
  quest_dispatch: TypeCompiler.Compile(ENVELOPE_SCHEMAS.quest_dispatch),
  economy_pulse: TypeCompiler.Compile(ENVELOPE_SCHEMAS.economy_pulse),
  citadel_layout: TypeCompiler.Compile(ENVELOPE_SCHEMAS.citadel_layout),
  omnicard_tcg: TypeCompiler.Compile(ENVELOPE_SCHEMAS.omnicard_tcg),
  karma_truth_log: TypeCompiler.Compile(ENVELOPE_SCHEMAS.karma_truth_log),
  second_brain: TypeCompiler.Compile(ENVELOPE_SCHEMAS.second_brain),
  rune_gennie_signal: TypeCompiler.Compile(ENVELOPE_SCHEMAS.rune_gennie_signal),
  entropy_evolution: TypeCompiler.Compile(ENVELOPE_SCHEMAS.entropy_evolution),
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
// 5. 路由入口（routeIncomingSync）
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

  if (
    type === 'quest_dispatch' ||
    type === 'economy_pulse' ||
    type === 'citadel_layout' ||
    type === 'omnicard_tcg' ||
    type === 'karma_truth_log' ||
    type === 'second_brain' ||
    type === 'rune_gennie_signal' ||
    type === 'entropy_evolution'
  ) {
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
  quest_dispatch: TypeCompiler.Compile(META_SCHEMAS.quest_dispatch),
  economy_pulse: TypeCompiler.Compile(META_SCHEMAS.economy_pulse),
  citadel_layout: TypeCompiler.Compile(META_SCHEMAS.citadel_layout),
  omnicard_tcg: TypeCompiler.Compile(META_SCHEMAS.omnicard_tcg),
  karma_truth_log: TypeCompiler.Compile(META_SCHEMAS.karma_truth_log),
  second_brain: TypeCompiler.Compile(META_SCHEMAS.second_brain),
  rune_gennie_signal: TypeCompiler.Compile(META_SCHEMAS.rune_gennie_signal),
  entropy_evolution: TypeCompiler.Compile(META_SCHEMAS.entropy_evolution),
} as const;

export function validateEntityMeta(entityType: string, meta: unknown): string[] | null {
  const validator = COMPILED_META_VALIDATORS[entityType as keyof typeof COMPILED_META_VALIDATORS];
  if (!validator) return null;
  if (validator.Check(meta)) return null;
  return [...validator.Errors(meta)].map((e) => `${e.path || '/'}: ${e.message}`);
}
