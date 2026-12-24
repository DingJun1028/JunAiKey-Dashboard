import React, { useState, useEffect } from 'react';
import { useSyncStore, syncClient } from './useSyncStore';

export function SyncDemoPanel() {
  const { items, pendingCount, upsert, softDelete, flushNow } = useSyncStore();
  const [draft, setDraft] = useState('');

  useEffect(() => {
    void syncClient.syncAll();

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncClient.syncAll();
      }
    };

    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(() => void syncClient.syncAll(), 30_000);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    upsert(crypto.randomUUID(), 'quest_dispatch', { title, status: 'todo' } as any);
    setDraft('');
  };

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200/70 bg-white/80 p-6 shadow-sm backdrop-blur-md">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#003262]">
            全端雙向同步任務清單
          </h2>
          <p className="text-xs text-slate-500">
            支援離線寫入、IndexedDB 持久化與跨分頁即時廣播
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              pendingCount > 0
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {pendingCount > 0 ? `待同步 ${pendingCount} 筆` : '已同步'}
          </span>
          <button
            type="button"
            onClick={() => void flushNow()}
            className="rounded-lg bg-[#003262] px-3 py-1 text-xs font-medium text-white transition hover:opacity-90"
          >
            立即對帳
          </button>
        </div>
      </header>

      <form onSubmit={handleCreate} className="mb-4 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="輸入新任務（斷網也可立即新增）..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#059669]"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#059669] px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
        >
          新增
        </button>
      </form>

      <ul className="divide-y divide-slate-100">
        {items.length === 0 ? (
          <li className="py-6 text-center text-sm text-slate-400">
            目前尚無資料，試著新增一筆或切換 Offline 測試離線同步。
          </li>
        ) : (
          items.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-2.5">
              <div className="min-w-0 pr-3">
                <p className="truncate text-sm font-medium text-slate-800">
                  {(item.meta as any)?.title ?? item.id}
                </p>
                <p className="truncate font-mono text-[11px] text-slate-400">
                  {item.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => softDelete(item.id, 'task')}
                className="shrink-0 rounded-md px-2 py-1 text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                軟刪除
              </button>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
