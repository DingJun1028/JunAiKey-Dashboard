import {
  ALLY_FACTIONS,
  DEFAULT_UNLOCKED_HERO_STAR_NODES,
  DEVOTION_TIER_COSTS,
  getDevotionTierInfo,
  getHeroFactionById,
  getHeroStarNodeById,
  HERO_FACTIONS,
  HERO_STAT_META,
  STORY_EPISODES,
  type AllyFactionId,
  type HeroFactionId,
  type HeroStarNodeDef,
  type StarPassiveEffect,
  type StoryEpisodeDef,
} from './heroStarChartCatalog';
import { STRATEGY_HAND_CARDS } from './tcgRealityCatalog';
import type { RpgAppState } from './rpgStore';
import type { ActiveEncounterState, EncounterObstacleSlot } from './tcgRealityEngine';

// ============================================================================
// v8.3 五大英雄陣營 60 技能星盤・主神供養・血誓同盟化身核心引擎
// ============================================================================

export type DeityDevotionMap = Readonly<Record<HeroFactionId, number>>;

export function createInitialDeityDevotion(): DeityDevotionMap {
  return {
    radiant: 1,
    order: 1,
    valhalla: 1,
    star_kingdom: 1,
    takamagahara: 1,
  };
}

export interface OmniPassiveSkillDef {
  readonly id: 'active-learning-resonance' | 'dual-chart-bastion' | 'asgard-radar-focus' | 'jormungandr-memory-link';
  readonly name: string;
  readonly badge: string;
  readonly desc: string;
  readonly effect: StarPassiveEffect;
  readonly isUnlocked: (counts: { hermesUnlockedCount: number; allyUnlockedCount: number; hasAllyBanner: boolean }) => boolean;
}

/** 跨星盤常駐被動共鳴技能（串聯主動學習、PR-ONLY 護盾與 OmniManga 英雄傳說） */
export const OMNI_PASSIVE_SKILLS: readonly OmniPassiveSkillDef[] = [
  {
    id: 'active-learning-resonance',
    name: '主動學習共鳴',
    badge: 'LEARN',
    desc: '本命星盤開啟 ≥ 2 節點：XP +5%、星盤碎片 +5%（先查記憶、驗收後沉澱）',
    effect: { xpBonusPct: 5, starShardBonusPct: 5 },
    isUnlocked: ({ hermesUnlockedCount }) => hermesUnlockedCount >= 2,
  },
  {
    id: 'dual-chart-bastion',
    name: '雙星盤元鑰護盾',
    badge: 'GUARD',
    desc: '高舉盟軍旗且盟軍星盤開啟 ≥ 1 節點：遭遇戰開場專注護盾、專注 XP +8%',
    effect: { startFocusShield: true, focusXpPct: 8 },
    isUnlocked: ({ hasAllyBanner, allyUnlockedCount }) => hasAllyBanner && allyUnlockedCount >= 1,
  },
  {
    id: 'asgard-radar-focus',
    name: '極北破隱雷達',
    badge: 'ODIN',
    desc: '本命星盤開啟 ≥ 3 節點：遭遇戰先攻 +10 XP、水晶回復 +6%',
    effect: { encounterBonusXp: 10, crystalRegenPct: 6 },
    isUnlocked: ({ hermesUnlockedCount }) => hermesUnlockedCount >= 3,
  },
  {
    id: 'jormungandr-memory-link',
    name: '耶夢加得記憶鏈',
    badge: 'LINK',
    desc: '雙星盤合計開啟 ≥ 6 節點：碎片收益 +10%、精靈法力減耗 -1',
    effect: { shardBonusPct: 10, manaCostReduction: 1 },
    isUnlocked: ({ hermesUnlockedCount, allyUnlockedCount }) => hermesUnlockedCount + allyUnlockedCount >= 6,
  },
] as const;

export function evaluateOmniPassiveSkills(counts: {
  hermesUnlockedCount: number;
  allyUnlockedCount: number;
  hasAllyBanner: boolean;
}): readonly OmniPassiveSkillDef[] {
  return OMNI_PASSIVE_SKILLS.filter((skill) => skill.isUnlocked(counts));
}

export interface AggregatedStarChartBonuses {
  readonly xpBonusPct: number;
  readonly crystalRegenPct: number;
  readonly manaCostReduction: number;
  readonly shardBonusPct: number;
  readonly starShardBonusPct: number;
  readonly focusXpPct: number;
  readonly encounterBonusXp: number;
  readonly startArmorShred: number;
  readonly startFocusShield: boolean;
  readonly crystalDiscount: number;
  readonly hermesUnlockedCount: number;
  readonly allyUnlockedCount: number;
  readonly activeFactionIds: readonly HeroFactionId[];
  readonly activePassiveSkills?: readonly OmniPassiveSkillDef[];
}

/**
 * 計算玩家當下生效的「荷米斯本尊星盤 ＋ 血誓同盟盟軍化身星盤 ＋ 跨星盤被動共鳴技能」全部被動能力總和！
 * 荷米斯（光輝陣營）永遠駐留於玩家身上；若萬能精靈高舉某盟軍英雄陣營旗，該盟軍星盤全部能力同步疊加！
 */
