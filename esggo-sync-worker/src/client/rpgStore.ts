import {
  ACHIEVEMENT_DEFS,
  CITADEL_BUILDINGS,
  COLLECTION_CATALOG,
  KEY_SKILLS,
  OMNI_12_ELEMENTS,
  OMNI_TAG_PRESETS,
  OTHERWORLD_RUNES,
  RUNE_SLOT_COUNT,
  WORLDVIEWS,
  type CatalogItem,
  type KnowledgeTier,
  type OmniElementId,
  type OtherworldRuneDef,
  type RuneIntegrationConfig,
  type SealItem,
  type WorldviewDefinition,
  type WorldviewId,
} from './rpgCatalog';
import { canonicalStringify } from '../domain/merkle';
import { getSupabaseBrowserClient } from './useSupabaseRealtime';
import { buildCompactCloudSystemContext, generateOmniscientGennieReply } from './omniGennieBrain';
import { recordClientError } from './errorLogger';
import type { WeeklyRaidBoss } from './omniInnovations';
import {
  createInitialLifeOsState,
  hydrateLifeOsState,
  type LifeOsState,
} from './lifeOsEngine';
import {
  advanceScheduleCycle,
  mapScheduleToReminderRepeat,
  type UnifiedScheduleConfig,
} from './scheduleSpec';
import {
  createInitialAllianceState,
  hydrateAllianceState,
  recordAllianceReferralEvent,
  type AlliancePromoState,
} from './allianceEngine';
import { getEnvCardById, type PatronFactionId } from './tcgRealityCatalog';
import { TCG_MASTER_124, type TcgMasterCard } from './tcgMaster124';
import {
  createInitialDailyDraw,
  createInitialDualFusion,
  createInitialEquippedArtifacts,
  CRYSTAL_INITIAL,
  CRYSTAL_MAX_CAP,
  DEFAULT_UNLOCKED_STAR_SKILLS,
  getFrontlineCap,
  getQuadrantDef,
  MANA_INITIAL,
  MANA_MAX_CAP,
  normalizeQuestQuadrant,
  normalizeQuestRow,
  type ActiveEncounterState,
  type DailyDrawState,
  type DualDeityFusionState,
  type EquippedArtifactsState,
  type QuestDomain,
  type QuestSlotRow,
  type SideboardMode,
} from './tcgRealityEngine';
import {
  DEFAULT_UNLOCKED_HERO_STAR_NODES,
  type AllyFactionId,
  type HeroStatKey,
} from './heroStarChartCatalog';
import {
  computeActiveStarChartBonuses,
  computeProgressionShardRewards,
  createInitialDeityDevotion,
  createInitialIdleDomainsState,
  type DeityDevotionMap,
  type DifficultyModeId,
  type IdleDomainsState,
} from './heroStarChartEngine';

export const STORAGE_KEY = 'omnikey_rpg_app_v4';
export const LEGACY_V3_KEY = 'omnikey_all_in_one_v3';
export const BRIDGE_STORAGE_KEY = 'omnikey_unified_bridge_v1';
export const MANGA_PROGRESS_STORAGE_KEY = 'omnimanga_progress_v1';
export const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE ||
  'https://omniesggo-sync-worker.dingjunhong1028.workers.dev';

export interface QuestStep {
  readonly id: string;
  readonly text: string;
  readonly done: boolean;
}

export interface RpgQuest {
  readonly id: string;
  readonly cloudId?: string;
  readonly title: string;
  readonly description: string;
  readonly xp: number;
  readonly shards: number;
  readonly glyph: string;
  readonly sealName: string;
  readonly steps: readonly QuestStep[];
  readonly reminder: boolean;
  readonly calendar: boolean;
  readonly status: 'active' | 'done';
  readonly sealCount: number; // 0, 1, 2 (3rd triggers immunity reset)
  readonly sealImmune: boolean;
  readonly createdAt: string;
  readonly createdAtMs?: number;
  readonly deliveredAt?: string;
  readonly slotRow?: QuestSlotRow;
  readonly domain?: QuestDomain;
  readonly questAttr?: HeroStatKey; // 任務屬性：STR力量 / VIT體力 / INT智力 / WIS智慧 / LUK幸運
  readonly anchoredDouble?: boolean;
  readonly schedule?: UnifiedScheduleConfig;
}

export type HabitCategory = 'health' | 'study' | 'mind' | 'work' | 'life';

export interface RpgHabit {
  readonly id: string;
  readonly cloudId?: string;
  readonly name: string;
  readonly streak: number;
  readonly lastCheckinDate: string | null;
  readonly xpReward: number;
  readonly icon?: string;
  readonly color?: string;
  readonly category?: HabitCategory;
  readonly targetPerWeek?: number;
  readonly reminderTime?: string;
  readonly checkinDates?: readonly string[];
  readonly checkinNotes?: Readonly<Record<string, string>>;
  readonly bestStreak?: number;
  readonly schedule?: UnifiedScheduleConfig;
  readonly createdAt?: string;
}

export type OathStatus = 'active' | 'done' | 'styx';
export type OathType = 'personal' | 'team' | 'public';

export interface RpgOath {
  readonly id: string;
  readonly cloudId?: string;
  readonly text: string;
  readonly type: OathType;
  readonly witnessName?: string;
  readonly status: OathStatus;
  readonly sharedToCommunity?: boolean;
  readonly restartedFromStyx?: boolean;
  readonly createdAt: string;
}

export interface RpgChronicle {
  readonly id: string;
  readonly date: string;
  readonly env: string;
  readonly sealGlyph: string;
  readonly sealName: string;
  readonly highlight: string;
  readonly lesson: string;
  readonly release: string;
}

export interface RpgRealization {
  readonly id: string;
  readonly text: string;
  readonly date: string;
  readonly worldviewId: string;
}

export interface CommunityPost {
  readonly id: string;
  readonly oathId?: string;
  readonly title: string;
  readonly type: OathType;
  readonly witnessName?: string;
  readonly tag?: string;
  readonly cheers?: number;
  readonly referralCode?: string;
  readonly date: string;
}

export interface SkillProgress {
  readonly level: number;
  readonly xp: number;
}

export interface DailyActivityStats {
  readonly xp: number;
  readonly quests: number;
  readonly habits: number;
  readonly chronicles: number;
  readonly pomodoros: number;
}

export interface InboxSpark {
  readonly id: string;
  readonly text: string;
  readonly createdAt: string;
  readonly timestamp: number;
}

export interface KnowledgeCard {
  readonly id: string;
  readonly title: string;
  readonly tier: KnowledgeTier;
  readonly elementId: OmniElementId;
  readonly createdAt: string;
}

export interface OmniNote {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly snippets: readonly string[];
  readonly rawText: string;
  readonly tags: readonly string[];
  readonly elementId: OmniElementId;
  readonly createdAt: string;
}

export interface OmniNoteDraft {
  readonly title: string;
  readonly summary: string;
  readonly snippets: readonly string[];
  readonly rawText: string;
  readonly tags: readonly string[];
  readonly elementId: OmniElementId;
  readonly compilerSource: 'workers-ai' | 'local-ai-compiler';
}

export type KnowledgeAvatarFacetId = 'sovereign' | 'architect' | 'strategist' | 'alchemist' | 'auditor';

export interface KnowledgeAvatarFacet {
  readonly id: KnowledgeAvatarFacetId;
  readonly name: string;
  readonly tag: string;
  readonly directive: string;
}

const DEFAULT_AVATAR_FACET: KnowledgeAvatarFacet = {
  id: 'sovereign',
  name: '統御本尊',
  tag: '#統御本尊',
  directive: '以萬能知識分身本尊視角，全面整合第二大腦記憶並代主給出最平衡的行動結論。',
};

export const KNOWLEDGE_AVATAR_FACETS: readonly KnowledgeAvatarFacet[] = [
  DEFAULT_AVATAR_FACET,
  {
    id: 'architect',
    name: '架構總師',
    tag: '#架構總師',
    directive: '以系統架構總師視角，聚焦模組邊界、資料契約、依賴風險與長期可擴充結構。',
  },
  {
    id: 'strategist',
    name: '策略參謀',
    tag: '#策略參謀',
    directive: '以高槓桿策略參謀視角，排定優先序、聚焦關鍵破局點與資源最佳配置。',
  },
  {
    id: 'alchemist',
    name: '鍊金編撰',
    tag: '#鍊金編撰',
    directive: '以知識鍊金編撰師視角，將零散筆記蒸餾為精煉原則、心法與可復用結構模板。',
  },
  {
    id: 'auditor',
    name: '5T 審計官',
    tag: '#5T審計官',
    directive: '以嚴謹 5T 審計官視角，主動挖掘盲點、未驗證假設、邏輯漏洞與安全紅線。',
  },
];

export interface KnowledgeCloneCitation {
  readonly sourceType: 'omninote' | 'kcard' | 'chronicle' | 'realization';
  readonly title: string;
  readonly excerpt: string;
  readonly tags: readonly string[];
  readonly similarity?: number;
}

export interface KnowledgeCloneAnswer {
  readonly answer: string;
  readonly citations: readonly KnowledgeCloneCitation[];
  readonly source: 'workers-ai-rag' | 'local-second-brain';
  readonly avatarId?: KnowledgeAvatarFacetId;
  readonly avatarName?: string;
  readonly reviewAvatarId?: KnowledgeAvatarFacetId;
  readonly reviewAvatarName?: string;
  readonly reviewNote?: string;
}

export interface TruthLockRecord {
  readonly id: string;
  readonly hash: string;
  readonly date: string;
  readonly summary: string;
  readonly recordCount: number;
}

export interface TemporalEchoItem {
  readonly source: string;
  readonly text: string;
  readonly tag: string;
}

export interface RuneResonanceInfo {
  readonly socketedCount: number;
  readonly totalSlots: number;
  readonly tierName: string;
  readonly xpBonusPct: number;
  readonly shardBonus: number;
  readonly all12Awakened: boolean;
}

export interface RpgAppState {
  readonly xp: number;
  readonly gennieXp: number;
  readonly shards: number;
  readonly streak: number;
  readonly lastCheckinDate: string | null;
  readonly lastSilverCaneDate: string | null;
  readonly worldviewId: string;
  readonly customWorldviews: readonly WorldviewDefinition[];
  readonly formIdx: number;
  readonly valence: number; // -1 to 1
  readonly seal: SealItem;
  readonly quests: readonly RpgQuest[];
  readonly habits: readonly RpgHabit[];
  readonly oaths: readonly RpgOath[];
  readonly chronicles: readonly RpgChronicle[];
  readonly collection: Readonly<Record<string, number>>;
  readonly achievements: readonly string[];
  readonly equippedTitle: string;
  readonly buildings: Readonly<Record<string, number>>;
  readonly skills: Readonly<Record<string, SkillProgress>>;
  readonly realizations: readonly RpgRealization[];
  readonly communityPosts: readonly CommunityPost[];
  readonly dailyLog: Readonly<Record<string, DailyActivityStats>>;
  readonly elements: Readonly<Record<OmniElementId, number>>;
  readonly inbox: readonly InboxSpark[];
  readonly knowledgeCards: readonly KnowledgeCard[];
  readonly omniNotes: readonly OmniNote[];
  readonly truthLocks: readonly TruthLockRecord[];
  readonly runeSlots: readonly (string | null)[];
  readonly customRunes: readonly OtherworldRuneDef[];
  readonly runeUsageCount: Readonly<Record<string, number>>;
  readonly runeConfigs: Readonly<Record<string, RuneIntegrationConfig>>;
  readonly styxRestartsCompleted: number;
  readonly pomodoroCount: number;
  // v8.0 萬能卡牌現實化引擎核心欄位
  readonly starlight: number; // 0-9 星輝
  readonly soulEnergy: number; // 0-9 魂能
  readonly overloadLevel: 0 | 1 | 2; // 瓦爾哈拉符文超載
  readonly autoShiftForm: boolean; // 四重形態時間自動排程
  readonly daily_draw: DailyDrawState;
  readonly equipped_artifacts: EquippedArtifactsState;
  readonly active_encounter: ActiveEncounterState | null;
  readonly domainCompletions: Readonly<Record<QuestDomain, number>>;
  readonly dualFusion: DualDeityFusionState;
  readonly sideboardMode: SideboardMode;
  readonly focusVow: string;
  readonly weeklyRaidBoss?: WeeklyRaidBoss;
  readonly agentDispatches?: readonly string[];
  // v8.2 雙能量（💎元素水晶 / 🔷精靈法力）與四大陣營主神星盤
  readonly elementalCrystals: number; // 0-100（出牌/召喚扣水晶）
  readonly gennieMana: number; // 0-100（萬能精靈施放主神星盤技能扣法力）
  readonly lastEnergyTickMs: number;
  readonly patronDeityId: PatronFactionId;
  readonly unlockedStarSkills: readonly string[];
  // v8.3 荷米斯本尊星盤 ＋ 五大陣營 60 技能三系星盤 ＋ 主神供養 ＋ 血誓同盟化身
  readonly omniElementShards: number; // 經驗成長產出：交給萬能精靈供養主神＆締結血誓同盟
  readonly starChartShards: number; // 遊戲中產出：點亮解鎖 60 技能三系星盤節點
  readonly alliedBannerFactionId: AllyFactionId | null; // 當前高舉之盟軍英雄陣營旗（萬能精靈化身主神）
  readonly bloodOathFactions: readonly AllyFactionId[]; // 已締結血誓同盟的盟軍陣營
  readonly deityDevotion: DeityDevotionMap; // 五大陣營主神供養階級 (1..4)
  readonly unlockedHeroStarNodes: readonly string[]; // 已點亮的 60 技能星盤節點 ID
  // v9.0 四大神域建設＆被動放置引擎 (Idle / AFK System)
  readonly idleDomains: IdleDomainsState;
  // v11.3 四大難易度切換（聖域 / 標準 / 遠征 / 創世）
  readonly difficultyMode: DifficultyModeId;
  // 主角荷米斯五大素質（依完成任務神域／功能種類動態成長：力量/體力/智力/智慧/幸運）
  readonly heroStats: HeroCoreStats;
  // 漫畫式新手 Onboarding 逐步實操解鎖進度（1..6；v2 支援互動實操導覽＋漫畫典藏＋免費三連抽）
  readonly onboardingStage: number;
  readonly onboardingCompleted: boolean;
  readonly onboardingVersion?: number;
  readonly savedOnboardingComics?: readonly number[];
  readonly onboardingBonusPackClaimed?: boolean;
  readonly onboardingBonusCardIds?: readonly string[];
  // 每日筆記 × 互動月曆 × 活動待辦 × 智慧提醒（由系統神具 OM01-012..014 驅動）
  readonly dailyNotes: Readonly<Record<string, DailyNoteEntry>>;
  readonly calendarItems: readonly CalendarScheduleItem[];
  readonly reminders: readonly SmartReminderItem[];
  // 全方位生活追蹤（心情/飲食/記帳/目標/睡眠/體重）＆記憶方舟（心願/紀念/奇思妙想/備忘資料夾）
  readonly lifeOs: LifeOsState;
  // 聯盟推廣系統（專屬推廣碼/連結/聯盟統計/獎勵領取記錄）
  readonly alliance: AlliancePromoState;
}

export interface DailyNoteEntry {
  readonly dateKey: string; // YYYY-MM-DD
  readonly title: string;
  readonly content: string;
  readonly originalText?: string;
  readonly tags: readonly string[];
  readonly mood?: string;
  readonly updatedAt: string;
}

export interface CalendarScheduleItem {
  readonly id: string;
  readonly dateKey: string; // YYYY-MM-DD
  readonly kind: 'event' | 'todo';
  readonly title: string;
  readonly time?: string; // HH:mm
  readonly note?: string;
  readonly quadrant?: 'q1' | 'q2' | 'q3' | 'q4';
  readonly schedule?: UnifiedScheduleConfig;
  readonly done: boolean;
  readonly linkedQuestId?: string;
  readonly createdAt: string;
}

export interface SmartReminderItem {
  readonly id: string;
  readonly title: string;
  readonly dateKey: string; // YYYY-MM-DD
  readonly time: string; // HH:mm
  readonly repeat: 'none' | 'daily' | 'weekly';
  readonly done: boolean;
  readonly notifiedAt?: number;
  readonly note?: string;
  readonly createdAt: string;
}

export interface HeroCoreStats {
  readonly str: number; // ⚔️ STR 力量（力量型任務）
  readonly vit: number; // 🛡️ VIT 體力（體力型任務、習慣與契約）
  readonly int: number; // 🧠 INT 智力（智力型任務、萬能筆記與知識煉金）
  readonly wis: number; // 🔮 WIS 智慧（智慧型任務、番茄專注與主堡日誌）
  readonly luk: number; // 🍀 LUK 幸運（幸運型任務、每日校準與異界符文）
}

export function createInitialHeroStats(): HeroCoreStats {
  return { str: 10, vit: 10, int: 10, wis: 10, luk: 10 };
}

export function detectQuestStarAttr(
  title: string,
  description = '',
  domain?: QuestDomain
): HeroStatKey {
  const text = `${title} ${description}`.toLowerCase();
  if (/(運動|健身|重訓|跑步|散步|拉筋|瑜伽|喝水|早睡|睡眠|體能|作息|飲食|健康|體力|游泳|騎車|步行|gym|workout|run|sleep|health|walk)/i.test(text)) {
    return 'vit';
  }
  if (/(學習|閱讀|看書|研究|筆記|知識|分析|思考|論文|課程|英文|日文|邏輯|寫作|編撰|omninote|study|read|learn|research|note|write|analy)/i.test(text)) {
    return 'int';
  }
  if (/(復盤|反思|日誌|冥想|靜心|番茄|專注|覺察|心流|規劃|回顧|感恩|斷捨離|情緒|沉澱|focus|meditat|reflect|journal|review|plan)/i.test(text)) {
    return 'wis';
  }
  if (/(探索|嘗試|靈感|抽卡|符文|社交|分享|聯絡|拜訪|旅行|冒險|驚喜|隨機|跨界|創意|音樂|畫|explore|social|idea|creative|travel|lucky|rune)/i.test(text)) {
    return 'luk';
  }
  if (/(攻堅|執行|開發|程式|部署|報告|簡報|提案|專案|衝刺|交付|上架|重構|工作|客戶|會議|code|build|ship|deploy|sprint|work|task)/i.test(text)) {
    return 'str';
  }
  if (domain === 'valhalla') return 'vit';
  if (domain === 'heliopolis') return 'int';
  if (domain === 'takamagahara') return 'wis';
  return 'str';
}

export function resolveQuestStatKey(
  quest: Pick<RpgQuest, 'questAttr' | 'domain' | 'title' | 'description'>
): HeroStatKey {
  if (quest.questAttr) return quest.questAttr;
  return detectQuestStarAttr(quest.title ?? '', quest.description ?? '', quest.domain);
}

export function gainHeroStat(
  stats: HeroCoreStats | undefined,
  key: HeroStatKey,
  amount = 1
): HeroCoreStats {
  const base = stats ?? createInitialHeroStats();
  const safeDelta = Math.max(0, Math.floor(amount));
  if (safeDelta === 0) return base;
  return {
    ...base,
    [key]: (base[key] ?? 10) + safeDelta,
  };
}

export interface LevelInfo {
  readonly level: number;
  readonly xpInLevel: number;
  readonly xpForNext: number;
  readonly xpRemain: number;
  readonly progressPct: number;
  readonly rankTitle: string;
  readonly nextRankTitle: string;
}

export interface GennieEvolutionInfo {
  readonly level: number;
  readonly xpInLevel: number;
  readonly xpRemain: number;
  readonly progressPct: number;
  readonly stageName: string;
  readonly stageGlyph: string;
  readonly nextStageName: string;
}

export interface GennieCompanionBriefing {
  readonly modeLabel: string;
  readonly modeTone: 'recover' | 'sprint' | 'steady' | 'alchemy';
  readonly greeting: string;
  readonly tip: string;
  readonly recommendedFormIdx: number;
}

export interface WeeklyEvolutionReport {
  readonly periodLabel: string;
  readonly totalXp: number;
  readonly questsCompleted: number;
  readonly habitCheckins: number;
  readonly chroniclesWritten: number;
  readonly pomodorosCompleted: number;
  readonly growthDeltaPct: number;
  readonly topInsight: string;
  readonly markdown: string;
}

