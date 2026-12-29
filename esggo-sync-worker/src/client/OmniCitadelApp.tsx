import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InnovationsPanel } from './citadel/InnovationsPanel';
import { OnboardingRewardModal } from './citadel/OnboardingRewardModal';
import { computeValenceWeather, parseRelicDeepLink } from './omniInnovations';
import {
  ACHIEVEMENT_DEFS,
  type CatalogItem,
  type KnowledgeTier,
  type OmniElementId,
  type OtherworldRuneDef,
  type RuneIntegrationConfig,
  type SealItem,
} from './rpgCatalog';
import {
  addCalendarItem,
  addChronicle,
  addHabit,
  addOath,
  addQuest,
  addReminder,
  addTagToOmniNote,
  adoptCommunityOath,
  advanceOnboardingStage,
  alchemizeSparkToCard,
  archiveSpark,
  buildIcsFromQuests,
  buildNotionMarkdown,
  captureSpark,
  checkCloudConnection,
  checkinHabit,
  cheerCommunityPost,
  claimOnboardingBonusThreePack,
  completeAllOnboarding,
  completePomodoro,
  computeLevelInfo,
  computeRuneResonance,
  computeGennieEvolution,
  createCustomWorldview,
  deleteCalendarItem,
  deleteOmniNote,
  deleteReminder,
  deliverQuest,
  forgeCustomRune,
  getAllRunes,
  getRuneConfig,
  getSoundEnabled,
  getTodayKey,
  hydrateRpgFromCloud,
  invokeRuneIntegration,
  loadRpgState,
  markReminderNotified,
  performDailyCheckin,
  playHarmonicChime,
  promoteCalendarItemToQuest,
  promoteSparkToQuest,
  pullGachaPack,
  pushRpgCloudEvent,
  recordRealization,
  recordTruthLock,
  removeChronicle,
  removeHabit,
  removeQuest,
  removeTagFromOmniNote,
  resetAndInitializeOnboarding,
  resolveWorldview,
  runGennieAutoOrganize,
  saveOmniNote,
  syncSecondBrainNoteToCloud,
  saveRpgState,
  sealDelayQuest,
  setSoundEnabled,
  shareOathToCommunity,
  snoozeReminder,
  socketAllCanonicalRunes,
  socketRune,
  synthesizeElementCard,
  toggleCalendarItem,
  toggleHabitDateCheckin,
  toggleQuestStep,
  toggleReminderDone,
  toggleSaveOnboardingComicStage,
  trainSkill,
  transitionOath,
  unsocketRune,
  updateHabitCheckinNote,
  updateRuneConfig,
  upgradeBuilding,
  upsertDailyNote,
  useSilverCaneUnseal,
  type AddHabitOptions,
  type OathStatus,
  type OathType,
  type RpgAppState,
  type SmartReminderItem,
  summonOmniCardWithStarlight,
  transmuteShardsToStarlight,
  type StarlightSummonResultItem,
} from './rpgStore';
import type { UnifiedScheduleConfig } from './scheduleSpec';
import {
  bindInboundReferrerCode,
  claimAllianceMilestone,
  claimPendingAllianceCredit,
  createInitialAllianceState,
  customizeReferralCode,
  recordAllianceReferralEvent,
} from './allianceEngine';
import type { ExNihiloKernelReport } from './omniCoreKernel';
import {
  getArtifactById,
  getEnvCardById,
  getStrategyCardById,
  SYSTEM_MODULE_ARTIFACTS,
  type ArtifactEquipSlot,
} from './tcgRealityCatalog';
import {
  checkinDualFusionTrack,
  claimQuickDrawBlade,
  closeActiveEncounter,
  completeActiveEncounter,
  completeEnvMicroRitual,
  computeDomainSync,
  computeMaatBalance,
  computeMorningRadar,
  CRYSTAL_MAX_CAP,
  drawDailyBattlefield,
  DUAL_FUSION_PRESETS,
  eliminateQ4Quest,
  engageQuestEncounter,
  equipArtifact,
  getDualFusionPreset,
  getRowLabel,
  getScheduledFormIndex,
  isSystemModuleActive,
  MANA_MAX_CAP,
  playStrategyCardInEncounter,
  recoverDualEnergies,
  rollbackProcrastinatedQuest,
  selectDualFusionPreset,
  setRuneOverload,
  shiftQuestSlot,
  summonOmniCardWithCrystals,
  toggleSideboardMode,
  toggleSystemModuleArtifact,
  unlockAndEquipArtifact,
  useNeedleBreakAllStyxOaths,
  type QuestDomain,
  type QuestSlotRow,
} from './tcgRealityEngine';
import {
  getHeroFactionById,
  HERO_STAT_META,
  type AllyFactionId,
  type HeroFactionId,
  type HeroStatKey,
} from './heroStarChartCatalog';
import {
  castHeroStarActiveSkillInEncounter,
  collectIdleBuffer,
  DIFFICULTY_MODES,
  forgeOrRaiseAllyBanner,
  getDifficultyModeDef,
  offerElementShardsToDeity,
  simulateIdleOffline,
  tickIdleDomains,
  unlockHeroStarNode,
  upgradeIdleDomain,
  type IdleDomainId,
} from './heroStarChartEngine';
import {
  getCitadelLocale,
  setCitadelLocale,
  tc,
  type CitadelLocale,
} from './citadelI18n';
import { CompanionPanel, type DeckLens } from './citadel/CompanionPanel';
import { CollapsibleDeckCard } from './citadel/CollapsibleDeckCard';
import { useCardCollectionControls } from './citadel/useCardCollectionControls';
import { useCitadelHotkeys } from './citadel/useCitadelHotkeys';
import { runJunAiKeySlashCommand } from './citadel/junaikeySlashClient';
import { indexedDbAdapter } from './indexedDbAdapter';
import { markPerfEnd, markPerfStart } from './perfTelemetry';
import { IdleDomainsCard } from './citadel/IdleDomainsCard';
import {
  OmniIconButton,
  OmniSvgIcon,
  subscribeOpenIconGuide,
  type OmniIconName,
} from './citadel/OmniIcons';
import {
  CardZoomLightbox,
  LongPressZoomCard,
  setCardZoomArtifactActive,
} from './citadel/CardZoomLightbox';
import type { CommandItem } from './citadel/CommandPalette';
import type { ChronicleSubTab } from './citadel/ChronicleTab';
import type { OathsHubSection } from './citadel/OathsTab';
import type { VaultSubTab } from './citadel/VaultTab';
import type { OnboardingComicChapter } from './citadel/OnboardingComicModal';
import type { OrderLampTimerMode } from './citadel/OrderPomodoroLampModal';
import {
  addAnniversaryItem,
  addIdeaItem,
  addLedgerEntry,
  addLifeGoal,
  addMemoFolder,
  addQuickMemo,
  addWishItem,
  cycleIdeaStatus,
  deleteAnniversaryItem,
  deleteIdeaItem,
  deleteLedgerEntry,
  deleteLifeGoal,
  deleteQuickMemo,
  deleteWishItem,
  setLifeAccentColor,
  toggleLifeSubModule,
  toggleWishFulfilled,
  updateLifeGoalProgress,
  upsertBodyMetric,
  upsertDietLog,
  upsertMoodLog,
  type DietRating,
  type LedgerType,
  type LifeSubModuleKey,
  type MoodLevel,
  type PeriodFlow,
} from './lifeOsEngine';

