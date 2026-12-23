import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { SyncClient } from './syncClient';
import { useSyncByType } from './useSyncByType';
import { usePersonalMetrics } from './usePersonalMetrics';
import { evaluateOmniSprite } from './omniSprite';
import { OmniSpriteOrb } from './OmniSpriteOrb';
import { buildMerkleSnapshot, canonicalStringify, type MerkleSnapshot } from '../domain/merkle';
import { useSupabaseRealtime, getSupabaseBrowserClient } from './useSupabaseRealtime';
import { t, setLocale, getLocale, type Locale } from './i18n';
import { RpgPanel } from './RpgPanel';
import {
  askSpriteCloudOrLocal,
  loadRpgState,
  readRpgBridgeSnapshot,
  type UnifiedBridgeSnapshot,
} from './rpgStore';
import type { Immutable, EntityEnvelopeMap, EntityType } from '../domain/registry';
// Chart.js is lazy-loaded to reduce initial bundle size
let ChartModule: typeof import('chart.js') | null = null;
async function loadChart() {
  if (!ChartModule) {
    ChartModule = await import('chart.js');
    ChartModule.Chart.register(...ChartModule.registerables);
  }
  return ChartModule;
}

export function SyncWorkbench({ onOpenRpg }: { readonly onOpenRpg?: () => void } = {}) {
  const client = useMemo(
    () =>
      new SyncClient({
        baseUrl: 'https://sync.esggo.co',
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

  // 四大實體同步 Hooks（共享同一個 BroadcastChannel）
  const tasks = useSyncByType(client, 'task');
  const metrics = useSyncByType(client, 'esg_metric');
  const templates = useSyncByType(client, 'space_template');
  const cards = useSyncByType(client, 'tcg_card');
  const auditLogs = useSyncByType(client, 'esg_audit_log');
  const memories = useSyncByType(client, 'omni_memory');
  const comms = useSyncByType(client, 'omni_comm');
  const evolutions = useSyncByType(client, 'omni_evolution');

  const [snapshot, setSnapshot] = useState<MerkleSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [valence, setValence] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [truthHash, setTruthHash] = useState<string | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [locale, setLocaleState] = useState<Locale>(() => getLocale());
  const [exportFormat, setExportFormat] = useState<'json' | 'md' | 'csv' | 'png' | 'pdf'>('json');
  const [view, setView] = useState<'sync' | 'rpg'>('sync');

  useEffect(() => {
    const errs = [tasks.error, metrics.error, templates.error, cards.error, auditLogs.error, memories.error, comms.error, evolutions.error];
    const conflict = errs.find((e) => e?.code === 'CONFLICT');
    if (conflict) setConflictMsg(conflict.message);
  }, [tasks.error, metrics.error, templates.error, cards.error, auditLogs.error, memories.error, comms.error, evolutions.error]);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const taskInputRef = useRef<HTMLInputElement | null>(null);
  const cardInputRef = useRef<HTMLInputElement | null>(null);
  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstance = useRef<any>(null);

  // Supabase Realtime 跨裝置即時同步
  useSupabaseRealtime('task', () => void tasks.refresh());
  useSupabaseRealtime('esg_metric', () => void metrics.refresh());
  useSupabaseRealtime('space_template', () => void templates.refresh());
  useSupabaseRealtime('tcg_card', () => void cards.refresh());
  useSupabaseRealtime('esg_audit_log', () => void auditLogs.refresh());
  useSupabaseRealtime('omni_memory', () => void memories.refresh());
  useSupabaseRealtime('omni_comm', () => void comms.refresh());
  useSupabaseRealtime('omni_evolution', () => void evolutions.refresh());
  const [verifying, setVerifying] = useState(false);

  const metricsSummary = usePersonalMetrics(memories.items, tasks.items, auditLogs.items);

  const spriteBriefing = useMemo(
    () => evaluateOmniSprite(memories.items, tasks.items, valence),
    [memories.items, tasks.items, valence]
  );

  // 計算當前全表 Merkle Checksum（需在 handleSpriteAutoOrganize 之前定義，避免 TDZ）
  const handleVerifyMerkle = useCallback(async () => {
    setVerifying(true);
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
    setVerifying(false);
  }, [tasks.items, metrics.items, templates.items, cards.items, auditLogs.items, memories.items, comms.items, evolutions.items]);

  const handleSpriteAutoOrganize = useCallback(async () => {
    // (a) 批次歸檔過期碎片
    for (const stale of spriteBriefing.staleInboxItems) {
      await auditLogs.upsert(`audit-auto-${Date.now()}-${stale.id}`, {
        action: 'DELETE',
        targetEntityId: stale.id,
        actorId: 'omni-sprite',
        sourceOrigin: 'omnisprite-auto-organize',
        summary: `萬能精靈自動熵減歸檔：${stale.meta.title}`,
      });
    }

    // (b) 自動執行 Merkle Root 完整性校驗
    await handleVerifyMerkle();

    // (c) 留下精靈巡檢紀錄
    await auditLogs.upsert(`audit-sprite-${Date.now()}`, {
      action: 'VERIFY',
      targetEntityId: 'personal-workbench',
      actorId: 'omni-sprite',
      sourceOrigin: 'omnisprite-auto-organize',
      summary: `精靈完成巡檢（模式：${spriteBriefing.suggestedAction}，清理 ${spriteBriefing.staleInboxItems.length} 筆碎片）`,
    });
  }, [spriteBriefing, auditLogs, handleVerifyMerkle]);

  const [rpgBridge, setRpgBridge] = useState<UnifiedBridgeSnapshot | null>(() => readRpgBridgeSnapshot());

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel('omnikey-unified-bridge');
    bc.onmessage = (ev) => {
      if (ev.data?.type === 'rpg_snapshot' && ev.data.snapshot) {
        setRpgBridge(ev.data.snapshot as UnifiedBridgeSnapshot);
      }
    };
    return () => bc.close();
  }, []);

  // Workers AI 對話（帶 JWT 連線邊緣 Workers AI，離線時自動無縫降級為本地萬能精靈共振）
  const askOmniSpriteAI = useCallback(
    async (prompt: string): Promise<string> => {
      const rpgState = { ...loadRpgState(), valence };
      const res = await askSpriteCloudOrLocal(prompt, rpgState);
      return res.reply;
    },
    [valence]
  );

  // 收件匣：episodic 記憶
  const inboxItems = useMemo(() => memories.items.filter((m) => m.meta.kind === 'episodic'), [memories.items]);

  // 精力濾鏡模式：依當前 valence 滑桿動態決定推薦任務與卡牌
  const energyMode = useMemo(() => {
    if (valence >= 0.4) return { label: 'PEAK 高能衝刺', tier: 'PEAK', color: 'text-amber-300' };
    if (valence <= -0.2) return { label: 'ROOT 低耗整理', tier: 'ROOT', color: 'text-emerald-300' };
    return { label: 'CORE 穩定推進', tier: 'CORE', color: 'text-cyan-300' };
  }, [valence]);

  // 依當前精力模式排序並推薦最合適的卡牌
  const recommendedCards = useMemo(() => {
    const matched = cards.items.filter((c) => c.meta.tier === energyMode.tier);
    const rest = cards.items.filter((c) => c.meta.tier !== energyMode.tier);
    return [...matched, ...rest];
  }, [cards.items, energyMode.tier]);

  // 精力濾鏡：依 valence 過濾任務
  const filteredTasks = useMemo(() => {
    if (valence <= -0.2) {
      return tasks.items.filter((t) => t.meta.status === 'todo');
    }
    return tasks.items;
  }, [tasks.items, valence]);

  // activeTasks：非 done 的任務
  const activeTasks = useMemo(() => tasks.items.filter((t) => t.meta.status !== 'done'), [tasks.items]);

  // 時空回音（Temporal Echo）：優先挑選非今日的舊筆記或 ROOT 原則卡
  const temporalEcho = useMemo(() => {
    const oneDayAgo = Date.now() - 86_400_000;
    const oldMem = memories.items.find(
      (m) => m.meta.kind !== 'emotion' && m.timestamp < oneDayAgo
    );
    if (oldMem) {
      return { source: '舊日記憶', text: oldMem.meta.content as string, tag: oldMem.meta.kind as string };
    }
    const rootCard = cards.items.find((c) => c.meta.tier === 'ROOT');
    if (rootCard) {
      return { source: 'ROOT 原則卡', text: rootCard.meta.cardName as string, tag: 'ROOT' };
    }
    return null;
  }, [memories.items, cards.items]);

  // 真相鎖（Truth Lock）：對目前工作台關鍵狀態做 SHA-256 封印並留痕
  const handleTruthLock = async () => {
    if (isLocked) return;
    const payload = canonicalStringify({
      tasks: activeTasks.map((t) => t.id),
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
  };

  // 428 懸浮機能鍵：全域 Alt 快捷鍵監聽
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === '1') {
        e.preventDefault();
        captureInputRef.current?.focus();
      } else if (e.key === '2') {
        e.preventDefault();
        taskInputRef.current?.focus();
      } else if (e.key === '3') {
        e.preventDefault();
        cardInputRef.current?.focus();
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
  }, [handleVerifyMerkle]);

  // --- 熵減煉金爐三大操作 ---

  // A. 收件匣一鍵轉為任務 (omni_memory -> task)
  const handlePromoteToTask = async (mem: (typeof inboxItems)[number]) => {
    const title = (mem.meta.content as string).slice(0, 24);
    await tasks.upsert(`task-${Date.now()}`, {
      title,
      status: 'todo',
    });
    await auditLogs.upsert(`audit-${Date.now()}`, {
      action: 'UPDATE',
      targetEntityId: mem.id,
      actorId: 'personal-workbench',
      sourceOrigin: 'entropy-alchemy-forge',
      summary: `收件匣轉任務：${title}`,
    });
  };

  // B. 收件匣一鍵昇華為知識卡牌 (omni_memory -> tcg_card)
  const handlePromoteToCard = async (mem: (typeof inboxItems)[number]) => {
    const title = (mem.meta.content as string).slice(0, 20);
    await cards.upsert(`card-${Date.now()}`, {
      cardName: title,
      tier: energyMode.tier as 'ROOT' | 'CORE' | 'PEAK',
      elementIndex: 0,
      cost: energyMode.tier === 'PEAK' ? 3 : energyMode.tier === 'CORE' ? 2 : 1,
    });
    await auditLogs.upsert(`audit-${Date.now()}`, {
      action: 'CREATE',
      targetEntityId: mem.id,
      actorId: 'personal-workbench',
      sourceOrigin: 'entropy-alchemy-forge',
      summary: `煉金晉升為 ${energyMode.tier} 卡牌：${title}`,
    });
  };

  // C. 熵減歸檔（寫入不可竄改的 esg_audit_log 留痕）
  const handleArchiveMemory = async (mem: (typeof inboxItems)[number]) => {
    const title = (mem.meta.content as string).slice(0, 30);
    await auditLogs.upsert(`audit-${Date.now()}`, {
      action: 'DELETE',
      targetEntityId: mem.id,
      actorId: 'personal-workbench',
      sourceOrigin: 'entropy-alchemy-forge',
      summary: `熵減歸檔：${title}`,
    });
  };

  // 清理 BroadcastChannel 資源（無漏真智）
  useEffect(() => {
    return () => client.dispose();
  }, [client]);

  // 模組健康狀態圖表（lazy-loaded Chart.js）
  useEffect(() => {
    if (!chartRef.current) return;
    let cancelled = false;
    loadChart().then((mod) => {
      if (cancelled || !chartRef.current) return;
      if (chartInstance.current) chartInstance.current.destroy();
      const ctx = chartRef.current.getContext('2d');
      if (!ctx) return;
      chartInstance.current = new mod.Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['task', 'esg_metric', 'space_template', 'tcg_card', 'esg_audit_log', 'omni_memory', 'omni_comm', 'omni_evolution'],
          datasets: [
            {
              label: '實體數量',
              data: [tasks.items.length, metrics.items.length, templates.items.length, cards.items.length, auditLogs.items.length, memories.items.length, comms.items.length, evolutions.items.length],
              backgroundColor: ['#38bdf8', '#34d399', '#fbbf24', '#22d3ee', '#2dd4bf', '#a78bfa', '#fb7185', '#f97316'],
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
        },
      });
    });
    return () => {
      cancelled = true;
      if (chartInstance.current) {
        chartInstance.current.destroy();
        chartInstance.current = null;
      }
    };
  }, [tasks.items.length, metrics.items.length, templates.items.length, cards.items.length, auditLogs.items.length, memories.items.length, comms.items.length, evolutions.items.length]);


  const handleExport = async () => {
    if (exportFormat === 'png') {
      if (chartRef.current) {
        const a = document.createElement('a');
        a.href = chartRef.current.toDataURL('image/png');
        a.download = 'junaikey-chart.png';
        a.click();
      }
      return;
    }
    if (exportFormat === 'pdf') {
      window.print();
      return;
    }
    const res = await fetch(`/api/sync/export?format=${exportFormat}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `junaikey-export.${exportFormat}`;
    a.click();
    URL.revokeObjectURL(url);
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
    <div className="p-4 space-y-4 bg-slate-950 text-slate-100 min-h-screen pb-28" role="main" aria-label={t('app.title')}>
      {conflictMsg && (
        <div role="alert" aria-live="assertive" className="p-3 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200 text-sm flex items-center justify-between">
          <span>{t('conflict.prefix')} {conflictMsg}</span>
          <button onClick={() => setConflictMsg(null)} aria-label={t('conflict.close')} className="text-amber-300 hover:text-amber-100">✕</button>
        </div>
      )}
      {/* 頂部狀態列與 Merkle Checksum 觸發 */}
      <header className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white/5 backdrop-blur-md border border-white/10">
        <div>
          <h1 className="text-lg font-semibold text-amber-400">
            {t('app.title')}
          </h1>
          <p className="text-xs text-slate-400">
            {t('typebox.line')}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {t('summary.week')} <span className="text-emerald-300 font-medium">{metricsSummary.completedThisWeek}</span> {t('summary.items')} ·
            {t('summary.alchemy')} <span className="text-[#D4AF37] font-medium">{metricsSummary.alchemyCount}</span> {t('summary.cards')} ·
            {t('summary.archive')} <span className="text-slate-300 font-medium">{metricsSummary.archivedCount}</span> {t('summary.records')} ·
            {t('summary.energy')}<span className="text-cyan-300">{metricsSummary.energyTrendLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          {snapshot && (
            <code className="px-2.5 py-1 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs">
              {t('merkle.label')}: {snapshot.rootHash.slice(0, 12)}… ({snapshot.count} {t('merkle.items')})
            </code>
          )}
          <button
            onClick={() => void handleVerifyMerkle()}
            disabled={verifying}
            className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium transition disabled:opacity-50"
          >
            {verifying ? t('merkle.calculating') : t('merkle.verify')}
          </button>
          <select
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value as typeof exportFormat)}
            className="px-2 py-1.5 rounded-lg bg-white/10 text-white text-xs"
            aria-label={t('export')}
          >
            <option value="json">JSON</option>
            <option value="md">MD</option>
            <option value="csv">CSV</option>
            <option value="png">PNG</option>
            <option value="pdf">PDF</option>
          </select>
          <button
            onClick={() => (onOpenRpg ? onOpenRpg() : setView('rpg'))}
            className="px-3 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#e3c04f] text-slate-950 text-xs font-bold transition shadow-sm"
          >
            ⚿ 萬能精靈 RPG
          </button>
          <button
            onClick={() => void handleExport()}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition"
          >
            {t('export')}
          </button>
          <button
            onClick={() => {
              const next: Locale = locale === 'zh-TW' ? 'en' : 'zh-TW';
              setLocale(next);
              setLocaleState(next);
            }}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition"
          >
            {t('locale.toggle')}
          </button>
        </div>
      </header>

      {/* 萬能精靈膠囊 */}
      <OmniSpriteOrb
        briefing={spriteBriefing}
        isLocked={isLocked}
        onAutoOrganize={handleSpriteAutoOrganize}
        onAskAI={askOmniSpriteAI}
      />

      {/* 時空回音（Temporal Echo）：每日晨間舊日洞見 */}
      {temporalEcho && (
        <div className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003262]/80 to-[#0ABAB5]/15 border border-[#D4AF37]/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 truncate">
            <span className="px-1.5 py-0.5 rounded bg-[#D4AF37]/20 text-[#D4AF37] font-medium shrink-0">
              {t('temporal.echo')} · {temporalEcho.source}
            </span>
            <span className="text-slate-200 truncate">{temporalEcho.text}</span>
          </div>
          <span className="text-slate-400 shrink-0">#{temporalEcho.tag}</span>
        </div>
      )}

      {/* 精力濾鏡滑桿 */}
      <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-medium text-sm text-slate-300">
            <i className="fa-solid fa-bolt mr-2 text-amber-400"></i>
            {t('energy.filter')} {valence.toFixed(2)})
          </h2>
          <span className={`text-xs font-medium ${energyMode.color}`}>
            {t('energy.resonance')} {energyMode.label}
          </span>
        </div>
        <input
          type="range"
          min="-1"
          max="1"
          step="0.1"
          value={valence}
          onChange={(e) => setValence(parseFloat(e.target.value))}
          className="w-full accent-amber-400"
        />
      </section>

      {/* 萬能精靈 RPG 即時共振橋接（承上啟下無縫接軌） */}
      {rpgBridge && (
        <section className="p-4 rounded-xl bg-gradient-to-r from-[#2b2316]/85 via-[#1c1a16]/85 to-[#0b2a33]/85 border border-[#D4AF37]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-[#ebd49a] flex items-center gap-2 flex-wrap">
              <span>⚿ 萬能精靈 RPG 共振橋接 · 《{rpgBridge.worldviewName}》</span>
              <span className="px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#ebd49a] text-[10px]">
                Lv.{rpgBridge.level} ({rpgBridge.xp} XP)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 text-[10px]">
                ✨ 精靈 Lv.{rpgBridge.spriteLevel} · {rpgBridge.spriteStage}
              </span>
            </div>
            <div className="text-slate-300 text-[11px]">
              碎片 {rpgBridge.shards} · 連勝 {rpgBridge.streak} 天 · 特急件 {rpgBridge.deliveredQuests} 已送達 / {rpgBridge.activeQuests} 進行中 · 7日共鳴 +{rpgBridge.weeklyEvolution.totalXp} XP
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isLocked}
              onClick={() =>
                void evolutions.upsert(`evo-rpg-${Date.now()}`, {
                  period: rpgBridge.weeklyEvolution.periodLabel || 'weekly',
                  metrics: {
                    tasksCompleted: rpgBridge.weeklyEvolution.questsCompleted,
                    deepWorkHours: Number((rpgBridge.weeklyEvolution.pomodorosCompleted * 0.42).toFixed(1)),
                    knowledgeOutput: rpgBridge.chroniclesCount,
                    apiCost: 0,
                  },
                  improvements: [`RPG 7日共鳴 +${rpgBridge.weeklyEvolution.totalXp} XP`, `精靈階段：${rpgBridge.spriteStage}`],
                  technicalDebt: 0,
                  delta: Number((rpgBridge.weeklyEvolution.totalXp / 500).toFixed(2)),
                })
              }
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 font-medium transition disabled:opacity-40"
            >
              寫入進化週報 → omni_evolution
            </button>
          </div>
        </section>
      )}

      {/* 模組健康狀態圖表 */}
      <section className="p-4 rounded-xl bg-white/5 border border-white/10">
        <h2 className="font-medium text-sm text-slate-300 mb-2">
          <i className="fa-solid fa-chart-bar mr-2 text-amber-400"></i>
          {t('entity.counts')} ({totalEntityCount})
        </h2>
        <div className="h-48 relative">
          <canvas ref={chartRef} />
          {totalEntityCount === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-xs text-slate-400 bg-slate-950/60 rounded-lg pointer-events-none px-4">
              <div className="text-slate-300 font-medium mb-1">尚未載入雲端同步實體</div>
              <div>可點擊下方各區塊「新增」建立本地記錄，或由上方「寫入進化週報」匯入萬能精靈 RPG 數據。</div>
            </div>
          )}
        </div>
      </section>

      {/* 熵減煉金爐：episodic 收件匣 */}
      <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
        <h2 className="font-medium text-sm text-violet-300">
          <i className="fa-solid fa-fire mr-2"></i>
          {t('inbox.title')} ({memories.items.filter((m) => m.meta.kind === 'episodic').length})
        </h2>
        <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
          {inboxItems.map((m) => (
            <li
              key={m.id}
              className="p-2 rounded bg-black/20 flex items-center justify-between gap-2"
            >
              <span className="truncate flex-1">{m.meta.content as string}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => void handlePromoteToTask(m)}
                  disabled={isLocked}
                  title={t('inbox.title.task')}
                  className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/40 disabled:opacity-40"
                >
                  {t('inbox.promote.task')}
                </button>
                <button
                  onClick={() => void handlePromoteToCard(m)}
                  disabled={isLocked}
                  title={t('inbox.title.card')}
                  className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[#D4AF37] hover:bg-amber-500/40 disabled:opacity-40"
                >
                  {t('inbox.promote.card')}
                </button>
                <button
                  onClick={() => void handleArchiveMemory(m)}
                  disabled={isLocked}
                  title={t('inbox.title.archive')}
                  className="px-1.5 py-0.5 rounded bg-slate-500/20 text-slate-400 hover:bg-slate-500/40 disabled:opacity-40"
                >
                  {t('inbox.archive')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Bento Box 四宮格：四大實體即時操作 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. task */}
        <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-sky-300">
              task ({filteredTasks.length}/{tasks.items.length})
            </h2>
            <button
              onClick={() =>
                void tasks.upsert(`task-${Date.now()}`, {
                  title: '檢視邊緣同步延遲',
                  status: 'todo',
                })
              }
              disabled={isLocked}
              className="px-2 py-1 text-xs rounded bg-sky-600/80 hover:bg-sky-500 disabled:opacity-40"
            >
              {t('btn.add')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {filteredTasks.map((t) => (
              <li key={t.id} className="flex justify-between p-2 rounded bg-black/20">
                <span>{t.meta.title}</span>
                <span className="text-slate-400">{t.meta.status}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 2. esg_metric */}
        <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-emerald-300">
              esg_metric ({metrics.items.length})
            </h2>
            <button
              onClick={() =>
                void metrics.upsert(`esg-${Date.now()}`, {
                  metricCode: 'ISO-14064-1-S1',
                  value: 12.4,
                  unit: 'tCO2e',
                  reportingPeriod: '2026-Q4',
                  sourceOrigin: 'erp-iot-01',
                })
              }
              className="px-2 py-1 text-xs rounded bg-emerald-600/80 hover:bg-emerald-500"
            >
              {t('btn.add')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {metrics.items.map((m) => (
              <li key={m.id} className="flex justify-between p-2 rounded bg-black/20">
                <span>{m.meta.metricCode}</span>
                <span className="text-emerald-400">
                  {m.meta.value} {m.meta.unit}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* 3. space_template */}
        <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-amber-300">
              space_template ({templates.items.length})
            </h2>
            <button
              onClick={() =>
                void templates.upsert(`tpl-${Date.now()}`, {
                  name: 'ESG 指揮 Bento',
                  mode: 'bento',
                  slotCount: 4,
                  locked: true,
                })
              }
              className="px-2 py-1 text-xs rounded bg-amber-600/80 hover:bg-amber-500"
            >
              {t('btn.add')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {templates.items.map((tpl) => (
              <li key={tpl.id} className="flex justify-between p-2 rounded bg-black/20">
                <span>
                  {tpl.meta.name} {tpl.meta.locked ? <i className="fa-solid fa-lock text-amber-400"></i> : ''}
                </span>
                <span className="text-slate-400">
                  {tpl.meta.mode} · {tpl.meta.slotCount} slots
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* 4. tcg_card */}
        <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-[#D4AF37]">
              {t('card.knowledge')} ({cards.items.length})
            </h2>
            <span className={`text-[11px] font-medium ${energyMode.color}`}>
              {t('energy.resonance')} {energyMode.label}
            </span>
          </div>
          <button
            onClick={() =>
              void cards.upsert(`card-${Date.now()}`, {
                cardName: '萬能元鑰·核心',
                tier: 'CORE',
                elementIndex: 5,
                cost: 2,
              })
            }
            className="px-2 py-1 text-xs rounded bg-cyan-600/80 hover:bg-cyan-500"
          >
            + 新增
          </button>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {recommendedCards.map((c) => {
              const isMatched = c.meta.tier === energyMode.tier;
              return (
                <li
                  key={c.id}
                  className={`flex justify-between p-2 rounded border transition ${
                    isMatched
                      ? 'bg-amber-500/10 border-[#D4AF37]/40'
                      : 'bg-black/20 border-transparent opacity-70'
                  }`}
                >
                  <span>
                    <span className="text-[#D4AF37] font-medium">[{c.meta.tier}]</span>{' '}
                    {c.meta.cardName}
                  </span>
                  <span className="text-slate-400">
                    {isMatched ? t('card.recommended') : `${t('card.element')}${c.meta.elementIndex}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 5. esg_audit_log */}
        <section className="md:col-span-2 p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-teal-300">
              esg_audit_log ({auditLogs.items.length})
            </h2>
            <button
              onClick={() =>
                void auditLogs.upsert(`audit-${Date.now()}`, {
                  action: 'VERIFY',
                  targetEntityId: 'esg-2026-q4-01',
                  actorId: 'workbench-user',
                  sourceOrigin: 'manual-check',
                  summary: '手動觸發 Merkle 查驗',
                })
              }
              className="px-2 py-1 text-xs rounded bg-teal-600/80 hover:bg-teal-500"
            >
              {t('btn.add.audit')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {auditLogs.items.map((log) => (
              <li key={log.id} className="flex justify-between gap-2 p-2 rounded bg-black/20">
                <span>
                  <span className="text-teal-400 font-medium">[{log.meta.action}]</span>{' '}
                  {log.meta.targetEntityId} — {log.meta.summary ?? t('audit.noremark')}
                </span>
                <span className="text-slate-400 shrink-0">{log.meta.sourceOrigin}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 6. omni_memory */}
        <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-violet-300">
              omni_memory ({memories.items.length})
            </h2>
            <button
              onClick={() =>
                void memories.upsert(`mem-${Date.now()}`, {
                  kind: 'episodic',
                  content: '今日靈感：TypeBox AOT 驗證',
                  tags: ['idea', 'typebox'],
                  importance: 0.8,
                })
              }
              className="px-2 py-1 text-xs rounded bg-violet-600/80 hover:bg-violet-500"
            >
              {t('btn.add.memory')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {memories.items.map((m) => (
              <li key={m.id} className="flex justify-between p-2 rounded bg-black/20">
                <span>{m.meta.content?.toString().slice(0, 40)}</span>
                <span className="text-violet-400">{m.meta.kind}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 7. omni_comm */}
        <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-rose-300">
              omni_comm ({comms.items.length})
            </h2>
            <button
              onClick={() =>
                void comms.upsert(`comm-${Date.now()}`, {
                  operation: 'outbound',
                  content: '技術更新通知草稿',
                  language: 'zh-TW',
                  status: 'draft',
                })
              }
              className="px-2 py-1 text-xs rounded bg-rose-600/80 hover:bg-rose-500"
            >
              {t('btn.add.comm')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {comms.items.map((c) => (
              <li key={c.id} className="flex justify-between p-2 rounded bg-black/20">
                <span>{c.meta.content?.toString().slice(0, 40)}</span>
                <span className="text-rose-400">{c.meta.status ?? c.meta.operation}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 8. omni_evolution */}
        <section className="md:col-span-2 p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-medium text-sm text-orange-300">
              omni_evolution ({evolutions.items.length})
            </h2>
            <button
              onClick={() =>
                void evolutions.upsert(`evo-${Date.now()}`, {
                  period: '2026-W51',
                  metrics: { tasksCompleted: 12, deepWorkHours: 18.5, knowledgeOutput: 3, apiCost: 0.42 },
                  improvements: ['減少重複任務', '提升知識複利'],
                  technicalDebt: 0.12,
                  delta: 0.15,
                })
              }
              className="px-2 py-1 text-xs rounded bg-orange-600/80 hover:bg-orange-500"
            >
              {t('btn.add.evo')}
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {evolutions.items.map((e) => (
              <li key={e.id} className="flex justify-between gap-2 p-2 rounded bg-black/20">
                <span>
                  <span className="text-orange-400 font-medium">[{e.meta.period}]</span>{' '}
                  任務 {e.meta.metrics?.tasksCompleted} · 深度工作 {e.meta.metrics?.deepWorkHours}h
                </span>
                <span className="text-slate-400 shrink-0">debt: {e.meta.technicalDebt}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 428 懸浮機能鍵 (FloatingCoreDeck)：底部液態玻璃控制列 */}
      <nav
        aria-label="FloatingCoreDeck"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#001b36]/80 backdrop-blur-xl border border-white/15 shadow-2xl text-xs"
      >
        <button
          onClick={() => captureInputRef.current?.focus()}
          className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 hover:bg-sky-500/35"
          title="Alt + 1"
        >
          {t('float.capture')}
        </button>
        <button
          onClick={() => taskInputRef.current?.focus()}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35"
          title="Alt + 2"
        >
          {t('float.task')}
        </button>
        <button
          onClick={() => cardInputRef.current?.focus()}
          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-[#D4AF37] hover:bg-amber-500/35"
          title="Alt + 3"
        >
          {t('float.card')}
        </button>

        <span className="h-4 w-px bg-white/15 mx-1" />

        <button
          onClick={() => void handleTruthLock()}
          disabled={isLocked}
          className="px-2.5 py-1.5 rounded-lg bg-[#D4AF37]/20 text-[#D4AF37] hover:bg-[#D4AF37]/35 disabled:opacity-40"
          title="SHA-256 封印當前聚焦狀態"
        >
          {truthHash ? `${t('truth.locked')} ${truthHash.slice(0, 6)}…` : t('truth.lock')}
        </button>
        <button
          onClick={() => void handleVerifyMerkle()}
          className="px-2.5 py-1.5 rounded-lg bg-[#0ABAB5]/20 text-[#0ABAB5] hover:bg-[#0ABAB5]/35"
          title="Alt + M"
        >
          {t('truth.merkle')}
        </button>
        <button
          onClick={() => setIsLocked((prev) => !prev)}
          className={`px-2.5 py-1.5 rounded-lg border transition ${
            isLocked
              ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
              : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
          }`}
          title="Alt + L"
        >
          {isLocked ? t('truth.lock.alt') : t('lock')}
        </button>
      </nav>
    </div>
  );
}