export function computeActiveStarChartBonuses(
  state: Pick<RpgAppState, 'unlockedHeroStarNodes' | 'alliedBannerFactionId'>
): AggregatedStarChartBonuses {
  const activeFactionIds: HeroFactionId[] = state.alliedBannerFactionId
    ? ['radiant', state.alliedBannerFactionId]
    : ['radiant'];
  const unlockedSet = new Set(state.unlockedHeroStarNodes ?? DEFAULT_UNLOCKED_HERO_STAR_NODES);

  let xpBonusPct = 0;
  let crystalRegenPct = 0;
  let manaCostReduction = 0;
  let shardBonusPct = 0;
  let starShardBonusPct = 0;
  let focusXpPct = 0;
  let encounterBonusXp = 0;
  let startArmorShred = 0;
  let startFocusShield = false;
  let crystalDiscount = 0;
  let hermesUnlockedCount = 0;
  let allyUnlockedCount = 0;

  for (const factionId of activeFactionIds) {
    const faction = getHeroFactionById(factionId);
    for (const node of faction.allNodes) {
      if (!unlockedSet.has(node.id)) continue;
      if (factionId === 'radiant') hermesUnlockedCount += 1;
      else allyUnlockedCount += 1;

      if (node.kind === 'passive' && node.passive) {
        xpBonusPct += node.passive.xpBonusPct ?? 0;
        crystalRegenPct += node.passive.crystalRegenPct ?? 0;
        manaCostReduction += node.passive.manaCostReduction ?? 0;
        shardBonusPct += node.passive.shardBonusPct ?? 0;
        starShardBonusPct += node.passive.starShardBonusPct ?? 0;
        focusXpPct += node.passive.focusXpPct ?? 0;
        encounterBonusXp += node.passive.encounterBonusXp ?? 0;
        startArmorShred += node.passive.startArmorShred ?? 0;
        if (node.passive.startFocusShield) startFocusShield = true;
        crystalDiscount += node.passive.crystalDiscount ?? 0;
      }
    }
  }

  // 套用跨星盤常駐被動共鳴技能
  const activePassiveSkills = evaluateOmniPassiveSkills({
    hermesUnlockedCount,
    allyUnlockedCount,
    hasAllyBanner: Boolean(state.alliedBannerFactionId),
  });
  for (const skill of activePassiveSkills) {
    xpBonusPct += skill.effect.xpBonusPct ?? 0;
    crystalRegenPct += skill.effect.crystalRegenPct ?? 0;
    manaCostReduction += skill.effect.manaCostReduction ?? 0;
    shardBonusPct += skill.effect.shardBonusPct ?? 0;
    starShardBonusPct += skill.effect.starShardBonusPct ?? 0;
    focusXpPct += skill.effect.focusXpPct ?? 0;
    encounterBonusXp += skill.effect.encounterBonusXp ?? 0;
    startArmorShred += skill.effect.startArmorShred ?? 0;
    if (skill.effect.startFocusShield) startFocusShield = true;
    crystalDiscount += skill.effect.crystalDiscount ?? 0;
  }

  return {
    xpBonusPct,
    crystalRegenPct,
    manaCostReduction: Math.min(12, manaCostReduction),
    shardBonusPct,
    starShardBonusPct,
    focusXpPct,
    encounterBonusXp,
    startArmorShred: Math.min(3, startArmorShred),
    startFocusShield,
    crystalDiscount: Math.min(3, crystalDiscount),
    hermesUnlockedCount,
    allyUnlockedCount,
    activeFactionIds,
    activePassiveSkills,
  };
}

/** 依經驗成長計算應得之「萬能元素碎片」與「星盤碎片」 */
export function computeProgressionShardRewards(
  state: Pick<RpgAppState, 'unlockedHeroStarNodes' | 'alliedBannerFactionId'>,
  xpGain: number
): { elementShards: number; starShards: number } {
  const safeXp = Math.max(0, Math.floor(xpGain));
  if (safeXp <= 0) return { elementShards: 0, starShards: 0 };
  const bonuses = computeActiveStarChartBonuses(state);
  const baseElem = Math.max(2, Math.round(safeXp * 0.25));
  const baseStar = Math.max(1, Math.round(safeXp * 0.16));
  const elementShards = Math.max(1, Math.round(baseElem * (1 + bonuses.shardBonusPct / 100)));
  const starShards = Math.max(1, Math.round(baseStar * (1 + bonuses.starShardBonusPct / 100)));
  return { elementShards, starShards };
}

/**
 * 交給萬能精靈進行「主神供養」：
 * 消耗萬能元素碎片升級該陣營主神的供養階級（1 -> 2 -> 3 -> 4），
 * 開啟更高層級英雄星盤（1–5 / 6–10 / 11–15 / 16–20 階），並獲得星盤碎片與精靈共鳴回饋！
 */
