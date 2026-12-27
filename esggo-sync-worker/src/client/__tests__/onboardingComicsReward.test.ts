import { describe, expect, it } from 'vitest';
import { ACHIEVEMENT_DEFS, COLLECTION_CATALOG } from '../rpgCatalog';
import {
  CARD_WEBP_ART_MAP,
  getCatalogCardArtworkUrl,
  hasDedicatedWebpArt,
  normalizeArtworkCardCode,
  OMNI_SPRITE_GUIDE_ART,
} from '../tcgCardArtwork';
import { ONBOARDING_FOUR_PANEL_PAGES } from '../citadel/onboardingComicStripData';
import {
  claimOnboardingBonusThreePack,
  createFreshStarterState,
  toggleSaveOnboardingComicStage,
} from '../rpgStore';

describe('新手 4 格漫畫典藏、免費 3 連抽實圖卡包與 20 張真實卡面映射', () => {
  it('檔案庫全部 19 張抽卡皆具備專屬實體 WebP 圖片，且萬能精靈嚮導圖有效', () => {
    expect(OMNI_SPRITE_GUIDE_ART).toBe('./cards/omni-sprite-guide.webp');
    expect(normalizeArtworkCardCode('courier:DC01-001')).toBe('DC01-001');
    expect(normalizeArtworkCardCode('item:DC01-006')).toBe('DC01-006');

    const distinctUrls = new Set<string>();
    for (const item of COLLECTION_CATALOG) {
      expect(hasDedicatedWebpArt(item.id)).toBe(true);
      const url = getCatalogCardArtworkUrl(item.id);
      expect(url).toMatch(/^\.\/(?:cards|art)\/.+\.webp$/);
      distinctUrls.add(url);
    }
    expect(distinctUrls.size).toBe(COLLECTION_CATALOG.length);
    expect(Object.keys(CARD_WEBP_ART_MAP).length).toBeGreaterThanOrEqual(30);
  });

  it('全 6 話一頁式漫畫皆具備 4 個實圖分鏡格、角色對白與萬能精靈速查表', () => {
    for (const stage of [1, 2, 3, 4, 5, 6] as const) {
      const page = ONBOARDING_FOUR_PANEL_PAGES[stage];
      expect(page.stage).toBe(stage);
      expect(page.panels).toHaveLength(4);
      expect(page.cheatSheet.length).toBeGreaterThanOrEqual(4);
      for (const panel of page.panels) {
        const url = getCatalogCardArtworkUrl(panel.cardCode);
        expect(url).toMatch(/^\.\/(?:cards|art)\/.+\.webp$/);
        expect(panel.dialogue.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('應可儲存與取消儲存單話一頁式漫畫至典藏庫並依章節排序', () => {
    const base = createFreshStarterState();
    const s1 = toggleSaveOnboardingComicStage(base, 3);
    expect(s1.saved).toBe(true);
    expect(s1.state.savedOnboardingComics).toEqual([3]);

    const s2 = toggleSaveOnboardingComicStage(s1.state, 1);
    expect(s2.saved).toBe(true);
    expect(s2.state.savedOnboardingComics).toEqual([1, 3]);

    const s3 = toggleSaveOnboardingComicStage(s2.state, 3);
    expect(s3.saved).toBe(false);
    expect(s3.state.savedOnboardingComics).toEqual([1]);
  });

  it('畢業免費 3 連抽應抽出 3 張不重複實圖卡（保底 SSR/UR/SEC）且不可重複刷獎', () => {
    const base = createFreshStarterState();
    const initialXp = base.xp;
    const initialShards = base.shards;

    let seed = 0.21;
    const rng = () => {
      seed = (seed + 0.37) % 1;
      return seed;
    };

    const claim1 = claimOnboardingBonusThreePack(base, rng, '2026-12-27');
    expect(claim1.alreadyClaimed).toBe(false);
    expect(claim1.pulled).toHaveLength(3);
    expect(new Set(claim1.pulled.map((c) => c.id)).size).toBe(3);
    expect(['SSR', 'UR', 'SEC']).toContain(claim1.pulled[0]!.rarity);

    const achShardBonus = claim1.newlyUnlocked.reduce(
      (sum, code) => sum + (ACHIEVEMENT_DEFS.find((a) => a.code === code)?.rewardShards ?? 0),
      0
    );
    expect(claim1.state.xp).toBe(initialXp + 50);
    expect(claim1.state.shards).toBe(initialShards + 30 + achShardBonus);
    expect(claim1.state.onboardingBonusPackClaimed).toBe(true);
    for (const c of claim1.pulled) {
      expect(claim1.state.collection[c.id]).toBeGreaterThanOrEqual(1);
      expect(getCatalogCardArtworkUrl(c.id)).toMatch(/^\.\/(?:cards|art)\/.+\.webp$/);
    }

    const claim2 = claimOnboardingBonusThreePack(claim1.state, rng, '2026-12-27');
    expect(claim2.alreadyClaimed).toBe(true);
    expect(claim2.pulled.map((c) => c.id)).toEqual(claim1.pulled.map((c) => c.id));
    expect(claim2.state.xp).toBe(claim1.state.xp);
    expect(claim2.state.shards).toBe(claim1.state.shards);
  });
});
