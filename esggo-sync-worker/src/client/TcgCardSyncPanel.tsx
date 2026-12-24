import React, { useState } from 'react';
import { useSyncByType, syncClient } from './useSyncStore';

type CardTier = 'ROOT' | 'CORE' | 'PEAK';

interface TcgCardMeta {
  tier?: CardTier;
  elementIndex?: number;
  cost?: number;
}

const TIER_STYLE: Record<CardTier, string> = {
  ROOT: 'border-[#059669]/30 bg-[#059669]/10 text-[#059669]',
  CORE: 'border-[#003262]/25 bg-[#003262]/10 text-[#003262]',
  PEAK: 'border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#8a6d15]',
};

const TIER_LABEL: Record<CardTier, string> = {
  ROOT: '根源 (ROOT)',
  CORE: '核心 (CORE)',
  PEAK: '巔峰 (PEAK)',
};

export function TcgCardSyncPanel() {
  const { items, pendingCount, softDelete, flushNow } = useSyncByType('omnicard_tcg');
  const [title, setTitle] = useState('');
  const [tier, setTier] = useState<CardTier>('ROOT');
  const [elementIndex, setElementIndex] = useState(1);
  const [cost, setCost] = useState(2);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const clampedElement = Math.min(12, Math.max(1, Number(elementIndex) || 1));
    const clampedCost = Math.min(20, Math.max(0, Number(cost) || 0));

    await syncClient.upsertLocal(
      crypto.randomUUID(),
      'omnicard_tcg',
      {
        cardCode: `CUSTOM-${Date.now()}`,
        cardName: trimmed,
        expansion: 'OM01',
        rarity: tier === 'PEAK' ? 'UR' : tier === 'CORE' ? 'SSR' : 'SR',
        faction: `元素-${clampedElement}`,
        manaCost: clampedCost,
        summonSource: 'codex',
        ownedCount: 1,
      } as any
    );

    setTitle('');
  };

  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-white/40 bg-white/75 p-6 shadow-lg backdrop-blur-xl">
      {/* Header 與同步狀態 */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#003262]">
            TCG 卡牌同步面板 (`tcg_card`)
          </h2>
          <p className="text-xs text-slate-500">
            支援 3 大聖階（ROOT / CORE / PEAK）、12 色元素系統與離線 HLC-CRDT 同步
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

      {/* 新增卡牌表單 */}
      <form onSubmit={(e) => void handleCreate(e)} className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-12">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="卡牌名稱（例：光之聖典·共鳴）"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0ABAB5] sm:col-span-5"
        />

        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as CardTier)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-[#003262] outline-none focus:border-[#0ABAB5] sm:col-span-2"
        >
          <option value="ROOT">ROOT 根源</option>
          <option value="CORE">CORE 核心</option>
          <option value="PEAK">PEAK 巔峰</option>
        </select>

        <input
          type="number"
          min={1}
          max={12}
          value={elementIndex}
          onChange={(e) => setElementIndex(Number(e.target.value))}
          placeholder="元素(1-12)"
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0ABAB5] sm:col-span-2"
        />

        <input
          type="number"
          min={0}
          max={20}
          value={cost}
          onChange={(e) => setCost(Number(e.target.value))}
          placeholder="費用(0-20)"
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm outline-none focus:border-[#0ABAB5] sm:col-span-1"
        />

        <button
          type="submit"
          className="rounded-lg bg-[#059669] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 sm:col-span-2"
        >
          新增卡牌
        </button>
      </form>

      {/* 卡牌清單 */}
      <ul className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <li className="py-6 text-center text-sm text-slate-400">
            尚無 `tcg_card` 紀錄，試著新增一張卡牌以測試單表多實體同步。
          </li>
        ) : (
          items.map((item) => {
            const meta = (item.meta as TcgCardMeta | undefined) ?? {
              tier: 'ROOT',
              elementIndex: 1,
              cost: 0,
            };
            const cardTier: CardTier =
              meta.tier === 'CORE' || meta.tier === 'PEAK' ? meta.tier : 'ROOT';

            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${TIER_STYLE[cardTier]}`}
                    >
                      {TIER_LABEL[cardTier]}
                    </span>
                    <p className="truncate text-sm font-medium text-slate-800">
                      {(item.meta as any)?.cardName ?? item.id}
                    </p>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                      E-{meta.elementIndex ?? 1}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-medium text-[#003262]">
                      Cost {meta.cost ?? 0}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                    {item.id.slice(0, 8)}…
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
