import {
  routeIncomingSync,
  type AnyEntityEnvelope,
  type EntityType,
  type Immutable,
} from '../domain/registry';
import { HlcClock, type HlcTimestamp } from '../domain/hlcClock';
import {
  buildMerkleSnapshot,
  diffMerkleSnapshots,
  type MerkleDiff,
  type MerkleSnapshot,
} from '../domain/merkle';
import { encodePacket } from '../domain/codec';
import { indexedDbAdapter } from './indexedDbAdapter';
import { sanitizeUserScopeId } from './userScope';
import { OMNI_12_ELEMENTS, RUNE_SLOT_COUNT } from './rpgCatalog';
import {
  buildWeeklyEvolutionReport,
  getAllRunes,
  resolveWorldview,
  type RpgAppState,
} from './rpgStore';

const ORIGIN = { region: 'ap-east-1', nodeId: 'citadel-kernel-01' } as const;
const kernelClock = new HlcClock('citadel-kernel-01');

export interface KernelProjectionResult {
  readonly hlc: HlcTimestamp;
  readonly envelopes: readonly Immutable<AnyEntityEnvelope>[];
  readonly validatedCount: number;
  readonly rejectedCount: number;
  readonly countsByType: Readonly<Record<EntityType, number>>;
}

export interface ExNihiloKernelReport {
  readonly hlc: HlcTimestamp;
  readonly snapshot: MerkleSnapshot;
  readonly diff: MerkleDiff | null;
  readonly validatedCount: number;
  readonly rejectedCount: number;
  readonly countsByType: Readonly<Record<EntityType, number>>;
  readonly jsonBytes: number;
  readonly msgpackBytes: number;
  readonly compressionPct: number;
  readonly persistedToIndexedDb: boolean;
}

/**
 * 「無中生有」核心投影：將萬能精靈 RPG、萬能筆記 OmniNote、異界符文與進化狀態
 * 100% 透過底層 registry.ts 的 TypeBox AOT 強契約驗證（routeIncomingSync）與 Object.freeze()
 * 投影為單表多實體（omniesggo_master）8 大標準 Envelope。
 */
