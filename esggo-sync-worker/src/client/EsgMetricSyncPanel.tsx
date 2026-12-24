import React, { useState, useMemo } from 'react';
import { useSyncByType } from './useSyncStore';
import { syncClient } from './useSyncStore';

type ScopeType = 'Scope1' | 'Scope2' | 'Scope3';

const SCOPE_STYLE: Record<ScopeType, string> = {
  Scope1: 'bg-[#003262]/10 text-[#003262] border-[#003262]/20',
  Scope2: 'bg-[#059669]/10 text-[#059669] border-[#059669]/20',
  Scope3: 'bg-[#D4AF37]/15 text-[#8a6d15] border-[#D4AF37]/30',
};

export function EsgMetricSyncPanel() {
  const { items, pendingCount, softDelete, flushNow } = useSyncByType('economy_pulse');
  const [title, setTitle] = useState('');
  const [scope, setScope] = useState<ScopeType>('Scope2');
  const [co2eKg, setCo2eKg] = useState('');
  const [standardRef, setStandardRef] = useState('[ISO-14064-1]');

  // 彙總總排放量（kg CO2e）
  const totalCo2eKg = useMemo(() => {
    return items.reduce((sum, item) => {
      const meta = item.meta as { co2eKg?: number } | undefined;
      return sum + (Number(meta?.co2eKg) || 0);
    }, 0);
  }, [items]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const value = Number(co2eKg);
    if (!trimmed || !Number.isFinite(value) || value < 0) return;

    const id = crypto.randomUUID();
    // 透過 LocalSyncClient 寫入本地 IndexedDB 並廣播給其他分頁
    await syncClient.upsertLocal(
      id,
      'economy_pulse',
      {
        metricCode: trimmed,
        currencyType: 'esg',
        value,
        unit: 'kg CO2e',
        reportingPeriod: new Date().toISOString().slice(0, 7),
        sourceOrigin: 'economy-pulse-panel',
        scope,
        co2eKg: value,
        standardRef: standardRef.trim() || undefined,
      } as any
    );

    setTitle('');
    setCo2eKg('');
  };

  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-white/40 bg-white/75 p-6 shadow-lg backdrop-blur-xl">
      {/* Header 與同步狀態 */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#003262]">
            ESG 碳盤查指標同步面板
          </h2>
          <p className="text-xs text-slate-500">
            支援離線記錄、單表多實體 (`esg_metric`) 與 HLC-CRDT 自動收斂
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              pendingCount > 0
                ? 'bg-[#D4AF37]/20 text-[#8a6d15]'
                : 'bg-[#059669]/15 text-[#059669]'
            }`}
          >
            {pendingCount > 0 ? `離線佇列 ${pendingCount} 筆` : '已與 Edge 同步'}
          </span>
          <button
            type="button"
            onClick={() => void flushNow()}
            className="rounded-lg bg-[#003262] px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
          >
            立即對帳
          </button>
        </div>
      </header>

      {/* Bento 摘要列 */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/70 bg-white/80 p-3">
          <p className="text-[11px] text-slate-500">已記錄指標</p>
          <p className="mt-0.5 text-xl font-semibold text-[#003262]">{items.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200/70 bg-white/80 p-3">
          <p className="text-[11px] text-slate-500">累計排放估算 (kg CO₂e)</p>
          <p className="mt-0.5 text-xl font-semibold text-[#059669]">
            {totalCo2eKg.toLocaleString()}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-slate-200/70 bg-white/80 p-3 sm:col-span-1">
          <p className="text-[11px] text-slate-500">預設引用標準</p>
          <p className="mt-0.5 truncate font-mono text-sm font-medium text-[#8a6d15]">
            {standardRef}
          </p>
        </div>
      </div>

      {/* 新增表單 */}
      <form onSubmit={(e) => void handleSubmit(e)} className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-12">
        <select
          value={scope}
          onChange={(e) => setScope(e.target.value as ScopeType)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-[#003262] outline-none focus:border-[#059669] sm:col-span-2"
        >
          <option value="Scope1">Scope 1</option>
          <option value="Scope2">Scope 2</option>
          <option value="Scope3">Scope 3</option>
        </select>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="排放源名稱（例：總部辦公室用電）"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#059669] sm:col-span-5"
        />

        <input
          type="number"
          min="0"
          step="0.01"
          value={co2eKg}
          onChange={(e) => setCo2eKg(e.target.value)}
          placeholder="kg CO₂e"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#059669] sm:col-span-2"
        />

        <input
          value={standardRef}
          onChange={(e) => setStandardRef(e.target.value)}
          placeholder="標準標註"
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs outline-none focus:border-[#059669] sm:col-span-2"
        />

        <button
          type="submit"
          className="rounded-lg bg-[#059669] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 sm:col-span-1"
        >
          新增
        </button>
      </form>

      {/* 指標清單 */}
      <ul className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <li className="py-6 text-center text-sm text-slate-400">
            尚無 `esg_metric` 指標紀錄，試著新增一筆或切換 Offline 測試離線同步。
          </li>
        ) : (
          items.map((item) => {
            const meta = item.meta as
              | { scope?: ScopeType; co2eKg?: number; standardRef?: string; metricCode?: string }
              | undefined;
            const itemScope: ScopeType = meta?.scope ?? 'Scope2';
            const itemCo2e = typeof meta?.co2eKg === 'number' ? meta.co2eKg : 0;
            const badgeClass = SCOPE_STYLE[itemScope] ?? SCOPE_STYLE.Scope2;

            return (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
                      {itemScope}
                    </span>
                    <p className="truncate text-sm font-medium text-slate-800">
                      {meta?.metricCode ?? item.id}
                    </p>
                    <span className="shrink-0 font-mono text-xs font-medium text-[#059669]">
                      {itemCo2e.toLocaleString()} kg CO₂e
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                    {meta?.standardRef ?? '[未標註標準]'} · {item.id.slice(0, 8)}…
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => softDelete(item.id)}
                  className="shrink-0 rounded-md px-2.5 py-1 text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  軟刪除
                </button>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
