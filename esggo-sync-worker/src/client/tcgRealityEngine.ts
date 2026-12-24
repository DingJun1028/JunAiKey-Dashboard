import {
  BATTLEFIELD_ENV_CARDS,
  BOSS_OBSTACLE_CARD,
  CANON_SUMMON_ALLIES,
  ENEMY_OBSTACLE_CARDS,
  EQUIPPABLE_ARTIFACTS,
  getArtifactById,
  getEnvCardById,
  getPatronDeityById,
  getPatronSkillById,
  getStrategyCardById,
  getSystemModuleArtifactByKey,
  PATRON_DEITIES,
  STRATEGY_HAND_CARDS,
  type ArtifactEquipSlot,
  type EnemyObstacleCard,
  type PatronFactionId,
  type SystemModuleFeatureKey,
} from './tcgRealityCatalog';
import {
  addQuest,
  captureSpark,
  chargeElements,
  deliverQuest,
  getTodayKey,
  type RpgAppState,
  type RpgQuest,
} from './rpgStore';
import {
  computeActiveStarChartBonuses,
  computeProgressionShardRewards,
  getActiveEncounterHeroSkills,
  getDifficultyModeDef,
} from './heroStarChartEngine';

export const CRYSTAL_MAX_CAP = 100;
export const CRYSTAL_INITIAL = 30;
export const MANA_MAX_CAP = 100;
export const MANA_INITIAL = 40;
export const ENERGY_OFFLINE_INTERVAL_MS = 60_000; // 離線 1 分鐘 = +1 水晶 & +1 法力
export const ENERGY_ONLINE_INTERVAL_MS = 30_000; // 在線使用程式 2 倍速 = 30 秒 +1 水晶 & +1 法力
export const CRYSTAL_OVERFLOW_PER_SHARD = 20;

export const DEFAULT_UNLOCKED_STAR_SKILLS: readonly string[] = [
  'zeus-bolt',
  'odin-sight',
  'ra-purify',
  'ama-blade',
];

export type EisenhowerQuadrant = 'q1' | 'q2' | 'q3' | 'q4';
export type QuestSlotRow = 'front' | 'back' | 'slipstream' | EisenhowerQuadrant;
export type QuestDomain = 'olympus' | 'valhalla' | 'heliopolis' | 'takamagahara';

export const TACTICAL_BOARD_COLS = 5;

export interface EisenhowerQuadrantDef {
  readonly id: EisenhowerQuadrant;
  readonly code: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  readonly positionLabel: string;
  readonly matrixLabel: string;
  readonly tacticalName: string;
  readonly shortName: string;
  readonly actionTag: string;
  readonly glyph: string;
  readonly rewardBadge: string;
  readonly strategyDesc: string;
  readonly accentColor: string;
  readonly bgTint: string;
  readonly borderColor: string;
  readonly isFrontTier: boolean;
  readonly xpMult: number;
  readonly bonusStarShards: number;
  readonly bonusElementShards: number;
}

export const EISENHOWER_QUADRANTS: readonly EisenhowerQuadrantDef[] = [
  {
    id: 'q1',
    code: 'Q1',
    positionLabel: '左上',
    matrixLabel: '重要且緊急',
    tacticalName: '前排攻堅・特急件',
    shortName: '前排攻堅',
    actionTag: 'Do First',
    glyph: '🔥',
    rewardBadge: '1.2× XP · +✪星盤',
    strategyDesc: '立刻動手：遭遇戰優先觸發，簽收享 1.2× XP 與額外 ✪ 星盤碎片掉落。',
    accentColor: '#b91c1c',
    bgTint: 'rgba(220, 38, 38, 0.06)',
    borderColor: '#dc2626',
    isFrontTier: true,
    xpMult: 1.2,
    bonusStarShards: 3,
    bonusElementShards: 0,
  },
  {
    id: 'q2',
    code: 'Q2',
    positionLabel: '右上',
    matrixLabel: '重要不緊急',
    tacticalName: '前排藍圖・里程碑',
    shortName: '前排藍圖',
    actionTag: 'Schedule',
    glyph: '✦',
    rewardBadge: '+15 ❖元素 · 番茄',
    strategyDesc: '排程推進：對應長期目標與深度專注（番茄遠征），完成額外獎勵 +15 ❖ 元素碎片。',
    accentColor: '#006f85',
    bgTint: 'rgba(0, 168, 198, 0.07)',
    borderColor: '#00829c',
    isFrontTier: true,
    xpMult: 1.0,
    bonusStarShards: 0,
    bonusElementShards: 15,
  },
  {
    id: 'q3',
    code: 'Q3',
    positionLabel: '左下',
    matrixLabel: '不重要但緊急',
    tacticalName: '後排委派・干擾攔截',
    shortName: '後排委派',
    actionTag: 'Delegate',
    glyph: '⚡',
    rewardBadge: '1💧 快清壓縮',
    strategyDesc: '快速清理 / 委派：多為突發雜事或【訊號干擾雜訊】，可用 1 💧 策略牌快速壓縮處理。',
    accentColor: '#b45309',
    bgTint: 'rgba(217, 119, 6, 0.07)',
    borderColor: '#d97706',
    isFrontTier: false,
    xpMult: 1.0,
    bonusStarShards: 0,
    bonusElementShards: 0,
  },
  {
    id: 'q4',
    code: 'Q4',
    positionLabel: '右下',
    matrixLabel: '不重要不緊急',
    tacticalName: '後排歸檔・雜念暫存',
    shortName: '後排歸檔',
    actionTag: 'Eliminate',
    glyph: '🍃',
    rewardBadge: '斷捨離 +10 ❖',
    strategyDesc: '斷捨離 / 封存：主動將無意義瑣事移入此格並刪除歸檔，即可領取 +10 ❖ 元素碎片獎勵。',
    accentColor: '#475569',
    bgTint: 'rgba(71, 85, 105, 0.07)',
    borderColor: '#64748b',
    isFrontTier: false,
    xpMult: 1.0,
    bonusStarShards: 0,
    bonusElementShards: 10,
  },
];

export function normalizeQuestQuadrant(row?: string): EisenhowerQuadrant {
  if (row === 'q1' || row === 'front') return 'q1';
  if (row === 'q2') return 'q2';
  if (row === 'q3' || row === 'back' || row === 'flank') return 'q3';
  if (row === 'q4' || row === 'slipstream') return 'q4';
  return 'q1';
}

export function getQuadrantDef(quadrant: EisenhowerQuadrant): EisenhowerQuadrantDef {
  return EISENHOWER_QUADRANTS.find((q) => q.id === quadrant) ?? EISENHOWER_QUADRANTS[0]!;
}

export interface TacticalBoardRowDef {
  readonly id: 'front' | 'back' | 'slipstream';
  readonly index: number;
  readonly name: string;
  readonly shortName: string;
  readonly glyph: string;
  readonly desc: string;
  readonly accentColor: string;
  readonly isFrontTier: boolean;
}

export const TACTICAL_BOARD_ROWS: readonly TacticalBoardRowDef[] = [
  {
    id: 'front',
    index: 1,
    name: '前排攻堅',
    shortName: '前排',
    glyph: '🔥',
    desc: 'Q1/Q2 今日核心送達',
    accentColor: '#006f85',
    isFrontTier: true,
  },
  {
    id: 'back',
    index: 2,
    name: '後排委派',
    shortName: '委派',
    glyph: '⚡',
    desc: 'Q3 干擾攔截與快清',
    accentColor: '#b45309',
    isFrontTier: false,
  },
  {
    id: 'slipstream',
    index: 3,
    name: '後排歸檔',
    shortName: '歸檔',
    glyph: '🍃',
    desc: 'Q4 雜念暫存與斷捨離',
    accentColor: '#475569',
    isFrontTier: false,
  },
];

export function normalizeQuestRow(row?: string): 'front' | 'back' | 'slipstream' {
  if (row === 'back' || row === 'flank' || row === 'q3') return 'back';
  if (row === 'slipstream' || row === 'q4') return 'slipstream';
  return 'front';
}

export const QUEST_DOMAINS: readonly {
  readonly id: QuestDomain;
  readonly name: string;
  readonly area: string;
  readonly glyph: string;
  readonly color: string;
}[] = [
  { id: 'olympus', name: '奧林匹斯', area: '工作與執行', glyph: '⚡', color: '#00a8c6' },
  { id: 'valhalla', name: '瓦爾哈拉', area: '體能與突破', glyph: '🔨', color: '#dc2626' },
  { id: 'heliopolis', name: '星辰古國', area: '學習與思考', glyph: '☀️', color: '#d97706' },
  { id: 'takamagahara', name: '高天原', area: '休憩與儀式', glyph: '⛩️', color: '#059669' },
];

export interface DailyDrawState {
  readonly date: string;
  readonly environment_card_id: string;
  readonly hand_card_ids: readonly string[];
  readonly used_cards: readonly string[];
  readonly rerolls_used: number;
  readonly micro_ritual_done: boolean;
}

export interface EquippedArtifactsState {
  readonly weapon_id: string | null;
  readonly relic_id: string | null;
  /** 可熱插拔的系統神具模組卡（OM01-012..015）：裝備即開啟功能，拔掉即消失 */
  readonly system_modules?: readonly string[];
}

export interface EncounterObstacleSlot {
  readonly uid: string;
  readonly id: EnemyObstacleCard['id'];
  readonly name: string;
  readonly glyph: string;
  readonly effect: string;
  readonly armor_layers: number;
  readonly is_boss?: boolean;
  readonly countered_by: string | null;
  readonly counter_effect?: string;
}

