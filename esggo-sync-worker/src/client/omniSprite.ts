import type { Immutable, EntityEnvelopeMap } from '../domain/registry';

export interface GennieBriefing {
  readonly greeting: string;
  readonly focusTip: string;
  readonly staleInboxItems: readonly Immutable<EntityEnvelopeMap['second_brain']>[];
  readonly suggestedAction: 'sprint' | 'recover' | 'alchemy' | 'steady';
}

/** @deprecated Use GennieBriefing */
export type SpriteBriefing = GennieBriefing;

/**
 * 萬能精靈 (OmniGennie) 核心大腦：分析當下收件匣、任務與精力狀態，給出行動建議
 */
export function evaluateOmniGennie(
  memories: readonly Immutable<EntityEnvelopeMap['second_brain']>[],
  tasks: readonly Immutable<EntityEnvelopeMap['quest_dispatch']>[],
  valence: number,
  now = Date.now()
): GennieBriefing {
  const threeDaysAgo = now - 3 * 86_400_000;
  const staleInboxItems = memories.filter(
    (m) => m.meta.kind === 'episodic' && m.timestamp < threeDaysAgo
  );
  const pendingTasks = tasks.filter((t) => t.meta.status !== 'done');

  if (valence <= -0.25) {
    return Object.freeze({
      greeting: '偵測到精力偏低，先替你把節奏放慢。',
      focusTip: '建議隱藏高耗能任務，先整理 1 筆舊筆記或直接休息。',
      staleInboxItems,
      suggestedAction: 'recover',
    });
  }

  if (staleInboxItems.length >= 3) {
    return Object.freeze({
      greeting: `收件匣累積了 ${staleInboxItems.length} 筆超過 3 天的碎片。`,
      focusTip: '點一下「一鍵煉金」，我幫你批次歸檔或轉成行動任務。',
      staleInboxItems,
      suggestedAction: 'alchemy',
    });
  }

  if (valence >= 0.4 && pendingTasks.length > 0) {
    const firstTask = pendingTasks[0]!;
    return Object.freeze({
      greeting: '目前處於高能順流狀態，最適合推進關鍵目標！',
      focusTip: `優先拿下「${firstTask.meta.title}」，完成後我會自動留痕。`,
      staleInboxItems,
      suggestedAction: 'sprint',
    });
  }

  return Object.freeze({
    greeting: '一切運作平穩，隨時為你打點。',
    focusTip: '保持專注，有突發靈感隨時丟進捕捉列（Alt+1）。',
    staleInboxItems,
    suggestedAction: 'steady',
  });
}

/** @deprecated Use evaluateOmniGennie */
export const evaluateOmniSprite = evaluateOmniGennie;