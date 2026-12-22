import { describe, it, expect } from 'vitest';
import { validateEntityMeta, validateWithMeta, routeIncomingSync } from '../registry';

describe('Entity Registry Meta Validators (All Types)', () => {
  it('1. esg_metric 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('esg_metric', {
        metricCode: 'ISO-14064-1',
        value: 1250.5,
        unit: 'kgCO2e',
        reportingPeriod: '2026-Q1',
        sourceOrigin: 'web-client',
      })
    ).toBeNull();
  });

  it('2. esg_metric 非法 meta 應失敗', () => {
    const errors = validateEntityMeta('esg_metric', {
      metricCode: '',
      value: 'not-a-number',
      unit: '',
      reportingPeriod: '',
      sourceOrigin: '',
    });
    expect(errors).not.toBeNull();
    expect(errors!.length).toBeGreaterThan(0);
  });

  it('3. space_template 合法 meta 應通過，超出 slotCount 範圍應失敗', () => {
    expect(
      validateEntityMeta('space_template', {
        name: 'omniesggo-hq',
        mode: 'bento',
        slotCount: 12,
        locked: true,
      })
    ).toBeNull();

    const errors = validateEntityMeta('space_template', {
      name: 'bad',
      mode: 'bento',
      locked: false,
      slotCount: 0,
    });
    expect(errors).not.toBeNull();
  });

  it('4. tcg_card 合法 meta 應通過，非法聖階或元素編號應失敗', () => {
    expect(
      validateEntityMeta('tcg_card', {
        cardName: '光之聖典',
        tier: 'CORE',
        elementIndex: 7,
        cost: 3,
      })
    ).toBeNull();

    const errors = validateEntityMeta('tcg_card', {
      cardName: 'bad',
      tier: 'INVALID_TIER',
      elementIndex: 13,
      cost: -1,
    });
    expect(errors).not.toBeNull();
    expect(errors!.length).toBeGreaterThan(0);
  });

  it('5. task 無專屬 meta 驗證（task: null）應直接放行', () => {
    expect(validateEntityMeta('task', { note: 'free-form' })).toBeNull();
    expect(validateEntityMeta('task', undefined)).toBeNull();
  });

  it('6. validateWithMeta 驗證 envelope', () => {
    const envelope = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      entityType: 'tcg_card',
      origin: { region: 'ap-east', nodeId: 'node-1' },
      timestamp: 1734840000100,
      meta: { cardName: '測試卡', tier: 'ROOT', elementIndex: 0, cost: 0 },
    };
    const result = validateWithMeta('tcg_card', envelope);
    expect(result.isOk()).toBe(true);
  });

  it('7. routeIncomingSync 路由未知類型應失敗', () => {
    const result = routeIncomingSync({ entityType: 'unknown_type' });
    expect(result.isErr()).toBe(true);
  });

  it('8. esg_audit_log 合法 envelope 應通過驗證', () => {
    const envelope = {
      id: 'audit-2026-001',
      entityType: 'esg_audit_log',
      origin: { region: 'ap-east-1', nodeId: 'worker-tpe-01' },
      timestamp: 1734849360000,
      meta: {
        action: 'VERIFY',
        targetEntityId: 'esg-2026-q4-01',
        actorId: 'user-dingjun-01',
        sourceOrigin: 'iso-14064-1-verifier',
        summary: '完成第四季碳排數據查驗',
      },
    };
    const result = validateWithMeta('esg_audit_log', envelope);
    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(Object.isFrozen(result.value)).toBe(true);
    }
  });

  it('9. omni_memory 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('omni_memory', {
        kind: 'episodic',
        content: '今日靈感：TypeBox AOT 驗證',
        tags: ['idea', 'typebox'],
        importance: 0.8,
      })
    ).toBeNull();

    const errors = validateEntityMeta('omni_memory', {
      kind: 'invalid',
      content: '',
      tags: 'not-array',
      importance: 2,
    });
    expect(errors).not.toBeNull();
  });

  it('10. omni_comm 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('omni_comm', {
        operation: 'outbound',
        content: '技術更新通知草稿',
        language: 'zh-TW',
        status: 'draft',
      })
    ).toBeNull();

    const errors = validateEntityMeta('omni_comm', {
      operation: 'invalid',
      content: '',
    });
    expect(errors).not.toBeNull();
  });

  it('11. omni_evolution 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('omni_evolution', {
        period: '2026-W51',
        metrics: { tasksCompleted: 12, deepWorkHours: 18.5, knowledgeOutput: 3, apiCost: 0.42 },
        improvements: ['減少重複任務'],
        technicalDebt: 0.12,
      })
    ).toBeNull();

    const errors = validateEntityMeta('omni_evolution', {
      period: '',
      metrics: { tasksCompleted: -1, deepWorkHours: -1, knowledgeOutput: -1, apiCost: -1 },
      improvements: 'not-array',
      technicalDebt: 2,
    });
    expect(errors).not.toBeNull();
  });

  it('12. 新增 3 種 entityType envelope 驗證', () => {
    const memEnvelope = {
      id: 'mem-001',
      entityType: 'omni_memory',
      origin: { region: 'ap-east-1', nodeId: 'worker-01' },
      timestamp: Date.now(),
      meta: { kind: 'episodic', content: 'test', tags: [], importance: 0.5 },
    };
    expect(validateWithMeta('omni_memory', memEnvelope).isOk()).toBe(true);

    const commEnvelope = {
      id: 'comm-001',
      entityType: 'omni_comm',
      origin: { region: 'ap-east-1', nodeId: 'worker-01' },
      timestamp: Date.now(),
      meta: { operation: 'outbound', content: 'test' },
    };
    expect(validateWithMeta('omni_comm', commEnvelope).isOk()).toBe(true);

    const evoEnvelope = {
      id: 'evo-001',
      entityType: 'omni_evolution',
      origin: { region: 'ap-east-1', nodeId: 'worker-01' },
      timestamp: Date.now(),
      meta: { period: '2026-W51', metrics: { tasksCompleted: 0, deepWorkHours: 0, knowledgeOutput: 0, apiCost: 0 }, improvements: [], technicalDebt: 0 },
    };
    expect(validateWithMeta('omni_evolution', evoEnvelope).isOk()).toBe(true);
  });

  it('13. routeIncomingSync 路由新類型應成功', () => {
    const result = routeIncomingSync({ entityType: 'omni_memory', id: 'mem-001', origin: { region: 'r', nodeId: 'n' }, timestamp: 1, meta: { kind: 'semantic', content: 'test', tags: [], importance: 0.5 } });
    expect(result.isOk()).toBe(true);
  });

  it('9. esg_audit_log 非法 action 應失敗', () => {
    const envelope = {
      id: 'audit-bad-001',
      entityType: 'esg_audit_log',
      origin: { region: 'ap-east-1', nodeId: 'worker-tpe-01' },
      timestamp: 1734849360000,
      meta: {
        action: 'UNKNOWN_ACTION',
        targetEntityId: 'esg-2026-q4-01',
        actorId: 'user-dingjun-01',
      },
    };
    const result = validateWithMeta('esg_audit_log', envelope);
    expect(result.isErr()).toBe(true);
  });
});