export interface SummonedCardEntry {
  readonly id: string;
  readonly name: string;
  readonly glyph: string;
  readonly rarity: string;
  readonly note: string;
  readonly source: 'crystal_summon' | 'patron_skill';
}

export interface ActiveEncounterState {
  readonly quest_id: string;
  readonly quest_slot: string;
  readonly quadrant?: EisenhowerQuadrant;
  readonly q3_noise_pressure?: boolean;
  readonly difficulty_label: string;
  readonly difficulty_xp_mult: number;
  readonly crystal_refund: number;
  readonly enemy_obstacle_card: {
    readonly id: EnemyObstacleCard['id'];
    readonly name: string;
    readonly glyph: string;
    readonly effect: string;
    readonly armor_layers: number;
    readonly countered_by: string | null;
    readonly counter_effect?: string;
  };
  readonly enemy_obstacle_cards: readonly EncounterObstacleSlot[];
  readonly summoned_allies: readonly SummonedCardEntry[];
  readonly casted_skills: readonly string[];
  readonly bonus_xp: number;
  readonly overdrive_1_5x: boolean;
  readonly quick_draw_active: boolean;
  readonly quick_draw_claimed: boolean;
  readonly anchored_double_reward: boolean;
  readonly focus_shield_active: boolean;
  readonly anti_deadlock_immune: boolean;
}

export function createInitialDailyDraw(todayStr = getTodayKey()): DailyDrawState {
  return {
    date: todayStr,
    environment_card_id: 'NS01-007',
    hand_card_ids: ['DC01-008', 'DC01-002', 'TK01-007'],
    used_cards: [],
    rerolls_used: 0,
    micro_ritual_done: false,
  };
}

export const ALL_SYSTEM_MODULE_IDS: readonly string[] = [
  'OM01-012',
  'OM01-013',
  'OM01-014',
  'OM01-015',
  'OM01-016',
  'OM01-017',
  'OM01-018',
];

export function createInitialEquippedArtifacts(): EquippedArtifactsState {
  return {
    weapon_id: 'DC01-007',
    relic_id: 'DC01-006',
    system_modules: [...ALL_SYSTEM_MODULE_IDS],
  };
}

/** 檢查某項系統神具模組（AI助寫／每日月曆／智慧提醒／長按放大）是否已裝備啟用 */
export function isSystemModuleActive(
  state: Pick<RpgAppState, 'equipped_artifacts'>,
  key: SystemModuleFeatureKey
): boolean {
  const def = getSystemModuleArtifactByKey(key);
  if (!def) return true;
  const equipped = state.equipped_artifacts?.system_modules;
  if (!Array.isArray(equipped)) return true;
  return equipped.includes(def.id);
}

export function getScheduledFormIndex(date = new Date()): number {
  const h = date.getHours();
  if (h >= 6 && h < 12) return 0; // 白金碧藍・標準特派
  if (h >= 12 && h < 18) return 2; // 純白耀金・神官律法
  if (h >= 18 && h < 22) return 3; // 墨綠深褐・便服調查
  return 1; // 純白銀階・零度潛行
}

export function getFrontlineCap(state: RpgAppState): number {
  const env = getEnvCardById(state.daily_draw.environment_card_id);
  const envCap = env.frontSlotCap ?? TACTICAL_BOARD_COLS;
  return Math.max(2, Math.min(TACTICAL_BOARD_COLS, envCap));
}

export function isQuestSubmerged(quest: RpgQuest, nowMs = Date.now()): boolean {
  if (quest.status === 'done') return false;
  if (!quest.createdAtMs) return false;
  return nowMs - quest.createdAtMs >= 3 * 24 * 60 * 60 * 1000;
}

export function drawDailyBattlefield(
  state: RpgAppState,
  todayStr = getTodayKey(),
  opts: { forceReroll?: boolean; rng?: () => number } = {}
): { state: RpgAppState; envName: string; handCount: number; error?: string } {
  const rng = opts.rng ?? Math.random;
  const isSameDay = state.daily_draw.date === todayStr;
  if (isSameDay && !opts.forceReroll) {
    const curEnv = getEnvCardById(state.daily_draw.environment_card_id);
    return {
      state,
      envName: curEnv.name,
      handCount: state.daily_draw.hand_card_ids.length,
    };
  }

  const rerollCost = isSameDay && opts.forceReroll && state.daily_draw.rerolls_used >= 1 ? 20 : 0;
  if (rerollCost > 0 && state.shards < rerollCost) {
    return {
      state,
      envName: getEnvCardById(state.daily_draw.environment_card_id).name,
      handCount: state.daily_draw.hand_card_ids.length,
      error: `碎片不足，今日第二次以上重抽需 ${rerollCost} 碎片`,
    };
  }

  const envCandidates = BATTLEFIELD_ENV_CARDS.filter(
    (c) => !isSameDay || c.id !== state.daily_draw.environment_card_id
  );
  const pickedEnv =
    envCandidates[Math.floor(rng() * envCandidates.length)] ?? BATTLEFIELD_ENV_CARDS[0]!;

  const pool = [...STRATEGY_HAND_CARDS];
  const handIds: string[] = [];
  while (handIds.length < 3 && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const chosen = pool.splice(idx, 1)[0];
    if (chosen) handIds.push(chosen.id);
  }

  const next: RpgAppState = {
    ...state,
    shards: state.shards - rerollCost,
    daily_draw: {
      date: todayStr,
      environment_card_id: pickedEnv.id,
      hand_card_ids: handIds,
      used_cards: [],
      rerolls_used: isSameDay ? state.daily_draw.rerolls_used + 1 : 0,
      micro_ritual_done: false,
    },
  };

  return { state: next, envName: pickedEnv.name, handCount: handIds.length };
}

export function completeEnvMicroRitual(
  state: RpgAppState,
  rng: () => number = Math.random
): { state: RpgAppState; drawnCardName: string | null; alreadyDone: boolean } {
  if (state.daily_draw.micro_ritual_done) {
    return { state, drawnCardName: null, alreadyDone: true };
  }
  const available = STRATEGY_HAND_CARDS.filter(
    (c) => !state.daily_draw.hand_card_ids.includes(c.id)
  );
  const bonusCard =
    available.length > 0
      ? available[Math.floor(rng() * available.length)]!
      : STRATEGY_HAND_CARDS[Math.floor(rng() * STRATEGY_HAND_CARDS.length)]!;

  const next: RpgAppState = {
    ...state,
    xp: state.xp + 10,
    starlight: Math.min(9, state.starlight + 1),
    daily_draw: {
      ...state.daily_draw,
      hand_card_ids: [...state.daily_draw.hand_card_ids, bonusCard.id],
      micro_ritual_done: true,
    },
  };
  return { state: next, drawnCardName: bonusCard.name, alreadyDone: false };
}

export function toggleSystemModuleArtifact(
  state: RpgAppState,
  artifactId: string
): { state: RpgAppState; equipped: boolean; artifactName?: string; error?: string } {
  const def = getArtifactById(artifactId);
  if (!def || def.slot !== 'module') {
    return { state, equipped: false, error: '找不到對應的系統神具模組卡' };
  }
  const current = Array.isArray(state.equipped_artifacts.system_modules)
    ? state.equipped_artifacts.system_modules
    : [];
  const isEquipped = current.includes(def.id);
  if (isEquipped) {
    return {
      state: {
        ...state,
        equipped_artifacts: {
          ...state.equipped_artifacts,
          system_modules: current.filter((id) => id !== def.id),
        },
      },
      equipped: false,
      artifactName: def.name,
    };
  }
  const owned = (state.collection[def.collectionId] ?? 0) > 0;
  if (!owned) {
    return {
      state,
      equipped: false,
      error: `尚未獲得【${def.name}】，可透過新手教學、抽卡或消耗 ${def.unlockCostShards} 碎片兌換！`,
    };
  }
  return {
    state: {
      ...state,
      equipped_artifacts: {
        ...state.equipped_artifacts,
        system_modules: Array.from(new Set([...current, def.id])),
      },
    },
    equipped: true,
    artifactName: def.name,
  };
}

export function equipArtifact(
  state: RpgAppState,
  slot: ArtifactEquipSlot,
  artifactId: string | null
): { state: RpgAppState; error?: string } {
  if (slot === 'module') {
    if (!artifactId) return { state };
    const res = toggleSystemModuleArtifact(state, artifactId);
    return { state: res.state, error: res.error };
  }
  if (artifactId === null) {
    return {
      state: {
        ...state,
        equipped_artifacts: {
          ...state.equipped_artifacts,
          [slot === 'weapon' ? 'weapon_id' : 'relic_id']: null,
        },
      },
    };
  }
  const def = getArtifactById(artifactId);
  if (!def || def.slot !== slot) {
    return { state, error: '神器與槽位不符' };
  }
  const owned = (state.collection[def.collectionId] ?? 0) > 0;
  if (!owned) {
    return { state, error: `尚未解鎖【${def.name}】，請先於神器庫消耗 ${def.unlockCostShards} 碎片兌換` };
  }
  return {
    state: {
      ...state,
      equipped_artifacts: {
        ...state.equipped_artifacts,
        [slot === 'weapon' ? 'weapon_id' : 'relic_id']: def.id,
      },
    },
  };
}

