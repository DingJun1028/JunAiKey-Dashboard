import { describe, expect, it } from 'vitest';
import {
  analyzeCircadianPeak,
  buildChronicleRadarPoints,
  buildKarmaTimeline,
  buildRelicUrl,
  computeChronicle5THash,
  computeValenceWeather,
  createWeeklyRaidBoss,
  dealRaidDamage,
  parseRelicDeepLink,
  parseVoiceToTcgBlueprint,
  scanStaleQuests,
} from '../omniInnovations';
import {
  computeLevelInfo,
  computeGennieEvolution,
  computeStreakXpMultiplier,
  xpRequiredForHeroLevel,
  xpRequiredForGennieLevel,
} from '../rpgStore';

describe('omniInnovations 10-feature engine', () => {
  it('detects stale quests for Entropy Alchemy', () => {
    const now = Date.now();
    const oldIso = new Date(now - 9 * 86_400_000).toISOString();
    const freshIso = new Date(now - 1 * 86_400_000).toISOString();
    const quests = [
      { id: '1', title: 'Old', status: 'active', sealCount: 0, createdAt: oldIso },
      { id: '2', title: 'Sealed', status: 'active', sealCount: 1, createdAt: freshIso },
      { id: '3', title: 'Fresh', status: 'active', sealCount: 0, createdAt: freshIso },
    ] as any;
    const stale = scanStaleQuests(quests, now);
    expect(stale.map((q) => q.id)).toEqual(['1', '2']);
  });

  it('computes Valence Resonance Weather', () => {
    expect(computeValenceWeather(0.8, 0.7).mode).toBe('starlight_clear');
    expect(computeValenceWeather(-0.8, 0.2).mode).toBe('deep_sanctuary');
  });

  it('parses voice transcript into TCG Blueprint', () => {
    const bp = parseVoiceToTcgBlueprint('今天立刻完成核心架構設計 #OmniCore');
    expect(bp.tag).toBe('#OmniCore');
    expect(bp.quadrant).toBe('Q1');
    expect(bp.xp).toBe(80);
  });

  it('deals raid damage and defeats weekly boss', () => {
    let boss = createWeeklyRaidBoss();
    boss = dealRaidDamage(boss, 100);
    expect(boss.currentHp).toBe(850);
    expect(boss.allyHits).toBe(1);
    boss = dealRaidDamage(boss, 1000);
    expect(boss.defeated).toBe(true);
    expect(boss.currentHp).toBe(0);
  });

  it('analyzes circadian peak and parses NFC/QR relic links', () => {
    const tune = analyzeCircadianPeak([], new Date(2026, 11, 24, 10, 0));
    expect(tune.phase).toBe('peak_flow');
    const url = buildRelicUrl('https://esggo.co/', 'lamp', 'athena-01');
    expect(parseRelicDeepLink(new URL(url).search)).toEqual({ type: 'lamp', targetId: 'athena-01' });
  });

  it('builds SVG radar points, karma timeline, and 5T hash watermark', () => {
    const pts = buildChronicleRadarPoints({ str: 20, vit: 15, int: 18, wis: 14, luk: 12 } as any);
    expect(pts.split(' ')).toHaveLength(5);
    expect(computeChronicle5THash('week-1')).toMatch(/^5T-[0-9A-F]{8}$/);
    const timeline = buildKarmaTimeline(
      [{ id: 'c1', highlight: 'Note', date: '2026-12-24T10:00:00Z' }] as any,
      []
    );
    expect(timeline).toHaveLength(1);
  });

  it('scales hero and gennie RPG progression curves monotonically', () => {
    expect(xpRequiredForHeroLevel(1)).toBe(100);
    expect(xpRequiredForHeroLevel(5)).toBeGreaterThan(xpRequiredForHeroLevel(3));
    expect(xpRequiredForHeroLevel(10)).toBeGreaterThan(xpRequiredForHeroLevel(5));
    expect(xpRequiredForGennieLevel(1)).toBe(75);
    expect(xpRequiredForGennieLevel(12)).toBeGreaterThan(xpRequiredForGennieLevel(6));
    expect(computeLevelInfo(250, 'cultivation_default').level).toBe(3);
    expect(computeGennieEvolution(450).stageName).toBe('維度使徒');
    expect(computeGennieEvolution(1200).stageName).toBe('創世元鑰');
    expect(computeStreakXpMultiplier(0)).toBe(1);
    expect(computeStreakXpMultiplier(10)).toBe(1.5);
    expect(computeStreakXpMultiplier(30)).toBe(1.5);
  });
});
