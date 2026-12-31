import { describe, expect, it } from 'vitest';
import {
  OMNI_PASSIVE_SKILLS,
  computeActiveStarChartBonuses,
  evaluateOmniPassiveSkills,
} from '../heroStarChartEngine';

describe('OMNI_PASSIVE_SKILLS (跨星盤常駐被動共鳴技能)', () => {
  it('defines 4 distinct passive synergy skills', () => {
    expect(OMNI_PASSIVE_SKILLS).toHaveLength(4);
    expect(new Set(OMNI_PASSIVE_SKILLS.map((s) => s.id)).size).toBe(4);
  });

  it('keeps starter baseline at 1 node and unlocks active-learning resonance at 2 Hermes nodes', () => {
    const starter = evaluateOmniPassiveSkills({
      hermesUnlockedCount: 1,
      allyUnlockedCount: 0,
      hasAllyBanner: false,
    });
    expect(starter).toHaveLength(0);

    const unlocked = evaluateOmniPassiveSkills({
      hermesUnlockedCount: 2,
      allyUnlockedCount: 0,
      hasAllyBanner: false,
    });
    expect(unlocked.map((s) => s.id)).toEqual(['active-learning-resonance']);

    const bonuses = computeActiveStarChartBonuses({
      unlockedHeroStarNodes: ['radiant-b1-n1', 'radiant-b1-n2'],
      alliedBannerFactionId: null,
    });
    expect(bonuses.activePassiveSkills?.map((s) => s.id)).toContain('active-learning-resonance');
    expect(bonuses.xpBonusPct).toBeGreaterThanOrEqual(5);
    expect(bonuses.starShardBonusPct).toBeGreaterThanOrEqual(5);
  });

  it('unlocks dual-chart, asgard radar, and jormungandr link as star-chart nodes progress', () => {
    const allUnlocked = evaluateOmniPassiveSkills({
      hermesUnlockedCount: 3,
      allyUnlockedCount: 3,
      hasAllyBanner: true,
    });
    expect(allUnlocked.map((s) => s.id)).toEqual([
      'active-learning-resonance',
      'dual-chart-bastion',
      'asgard-radar-focus',
      'jormungandr-memory-link',
    ]);

    const bonuses = computeActiveStarChartBonuses({
      unlockedHeroStarNodes: [
        'radiant-b1-n1',
        'radiant-b1-n2',
        'radiant-b1-n3',
        'order-b1-n1',
        'order-b1-n2',
        'order-b1-n3',
      ],
      alliedBannerFactionId: 'order',
    });
    expect(bonuses.startFocusShield).toBe(true);
    expect(bonuses.activePassiveSkills).toHaveLength(4);
    expect(bonuses.manaCostReduction).toBeGreaterThanOrEqual(1);
    expect(bonuses.encounterBonusXp).toBeGreaterThanOrEqual(10);
  });

  it('keeps zero passives when no nodes are unlocked', () => {
    const none = evaluateOmniPassiveSkills({
      hermesUnlockedCount: 0,
      allyUnlockedCount: 0,
      hasAllyBanner: false,
    });
    expect(none).toHaveLength(0);
  });
});
