import {
  BATTLEFIELD_ENV_CARDS,
  BOSS_OBSTACLE_CARD,
  CANON_SUMMON_ALLIES,
  ENEMY_OBSTACLE_CARDS,
  EQUIPPABLE_ARTIFACTS,
  getArtifactById,
  getEnvCardById,
  getStrategyCardById,
  STRATEGY_HAND_CARDS,
} from './tcgRealityCatalog';
import {
  CRYSTAL_MAX_CAP,
  getCrystalActionCost,
  getEncounterProgress,
  getFrontlineCap,
  MANA_MAX_CAP,
  normalizeQuestQuadrant,
  normalizeQuestRow,
  computeDomainSync,
  computeMaatBalance,
} from './tcgRealityEngine';
import {
  ALLY_FACTIONS,
  DEVOTION_TIER_COSTS,
  getHeroFactionById,
  HERO_FACTIONS,
  HERO_STAT_META,
  type AllyFactionId,
  type HeroStatKey,
} from './heroStarChartCatalog';
import {
  computeActiveStarChartBonuses,
  computeStoryEpisodesStatus,
  getActiveEncounterHeroSkills,
  getDifficultyModeDef,
  getIdleDomainRates,
  getIdleDomainUpgradeCost,
  IDLE_DOMAIN_DEFS,
} from './heroStarChartEngine';
import {
  computeLevelInfo,
  computeRuneResonance,
  computeSpriteEvolution,
  getTodayKey,
  resolveQuestStatKey,
  resolveWorldview,
  type RpgAppState,
} from './rpgStore';

// ============================================================================
// 萬能精靈 (OmniSprite) 全盤 AI 智能大腦
// 能力：360° 全系統感知 · 最佳策略 · 下一步精準導航 · 全盤結算 · 萬能卡牌深度解析
// ============================================================================

export type OmniAiActionMode = 'strategy' | 'next_step' | 'settlement' | 'card_analysis';

export interface OmniNextStepItem {
  readonly priority: 1 | 2 | 3;
  readonly category: 'encounter' | 'quest' | 'starchart' | 'idle' | 'oath' | 'checkin';
  readonly glyph: string;
  readonly title: string;
  readonly reason: string;
}

export interface OmniSpriteDiagnosis {
  readonly awarenessPct: number; // 全盤掌握度 (100% 覆蓋全部子系統)
  readonly headline: string;
  readonly bestStrategy: string;
  readonly nextSteps: readonly OmniNextStepItem[];
  readonly encounterAdvice: string | null;
  readonly weakestStat: HeroStatKey;
  readonly strongestStat: HeroStatKey;
  readonly unlockableNodeSummary: string | null;
  readonly affordableDomainUpgrade: string | null;
}

/** 找出目前荷米斯本命或血誓盟軍最優先可點亮的星盤節點 */
function findNextUnlockableStarNode(state: RpgAppState): {
  readyNodeName: string | null;
  blockedHint: string | null;
} {
  const unlocked = new Set(state.unlockedHeroStarNodes);
  const activeFactions = state.alliedBannerFactionId
    ? [getHeroFactionById('radiant'), getHeroFactionById(state.alliedBannerFactionId)]
    : [getHeroFactionById('radiant')];

  let blockedHint: string | null = null;
  for (const faction of activeFactions) {
    const devLv = state.deityDevotion[faction.id] ?? 1;
    for (const branch of faction.branches) {
      const nextNode = branch.nodes.find((n) => !unlocked.has(n.id));
      if (!nextNode) continue;
      const prereqOk = !nextNode.requiresNodeId || unlocked.has(nextNode.requiresNodeId);
      if (!prereqOk) continue;

      const statMeta = HERO_STAT_META[nextNode.requiredStatKey];
      const curStat = state.heroStats?.[nextNode.requiredStatKey] ?? 10;
      const devOk = devLv >= nextNode.requiredDevotionTier;
      const statOk = curStat >= nextNode.requiredStatValue;
      const shardOk = state.starChartShards >= nextNode.unlockCostStarShards;

      if (devOk && statOk && shardOk) {
        return {
          readyNodeName: `${faction.shortName}・${branch.name} #${nextNode.nodeIndex}【${nextNode.name}】（耗 🌠${nextNode.unlockCostStarShards}）`,
          blockedHint: null,
        };
      }
      if (!blockedHint && !statOk) {
        blockedHint = `完成 1 件【${statMeta.glyph} ${statMeta.code} ${statMeta.taskTypeLabel}】讓 ${statMeta.code} 達 ${nextNode.requiredStatValue}，即可解鎖【${nextNode.name}】`;
      } else if (!blockedHint && !devOk) {
        blockedHint = `累積萬能元素碎片供養【${faction.shortName}】至 Lv.${nextNode.requiredDevotionTier} 開啟第 ${nextNode.nodeIndex} 階星盤`;
      }
    }
  }
  return { readyNodeName: null, blockedHint };
}