export function unlockAndEquipArtifact(
  state: RpgAppState,
  artifactId: string
): { state: RpgAppState; artifactName?: string; error?: string } {
  const def = getArtifactById(artifactId);
  if (!def) return { state, error: '找不到對應神器' };
  const owned = (state.collection[def.collectionId] ?? 0) > 0;
  if (!owned && state.shards < def.unlockCostShards) {
    return { state, error: `碎片不足！兌換【${def.name}】需 ${def.unlockCostShards} 碎片` };
  }
  const currentModules = Array.isArray(state.equipped_artifacts.system_modules)
    ? state.equipped_artifacts.system_modules
    : [];
  const next: RpgAppState = {
    ...state,
    shards: owned ? state.shards : state.shards - def.unlockCostShards,
    collection: owned
      ? state.collection
      : { ...state.collection, [def.collectionId]: 1 },
    equipped_artifacts:
      def.slot === 'module'
        ? {
            ...state.equipped_artifacts,
            system_modules: Array.from(new Set([...currentModules, def.id])),
          }
        : {
            ...state.equipped_artifacts,
            [def.slot === 'weapon' ? 'weapon_id' : 'relic_id']: def.id,
          },
  };
  return { state: next, artifactName: def.name };
}

export function getQuadrantSuggestedCap(state: RpgAppState, quadrant: EisenhowerQuadrant): number {
  if (state.difficultyMode === 'sanctuary' && (quadrant === 'q1' || quadrant === 'q2')) {
    return 1;
  }
  if (quadrant === 'q1') return getFrontlineCap(state);
  return TACTICAL_BOARD_COLS;
}

export function getRowCap(state: RpgAppState, row: QuestSlotRow): number {
  if (row === 'front' || row === 'q1') return getFrontlineCap(state);
  return TACTICAL_BOARD_COLS;
}

export function getRowLabel(row: QuestSlotRow): string {
  if (row === 'q1' || row === 'q2' || row === 'q3' || row === 'q4') {
    const q = getQuadrantDef(row);
    return `${q.code} ${q.tacticalName}`;
  }
  return TACTICAL_BOARD_ROWS.find((r) => r.id === row)?.name ?? '前排攻堅';
}

export function shiftQuestSlot(
  state: RpgAppState,
  questId: string,
  targetRow: QuestSlotRow
): { state: RpgAppState; error?: string; metalPlateBonus?: boolean } {
  const target = state.quests.find((q) => q.id === questId);
  if (!target || target.status === 'done') return { state };

  const isQuadrantTarget = targetRow === 'q1' || targetRow === 'q2' || targetRow === 'q3' || targetRow === 'q4';
  const cap = getRowCap(state, targetRow);
  const occupied = state.quests.filter((q) => {
    if (q.status !== 'active' || q.id === questId) return false;
    return isQuadrantTarget
      ? normalizeQuestQuadrant(q.slotRow) === targetRow
      : normalizeQuestRow(q.slotRow) === targetRow;
  });
  if (occupied.length >= cap) {
    return {
      state,
      error: `【${getRowLabel(targetRow)}】格位已滿（上限 ${cap} 格），請先簽收或移往其他象限！`,
    };
  }

  // DC01-032 光芒刻印金屬板：從前排（Q1/Q2/front）主動斷捨離移往後排（Q3/Q4/back/slipstream）時贈送 +15 碎片降壓
  const prevQuad = normalizeQuestQuadrant(target.slotRow);
  const nextQuad = normalizeQuestQuadrant(targetRow);
  const prevFront = prevQuad === 'q1' || prevQuad === 'q2';
  const movedToSupport = nextQuad === 'q3' || nextQuad === 'q4';
  const hasMetalPlate = state.equipped_artifacts.relic_id === 'DC01-032';
  const metalPlateBonus = hasMetalPlate && prevFront && movedToSupport;

  return {
    state: {
      ...state,
      shards: state.shards + (metalPlateBonus ? 15 : 0),
      quests: state.quests.map((q) => (q.id === questId ? { ...q, slotRow: targetRow } : q)),
    },
    metalPlateBonus,
  };
}

/** Q4 後排歸檔・雜念暫存：主動斷捨離刪除無意義瑣事，立即獲得 +10 ❖ 元素碎片獎勵 */
export function eliminateQ4Quest(
  state: RpgAppState,
  questId: string
): { state: RpgAppState; questTitle: string; elementShardsGain: number; error?: string } {
  const target = state.quests.find((q) => q.id === questId && q.status === 'active');
  if (!target) {
    return { state, questTitle: '', elementShardsGain: 0, error: '找不到要歸檔的任務' };
  }
  const reward = 10;
  return {
    state: {
      ...state,
      quests: state.quests.filter((q) => q.id !== questId),
      omniElementShards: state.omniElementShards + reward,
      active_encounter:
        state.active_encounter?.quest_id === questId ? null : state.active_encounter,
    },
    questTitle: target.title,
    elementShardsGain: reward,
  };
}

// ============================================================================
// 雙能量引擎：💎 元素水晶 & 🔷 精靈法力（離線 1/min · 在線使用程式 2× 速度）
// ============================================================================

export function recoverDualEnergies(
  state: RpgAppState,
  nowMs = Date.now(),
  isOnline = false
): {
  state: RpgAppState;
  crystalGain: number;
  manaGain: number;
  overflowShards: number;
  nextTickInSec: number;
} {
  const intervalMs = isOnline ? ENERGY_ONLINE_INTERVAL_MS : ENERGY_OFFLINE_INTERVAL_MS;
  const lastTick = Number.isFinite(state.lastEnergyTickMs) ? state.lastEnergyTickMs : nowMs;
  const elapsed = Math.max(0, nowMs - lastTick);
  const ticks = Math.floor(elapsed / intervalMs);
  const remainder = elapsed % intervalMs;
  const nextTickInSec = Math.max(1, Math.ceil((intervalMs - remainder) / 1000));

  if (ticks <= 0) {
    return { state, crystalGain: 0, manaGain: 0, overflowShards: 0, nextTickInSec };
  }

  // 太陽神・拉主神被動 ＋ 雙英雄星盤水晶回復加速被動
  const starBonus = computeActiveStarChartBonuses(state);
  const isRaActive =
    state.patronDeityId === 'heliopolis' || state.alliedBannerFactionId === 'star_kingdom';
  const raBonus = isRaActive ? Math.floor(ticks / 4) : 0;
  const starRegenBonus =
    starBonus.crystalRegenPct > 0 ? Math.floor((ticks * starBonus.crystalRegenPct) / 100) : 0;
  const rawCrystals = state.elementalCrystals + ticks + raBonus + starRegenBonus;
  const nextCrystals = Math.min(CRYSTAL_MAX_CAP, rawCrystals);
  const crystalGain = Math.max(0, nextCrystals - state.elementalCrystals);
  const overflow = Math.max(0, rawCrystals - CRYSTAL_MAX_CAP);
  const overflowShards = Math.floor(overflow / CRYSTAL_OVERFLOW_PER_SHARD);

  const nextMana = Math.min(MANA_MAX_CAP, state.gennieMana + ticks);
  const manaGain = Math.max(0, nextMana - state.gennieMana);

  return {
    state: {
      ...state,
      elementalCrystals: nextCrystals,
      gennieMana: nextMana,
      shards: state.shards + overflowShards,
      lastEnergyTickMs: lastTick + ticks * intervalMs,
    },
    crystalGain,
    manaGain,
    overflowShards,
    nextTickInSec,
  };
}

export type CrystalActionType =
  | 'play_hand'
  | 'random_strategy'
  | 'pick_strategy'
  | 'canon_124'
  | 'supreme_fusion';

const CRYSTAL_BASE_COSTS: Readonly<Record<CrystalActionType, number>> = {
  play_hand: 5,
  random_strategy: 5,
  pick_strategy: 8,
  canon_124: 12,
  supreme_fusion: 25,
};

export function getElementCrystalDiscount(state: RpgAppState): number {
  const vals = Object.values(state.elements);
  if (vals.length === 0) return 0;
  const avgAboveOne = Math.max(0, vals.reduce((a, b) => a + b, 0) / vals.length - 1);
  return Math.min(3, Math.floor(avgAboveOne / 2));
}

export function getCrystalActionCost(state: RpgAppState, action: CrystalActionType): number {
  const mode = getDifficultyModeDef(state.difficultyMode);
  if (action === 'play_hand' && mode.freeStrategyHand) return 0;
  const base = CRYSTAL_BASE_COSTS[action];
  const discount = getElementCrystalDiscount(state) + computeActiveStarChartBonuses(state).crystalDiscount;
  return Math.max(2, base - discount);
}

export interface EncounterDifficultyInfo {
  readonly tier: 'light' | 'standard' | 'hard' | 'epic';
  readonly label: string;
  readonly cardCount: number;
  readonly xpMult: number;
  readonly crystalRefund: number;
}

export function getEncounterDifficulty(quest: RpgQuest): EncounterDifficultyInfo {
  if (quest.xp <= 25) {
    return { tier: 'light', label: '輕量微任務', cardCount: 1, xpMult: 1, crystalRefund: 5 };
  }
  if (quest.xp <= 50) {
    return { tier: 'standard', label: '標準特急件', cardCount: 2, xpMult: 1, crystalRefund: 10 };
  }
  if (quest.xp <= 75) {
    return { tier: 'hard', label: '困難攻堅戰', cardCount: 3, xpMult: 1.2, crystalRefund: 16 };
  }
  return { tier: 'epic', label: '史詩 Boss 戰', cardCount: 4, xpMult: 1.5, crystalRefund: 25 };
}