export function projectStateToCoreEnvelopes(
  state: RpgAppState,
  isLayoutLocked = false,
  clock: HlcClock = kernelClock,
  userId?: string
): KernelProjectionResult {
  const hlc = clock.tick();
  const now = Date.now();
  const wv = resolveWorldview(state);
  const weekly = buildWeeklyEvolutionReport(state);
  const allRunes = getAllRunes(state);
  const safeUserId = sanitizeUserScopeId(userId);
  const scopeId = (baseId: string) => (safeUserId ? `u-${safeUserId}-${baseId}` : baseId);

  const candidates: unknown[] = [];

  // 1. quest_dispatch ← 加密特急件（含四象限、屬性與動態獎賞）
  for (const q of state.quests) {
    candidates.push({
      id: scopeId(`rpg-quest-${q.id}`),
      entityType: 'quest_dispatch',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        title: q.title,
        status: q.status === 'done' ? 'done' : q.steps.some((s) => s.done) ? 'in_progress' : 'todo',
        ...(q.slotRow ? { quadrant: q.slotRow } : {}),
        ...(q.questAttr ? { questAttr: q.questAttr } : {}),
        xpReward: q.xp,
        shardReward: q.shards,
      },
    });
  }

  // 2. economy_pulse ← 五大貨幣曲線與個人成長量化指標
  candidates.push({
    id: scopeId('rpg-economy-xp'),
    entityType: 'economy_pulse',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      metricCode: 'OMNI-XP-RESONANCE',
      currencyType: 'shards',
      value: state.shards,
      unit: wv.vocab.shards,
      reportingPeriod: weekly.periodLabel || 'current',
      sourceOrigin: 'omnikey-citadel-kernel',
    },
  });
  candidates.push({
    id: scopeId('rpg-economy-starlight'),
    entityType: 'economy_pulse',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      metricCode: 'OMNI-STARLIGHT-GATE',
      currencyType: 'starlight',
      value: state.starlight,
      unit: '星輝',
      reportingPeriod: weekly.periodLabel || 'current',
      sourceOrigin: 'omnikey-citadel-kernel',
    },
  });

  // 3. citadel_layout ← 主堡空間與 6 座異界符文插槽
  candidates.push({
    id: scopeId('rpg-layout-citadel'),
    entityType: 'citadel_layout',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      name: `${wv.baseName} × 異界符文陣列`,
      mode: 'bento',
      slotCount: RUNE_SLOT_COUNT,
      locked: isLayoutLocked,
    },
  });

  // 4. omnicard_tcg ← 知識靈感卡 & OmniCard_TCG 收藏冊
  for (const c of state.knowledgeCards) {
    const elIdx = Math.max(
      0,
      OMNI_12_ELEMENTS.findIndex((e) => e.id === c.elementId)
    );
    candidates.push({
      id: scopeId(`rpg-card-${c.id}`),
      entityType: 'omnicard_tcg',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        cardCode: c.id,
        cardName: c.title,
        expansion: 'OM01',
        rarity: c.tier === 'PEAK' ? 'UR' : c.tier === 'CORE' ? 'SSR' : 'SR',
        faction: OMNI_12_ELEMENTS[elIdx]?.name ?? '萬能核心',
        manaCost: c.tier === 'PEAK' ? 3 : c.tier === 'CORE' ? 2 : 1,
        summonSource: 'alchemy',
        ownedCount: 1,
      },
    });
  }

  // 5. karma_truth_log ← 5T 真相鎖與業力稽核軌跡
  for (const lock of state.truthLocks.slice(0, 6)) {
    candidates.push({
      id: scopeId(`rpg-karma-${lock.id}`),
      entityType: 'karma_truth_log',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        action: 'TRUTH_LOCK',
        targetEntityId: `merkle:${lock.hash.slice(0, 12)}`,
        actorId: 'omni-gennie',
        hashFingerprint: `5T-${lock.hash.slice(0, 8).toUpperCase()}`,
        sourceOrigin: `hlc:${hlc}`,
        summary: lock.summary,
      },
    });
  }

  // 6. second_brain ← 萬能筆記 OmniNote (semantic) + 主堡日誌 (chronicle) + 精力快照 (emotion)
  for (const note of state.omniNotes) {
    candidates.push({
      id: scopeId(`rpg-omninote-${note.id}`),
      entityType: 'second_brain',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        kind: 'semantic',
        content: `[${note.title}] ${note.summary}\n${note.snippets.join(' / ')}`,
        tags: [...note.tags],
        importance: 0.9,
      },
    });
  }
  for (const ch of state.chronicles.slice(0, 10)) {
    const content = [ch.highlight, ch.lesson, ch.release].filter(Boolean).join('｜');
    if (content) {
      candidates.push({
        id: scopeId(`rpg-chronicle-${ch.id}`),
        entityType: 'second_brain',
        origin: ORIGIN,
        timestamp: now,
        meta: {
          kind: 'chronicle',
          content,
          tags: [ch.env, ch.sealName],
          importance: 0.8,
        },
      });
    }
  }
  candidates.push({
    id: scopeId('rpg-emotion-valence'),
    entityType: 'second_brain',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      kind: 'emotion',
      content: `${wv.companionName} 精力效價快照`,
      tags: ['#精力共振'],
      importance: 0.6,
      valence: Math.max(-1, Math.min(1, state.valence)),
    },
  });

  // 7. rune_gennie_signal ← 已插入的異界符文集成通道 & OmniGennie 訊號
  const socketedCount = state.runeSlots.filter(Boolean).length;
  for (const runeId of state.runeSlots) {
    if (!runeId) continue;
    const rune = allRunes.find((r) => r.id === runeId);
    if (!rune) continue;
    candidates.push({
      id: scopeId(`rpg-rune-${rune.id}`),
      entityType: 'rune_gennie_signal',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        channel: 'otherworld_rune',
        runeId: rune.id,
        content: `[異界符文完全集成] ${rune.runeName} → ${rune.appName} (${rune.integrationEffect})`,
        resonanceTier: socketedCount,
        language: 'zh-TW',
        status: 'active',
      },
    });
  }

  // 8. entropy_evolution ← 每週熵減煉金、協力週 Boss 與星盤演化
  candidates.push({
    id: scopeId('rpg-evolution-weekly'),
    entityType: 'entropy_evolution',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      period: weekly.periodLabel || 'current-week',
      metrics: {
        questsCompleted: weekly.questsCompleted,
        starlightSummons: Object.keys(state.collection).length,
        alchemyShards: state.shards,
        raidBossDamage: state.weeklyRaidBoss
          ? Math.max(0, state.weeklyRaidBoss.maxHp - state.weeklyRaidBoss.currentHp)
          : 0,
        gennieXpGain: state.gennieXp,
      },
      improvements: [
        weekly.topInsight,
        `已插入 ${socketedCount}/${RUNE_SLOT_COUNT} 枚異界符文`,
      ],
      entropyScore: 0,
      delta: Number((weekly.growthDeltaPct / 100).toFixed(2)),
    },
  });

  const envelopes: Immutable<AnyEntityEnvelope>[] = [];
  const countsByType: Record<EntityType, number> = {
    quest_dispatch: 0,
    economy_pulse: 0,
    citadel_layout: 0,
    omnicard_tcg: 0,
    karma_truth_log: 0,
    second_brain: 0,
    rune_gennie_signal: 0,
    entropy_evolution: 0,
  };
  let rejectedCount = 0;

  for (const raw of candidates) {
    const res = routeIncomingSync(raw);
    if (res.isOk()) {
      envelopes.push(res.value);
      countsByType[res.value.entityType] += 1;
    } else {
      rejectedCount += 1;
    }
  }

  return {
    hlc,
    envelopes,
    validatedCount: envelopes.length,
    rejectedCount,
    countsByType,
  };
}

