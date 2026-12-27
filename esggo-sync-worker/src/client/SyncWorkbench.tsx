import { lazy, Suspense, useMemo, useState, useCallback, useEffect, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { SyncClient } from './syncClient';
import { useSyncByType } from './useSyncByType';
import { usePersonalMetrics } from './usePersonalMetrics';
import { evaluateOmniGennie } from './omniGennie';
import { OmniGennieOrb } from './OmniGennieOrb';
import { buildMerkleSnapshot, canonicalStringify, type MerkleSnapshot } from '../domain/merkle';
import { useSupabaseRealtime, getSupabaseBrowserClient } from './useSupabaseRealtime';
import {
  getCurrentCloudSession,
  subscribeAuthState,
  subscribeOmniCloudRealtime,
} from './supabasePlatform';
import { t, setLocale, getLocale, type Locale } from './i18n';
import { RpgPanel } from './RpgPanel';
import {
  addQuest,
  askGennieCloudOrLocal,
  loadRpgState,
  readRpgBridgeSnapshot,
  saveRpgState,
  type UnifiedBridgeSnapshot,
} from './rpgStore';
import { OmniSvgIcon } from './citadel/OmniIcons';
import { useSwipeNav } from './useSwipeNav';
import {
  MANGA_PROGRESS_STORAGE_KEY,
  type MangaProgress,
  mangaProgressPercent,
  parseMangaProgressMessage,
  readMangaProgress,
} from './mangaProgress';
import type { Immutable, EntityEnvelopeMap, EntityType } from '../domain/registry';

const SupabaseCloudModal = lazy(() =>
  import('./citadel/SupabaseCloudModal').then((m) => ({ default: m.SupabaseCloudModal }))
);

// Chart.js lazy-load to keep initial bundle lean
let ChartModule: typeof import('chart.js') | null = null;
async function loadChart() {
  if (!ChartModule) {
    ChartModule = await import('chart.js');
    ChartModule.Chart.register(...ChartModule.registerables);
  }
  return ChartModule;
}

type WorkbenchTab = 'focus' | 'analytics' | 'vault';
type CaptureMode = 'memory' | 'task' | 'card' | 'comm';
type TaskStatusFilter = 'all' | 'active' | 'done';

export function SyncWorkbench({ onOpenRpg }: { readonly onOpenRpg?: () => void } = {}) {
  const client = useMemo(
    () =>
      new SyncClient({
        baseUrl: 'https://omniesggo-sync-worker.dingjunhong1028.workers.dev',
        region: 'ap-east-1',
        nodeId: 'browser-workbench-01',
        getAccessToken: async () => {
          const supabase = getSupabaseBrowserClient();
          if (!supabase) return null;
          const { data } = await supabase.auth.getSession();
          return data.session?.access_token ?? null;
        },
      }),
    []
  );

  const [cloudUser, setCloudUser] = useState<User | null>(null);

  // 八大統一實體同步 Hooks（共享 BroadcastChannel 與 IndexedDB 離線回退；fallback 依使用者範圍過濾）
  const tasks = useSyncByType(client, 'quest_dispatch', cloudUser?.id);
  const metrics = useSyncByType(client, 'economy_pulse', cloudUser?.id);
  const templates = useSyncByType(client, 'citadel_layout', cloudUser?.id);
  const cards = useSyncByType(client, 'omnicard_tcg', cloudUser?.id);
  const auditLogs = useSyncByType(client, 'karma_truth_log', cloudUser?.id);
  const memories = useSyncByType(client, 'second_brain', cloudUser?.id);
  const comms = useSyncByType(client, 'rune_gennie_signal', cloudUser?.id);
  const evolutions = useSyncByType(client, 'entropy_evolution', cloudUser?.id);

  const [snapshot, setSnapshot] = useState<MerkleSnapshot | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [valence, setValence] = useState(0.2);
  const [isLocked, setIsLocked] = useState(false);
  const [truthHash, setTruthHash] = useState<string | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [locale, setLocaleState] = useState<Locale>(() => getLocale());
  const [view, setView] = useState<'sync' | 'rpg'>('sync');
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('focus');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [cloudHubOpen, setCloudHubOpen] = useState(false);
  const wbTabOrder: readonly WorkbenchTab[] = ['focus', 'analytics', 'vault'];
  const workbenchSwipeHandlers = useSwipeNav({
    disabled: cloudHubOpen,
    // 向右滑 -> 下一頁（右方分頁）；向左滑 -> 上一頁（左方分頁）
    onSwipeRight: () => {
      const idx = wbTabOrder.indexOf(activeTab);
      if (idx >= 0 && idx < wbTabOrder.length - 1) setActiveTab(wbTabOrder[idx + 1]!);
    },
    onSwipeLeft: () => {
      const idx = wbTabOrder.indexOf(activeTab);
      if (idx > 0) setActiveTab(wbTabOrder[idx - 1]!);
    },
  });
  const [onlineDevices, setOnlineDevices] = useState<number>(1);
  const [deviceNames, setDeviceNames] = useState<string[]>([]);

  // 極速統合輸入列狀態（真正綁定 Alt+1 / Alt+2 / Alt+3）
  const [captureMode, setCaptureMode] = useState<CaptureMode>('memory');
  const [captureText, setCaptureText] = useState('');
  const [taskFilter, setTaskFilter] = useState<TaskStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [auditFilter, setAuditFilter] = useState('');
  const [echoOffset, setEchoOffset] = useState(0);

  // 數據分頁自訂新增表單
  const [metricCodeInput, setMetricCodeInput] = useState('');
  const [metricValueInput, setMetricValueInput] = useState('');
  const [templateNameInput, setTemplateNameInput] = useState('');

  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstance = useRef<unknown>(null);
  const toastTimerRef = useRef<number | null>(null);
  const sendPulseRef = useRef<((message: string) => Promise<void>) | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  useEffect(() => {
    let active = true;
    void getCurrentCloudSession().then(({ user }) => {
      if (active) setCloudUser(user);
    });
    const unsub = subscribeAuthState((_session, user) => {
      if (active) setCloudUser(user);
    });
    return () => {
      active = false;
      unsub();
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
      onBroadcastPulse: (payload) => {
        showToast(`📡 [${payload.device}] ${payload.message}`);
      },
    });
    sendPulseRef.current = handle.sendPulse;
    return () => {
      handle.unsubscribe();
      sendPulseRef.current = null;
    };
  }, [cloudUser, showToast]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const errs = [
      tasks.error,
      metrics.error,
      templates.error,
      cards.error,
      auditLogs.error,
      memories.error,
      comms.error,
      evolutions.error,
    ];
    const conflict = errs.find((e) => e?.code === 'CONFLICT');
    if (conflict) setConflictMsg(conflict.message);
  }, [
    tasks.error,
    metrics.error,
    templates.error,
    cards.error,
    auditLogs.error,
    memories.error,
    comms.error,
    evolutions.error,
  ]);

  // Supabase Realtime 跨裝置即時同步
  useSupabaseRealtime('quest_dispatch', () => void tasks.refresh());
  useSupabaseRealtime('economy_pulse', () => void metrics.refresh());
  useSupabaseRealtime('citadel_layout', () => void templates.refresh());
  useSupabaseRealtime('omnicard_tcg', () => void cards.refresh());
  useSupabaseRealtime('karma_truth_log', () => void auditLogs.refresh());
  useSupabaseRealtime('second_brain', () => void memories.refresh());
  useSupabaseRealtime('rune_gennie_signal', () => void comms.refresh());
  useSupabaseRealtime('entropy_evolution', () => void evolutions.refresh());

  // 清理 BroadcastChannel
  useEffect(() => () => client.dispose(), [client]);

  const metricsSummary = usePersonalMetrics(memories.items, tasks.items, auditLogs.items);
  const gennieBriefing = useMemo(
    () => evaluateOmniGennie(memories.items, tasks.items, valence),
    [memories.items, tasks.items, valence]
  );

  const [rpgBridge, setRpgBridge] = useState<UnifiedBridgeSnapshot | null>(() => readRpgBridgeSnapshot());
  const rpgLiveState = useMemo(() => loadRpgState(), [rpgBridge]);
  const [mangaProgress, setMangaProgress] = useState<MangaProgress | null>(() => readMangaProgress());

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel('omnikey-unified-bridge');
    bc.onmessage = (ev) => {
      if (ev.data?.type === 'rpg_snapshot' && ev.data.snapshot) {
        setRpgBridge(ev.data.snapshot as UnifiedBridgeSnapshot);
        return;
      }
      const manga = parseMangaProgressMessage(ev.data);
      if (manga) setMangaProgress(manga);
    };
    return () => bc.close();
  }, []);

  // 跨分頁備援：BroadcastChannel 不可用時仍可透過 storage 事件同步漫畫進度
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === MANGA_PROGRESS_STORAGE_KEY) setMangaProgress(readMangaProgress());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // 全表 Merkle Root 完整性校驗
  const handleVerifyMerkle = useCallback(async () => {
    setVerifying(true);
    try {
      const allRecords = [
        ...tasks.items,
        ...metrics.items,
        ...templates.items,
        ...cards.items,
        ...auditLogs.items,
        ...memories.items,
        ...comms.items,
        ...evolutions.items,
      ] as Immutable<EntityEnvelopeMap[EntityType]>[];
      const snap = await buildMerkleSnapshot<EntityType>(allRecords);
      setSnapshot(snap);
      showToast(
        locale === 'en'
          ? `Merkle Verified: ${snap.rootHash.slice(0, 12)}… (${snap.count} items)`
          : `🛡️ Merkle Root 校驗通過：${snap.rootHash.slice(0, 12)}…（共 ${snap.count} 筆）`
      );
    } finally {
      setVerifying(false);
    }
  }, [
    tasks.items,
    metrics.items,
    templates.items,
    cards.items,
    auditLogs.items,
    memories.items,
    comms.items,
    evolutions.items,
    locale,
    showToast,
  ]);

  const handleGennieAutoOrganize = useCallback(async () => {
    for (const stale of gennieBriefing.staleInboxItems) {
      const preview = String(stale.meta.content ?? stale.id).slice(0, 32);
      await auditLogs.upsert(`audit-auto-${Date.now()}-${stale.id}`, {
        action: 'DELETE',
        targetEntityId: stale.id,
        actorId: 'omni-gennie',
        sourceOrigin: 'omnigennie-auto-organize',
        summary: `萬能精靈自動熵減歸檔：${preview}`,
      });
    }

    await handleVerifyMerkle();

    await auditLogs.upsert(`audit-gennie-${Date.now()}`, {
      action: 'VERIFY',
      targetEntityId: 'personal-workbench',
      actorId: 'omni-gennie',
      sourceOrigin: 'omnigennie-auto-organize',
      summary: `精靈完成巡檢（模式：${gennieBriefing.suggestedAction}，清理 ${gennieBriefing.staleInboxItems.length} 筆碎片）`,
    });
    showToast(
      locale === 'en'
        ? `Auto-organize complete (${gennieBriefing.staleInboxItems.length} archived)`
        : `✨ 精靈巡檢完成，已整理 ${gennieBriefing.staleInboxItems.length} 筆陳舊碎片並更新 Merkle 指紋`
    );
  }, [gennieBriefing, auditLogs, handleVerifyMerkle, locale, showToast]);

  const askOmniGennieAI = useCallback(
    async (prompt: string): Promise<string> => {
      const rpgState = { ...loadRpgState(), valence };
      const res = await askGennieCloudOrLocal(prompt, rpgState);
      return res.reply;
    },
    [valence]
  );

  // 精力效價共振模式
  const energyMode = useMemo(() => {
    if (valence >= 0.4) {
      return {
        label: locale === 'en' ? 'PEAK Sprint' : 'PEAK 高能衝刺',
        tier: 'PEAK' as const,
        badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
        color: 'text-amber-300',
      };
    }
    if (valence <= -0.2) {
      return {
        label: locale === 'en' ? 'ROOT Recovery' : 'ROOT 低耗整理',
        tier: 'ROOT' as const,
        badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
        color: 'text-emerald-300',
      };
    }
    return {
      label: locale === 'en' ? 'CORE Steady' : 'CORE 穩定推進',
      tier: 'CORE' as const,
      badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
      color: 'text-cyan-300',
    };
  }, [valence, locale]);

  // 聚焦極速輸入（供頂部鍵與 Alt+1/2/3 共用）
  const focusCapture = useCallback((mode: CaptureMode) => {
    setActiveTab('focus');
    setCaptureMode(mode);
    window.setTimeout(() => captureInputRef.current?.focus(), 30);
  }, []);

  // 全域快捷鍵 Alt+1/2/3/M/L
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === '1') {
        e.preventDefault();
        focusCapture('memory');
      } else if (e.key === '2') {
        e.preventDefault();
        focusCapture('task');
      } else if (e.key === '3') {
        e.preventDefault();
        focusCapture('card');
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        void handleVerifyMerkle();
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        setIsLocked((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusCapture, handleVerifyMerkle]);

  // 資料切片與篩選
  const inboxItems = useMemo(
    () => memories.items.filter((m) => m.meta.kind === 'episodic'),
    [memories.items]
  );

  const completedTasksCount = useMemo(
    () => tasks.items.filter((item) => item.meta.status === 'done').length,
    [tasks.items]
  );

  const taskCompletionPct = useMemo(
    () => (tasks.items.length > 0 ? Math.round((completedTasksCount / tasks.items.length) * 100) : 0),
    [completedTasksCount, tasks.items.length]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.items.filter((item) => {
      if (taskFilter === 'active' && item.meta.status === 'done') return false;
      if (taskFilter === 'done' && item.meta.status !== 'done') return false;
      if (valence <= -0.2 && taskFilter === 'all' && item.meta.status === 'done') return false;
      if (q && !item.meta.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tasks.items, taskFilter, valence, searchQuery]);

  const recommendedCards = useMemo(() => {
    const peakRarities = new Set(['SSR', 'UR', 'SEC']);
    const coreRarities = new Set(['SR', 'R']);
    const isMatch = (rarity: string) =>
      energyMode.tier === 'PEAK'
        ? peakRarities.has(rarity)
        : energyMode.tier === 'CORE'
          ? coreRarities.has(rarity)
          : rarity === 'C';
    const matched = cards.items.filter((c) => isMatch(c.meta.rarity));
    const rest = cards.items.filter((c) => !isMatch(c.meta.rarity));
    return [...matched, ...rest];
  }, [cards.items, energyMode.tier]);

  const filteredAudits = useMemo(() => {
    const q = auditFilter.trim().toLowerCase();
    if (!q) return auditLogs.items;
    return auditLogs.items.filter((log) =>
      `${log.meta.action} ${log.meta.targetEntityId} ${log.meta.summary ?? ''} ${log.meta.sourceOrigin}`
        .toLowerCase()
        .includes(q)
    );
  }, [auditLogs.items, auditFilter]);

  // 時空回音輪播池
  const temporalEchoPool = useMemo(() => {
    const pool: { source: string; text: string; tag: string }[] = [];
    for (const m of memories.items) {
      if (m.meta.kind !== 'emotion' && m.meta.content) {
        pool.push({
          source: locale === 'en' ? 'Past Memory' : '記憶琥珀',
          text: String(m.meta.content),
          tag: String(m.meta.kind),
        });
      }
    }
    for (const c of cards.items) {
      pool.push({
        source: locale === 'en' ? `${c.meta.rarity} Card` : `${c.meta.rarity} 原則卡`,
        text: String(c.meta.cardName),
        tag: c.meta.rarity,
      });
    }
    if (pool.length === 0) {
      pool.push({
        source: locale === 'en' ? 'Origin Axiom' : '始源箴言',
        text:
          locale === 'en'
            ? 'Capture fleeting sparks fast, alchemize into tasks or cards, and seal truth with SHA-256.'
            : '以極速捕捉收集靈感，以熵減煉金轉化行動，以 SHA-256 真相鎖見證每一次聚焦。',
        tag: 'ROOT',
      });
    }
    return pool;
  }, [memories.items, cards.items, locale]);

  const temporalEcho = temporalEchoPool[echoOffset % temporalEchoPool.length]!;

  // 統一極速輸入送出
  const handleQuickSubmit = async () => {
    const clean = captureText.trim();
    if (!clean || isLocked) return;

    if (captureMode === 'memory') {
      await memories.upsert(`mem-${Date.now()}`, {
        kind: 'episodic',
        content: clean,
        tags: ['quick-capture', energyMode.tier.toLowerCase()],
        importance: 0.75,
      });
      showToast(locale === 'en' ? `Spark captured: ${clean}` : `💡 已捕捉靈感至煉金爐：${clean}`);
    } else if (captureMode === 'task') {
      await tasks.upsert(`task-${Date.now()}`, {
        title: clean,
        status: 'todo',
      });
      showToast(locale === 'en' ? `Task created: ${clean}` : `✅ 已建立工作任務：${clean}`);
    } else if (captureMode === 'card') {
      await cards.upsert(`card-${Date.now()}`, {
        cardCode: `WB-${String(cards.items.length + 1).padStart(3, '0')}`,
        cardName: clean,
        expansion: 'WB',
        rarity: energyMode.tier === 'PEAK' ? 'SSR' : energyMode.tier === 'CORE' ? 'SR' : 'C',
        faction: '光輝陣營',
        manaCost: energyMode.tier === 'PEAK' ? 3 : energyMode.tier === 'CORE' ? 2 : 1,
        summonSource: 'alchemy',
      });
      showToast(locale === 'en' ? `Card forged: ${clean}` : `🃏 已鍛造 ${energyMode.tier} 知識卡：${clean}`);
    } else {
      await comms.upsert(`comm-${Date.now()}`, {
        channel: 'outbound',
        content: clean,
        language: locale,
        status: 'draft',
      });
      showToast(locale === 'en' ? `Draft saved: ${clean}` : `✉️ 已存入溝通草稿箱：${clean}`);
    }
    setCaptureText('');
  };

  // 切換任務狀態 (todo <-> done)
  const handleToggleTaskStatus = async (task: (typeof tasks.items)[number]) => {
    if (isLocked) return;
    const nextStatus = task.meta.status === 'done' ? 'todo' : 'done';
    await tasks.upsert(task.id, {
      ...task.meta,
      status: nextStatus,
    });
    showToast(
      nextStatus === 'done'
        ? locale === 'en'
          ? `Completed: ${task.meta.title}`
          : `✅ 已完成任務：${task.meta.title}`
        : locale === 'en'
          ? `Reopened: ${task.meta.title}`
          : `↩️ 已重啟任務：${task.meta.title}`
    );
  };

  // 雙向互通：將工作台任務推送至萬能精靈 RPG 3×5 戰術矩陣
  const handleSendTaskToRpg = (title: string) => {
    const cur = loadRpgState();
    const res = addQuest(cur, {
      title,
      description: '由 JunAiKey 個人工作生產台同步派發',
      xp: 45,
      deliverNow: false,
    });
    saveRpgState(res.state);
    setRpgBridge(readRpgBridgeSnapshot());
    showToast(
      locale === 'en'
        ? `Sent "${title}" to OmniCitadel RPG Quests!`
        : `⚿ 已同步派發【${title}】至萬能精靈 RPG 3×5 戰術矩陣！`
    );
  };

  // 真相鎖（SHA-256 封印）
  const handleTruthLock = async () => {
    if (isLocked) return;
    const activeIds = tasks.items.filter((i) => i.meta.status !== 'done').map((i) => i.id);
    const payload = canonicalStringify({
      tasks: activeIds,
      mode: energyMode.tier,
      ts: Date.now(),
    });
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
    const hashHex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    setTruthHash(hashHex);
    await auditLogs.upsert(`truth-${Date.now()}`, {
      action: 'VERIFY',
      targetEntityId: 'personal-workbench',
      actorId: 'personal-workbench',
      sourceOrigin: 'truth-lock-sha256',
      summary: `Hash Lock 封印 [${energyMode.tier}]：${hashHex.slice(0, 16)}…`,
    });
    showToast(`🔐 SHA-256 真相鎖已封印：${hashHex.slice(0, 12)}…`);
  };

  // 熵減煉金爐三大流轉動作
  const handlePromoteToTask = async (mem: (typeof inboxItems)[number]) => {
    const title = String(mem.meta.content ?? '').slice(0, 36);
    await tasks.upsert(`task-${Date.now()}`, { title, status: 'todo' });
    await auditLogs.upsert(`audit-${Date.now()}`, {
      action: 'UPDATE',
      targetEntityId: mem.id,
      actorId: 'personal-workbench',
      sourceOrigin: 'entropy-alchemy-forge',
      summary: `收件匣轉任務：${title}`,
    });
    showToast(`⚡ 已轉化為任務：${title}`);
  };

  const handlePromoteToCard = async (mem: (typeof inboxItems)[number]) => {
    const title = String(mem.meta.content ?? '').slice(0, 24);
    await cards.upsert(`card-${Date.now()}`, {
      cardCode: `WB-${String(cards.items.length + 1).padStart(3, '0')}`,
      cardName: title,
      expansion: 'WB',
      rarity: energyMode.tier === 'PEAK' ? 'SSR' : energyMode.tier === 'CORE' ? 'SR' : 'C',
      faction: '光輝陣營',
      manaCost: energyMode.tier === 'PEAK' ? 3 : energyMode.tier === 'CORE' ? 2 : 1,
      summonSource: 'alchemy',
    });
    await auditLogs.upsert(`audit-${Date.now()}`, {
      action: 'CREATE',
      targetEntityId: mem.id,
      actorId: 'personal-workbench',
      sourceOrigin: 'entropy-alchemy-forge',
      summary: `煉金晉升為 ${energyMode.tier} 卡牌：${title}`,
    });
    showToast(`🃏 已煉成為 ${energyMode.tier} 知識卡：${title}`);
  };

  const handleArchiveMemory = async (mem: (typeof inboxItems)[number]) => {
    const title = String(mem.meta.content ?? '').slice(0, 30);
    await auditLogs.upsert(`audit-${Date.now()}`, {
      action: 'DELETE',
      targetEntityId: mem.id,
      actorId: 'personal-workbench',
      sourceOrigin: 'entropy-alchemy-forge',
      summary: `熵減歸檔：${title}`,
    });
    showToast(`📦 已熵減歸檔留痕：${title}`);
  };

  // 數據分析分頁 Chart.js（僅在 analytics 分頁渲染時啟動，節省記憶體與首屏效能）
  useEffect(() => {
    if (activeTab !== 'analytics' || !chartRef.current) return;
    let cancelled = false;
    loadChart().then((mod) => {
      if (cancelled || !chartRef.current) return;
      if (chartInstance.current && typeof (chartInstance.current as { destroy: () => void }).destroy === 'function') {
        (chartInstance.current as { destroy: () => void }).destroy();
      }
      const ctx = chartRef.current.getContext('2d');
      if (!ctx) return;
      chartInstance.current = new mod.Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['任務', 'ESG指標', '空間範本', '知識卡', '稽核軌跡', '記憶靈感', '溝通草稿', '進化週報'],
          datasets: [
            {
              label: locale === 'en' ? 'Entities' : '實體數量',
              data: [
                tasks.items.length,
                metrics.items.length,
                templates.items.length,
                cards.items.length,
                auditLogs.items.length,
                memories.items.length,
                comms.items.length,
                evolutions.items.length,
              ],
              borderRadius: 6,
              backgroundColor: [
                '#38bdf8',
                '#34d399',
                '#fbbf24',
                '#d4af37',
                '#2dd4bf',
                '#a78bfa',
                '#fb7185',
                '#f97316',
              ],
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: '#94a3b8', font: { size: 11 } }, grid: { display: false } },
            y: {
              beginAtZero: true,
              ticks: { stepSize: 1, color: '#94a3b8' },
              grid: { color: 'rgba(148,163,184,0.12)' },
            },
          },
        },
      });
    });
    return () => {
      cancelled = true;
      if (chartInstance.current && typeof (chartInstance.current as { destroy: () => void }).destroy === 'function') {
        (chartInstance.current as { destroy: () => void }).destroy();
        chartInstance.current = null;
      }
    };
  }, [
    activeTab,
    locale,
    tasks.items.length,
    metrics.items.length,
    templates.items.length,
    cards.items.length,
    auditLogs.items.length,
    memories.items.length,
    comms.items.length,
    evolutions.items.length,
  ]);

  // 100% 前端可用匯出引擎（離線與 GitHub Pages 皆保證成功）
  const handleExportFormat = (fmt: 'json' | 'md' | 'csv' | 'png' | 'pdf') => {
    setExportMenuOpen(false);
    if (fmt === 'pdf') {
      window.print();
      return;
    }
    if (fmt === 'png') {
      if (chartRef.current) {
        const a = document.createElement('a');
        a.href = chartRef.current.toDataURL('image/png');
        a.download = `junaikey-analytics-${new Date().toISOString().slice(0, 10)}.png`;
        a.click();
        showToast('🖼️ 已下載實體統計圖表 PNG');
      } else {
        setActiveTab('analytics');
        showToast('📊 已切換至數據分析分頁，請再按一次下載圖表 PNG');
      }
      return;
    }

    const stamp = new Date().toISOString().slice(0, 10);
    let content = '';
    let mime = 'application/json;charset=utf-8';

    if (fmt === 'json') {
      content = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          merkleRoot: snapshot?.rootHash ?? null,
          truthHash,
          rpgBridge,
          entities: {
            tasks: tasks.items,
            memories: memories.items,
            cards: cards.items,
            metrics: metrics.items,
            templates: templates.items,
            comms: comms.items,
            evolutions: evolutions.items,
            auditLogs: auditLogs.items,
          },
        },
        null,
        2
      );
    } else if (fmt === 'md') {
      mime = 'text/markdown;charset=utf-8';
      const lines = [
        `# JunAiKey 個人工作生產台快照（${stamp}）`,
        '',
        `- Merkle Root: \`${snapshot?.rootHash ?? '未校驗'}\``,
        `- 本週完成任務：${metricsSummary.completedThisWeek} 項｜煉金卡牌：${metricsSummary.alchemyCount} 張`,
        `- 精力效價：${energyMode.label} (${valence.toFixed(1)})`,
        '',
        '## 任務清單',
        ...tasks.items.map((x) => `- [${x.meta.status === 'done' ? 'x' : ' '}] ${x.meta.title}`),
        '',
        '## 知識與技能卡牌',
        ...cards.items.map((c) => `- **[${c.meta.rarity}]** ${c.meta.cardName} (Cost ${c.meta.manaCost})`),
      ];
      content = lines.join('\n');
    } else {
      mime = 'text/csv;charset=utf-8';
      const rows = [
        ['entityType', 'id', 'titleOrContent', 'statusOrTier', 'timestamp'],
        ...tasks.items.map((x) => ['task', x.id, x.meta.title, x.meta.status, String(x.timestamp)]),
        ...cards.items.map((c) => ['tcg_card', c.id, c.meta.cardName, c.meta.rarity, String(c.timestamp)]),
        ...memories.items.map((m) => ['omni_memory', m.id, String(m.meta.content ?? ''), m.meta.kind, String(m.timestamp)]),
      ];
      content = rows
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `junaikey-workbench-${stamp}.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`📥 已匯出 ${fmt.toUpperCase()} 工作台報告`);
  };

  if (view === 'rpg') {
    return <RpgPanel onSwitchToWorkbench={() => setView('sync')} />;
  }

  const totalEntityCount =
    tasks.items.length +
    metrics.items.length +
    templates.items.length +
    cards.items.length +
    auditLogs.items.length +
    memories.items.length +
    comms.items.length +
    evolutions.items.length;

  return (
    <div
      className="min-h-screen bg-[#0a0f18] bg-[radial-gradient(circle_at_top,#152238_0%,#0a0f18_58%)] text-slate-100 pb-10"
      role="main"
      aria-label={t('app.title')}
    >
      {/* ====================================================================
          一、頂部單排極簡主控快捷列（嚴格單排 flex-nowrap，絕不換行！）
         ==================================================================== */}
      <header className="sticky top-0 z-40 border-b border-[#d4af37]/25 bg-[#0a0f18]/90 backdrop-blur-xl">
        <div className="max-w-[1520px] mx-auto px-2.5 sm:px-4 h-12 flex items-center justify-between gap-2 flex-nowrap">
          {/* 左側品牌與連線狀態 */}
          <div className="flex items-center gap-2 min-w-0 shrink">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#d4af37] to-[#9b7326] text-slate-950 font-black flex items-center justify-center text-xs shrink-0 shadow">
              ⚿
            </span>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-bold text-[#ebd49a] tracking-wide truncate">
                {locale === 'en' ? 'JunAiKey Workbench' : 'JunAiKey 工作台'}
              </h1>
              <div className="hidden md:flex items-center gap-1.5 text-[10px] text-slate-400">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>{totalEntityCount}</span>
                {snapshot && (
                  <span className="text-emerald-300 font-mono">
                    · {snapshot.rootHash.slice(0, 8)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 右側單排快捷鍵列（嚴格 flex-nowrap，手機桌機皆保持一排） */}
          <nav
            aria-label="Workbench Single-Row Shortcuts"
            className="flex items-center flex-nowrap gap-1.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => focusCapture('memory')}
              title={locale === 'en' ? 'Quick Capture (Alt+1)' : '極速捕捉 (Alt+1)'}
              aria-label={locale === 'en' ? 'Quick Capture' : '極速捕捉'}
              className="citadel-toolbar-icon !min-w-[36px] !min-h-[36px]"
            >
              <OmniSvgIcon name="icon-spark-capture" size={18} />
            </button>

            <button
              type="button"
              onClick={() => void handleVerifyMerkle()}
              disabled={verifying}
              title={locale === 'en' ? 'Verify Merkle Root (Alt+M)' : '校驗 Merkle Root (Alt+M)'}
              aria-label={t('merkle.verify')}
              className={`citadel-toolbar-icon !min-w-[36px] !min-h-[36px] ${snapshot ? '!border-emerald-400/60 !text-emerald-200' : ''}`}
            >
              <OmniSvgIcon name="icon-kernel-lock" size={18} spinning={verifying} />
            </button>

            <button
              type="button"
              onClick={() => setIsLocked((prev) => !prev)}
              aria-pressed={isLocked}
              title={isLocked ? t('unlock') : t('lock')}
              aria-label={isLocked ? t('unlock') : t('lock')}
              className={`citadel-toolbar-icon !min-w-[36px] !min-h-[36px] ${isLocked ? 'citadel-toolbar-icon-active' : ''}`}
            >
              <OmniSvgIcon name="icon-layout-lock" size={18} filled={isLocked} />
            </button>

            {/* 匯出下拉選單（不佔橫向寬度） */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                aria-expanded={exportMenuOpen}
                aria-label={t('export')}
                title={locale === 'en' ? 'Export Data (JSON/MD/CSV/PNG/PDF)' : '匯出報告（JSON/MD/CSV/PNG/PDF）'}
                className={`citadel-toolbar-icon !min-w-[36px] !min-h-[36px] ${exportMenuOpen ? 'citadel-toolbar-icon-active' : ''}`}
              >
                <OmniSvgIcon name="icon-backup-export" size={18} />
              </button>
              {exportMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-11 z-50 w-44 rounded-xl border border-[#d4af37]/40 bg-[#0f172a]/95 backdrop-blur-xl p-1.5 shadow-2xl space-y-1 text-xs"
                >
                  {(
                    [
                      ['json', '📦 JSON 完整快照'],
                      ['md', '📝 Markdown 週報'],
                      ['csv', '📊 CSV 表格資料'],
                      ['png', '🖼️ 實體統計圖 PNG'],
                      ['pdf', '🖨️ 列印 / 存為 PDF'],
                    ] as const
                  ).map(([fmt, label]) => (
                    <button
                      key={fmt}
                      type="button"
                      role="menuitem"
                      onClick={() => handleExportFormat(fmt)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-slate-100 cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const next: Locale = locale === 'zh-TW' ? 'en' : 'zh-TW';
                setLocale(next);
                setLocaleState(next);
              }}
              aria-label={t('locale.toggle')}
              title={t('locale.toggle')}
              className="citadel-toolbar-icon !min-w-[36px] !min-h-[36px] relative"
            >
              <OmniSvgIcon name="icon-lang-switch" size={18} />
              <span className="citadel-icon-badge" aria-hidden="true">
                {locale === 'en' ? 'EN' : '繁'}
              </span>
            </button>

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
              className={`citadel-toolbar-icon !min-w-[36px] !min-h-[36px] relative ${
                cloudUser
                  ? '!border-emerald-400/70 !text-emerald-200 !bg-emerald-950/50'
                  : cloudHubOpen
                    ? 'citadel-toolbar-icon-active'
                    : ''
              }`}
            >
              <OmniSvgIcon name="icon-rune-sockets" size={18} filled={Boolean(cloudUser)} />
              {cloudUser && (
                <span className="citadel-icon-badge !bg-emerald-500 !text-slate-950" aria-hidden="true">
                  {onlineDevices}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => (onOpenRpg ? onOpenRpg() : setView('rpg'))}
              title={locale === 'en' ? 'Return to OmniGennie RPG' : '返回萬能精靈 RPG'}
              aria-label={locale === 'en' ? 'OmniGennie RPG' : '萬能精靈 RPG'}
              className="h-9 px-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b58c22] hover:brightness-110 text-slate-950 text-xs font-bold transition shadow-sm flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <OmniSvgIcon name="icon-nav-hub" size={16} filled />
              <span className="hidden sm:inline">RPG</span>
            </button>
          </nav>
        </div>
      </header>

      <div className="max-w-[1520px] mx-auto px-2.5 sm:px-4 pt-3 space-y-3">
        {/* 衝突通知橫幅 */}
        {conflictMsg && (
          <div
            role="alert"
            aria-live="assertive"
            className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-2"
          >
            <span>
              {t('conflict.prefix')} {conflictMsg}
            </span>
            <button
              type="button"
              onClick={() => setConflictMsg(null)}
              aria-label={t('conflict.close')}
              className="px-2 py-0.5 rounded hover:bg-amber-400/20 text-amber-200 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* ==================================================================
            二、今日執行脈搏 KPI 帶（4 張高資訊密度決策卡）
           ================================================================== */}
        <section aria-label="KPI Pulse Strip" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* KPI 1：任務執行進度 */}
          <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>✅ {locale === 'en' ? 'Task Velocity' : '任務推進完成率'}</span>
              <span className="text-sky-300 font-bold tabular-nums">{taskCompletionPct}%</span>
            </div>
            <div className="text-xl font-bold text-white tabular-nums">
              {completedTasksCount} <span className="text-xs font-normal text-slate-400">/ {tasks.items.length}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${taskCompletionPct}%` }}
              />
            </div>
          </div>

          {/* KPI 2：熵減煉金收件匣 */}
          <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>🔥 {locale === 'en' ? 'Alchemy Inbox' : '熵減收件匣待煉金'}</span>
              <span className="text-violet-300 font-semibold">{metricsSummary.alchemyCount} 卡</span>
            </div>
            <div className="text-xl font-bold text-white tabular-nums">
              {inboxItems.length}{' '}
              <span className="text-xs font-normal text-slate-400">
                {locale === 'en' ? 'sparks' : '筆靈感待處理'}
              </span>
            </div>
            <div className="text-[10.5px] text-slate-400 truncate">
              {locale === 'en'
                ? `Archived: ${metricsSummary.archivedCount} · Cards: ${cards.items.length}`
                : `本週歸檔 ${metricsSummary.archivedCount} 筆 · 知識卡庫 ${cards.items.length} 張`}
            </div>
          </div>

          {/* KPI 3：萬能精靈 RPG 即時共振橋接 */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#2a2114]/90 to-[#0e2630]/90 border border-[#d4af37]/35 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-[#ebd49a] font-semibold">
              <span className="truncate">⚿ {locale === 'en' ? 'RPG Live Bridge' : '萬能精靈 RPG 橋接'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#d4af37]/20 text-[10px] shrink-0">
                Lv.{rpgBridge?.level ?? 1}
              </span>
            </div>
            <div className="text-xs text-slate-100 font-semibold tabular-nums">
              💎 {rpgLiveState.elementalCrystals} 水晶 · 🔷 {rpgLiveState.gennieMana} 法力 · 🔥 {rpgBridge?.streak ?? 0} 天
            </div>
            <div className="flex items-center justify-between gap-1 pt-0.5">
              <span className="text-[10px] text-slate-300 truncate">
                {rpgBridge ? `7日 +${rpgBridge.weeklyEvolution.totalXp} XP` : '本地即時同步'}
              </span>
              {rpgBridge && (
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => {
                    void evolutions.upsert(`evo-rpg-${Date.now()}`, {
                      period: rpgBridge.weeklyEvolution.periodLabel || 'weekly',
                      metrics: {
                        questsCompleted: rpgBridge.weeklyEvolution.questsCompleted,
                        starlightSummons: cards.items.length,
                        alchemyShards: rpgBridge.weeklyEvolution.pomodorosCompleted * 10,
                        raidBossDamage: 0,
                        gennieXpGain: rpgBridge.weeklyEvolution.totalXp,
                      },
                      improvements: [
                        `RPG 7日共鳴 +${rpgBridge.weeklyEvolution.totalXp} XP`,
                        `精靈階段：${rpgBridge.gennieStage}`,
                      ],
                      entropyScore: 0,
                      delta: Number((rpgBridge.weeklyEvolution.totalXp / 500).toFixed(2)),
                    });
                    showToast('📈 已將 RPG 7 日進化戰果寫入 omni_evolution！');
                  }}
                  className="px-2 py-0.5 rounded-md bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/40 text-amber-100 text-[10px] font-bold cursor-pointer disabled:opacity-40 shrink-0"
                >
                  寫入週報
                </button>
              )}
            </div>
            {mangaProgress && (
              <a
                href="omnimanga.html"
                className="flex items-center justify-between gap-1 text-[10px] text-sky-200/90 hover:text-sky-100 truncate"
                title={locale === 'en' ? 'OmniManga reading progress' : 'OmniManga 萬能漫畫閱讀進度'}
              >
                <span className="truncate">
                  📖 {locale === 'en' ? 'OmniManga' : '萬能漫畫'} {mangaProgress.chapter}/{mangaProgress.totalChapters}
                </span>
                <span className="tabular-nums shrink-0">{mangaProgressPercent(mangaProgress)}%</span>
              </a>
            )}
          </div>

          {/* KPI 4：精力模式與 SHA-256 真相鎖 */}
          <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
              <span>⚡ {locale === 'en' ? 'Resonance & Lock' : '精力共振＆真相鎖'}</span>
              <span className={`px-1.5 py-0.5 rounded-full border text-[9.5px] font-bold ${energyMode.badgeClass}`}>
                {energyMode.tier}
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-100 truncate">
              {truthHash ? `🔐 ${truthHash.slice(0, 14)}…` : energyMode.label}
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] text-slate-400 truncate">
                {locale === 'en' ? metricsSummary.energyTrendLabel : `趨勢：${metricsSummary.energyTrendLabel}`}
              </span>
              <button
                type="button"
                disabled={isLocked}
                onClick={() => void handleTruthLock()}
                className="px-2 py-0.5 rounded-md bg-[#0abab5]/20 hover:bg-[#0abab5]/35 border border-[#0abab5]/40 text-cyan-200 text-[10px] font-bold cursor-pointer disabled:opacity-40 shrink-0"
              >
                {truthHash ? '重新封印' : '🔐 真相鎖'}
              </button>
            </div>
          </div>
        </section>

        {/* ==================================================================
            三、主畫布 12 欄 Bento 佈局（左 8 主工作區 + 右 4 常駐智慧幕僚欄）
           ================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* 左側主工作區（8 cols，支援左右滑邊切換三大工作情境） */}
          <div className="lg:col-span-8 space-y-4" {...workbenchSwipeHandlers}>
            {/* 極速統合輸入列（全圖示模式切換＋Enter 直接送出，最大化輸入寬度） */}
            <section className="p-2.5 sm:p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-nowrap">
                <div className="flex items-center gap-1 flex-nowrap">
                  {(
                    [
                      ['memory', 'icon-spark-capture', '捕捉靈感 (Alt+1)', '靈感'],
                      ['task', 'icon-quest-deliver', '新增任務 (Alt+2)', '任務'],
                      ['card', 'icon-spark-alchemize', '鍛造知識卡 (Alt+3)', '卡牌'],
                      ['comm', 'icon-gennie-ask', '溝通草稿', '草稿'],
                    ] as const
                  ).map(([mode, iconName, title, short]) => {
                    const active = captureMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setCaptureMode(mode)}
                        title={title}
                        aria-label={title}
                        aria-pressed={active}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer border inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#d4af37]/20 border-[#d4af37] text-[#ebd49a]'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <OmniSvgIcon name={iconName} size={16} filled={active} />
                        <span className={active ? 'inline' : 'hidden sm:inline'}>{short}</span>
                      </button>
                    );
                  })}
                </div>
                {isLocked && (
                  <span className="text-[10px] text-amber-300 font-semibold shrink-0">🔒</span>
                )}
              </div>

              <div className="flex gap-1.5">
                <input
                  ref={captureInputRef}
                  type="text"
                  value={captureText}
                  disabled={isLocked}
                  onChange={(e) => setCaptureText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleQuickSubmit()}
                  placeholder={
                    captureMode === 'memory'
                      ? '捕捉靈感…（Enter 投入煉金爐）'
                      : captureMode === 'task'
                        ? '輸入下一步任務…（Enter 新增）'
                        : captureMode === 'card'
                          ? `鍛造 ${energyMode.tier} 知識卡…`
                          : '輸入溝通草稿…'
                  }
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#d4af37] disabled:opacity-40"
                />
                <button
                  type="button"
                  disabled={isLocked || !captureText.trim()}
                  onClick={() => void handleQuickSubmit()}
                  aria-label={locale === 'en' ? 'Create' : '送出建立'}
                  title={locale === 'en' ? 'Create (Enter)' : '送出建立 (Enter)'}
                  className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#0abab5] to-[#00829c] hover:brightness-110 text-slate-950 font-bold transition shrink-0 inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                >
                  <OmniSvgIcon name="icon-gennie-ask" size={18} filled />
                </button>
              </div>
            </section>

            {/* 三大工作情境純 Icon 導覽列 */}
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/10"
              role="tablist"
              aria-label="Workbench Views"
            >
              {(
                [
                  ['focus', 'icon-spark-promote', locale === 'en' ? 'Focus & Alchemy' : '行動與煉金'],
                  ['analytics', 'icon-ai-settlement', locale === 'en' ? 'Analytics & Evo' : '數據與進化'],
                  ['vault', 'icon-kernel-lock', locale === 'en' ? 'Vault & Audit' : '稽核與系統'],
                ] as const
              ).map(([tabId, iconName, label]) => {
                const active = activeTab === tabId;
                return (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={label}
                    title={label}
                    onClick={() => setActiveTab(tabId)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      active ? 'bg-[#d4af37] text-slate-950 shadow' : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <OmniSvgIcon name={iconName} size={18} filled={active} />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* --------------------------------------------------------------
                TAB 1：⚡ 行動與煉金（任務清單 + 熵減煉金爐 + 知識卡牌庫）
               -------------------------------------------------------------- */}
            {activeTab === 'focus' && (
              <div className="space-y-3">
                {/* 1. 任務執行面板 */}
                <section className="p-3 sm:p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-sky-300 flex items-center gap-2">
                      <span>✅ {locale === 'en' ? 'Action Tasks' : '核心執行任務'}</span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-[11px] text-sky-200 tabular-nums">
                        {filteredTasks.length}/{tasks.items.length}
                      </span>
                    </h2>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={locale === 'en' ? 'Filter tasks…' : '搜尋任務…'}
                        className="w-28 sm:w-40 px-2.5 py-1 rounded-lg bg-black/35 border border-white/10 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                      />
                      {(['all', 'active', 'done'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setTaskFilter(f)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition ${
                            taskFilter === f
                              ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                              : 'bg-white/5 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {f === 'all' ? '全部' : f === 'active' ? '進行中' : '已完成'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredTasks.length === 0 ? (
                    <div className="py-5 text-center text-xs text-slate-400 rounded-xl bg-black/20 border border-dashed border-white/10">
                      目前尚無符合條件的任務，按 <kbd className="px-1 rounded bg-white/10">Alt+2</kbd> 立即新增！
                    </div>
                  ) : (
                    <ul className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                      {filteredTasks.map((item) => {
                        const isDone = item.meta.status === 'done';
                        return (
                          <li
                            key={item.id}
                            className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition ${
                              isDone
                                ? 'bg-emerald-950/20 border-emerald-500/20 opacity-75'
                                : 'bg-black/25 border-white/10 hover:border-sky-400/40'
                            }`}
                          >
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => void handleToggleTaskStatus(item)}
                              className="flex items-center gap-2 min-w-0 text-left cursor-pointer disabled:opacity-40"
                            >
                              <span
                                className={`w-5 h-5 rounded-full border flex items-center justify-center text-[11px] shrink-0 ${
                                  isDone
                                    ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-bold'
                                    : 'border-sky-400/60 text-transparent hover:border-sky-300'
                                }`}
                              >
                                ✓
                              </span>
                              <span
                                className={`text-xs sm:text-sm truncate ${
                                  isDone ? 'line-through text-slate-400' : 'text-slate-100 font-medium'
                                }`}
                              >
                                {item.meta.title}
                              </span>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              {!isDone && (
                                <button
                                  type="button"
                                  onClick={() => handleSendTaskToRpg(item.meta.title)}
                                  title="同步派發至萬能精靈 RPG 3×5 戰術矩陣"
                                  aria-label="送進 RPG 特急件"
                                  className="w-7 h-7 rounded-lg bg-[#d4af37]/15 hover:bg-[#d4af37]/30 border border-[#d4af37]/40 text-[#ebd49a] inline-flex items-center justify-center cursor-pointer"
                                >
                                  <OmniSvgIcon name="icon-nav-quests" size={16} />
                                </button>
                              )}
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                  isDone
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-sky-500/15 text-sky-300'
                                }`}
                              >
                                {isDone ? '✓' : '•'}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                {/* 2. 熵減煉金爐 + 知識卡牌雙欄 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* 熵減煉金爐 */}
                  <section className="p-3 sm:p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-violet-300">
                        🔥 {t('inbox.title')} ({inboxItems.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => focusCapture('memory')}
                        title="投入靈感 (Alt+1)"
                        aria-label="投入靈感"
                        className="w-7 h-7 rounded-lg bg-violet-500/20 hover:bg-violet-500/35 text-violet-200 inline-flex items-center justify-center cursor-pointer"
                      >
                        <OmniSvgIcon name="icon-spark-capture" size={16} />
                      </button>
                    </div>
                    {inboxItems.length === 0 ? (
                      <div className="py-5 text-center text-xs text-slate-400 rounded-xl bg-black/20 border border-dashed border-white/10">
                        收件匣已清空零熵！按 <kbd className="px-1 rounded bg-white/10">Alt+1</kbd> 捕捉靈感。
                      </div>
                    ) : (
                      <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                        {inboxItems.map((m) => (
                          <li
                            key={m.id}
                            className="p-2 rounded-xl bg-black/25 border border-white/10 flex items-center justify-between gap-2"
                          >
                            <div className="text-xs text-slate-200 leading-snug truncate flex-1">
                              {String(m.meta.content ?? '')}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handlePromoteToTask(m)}
                                disabled={isLocked}
                                title={t('inbox.title.task')}
                                aria-label={t('inbox.promote.task')}
                                className="w-7 h-7 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                              >
                                <OmniSvgIcon name="icon-spark-promote" size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handlePromoteToCard(m)}
                                disabled={isLocked}
                                title={t('inbox.title.card')}
                                aria-label={t('inbox.promote.card')}
                                className="w-7 h-7 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-[#ebd49a] inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                              >
                                <OmniSvgIcon name="icon-spark-alchemize" size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleArchiveMemory(m)}
                                disabled={isLocked}
                                title={t('inbox.title.archive')}
                                aria-label={t('inbox.archive')}
                                className="w-7 h-7 rounded-lg bg-slate-500/20 hover:bg-slate-500/35 text-slate-300 inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                              >
                                <OmniSvgIcon name="icon-spark-archive" size={16} />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {/* 知識與技能卡牌 */}
                  <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-[#ebd49a]">
                        🃏 {t('card.knowledge')} ({cards.items.length})
                      </h2>
                      <span className={`text-[10.5px] font-semibold ${energyMode.color}`}>
                        {energyMode.tier} 優先
                      </span>
                    </div>
                    {recommendedCards.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400 rounded-xl bg-black/20 border border-dashed border-white/10">
                        尚無知識卡，按 <kbd className="px-1 rounded bg-white/10">Alt+3</kbd> 或從左側煉金爐昇華建立！
                      </div>
                    ) : (
                      <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                        {recommendedCards.map((c) => {
                          const isMatched =
                            energyMode.tier === 'PEAK'
                              ? c.meta.rarity === 'SSR' || c.meta.rarity === 'UR' || c.meta.rarity === 'SEC'
                              : energyMode.tier === 'CORE'
                                ? c.meta.rarity === 'SR' || c.meta.rarity === 'R'
                                : c.meta.rarity === 'C';
                          return (
                            <li
                              key={c.id}
                              className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition ${
                                isMatched
                                  ? 'bg-[#d4af37]/15 border-[#d4af37]/45 text-white'
                                  : 'bg-black/25 border-white/5 text-slate-300 opacity-80'
                              }`}
                            >
                              <span className="truncate">
                                <span className="text-[#ebd49a] font-bold mr-1">[{c.meta.rarity}]</span>
                                {c.meta.cardName}
                              </span>
                              <span className="text-[10px] shrink-0 px-2 py-0.5 rounded-full bg-black/30 text-slate-300">
                                {isMatched ? '★ 推薦' : `費 ${c.meta.manaCost}`}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                </div>
              </div>
            )}

            {/* --------------------------------------------------------------
                TAB 2：📊 數據與進化（圖表 + 進化週報 + ESG 指標 + 空間範本）
               -------------------------------------------------------------- */}
            {activeTab === 'analytics' && (
              <div className="space-y-4">
                <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#ebd49a]">
                      📊 八大核心實體健康分佈（共 {totalEntityCount} 筆）
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleExportFormat('png')}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-slate-200 cursor-pointer"
                    >
                      🖼️ 下載圖表 PNG
                    </button>
                  </div>
                  <div className="h-52 relative">
                    <canvas ref={chartRef} />
                    {totalEntityCount === 0 && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-xs text-slate-400 bg-slate-950/60 rounded-xl pointer-events-none px-4">
                        <div className="text-slate-200 font-semibold mb-1">尚未建立工作台同步實體</div>
                        <div>可在「⚡ 行動與煉金」新增任務或靈感，或點擊 KPI 卡「寫入週報」匯入 RPG 成長數據。</div>
                      </div>
                    )}
                  </div>
                </section>

                {/* 進化週報 */}
                <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-orange-300">
                      🚀 自我進化週報 · omni_evolution ({evolutions.items.length})
                    </h2>
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        void evolutions.upsert(`evo-${Date.now()}`, {
                          period: `W-${new Date().toISOString().slice(0, 10)}`,
                          metrics: {
                            questsCompleted: completedTasksCount,
                            starlightSummons: cards.items.length,
                            alchemyShards: completedTasksCount * 15,
                            raidBossDamage: 0,
                            gennieXpGain: completedTasksCount * 25,
                          },
                          improvements: ['依據當前工作台實況自動結算進化指標'],
                          entropyScore: 0,
                          delta: Number(((completedTasksCount + cards.items.length) * 0.05).toFixed(2)),
                        });
                        showToast('🚀 已依當前實況結算並寫入一筆進化週報！');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-orange-500/20 hover:bg-orange-500/35 border border-orange-400/40 text-orange-200 text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      + 立即結算週報
                    </button>
                  </div>
                  <ul className="space-y-1.5 text-xs max-h-48 overflow-y-auto">
                    {evolutions.items.map((e) => (
                      <li key={e.id} className="p-2.5 rounded-xl bg-black/25 border border-white/10 flex justify-between gap-2">
                        <span>
                          <span className="text-orange-300 font-bold">[{e.meta.period}]</span>{' '}
                          任務 {e.meta.metrics?.questsCompleted ?? 0} · 星輝召喚 {e.meta.metrics?.starlightSummons ?? 0} · 精靈 XP{' '}
                          {e.meta.metrics?.gennieXpGain ?? 0}
                        </span>
                        <span className="text-emerald-300 font-mono shrink-0">Δ +{e.meta.delta}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* ESG 指標 & 空間範本 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <h2 className="text-sm font-bold text-emerald-300">
                      🌿 ESG 指標監測 ({metrics.items.length})
                    </h2>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={metricCodeInput}
                        onChange={(e) => setMetricCodeInput(e.target.value)}
                        placeholder="指標代碼（如 ISO-14064）"
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/10 text-xs text-white"
                      />
                      <input
                        type="number"
                        value={metricValueInput}
                        onChange={(e) => setMetricValueInput(e.target.value)}
                        placeholder="數值"
                        className="w-20 px-2 py-1.5 rounded-lg bg-black/35 border border-white/10 text-xs text-white"
                      />
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => {
                          const code = metricCodeInput.trim() || 'ISO-14064-1-S1';
                          const val = Number(metricValueInput) || 12.4;
                          void metrics.upsert(`esg-${Date.now()}`, {
                            metricCode: code,
                            value: val,
                            unit: 'tCO2e',
                            reportingPeriod: '2026-Q4',
                            sourceOrigin: 'personal-workbench',
                          });
                          setMetricCodeInput('');
                          setMetricValueInput('');
                          showToast(`🌿 已記錄 ESG 指標：${code} (${val})`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        ＋
                      </button>
                    </div>
                    <ul className="space-y-1.5 text-xs max-h-40 overflow-y-auto">
                      {metrics.items.map((m) => (
                        <li key={m.id} className="flex justify-between p-2 rounded-lg bg-black/25">
                          <span>{m.meta.metricCode}</span>
                          <span className="text-emerald-300 font-mono">
                            {m.meta.value} {m.meta.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                    <h2 className="text-sm font-bold text-amber-300">
                      📐 空間版型範本 ({templates.items.length})
                    </h2>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={templateNameInput}
                        onChange={(e) => setTemplateNameInput(e.target.value)}
                        placeholder="輸入空間版型名稱（如 深度專注 Bento）"
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/10 text-xs text-white"
                      />
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => {
                          const name = templateNameInput.trim() || 'JunAiKey 指揮 Bento';
                          void templates.upsert(`tpl-${Date.now()}`, {
                            name,
                            mode: 'bento',
                            slotCount: 4,
                            locked: isLocked,
                          });
                          setTemplateNameInput('');
                          showToast(`📐 已建立空間版型：${name}`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-600/80 hover:bg-amber-500 text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        ＋
                      </button>
                    </div>
                    <ul className="space-y-1.5 text-xs max-h-40 overflow-y-auto">
                      {templates.items.map((tpl) => (
                        <li key={tpl.id} className="flex justify-between p-2 rounded-lg bg-black/25">
                          <span>
                            {tpl.meta.name} {tpl.meta.locked ? '🔒' : ''}
                          </span>
                          <span className="text-slate-400">
                            {tpl.meta.mode} · {tpl.meta.slotCount} 格
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>
            )}

            {/* --------------------------------------------------------------
                TAB 3：🛡️ 稽核與系統（Merkle 控制台 + 溝通草稿箱 + 稽核軌跡）
               -------------------------------------------------------------- */}
            {activeTab === 'vault' && (
              <div className="space-y-4">
                {/* Merkle & SHA-256 控制台 */}
                <section className="p-4 rounded-2xl bg-gradient-to-r from-[#0d2226] to-[#121926] border border-teal-500/35 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-teal-300">
                        🛡️ Merkle Root ＆ SHA-256 真相鎖控制台
                      </h2>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        即時驗證全部 8 類同步實體完整性，留存不可竄改的加密雜湊指紋。
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleVerifyMerkle()}
                        disabled={verifying}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        {verifying ? '計算中…' : '計算 Merkle Root'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTruthLock()}
                        disabled={isLocked}
                        className="px-3 py-1.5 rounded-lg bg-[#d4af37]/20 hover:bg-[#d4af37]/35 border border-[#d4af37]/50 text-[#ebd49a] text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        🔐 封印真相鎖
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="p-2.5 rounded-xl bg-black/35 border border-white/10 truncate">
                      <span className="text-slate-400">Merkle: </span>
                      <span className="text-emerald-300">
                        {snapshot ? `${snapshot.rootHash.slice(0, 28)}… (${snapshot.count} 筆)` : '尚未執行校驗'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-black/35 border border-white/10 truncate">
                      <span className="text-slate-400">Truth SHA-256: </span>
                      <span className="text-amber-300">
                        {truthHash ? `${truthHash.slice(0, 28)}…` : '尚未封印'}
                      </span>
                    </div>
                  </div>
                </section>

                {/* 溝通草稿箱 */}
                <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-rose-300">
                      ✉️ 溝通草稿箱 · omni_comm ({comms.items.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => focusCapture('comm')}
                      className="text-xs text-rose-300 hover:text-rose-100 cursor-pointer"
                    >
                      + 撰寫草稿
                    </button>
                  </div>
                  {comms.items.length === 0 ? (
                    <div className="py-4 text-center text-xs text-slate-400 rounded-xl bg-black/20">
                      目前尚無溝通草稿。
                    </div>
                  ) : (
                    <ul className="space-y-1.5 text-xs max-h-44 overflow-y-auto">
                      {comms.items.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/25 border border-white/10"
                        >
                          <span className="truncate">{String(c.meta.content ?? '')}</span>
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => {
                              const nextSt = c.meta.status === 'synced' ? 'draft' : 'synced';
                              void comms.upsert(c.id, { ...c.meta, status: nextSt });
                            }}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 cursor-pointer ${
                              c.meta.status === 'synced'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-200'
                            }`}
                          >
                            {c.meta.status === 'synced' ? '已發送' : '草稿（點此標記已送）'}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* 不可竄改稽核軌跡 */}
                <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-teal-300">
                      📜 不可竄改稽核軌跡 · esg_audit_log ({filteredAudits.length})
                    </h2>
                    <input
                      type="text"
                      value={auditFilter}
                      onChange={(e) => setAuditFilter(e.target.value)}
                      placeholder="篩選動作或摘要…"
                      className="w-40 px-2.5 py-1 rounded-lg bg-black/35 border border-white/10 text-xs text-white"
                    />
                  </div>
                  <ul className="space-y-1.5 text-xs max-h-60 overflow-y-auto">
                    {filteredAudits.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black/25 border border-white/5"
                      >
                        <span className="truncate">
                          <span className="text-teal-300 font-bold mr-1">[{log.meta.action}]</span>
                          {log.meta.summary ?? log.meta.targetEntityId}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">{log.meta.sourceOrigin}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            )}
          </div>

          {/* 右側常駐智慧幕僚欄（4 cols，桌機 sticky） */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
            {/* 1. 萬能精靈 360° 智慧幕僚卡 */}
            <OmniGennieOrb
              briefing={gennieBriefing}
              isLocked={isLocked}
              locale={locale}
              onAutoOrganize={handleGennieAutoOrganize}
              onAskAI={askOmniGennieAI}
            />

            {/* 2. 精力效價共振控制卡（3 鍵一鍵模式 + 微調滑桿） */}
            <section className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-slate-200">
                  ⚡ {locale === 'en' ? 'Energy Valence Filter' : '精力效價共振儀'}
                </h2>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${energyMode.badgeClass}`}>
                  {energyMode.label} ({valence.toFixed(1)})
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    [-0.6, '🌱 ROOT', '低耗整理'],
                    [0.1, '💠 CORE', '穩定推進'],
                    [0.8, '🔥 PEAK', '高能衝刺'],
                  ] as const
                ).map(([val, title, sub]) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => setValence(val)}
                    className={`py-1.5 px-2 rounded-xl border text-center transition cursor-pointer ${
                      (val < 0 && valence <= -0.2) ||
                      (val > 0.4 && valence >= 0.4) ||
                      (val >= 0 && val <= 0.4 && valence > -0.2 && valence < 0.4)
                        ? 'bg-white/12 border-[#d4af37] text-white'
                        : 'bg-black/25 border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{title}</div>
                    <div className="text-[9.5px] opacity-80">{sub}</div>
                  </button>
                ))}
              </div>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.1"
                value={valence}
                onChange={(e) => setValence(parseFloat(e.target.value))}
                aria-label="精力效價微調滑桿"
                className="w-full accent-[#d4af37] cursor-pointer"
              />
            </section>

            {/* 3. 時空回音卡片 */}
            <section className="p-4 rounded-2xl bg-gradient-to-br from-[#0d1f36]/90 to-[#0d2a2f]/80 border border-[#d4af37]/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#ebd49a]">
                  ⏳ {t('temporal.echo')} · {temporalEcho.source}
                </span>
                <button
                  type="button"
                  onClick={() => setEchoOffset((n) => n + 1)}
                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] text-slate-200 cursor-pointer"
                >
                  ↻ 換一則
                </button>
              </div>
              <p className="text-xs text-slate-100 leading-relaxed">{temporalEcho.text}</p>
              <div className="text-[10px] text-cyan-300/80">#{temporalEcho.tag}</div>
            </section>

            {/* 4. 鍵盤快捷鍵速查 */}
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-[10.5px] text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
              <span><kbd className="px-1 rounded bg-white/10 text-slate-200">Alt+1</kbd> 靈感</span>
              <span><kbd className="px-1 rounded bg-white/10 text-slate-200">Alt+2</kbd> 任務</span>
              <span><kbd className="px-1 rounded bg-white/10 text-slate-200">Alt+3</kbd> 卡牌</span>
              <span><kbd className="px-1 rounded bg-white/10 text-slate-200">Alt+M</kbd> Merkle</span>
              <span><kbd className="px-1 rounded bg-white/10 text-slate-200">Alt+L</kbd> 鎖定</span>
            </div>
          </div>
        </div>
      </div>

      {/* Supabase 免費層全應用雲端中樞 */}
      {cloudHubOpen && (
        <Suspense fallback={null}>
          <SupabaseCloudModal
            open={cloudHubOpen}
            onClose={() => setCloudHubOpen(false)}
            user={cloudUser}
            onlineDevices={onlineDevices}
            deviceNames={deviceNames}
            localNotes={memories.items.map((m) => ({
              id: m.id,
              title: String(m.meta.content ?? '').slice(0, 48) || '靈感片段',
              content: String(m.meta.content ?? ''),
              tags: [...(m.meta.tags ?? ['工作台'])],
              starSeal: 'INT',
            }))}
            onSaveDigestedNote={({ title, content, tags }) => {
              void memories.upsert(`mem-edge-${Date.now()}`, {
                kind: 'semantic',
                content: `${title}\n${content}`,
                tags,
                importance: 4,
              });
            }}
            onSendRealtimePulse={async (msg) => {
              if (sendPulseRef.current) await sendPulseRef.current(msg);
            }}
            onToast={showToast}
          />
        </Suspense>
      )}

      {/* 輕量回饋 Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#131d2d]/95 border border-[#d4af37]/60 text-[#f6f0e2] text-xs font-medium shadow-2xl whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