export function getEncounterProgress(enc: ActiveEncounterState): {
  total: number;
  broken: number;
  remaining: number;
  isPerfectClear: boolean;
} {
  const cards = enc.enemy_obstacle_cards?.length
    ? enc.enemy_obstacle_cards
    : [{ ...enc.enemy_obstacle_card, uid: 'legacy-0' }];
  const total = cards.length;
  const broken = cards.filter((c) => Boolean(c.countered_by)).length;
  return {
    total,
    broken,
    remaining: Math.max(0, total - broken),
    isPerfectClear: total > 0 && broken >= total,
  };
}

export function canCompleteEncounter(state: RpgAppState): boolean {
  const enc = state.active_encounter;
  if (!enc) return false;
  const prog = getEncounterProgress(enc);
  if (prog.broken >= 1 || enc.anti_deadlock_immune) return true;
  // 溫柔防死鎖：若玩家同時沒水晶也無法施放任何星盤主動技能，開放簽收避免卡死
  const minCrystal = getCrystalActionCost(state, 'play_hand');
  const activeDeity = getPatronDeityById(state.patronDeityId);
  const canCastLegacySkill = activeDeity.skills.some(
    (s) => state.unlockedStarSkills.includes(s.id) && state.gennieMana >= s.manaCost
  );
  const canCastHeroStarSkill = getActiveEncounterHeroSkills(state).some(
    (s) => state.gennieMana >= s.effectiveManaCost
  );
  return state.elementalCrystals < minCrystal && !canCastLegacySkill && !canCastHeroStarSkill;
}

function breakObstacleCards(
  cards: readonly EncounterObstacleSlot[],
  count: number,
  counterBy: string,
  counterEffect: string,
  preferredIds: readonly EnemyObstacleCard['id'][] = []
): { nextCards: readonly EncounterObstacleSlot[]; brokenNow: number } {
  const mutable = cards.map((c) => ({ ...c }));
  let left = count;
  let brokenNow = 0;

  // 優先擊破克制目標
  if (preferredIds.length > 0) {
    for (const slot of mutable) {
      if (left <= 0) break;
      if (!slot.countered_by && preferredIds.includes(slot.id)) {
        slot.armor_layers = 0;
        slot.countered_by = counterBy;
        slot.counter_effect = counterEffect;
        left -= 1;
        brokenNow += 1;
      }
    }
  }
  // 接著依序擊破其餘未破除敵牌
  for (const slot of mutable) {
    if (left <= 0) break;
    if (!slot.countered_by) {
      slot.armor_layers = 0;
      slot.countered_by = counterBy;
      slot.counter_effect = counterEffect;
      left -= 1;
      brokenNow += 1;
    }
  }

  return { nextCards: mutable, brokenNow };
}