export function offerElementShardsToDeity(
  state: RpgAppState,
  factionId: HeroFactionId
): {
  state: RpgAppState;
  newTier?: number;
  rewardStarShards?: number;
  factionName?: string;
  error?: string;
} {
  const faction = getHeroFactionById(factionId);
  const curTier = state.deityDevotion[factionId] ?? 1;
  if (curTier >= 4) {
    return { state, error: `【${faction.heroName}】已達最高供養階級（創世星穹 60 技能全開）！` };
  }
  const nextTier = (curTier + 1) as 2 | 3 | 4;
  const info = DEVOTION_TIER_COSTS.find((d) => d.tier === nextTier)!;
  if (state.omniElementShards < info.offerCostElementShards) {
    return {
      state,
      error: `萬能元素碎片不足！供養升階需 ${info.offerCostElementShards} ✨（目前 ${state.omniElementShards} ✨，推進任務／領取神域 XP 即可獲得）`,
    };
  }

  return {
    state: {
      ...state,
      omniElementShards: state.omniElementShards - info.offerCostElementShards,
      starChartShards: state.starChartShards + info.rewardStarShards,
      gennieXp: state.gennieXp + info.rewardGennieXp,
      deityDevotion: {
        ...state.deityDevotion,
        [factionId]: nextTier,
      },
    },
    newTier: nextTier,
    rewardStarShards: info.rewardStarShards,
    factionName: faction.heroName,
  };
}

/**
 * 請萬能精靈與盟軍陣營締結「🩸 血誓同盟」並高舉該「盟軍英雄陣營旗」：
 * - 首次血誓消耗 15 萬能元素碎片，自動點亮該盟軍第 1 系啟始主動星點並同步切換舊版 patronDeityId 對應神域。
 * - 已締結血誓之盟軍陣營旗可隨時免費切換高舉；萬能精靈立即化身為該盟軍主神，其星盤所有能力直接加成到玩家身上！
 */
export function forgeOrRaiseAllyBanner(
  state: RpgAppState,
  allyFactionId: AllyFactionId
): {
  state: RpgAppState;
  isNewOath: boolean;
  heroName: string;
  bannerName: string;
  error?: string;
} {
  const faction = getHeroFactionById(allyFactionId);
  const alreadySworn = state.bloodOathFactions.includes(allyFactionId);

  if (!alreadySworn && state.omniElementShards < faction.bloodOathCost) {
    return {
      state,
      isNewOath: false,
      heroName: faction.heroName,
      bannerName: faction.bannerName,
      error: `萬能元素碎片不足！與【${faction.heroName}】締結血誓同盟需 ${faction.bloodOathCost} ✨（目前 ${state.omniElementShards} ✨）`,
    };
  }

  const starterNodeId = `${allyFactionId}-b1-n1`;
  const nextUnlockedNodes = state.unlockedHeroStarNodes.includes(starterNodeId)
    ? state.unlockedHeroStarNodes
    : [...state.unlockedHeroStarNodes, starterNodeId];

  // 同步對映到舊版 4 神域 patronDeityId，維持既有神域被動兼容
  const legacyPatronMap: Record<AllyFactionId, 'olympus' | 'valhalla' | 'heliopolis' | 'takamagahara'> = {
    order: 'olympus',
    valhalla: 'valhalla',
    star_kingdom: 'heliopolis',
    takamagahara: 'takamagahara',
  };

  return {
    state: {
      ...state,
      omniElementShards: alreadySworn
        ? state.omniElementShards
        : state.omniElementShards - faction.bloodOathCost,
      starChartShards: alreadySworn ? state.starChartShards : state.starChartShards + 6,
      gennieXp: state.gennieXp + (alreadySworn ? 0 : 25),
      alliedBannerFactionId: allyFactionId,
      patronDeityId: legacyPatronMap[allyFactionId],
      bloodOathFactions: alreadySworn
        ? state.bloodOathFactions
        : [...state.bloodOathFactions, allyFactionId],
      unlockedHeroStarNodes: nextUnlockedNodes,
    },
    isNewOath: !alreadySworn,
    heroName: faction.heroName,
    bannerName: faction.bannerName,
  };
}