export interface UnifiedBridgeSnapshot {
  readonly updatedAt: number;
  readonly level: number;
  readonly xp: number;
  readonly gennieLevel: number;
  readonly gennieStage: string;
  readonly shards: number;
  readonly streak: number;
  readonly worldviewName: string;
  readonly activeQuests: number;
  readonly deliveredQuests: number;
  readonly activeOaths: number;
  readonly chroniclesCount: number;
  readonly weeklyEvolution: {
    readonly periodLabel: string;
    readonly totalXp: number;
    readonly questsCompleted: number;
    readonly pomodorosCompleted: number;
  };
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortTimestamp(date = new Date()): string {
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function resolveWorldview(state: Pick<RpgAppState, 'worldviewId' | 'customWorldviews'>): WorldviewDefinition {
  if (state.worldviewId in WORLDVIEWS) {
    return WORLDVIEWS[state.worldviewId as WorldviewId];
  }
  const custom = state.customWorldviews.find((w) => w.id === state.worldviewId);
  return custom ?? WORLDVIEWS['omnikey-origin'];
}

export function getAllWorldviews(state: Pick<RpgAppState, 'customWorldviews'>): readonly WorldviewDefinition[] {
  return [
    WORLDVIEWS['omnikey-origin'],
    WORLDVIEWS.cultivation_default,
    WORLDVIEWS.magic_academy_default,
    ...state.customWorldviews,
  ];
}

function recordDailyActivity(
  dailyLog: Readonly<Record<string, DailyActivityStats>>,
  delta: Partial<DailyActivityStats>,
  dateKey = getTodayKey()
): Readonly<Record<string, DailyActivityStats>> {
  const cur = dailyLog[dateKey] ?? { xp: 0, quests: 0, habits: 0, chronicles: 0, pomodoros: 0 };
  return {
    ...dailyLog,
    [dateKey]: {
      xp: cur.xp + (delta.xp ?? 0),
      quests: cur.quests + (delta.quests ?? 0),
      habits: cur.habits + (delta.habits ?? 0),
      chronicles: cur.chronicles + (delta.chronicles ?? 0),
      pomodoros: cur.pomodoros + (delta.pomodoros ?? 0),
    },
  };
}

export function createInitialElements(): Record<OmniElementId, number> {
  return {
    omni_perception: 1,
    omni_cognition: 1,
    omni_action: 1,
    omni_emotion: 1,
    omni_learning: 1,
    omni_memory: 1,
    omni_comm: 1,
    omni_coord: 1,
    omni_adapt: 1,
    omni_create: 1,
    omni_govern: 1,
    omni_evolve: 1,
  };
}

export function chargeElements(
  elements: Readonly<Record<OmniElementId, number>>,
  ids: readonly OmniElementId[],
  amount = 1
): Readonly<Record<OmniElementId, number>> {
  const next: Record<OmniElementId, number> = { ...createInitialElements(), ...elements };
  for (const id of ids) {
    next[id] = (next[id] ?? 0) + amount;
  }
  return next;
}

export function createInitialRpgState(): RpgAppState {
  return {
    xp: 0,
    gennieXp: 0,
    shards: 120,
    streak: 0,
    lastCheckinDate: null,
    lastSilverCaneDate: null,
    worldviewId: 'omnikey-origin',
    customWorldviews: [],
    formIdx: 0,
    valence: 0.2,
    seal: { short: '特等', name: '聖典印記・特等', glyph: '✪' },
    quests: [
      {
        id: 'quest-seed-1',
        title: '整理今日優先送達清單（核心三件事）',
        description: '挑出今天最關鍵的 1~3 項推進，蓋章送達。',
        xp: 50,
        shards: 20,
        glyph: '✪',
        sealName: '聖典印記・特等',
        steps: [
          { id: 's1', text: '檢視今日行程與精力狀態', done: false },
          { id: 's2', text: '鎖定 1 項最高價值特急件', done: false },
        ],
        reminder: false,
        calendar: false,
        status: 'active',
        sealCount: 0,
        sealImmune: false,
        createdAt: formatShortTimestamp(),
        createdAtMs: Date.now(),
        slotRow: 'front',
        domain: 'olympus',
      },
    ],
    habits: [
      {
        id: 'hab-seed-1',
        name: '晨間 5 分鐘主堡校準',
        streak: 0,
        bestStreak: 0,
        lastCheckinDate: null,
        xpReward: 15,
        icon: '🌅',
        color: '#f59e0b',
        category: 'mind',
        targetPerWeek: 7,
        checkinDates: [],
        checkinNotes: {},
      },
      {
        id: 'hab-seed-2',
        name: '專注遠征 25 分鐘（零干擾）',
        streak: 0,
        bestStreak: 0,
        lastCheckinDate: null,
        xpReward: 20,
        icon: '🏮',
        color: '#00829c',
        category: 'work',
        targetPerWeek: 5,
        checkinDates: [],
        checkinNotes: {},
      },
    ],
    oaths: [
      {
        id: 'oath-101',
        text: '連續 7 天維持核心作息不中斷',
        type: 'personal',
        status: 'active',
        createdAt: formatShortTimestamp(),
      },
    ],
    chronicles: [],
    collection: {
      'omni:OMNI-CORE-01': 1,
      'item:DC01-006': 1,
      'item:DC01-007': 1,
    },
    achievements: [],
    equippedTitle: '見習信使',
    buildings: {
      'beacon-tower': 1,
      'alchemy-forge': 0,
      'star-archive': 0,
      'aegis-wall': 0,
    },
    skills: {
      'deep-focus': { level: 1, xp: 0 },
      'swift-dispatch': { level: 1, xp: 0 },
      'devotion-seal': { level: 1, xp: 0 },
      'amber-insight': { level: 1, xp: 0 },
    },
    realizations: [],
    communityPosts: [],
    dailyLog: {},
    elements: createInitialElements(),
    inbox: [
      {
        id: 'spark-seed-1',
        text: '把每日最關鍵的靈感投入熵減煉金爐，煉成知識卡或轉為特急件',
        createdAt: formatShortTimestamp(),
        timestamp: Date.now() - 3600_000,
      },
    ],
    knowledgeCards: [
      {
        id: 'kcard-seed-1',
        title: '無字第一訣：最小可執行推進勝過完美拖延',
        tier: 'ROOT',
        elementId: 'omni_cognition',
        createdAt: formatShortTimestamp(),
      },
    ],
    omniNotes: [
      {
        id: 'onote-seed-1',
        title: '萬能智庫心法：把輸入轉化為可複用的知識片段',
        summary: '閱讀文章不該只停留在收藏，透過 AI 編撰器拆解為原子知識片段並加上萬能標籤，才能成為真正會回答問題的第二大腦。',
        snippets: [
          '每篇文章都應先抓取核心標題，再提煉 3~5 條能獨立成立的知識片段。',
          '使用一致的 #OmniTag（如 #第二大腦、#高效生產力）讓不同時期的筆記自動串聯成網。',
          '定期向自己的萬能知識分身提問，將沉睡筆記轉化為當下決策與行動特急件。',
        ],
        rawText: '萬能智庫心法：把輸入轉化為可複用的知識片段。每篇文章都應先抓取核心標題，再提煉 3~5 條能獨立成立的知識片段。使用一致的 #OmniTag 讓不同時期的筆記自動串聯成網。',
        tags: ['#第二大腦', '#高效生產力', '#自我進化'],
        elementId: 'omni_memory',
        createdAt: formatShortTimestamp(),
      },
    ],
    truthLocks: [],
    runeSlots: Array.from({ length: RUNE_SLOT_COUNT }, () => null),
    customRunes: [],
    runeUsageCount: {},
    runeConfigs: {},
    styxRestartsCompleted: 0,
    pomodoroCount: 0,
    starlight: 3,
    soulEnergy: 0,
    overloadLevel: 0,
    autoShiftForm: false,
    daily_draw: createInitialDailyDraw(),
    equipped_artifacts: createInitialEquippedArtifacts(),
    active_encounter: null,
    domainCompletions: {
      olympus: 0,
      valhalla: 0,
      heliopolis: 0,
      takamagahara: 0,
    },
    dualFusion: createInitialDualFusion(),
    sideboardMode: 'workday',
    focusVow: '突發雜事一律先記進收件匣，專注結束後再處理',
    elementalCrystals: CRYSTAL_INITIAL,
    gennieMana: MANA_INITIAL,
    lastEnergyTickMs: Date.now(),
    patronDeityId: 'olympus',
    unlockedStarSkills: [...DEFAULT_UNLOCKED_STAR_SKILLS],
    omniElementShards: 35,
    starChartShards: 30,
    alliedBannerFactionId: null,
    bloodOathFactions: [],
    deityDevotion: createInitialDeityDevotion(),
    unlockedHeroStarNodes: [...DEFAULT_UNLOCKED_HERO_STAR_NODES],
    idleDomains: createInitialIdleDomainsState(),
    difficultyMode: 'standard',
    heroStats: createInitialHeroStats(),
    onboardingStage: 1,
    onboardingCompleted: false,
    onboardingVersion: ONBOARDING_VERSION,
    dailyNotes: {},
    calendarItems: [],
    reminders: [],
    lifeOs: createInitialLifeOsState(),
    alliance: createInitialAllianceState(),
  };
}

export const ONBOARDING_VERSION = 2;

export interface OnboardingChapterGift {
  readonly stage: 1 | 2 | 3 | 4 | 5 | 6;
  readonly handCardIds: readonly string[];
  readonly collectionIds: readonly string[];
  readonly equipWeaponId?: string;
  readonly equipRelicId?: string;
  readonly equipModuleIds?: readonly string[];
  readonly envCardId?: string;
  readonly giftSummary: string;
}

/** 每話固定贈送的基本卡片（人人一致起點，6 話學完即擁有一套完整可開打的起手牌組、雙神器與七大系統神具！） */
export const ONBOARDING_CHAPTER_FIXED_CARDS: readonly OnboardingChapterGift[] = [
  {
    stage: 1,
    handCardIds: ['DC01-001'],
    collectionIds: ['omni:OMNI-CORE-01', 'courier:DC01-001', 'item:OM01-015'],
    equipModuleIds: ['OM01-015'],
    envCardId: 'NS01-007',
    giftSummary: '🃏【DC01-001 標準特派】＋ 🔍 神具【OM01-015 全視之鏡（長按放大）】＋ 🌈 彩虹橋',
  },
  {
    stage: 2,
    handCardIds: ['DC01-008'],
    collectionIds: ['courier:DC01-008', 'item:DC01-007'],
    equipWeaponId: 'DC01-007',
    giftSummary: '🃏 策略卡【DC01-008 協議覆寫】＋ ⚔️ 基礎武器【DC01-007 純銀羽翼刺針手杖】',
  },
  {
    stage: 3,
    handCardIds: ['TK01-007'],
    collectionIds: ['item:DC01-006', 'item:OM01-016'],
    equipRelicId: 'DC01-006',
    equipModuleIds: ['OM01-016'],
    giftSummary: '🃏【TK01-007 劍氣拔刀】＋ 💼【DC01-006 公事包】＋ 🏮【OM01-016 秩序蕃茄燈】',
  },
  {
    stage: 4,
    handCardIds: ['DC01-002'],
    collectionIds: ['courier:DC01-002', 'item:OM01-017'],
    equipModuleIds: ['OM01-017'],
    giftSummary: '🃏【DC01-002 零度潛行】＋ 📊 神具【OM01-017 生命星盤儀（心情/飲食/記帳/目標）】',
  },
  {
    stage: 5,
    handCardIds: ['DC01-009'],
    collectionIds: ['courier:DC01-009', 'item:OM01-012', 'item:OM01-013', 'item:OM01-018'],
    equipModuleIds: ['OM01-012', 'OM01-013', 'OM01-018'],
    giftSummary: '🃏【DC01-009 通關令】＋ 🪶【OM01-012 AI鵝毛筆】＋ 📅【OM01-013 日曆】＋ 🗂️【OM01-018 記憶方舟】',
  },
  {
    stage: 6,
    handCardIds: ['DC01-010', 'OM01-011'],
    collectionIds: [
      'omni:OMNI-CORE-01',
      'courier:DC01-001',
      'courier:DC01-002',
      'courier:DC01-008',
      'courier:DC01-009',
      'item:DC01-006',
      'item:DC01-007',
      'item:OM01-012',
      'item:OM01-013',
      'item:OM01-014',
      'item:OM01-015',
      'item:OM01-016',
      'item:OM01-017',
      'item:OM01-018',
    ],
    equipModuleIds: ['OM01-012', 'OM01-013', 'OM01-014', 'OM01-015', 'OM01-016', 'OM01-017', 'OM01-018'],
    giftSummary: '🃏【DC01-010 全息殘影】＋【OM01-011 時空錨定】＋ 🔔【OM01-014 荷米斯鈴鐺】＋ 終章全套神具',
  },
];

/** 真正乾淨的新手開局初始化狀態（人人一致起點：0 XP・無舊雜物・僅持母牌 OMNI-CORE-01 與全視之鏡，從第 1 話開始逐步拿卡） */
export function createFreshStarterState(): RpgAppState {
  const base = createInitialRpgState();
  return {
    ...base,
    xp: 0,
    gennieXp: 0,
    shards: 20,
    streak: 0,
    lastCheckinDate: null,
    quests: [],
    habits: [],
    oaths: [],
    chronicles: [],
    inbox: [],
    omniNotes: [],
    dailyNotes: {},
    calendarItems: [],
    reminders: [],
    lifeOs: createInitialLifeOsState(),
    alliance: createInitialAllianceState(),
    collection: {
      'omni:OMNI-CORE-01': 1,
      'item:OM01-015': 1,
    },
    equipped_artifacts: {
      weapon_id: null,
      relic_id: null,
      system_modules: ['OM01-015'],
    },
    daily_draw: {
      ...base.daily_draw,
      environment_card_id: 'NS01-007',
      hand_card_ids: ['DC01-001'],
      used_cards: [],
      rerolls_used: 0,
      micro_ritual_done: false,
    },
    onboardingStage: 1,
    onboardingCompleted: false,
    onboardingVersion: ONBOARDING_VERSION,
  };
}

/** 一鍵歸零初始化並重頭開始 6 話互動式實操教學 */
export function resetAndInitializeOnboarding(): RpgAppState {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_V3_KEY);
    } catch {
      // ignore
    }
  }
  const fresh = createFreshStarterState();
  saveRpgState(fresh);
  return fresh;
}

export function migrateLegacyV3State(raw: unknown): RpgAppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const v3 = raw as Record<string, unknown>;
  const base = createInitialRpgState();
  const xp = typeof v3.xp === 'number' && Number.isFinite(v3.xp) ? v3.xp : 0;
  const formIdx = typeof v3.formIdx === 'number' ? Math.max(0, Math.min(3, v3.formIdx)) : 0;
  const sealObj = (v3.seal && typeof v3.seal === 'object') ? (v3.seal as Partial<SealItem>) : {};
  const seal: SealItem = {
    short: typeof sealObj.short === 'string' ? sealObj.short : base.seal.short,
    name: typeof sealObj.name === 'string' ? sealObj.name : base.seal.name,
    glyph: typeof sealObj.glyph === 'string' ? sealObj.glyph : base.seal.glyph,
  };

  const legacyQuests = Array.isArray(v3.quests)
    ? v3.quests.map((q: any, idx: number): RpgQuest => ({
        id: `migrated-q-${idx}-${Date.now()}`,
        title: String(q?.title ?? '未命名特急件'),
        description: '',
        xp: Number(q?.xp ?? 50),
        shards: Math.max(10, Math.round(Number(q?.xp ?? 50) * 0.4)),
        glyph: String(q?.glyph ?? '✪'),
        sealName: String(q?.seal ?? '聖典印記・特等'),
        steps: [],
        reminder: false,
        calendar: false,
        status: 'done',
        sealCount: 0,
        sealImmune: false,
        createdAt: formatShortTimestamp(),
        deliveredAt: formatShortTimestamp(),
      }))
    : [];

  const legacyOaths = Array.isArray(v3.oaths)
    ? v3.oaths.map((o: any, idx: number): RpgOath => ({
        id: String(o?.id ?? `migrated-o-${idx}`),
        text: String(o?.text ?? ''),
        type: 'personal',
        status: o?.status === 'done' || o?.status === 'styx' ? o.status : 'active',
        createdAt: formatShortTimestamp(),
      }))
    : base.oaths;

  const legacyChronicles = Array.isArray(v3.chronicles)
    ? v3.chronicles.map((c: any, idx: number): RpgChronicle => {
        const sealStr = String(c?.seal ?? '✒ 日誌銘刻');
        const parts = sealStr.split(' ');
        return {
          id: `migrated-c-${idx}`,
          date: String(c?.date ?? formatShortTimestamp()),
          env: String(c?.env ?? '☀ 日冕高能'),
          sealGlyph: parts[0] || '✒',
          sealName: parts.slice(1).join(' ') || '日誌銘刻',
          highlight: String(c?.highlight ?? ''),
          lesson: String(c?.lesson ?? ''),
          release: String(c?.release ?? ''),
        };
      })
    : [];

  return {
    ...base,
    xp,
    gennieXp: Math.round(xp * 0.3),
    formIdx,
    seal,
    quests: legacyQuests.length ? [...legacyQuests, ...base.quests] : base.quests,
    oaths: legacyOaths,
    chronicles: legacyChronicles,
  };
}

export function loadRpgState(): RpgAppState {
  if (typeof localStorage === 'undefined') return createInitialRpgState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RpgAppState>;
      const base = createInitialRpgState();
      const customWorldviews = Array.isArray(parsed.customWorldviews) ? parsed.customWorldviews : [];
      const validCustom = customWorldviews.some((w) => w.id === parsed.worldviewId);
      return {
        ...base,
        ...parsed,
        gennieXp: typeof parsed.gennieXp === 'number' ? parsed.gennieXp : typeof (parsed as any).gennieXp === 'number' ? (parsed as any).gennieXp : Math.round((parsed.xp ?? 0) * 0.25),
        lastSilverCaneDate: parsed.lastSilverCaneDate ?? null,
        customWorldviews,
        worldviewId:
          parsed.worldviewId && (parsed.worldviewId in WORLDVIEWS || validCustom)
            ? parsed.worldviewId
            : base.worldviewId,
        buildings: { ...base.buildings, ...(parsed.buildings ?? {}) },
        skills: { ...base.skills, ...(parsed.skills ?? {}) },
        collection: { ...base.collection, ...(parsed.collection ?? {}) },
        dailyLog: parsed.dailyLog && typeof parsed.dailyLog === 'object' ? parsed.dailyLog : {},
        elements: { ...createInitialElements(), ...(parsed.elements ?? {}) },
        inbox: Array.isArray(parsed.inbox) ? parsed.inbox : base.inbox,
        knowledgeCards: Array.isArray(parsed.knowledgeCards) ? parsed.knowledgeCards : base.knowledgeCards,
        omniNotes: Array.isArray(parsed.omniNotes) ? parsed.omniNotes : base.omniNotes,
        truthLocks: Array.isArray(parsed.truthLocks) ? parsed.truthLocks : [],
        runeSlots:
          Array.isArray(parsed.runeSlots) && parsed.runeSlots.length === RUNE_SLOT_COUNT
            ? parsed.runeSlots
            : base.runeSlots,
        customRunes: Array.isArray(parsed.customRunes) ? parsed.customRunes : [],
        runeUsageCount:
          parsed.runeUsageCount && typeof parsed.runeUsageCount === 'object' ? parsed.runeUsageCount : {},
        runeConfigs:
          parsed.runeConfigs && typeof parsed.runeConfigs === 'object' ? parsed.runeConfigs : {},
        starlight: typeof parsed.starlight === 'number' ? Math.max(0, Math.min(9, parsed.starlight)) : base.starlight,
        soulEnergy: typeof parsed.soulEnergy === 'number' ? Math.max(0, Math.min(9, parsed.soulEnergy)) : base.soulEnergy,
        overloadLevel:
          parsed.overloadLevel === 1 || parsed.overloadLevel === 2 ? parsed.overloadLevel : 0,
        autoShiftForm: Boolean(parsed.autoShiftForm),
        daily_draw:
          parsed.daily_draw && typeof parsed.daily_draw === 'object' && Array.isArray(parsed.daily_draw.hand_card_ids)
            ? { ...base.daily_draw, ...parsed.daily_draw }
            : base.daily_draw,
        equipped_artifacts:
          parsed.equipped_artifacts && typeof parsed.equipped_artifacts === 'object'
            ? { ...base.equipped_artifacts, ...parsed.equipped_artifacts }
            : base.equipped_artifacts,
        active_encounter: parsed.active_encounter ?? null,
        domainCompletions: {
          ...base.domainCompletions,
          ...(parsed.domainCompletions ?? {}),
        },
        dualFusion:
          parsed.dualFusion && typeof parsed.dualFusion === 'object'
            ? { ...base.dualFusion, ...parsed.dualFusion }
            : base.dualFusion,
        sideboardMode: parsed.sideboardMode === 'holiday' ? 'holiday' : 'workday',
        focusVow: typeof parsed.focusVow === 'string' && parsed.focusVow.trim() ? parsed.focusVow : base.focusVow,
        elementalCrystals:
          typeof parsed.elementalCrystals === 'number' && Number.isFinite(parsed.elementalCrystals)
            ? Math.max(0, Math.min(CRYSTAL_MAX_CAP, Math.floor(parsed.elementalCrystals)))
            : base.elementalCrystals,
        gennieMana:
          typeof parsed.gennieMana === 'number' && Number.isFinite(parsed.gennieMana)
            ? Math.max(0, Math.min(MANA_MAX_CAP, Math.floor(parsed.gennieMana)))
            : typeof (parsed as any).gennieMana === 'number' && Number.isFinite((parsed as any).gennieMana)
              ? Math.max(0, Math.min(MANA_MAX_CAP, Math.floor((parsed as any).gennieMana)))
              : base.gennieMana,
        lastEnergyTickMs:
          typeof parsed.lastEnergyTickMs === 'number' && Number.isFinite(parsed.lastEnergyTickMs)
            ? parsed.lastEnergyTickMs
            : Date.now(),
        patronDeityId:
          parsed.patronDeityId === 'olympus' ||
          parsed.patronDeityId === 'valhalla' ||
          parsed.patronDeityId === 'heliopolis' ||
          parsed.patronDeityId === 'takamagahara'
            ? parsed.patronDeityId
            : base.patronDeityId,
        unlockedStarSkills: Array.isArray(parsed.unlockedStarSkills)
          ? Array.from(new Set([...DEFAULT_UNLOCKED_STAR_SKILLS, ...parsed.unlockedStarSkills.filter((s): s is string => typeof s === 'string')]))
          : base.unlockedStarSkills,
        omniElementShards:
          typeof parsed.omniElementShards === 'number' && Number.isFinite(parsed.omniElementShards)
            ? Math.max(0, Math.floor(parsed.omniElementShards))
            : base.omniElementShards,
        starChartShards:
          typeof parsed.starChartShards === 'number' && Number.isFinite(parsed.starChartShards)
            ? Math.max(0, Math.floor(parsed.starChartShards))
            : base.starChartShards,
        alliedBannerFactionId:
          parsed.alliedBannerFactionId === 'order' ||
          parsed.alliedBannerFactionId === 'valhalla' ||
          parsed.alliedBannerFactionId === 'star_kingdom' ||
          parsed.alliedBannerFactionId === 'takamagahara'
            ? parsed.alliedBannerFactionId
            : null,
        bloodOathFactions: Array.isArray(parsed.bloodOathFactions)
          ? Array.from(
              new Set(
                parsed.bloodOathFactions.filter(
                  (f): f is AllyFactionId =>
                    f === 'order' || f === 'valhalla' || f === 'star_kingdom' || f === 'takamagahara'
                )
              )
            )
          : base.bloodOathFactions,
        deityDevotion: {
          ...base.deityDevotion,
          ...(parsed.deityDevotion && typeof parsed.deityDevotion === 'object' ? parsed.deityDevotion : {}),
        },
        unlockedHeroStarNodes: Array.isArray(parsed.unlockedHeroStarNodes)
          ? Array.from(
              new Set([
                ...DEFAULT_UNLOCKED_HERO_STAR_NODES,
                ...parsed.unlockedHeroStarNodes.filter((n): n is string => typeof n === 'string'),
              ])
            )
          : base.unlockedHeroStarNodes,
        idleDomains:
          parsed.idleDomains && typeof parsed.idleDomains === 'object'
            ? {
                ...base.idleDomains,
                ...parsed.idleDomains,
                levels: {
                  ...base.idleDomains.levels,
                  ...(parsed.idleDomains.levels && typeof parsed.idleDomains.levels === 'object'
                    ? parsed.idleDomains.levels
                    : {}),
                },
              }
            : base.idleDomains,
        difficultyMode:
          parsed.difficultyMode === 'sanctuary' ||
          parsed.difficultyMode === 'standard' ||
          parsed.difficultyMode === 'expedition' ||
          parsed.difficultyMode === 'genesis'
            ? parsed.difficultyMode
            : base.difficultyMode,
        heroStats: {
          ...createInitialHeroStats(),
          ...(parsed.heroStats && typeof parsed.heroStats === 'object' ? parsed.heroStats : {}),
        },
        onboardingStage:
          parsed.onboardingVersion === ONBOARDING_VERSION &&
          typeof parsed.onboardingStage === 'number' &&
          Number.isFinite(parsed.onboardingStage)
            ? Math.max(1, Math.min(6, Math.floor(parsed.onboardingStage)))
            : 1,
        onboardingCompleted:
          parsed.onboardingVersion === ONBOARDING_VERSION &&
          typeof parsed.onboardingCompleted === 'boolean'
            ? parsed.onboardingCompleted
            : false,
        onboardingVersion: ONBOARDING_VERSION,
        savedOnboardingComics: Array.isArray(parsed.savedOnboardingComics)
          ? Array.from(
              new Set(
                parsed.savedOnboardingComics.filter(
                  (n): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 6
                )
              )
            )
          : [],
        onboardingBonusPackClaimed: Boolean(parsed.onboardingBonusPackClaimed),
        onboardingBonusCardIds: Array.isArray(parsed.onboardingBonusCardIds)
          ? parsed.onboardingBonusCardIds.filter((id): id is string => typeof id === 'string')
          : [],
        dailyNotes:
          parsed.dailyNotes && typeof parsed.dailyNotes === 'object' ? parsed.dailyNotes : {},
        calendarItems: Array.isArray(parsed.calendarItems) ? parsed.calendarItems : [],
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
        lifeOs: hydrateLifeOsState(parsed.lifeOs),
        alliance: hydrateAllianceState(parsed.alliance),
      };
    }
    const legacy = localStorage.getItem(LEGACY_V3_KEY);
    if (legacy) {
      const migrated = migrateLegacyV3State(JSON.parse(legacy));
      if (migrated) return migrated;
    }
  } catch {
    // ignore corrupted storage
  }
  return createFreshStarterState();
}