function syncEncounterPrimary(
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

function applyStrategyCardEffect(
  state: RpgAppState,
  enc: ActiveEncounterState,
  cardId: string,
  distractionNote?: string
): { state: RpgAppState; encounter: ActiveEncounterState; message: string } {
  const card = getStrategyCardById(cardId)!;
  const quest = state.quests.find((q) => q.id === enc.quest_id);
  const { nextCards } = breakObstacleCards(
    enc.enemy_obstacle_cards,
    1,
    card.id,
    `${card.name}：${card.realityEffectDesc}`,
    card.countersObstacleIds
  );

  let nextState = state;
  let nextEnc = syncEncounterPrimary(enc, nextCards);
  let message = `🃏 已打出【${card.name}】破除 1 張阻礙牌！`;

  if (card.id === 'DC01-001') {
    nextEnc = { ...nextEnc, focus_shield_active: true };
    message = '⚡ 【標準特派】擊破阻礙並開啟單一任務專注護盾！';
  } else if (card.id === 'DC01-002') {
    nextEnc = { ...nextEnc, bonus_xp: nextEnc.bonus_xp + 10 };
    message = '🗡️ 【零度潛行】無視重甲擊碎敵牌！先寫出最醜初稿即可通過 (+10 XP)';
  } else if (card.id === 'DC01-008' && quest) {
    nextState = {
      ...nextState,
      quests: nextState.quests.map((q) =>
        q.id === quest.id && !q.title.includes('[低耗能版]')
          ? { ...q, title: `${q.title} [低耗能版]` }
          : q
      ),
    };
    message = '🔄 【協議覆寫】已破除阻礙並無痛降維為低耗能微版，完成仍享 100% 獎勵！';
  } else if (card.id === 'DC01-009' && quest) {
    const shifted = {
      ...nextState,
      quests: nextState.quests.map((q) =>
        q.id === quest.id ? { ...q, slotRow: 'back' as const } : q
      ),
    };
    const micro = addQuest(shifted, {
      title: `⚡ 5分鐘前哨：${quest.title.slice(0, 18)}`,
      description: '由【時空通關令】自動拆解生成的 5 分鐘極速啟動微任務',
      xp: 25,
      slotRow: 'front',
      domain: quest.domain ?? 'olympus',
      deliverNow: false,
    });
    nextState = micro.state;
    message = '🎫 【時空通關令】破除阻礙、原任務退回後排，已生成「5 分鐘前哨微任務」！';
  } else if (card.id === 'DC01-010') {
    const cleanNote = (distractionNote ?? '').trim() || '專注期間攔截的突發雜念（全息誘餌暫存）';
    const captured = captureSpark(nextState, `[全息殘影攔截] ${cleanNote}`);
    nextState = captured.state;
    nextEnc = { ...nextEnc, focus_shield_active: true };
    message = '🪞 【水星全息殘影】擊破干擾並將雜念轉存熵減收件匣！';
  } else if (card.id === 'TK01-007') {
    nextEnc = { ...nextEnc, quick_draw_active: true };
    message = '⚔️ 【劍氣拔刀】擊破敵牌並啟動 120 秒極速拔刀倒數 (+15 XP)！';
  } else if (card.id === 'OM01-011' && quest) {
    nextEnc = { ...nextEnc, anchored_double_reward: true };
    nextState = {
      ...nextState,
      quests: nextState.quests.map((q) =>
        q.id === quest.id ? { ...q, anchoredDouble: true, sealImmune: true } : q
      ),
    };
    message = '⚓ 【時空錨定】破除阻礙並鎖定為絕對承諾，完成享 2× 星輝與 XP！';
  }

  return { state: nextState, encounter: nextEnc, message };
}

export function engageQuestEncounter(
  state: RpgAppState,
  questId: string,
  slotLabel = 'q1_0'
): { state: RpgAppState; encounter: ActiveEncounterState | null } {
  const quest = state.quests.find((q) => q.id === questId && q.status === 'active');
  if (!quest) return { state, encounter: null };

  const quadrant = normalizeQuestQuadrant(quest.slotRow);
  const qDef = getQuadrantDef(quadrant);
  const diff = getEncounterDifficulty(quest);
  const diffMode = getDifficultyModeDef(state.difficultyMode);
  const antiDeadlock = quest.sealImmune || quest.sealCount >= 2;
  const rawTargetCount = Math.min(4, diff.cardCount + diffMode.extraEnemyCards);
  const targetCount = antiDeadlock ? Math.max(1, Math.ceil(rawTargetCount / 2)) : rawTargetCount;

  // 破局遠征／創世試煉：若 Q3（緊急不重要）累積 >= 2 件，系統提高打出【訊號干擾雜訊】機率
  const activeQ3Count = state.quests.filter(
    (q) => q.status === 'active' && normalizeQuestQuadrant(q.slotRow) === 'q3'
  ).length;
  const q3NoisePressure =
    (state.difficultyMode === 'expedition' || state.difficultyMode === 'genesis') &&
    activeQ3Count >= 2;

  // 主阻礙牌依任務特徵與四象限決定
  let primary: EnemyObstacleCard;
  if (quest.sealCount > 0) {
    primary = ENEMY_OBSTACLE_CARDS.find((o) => o.id === 'obs-styx-gravity')!;
  } else if (quadrant === 'q3' || q3NoisePressure) {
    primary = ENEMY_OBSTACLE_CARDS.find((o) => o.id === 'obs-noise')!;
  } else if (quest.xp >= 75 || quest.steps.length >= 3) {
    primary = ENEMY_OBSTACLE_CARDS.find((o) => o.id === 'obs-overload')!;
  } else if (quest.reminder || quest.calendar) {
    primary = ENEMY_OBSTACLE_CARDS.find((o) => o.id === 'obs-noise')!;
  } else {
    primary = ENEMY_OBSTACLE_CARDS.find((o) => o.id === 'obs-perfectionism')!;
  }

  // 依難度組合 1～4 張敵方阻礙牌（史詩難度第 4 張為領主壓迫牌）
  const deckPool: EnemyObstacleCard[] = [primary];
  for (const candidate of ENEMY_OBSTACLE_CARDS) {
    if (deckPool.length >= (diff.tier === 'epic' ? Math.max(1, targetCount - 1) : targetCount)) break;
    if (candidate.id !== primary.id) deckPool.push(candidate);
  }
  if (diff.tier === 'epic' && deckPool.length < targetCount) {
    deckPool.push(BOSS_OBSTACLE_CARD);
  }

  const starBonus = computeActiveStarChartBonuses(state);
  const enemySlots: EncounterObstacleSlot[] = deckPool.map((obs, idx) => {
    const autoBroken = antiDeadlock && idx === 0;
    const shreddedArmor = autoBroken ? 0 : Math.max(0, obs.armorLayers - starBonus.startArmorShred);
    return {
      uid: `obs-${idx}-${obs.id}`,
      id: obs.id,
      name: obs.name,
      glyph: obs.glyph,
      effect: autoBroken ? '已觸發防死鎖免疫：阻礙護甲自動歸零，0 費微啟動！' : obs.effect,
      armor_layers: shreddedArmor,
      is_boss: obs.isBoss,
      countered_by: autoBroken ? 'ANTI-DEADLOCK' : null,
      counter_effect: autoBroken ? '連續封緘保護自動破除摩擦力' : undefined,
    };
  });

  const hasAegisShield = state.equipped_artifacts.weapon_id === 'DC01-013';
  const hasHourglass = state.equipped_artifacts.weapon_id === 'OM01-002';
  const firstSlot = enemySlots[0]!;

  const encounter: ActiveEncounterState = {
    quest_id: quest.id,
    quest_slot: slotLabel,
    quadrant,
    q3_noise_pressure: q3NoisePressure,
    difficulty_label: `${qDef.code} ${diff.label}`,
    difficulty_xp_mult: diff.xpMult,
    crystal_refund: diff.crystalRefund,
    enemy_obstacle_card: {
      id: firstSlot.id,
      name: firstSlot.name,
      glyph: firstSlot.glyph,
      effect: firstSlot.effect,
      armor_layers: firstSlot.armor_layers,
      countered_by: firstSlot.countered_by,
      counter_effect: firstSlot.counter_effect,
    },
    enemy_obstacle_cards: enemySlots,
    summoned_allies: [],
    casted_skills: [],
    bonus_xp: (hasHourglass ? 15 : 0) + starBonus.encounterBonusXp,
    overdrive_1_5x: false,
    quick_draw_active: false,
    quick_draw_claimed: false,
    anchored_double_reward: Boolean(quest.anchoredDouble),
    focus_shield_active: hasAegisShield || starBonus.startFocusShield,
    anti_deadlock_immune: antiDeadlock,
  };

  return {
    state: {
      ...state,
      active_encounter: encounter,
    },
    encounter,
  };
}

export function closeActiveEncounter(state: RpgAppState): RpgAppState {
  if (!state.active_encounter) return state;
  return { ...state, active_encounter: null };
}

export function playStrategyCardInEncounter(
  state: RpgAppState,
  cardId: string,
  distractionNote?: string
): { state: RpgAppState; message: string; crystalCost?: number; manaCost?: number; error?: string } {
  const enc = state.active_encounter;
  if (!enc) return { state, message: '', error: '目前沒有進行中的任務遭遇戰' };
  if (!state.daily_draw.hand_card_ids.includes(cardId)) {
    return { state, message: '', error: '此策略牌不在今日手牌中' };
  }
  if (state.daily_draw.used_cards.includes(cardId)) {
    return { state, message: '', error: '這張策略牌今日已使用過囉' };
  }

  const card = getStrategyCardById(cardId);
  if (!card) return { state, message: '', error: '找不到此策略牌定義' };

  const quest = state.quests.find((q) => q.id === enc.quest_id);
  const quadrant = enc.quadrant ?? normalizeQuestQuadrant(quest?.slotRow);
  const diffMode = getDifficultyModeDef(state.difficultyMode);

  // Q3 後排委派・干擾攔截：可用 1 💧 法力快速壓縮處理（聖域模式則為 0 💧 / 0 💎）
  const useQ3FastMana = !diffMode.freeStrategyHand && quadrant === 'q3' && state.gennieMana >= 1;
  const crystalCost = useQ3FastMana ? 0 : getCrystalActionCost(state, 'play_hand');
  const manaCost = useQ3FastMana ? 1 : 0;

  if (state.elementalCrystals < crystalCost) {
    return {
      state,
      message: '',
      error: `💎 元素水晶不足！出牌需 ${crystalCost} 💎（目前 ${state.elementalCrystals} 💎，在線使用程式每 30 秒回 +1 💎）`,
    };
  }

  const deducted: RpgAppState = {
    ...state,
    elementalCrystals: state.elementalCrystals - crystalCost,
    gennieMana: Math.max(0, state.gennieMana - manaCost),
    daily_draw: {
      ...state.daily_draw,
      used_cards: [...state.daily_draw.used_cards, cardId],
    },
  };

  const applied = applyStrategyCardEffect(deducted, enc, cardId, distractionNote);
  const costLabel = diffMode.freeStrategyHand
    ? '聖域免耗 0💧'
    : useQ3FastMana
      ? 'Q3 快速壓縮 -1 💧'
      : `-${crystalCost} 💎`;
  return {
    state: {
      ...applied.state,
      active_encounter: applied.encounter,
    },
    message: `${applied.message} (${costLabel})`,
    crystalCost,
    manaCost,
  };
}

export function summonOmniCardWithCrystals(
  state: RpgAppState,
  mode: 'random_strategy' | 'pick_strategy' | 'canon_124' | 'supreme_fusion',
  opts: { strategyCardId?: string; distractionNote?: string; rng?: () => number } = {}
): { state: RpgAppState; message: string; summonedName?: string; crystalCost?: number; error?: string } {
  const enc = state.active_encounter;
  if (!enc) return { state, message: '', error: '請先進入任務遭遇戰再召喚萬能卡牌！' };
  const rng = opts.rng ?? Math.random;
  const cost = getCrystalActionCost(state, mode);
  if (state.elementalCrystals < cost) {
    return {
      state,
      message: '',
      error: `💎 元素水晶不足！本次召喚需 ${cost} 💎（目前 ${state.elementalCrystals} 💎）`,
    };
  }

  const quest = state.quests.find((q) => q.id === enc.quest_id);
  const questDomain: PatronFactionId = quest?.domain ?? state.patronDeityId;
  let nextState: RpgAppState = {
    ...state,
    elementalCrystals: state.elementalCrystals - cost,
  };

  if (mode === 'random_strategy' || mode === 'pick_strategy') {
    const picked =
      mode === 'pick_strategy' && opts.strategyCardId
        ? getStrategyCardById(opts.strategyCardId)
        : STRATEGY_HAND_CARDS[Math.floor(rng() * STRATEGY_HAND_CARDS.length)]!;
    if (!picked) return { state, message: '', error: '找不到指定的萬能策略卡' };

    const applied = applyStrategyCardEffect(nextState, enc, picked.id, opts.distractionNote);
    const nextEnc: ActiveEncounterState = {
      ...applied.encounter,
      summoned_allies: [
        ...applied.encounter.summoned_allies,
        {
          id: picked.id,
          name: picked.name,
          glyph: picked.glyph,
          rarity: picked.rarity,
          note: picked.realityActionLabel,
          source: 'crystal_summon',
        },
      ],
    };
    return {
      state: { ...applied.state, active_encounter: nextEnc },
      message: `💎 消耗 ${cost} 水晶召喚【${picked.name}】！${applied.message}`,
      summonedName: picked.name,
      crystalCost: cost,
    };
  }

  if (mode === 'canon_124') {
    const domainPool = CANON_SUMMON_ALLIES.filter((a) => a.tier === 'ally' && a.domain === questDomain);
    const pool = domainPool.length > 0 ? domainPool : CANON_SUMMON_ALLIES.filter((a) => a.tier === 'ally');
    const ally = pool[Math.floor(rng() * pool.length)]!;
    const { nextCards, brokenNow } = breakObstacleCards(
      enc.enemy_obstacle_cards,
      ally.breakCount,
      ally.id,
      `正典援軍【${ally.name}】破除阻礙`
    );
    let nextEnc = syncEncounterPrimary(enc, nextCards);
    nextEnc = {
      ...nextEnc,
      bonus_xp: nextEnc.bonus_xp + 15,
      focus_shield_active: nextEnc.focus_shield_active || ally.id === 'DC01-012' || ally.id === 'TK01-006',
      summoned_allies: [
        ...nextEnc.summoned_allies,
        {
          id: ally.id,
          name: ally.name,
          glyph: ally.glyph,
          rarity: ally.rarity,
          note: ally.effectNote,
          source: 'crystal_summon',
        },
      ],
    };
    nextState = {
      ...nextState,
      gennieMana: Math.min(MANA_MAX_CAP, nextState.gennieMana + (ally.id === 'EG01-005' ? 10 : 0)),
      elementalCrystals: Math.min(CRYSTAL_MAX_CAP, nextState.elementalCrystals + (ally.id === 'NS01-004' ? 4 : 0)),
      soulEnergy: Math.min(9, nextState.soulEnergy + (ally.id === 'EG01-004' ? 1 : 0)),
      domainCompletions: {
        ...nextState.domainCompletions,
        [ally.domain]: (nextState.domainCompletions[ally.domain] ?? 0) + 1,
      },
      active_encounter: nextEnc,
    };
    return {
      state: nextState,
      message: `🌟 消耗 ${cost} 💎 召喚正典援軍【${ally.id} ${ally.name}】！擊破 ${brokenNow} 張敵牌並充能神域同調！`,
      summonedName: ally.name,
      crystalCost: cost,
    };
  }

  // supreme_fusion (25 💎 清全場 + 1.5x 獎勵超頻)
  const supremePool = CANON_SUMMON_ALLIES.filter((a) => a.tier === 'supreme');
  const legend = supremePool[Math.floor(rng() * supremePool.length)]!;
  const { nextCards } = breakObstacleCards(
    enc.enemy_obstacle_cards,
    99,
    legend.id,
    `超維必殺【${legend.name}】清場破局！`
  );
  let nextEnc = syncEncounterPrimary(enc, nextCards);
  nextEnc = {
    ...nextEnc,
    overdrive_1_5x: true,
    focus_shield_active: true,
    summoned_allies: [
      ...nextEnc.summoned_allies,
      {
        id: legend.id,
        name: legend.name,
        glyph: legend.glyph,
        rarity: legend.rarity,
        note: legend.effectNote,
        source: 'crystal_summon',
      },
    ],
  };
  return {
    state: { ...nextState, active_encounter: nextEnc },
    message: `👑 消耗 ${cost} 💎 降臨超維傳說【${legend.id} ${legend.name}】！全場阻礙清零並賦予 1.5× 完成獎勵！`,
    summonedName: legend.name,
    crystalCost: cost,
  };
}

// ============================================================================
// 四大陣營主神切換・星盤技能解鎖・萬能精靈扣法力施法 (🔷 Gennie Mana)
// ============================================================================

export function selectPatronDeity(
  state: RpgAppState,
  deityId: PatronFactionId
): { state: RpgAppState; deityName: string } {
  const deity = getPatronDeityById(deityId);
  const tier1Id = deity.skills[0]?.id;
  const unlocked =
    tier1Id && !state.unlockedStarSkills.includes(tier1Id)
      ? [...state.unlockedStarSkills, tier1Id]
      : state.unlockedStarSkills;
  return {
    state: {
      ...state,
      patronDeityId: deity.id,
      unlockedStarSkills: unlocked,
    },
    deityName: deity.name,
  };
}

export function unlockPatronStarSkill(
  state: RpgAppState,
  skillId: string
): { state: RpgAppState; skillName?: string; error?: string } {
  const found = getPatronSkillById(skillId);
  if (!found) return { state, error: '找不到對應星盤技能節點' };
  const { skill } = found;
  if (state.unlockedStarSkills.includes(skill.id)) {
    return { state, error: `星盤技能【${skill.name}】已經點亮解鎖囉！` };
  }
  if (skill.requiresSkillId && !state.unlockedStarSkills.includes(skill.requiresSkillId)) {
    const req = getPatronSkillById(skill.requiresSkillId)?.skill.name ?? '前置星點';
    return { state, error: `請先點亮前置星點【${req}】再解鎖【${skill.name}】` };
  }
  if (state.shards < skill.unlockCostShards) {
    return { state, error: `原初碎片不足！點亮【${skill.name}】需 ${skill.unlockCostShards} ✦ 碎片` };
  }
  return {
    state: {
      ...state,
      shards: state.shards - skill.unlockCostShards,
      unlockedStarSkills: [...state.unlockedStarSkills, skill.id],
    },
    skillName: skill.name,
  };
}

export function castPatronSkillInEncounter(
  state: RpgAppState,
  skillId: string,
  rng: () => number = Math.random
): { state: RpgAppState; message: string; manaCost?: number; error?: string } {
  const enc = state.active_encounter;
  if (!enc) return { state, message: '', error: '請先進入任務遭遇戰，再讓萬能精靈施放主神技能！' };
  const found = getPatronSkillById(skillId);
  if (!found) return { state, message: '', error: '找不到此主神星盤技能' };
  const { deity, skill } = found;
  if (deity.id !== state.patronDeityId) {
    return { state, message: '', error: `請先於主神星盤切換至【${deity.name}】陣營再施放此技能！` };
  }
  if (!state.unlockedStarSkills.includes(skill.id)) {
    return { state, message: '', error: `請先開啟星盤點亮解鎖【${skill.name}】！` };
  }
  if (state.gennieMana < skill.manaCost) {
    return {
      state,
      message: '',
      error: `🔷 精靈法力不足！施放【${skill.name}】需 ${skill.manaCost} 🔷（目前 ${state.gennieMana} 🔷）`,
    };
  }

  let nextState: RpgAppState = {
    ...state,
    gennieMana: state.gennieMana - skill.manaCost,
  };
  let nextEnc = enc;
  let effectMsg = '';

  const applyBreak = (count: number) => {
    const { nextCards } = breakObstacleCards(
      nextEnc.enemy_obstacle_cards,
      count,
      skill.id,
      `萬能精靈施放【${deity.name}・${skill.name}】`
    );
    nextEnc = syncEncounterPrimary(nextEnc, nextCards);
  };

  switch (skill.effectType) {
    case 'break1_xp15':
      applyBreak(1);
      nextEnc = { ...nextEnc, bonus_xp: nextEnc.bonus_xp + 15 };
      effectMsg = '天雷擊破 1 張敵牌，本場額外 +15 XP！';
      break;
    case 'shield_shatter_armor':
      applyBreak(1);
      nextEnc = syncEncounterPrimary(
        { ...nextEnc, focus_shield_active: true },
        nextEnc.enemy_obstacle_cards.map((c) => ({ ...c, armor_layers: 0 }))
      );
      effectMsg = '展開埃癸斯天盾並粉碎全場敵牌護甲！';
      break;
    case 'break2_refund_crystal10':
      applyBreak(2);
      nextState = {
        ...nextState,
        elementalCrystals: Math.min(CRYSTAL_MAX_CAP, nextState.elementalCrystals + 10),
      };
      effectMsg = '天罰擊破 2 張敵牌，並回充 +10 💎 元素水晶！';
      break;
    case 'break1_draw_hand': {
      applyBreak(1);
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
        effectMsg = `洞察擊破 1 張敵牌，並補抽策略手牌【${extra.name}】！`;
      } else {
        effectMsg = '雙鴉洞察擊破 1 張敵方阻礙牌！';
      }
      break;
    }
    case 'boost_xp25_shatter':
      applyBreak(1);
      nextEnc = syncEncounterPrimary(
        { ...nextEnc, bonus_xp: nextEnc.bonus_xp + 25 },
        nextEnc.enemy_obstacle_cards.map((c) => ({ ...c, armor_layers: 0 }))
      );
      effectMsg = '瓦爾哈拉戰嚎破除重甲並賦予 +25 XP！';
      break;
    case 'break3_soul1':
      applyBreak(3);
      nextState = { ...nextState, soulEnergy: Math.min(9, nextState.soulEnergy + 1) };
      effectMsg = '諸神黃昏一口氣擊碎 3 張阻礙牌並獲 +1 ◈ 魂能！';
      break;
    case 'break1_crystal12':
      applyBreak(1);
      nextState = {
        ...nextState,
        elementalCrystals: Math.min(CRYSTAL_MAX_CAP, nextState.elementalCrystals + 12),
      };
      effectMsg = '熾陽淨化 1 張阻礙並湧現 +12 💎 元素水晶！';
      break;
    case 'break1_starlight1_unseal':
      applyBreak(1);
      nextState = {
        ...nextState,
        starlight: Math.min(9, nextState.starlight + 1),
        quests: nextState.quests.map((q) =>
          q.id === enc.quest_id ? { ...q, sealCount: 0, sealImmune: true } : q
        ),
      };
      effectMsg = '瑪阿特校準破除阻礙、解除封緘並獲 +1 ✦ 星輝！';
      break;
    case 'clear_all_shards20':
      applyBreak(99);
      nextState = { ...nextState, shards: nextState.shards + 20 };
      effectMsg = '雙日耀斑焚盡全場敵牌，額外獲贈 +20 ✦ 碎片！';
      break;
    case 'break1_quickdraw':
      applyBreak(1);
      nextEnc = { ...nextEnc, quick_draw_active: true };
      effectMsg = '天叢雲一閃擊破敵牌，開啟 120 秒極速拔刀儀！';
      break;
    case 'break2_shield_cleanse':
      applyBreak(2);
      nextEnc = { ...nextEnc, focus_shield_active: true };
      effectMsg = '八咫鏡映照擊破 2 張敵牌並展開清心結界護盾！';
      break;
    case 'clear_all_overdrive':
      applyBreak(99);
      nextEnc = { ...nextEnc, overdrive_1_5x: true, anchored_double_reward: true };
      effectMsg = '天岩戶開門清光全場阻礙，賦予 1.5× XP 與 2× 星輝！';
      break;
  }

  nextEnc = {
    ...nextEnc,
    casted_skills: [...nextEnc.casted_skills, skill.id],
    summoned_allies: [
      ...nextEnc.summoned_allies,
      {
        id: skill.id,
        name: `${deity.name}・${skill.name}`,
        glyph: skill.glyph,
        rarity: `T${skill.tier}`,
        note: effectMsg,
        source: 'patron_skill',
      },
    ],
  };

  return {
    state: { ...nextState, active_encounter: nextEnc },
    message: `🔷 萬能精靈施放【${skill.name}】(-${skill.manaCost} 法力)：${effectMsg}`,
    manaCost: skill.manaCost,
  };
}