/**
 * 執行完整「無中生有」底層內核校驗與同步：
 * HLC 邏輯時鐘 → TypeBox AOT 驗證與凍結 → 真實 Merkle Root + Diff → MsgPack 壓縮計算 → 寫入共用 IndexedDB
 */
export async function runExNihiloKernelAudit(
  state: RpgAppState,
  opts?: {
    isLayoutLocked?: boolean;
    prevSnapshot?: MerkleSnapshot | null;
    persistToIndexedDb?: boolean;
    clock?: HlcClock;
    userId?: string;
  }
): Promise<ExNihiloKernelReport> {
  const projected = projectStateToCoreEnvelopes(
    state,
    Boolean(opts?.isLayoutLocked),
    opts?.clock ?? kernelClock,
    opts?.userId
  );

  const snapshot = await buildMerkleSnapshot(projected.envelopes);
  const diff = opts?.prevSnapshot ? diffMerkleSnapshots(opts.prevSnapshot, snapshot) : null;

  const jsonPacket = encodePacket(projected.envelopes, false);
  const msgpackPacket = encodePacket(projected.envelopes, true);
  const jsonBytes = new TextEncoder().encode(String(jsonPacket.body)).byteLength;
  const msgpackBytes =
    msgpackPacket.body instanceof Uint8Array
      ? msgpackPacket.body.byteLength
      : jsonBytes;
  const compressionPct =
    jsonBytes > 0 ? Math.max(0, Math.round(((jsonBytes - msgpackBytes) / jsonBytes) * 100)) : 0;

  let persistedToIndexedDb = false;
  if (opts?.persistToIndexedDb !== false && typeof indexedDB !== 'undefined') {
    try {
      for (const env of projected.envelopes) {
        await indexedDbAdapter.saveRecord(env);
      }
      persistedToIndexedDb = true;
    } catch {
      persistedToIndexedDb = false;
    }
  }

  return {
    hlc: projected.hlc,
    snapshot,
    diff,
    validatedCount: projected.validatedCount,
    rejectedCount: projected.rejectedCount,
    countsByType: projected.countsByType,
    jsonBytes,
    msgpackBytes,
    compressionPct,
    persistedToIndexedDb,
  };
}

// ==========================================================================
// 「無中生有」核心：3 層 × 4 象＝12 部《無字天書》即時顯化矩陣
// ==========================================================================

export {
  WU_ZI_12_BOOKS,
  evaluateWuZi12Books,
  type WuZiLayer,
  type WuZiBookDef,
  type WuZiBookStatus,
} from './wuZi12Books';
