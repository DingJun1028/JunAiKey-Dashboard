import { describe, it, expect } from 'vitest';
import { validateEntityMeta, validateWithMeta, routeIncomingSync } from '../registry';

describe('Entity Registry Meta Validators (v2 8 Modernized Entities)', () => {
  it('1. economy_pulse 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('economy_pulse', {
        metricCode: 'OMNI-STARLIGHT-GATE',
        currencyType: 'starlight',
        value: 6,
        unit: '星輝',
        multiplier: 1.25,
        reportingPeriod: '2026-W52',
        sourceOrigin: 'omnikey-citadel-kernel',
      })
    ).toBeNull();
  });

  it('2. economy_pulse 非法 meta 應失敗', () => {
    const errors = validateEntityMeta('economy_pulse', {
      metricCode: '',
      value: 'not-a-number',
      unit: '',
      reportingPeriod: '',
      sourceOrigin: '',
    });
    expect(errors).not.toBeNull();
    expect(errors!.length).toBeGreaterThan(0);
  });

  it('3. citadel_layout 合法 meta 應通過，超出 slotCount 範圍應失敗', () => {
    expect(
      validateEntityMeta('citadel_layout', {
        name: 'omniesggo-hq',
        mode: 'bento',
        weatherTheme: 'aurora',
        slotCount: 6,
        relicShortcut: 'vault',
        locked: true,
      })
    ).toBeNull();

    const errors = validateEntityMeta('citadel_layout', {
      name: 'bad',
      mode: 'bento',
      locked: false,
      slotCount: 0,
    });
    expect(errors).not.toBeNull();
  });

  it('4. omnicard_tcg 合法 meta 應通過，非法稀有度或負費用應失敗', () => {
    expect(
      validateEntityMeta('omnicard_tcg', {
        cardCode: 'DC01-001',
        cardName: '標準特派·荷米斯',
        expansion: 'DC01',
        rarity: 'SSR',
        faction: '光輝陣營',
        manaCost: 3,
        summonSource: 'starlight_gate',
        ownedCount: 1,
      })
    ).toBeNull();

    const errors = validateEntityMeta('omnicard_tcg', {
      cardCode: '',
      cardName: 'bad',
      expansion: 'DC01',
      rarity: 'INVALID',
      faction: '光輝陣營',
      manaCost: -1,
    });
    expect(errors).not.toBeNull();
    expect(errors!.length).toBeGreaterThan(0);
  });

  it('5. quest_dispatch 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('quest_dispatch', {
        title: '完成星輝召喚門',
        status: 'done',
        quadrant: 'q1',
        questAttr: 'int',
        xpReward: 40,
        shardReward: 20,
      })
    ).toBeNull();
  });

  it('6. validateWithMeta 驗證 omnicard_tcg envelope', () => {
    const envelope = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      entityType: 'omnicard_tcg',
      origin: { region: 'ap-east-1', nodeId: 'node-1' },
      timestamp: 1734840000100,
      meta: {
        cardCode: 'OM01-001',
        cardName: '萬能精靈・始源',
        expansion: 'OM01',
        rarity: 'UR',
        faction: '萬能核心',
        manaCost: 2,
        summonSource: 'starlight_gate',
      },
    };
    const result = validateWithMeta('omnicard_tcg', envelope);
    expect(result.isOk()).toBe(true);
  });

  it('7. routeIncomingSync 路由未知類型應失敗', () => {
    const result = routeIncomingSync({ entityType: 'unknown_type' });
    expect(result.isErr()).toBe(true);
  });

  it('8. karma_truth_log 合法 envelope 應通過驗證並凍結', () => {
    const envelope = {
      id: 'karma-2026-001',
      entityType: 'karma_truth_log',
      origin: { region: 'ap-east-1', nodeId: 'worker-tpe-01' },
      timestamp: 1734849360000,
      meta: {
        action: 'TRUTH_LOCK',
        targetEntityId: 'merkle:ab12cd34',
        actorId: 'omni-sprite',
        hashFingerprint: '5T-AB12CD34',
        sourceOrigin: 'omnicitadel-kernel',
        summary: '完成星輝戰報真相鎖簽章',
      },
    };
    const result = validateWithMeta('karma_truth_log', envelope);
    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(Object.isFrozen(result.value)).toBe(true);
    }
  });

  it('9. second_brain 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('second_brain', {
        kind: 'episodic',
        content: '今日靈感：TypeBox AOT 驗證',
        tags: ['idea', 'typebox'],
        importance: 0.8,
        valence: 0.5,
      })
    ).toBeNull();

    const errors = validateEntityMeta('second_brain', {
      kind: 'invalid',
      content: '',
      tags: 'not-array',
      importance: 2,
    });
    expect(errors).not.toBeNull();
  });

  it('10. rune_gennie_signal 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('rune_gennie_signal', {
        channel: 'otherworld_rune',
        runeId: 'rune-gmail',
        content: 'Gmail 符文・信使火漆清零結算',
        resonanceTier: 6,
        language: 'zh-TW',
        status: 'active',
      })
    ).toBeNull();

    const errors = validateEntityMeta('rune_gennie_signal', {
      channel: 'invalid',
      content: '',
    });
    expect(errors).not.toBeNull();
  });

  it('11. entropy_evolution 合法 meta 應通過', () => {
    expect(
      validateEntityMeta('entropy_evolution', {
        period: '2026-W52',
        metrics: {
          questsCompleted: 12,
          starlightSummons: 5,
          alchemyShards: 180,
          raidBossDamage: 420,
          gennieXpGain: 150,
        },
        improvements: ['完成星輝召喚門'],
        entropyScore: 0.12,
      })
    ).toBeNull();

    const errors = validateEntityMeta('entropy_evolution', {
      period: '',
      metrics: { questsCompleted: -1, starlightSummons: -1, alchemyShards: -1, raidBossDamage: -1, gennieXpGain: -1 },
      improvements: 'not-array',
      entropyScore: 2,
    });
    expect(errors).not.toBeNull();
  });

  it('12. routeIncomingSync 路由 second_brain 應成功', () => {
    const result = routeIncomingSync({
      entityType: 'second_brain',
      id: 'mem-001',
      origin: { region: 'ap-east-1', nodeId: 'n1' },
      timestamp: 1,
      meta: { kind: 'semantic', content: 'test', tags: [], importance: 0.5 },
    });
    expect(result.isOk()).toBe(true);
  });

  it('13. karma_truth_log 非法 action 應失敗', () => {
    const envelope = {
      id: 'audit-bad-001',
      entityType: 'karma_truth_log',
      origin: { region: 'ap-east-1', nodeId: 'worker-tpe-01' },
      timestamp: 1734849360000,
      meta: {
        action: 'UNKNOWN_ACTION',
        targetEntityId: 'esg-2026-q4-01',
        actorId: 'user-dingjun-01',
        sourceOrigin: 'test',
      },
    };
    const result = validateWithMeta('karma_truth_log', envelope);
    expect(result.isErr()).toBe(true);
  });
});
