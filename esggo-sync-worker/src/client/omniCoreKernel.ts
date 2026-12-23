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
  clock: HlcClock = kernelClock
): KernelProjectionResult {
  const hlc = clock.tick();
  const now = Date.now();
  const wv = resolveWorldview(state);
  const weekly = buildWeeklyEvolutionReport(state);
  const allRunes = getAllRunes(state);

  const candidates: unknown[] = [];

  // 1. task ← 加密特急件
  for (const q of state.quests) {
    candidates.push({
      id: `rpg-task-${q.id}`,
      entityType: 'task',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        title: q.title,
        status: q.status === 'done' ? 'done' : q.steps.some((s) => s.done) ? 'in_progress' : 'todo',
      },
    });
  }

  // 2. esg_metric ← 個人成長與共鳴量化指標（強溯源）
  candidates.push({
    id: 'rpg-metric-xp',
    entityType: 'esg_metric',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      metricCode: 'OMNI-XP-RESONANCE',
      value: state.xp,
      unit: wv.vocab.xp,
      reportingPeriod: weekly.periodLabel || 'current',
      sourceOrigin: 'omnikey-citadel-kernel',
    },
  });
  candidates.push({
    id: 'rpg-metric-sprite',
    entityType: 'esg_metric',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      metricCode: 'OMNI-SPRITE-EVOLUTION',
      value: state.spriteXp,
      unit: '共鳴',
      reportingPeriod: weekly.periodLabel || 'current',
      sourceOrigin: 'omnikey-citadel-kernel',
    },
  });

  // 3. space_template ← 主堡空間與 6 座異界符文插槽
  candidates.push({
    id: 'rpg-space-citadel',
    entityType: 'space_template',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      name: `${wv.baseName} × 異界符文陣列`,
      mode: 'bento',
      slotCount: RUNE_SLOT_COUNT,
      locked: isLayoutLocked,
    },
  });

  // 4. tcg_card ← 知識靈感卡（ROOT / CORE / PEAK × 12 色元素索引 0..11）
  for (const c of state.knowledgeCards) {
    const elIdx = Math.max(
      0,
      OMNI_12_ELEMENTS.findIndex((e) => e.id === c.elementId)
    );
    candidates.push({
      id: `rpg-card-${c.id}`,
      entityType: 'tcg_card',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        cardName: c.title,
        tier: c.tier,
        elementIndex: elIdx,
        cost: c.tier === 'PEAK' ? 3 : c.tier === 'CORE' ? 2 : 1,
      },
    });
  }

  // 5. esg_audit_log ← 真相鎖與稽核軌跡
  for (const lock of state.truthLocks.slice(0, 6)) {
    candidates.push({
      id: `rpg-audit-${lock.id}`,
      entityType: 'esg_audit_log',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        action: 'VERIFY',
        targetEntityId: `merkle:${lock.hash.slice(0, 12)}`,
        actorId: 'omni-sprite',
        sourceOrigin: `hlc:${hlc}`,
        summary: lock.summary,
      },
    });
  }

  // 6. omni_memory ← 萬能筆記 OmniNote (semantic) + 主堡日誌 (episodic) + 精力快照 (emotion)
  for (const note of state.omniNotes) {
    candidates.push({
      id: `rpg-omninote-${note.id}`,
      entityType: 'omni_memory',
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
        id: `rpg-chronicle-${ch.id}`,
        entityType: 'omni_memory',
        origin: ORIGIN,
        timestamp: now,
        meta: {
          kind: 'episodic',
          content,
          tags: [ch.env, ch.sealName],
          importance: 0.8,
        },
      });
    }
  }
  candidates.push({
    id: 'rpg-emotion-valence',
    entityType: 'omni_memory',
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

  // 7. omni_comm ← 已插入的異界符文集成通道 & 維度見證
  for (const runeId of state.runeSlots) {
    if (!runeId) continue;
    const rune = allRunes.find((r) => r.id === runeId);
    if (!rune) continue;
    candidates.push({
      id: `rpg-rune-${rune.id}`,
      entityType: 'omni_comm',
      origin: ORIGIN,
      timestamp: now,
      meta: {
        operation: 'outbound',
        content: `[異界符文完全集成] ${rune.runeName} → ${rune.appName} (${rune.integrationEffect})`,
        language: 'zh-TW',
        style: rune.category,
        status: 'sent',
      },
    });
  }

  // 8. omni_evolution ← 每週自我進化週報
  candidates.push({
    id: 'rpg-evolution-weekly',
    entityType: 'omni_evolution',
    origin: ORIGIN,
    timestamp: now,
    meta: {
      period: weekly.periodLabel || 'current-week',
      metrics: {
        tasksCompleted: weekly.questsCompleted,
        deepWorkHours: Number((weekly.pomodorosCompleted * 0.42).toFixed(1)),
        knowledgeOutput: state.omniNotes.length + state.knowledgeCards.length,
        apiCost: 0,
      },
      improvements: [
        weekly.topInsight,
        `已插入 ${state.runeSlots.filter(Boolean).length}/${RUNE_SLOT_COUNT} 枚異界符文`,
      ],
      technicalDebt: 0,
      delta: Number((weekly.growthDeltaPct / 100).toFixed(2)),
    },
  });

  const envelopes: Immutable<AnyEntityEnvelope>[] = [];
  const countsByType: Record<EntityType, number> = {
    task: 0,
    esg_metric: 0,
    space_template: 0,
    tcg_card: 0,
    esg_audit_log: 0,
    omni_memory: 0,
    omni_comm: 0,
    omni_evolution: 0,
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
  }
): Promise<ExNihiloKernelReport> {
  const projected = projectStateToCoreEnvelopes(
    state,
    Boolean(opts?.isLayoutLocked),
    opts?.clock ?? kernelClock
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