const QuestsTab = lazy(() =>
  import('./citadel/QuestsTab').then((m) => ({ default: m.QuestsTab }))
);
const OathsTab = lazy(() =>
  import('./citadel/OathsTab').then((m) => ({ default: m.OathsTab }))
);
const ChronicleTab = lazy(() =>
  import('./citadel/ChronicleTab').then((m) => ({ default: m.ChronicleTab }))
);
const VaultTab = lazy(() =>
  import('./citadel/VaultTab').then((m) => ({ default: m.VaultTab }))
);
const OmniGennieChatroom = lazy(() =>
  import('./citadel/OmniGennieChatroom').then((m) => ({ default: m.OmniGennieChatroom }))
);
const CommandPalette = lazy(() =>
  import('./citadel/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const IconGuideModal = lazy(() =>
  import('./citadel/IconGuideModal').then((m) => ({ default: m.IconGuideModal }))
);
const TcgEncounterModal = lazy(() =>
  import('./citadel/TcgEncounterModal').then((m) => ({ default: m.TcgEncounterModal }))
);
const TcgEquipModal = lazy(() =>
  import('./citadel/TcgEquipModal').then((m) => ({ default: m.TcgEquipModal }))
);
const BattleReportCardModal = lazy(() =>
  import('./citadel/BattleReportCardModal').then((m) => ({ default: m.BattleReportCardModal }))
);
const SaasAccountModal = lazy(() =>
  import('./citadel/SaasAccountModal').then((m) => ({ default: m.SaasAccountModal }))
);
const SystemSettingsModal = lazy(() =>
  import('./citadel/SystemSettingsModal').then((m) => ({ default: m.SystemSettingsModal }))
);
import {
  applyPlayerPrefsToDom,
  loadPlayerPrefs,
  resetPlayerPrefs,
  savePlayerPrefs,
  type PlayerPreferences,
} from './playerPrefs';
import type { User } from '@supabase/supabase-js';
import {
  getCloudAutoSyncEnabled,
  getCurrentCloudSession,
  pushCitadelSnapshot,
  subscribeAuthState,
  subscribeOmniCloudRealtime,
} from './supabasePlatform';
import { useSwipeNav } from './useSwipeNav';

const PatronStarChartModal = lazy(() =>
  import('./citadel/PatronStarChartModal').then((m) => ({ default: m.PatronStarChartModal }))
);
const SupabaseCloudModal = lazy(() =>
  import('./citadel/SupabaseCloudModal').then((m) => ({ default: m.SupabaseCloudModal }))
);
const OnboardingComicModal = lazy(() =>
  import('./citadel/OnboardingComicModal').then((m) => ({ default: m.OnboardingComicModal }))
);
const OrderPomodoroLampModal = lazy(() =>
  import('./citadel/OrderPomodoroLampModal').then((m) => ({ default: m.OrderPomodoroLampModal }))
);

let kernelModulePromise: Promise<typeof import('./omniCoreKernel')> | null = null;
function loadExNihiloKernel() {
  if (!kernelModulePromise) {
    kernelModulePromise = import('./omniCoreKernel');
  }
  return kernelModulePromise;
}

const MAX_BACKUP_BYTES = 2 * 1024 * 1024;

type CitadelTab =
  | 'hub'
  | 'quests'
  | 'oaths'
  | 'domains'
  | 'gennie'
  | 'chronicle'
  | 'starchart'
  | 'seals'
  | 'settings';

const TAB_UNLOCK_STAGE: Readonly<Record<CitadelTab, number>> = {
  hub: 1,
  quests: 2,
  oaths: 3,
  domains: 1,
  gennie: 1,
  chronicle: 5,
  starchart: 1,
  seals: 6,
  settings: 1,
};

const ONBOARDING_COACH_META: Readonly<
  Record<
    number,
    {
      readonly title: string;
      readonly hint: string;
      readonly targetTab: CitadelTab;
      readonly targetAction?: 'checkin' | 'quests' | 'encounter' | 'starchart' | 'domains_or_note' | 'cloud_or_runes';
    }
  >
> = {
  1: {
    title: '第 1 話：每日燈塔校準',
    hint: '點「☀ 每日燈塔校準」抽今日戰場並領首張策略卡',
    targetTab: 'hub',
    targetAction: 'checkin',
  },
  2: {
    title: '第 2 話：部署 Q1 特急件',
    hint: '點「特急」分頁，建立第 1 件任務',
    targetTab: 'quests',
    targetAction: 'quests',
  },
  3: {
    title: '第 3 話：遭遇戰破局簽收',
    hint: '在任務點「⚔️ 迎戰」出牌並簽收',
    targetTab: 'quests',
    targetAction: 'encounter',
  },
  4: {
    title: '第 4 話：英雄星盤供養',
    hint: '開啟「星盤」供養主神或點亮節點',
    targetTab: 'hub',
    targetAction: 'starchart',
  },
  5: {
    title: '第 5 話：神域或智庫筆記',
    hint: '收割「神域」收益或寫下筆記',
    targetTab: 'chronicle',
    targetAction: 'domains_or_note',
  },
  6: {
    title: '第 6 話：異界符文與雲端',
    hint: '前往「寶庫」插入 1 枚符文或連結雲端',
    targetTab: 'seals',
    targetAction: 'cloud_or_runes',
  },
};

interface OmniCitadelAppProps {
  readonly onSwitchToWorkbench?: () => void;
}

export function OmniCitadelApp({ onSwitchToWorkbench }: OmniCitadelAppProps) {
  const [state, setState] = useState<RpgAppState>(() => loadRpgState());
  const [prefs, setPrefs] = useState<PlayerPreferences>(() => {
    const loaded = loadPlayerPrefs();
    applyPlayerPrefsToDom(loaded);
    return loaded;
  });
  const [locale, setLocaleState] = useState<CitadelLocale>(() => getCitadelLocale());
  const [soundOn, setSoundOnState] = useState<boolean>(() => getSoundEnabled());
  const [tab, setTab] = useState<CitadelTab>(() => prefs.defaultTab);
  const [vaultSubTab, setVaultSubTab] = useState<VaultSubTab>('runes');
  const [chronicleSubTab, setChronicleSubTab] = useState<ChronicleSubTab>('daily');
  const [oathsSection, setOathsSection] = useState<OathsHubSection>('habits');
  const [deckLens, setDeckLens] = useState<DeckLens>('gennie');
  const [gennieView, setGennieView] = useState<'chat' | 'deck'>('chat');
  const [pendingGenniePrompt, setPendingGenniePrompt] = useState<{ id: number; prompt: string } | null>(null);
  const askOmniGennieWithContext = useCallback((promptText: string) => {
    setTab('gennie');
    setGennieView('chat');
    setPendingGenniePrompt({ id: Date.now(), prompt: promptText });
  }, []);
  const {
    currencyCollapsed,
    collapsedCards,
    toggleCurrencyCollapsed,
    toggleCardCollapse,
    setAllCardsCollapsed,
  } = useCardCollectionControls();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [saasModalOpen, setSaasModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [iconGuideOpen, setIconGuideOpen] = useState(false);
  const [guideHighlightIcon, setGuideHighlightIcon] = useState<OmniIconName | null>(null);
  const [equipModalSlot, setEquipModalSlot] = useState<ArtifactEquipSlot | null>(null);
  const [playmatView, setPlaymatView] = useState(false);
  const [uiTheme, setUiTheme] = useState<'v3-light' | 'v1-dark'>(() => {
    try {
      const saved = window.localStorage.getItem('junaikey_ui_theme_v3');
      return saved === 'v1-dark' ? 'v1-dark' : 'v3-light';
    } catch {
      return 'v3-light';
    }
  });
  const handleToggleUiTheme = () => {
    setUiTheme((prev) => {
      const next = prev === 'v3-light' ? 'v1-dark' : 'v3-light';
      try {
        window.localStorage.setItem('junaikey_ui_theme_v3', next);
      } catch {
        // ignore storage errors
      }
      showToast(next === 'v3-light' ? '☀️ 已切換至 V3 暖象牙羊皮紙模式' : '🌙 已切換至 V1 深色聖殿夜幕模式');
      return next;
    });
  };
  const [battleCardOpen, setBattleCardOpen] = useState(false);
  const [starChartOpen, setStarChartOpen] = useState(false);
  const [toolbarMoreOpen, setToolbarMoreOpen] = useState(false);
  const [cloudHubOpen, setCloudHubOpen] = useState(false);
  // 首次進入／尚未完成 v2 實操教學時，自動從第 1 話開始帶領一步一步學習！
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() => !state.onboardingCompleted);
  const [onboardingTargetStage, setOnboardingTargetStage] = useState<number | undefined>(() =>
    state.onboardingCompleted ? undefined : (state.onboardingStage ?? 1)
  );
  const [onboardingRewardModal, setOnboardingRewardModal] = useState<{
    open: boolean;
    cards: readonly CatalogItem[];
    alreadyClaimed: boolean;
  }>({ open: false, cards: [], alreadyClaimed: false });
  const [activeDueReminder, setActiveDueReminder] = useState<SmartReminderItem | null>(null);
  const [orderLampOpen, setOrderLampOpen] = useState(false);
  const [orderLampTimerMode, setOrderLampTimerMode] = useState<OrderLampTimerMode>('pomodoro');
  const [orderLampGoalId, setOrderLampGoalId] = useState<string>('');

  const tabOrder: readonly CitadelTab[] = [
    'hub',
    'quests',
    'oaths',
    'domains',
    'gennie',
    'chronicle',
    'starchart',
    'seals',
    'settings',
  ];
  const isTabUnlocked = useCallback(
    (t: CitadelTab): boolean =>
      state.onboardingCompleted || (state.onboardingStage ?? 1) >= TAB_UNLOCK_STAGE[t],
    [state.onboardingCompleted, state.onboardingStage]
  );

  // 右滑（手指左→右）切往下一頁／右分頁；左滑（手指右→左）切往上一頁／左分頁
  const citadelSwipeHandlers = useSwipeNav({
    disabled: Boolean(
      cmdOpen ||
        iconGuideOpen ||
        battleCardOpen ||
        starChartOpen ||
        cloudHubOpen ||
        onboardingOpen ||
        orderLampOpen ||
        state.active_encounter
    ),
    onSwipeRight: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx >= 0 && idx < tabOrder.length - 1) {
        const nextTab = tabOrder[idx + 1]!;
        if (isTabUnlocked(nextTab)) {
          setTab(nextTab);
          playHarmonicChime(587, 0.08);
        }
      }
    },
    onSwipeLeft: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx > 0) {
        const prevTab = tabOrder[idx - 1]!;
        if (isTabUnlocked(prevTab)) {
          setTab(prevTab);
          playHarmonicChime(523, 0.08);
        }
      }
    },
  });
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [onlineDevices, setOnlineDevices] = useState<number>(1);
  const [deviceNames, setDeviceNames] = useState<string[]>([]);
  const sendPulseRef = useRef<((message: string) => Promise<void>) | null>(null);
  const skipNextAutoPushRef = useRef<boolean>(false);
  const [energyNextSec, setEnergyNextSec] = useState(30);
  const [rewardBurst, setRewardBurst] = useState<string | null>(null);
  const [isLayoutLocked, setIsLayoutLocked] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // NFC/QR 實體聖物深層連結 + Service Worker Background Sync 監聽
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const relic = parseRelicDeepLink(window.location.search);
    if (relic?.type === 'lamp') {
      setOrderLampTimerMode('pomodoro');
      setOrderLampOpen(true);
    } else if (relic?.type === 'quest') {
      setTab('quests');
    } else if (relic?.type === 'vault') {
      setTab('seals');
    }
    const shareParams = new URLSearchParams(window.location.search);
    const sharedText = [shareParams.get('share_title'), shareParams.get('share_text'), shareParams.get('share_url')]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (sharedText) {
      setState((prev) => captureSpark(prev, sharedText.slice(0, 140)).state);
      setToast(`📥 已從系統分享擷取靈感：${sharedText.slice(0, 32)}`);
    }
    const onSwMessage = (ev: MessageEvent) => {
      if (ev.data?.type === 'OMNI_BG_SYNC_FLUSH') {
        setToast('🔄 背景同步已喚醒，正在與雲端對齊資料');
      }
    };
    navigator.serviceWorker?.addEventListener?.('message', onSwMessage);
    return () => navigator.serviceWorker?.removeEventListener?.('message', onSwMessage);
  }, []);
  const [cloudReady, setCloudReady] = useState(false);
  const [lastPulled, setLastPulled] = useState<readonly CatalogItem[]>([]);
  const [lastStarlightSummoned, setLastStarlightSummoned] = useState<readonly StarlightSummonResultItem[]>([]);
  const [kernelReport, setKernelReport] = useState<ExNihiloKernelReport | null>(null);
  const prevMerkleRef = useRef<ExNihiloKernelReport['snapshot'] | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const wv = useMemo(() => resolveWorldview(state), [state.worldviewId, state.customWorldviews]);
  const currentForm = wv.forms[state.formIdx] ?? wv.forms[0]!;
  const levelInfo = useMemo(() => computeLevelInfo(state.xp, wv), [state.xp, wv]);
  const gennieEvo = useMemo(() => computeGennieEvolution(state.gennieXp), [state.gennieXp]);
  const runeResonance = useMemo(() => computeRuneResonance(state), [state.runeSlots]);
  const envCard = useMemo(
    () => getEnvCardById(state.daily_draw.environment_card_id),
    [state.daily_draw.environment_card_id]
  );
  const equippedWeapon = useMemo(
    () => getArtifactById(state.equipped_artifacts.weapon_id),
    [state.equipped_artifacts.weapon_id]
  );
  const equippedRelic = useMemo(
    () => getArtifactById(state.equipped_artifacts.relic_id),
    [state.equipped_artifacts.relic_id]
  );
  const domainSync = useMemo(() => computeDomainSync(state), [state.domainCompletions]);
  const morningRadar = useMemo(() => computeMorningRadar(state), [state.equipped_artifacts.relic_id, state.quests]);
  const maatBalance = useMemo(() => computeMaatBalance(state), [state.dailyLog, state.quests, state.sideboardMode]);
  const fusionPreset = useMemo(() => getDualFusionPreset(state.dualFusion.presetId), [state.dualFusion.presetId]);
  const activeAllyFaction = useMemo(
    () => (state.alliedBannerFactionId ? getHeroFactionById(state.alliedBannerFactionId) : null),
    [state.alliedBannerFactionId]
  );
  const difficultyDef = useMemo(() => getDifficultyModeDef(state.difficultyMode), [state.difficultyMode]);

  // 💎 元素水晶 & 🔷 精靈法力雙能量恢復 ＋ v9.0 四大神域被動放置每秒巡航與離線結算
  useEffect(() => {
    // 掛載時先依離線速率補算雙能量與神域放置離線巡航收益
    setState((prev) => {
      const nowMs = Date.now();
      const offline = recoverDualEnergies(prev, nowMs, false);
      const afterEnergy =
        offline.crystalGain > 0 || offline.manaGain > 0 ? offline.state : prev;
      const idleCatchup = tickIdleDomains(afterEnergy, nowMs, { isOfflineCatchup: true });
      return idleCatchup.elapsedSec > 0 ? idleCatchup.state : afterEnergy;
    });

    const tick = () => {
      const nowMs = Date.now();
      const online = typeof document === 'undefined' || document.visibilityState === 'visible';
      setState((prev) => {
        const res = recoverDualEnergies(prev, nowMs, online);
        setEnergyNextSec(res.nextTickInSec);
        const afterEnergy =
          res.crystalGain > 0 || res.manaGain > 0 || res.overflowShards > 0 ? res.state : prev;
        const idleRes = tickIdleDomains(afterEnergy, nowMs, { isOfflineCatchup: false });
        return idleRes.elapsedSec > 0 ? idleRes.state : afterEnergy;
      });
    };

    const timer = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        const nowMs = Date.now();
        setState((prev) => {
          const rec = recoverDualEnergies(prev, nowMs, false).state;
          return tickIdleDomains(rec, nowMs, { isOfflineCatchup: true }).state;
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Supabase 免費層：自動還原登入工作階段、訂閱多裝置 Presence／Broadcast 與跨裝置存檔異動
  useEffect(() => {
    let active = true;
    void getCurrentCloudSession().then(({ user }) => {
      if (active) setCloudUser(user);
    });
    const unsubAuth = subscribeAuthState((_session, user) => {
      if (active) setCloudUser(user);
    });
    return () => {
      active = false;
      unsubAuth();
    };
  }, []);

  useEffect(() => {
    if (!cloudUser) {
      setOnlineDevices(1);
      setDeviceNames([]);
      sendPulseRef.current = null;
      return;
    }
    const handle = subscribeOmniCloudRealtime({
      userId: cloudUser.id,
      onPresenceCount: (count, devices) => {
        setOnlineDevices(count);
        setDeviceNames(devices);
      },
      onRemoteSnapshot: (row) => {
        if (!row?.state_json || typeof row.state_json !== 'object') return;
        skipNextAutoPushRef.current = true;
        setState((prev) => {
          const merged = { ...prev, ...(row.state_json as Partial<RpgAppState>) };
          saveRpgState(merged);
          return merged;
        });
        setToast(`☁ 已即時接收來自 ${row.device_label} 的雲端進度（Lv.${row.hero_level}）`);
      },
      onBroadcastPulse: (payload) => {
        setToast(`📡 [${payload.device}] ${payload.message}`);
      },
    });
    sendPulseRef.current = handle.sendPulse;
    return () => {
      handle.unsubscribe();
      sendPulseRef.current = null;
    };
  }, [cloudUser]);

  // Supabase 免費層：已登入且開啟自動同步時，於關鍵狀態變更後 8 秒防抖自動上傳快照
  const doneQuestCount = state.quests.filter((q) => q.status === 'done').length;
  const starNodesCount = state.unlockedHeroStarNodes.length;
  const cloudSyncFingerprint = `${state.xp}:${doneQuestCount}:${state.quests.length}:${(state.omniNotes ?? []).length}:${starNodesCount}`;
  useEffect(() => {
    if (!cloudUser || !getCloudAutoSyncEnabled()) return;
    if (skipNextAutoPushRef.current) {
      skipNextAutoPushRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void pushCitadelSnapshot(
        cloudUser.id,
        state as unknown as Record<string, unknown>,
        {
          heroLevel: levelInfo.level,
          totalXp: state.xp,
          completedQuests: doneQuestCount,
          starNodesUnlocked: starNodesCount,
        }
      );
    }, 8000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloudUser, cloudSyncFingerprint]);

  // 四重形態時間排程（若啟用則依時段自動切換白金/耀金/便服/零度潛行）
  useEffect(() => {
    if (!state.autoShiftForm) return;
    const scheduled = getScheduledFormIndex();
    if (state.formIdx !== scheduled) {
      setState((prev) => ({ ...prev, formIdx: scheduled }));
    }
  }, [state.autoShiftForm]);

  // 訂閱長按任一 SVG 圖示按鈕跳轉 Icon 說明頁事件
  useEffect(() => {
    return subscribeOpenIconGuide((iconId) => {
      setGuideHighlightIcon(iconId ?? null);
      setIconGuideOpen(true);
    });
  }, []);

  // 儲存狀態並以 180ms debounce 驅動「無中生有」底層內核（延遲載入 TypeBox + MsgPack 零首屏負擔）
  useEffect(() => {
    saveRpgState(state);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void loadExNihiloKernel().then(({ runExNihiloKernelAudit }) => {
        if (cancelled) return;
        return runExNihiloKernelAudit(state, {
          isLayoutLocked,
          prevSnapshot: prevMerkleRef.current,
          persistToIndexedDb: true,
          userId: cloudUser?.id,
        }).then((report) => {
          if (cancelled) return;
          prevMerkleRef.current = report.snapshot;
          setKernelReport(report);
        });
      });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [state, isLayoutLocked, cloudUser?.id]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const triggerBurst = useCallback((label: string) => {
    setRewardBurst(label);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setRewardBurst(null), 1650);
  }, []);

  const handleToggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: CitadelLocale = prev === 'zh-TW' ? 'en' : 'zh-TW';
      setCitadelLocale(next);
      showToast(next === 'en' ? '🌐 Switched interface to English' : '🌐 已切換為繁體中文介面');
      return next;
    });
  }, [showToast]);

  const handleToggleSound = useCallback(() => {
    setSoundOnState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) playHarmonicChime(660, 0.14);
      showToast(
        next
          ? locale === 'en'
            ? '🔊 Harmonic chimes enabled'
            : '🔊 已開啟和弦共鳴音效'
          : locale === 'en'
            ? '🔇 Muted chimes'
            : '🔇 已切換為靜音模式'
      );
      return next;
    });
  }, [locale, showToast]);

  useEffect(() => {
    let mounted = true;
    void checkCloudConnection().then(async (ok) => {
      if (!mounted) return;
      setCloudReady(ok);
      if (ok) {
        const hydrated = await hydrateRpgFromCloud(loadRpgState());
        if (mounted && hydrated) {
          setState(hydrated);
        }
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const announceAchievements = useCallback(
    (codes: readonly string[]) => {
      if (codes.length === 0) return;
      for (const code of codes) {
        void pushRpgCloudEvent('/api/rpg/achievements', { code });
      }
      const names = codes
        .map((c) => ACHIEVEMENT_DEFS.find((a) => a.code === c)?.name ?? c)
        .join('、');
      window.setTimeout(() => {
        playHarmonicChime(880, 0.3);
        showToast(`🏆 解鎖聖典成就：【${names}】`);
      }, 650);
    },
    [showToast]
  );

  const openVault = useCallback((sub: VaultSubTab) => {
    setVaultSubTab(sub);
    setTab('seals');
  }, []);

  const openChronicle = useCallback((sub: ChronicleSubTab) => {
    setChronicleSubTab(sub);
    setTab('chronicle');
  }, []);

  const openOaths = useCallback((sec: OathsHubSection) => {
    setOathsSection(sec);
    setTab('oaths');
  }, []);

  // 自動偵測網址 ?ref=推廣碼 進行聯盟歸因並發放新盟友迎新禮
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (!ref) return;
    setState((prev) => {
      const alliance = prev.alliance ?? createInitialAllianceState();
      if (alliance.boundReferrerCode) return prev;
      const res = bindInboundReferrerCode(alliance, ref);
      if (!res.boundNow) return prev;
      showToast(`🎁 歡迎透過聯盟推廣碼【${res.alliance.boundReferrerCode}】加入！已領取 +80 碎片 · +1 ✦星輝`);
      return {
        ...prev,
        shards: prev.shards + 80,
        starlight: Math.min(9, prev.starlight + 1),
        omniElementShards: prev.omniElementShards + 20,
        alliance: res.alliance,
      };
    });
  }, [showToast]);

  const cycleForm = useCallback(() => {
    setState((prev) => {
      const activeWv = resolveWorldview(prev);
      return {
        ...prev,
        formIdx: (prev.formIdx + 1) % activeWv.forms.length,
      };
    });
    playHarmonicChime(620, 0.14);
  }, []);

  const selectForm = (idx: number) => {
    setState((prev) => ({ ...prev, formIdx: idx % wv.forms.length }));
    playHarmonicChime(620, 0.14);
    const f = wv.forms[idx % wv.forms.length];
    if (f) showToast(`✦ 已切換至【${f.name}】形態`);
  };

  const trySwitchTab = useCallback(
    (target: CitadelTab) => {
      if (!isTabUnlocked(target)) {
        const reqStage = TAB_UNLOCK_STAGE[target];
        showToast(`🔒 此分頁將於「第 ${reqStage} 話」實操解鎖！先跟著精靈完成目前第 ${state.onboardingStage ?? 1} 話即可開啟！`);
        setOnboardingTargetStage(state.onboardingStage ?? 1);
        setOnboardingOpen(true);
        return;
      }
      markPerfStart(`tab_${target}`);
      setTab(target);
      window.requestAnimationFrame(() => markPerfEnd(`tab_${target}`, 600));
    },
    [isTabUnlocked, showToast, state.onboardingStage]
  );

  // 非阻塞背景 IndexedDB 快照備份（降低主執行緒 localStorage 風險）
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void indexedDbAdapter.saveSnapshot('omnikey_rpg_app_v4_mirror', {
        savedAt: Date.now(),
        xp: state.xp,
        questCount: state.quests.length,
        collectionCount: Object.keys(state.collection ?? {}).length,
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [state.xp, state.quests.length, state.collection]);

  // 網路恢復時自動重送離線 Outbox（含冪等鍵保護）
  useEffect(() => {
    const handleOnline = () => {
      const token =
        localStorage.getItem('esggo_auth_token') || localStorage.getItem('supabase_access_token');
      if (!token) return;
      const apiBase =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
          ? ''
          : 'https://omniesggo-sync-worker.dingjunhong1028.workers.dev';
      void indexedDbAdapter.flushOutbox(async (item) => {
        if (!item.endpoint) return true;
        const res = await fetch(`${apiBase}${item.endpoint}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            'X-Idempotency-Key': item.id,
          },
          body: JSON.stringify(item.payload ?? {}),
        });
        return res.ok;
      });
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, []);

  // 全站卡牌長按放大由系統神具【OM01-015 全視之鏡】實時控制：裝備即啟動，拔掉即消失！
  const cardZoomUnlocked = isSystemModuleActive(state, 'card_zoom');
  const reminderModuleUnlocked = isSystemModuleActive(state, 'smart_reminder');

  useEffect(() => {
    setCardZoomArtifactActive(cardZoomUnlocked, () => {
      showToast('🔒 已拔除【OM01-015 全視之鏡】！點擊神器槽重新插回即可長按放大任何卡牌！');
    });
  }, [cardZoomUnlocked, showToast]);

  // 智慧提醒鬧鐘排程（由神具【OM01-014 荷米斯鈴鐺】驅動：拔掉時暫停背景響鈴）
  useEffect(() => {
    if (!reminderModuleUnlocked) {
      setActiveDueReminder(null);
      return;
    }
    const checkDue = () => {
      const now = new Date();
      const today = getTodayKey();
      const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const due = (state.reminders ?? []).find((r) => {
        if (r.done) return false;
        if (r.notifiedAt && Date.now() - r.notifiedAt < 5 * 60_000) return false;
        if (r.dateKey < today) return true;
        if (r.dateKey === today && r.time <= nowHHMM) return true;
        return false;
      });
      if (due) {
        setActiveDueReminder(due);
        setState((prev) => markReminderNotified(prev, due.id, Date.now()));
        playHarmonicChime(784, 0.24);
        window.setTimeout(() => playHarmonicChime(1046, 0.26), 120);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification('🔔 萬能元鑰・荷米斯智慧提醒', {
              body: `${due.time} · ${due.title}`,
            });
          } catch {
            // ignore notification error in sandbox
          }
        }
      }
    };
    checkDue();
    const timer = window.setInterval(checkDue, 15_000);
    return () => window.clearInterval(timer);
  }, [reminderModuleUnlocked, state.reminders]);

  const autoAdvanceIfOnboardingAt = useCallback(
    (expectedStage: 1 | 2 | 3 | 4 | 5 | 6) => {
      setState((prev) => {
        if (prev.onboardingCompleted || (prev.onboardingStage ?? 1) !== expectedStage) {
          return prev;
        }
        const nextStage = expectedStage < 6 ? expectedStage + 1 : 6;
        const adv = advanceOnboardingStage(prev, nextStage);
        if (!adv.newlyAdvanced) return prev;
        window.setTimeout(() => {
          playHarmonicChime(880, 0.24);
          if (adv.completedAll) {
            showToast('👑 恭喜親手完成全 6 話實操！全套起手牌組＋雙神器＋四大系統神具已全數到手！');
          } else {
            showToast(
              `🎉 完成第 ${expectedStage} 話實操！已領取固定基本卡，即將開啟第 ${nextStage} 話！`
            );
            setOnboardingTargetStage(nextStage);
            setOnboardingOpen(true);
          }
        }, 680);
        return adv.state;
      });
    },
    [showToast]
  );

  const handleDailyCheckin = useCallback(() => {
    setState((prev) => {
      const res = performDailyCheckin(prev, getTodayKey());
      const activeWv = resolveWorldview(prev);
      if (res.alreadyCheckedIn) {
        showToast('今日已完成燈塔校準，繼續送達特急件吧！');
        return prev;
      }
      playHarmonicChime(528, 0.24);
      window.setTimeout(() => playHarmonicChime(792, 0.28), 90);
      showToast(`✦ ${activeWv.vocab.checkin}成功！+${res.xpGain} ${activeWv.vocab.xp} · +${res.shardGain} ${activeWv.vocab.shards}`);
      void pushRpgCloudEvent('/api/rpg/checkin');

      if (!res.state.onboardingCompleted && (res.state.onboardingStage ?? 1) === 1) {
        const adv = advanceOnboardingStage(res.state, 2);
        if (adv.newlyAdvanced) {
          window.setTimeout(() => {
            playHarmonicChime(880, 0.24);
            showToast('🎉 完成第 1 話實操！已領取固定基本卡【DC01-001】，開啟第 2 話！');
            setOnboardingTargetStage(2);
            setOnboardingOpen(true);
          }, 680);
          return adv.state;
        }
      }
      return res.state;
    });
  }, [showToast]);

  useCitadelHotkeys({
    onToggleCommandPalette: () => setCmdOpen((v) => !v),
    onSwitchTab: trySwitchTab,
    onOpenOmniNote: () => openChronicle('omninote'),
    onOpenRunes: () => openVault('runes'),
    onDailyCheckin: handleDailyCheckin,
    onCycleForm: cycleForm,
    onToggleLayoutLock: () => setIsLayoutLocked((v) => !v),
    onOpenIconGuide: () => {
      setGuideHighlightIcon(null);
      setIconGuideOpen(true);
    },
    onToggleOrderLamp: () => setOrderLampOpen((v) => !v),
    onEscapePressed: () => setToolbarMoreOpen(false),
  });

  const handleCreateQuest = (payload: {
    title: string;
    description: string;
    xp: number;
    steps: string[];
    reminder: boolean;
    calendar: boolean;
    deliverNow: boolean;
    slotRow?: QuestSlotRow;
    domain?: QuestDomain;
    questAttr?: HeroStatKey;
    schedule?: UnifiedScheduleConfig;
  }) => {
    const res = addQuest(state, payload);
    setState(res.state);
    playHarmonicChime(528, 0.22);
    const attrMeta = HERO_STAT_META[res.quest.questAttr ?? 'str'];
    if (payload.deliverNow) {
      window.setTimeout(() => playHarmonicChime(792, 0.28), 90);
      showToast(`✦ 已蓋章送達【${res.quest.title}】+${res.quest.xp} ${wv.vocab.xp} · ${attrMeta.glyph} ${attrMeta.code}+ · +🌠星盤碎片`);
    } else if (res.queuedToBackline) {
      showToast(`📋 R1 前排 5 任務佇列已滿，已自動排入【R2 後排支援】（${attrMeta.glyph}${attrMeta.code} 印記）`);
    } else {
      showToast(`📌 已部署【${res.quest.title}】· 自動星盤印記：${attrMeta.glyph} ${attrMeta.code} ${attrMeta.name}`);
    }
    announceAchievements(res.newlyUnlocked);
    autoAdvanceIfOnboardingAt(2);
    void pushRpgCloudEvent('/api/rpg/tasks', {
      title: res.quest.title,
      description: res.quest.description,
      xpReward: res.quest.xp,
    }).then((cloudRes) => {
      const cloudId = cloudRes?.task?.id;
      if (cloudId) {
        setState((prev) => ({
          ...prev,
          quests: prev.quests.map((q) => (q.id === res.quest.id ? { ...q, cloudId } : q)),
        }));
        if (payload.deliverNow) {
          void pushRpgCloudEvent(`/api/rpg/tasks/${cloudId}`, { completed: true }, 'PATCH');
        }
      }
    });
  };

  const handleDeliverQuest = (questId: string) => {
    const target = state.quests.find((q) => q.id === questId);
    const res = deliverQuest(state, questId);
    if (!res.quest) return;
    setState(res.state);
    playHarmonicChime(528, 0.22);
    window.setTimeout(() => playHarmonicChime(792, 0.3), 90);
    const statTag = res.statKey
      ? ` · ${HERO_STAT_META[res.statKey].glyph} ${HERO_STAT_META[res.statKey].code} +${res.statGain ?? 1}`
      : '';
    const starTag = res.starShardsGain ? ` · +${res.starShardsGain} 🌠星盤碎片` : '';
    showToast(
      res.briefcaseTriggered
        ? `💼 原初協議超頻！簽收【${res.quest.title}】額外 +10% XP${statTag}${starTag}`
        : `✦ 簽收完成【${res.quest.title}】+${res.quest.xp} ${wv.vocab.xp}${statTag}${starTag} · +40⚡產能`
    );
    announceAchievements(res.newlyUnlocked);
    autoAdvanceIfOnboardingAt(3);
    if (target?.cloudId) {
      void pushRpgCloudEvent(`/api/rpg/tasks/${target.cloudId}`, { completed: true }, 'PATCH');
    } else {
      void pushRpgCloudEvent('/api/rpg/xp', { amount: res.quest.xp, reason: 'quest_deliver' });
    }
  };

  const handleSealDelayQuest = (questId: string) => {
    const res = sealDelayQuest(state, questId);
    setState(res.state);
    if (res.triggeredImmunity) {
      playHarmonicChime(660, 0.25);
      showToast(`◈ 觸發遞減保護：第三回合自動解除【${wv.debuffName}】並獲得免疫！`);
    } else {
      showToast(`已暫緩送達（${wv.debuffName} ${res.newSealCount}/2），別擔心，隨時可再啟程`);
    }
  };

  const handleUseSilverCane = (questId: string) => {
    const res = useSilverCaneUnseal(state, questId, getTodayKey());
    if (!res.ok) {
      showToast(res.error ?? '無法發動刺針破緘');
      return;
    }
    setState(res.state);
    playHarmonicChime(784, 0.28);
    showToast('🗡️ 純銀羽翼刺針手杖發動！立即破緘並獲得 +10 碎片');
  };

  const handleAddHabit = (name: string, options?: AddHabitOptions) => {
    setState((prev) => addHabit(prev, name, options));
    playHarmonicChime(587, 0.16);
    showToast(`🌱 已建立習慣：【${name}】${options?.schedule?.reminderEnabled ? '（已自動掛載提醒）' : ''}`);
    void pushRpgCloudEvent('/api/rpg/habits', { name }).then((cloudRes) => {
      const cloudId = cloudRes?.habit?.id;
      if (cloudId) {
        setState((prev) => ({
          ...prev,
          habits: prev.habits.map((h, i) => (i === 0 && h.name === name ? { ...h, cloudId } : h)),
        }));
      }
    });
  };

  const handleCheckinHabit = (habitId: string) => {
    const target = state.habits.find((h) => h.id === habitId);
    const res = checkinHabit(state, habitId, getTodayKey());
    if (res.alreadyDoneToday) {
      showToast('這項習慣今天已經打卡過囉！');
      return;
    }
    setState(res.state);
    playHarmonicChime(660, 0.2);
    showToast(
      res.lanternBoosted
        ? `🏮 聖火提燈守護！姿態連鎖 +1（+${res.xpGain} ${wv.vocab.xp} · +5 ${wv.vocab.shards}）`
        : `💧 姿態連鎖 +1！+${res.xpGain} ${wv.vocab.xp} · +5 ${wv.vocab.shards}`
    );
    if (target?.cloudId) {
      void pushRpgCloudEvent(`/api/rpg/habits/${target.cloudId}/checkin`);
    }
  };

  const handleToggleHabitDate = useCallback(
    (habitId: string, dateKey: string, note?: string) => {
      setState((prev) => {
        const res = toggleHabitDateCheckin(prev, habitId, dateKey, note);
        if (res.checked) {
          playHarmonicChime(680, 0.2);
          showToast(
            `✅ ${dateKey} 習慣打卡成功！+${res.xpGain} XP · +5 碎片 · +1 VIT`
          );
        } else {
          playHarmonicChime(440, 0.12);
          showToast(`已取消 ${dateKey} 的打卡記錄`);
        }
        return res.state;
      });
    },
    [showToast]
  );

  const handleUpdateHabitNote = useCallback(
    (habitId: string, dateKey: string, note: string) => {
      setState((prev) => updateHabitCheckinNote(prev, habitId, dateKey, note));
      playHarmonicChime(600, 0.12);
      showToast(`📝 已保存 ${dateKey} 習慣打卡心得`);
    },
    [showToast]
  );

  const handleAddOath = (payload: { text: string; type: OathType; witnessName: string }) => {
    const res = addOath(state, payload);
    if (!res.oath) return;
    setState(res.state);
    playHarmonicChime(587, 0.22);
    showToast(`✦ 已立下${wv.vocab.oaths}`);
    void pushRpgCloudEvent('/api/rpg/commitments', {
      title: res.oath.text,
      type: res.oath.type,
      witnessName: res.oath.witnessName,
    }).then((cloudRes) => {
      const cloudId = cloudRes?.commitment?.id;
      if (cloudId) {
        setState((prev) => ({
          ...prev,
          oaths: prev.oaths.map((o) => (o.id === res.oath!.id ? { ...o, cloudId } : o)),
        }));
      }
    });
  };

  const handleTransitionOath = (oathId: string, status: OathStatus) => {
    const target = state.oaths.find((o) => o.id === oathId);
    const res = transitionOath(state, oathId, status);
    setState(res.state);
    if (status === 'done') {
      playHarmonicChime(792, 0.3);
      showToast(`✦ 契約兌現！+${res.xpGain} ${wv.vocab.xp} · +${res.shardGain} ${wv.vocab.shards}`);
      if (target?.cloudId) {
        void pushRpgCloudEvent('/api/rpg/commitments', { id: target.cloudId, complete: true });
      }
    } else if (status === 'styx') {
      showToast(`已移入${wv.vocab.styx}（待破緘重啟）`);
    } else {
      playHarmonicChime(620, 0.2);
      showToast('◈ 已從冥河重新啟動契約！');
    }
    announceAchievements(res.newlyUnlocked);
  };

  const handleShareOath = (oathId: string, tag?: string) => {
    const target = state.oaths.find((o) => o.id === oathId);
    setState((prev) => shareOathToCommunity(prev, oathId, tag));
    playHarmonicChime(660, 0.22);
    showToast('🌐 已公開發布至社群誓言牆！自動綁定你的聯盟推廣碼 (+15 XP · +15 盟點)');
    if (target) {
      void pushRpgCloudEvent('/api/rpg/community/share', {
        commitmentId: target.cloudId ?? null,
        title: target.text,
        type: target.type,
        witnessName: target.witnessName,
      });
    }
  };

  const handleCheerPost = useCallback(
    (postId: string) => {
      setState((prev) => cheerCommunityPost(prev, postId));
      playHarmonicChime(740, 0.16);
      showToast('🔥 已為社群誓言見證打氣 (+5 XP · +1 LUK)');
    },
    [showToast]
  );

  const handleAdoptOath = useCallback(
    (postId: string) => {
      setState((prev) => {
        const res = adoptCommunityOath(prev, postId);
        if (res.oath) {
          showToast(`🤝 已跟單立下同款公開誓言：【${res.oath.text}】`);
        }
        return res.state;
      });
      playHarmonicChime(640, 0.18);
    },
    [showToast]
  );

  // ---- 聯盟推廣系統 Handlers（推廣碼 / 推廣連結 / 統計 / 獎勵領取記錄） ----
  const handleCustomizeReferralCode = useCallback(
    (newCode: string) => {
      setState((prev) => {
        const alliance = prev.alliance ?? createInitialAllianceState();
        const res = customizeReferralCode(alliance, newCode);
        if (res.error) {
          showToast(res.error);
          return prev;
        }
        showToast(`🎫 專屬推廣碼已更新為：${res.alliance.referralCode}`);
        return { ...prev, alliance: res.alliance };
      });
      playHarmonicChime(660, 0.16);
    },
    [showToast]
  );

  const handleBindReferrerCode = useCallback(
    (code: string) => {
      setState((prev) => {
        const alliance = prev.alliance ?? createInitialAllianceState();
        const res = bindInboundReferrerCode(alliance, code);
        if (res.error) {
          showToast(res.error);
          return prev;
        }
        playHarmonicChime(880, 0.25);
        showToast(`🎁 綁定推薦碼【${res.alliance.boundReferrerCode}】成功！+80 碎片 · +1 ✦星輝 · +20 ❖`);
        return {
          ...prev,
          shards: prev.shards + 80,
          starlight: Math.min(9, prev.starlight + 1),
          omniElementShards: prev.omniElementShards + 20,
          alliance: res.alliance,
        };
      });
    },
    [showToast]
  );

  const handleRecordAllianceClick = useCallback(() => {
    setState((prev) => {
      const alliance = prev.alliance ?? createInitialAllianceState();
      return {
        ...prev,
        alliance: recordAllianceReferralEvent(alliance, { type: 'click', count: 5 }),
      };
    });
    playHarmonicChime(587, 0.12);
    showToast('🖱️ 聯盟推廣連結新增 +5 次有效點擊！');
  }, [showToast]);

  const handleRecordAllianceSignup = useCallback(
    (nickname: string) => {
      setState((prev) => {
        const alliance = prev.alliance ?? createInitialAllianceState();
        const nextAlliance = recordAllianceReferralEvent(alliance, {
          type: 'signup',
          nickname,
          source: 'link',
          active: true,
        });
        showToast(`🤝 新盟友【${nickname}】已透過你的推廣連結加入！（分潤已累積至待領餘額）`);
        return { ...prev, alliance: nextAlliance };
      });
      playHarmonicChime(784, 0.22);
    },
    [showToast]
  );

  const handleClaimAllianceMilestone = useCallback(
    (milestoneId: string) => {
      setState((prev) => {
        const alliance = prev.alliance ?? createInitialAllianceState();
        const res = claimAllianceMilestone(alliance, milestoneId);
        if (res.error || !res.claim) {
          showToast(res.error ?? '無法領取此獎勵');
          return prev;
        }
        playHarmonicChime(880, 0.28);
        showToast(
          `🎁 已領取【${res.claim.title}】+${res.claim.shards} 碎片 · +${res.claim.starlight} ✦星輝 · 已記入領取記錄！`
        );
        return {
          ...prev,
          shards: prev.shards + res.claim.shards,
          starlight: Math.min(9, prev.starlight + res.claim.starlight),
          omniElementShards: prev.omniElementShards + res.claim.elementShards,
          alliance: res.alliance,
        };
      });
    },
    [showToast]
  );

  const handleClaimPendingAllianceCredit = useCallback(() => {
    setState((prev) => {
      const alliance = prev.alliance ?? createInitialAllianceState();
      const res = claimPendingAllianceCredit(alliance);
      if (res.error || !res.claim) {
        showToast(res.error ?? '目前無可結算分潤');
        return prev;
      }
      playHarmonicChime(920, 0.28);
      showToast(
        `💎 聯盟分潤結算入帳！+${res.claim.shards} 碎片 · +${res.claim.elementShards} ❖（已寫入獎勵領取記錄）`
      );
      return {
        ...prev,
        shards: prev.shards + res.claim.shards,
        starlight: Math.min(9, prev.starlight + res.claim.starlight),
        omniElementShards: prev.omniElementShards + res.claim.elementShards,
        alliance: res.alliance,
      };
    });
  }, [showToast]);

  const handleSaveChronicle = (payload: {
    env: string;
    highlight: string;
    lesson: string;
    release: string;
  }) => {
    const res = addChronicle(state, payload);
    if (!res.entry) {
      showToast('請至少填寫「關鍵送達」或「今日洞察」');
      return;
    }
    setState(res.state);
    playHarmonicChime(528, 0.25);
    showToast(`✦ 已封存記憶琥珀（+${res.xpGain} ${wv.vocab.xp} · +15 ${wv.vocab.shards}）`);
    announceAchievements(res.newlyUnlocked);
    void pushRpgCloudEvent('/api/rpg/diary', {
      content: [res.entry.highlight, res.entry.lesson, res.entry.release].filter(Boolean).join('\n'),
      mood: res.entry.env,
    });
  };

  // ---- 萬能筆記 OmniNote × OmniTag × 知識分身 Handlers ----
  const handleSaveOmniNote = (draft: {
    title: string;
    summary: string;
    snippets: string[];
    rawText: string;
    tags: string[];
    elementId: OmniElementId;
  }) => {
    const res = saveOmniNote(state, draft);
    if (!res.note) return;
    setState(res.state);
    playHarmonicChime(587, 0.22);
    window.setTimeout(() => playHarmonicChime(880, 0.28), 90);
    showToast(`🧠 已收入萬能智庫：《${res.note.title}》（+40 XP · +25 精靈共鳴）`);
    announceAchievements(res.newlyUnlocked);
    autoAdvanceIfOnboardingAt(5);
    void pushRpgCloudEvent('/api/rpg/memories', {
      title: res.note.title,
      content: `${res.note.summary}\n${res.note.snippets.join('\n')}`,
      tags: res.note.tags,
    });
    void syncSecondBrainNoteToCloud(res.note);
  };

  const handleSnippetToQuest = (snippet: string, noteTitle: string) => {
    const res = addQuest(state, {
      title: snippet,
      description: `源自萬能筆記《${noteTitle}》知識片段`,
      xp: 50,
      deliverNow: false,
    });
    setState(res.state);
    playHarmonicChime(660, 0.2);
    showToast('⚡ 已將知識片段轉化為待送達特急件！');
  };

  const handleSnippetToCard = (snippet: string, elementId: OmniElementId) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + 20,
      gennieXp: prev.gennieXp + 15,
      shards: prev.shards + 10,
      knowledgeCards: [
        {
          id: `kcard-note-${Date.now()}`,
          title: snippet,
          tier: 'CORE',
          elementId,
          createdAt: getTodayKey(),
        },
        ...prev.knowledgeCards,
      ],
    }));
    playHarmonicChime(740, 0.22);
    showToast('🃏 已將知識片段煉成 [CORE] 知識卡 (+20 XP · +10 碎片)');
  };

  const handleSelectSeal = (seal: SealItem) => {
    setState((prev) => ({ ...prev, seal }));
    playHarmonicChime(660, 0.12);
    showToast(`已切換印記：【${seal.name}】`);
  };

  const handlePullGacha = () => {
    const res = pullGachaPack(state);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    setLastPulled(res.pulled);
    playHarmonicChime(587, 0.2);
    window.setTimeout(() => playHarmonicChime(880, 0.3), 100);
    showToast(`🃏 卡包已開啟：獲得 ${res.pulled.map((c) => `[${c.rarity}] ${c.name}`).join('、')}`);
    announceAchievements(res.newlyUnlocked);
    for (const card of res.pulled) {
      void pushRpgCloudEvent('/api/rpg/cards', { cardCode: card.id });
    }
  };

  const handleStarlightSummon = (count: 1 | 3) => {
    const res = summonOmniCardWithStarlight(state, count);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    setLastStarlightSummoned(res.summoned);
    playHarmonicChime(659, 0.2);
    window.setTimeout(() => playHarmonicChime(987, 0.32), 110);
    const summary = res.summoned
      .map((s) => `[${s.card.rarity}] ${s.card.name}${s.isNew ? ' (NEW)' : ''}`)
      .join('、');
    showToast(
      `🌌 星輝召喚門顯現：${summary}${res.totalBonusShards > 0 ? `（重複補償 +${res.totalBonusShards} 碎片）` : ''}`
    );
    announceAchievements(res.newlyUnlocked);
    for (const item of res.summoned) {
      void pushRpgCloudEvent('/api/rpg/cards', { cardCode: item.card.id });
    }
  };

  const handleTransmuteStarlight = () => {
    const res = transmuteShardsToStarlight(state, 1);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(740, 0.2);
    showToast(`✦ 已將 ${res.cost} 碎片淬鍊為 +${res.gained} 星輝（目前 ${res.state.starlight}/9）`);
  };

  const handleUpgradeBuilding = (code: string) => {
    const res = upgradeBuilding(state, code);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(660, 0.25);
    showToast(`🏛️ 擴建完成！升至 Lv.${res.newLevel} (+25 ${wv.vocab.xp})`);
    void pushRpgCloudEvent('/api/rpg/buildings', { buildingCode: code });
  };

  const handleTrainSkill = (code: string) => {
    const res = trainSkill(state, code);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(700, 0.2);
    showToast(`⚡ 技能鍛鍊完成！當前 Lv.${res.newLevel}`);
    void pushRpgCloudEvent('/api/rpg/skills', { skillCode: code, xp: 25 });
  };

  const handleSwitchWorldview = (id: string) => {
    setState((prev) => {
      const next = { ...prev, worldviewId: id };
      const targetWv = resolveWorldview(next);
      showToast(`🌌 已切換世界觀：《${targetWv.name}》`);
      return next;
    });
    playHarmonicChime(528, 0.22);
    void pushRpgCloudEvent('/api/rpg/character/worldview', { code: id });
  };

  const handleCreateCustomWorldview = (payload: {
    name: string;
    companionName: string;
    motto: string;
    questLabel: string;
    xpLabel: string;
  }) => {
    const res = createCustomWorldview(state, payload);
    if (!res.worldview) return;
    setState(res.state);
    playHarmonicChime(740, 0.26);
    showToast(`✶ 已鑄造自訂世界觀：《${res.worldview.name}》(+25 精靈共鳴)`);
    void pushRpgCloudEvent('/api/rpg/worldviews', {
      code: res.worldview.id,
      name: res.worldview.name,
      vocab: res.worldview.vocab,
    });
    void pushRpgCloudEvent('/api/rpg/character/worldview', { code: res.worldview.id });
  };

  const handleRecordRealization = (text: string) => {
    setState((prev) => recordRealization(prev, text));
    playHarmonicChime(640, 0.22);
    showToast(`✧ 已銘刻萬能精靈體悟 (+20 ${wv.vocab.xp} · +30 精靈共鳴)`);
    void pushRpgCloudEvent('/api/rpg/gennie/realize', { insight: text });
  };

  const handleGennieAsked = useCallback(() => {
    setState((prev) => ({ ...prev, gennieXp: prev.gennieXp + 5 }));
  }, []);

  const handleCompletePomodoro = useCallback(
    (minutes: number) => {
      setState((prev) => {
        const res = completePomodoro(prev, minutes);
        playHarmonicChime(528, 0.25);
        window.setTimeout(() => playHarmonicChime(792, 0.3), 100);
        showToast(`⧗ 番茄遠征完成！+${res.xpGain} XP · +${res.shardGain} 碎片 · +20 精靈共鳴`);
        void pushRpgCloudEvent('/api/rpg/xp', { amount: res.xpGain, reason: 'pomodoro_complete' });
        return res.state;
      });
    },
    [showToast]
  );

  // ---- 全方位生活規劃：生命星盤儀 (OM01-017) ＋ 記憶方舟盒 (OM01-018) Handlers ----
  const handleUpsertMood = useCallback(
    (payload: { dateKey: string; level: MoodLevel; text: string; photoDataUrl?: string }) => {
      setState((prev) => {
        const res = upsertMoodLog(prev, payload);
        showToast(res.isNew ? '😊 今日心情已銘刻 (+15 XP · +6 ❖ · +1 WIS)' : '😊 今日心情日記已更新');
        return res.state;
      });
      playHarmonicChime(660, 0.16);
    },
    [showToast]
  );

  const handleUpsertDiet = useCallback(
    (payload: {
      dateKey: string;
      rating: DietRating;
      ateBreakfast: boolean;
      breakfast: string;
      lunch: string;
      dinner: string;
      other: string;
    }) => {
      setState((prev) => {
        const res = upsertDietLog(prev, payload);
        showToast(res.isNew ? '🍽️ 今日飲食已記錄 (+15 XP · +6 ❖ · +1 VIT)' : '🍽️ 飲食記錄已更新');
        return res.state;
      });
      playHarmonicChime(620, 0.16);
    },
    [showToast]
  );

  const handleAddLedger = useCallback(
    (payload: {
      dateKey: string;
      type: LedgerType;
      amount: number;
      category: string;
      account: string;
      note: string;
    }) => {
      setState((prev) => {
        const res = addLedgerEntry(prev, payload);
        if (!res.entry) {
          showToast('請輸入大於 0 的金額');
          return prev;
        }
        showToast(
          `💰 已記入${payload.type === 'expense' ? '支出' : '收入'} $${res.entry.amount}（${payload.category}）+10 XP · +1 INT`
        );
        return res.state;
      });
      playHarmonicChime(700, 0.16);
    },
    [showToast]
  );

  const handleDeleteLedger = useCallback(
    (id: string) => {
      setState((prev) => deleteLedgerEntry(prev, id));
      showToast('已刪除該筆記帳明細');
    },
    [showToast]
  );

  const handleAddGoal = useCallback(
    (payload: {
      title: string;
      target: number;
      unit: string;
      schedule?: UnifiedScheduleConfig;
    }) => {
      setState((prev) => {
        const res = addLifeGoal(prev, payload);
        if (!res.goal) return prev;
        let nextState = res.state;
        if (payload.schedule?.reminderEnabled && payload.schedule.triggerTime) {
          const remRes = addReminder(nextState, {
            title: `🎯 里程碑：${res.goal.title}`,
            dateKey: payload.schedule.triggerDate || getTodayKey(),
            time: payload.schedule.triggerTime,
            repeat:
              payload.schedule.mode === 'once'
                ? 'none'
                : payload.schedule.repeatRule === 'weekly' ||
                    payload.schedule.repeatRule === 'monthly'
                  ? 'weekly'
                  : 'daily',
          });
          nextState = remRes.state;
        }
        showToast(
          `🎯 已建立里程碑目標：【${res.goal.title}】（目標 ${res.goal.target} ${res.goal.unit}）${
            payload.schedule?.reminderEnabled ? ' · 已開啟提醒' : ''
          }`
        );
        return nextState;
      });
      playHarmonicChime(660, 0.16);
    },
    [showToast]
  );

  const handleUpdateGoal = useCallback(
    (goalId: string, patch: { delta?: number; exact?: number }) => {
      setState((prev) => {
        const res = updateLifeGoalProgress(prev, goalId, patch);
        if (res.reachedTarget) {
          playHarmonicChime(880, 0.28);
          showToast(`🏆 目標達成：【${res.goalTitle}】+60 XP · +25 ❖ · +1 ✦星輝！`);
        } else {
          playHarmonicChime(640, 0.14);
          showToast(`🎯 已推進目標【${res.goalTitle ?? ''}】(+15 XP · +1 STR)`);
        }
        return res.state;
      });
    },
    [showToast]
  );

  const handleDeleteGoal = useCallback(
    (goalId: string) => {
      setState((prev) => deleteLifeGoal(prev, goalId));
      showToast('已移除該項追蹤目標');
    },
    [showToast]
  );

  const handleLaunchLampForGoal = useCallback((goalId: string, mode: OrderLampTimerMode) => {
    setOrderLampGoalId(goalId);
    setOrderLampTimerMode(mode);
    setOrderLampOpen(true);
    playHarmonicChime(587, 0.18);
  }, []);

  const handleRecordGoalFocus = useCallback(
    (goalId: string, minutes: number) => {
      setState((prev) => {
        const res = updateLifeGoalProgress(prev, goalId, { addFocusMinutes: minutes });
        return res.state;
      });
    },
    []
  );

  const handleUpsertBodyMetric = useCallback(
    (payload: {
      dateKey: string;
      weightKg?: number;
      sleepHours?: number;
      stayedUpLate?: boolean;
      periodFlow?: PeriodFlow;
    }) => {
      setState((prev) => upsertBodyMetric(prev, payload));
      playHarmonicChime(600, 0.15);
      showToast('⚖️ 身體節律（體重／睡眠／生理期）已保存 (+VIT)');
    },
    [showToast]
  );

  const handleToggleLifeSubModule = useCallback((key: LifeSubModuleKey) => {
    setState((prev) => toggleLifeSubModule(prev, key));
    playHarmonicChime(520, 0.1);
  }, []);

  const handleSetLifeAccentColor = useCallback(
    (hex: string) => {
      setState((prev) => setLifeAccentColor(prev, hex));
      playHarmonicChime(660, 0.12);
      showToast('🎨 已切換生命星盤儀強調主題色');
    },
    [showToast]
  );

  const handleAddWish = useCallback(
    (title: string, note?: string) => {
      setState((prev) => addWishItem(prev, title, getTodayKey(), note));
      playHarmonicChime(660, 0.16);
      showToast(`💙 心願已收納進記憶方舟：【${title.trim()}】`);
    },
    [showToast]
  );

  const handleToggleWish = useCallback(
    (id: string) => {
      setState((prev) => {
        const res = toggleWishFulfilled(prev, id, getTodayKey());
        if (res.fulfilledNow) {
          playHarmonicChime(880, 0.28);
          showToast('🎉 恭喜圓夢！心願已實現 (+50 XP · +1 ✦星輝 · +2 LUK)');
        } else {
          showToast('已恢復為待實現心願');
        }
        return res.state;
      });
    },
    [showToast]
  );

  const handleDeleteWish = useCallback(
    (id: string) => {
      setState((prev) => deleteWishItem(prev, id));
      showToast('已移除該則心願');
    },
    [showToast]
  );

  const handleAddAnniversary = useCallback(
    (payload: { title: string; targetDate: string; kind: 'countdown' | 'since'; emoji: string }) => {
      setState((prev) => addAnniversaryItem(prev, payload));
      playHarmonicChime(640, 0.16);
      showToast(`📎 紀念時刻已建立：【${payload.title.trim()}】`);
    },
    [showToast]
  );

  const handleDeleteAnniversary = useCallback(
    (id: string) => {
      setState((prev) => deleteAnniversaryItem(prev, id));
      showToast('已移除該則紀念時刻');
    },
    [showToast]
  );

  const handleAddIdea = useCallback(
    (title: string, detail: string) => {
      setState((prev) => addIdeaItem(prev, title, detail, getTodayKey()));
      playHarmonicChime(680, 0.16);
      showToast(`✨ 奇思妙想已封存：【${title.trim()}】(+10 XP)`);
    },
    [showToast]
  );

  const handleCycleIdeaStatus = useCallback(
    (id: string) => {
      setState((prev) => cycleIdeaStatus(prev, id));
      playHarmonicChime(620, 0.12);
      showToast('✨ 已推進奇思妙想演化階段');
    },
    [showToast]
  );

  const handleDeleteIdea = useCallback(
    (id: string) => {
      setState((prev) => deleteIdeaItem(prev, id));
      showToast('已刪除該則奇思妙想');
    },
    [showToast]
  );

  const handlePromoteIdeaToQuest = useCallback(
    (title: string, detail: string) => {
      const fullTitle = detail ? `${title} — ${detail.slice(0, 32)}` : title;
      setState((prev) => addQuest(prev, { title: fullTitle, xp: 60, slotRow: 'back' }).state);
      playHarmonicChime(740, 0.2);
      showToast(`⚔️ 已將奇思妙想【${title}】化為 2×2 藍圖任務（Q2）！`);
    },
    [showToast]
  );

  const handleAddMemoFolder = useCallback(
    (name: string, color: string) => {
      setState((prev) => addMemoFolder(prev, name, color));
      playHarmonicChime(600, 0.14);
      showToast(`📁 已新建備忘資料夾：【${name.trim()}】`);
    },
    [showToast]
  );

  const handleAddQuickMemo = useCallback(
    (payload: { folderId: string | null; title: string; content: string }) => {
      setState((prev) => addQuickMemo(prev, payload));
      playHarmonicChime(620, 0.14);
      showToast('📝 備忘卡片已保存 (+10 XP)');
    },
    [showToast]
  );

  const handleDeleteQuickMemo = useCallback(
    (id: string) => {
      setState((prev) => deleteQuickMemo(prev, id));
      showToast('已刪除該則備忘卡片');
    },
    [showToast]
  );

  // ---- JunAiKey 五大獨創機能＋無中生有內核 Handlers ----
  const handleCaptureSpark = (text: string) => {
    const res = captureSpark(state, text);
    if (!res.spark) return;
    setState(res.state);
    playHarmonicChime(587, 0.14);
    showToast('🔥 靈感碎片已投入熵減煉金爐 (+1 感知元素)');
  };

  const handlePromoteSpark = (sparkId: string) => {
    const res = promoteSparkToQuest(state, sparkId);
    if (!res.quest) return;
    setState(res.state);
    playHarmonicChime(660, 0.2);
    showToast(`⚡ 已將靈感轉化為特急件：【${res.quest.title}】`);
  };

  const handleAlchemizeSpark = (sparkId: string, tier: KnowledgeTier, elementId: OmniElementId) => {
    const res = alchemizeSparkToCard(state, sparkId, tier, elementId);
    if (!res.card) return;
    setState(res.state);
    playHarmonicChime(740, 0.24);
    showToast(`🃏 熵減煉金成功！獲得 [${tier}] 知識卡（+20 XP · +10 碎片）`);
  };

  const handleArchiveSpark = (sparkId: string) => {
    setState((prev) => archiveSpark(prev, sparkId));
    showToast('🔥 已熵減歸檔 (+5 碎片)');
  };

  const handleSynthesizeElement = (elementId: OmniElementId) => {
    const res = synthesizeElementCard(state, elementId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(820, 0.28);
    showToast(`⚗️ 元素合成成功！獲得【${res.card?.title}】(+30 XP · +15 碎片)`);
  };

  const handleTruthLock = useCallback(() => {
    void loadExNihiloKernel().then(({ runExNihiloKernelAudit }) =>
      runExNihiloKernelAudit(state, {
        isLayoutLocked,
        prevSnapshot: prevMerkleRef.current,
        persistToIndexedDb: true,
        userId: cloudUser?.id,
      }).then((report) => {
        prevMerkleRef.current = report.snapshot;
        setKernelReport(report);
        setState((prev) =>
          recordTruthLock(
            prev,
            report.snapshot.rootHash,
            `無中生有 AOT ${report.validatedCount} 實體 Merkle 真相鎖`
          )
        );
        playHarmonicChime(660, 0.24);
        showToast(
          `🔐 真相鎖 Merkle 封印：${report.snapshot.rootHash.slice(0, 12)}…（AOT ${report.validatedCount} 實體）`
        );
      })
    );
  }, [state, isLayoutLocked, cloudUser?.id, showToast]);

  const handleAutoOrganize = useCallback(() => {
    void loadExNihiloKernel().then(({ runExNihiloKernelAudit }) =>
      runExNihiloKernelAudit(state, {
        isLayoutLocked,
        prevSnapshot: prevMerkleRef.current,
        persistToIndexedDb: true,
        userId: cloudUser?.id,
      }).then((report) => {
        prevMerkleRef.current = report.snapshot;
        setKernelReport(report);
        const res = runGennieAutoOrganize(state, report.snapshot.rootHash);
        setState(res.state);
        playHarmonicChime(528, 0.22);
        window.setTimeout(() => playHarmonicChime(792, 0.28), 90);
        showToast(
          `✨ 萬能精靈巡檢完畢：歸檔 ${res.archivedCount} 筆過期靈感、破緘 ${res.unsealedCount} 封、AOT ${report.validatedCount} 實體校驗通過 (+15 精靈共鳴)`
        );
      })
    );
  }, [state, isLayoutLocked, cloudUser?.id, showToast]);

  // ---- 異界符文系統 Handlers ----
  const handleSocketRune = (runeId: string, slotIdx = -1) => {
    const res = socketRune(state, runeId, slotIdx);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(587, 0.2);
    window.setTimeout(() => playHarmonicChime(880, 0.3), 90);
    const nextResonance = computeRuneResonance(res.state);
    showToast(
      `🔮 已插入【${res.rune?.runeName}】至插槽 #${res.slotIdx + 1}！完全集成已啟動（${nextResonance.tierName}）`
    );
    autoAdvanceIfOnboardingAt(6);
  };

  const handleUnsocketRune = (slotIdx: number) => {
    const res = unsocketRune(state, slotIdx);
    if (!res.removedId) return;
    setState(res.state);
    playHarmonicChime(440, 0.16);
    showToast(`已拔除插槽 #${slotIdx + 1} 異界符文，該 APP 集成暫時封印`);
  };

  const handleForgeCustomRune = (payload: {
    appName: string;
    glyph: string;
    launchUrl: string;
    integrationEffect: string;
    actionLabel: string;
    elementId: OmniElementId;
  }) => {
    const res = forgeCustomRune(state, payload);
    if (!res.rune) return;
    setState(res.state);
    playHarmonicChime(740, 0.26);
    showToast(
      res.autoSocketed
        ? `🔮 已鑄造【${res.rune.runeName}】並自動插入插槽，開啟完全集成！`
        : `🔮 已鑄造【${res.rune.runeName}】，請釋放插槽後插入啟用`
    );
  };

  const handleSocketAllRunes = () => {
    const res = socketAllCanonicalRunes(state);
    setState(res.state);
    playHarmonicChime(740, 0.24);
    window.setTimeout(() => playHarmonicChime(987, 0.3), 100);
    triggerBurst('🔮 6 槽全滿！十二元素全覺醒 (+25% XP)');
    showToast('🔮 已一鍵插入全部 6 枚正典異界符文！開啟完全集成共鳴與十二元素全覺醒！');
  };

  const handleUpdateRuneConfig = (runeId: string, patch: Partial<RuneIntegrationConfig>) => {
    setState((prev) => updateRuneConfig(prev, runeId, patch));
    playHarmonicChime(620, 0.14);
  };

  const handleRuneQuickAction = (rune: OtherworldRuneDef, actionId: string) => {
    const cfg = getRuneConfig(state, rune.id);
    const activeFirst = state.quests.find((q) => q.status === 'active');

    if (actionId === 'gmail-unread') {
      const q = encodeURIComponent(cfg.queryOrTag || 'is:unread label:inbox');
      window.open(`https://mail.google.com/mail/u/0/#search/${q}`, '_blank', 'noopener,noreferrer');
      showToast(`📥 已開啟 Gmail 精準篩選：${cfg.queryOrTag || 'is:unread label:inbox'}`);
      return;
    }
    if (actionId === 'gmail-compose') {
      const su = encodeURIComponent(`【萬能精靈戰報】${getTodayKey()} 任務推進摘要`);
      const body = encodeURIComponent(
        `今日待辦：${state.quests.filter((q) => q.status === 'active').map((q) => `- ${q.title}`).join('\n') || '全部完成！'}\n\n— 由 OmniCitadel Gmail 符文完全集成發送`
      );
      window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${su}&body=${body}`, '_blank', 'noopener,noreferrer');
      showToast('✍️ 已預填今日戰報摘要並開啟 Gmail 撰寫視窗！');
      return;
    }
    if (actionId === 'gcal-new-block') {
      const title = encodeURIComponent(
        activeFirst ? `⚔️ ${activeFirst.title}` : `⧗ ${cfg.queryOrTag || '萬能精靈深度專注區塊'}`
      );
      const details = encodeURIComponent('由《萬能元鑰・始源》Calendar 符文完全集成建立之專注排程。');
      window.open(
        `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}`,
        '_blank',
        'noopener,noreferrer'
      );
      showToast('🗓️ 已帶入前排首件任務並開啟 Google Calendar 新增專注事件！');
      return;
    }
    if (actionId === 'notion-download-md') {
      const md = buildNotionMarkdown(state);
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `omnikey-notion-codex-${getTodayKey()}.md`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('📄 已下載 Notion 典籍 .md 檔，可直接拖入 Notion Import！');
      return;
    }
    if (actionId === 'github-actions') {
      const repo = (cfg.accountOrRepo || 'DingJun1028/JunAiKey-Dashboard').trim();
      window.open(`https://github.com/${repo}/actions`, '_blank', 'noopener,noreferrer');
      showToast(`⚙️ 已開啟 GitHub Actions 部署監控：${repo}`);
      return;
    }
    if (actionId === 'github-issue') {
      const repo = (cfg.accountOrRepo || 'DingJun1028/JunAiKey-Dashboard').trim();
      const title = encodeURIComponent(activeFirst ? activeFirst.title : 'OmniCitadel 新功能追蹤');
      const body = encodeURIComponent('由《萬能元鑰・始源》GitHub 符文完全集成派發。');
      window.open(`https://github.com/${repo}/issues/new?title=${title}&body=${body}`, '_blank', 'noopener,noreferrer');
      showToast(`🐛 已帶入前排任務開啟 GitHub New Issue (${repo})`);
      return;
    }
    if (actionId === 'gdrive-pack') {
      const prefix = (cfg.queryOrTag || 'omnikey-vault').trim();
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${prefix}-${getTodayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`📦 已打包全量聖庫 JSON（${prefix}-${getTodayKey()}.json），可直接拖入 Google Drive 歸檔！`);
      return;
    }
    if (actionId === 'edge-health-ping') {
      const base = (cfg.endpointOrUrl || 'https://omniesggo-sync-worker.dingjunhong1028.workers.dev').replace(/\/+$/, '');
      const started = performance.now();
      showToast(`📡 正在探測邊緣節點 ${base}/health…`);
      void fetch(`${base}/health`)
        .then((r) => {
          const ms = Math.round(performance.now() - started);
          showToast(
            r.ok
              ? `✅ Supabase × CF 邊緣節點健康 (HTTP ${r.status} · ${ms}ms)！`
              : `⚠️ 邊緣節點回應 HTTP ${r.status} (${ms}ms)`
          );
        })
        .catch(() => {
          showToast('📡 邊緣節點目前為離線或尚未開啟 CORS，本機 IndexedDB 同步仍正常運作');
        });
    }
  };

  const handleInvokeRune = (rune: OtherworldRuneDef) => {
    const res = invokeRuneIntegration(state, rune.id);
    if (!res.ok) {
      playHarmonicChime(330, 0.16);
      showToast(res.error ?? '請先插入對應異界符文至插槽！');
      return;
    }
    setState(res.state);
    playHarmonicChime(660, 0.22);
    window.setTimeout(() => playHarmonicChime(880, 0.26), 90);

    if (rune.id === 'rune-gcalendar') {
      const ics = buildIcsFromQuests(res.state);
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `omnikey-schedule-${getTodayKey()}.ics`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`📅 Calendar 符文完全集成！已匯出 .ics 時空排程（+${res.xpGain} XP · +${res.shardGain} 碎片 · +1 🍀LUK）`);
    } else if (rune.id === 'rune-notion') {
      const md = buildNotionMarkdown(res.state);
      if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(md);
      showToast(`📓 Notion 符文完全集成！已複製萬能筆記與典籍 Markdown（+${res.xpGain} XP · +${res.shardGain} 碎片 · +1 🍀LUK）`);
    } else if (rune.id === 'rune-gdrive') {
      handleRuneQuickAction(rune, 'gdrive-pack');
    } else if (rune.id === 'rune-edge') {
      handleRuneQuickAction(rune, 'edge-health-ping');
      setCloudHubOpen(true);
    } else {
      showToast(
        `${rune.glyph} ${rune.appName} 完全集成執行：【${rune.actionLabel}】+${res.xpGain} ${wv.vocab.xp} · +${res.shardGain} ${wv.vocab.shards} · +1 🍀LUK`
      );
    }
    void pushRpgCloudEvent('/api/rpg/xp', { amount: res.xpGain, reason: `rune_${rune.id}` });
  };

  const handleInvokeRuneById = (runeId: string) => {
    const rune = getAllRunes(state).find((r) => r.id === runeId);
    if (rune) handleInvokeRune(rune);
  };

  const handleOpenRuneApp = (rune: OtherworldRuneDef) => {
    const cfg = getRuneConfig(state, rune.id);
    const targetUrl = (cfg.endpointOrUrl && /^https?:\/\//i.test(cfg.endpointOrUrl) ? cfg.endpointOrUrl : rune.launchUrl);
    if (targetUrl && /^https?:\/\//i.test(targetUrl)) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      showToast(`↗ 已開啟已集成的異界通道：${rune.appName}`);
    }
  };

  const handleCopyWeeklyReport = useCallback(
    (markdown: string) => {
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(markdown).then(
          () => showToast('📋 已複製「本週自我進化週報 (Markdown)」'),
          () => showToast('📋 已生成進化週報')
        );
      } else {
        showToast('📋 已生成進化週報');
      }
      playHarmonicChime(660, 0.16);
    },
    [showToast]
  );

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnikey-rpg-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✦ 已匯出萬能精靈 RPG 備份檔');
  };

  const handleImportJson = (file: File) => {
    if (file.size > MAX_BACKUP_BYTES) {
      playHarmonicChime(280, 0.2);
      showToast(tc('importTooLarge', locale));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<RpgAppState>;
        if (typeof parsed.xp !== 'number') throw new Error('Invalid format');
        setState((prev) => ({ ...prev, ...parsed }));
        playHarmonicChime(660, 0.25);
        showToast(tc('importSuccess', locale));
      } catch {
        playHarmonicChime(280, 0.2);
        showToast(tc('importInvalid', locale));
      }
    };
    reader.onerror = () => {
      playHarmonicChime(280, 0.2);
      showToast(tc('importInvalid', locale));
    };
    reader.readAsText(file);
  };

  const now = new Date();
  const dateLabel =
    locale === 'en'
      ? now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      : `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日`;
  const headerTitles: Record<CitadelTab, [string, string]> = {
    hub: [wv.subtitle, locale === 'en' ? tc('navHub', locale) : wv.vocab.hub],
    quests: ['NEW DISPATCH', locale === 'en' ? tc('navQuests', locale) : wv.vocab.quests],
    oaths: ['DEVOTION OATHS', locale === 'en' ? tc('navOaths', locale) : wv.vocab.oaths],
    domains: ['IDLE DOMAINS', locale === 'en' ? 'Idle Domains' : '神域建設'],
    gennie: ['OMNIGENNIE CHAT', locale === 'en' ? 'OmniGennie' : '萬能精靈'],
    chronicle: [
      'OMNI-NOTE',
      locale === 'en' ? tc('navBrain', locale) : '萬能智庫',
    ],
    starchart: ['HERO STAR CHART', locale === 'en' ? 'Star Chart' : '英雄星盤'],
    seals: ['VAULT & RUNES', locale === 'en' ? tc('navVault', locale) : wv.vocab.seals],
    settings: ['SYSTEM CENTER', locale === 'en' ? 'System Center' : '系統中心'],
  };

  const checkedInToday = state.lastCheckinDate === getTodayKey();
  const deliveredCount = state.quests.filter((q) => q.status === 'done').length;
  const activeOathsCount = state.oaths.filter((o) => o.status === 'active').length;
  const habitStreakSum = state.habits.reduce((acc, h) => acc + h.streak, 0);

  const virtueValues = {
    aegis: activeOathsCount + state.oaths.filter((o) => o.status === 'done').length,
    balance: deliveredCount,
    stance: habitStreakSum + state.streak,
    wisdom: state.omniNotes.length + state.chronicles.length + state.realizations.length + state.knowledgeCards.length,
  };

  // ---- v8.0 萬能卡牌現實化引擎 Handlers ----
  const handleDrawDailyBattlefield = useCallback(() => {
    setState((prev) => {
      const res = drawDailyBattlefield(prev, getTodayKey(), { forceReroll: true });
      if (res.error) {
        showToast(res.error);
        return prev;
      }
      playHarmonicChime(660, 0.22);
      window.setTimeout(() => playHarmonicChime(880, 0.24), 90);
      showToast(`🃏 已抽取今日戰場環境：【${res.envName}】與 ${res.handCount} 張策略破局手牌！`);
      return res.state;
    });
  }, [showToast]);

  const handleCompleteMicroRitual = () => {
    const res = completeEnvMicroRitual(state);
    if (res.alreadyDone) {
      showToast('今日高天原微儀式已完成過囉！');
      return;
    }
    setState(res.state);
    playHarmonicChime(740, 0.22);
    showToast(`⛩️ 微儀式完成！額外抽到策略牌【${res.drawnCardName}】(+10 XP · +1 星輝)`);
  };

  const handleEquipArtifact = (slot: ArtifactEquipSlot, artifactId: string | null) => {
    if (slot === 'module' && artifactId) {
      const modRes = toggleSystemModuleArtifact(state, artifactId);
      if (modRes.error) {
        showToast(modRes.error);
        return;
      }
      setState(modRes.state);
      playHarmonicChime(modRes.equipped ? 740 : 420, 0.2);
      showToast(
        modRes.equipped
          ? `⚡ 已插上系統神具【${modRes.artifactName}】，對應功能即刻啟動！`
          : `🔌 已拔掉系統神具【${modRes.artifactName}】，對應功能已收起關閉！`
      );
      return;
    }
    const res = equipArtifact(state, slot, artifactId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    setEquipModalSlot(null);
    playHarmonicChime(660, 0.2);
    const art = getArtifactById(artifactId);
    showToast(art ? `⚔️ 已裝備【${art.name}】，系統功能即時啟用！` : '已卸下該槽位神器');
  };

  const handleUnlockAndEquipArtifact = (artifactId: string) => {
    const res = unlockAndEquipArtifact(state, artifactId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(792, 0.26);
    showToast(`✦ 已向母牌 OMNI-CORE-01 兌換並裝備【${res.artifactName}】！`);
  };

  const handleEngageQuest = (questId: string, slotLabel?: string) => {
    const res = engageQuestEncounter(state, questId, slotLabel);
    if (!res.encounter) return;
    setState(res.state);
    playHarmonicChime(587, 0.18);
  };

  const handlePlayStrategyCard = (cardId: string, distractionNote?: string) => {
    const res = playStrategyCardInEncounter(state, cardId, distractionNote);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(792, 0.24);
    showToast(res.message);
  };

  const handleSummonCard = (
    mode: 'random_strategy' | 'pick_strategy' | 'canon_124' | 'supreme_fusion',
    strategyCardId?: string,
    distractionNote?: string
  ) => {
    const res = summonOmniCardWithCrystals(state, mode, { strategyCardId, distractionNote });
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(mode === 'supreme_fusion' ? 880 : 740, 0.25);
    if (mode === 'supreme_fusion') window.setTimeout(() => playHarmonicChime(1046, 0.3), 100);
    triggerBurst(`💎 召喚【${res.summonedName ?? '萬能卡'}】(-${res.crystalCost ?? 0}💎)`);
    showToast(res.message);
  };

  const handleOfferToDeity = (factionId: HeroFactionId) => {
    const res = offerElementShardsToDeity(state, factionId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(740, 0.24);
    window.setTimeout(() => playHarmonicChime(987, 0.28), 90);
    triggerBurst(`🔥 主神供養 Lv.${res.newTier} · +${res.rewardStarShards} 🌠星盤碎片`);
    showToast(`🔥 已交給萬能精靈供養【${res.factionName}】升至 Lv.${res.newTier}，開啟更高星盤層級 (+${res.rewardStarShards} 🌠星盤碎片)`);
    autoAdvanceIfOnboardingAt(4);
  };

  const handleForgeOrRaiseBanner = (allyId: AllyFactionId) => {
    const res = forgeOrRaiseAllyBanner(state, allyId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(660, 0.24);
    window.setTimeout(() => playHarmonicChime(880, 0.28), 90);
    triggerBurst(`🚩 精靈化身【${res.heroName}】`);
    showToast(
      res.isNewOath
        ? `🩸 血誓同盟締結！高舉【${res.bannerName}】，萬能精靈化身【${res.heroName}】且星盤能力疊加於玩家身上 (+6 🌠星盤碎片)！`
        : `🚩 已切換高舉【${res.bannerName}】！萬能精靈化身【${res.heroName}】，雙星盤能力即時生效！`
    );
    autoAdvanceIfOnboardingAt(4);
  };

  const handleUnlockHeroNode = (nodeId: string) => {
    const res = unlockHeroStarNode(state, nodeId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(792, 0.24);
    window.setTimeout(() => playHarmonicChime(1046, 0.28), 90);
    triggerBurst(`✨ 點亮星盤【${res.node?.name}】`);
    showToast(
      `🌌 星盤節點點亮成功！【${res.node?.name}】(${res.node?.kind === 'active' ? '主動技' : '永久被動'}) 已生效！`
    );
    autoAdvanceIfOnboardingAt(4);
  };

  const handleCastHeroStarSkill = (nodeId: string) => {
    const res = castHeroStarActiveSkillInEncounter(state, nodeId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(840, 0.26);
    triggerBurst(`🔷 精靈施法 (-${res.manaCost ?? 0}法力)`);
    showToast(res.message);
  };

  const handleCollectIdleBuffer = () => {
    const res = collectIdleBuffer(state);
    if (res.elementShardsGain <= 0 && res.energyGain <= 0) {
      showToast('目前神域暫存區尚無可領取資源，請稍待巡航累積！');
      return;
    }
    setState(res.state);
    playHarmonicChime(660, 0.22);
    triggerBurst(`🏛️ +${res.elementShardsGain} ✨元素碎片 · +${res.energyGain} ⚡產能`);
    showToast(
      `✦ 已收割神域巡航收益：+${res.elementShardsGain} ✨元素碎片 · +${res.energyGain} ⚡產能${
        res.starShardsGain > 0 ? ` · +${res.starShardsGain} 🌠星盤碎片` : ''
      }`
    );
    autoAdvanceIfOnboardingAt(5);
  };

  const handleUpgradeIdleDomain = (domainId: IdleDomainId) => {
    const res = upgradeIdleDomain(state, domainId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(784, 0.24);
    triggerBurst(`🏛️ ${res.buildingName} Lv.${res.newLevel}`);
    showToast(`🎉 【${res.buildingName}】升級至 Lv.${res.newLevel}！被動產出加速 (+2 🌠星盤碎片)`);
    autoAdvanceIfOnboardingAt(5);
  };

  const handleSimulateOffline = () => {
    const res = simulateIdleOffline(state, 600);
    setState(res.state);
    playHarmonicChime(587, 0.2);
    showToast(
      `🌙 已模擬離線 10 分鐘巡航：暫存 +${res.report.elementShardsGained} ✨元素碎片 · +${res.report.energyGained} ⚡產能`
    );
  };

  const handleCycleDifficultyMode = () => {
    const idx = DIFFICULTY_MODES.findIndex((m) => m.id === state.difficultyMode);
    const nextMode = DIFFICULTY_MODES[(idx + 1) % DIFFICULTY_MODES.length]!;
    setState((prev) => ({ ...prev, difficultyMode: nextMode.id }));
    playHarmonicChime(620, 0.16);
    showToast(`${nextMode.glyph} 難易度切換至【${nextMode.name} ${nextMode.rewardMult}×】：${nextMode.desc}`);
  };

  const handleClaimQuickDraw = () => {
    const res = claimQuickDrawBlade(state);
    if (!res.claimed) return;
    setState(res.state);
    playHarmonicChime(880, 0.26);
    showToast('⚔️ 劍氣拔刀成功！打破拖延摩擦力 (+15 XP · +10 碎片)');
  };

  const handleCompleteEncounter = () => {
    const res = completeActiveEncounter(state, getTodayKey());
    setState(res.state);
    playHarmonicChime(528, 0.22);
    window.setTimeout(() => playHarmonicChime(880, 0.3), 90);
    const extras: string[] = [];
    if (res.perfectClear) extras.push('🌟 完美破局 +20% XP');
    if (res.crystalRefund > 0) extras.push(`+${res.crystalRefund} 💎`);
    if (res.manaRefund > 0) extras.push(`+${res.manaRefund} 🔷`);
    if (res.starlightGain > 0) extras.push(`+${res.starlightGain} 星輝`);
    if (res.soulGain > 0) extras.push(`+${res.soulGain} 魂能`);
    if (res.bonusCardName) extras.push(`補給手牌【${res.bonusCardName}】`);
    if (res.starlightMilestone) extras.push('星輝滿 3 額外 +25 碎片');
    if (res.domainSyncUnlocked) extras.push('🗺 達成【維度同調 4】+80 XP');
    triggerBurst(
      `${res.perfectClear ? '🌟 ' : ''}+${res.xpGain} XP · +${res.crystalRefund} 💎 · +${res.manaRefund} 🔷`
    );
    showToast(`✦ 遭遇戰簽收勝利！+${res.xpGain} XP${extras.length ? ' · ' + extras.join(' · ') : ''}`);
    autoAdvanceIfOnboardingAt(3);
  };

  const handleEliminateQ4Quest = (questId: string) => {
    const res = eliminateQ4Quest(state, questId);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(659, 0.2);
    triggerBurst(`🍃 斷捨離 +${res.elementShardsGain} ❖`);
    showToast(`🍃 已自 Q4 斷捨離歸檔【${res.questTitle}】，獎勵 +${res.elementShardsGain} ❖ 元素碎片！`);
  };

  const handleOpenOnboardingRewardPack = (baseState?: RpgAppState) => {
    const source = baseState ?? state;
    const reward = claimOnboardingBonusThreePack(source);
    setState(reward.state);
    setLastPulled(reward.pulled);
    playHarmonicChime(988, 0.3);
    announceAchievements(reward.newlyUnlocked);
    setOnboardingRewardModal({
      open: true,
      cards: reward.pulled,
      alreadyClaimed: reward.alreadyClaimed,
    });
    if (!reward.alreadyClaimed) {
      triggerBurst('🎁 畢業大禮：免費 3 連抽實圖卡包 (+50 XP · +30✦)');
    }
  };

  const handleToggleSaveOnboardingComic = (stage: number) => {
    const res = toggleSaveOnboardingComicStage(state, stage);
    setState(res.state);
    playHarmonicChime(res.saved ? 700 : 440, 0.16);
    showToast(
      res.saved
        ? `★ 已將第 ${stage} 話一頁式漫畫儲存至典藏庫（隨時可回顧與下載 PNG）！`
        : `已將第 ${stage} 話漫畫移出收藏`
    );
  };

  const handleAdvanceOnboardingStage = (nextStage: number) => {
    const res = advanceOnboardingStage(state, nextStage);
    setState(res.state);
    if (res.newlyAdvanced) {
      playHarmonicChime(784, 0.24);
      if (res.completedAll) {
        triggerBurst('👑 新手啟程全解鎖 +50❖ +15✪');
        showToast('👑 恭喜完成 6 話實操教學！立即開啟你的免費 3 連抽實圖卡包！');
        if (!res.state.onboardingBonusPackClaimed) {
          handleOpenOnboardingRewardPack(res.state);
        }
      } else {
        triggerBurst(`🎁 第 ${nextStage - 1} 話卡禮已發`);
        showToast(
          res.grantedGiftText
            ? `🎁 已獲得 ${res.grantedGiftText}，並推進至第 ${nextStage}/6 話！`
            : `📖 已推進至第 ${nextStage}/6 話！`
        );
      }
    }
  };

  const handleCompleteAllOnboarding = () => {
    const next = completeAllOnboarding(state);
    setState(next);
    playHarmonicChime(880, 0.22);
    showToast('✦ 已全數解鎖並補發全套 6 話基本牌組，馬上開啟免費 3 連抽實圖卡包！');
    handleOpenOnboardingRewardPack(next);
  };

  const handleResetFreshInit = () => {
    const fresh = resetAndInitializeOnboarding();
    setState(fresh);
    setTab('hub');
    setStarChartOpen(false);
    setCloudHubOpen(false);
    setEquipModalSlot(null);
    setOnboardingTargetStage(1);
    setOnboardingOpen(true);
    playHarmonicChime(523, 0.2);
    showToast('🔄 已執行乾淨歸零初始化（0 XP・僅持母牌與全視之鏡），從第 1 話一步一步帶你操作！');
  };

  const handleStartOnboardingPractice = (chapter: OnboardingComicChapter) => {
    setOnboardingOpen(false);
    if (chapter.targetAction === 'starchart') {
      setTab('hub');
      setStarChartOpen(true);
    } else if (chapter.targetAction === 'cloud_or_runes') {
      setTab('seals');
      setVaultSubTab('runes');
    } else if (chapter.targetAction === 'domains_or_note') {
      setTab('chronicle');
      setChronicleSubTab('daily');
    } else {
      setTab(chapter.targetTab);
    }
    playHarmonicChime(659, 0.16);
    showToast(chapter.practiceHint);
  };

  // ---- 每日筆記 × 互動月曆 × 活動待辦 × 智慧提醒 Handlers ----
  const handleSaveDailyNote = (payload: {
    dateKey: string;
    title: string;
    content: string;
    originalText?: string;
    tags: readonly string[];
    mood?: string;
  }) => {
    const res = upsertDailyNote(state, payload);
    setState(res.state);
    playHarmonicChime(620, 0.2);
    showToast(
      res.isFirstSaveForDay
        ? `📅 已儲存 ${payload.dateKey} 每日筆記！（+${res.xpGain} XP · +8 ❖ · +1 WIS）`
        : `💾 已更新 ${payload.dateKey} 每日筆記`
    );
    autoAdvanceIfOnboardingAt(5);
  };

  const handleAddCalendarItem = (payload: {
    dateKey: string;
    kind: 'event' | 'todo';
    title: string;
    time?: string;
    quadrant?: 'q1' | 'q2' | 'q3' | 'q4';
    schedule?: UnifiedScheduleConfig;
  }) => {
    const res = addCalendarItem(state, payload);
    if (!res.item) return;
    setState(res.state);
    playHarmonicChime(587, 0.14);
    showToast(
      `${payload.kind === 'event' ? '📅' : '☑️'} 已排入 ${payload.dateKey}${payload.time ? ` ${payload.time}` : ''}：${res.item.title}`
    );
  };

  const handleToggleCalendarItem = (itemId: string) => {
    const res = toggleCalendarItem(state, itemId);
    setState(res.state);
    if (res.completedNow) {
      playHarmonicChime(784, 0.2);
      showToast('✅ 行程／待辦已完成！+25 XP · +10 ❖元素碎片 · +1 💎水晶');
    }
  };

  const handlePromoteCalendarToQuest = (itemId: string) => {
    const res = promoteCalendarItemToQuest(state, itemId);
    setState(res.state);
    playHarmonicChime(740, 0.22);
    showToast(`⚔️ 已將【${res.promotedTitle ?? '行程'}】同步推入 2×2 四象限戰術板！`);
  };

  const handleAddReminder = (payload: {
    title: string;
    dateKey: string;
    time: string;
    repeat: 'none' | 'daily' | 'weekly';
  }) => {
    const res = addReminder(state, payload);
    if (!res.reminder) return;
    setState(res.state);
    playHarmonicChime(698, 0.16);
    showToast(`🔔 已設定提醒：${payload.dateKey} ${payload.time}「${res.reminder.title}」`);
  };

  const handleToggleReminderDone = (reminderId: string) => {
    const res = toggleReminderDone(state, reminderId);
    setState(res.state);
    if (activeDueReminder?.id === reminderId) setActiveDueReminder(null);
    if (res.completedNow) {
      playHarmonicChime(880, 0.22);
      showToast(
        res.rolledToNextDate
          ? `🔔 提醒已完成 (+15 XP · +1💎)！循環提醒已自動排至 ${res.rolledToNextDate}`
          : '🔔 提醒已完成！+15 XP · +1 💎水晶 · +1 LUK'
      );
    }
  };

  const handleSnoozeReminder = (reminderId: string, minutes = 15) => {
    setState((prev) => snoozeReminder(prev, reminderId, minutes));
    if (activeDueReminder?.id === reminderId) setActiveDueReminder(null);
    playHarmonicChime(523, 0.14);
    showToast(`⏰ 已延後 ${minutes} 分鐘再提醒`);
  };

  const handleShiftQuestSlot = (questId: string, targetRow: QuestSlotRow) => {
    const res = shiftQuestSlot(state, questId, targetRow);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setState(res.state);
    playHarmonicChime(540, 0.12);
    showToast(
      res.metalPlateBonus
        ? `📜 光芒刻印金屬板生效！斷捨離移至【${getRowLabel(targetRow)}】並獲 +15 碎片降壓`
        : `已將任務位移至 3×5【${getRowLabel(targetRow)}】`
    );
  };

  const handleRollbackQuest = (questId: string) => {
    const res = rollbackProcrastinatedQuest(state, questId);
    if (!res.ok) {
      showToast(res.error ?? '無法執行時間回滾');
      return;
    }
    setState(res.state);
    playHarmonicChime(700, 0.24);
    triggerBurst('⏳ +10 XP · 重置微任務');
    showToast('⏳ 時間沙漏回滾完成！已重置為「0 費 5 分鐘微任務」(+10 XP)');
  };

  const handleNeedleBreakAllStyx = () => {
    const res = useNeedleBreakAllStyxOaths(state);
    if (res.error) {
      showToast(res.error);
      return;
    }
    if (res.revivedCount === 0) {
      showToast('冥河登記處目前沒有暫存契約');
      return;
    }
    setState(res.state);
    playHarmonicChime(880, 0.28);
    triggerBurst(`🗡️ 破緘 ×${res.revivedCount} · +1 ◈`);
    showToast(`🗡️ 【純銀羽翼刺針】已一鍵破緘重啟 ${res.revivedCount} 件冥河契約 (+1 魂能)！`);
  };

  const handleSelectDualFusion = (presetId: string) => {
    setState((prev) => selectDualFusionPreset(prev, presetId));
    playHarmonicChime(600, 0.14);
    const p = getDualFusionPreset(presetId);
    showToast(`${p.glyph} 已切換雙神合體專案：【${p.name}】`);
  };

  const handleCheckinDualFusion = (track: 'a' | 'b') => {
    const res = checkinDualFusionTrack(state, track, getTodayKey());
    if (res.alreadyDone) {
      showToast('今日該神域軌道已完成共鳴打卡！');
      return;
    }
    setState(res.state);
    playHarmonicChime(res.fusionAwakened ? 880 : 660, 0.24);
    if (res.fusionAwakened) {
      window.setTimeout(() => playHarmonicChime(1046, 0.3), 100);
      triggerBurst(`⚡ 雙神合體覺醒！+${res.xpGain} XP · +3 ✦`);
      showToast(`🌟 【${res.presetName}】雙神合體覺醒達成！+${res.xpGain} XP · +${res.shardGain} 碎片 · +3 星輝`);
    } else if (res.pairCompletedToday) {
      triggerBurst(`✦ 雙軌共鳴 +${res.xpGain} XP · +1 ✦`);
      showToast(`⚡ 今日雙軌同步達成！進度推進 +1 天 (+${res.xpGain} XP · +1 星輝)`);
    } else {
      triggerBurst(`+${res.xpGain} XP`);
      showToast(`✦ 軌道 ${track.toUpperCase()} 打卡完成 (+${res.xpGain} XP)，完成另一軌即可觸發今日雙神共鳴！`);
    }
  };

  const handleToggleSideboard = () => {
    const res = toggleSideboardMode(state);
    setState(res.state);
    playHarmonicChime(res.mode === 'holiday' ? 528 : 660, 0.2);
    showToast(
      res.mode === 'holiday'
        ? '🌿 已切入【假日休養備牌】模式：解除超載與過載警戒，切換便服調查形態'
        : '⚔️ 已切回【平日特派牌組】模式：恢復標準特派戰鬥節奏'
    );
  };

  const sharedCompanionProps = {
    state,
    locale,
    kernelReport,
    isLayoutLocked,
    activeLens: deckLens,
    onChangeLens: setDeckLens,
    onToggleLayoutLock: () => setIsLayoutLocked((v) => !v),
    onChangeValence: (v: number) => setState((prev) => ({ ...prev, valence: v })),
    onChangeFocusVow: (vow: string) => setState((prev) => ({ ...prev, focusVow: vow })),
    onSwitchWorldview: handleSwitchWorldview,
    onCreateCustomWorldview: handleCreateCustomWorldview,
    onSelectForm: selectForm,
    onRecordRealization: handleRecordRealization,
    onGennieAsked: handleGennieAsked,
    onCompletePomodoro: handleCompletePomodoro,
    onCopyWeeklyReport: handleCopyWeeklyReport,
    onOpenBattleCard: () => setBattleCardOpen(true),
    onCaptureSpark: handleCaptureSpark,
    onPromoteSpark: handlePromoteSpark,
    onAlchemizeSpark: handleAlchemizeSpark,
    onArchiveSpark: handleArchiveSpark,
    onSynthesizeElement: handleSynthesizeElement,
    onTruthLock: handleTruthLock,
    onAutoOrganize: handleAutoOrganize,
    onOpenRunes: () => openVault('runes'),
    onInvokeSocketedRune: handleInvokeRuneById,
    onShowToast: showToast,
  };

  const paletteCommands: readonly CommandItem[] = useMemo(
    () => [
      {
        id: 'tcg-draw',
        glyph: '🃏',
        label: locale === 'en' ? 'Draw Daily Battlefield & 3 Strategy Cards' : '晨間抽牌：抽取今日戰場環境與 3 張策略手牌',
        hint: 'v8.0',
        keywords: 'draw tcg battlefield env hand 抽牌 環境 手牌',
        run: handleDrawDailyBattlefield,
      },
      {
        id: 'open-battle-card',
        glyph: '🖼️',
        label: locale === 'en' ? 'Generate 63x88 Art Nouveau Battle Report Card' : '鑄造：63×88 新藝術本週成就戰報卡 (PNG/SVG)',
        hint: '63×88',
        keywords: 'battle card report png svg export 戰報卡 成就卡 匯出',
        run: () => setBattleCardOpen(true),
      },
      {
        id: 'toggle-playmat',
        glyph: '🗺️',
        label: locale === 'en' ? 'Toggle Desktop Wide Playmat View' : '切換：桌機寬景戰場桌墊視角 (Playmat View)',
        hint: 'Layout',
        keywords: 'playmat wide layout desktop 桌墊 寬景 版面',
        run: () => setPlaymatView((v) => !v),
      },
      {
        id: 'toggle-sideboard',
        glyph: state.sideboardMode === 'holiday' ? '⚔️' : '🌿',
        label:
          state.sideboardMode === 'holiday'
            ? locale === 'en'
              ? 'Switch to Workday Dispatch Deck'
              : '切回：平日特派牌組模式'
            : locale === 'en'
              ? 'Switch to Holiday Rest Sideboard'
              : '切入：假日休養備牌模式 (Sideboard)',
        hint: 'Sideboard',
        keywords: 'sideboard holiday workday rest 備牌 假日 平日',
        run: handleToggleSideboard,
      },
      {
        id: 'go-codex-124',
        glyph: '🎴',
        label: locale === 'en' ? 'Open 124-Card Master Codex & Artifacts' : '開啟：124 張正典圖鑑與神器裝備庫',
        hint: '124 Cards',
        keywords: 'codex 124 cards artifact tcg 圖鑑 神器 卡牌',
        run: () => openVault('codex'),
      },
      {
        id: 'go-hub',
        glyph: '🏛️',
        label: locale === 'en' ? 'Go to Citadel Hub' : `前往：${wv.vocab.hub}`,
        hint: 'Alt+1',
        keywords: 'hub citadel home 主堡',
        run: () => trySwitchTab('hub'),
      },
      {
        id: 'go-quests',
        glyph: '📜',
        label: locale === 'en' ? 'Go to 3x5 Tactical Matrix & Quests' : `前往：${wv.vocab.quests}（3×5 戰術矩陣）`,
        hint: 'Alt+2',
        keywords: 'quests tasks habits battlefield 3x5 特急件 戰術 任務 習慣',
        run: () => trySwitchTab('quests'),
      },
      {
        id: 'go-oaths',
        glyph: '⚿',
        label: locale === 'en' ? 'Go to Devotion Oaths' : `前往：${wv.vocab.oaths}`,
        hint: 'Alt+3',
        keywords: 'oaths commitments 奉獻契約 承諾',
        run: () => trySwitchTab('oaths'),
      },
      {
        id: 'go-domains',
        glyph: '🏰',
        label: locale === 'en' ? 'Go to Idle Domains & Innovations' : '前往：神域建設與創新工坊',
        hint: 'Alt+4',
        keywords: 'domains idle passive innovations 神域 建設 放置 創新',
        run: () => trySwitchTab('domains'),
      },
      {
        id: 'go-gennie',
        glyph: '✦',
        label: locale === 'en' ? 'Open OmniGennie Command Deck' : '前往：萬能精靈指揮儀',
        hint: 'Alt+5',
        keywords: 'gennie omnigennie ai companion radar 萬能精靈 指揮儀',
        run: () => trySwitchTab('gennie'),
      },
      {
        id: 'go-omninote',
        glyph: '🧠',
        label: locale === 'en' ? 'Open OmniNote AI Compiler' : '開啟：萬能筆記 OmniNote（第二大腦）',
        hint: 'Alt+6',
        keywords: 'omninote brain note tag ai 萬能筆記 智庫',
        run: () => openChronicle('omninote'),
      },
      {
        id: 'go-starchart',
        glyph: '🌌',
        label: locale === 'en' ? 'Go to Hero Star Chart' : '前往：英雄星盤與血誓同盟',
        hint: 'Alt+7',
        keywords: 'starchart hero deity banner 星盤 英雄 血誓',
        run: () => trySwitchTab('starchart'),
      },
      {
        id: 'go-seals',
        glyph: '🔮',
        label: locale === 'en' ? 'Go to Vault & Otherworld Runes' : `前往：${wv.vocab.seals}`,
        hint: 'Alt+8',
        keywords: 'seals vault runes codex 聖典寶庫 符文 圖鑑',
        run: () => trySwitchTab('seals'),
      },
      {
        id: 'go-settings',
        glyph: '⚙',
        label: locale === 'en' ? 'Go to System Center & Preferences' : '前往：系統中心與玩家偏好',
        hint: 'Alt+9',
        keywords: 'settings prefs saas system 系統 設置 偏好',
        run: () => trySwitchTab('settings'),
      },
      {
        id: 'go-runes',
        glyph: '🔮',
        label: locale === 'en' ? 'Open Otherworld Rune Sockets' : '開啟：異界符文系統（APP 串接插槽）',
        hint: 'Alt+R',
        keywords: 'runes gmail calendar notion github 異界符文 插槽',
        run: () => openVault('runes'),
      },
      {
        id: 'socket-gmail',
        glyph: '✉️',
        label: locale === 'en' ? 'Socket Gmail Rune (Full Integration)' : '一鍵插入：Gmail 符文（開啟完全集成）',
        hint: 'Rune',
        keywords: 'gmail rune socket email 信箱 符文',
        run: () => {
          handleSocketRune('rune-gmail');
          openVault('runes');
        },
      },
      {
        id: 'daily-checkin',
        glyph: '☀️',
        label: locale === 'en' ? 'Perform Daily Beacon Check-in' : `執行：${wv.vocab.checkin}`,
        hint: 'Alt+C',
        keywords: 'checkin daily streak 校準 簽到',
        run: handleDailyCheckin,
      },
      {
        id: 'cycle-form',
        glyph: '✦',
        label: locale === 'en' ? 'Cycle Gennie Form' : '切換精靈四重形態',
        hint: 'Alt+F',
        keywords: 'form gennie sprite theme 形態',
        run: cycleForm,
      },
      {
        id: 'kernel-organize',
        glyph: '✨',
        label: locale === 'en' ? 'Run Ex Nihilo Auto-Organize' : '執行：無中生有精靈自主巡檢',
        hint: 'Kernel',
        keywords: 'kernel organize sweep wuzi 無中生有 巡檢',
        run: handleAutoOrganize,
      },
      {
        id: 'run-junaikey-slash',
        glyph: '🔑',
        label: locale === 'en' ? 'Run /junaikey System Awakening' : '執行 /junaikey：萬能元鑰全系統喚醒診斷',
        hint: 'JunAikey',
        keywords: 'junaikey awaken doctor modules 萬能元鑰 喚醒 診斷',
        run: () => {
          void runJunAiKeySlashCommand('/junaikey', state).then((res) => {
            showToast(res.mode === 'cloud-worker' ? '🔑 JunAikey 雲端核心已喚醒' : '🔑 JunAikey 本地核心已喚醒');
            trySwitchTab('settings');
          });
        },
      },
      {
        id: 'toggle-currency-bar',
        glyph: '🪙',
        label: locale === 'en' ? 'Toggle 8-Currency Status Bar' : '收合 / 展開：8 大貨幣狀態列',
        hint: 'UI',
        keywords: 'currency bar collapse expand 貨幣 收合 展開',
        run: toggleCurrencyCollapsed,
      },
      {
        id: 'expand-all-cards',
        glyph: '⊞',
        label: locale === 'en' ? 'Expand All Feature Cards' : '一鍵展開：全部功能卡片',
        hint: 'Cards',
        keywords: 'expand cards open all 展開 卡片',
        run: () =>
          setAllCardsCollapsed(false, [
            'hub_hero',
            'hub_domains_sync',
            'hub_hand',
            'hub_artifacts',
            'hub_idle',
            'hub_fusion',
            'hub_tactical',
            'dom_idle',
            'dom_innov',
            'starchart_main',
            'settings_main',
            'settings_junaikey',
          ]),
      },
      {
        id: 'collapse-all-cards',
        glyph: '⊟',
        label: locale === 'en' ? 'Collapse All Feature Cards' : '一鍵收合：全部功能卡片',
        hint: 'Cards',
        keywords: 'collapse cards fold all 收合 卡片',
        run: () =>
          setAllCardsCollapsed(true, [
            'hub_hero',
            'hub_domains_sync',
            'hub_hand',
            'hub_artifacts',
            'hub_idle',
            'hub_fusion',
            'hub_tactical',
            'dom_idle',
            'dom_innov',
            'starchart_main',
            'settings_main',
            'settings_junaikey',
          ]),
      },
      {
        id: 'truth-lock',
        glyph: '🔐',
        label: locale === 'en' ? 'Seal SHA-256 Merkle Truth Lock' : '執行：Merkle 真相鎖封印',
        hint: 'SHA-256',
        keywords: 'merkle hash lock truth 真相鎖',
        run: handleTruthLock,
      },
      {
        id: 'open-icon-guide',
        glyph: '❔',
        label: locale === 'en' ? 'Open SVG Icon Guide' : '開啟：全程式 Icon 圖示說明頁',
        hint: 'Alt+I',
        keywords: 'icon guide legend help 圖示 說明',
        run: () => {
          setGuideHighlightIcon(null);
          setIconGuideOpen(true);
        },
      },
      {
        id: 'toggle-lang',
        glyph: '🌐',
        label: locale === 'en' ? 'Switch Language to 繁體中文' : '切換語系至 English',
        hint: 'i18n',
        keywords: 'language locale en zh 語言',
        run: handleToggleLocale,
      },
      {
        id: 'toggle-sound',
        glyph: soundOn ? '🔇' : '🔊',
        label: soundOn
          ? locale === 'en'
            ? 'Mute Harmonic Chimes'
            : '關閉和弦音效（靜音）'
          : locale === 'en'
            ? 'Enable Harmonic Chimes'
            : '開啟和弦音效',
        hint: 'Audio',
        keywords: 'sound audio mute 音效 靜音',
        run: handleToggleSound,
      },
      ...(onSwitchToWorkbench
        ? [
            {
              id: 'go-workbench',
              glyph: '⚙',
              label: locale === 'en' ? 'Switch to Sync Workbench' : '切換至：底層同步工作台',
              hint: 'Sync',
              keywords: 'workbench sync dashboard 工作台 同步',
              run: onSwitchToWorkbench,
            },
          ]
        : []),
    ],
    [
      locale,
      wv.vocab.hub,
      wv.vocab.quests,
      wv.vocab.oaths,
      wv.vocab.checkin,
      soundOn,
      openChronicle,
      openVault,
      handleDailyCheckin,
      cycleForm,
      handleToggleLocale,
      handleToggleSound,
      handleAutoOrganize,
      handleTruthLock,
      onSwitchToWorkbench,
    ]
  );

  const tabLoadingFallback = (
    <div className="py-12 text-center text-xs citadel-sans text-[var(--ink-muted)] animate-pulse">
      ✦ {tc('loadingTab', locale)}
    </div>
  );

  const navItems: readonly {
    readonly key: CitadelTab;
    readonly icon: OmniIconName;
    readonly label: string;
    readonly shortLabel: string;
    readonly shortcut: string;
    readonly isCenter?: boolean;
  }[] = [
    { key: 'hub', icon: 'icon-nav-hub', label: locale === 'en' ? tc('navHub', locale) : wv.vocab.hub, shortLabel: locale === 'en' ? 'Hub' : '中樞', shortcut: 'Alt+1' },
    { key: 'quests', icon: 'icon-nav-quests', label: locale === 'en' ? tc('navQuests', locale) : wv.vocab.quests, shortLabel: locale === 'en' ? 'Quest' : '特急', shortcut: 'Alt+2' },
    { key: 'oaths', icon: 'icon-nav-oaths', label: locale === 'en' ? tc('navOaths', locale) : wv.vocab.oaths, shortLabel: locale === 'en' ? 'Oath' : '契約', shortcut: 'Alt+3' },
    { key: 'domains', icon: 'icon-idle-domains', label: locale === 'en' ? 'Idle Domains' : '神域建設', shortLabel: locale === 'en' ? 'Realm' : '神域', shortcut: 'Alt+4' },
    { key: 'gennie', icon: 'icon-gennie-ask', label: locale === 'en' ? 'OmniGennie' : '萬能精靈', shortLabel: locale === 'en' ? 'Gennie' : '精靈', shortcut: 'Alt+5', isCenter: true },
    { key: 'chronicle', icon: 'icon-nav-brain', label: tc('navBrain', locale), shortLabel: locale === 'en' ? 'Note' : '智庫', shortcut: 'Alt+6' },
    { key: 'starchart', icon: 'icon-star-chart', label: locale === 'en' ? 'Star Chart' : '英雄星盤', shortLabel: locale === 'en' ? 'Star' : '星盤', shortcut: 'Alt+7' },
    { key: 'seals', icon: 'icon-nav-vault', label: locale === 'en' ? tc('navVault', locale) : wv.vocab.seals, shortLabel: locale === 'en' ? 'Vault' : '寶庫', shortcut: 'Alt+8' },
    { key: 'settings', icon: 'icon-workbench', label: locale === 'en' ? 'System Center' : '系統中心', shortLabel: locale === 'en' ? 'Sys' : '系統', shortcut: 'Alt+9' },
  ];

  const valenceWeather = useMemo(
    () =>
      computeValenceWeather(
        state.valence ?? 0.2,
        state.quests.filter((q) => q.status === 'done').length / Math.max(1, state.quests.length)
      ),
    [state.valence, state.quests]
  );

  return (
    <div
      className="citadel-shell px-1.5 sm:px-3 pt-1.5 pb-2"
      data-form={currentForm.id}
      data-playmat={playmatView ? 'true' : 'false'}
      data-weather={valenceWeather.mode}
      data-theme={uiTheme}
    >
      {/* 頂部全域單排極簡快捷列（V3 暖象牙／V1 深色雙主題支援） */}
      <div className="citadel-stage citadel-topbar mx-auto mb-1.5 flex items-center justify-between gap-2 px-2 py-1 rounded-xl border border-[#c9a14a]/45 bg-[#1a1610]/85 backdrop-blur-md flex-nowrap relative z-30">
        <div className="flex items-center gap-1.5 min-w-0 shrink">
          <span className="citadel-topbar-title text-xs sm:text-sm font-bold tracking-wider text-[#ebd49a] truncate">
            ⚿ {locale === 'en' ? tc('appBadge', locale) : `《${wv.name.split('：')[0]}》`}
          </span>
          <span
            className="citadel-topbar-status hidden sm:inline-flex text-[10px] citadel-sans px-2 py-0.5 rounded-full border border-[#c9a14a]/40 text-[#ebd49a]/90 bg-black/30 shrink-0"
            title={cloudReady ? tc('statusCloud', locale) : tc('statusLocal', locale)}
          >
            {cloudReady ? tc('statusCloud', locale) : tc('statusLocal', locale)}
          </span>
          {state.sideboardMode === 'holiday' && (
            <span className="hidden md:inline-flex text-[10px] citadel-sans px-2 py-0.5 rounded-full border border-emerald-400/50 text-emerald-200 bg-emerald-950/60 shrink-0">
              🌿 假日備牌
            </span>
          )}
        </div>

        <div
          className="flex items-center flex-nowrap gap-1 sm:gap-1.5 citadel-sans min-w-0 max-w-full overflow-x-auto no-scrollbar shrink"
          role="toolbar"
          aria-label={tc('appBadge', locale)}
        >
          <button
            type="button"
            onClick={handleToggleUiTheme}
            aria-label={uiTheme === 'v3-light' ? '切換至 V1 深色夜幕模式' : '切換至 V3 暖象牙羊皮紙模式'}
            title={uiTheme === 'v3-light' ? '目前：V3 暖象牙羊皮紙（點擊切換 V1 深色）' : '目前：V1 深色聖殿（點擊切換 V3 羊皮紙）'}
            className="citadel-toolbar-icon shrink-0 px-2 text-[11px] font-bold"
          >
            {uiTheme === 'v3-light' ? '☀️' : '🌙'}
          </button>
          <a
            href="blog/scenestep/"
            target="_blank"
            rel="noopener"
            aria-label="SceneStep 實戰部落格（非官方整理）"
            title="SceneStep 實戰部落格（非官方整理，另開新頁）"
            className="citadel-toolbar-icon shrink-0 inline-flex items-center justify-center"
          >
            <OmniSvgIcon name="icon-note-compile" size={16} />
          </a>
          <OmniIconButton
            icon="icon-cmd-palette"
            variant="toolbar"
            locale={locale}
            expanded={cmdOpen}
            onClick={() => setCmdOpen(true)}
          />
          <OmniIconButton
            icon="icon-star-chart"
            variant="toolbar"
            locale={locale}
            active={starChartOpen}
            expanded={starChartOpen}
            onClick={() => setStarChartOpen(true)}
          />
          <OmniIconButton
            icon="icon-difficulty"
            variant="toolbar"
            locale={locale}
            badge={`${difficultyDef.rewardMult}×`}
            onClick={handleCycleDifficultyMode}
          />
          <OmniIconButton
            icon="icon-playmat-view"
            variant="toolbar"
            locale={locale}
            active={playmatView}
            className="citadel-desktop-only"
            onClick={() => {
              setPlaymatView((v) => !v);
              showToast(!playmatView ? '🗺️ 已展開桌機寬景戰場桌墊視角 (Playmat View)' : '🏛️ 已切回標準新藝術雙拱框視角');
            }}
          />
          <OmniIconButton
            icon="icon-battle-card"
            variant="toolbar"
            locale={locale}
            expanded={battleCardOpen}
            className="citadel-tablet-up"
            onClick={() => setBattleCardOpen(true)}
          />
          <OmniIconButton
            icon="icon-icon-help"
            variant="toolbar"
            locale={locale}
            expanded={iconGuideOpen}
            onClick={() => {
              setGuideHighlightIcon(null);
              setIconGuideOpen(true);
            }}
          />

          {/* Supabase 免費層雲端中樞（Auth・Postgres RLS・Realtime 共振・Storage・Edge AI） */}
          <button
            type="button"
            onClick={() => {
              setCloudHubOpen(true);
              autoAdvanceIfOnboardingAt(6);
            }}
            aria-expanded={cloudHubOpen}
            aria-label={locale === 'en' ? 'Supabase Cloud Hub' : 'Supabase 免費層雲端中樞'}
            title={
              cloudUser
                ? `Supabase 免費層已連線（${cloudUser.email || '訪客'} · ${onlineDevices} 裝置共振）`
                : '開啟 Supabase 免費層全應用中樞（Auth・雲端存檔・Realtime・Storage・Edge）'
            }
            className={`citadel-toolbar-icon relative ${
              cloudUser
                ? '!border-emerald-400/70 !text-emerald-200 !bg-emerald-950/50'
                : cloudHubOpen
                  ? 'citadel-toolbar-icon-active'
                  : ''
            }`}
          >
            <OmniSvgIcon name="icon-rune-sockets" size={18} filled={Boolean(cloudUser)} />
            {cloudUser && (
              <span
                className="citadel-icon-badge !bg-emerald-500 !text-slate-950"
                aria-hidden="true"
              >
                {onlineDevices}
              </span>
            )}
          </button>

          {/* 收納式系統工具彈層（音效／語系／神具插拔／歸零重學／匯出匯入，保持頂部嚴格單排） */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setToolbarMoreOpen((v) => !v)}
              aria-expanded={toolbarMoreOpen}
              aria-haspopup="menu"
              aria-label={locale === 'en' ? 'More Tools' : '更多系統工具'}
              title={locale === 'en' ? 'Sound · Language · Modules · Backup' : '音效・語系・神具模組・歸零重學'}
              className={`citadel-toolbar-icon ${toolbarMoreOpen ? 'citadel-toolbar-icon-active' : ''}`}
            >
              <span className="text-sm font-bold leading-none">⋯</span>
            </button>
            {toolbarMoreOpen && (
              <div
                role="menu"
                className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-[#c9a14a]/50 bg-[#1a1610]/95 backdrop-blur-xl p-1.5 shadow-2xl space-y-1 text-xs text-[#f6f0e2]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOrderLampOpen(true);
                    setToolbarMoreOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between cursor-pointer text-[#fef3c7] font-bold"
                >
                  <span>🏮 雅典娜・秩序蕃茄燈</span>
                  <span className="text-[10px] text-[#7dd3fc]">Alt+P</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setEquipModalSlot('module');
                    setToolbarMoreOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between cursor-pointer"
                >
                  <span>🧩 系統神具插拔槽</span>
                  <span className="text-[10px] text-[#7dd3fc]">
                    {(state.equipped_artifacts.system_modules ?? []).length}/{SYSTEM_MODULE_ARTIFACTS.length}
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    handleToggleSound();
                    setToolbarMoreOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between cursor-pointer"
                >
                  <span>{soundOn ? '🔊 和弦音效：開' : '🔇 靜音模式'}</span>
                  <span className="text-[10px] text-[#ebd49a]">{soundOn ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    handleToggleLocale();
                    setToolbarMoreOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-white/10 flex items-center justify-between cursor-pointer"
                >
                  <span>🌐 {locale === 'en' ? 'Language' : '切換語系'}</span>
                  <span className="text-[10px] text-[#ebd49a]">{locale === 'en' ? 'EN → 繁' : '繁 → EN'}</span>
                </button>
                <div className="border-t border-white/10 my-1" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    handleExportJson();
                    setToolbarMoreOpen(false);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-white/10 text-left cursor-pointer"
                >
                  📥 {locale === 'en' ? 'Export JSON Backup' : '匯出完整 JSON 備份'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolbarMoreOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-white/10 text-left cursor-pointer"
                >
                  📤 {locale === 'en' ? 'Import JSON Backup' : '匯入 JSON 存檔還原'}
                </button>
                <div className="border-t border-white/10 my-1" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setToolbarMoreOpen(false);
                    handleResetFreshInit();
                  }}
                  className="w-full px-2.5 py-2 rounded-lg hover:bg-rose-500/20 text-left text-rose-200 font-bold cursor-pointer"
                >
                  🔄 全新歸零初始化（重頭教學）
                </button>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            aria-label={locale === 'en' ? 'Import JSON Backup' : '匯入 JSON 備份檔案'}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportJson(f);
              e.target.value = '';
            }}
          />

          {onSwitchToWorkbench && (
            <OmniIconButton
              icon="icon-workbench"
              variant="toolbar"
              locale={locale}
              className="accent"
              onClick={onSwitchToWorkbench}
            />
          )}
        </div>
      </div>

      {/* 主體雙欄佈局（支援寬景戰場桌墊切換） */}
      <div className="citadel-stage mx-auto flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5">
        {/* 左／主欄：新藝術直式拱框五合一終端 */}
        <div className="citadel-frame-outer">
          <div className="citadel-frame-inner">
            <svg className="citadel-corner citadel-corner-tl" viewBox="0 0 40 40" aria-hidden="true">
              <path d="M2,38 Q6,6 38,2 M2,26 Q14,14 26,2" fill="none" stroke="var(--gold-dark)" strokeWidth="1.5" />
              <circle cx="12" cy="12" r="2.5" fill="var(--accent)" />
            </svg>
            <svg className="citadel-corner citadel-corner-tr" viewBox="0 0 40 40" aria-hidden="true">
              <path d="M2,38 Q6,6 38,2 M2,26 Q14,14 26,2" fill="none" stroke="var(--gold-dark)" strokeWidth="1.5" />
              <circle cx="12" cy="12" r="2.5" fill="var(--accent)" />
            </svg>

            <header className="citadel-top-header !py-1.5 !px-2.5 space-y-1">
              {/* Row 1：精簡標題 ＋ 單行環境卡膠囊 ＋ 抽牌 Icon（省下整列垂直高度） */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="text-sm font-bold tracking-wider text-[var(--ink)] truncate">
                    {headerTitles[tab][1]}
                  </h1>
                  <span className="text-[9.5px] citadel-sans font-bold px-1.5 py-0.5 rounded-full bg-[rgba(143,107,40,0.12)] text-[var(--gold-dark)] shrink-0 tabular-nums">
                    Lv.{levelInfo.level}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className="max-w-[140px] sm:max-w-[200px] truncate text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full border border-[var(--accent)]/50 bg-[rgba(0,168,198,0.1)] text-[var(--accent-dark)]"
                    title={`今日戰場環境 [${envCard.id}] ${envCard.name}：${envCard.buffNote}`}
                  >
                    {envCard.glyph} {envCard.name.split('·')[1] ?? envCard.name}
                  </span>
                  <OmniIconButton
                    icon="icon-tcg-draw"
                    variant="compact"
                    size={16}
                    locale={locale}
                    className="!min-w-[30px] !min-h-[30px]"
                    onClick={handleDrawDailyBattlefield}
                  />
                </div>
              </div>

              {/* Row 2：左靠攏可收合 8 貨幣狀態列 */}
              <div
                className="min-w-0 max-w-full flex items-center justify-start gap-1 flex-wrap text-[10px] citadel-sans font-bold tabular-nums"
                aria-label="8 大核心貨幣狀態列"
              >
                <button
                  type="button"
                  onClick={toggleCurrencyCollapsed}
                  aria-expanded={!currencyCollapsed}
                  aria-label={currencyCollapsed ? '展開 8 大貨幣' : '收合 8 大貨幣'}
                  className="px-1.5 py-0.5 rounded-full border border-[var(--gold-dark)] bg-[#fffdf7] text-[var(--gold-dark)] cursor-pointer hover:bg-[#f6edda] shrink-0"
                  title={currencyCollapsed ? '展開全部 8 種貨幣' : '收合貨幣列'}
                >
                  {currencyCollapsed ? '🪙 8幣 ▸' : '🪙 ▾'}
                </button>
                {currencyCollapsed ? (
                  <>
                    <span className="px-1.5 py-0.5 rounded-full border border-cyan-500/70 bg-cyan-50 text-cyan-900 shrink-0">
                      💎{state.elementalCrystals}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full border border-amber-500/60 bg-[#fffaf0] text-amber-900 shrink-0">
                      🪙{state.shards}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-cyan-500/70 bg-cyan-50 text-cyan-900 shrink-0"
                      title={`元素水晶 ${state.elementalCrystals}/${CRYSTAL_MAX_CAP}（在線回復：${energyNextSec}s）`}
                    >
                      💎{state.elementalCrystals}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-indigo-400/70 bg-indigo-50 text-indigo-900 shrink-0"
                      title={`精靈法力 ${state.gennieMana}/${MANA_MAX_CAP}`}
                    >
                      🔷{state.gennieMana}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-amber-400/70 bg-amber-50 text-amber-900 shrink-0"
                      title="萬能元素碎片"
                    >
                      ✨{state.omniElementShards}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-violet-400/70 bg-violet-50 text-violet-900 shrink-0"
                      title="星盤碎片"
                    >
                      🌠{state.starChartShards}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-[var(--border-line)] bg-[#fffdf7] text-[var(--gold-dark)] shrink-0"
                      title={`星輝 ${state.starlight}/9`}
                    >
                      ✦{state.starlight}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-[var(--border-line)] bg-[#fffdf7] text-purple-800 shrink-0"
                      title={`魂能 ${state.soulEnergy}/9`}
                    >
                      ◈{state.soulEnergy}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-amber-500/60 bg-[#fffaf0] text-amber-900 shrink-0"
                      title={`碎片貨幣 ${state.shards}`}
                    >
                      🪙{state.shards}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-emerald-500/60 bg-emerald-50 text-emerald-900 shrink-0"
                      title={`神域產能 ${Math.floor(state.idleDomains.energy)}`}
                    >
                      ⚡{Math.floor(state.idleDomains.energy)}
                    </span>
                  </>
                )}
              </div>
            </header>

            <main className="citadel-scroll" {...citadelSwipeHandlers}>
              {/* 智慧提醒到點金色響鈴橫幅（由神具 OM01-014 荷米斯鈴鐺驅動） */}
              {activeDueReminder && (
                <div
                  role="alert"
                  className="mb-2.5 rounded-xl border-2 border-rose-500 bg-gradient-to-r from-[#2b1519] via-[#3a1c22] to-[#231215] text-[#fffdf7] px-3 py-2.5 shadow-lg flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] citadel-sans font-bold text-rose-300 tracking-wider">
                      🔔 荷米斯智慧提醒 · {activeDueReminder.time}
                    </div>
                    <div className="text-xs font-bold truncate">{activeDueReminder.title}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSnoozeReminder(activeDueReminder.id, 15)}
                      className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] citadel-sans font-bold cursor-pointer"
                    >
                      +15分
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleReminderDone(activeDueReminder.id)}
                      className="px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] citadel-sans font-bold cursor-pointer"
                    >
                      ✓ 完成
                    </button>
                  </div>
                </div>
              )}

              {tab !== 'gennie' && (() => {
                const tabPrompts: Record<Exclude<CitadelTab, 'gennie'>, { zh: string; en: string; prompt: string }> = {
                  hub: {
                    zh: '主堡全局戰術與今日焦點',
                    en: 'Citadel tactical overview',
                    prompt: '最佳策略',
                  },
                  quests: {
                    zh: '四象限特急件與遭遇戰破局',
                    en: 'Quests & encounter tactics',
                    prompt: '請針對我目前的特急件任務與遭遇戰，給出最省水晶與法力的破局下一步',
                  },
                  oaths: {
                    zh: '奉獻契約與 5T 稽核快篩',
                    en: 'Oaths & 5T audit',
                    prompt: '/junaikey audit',
                  },
                  domains: {
                    zh: '四大神域建設與產能升級',
                    en: 'Domains & idle yield plan',
                    prompt: '請分析我目前的四大神域建設與離線產能，建議最優先升級哪一座神域建築',
                  },
                  chronicle: {
                    zh: '萬能智庫記憶串聯與提煉',
                    en: 'Chronicle & second-brain synthesis',
                    prompt: '請結合我的萬能智庫近期筆記與待辦任務，整理 3 條可立即執行的洞見',
                  },
                  starchart: {
                    zh: '荷米斯與血誓星盤點亮順序',
                    en: 'Star chart unlock path',
                    prompt: '請解析我目前的英雄星盤與血誓同盟，建議最優先點亮的星盤節點與所需任務屬性',
                  },
                  seals: {
                    zh: '124 張 TCG 卡牌與異界符文共鳴',
                    en: 'TCG cards & rune resonance',
                    prompt: '卡牌解析',
                  },
                  settings: {
                    zh: '七道鎖即時健檢與系統診斷',
                    en: '7-Lock & system diagnostics',
                    prompt: '/junaikey locks',
                  },
                };
                const ctx = tabPrompts[tab];
                return (
                  <div
                    data-testid="omnigennie-bridge-bar"
                    className="mb-2.5 px-3 py-1.5 rounded-xl border border-[#c9a14a]/45 bg-gradient-to-r from-[#fffdf7]/95 via-[#f7f0dc]/90 to-[#eef7f7]/90 flex items-center justify-between gap-2 shadow-sm"
                  >
                    <div className="min-w-0 flex items-center gap-2 text-[11px] citadel-sans text-[var(--ink)]">
                      <span className="shrink-0" aria-hidden="true">{gennieEvo.stageGlyph}</span>
                      <span className="font-bold text-[var(--accent-dark)] truncate">
                        OmniGennie · {locale === 'en' ? ctx.en : ctx.zh}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => askOmniGennieWithContext(ctx.prompt)}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-[#0d8b8a] hover:bg-[#0b7372] text-white text-[10.5px] font-bold citadel-sans cursor-pointer transition"
                    >
                      {locale === 'en' ? '✨ Ask OmniGennie' : '✨ 問萬能精靈'}
                    </button>
                  </div>
                );
              })()}

              {/* 1. 主堡中樞 (Hub — 卡片集合式多層次結構，支援一鍵收合與展開) */}
              {tab === 'hub' && (() => {
                const hubStage = state.onboardingCompleted ? 6 : (state.onboardingStage ?? 1);
                const equippedModules = Array.isArray(state.equipped_artifacts.system_modules)
                  ? state.equipped_artifacts.system_modules
                  : [];
                const pendingRemindersCount = (state.reminders ?? []).filter((r) => !r.done).length;
                const hubCardIds = ['hub_hero', 'hub_domains_sync', 'hub_hand', 'hub_artifacts', 'hub_idle', 'hub_fusion', 'hub_tactical'];
                return (
                <div className="citadel-fade space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] citadel-sans font-bold text-[var(--gold-dark)]">
                      🗂 卡片集合總覽
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setAllCardsCollapsed(false, hubCardIds)}
                        className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
                      >
                        ⊞ 全部展開
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllCardsCollapsed(true, hubCardIds)}
                        className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
                      >
                        ⊟ 全部收合
                      </button>
                    </div>
                  </div>
                  {/* 新藝術漫畫新手逐步解鎖橫幅 */}
                  {!state.onboardingCompleted ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOnboardingTargetStage(state.onboardingStage ?? 1);
                        setOnboardingOpen(true);
                      }}
                      className="w-full rounded-xl border-2 border-[#c9a14a] bg-gradient-to-r from-[#fffdf7] via-[#f7f0dc] to-[#efe3c6] px-2.5 py-2 flex items-center justify-between gap-2 text-left shadow-sm cursor-pointer hover:brightness-95"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src="art/genie-00.webp"
                          alt="GENIE-00"
                          className="w-9 h-9 rounded-full object-cover border-2 border-[#c9a14a] bg-[#f7f0dc] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold text-[#8f6b28] truncate">
                            📖 實操教學（第 {hubStage}/6 話）
                          </div>
                          <div className="text-[10px] citadel-sans text-[#5e4d33] truncate">
                            逐步解鎖功能與固定起手卡
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-[#c9a14a] text-white text-[10px] citadel-sans font-bold shrink-0">
                        開演 ›
                      </span>
                    </button>
                  ) : null}

                  {/* 新藝術英雄銘牌（多層次可收合卡片） */}
                  <CollapsibleDeckCard
                    id="hub_hero"
                    title={wv.companionName}
                    glyph={gennieEvo.stageGlyph}
                    badge={`Lv.${levelInfo.level}`}
                    collapsed={Boolean(collapsedCards['hub_hero'])}
                    onToggle={toggleCardCollapse}
                    accent
                  >
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={cycleForm}
                        className="citadel-avatar-ring !w-[68px] !h-[68px] shrink-0 overflow-hidden !p-0.5 relative"
                        title={locale === 'en' ? 'Cycle Gennie Form (Alt+F)' : '點擊切換四重形態 (Alt+F)'}
                      >
                        <img
                          src="art/hero-01-hermes.webp"
                          alt="HERO-01 荷米斯・萬能代理"
                          className="w-full h-full rounded-full object-cover object-top"
                        />
                      </button>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="min-w-0">
                            <div className="text-[14px] font-bold tracking-wide text-[var(--ink)] truncate flex items-center gap-1.5">
                              <span>{wv.companionName}</span>
                              {state.onboardingCompleted && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOnboardingTargetStage(1);
                                    setOnboardingOpen(true);
                                  }}
                                  className="text-[9.5px] citadel-sans font-bold px-1.5 py-0.5 rounded-full border border-[#c9a14a] bg-[#fffdf7] text-[#8f6b28] cursor-pointer"
                                  title="重溫 6 幕新藝術漫畫劇院"
                                >
                                  📖 漫畫
                                </button>
                              )}
                            </div>
                            <div className="text-[10px] citadel-sans text-[var(--accent-dark)] truncate">
                              【{state.equippedTitle}】· {gennieEvo.stageGlyph} Lv.{gennieEvo.level}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={cycleForm}
                            className="citadel-form-pill !mt-0 !px-2.5 !py-0.5 !text-[10px] shrink-0"
                          >
                            {currentForm.label.split('・')[0]}
                          </button>
                        </div>

                        <div className="flex justify-between items-center text-[10.5px] citadel-sans">
                          <strong className="text-[var(--ink)]">
                            Lv.{levelInfo.level} {levelInfo.rankTitle}
                          </strong>
                          <span className="font-bold text-[var(--accent-dark)] tabular-nums">
                            {state.xp} {wv.vocab.xp} · ✦ {state.shards}
                          </span>
                        </div>
                        <div className="citadel-xp-bg !h-[7px]">
                          <div className="citadel-xp-fill" style={{ width: `${levelInfo.progressPct}%` }} />
                        </div>
                      </div>
                    </div>

                    {/* 主角荷米斯五大 RPG 素質條 */}
                    <div className="grid grid-cols-5 gap-1 pt-1">
                      {(['str', 'vit', 'int', 'wis', 'luk'] as const).map((k) => {
                        const m = HERO_STAT_META[k];
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setStarChartOpen(true)}
                            title={`${m.glyph} ${m.code} ${m.name}：${m.taskSourceHint}`}
                            className="rounded-lg border border-[var(--border-line)] bg-[#fffdf7] py-1 px-1 text-center cursor-pointer hover:border-[var(--gold-dark)]"
                          >
                            <div className="text-[8.5px] citadel-sans font-bold leading-none" style={{ color: m.color }}>
                              {m.glyph} {m.code}
                            </div>
                            <div className="text-[11px] font-bold text-[#2a241c] tabular-nums mt-0.5">
                              {state.heroStats?.[k] ?? 10}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* 四大美德緊湊條 ＋ 每日燈塔校準主行動 */}
                    <div className="pt-1.5 border-t border-[var(--border-line)] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {wv.virtues.map((v) => (
                          <span
                            key={v.label}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#fffdf7] border border-[var(--border-line)] text-[10px] citadel-sans text-[var(--ink)]"
                            title={`${v.label}: ${virtueValues[v.statKey]}`}
                          >
                            <span>{v.glyph}</span>
                            <strong className="text-[var(--accent-dark)] tabular-nums">{virtueValues[v.statKey]}</strong>
                          </span>
                        ))}
                        <span className="text-[10px] citadel-sans font-bold text-[var(--gold-dark)] tabular-nums">
                          🔥{state.streak}{tc('daysUnit', locale)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleDailyCheckin}
                        disabled={checkedInToday}
                        className={checkedInToday ? 'citadel-btn-ghost !py-1 !text-[10.5px] opacity-65' : 'citadel-btn-accent !py-1 !px-2.5 !text-[10.5px]'}
                      >
                        {checkedInToday ? tc('checkedInBtn', locale) : `☀ ${wv.vocab.checkin}`}
                      </button>
                    </div>
                  </div>
                  </CollapsibleDeckCard>

                  {/* 四神域維度同調星盤（第 4 話以上顯示） */}
                  {hubStage >= 4 && (
                  <CollapsibleDeckCard
                    id="hub_domains_sync"
                    title="四神域同調"
                    glyph="🗺"
                    badge={`${domainSync.count}/4`}
                    collapsed={Boolean(collapsedCards['hub_domains_sync'])}
                    onToggle={toggleCardCollapse}
                  >
                  <div className="grid grid-cols-4 gap-1.5">
                    {domainSync.items.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => trySwitchTab('quests')}
                        className={`rounded-xl border px-1.5 py-1.5 text-center transition cursor-pointer ${
                          d.lit
                            ? 'border-[var(--accent)] bg-gradient-to-b from-[#fffdf8] to-[#e4f5f8] shadow-sm'
                            : 'border-[var(--border-line)] bg-[#fffdf7]/80 opacity-75 hover:opacity-100'
                        }`}
                        title={`${d.name}（${d.area}）：已完成 ${d.doneCount} 件`}
                      >
                        <div className="text-sm leading-none">{d.glyph}</div>
                        <div className="text-[9.5px] citadel-sans font-bold text-[var(--ink)] mt-0.5 truncate">
                          {d.name}
                        </div>
                        <div className="text-[8.5px] citadel-sans text-[var(--accent-dark)] font-bold tabular-nums">
                          {d.lit ? `✓ ${d.doneCount}` : '未點亮'}
                        </div>
                      </button>
                    ))}
                  </div>
                  </CollapsibleDeckCard>
                  )}

                  {/* v8.0 今日戰場環境效果 ＋ 策略破局手牌 */}
                  {(hubStage >= 2 || checkedInToday) && (
                  <CollapsibleDeckCard
                    id="hub_hand"
                    title="今日戰場與手牌"
                    glyph="🃏"
                    badge={`${state.daily_draw.hand_card_ids.filter((id) => !state.daily_draw.used_cards.includes(id)).length}/${state.daily_draw.hand_card_ids.length}`}
                    collapsed={Boolean(collapsedCards['hub_hand'])}
                    onToggle={toggleCardCollapse}
                    accent
                    headerAction={
                      <button
                        type="button"
                        onClick={() => trySwitchTab('quests')}
                        className="text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer hover:underline"
                      >
                        四象限 ›
                      </button>
                    }
                  >
                  <div className="space-y-2">
                    <LongPressZoomCard
                      card={{
                        code: envCard.id,
                        name: envCard.name,
                        subtitle: '今日戰場環境卡（每日燈塔校準抽取）',
                        rarity: envCard.rarity,
                        glyph: envCard.glyph,
                        effectTitle: '✦ 戰場增益',
                        effectDesc: `${envCard.buffNote}\n\n◈ 難度規則：${envCard.difficultyNote}`,
                        realityPower: envCard.advice,
                      }}
                    >
                      <div className="text-[10.5px] citadel-sans text-[var(--ink)] bg-[rgba(0,168,198,0.07)] rounded-lg px-2 py-1.5 leading-snug cursor-pointer">
                        <div>
                          <strong className="text-[var(--accent-dark)]">✦ 增益：</strong>
                          {envCard.buffNote}
                        </div>
                        <div className="text-[var(--ink-muted)] mt-0.5">
                          <strong>◈ 難度：</strong>
                          {envCard.difficultyNote}
                        </div>
                      </div>
                    </LongPressZoomCard>
                    {envCard.microRitualPrompt && !state.daily_draw.micro_ritual_done && (
                      <button
                        type="button"
                        onClick={handleCompleteMicroRitual}
                        className="citadel-btn-accent !w-full !py-1.5 !text-[10.5px]"
                      >
                        ⛩️ 完成高天原微儀式（{envCard.microRitualPrompt}）→ 多抽 1 張手牌
                      </button>
                    )}
                    <div className="grid grid-cols-3 gap-1.5">
                      {state.daily_draw.hand_card_ids.slice(0, 6).map((cid) => {
                        const card = getStrategyCardById(cid);
                        if (!card) return null;
                        const used = state.daily_draw.used_cards.includes(cid);
                        return (
                          <LongPressZoomCard
                            key={cid}
                            card={{
                              code: card.id,
                              name: card.name,
                              subtitle: '策略破局手牌（長按放大看全效）',
                              rarity: card.rarity,
                              glyph: card.glyph,
                              effectTitle: card.realityActionLabel,
                              effectDesc: card.gameEffect,
                              realityPower: card.realityEffectDesc,
                              ownedLabel: used ? '今日已打出' : '待命中',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => showToast(`${card.glyph} ${card.name}：${card.realityEffectDesc}（長按放大卡面）`)}
                              className={`w-full no-break-inside rounded-lg border p-1.5 text-center cursor-pointer ${
                                used
                                  ? 'opacity-40 grayscale border-[var(--border-line)] bg-[#ece2cc]'
                                  : 'tcg-foil-card border-[#B8860B] bg-gradient-to-b from-[#FFFDF8] to-[#F5ECD7]'
                              }`}
                            >
                              <div className="text-sm leading-none">{card.glyph}</div>
                              <div className="text-[9.5px] citadel-sans font-bold text-[var(--ink)] mt-1 leading-snug break-words">
                                {card.name.split('·')[0]}
                              </div>
                              <div className="text-[8.5px] citadel-sans text-[#006F85] mt-0.5 leading-snug break-words">
                                {used ? '已使用' : card.realityActionLabel.split('・')[0]}
                              </div>
                            </button>
                          </LongPressZoomCard>
                        );
                      })}
                    </div>
                  </div>
                  </CollapsibleDeckCard>
                  )}

                  {/* v8.0 神器專屬武裝槽 ＋ 四大熱插拔系統神具模組 */}
                  {hubStage >= 3 && (
                  <CollapsibleDeckCard
                    id="hub_artifacts"
                    title="神器＆神具插槽"
                    glyph="⚔️"
                    badge={`${equippedModules.length}/${SYSTEM_MODULE_ARTIFACTS.length}`}
                    collapsed={Boolean(collapsedCards['hub_artifacts'])}
                    onToggle={toggleCardCollapse}
                    headerAction={
                      <button
                        type="button"
                        onClick={() => setEquipModalSlot('module')}
                        className="text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer hover:underline"
                      >
                        插拔 ›
                      </button>
                    }
                  >
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      <LongPressZoomCard
                        card={
                          equippedWeapon
                            ? {
                                code: equippedWeapon.id,
                                name: equippedWeapon.name,
                                subtitle: equippedWeapon.slotLabel,
                                rarity: equippedWeapon.rarity,
                                glyph: equippedWeapon.glyph,
                                effectTitle: equippedWeapon.systemEffectTitle,
                                effectDesc: equippedWeapon.systemEffectDesc,
                                flavorText: equippedWeapon.flavorText,
                                ownedLabel: '⚡ 武器槽生效中',
                              }
                            : {
                                code: 'SLOT-W',
                                name: '專屬武器／防具槽',
                                effectDesc: '點擊選擇並裝備武器或防具神器，解鎖對應戰鬥與生產力特權。',
                              }
                        }
                      >
                        <button
                          type="button"
                          onClick={() => setEquipModalSlot('weapon')}
                          className={`w-full tcg-foil-card rounded-xl border p-2 text-left cursor-pointer ${
                            equippedWeapon
                              ? 'border-[var(--accent-dark)] bg-gradient-to-br from-[#fffdf8] to-[#e6f4f7]'
                              : 'border-dashed border-[var(--gold-dark)] bg-[#fffdf7]'
                          }`}
                        >
                          <div className="text-[9px] citadel-sans font-bold text-[var(--gold-dark)]">
                            武器 / 防具槽 (WEAPON)
                          </div>
                          <div className="text-[11px] font-bold text-[var(--ink)] mt-0.5 truncate">
                            {equippedWeapon ? `${equippedWeapon.glyph} ${equippedWeapon.name}` : '＋ 點擊裝備武器'}
                          </div>
                        </button>
                      </LongPressZoomCard>
                      <LongPressZoomCard
                        card={
                          equippedRelic
                            ? {
                                code: equippedRelic.id,
                                name: equippedRelic.name,
                                subtitle: equippedRelic.slotLabel,
                                rarity: equippedRelic.rarity,
                                glyph: equippedRelic.glyph,
                                effectTitle: equippedRelic.systemEffectTitle,
                                effectDesc: equippedRelic.systemEffectDesc,
                                flavorText: equippedRelic.flavorText,
                                ownedLabel: '⚡ 寶具槽生效中',
                              }
                            : {
                                code: 'SLOT-R',
                                name: '專屬寶具／聖物槽',
                                effectDesc: '點擊選擇並裝備寶具或聖物神器，解鎖自動化增益與防呆保護。',
                              }
                        }
                      >
                        <button
                          type="button"
                          onClick={() => setEquipModalSlot('relic')}
                          className={`w-full tcg-foil-card rounded-xl border p-2 text-left cursor-pointer ${
                            equippedRelic
                              ? 'border-[var(--accent-dark)] bg-gradient-to-br from-[#fffdf8] to-[#e6f4f7]'
                              : 'border-dashed border-[var(--gold-dark)] bg-[#fffdf7]'
                          }`}
                        >
                          <div className="text-[9px] citadel-sans font-bold text-[var(--gold-dark)]">
                            寶具 / 聖物槽 (RELIC)
                          </div>
                          <div className="text-[11px] font-bold text-[var(--ink)] mt-0.5 truncate">
                            {equippedRelic ? `${equippedRelic.glyph} ${equippedRelic.name}` : '＋ 點擊裝備寶具'}
                          </div>
                        </button>
                      </LongPressZoomCard>
                    </div>

                    {/* 7 枚系統神具快速插拔條（4×2 整齊格位：點擊即插拔，長按放大檢視卡面！） */}
                    <div className="grid grid-cols-4 gap-1 pt-1 border-t border-[var(--border-line)]/70">
                      {SYSTEM_MODULE_ARTIFACTS.map((mod) => {
                        const owned = (state.collection[mod.collectionId] ?? 0) > 0;
                        const active = equippedModules.includes(mod.id);
                        const shortLabel =
                          mod.systemModuleKey === 'ai_writer'
                            ? 'AI助寫'
                            : mod.systemModuleKey === 'daily_calendar'
                              ? '每日月曆'
                              : mod.systemModuleKey === 'smart_reminder'
                                ? '智慧提醒'
                                : mod.systemModuleKey === 'order_pomodoro_lamp'
                                  ? '秩序燈'
                                  : mod.systemModuleKey === 'life_tracker'
                                    ? '生命追蹤'
                                    : mod.systemModuleKey === 'memo_vault'
                                      ? '記憶方舟'
                                      : '長按放大';
                        return (
                          <LongPressZoomCard
                            key={mod.id}
                            card={{
                              code: mod.id,
                              name: mod.name,
                              subtitle: '系統神具模組（插上啟用／拔掉消失）',
                              rarity: mod.rarity,
                              glyph: mod.glyph,
                              effectTitle: mod.systemEffectTitle,
                              effectDesc: mod.systemEffectDesc,
                              flavorText: mod.flavorText,
                              ownedLabel: active
                                ? '⚡ 已插上運作中'
                                : owned
                                  ? '🔌 已拔除（點可插回）'
                                  : `🔒 未擁有（✦${mod.unlockCostShards}）`,
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                owned
                                  ? handleEquipArtifact('module', mod.id)
                                  : setEquipModalSlot('module')
                              }
                              className={`w-full rounded-lg border py-1 px-0.5 text-center cursor-pointer transition ${
                                active
                                  ? 'border-[var(--accent)] bg-[#e6f7fa] text-[#005e70]'
                                  : owned
                                    ? 'border-dashed border-rose-400/70 bg-rose-50/40 text-rose-800 opacity-75'
                                    : 'border-[var(--border-line)] bg-[#f4efe4] text-[var(--ink-muted)] opacity-60'
                              }`}
                              title={`${mod.name}：${active ? '點擊拔掉關閉功能' : owned ? '點擊插上啟用功能' : '點擊前往兌換解鎖'}（長按看卡面）`}
                            >
                              <div className="text-xs leading-none">{mod.glyph}</div>
                              <div className="text-[8.5px] citadel-sans font-bold mt-0.5 truncate">
                                {shortLabel}
                              </div>
                              <div className="text-[8px] citadel-sans font-bold">
                                {active ? 'ON' : owned ? '已拔' : '🔒'}
                              </div>
                            </button>
                          </LongPressZoomCard>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setEquipModalSlot('module')}
                        className="w-full rounded-lg border border-dashed border-[var(--gold-dark)] bg-[#fffdf7] py-1 px-0.5 text-center cursor-pointer hover:bg-[#f6edda] transition"
                        title="開啟全部 7 枚系統神具插拔槽與兌換清單"
                      >
                        <div className="text-xs leading-none">🧩</div>
                        <div className="text-[8.5px] citadel-sans font-bold mt-0.5 text-[var(--gold-dark)] truncate">
                          全部槽位
                        </div>
                        <div className="text-[8px] citadel-sans font-bold text-[var(--ink-muted)]">
                          {equippedModules.length}/{SYSTEM_MODULE_ARTIFACTS.length}
                        </div>
                      </button>
                    </div>

                    {/* 雅典娜・秩序蕃茄燈快捷啟動條 */}
                    <button
                      type="button"
                      onClick={() => {
                        setOrderLampTimerMode('pomodoro');
                        setOrderLampGoalId('');
                        setOrderLampOpen(true);
                      }}
                      className="w-full py-1.5 px-2.5 rounded-xl border border-[#c9a14a] bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#0f2454] text-[#fef3c7] text-[11px] citadel-sans font-bold flex items-center justify-between gap-2 cursor-pointer hover:brightness-110"
                    >
                      <span className="truncate">🏮 雅典娜・秩序蕃茄燈</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 text-[#ebd49a] shrink-0">
                        {isSystemModuleActive(state, 'order_pomodoro_lamp') ? '點燈 ›' : '🔒 未裝'}
                      </span>
                    </button>

                    {/* 全方位生活 OS ＋ 習慣打卡 ＋ 聯盟推廣 2×2 快捷入口 */}
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => openOaths('habits')}
                        className="py-1.5 px-2 rounded-xl border border-[var(--border-line)] bg-gradient-to-r from-[#fffdf8] to-[#e9f8ef] text-[10.5px] citadel-sans font-bold text-[var(--ink)] flex items-center justify-between gap-1 cursor-pointer hover:border-emerald-600"
                      >
                        <span className="truncate">🌱 習慣打卡</span>
                        <span className="text-[9.5px] text-emerald-700 shrink-0 tabular-nums">
                          {state.habits.length}項 ›
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openOaths('alliance')}
                        className="py-1.5 px-2 rounded-xl border border-[var(--border-line)] bg-gradient-to-r from-[#fffdf8] to-[#fef4de] text-[10.5px] citadel-sans font-bold text-[var(--ink)] flex items-center justify-between gap-1 cursor-pointer hover:border-[var(--gold-dark)]"
                      >
                        <span className="truncate">🤝 聯盟推廣</span>
                        <span className="text-[9.5px] text-amber-800 shrink-0">
                          分潤 ›
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openChronicle('tracker')}
                        className="py-1.5 px-2 rounded-xl border border-[var(--border-line)] bg-gradient-to-r from-[#fffdf8] to-[#e9f7f9] text-[10.5px] citadel-sans font-bold text-[var(--ink)] flex items-center justify-between gap-1 cursor-pointer hover:border-[var(--accent)]"
                      >
                        <span className="truncate">📊 生命追蹤</span>
                        <span className="text-[9.5px] text-[var(--accent-dark)] shrink-0">
                          {isSystemModuleActive(state, 'life_tracker') ? '開啟 ›' : '🔒'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openChronicle('memo')}
                        className="py-1.5 px-2 rounded-xl border border-[var(--border-line)] bg-gradient-to-r from-[#fffdf8] to-[#f4effa] text-[10.5px] citadel-sans font-bold text-[var(--ink)] flex items-center justify-between gap-1 cursor-pointer hover:border-[var(--gold-dark)]"
                      >
                        <span className="truncate">🗂️ 記憶方舟</span>
                        <span className="text-[9.5px] text-[var(--gold-dark)] shrink-0">
                          {isSystemModuleActive(state, 'memo_vault') ? '開啟 ›' : '🔒'}
                        </span>
                      </button>
                    </div>
                  </div>
                  </CollapsibleDeckCard>
                  )}

                  {/* v9.0 四大神域建設＆被動放置引擎 */}
                  {hubStage >= 5 && (
                  <CollapsibleDeckCard
                    id="hub_idle"
                    title="四大神域建築"
                    glyph="🏛️"
                    badge={`⚡${Math.floor(state.idleDomains.energy)}`}
                    collapsed={Boolean(collapsedCards['hub_idle'])}
                    onToggle={toggleCardCollapse}
                  >
                    <IdleDomainsCard
                      state={state}
                      onCollectBuffer={handleCollectIdleBuffer}
                      onUpgradeDomain={handleUpgradeIdleDomain}
                      onSimulateOffline={handleSimulateOffline}
                    />
                  </CollapsibleDeckCard>
                  )}

                  {/* 雙神合體週期大專案 */}
                  {hubStage >= 4 && (
                  <CollapsibleDeckCard
                    id="hub_fusion"
                    title={`雙神合體：${fusionPreset.name}`}
                    glyph={fusionPreset.glyph}
                    badge={`${state.dualFusion.daysCompleted}/${fusionPreset.targetDays}日`}
                    collapsed={Boolean(collapsedCards['hub_fusion'])}
                    onToggle={toggleCardCollapse}
                  >
                  <div className="space-y-2">
                    <div className="flex gap-1 overflow-x-auto pb-0.5">
                      {DUAL_FUSION_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectDualFusion(p.id)}
                          className={`px-2 py-0.5 rounded-md text-[9.5px] citadel-sans font-bold shrink-0 cursor-pointer border ${
                            state.dualFusion.presetId === p.id
                              ? 'bg-[#2a241c] text-[#ebd49a] border-[#2a241c]'
                              : 'bg-white/80 text-[var(--ink-muted)] border-[var(--border-line)]'
                          }`}
                        >
                          {p.glyph} {p.name.split('：')[0]?.split('·')[0]}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(() => {
                        const todayKey = getTodayKey();
                        const doneA = state.dualFusion.trackADate === todayKey;
                        const doneB = state.dualFusion.trackBDate === todayKey;
                        return (
                          <>
                            <button
                              type="button"
                              disabled={doneA}
                              onClick={() => handleCheckinDualFusion('a')}
                              className={`rounded-lg border px-2 py-1.5 text-left text-[10.5px] citadel-sans font-bold transition cursor-pointer ${
                                doneA
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                  : 'border-[var(--border-line)] bg-white hover:border-[var(--accent)] text-[var(--ink)]'
                              }`}
                            >
                              {doneA ? '✓ ' : '○ '}軌 A：{fusionPreset.trackALabel}
                            </button>
                            <button
                              type="button"
                              disabled={doneB}
                              onClick={() => handleCheckinDualFusion('b')}
                              className={`rounded-lg border px-2 py-1.5 text-left text-[10.5px] citadel-sans font-bold transition cursor-pointer ${
                                doneB
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                  : 'border-[var(--border-line)] bg-white hover:border-[var(--accent)] text-[var(--ink)]'
                              }`}
                            >
                              {doneB ? '✓ ' : '○ '}軌 B：{fusionPreset.trackBLabel}
                            </button>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                  </CollapsibleDeckCard>
                  )}

                  {/* DC01-033 萬用加密導航終端：神器解鎖之「晨間預覽雷達」 */}
                  {hubStage >= 4 && morningRadar.enabled && (morningRadar.hardest || morningRadar.easiest) && (
                    <div className="citadel-panel !py-2 border-emerald-600 bg-emerald-50/70 space-y-1 text-[11px] citadel-sans">
                      <div className="font-bold text-emerald-900">
                        🧭 導航終端・晨間預覽雷達（DC01-033 已解鎖）
                      </div>
                      {morningRadar.hardest && (
                        <div className="text-emerald-950 truncate">
                          🔥 今日最硬骨頭：{morningRadar.hardest.title} (+{morningRadar.hardest.xp} XP)
                        </div>
                      )}
                      {morningRadar.easiest && (
                        <div className="text-emerald-950 truncate">
                          ⚡ 今日最速啟動：{morningRadar.easiest.title} (+{morningRadar.easiest.xp} XP)
                        </div>
                      )}
                    </div>
                  )}

                  {/* 中樞戰術控制台 */}
                  {hubStage >= 4 && (
                  <CollapsibleDeckCard
                    id="hub_tactical"
                    title="戰術控制台"
                    glyph="⚡"
                    badge={state.sideboardMode === 'holiday' ? '假日備牌' : '平日牌組'}
                    collapsed={Boolean(collapsedCards['hub_tactical'])}
                    onToggle={toggleCardCollapse}
                  >
                  <div className="space-y-1.5 text-[10.5px] citadel-sans">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-[var(--gold-dark)]">⚡ 超載：</span>
                        {([0, 1, 2] as const).map((lv) => (
                          <button
                            key={lv}
                            type="button"
                            onClick={() => {
                              setState((prev) => setRuneOverload(prev, lv));
                              showToast(
                                lv === 0
                                  ? '已關閉符文超載，恢復標準節奏'
                                  : `⚡ 瓦爾哈拉符文超載 Lv.${lv} 啟動！任務 XP +${lv * 15}%（衝刺後請記得留白休息）`
                              );
                            }}
                            className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                              state.overloadLevel === lv
                                ? 'bg-[#dc2626] text-white border-[#991b1b]'
                                : 'bg-white border-[var(--border-line)] text-[var(--ink-muted)]'
                            }`}
                          >
                            {lv === 0 ? '關' : `Lv.${lv}`}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleToggleSideboard}
                        className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                          state.sideboardMode === 'holiday'
                            ? 'bg-emerald-700 text-white border-emerald-800'
                            : 'bg-white border-[var(--border-line)] text-[var(--ink)]'
                        }`}
                      >
                        {state.sideboardMode === 'holiday' ? '🌿 假日備牌' : '⚔️ 平日牌組'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-[var(--border-line)]/70">
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => ({ ...prev, autoShiftForm: !prev.autoShiftForm }));
                          showToast(
                            !state.autoShiftForm
                              ? '⏰ 已啟用四重形態時間排程（依時段自動切換主題形態）'
                              : '⏰ 已改為手動切換荷米斯四重形態'
                          );
                        }}
                        className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                          state.autoShiftForm
                            ? 'bg-[var(--accent)] text-white border-[var(--accent-dark)]'
                            : 'bg-white border-[var(--border-line)] text-[var(--ink-muted)]'
                        }`}
                      >
                        ⏰ 自動換形 {state.autoShiftForm ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBattleCardOpen(true)}
                        className="px-2.5 py-0.5 rounded-md border border-[var(--gold-dark)] bg-gradient-to-r from-[#fffdf7] to-[#efe3c4] font-bold text-[var(--gold-dark)] cursor-pointer hover:brightness-95"
                      >
                        🎴 鑄造戰報卡
                      </button>
                    </div>
                  </div>
                  </CollapsibleDeckCard>
                  )}

                  {/* 每日筆記 × 月曆 × 提醒 × 萬能筆記 入口卡（第 5 話以上顯示） */}
                  {hubStage >= 5 && (
                  <button
                    type="button"
                    onClick={() => openChronicle('daily')}
                    className="citadel-panel w-full text-left flex justify-between items-center gap-2 cursor-pointer border-[var(--gold)] hover:border-[var(--accent)] transition bg-gradient-to-r from-[#fffdf7] to-[rgba(235,212,154,0.28)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#f6f0e2] border border-[var(--gold)] flex items-center justify-center text-[var(--gold-dark)] shrink-0">
                        <OmniSvgIcon name="icon-nav-brain" size={20} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-[var(--ink)] truncate">
                          📅 每日筆記・月曆・萬能智庫
                        </div>
                        <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)] truncate">
                          筆記 {Object.keys(state.dailyNotes ?? {}).length} 天 · 提醒 {pendingRemindersCount} · 智庫 {state.omniNotes.length} 篇
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] citadel-sans font-bold text-[var(--gold-dark)] shrink-0">
                      開啟 ›
                    </span>
                  </button>
                  )}

                  {/* 異界符文系統（APP 串接插槽）專屬入口卡（第 6 話顯示） */}
                  {hubStage >= 6 && (
                  <>
                  <button
                    type="button"
                    onClick={() => openVault('runes')}
                    className="citadel-panel w-full text-left flex justify-between items-center gap-2 cursor-pointer border-[var(--accent)] hover:brightness-95 transition bg-gradient-to-r from-[#fffdf7] to-[rgba(0,168,198,0.08)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#e6f7fa] border border-[var(--accent)] flex items-center justify-center text-[var(--accent-dark)] shrink-0">
                        <OmniSvgIcon name="icon-rune-sockets" size={20} filled={runeResonance.socketedCount > 0} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-[var(--ink)] truncate">
                          {tc('hubRunesTitle', locale)}
                        </div>
                        <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)] truncate">
                          {runeResonance.tierName}（{runeResonance.socketedCount}/{runeResonance.totalSlots}）
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] citadel-sans font-bold text-[var(--accent-dark)] shrink-0">
                      {tc('hubRunesCta', locale)}
                    </span>
                  </button>

                  {/* 今日燈塔總覽 */}
                  <div className="citadel-panel">
                    <div className="text-[12.5px] font-bold text-[var(--ink)]">
                      {tc('hubSummaryTitle', locale)}
                    </div>
                    <div className="text-[11px] citadel-sans text-[var(--ink-muted)] mt-1">
                      {deliveredCount} {tc('deliveredLabel', locale)} • {activeOathsCount} {tc('oathsLabel', locale)} •{' '}
                      {state.omniNotes.length} {tc('notesLabel', locale)} • {state.knowledgeCards.length}{' '}
                      {tc('cardsLabel', locale)} • {runeResonance.socketedCount} {tc('runesLabel', locale)}
                    </div>
                  </div>

                  {/* 萬能創新工坊（10 項原創系統引擎整合） */}
                  <InnovationsPanel
                    state={state}
                    onCreateQuestFromVoice={(title, quadrant, tag) => {
                      setState((prev) =>
                        addQuest(prev, {
                          title: `${title} ${tag}`.trim(),
                          xp: quadrant === 'Q1' ? 100 : 60,
                          slotRow: quadrant === 'Q1' || quadrant === 'Q2' ? 'front' : 'back',
                        }).state
                      );
                    }}
                    onGrantAlchemyReward={(xp, shards, message) => {
                      setState((prev) => ({
                        ...prev,
                        xp: prev.xp + xp,
                        shards: prev.shards + shards,
                      }));
                      showToast(message);
                    }}
                    onUpdateRaidBoss={(boss) => {
                      setState((prev) => ({ ...prev, weeklyRaidBoss: boss }));
                    }}
                    onRecordDispatch={(entry) => {
                      setState((prev) => ({
                        ...prev,
                        agentDispatches: [entry, ...(prev.agentDispatches ?? [])].slice(0, 10),
                      }));
                    }}
                    onShowToast={showToast}
                  />
                  </>
                  )}
                </div>
                );
              })()}

              {/* 2. 加密特急件 & 2×3 戰術格位 & 姿態連鎖 */}
              {tab === 'quests' && (
                <Suspense fallback={tabLoadingFallback}>
                  <QuestsTab
                    state={state}
                    onOpenSeals={() => openVault('seals')}
                    onCreateQuest={handleCreateQuest}
                    onToggleStep={(qId, sId) => setState((prev) => toggleQuestStep(prev, qId, sId))}
                    onDeliverQuest={handleDeliverQuest}
                    onEngageQuest={handleEngageQuest}
                    onShiftQuestSlot={handleShiftQuestSlot}
                    onEliminateQ4Quest={handleEliminateQ4Quest}
                    onRollbackQuest={handleRollbackQuest}
                    onSealDelayQuest={handleSealDelayQuest}
                    onUseSilverCane={handleUseSilverCane}
                    onDeleteQuest={(qId) => setState((prev) => removeQuest(prev, qId))}
                    onAddHabit={handleAddHabit}
                    onCheckinHabit={handleCheckinHabit}
                    onDeleteHabit={(hId) => setState((prev) => removeHabit(prev, hId))}
                  />
                </Suspense>
              )}

              {/* 3. 習慣養成＆打卡 ＋ 誓言社群推廣 ＋ 聯盟推廣中心 */}
              {tab === 'oaths' && (
                <Suspense fallback={tabLoadingFallback}>
                  <OathsTab
                    state={state}
                    initialSection={oathsSection}
                    isLayoutLocked={isLayoutLocked}
                    onAddOath={handleAddOath}
                    onTransitionOath={handleTransitionOath}
                    onShareOath={handleShareOath}
                    onCheerPost={handleCheerPost}
                    onAdoptOath={handleAdoptOath}
                    onNeedleBreakAllStyx={handleNeedleBreakAllStyx}
                    onOpenOrderLamp={() => {
                      setOrderLampTimerMode('pomodoro');
                      setOrderLampGoalId('');
                      setOrderLampOpen(true);
                    }}
                    onAddHabit={handleAddHabit}
                    onToggleHabitDate={handleToggleHabitDate}
                    onUpdateHabitNote={handleUpdateHabitNote}
                    onRemoveHabit={(hId) => setState((prev) => removeHabit(prev, hId))}
                    onCustomizeReferralCode={handleCustomizeReferralCode}
                    onBindReferrerCode={handleBindReferrerCode}
                    onRecordAllianceClick={handleRecordAllianceClick}
                    onRecordAllianceSignup={handleRecordAllianceSignup}
                    onClaimAllianceMilestone={handleClaimAllianceMilestone}
                    onClaimPendingAllianceCredit={handleClaimPendingAllianceCredit}
                    onShowToast={showToast}
                  />
                </Suspense>
              )}

              {/* 4. 神域建設與創新工坊（多層次可收合卡片集合） */}
              {tab === 'domains' && (
                <div className="citadel-fade space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] citadel-sans font-bold text-[var(--gold-dark)]">
                      🏛 神域與創新卡片組
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setAllCardsCollapsed(false, ['dom_idle', 'dom_innov'])}
                        className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
                      >
                        ⊞ 全部展開
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllCardsCollapsed(true, ['dom_idle', 'dom_innov'])}
                        className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
                      >
                        ⊟ 全部收合
                      </button>
                    </div>
                  </div>
                  <CollapsibleDeckCard
                    id="dom_idle"
                    title="四大神域建築"
                    glyph="🏛️"
                    badge={`⚡${Math.floor(state.idleDomains.energy)}`}
                    collapsed={Boolean(collapsedCards['dom_idle'])}
                    onToggle={toggleCardCollapse}
                    accent
                  >
                    <IdleDomainsCard
                      state={state}
                      onCollectBuffer={handleCollectIdleBuffer}
                      onUpgradeDomain={handleUpgradeIdleDomain}
                      onSimulateOffline={handleSimulateOffline}
                    />
                  </CollapsibleDeckCard>
                  <CollapsibleDeckCard
                    id="dom_innov"
                    title="萬能創新工坊"
                    glyph="⚙️"
                    collapsed={Boolean(collapsedCards['dom_innov'])}
                    onToggle={toggleCardCollapse}
                  >
                    <InnovationsPanel
                      state={state}
                      onCreateQuestFromVoice={(title, quadrant, tag) => {
                        setState((prev) =>
                          addQuest(prev, {
                            title: `${title} ${tag}`.trim(),
                            xp: quadrant === 'Q1' ? 100 : 60,
                            slotRow: quadrant === 'Q1' || quadrant === 'Q2' ? 'front' : 'back',
                          }).state
                        );
                      }}
                      onGrantAlchemyReward={(xp, shards, message) => {
                        setState((prev) => ({
                          ...prev,
                          xp: prev.xp + xp,
                          shards: prev.shards + shards,
                        }));
                        showToast(message);
                      }}
                      onUpdateRaidBoss={(boss) => {
                        setState((prev) => ({ ...prev, weeklyRaidBoss: boss }));
                      }}
                      onRecordDispatch={(entry) => {
                        setState((prev) => ({
                          ...prev,
                          agentDispatches: [entry, ...(prev.agentDispatches ?? [])].slice(0, 10),
                        }));
                      }}
                      onShowToast={showToast}
                    />
                  </CollapsibleDeckCard>
                </div>
              )}

              {/* 5. 中央核心：萬能精靈 OmniGennie AI 聊天室 & 三透鏡指揮儀（固定第 5 格正中） */}
              {tab === 'gennie' && (
                <div className="citadel-fade space-y-2.5">
                  <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label="OmniGennie View Mode">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={gennieView === 'chat'}
                      onClick={() => setGennieView('chat')}
                      className={`citadel-tab-btn !py-1.5 !text-[11px] ${gennieView === 'chat' ? 'active' : ''}`}
                    >
                      💬 {locale === 'en' ? 'AI Chatroom' : '萬能精靈 AI 聊天室'}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={gennieView === 'deck'}
                      onClick={() => setGennieView('deck')}
                      className={`citadel-tab-btn !py-1.5 !text-[11px] ${gennieView === 'deck' ? 'active' : ''}`}
                    >
                      🎛 {locale === 'en' ? 'Command Deck' : '三透鏡指揮儀'}
                    </button>
                  </div>

                  {gennieView === 'chat' ? (
                    <Suspense fallback={tabLoadingFallback}>
                      <OmniGennieChatroom
                        state={state}
                        locale={locale}
                        onGennieAsked={handleGennieAsked}
                        pendingPrompt={pendingGenniePrompt}
                        onConsumePendingPrompt={() => setPendingGenniePrompt(null)}
                        onCreateQuestFromReply={(title, description) =>
                          handleCreateQuest({
                            title,
                            description,
                            xp: 40,
                            steps: [],
                            reminder: false,
                            calendar: false,
                            deliverNow: false,
                          })
                        }
                        onSaveReplyToNote={(title, content) =>
                          handleSaveOmniNote({
                            title,
                            summary: content.slice(0, 140),
                            snippets: content
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean)
                              .slice(0, 4),
                            rawText: content,
                            tags: ['#萬能精靈', '#AI對話'],
                            elementId: 'omni_memory',
                          })
                        }
                        onRecordRealization={handleRecordRealization}
                        onShowToast={showToast}
                        onOpenCommandDeck={() => setGennieView('deck')}
                      />
                    </Suspense>
                  ) : (
                    <CompanionPanel {...sharedCompanionProps} />
                  )}
                </div>
              )}

              {/* 6. 萬能智庫（每日筆記＆互動月曆 + OmniNote 第二大腦 + 主堡日誌 Chronicle） */}
              {tab === 'chronicle' && (
                <Suspense fallback={tabLoadingFallback}>
                  <ChronicleTab
                    state={state}
                    initialSubTab={chronicleSubTab}
                    isLayoutLocked={isLayoutLocked}
                    onOpenSeals={() => openVault('seals')}
                    onOpenModuleEquip={() => setEquipModalSlot('module')}
                    onSaveChronicle={handleSaveChronicle}
                    onDeleteChronicle={(id) => setState((prev) => removeChronicle(prev, id))}
                    onSaveOmniNote={handleSaveOmniNote}
                    onAddNoteTag={(noteId, tag) => {
                      setState((prev) => addTagToOmniNote(prev, noteId, tag));
                      showToast(`🏷️ 已新增萬能標籤 ${tag.startsWith('#') ? tag : '#' + tag}`);
                    }}
                    onRemoveNoteTag={(noteId, tag) =>
                      setState((prev) => removeTagFromOmniNote(prev, noteId, tag))
                    }
                    onDeleteNote={(noteId) => {
                      setState((prev) => deleteOmniNote(prev, noteId));
                      showToast('已移除該篇萬能筆記');
                    }}
                    onSnippetToQuest={handleSnippetToQuest}
                    onSnippetToCard={handleSnippetToCard}
                    onCloneQueried={handleGennieAsked}
                    onAskOmniGennie={askOmniGennieWithContext}
                    onSaveDailyNote={handleSaveDailyNote}
                    onAddCalendarItem={handleAddCalendarItem}
                    onToggleCalendarItem={handleToggleCalendarItem}
                    onDeleteCalendarItem={(id) => setState((prev) => deleteCalendarItem(prev, id))}
                    onPromoteCalendarToQuest={handlePromoteCalendarToQuest}
                    onAddReminder={handleAddReminder}
                    onToggleReminderDone={handleToggleReminderDone}
                    onSnoozeReminder={handleSnoozeReminder}
                    onDeleteReminder={(id) => {
                      setState((prev) => deleteReminder(prev, id));
                      if (activeDueReminder?.id === id) setActiveDueReminder(null);
                    }}
                    onUpsertMood={handleUpsertMood}
                    onUpsertDiet={handleUpsertDiet}
                    onAddLedger={handleAddLedger}
                    onDeleteLedger={handleDeleteLedger}
                    onAddGoal={handleAddGoal}
                    onUpdateGoal={handleUpdateGoal}
                    onDeleteGoal={handleDeleteGoal}
                    onLaunchLampForGoal={handleLaunchLampForGoal}
                    onUpsertBodyMetric={handleUpsertBodyMetric}
                    onToggleLifeSubModule={handleToggleLifeSubModule}
                    onSetLifeAccentColor={handleSetLifeAccentColor}
                    onAddWish={handleAddWish}
                    onToggleWish={handleToggleWish}
                    onDeleteWish={handleDeleteWish}
                    onAddAnniversary={handleAddAnniversary}
                    onDeleteAnniversary={handleDeleteAnniversary}
                    onAddIdea={handleAddIdea}
                    onCycleIdeaStatus={handleCycleIdeaStatus}
                    onDeleteIdea={handleDeleteIdea}
                    onPromoteIdeaToQuest={handlePromoteIdeaToQuest}
                    onAddMemoFolder={handleAddMemoFolder}
                    onAddQuickMemo={handleAddQuickMemo}
                    onDeleteQuickMemo={handleDeleteQuickMemo}
                    onShowToast={showToast}
                  />
                </Suspense>
              )}

              {/* 7. 英雄星盤與血誓同盟 */}
              {tab === 'starchart' && (
                <div className="citadel-fade space-y-2.5">
                  <CollapsibleDeckCard
                    id="starchart_main"
                    glyph="🌌"
                    title={locale === 'en' ? 'Hero Star Chart' : '四大神域英雄星盤'}
                    badge={`${starNodesCount} 節點`}
                    collapsedSummary={activeAllyFaction ? activeAllyFaction.shortName : `碎片 ${state.starChartShards}`}
                    collapsed={Boolean(collapsedCards['starchart_main'])}
                    onToggle={toggleCardCollapse}
                    accent
                    headerAction={
                      <button
                        type="button"
                        onClick={() => setStarChartOpen(true)}
                        className="citadel-btn-accent !py-1 !px-2.5 !text-[11px] shrink-0"
                      >
                        開啟星盤 ›
                      </button>
                    }
                  >
                    <div className="space-y-2">
                      <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)] truncate">
                        {activeAllyFaction
                          ? `${activeAllyFaction.glyph} 同盟軍旗：${activeAllyFaction.shortName}`
                          : '尚未締結血誓同盟軍旗'}
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {(['str', 'vit', 'int', 'wis', 'luk'] as const).map((k) => {
                          const m = HERO_STAT_META[k];
                          return (
                            <div
                              key={k}
                              className="rounded-lg border border-[var(--border-line)] bg-[#fffdf7] py-1.5 px-1 text-center"
                            >
                              <div className="text-[9px] citadel-sans font-bold" style={{ color: m.color }}>
                                {m.glyph} {m.code}
                              </div>
                              <div className="text-xs font-bold text-[var(--ink)] tabular-nums mt-0.5">
                                {state.heroStats?.[k] ?? 10}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] citadel-sans text-[var(--ink-muted)] pt-1 border-t border-[var(--border-line)]">
                        <span>✨ 萬能元素碎片：{state.omniElementShards}</span>
                        <span>🌠 星盤碎片：{state.starChartShards}</span>
                        <span>⭐ 已點亮節點：{starNodesCount}</span>
                      </div>
                    </div>
                  </CollapsibleDeckCard>
                </div>
              )}

              {/* 8. 聖典寶庫（異界符文 + 124正典圖鑑與神器 + 48 印記 + 抽卡 + 建設成就） */}
              {tab === 'seals' && (
                <Suspense fallback={tabLoadingFallback}>
                  <VaultTab
                    state={state}
                    initialSubTab={vaultSubTab}
                    isLayoutLocked={isLayoutLocked}
                    lastPulled={lastPulled}
                    lastStarlightSummoned={lastStarlightSummoned}
                    onStarlightSummon={handleStarlightSummon}
                    onTransmuteStarlight={handleTransmuteStarlight}
                    onSelectSeal={handleSelectSeal}
                    onPullGacha={handlePullGacha}
                    onUpgradeBuilding={handleUpgradeBuilding}
                    onTrainSkill={handleTrainSkill}
                    onEquipTitle={(title) => {
                      setState((prev) => ({ ...prev, equippedTitle: title }));
                      playHarmonicChime(660, 0.16);
                      showToast(`✦ 已配戴維度稱號：【${title}】`);
                      void pushRpgCloudEvent('/api/rpg/titles', { titleCode: title, equip: true });
                    }}
                    onSocketRune={handleSocketRune}
                    onSocketAllRunes={handleSocketAllRunes}
                    onUnsocketRune={handleUnsocketRune}
                    onInvokeRune={handleInvokeRune}
                    onRuneQuickAction={handleRuneQuickAction}
                    onUpdateRuneConfig={handleUpdateRuneConfig}
                    onOpenRuneApp={handleOpenRuneApp}
                    onForgeCustomRune={handleForgeCustomRune}
                    onEquipArtifact={handleEquipArtifact}
                    onUnlockAndEquipArtifact={handleUnlockAndEquipArtifact}
                    onShowToast={showToast}
                  />
                </Suspense>
              )}
              {/* 9. 系統中心與玩家偏好 */}
              {tab === 'settings' && (
                <div className="citadel-fade space-y-2.5">
                  <CollapsibleDeckCard
                    id="settings_main"
                    glyph="⚙"
                    title={locale === 'en' ? 'System Center' : '系統中心與偏好'}
                    badge={difficultyDef.name}
                    collapsedSummary={`${locale === 'en' ? 'EN' : '繁中'} · ${soundOn ? '音效開' : '靜音'}`}
                    collapsed={Boolean(collapsedCards['settings_main'])}
                    onToggle={toggleCardCollapse}
                    accent
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSettingsOpen(true)}
                        className="citadel-btn-accent !py-2 !text-xs"
                      >
                        ⚙ 系統偏好
                      </button>
                      <button
                        type="button"
                        onClick={() => setSaasModalOpen(true)}
                        className="citadel-btn-ghost !py-2 !text-xs border-[var(--accent)] text-[var(--accent-dark)] font-bold"
                      >
                        💎 SaaS 帳號
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleLocale}
                        className="citadel-btn-ghost !py-2 !text-xs"
                      >
                        🌐 {locale === 'en' ? 'English' : '繁體中文'}
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        className="citadel-btn-ghost !py-2 !text-xs"
                      >
                        {soundOn ? '🔊 音效：開' : '🔇 靜音'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCycleDifficultyMode}
                        className="citadel-btn-ghost !py-2 !text-xs"
                      >
                        {difficultyDef.glyph} {difficultyDef.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCloudHubOpen(true)}
                        className="citadel-btn-ghost !py-2 !text-xs"
                      >
                        ☁ 雲端中樞
                      </button>
                      <button
                        type="button"
                        onClick={handleExportJson}
                        className="citadel-btn-ghost !py-2 !text-xs"
                      >
                        📥 匯出備份
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="citadel-btn-ghost !py-2 !text-xs"
                      >
                        📤 匯入還原
                      </button>
                    </div>
                  </CollapsibleDeckCard>

                  <CollapsibleDeckCard
                    id="settings_junaikey"
                    glyph="🔑"
                    title="JunAikey 萬能元鑰核心"
                    badge="12 模組"
                    collapsedSummary="5T 協定 · 成長閉環"
                    collapsed={Boolean(collapsedCards['settings_junaikey'])}
                    onToggle={toggleCardCollapse}
                    headerAction={
                      <button
                        type="button"
                        onClick={() => {
                          void runJunAiKeySlashCommand('/junaikey doctor', state).then((res) => {
                            showToast(res.mode === 'cloud-worker' ? '🔑 /junaikey 雲端健康正常' : '🔑 /junaikey 本地核心就緒');
                          });
                        }}
                        className="citadel-btn-accent !py-1 !px-2.5 !text-[11px]"
                      >
                        /junaikey 診斷
                      </button>
                    }
                  >
                    <div className="space-y-2 text-[11px] citadel-sans text-[var(--ink-muted)]">
                      <p>
                        統一整合 12 大核心模組、5T 可信賴閘門與 `/junaikey` 指令介面（支援 `doctor`、`modules`、`cost`、`flow &lt;目標&gt;`、`help`）。
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => trySwitchTab('gennie')}
                          className="citadel-btn-ghost !py-1 !px-2 !text-[10.5px]"
                        >
                          ✦ 前往聊天室執行 /junaikey
                        </button>
                        <button
                          type="button"
                          onClick={() => setCloudHubOpen(true)}
                          className="citadel-btn-ghost !py-1 !px-2 !text-[10.5px]"
                        >
                          ☁ 檢查雲端同步
                        </button>
                      </div>
                    </div>
                  </CollapsibleDeckCard>
                </div>
              )}
            </main>

            {/* 新手互動實操導引條（未完成 6 話教學且漫畫收起時，懸浮提示當下要做的 1 件事！） */}
            {!state.onboardingCompleted && !onboardingOpen && (() => {
              const curStage = Math.max(1, Math.min(6, state.onboardingStage ?? 1));
              const coach = ONBOARDING_COACH_META[curStage] ?? ONBOARDING_COACH_META[1]!;
              return (
                <div
                  role="region"
                  aria-label="新手實操導引條"
                  className="mx-2 mb-1 rounded-xl border-2 border-[#c9a14a] bg-gradient-to-r from-[#241e17] via-[#2f271e] to-[#1e1a14] text-[#f6f0e2] px-2.5 py-2 shadow-lg flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[10.5px] citadel-sans font-bold text-[#ebd49a] truncate">
                      🎯 {coach.title}（{curStage}/6）
                    </div>
                    <div className="text-[9.5px] citadel-sans text-[#e5dcc8]/90 truncate">
                      {coach.hint}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (coach.targetAction === 'starchart') {
                          setStarChartOpen(true);
                        } else if (coach.targetAction === 'cloud_or_runes') {
                          setTab('seals');
                          setVaultSubTab('runes');
                        } else if (coach.targetAction === 'domains_or_note') {
                          setTab('chronicle');
                          setChronicleSubTab('daily');
                        } else {
                          setTab(coach.targetTab);
                        }
                        showToast(coach.hint);
                      }}
                      className="px-2 py-1 rounded-lg bg-[#00829c] text-white text-[10px] citadel-sans font-bold cursor-pointer"
                    >
                      帶我去
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOnboardingTargetStage(curStage);
                        setOnboardingOpen(true);
                      }}
                      className="px-2 py-1 rounded-lg bg-[#fffdf7]/15 border border-[#c9a14a]/70 text-[#ebd49a] text-[10px] citadel-sans font-bold cursor-pointer"
                    >
                      📖 漫畫
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextStage = curStage < 6 ? curStage + 1 : 6;
                        handleAdvanceOnboardingStage(nextStage);
                        if (curStage < 6) {
                          setOnboardingTargetStage(nextStage);
                          setOnboardingOpen(true);
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-[#c9a14a] text-[#1d1710] text-[10px] citadel-sans font-bold cursor-pointer"
                      title="跳過本話實操並直接領取本話固定卡片前往下一話"
                    >
                      ✓ 領卡
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* 底部九欄對稱導覽列（4 頁 + 中央萬能精靈 + 4 頁，支援單手點擊與小螢幕零溢出） */}
            <nav className="citadel-bottom-nav" aria-label={tc('appBadge', locale)}>
              {navItems.map(({ key, icon, label, shortLabel, shortcut, isCenter }) => {
                const isActive = tab === key;
                const unlocked = isTabUnlocked(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => trySwitchTab(key)}
                    aria-label={unlocked ? label : `${label}（第 ${TAB_UNLOCK_STAGE[key]} 話解鎖）`}
                    aria-current={isActive ? 'page' : undefined}
                    title={
                      unlocked
                        ? `${label} (${shortcut})`
                        : `🔒 ${label} — 將於第 ${TAB_UNLOCK_STAGE[key]} 話實操解鎖`
                    }
                    className={`citadel-nav-btn relative ${isCenter ? 'citadel-nav-center' : ''} ${
                      isActive ? 'active' : ''
                    } ${unlocked ? '' : 'opacity-45'}`}
                  >
                    <div className="ico relative">
                      <OmniSvgIcon name={icon} size={isCenter ? 20 : 16} filled={isActive} />
                      {!unlocked && (
                        <span
                          className="absolute -top-1 -right-1 text-[8px] leading-none bg-[#2a241c] text-[#ebd49a] rounded-full px-0.5 py-0.5 border border-[#c9a14a]"
                          aria-hidden="true"
                        >
                          🔒
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[9px] leading-none font-bold truncate max-w-full px-0.5 ${
                        isActive
                          ? isCenter
                            ? 'text-[var(--accent-dark)]'
                            : 'text-[var(--ink)]'
                          : isCenter
                            ? 'text-[var(--accent-dark)]'
                            : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {shortLabel}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* v8.3 雙能量遭遇戰 Modal（出牌/召喚扣水晶・雙星盤主動技扣法力） */}
      {state.active_encounter && (
        <Suspense fallback={null}>
          <TcgEncounterModal
            state={state}
            encounter={state.active_encounter}
            onPlayCard={handlePlayStrategyCard}
            onSummonCard={handleSummonCard}
            onCastHeroStarSkill={handleCastHeroStarSkill}
            onOpenStarChart={() => setStarChartOpen(true)}
            onClaimQuickDraw={handleClaimQuickDraw}
            onComplete={handleCompleteEncounter}
            onClose={() => setState((prev) => closeActiveEncounter(prev))}
          />
        </Suspense>
      )}

      {/* v8.3 四大神域五大陣營 60 技能英雄星盤・主神供養・血誓同盟化身 Modal */}
      {starChartOpen && (
        <Suspense fallback={null}>
          <PatronStarChartModal
            open={starChartOpen}
            state={state}
            onOfferToDeity={handleOfferToDeity}
            onForgeOrRaiseBanner={handleForgeOrRaiseBanner}
            onUnlockHeroNode={handleUnlockHeroNode}
            onClose={() => setStarChartOpen(false)}
          />
        </Suspense>
      )}

      {/* v8.0 神器裝備選擇 Modal */}
      {equipModalSlot && (
        <Suspense fallback={null}>
          <TcgEquipModal
            open={Boolean(equipModalSlot)}
            slot={equipModalSlot}
            state={state}
            onEquip={handleEquipArtifact}
            onUnlockAndEquip={handleUnlockAndEquipArtifact}
            onClose={() => setEquipModalSlot(null)}
          />
        </Suspense>
      )}

      {/* ⌘K 快速指令面板 */}
      {cmdOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={cmdOpen}
            locale={locale}
            commands={paletteCommands}
            onClose={() => setCmdOpen(false)}
          />
        </Suspense>
      )}

      {/* 全程式可搜尋 SVG Icon 說明頁（含長按深連結高亮） */}
      {iconGuideOpen && (
        <Suspense fallback={null}>
          <IconGuideModal
            open={iconGuideOpen}
            locale={locale}
            highlightIconId={guideHighlightIcon}
            onClose={() => setIconGuideOpen(false)}
          />
        </Suspense>
      )}

      {/* 63×88 新藝術每週成就戰報卡生成器 */}
      {battleCardOpen && (
        <Suspense fallback={null}>
          <BattleReportCardModal
            open={battleCardOpen}
            state={state}
            locale={locale}
            onClose={() => setBattleCardOpen(false)}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* SaaS 租戶帳號、方案配額與合規中心 */}
      {saasModalOpen && (
        <Suspense fallback={null}>
          <SaasAccountModal
            open={saasModalOpen}
            locale={locale}
            cloudEmail={cloudUser?.email ?? null}
            onClose={() => setSaasModalOpen(false)}
            onOpenCloudHub={() => setCloudHubOpen(true)}
            onExportSave={handleExportJson}
          />
        </Suspense>
      )}

      {/* 系統設置與玩家偏好中心 */}
      {settingsOpen && (
        <Suspense fallback={null}>
          <SystemSettingsModal
            open={settingsOpen}
            locale={locale}
            soundOn={soundOn}
            difficultyLabel={`${difficultyDef.glyph} ${difficultyDef.name} (${difficultyDef.rewardMult}×)`}
            focusVow={state.focusVow}
            prefs={prefs}
            onClose={() => setSettingsOpen(false)}
            onToggleLocale={handleToggleLocale}
            onToggleSound={handleToggleSound}
            onCycleDifficulty={handleCycleDifficultyMode}
            onChangeFocusVow={(vow) => setState((prev) => ({ ...prev, focusVow: vow }))}
            onUpdatePrefs={(next) => {
              setPrefs(savePlayerPrefs(next));
              showToast(locale === 'en' ? 'Preferences saved' : '✓ 已儲存玩家偏好設定');
            }}
            onResetPrefs={() => {
              setPrefs(resetPlayerPrefs());
              showToast(locale === 'en' ? 'Preferences reset to defaults' : '↺ 已恢復預設偏好設定');
            }}
            onExportSave={handleExportJson}
            onOpenSaas={() => setSaasModalOpen(true)}
          />
        </Suspense>
      )}

      {/* Supabase 免費層全應用雲端中樞 */}
      {cloudHubOpen && (
        <Suspense fallback={null}>
          <SupabaseCloudModal
            open={cloudHubOpen}
            onClose={() => setCloudHubOpen(false)}
            user={cloudUser}
            onlineDevices={onlineDevices}
            deviceNames={deviceNames}
            getCurrentRpgSnapshot={() => ({
              stateJson: state as unknown as Record<string, unknown>,
              meta: {
                heroLevel: levelInfo.level,
                totalXp: state.xp,
                completedQuests: doneQuestCount,
                starNodesUnlocked: starNodesCount,
              },
            })}
            onRestoreRpgSnapshot={(incoming) => {
              if (!incoming || typeof incoming !== 'object') return;
              skipNextAutoPushRef.current = true;
              const merged = { ...state, ...(incoming as Partial<RpgAppState>) };
              saveRpgState(merged);
              setState(merged);
            }}
            localNotes={(state.omniNotes ?? []).map((n) => ({
              id: n.id,
              title: n.title,
              content: n.rawText || n.summary,
              tags: [...n.tags],
              starSeal: 'INT',
            }))}
            onSaveDigestedNote={({ title, content, tags }) => {
              const compiled = saveOmniNote(state, {
                title,
                summary: content.slice(0, 160),
                snippets: content
                  .split(/\n+/)
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .slice(0, 4),
                rawText: content,
                tags,
                elementId: 'omni_memory',
              });
              setState(compiled.state);
            }}
            onSendRealtimePulse={async (msg) => {
              if (sendPulseRef.current) await sendPulseRef.current(msg);
            }}
            onToast={showToast}
          />
        </Suspense>
      )}

      {/* 新藝術漫畫 6 幕逐步實操解鎖新手導覽劇院（含一頁式 4 格漫畫下載／儲存） */}
      {onboardingOpen && (
        <Suspense fallback={null}>
          <OnboardingComicModal
            open={onboardingOpen}
            state={state}
            initialStage={onboardingTargetStage}
            onStartPractice={handleStartOnboardingPractice}
            onAdvanceStage={handleAdvanceOnboardingStage}
            onCompleteAll={handleCompleteAllOnboarding}
            onResetFreshInit={handleResetFreshInit}
            onToggleSaveComic={handleToggleSaveOnboardingComic}
            onOpenRewardPack={() => handleOpenOnboardingRewardPack()}
            onShowToast={showToast}
            onClose={() => setOnboardingOpen(false)}
          />
        </Suspense>
      )}

      {/* 新手教學畢業大禮：免費 3 連抽 3D 翻牌實圖開箱大典 */}
      {onboardingRewardModal.open && (
        <OnboardingRewardModal
          open={onboardingRewardModal.open}
          cards={onboardingRewardModal.cards}
          alreadyClaimed={onboardingRewardModal.alreadyClaimed}
          onOpenComics={() => {
            setOnboardingRewardModal((prev) => ({ ...prev, open: false }));
            setOnboardingTargetStage(6);
            setOnboardingOpen(true);
          }}
          onClose={() => setOnboardingRewardModal((prev) => ({ ...prev, open: false }))}
        />
      )}

      {/* 雅典娜・秩序蕃茄燈（由神具 OM01-016 驅動：番茄鐘 × 正計時 × 琉璃桌燈 × 白噪音） */}
      {orderLampOpen && (
        <Suspense fallback={null}>
          <OrderPomodoroLampModal
            open={orderLampOpen}
            state={state}
            initialTimerMode={orderLampTimerMode}
            initialGoalId={orderLampGoalId}
            onClose={() => setOrderLampOpen(false)}
            onCompletePomodoro={handleCompletePomodoro}
            onRecordGoalFocus={handleRecordGoalFocus}
            onDeliverQuest={handleDeliverQuest}
            onEngageQuest={(qId) => handleEngageQuest(qId)}
            onCaptureSpark={handleCaptureSpark}
            onOpenModuleEquip={() => setEquipModalSlot('module')}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      {/* 全站 63×88 新藝術精裝卡牌長按放大檢視燈箱（由 OM01-015 全視之鏡驅動） */}
      <CardZoomLightbox />

      {/* 浮動獎勵慶祝回饋 */}
      {rewardBurst && (
        <div role="status" aria-live="polite" className="citadel-float-burst">
          {rewardBurst}
        </div>
      )}

      {toast && (
        <div role="status" aria-live="polite" className="citadel-toast">
          {toast}
        </div>
      )}
    </div>
  );
}