/** 消耗「🌠 星盤碎片」點亮解鎖 60 技能英雄星盤節點 */
export function unlockHeroStarNode(
  state: RpgAppState,
  nodeId: string
): { state: RpgAppState; node?: HeroStarNodeDef; error?: string } {
  const found = getHeroStarNodeById(nodeId);
  if (!found) return { state, error: '找不到對應英雄星盤節點' };
  const { faction, node } = found;

  if (state.unlockedHeroStarNodes.includes(node.id)) {
    return { state, error: `星盤節點【${node.name}】已經點亮囉！` };
  }

  // 非荷米斯本尊陣營需先締結血誓同盟才可深度點亮
  if (!faction.isPlayerMain && !state.bloodOathFactions.includes(faction.id as AllyFactionId)) {
    return {
      state,
      error: `請先與【${faction.heroName}】締結血誓同盟，再使用星盤碎片點亮此陣營星盤！`,
    };
  }

  const curDevotion = state.deityDevotion[faction.id] ?? 1;
  if (curDevotion < node.requiredDevotionTier) {
    const reqInfo = getDevotionTierInfo(node.requiredDevotionTier);
    return {
      state,
      error: `需先進行主神供養達 Tier ${node.requiredDevotionTier}【${reqInfo.name}】才可開啟此層星點！`,
    };
  }

  const statMeta = HERO_STAT_META[node.requiredStatKey];
  const curStatVal = state.heroStats?.[node.requiredStatKey] ?? 10;
  if (curStatVal < node.requiredStatValue) {
    return {
      state,
      error: `需主角【${statMeta.glyph} ${statMeta.name} ${node.requiredStatValue}】（目前 ${curStatVal}）— ${statMeta.taskSourceHint}！`,
    };
  }

  if (node.requiresNodeId && !state.unlockedHeroStarNodes.includes(node.requiresNodeId)) {
    const reqNode = getHeroStarNodeById(node.requiresNodeId)?.node.name ?? '前置星點';
    return { state, error: `請先點亮同系前置星點【${reqNode}】！` };
  }

  if (state.starChartShards < node.unlockCostStarShards) {
    return {
      state,
      error: `星盤碎片不足！點亮【${node.name}】需 ${node.unlockCostStarShards} 🌠（目前 ${state.starChartShards} 🌠）`,
    };
  }

  return {
    state: {
      ...state,
      starChartShards: state.starChartShards - node.unlockCostStarShards,
      unlockedHeroStarNodes: [...state.unlockedHeroStarNodes, node.id],
    },
    node,
  };
}

/** 取得遭遇戰中目前可由萬能精靈施放的所有已解鎖主動技能（荷米斯本尊 ＋ 血誓盟軍化身） */
export function getActiveEncounterHeroSkills(
  state: Pick<RpgAppState, 'unlockedHeroStarNodes' | 'alliedBannerFactionId'>
): readonly {
  readonly faction: ReturnType<typeof getHeroFactionById>;
  readonly node: HeroStarNodeDef;
  readonly effectiveManaCost: number;
  readonly isAllyAvatar: boolean;
}[] {
  const bonuses = computeActiveStarChartBonuses(state);
  const unlockedSet = new Set(state.unlockedHeroStarNodes ?? DEFAULT_UNLOCKED_HERO_STAR_NODES);
  const results: Array<{
    faction: ReturnType<typeof getHeroFactionById>;
    node: HeroStarNodeDef;
    effectiveManaCost: number;
    isAllyAvatar: boolean;
  }> = [];

  for (const factionId of bonuses.activeFactionIds) {
    const faction = getHeroFactionById(factionId);
    for (const node of faction.allNodes) {
      if (node.kind === 'active' && node.active && unlockedSet.has(node.id)) {
        results.push({
          faction,
          node,
          effectiveManaCost: Math.max(8, node.active.manaCost - bonuses.manaCostReduction),
          isAllyAvatar: !faction.isPlayerMain,
        });
      }
    }
  }
  return results;
}

function breakEncounterCards(
  cards: readonly EncounterObstacleSlot[],
  count: number,
  counterBy: string,
  counterEffect: string
): readonly EncounterObstacleSlot[] {
  const mutable = cards.map((c) => ({ ...c }));
  let left = count;
  for (const slot of mutable) {
    if (left <= 0) break;
    if (!slot.countered_by) {
      slot.armor_layers = 0;
      slot.countered_by = counterBy;
      slot.counter_effect = counterEffect;
      left -= 1;
    }
  }
  return mutable;
}

function syncEncounterHead(
  enc: ActiveEncounterState,
  nextCards: readonly EncounterObstacleSlot[]
): ActiveEncounterState {
  const primary = nextCards[0] ?? { ...enc.enemy_obstacle_card, uid: 'obs-0' };
  return {
    ...enc,
    enemy_obstacle_cards: nextCards,
    enemy_obstacle_card: {
      id: primary.id,
      name: primary.name,
      glyph: primary.glyph,
      effect: primary.effect,
      armor_layers: primary.armor_layers,
      countered_by: primary.countered_by,
      counter_effect: primary.counter_effect,
    },
  };
}

