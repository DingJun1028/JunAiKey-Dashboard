import { useMemo } from 'react';
import type { Immutable, EntityEnvelopeMap } from '../domain/registry';

export interface PersonalMetricsSummary {
  readonly completedThisWeek: number;
  readonly averageValence: number | null;
  readonly alchemyCount: number;
  readonly archivedCount: number;
  readonly energyTrendLabel: string;
}

export function computePersonalMetrics(
  memories: readonly Immutable<EntityEnvelopeMap['second_brain']>[],
  tasks: readonly Immutable<EntityEnvelopeMap['quest_dispatch']>[],
  auditLogs: readonly Immutable<EntityEnvelopeMap['karma_truth_log']>[]
): PersonalMetricsSummary {
  const sevenDaysAgo = Date.now() - 7 * 86_400_000;

  // 1. 本週完成任務數
  const completedThisWeek = tasks.filter(
    (t) => t.meta.status === 'done' && t.timestamp >= sevenDaysAgo
  ).length;

  // 2. 近 7 日平均情緒效價 (valence)
  const recentEmotions = memories.filter(
    (m) => m.meta.kind === 'emotion' && m.timestamp >= sevenDaysAgo && typeof m.meta.valence === 'number'
  );
  const averageValence =
    recentEmotions.length > 0
      ? recentEmotions.reduce((sum, m) => sum + (m.meta.valence ?? 0), 0) / recentEmotions.length
      : null;

  // 3. 熵減煉金爐執行次數（晉升卡牌 / 歸檔留痕）
  const weeklyAudits = auditLogs.filter(
    (l) => l.timestamp >= sevenDaysAgo && l.meta.sourceOrigin === 'entropy-alchemy-forge'
  );
  const alchemyCount = weeklyAudits.filter((l) => l.meta.action === 'CREATE').length;
  const archivedCount = weeklyAudits.filter((l) => l.meta.action === 'DELETE').length;

  // 4. 狀態趨勢判讀
  let energyTrendLabel = '尚無足夠資料';
  if (averageValence !== null) {
    if (averageValence >= 0.35) energyTrendLabel = '高能順流';
    else if (averageValence <= -0.25) energyTrendLabel = '偏低需充電';
    else energyTrendLabel = '穩定平衡';
  }

  return Object.freeze({
    completedThisWeek,
    averageValence,
    alchemyCount,
    archivedCount,
    energyTrendLabel,
  });
}

export function usePersonalMetrics(
  memories: readonly Immutable<EntityEnvelopeMap['second_brain']>[],
  tasks: readonly Immutable<EntityEnvelopeMap['quest_dispatch']>[],
  auditLogs: readonly Immutable<EntityEnvelopeMap['karma_truth_log']>[]
): PersonalMetricsSummary {
  return useMemo(() => computePersonalMetrics(memories, tasks, auditLogs), [memories, tasks, auditLogs]);
}