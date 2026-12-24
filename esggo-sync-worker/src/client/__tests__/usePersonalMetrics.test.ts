import { describe, it, expect } from 'vitest';
import { computePersonalMetrics } from '../usePersonalMetrics';
import type { Immutable, EntityEnvelopeMap } from '../../domain/registry';

describe('computePersonalMetrics', () => {
  it('應正確統計近 7 日完成任務、煉金次數與平均效價，並回傳凍結物件', () => {
    const now = Date.now();
    const memories: Immutable<EntityEnvelopeMap['second_brain']>[] = [
      {
        id: 'emo-1',
        entityType: 'second_brain',
        origin: { region: 'ap-east-1', nodeId: 'test' },
        timestamp: now - 3600_000,
        meta: {
          kind: 'emotion',
          content: '專注',
          tags: ['emotion'],
          importance: 0.8,
          valence: 0.6,
        },
      },
      {
        id: 'emo-2',
        entityType: 'second_brain',
        origin: { region: 'ap-east-1', nodeId: 'test' },
        timestamp: now - 7200_000,
        meta: {
          kind: 'emotion',
          content: '正常',
          tags: ['emotion'],
          importance: 0.5,
          valence: 0.2,
        },
      },
    ];

    const tasks: Immutable<EntityEnvelopeMap['quest_dispatch']>[] = [
      {
        id: 't-1',
        entityType: 'quest_dispatch',
        origin: { region: 'ap-east-1', nodeId: 'test' },
        timestamp: now - 1000,
        meta: { title: '完成測試', status: 'done' },
      },
    ];

    const auditLogs: Immutable<EntityEnvelopeMap['karma_truth_log']>[] = [
      {
        id: 'a-1',
        entityType: 'karma_truth_log',
        origin: { region: 'ap-east-1', nodeId: 'test' },
        timestamp: now - 1000,
        meta: {
          action: 'CREATE',
          targetEntityId: 'mem-1',
          actorId: 'user',
          sourceOrigin: 'entropy-alchemy-forge',
        },
      },
    ];

    const result = computePersonalMetrics(memories, tasks, auditLogs);

    expect(Object.isFrozen(result)).toBe(true);
    expect(result.completedThisWeek).toBe(1);
    expect(result.alchemyCount).toBe(1);
    expect(result.averageValence).toBeCloseTo(0.4);
    expect(result.energyTrendLabel).toBe('高能順流');
  });
});