/** 萬能精靈消耗 🔷 法力，於遭遇戰施放荷米斯本尊或血誓盟軍主神已解鎖的 60 技能星盤主動技 */
export function castHeroStarActiveSkillInEncounter(
  state: RpgAppState,
  nodeId: string,
  rng: () => number = Math.random
): { state: RpgAppState; message: string; manaCost?: number; error?: string } {
  const enc = state.active_encounter;
  if (!enc) return { state, message: '', error: '請先進入任務遭遇戰再施放星盤主動技能！' };

  const found = getHeroStarNodeById(nodeId);
  if (!found || found.node.kind !== 'active' || !found.node.active) {
    return { state, message: '', error: '此星盤節點並非主動技能' };
  }
  const { faction, node } = found;
  const act = node.active!;

  const isEligibleFaction =
    faction.isPlayerMain || state.alliedBannerFactionId === faction.id;
  if (!isEligibleFaction) {
    return {
      state,
      message: '',
      error: `請先高舉【${faction.bannerName}】讓萬能精靈化身【${faction.heroName}】！`,
    };
  }
  if (!state.unlockedHeroStarNodes.includes(node.id)) {
    return { state, message: '', error: `請先於星盤點亮解鎖【${node.name}】！` };
  }

  const bonuses = computeActiveStarChartBonuses(state);
  const manaCost = Math.max(8, act.manaCost - bonuses.manaCostReduction);
  if (state.gennieMana < manaCost) {
    return {
      state,
      message: '',
      error: `🔷 精靈法力不足！施放【${node.name}】需 ${manaCost} 🔷（目前 ${state.gennieMana} 🔷）`,
    };
  }

  let nextState: RpgAppState = {
    ...state,
    gennieMana: state.gennieMana - manaCost,
  };
  let nextEnc = enc;

  // 破除敵方阻礙牌
  let nextCards = breakEncounterCards(
    nextEnc.enemy_obstacle_cards,
    act.breakCount,
    node.id,
    `${faction.isPlayerMain ? '荷米斯星盤' : `萬能精靈化身・${faction.heroName}`}【${node.name}】`
  );
  if (act.shatterArmor) {
    nextCards = nextCards.map((c) => ({ ...c, armor_layers: 0 }));
  }
  nextEnc = syncEncounterHead(nextEnc, nextCards);

  const notes: string[] = [
    act.breakCount >= 99 ? '清場全敵牌' : `破除 ${act.breakCount} 張敵牌`,
  ];

  if (act.bonusXp) {
    nextEnc = { ...nextEnc, bonus_xp: nextEnc.bonus_xp + act.bonusXp };
    notes.push(`+${act.bonusXp} XP`);
  }
  if (act.focusShield) {
    nextEnc = { ...nextEnc, focus_shield_active: true };
    notes.push('展開專注護盾');
  }
  if (act.quickDraw) {
    nextEnc = { ...nextEnc, quick_draw_active: true };
    notes.push('啟動 120s 拔刀儀');
  }
  if (act.overdrive15x) {
    nextEnc = { ...nextEnc, overdrive_1_5x: true };
    notes.push('1.5× 超頻獎勵');
  }
  if (act.unseal) {
    nextState = {
      ...nextState,
      quests: nextState.quests.map((q) =>
        q.id === enc.quest_id ? { ...q, sealCount: 0, sealImmune: true } : q
      ),
    };
    notes.push('解除封緘免疫');
  }
  if (act.crystalGain) {
    nextState = {
      ...nextState,
      elementalCrystals: Math.min(100, nextState.elementalCrystals + act.crystalGain),
    };
    notes.push(`+${act.crystalGain} 💎`);
  }
  if (act.starlightGain) {
    nextState = {
      ...nextState,
      starlight: Math.min(9, nextState.starlight + act.starlightGain),
    };
    notes.push(`+${act.starlightGain} ✦星輝`);
  }
  if (act.soulGain) {
    nextState = {
      ...nextState,
      soulEnergy: Math.min(9, nextState.soulEnergy + act.soulGain),
    };
    notes.push(`+${act.soulGain} ◈魂能`);
  }
  if (act.extraShards) {
    nextState = { ...nextState, shards: nextState.shards + act.extraShards };
    notes.push(`+${act.extraShards} 碎片`);
  }
  if (act.extraStarShards) {
    nextState = { ...nextState, starChartShards: nextState.starChartShards + act.extraStarShards };
    notes.push(`+${act.extraStarShards} 🌠星盤碎片`);
  }
  if (act.drawHand) {
    const pool = STRATEGY_HAND_CARDS.filter((c) => !nextState.daily_draw.hand_card_ids.includes(c.id));
    if (pool.length > 0 && nextState.daily_draw.hand_card_ids.length < 6) {
      const extra = pool[Math.floor(rng() * pool.length)]!;
      nextState = {
        ...nextState,
        daily_draw: {
          ...nextState.daily_draw,
          hand_card_ids: [...nextState.daily_draw.hand_card_ids, extra.id],
        },
      };
      notes.push(`補抽【${extra.name}】`);
    }
  }

  nextEnc = {
    ...nextEnc,
    casted_skills: [...nextEnc.casted_skills, node.id],
    summoned_allies: [
      ...nextEnc.summoned_allies,
      {
        id: node.id,
        name: `${faction.heroName.split('・')[1] ?? faction.heroName}・${node.name}`,
        glyph: node.glyph,
        rarity: `N${node.nodeIndex}`,
        note: notes.join('・'),
        source: 'patron_skill',
      },
    ],
  };

  return {
    state: { ...nextState, active_encounter: nextEnc },
    message: `🔷 ${faction.isPlayerMain ? '荷米斯本尊' : `萬能精靈化身【${faction.heroName}】`}施放【${node.name}】(-${manaCost}法力)：${notes.join(' · ')}`,
    manaCost,
  };
}