export function claimQuickDrawBlade(state: RpgAppState): { state: RpgAppState; claimed: boolean } {
  const enc = state.active_encounter;
  if (!enc || !enc.quick_draw_active || enc.quick_draw_claimed) {
    return { state, claimed: false };
  }
  return {
    state: {
      ...state,
      xp: state.xp + 15,
      shards: state.shards + 10,
      gennieXp: state.gennieXp + 10,
      active_encounter: {
        ...enc,
        quick_draw_claimed: true,
        bonus_xp: enc.bonus_xp + 15,
      },
    },
    claimed: true,
  };
}

export function completeActiveEncounter(
  state: RpgAppState,
  todayStr = getTodayKey(),
  rng: () => number = Math.random
): {
  state: RpgAppState;
  xpGain: number;
  starlightGain: number;
  soulGain: number;
  crystalRefund: number;
  manaRefund: number;
  perfectClear: boolean;
  bonusCardName: string | null;
  starlightMilestone: boolean;
  domainSyncUnlocked: boolean;
} {
  const enc = state.active_encounter;
  if (!enc) {
    return {
      state,
      xpGain: 0,
      starlightGain: 0,
      soulGain: 0,
      crystalRefund: 0,
      manaRefund: 0,
      perfectClear: false,
      bonusCardName: null,
      starlightMilestone: false,
      domainSyncUnlocked: false,
    };
  }

  const quest = state.quests.find((q) => q.id === enc.quest_id);
  if (!quest || quest.status === 'done') {
    return {
      state: { ...state, active_encounter: null },
      xpGain: 0,
      starlightGain: 0,
      soulGain: 0,
      crystalRefund: 0,
      manaRefund: 0,
      perfectClear: false,
      bonusCardName: null,
      starlightMilestone: false,
      domainSyncUnlocked: false,
    };
  }

  const env = getEnvCardById(state.daily_draw.environment_card_id);
  const progress = getEncounterProgress(enc);
  const perfectClear = progress.isPerfectClear;
  const deliveredRes = deliverQuest(state, quest.id, todayStr);
  let next = deliveredRes.state;

  // 計算難度倍率、環境卡、陣營主神被動、符文超載、完美破局與時空錨定額外增益
  let extraXp = enc.bonus_xp;
  if (enc.difficulty_xp_mult > 1) {
    extraXp += Math.round(quest.xp * (enc.difficulty_xp_mult - 1));
  }
  if (perfectClear) {
    extraXp += Math.round(quest.xp * 0.2); // 完美破局 +20% XP
  }
  if (enc.overdrive_1_5x) {
    extraXp += Math.round(quest.xp * 0.5); // 超維必殺／開門 1.5x
  }
  if (env.highIntensityXpMult && quest.xp >= 75) {
    extraXp += Math.round(quest.xp * (env.highIntensityXpMult - 1));
  }
  if (env.wisdomBonusXp && quest.domain === 'heliopolis') {
    extraXp += env.wisdomBonusXp;
  }
  // 四大陣營主神（含血誓同盟化身）被動加成
  const allyId = state.alliedBannerFactionId;
  if ((state.patronDeityId === 'olympus' || allyId === 'order') && normalizeQuestRow(quest.slotRow) === 'front') {
    extraXp += Math.round(quest.xp * 0.15);
  } else if ((state.patronDeityId === 'valhalla' || allyId === 'valhalla') && quest.xp >= 75) {
    extraXp += Math.round(quest.xp * 0.2);
  } else if ((state.patronDeityId === 'heliopolis' || allyId === 'star_kingdom') && quest.domain === 'heliopolis') {
    extraXp += 20;
  } else if ((state.patronDeityId === 'takamagahara' || allyId === 'takamagahara') && quest.domain === 'takamagahara') {
    extraXp += Math.round(quest.xp * 0.25);
  }

  if (state.overloadLevel > 0) {
    extraXp += Math.round(quest.xp * (state.overloadLevel * 0.15));
  }
  if (enc.anchored_double_reward || quest.anchoredDouble) {
    extraXp += quest.xp;
  }

  // 星輝、魂能與雙能量返還
  const isFirstToday = (state.dailyLog[todayStr]?.quests ?? 0) === 0;
  let starlightGain = enc.anchored_double_reward || quest.anchoredDouble ? 2 : 1;
  if (quest.xp >= 75) starlightGain += 1;
  if (env.firstQuestHaste && isFirstToday) starlightGain += 1;
  const soulGain = (quest.sealCount > 0 || quest.sealImmune ? 2 : 0) + (quest.xp > 75 && perfectClear ? 1 : 0);

  const prevStar = state.starlight;
  const nextStar = Math.min(9, prevStar + starlightGain);
  const starlightMilestone = Math.floor(nextStar / 3) > Math.floor(prevStar / 3);

  // 神域維度同調追蹤（EG01-015 星軌校準羅盤額外雙神域充能）
  const domain: QuestDomain = quest.domain ?? 'olympus';
  const prevDomains = state.domainCompletions;
  const nextDomains: Record<QuestDomain, number> = {
    ...prevDomains,
    [domain]: (prevDomains[domain] ?? 0) + 1,
  };
  const hasCompass = state.equipped_artifacts.relic_id === 'EG01-015';
  if (hasCompass) {
    const weakestDomain = (['olympus', 'valhalla', 'heliopolis', 'takamagahara'] as const).reduce(
      (min, d) => (nextDomains[d] < nextDomains[min] ? d : min),
      'olympus' as QuestDomain
    );
    nextDomains[weakestDomain] += 1;
  }
  const prevSynced = Object.values(prevDomains).every((v) => v > 0);
  const nextSynced = Object.values(nextDomains).every((v) => v > 0);
  const domainSyncUnlocked = !prevSynced && nextSynced;
  if (domainSyncUnlocked) extraXp += 80;

  // 完成前排任務或達成「完美破局」自動補給 +1 張策略手牌（上限 5 張）
  let bonusCardName: string | null = null;
  let nextHandIds = [...next.daily_draw.hand_card_ids];
  if ((perfectClear || normalizeQuestRow(quest.slotRow) === 'front') && nextHandIds.length < 5) {
    const unusedPool = STRATEGY_HAND_CARDS.filter((c) => !nextHandIds.includes(c.id));
    if (unusedPool.length > 0) {
      const bonus = unusedPool[Math.floor(rng() * unusedPool.length)]!;
      nextHandIds.push(bonus.id);
      bonusCardName = bonus.name;
    }
  }

  const crystalRefund = enc.crystal_refund ?? 10;
  const manaRefund = perfectClear ? 15 : 10;
  const diffMode = getDifficultyModeDef(state.difficultyMode);
  if (diffMode.rewardMult !== 1) {
    extraXp += Math.round(quest.xp * (diffMode.rewardMult - 1));
  }
  const extraProg = computeProgressionShardRewards(state, extraXp);
  const bonusElemShards = extraProg.elementShards + (perfectClear ? 5 : 0);
  const rawBonusStarShards = extraProg.starShards + (perfectClear ? 4 : 1);
  const bonusStarShards = diffMode.id === 'genesis' ? rawBonusStarShards * 2 : rawBonusStarShards;

  const extraShards =
    (starlightMilestone ? 25 : 0) +
    (env.firstQuestHaste && isFirstToday ? 25 : 0) +
    (enc.anchored_double_reward ? quest.shards : 0);

  next = {
    ...next,
    xp: next.xp + extraXp,
    shards: next.shards + extraShards,
    omniElementShards: next.omniElementShards + bonusElemShards,
    starChartShards: next.starChartShards + bonusStarShards,
    idleDomains: {
      ...next.idleDomains,
      energy: next.idleDomains.energy + (perfectClear ? 30 : 10),
    },
    starlight: nextStar,
    soulEnergy: Math.min(9, next.soulEnergy + soulGain),
    elementalCrystals: Math.min(CRYSTAL_MAX_CAP, next.elementalCrystals + crystalRefund),
    gennieMana: Math.min(MANA_MAX_CAP, next.gennieMana + manaRefund),
    domainCompletions: nextDomains,
    elements: hasCompass ? chargeElements(next.elements, ['omni_coord', 'omni_evolve'], 1) : next.elements,
    daily_draw: {
      ...next.daily_draw,
      hand_card_ids: nextHandIds,
    },
    active_encounter: null,
  };

  return {
    state: next,
    xpGain: quest.xp + extraXp,
    starlightGain,
    soulGain,
    crystalRefund,
    manaRefund,
    perfectClear,
    bonusCardName,
    starlightMilestone,
    domainSyncUnlocked,
  };
}


