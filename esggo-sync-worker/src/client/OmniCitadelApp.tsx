import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  addChronicle,
  addHabit,
  addOath,
  addQuest,
  addTagToOmniNote,
  advanceOnboardingStage,
  alchemizeSparkToCard,
  archiveSpark,
  buildIcsFromQuests,
  buildNotionMarkdown,
  captureSpark,
  checkCloudConnection,
  checkinHabit,
  completeAllOnboarding,
  completePomodoro,
  computeLevelInfo,
  computeRuneResonance,
  computeSpriteEvolution,
  createCustomWorldview,
  deleteOmniNote,
  deliverQuest,
  forgeCustomRune,
  getAllRunes,
  getRuneConfig,
  getSoundEnabled,
  getTodayKey,
  hydrateRpgFromCloud,
  invokeRuneIntegration,
  loadRpgState,
  performDailyCheckin,
  playHarmonicChime,
  promoteSparkToQuest,
  pullGachaPack,
  pushRpgCloudEvent,
  recordRealization,
  recordTruthLock,
  removeChronicle,
  removeHabit,
  removeQuest,
  removeTagFromOmniNote,
  resolveWorldview,
  runSpriteAutoOrganize,
  saveOmniNote,
  saveRpgState,
  sealDelayQuest,
  setSoundEnabled,
  shareOathToCommunity,
  socketAllCanonicalRunes,
  socketRune,
  synthesizeElementCard,
  toggleQuestStep,
  trainSkill,
  transitionOath,
  unsocketRune,
  updateRuneConfig,
  upgradeBuilding,
  useSilverCaneUnseal,
  type OathStatus,
  type OathType,
  type RpgAppState,
} from './rpgStore';
import type { ExNihiloKernelReport } from './omniCoreKernel';
import {
  getArtifactById,
  getEnvCardById,
  getStrategyCardById,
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
  MANA_MAX_CAP,
  playStrategyCardInEncounter,
  recoverDualEnergies,
  rollbackProcrastinatedQuest,
  selectDualFusionPreset,
  setRuneOverload,
  shiftQuestSlot,
  summonOmniCardWithCrystals,
  toggleSideboardMode,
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
import { IdleDomainsCard } from './citadel/IdleDomainsCard';
import {
  OmniIconButton,
  OmniSvgIcon,
  subscribeOpenIconGuide,
  type OmniIconName,
} from './citadel/OmniIcons';
import type { CommandItem } from './citadel/CommandPalette';
import type { ChronicleSubTab } from './citadel/ChronicleTab';
import type { VaultSubTab } from './citadel/VaultTab';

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

let kernelModulePromise: Promise<typeof import('./omniCoreKernel')> | null = null;
function loadExNihiloKernel() {
  if (!kernelModulePromise) {
    kernelModulePromise = import('./omniCoreKernel');
  }
  return kernelModulePromise;
}

const MAX_BACKUP_BYTES = 2 * 1024 * 1024;

type CitadelTab = 'hub' | 'quests' | 'oaths' | 'chronicle' | 'seals';

interface OmniCitadelAppProps {
  readonly onSwitchToWorkbench?: () => void;
}

export function OmniCitadelApp({ onSwitchToWorkbench }: OmniCitadelAppProps) {
  const [state, setState] = useState<RpgAppState>(() => loadRpgState());
  const [locale, setLocaleState] = useState<CitadelLocale>(() => getCitadelLocale());
  const [soundOn, setSoundOnState] = useState<boolean>(() => getSoundEnabled());
  const [tab, setTab] = useState<CitadelTab>('hub');
  const [vaultSubTab, setVaultSubTab] = useState<VaultSubTab>('runes');
  const [chronicleSubTab, setChronicleSubTab] = useState<ChronicleSubTab>('omninote');
  const [deckLens, setDeckLens] = useState<DeckLens>('sprite');
  const [mobileDeckOpen, setMobileDeckOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [iconGuideOpen, setIconGuideOpen] = useState(false);
  const [guideHighlightIcon, setGuideHighlightIcon] = useState<OmniIconName | null>(null);
  const [equipModalSlot, setEquipModalSlot] = useState<ArtifactEquipSlot | null>(null);
  const [playmatView, setPlaymatView] = useState(false);
  const [battleCardOpen, setBattleCardOpen] = useState(false);
  const [starChartOpen, setStarChartOpen] = useState(false);
  const [toolbarMoreOpen, setToolbarMoreOpen] = useState(false);
  const [cloudHubOpen, setCloudHubOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingTargetStage, setOnboardingTargetStage] = useState<number | undefined>(undefined);

  const tabOrder: readonly CitadelTab[] = ['hub', 'quests', 'oaths', 'chronicle', 'seals'];
  const citadelSwipeHandlers = useSwipeNav({
    disabled: Boolean(
      cmdOpen || iconGuideOpen || battleCardOpen || starChartOpen || cloudHubOpen || onboardingOpen || state.active_encounter
    ),
    onSwipeLeft: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx >= 0 && idx < tabOrder.length - 1) {
        setTab(tabOrder[idx + 1]!);
        playHarmonicChime(587, 0.08);
      }
    },
    onSwipeRight: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx > 0) {
        setTab(tabOrder[idx - 1]!);
        playHarmonicChime(523, 0.08);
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
  const [cloudReady, setCloudReady] = useState(false);
  const [lastPulled, setLastPulled] = useState<readonly CatalogItem[]>([]);
  const [kernelReport, setKernelReport] = useState<ExNihiloKernelReport | null>(null);
  const prevMerkleRef = useRef<ExNihiloKernelReport['snapshot'] | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const wv = useMemo(() => resolveWorldview(state), [state.worldviewId, state.customWorldviews]);
  const currentForm = wv.forms[state.formIdx] ?? wv.forms[0]!;
  const levelInfo = useMemo(() => computeLevelInfo(state.xp, wv), [state.xp, wv]);
  const spriteEvo = useMemo(() => computeSpriteEvolution(state.spriteXp), [state.spriteXp]);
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
  }, [state, isLayoutLocked]);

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
      return res.state;
    });
  }, [showToast]);

  // 全域快捷鍵：⌘K / Ctrl+K 指令面板、Alt+1~5 分頁、Alt+N 萬能筆記、Alt+R 異界符文、Alt+C 校準、Alt+F 形態、Alt+L 鎖定
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
        return;
      }
      if (!e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === '1') { e.preventDefault(); setTab('hub'); }
      else if (key === '2') { e.preventDefault(); setTab('quests'); }
      else if (key === '3') { e.preventDefault(); setTab('oaths'); }
      else if (key === '4') { e.preventDefault(); setTab('chronicle'); }
      else if (key === '5') { e.preventDefault(); setTab('seals'); }
      else if (key === 'n') { e.preventDefault(); openChronicle('omninote'); }
      else if (key === 'r') { e.preventDefault(); openVault('runes'); }
      else if (key === 'c') { e.preventDefault(); handleDailyCheckin(); }
      else if (key === 'f') { e.preventDefault(); cycleForm(); }
      else if (key === 'l') { e.preventDefault(); setIsLayoutLocked((v) => !v); }
      else if (key === 'i') { e.preventDefault(); setGuideHighlightIcon(null); setIconGuideOpen(true); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDailyCheckin, cycleForm, openVault, openChronicle]);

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

  const handleAddHabit = (name: string) => {
    setState((prev) => addHabit(prev, name));
    playHarmonicChime(587, 0.16);
    showToast(`✦ 已新增${wv.vocab.habits}：【${name}】`);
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

  const handleShareOath = (oathId: string) => {
    const target = state.oaths.find((o) => o.id === oathId);
    setState((prev) => shareOathToCommunity(prev, oathId));
    playHarmonicChime(660, 0.2);
    showToast('✦ 已公開分享至「維度見證」板');
    if (target) {
      void pushRpgCloudEvent('/api/rpg/community/share', {
        commitmentId: target.cloudId ?? null,
        title: target.text,
        type: target.type,
        witnessName: target.witnessName,
      });
    }
  };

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
    void pushRpgCloudEvent('/api/rpg/memories', {
      title: res.note.title,
      content: `${res.note.summary}\n${res.note.snippets.join('\n')}`,
      tags: res.note.tags,
    });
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
      spriteXp: prev.spriteXp + 15,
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
    void pushRpgCloudEvent('/api/rpg/sprite/realize', { insight: text });
  };

  const handleSpriteAsked = useCallback(() => {
    setState((prev) => ({ ...prev, spriteXp: prev.spriteXp + 5 }));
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

  const handleTruthLock = () => {
    void loadExNihiloKernel().then(({ runExNihiloKernelAudit }) =>
      runExNihiloKernelAudit(state, {
        isLayoutLocked,
        prevSnapshot: prevMerkleRef.current,
        persistToIndexedDb: true,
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
  };

  const handleAutoOrganize = () => {
    void loadExNihiloKernel().then(({ runExNihiloKernelAudit }) =>
      runExNihiloKernelAudit(state, {
        isLayoutLocked,
        prevSnapshot: prevMerkleRef.current,
        persistToIndexedDb: true,
      }).then((report) => {
        prevMerkleRef.current = report.snapshot;
        setKernelReport(report);
        const res = runSpriteAutoOrganize(state, report.snapshot.rootHash);
        setState(res.state);
        playHarmonicChime(528, 0.22);
        window.setTimeout(() => playHarmonicChime(792, 0.28), 90);
        showToast(
          `✨ 萬能精靈巡檢完畢：歸檔 ${res.archivedCount} 筆過期靈感、破緘 ${res.unsealedCount} 封、AOT ${report.validatedCount} 實體校驗通過 (+15 精靈共鳴)`
        );
      })
    );
  };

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
    chronicle: [
      'OMNI-NOTE · SECOND BRAIN',
      locale === 'en' ? tc('navBrain', locale) : `萬能智庫・${wv.vocab.chronicle}`,
    ],
    seals: ['OTHERWORLD RUNES & ARCHIVE', locale === 'en' ? tc('navVault', locale) : wv.vocab.seals],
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
    setEquipModalSlot(null);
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

  const handleAdvanceOnboardingStage = (nextStage: number) => {
    const res = advanceOnboardingStage(state, nextStage);
    setState(res.state);
    if (res.newlyAdvanced) {
      playHarmonicChime(784, 0.24);
      if (res.completedAll) {
        triggerBurst('👑 新手啟程全解鎖 +50❖ +15✪');
        showToast('👑 恭喜完成 6 幕新藝術漫畫啟程！已解鎖全系統並領取終章大禮包！');
      } else {
        triggerBurst(`📖 解鎖第 ${nextStage} 幕 +10❖`);
        showToast(`📖 已推進至新手漫畫第 ${nextStage}/6 幕，逐步解鎖新功能並領取碎片獎勵！`);
      }
    }
  };

  const handleCompleteAllOnboarding = () => {
    const next = completeAllOnboarding(state);
    setState(next);
    playHarmonicChime(880, 0.22);
    showToast('✦ 已一鍵解鎖全 6 幕新手導覽功能（隨時可由主堡重溫漫畫劇院）！');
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
    onSpriteAsked: handleSpriteAsked,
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
        run: () => setTab('hub'),
      },
      {
        id: 'go-quests',
        glyph: '📜',
        label: locale === 'en' ? 'Go to 3x5 Tactical Matrix & Quests' : `前往：${wv.vocab.quests}（3×5 戰術矩陣）`,
        hint: 'Alt+2',
        keywords: 'quests tasks habits battlefield 3x5 特急件 戰術 任務 習慣',
        run: () => setTab('quests'),
      },
      {
        id: 'go-oaths',
        glyph: '⚿',
        label: locale === 'en' ? 'Go to Devotion Oaths' : `前往：${wv.vocab.oaths}`,
        hint: 'Alt+3',
        keywords: 'oaths commitments 奉獻契約 承諾',
        run: () => setTab('oaths'),
      },
      {
        id: 'go-omninote',
        glyph: '🧠',
        label: locale === 'en' ? 'Open OmniNote AI Compiler' : '開啟：萬能筆記 OmniNote（第二大腦）',
        hint: 'Alt+N',
        keywords: 'omninote brain note tag ai 萬能筆記 智庫',
        run: () => openChronicle('omninote'),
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
        label: locale === 'en' ? 'Cycle Sprite Form' : '切換精靈四重形態',
        hint: 'Alt+F',
        keywords: 'form sprite theme 形態',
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
    readonly shortcut: string;
  }[] = [
    { key: 'hub', icon: 'icon-nav-hub', label: locale === 'en' ? tc('navHub', locale) : wv.vocab.hub, shortcut: 'Alt+1' },
    { key: 'quests', icon: 'icon-nav-quests', label: locale === 'en' ? tc('navQuests', locale) : wv.vocab.quests, shortcut: 'Alt+2' },
    { key: 'oaths', icon: 'icon-nav-oaths', label: locale === 'en' ? tc('navOaths', locale) : wv.vocab.oaths, shortcut: 'Alt+3' },
    { key: 'chronicle', icon: 'icon-nav-brain', label: tc('navBrain', locale), shortcut: 'Alt+4' },
    { key: 'seals', icon: 'icon-nav-vault', label: locale === 'en' ? tc('navVault', locale) : wv.vocab.seals, shortcut: 'Alt+5' },
  ];

  return (
    <div
      className="citadel-shell px-1.5 sm:px-3 pt-1.5 pb-2"
      data-form={currentForm.id}
      data-playmat={playmatView ? 'true' : 'false'}
    >
      {/* 頂部全域單排極簡快捷列（嚴格單排 flex-nowrap，次要設定收納於 ⋯ 彈層，確保桌機與手機皆永不換行） */}
      <div className="citadel-stage mx-auto mb-1.5 flex items-center justify-between gap-2 px-0.5 flex-nowrap relative z-30">
        <div className="flex items-center gap-1.5 min-w-0 shrink">
          <span className="text-xs sm:text-sm font-bold tracking-wider text-[#ebd49a] truncate">
            ⚿ {locale === 'en' ? tc('appBadge', locale) : `《${wv.name.split('：')[0]}》`}
          </span>
          <span
            className="hidden sm:inline-flex text-[10px] citadel-sans px-2 py-0.5 rounded-full border border-[#c9a14a]/40 text-[#ebd49a]/90 bg-black/30 shrink-0"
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
          className="flex items-center flex-nowrap gap-1.5 citadel-sans shrink-0"
          role="toolbar"
          aria-label={tc('appBadge', locale)}
        >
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
            onClick={() => setCloudHubOpen(true)}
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

          {/* 收納式系統工具彈層（音效／語系／匯出／匯入，保持頂部嚴格單排） */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setToolbarMoreOpen((v) => !v)}
              aria-expanded={toolbarMoreOpen}
              aria-label={locale === 'en' ? 'More Tools' : '更多系統工具'}
              title={locale === 'en' ? 'Sound · Language · Backup' : '音效・語系・匯出與還原'}
              className={`citadel-toolbar-icon ${toolbarMoreOpen ? 'citadel-toolbar-icon-active' : ''}`}
            >
              <span className="text-sm font-bold leading-none">⋯</span>
            </button>
            {toolbarMoreOpen && (
              <div
                role="menu"
                className="absolute right-0 top-12 z-50 w-48 rounded-xl border border-[#c9a14a]/50 bg-[#1a1610]/95 backdrop-blur-xl p-1.5 shadow-2xl space-y-1 text-xs text-[#f6f0e2]"
              >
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
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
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

              {/* Row 2：純圖示微資源單排條（flex-nowrap 絕不換行，最大化主內容空間） */}
              <div className="flex items-center justify-between gap-1 flex-nowrap overflow-x-auto no-scrollbar text-[10px] citadel-sans font-bold">
                <div className="flex items-center gap-1 flex-nowrap shrink-0 tabular-nums">
                  <span
                    className="px-1.5 py-0.5 rounded-full border border-cyan-500/70 bg-cyan-50 text-cyan-900"
                    title={`元素水晶 ${state.elementalCrystals}/${CRYSTAL_MAX_CAP}（在線 2× 回復：${energyNextSec}s）`}
                  >
                    💎{state.elementalCrystals}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded-full border border-indigo-400/70 bg-indigo-50 text-indigo-900"
                    title={`精靈法力 ${state.spriteMana}/${MANA_MAX_CAP}（施放星盤主動技）`}
                  >
                    🔷{state.spriteMana}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded-full border border-amber-400/70 bg-amber-50 text-amber-900"
                    title="萬能元素碎片（主神供養＆血誓）"
                  >
                    ✨{state.omniElementShards}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded-full border border-violet-400/70 bg-violet-50 text-violet-900"
                    title="星盤碎片（點亮 60 技能星盤）"
                  >
                    🌠{state.starChartShards}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded-full border border-[var(--border-line)] bg-[#fffdf7] text-[var(--gold-dark)]"
                    title={`星輝 ${state.starlight}/9`}
                  >
                    ✦{state.starlight}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded-full border border-[var(--border-line)] bg-[#fffdf7] text-purple-800"
                    title={`魂能 ${state.soulEnergy}/9`}
                  >
                    ◈{state.soulEnergy}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full border ${
                      domainSync.isSynchronized4
                        ? 'border-[var(--accent)] bg-[rgba(0,168,198,0.14)] text-[var(--accent-dark)]'
                        : 'border-[var(--border-line)] bg-[#fffdf7] text-[var(--ink-muted)]'
                    }`}
                    title={`四神域同調 ${domainSync.count}/4`}
                  >
                    🗺{domainSync.count}
                  </span>
                  {maatBalance.balanced && (
                    <span
                      className="px-1.5 py-0.5 rounded-full border border-emerald-600 bg-emerald-50 text-emerald-800"
                      title="天秤均衡已達成"
                    >
                      ⚖
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 flex-nowrap shrink-0">
                  <button
                    type="button"
                    onClick={() => setStarChartOpen(true)}
                    className="px-1.5 py-0.5 rounded-full border border-[var(--gold-dark)] bg-[#fffdf7] text-[var(--gold-dark)] cursor-pointer hover:brightness-95"
                    title={`英雄星盤：荷米斯${activeAllyFaction ? `＋${activeAllyFaction.shortName}` : ''}`}
                    aria-label="開啟英雄星盤"
                  >
                    🌌{activeAllyFaction ? activeAllyFaction.glyph : ''}
                  </button>
                  <button
                    type="button"
                    onClick={handleCycleDifficultyMode}
                    className="px-1.5 py-0.5 rounded-full border border-rose-400 bg-rose-50 text-rose-900 cursor-pointer hover:brightness-95"
                    title={`${difficultyDef.name} (${difficultyDef.rewardMult}×)：${difficultyDef.desc}`}
                    aria-label="切換難易度"
                  >
                    {difficultyDef.glyph}
                  </button>
                </div>
              </div>
            </header>

            <main className="citadel-scroll" {...citadelSwipeHandlers}>
              {/* 1. 主堡中樞 (Hub — 緊湊新藝術首屏資訊架構) */}
              {tab === 'hub' && (
                <div className="citadel-fade space-y-2.5">
                  {/* 新藝術漫畫新手逐步解鎖橫幅（未完成顯著引導；完成後縮為精巧漫畫劇院入口） */}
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
                            📖 新藝術漫畫新手啟程（第 {state.onboardingStage ?? 1}/6 幕・逐步解鎖）
                          </div>
                          <div className="text-[10px] citadel-sans text-[#5e4d33] truncate">
                            點此展開漫畫分鏡，認識 2×2 四象限與五大英雄並領碎片禮包！
                          </div>
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-[#c9a14a] text-white text-[10px] citadel-sans font-bold shrink-0">
                        開演 ›
                      </span>
                    </button>
                  ) : null}

                  {/* 新藝術英雄銘牌（官方荷米斯漫畫頭像 + 等級進度 + 五大 RPG 素質 STR/VIT/INT/WIS/LUK + 每日校準） */}
                  <div className="citadel-hero-plaque space-y-2">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={cycleForm}
                        className="citadel-avatar-ring !w-[68px] !h-[68px] shrink-0 overflow-hidden !p-0.5 relative"
                        title={locale === 'en' ? 'Cycle Sprite Form (Alt+F)' : '點擊切換四重形態 (Alt+F)'}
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
                              【{state.equippedTitle}】· {spriteEvo.stageGlyph} Lv.{spriteEvo.level}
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

                    {/* 主角荷米斯五大 RPG 素質條（STR/VIT/INT/WIS/LUK，依完成任務種類自動提升並解鎖星盤） */}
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

                  {/* 四神域維度同調星盤（點擊直達 3×5 戰術矩陣） */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {domainSync.items.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setTab('quests')}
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

                  {/* v8.0 今日戰場環境效果 ＋ 策略破局手牌（箔光微互動） */}
                  <div className="citadel-panel space-y-2 border-[var(--accent)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--gold-dark)]">
                        🃏 今日策略破局手牌（{state.daily_draw.hand_card_ids.filter((id) => !state.daily_draw.used_cards.includes(id)).length}/{state.daily_draw.hand_card_ids.length}）
                      </span>
                      <button
                        type="button"
                        onClick={() => setTab('quests')}
                        className="text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer hover:underline"
                      >
                        前往 2×2 四象限 ›
                      </button>
                    </div>
                    <div className="text-[10.5px] citadel-sans text-[var(--ink)] bg-[rgba(0,168,198,0.07)] rounded-lg px-2 py-1.5 leading-snug">
                      <div>
                        <strong className="text-[var(--accent-dark)]">✦ 增益：</strong>
                        {envCard.buffNote}
                      </div>
                      <div className="text-[var(--ink-muted)] mt-0.5">
                        <strong>◈ 難度：</strong>
                        {envCard.difficultyNote}
                      </div>
                    </div>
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
                          <button
                            key={cid}
                            type="button"
                            onClick={() => showToast(`${card.glyph} ${card.name}：${card.realityEffectDesc}`)}
                            className={`rounded-lg border p-1.5 text-center cursor-pointer ${
                              used
                                ? 'opacity-40 grayscale border-[var(--border-line)] bg-[#ece2cc]'
                                : 'tcg-foil-card border-[var(--gold-dark)] bg-gradient-to-b from-[#fffdf8] to-[#efe3c4]'
                            }`}
                          >
                            <div className="text-sm leading-none">{card.glyph}</div>
                            <div className="text-[9.5px] citadel-sans font-bold text-[var(--ink)] mt-1 line-clamp-1">
                              {card.name.split('·')[0]}
                            </div>
                            <div className="text-[8.5px] citadel-sans text-[var(--accent-dark)] mt-0.5 line-clamp-1">
                              {used ? '已使用' : card.realityActionLabel.split('・')[0]}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* v8.0 神器專屬武裝槽（裝備即改寫 App 系統功能） */}
                  <div className="citadel-panel space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--gold-dark)]">
                        ⚔️ 神器專屬武裝槽（改變軟體功能）
                      </span>
                      <button
                        type="button"
                        onClick={() => openVault('codex')}
                        className="text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)] cursor-pointer hover:underline"
                      >
                        124圖鑑・神器庫 ›
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEquipModalSlot('weapon')}
                        className={`tcg-foil-card rounded-xl border p-2 text-left cursor-pointer ${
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
                      <button
                        type="button"
                        onClick={() => setEquipModalSlot('relic')}
                        className={`tcg-foil-card rounded-xl border p-2 text-left cursor-pointer ${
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
                    </div>
                    <div className="text-[10px] citadel-sans text-[var(--accent-dark)]">
                      {equippedWeapon || equippedRelic
                        ? `已生效：${equippedWeapon ? `【${equippedWeapon.systemEffectTitle}】` : ''}${equippedRelic ? `【${equippedRelic.systemEffectTitle}】` : ''}`
                        : '點擊任一槽位裝備神器，即刻解鎖對應自動化功能！'}
                    </div>
                  </div>

                  {/* v9.0 四大神域建設＆被動放置引擎（離線巡航自動產出元素碎片／產能／星輝／魂能） */}
                  <IdleDomainsCard
                    state={state}
                    onCollectBuffer={handleCollectIdleBuffer}
                    onUpgradeDomain={handleUpgradeIdleDomain}
                    onSimulateOffline={handleSimulateOffline}
                  />

                  {/* 雙神合體週期大專案（雙軌每日打卡 → 5日覺醒雙倍結算） */}
                  <div className="citadel-panel space-y-2 border-[var(--gold)] bg-gradient-to-br from-[#fffdf8] to-[#f8efe0]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--gold-dark)] truncate">
                        {fusionPreset.glyph} 雙神合體：{fusionPreset.name}
                      </span>
                      <span className="text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full bg-[#fffdf7] border border-[var(--gold)] text-[var(--accent-dark)] shrink-0 tabular-nums">
                        {state.dualFusion.daysCompleted}/{fusionPreset.targetDays} 日 · 覺醒×{state.dualFusion.awakenedCount}
                      </span>
                    </div>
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

                  {/* DC01-033 萬用加密導航終端：神器解鎖之「晨間預覽雷達」 */}
                  {morningRadar.enabled && (morningRadar.hardest || morningRadar.easiest) && (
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

                  {/* 中樞戰術控制台：符文超載 ＋ 平日/假日備牌 ＋ 時間自動換形 ＋ 戰報卡鑄造 */}
                  <div className="citadel-panel !py-2 space-y-1.5 text-[10.5px] citadel-sans">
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
                        🎴 鑄造 63×88 成就戰報卡
                      </button>
                    </div>
                  </div>

                  {/* 萬能筆記 OmniNote（第二大腦智庫）入口卡 */}
                  <button
                    type="button"
                    onClick={() => openChronicle('omninote')}
                    className="citadel-panel w-full text-left flex justify-between items-center gap-2 cursor-pointer border-[var(--gold)] hover:border-[var(--accent)] transition bg-gradient-to-r from-[#fffdf7] to-[rgba(235,212,154,0.28)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[#f6f0e2] border border-[var(--gold)] flex items-center justify-center text-[var(--gold-dark)] shrink-0">
                        <OmniSvgIcon name="icon-nav-brain" size={20} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-[var(--ink)] truncate">
                          {tc('hubOmniNoteTitle', locale)}
                        </div>
                        <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)] truncate">
                          {tc('hubOmniNoteSub', locale)} ({state.omniNotes.length} {tc('notesCountUnit', locale)})
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] citadel-sans font-bold text-[var(--gold-dark)] shrink-0">
                      {tc('hubOmniNoteCta', locale)}
                    </span>
                  </button>

                  {/* 異界符文系統（APP 串接插槽）專屬入口卡 */}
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

                  {/* 手機版可收合精靈指揮儀抽屜（保持小螢幕空間整潔） */}
                  <div className="lg:hidden pt-1 space-y-2">
                    <button
                      type="button"
                      aria-expanded={mobileDeckOpen}
                      onClick={() => setMobileDeckOpen((v) => !v)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--gold-dark)] bg-gradient-to-r from-[#fffdf7] to-[#efe3c6] flex items-center justify-between gap-2 text-xs font-bold citadel-sans text-[var(--ink)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <OmniSvgIcon name="icon-deck-toggle" size={20} filled={mobileDeckOpen} />
                        <span>
                          {mobileDeckOpen
                            ? tc('mobileDeckCollapse', locale)
                            : tc('mobileDeckExpand', locale)}
                        </span>
                      </span>
                      <span>{mobileDeckOpen ? '▴' : '▾'}</span>
                    </button>
                    {mobileDeckOpen && <CompanionPanel {...sharedCompanionProps} />}
                  </div>
                </div>
              )}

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

              {/* 3. 奉獻契約 */}
              {tab === 'oaths' && (
                <Suspense fallback={tabLoadingFallback}>
                  <OathsTab
                    state={state}
                    onAddOath={handleAddOath}
                    onTransitionOath={handleTransitionOath}
                    onShareOath={handleShareOath}
                    onNeedleBreakAllStyx={handleNeedleBreakAllStyx}
                  />
                </Suspense>
              )}

              {/* 4. 萬能智庫（OmniNote 第二大腦 + 主堡日誌 Chronicle） */}
              {tab === 'chronicle' && (
                <Suspense fallback={tabLoadingFallback}>
                  <ChronicleTab
                    state={state}
                    initialSubTab={chronicleSubTab}
                    isLayoutLocked={isLayoutLocked}
                    onOpenSeals={() => openVault('seals')}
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
                    onCloneQueried={handleSpriteAsked}
                    onShowToast={showToast}
                  />
                </Suspense>
              )}

              {/* 5. 聖典寶庫（異界符文 + 124正典圖鑑與神器 + 48 印記 + 抽卡 + 建設成就） */}
              {tab === 'seals' && (
                <Suspense fallback={tabLoadingFallback}>
                  <VaultTab
                    state={state}
                    initialSubTab={vaultSubTab}
                    isLayoutLocked={isLayoutLocked}
                    lastPulled={lastPulled}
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
            </main>

            {/* 底部五欄極致大空間純 Icon 導覽列（20px SVG，僅選定態顯示微圓點指示，長按/懸停提示名稱） */}
            <nav className="citadel-bottom-nav !py-1" aria-label={tc('appBadge', locale)}>
              {navItems.map(({ key, icon, label, shortcut }) => {
                const isActive = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    title={`${label} (${shortcut})`}
                    className={`citadel-nav-btn !py-0.5 ${isActive ? 'active' : ''}`}
                  >
                    <div className="ico !w-9 !h-9">
                      <OmniSvgIcon name={icon} size={20} filled={isActive} />
                    </div>
                    <span
                      className={`h-1 rounded-full transition-all ${
                        isActive ? 'w-4 bg-[var(--accent)]' : 'w-1 bg-transparent'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* 右欄（桌機顯示）：萬能精靈即時三透鏡指揮儀表板 */}
        <aside className="hidden lg:flex citadel-side-outer" aria-label={tc('commandDeckTitle', locale)}>
          <div className="citadel-side-inner">
            <svg className="citadel-corner citadel-corner-tl" viewBox="0 0 40 40" aria-hidden="true">
              <path d="M2,38 Q6,6 38,2 M2,26 Q14,14 26,2" fill="none" stroke="var(--gold-dark)" strokeWidth="1.5" />
              <circle cx="12" cy="12" r="2.5" fill="var(--accent)" />
            </svg>
            <svg className="citadel-corner citadel-corner-tr" viewBox="0 0 40 40" aria-hidden="true">
              <path d="M2,38 Q6,6 38,2 M2,26 Q14,14 26,2" fill="none" stroke="var(--gold-dark)" strokeWidth="1.5" />
              <circle cx="12" cy="12" r="2.5" fill="var(--accent)" />
            </svg>

            <div className="flex items-center justify-between pb-1.5 border-b border-[var(--border-line)] shrink-0">
              <span className="text-xs font-bold tracking-wider text-[var(--ink)]">
                ✦ {tc('commandDeckTitle', locale)}
              </span>
              <span className="citadel-kicker !tracking-wider">{tc('commandDeckKicker', locale)}</span>
            </div>

            <CompanionPanel {...sharedCompanionProps} />
          </div>
        </aside>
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

      {/* 新藝術漫畫 6 幕逐步解鎖新手導覽劇院 */}
      {onboardingOpen && (
        <Suspense fallback={null}>
          <OnboardingComicModal
            open={onboardingOpen}
            state={state}
            initialStage={onboardingTargetStage}
            onAdvanceStage={handleAdvanceOnboardingStage}
            onCompleteAll={handleCompleteAllOnboarding}
            onJumpTab={(target) => setTab(target)}
            onClose={() => setOnboardingOpen(false)}
          />
        </Suspense>
      )}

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