/** 計算五幕史詩劇情章節解鎖進度（對齊《第三回合的無聲簽收》） */
export function computeStoryEpisodesStatus(
  state: Pick<RpgAppState, 'bloodOathFactions' | 'unlockedHeroStarNodes'>
): readonly (StoryEpisodeDef & { readonly unlocked: boolean })[] {
  const sworn = new Set(state.bloodOathFactions);
  const all4Sworn = ALLY_FACTIONS.every((f) => sworn.has(f.id as AllyFactionId));

  return STORY_EPISODES.map((ep) => {
    if (ep.factionId === 'radiant') return { ...ep, unlocked: true };
    if (ep.factionId === 'genesis') return { ...ep, unlocked: all4Sworn };
    return { ...ep, unlocked: sworn.has(ep.factionId as AllyFactionId) };
  });
}

// ============================================================================
// v9.0 四大神域建設（Domain Construction）＆ 被動放置引擎（Idle / AFK System）
// ============================================================================

export type IdleDomainId = 'olympus' | 'valhalla' | 'heliopolis' | 'takamagahara';

export interface IdleDomainBuildingDef {
  readonly id: IdleDomainId;
  readonly name: string;
  readonly realmName: string;
  readonly glyph: string;
  readonly desc: string;
  readonly baseCost: number;
  readonly costMult: number;
  readonly accentHex: string;
}

export const IDLE_DOMAIN_DEFS: readonly IdleDomainBuildingDef[] = [
  {
    id: 'olympus',
    name: '奧林匹斯・主堡燈塔',
    realmName: '奧林匹斯神域',
    glyph: '🏛️',
    desc: '每秒自動萃取 ✨ 萬能元素碎片，供養萬能精靈與血誓同盟（主角 XP 需靠使用程式獨有功能提升）。',
    baseCost: 30,
    costMult: 1.6,
    accentHex: '#00a8c6',
  },
  {
    id: 'valhalla',
    name: '瓦爾哈拉・機械反應爐',
    realmName: '瓦爾哈拉神域',
    glyph: '⚙️',
    desc: '每秒自動產出 ⚡ 神域產能，用於加速升級四大神域建築。',
    baseCost: 40,
    costMult: 1.65,
    accentHex: '#dc2626',
  },
  {
    id: 'heliopolis',
    name: '星辰古國・黃金方尖碑陣',
    realmName: '赫利奧波利斯神域',
    glyph: '☀️',
    desc: '持續充能星輝進度條，滿額自動凝聚 +1 ✦ 星輝與 +1 🌠 星盤碎片。',
    baseCost: 60,
    costMult: 1.75,
    accentHex: '#d97706',
  },
  {
    id: 'takamagahara',
    name: '高天原・電磁千本鳥居',
    realmName: '高天原幕府神域',
    glyph: '⛩️',
    desc: '持續共振魂能進度條，滿額自動凝聚 +1 ◈ 魂能與 +1 🌠 星盤碎片。',
    baseCost: 75,
    costMult: 1.8,
    accentHex: '#b91c1c',
  },
];

export interface IdleOfflineReport {
  readonly elapsedSec: number;
  readonly elementShardsGained: number;
  readonly energyGained: number;
  readonly starlightGained: number;
  readonly soulGained: number;
}

export interface IdleDomainsState {
  readonly energy: number; // ⚡ 神域產能
  readonly bufElementShards: number; // 待領取被動 ✨ 萬能元素碎片暫存（絕不取代主角 XP）
  readonly bufEnergy: number; // 待領取被動 ⚡ 產能暫存
  readonly starProg: number; // 0..100 黃金方尖碑星輝充能進度 %
  readonly soulProg: number; // 0..100 千本鳥居魂能共振進度 %
  readonly levels: Readonly<Record<IdleDomainId, number>>;
  readonly lastTickMs: number;
  readonly lastOfflineReport: IdleOfflineReport | null;
}

export const IDLE_MAX_OFFLINE_SEC = 8 * 3600; // 最長結算 8 小時離線收益

export function createInitialIdleDomainsState(nowMs = Date.now()): IdleDomainsState {
  return {
    energy: 50,
    bufElementShards: 0,
    bufEnergy: 0,
    starProg: 0,
    soulProg: 0,
    levels: {
      olympus: 1,
      valhalla: 1,
      heliopolis: 1,
      takamagahara: 0,
    },
    lastTickMs: nowMs,
    lastOfflineReport: null,
  };
}

// ============================================================================
// v11.3 四大難易度模式（聖域 / 標準特派 / 破局遠征 / 創世試煉）
// ============================================================================

export type DifficultyModeId = 'sanctuary' | 'standard' | 'expedition' | 'genesis';

export interface DifficultyModeDef {
  readonly id: DifficultyModeId;
  readonly name: string;
  readonly shortLabel: string;
  readonly glyph: string;
  readonly rewardMult: number;
  readonly extraEnemyCards: number;
  readonly freeStrategyHand: boolean;
  readonly desc: string;
}