export function saveRpgState(state: RpgAppState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    publishRpgBridgeSnapshot(state);
  } catch {
    // ignore storage quota errors
  }
}

export function xpRequiredForHeroLevel(level: number): number {
  if (level <= 3) return 100;
  return Math.round(100 * Math.pow(1.15, level - 3));
}

export function xpRequiredForGennieLevel(level: number): number {
  if (level <= 11) {
    return 75 + (level - 1) * 6;
  }
  return Math.round(135 * Math.pow(1.12, level - 11));
}

export function computeStreakXpMultiplier(streak: number): number {
  return Number((1 + Math.min(0.5, Math.max(0, streak) * 0.05)).toFixed(2));
}

export function computeLevelInfo(
  xp: number,
  worldviewIdOrDef: string | WorldviewDefinition,
  customWorldviews: readonly WorldviewDefinition[] = []
): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  let remaining = safeXp;
  let xpForNext = xpRequiredForHeroLevel(level);
  while (remaining >= xpForNext) {
    remaining -= xpForNext;
    level += 1;
    xpForNext = xpRequiredForHeroLevel(level);
  }
  const xpInLevel = remaining;
  const xpRemain = xpForNext - xpInLevel;
  const progressPct = Math.max(8, Math.round((xpInLevel / xpForNext) * 100));
  const wv =
    typeof worldviewIdOrDef === 'string'
      ? resolveWorldview({ worldviewId: worldviewIdOrDef, customWorldviews })
      : worldviewIdOrDef;
  const titles = wv.rankTitles;
  const rankIdx = Math.min(titles.length - 1, Math.floor((level - 1) / 2));
  const nextRankIdx = Math.min(titles.length - 1, rankIdx + 1);
  return {
    level,
    xpInLevel,
    xpForNext,
    xpRemain,
    progressPct,
    rankTitle: titles[rankIdx] ?? '見習信使',
    nextRankTitle: titles[nextRankIdx] ?? '萬能元鑰主宰',
  };
}

export function computeGennieEvolution(gennieXp: number): GennieEvolutionInfo {
  const safe = Math.max(0, Math.floor(gennieXp));
  let level = 1;
  let remaining = safe;
  let xpForNext = xpRequiredForGennieLevel(level);
  while (remaining >= xpForNext) {
    remaining -= xpForNext;
    level += 1;
    xpForNext = xpRequiredForGennieLevel(level);
  }
  const xpInLevel = remaining;
  const xpRemain = xpForNext - xpInLevel;
  const progressPct = Math.max(6, Math.round((xpInLevel / xpForNext) * 100));

  const stages: Array<{ minLv: number; name: string; glyph: string }> = [
    { minLv: 1, name: '初生微光', glyph: '✨' },
    { minLv: 3, name: '共振星核', glyph: '✦' },
    { minLv: 5, name: '維度使徒', glyph: '⚿' },
    { minLv: 8, name: '萬能星靈', glyph: '☀' },
    { minLv: 12, name: '創世元鑰', glyph: '♛' },
  ];

  let idx = 0;
  for (let i = 0; i < stages.length; i++) {
    if (level >= stages[i]!.minLv) idx = i;
  }
  const cur = stages[idx]!;
  const next = stages[Math.min(stages.length - 1, idx + 1)]!;

  return {
    level,
    xpInLevel,
    xpRemain,
    progressPct,
    stageName: cur.name,
    stageGlyph: cur.glyph,
    nextStageName: next.name,
  };
}

export function getLast7DaysSeries(
  dailyLog: Readonly<Record<string, DailyActivityStats>>,
  now = new Date()
): Array<{
  dateKey: string;
  shortLabel: string;
  xp: number;
  quests: number;
  habits: number;
  chronicles: number;
  pomodoros: number;
}> {
  const result = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const dateKey = getTodayKey(d);
    const shortLabel = `${d.getMonth() + 1}/${d.getDate()}`;
    const entry = dailyLog[dateKey] ?? { xp: 0, quests: 0, habits: 0, chronicles: 0, pomodoros: 0 };
    result.push({ dateKey, shortLabel, ...entry });
  }
  return result;
}

export function buildWeeklyEvolutionReport(state: RpgAppState, now = new Date()): WeeklyEvolutionReport {
  const series = getLast7DaysSeries(state.dailyLog, now);
  const totalXp = series.reduce((s, d) => s + d.xp, 0);
  const questsCompleted = series.reduce((s, d) => s + d.quests, 0);
  const habitCheckins = series.reduce((s, d) => s + d.habits, 0);
  const chroniclesWritten = series.reduce((s, d) => s + d.chronicles, 0);
  const pomodorosCompleted = series.reduce((s, d) => s + d.pomodoros, 0);

  const firstHalfXp = series.slice(0, 3).reduce((s, d) => s + d.xp, 0);
  const secondHalfXp = series.slice(3).reduce((s, d) => s + d.xp, 0);
  const growthDeltaPct =
    firstHalfXp === 0
      ? secondHalfXp > 0
        ? 100
        : 0
      : Math.round(((secondHalfXp - firstHalfXp) / firstHalfXp) * 100);

  const wv = resolveWorldview(state);
  const lv = computeLevelInfo(state.xp, wv);
  const gennieEvo = computeGennieEvolution(state.gennieXp);
  const topInsight =
    state.realizations[0]?.text ??
    state.chronicles[0]?.lesson ??
    '保持每日最小推進，持續累積複利動能。';

  const startDate = series[0]?.shortLabel ?? '';
  const endDate = series[series.length - 1]?.shortLabel ?? '';
  const periodLabel = `${startDate} ~ ${endDate}`;

  const markdown = [
    `# 萬能精靈・自我進化週報 (${periodLabel})`,
    `- **世界觀**：${wv.name}`,
    `- **角色階級**：Lv.${lv.level} ${lv.rankTitle} (${state.xp} ${wv.vocab.xp})`,
    `- **萬能精靈**：Lv.${gennieEvo.level} ${gennieEvo.stageName} (${state.gennieXp} 精靈共鳴)`,
    `- **近 7 日共鳴成長**：+${totalXp} ${wv.vocab.xp}（後半週動能變化 ${growthDeltaPct >= 0 ? '+' : ''}${growthDeltaPct}%）`,
    `- **行動產出**：完成 ${questsCompleted} 封${wv.vocab.quests}｜${habitCheckins} 次${wv.vocab.habits}打卡｜${chroniclesWritten} 篇記憶琥珀｜${pomodorosCompleted} 趟番茄遠征`,
    `- **核心體悟**：${topInsight}`,
  ].join('\n');

  return {
    periodLabel,
    totalXp,
    questsCompleted,
    habitCheckins,
    chroniclesWritten,
    pomodorosCompleted,
    growthDeltaPct,
    topInsight,
    markdown,
  };
}

export function publishRpgBridgeSnapshot(state: RpgAppState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const wv = resolveWorldview(state);
    const lv = computeLevelInfo(state.xp, wv);
    const gennie = computeGennieEvolution(state.gennieXp);
    const weekly = buildWeeklyEvolutionReport(state);
    const snapshot: UnifiedBridgeSnapshot = {
      updatedAt: Date.now(),
      level: lv.level,
      xp: state.xp,
      gennieLevel: gennie.level,
      gennieStage: gennie.stageName,
      shards: state.shards,
      streak: state.streak,
      worldviewName: wv.name,
      activeQuests: state.quests.filter((q) => q.status === 'active').length,
      deliveredQuests: state.quests.filter((q) => q.status === 'done').length,
      activeOaths: state.oaths.filter((o) => o.status === 'active').length,
      chroniclesCount: state.chronicles.length,
      weeklyEvolution: {
        periodLabel: weekly.periodLabel,
        totalXp: weekly.totalXp,
        questsCompleted: weekly.questsCompleted,
        pomodorosCompleted: weekly.pomodorosCompleted,
      },
    };
    localStorage.setItem(BRIDGE_STORAGE_KEY, JSON.stringify(snapshot));
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('omnikey-unified-bridge');
      bc.postMessage({ type: 'rpg_snapshot', snapshot });
      bc.close();
    }
  } catch {
    // ignore
  }
}

export function readRpgBridgeSnapshot(): UnifiedBridgeSnapshot | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(BRIDGE_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UnifiedBridgeSnapshot;
  } catch {
    return null;
  }
}

export interface MangaProgressSnapshot {
  readonly chapter: number;
  readonly chapterId?: string;
  readonly totalChapters: number;
  readonly timestamp: number;
}

export function parseMangaProgressPayload(input: unknown): MangaProgressSnapshot | null {
  if (!input || typeof input !== 'object') return null;
  const data = input as Record<string, unknown>;
  const chapter = data.chapter;
  const totalChapters = data.totalChapters;
  const timestamp = data.timestamp;
  if (
    typeof chapter !== 'number' ||
    !Number.isInteger(chapter) ||
    chapter < 1 ||
    typeof totalChapters !== 'number' ||
    !Number.isInteger(totalChapters) ||
    totalChapters < 1 ||
    chapter > totalChapters ||
    typeof timestamp !== 'number' ||
    !Number.isFinite(timestamp)
  ) {
    return null;
  }
  const chapterId = typeof data.chapterId === 'string' && data.chapterId.length > 0 ? data.chapterId : undefined;
  return {
    chapter,
    ...(chapterId ? { chapterId } : {}),
    totalChapters,
    timestamp,
  };
}

