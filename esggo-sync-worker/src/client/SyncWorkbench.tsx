import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { SyncClient } from './syncClient';
import { useSyncByType } from './useSyncByType';
import { buildMerkleSnapshot, type MerkleSnapshot } from '../domain/merkle';
import { useSupabaseRealtime, getSupabaseBrowserClient } from './useSupabaseRealtime';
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

export function SyncWorkbench() {
  const client = useMemo(
    () =>
      new SyncClient({
        baseUrl: 'https://sync.esggo.co',
        region: 'ap-east-1',
        nodeId: 'browser-workbench-01',
        getAccessToken: async () => {
          const supabase = getSupabaseBrowserClient();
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

  // 精力濾鏡：依 valence 過濾任務與卡牌
  const filteredTasks = useMemo(() => {
    if (valence <= -0.2) {
      // 低能量：隱藏高負荷任務，只顯示 todo 狀態的整理類任務
      return tasks.items.filter((t) => t.meta.status === 'todo');
    }
    return tasks.items;
  }, [tasks.items, valence]);

  const filteredCards = useMemo(() => {
    if (valence >= 0.4) {
      // 高能量：高亮 PEAK 級別
      return cards.items.filter((c) => c.meta.tier === 'PEAK' || c.meta.tier === 'CORE');
    }
    if (valence <= -0.2) {
      // 低能量：推薦 ROOT 原則卡
      return cards.items.filter((c) => c.meta.tier === 'ROOT');
    }
    return cards.items;
  }, [cards.items, valence]);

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

  // 計算當前全表 Merkle Checksum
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

  return (
    <div className="p-4 space-y-4 bg-slate-950 text-slate-100 min-h-screen">
      {/* 頂部狀態列與 Merkle Checksum 觸發 */}
      <header className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white/5 backdrop-blur-md border border-white/10">
        <div>
          <h1 className="text-lg font-semibold text-amber-400">
            omniesggo_master 同步工作台
          </h1>
          <p className="text-xs text-slate-400">
            TypeBox AOT · neverthrow · Cloudflare Workers
          </p>
        </div>

        <div className="flex items-center gap-3">
          {snapshot && (
            <code className="px-2.5 py-1 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs">
              Merkle: {snapshot.rootHash.slice(0, 12)}… ({snapshot.count} 筆)
            </code>
          )}
          <button
            onClick={() => void handleVerifyMerkle()}
            disabled={verifying}
            className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium transition disabled:opacity-50"
          >
            {verifying ? '計算中…' : '校驗 Merkle Root'}
          </button>
        </div>
      </header>

      {/* 精力濾鏡滑桿 */}
      <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-medium text-sm text-slate-300">
            <i className="fa-solid fa-bolt mr-2 text-amber-400"></i>
            精力濾鏡 (valence: {valence.toFixed(2)})
          </h2>
          <span className="text-xs text-slate-400">
            {valence >= 0.4 ? '高能量 — 推薦 PEAK/CORE' : valence <= -0.2 ? '低能量 — 推薦 ROOT' : '中等能量'}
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

      {/* 模組健康狀態圖表 */}
      <section className="p-4 rounded-xl bg-white/5 border border-white/10">
        <h2 className="font-medium text-sm text-slate-300 mb-2">
          <i className="fa-solid fa-chart-bar mr-2 text-amber-400"></i>
          實體數量統計
        </h2>
        <div className="h-48">
          <canvas ref={chartRef} />
        </div>
      </section>

      {/* 熵減煉金爐：episodic 收件匣 */}
      <section className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
        <h2 className="font-medium text-sm text-violet-300">
          <i className="fa-solid fa-fire mr-2"></i>
          熵減煉金爐 — 收件匣 ({memories.items.filter((m) => m.meta.kind === 'episodic').length})
        </h2>
        <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
          {memories.items
            .filter((m) => m.meta.kind === 'episodic')
            .map((m) => (
              <li key={m.id} className="flex justify-between items-center p-2 rounded bg-black/20 gap-2">
                <span className="flex-1 truncate">{m.meta.content?.toString().slice(0, 50)}</span>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() =>
                      void auditLogs.upsert(`audit-archive-${Date.now()}`, {
                        action: 'DELETE',
                        targetEntityId: m.id,
                        actorId: 'workbench-user',
                        sourceOrigin: 'entropy-reduction',
                        summary: `歸檔 episodic 記憶: ${m.meta.content?.toString().slice(0, 30)}`,
                      })
                    }
                    className="px-1.5 py-0.5 text-xs rounded bg-red-600/80 hover:bg-red-500"
                    title="熵減歸檔"
                  >
                    歸檔
                  </button>
                  <button
                    onClick={() =>
                      void cards.upsert(`card-promoted-${Date.now()}`, {
                        cardName: m.meta.content?.toString().slice(0, 20) ?? '晉升卡牌',
                        tier: 'ROOT',
                        elementIndex: 0,
                        cost: 0,
                      })
                    }
                    className="px-1.5 py-0.5 text-xs rounded bg-amber-600/80 hover:bg-amber-500"
                    title="煉金晉升"
                  >
                    晉升
                  </button>
                </div>
              </li>
            ))}
        </ul>
      </section>

      {/* Bento Box 四宮格：四大實體即時操作 */}
      <main className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              className="px-2 py-1 text-xs rounded bg-sky-600/80 hover:bg-sky-500"
            >
              + 新增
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
              + 新增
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
              + 新增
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
            <h2 className="font-medium text-sm text-cyan-300">
              tcg_card ({filteredCards.length}/{cards.items.length})
            </h2>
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
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {filteredCards.map((c) => (
              <li key={c.id} className="flex justify-between p-2 rounded bg-black/20">
                <span>
                  [{c.meta.tier}] {c.meta.cardName}
                </span>
                <span className="text-cyan-400">
                  元素 #{c.meta.elementIndex} · Cost {c.meta.cost}
                </span>
              </li>
            ))}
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
              + 新增稽核紀錄
            </button>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-300 max-h-40 overflow-y-auto">
            {auditLogs.items.map((log) => (
              <li key={log.id} className="flex justify-between gap-2 p-2 rounded bg-black/20">
                <span>
                  <span className="text-teal-400 font-medium">[{log.meta.action}]</span>{' '}
                  {log.meta.targetEntityId} — {log.meta.summary ?? '無備註'}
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
              + 新增記憶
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
              + 新增溝通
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
              + 新增熵減報告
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
      </main>
    </div>
  );
}