export const DIFFICULTY_MODES: readonly DifficultyModeDef[] = [
  {
    id: 'sanctuary',
    name: '聖域模式',
    shortLabel: '聖域 0.8×',
    glyph: '🕊️',
    rewardMult: 0.8,
    extraEnemyCards: 0,
    freeStrategyHand: true,
    desc: '溫柔護航：手牌策略卡免消耗元素水晶，適合低能量日輕鬆啟動（0.8× 獎勵）。',
  },
  {
    id: 'standard',
    name: '標準特派',
    shortLabel: '標準 1.0×',
    glyph: '⚡',
    rewardMult: 1.0,
    extraEnemyCards: 0,
    freeStrategyHand: false,
    desc: '平衡節奏：標準難度與全額 1.0× 獎勵。',
  },
  {
    id: 'expedition',
    name: '破局遠征',
    shortLabel: '遠征 1.35×',
    glyph: '🔥',
    rewardMult: 1.35,
    extraEnemyCards: 1,
    freeStrategyHand: false,
    desc: '高燃攻堅：遭遇戰敵牌 +1 張，完成享 1.35× 經驗與碎片！',
  },
  {
    id: 'genesis',
    name: '創世試煉',
    shortLabel: '創世 1.75×',
    glyph: '👑',
    rewardMult: 1.75,
    extraEnemyCards: 1,
    freeStrategyHand: false,
    desc: '極限試煉：必現高壓敵牌，完成享 1.75× 經驗與雙倍星盤碎片！',
  },
];

export function getDifficultyModeDef(id?: DifficultyModeId): DifficultyModeDef {
  return DIFFICULTY_MODES.find((d) => d.id === id) ?? DIFFICULTY_MODES[1]!;
}

export function getIdleDomainRates(
  state: Pick<RpgAppState, 'idleDomains' | 'unlockedHeroStarNodes' | 'alliedBannerFactionId'>
): {
  elementShardRate: number;
  energyRate: number;
  starRatePct: number;
  soulRatePct: number;
} {
  const lv = state.idleDomains.levels;
  const bonuses = computeActiveStarChartBonuses(state);
  const shardMult = 1 + bonuses.shardBonusPct / 100;
  // v11.3 血誓盟軍旗神域專精加成：機甲索爾 反應爐產能 +25%、量子拉 方尖碑充能 +25%
  const thorEnergyMult = state.alliedBannerFactionId === 'valhalla' ? 1.25 : 1;
  const raStarMult = state.alliedBannerFactionId === 'star_kingdom' ? 1.25 : 1;
  return {
    elementShardRate: Number(((lv.olympus ?? 0) * 0.25 * shardMult).toFixed(2)),
    energyRate: Number(((lv.valhalla ?? 0) * 0.8 * thorEnergyMult).toFixed(2)),
    starRatePct: Number(((lv.heliopolis ?? 0) * 2.2 * raStarMult).toFixed(2)),
    soulRatePct: Number(((lv.takamagahara ?? 0) * 1.8).toFixed(2)),
  };
}

export function getIdleDomainUpgradeCost(def: IdleDomainBuildingDef, currentLevel: number): number {
  const safeLv = Math.max(0, Math.floor(currentLevel));
  return Math.round(def.baseCost * Math.pow(def.costMult, safeLv));
}

/**
 * 推進被動放置產出（支援在線每秒 tick 與離線最長 8 小時 AFK 巡航結算）
 * 注意：主角經驗 XP 僅能透過使用程式獨有功能提升，被動放置僅產出元素碎片／神域產能／星輝／魂能／星盤碎片。
 */