export function rollbackProcrastinatedQuest(
  state: RpgAppState,
  questId: string
): { state: RpgAppState; ok: boolean; error?: string } {
  if (state.equipped_artifacts.weapon_id !== 'OM01-002') {
    return { state, ok: false, error: '需裝備武器／聖物【時間沙漏：熵增逆轉儀】才可發動時間回滾！' };
  }
  const target = state.quests.find((q) => q.id === questId && q.status === 'active');
  if (!target) return { state, ok: false, error: '找不到對應進行中任務' };

  return {
    state: {
      ...state,
      xp: state.xp + 10,
      quests: state.quests.map((q) =>
        q.id === questId
          ? {
              ...q,
              title: q.title.startsWith('⏳ [0費5分]') ? q.title : `⏳ [0費5分] ${q.title}`,
              sealCount: 0,
              sealImmune: true,
              createdAtMs: Date.now(),
            }
          : q
      ),
    },
    ok: true,
  };
}

export function useNeedleBreakAllStyxOaths(
  state: RpgAppState
): { state: RpgAppState; revivedCount: number; error?: string } {
  if (state.equipped_artifacts.weapon_id !== 'DC01-007') {
    return { state, revivedCount: 0, error: '需裝備武器【純銀羽翼刺針手杖】才可一鍵破緘！' };
  }
  const styxCount = state.oaths.filter((o) => o.status === 'styx').length;
  if (styxCount === 0) {
    return { state, revivedCount: 0 };
  }
  return {
    state: {
      ...state,
      soulEnergy: Math.min(9, state.soulEnergy + 1),
      oaths: state.oaths.map((o) =>
        o.status === 'styx' ? { ...o, status: 'active' as const, restartedFromStyx: true } : o
      ),
    },
    revivedCount: styxCount,
  };
}