/** 針對進行中的任務遭遇戰，給出最省水晶／法力的即時破局建議 */
export function buildEncounterTacticalAdvice(state: RpgAppState): string | null {
  const enc = state.active_encounter;
  if (!enc) return null;
  const prog = getEncounterProgress(enc);
  if (prog.isPerfectClear) {
    return `🌟 全敵牌已清空！立即點擊「完美破局簽收」鎖定 +20% XP、+${enc.crystal_refund}💎 與 +15🔷！`;
  }

  const remainingCards = enc.enemy_obstacle_cards.filter((c) => !c.countered_by);
  const handCost = getCrystalActionCost(state, 'play_hand');
  const unusedHand = state.daily_draw.hand_card_ids
    .filter((id) => !state.daily_draw.used_cards.includes(id))
    .map((id) => getStrategyCardById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  // 1. 優先檢查克制手牌（尤其是聖域模式 0 💎 或水晶充足）
  const counterHand = unusedHand.find((card) =>
    remainingCards.some((obs) => card.countersObstacleIds.includes(obs.id))
  );
  if (counterHand && state.elementalCrystals >= handCost) {
    return `🎯 最佳破局：打出克制手牌【${counterHand.glyph} ${counterHand.name}】（僅耗 ${handCost}💎），精準擊破弱點並觸發「${counterHand.realityActionLabel}」！`;
  }

  // 2. 檢查雙星盤已解鎖主動技能（扣 🔷 法力不耗水晶！）
  const activeSkills = getActiveEncounterHeroSkills(state)
    .filter((s) => state.spriteMana >= s.effectiveManaCost)
    .sort((a, b) => (b.node.active?.breakCount ?? 1) - (a.node.active?.breakCount ?? 1));
  if (activeSkills.length > 0) {
    const best = activeSkills[0]!;
    return `🔷 最佳策略：讓萬能精靈施放【${best.faction.shortName}・${best.node.name}】（耗 ${best.effectiveManaCost}🔷 法力，省下水晶！），立刻破除 ${best.node.active?.breakCount === 99 ? '全部' : best.node.active?.breakCount} 張敵牌！`;
  }

  // 3. 敵牌 >= 2 且水晶夠召喚正典 124 卡援軍（破 2 張）
  const canonCost = getCrystalActionCost(state, 'canon_124');
  if (remainingCards.length >= 2 && state.elementalCrystals >= canonCost) {
    return `🌟 敵方尚有 ${remainingCards.length} 張阻礙，建議消耗 ${canonCost}💎 召喚【正典 124 卡神域援軍】一次連破 2 張直衝完美破局！`;
  }

  // 4. 一般手牌或隨機召喚
  if (unusedHand.length > 0 && state.elementalCrystals >= handCost) {
    return `🃏 建議打出【${unusedHand[0]!.name}】（${handCost}💎）破除 1 張敵牌解鎖簽收！`;
  }
  const randCost = getCrystalActionCost(state, 'random_strategy');
  if (state.elementalCrystals >= randCost) {
    return `💎 手牌已用罄，可耗 ${randCost}💎 召喚【隨機策略破局卡】破除剩餘敵牌！`;
  }
  return `🛡️ 目前雙能量偏低，可先切回主堡收割神域／完成 1 次番茄鐘補充法力與水晶，或觸發防死鎖簽收。`;
}

/** 萬能精靈（GENIE-00）晨間四象限校準引導語 */
export function buildMorningQuadrantGuidance(state: RpgAppState): string {
  const active = state.quests.filter((q) => q.status === 'active');
  const q1 = active.filter((q) => normalizeQuestQuadrant(q.slotRow) === 'q1');
  const q2 = active.filter((q) => normalizeQuestQuadrant(q.slotRow) === 'q2');
  const q3 = active.filter((q) => normalizeQuestQuadrant(q.slotRow) === 'q3');
  const q4 = active.filter((q) => normalizeQuestQuadrant(q.slotRow) === 'q4');
  const isHard = state.difficultyMode === 'expedition' || state.difficultyMode === 'genesis';

  if (isHard && q3.length >= 2) {
    return `⚠️ GENIE-00 警戒：Q3（後排委派）已累積 ${q3.length} 件，高難度下遭遇戰將提高【訊號干擾雜訊】機率！建議先用 1 💧 策略牌快清 Q3，或把瑣事移入 Q4 斷捨離領 +10 ❖！`;
  }
  if (q1.length > 0 && q2.length > 0) {
    return `✨ GENIE-00 晨間校準：今天先把 Q1 最關鍵的「${q1[0]!.title.slice(0, 16)}」送出（1.2× XP＋✪星盤），還是先為 Q2「${q2[0]!.title.slice(0, 16)}」安排一段 25 分鐘零度潛行（+15 ❖）？`;
  }
  if (q1.length > 0) {
    return `🔥 GENIE-00 建議：優先迎戰 Q1「${q1[0]!.title.slice(0, 18)}」，遇阻力可直接打【協議覆寫】降維或【劍氣拔刀】2 分鐘啟動！`;
  }
  if (q2.length > 0) {
    return `✦ GENIE-00 建議：Q1 淨空！把握心流為 Q2 藍圖「${q2[0]!.title.slice(0, 18)}」開啟 25 分鐘零度潛行，完成享額外 +15 ❖ 元素碎片！`;
  }
  if (q4.length > 0) {
    return `🍃 GENIE-00 斷捨離提示：Q4 有 ${q4.length} 件雜念瑣事，一鍵歸檔刪除即可直接領取 +${q4.length * 10} ❖ 元素碎片！`;
  }
  return `✨ GENIE-00 晨間校準：今天先把 Q1 最關鍵的那封信送出，還是先為 Q2 安排一段 25 分鐘的零度潛行？點任意象限空格立即部署！`;
}

/** 360° 全盤掃描並產出最佳策略與下一步清單 */
export function computeOmniSpriteDiagnosis(state: RpgAppState): OmniSpriteDiagnosis {
  const today = getTodayKey();
  const checkedInToday = state.lastCheckinDate === today;
  const activeQuests = state.quests.filter((q) => q.status === 'active');
  const frontQuests = activeQuests.filter((q) => {
    const qd = normalizeQuestQuadrant(q.slotRow);
    return qd === 'q1' || qd === 'q2';
  });
  const env = getEnvCardById(state.daily_draw.environment_card_id);
  const bonuses = computeActiveStarChartBonuses(state);
  const diffMode = getDifficultyModeDef(state.difficultyMode);
  const maat = computeMaatBalance(state, today);

  // 分析五大 RPG 素質強弱項
  const statEntries = (['str', 'vit', 'int', 'wis', 'luk'] as const).map((k) => ({
    key: k,
    val: state.heroStats?.[k] ?? 10,
  }));
  statEntries.sort((a, b) => a.val - b.val);
  const weakestStat = statEntries[0]!.key;
  const strongestStat = statEntries[statEntries.length - 1]!.key;

  const starNodeCheck = findNextUnlockableStarNode(state);
  const encounterAdvice = buildEncounterTacticalAdvice(state);

  // 檢查 v9.0 神域建築可升級項目與暫存區
  const pendingElem = Math.floor(state.idleDomains.bufElementShards ?? 0);
  const pendingEnergy = Math.floor(state.idleDomains.bufEnergy);
  const upgradeableDomain = IDLE_DOMAIN_DEFS.find((d) => {
    const lv = state.idleDomains.levels[d.id] ?? 0;
    return state.idleDomains.energy >= getIdleDomainUpgradeCost(d, lv);
  });
  const affordableDomainUpgrade = upgradeableDomain
    ? `${upgradeableDomain.glyph} ${upgradeableDomain.name}（Lv.${state.idleDomains.levels[upgradeableDomain.id] ?? 0} → ${(state.idleDomains.levels[upgradeableDomain.id] ?? 0) + 1}，耗 ⚡${getIdleDomainUpgradeCost(upgradeableDomain, state.idleDomains.levels[upgradeableDomain.id] ?? 0)}）`
    : null;

  // 檢查血誓同盟可締結對象
  const unswornAlly = ALLY_FACTIONS.find(
    (f) =>
      !state.bloodOathFactions.includes(f.id as AllyFactionId) &&
      state.omniElementShards >= f.bloodOathCost
  );

  // 檢查可進行主神供養
  const hermesDevLv = state.deityDevotion.radiant ?? 1;
  const nextDevCost =
    hermesDevLv < 4
      ? DEVOTION_TIER_COSTS.find((d) => d.tier === hermesDevLv + 1)?.offerCostElementShards ?? 999
      : 999;
  const canOfferHermes = hermesDevLv < 4 && state.omniElementShards >= nextDevCost;

  // 組裝優先級下一步清單
  const steps: OmniNextStepItem[] = [];

  if (encounterAdvice) {
    steps.push({
      priority: 1,
      category: 'encounter',
      glyph: '⚔️',
      title: '完成當前任務遭遇戰破局',
      reason: encounterAdvice,
    });
  }

  if (!checkedInToday) {
    steps.push({
      priority: 1,
      category: 'checkin',
      glyph: '☀️',
      title: '執行今日晨間燈塔校準',
      reason: '立即獲得 EXP、+1 🍀LUK 幸運素質、+20 ⚡神域產能與雙碎片！',
    });
  }

  if (unswornAlly) {
    steps.push({
      priority: 1,
      category: 'starchart',
      glyph: '🩸',
      title: `締結【${unswornAlly.shortName}】血誓同盟`,
      reason: `元素碎片已足（耗 ✨${unswornAlly.bloodOathCost}），精靈化身主神開啟雙星盤疊加並解鎖下一幕劇情！`,
    });
  } else if (starNodeCheck.readyNodeName) {
    steps.push({
      priority: 1,
      category: 'starchart',
      glyph: '🌌',
      title: `點亮星盤：${starNodeCheck.readyNodeName}`,
      reason: '星盤碎片與素質皆已達標，立即永久強化主角荷米斯能力！',
    });
  }

  if (frontQuests.length > 0) {
    const targetQ =
      state.valence <= -0.25
        ? [...frontQuests].sort((a, b) => a.xp - b.xp)[0]!
        : [...frontQuests].sort((a, b) => b.xp - a.xp)[0]!;
    const attrMeta = HERO_STAT_META[resolveQuestStatKey(targetQ)];
    steps.push({
      priority: 2,
      category: 'quest',
      glyph: attrMeta.glyph,
      title: `優先迎戰前排特急件【${targetQ.title.slice(0, 14)}】`,
      reason: `可獲真實主角 XP、+${Math.max(1, Math.round(targetQ.xp / 25))} ${attrMeta.code} ${attrMeta.name}、+40⚡產能與星盤碎片！`,
    });
  } else if (activeQuests.length === 0) {
    const weakMeta = HERO_STAT_META[weakestStat];
    steps.push({
      priority: 2,
      category: 'quest',
      glyph: weakMeta.glyph,
      title: `部署 1 件【${weakMeta.taskTypeLabel}】補強 ${weakMeta.code}`,
      reason: `目前 ${weakMeta.code} ${weakMeta.name}（${state.heroStats?.[weakestStat] ?? 10}）為最短板，補齊後可開啟更多高階星盤！`,
    });
  }

  if (pendingElem >= 10 || pendingEnergy >= 30) {
    steps.push({
      priority: 2,
      category: 'idle',
      glyph: '🏛️',
      title: `收割神域巡航暫存（+${pendingElem}✨ / +${pendingEnergy}⚡）`,
      reason: '領取元素碎片供養主神，並用產能升級四大神域建築！',
    });
  } else if (affordableDomainUpgrade) {
    steps.push({
      priority: 3,
      category: 'idle',
      glyph: '⚙️',
      title: `升級神域：${affordableDomainUpgrade}`,
      reason: '升級立即贈送 +2 🌠星盤碎片並永久提高離線自動產出速率！',
    });
  } else if (canOfferHermes) {
    steps.push({
      priority: 3,
      category: 'starchart',
      glyph: '🔥',
      title: `供養荷米斯本命星盤至 Lv.${hermesDevLv + 1}`,
      reason: `消耗 ✨${nextDevCost} 元素碎片開啟更深星域並回饋星盤碎片！`,
    });
  }

  // 最佳核心戰略一句話
  let bestStrategy = '';
  if (encounterAdvice) {
    bestStrategy = encounterAdvice;
  } else if (maat.overloaded) {
    bestStrategy = `⚖️ 瑪阿特天秤警示：前排負荷 ${maat.frontXpLoad} XP 偏高，建議先用「斷捨離移至後排」減壓，集中火力攻克 1 件核心任務！`;
  } else if (unswornAlly) {
    bestStrategy = `🩸 關鍵突破期：立即開啟星盤與【${unswornAlly.heroName}】締結血誓同盟，讓萬能精靈化身主神啟動「本命＋同盟雙星盤」疊加！`;
  } else if (starNodeCheck.readyNodeName) {
    bestStrategy = `🌌 戰力升級窗口：先點亮 ${starNodeCheck.readyNodeName}，再以強化後的荷米斯迎戰前排任務，享受更高 XP 與碎片倍率！`;
  } else {
    const weakMeta = HERO_STAT_META[weakestStat];
    bestStrategy = `${env.glyph} 今日環境【${env.name}】×【${diffMode.shortLabel}】：${env.advice} 建議優先推進【${weakMeta.taskTypeLabel}】拉升 ${weakMeta.code}，並累積真實主角 XP！`;
  }

  const headline = `全盤同步 100% · Lv.${computeLevelInfo(state.xp, resolveWorldview(state)).level} · 雙星盤 ${bonuses.hermesUnlockedCount + bonuses.allyUnlockedCount}/120 · ${diffMode.shortLabel}`;

  return {
    awarenessPct: 100,
    headline,
    bestStrategy,
    nextSteps: steps.slice(0, 4),
    encounterAdvice,
    weakestStat,
    strongestStat,
    unlockableNodeSummary: starNodeCheck.readyNodeName ?? starNodeCheck.blockedHint,
    affordableDomainUpgrade,
  };
}

/** 生成「📊 全盤戰況結算報告」 */
export function buildOmniSettlementReport(state: RpgAppState): string {
  const today = getTodayKey();
  const wv = resolveWorldview(state);
  const lv = computeLevelInfo(state.xp, wv);
  const spriteEvo = computeSpriteEvolution(state.spriteXp);
  const todayStats = state.dailyLog[today] ?? { xp: 0, quests: 0, habits: 0, chronicles: 0, pomodoros: 0 };
  const bonuses = computeActiveStarChartBonuses(state);
  const domainSync = computeDomainSync(state);
  const maat = computeMaatBalance(state, today);
  const rates = getIdleDomainRates(state);
  const story = computeStoryEpisodesStatus(state);
  const storyDone = story.filter((s) => s.unlocked).length;
  const ally = state.alliedBannerFactionId ? getHeroFactionById(state.alliedBannerFactionId) : null;
  const runes = computeRuneResonance(state);
  const diag = computeOmniSpriteDiagnosis(state);
  const hs = state.heroStats;

  return [
    `📊 【萬能精靈全盤戰況結算｜${today}】`,
    `① 主角成長（真實功能驅動）：荷米斯 Lv.${lv.level} ${lv.rankTitle}（總計 ${state.xp} XP｜今日 +${todayStats.xp} XP，完成 ${todayStats.quests} 特急件 / ${todayStats.habits} 習慣 / ${todayStats.pomodoros} 番茄 / ${todayStats.chronicles} 日誌）`,
    `② 主角五大素質：⚔️STR ${hs.str} · 🛡️VIT ${hs.vit} · 🧠INT ${hs.int} · 🔮WIS ${hs.wis} · 🍀LUK ${hs.luk}（最強 ${HERO_STAT_META[diag.strongestStat].code} / 待補強 ${HERO_STAT_META[diag.weakestStat].code}）`,
    `③ 雙星盤與血誓化身：本命荷米斯 ${bonuses.hermesUnlockedCount}/60（供養 Lv.${state.deityDevotion.radiant}）＋ 同盟化身 ${ally ? `${ally.glyph}${ally.shortName} ${bonuses.allyUnlockedCount}/60` : '未締結'}｜總被動 XP+${bonuses.xpBonusPct}% / 專注+${bonuses.focusXpPct}% / 水晶回復+${bonuses.crystalRegenPct}% / 碎片+${bonuses.shardBonusPct}%｜劇情 ${storyDone}/6 幕`,
    `④ 資源與神域放置：💎水晶 ${state.elementalCrystals}/${CRYSTAL_MAX_CAP} · 🔷法力 ${state.spriteMana}/${MANA_MAX_CAP} · ✨元素碎片 ${state.omniElementShards} · 🌠星盤碎片 ${state.starChartShards} · ⚡產能 ${Math.floor(state.idleDomains.energy)}（+${rates.elementShardRate}✨/s, +${rates.energyRate}⚡/s）· 四神域同調 ${domainSync.count}/4 · 異界符文 ${runes.socketedCount}/${runes.totalSlots}`,
    `⑤ 天秤與精靈處方：${maat.balanced ? '⚖️ 達成天秤均衡！' : maat.overloaded ? '⚠️ 前排過載，請適度後移。' : '節奏穩健。'}${diag.bestStrategy}`,
  ].join('\n');
}

/** 🃏 全維度萬能卡牌深度解析（支援輸入卡號／卡名／英雄／關鍵字，或留空解析今日戰場全配置） */
export function analyzeOmniCard(query: string, state: RpgAppState): string {
  const q = query.replace(/^(卡牌解析|解析卡牌|解析|分析卡牌|分析|查卡)\s*/i, '').trim().toLowerCase();
  const handCost = getCrystalActionCost(state, 'play_hand');

  // 1. 關鍵字精準配對（優先：正典 5 英雄 → 策略手牌 → 神器 → 環境卡 → 敵牌 → 正典召喚援軍）
  if (q) {
    const hero = HERO_FACTIONS.find(
      (f) =>
        f.heroCode.toLowerCase() === q ||
        f.cardCode.toLowerCase() === q ||
        f.shortName.toLowerCase().includes(q) ||
        f.heroName.toLowerCase().includes(q) ||
        f.englishTitle.toLowerCase().includes(q) ||
        f.factionName.toLowerCase().includes(q)
    );
    if (hero) {
      const unlockedCnt = hero.allNodes.filter((n) => state.unlockedHeroStarNodes.includes(n.id)).length;
      const devLv = state.deityDevotion[hero.id] ?? 1;
      const branchesTxt = hero.branches
        .map((b) => `${b.glyph}${b.name}(需${HERO_STAT_META[b.nodes[0]!.requiredStatKey].code})`)
        .join(' / ');
      return [
        `🃏 【英雄主神深度解析｜${hero.heroCode} ${hero.heroName}】`,
        `• 神域陣營：${hero.realmName}・${hero.factionName}（基礎卡 ${hero.cardCode}｜${hero.roleTag}｜${hero.cardStats}｜信物：${hero.relicToken}）`,
        `• 固有神力【${hero.innatePassiveTitle}】：${hero.innatePassiveDesc}`,
        `• 60 技能三系星盤：${branchesTxt}（目前供養 Lv.${devLv}/4 · 已點亮 ${unlockedCnt}/60）`,
        `• 戰術連攜建議：${hero.isPlayerMain ? '玩家永久本命星盤，建議優先將特派疾風系點出 #2/#5 放大所有行動 XP，並搭配盟軍血誓雙倍疊加！' : `消耗 ✨${hero.bloodOathCost} 元素碎片與萬能精靈締結血誓，即可高舉【${hero.bannerName}】化身此主神，將其 60 技能星盤與荷米斯本命完美疊加！`}`,
      ].join('\n');
    }

    const strat = STRATEGY_HAND_CARDS.find(
      (c) => c.id.toLowerCase() === q || c.name.toLowerCase().includes(q) || c.realityActionLabel.toLowerCase().includes(q)
    );
    if (strat) {
      const inHand = state.daily_draw.hand_card_ids.includes(strat.id);
      const used = state.daily_draw.used_cards.includes(strat.id);
      const counters = strat.countersObstacleIds
        .map((oid) => ENEMY_OBSTACLE_CARDS.find((o) => o.id === oid)?.name ?? oid)
        .join('、');
      return [
        `🃏 【策略破局卡解析｜${strat.id} ${strat.name} [${strat.rarity}]】`,
        `• 實付費用：💎 ${handCost} 水晶（當前狀態：${inHand ? (used ? '今日已打出' : '✓ 就在今日手牌中！') : '未在手牌，可於遭遇戰消耗水晶指定召喚'}）`,
        `• 遊戲效果：${strat.gameEffect}｜現實降維【${strat.realityActionLabel}】：${strat.realityEffectDesc}`,
        `• 精準克制敵牌：${counters}（建議留到對應阻礙出現時打出，收益最大化！）`,
      ].join('\n');
    }

    const art = EQUIPPABLE_ARTIFACTS.find(
      (a) => a.id.toLowerCase() === q || a.name.toLowerCase().includes(q) || a.systemEffectTitle.toLowerCase().includes(q)
    );
    if (art) {
      const owned = (state.collection[art.collectionId] ?? 0) > 0;
      const equipped =
        state.equipped_artifacts.weapon_id === art.id || state.equipped_artifacts.relic_id === art.id;
      return [
        `🃏 【專屬神器解析｜${art.id} ${art.name} [${art.rarity}]】`,
        `• 槽位與狀態：${art.slotLabel}（${equipped ? '✓ 裝備生效中' : owned ? '已擁有，點擊主堡神器槽即可裝備' : `未解鎖，需 ✦${art.unlockCostShards} 碎片兌換`}）`,
        `• 實質系統改變【${art.systemEffectTitle}】：${art.systemEffectDesc}`,
        `• 評語：「${art.flavorText}」`,
      ].join('\n');
    }

    const env = BATTLEFIELD_ENV_CARDS.find(
      (e) => e.id.toLowerCase() === q || e.name.toLowerCase().includes(q) || e.faction.toLowerCase().includes(q)
    );
    if (env) {
      return [
        `🃏 【戰場環境卡解析｜${env.id} ${env.name} [${env.rarity}]】`,
        `• 難度變化：${env.difficultyNote}`,
        `• 全域增益：${env.buffNote}`,
        `• 最佳應對策略：${env.advice}`,
      ].join('\n');
    }

    const obs = [...ENEMY_OBSTACLE_CARDS, BOSS_OBSTACLE_CARD].find(
      (o) => o.id.toLowerCase() === q || o.name.toLowerCase().includes(q)
    );
    if (obs) {
      return [
        `🃏 【敵方阻礙牌解析｜${obs.glyph} ${obs.name}（護甲 🛡️×${obs.armorLayers}）】`,
        `• 心理阻力效果：${obs.effect}`,
        `• 最佳反制解法：${obs.counterHint}`,
      ].join('\n');
    }

    const allyCard = CANON_SUMMON_ALLIES.find(
      (a) => a.id.toLowerCase() === q || a.name.toLowerCase().includes(q)
    );
    if (allyCard) {
      return [
        `🃏 【正典 124 卡援軍解析｜${allyCard.id} ${allyCard.name} [${allyCard.rarity}]】`,
        `• 陣營與等級：${allyCard.faction}（${allyCard.tier === 'supreme' ? '25💎 超維傳說必殺・清全場 + 1.5× 獎勵' : '12💎 正典神域援軍・連破 2 張敵牌'}）`,
        `• 進場特效：${allyCard.effectNote}`,
      ].join('\n');
    }
  }

  // 2. 留空或概括詢問 → 全盤解析「今日戰場環境 ＋ 手牌組合 ＋ 裝備神器 ＋ 進行中敵牌」
  const curEnv = getEnvCardById(state.daily_draw.environment_card_id);
  const wpn = getArtifactById(state.equipped_artifacts.weapon_id);
  const rel = getArtifactById(state.equipped_artifacts.relic_id);
  const unusedHand = state.daily_draw.hand_card_ids
    .filter((id) => !state.daily_draw.used_cards.includes(id))
    .map((id) => getStrategyCardById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const handSummary =
    unusedHand.length > 0
      ? unusedHand.map((c) => `${c.glyph}${c.name.split('·')[0]}(${c.realityActionLabel.split('・')[0]})`).join('、')
      : '今日手牌已全部打出（可用水晶召喚或完成前排任務補抽）';
  const encTip = buildEncounterTacticalAdvice(state);

  return [
    `🃏 【萬能精靈・今日全盤牌組深度解析】`,
    `• 今日戰場環境：${curEnv.glyph}【${curEnv.id} ${curEnv.name}】→ ${curEnv.buffNote}（應對：${curEnv.advice}）`,
    `• 可用策略手牌（每張耗 ${handCost}💎）：${handSummary}`,
    `• 已裝備武裝神器：武器【${wpn?.name ?? '未裝備'}】＋ 寶具【${rel?.name ?? '未裝備'}】`,
    encTip
      ? `• 當前遭遇戰拆解：${encTip}`
      : `• 小技巧：輸入特定卡名或卡號（如「解析 雅典娜」、「解析 機甲索爾」、「解析 量子拉」、「解析 天照」、「解析 DC01-002」）即可取得單卡極致戰術解析！`,
  ].join('\n');
}

/** 供雲端 Workers AI 注入的全盤精簡系統脈絡（不超長、高密度 360° 認知） */
export function buildCompactCloudSystemContext(state: RpgAppState): string {
  const diag = computeOmniSpriteDiagnosis(state);
  const env = getEnvCardById(state.daily_draw.environment_card_id);
  const ally = state.alliedBannerFactionId ? getHeroFactionById(state.alliedBannerFactionId) : null;
  const hs = state.heroStats;
  return [
    `主角荷米斯 Lv.${computeLevelInfo(state.xp, resolveWorldview(state)).level} (${state.xp} XP)｜素質 STR:${hs.str} VIT:${hs.vit} INT:${hs.int} WIS:${hs.wis} LUK:${hs.luk}`,
    `雙能量 💎${state.elementalCrystals}/100 🔷${state.spriteMana}/100｜碎片 ✨元素${state.omniElementShards} 🌠星盤${state.starChartShards} ⚡產能${Math.floor(state.idleDomains.energy)}`,
    `雙星盤：荷米斯本命 + 盟軍化身${ally ? ally.shortName : '無'}｜環境卡：${env.name}｜最佳策略：${diag.bestStrategy}`,
  ].join('\n');
}

/** 根據使用者提問意圖自動路由至：最佳策略 / 下一步提示 / 全盤結算 / 卡牌解析 / 全系統問答 */
export function generateOmniscientSpriteReply(prompt: string, state: RpgAppState): string {
  const q = prompt.trim();
  const diag = computeOmniSpriteDiagnosis(state);

  if (/(結算|戰報|總結|進度|報告|summary|report)/i.test(q)) {
    return buildOmniSettlementReport(state);
  }
  if (/(卡牌|解析|查卡|環境卡|手牌|神器|雅典娜|索爾|量子拉|天照|荷米斯|DC0|NS0|EG0|TK0|OM0|HERO-)/i.test(q)) {
    return analyzeOmniCard(q, state);
  }
  if (/(下一步|做什麼|先做|推薦|next|todo|建議行動)/i.test(q)) {
    const list = diag.nextSteps
      .map((s, idx) => `${idx + 1}. ${s.glyph} ${s.title} — ${s.reason}`)
      .join('\n');
    return `🧭 【萬能精靈・精準下一步行動清單】\n${list}`;
  }
  if (/(策略|攻略|怎麼打|破局|星盤|供養|血誓|素質|神域|放置|strategy)/i.test(q)) {
    const top2 = diag.nextSteps
      .slice(0, 2)
      .map((s, i) => `Step ${i + 1}：${s.glyph} ${s.title}（${s.reason}）`)
      .join('\n');
    return `🎯 【萬能精靈・全盤最佳策略】\n${diag.bestStrategy}\n${top2}`;
  }

  // 預設全盤高智能回應：同時附帶當下最佳策略 + 第一步建議 + 素質短板提示
  const firstStep = diag.nextSteps[0];
  const weakMeta = HERO_STAT_META[diag.weakestStat];
  return [
    `✨ 萬能精靈已全盤掃描你的主堡狀態（${diag.headline}）：`,
    `🎯 最佳策略：${diag.bestStrategy}`,
    firstStep ? `🧭 建議下一步：${firstStep.glyph} ${firstStep.title} — ${firstStep.reason}` : '',
    `💡 主角素質觀察：目前 ${weakMeta.glyph}${weakMeta.code} ${weakMeta.name}（${state.heroStats[diag.weakestStat]}）最具成長空間，可透過${weakMeta.taskTypeLabel}快速拉升並解鎖星盤！`,
  ]
    .filter(Boolean)
    .join('\n');
}
