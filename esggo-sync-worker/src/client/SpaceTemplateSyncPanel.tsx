import React, { useState } from 'react';
import { useSyncByType, syncClient } from './useSyncStore';

type LayoutMode = 'bento' | 'canvas';

interface SpaceTemplateMeta {
  layoutMode?: LayoutMode;
  locked?: boolean;
  slotCount?: number;
}

export function SpaceTemplateSyncPanel() {
  const { items, pendingCount, softDelete, flushNow } = useSyncByType('space_template');
  const [title, setTitle] = useState('');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('bento');
  const [slotCount, setSlotCount] = useState(12);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    await syncClient.upsertLocal(
      crypto.randomUUID(),
      'space_template',
      {
        name: trimmed,
        mode: layoutMode,
        slotCount: Math.min(64, Math.max(1, Number(slotCount) || 12)),
        locked: false,
        sourceOrigin: 'space-template-panel',
      } as any
    );

    setTitle('');
  };

  const toggleLayoutMode = async (uuid: string, currentMeta: SpaceTemplateMeta) => {
    if (currentMeta.locked) return;
    const nextMode: LayoutMode = currentMeta.layoutMode === 'canvas' ? 'bento' : 'canvas';
    await syncClient.upsertLocal(
      uuid,
      'space_template',
      { ...currentMeta, mode: nextMode, sourceOrigin: 'space-template-panel' } as any
    );
  };

  const toggleLock = async (uuid: string, currentMeta: SpaceTemplateMeta) => {
    await syncClient.upsertLocal(
      uuid,
      'space_template',
      { ...currentMeta, locked: !currentMeta.locked, sourceOrigin: 'space-template-panel' } as any
    );
  };

  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-white/40 bg-white/75 p-6 shadow-lg backdrop-blur-xl">
      {/* Header 與同步狀態 */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#003262]">
            空間模板同步面板 (`space_template`)
          </h2>
          <p className="text-xs text-slate-500">
            支援離線建立、切換 Bento / Canvas 模式與鎖定防呆狀態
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

      {/* 新增空間模板表單 */}
      <form onSubmit={(e) => void handleCreate(e)} className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-12">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="空間模板名稱（例：omniesggo-hq）"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0ABAB5] sm:col-span-6"
        />

        <select
          value={layoutMode}
          onChange={(e) => setLayoutMode(e.target.value as LayoutMode)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-[#003262] outline-none focus:border-[#0ABAB5] sm:col-span-2"
        >
          <option value="bento">Bento Grid</option>
          <option value="canvas">Free Canvas</option>
        </select>

        <input
          type="number"
          min={1}
          max={64}
          value={slotCount}
          onChange={(e) => setSlotCount(Number(e.target.value))}
          placeholder="插槽數"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0ABAB5] sm:col-span-2"
        />

        <button
          type="submit"
          className="rounded-lg bg-[#059669] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 sm:col-span-2"
        >
          新增模板
        </button>
      </form>

      {/* 模板清單 */}
      <ul className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <li className="py-6 text-center text-sm text-slate-400">
            尚無 `space_template` 紀錄，試著新增一個 Bento 或 Canvas 模板。
          </li>
        ) : (
          items.map((item) => {
            const meta = (item.meta as SpaceTemplateMeta | undefined) ?? {
              layoutMode: 'bento',
              locked: false,
              slotCount: 12,
            };
            const isLocked = Boolean(meta.locked);
            const mode: LayoutMode = meta.layoutMode === 'canvas' ? 'canvas' : 'bento';

            return (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        mode === 'bento'
                          ? 'border-[#003262]/20 bg-[#003262]/10 text-[#003262]'
                          : 'border-[#0ABAB5]/30 bg-[#0ABAB5]/15 text-[#066d6a]'
                      }`}
                    >
                      {mode}
                    </span>
                    <p className="truncate text-sm font-medium text-slate-800">
                      {(item.meta as any)?.name ?? item.id}
                    </p>
                    <span className="shrink-0 font-mono text-xs text-slate-500">
                      {meta.slotCount ?? 12} slots
                    </span>
                    {isLocked && (
                      <span className="rounded bg-[#D4AF37]/20 px-1.5 py-0.5 text-[10px] font-medium text-[#8a6d15]">
                        LOCKED
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                    {item.id.slice(0, 8)}…
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => void toggleLayoutMode(item.id, meta)}
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    切換為 {mode === 'bento' ? 'Canvas' : 'Bento'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleLock(item.id, meta)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      isLocked
                        ? 'bg-[#D4AF37]/20 text-[#8a6d15] hover:bg-[#D4AF37]/30'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {isLocked ? '解鎖' : '鎖定'}
                  </button>
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => softDelete(item.id)}
                    className="rounded-md px-2.5 py-1 text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    軟刪除
                  </button>
                </div>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