export function readMangaProgressSnapshot(): MangaProgressSnapshot | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(MANGA_PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    return parseMangaProgressPayload(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function evaluateGennieCompanion(state: RpgAppState): GennieCompanionBriefing {
  const wv = resolveWorldview(state);
  const activeQuests = state.quests.filter((q) => q.status === 'active');
  const sealedQuests = activeQuests.filter((q) => q.sealCount > 0);

  if (state.valence <= -0.25) {
    return {
      modeLabel: 'ROOT 低耗修復',
      modeTone: 'recover',
      greeting: wv.dialogues.sealedComfort,
      tip: '精力偏低時切換「便服調查 / 休憩形態」，只做 1 個微步驟或封存日誌即可。',
      recommendedFormIdx: 3,
    };
  }

  if (sealedQuests.length >= 2) {
    return {
      modeLabel: '破緘熵減',
      modeTone: 'alchemy',
      greeting: `偵測到 ${sealedQuests.length} 封處於【${wv.debuffName}】狀態的任務。`,
      tip: `別硬撐全部做完，挑 1 項啟動 15 分鐘番茄遠征，或使用純銀手杖破緘！`,
      recommendedFormIdx: 1,
    };
  }

  if (state.valence >= 0.4 && activeQuests.length > 0) {
    const first = activeQuests[0]!;
    return {
      modeLabel: 'PEAK 高能衝刺',
      modeTone: 'sprint',
      greeting: '精力處於日冕高能波段，最適合一口氣拿下核心推進！',
      tip: `優先送達「${first.title}」(+${first.xp} ${wv.vocab.xp})，完成後自動記錄元鑰共鳴。`,
      recommendedFormIdx: 1,
    };
  }

  if (state.lastCheckinDate !== getTodayKey()) {
    return {
      modeLabel: '燈塔待校準',
      modeTone: 'steady',
      greeting: wv.dialogues.checkIn,
      tip: `點擊「${wv.vocab.checkin}」領取今日連勝獎勵與${wv.resourceName}。`,
      recommendedFormIdx: 0,
    };
  }

  return {
    modeLabel: 'CORE 穩定巡航',
    modeTone: 'steady',
    greeting: `${wv.companionName}正在主堡待命，目前有 ${activeQuests.length} 封待送達${wv.vocab.quests}。`,
    tip: activeQuests.length > 0
      ? `建議先拆解子步驟，一步步蓋章送達「${activeQuests[0]!.title}」。`
      : wv.dialogues.journalPrompt,
    recommendedFormIdx: 0,
  };
}

export function generateLocalGennieReply(prompt: string, state: RpgAppState): string {
  const wv = resolveWorldview(state);
  const activeQuests = state.quests.filter((q) => q.status === 'active');
  const qLower = prompt.toLowerCase();

  if (qLower.includes('累') || qLower.includes('疲') || qLower.includes('休息') || state.valence <= -0.25) {
    return `${wv.companionName}建議：先別勉強衝刺，把精力滑桿調至低耗模式，喝口水休息 10 分鐘，或只寫一句「封緘留白」放過自己。`;
  }
  if (qLower.includes('先做') || qLower.includes('推薦') || qLower.includes('任務') || qLower.includes('做什麼')) {
    if (activeQuests.length > 0) {
      const top = activeQuests[0]!;
      return `目前最值得先拿下的是【${top.title}】(+${top.xp} ${wv.vocab.xp})。先開啟 15 分鐘番茄遠征，只要完成第一個子步驟就算突破！`;
    }
    return `目前待辦清空了！可以去「${wv.vocab.chronicle}」封存今日記憶琥珀，或到「${wv.vocab.seals}」用 ${state.shards} ${wv.vocab.shards} 抽一包維度檔案卡。`;
  }
  if (qLower.includes('抽卡') || qLower.includes('碎片') || qLower.includes('卡')) {
    return `你目前擁有 ${state.shards} ${wv.vocab.shards}，每 100 ${wv.vocab.shards} 可在「${wv.vocab.seals} → 維度抽卡」開啟 3 張卡包；完成特急件與每日校準都能快速補充！`;
  }
  if (qLower.includes('進化') || qLower.includes('週報') || qLower.includes('成長')) {
    const weekly = buildWeeklyEvolutionReport(state);
    return `近 7 日你已累積 +${weekly.totalXp} ${wv.vocab.xp}、完成 ${weekly.questsCompleted} 封${wv.vocab.quests}與 ${weekly.pomodorosCompleted} 趟專注遠征；持續記錄體悟可讓萬能精靈進化至更高階段！`;
  }
  if (qLower.includes('拖延') || qLower.includes('封緘') || qLower.includes('心魔')) {
    return `${wv.dialogues.sealedComfort} 試著把任務拆成 3 分鐘就能動手的最小子步驟，我們一起破緘！`;
  }
  const lv = computeLevelInfo(state.xp, wv);
  return `收到你的訊息！「${wv.name}」目前進度 Lv.${lv.level}，尚有 ${activeQuests.length} 項待辦與 ${state.oaths.filter((o) => o.status === 'active').length} 項守護契約；建議先專注完成眼前最小的一步，我會替你留痕。`;
}

export function createCustomWorldview(
  state: RpgAppState,
  input: {
    name: string;
    companionName: string;
    motto?: string;
    hubLabel?: string;
    questLabel?: string;
    oathLabel?: string;
    xpLabel?: string;
    shardLabel?: string;
  }
): { state: RpgAppState; worldview: WorldviewDefinition | null } {
  const name = input.name.trim();
  const companionName = input.companionName.trim();
  if (!name || !companionName) return { state, worldview: null };

  const id = `custom-${Date.now()}`;
  const base = WORLDVIEWS['omnikey-origin'];
  const xpLabel = input.xpLabel?.trim() || '共鳴值';
  const shardLabel = input.shardLabel?.trim() || '星塵';
  const questLabel = input.questLabel?.trim() || '核心任務';
  const hubLabel = input.hubLabel?.trim() || `${name.slice(0, 4)}中樞`;
  const oathLabel = input.oathLabel?.trim() || '自我誓約';

  const custom: WorldviewDefinition = {
    ...base,
    id: id as WorldviewId,
    name,
    subtitle: 'CUSTOM WORLDVIEW · OMNI-EVOLVE',
    themeStyle: '自訂進化世界觀',
    baseName: hubLabel,
    artifactCore: `${name}・元鑰核心`,
    resourceName: shardLabel,
    companionName,
    companionMotto: input.motto?.trim() ? `「${input.motto.trim()}」` : '「以自身意志編織無限進化」',
    companionGlyph: '✶',
    dialogues: {
      checkIn: `${companionName}向你致意！${hubLabel}已校準完畢，準備好推進今日的第一項${questLabel}了嗎？`,
      taskDone: `太棒了！這項${questLabel}已圓滿完成，${xpLabel}與${shardLabel}正在累積。`,
      sealedComfort: '偶爾停下腳步也沒關係，連續兩次封緘後第三回合會自動免疫解除，我們隨時再出發。',
      journalPrompt: '今天辛苦了，要不要把今日的突破與體悟收進記憶琥珀？',
    },
    vocab: {
      ...base.vocab,
      hub: hubLabel,
      quests: questLabel,
      oaths: oathLabel,
      xp: xpLabel,
      shards: shardLabel,
    },
  };

  return {
    state: {
      ...state,
      worldviewId: id,
      customWorldviews: [custom, ...state.customWorldviews],
      gennieXp: state.gennieXp + 25,
    },
    worldview: custom,
  };
}

export function checkAndUnlockAchievements(state: RpgAppState): {
  state: RpgAppState;
  newlyUnlocked: readonly string[];
} {
  const deliveredCount = state.quests.filter((q) => q.status === 'done').length;
  const doneOaths = state.oaths.filter((o) => o.status === 'done').length;
  const ownedCount = Object.values(state.collection).filter((c) => c > 0).length;

  const unlockedSet = new Set(state.achievements);
  const newlyUnlocked: string[] = [];
  let bonusShards = 0;

  const checks: Array<[string, boolean]> = [
    ['FIRST-DELIVERY', deliveredCount >= 1],
    ['AMBER-KEEPER', state.chronicles.length >= 3],
    ['OATH-FULFILLED', doneOaths >= 1],
    ['SEAL-BREAKER-01', state.styxRestartsCompleted >= 1],
    ['ARCHIVE-COLLECTOR', ownedCount >= 5],
    ['OMNI-BRAIN-01', state.omniNotes.filter((n) => n.tags.length > 0).length >= 2],
    ['CENTURY-COURIER-01', deliveredCount >= 100],
  ];

  for (const [code, passed] of checks) {
    if (passed && !unlockedSet.has(code)) {
      unlockedSet.add(code);
      newlyUnlocked.push(code);
      const def = ACHIEVEMENT_DEFS.find((a) => a.code === code);
      if (def) bonusShards += def.rewardShards;
    }
  }

  if (newlyUnlocked.length === 0) {
    return { state, newlyUnlocked };
  }

  return {
    state: {
      ...state,
      achievements: Array.from(unlockedSet),
      shards: state.shards + bonusShards,
    },
    newlyUnlocked,
  };
}

export function performDailyCheckin(
  state: RpgAppState,
  todayStr = getTodayKey()
): { state: RpgAppState; alreadyCheckedIn: boolean; xpGain: number; shardGain: number } {
  if (state.lastCheckinDate === todayStr) {
    return { state, alreadyCheckedIn: true, xpGain: 0, shardGain: 0 };
  }
  const newStreak = state.streak + 1;
  const beaconLv = state.buildings['beacon-tower'] ?? 1;
  const starBonus = computeActiveStarChartBonuses(state);
  const rawXp = 20 + Math.min(50, newStreak * 5);
  const xpGain = Math.round(rawXp * (1 + starBonus.xpBonusPct / 100));
  const shardGain = 15 + beaconLv * 5;
  const prog = computeProgressionShardRewards(state, xpGain);
  const next: RpgAppState = {
    ...state,
    streak: newStreak,
    lastCheckinDate: todayStr,
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + 15,
    shards: state.shards + shardGain,
    omniElementShards: state.omniElementShards + prog.elementShards,
    starChartShards: state.starChartShards + prog.starShards,
    heroStats: gainHeroStat(state.heroStats, 'luk', 1),
    idleDomains: { ...state.idleDomains, energy: state.idleDomains.energy + 20 },
    dailyLog: recordDailyActivity(state.dailyLog, { xp: xpGain }, todayStr),
  };
  return { state: next, alreadyCheckedIn: false, xpGain, shardGain };
}

function maybeAppendScheduledReminder(
  reminders: readonly SmartReminderItem[],
  title: string,
  schedule?: UnifiedScheduleConfig,
  fallbackDate = getTodayKey()
): readonly SmartReminderItem[] {
  if (!schedule || !schedule.reminderEnabled || !schedule.triggerTime) {
    return reminders;
  }
  const rem: SmartReminderItem = {
    id: `rem-auto-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    dateKey: schedule.triggerDate || fallbackDate,
    time: schedule.triggerTime,
    repeat: mapScheduleToReminderRepeat(schedule),
    done: false,
    createdAt: formatShortTimestamp(),
  };
  return [rem, ...reminders];
}

export interface AddQuestInput {
  readonly title: string;
  readonly description?: string;
  readonly xp: number;
  readonly steps?: readonly string[];
  readonly reminder?: boolean;
  readonly calendar?: boolean;
  readonly deliverNow?: boolean;
  readonly slotRow?: QuestSlotRow;
  readonly domain?: QuestDomain;
  readonly questAttr?: HeroStatKey;
  readonly schedule?: UnifiedScheduleConfig;
}

export function addQuest(
  state: RpgAppState,
  input: AddQuestInput,
  todayStr = getTodayKey()
): { state: RpgAppState; quest: RpgQuest; newlyUnlocked: readonly string[]; queuedToBackline?: boolean } {
  const title = input.title.trim() || '未命名特急件';
  const forgeLv = state.buildings['alchemy-forge'] ?? 0;
  const totalXp = input.xp + forgeLv * 5;
  const shards = Math.max(10, Math.round(input.xp * 0.4));
  const nowStr = formatShortTimestamp();
  const deliverNow = input.deliverNow === true;

  const frontCap = getFrontlineCap(state); // 同時活躍佇列上限 5 個（靜默領域時 2 個）
  const activeFrontCount = state.quests.filter(
    (q) => q.status === 'active' && normalizeQuestRow(q.slotRow) === 'front'
  ).length;
  const isExplicitQuadrant =
    input.slotRow === 'q1' || input.slotRow === 'q2' || input.slotRow === 'q3' || input.slotRow === 'q4';
  const requestedRow: QuestSlotRow = isExplicitQuadrant
    ? input.slotRow!
    : normalizeQuestRow(input.slotRow);
  let resolvedRow: QuestSlotRow = input.slotRow ? requestedRow : activeFrontCount < frontCap ? 'q1' : 'q3';
  let queuedToBackline = false;
  if (!deliverNow && (resolvedRow === 'front' || resolvedRow === 'q1') && activeFrontCount >= frontCap) {
    resolvedRow = isExplicitQuadrant ? 'q3' : 'back';
    queuedToBackline = true;
  }
  const resolvedDomain: QuestDomain = input.domain ?? 'olympus';
  const cleanDesc = (input.description ?? '').trim();
  const resolvedAttr: HeroStatKey =
    input.questAttr ?? detectQuestStarAttr(title, cleanDesc, resolvedDomain);

  const quest: RpgQuest = {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    description: cleanDesc,
    xp: totalXp,
    shards,
    glyph: state.seal.glyph,
    sealName: state.seal.name,
    steps: (input.steps ?? []).map((text, idx) => ({
      id: `st-${idx}-${Date.now()}`,
      text,
      done: deliverNow,
    })),
    reminder: Boolean(input.reminder || input.schedule?.reminderEnabled),
    calendar: Boolean(input.calendar),
    status: deliverNow ? 'done' : 'active',
    sealCount: 0,
    sealImmune: false,
    createdAt: nowStr,
    createdAtMs: Date.now(),
    deliveredAt: deliverNow ? nowStr : undefined,
    slotRow: resolvedRow,
    domain: resolvedDomain,
    questAttr: resolvedAttr,
    schedule: input.schedule,
  };

  const deliverProg = deliverNow ? computeProgressionShardRewards(state, totalXp) : { elementShards: 0, starShards: 0 };
  const statDelta = Math.max(1, Math.round(totalXp / 25));

  let next: RpgAppState = {
    ...state,
    quests: [quest, ...state.quests],
    reminders: maybeAppendScheduledReminder(
      state.reminders ?? [],
      `⚔️ 任務：${title}`,
      input.schedule,
      todayStr
    ),
    xp: deliverNow ? state.xp + totalXp : state.xp,
    gennieXp: deliverNow ? state.gennieXp + 10 : state.gennieXp,
    shards: deliverNow ? state.shards + shards : state.shards,
    omniElementShards: state.omniElementShards + deliverProg.elementShards,
    starChartShards: state.starChartShards + deliverProg.starShards,
    heroStats: deliverNow ? gainHeroStat(state.heroStats, resolvedAttr, statDelta) : state.heroStats,
    idleDomains: deliverNow
      ? { ...state.idleDomains, energy: state.idleDomains.energy + 40 }
      : state.idleDomains,
    starlight: deliverNow ? Math.min(9, state.starlight + 1) : state.starlight,
    domainCompletions: deliverNow
      ? {
          ...state.domainCompletions,
          [resolvedDomain]: (state.domainCompletions[resolvedDomain] ?? 0) + 1,
        }
      : state.domainCompletions,
    dailyLog: deliverNow
      ? recordDailyActivity(state.dailyLog, { xp: totalXp, quests: 1 }, todayStr)
      : state.dailyLog,
  };

  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return { state: next, quest, newlyUnlocked: ach.newlyUnlocked, queuedToBackline };
}

export function toggleQuestStep(state: RpgAppState, questId: string, stepId: string): RpgAppState {
  return {
    ...state,
    quests: state.quests.map((q) =>
      q.id !== questId
        ? q
        : {
            ...q,
            steps: q.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)),
          }
    ),
  };
}

export function deliverQuest(
  state: RpgAppState,
  questId: string,
  todayStr = getTodayKey()
): {
  state: RpgAppState;
  quest: RpgQuest | null;
  newlyUnlocked: readonly string[];
  briefcaseTriggered: boolean;
  statKey?: HeroStatKey;
  statGain?: number;
  starShardsGain?: number;
} {
  const target = state.quests.find((q) => q.id === questId);
  if (!target || target.status === 'done') {
    return { state, quest: null, newlyUnlocked: [], briefcaseTriggered: false };
  }

  const statKey = resolveQuestStatKey(target);
  const cycleRes = advanceScheduleCycle(target.schedule);
  const delivered: RpgQuest = {
    ...target,
    questAttr: statKey,
    schedule: cycleRes.next,
    status: cycleRes.allCyclesFinished ? 'done' : 'active',
    deliveredAt: formatShortTimestamp(),
    steps: target.steps.map((s) => ({ ...s, done: cycleRes.allCyclesFinished })),
  };

  const hasBriefcase =
    state.equipped_artifacts.relic_id === 'DC01-006' || (state.collection['item:DC01-006'] ?? 0) > 0;
  const todayQuestsAfter = (state.dailyLog[todayStr]?.quests ?? 0) + 1;
  const briefcaseTriggered = hasBriefcase && todayQuestsAfter >= 3;
  const bonusXp = briefcaseTriggered ? Math.max(5, Math.round(target.xp * 0.1)) : 0;
  const bonusShards = briefcaseTriggered ? 10 : 0;
  const starBonus = computeActiveStarChartBonuses(state);
  const quad = normalizeQuestQuadrant(target.slotRow);
  const quadDef = getQuadrantDef(quad);
  const gainedXp = Math.round(
    (target.xp + bonusXp) * quadDef.xpMult * (1 + starBonus.xpBonusPct / 100)
  );
  const prog = computeProgressionShardRewards(state, gainedXp);
  const heroLv = computeLevelInfo(state.xp, state.worldviewId).level;
  const econMult = computeShardEconomyMultiplier(state.streak, heroLv);
  const scaledQuestShards = Math.round((target.shards + bonusShards) * econMult);
  const starOverflow = applyCappedEnergyWithOverflow(state.starlight, 1);
  const soulDelta = target.sealImmune || target.sealCount > 0 ? 1 : 0;
  const soulOverflow = applyCappedEnergyWithOverflow(state.soulEnergy, soulDelta);
  const statGain = Math.max(1, Math.round(target.xp / 25));
  const dom: QuestDomain = target.domain ?? 'olympus';

  let next: RpgAppState = {
    ...state,
    quests: state.quests.map((q) => (q.id === questId ? delivered : q)),
    xp: state.xp + gainedXp,
    gennieXp: state.gennieXp + 10,
    shards: state.shards + scaledQuestShards + starOverflow.overflowShards + soulOverflow.overflowShards,
    omniElementShards: state.omniElementShards + prog.elementShards + quadDef.bonusElementShards,
    starChartShards:
      state.starChartShards +
      prog.starShards +
      quadDef.bonusStarShards +
      starOverflow.overflowStarShards +
      soulOverflow.overflowStarShards,
    heroStats: gainHeroStat(state.heroStats, statKey, statGain),
    idleDomains: { ...state.idleDomains, energy: state.idleDomains.energy + 40 },
    starlight: starOverflow.next,
    soulEnergy: soulOverflow.next,
    domainCompletions: {
      ...state.domainCompletions,
      [dom]: (state.domainCompletions[dom] ?? 0) + 1,
    },
    dailyLog: recordDailyActivity(state.dailyLog, { xp: gainedXp, quests: 1 }, todayStr),
    styxRestartsCompleted:
      target.sealImmune || target.sealCount > 0
        ? state.styxRestartsCompleted + 1
        : state.styxRestartsCompleted,
  };

  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return {
    state: next,
    quest: delivered,
    newlyUnlocked: ach.newlyUnlocked,
    briefcaseTriggered,
    statKey,
    statGain,
    starShardsGain: prog.starShards + quadDef.bonusStarShards,
  };
}

export function sealDelayQuest(
  state: RpgAppState,
  questId: string
): { state: RpgAppState; triggeredImmunity: boolean; newSealCount: number } {
  const target = state.quests.find((q) => q.id === questId);
  if (!target || target.status === 'done') {
    return { state, triggeredImmunity: false, newSealCount: 0 };
  }

  // 聖域模式（0.8x）：不觸發任何延期封緘警告
  if (state.difficultyMode === 'sanctuary') {
    return { state, triggeredImmunity: false, newSealCount: target.sealCount };
  }

  // DC02-009 斯提克斯·數據靜默領域：免疫延期扣分（不增加封緘，直接安全移往後排）
  const env = getEnvCardById(state.daily_draw.environment_card_id);
  if (env.noDelayPenalty) {
    return {
      state: {
        ...state,
        quests: state.quests.map((q) =>
          q.id === questId ? { ...q, slotRow: 'q3' as const } : q
        ),
      },
      triggeredImmunity: false,
      newSealCount: target.sealCount,
    };
  }

  if (target.sealCount >= 2) {
    const next: RpgAppState = {
      ...state,
      quests: state.quests.map((q) =>
        q.id === questId ? { ...q, sealCount: 0, sealImmune: true } : q
      ),
    };
    return { state: next, triggeredImmunity: true, newSealCount: 0 };
  }

  const nextCount = target.sealCount + 1;
  const next: RpgAppState = {
    ...state,
    quests: state.quests.map((q) =>
      q.id === questId ? { ...q, sealCount: nextCount, sealImmune: false } : q
    ),
  };
  return { state: next, triggeredImmunity: false, newSealCount: nextCount };
}

function applyChapterFixedGifts(
  state: RpgAppState,
  fromStage: number,
  toStage: number
): { state: RpgAppState; grantedCardNames: string[] } {
  let nextCollection = { ...state.collection };
  let nextHand = [...state.daily_draw.hand_card_ids];
  let nextEquip = { ...state.equipped_artifacts };
  let nextEnvId = state.daily_draw.environment_card_id;
  const grantedCardNames: string[] = [];

  for (const gift of ONBOARDING_CHAPTER_FIXED_CARDS) {
    if (gift.stage < fromStage || gift.stage > toStage) continue;
    for (const cid of gift.collectionIds) {
      nextCollection[cid] = Math.max(1, nextCollection[cid] ?? 0);
    }
    for (const hid of gift.handCardIds) {
      if (!nextHand.includes(hid)) {
        nextHand.push(hid);
      }
    }
    if (gift.equipWeaponId && !nextEquip.weapon_id) {
      nextEquip = { ...nextEquip, weapon_id: gift.equipWeaponId };
    }
    if (gift.equipRelicId && !nextEquip.relic_id) {
      nextEquip = { ...nextEquip, relic_id: gift.equipRelicId };
    }
    if (gift.equipModuleIds && gift.equipModuleIds.length > 0) {
      const existingMods = Array.isArray(nextEquip.system_modules) ? nextEquip.system_modules : [];
      nextEquip = {
        ...nextEquip,
        system_modules: Array.from(new Set([...existingMods, ...gift.equipModuleIds])),
      };
    }
    if (gift.envCardId) {
      nextEnvId = gift.envCardId;
    }
    grantedCardNames.push(gift.giftSummary);
  }

  return {
    state: {
      ...state,
      collection: nextCollection,
      equipped_artifacts: nextEquip,
      daily_draw: {
        ...state.daily_draw,
        environment_card_id: nextEnvId,
        hand_card_ids: nextHand.slice(0, 7),
      },
    },
    grantedCardNames,
  };
}

/** 推進漫畫式新手 Onboarding 進度（1..6，每話固定贈送基本卡牌，學完即擁有完整起手一套牌） */
export function advanceOnboardingStage(
  state: RpgAppState,
  targetStage: number
): { state: RpgAppState; newlyAdvanced: boolean; completedAll: boolean; grantedGiftText?: string } {
  const clamped = Math.max(1, Math.min(6, Math.floor(targetStage)));
  const cur = Math.max(1, Math.min(6, state.onboardingStage ?? 1));
  const newlyAdvanced = clamped > cur || (clamped === 6 && !state.onboardingCompleted);
  const completedAll = clamped >= 6;
  if (!newlyAdvanced) {
    return { state, newlyAdvanced: false, completedAll: state.onboardingCompleted };
  }
  // 完成第 cur 話（或跳躍到 clamped）時發放對應話數的固定基本卡片
  const giftThrough = completedAll ? 6 : Math.max(1, clamped - 1);
  const gifted = applyChapterFixedGifts(state, 1, giftThrough);
  const elemGain = completedAll && !state.onboardingCompleted ? 50 : 10;
  const starGain = completedAll && !state.onboardingCompleted ? 15 : 3;
  const crystalGain = completedAll && !state.onboardingCompleted ? 20 : 5;
  return {
    state: {
      ...gifted.state,
      onboardingStage: Math.max(cur, clamped),
      onboardingCompleted: state.onboardingCompleted || completedAll,
      onboardingVersion: ONBOARDING_VERSION,
      omniElementShards: gifted.state.omniElementShards + elemGain,
      starChartShards: gifted.state.starChartShards + starGain,
      elementalCrystals: Math.min(CRYSTAL_MAX_CAP, gifted.state.elementalCrystals + crystalGain),
    },
    newlyAdvanced: true,
    completedAll,
    grantedGiftText: gifted.grantedCardNames[gifted.grantedCardNames.length - 1],
  };
}

/** 一鍵解鎖全部新手階段並補發全套 6 話固定基本起手牌組與雙神器 */
export function completeAllOnboarding(state: RpgAppState): RpgAppState {
  const gifted = applyChapterFixedGifts(state, 1, 6);
  if (state.onboardingCompleted && state.onboardingStage >= 6) {
    return { ...gifted.state, onboardingVersion: ONBOARDING_VERSION };
  }
  return {
    ...gifted.state,
    onboardingStage: 6,
    onboardingCompleted: true,
    onboardingVersion: ONBOARDING_VERSION,
    omniElementShards: gifted.state.omniElementShards + 35,
    starChartShards: gifted.state.starChartShards + 10,
  };
}

/** 儲存／取消儲存指定章節（1..6）之一頁式四格漫畫至典藏庫 */
export function toggleSaveOnboardingComicStage(
  state: RpgAppState,
  stage: number
): { state: RpgAppState; saved: boolean } {
  const clamped = Math.max(1, Math.min(6, Math.floor(stage)));
  const prev = state.savedOnboardingComics ?? [];
  const exists = prev.includes(clamped);
  const nextSaved = exists ? prev.filter((s) => s !== clamped) : [...prev, clamped].sort((a, b) => a - b);
  return {
    state: {
      ...state,
      savedOnboardingComics: nextSaved,
    },
    saved: !exists,
  };
}

/**
 * 新手教學畢業獎勵：免費抽取 3 張不重複實圖卡牌（保底 1 張 SSR/UR/SEC ＋ 1 張 SR+），
 * 寫入收藏並贈送 +50 XP、+30 ✦ 原初碎片與 +2 LUK（防止重複領獎，已領過可重溫原 3 張卡面）。
 */
export function claimOnboardingBonusThreePack(
  state: RpgAppState,
  rng: () => number = Math.random,
  todayStr = getTodayKey()
): {
  state: RpgAppState;
  pulled: readonly CatalogItem[];
  alreadyClaimed: boolean;
  newlyUnlocked: readonly string[];
} {
  if (state.onboardingBonusPackClaimed && (state.onboardingBonusCardIds?.length ?? 0) === 3) {
    const prevCards = (state.onboardingBonusCardIds ?? [])
      .map((id) => COLLECTION_CATALOG.find((c) => c.id === id))
      .filter((c): c is CatalogItem => Boolean(c));
    return {
      state,
      pulled: prevCards.length === 3 ? prevCards : COLLECTION_CATALOG.slice(0, 3),
      alreadyClaimed: true,
      newlyUnlocked: [],
    };
  }

  const pickDistinct = (pool: readonly CatalogItem[], exclude: Set<string>): CatalogItem => {
    const filtered = pool.filter((c) => !exclude.has(c.id));
    const usable = filtered.length > 0 ? filtered : COLLECTION_CATALOG.filter((c) => !exclude.has(c.id));
    const finalPool = usable.length > 0 ? usable : COLLECTION_CATALOG;
    const picked = finalPool[Math.floor(rng() * finalPool.length) % finalPool.length]!;
    exclude.add(picked.id);
    return picked;
  };

  const pickedIds = new Set<string>();
  const highPool = COLLECTION_CATALOG.filter(
    (c) => c.rarity === 'SSR' || c.rarity === 'UR' || c.rarity === 'SEC'
  );
  const midPool = COLLECTION_CATALOG.filter((c) => c.rarity === 'SR' || c.rarity === 'SSR');

  const card1 = pickDistinct(highPool, pickedIds);
  const card2 = pickDistinct(midPool, pickedIds);
  const roll = rng() * 100;
  const thirdPool =
    roll < 15
      ? COLLECTION_CATALOG.filter((c) => c.rarity === 'UR' || c.rarity === 'SEC')
      : roll < 45
        ? COLLECTION_CATALOG.filter((c) => c.rarity === 'SSR')
        : roll < 80
          ? COLLECTION_CATALOG.filter((c) => c.rarity === 'SR')
          : COLLECTION_CATALOG.filter((c) => c.rarity === 'R' || c.rarity === 'C');
  const card3 = pickDistinct(thirdPool, pickedIds);

  const pulled: readonly CatalogItem[] = [card1, card2, card3];
  const nextCollection: Record<string, number> = { ...state.collection };
  for (const card of pulled) {
    nextCollection[card.id] = (nextCollection[card.id] ?? 0) + 1;
  }

  let next: RpgAppState = {
    ...state,
    xp: state.xp + 50,
    shards: state.shards + 30,
    gennieXp: state.gennieXp + 25,
    heroStats: gainHeroStat(state.heroStats, 'luk', 2),
    collection: nextCollection,
    dailyLog: recordDailyActivity(state.dailyLog, { xp: 50 }, todayStr),
    onboardingStage: 6,
    onboardingCompleted: true,
    onboardingVersion: ONBOARDING_VERSION,
    onboardingBonusPackClaimed: true,
    onboardingBonusCardIds: pulled.map((c) => c.id),
  };

  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return {
    state: next,
    pulled,
    alreadyClaimed: false,
    newlyUnlocked: ach.newlyUnlocked,
  };
}

export function canUseSilverCane(state: RpgAppState, todayStr = getTodayKey()): boolean {
  if ((state.collection['item:DC01-007'] ?? 0) <= 0) return false;
  if (!state.lastSilverCaneDate) return true;
  const diffDays = (new Date(todayStr).getTime() - new Date(state.lastSilverCaneDate).getTime()) / 86_400_000;
  return diffDays >= 7;
}

export function useSilverCaneUnseal(
  state: RpgAppState,
  questId: string,
  todayStr = getTodayKey()
): { state: RpgAppState; ok: boolean; error?: string } {
  if (!canUseSilverCane(state, todayStr)) {
    return { state, ok: false, error: '純銀羽翼刺針手杖每週僅可使用 1 次（冷卻中或尚未獲得）' };
  }
  const target = state.quests.find((q) => q.id === questId);
  if (!target || target.status === 'done' || target.sealCount === 0) {
    return { state, ok: false, error: '此任務目前沒有需要解除的封緘' };
  }
  const next: RpgAppState = {
    ...state,
    lastSilverCaneDate: todayStr,
    shards: state.shards + 10,
    styxRestartsCompleted: state.styxRestartsCompleted + 1,
    quests: state.quests.map((q) =>
      q.id === questId ? { ...q, sealCount: 0, sealImmune: true } : q
    ),
  };
  return { state: next, ok: true };
}

export function removeQuest(state: RpgAppState, questId: string): RpgAppState {
  return {
    ...state,
    quests: state.quests.filter((q) => q.id !== questId),
  };
}

export interface AddHabitOptions {
  readonly icon?: string;
  readonly color?: string;
  readonly category?: HabitCategory;
  readonly targetPerWeek?: number;
  readonly reminderTime?: string;
  readonly xpReward?: number;
  readonly schedule?: UnifiedScheduleConfig;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getHabitCheckinDates(habit: RpgHabit): readonly string[] {
  const set = new Set<string>(habit.checkinDates ?? []);
  if (habit.lastCheckinDate) set.add(habit.lastCheckinDate);
  return Array.from(set).sort();
}

export function computeHabitStreakFromDates(
  dates: readonly string[],
  referenceDateKey = getTodayKey()
): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  let cursor = set.has(referenceDateKey)
    ? referenceDateKey
    : shiftDateKey(referenceDateKey, -1);
  if (!set.has(cursor)) return 0;
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function computeBestHabitStreak(dates: readonly string[]): number {
  if (dates.length === 0) return 0;
  const sorted = Array.from(new Set(dates)).sort();
  let best = 1;
  let cur = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (shiftDateKey(sorted[i - 1]!, 1) === sorted[i]) {
      cur += 1;
      if (cur > best) best = cur;
    } else {
      cur = 1;
    }
  }
  return best;
}

export function addHabit(
  state: RpgAppState,
  name: string,
  options: AddHabitOptions = {}
): RpgAppState {
  const clean = name.trim();
  if (!clean) return state;
  const triggerTime = options.schedule?.triggerTime || options.reminderTime?.trim() || undefined;
  const resolvedSchedule: UnifiedScheduleConfig | undefined = options.schedule
    ? { ...options.schedule, triggerTime }
    : triggerTime
      ? {
          mode: 'repeat',
          repeatRule: 'daily',
          triggerTime,
          reminderEnabled: true,
        }
      : undefined;
  const habit: RpgHabit = {
    id: `hab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: clean,
    streak: 0,
    lastCheckinDate: null,
    xpReward: options.xpReward ?? 15,
    icon: options.icon ?? '🌱',
    color: options.color ?? '#00829c',
    category: options.category ?? 'life',
    targetPerWeek: options.targetPerWeek ?? 7,
    reminderTime: triggerTime,
    schedule: resolvedSchedule,
    checkinDates: [],
    checkinNotes: {},
    bestStreak: 0,
    createdAt: getTodayKey(),
  };
  return {
    ...state,
    habits: [habit, ...state.habits],
    reminders: maybeAppendScheduledReminder(
      state.reminders ?? [],
      `${habit.icon} 習慣打卡：${clean}`,
      resolvedSchedule
    ),
  };
}

export function checkinHabit(
  state: RpgAppState,
  habitId: string,
  todayStr = getTodayKey(),
  note?: string
): { state: RpgAppState; alreadyDoneToday: boolean; xpGain: number; lanternBoosted: boolean } {
  const target = state.habits.find((h) => h.id === habitId);
  if (!target) return { state, alreadyDoneToday: false, xpGain: 0, lanternBoosted: false };
  const existingDates = getHabitCheckinDates(target);
  if (existingDates.includes(todayStr) || target.lastCheckinDate === todayStr) {
    return { state, alreadyDoneToday: true, xpGain: 0, lanternBoosted: false };
  }
  const hasLantern = (state.collection['item:DC05-003'] ?? 0) > 0;
  const starBonus = computeActiveStarChartBonuses(state);
  const xpGain = Math.round(
    (target.xpReward + (hasLantern ? 5 : 0)) * (1 + (starBonus.xpBonusPct + starBonus.focusXpPct) / 100)
  );
  const prog = computeProgressionShardRewards(state, xpGain);
  const nextDates = Array.from(new Set([...existingDates, todayStr])).sort();
  const computedStreak = computeHabitStreakFromDates(nextDates, todayStr);
  const nextStreak = Math.max(computedStreak, target.streak + 1);
  const nextBest = Math.max(target.bestStreak ?? target.streak, computeBestHabitStreak(nextDates), nextStreak);
  const latestDate = nextDates[nextDates.length - 1] ?? todayStr;
  const cleanNote = note?.trim();
  const nextNotes = cleanNote
    ? { ...(target.checkinNotes ?? {}), [todayStr]: cleanNote }
    : target.checkinNotes;

  const next: RpgAppState = {
    ...state,
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + 8,
    shards: state.shards + 5,
    omniElementShards: state.omniElementShards + prog.elementShards,
    starChartShards: state.starChartShards + prog.starShards,
    heroStats: gainHeroStat(state.heroStats, 'vit', 1),
    idleDomains: { ...state.idleDomains, energy: state.idleDomains.energy + 15 },
    dailyLog: recordDailyActivity(state.dailyLog, { xp: xpGain, habits: 1 }, todayStr),
    habits: state.habits.map((h) =>
      h.id === habitId
        ? {
            ...h,
            streak: nextStreak,
            bestStreak: nextBest,
            lastCheckinDate: latestDate,
            checkinDates: nextDates,
            checkinNotes: nextNotes,
          }
        : h
    ),
  };
  return { state: next, alreadyDoneToday: false, xpGain, lanternBoosted: hasLantern };
}

export function toggleHabitDateCheckin(
  state: RpgAppState,
  habitId: string,
  dateKey = getTodayKey(),
  note?: string
): { state: RpgAppState; checked: boolean; xpGain: number; lanternBoosted: boolean } {
  const target = state.habits.find((h) => h.id === habitId);
  if (!target) return { state, checked: false, xpGain: 0, lanternBoosted: false };
  const existingDates = getHabitCheckinDates(target);
  if (!existingDates.includes(dateKey)) {
    const res = checkinHabit(state, habitId, dateKey, note);
    return {
      state: res.state,
      checked: true,
      xpGain: res.xpGain,
      lanternBoosted: res.lanternBoosted,
    };
  }
  const nextDates = existingDates.filter((d) => d !== dateKey);
  const nextStreak = computeHabitStreakFromDates(nextDates, getTodayKey());
  const nextBest = Math.max(computeBestHabitStreak(nextDates), nextStreak);
  const latestDate = nextDates.length > 0 ? nextDates[nextDates.length - 1]! : null;
  const nextNotes = { ...(target.checkinNotes ?? {}) };
  delete nextNotes[dateKey];

  return {
    state: {
      ...state,
      habits: state.habits.map((h) =>
        h.id === habitId
          ? {
              ...h,
              streak: nextStreak,
              bestStreak: nextBest,
              lastCheckinDate: latestDate,
              checkinDates: nextDates,
              checkinNotes: nextNotes,
            }
          : h
      ),
    },
    checked: false,
    xpGain: 0,
    lanternBoosted: false,
  };
}

export function updateHabitCheckinNote(
  state: RpgAppState,
  habitId: string,
  dateKey: string,
  note: string
): RpgAppState {
  const clean = note.trim();
  return {
    ...state,
    habits: state.habits.map((h) => {
      if (h.id !== habitId) return h;
      const nextNotes = { ...(h.checkinNotes ?? {}) };
      if (clean) {
        nextNotes[dateKey] = clean;
      } else {
        delete nextNotes[dateKey];
      }
      return { ...h, checkinNotes: nextNotes };
    }),
  };
}

export function removeHabit(state: RpgAppState, habitId: string): RpgAppState {
  return { ...state, habits: state.habits.filter((h) => h.id !== habitId) };
}

export function addOath(
  state: RpgAppState,
  input: { text: string; type?: OathType; witnessName?: string }
): { state: RpgAppState; oath: RpgOath | null } {
  const text = input.text.trim();
  if (!text) return { state, oath: null };
  const oath: RpgOath = {
    id: `oath-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    text,
    type: input.type ?? 'personal',
    witnessName: input.witnessName?.trim() || undefined,
    status: 'active',
    createdAt: formatShortTimestamp(),
  };
  return { state: { ...state, oaths: [oath, ...state.oaths] }, oath };
}

export function transitionOath(
  state: RpgAppState,
  oathId: string,
  status: OathStatus,
  todayStr = getTodayKey()
): { state: RpgAppState; xpGain: number; shardGain: number; newlyUnlocked: readonly string[] } {
  const target = state.oaths.find((o) => o.id === oathId);
  if (!target) return { state, xpGain: 0, shardGain: 0, newlyUnlocked: [] };

  const aegisLv = state.buildings['aegis-wall'] ?? 0;
  const starBonus = computeActiveStarChartBonuses(state);
  const xpGain =
    status === 'done' && target.status !== 'done'
      ? Math.round(100 * (1 + starBonus.xpBonusPct / 100))
      : 0;
  const shardGain = status === 'done' && target.status !== 'done' ? 40 + aegisLv * 15 : 0;
  const prog = computeProgressionShardRewards(state, xpGain);
  const restartedFromStyx = target.status === 'styx' && status === 'active';
  const completedAfterRestart = status === 'done' && Boolean(target.restartedFromStyx);

  let next: RpgAppState = {
    ...state,
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + (xpGain > 0 ? 25 : 0),
    shards: state.shards + shardGain,
    omniElementShards: state.omniElementShards + prog.elementShards,
    starChartShards: state.starChartShards + prog.starShards,
    heroStats: xpGain > 0 ? gainHeroStat(state.heroStats, 'vit', 2) : state.heroStats,
    idleDomains: {
      ...state.idleDomains,
      energy: state.idleDomains.energy + (xpGain > 0 ? 50 : 0),
    },
    starlight:
      xpGain > 0 && !completedAfterRestart
        ? Math.min(9, state.starlight + 2)
        : state.starlight,
    soulEnergy:
      completedAfterRestart || restartedFromStyx
        ? Math.min(9, state.soulEnergy + (completedAfterRestart ? 2 : 1))
        : state.soulEnergy,
    dailyLog: xpGain > 0 ? recordDailyActivity(state.dailyLog, { xp: xpGain }, todayStr) : state.dailyLog,
    styxRestartsCompleted:
      restartedFromStyx || completedAfterRestart
        ? state.styxRestartsCompleted + 1
        : state.styxRestartsCompleted,
    oaths: state.oaths.map((o) =>
      o.id === oathId
        ? { ...o, status, restartedFromStyx: o.restartedFromStyx || restartedFromStyx }
        : o
    ),
  };

  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return { state: next, xpGain, shardGain, newlyUnlocked: ach.newlyUnlocked };
}

export function shareOathToCommunity(
  state: RpgAppState,
  oathId: string,
  tag = '#自律挑戰'
): RpgAppState {
  const target = state.oaths.find((o) => o.id === oathId);
  if (!target || target.sharedToCommunity) return state;
  const alliance = state.alliance ?? createInitialAllianceState();
  const post: CommunityPost = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    oathId: target.id,
    title: target.text,
    type: target.type,
    witnessName: target.witnessName,
    tag,
    cheers: 1,
    referralCode: alliance.referralCode,
    date: formatShortTimestamp(),
  };
  return {
    ...state,
    xp: state.xp + 15,
    oaths: state.oaths.map((o) => (o.id === oathId ? { ...o, sharedToCommunity: true } : o)),
    communityPosts: [post, ...state.communityPosts],
    alliance: recordAllianceReferralEvent(alliance, { type: 'oath_share' }),
  };
}

export function cheerCommunityPost(state: RpgAppState, postId: string): RpgAppState {
  const exists = state.communityPosts.some((p) => p.id === postId);
  if (!exists) return state;
  return {
    ...state,
    xp: state.xp + 5,
    heroStats: gainHeroStat(state.heroStats, 'luk', 1),
    communityPosts: state.communityPosts.map((p) =>
      p.id === postId ? { ...p, cheers: (p.cheers ?? 0) + 1 } : p
    ),
  };
}

export function adoptCommunityOath(
  state: RpgAppState,
  postId: string
): { state: RpgAppState; oath: RpgOath | null } {
  const post = state.communityPosts.find((p) => p.id === postId);
  if (!post) return { state, oath: null };
  return addOath(state, {
    text: post.title,
    type: 'public',
    witnessName: post.witnessName || '社群盟友',
  });
}

export function addChronicle(
  state: RpgAppState,
  input: { env: string; highlight: string; lesson: string; release: string },
  todayStr = getTodayKey()
): { state: RpgAppState; entry: RpgChronicle | null; xpGain: number; newlyUnlocked: readonly string[] } {
  const highlight = input.highlight.trim();
  const lesson = input.lesson.trim();
  const release = input.release.trim();
  if (!highlight && !lesson) {
    return { state, entry: null, xpGain: 0, newlyUnlocked: [] };
  }
  const archiveLv = state.buildings['star-archive'] ?? 0;
  const envCard = getEnvCardById(state.daily_draw.environment_card_id);
  const starBonus = computeActiveStarChartBonuses(state);
  const xpGain = Math.round((30 + archiveLv * 5 + (envCard.wisdomBonusXp ?? 0)) * (1 + starBonus.xpBonusPct / 100));
  const prog = computeProgressionShardRewards(state, xpGain);
  const entry: RpgChronicle = {
    id: `chr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    date: formatShortTimestamp(),
    env: input.env,
    sealGlyph: state.seal.glyph,
    sealName: state.seal.name,
    highlight,
    lesson,
    release,
  };
  const starOverflow = applyCappedEnergyWithOverflow(state.starlight, 1);
  const heroLv = computeLevelInfo(state.xp, state.worldviewId).level;
  const chrShards = Math.round(15 * computeShardEconomyMultiplier(state.streak, heroLv));
  let next: RpgAppState = {
    ...state,
    chronicles: [entry, ...state.chronicles],
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + 15,
    shards: state.shards + chrShards + starOverflow.overflowShards,
    omniElementShards: state.omniElementShards + prog.elementShards,
    starChartShards: state.starChartShards + prog.starShards + starOverflow.overflowStarShards,
    heroStats: gainHeroStat(state.heroStats, 'wis', 1),
    idleDomains: { ...state.idleDomains, energy: state.idleDomains.energy + 25 },
    starlight: starOverflow.next,
    domainCompletions: {
      ...state.domainCompletions,
      heliopolis: (state.domainCompletions.heliopolis ?? 0) + 1,
    },
    dailyLog: recordDailyActivity(state.dailyLog, { xp: xpGain, chronicles: 1 }, todayStr),
  };
  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return { state: next, entry, xpGain, newlyUnlocked: ach.newlyUnlocked };
}

export function removeChronicle(state: RpgAppState, chronicleId: string): RpgAppState {
  return { ...state, chronicles: state.chronicles.filter((c) => c.id !== chronicleId) };
}

export function pullGachaPack(
  state: RpgAppState,
  rng: () => number = Math.random
): { state: RpgAppState; pulled: readonly CatalogItem[]; error?: string; newlyUnlocked: readonly string[] } {
  const cost = 100;
  if (state.shards < cost) {
    return { state, pulled: [], error: '碎片不足 100，完成特急件或每日校準可獲得碎片！', newlyUnlocked: [] };
  }

  const pulled: CatalogItem[] = [];
  const nextCollection: Record<string, number> = { ...state.collection };

  for (let i = 0; i < 3; i++) {
    const r = rng() * 100;
    let pool: readonly CatalogItem[];
    if (r < 3) {
      pool = COLLECTION_CATALOG.filter((c) => c.rarity === 'UR' || c.rarity === 'SEC');
    } else if (r < 13) {
      pool = COLLECTION_CATALOG.filter((c) => c.rarity === 'SSR');
    } else if (r < 35) {
      pool = COLLECTION_CATALOG.filter((c) => c.rarity === 'SR');
    } else {
      pool = COLLECTION_CATALOG.filter((c) => c.rarity === 'C' || c.rarity === 'R');
    }
    const fallbackPool = pool.length > 0 ? pool : COLLECTION_CATALOG;
    const picked = fallbackPool[Math.floor(rng() * fallbackPool.length) % fallbackPool.length]!;
    pulled.push(picked);
    nextCollection[picked.id] = (nextCollection[picked.id] ?? 0) + 1;
  }

  let next: RpgAppState = {
    ...state,
    shards: state.shards - cost,
    gennieXp: state.gennieXp + 10,
    collection: nextCollection,
  };
  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return { state: next, pulled, newlyUnlocked: ach.newlyUnlocked };
}

export interface StarlightSummonResultItem {
  readonly card: TcgMasterCard;
  readonly isNew: boolean;
  readonly bonusShards: number;
}

/** 星輝召喚門：消耗星輝 (1 點單抽 / 3 點三連保底 SR+) 抽取 OmniCard_TCG 全 124 張正典卡池 */
export function summonOmniCardWithStarlight(
  state: RpgAppState,
  drawCount: 1 | 3 = 1,
  rng: () => number = Math.random
): {
  state: RpgAppState;
  summoned: readonly StarlightSummonResultItem[];
  totalBonusShards: number;
  error?: string;
  newlyUnlocked: readonly string[];
} {
  const starlightCost = drawCount;
  if (state.starlight < starlightCost) {
    return {
      state,
      summoned: [],
      totalBonusShards: 0,
      error: `星輝不足 ${starlightCost}（目前 ${state.starlight}/9），完成特急件或每日簽到可獲得星輝！`,
      newlyUnlocked: [],
    };
  }

  const pickByRarity = (guaranteesHigh: boolean): TcgMasterCard => {
    const r = rng() * 100;
    let pool: readonly TcgMasterCard[];
    if (r < 3) {
      pool = TCG_MASTER_124.filter((c) => c.rarity === 'SEC');
    } else if (r < 10) {
      pool = TCG_MASTER_124.filter((c) => c.rarity === 'UR');
    } else if (r < 25) {
      pool = TCG_MASTER_124.filter((c) => c.rarity === 'SSR');
    } else if (r < 50 || guaranteesHigh) {
      pool = TCG_MASTER_124.filter((c) => c.rarity === 'SR' || c.rarity === 'SSR' || c.rarity === 'UR');
    } else if (r < 80) {
      pool = TCG_MASTER_124.filter((c) => c.rarity === 'R');
    } else {
      pool = TCG_MASTER_124.filter((c) => c.rarity === 'C');
    }
    const safePool = pool.length > 0 ? pool : TCG_MASTER_124;
    return safePool[Math.floor(rng() * safePool.length) % safePool.length]!;
  };

  const summoned: StarlightSummonResultItem[] = [];
  const nextCollection: Record<string, number> = { ...state.collection };
  let totalBonusShards = 0;

  for (let i = 0; i < drawCount; i++) {
    const guaranteeSrPlus =
      drawCount === 3 &&
      i === 2 &&
      !summoned.some((s) => ['SR', 'SSR', 'UR', 'SEC'].includes(s.card.rarity));
    const card = pickByRarity(guaranteeSrPlus);
    const prevCount =
      (nextCollection[card.id] ?? 0) +
      (nextCollection[`courier:${card.id}`] ?? 0) +
      (nextCollection[`item:${card.id}`] ?? 0);
    const isNew = prevCount === 0;
    const bonusShards = isNew ? 0 : 12;
    totalBonusShards += bonusShards;
    nextCollection[card.id] = (nextCollection[card.id] ?? 0) + 1;
    summoned.push({ card, isNew, bonusShards });
  }

  let next: RpgAppState = {
    ...state,
    starlight: Math.max(0, state.starlight - starlightCost),
    shards: state.shards + totalBonusShards,
    gennieXp: state.gennieXp + 15 * drawCount,
    collection: nextCollection,
  };
  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return {
    state: next,
    summoned,
    totalBonusShards,
    newlyUnlocked: ach.newlyUnlocked,
  };
}

export const SHARD_TO_STARLIGHT_COST = 60;

/** 碎片產出動態經濟乘數（隨連勝與英雄等級最高 +75% 收益） */
export function computeShardEconomyMultiplier(streak: number, heroLevel: number): number {
  const streakBonus = Math.min(0.4, Math.floor(Math.max(0, streak) / 5) * 0.05);
  const levelBonus = Math.min(0.35, Math.floor(Math.max(0, heroLevel - 1) / 5) * 0.05);
  return Number((1 + streakBonus + levelBonus).toFixed(2));
}

/** 建築升級平滑曲線：Lv.0->1 維持 baseCost，Lv.1 以上採溫和複利成長 */
export function computeBuildingUpgradeCost(baseCost: number, currentLv: number): number {
  if (currentLv <= 0) return baseCost;
  return Math.round(baseCost * Math.pow(1.28, currentLv) + currentLv * 15);
}

/** 技能鍛鍊費用曲線：Lv.1 維持 30 碎片，隨階級線性微幅遞增 */
export function computeSkillTrainCost(currentLevel: number): number {
  if (currentLevel <= 1) return 30;
  return Math.round(30 + (currentLevel - 1) * 8);
}

/** 技能鍛鍊 XP 收益曲線（連勝加成） */
export function computeSkillTrainXpGain(streak: number): number {
  return 25 + Math.min(15, Math.floor(Math.max(0, streak) / 3) * 3);
}

/** 能量上限溢位轉化：星輝/魂能滿 9 後溢位自動轉化為碎片與星盤碎片，不浪費任何努力 */
export function applyCappedEnergyWithOverflow(
  current: number,
  delta: number,
  max = 9
): { next: number; overflowShards: number; overflowStarShards: number } {
  const raw = Math.max(0, current + delta);
  if (raw <= max) {
    return { next: raw, overflowShards: 0, overflowStarShards: 0 };
  }
  const overflow = raw - max;
  return {
    next: max,
    overflowShards: overflow * 10,
    overflowStarShards: overflow * 3,
  };
}

/** 碎片淬鍊星輝（60 碎片 -> +1 星輝，上限 9） */
export function transmuteShardsToStarlight(
  state: RpgAppState,
  amount = 1
): { state: RpgAppState; gained: number; cost: number; error?: string } {
  const safeAmt = Math.max(1, Math.floor(amount));
  if (state.starlight >= 9) {
    return { state, gained: 0, cost: 0, error: '星輝已滿 9/9，請先前往星輝召喚門抽取卡牌！' };
  }
  const actualGain = Math.min(safeAmt, 9 - state.starlight);
  const cost = actualGain * SHARD_TO_STARLIGHT_COST;
  if (state.shards < cost) {
    return { state, gained: 0, cost, error: `碎片不足 ${cost}（每 1 點星輝需 ${SHARD_TO_STARLIGHT_COST} 碎片）` };
  }
  return {
    state: {
      ...state,
      shards: state.shards - cost,
      starlight: state.starlight + actualGain,
    },
    gained: actualGain,
    cost,
  };
}

export function upgradeBuilding(
  state: RpgAppState,
  code: string,
  todayStr = getTodayKey()
): { state: RpgAppState; cost: number; newLevel: number; error?: string } {
  const def = CITADEL_BUILDINGS.find((b) => b.code === code);
  if (!def) return { state, cost: 0, newLevel: 0, error: '找不到建築定義' };
  const currentLv = state.buildings[code] ?? 0;
  const cost = computeBuildingUpgradeCost(def.baseCost, currentLv);
  if (state.shards < cost) {
    return { state, cost, newLevel: currentLv, error: `碎片不足（需要 ${cost} 碎片）` };
  }
  const newLevel = currentLv + 1;
  return {
    state: {
      ...state,
      shards: state.shards - cost,
      xp: state.xp + 25,
      dailyLog: recordDailyActivity(state.dailyLog, { xp: 25 }, todayStr),
      buildings: { ...state.buildings, [code]: newLevel },
    },
    cost,
    newLevel,
  };
}

export function trainSkill(
  state: RpgAppState,
  code: string,
  todayStr = getTodayKey()
): { state: RpgAppState; newLevel: number; error?: string } {
  const def = KEY_SKILLS.find((s) => s.code === code);
  if (!def) return { state, newLevel: 0, error: '找不到技能定義' };
  const cur = state.skills[code] ?? { level: 1, xp: 0 };
  if (cur.level >= 10) {
    return { state, newLevel: cur.level, error: '此元鑰技能已達最高 Lv.10！' };
  }
  const cost = computeSkillTrainCost(cur.level);
  if (state.shards < cost) {
    return { state, newLevel: cur.level, error: `鍛鍊技能需要 ${cost} 碎片` };
  }
  const newXp = cur.xp + computeSkillTrainXpGain(state.streak);
  const newLevel = Math.min(10, Math.floor(newXp / 50) + 1);
  return {
    state: {
      ...state,
      shards: state.shards - cost,
      xp: state.xp + 15,
      dailyLog: recordDailyActivity(state.dailyLog, { xp: 15 }, todayStr),
      skills: { ...state.skills, [code]: { level: newLevel, xp: newXp } },
    },
    newLevel,
  };
}

export function recordRealization(state: RpgAppState, text: string, todayStr = getTodayKey()): RpgAppState {
  const clean = text.trim();
  if (!clean) return state;
  const entry: RpgRealization = {
    id: `real-${Date.now()}`,
    text: clean,
    date: formatShortTimestamp(),
    worldviewId: state.worldviewId,
  };
  return {
    ...state,
    xp: state.xp + 20,
    gennieXp: state.gennieXp + 30,
    shards: state.shards + 10,
    dailyLog: recordDailyActivity(state.dailyLog, { xp: 20 }, todayStr),
    realizations: [entry, ...state.realizations],
  };
}

export function completePomodoro(
  state: RpgAppState,
  minutes: number,
  todayStr = getTodayKey()
): { state: RpgAppState; xpGain: number; shardGain: number; starlightGain: number } {
  const env = getEnvCardById(state.daily_draw.environment_card_id);
  const starBonus = computeActiveStarChartBonuses(state);
  const rawXp = Math.max(15, Math.round(minutes * 2));
  const deityBase =
    state.patronDeityId === 'takamagahara' || state.alliedBannerFactionId === 'takamagahara'
      ? Math.round(rawXp * 1.25)
      : rawXp;
  const xpGain = Math.round(deityBase * (1 + (starBonus.xpBonusPct + starBonus.focusXpPct) / 100));
  const baseShards = Math.max(8, Math.round(minutes * 0.8));
  const shardGain = env.doubleFocusShards ? baseShards * 2 : baseShards;
  const starlightGain = env.doubleFocusShards ? 2 : 1;
  const prog = computeProgressionShardRewards(state, xpGain);
  return {
    state: {
      ...state,
      xp: state.xp + xpGain,
      gennieXp: state.gennieXp + 20,
      shards: state.shards + shardGain,
      omniElementShards: state.omniElementShards + prog.elementShards,
      starChartShards: state.starChartShards + prog.starShards + 2,
      heroStats: gainHeroStat(state.heroStats, 'wis', 2),
      idleDomains: { ...state.idleDomains, energy: state.idleDomains.energy + 25 },
      starlight: Math.min(9, state.starlight + starlightGain),
      elementalCrystals: Math.min(CRYSTAL_MAX_CAP, state.elementalCrystals + 8),
      gennieMana: Math.min(MANA_MAX_CAP, state.gennieMana + 15),
      pomodoroCount: state.pomodoroCount + 1,
      domainCompletions: {
        ...state.domainCompletions,
        takamagahara: (state.domainCompletions.takamagahara ?? 0) + 1,
      },
      dailyLog: recordDailyActivity(state.dailyLog, { xp: xpGain, pomodoros: 1 }, todayStr),
    },
    xpGain,
    shardGain,
    starlightGain,
  };
}

const SOUND_PREF_KEY = 'omnikey_sound_enabled_v1';
let soundPrefMemory: boolean | null = null;

export function getSoundEnabled(): boolean {
  if (typeof localStorage === 'undefined') {
    return soundPrefMemory ?? true;
  }
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return soundPrefMemory ?? true;
    return raw !== 'false';
  } catch {
    return soundPrefMemory ?? true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  soundPrefMemory = enabled;
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function playHarmonicChime(freq = 528, dur = 0.24): void {
  if (typeof window === 'undefined' || !getSoundEnabled()) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // ignore audio block
  }
}

export async function getCloudToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const cfg = (window as unknown as { __ESGGO_CONFIG__?: { supabaseAnonKey?: string } }).__ESGGO_CONFIG__;
  if (!cfg?.supabaseAnonKey) return null;
  try {
    const client = getSupabaseBrowserClient();
    if (!client) return null;
    const { data } = await client.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function checkCloudConnection(): Promise<boolean> {
  const token = await getCloudToken();
  return Boolean(token);
}

export async function pushRpgCloudEvent(
  path: string,
  body?: Record<string, unknown>,
  method: 'POST' | 'PATCH' = 'POST'
): Promise<any | null> {
  const token = await getCloudToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * 雙向雲端水合：若已登入 Supabase，非破壞性合併雲端 RPG 角色進度、成就、體悟與公開見證
 */
export async function hydrateRpgFromCloud(localState: RpgAppState): Promise<RpgAppState | null> {
  const token = await getCloudToken();
  if (!token) return null;
  const fetchJson = async (path: string): Promise<any> => {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  };

  const [chRes, achRes, insRes, comRes, cardsRes, bldRes] = await Promise.all([
    fetchJson('/api/rpg/character'),
    fetchJson('/api/rpg/achievements'),
    fetchJson('/api/rpg/gennie/insights'),
    fetchJson('/api/rpg/community'),
    fetchJson('/api/rpg/cards'),
    fetchJson('/api/rpg/buildings'),
  ]);

  if (!chRes?.ok) return null;

  const ch = chRes.character;
  const mergedAchievements = Array.from(
    new Set([
      ...localState.achievements,
      ...((achRes?.achievements ?? []).map((a: any) => String(a.code)).filter(Boolean)),
    ])
  );

  const mergedCollection: Record<string, number> = { ...localState.collection };
  for (const c of cardsRes?.cards ?? []) {
    if (c?.card_code) {
      mergedCollection[c.card_code] = Math.max(mergedCollection[c.card_code] ?? 0, Number(c.count ?? 1));
    }
  }

  const mergedBuildings: Record<string, number> = { ...localState.buildings };
  for (const b of bldRes?.buildings ?? []) {
    if (b?.building_code) {
      mergedBuildings[b.building_code] = Math.max(mergedBuildings[b.building_code] ?? 0, Number(b.level ?? 1));
    }
  }

  const localRealTexts = new Set(localState.realizations.map((r) => r.text));
  const remoteReals: RpgRealization[] = (insRes?.insights ?? [])
    .filter((i: any) => i?.insight && !localRealTexts.has(String(i.insight)))
    .map((i: any) => ({
      id: `cloud-real-${i.id}`,
      text: String(i.insight),
      date: formatShortTimestamp(new Date(i.created_at ?? Date.now())),
      worldviewId: localState.worldviewId,
    }));

  const localPostTitles = new Set(localState.communityPosts.map((p) => p.title));
  const remotePosts: CommunityPost[] = (comRes?.posts ?? [])
    .filter((p: any) => p?.title && !localPostTitles.has(String(p.title)))
    .map((p: any) => ({
      id: `cloud-post-${p.id}`,
      title: String(p.title),
      type: (p.type === 'team' || p.type === 'public' ? p.type : 'personal') as OathType,
      witnessName: p.witness_name ?? undefined,
      date: formatShortTimestamp(new Date(p.created_at ?? Date.now())),
    }));

  return {
    ...localState,
    xp: Math.max(localState.xp, Number(ch?.xp ?? 0)),
    gennieXp: Math.max(localState.gennieXp, Number((ch as any)?.gennie_xp ?? ch?.sprite_xp ?? 0)),
    achievements: mergedAchievements,
    collection: mergedCollection,
    buildings: mergedBuildings,
    realizations: [...remoteReals, ...localState.realizations],
    communityPosts: [...remotePosts, ...localState.communityPosts],
  };
}

export async function askGennieCloudOrLocal(
  prompt: string,
  state: RpgAppState,
  onStreamChunk?: (partialText: string) => void
): Promise<{ reply: string; source: 'workers-ai' | 'local-gennie' }> {
  const token = await getCloudToken();
  const pendingTaskCount = state.quests.filter((q) => q.status === 'active').length;
  const staleInboxCount = state.quests.filter((q) => q.status === 'active' && q.sealCount > 0).length;

  const isStructuredReport = /^(🎯|🧭|📊|🃏|卡牌解析|解析\s|戰況結算|結算|最佳策略|提示下一步)/i.test(prompt.trim());
  const localBaseline = generateOmniscientGennieReply(prompt, state);

  if (token) {
    const enrichedPrompt = isStructuredReport
      ? `${prompt}\n\n[全盤系統即時脈絡]\n${buildCompactCloudSystemContext(state)}\n\n[本地精確數據校驗]\n${localBaseline}\n\n請基於上述「本地精確數據校驗」的真實數值與卡名，以萬能精靈 (OmniGennie) 身分提供更精鍊的 Cloudflare AI 戰術建議與執行重點（勿編造數字）。`
      : `${prompt}\n\n[全盤系統即時脈絡]\n${buildCompactCloudSystemContext(state)}`;
    if (onStreamChunk) {
      try {
        const streamRes = await fetch(`${API_BASE}/api/gennie/think/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            prompt: enrichedPrompt,
            valence: state.valence,
            pendingTaskCount,
            staleInboxCount,
          }),
        });
        if (streamRes.ok && streamRes.body) {
          const reader = streamRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let fullReply = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              try {
                const evt = JSON.parse(line.slice(6)) as { chunk?: string };
                if (evt.chunk) {
                  fullReply += evt.chunk;
                  onStreamChunk(fullReply);
                }
              } catch {
                // ignore partial SSE line
              }
            }
          }
          if (fullReply.trim() && !fullReply.startsWith('[AI ')) {
            return { reply: fullReply, source: 'workers-ai' };
          }
        }
      } catch {
        // fallback to standard /api/gennie/think below
      }
    }
    try {
      const res = await fetch(`${API_BASE}/api/gennie/think`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: enrichedPrompt,
          valence: state.valence,
          pendingTaskCount,
          staleInboxCount,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; reply?: string };
        if (json.ok && json.reply && !json.reply.startsWith('[AI ')) {
          return { reply: json.reply, source: 'workers-ai' };
        }
      } else {
        recordClientError('cloudflare-ai', `/api/gennie/think HTTP ${res.status}`, {
          level: 'warn',
          relayToCloud: false,
        });
      }
    } catch (err) {
      recordClientError(
        'cloudflare-ai',
        err instanceof Error ? err.message : 'Cloudflare AI request failed',
        { level: 'warn', relayToCloud: false }
      );
      // fall through to local omniscient gennie engine
    }
  }

  return {
    reply: localBaseline,
    source: 'local-gennie',
  };
}

// ==========================================================================
// JunAiKey 獨創元素引擎（12 大元素、熵減煉金爐、真相鎖、時空回音、一鍵打點）
// ==========================================================================

export function captureSpark(state: RpgAppState, text: string): { state: RpgAppState; spark: InboxSpark | null } {
  const clean = text.trim();
  if (!clean) return { state, spark: null };
  const spark: InboxSpark = {
    id: `spark-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    text: clean,
    createdAt: formatShortTimestamp(),
    timestamp: Date.now(),
  };
  return {
    state: {
      ...state,
      inbox: [spark, ...state.inbox],
      elements: chargeElements(state.elements, ['omni_perception']),
    },
    spark,
  };
}

export function promoteSparkToQuest(
  state: RpgAppState,
  sparkId: string
): { state: RpgAppState; quest: RpgQuest | null } {
  const spark = state.inbox.find((s) => s.id === sparkId);
  if (!spark) return { state, quest: null };
  const created = addQuest(state, {
    title: spark.text,
    description: '由熵減煉金爐靈感極速轉化',
    xp: 50,
    deliverNow: false,
  });
  return {
    state: {
      ...created.state,
      inbox: created.state.inbox.filter((s) => s.id !== sparkId),
      elements: chargeElements(created.state.elements, ['omni_action', 'omni_coord']),
    },
    quest: created.quest,
  };
}

export function alchemizeSparkToCard(
  state: RpgAppState,
  sparkId: string,
  tier: KnowledgeTier = 'CORE',
  elementId: OmniElementId = 'omni_create',
  todayStr = getTodayKey()
): { state: RpgAppState; card: KnowledgeCard | null } {
  const spark = state.inbox.find((s) => s.id === sparkId);
  if (!spark) return { state, card: null };
  const card: KnowledgeCard = {
    id: `kcard-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: spark.text,
    tier,
    elementId,
    createdAt: formatShortTimestamp(),
  };
  return {
    state: {
      ...state,
      xp: state.xp + 20,
      gennieXp: state.gennieXp + 15,
      shards: state.shards + 10,
      dailyLog: recordDailyActivity(state.dailyLog, { xp: 20 }, todayStr),
      inbox: state.inbox.filter((s) => s.id !== sparkId),
      knowledgeCards: [card, ...state.knowledgeCards],
      elements: chargeElements(state.elements, [elementId, 'omni_create', 'omni_learning']),
    },
    card,
  };
}

export function archiveSpark(state: RpgAppState, sparkId: string): RpgAppState {
  return {
    ...state,
    shards: state.shards + 5,
    inbox: state.inbox.filter((s) => s.id !== sparkId),
    elements: chargeElements(state.elements, ['omni_govern']),
  };
}

export function synthesizeElementCard(
  state: RpgAppState,
  elementId: OmniElementId,
  todayStr = getTodayKey()
): { state: RpgAppState; card: KnowledgeCard | null; error?: string } {
  const count = state.elements[elementId] ?? 0;
  if (count < 3) {
    return { state, card: null, error: '需要至少 3 枚該元素碎片方可進行元素合成' };
  }
  const el = OMNI_12_ELEMENTS.find((e) => e.id === elementId);
  const tier: KnowledgeTier = count >= 6 ? 'PEAK' : 'CORE';
  const card: KnowledgeCard = {
    id: `kcard-el-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: `${el?.glyph ?? '✦'} ${el?.name ?? elementId}・${tier} 共鳴晶核`,
    tier,
    elementId,
    createdAt: formatShortTimestamp(),
  };
  return {
    state: {
      ...state,
      xp: state.xp + 30,
      gennieXp: state.gennieXp + 20,
      shards: state.shards + 15,
      dailyLog: recordDailyActivity(state.dailyLog, { xp: 30 }, todayStr),
      elements: { ...state.elements, [elementId]: count - 3 },
      knowledgeCards: [card, ...state.knowledgeCards],
    },
    card,
  };
}

export async function computeRpgTruthHash(state: RpgAppState): Promise<string> {
  const payload = canonicalStringify({
    xp: state.xp,
    gennieXp: state.gennieXp,
    shards: state.shards,
    streak: state.streak,
    worldviewId: state.worldviewId,
    quests: state.quests.map((q) => ({ id: q.id, status: q.status, xp: q.xp })),
    oaths: state.oaths.map((o) => ({ id: o.id, status: o.status })),
    chronicles: state.chronicles.length,
    knowledgeCards: state.knowledgeCards.length,
    runeSlots: state.runeSlots,
    elements: state.elements,
  });

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for environments without subtle crypto
  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0').repeat(8);
}

export function recordTruthLock(
  state: RpgAppState,
  hash: string,
  summary = '全主堡狀態 SHA-256 真相鎖封印'
): RpgAppState {
  const recordCount =
    state.quests.length +
    state.oaths.length +
    state.chronicles.length +
    state.knowledgeCards.length +
    state.runeSlots.filter(Boolean).length;
  const lock: TruthLockRecord = {
    id: `tlock-${Date.now()}`,
    hash,
    date: formatShortTimestamp(),
    summary,
    recordCount,
  };
  return {
    ...state,
    gennieXp: state.gennieXp + 10,
    truthLocks: [lock, ...state.truthLocks].slice(0, 12),
    elements: chargeElements(state.elements, ['omni_govern', 'omni_memory']),
  };
}

export function pickTemporalEcho(state: RpgAppState, cursor = 0): TemporalEchoItem {
  const pool: TemporalEchoItem[] = [];
  for (const n of state.omniNotes) {
    pool.push({
      source: `萬能筆記 · ${n.title}`,
      text: n.snippets[0] ?? n.summary,
      tag: n.tags[0] ?? '#第二大腦',
    });
  }
  for (const r of state.realizations) {
    pool.push({ source: '精靈體悟', text: r.text, tag: 'EVOLVE' });
  }
  for (const c of state.chronicles) {
    if (c.lesson) pool.push({ source: `記憶琥珀 (${c.date})`, text: c.lesson, tag: 'MEMORY' });
  }
  for (const k of state.knowledgeCards) {
    pool.push({ source: `${k.tier} 知識卡`, text: k.title, tag: k.tier });
  }
  if (pool.length === 0) {
    return {
      source: '原初原則',
      text: '「送達者方可開啟」——先完成眼前最小的一步，動能自然會跟上。',
      tag: 'ROOT',
    };
  }
  const idx = ((cursor % pool.length) + pool.length) % pool.length;
  return pool[idx]!;
}

export function runGennieAutoOrganize(
  state: RpgAppState,
  truthHash: string,
  now = Date.now()
): { state: RpgAppState; archivedCount: number; unsealedCount: number } {
  const threeDaysAgo = now - 3 * 86_400_000;
  const stale = state.inbox.filter((s) => s.timestamp < threeDaysAgo);
  const keptInbox = state.inbox.filter((s) => s.timestamp >= threeDaysAgo);

  let unsealedCount = 0;
  const nextQuests = state.quests.map((q) => {
    if (q.status === 'active' && q.sealCount >= 2) {
      unsealedCount++;
      return { ...q, sealCount: 0, sealImmune: true };
    }
    return q;
  });

  const baseNext: RpgAppState = {
    ...state,
    inbox: keptInbox,
    quests: nextQuests,
    shards: state.shards + stale.length * 5 + 10,
    gennieXp: state.gennieXp + 15,
    elements: chargeElements(state.elements, ['omni_adapt', 'omni_evolve']),
  };

  const locked = recordTruthLock(
    baseNext,
    truthHash,
    `萬能精靈自動巡檢（熵減 ${stale.length} 筆・破緘 ${unsealedCount} 封）`
  );

  return { state: locked, archivedCount: stale.length, unsealedCount };
}

// ==========================================================================
// 異界符文系統（APP 串接插槽：插入符文開啟完全集成效果）
// ==========================================================================

export function getAllRunes(state: Pick<RpgAppState, 'customRunes'>): readonly OtherworldRuneDef[] {
  return [...OTHERWORLD_RUNES, ...state.customRunes];
}

export function isRuneSocketed(state: Pick<RpgAppState, 'runeSlots'>, runeId: string): boolean {
  return state.runeSlots.includes(runeId);
}

export function computeRuneResonance(state: Pick<RpgAppState, 'runeSlots'>): RuneResonanceInfo {
  const socketedCount = state.runeSlots.filter(Boolean).length;
  if (socketedCount >= RUNE_SLOT_COUNT) {
    return {
      socketedCount,
      totalSlots: RUNE_SLOT_COUNT,
      tierName: '異界完全集成・萬能元鑰覺醒',
      xpBonusPct: 20,
      shardBonus: 10,
      all12Awakened: true,
    };
  }
  if (socketedCount >= 4) {
    return {
      socketedCount,
      totalSlots: RUNE_SLOT_COUNT,
      tierName: '四象全集共鳴',
      xpBonusPct: 10,
      shardBonus: 5,
      all12Awakened: false,
    };
  }
  if (socketedCount >= 2) {
    return {
      socketedCount,
      totalSlots: RUNE_SLOT_COUNT,
      tierName: '雙星連線共鳴',
      xpBonusPct: 5,
      shardBonus: 5,
      all12Awakened: false,
    };
  }
  if (socketedCount === 1) {
    return {
      socketedCount,
      totalSlots: RUNE_SLOT_COUNT,
      tierName: '單符文集成啟動',
      xpBonusPct: 0,
      shardBonus: 2,
      all12Awakened: false,
    };
  }
  return {
    socketedCount: 0,
    totalSlots: RUNE_SLOT_COUNT,
    tierName: '尚未插入異界符文',
    xpBonusPct: 0,
    shardBonus: 0,
    all12Awakened: false,
  };
}

export function socketRune(
  state: RpgAppState,
  runeId: string,
  preferredSlotIdx = -1
): { state: RpgAppState; slotIdx: number; rune: OtherworldRuneDef | null; error?: string } {
  const all = getAllRunes(state);
  const rune = all.find((r) => r.id === runeId) ?? null;
  if (!rune) return { state, slotIdx: -1, rune: null, error: '找不到指定的異界符文' };
  if (state.runeSlots.includes(runeId)) {
    const existing = state.runeSlots.indexOf(runeId);
    return { state, slotIdx: existing, rune, error: `【${rune.runeName}】已插入第 ${existing + 1} 號插槽` };
  }

  let targetIdx = preferredSlotIdx;
  if (targetIdx < 0 || targetIdx >= RUNE_SLOT_COUNT) {
    targetIdx = state.runeSlots.findIndex((s) => s === null);
  }
  if (targetIdx < 0) {
    return { state, slotIdx: -1, rune, error: '6 座異界符文插槽已滿，請先拔除 1 枚符文再插入' };
  }

  const nextSlots = [...state.runeSlots];
  nextSlots[targetIdx] = runeId;

  const resonance = computeRuneResonance({ runeSlots: nextSlots });
  const nextElements = resonance.all12Awakened
    ? chargeElements(
        state.elements,
        OMNI_12_ELEMENTS.map((e) => e.id),
        1
      )
    : chargeElements(state.elements, [rune.elementId], 1);

  return {
    state: {
      ...state,
      runeSlots: nextSlots,
      gennieXp: state.gennieXp + 20,
      elements: nextElements,
    },
    slotIdx: targetIdx,
    rune,
  };
}

export function unsocketRune(state: RpgAppState, slotIdx: number): { state: RpgAppState; removedId: string | null } {
  if (slotIdx < 0 || slotIdx >= state.runeSlots.length) return { state, removedId: null };
  const removedId = state.runeSlots[slotIdx] ?? null;
  if (!removedId) return { state, removedId: null };
  const nextSlots = [...state.runeSlots];
  nextSlots[slotIdx] = null;
  return { state: { ...state, runeSlots: nextSlots }, removedId };
}

export function forgeCustomRune(
  state: RpgAppState,
  input: {
    appName: string;
    glyph?: string;
    launchUrl?: string;
    integrationEffect?: string;
    actionLabel?: string;
    elementId?: OmniElementId;
  }
): { state: RpgAppState; rune: OtherworldRuneDef | null; autoSocketed: boolean } {
  const appName = input.appName.trim();
  if (!appName) return { state, rune: null, autoSocketed: false };
  const rune: OtherworldRuneDef = {
    id: `rune-custom-${Date.now()}`,
    appName,
    runeName: `${appName} 符文・異界契約`,
    glyph: input.glyph?.trim() || '🔮',
    category: '自訂異界',
    elementId: input.elementId ?? 'omni_evolve',
    accentColor: '#00a8c6',
    launchUrl: input.launchUrl?.trim() || 'https://example.com',
    integrationEffect:
      input.integrationEffect?.trim() || `開啟 ${appName} 完全集成：串接外部工作流並累積元鑰共鳴。`,
    actionLabel: input.actionLabel?.trim() || `執行 ${appName} 集成同步`,
    actionXp: 30,
    actionShards: 15,
    isCustom: true,
  };

  let next: RpgAppState = {
    ...state,
    customRunes: [rune, ...state.customRunes],
    gennieXp: state.gennieXp + 20,
  };

  const emptyIdx = next.runeSlots.findIndex((s) => s === null);
  let autoSocketed = false;
  if (emptyIdx >= 0) {
    const res = socketRune(next, rune.id, emptyIdx);
    next = res.state;
    autoSocketed = true;
  }
  return { state: next, rune, autoSocketed };
}

export function getRuneConfig(
  state: Pick<RpgAppState, 'runeConfigs' | 'customRunes'>,
  runeId: string
): RuneIntegrationConfig {
  const rune = getAllRunes(state).find((r) => r.id === runeId);
  const base: RuneIntegrationConfig = rune?.defaultConfig ?? {
    endpointOrUrl: rune?.launchUrl ?? '',
    accountOrRepo: '',
    queryOrTag: '',
    autoCreateQuest: false,
    autoChronicle: true,
  };
  const saved = state.runeConfigs?.[runeId];
  return saved ? { ...base, ...saved } : base;
}

export function updateRuneConfig(
  state: RpgAppState,
  runeId: string,
  patch: Partial<RuneIntegrationConfig>
): RpgAppState {
  const current = getRuneConfig(state, runeId);
  return {
    ...state,
    runeConfigs: {
      ...state.runeConfigs,
      [runeId]: {
        ...current,
        ...patch,
      },
    },
  };
}

export function socketAllCanonicalRunes(state: RpgAppState): {
  state: RpgAppState;
  socketedCount: number;
} {
  const nextSlots = OTHERWORLD_RUNES.slice(0, RUNE_SLOT_COUNT).map((r) => r.id);
  const nextElements = chargeElements(
    state.elements,
    OMNI_12_ELEMENTS.map((e) => e.id),
    1
  );
  return {
    state: {
      ...state,
      runeSlots: nextSlots,
      elements: nextElements,
      gennieXp: state.gennieXp + 30,
    },
    socketedCount: nextSlots.length,
  };
}

export function invokeRuneIntegration(
  state: RpgAppState,
  runeId: string,
  todayStr = getTodayKey()
): {
  state: RpgAppState;
  ok: boolean;
  xpGain: number;
  shardGain: number;
  rune: OtherworldRuneDef | null;
  error?: string;
} {
  const rune = getAllRunes(state).find((r) => r.id === runeId) ?? null;
  if (!rune) return { state, ok: false, xpGain: 0, shardGain: 0, rune: null, error: '找不到此異界符文' };
  if (!isRuneSocketed(state, runeId)) {
    return {
      state,
      ok: false,
      xpGain: 0,
      shardGain: 0,
      rune,
      error: `🔒 尚未啟用！請先將【${rune.runeName}】插入主堡符文插槽，方可開啟完全集成效果。`,
    };
  }

  const resonance = computeRuneResonance(state);
  const cfg = getRuneConfig(state, runeId);
  const xpGain = Math.round(rune.actionXp * (1 + resonance.xpBonusPct / 100));
  const shardGain = rune.actionShards + resonance.shardBonus;
  const nextElements = resonance.all12Awakened
    ? chargeElements(
        state.elements,
        OMNI_12_ELEMENTS.map((e) => e.id),
        1
      )
    : chargeElements(state.elements, [rune.elementId, 'omni_coord'], 1);

  let nextState: RpgAppState = {
    ...state,
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + 15,
    shards: state.shards + shardGain,
    omniElementShards: state.omniElementShards + 6,
    starChartShards: state.starChartShards + 2,
    heroStats: gainHeroStat(state.heroStats, 'luk', 1),
    dailyLog: recordDailyActivity(state.dailyLog, { xp: xpGain }, todayStr),
    elements: nextElements,
    runeUsageCount: {
      ...state.runeUsageCount,
      [runeId]: (state.runeUsageCount[runeId] ?? 0) + 1,
    },
  };

  if (cfg.autoCreateQuest) {
    const qRes = addQuest(nextState, {
      title: `${rune.glyph} ${rune.appName} 後續追蹤：${rune.actionLabel}`,
      description: `由異界符文【${rune.runeName}】完全集成自動派發（${cfg.accountOrRepo || rune.appName}）`,
      xp: 35,
      deliverNow: false,
    });
    nextState = qRes.state;
  }

  if (cfg.autoChronicle) {
    const logRes = addChronicle(
      nextState,
      {
        env: `🔮 異界符文・${rune.appName}`,
        highlight: `完全集成執行「${rune.actionLabel}」（綁定：${cfg.accountOrRepo || rune.appName}）`,
        lesson: `跨界共鳴 +${xpGain} XP、+${shardGain} 碎片、+1 🍀LUK`,
        release: cfg.queryOrTag || '已同步留痕',
      },
      todayStr
    );
    nextState = logRes.state;
  }

  return {
    state: nextState,
    ok: true,
    xpGain,
    shardGain,
    rune,
  };
}

export function buildIcsFromQuests(state: RpgAppState): string {
  const active = state.quests.filter((q) => q.status === 'active');
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const events = (active.length ? active : [{ id: 'focus', title: '萬能精靈每日核心推進', description: '主堡燈塔排程' }]).map(
    (q, idx) => {
      const start = new Date(now.getTime() + (idx + 1) * 3600_000);
      const end = new Date(start.getTime() + 1800_000);
      const dtStart = start.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
      const dtEnd = end.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
      return [
        'BEGIN:VEVENT',
        `UID:omnikey-${q.id}@junaikey`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `SUMMARY:[萬能元鑰] ${q.title}`,
        `DESCRIPTION:${q.description || '加密特急件排程'}`,
        'END:VEVENT',
      ].join('\r\n');
    }
  );
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//JunAiKey//OmniGennie RPG//ZH', ...events, 'END:VCALENDAR'].join('\r\n');
}

export function buildNotionMarkdown(state: RpgAppState): string {
  const wv = resolveWorldview(state);
  const lines = [
    `# ${wv.name} — Notion 星辰典籍同步`,
    '',
    `## 萬能筆記 OmniNote (${state.omniNotes.length})`,
    ...state.omniNotes.flatMap((n) => [
      `### ${n.title}`,
      `- **OmniTag**：${n.tags.join(' ')}`,
      `- **摘要**：${n.summary}`,
      ...n.snippets.map((s) => `  - ${s}`),
    ]),
    '',
    `## 知識靈感卡 (${state.knowledgeCards.length})`,
    ...state.knowledgeCards.map((c) => `- **[${c.tier}]** ${c.title} _(${c.createdAt})_`),
    '',
    `## 回憶琥珀日誌 (${state.chronicles.length})`,
    ...state.chronicles.map((c) => `- **${c.date} ${c.env}**：${c.highlight}${c.lesson ? `｜洞察：${c.lesson}` : ''}`),
    '',
    `## 萬能精靈體悟 (${state.realizations.length})`,
    ...state.realizations.map((r) => `- ${r.text} _(${r.date})_`),
  ];
  return lines.join('\n');
}

// ==========================================================================
// 萬能筆記 OmniNote × AI 編撰器 × 萬能標籤 OmniTag × 萬能知識分身（第二大腦）
// ==========================================================================

export function normalizeOmniTag(raw: string): string {
  const clean = raw.trim().replace(/^#+/, '').replace(/\s+/g, '');
  if (!clean) return '';
  return `#${clean}`;
}

/**
 * AI 編撰器本地智慧解析：將貼上文章自動抓取標題、萃取摘要、整理成知識片段，並搭配萬能標籤 OmniTag
 */
export function compileArticleToOmniNoteDraft(rawText: string): OmniNoteDraft {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  const lines = normalized
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. 自動抓取標題（優先辨識 Markdown 標題、書名號／方括號標題、或首行核心句）
  let title = '未命名萬能筆記';
  const headingLine = lines.find((l) => /^#{1,3}\s+/.test(l));
  if (headingLine) {
    title = headingLine.replace(/^#{1,3}\s+/, '').trim();
  } else {
    const bracketMatch = normalized.match(/[《【「]([^》】」]{4,36})[》】」]/);
    if (bracketMatch && bracketMatch[1]) {
      title = bracketMatch[1].trim();
    } else if (lines[0]) {
      const firstSentence = lines[0].split(/[。！？!?]/)[0]?.trim() || lines[0];
      title = firstSentence.length > 36 ? `${firstSentence.slice(0, 36)}…` : firstSentence;
    }
  }

  // 2. 拆解整理成原子知識片段（支援條列式、段落式與長文切句）
  const bodyLines = lines.filter((l) => l !== headingLine);
  const rawUnits: string[] = [];
  for (const line of bodyLines) {
    const cleaned = line.replace(/^[-*•\d+.)、\s]+/, '').trim();
    if (!cleaned || cleaned === title) continue;
    if (cleaned.length <= 90) {
      rawUnits.push(cleaned);
    } else {
      const sentences = cleaned
        .split(/(?<=[。！？!?；;])/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 6);
      rawUnits.push(...sentences);
    }
  }

  const dedupedSnippets: string[] = [];
  const seen = new Set<string>();
  for (const u of rawUnits) {
    if (!seen.has(u) && u.length >= 4) {
      seen.add(u);
      dedupedSnippets.push(u.length > 110 ? `${u.slice(0, 110)}…` : u);
    }
    if (dedupedSnippets.length >= 6) break;
  }

  if (dedupedSnippets.length === 0 && normalized) {
    dedupedSnippets.push(normalized.slice(0, 110));
  }

  // 3. 自動萃取核心摘要
  const summarySource = dedupedSnippets.slice(0, 2).join(' ');
  const summary =
    summarySource.length > 120
      ? `${summarySource.slice(0, 120)}…`
      : summarySource || `已從文章自動萃取 ${dedupedSnippets.length} 條知識片段並納入萬能智庫。`;

  // 4. 自動配對萬能標籤 OmniTag（含文章原有 #hashtag 與預設分類關鍵字）
  const tagSet = new Set<string>();
  let primaryElement: OmniElementId = 'omni_memory';
  let topScore = 0;

  const explicitTags = normalized.match(/#[\u4e00-\u9fa5A-Za-z0-9_-]{2,16}/g) ?? [];
  for (const et of explicitTags.slice(0, 3)) {
    tagSet.add(et);
  }

  const lowerAll = normalized.toLowerCase();
  for (const preset of OMNI_TAG_PRESETS) {
    let score = 0;
    for (const kw of preset.keywords) {
      if (lowerAll.includes(kw.toLowerCase())) score++;
    }
    if (score > 0) {
      tagSet.add(preset.tag);
      if (score > topScore) {
        topScore = score;
        primaryElement = preset.elementId;
      }
    }
  }

  if (tagSet.size === 0) {
    tagSet.add('#第二大腦');
    tagSet.add('#知識片段');
  }

  return {
    title,
    summary,
    snippets: dedupedSnippets,
    rawText: normalized,
    tags: Array.from(tagSet).slice(0, 6),
    elementId: primaryElement,
    compilerSource: 'local-ai-compiler',
  };
}

/**
 * AI 編撰器（優先呼叫 Cloudflare Workers AI 潤飾摘要，無連線時即時使用本地 AI 編撰器）
 */
export async function compileArticleWithAiOrLocal(
  rawText: string,
  state: RpgAppState
): Promise<OmniNoteDraft> {
  const localDraft = compileArticleToOmniNoteDraft(rawText);
  const token = await getCloudToken();
  if (!token || rawText.trim().length < 20) return localDraft;

  try {
    const res = await fetch(`${API_BASE}/api/gennie/think`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        prompt: `請幫我將以下文章濃縮成 1 句繁體中文核心洞察摘要（不超過 60 字）：\n${rawText.slice(0, 700)}`,
        valence: state.valence,
        pendingTaskCount: state.quests.filter((q) => q.status === 'active').length,
        staleInboxCount: state.inbox.length,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { ok?: boolean; reply?: string };
      if (json.ok && json.reply && !json.reply.startsWith('[AI ')) {
        return {
          ...localDraft,
          summary: json.reply.trim(),
          compilerSource: 'workers-ai',
        };
      }
    }
  } catch {
    // fallback cleanly
  }
  return localDraft;
}

export function saveOmniNote(
  state: RpgAppState,
  draft: {
    title: string;
    summary: string;
    snippets: readonly string[];
    rawText: string;
    tags: readonly string[];
    elementId: OmniElementId;
  },
  todayStr = getTodayKey()
): { state: RpgAppState; note: OmniNote | null; newlyUnlocked: readonly string[] } {
  const title = draft.title.trim();
  const snippets = draft.snippets.map((s) => s.trim()).filter(Boolean);
  if (!title || snippets.length === 0) {
    return { state, note: null, newlyUnlocked: [] };
  }
  const tags = Array.from(new Set(draft.tags.map(normalizeOmniTag).filter(Boolean)));
  const note: OmniNote = {
    id: `onote-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    summary: draft.summary.trim() || snippets[0]!,
    snippets,
    rawText: draft.rawText,
    tags: tags.length > 0 ? tags : ['#第二大腦'],
    elementId: draft.elementId,
    createdAt: formatShortTimestamp(),
  };

  const starBonus = computeActiveStarChartBonuses(state);
  const xpGain = Math.round(40 * (1 + starBonus.xpBonusPct / 100));
  const prog = computeProgressionShardRewards(state, xpGain);
  let next: RpgAppState = {
    ...state,
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + 25,
    shards: state.shards + 20,
    omniElementShards: state.omniElementShards + prog.elementShards,
    starChartShards: state.starChartShards + prog.starShards,
    heroStats: gainHeroStat(state.heroStats, 'int', 2),
    idleDomains: { ...state.idleDomains, energy: state.idleDomains.energy + 30 },
    dailyLog: recordDailyActivity(state.dailyLog, { xp: xpGain }, todayStr),
    elements: chargeElements(state.elements, [draft.elementId, 'omni_memory', 'omni_learning']),
    omniNotes: [note, ...state.omniNotes],
  };

  const ach = checkAndUnlockAchievements(next);
  next = ach.state;
  return { state: next, note, newlyUnlocked: ach.newlyUnlocked };
}

export function addTagToOmniNote(state: RpgAppState, noteId: string, rawTag: string): RpgAppState {
  const tag = normalizeOmniTag(rawTag);
  if (!tag) return state;
  return {
    ...state,
    omniNotes: state.omniNotes.map((n) =>
      n.id === noteId && !n.tags.includes(tag) ? { ...n, tags: [...n.tags, tag] } : n
    ),
  };
}

export function removeTagFromOmniNote(state: RpgAppState, noteId: string, tag: string): RpgAppState {
  return {
    ...state,
    omniNotes: state.omniNotes.map((n) =>
      n.id === noteId ? { ...n, tags: n.tags.filter((t) => t !== tag) } : n
    ),
  };
}

export function deleteOmniNote(state: RpgAppState, noteId: string): RpgAppState {
  return {
    ...state,
    omniNotes: state.omniNotes.filter((n) => n.id !== noteId),
  };
}

export function getOmniTagStats(state: Pick<RpgAppState, 'omniNotes'>): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const n of state.omniNotes) {
    for (const tag of n.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function findRelatedOmniNotes(
  state: Pick<RpgAppState, 'omniNotes'>,
  noteId: string
): Array<{ note: OmniNote; sharedTags: readonly string[] }> {
  const target = state.omniNotes.find((n) => n.id === noteId);
  if (!target) return [];
  const targetSet = new Set(target.tags);
  const related: Array<{ note: OmniNote; sharedTags: readonly string[] }> = [];
  for (const other of state.omniNotes) {
    if (other.id === noteId) continue;
    const shared = other.tags.filter((t) => targetSet.has(t));
    if (shared.length > 0) related.push({ note: other, sharedTags: shared });
  }
  return related.sort((a, b) => b.sharedTags.length - a.sharedTags.length);
}

/**
 * 萬能知識分身（第二大腦 RAG 檢索與綜合回答）
 */
export function queryKnowledgeClone(
  query: string,
  state: RpgAppState,
  avatarId: KnowledgeAvatarFacetId = 'sovereign',
  reviewAvatarId?: KnowledgeAvatarFacetId
): KnowledgeCloneAnswer {
  const facet = KNOWLEDGE_AVATAR_FACETS.find((f) => f.id === avatarId) ?? DEFAULT_AVATAR_FACET;
  const reviewFacet =
    reviewAvatarId && reviewAvatarId !== facet.id
      ? KNOWLEDGE_AVATAR_FACETS.find((f) => f.id === reviewAvatarId)
      : undefined;
  const cleanQuery = query.trim();
  const qLower = cleanQuery.toLowerCase();
  const tokens = qLower
    .replace(/[#？?！!，,。.、]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 1);

  // 中文雙字詞切分（確保無空白中文問句也能精準命中）
  const bigrams: string[] = [];
  const zhOnly = qLower.replace(/[^\u4e00-\u9fa5]/g, '');
  for (let i = 0; i < zhOnly.length - 1; i++) {
    bigrams.push(zhOnly.slice(i, i + 2));
  }
  const searchTerms = Array.from(new Set([...tokens, ...bigrams]));

  const scored: Array<{ score: number; citation: KnowledgeCloneCitation }> = [];

  for (const note of state.omniNotes) {
    const hay = `${note.title} ${note.summary} ${note.snippets.join(' ')} ${note.tags.join(' ')}`.toLowerCase();
    let score = 0;
    for (const term of searchTerms) {
      if (hay.includes(term)) score += term.length >= 2 ? 3 : 1;
    }
    if (score > 0 || !cleanQuery) {
      scored.push({
        score: score + 2,
        citation: {
          sourceType: 'omninote',
          title: note.title,
          excerpt: note.snippets[0] ?? note.summary,
          tags: note.tags,
        },
      });
    }
  }

  for (const card of state.knowledgeCards) {
    const hay = `${card.title} ${card.tier}`.toLowerCase();
    let score = 0;
    for (const term of searchTerms) {
      if (hay.includes(term)) score += 2;
    }
    if (score > 0) {
      scored.push({
        score,
        citation: {
          sourceType: 'kcard',
          title: `[${card.tier}] ${card.title}`,
          excerpt: card.title,
          tags: [`#${card.tier}`],
        },
      });
    }
  }

  for (const r of state.realizations) {
    const hay = r.text.toLowerCase();
    let score = 0;
    for (const term of searchTerms) {
      if (hay.includes(term)) score += 2;
    }
    if (score > 0) {
      scored.push({
        score,
        citation: {
          sourceType: 'realization',
          title: `精靈體悟 (${r.date})`,
          excerpt: r.text,
          tags: ['#自我進化'],
        },
      });
    }
  }

  for (const c of state.chronicles) {
    const hay = `${c.highlight} ${c.lesson}`.toLowerCase();
    let score = 0;
    for (const term of searchTerms) {
      if (hay.includes(term)) score += 2;
    }
    if (score > 0) {
      scored.push({
        score,
        citation: {
          sourceType: 'chronicle',
          title: `記憶琥珀 (${c.date})`,
          excerpt: c.lesson || c.highlight,
          tags: ['#記憶琥珀'],
        },
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3).map((s) => s.citation);

  if (top.length === 0) {
    const fallbackNote = state.omniNotes[0];
    return {
      answer: fallbackNote
        ? `【${facet.name}】你的萬能智庫尚未直接收錄「${cleanQuery}」，但最相近的第二大腦資產是《${fallbackNote.title}》：${fallbackNote.summary}`
        : `【${facet.name}】萬能智庫目前還很空曠，貼上第一篇文章讓 AI 編撰器建立你的第二大腦吧！`,
      citations: fallbackNote
        ? [{ sourceType: 'omninote', title: fallbackNote.title, excerpt: fallbackNote.summary, tags: fallbackNote.tags }]
        : [],
      source: 'local-second-brain',
      avatarId: facet.id,
      avatarName: facet.name,
      ...(reviewFacet
        ? {
            reviewAvatarId: reviewFacet.id,
            reviewAvatarName: reviewFacet.name,
            reviewNote: `副化身複核【${reviewFacet.name}】：${reviewFacet.directive}（化身無自授權，僅供人工裁決）`,
          }
        : {}),
    };
  }

  const wv = resolveWorldview(state);
  const synthesized = top.map((c, i) => `${i + 1}. 依據【${c.title}】：${c.excerpt}`).join('\n');
  return {
    answer: `🧠 ${wv.companionName}・萬能知身（知識分身）【${facet.name}】已從智庫檢索出 ${top.length} 筆核心關聯：\n${synthesized}`,
    citations: top,
    source: 'local-second-brain',
    avatarId: facet.id,
    avatarName: facet.name,
    ...(reviewFacet
      ? {
          reviewAvatarId: reviewFacet.id,
          reviewAvatarName: reviewFacet.name,
          reviewNote: `副化身複核【${reviewFacet.name}】：${reviewFacet.directive}（化身無自授權，僅供人工裁決）`,
        }
      : {}),
  };
}

export async function syncSecondBrainNoteToCloud(
  note: OmniNote,
  tokenOverride?: string
): Promise<boolean> {
  const token = tokenOverride ?? (await getCloudToken());
  if (!token) return false;
  const content = [note.title, note.summary, ...note.snippets].filter(Boolean).join('\n').trim();
  if (!content) return false;
  try {
    const res = await fetch(`${API_BASE}/api/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        id: note.id,
        entityType: 'second_brain',
        origin: { region: 'citadel-web', nodeId: 'omninote-citadel' },
        timestamp: Date.now(),
        meta: {
          kind: 'semantic',
          content,
          tags: [...note.tags],
          importance: 0.85,
          archiveCode: note.elementId,
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncAllSecondBrainNotesToCloud(
  notes: readonly OmniNote[],
  tokenOverride?: string
): Promise<{ readonly total: number; readonly synced: number; readonly failed: number }> {
  const token = tokenOverride ?? (await getCloudToken());
  if (!token || notes.length === 0) {
    return { total: notes.length, synced: 0, failed: 0 };
  }
  const batch = notes.slice(0, 20);
  let synced = 0;
  let failed = 0;
  for (const note of batch) {
    const ok = await syncSecondBrainNoteToCloud(note, token);
    if (ok) synced += 1;
    else failed += 1;
  }
  return { total: batch.length, synced, failed };
}

export async function askKnowledgeCloneCloudOrLocal(
  query: string,
  state: RpgAppState,
  tokenOverride?: string,
  history?: readonly { readonly query: string; readonly answer: string }[],
  avatarId: KnowledgeAvatarFacetId = 'sovereign',
  reviewAvatarId?: KnowledgeAvatarFacetId
): Promise<KnowledgeCloneAnswer> {
  const facet = KNOWLEDGE_AVATAR_FACETS.find((f) => f.id === avatarId) ?? DEFAULT_AVATAR_FACET;
  const reviewFacet =
    reviewAvatarId && reviewAvatarId !== facet.id
      ? KNOWLEDGE_AVATAR_FACETS.find((f) => f.id === reviewAvatarId)
      : undefined;
  const local = queryKnowledgeClone(query, state, facet.id, reviewFacet?.id);
  const token = tokenOverride ?? (await getCloudToken());
  if (!token) return local;

  let mergedCitations = [...local.citations];
  try {
    const semRes = await fetch(`${API_BASE}/api/search/semantic`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        query,
        entityType: 'second_brain',
        threshold: 0.72,
        count: 3,
      }),
    });
    if (semRes.ok) {
      const semJson = (await semRes.json()) as {
        ok?: boolean;
        results?: Array<{
          id: string;
          meta?: { title?: string; content?: string; summary?: string; tags?: string[] };
          similarity?: number;
        }>;
      };
      if (semJson.ok && Array.isArray(semJson.results)) {
        const seenTitles = new Set(mergedCitations.map((c) => c.title));
        for (const r of semJson.results) {
          const title = String(r.meta?.title ?? r.id);
          if (seenTitles.has(title)) continue;
          seenTitles.add(title);
          const excerpt = String(r.meta?.summary ?? r.meta?.content ?? '').slice(0, 140);
          if (excerpt) {
            mergedCitations.push({
              sourceType: 'omninote',
              title,
              tags: Array.isArray(r.meta?.tags) ? r.meta!.tags! : ['#pgvector'],
              excerpt,
              similarity: typeof r.similarity === 'number' ? r.similarity : undefined,
            });
          }
        }
      }
    }
  } catch {
    // non-blocking semantic search fallback
  }

  try {
    const contextLines =
      mergedCitations.length > 0
        ? mergedCitations
            .slice(0, 5)
            .map((c, idx) => `[${idx + 1}] ${c.title} (${c.tags.join(' ')}): ${c.excerpt}`)
            .join('\n')
        : '（目前第二大腦無直接命中片段，請以萬能知識分身角色回答並引導補充 OmniNote）';
    const historyLines =
      history && history.length > 0
        ? `\n【近期對話脈絡】\n${history
            .slice(-2)
            .map((h) => `Q: ${h.query}\nA: ${h.answer.slice(0, 160)}`)
            .join('\n')}`
        : '';
    const res = await fetch(`${API_BASE}/api/gennie/think`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        prompt: `請以使用者的「OA萬代千化知身 (OAAK)・主化身【${facet.name}】」身分出戰（${facet.directive}${reviewFacet ? `；並由副化身【${reviewFacet.name}】依「${reviewFacet.directive}」進行風險複核` : ''}；化身無自授權，不得越權執行部署/刪除/金鑰異動），根據以下智庫片段簡潔回答問題「${query}」：\n${contextLines}${historyLines}`,
        valence: state.valence,
        pendingTaskCount: state.quests.filter((q) => q.status === 'active').length,
        staleInboxCount: state.inbox.length,
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { ok?: boolean; reply?: string };
      if (json.ok && json.reply && !json.reply.startsWith('[AI ')) {
        return {
          answer: json.reply.trim(),
          citations: mergedCitations,
          source: 'workers-ai-rag',
          avatarId: facet.id,
          avatarName: facet.name,
          ...(reviewFacet
            ? {
                reviewAvatarId: reviewFacet.id,
                reviewAvatarName: reviewFacet.name,
                reviewNote: `副化身複核【${reviewFacet.name}】：${reviewFacet.directive}（化身無自授權，僅供人工裁決）`,
              }
            : {}),
        };
      }
    }
  } catch {
    // fallback cleanly
  }
  return { ...local, citations: mergedCitations };
}

// ============================================================
// 每日筆記 × 互動月曆 × 活動待辦 × 智慧提醒（三合一 RPG 整合）
// ============================================================

export function upsertDailyNote(
  state: RpgAppState,
  payload: {
    readonly dateKey: string;
    readonly title: string;
    readonly content: string;
    readonly originalText?: string;
    readonly tags?: readonly string[];
    readonly mood?: string;
  }
): { state: RpgAppState; isFirstSaveForDay: boolean; xpGain: number } {
  const dateKey = payload.dateKey || getTodayKey();
  const existed = Boolean(state.dailyNotes?.[dateKey]?.content?.trim());
  const normalizedTags = Array.from(
    new Set((payload.tags ?? []).map(normalizeOmniTag).filter(Boolean))
  );
  const entry: DailyNoteEntry = {
    dateKey,
    title: payload.title.trim() || `${dateKey} 每日筆記`,
    content: payload.content,
    originalText: payload.originalText,
    tags: normalizedTags.length > 0 ? normalizedTags : ['#每日筆記'],
    mood: payload.mood,
    updatedAt: formatShortTimestamp(),
  };

  const isFirstSaveForDay = !existed && payload.content.trim().length >= 6;
  const xpGain = isFirstSaveForDay ? 25 : 0;
  const nextDailyNotes = {
    ...(state.dailyNotes ?? {}),
    [dateKey]: entry,
  };

  const next: RpgAppState = {
    ...state,
    xp: state.xp + xpGain,
    gennieXp: state.gennieXp + (isFirstSaveForDay ? 15 : 0),
    omniElementShards: state.omniElementShards + (isFirstSaveForDay ? 8 : 0),
    heroStats: isFirstSaveForDay ? gainHeroStat(state.heroStats, 'wis', 1) : state.heroStats,
    dailyLog: isFirstSaveForDay
      ? recordDailyActivity(state.dailyLog, { xp: xpGain }, dateKey)
      : state.dailyLog,
    elements: isFirstSaveForDay
      ? chargeElements(state.elements, ['omni_memory', 'omni_learning'])
      : state.elements,
    dailyNotes: nextDailyNotes,
  };
  return { state: next, isFirstSaveForDay, xpGain };
}

export function addCalendarItem(
  state: RpgAppState,
  payload: {
    readonly dateKey: string;
    readonly kind: 'event' | 'todo';
    readonly title: string;
    readonly time?: string;
    readonly note?: string;
    readonly quadrant?: 'q1' | 'q2' | 'q3' | 'q4';
    readonly schedule?: UnifiedScheduleConfig;
  }
): { state: RpgAppState; item: CalendarScheduleItem | null } {
  const title = payload.title.trim();
  if (!title) return { state, item: null };
  const dateKey = payload.dateKey || getTodayKey();
  const triggerTime = payload.schedule?.triggerTime || payload.time?.trim() || undefined;
  const resolvedSchedule = payload.schedule
    ? { ...payload.schedule, triggerDate: dateKey, triggerTime }
    : undefined;
  const item: CalendarScheduleItem = {
    id: `cal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    dateKey,
    kind: payload.kind,
    title,
    time: triggerTime,
    note: payload.note?.trim() || undefined,
    quadrant: payload.quadrant ?? (payload.kind === 'event' ? 'q1' : 'q2'),
    schedule: resolvedSchedule,
    done: false,
    createdAt: formatShortTimestamp(),
  };
  return {
    state: {
      ...state,
      calendarItems: [item, ...(state.calendarItems ?? [])],
      reminders: maybeAppendScheduledReminder(
        state.reminders ?? [],
        `${payload.kind === 'event' ? '📅 活動' : '✅ 待辦'}：${title}`,
        resolvedSchedule,
        dateKey
      ),
    },
    item,
  };
}

export function toggleCalendarItem(
  state: RpgAppState,
  itemId: string
): { state: RpgAppState; completedNow: boolean } {
  const target = (state.calendarItems ?? []).find((c) => c.id === itemId);
  if (!target) return { state, completedNow: false };
  const completedNow = !target.done;
  const nextItems = (state.calendarItems ?? []).map((c) =>
    c.id === itemId ? { ...c, done: completedNow } : c
  );
  if (!completedNow) {
    return { state: { ...state, calendarItems: nextItems }, completedNow: false };
  }
  const xpGain = target.kind === 'event' ? 25 : 20;
  return {
    state: {
      ...state,
      xp: state.xp + xpGain,
      omniElementShards: state.omniElementShards + 10,
      elementalCrystals: Math.min(CRYSTAL_MAX_CAP, state.elementalCrystals + 1),
      heroStats: gainHeroStat(state.heroStats, target.kind === 'event' ? 'str' : 'wis', 1),
      dailyLog: recordDailyActivity(state.dailyLog, { xp: xpGain }, target.dateKey),
      calendarItems: nextItems,
    },
    completedNow: true,
  };
}

export function deleteCalendarItem(state: RpgAppState, itemId: string): RpgAppState {
  return {
    ...state,
    calendarItems: (state.calendarItems ?? []).filter((c) => c.id !== itemId),
  };
}

export function promoteCalendarItemToQuest(
  state: RpgAppState,
  itemId: string
): { state: RpgAppState; promotedTitle?: string } {
  const item = (state.calendarItems ?? []).find((c) => c.id === itemId);
  if (!item) return { state };
  const prefix = item.time ? `[${item.dateKey.slice(5)} ${item.time}] ` : `[${item.dateKey.slice(5)}] `;
  const qRes = addQuest(state, {
    title: `${prefix}${item.title}`,
    xp: item.quadrant === 'q1' ? 60 : item.quadrant === 'q3' ? 30 : 45,
    steps: item.note ? [item.note] : [],
    slotRow: item.quadrant ?? 'q1',
  });
  const linkedQuestId = qRes.quest?.id;
  const nextItems = (qRes.state.calendarItems ?? []).map((c) =>
    c.id === itemId ? { ...c, linkedQuestId } : c
  );
  return {
    state: {
      ...qRes.state,
      calendarItems: nextItems,
    },
    promotedTitle: item.title,
  };
}

export function addReminder(
  state: RpgAppState,
  payload: {
    readonly title: string;
    readonly dateKey: string;
    readonly time: string;
    readonly repeat?: 'none' | 'daily' | 'weekly';
    readonly note?: string;
  }
): { state: RpgAppState; reminder: SmartReminderItem | null } {
  const title = payload.title.trim();
  if (!title) return { state, reminder: null };
  const reminder: SmartReminderItem = {
    id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    dateKey: payload.dateKey || getTodayKey(),
    time: payload.time || '09:00',
    repeat: payload.repeat ?? 'none',
    done: false,
    note: payload.note?.trim() || undefined,
    createdAt: formatShortTimestamp(),
  };
  return {
    state: {
      ...state,
      reminders: [reminder, ...(state.reminders ?? [])],
    },
    reminder,
  };
}

function addDaysToDateKey(dateKey: string, days: number): string {
  const parts = dateKey.split('-').map(Number);
  const d = new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toggleReminderDone(
  state: RpgAppState,
  reminderId: string
): { state: RpgAppState; completedNow: boolean; rolledToNextDate?: string } {
  const target = (state.reminders ?? []).find((r) => r.id === reminderId);
  if (!target) return { state, completedNow: false };

  const completedNow = !target.done;
  let rolledToNextDate: string | undefined;

  const nextReminders = (state.reminders ?? []).map((r) => {
    if (r.id !== reminderId) return r;
    if (completedNow && r.repeat !== 'none') {
      const nextDate = addDaysToDateKey(r.dateKey, r.repeat === 'daily' ? 1 : 7);
      rolledToNextDate = nextDate;
      return { ...r, dateKey: nextDate, done: false, notifiedAt: undefined };
    }
    return { ...r, done: completedNow };
  });

  if (!completedNow) {
    return { state: { ...state, reminders: nextReminders }, completedNow: false };
  }

  return {
    state: {
      ...state,
      xp: state.xp + 15,
      elementalCrystals: Math.min(CRYSTAL_MAX_CAP, state.elementalCrystals + 1),
      heroStats: gainHeroStat(state.heroStats, 'luk', 1),
      reminders: nextReminders,
    },
    completedNow: true,
    rolledToNextDate,
  };
}

export function snoozeReminder(
  state: RpgAppState,
  reminderId: string,
  minutes = 15
): RpgAppState {
  const now = new Date(Date.now() + minutes * 60_000);
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return {
    ...state,
    reminders: (state.reminders ?? []).map((r) =>
      r.id === reminderId ? { ...r, dateKey, time, done: false, notifiedAt: undefined } : r
    ),
  };
}

export function markReminderNotified(
  state: RpgAppState,
  reminderId: string,
  nowMs = Date.now()
): RpgAppState {
  return {
    ...state,
    reminders: (state.reminders ?? []).map((r) =>
      r.id === reminderId ? { ...r, notifiedAt: nowMs } : r
    ),
  };
}

export function deleteReminder(state: RpgAppState, reminderId: string): RpgAppState {
  return {
    ...state,
    reminders: (state.reminders ?? []).filter((r) => r.id !== reminderId),
  };
}

