import { describe, expect, it } from 'vitest';
import { TCG_MASTER_124 } from '../tcgMaster124';
import {
  applyCappedEnergyWithOverflow,
  computeBuildingUpgradeCost,
  computeShardEconomyMultiplier,
  computeSkillTrainCost,
  createInitialRpgState,
  summonOmniCardWithStarlight,
  transmuteShardsToStarlight,
} from '../rpgStore';
import {
  getCardArtworkUrl,
  getCardDetailedDossier,
  hasDedicatedWebpArt,
  isCardOwnedInCollection,
} from '../tcgCardArtwork';

describe('tcgCardArtwork & Collection Album Dossier', () => {
  it('generates a valid artwork URL (webp or SVG data URI) for all 124 cards', () => {
    expect(TCG_MASTER_124.length).toBe(124);
    for (const card of TCG_MASTER_124) {
      const url = getCardArtworkUrl(card);
      expect(url.length).toBeGreaterThan(10);
      expect(
        url.startsWith('./art/') ||
          url.startsWith('./cards/') ||
          url.startsWith('data:image/svg+xml;utf8,')
      ).toBe(true);
    }
  });

  it('maps dedicated webp artwork for core hero/genie cards', () => {
    expect(hasDedicatedWebpArt('DC01-001')).toBe(true);
    expect(hasDedicatedWebpArt('OM01-001')).toBe(true);
    const hermes = TCG_MASTER_124.find((c) => c.id === 'DC01-001')!;
    expect(getCardArtworkUrl(hermes)).toBe('./cards/dc01-001.webp');
  });

  it('provides tactical guide and background lore for every card', () => {
    for (const card of TCG_MASTER_124) {
      const dossier = getCardDetailedDossier(card);
      expect(dossier.tacticalGuide).toContain(card.rulesText);
      expect(dossier.backgroundStory).toContain(card.flavorText);
      expect(dossier.archiveCode).toBe(`ARCHIVE-${card.id}`);
      expect(dossier.keywordDetails.length).toBe(card.keywords.length);
    }
  });

  it('detects owned cards across direct, courier:, and item: keys', () => {
    const col = { 'courier:DC01-001': 1, 'item:DC01-007': 2, 'OM01-001': 1 };
    expect(isCardOwnedInCollection(col, 'DC01-001')).toBe(true);
    expect(isCardOwnedInCollection(col, 'DC01-007')).toBe(true);
    expect(isCardOwnedInCollection(col, 'OM01-001')).toBe(true);
    expect(isCardOwnedInCollection(col, 'DC04-999')).toBe(false);
  });

  it('summons OmniCard_TCG via Starlight Summon Gate (1-pull, 3-pull SR+ guarantee, duplicate shard bonus)', () => {
    const base = createInitialRpgState();
    const res1 = summonOmniCardWithStarlight(base, 1, () => 0.12);
    expect(res1.error).toBeUndefined();
    expect(res1.summoned.length).toBe(1);
    expect(res1.state.starlight).toBe(base.starlight - 1);
    const drawnId = res1.summoned[0]!.card.id;
    expect(res1.state.collection[drawnId]).toBe(1);

    // 3-pull with worst rng (0.95 -> C) guarantees at least 1 SR+ on the 3rd card
    const rich = { ...base, starlight: 5 };
    const res3 = summonOmniCardWithStarlight(rich, 3, () => 0.95);
    expect(res3.summoned.length).toBe(3);
    expect(res3.state.starlight).toBe(2);
    expect(res3.summoned.some((s) => ['SR', 'SSR', 'UR', 'SEC'].includes(s.card.rarity))).toBe(true);

    // Insufficient starlight returns error
    const empty = { ...base, starlight: 0 };
    const fail = summonOmniCardWithStarlight(empty, 1);
    expect(fail.error).toBeTruthy();
    expect(fail.summoned.length).toBe(0);
  });

  it('optimizes currency curves (building cost, skill cost, shard multiplier, overflow conversion, shard->starlight)', () => {
    expect(computeBuildingUpgradeCost(80, 0)).toBe(80);
    expect(computeBuildingUpgradeCost(80, 2)).toBeGreaterThan(computeBuildingUpgradeCost(80, 1));
    expect(computeSkillTrainCost(1)).toBe(30);
    expect(computeSkillTrainCost(5)).toBe(62);
    expect(computeShardEconomyMultiplier(0, 1)).toBe(1);
    expect(computeShardEconomyMultiplier(20, 16)).toBeGreaterThan(1.3);

    const overflow = applyCappedEnergyWithOverflow(8, 3, 9);
    expect(overflow.next).toBe(9);
    expect(overflow.overflowShards).toBe(20);
    expect(overflow.overflowStarShards).toBe(6);

    const base = { ...createInitialRpgState(), shards: 120, starlight: 3 };
    const tr = transmuteShardsToStarlight(base, 1);
    expect(tr.error).toBeUndefined();
    expect(tr.state.shards).toBe(60);
    expect(tr.state.starlight).toBe(4);
  });
});