export function tickIdleDomains(
  state: RpgAppState,
  nowMs = Date.now(),
  opts: { isOfflineCatchup?: boolean; forceElapsedSec?: number } = {}
): {
  state: RpgAppState;
  elapsedSec: number;
  starlightGained: number;
  soulGained: number;
  offlineReport: IdleOfflineReport | null;
} {
  const idle = state.idleDomains;
  const rawElapsedSec =
    typeof opts.forceElapsedSec === 'number'
      ? Math.max(0, opts.forceElapsedSec)
      : Math.max(0, (nowMs - (idle.lastTickMs || nowMs)) / 1000);
  const elapsedSec = Math.min(IDLE_MAX_OFFLINE_SEC, rawElapsedSec);

  if (elapsedSec < 0.9) {
    return { state, elapsedSec: 0, starlightGained: 0, soulGained: 0, offlineReport: null };
  }

  const rates = getIdleDomainRates(state);
  const addElemShards = rates.elementShardRate * elapsedSec;
  const addEnergy = rates.energyRate * elapsedSec;

  let starProg = idle.starProg;
  let starlight = state.starlight;
  let starlightGained = 0;
  let bonusStarShards = 0;
  if (rates.starRatePct > 0 && starlight < 9) {
    const totalProg = starProg + rates.starRatePct * elapsedSec;
    const triggers = Math.floor(totalProg / 100);
    const canGain = Math.min(9 - starlight, triggers);
    starlightGained = canGain;
    starlight += canGain;
    bonusStarShards += canGain;
    starProg = starlight >= 9 ? 0 : totalProg - triggers * 100;
  }

  let soulProg = idle.soulProg;
  let soulEnergy = state.soulEnergy;
  let soulGained = 0;
  if (rates.soulRatePct > 0 && soulEnergy < 9) {
    const totalProg = soulProg + rates.soulRatePct * elapsedSec;
    const triggers = Math.floor(totalProg / 100);
    const canGain = Math.min(9 - soulEnergy, triggers);
    soulGained = canGain;
    soulEnergy += canGain;
    bonusStarShards += canGain;
    soulProg = soulEnergy >= 9 ? 0 : totalProg - triggers * 100;
  }

  const isOfflineNotice = Boolean(opts.isOfflineCatchup && elapsedSec >= 5);
  const offlineReport: IdleOfflineReport | null = isOfflineNotice
    ? {
        elapsedSec: Math.floor(elapsedSec),
        elementShardsGained: Math.floor(addElemShards),
        energyGained: Math.floor(addEnergy),
        starlightGained,
        soulGained,
      }
    : null;

  return {
    state: {
      ...state,
      starlight,
      soulEnergy,
      starChartShards: state.starChartShards + bonusStarShards,
      idleDomains: {
        ...idle,
        bufElementShards: (idle.bufElementShards ?? 0) + addElemShards,
        bufEnergy: idle.bufEnergy + addEnergy,
        starProg,
        soulProg,
        lastTickMs: opts.forceElapsedSec ? idle.lastTickMs : nowMs,
        lastOfflineReport: offlineReport ?? idle.lastOfflineReport,
      },
    },
    elapsedSec,
    starlightGained,
    soulGained,
    offlineReport,
  };
}

/** 一鍵領取被動放置暫存收益（發放元素碎片與神域產能；主角 XP 專屬於使用程式獨有功能） */
export function collectIdleBuffer(
  state: RpgAppState
): {
  state: RpgAppState;
  elementShardsGain: number;
  energyGain: number;
  starShardsGain: number;
} {
  const curBufElem = state.idleDomains.bufElementShards ?? 0;
  const elementShardsGain = Math.floor(curBufElem);
  const energyGain = Math.floor(state.idleDomains.bufEnergy);
  if (elementShardsGain <= 0 && energyGain <= 0) {
    return { state, elementShardsGain: 0, energyGain: 0, starShardsGain: 0 };
  }

  const starShardsGain = Math.floor(elementShardsGain / 15);
  return {
    state: {
      ...state,
      omniElementShards: state.omniElementShards + elementShardsGain,
      starChartShards: state.starChartShards + starShardsGain,
      idleDomains: {
        ...state.idleDomains,
        energy: state.idleDomains.energy + energyGain,
        bufElementShards: curBufElem - elementShardsGain,
        bufEnergy: state.idleDomains.bufEnergy - energyGain,
        lastOfflineReport: null,
      },
    },
    elementShardsGain,
    energyGain,
    starShardsGain,
  };
}

/** 消耗 ⚡ 神域產能升級四大神域建築（贈送星盤碎片；不贈送免費主角 XP） */
export function upgradeIdleDomain(
  state: RpgAppState,
  domainId: IdleDomainId
): { state: RpgAppState; buildingName?: string; newLevel?: number; error?: string } {
  const def = IDLE_DOMAIN_DEFS.find((d) => d.id === domainId);
  if (!def) return { state, error: '找不到對應神域建築' };
  const curLv = state.idleDomains.levels[domainId] ?? 0;
  const cost = getIdleDomainUpgradeCost(def, curLv);
  if (state.idleDomains.energy < cost) {
    return {
      state,
      error: `⚡ 神域產能不足！升級【${def.name}】需 ⚡ ${cost}（目前 ${Math.floor(state.idleDomains.energy)}）`,
    };
  }
  const newLevel = curLv + 1;
  return {
    state: {
      ...state,
      starChartShards: state.starChartShards + 2,
      idleDomains: {
        ...state.idleDomains,
        energy: state.idleDomains.energy - cost,
        levels: {
          ...state.idleDomains.levels,
          [domainId]: newLevel,
        },
      },
    },
    buildingName: def.name,
    newLevel,
  };
}

/** 模擬離線 N 秒（預設 10 分鐘 = 600 秒）測試離線巡航收益 */
export function simulateIdleOffline(
  state: RpgAppState,
  seconds = 600
): {
  state: RpgAppState;
  report: IdleOfflineReport;
} {
  const res = tickIdleDomains(state, Date.now(), {
    isOfflineCatchup: true,
    forceElapsedSec: seconds,
  });
  return {
    state: res.state,
    report: res.offlineReport ?? {
      elapsedSec: seconds,
      elementShardsGained: 0,
      energyGained: 0,
      starlightGained: res.starlightGained,
      soulGained: res.soulGained,
    },
  };
}

export { HERO_FACTIONS };