export function setRuneOverload(state: RpgAppState, level: 0 | 1 | 2): RpgAppState {
  return { ...state, overloadLevel: level };
}

export interface DomainSyncStatus {
  readonly count: number;
  readonly isSynchronized4: boolean;
  readonly items: readonly {
    readonly id: QuestDomain;
    readonly name: string;
    readonly area: string;
    readonly glyph: string;
    readonly doneCount: number;
    readonly lit: boolean;
  }[];
}

export function computeDomainSync(state: RpgAppState): DomainSyncStatus {
  const items = QUEST_DOMAINS.map((d) => {
    const doneCount = state.domainCompletions[d.id] ?? 0;
    return {
      id: d.id,
      name: d.name,
      area: d.area,
      glyph: d.glyph,
      doneCount,
      lit: doneCount > 0,
    };
  });
  const count = items.filter((i) => i.lit).length;
  return { count, isSynchronized4: count === 4, items };
}

export interface MorningRadarResult {
  readonly enabled: boolean;
  readonly hardest: RpgQuest | null;
  readonly easiest: RpgQuest | null;
}

export function computeMorningRadar(state: RpgAppState): MorningRadarResult {
  const enabled = state.equipped_artifacts.relic_id === 'DC01-033';
  const active = state.quests.filter((q) => q.status === 'active');
  if (!enabled || active.length === 0) {
    return { enabled, hardest: null, easiest: null };
  }
  const sorted = [...active].sort((a, b) => b.xp - a.xp);
  return {
    enabled: true,
    hardest: sorted[0] ?? null,
    easiest: sorted[sorted.length - 1] ?? null,
  };
}

export interface MaatBalanceStatus {
  readonly workCount: number;
  readonly restoreCount: number;
  readonly balanced: boolean;
  readonly frontXpLoad: number;
  readonly overloaded: boolean;
}

export function computeMaatBalance(state: RpgAppState, todayStr = getTodayKey()): MaatBalanceStatus {
  const log = state.dailyLog[todayStr];
  const workCount = log?.quests ?? 0;
  const restoreCount = (log?.habits ?? 0) + (log?.chronicles ?? 0) + (log?.pomodoros ?? 0);
  const balanced = workCount > 0 && restoreCount > 0 && Math.abs(workCount - restoreCount) <= 1;
  const frontXpLoad = state.quests
    .filter((q) => q.status === 'active' && normalizeQuestRow(q.slotRow) === 'front')
    .reduce((sum, q) => sum + q.xp, 0);
  return {
    workCount,
    restoreCount,
    balanced,
    frontXpLoad,
    overloaded: state.sideboardMode === 'holiday' ? false : frontXpLoad > 300,
  };
}

// ============================================================================
// 雙神合體週期專案（Dual-Deity Fusion）＋ 平日/假日備牌系統（Sideboard）
// ============================================================================

export type SideboardMode = 'workday' | 'holiday';

export interface DualDeityFusionPreset {
  readonly id: string;
  readonly name: string;
  readonly glyph: string;
  readonly trackALabel: string;
  readonly trackADomain: QuestDomain;
  readonly trackBLabel: string;
  readonly trackBDomain: QuestDomain;
  readonly targetDays: number;
  readonly rewardXp: number;
  readonly rewardShards: number;
}

export const DUAL_FUSION_PRESETS: readonly DualDeityFusionPreset[] = [
  {
    id: 'fusion-hermes-athena',
    name: '光速神盾·赫爾墨斯＆雅典娜',
    glyph: '⚡🛡️',
    trackALabel: '核心特急件推進',
    trackADomain: 'olympus',
    trackBLabel: '體能運動／秩序伸展',
    trackBDomain: 'valhalla',
    targetDays: 5,
    rewardXp: 180,
    rewardShards: 60,
  },
  {
    id: 'fusion-ra-amaterasu',
    name: '拉 × 天照：雙日永恆耀斑',
    glyph: '☀️⛩️',
    trackALabel: '深度閱讀／萬能筆記',
    trackADomain: 'heliopolis',
    trackBLabel: '靜心儀式／離線散步',
    trackBDomain: 'takamagahara',
    targetDays: 5,
    rewardXp: 180,
    rewardShards: 60,
  },
  {
    id: 'fusion-odin-anubis',
    name: '奧丁 × 阿努比斯：全知靈魂天秤',
    glyph: '👁️⚖️',
    trackALabel: '晨間鎖定今日核心任務',
    trackADomain: 'olympus',
    trackBLabel: '晚間復盤／智庫歸檔',
    trackBDomain: 'heliopolis',
    targetDays: 5,
    rewardXp: 200,
    rewardShards: 65,
  },
];

export interface DualDeityFusionState {
  readonly presetId: string;
  readonly daysCompleted: number;
  readonly trackADate: string | null;
  readonly trackBDate: string | null;
  readonly lastPairDate: string | null;
  readonly awakenedCount: number;
}

export function createInitialDualFusion(): DualDeityFusionState {
  return {
    presetId: DUAL_FUSION_PRESETS[0]!.id,
    daysCompleted: 0,
    trackADate: null,
    trackBDate: null,
    lastPairDate: null,
    awakenedCount: 0,
  };
}

export function getDualFusionPreset(presetId: string): DualDeityFusionPreset {
  return DUAL_FUSION_PRESETS.find((p) => p.id === presetId) ?? DUAL_FUSION_PRESETS[0]!;
}

export function selectDualFusionPreset(state: RpgAppState, presetId: string): RpgAppState {
  const preset = getDualFusionPreset(presetId);
  if (state.dualFusion.presetId === preset.id) return state;
  return {
    ...state,
    dualFusion: {
      ...state.dualFusion,
      presetId: preset.id,
      daysCompleted: 0,
      trackADate: null,
      trackBDate: null,
      lastPairDate: null,
    },
  };
}

export function checkinDualFusionTrack(
  state: RpgAppState,
  track: 'a' | 'b',
  todayStr = getTodayKey()
): {
  state: RpgAppState;
  alreadyDone: boolean;
  pairCompletedToday: boolean;
  fusionAwakened: boolean;
  xpGain: number;
  shardGain: number;
  presetName: string;
} {
  const preset = getDualFusionPreset(state.dualFusion.presetId);
  const cur = state.dualFusion;
  if ((track === 'a' && cur.trackADate === todayStr) || (track === 'b' && cur.trackBDate === todayStr)) {
    return {
      state,
      alreadyDone: true,
      pairCompletedToday: false,
      fusionAwakened: false,
      xpGain: 0,
      shardGain: 0,
      presetName: preset.name,
    };
  }

  const nextTrackA = track === 'a' ? todayStr : cur.trackADate;
  const nextTrackB = track === 'b' ? todayStr : cur.trackBDate;
  const pairCompletedToday =
    nextTrackA === todayStr && nextTrackB === todayStr && cur.lastPairDate !== todayStr;

  let nextDays = cur.daysCompleted + (pairCompletedToday ? 1 : 0);
  let fusionAwakened = false;
  let awakenedCount = cur.awakenedCount;
  let xpGain = pairCompletedToday ? 30 : 12;
  let shardGain = pairCompletedToday ? 15 : 5;
  let starlightAdd = pairCompletedToday ? 1 : 0;

  if (pairCompletedToday && nextDays >= preset.targetDays) {
    fusionAwakened = true;
    awakenedCount += 1;
    nextDays = 0;
    xpGain += preset.rewardXp;
    shardGain += preset.rewardShards;
    starlightAdd = 3;
  }

  const domainKey = track === 'a' ? preset.trackADomain : preset.trackBDomain;
  const nextState: RpgAppState = {
    ...state,
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + (fusionAwakened ? 40 : 10),
    shards: state.shards + shardGain,
    starlight: Math.min(9, state.starlight + starlightAdd),
    domainCompletions: {
      ...state.domainCompletions,
      [domainKey]: (state.domainCompletions[domainKey] ?? 0) + 1,
    },
    dualFusion: {
      ...cur,
      daysCompleted: nextDays,
      trackADate: nextTrackA,
      trackBDate: nextTrackB,
      lastPairDate: pairCompletedToday ? todayStr : cur.lastPairDate,
      awakenedCount,
    },
  };

  return {
    state: nextState,
    alreadyDone: false,
    pairCompletedToday,
    fusionAwakened,
    xpGain,
    shardGain,
    presetName: preset.name,
  };
}

export function toggleSideboardMode(
  state: RpgAppState
): { state: RpgAppState; mode: SideboardMode } {
  const nextMode: SideboardMode = state.sideboardMode === 'workday' ? 'holiday' : 'workday';
  const nextFormIdx = nextMode === 'holiday' ? 3 : 0; // 假日自動切便服調查，平日切標準特派
  return {
    state: {
      ...state,
      sideboardMode: nextMode,
      overloadLevel: nextMode === 'holiday' ? 0 : state.overloadLevel,
      formIdx: nextFormIdx,
    },
    mode: nextMode,
  };
}

