import React, { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  createVaultSignedUrl,
  deleteVaultFile,
  downloadVaultJson,
  fetchOmniCloudStats,
  getCloudAutoSyncEnabled,
  getDeviceLabel,
  invokeEdgeAiDigest,
  invokeEdgeWeeklyReport,
  listVaultFiles,
  pingOmniEdgeHub,
  pullCitadelSnapshot,
  pushCitadelSnapshot,
  searchOmniBrainCloud,
  sendMagicLinkOtp,
  setCloudAutoSyncEnabled,
  signInAsGuestAnonymous,
  signInWithEmailPassword,
  signOutCloud,
  signUpWithEmailPassword,
  syncOmniNotesToCloud,
  uploadVaultAttachment,
  uploadVaultJsonBackup,
  type EdgeAiDigestResult,
  type EdgeHealthResult,
  type OmniBrainFragmentResult,
  type OmniCloudStats,
  type VaultFileItem,
} from '../supabasePlatform';
import { OmniSvgIcon } from './OmniIcons';

export interface SupabaseCloudNoteInput {
  id: string;
  title: string;
  content: string;
  tags?: string[];
  sourceUrl?: string;
  starSeal?: string;
}

export interface SupabaseCloudModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onlineDevices: number;
  deviceNames: string[];
  /** 可選：若由 OmniCitadel 開啟，傳入目前 RPG 狀態供即時雲端快照同步／還原 */
  getCurrentRpgSnapshot?: () => {
    stateJson: Record<string, unknown>;
    meta: { heroLevel: number; totalXp: number; completedQuests: number; starNodesUnlocked: number };
  };
  onRestoreRpgSnapshot?: (stateJson: Record<string, unknown>) => void;
  /** 可選：傳入目前萬能筆記清單供一鍵同步至 Postgres 全文檢索智庫 */
  localNotes?: SupabaseCloudNoteInput[];
  /** 可選：將 Edge AI 編撰出的知識片段直接寫回本地萬能筆記 */
  onSaveDigestedNote?: (note: { title: string; content: string; tags: string[] }) => void;
  /** 可選：透過 Realtime Broadcast 廣播脈衝至其他裝置 */
  onSendRealtimePulse?: (message: string) => Promise<void>;
  onToast?: (msg: string) => void;
}

type CloudTab = 'sync' | 'brain' | 'vault' | 'edge';

export const SupabaseCloudModal: React.FC<SupabaseCloudModalProps> = ({
  open,
  onClose,
  user,
  onlineDevices,
  deviceNames,
  getCurrentRpgSnapshot,
  onRestoreRpgSnapshot,
  localNotes = [],
  onSaveDigestedNote,
  onSendRealtimePulse,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<CloudTab>('sync');
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [autoSync, setAutoSync] = useState<boolean>(() => getCloudAutoSyncEnabled());

  const [edgeHealth, setEdgeHealth] = useState<EdgeHealthResult | null>(null);
  const [stats, setStats] = useState<OmniCloudStats | null>(null);

  // OmniBrain FTS + Edge AI Digest
  const [searchQuery, setSearchQuery] = useState('');
  const [brainResults, setBrainResults] = useState<OmniBrainFragmentResult[]>([]);
  const [digestInput, setDigestInput] = useState('');
  const [digestResult, setDigestResult] = useState<EdgeAiDigestResult['digest'] | null>(null);

  // Storage Vault
  const [vaultFiles, setVaultFiles] = useState<VaultFileItem[]>([]);

  // Edge Weekly Report & Realtime Pulse
  const [weeklyMd, setWeeklyMd] = useState('');
  const [pulseText, setPulseText] = useState('⚡ 專注衝刺啟動，跨裝置同步共振中！');

  const notify = useCallback(
    (msg: string) => {
      setStatusMsg(msg);
      if (onToast) onToast(msg);
    },
    [onToast]
  );

  const refreshCloudOverview = useCallback(async () => {
    const [health, cloudStats] = await Promise.all([
      pingOmniEdgeHub(),
      user ? fetchOmniCloudStats() : Promise.resolve({ ok: false, stats: undefined }),
    ]);
    setEdgeHealth(health);
    if (cloudStats.ok && cloudStats.stats) {
      setStats(cloudStats.stats);
    }
    if (user) {
      const filesRes = await listVaultFiles(user.id);
      if (filesRes.ok) setVaultFiles(filesRes.files);
    }
  }, [user]);

  useEffect(() => {
    if (!open) return;
    void refreshCloudOverview();
  }, [open, refreshCloudOverview]);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return notify('請輸入 Email');
    setBusy(true);
    try {
      if (authMode === 'magic') {
        const res = await sendMagicLinkOtp(email);
        notify(res.ok ? '✉️ Magic Link 已寄出，請至信箱點擊連結登入！' : `寄送失敗：${res.error}`);
      } else if (authMode === 'signup') {
        if (password.length < 6) return notify('密碼至少需 6 個字元');
        const res = await signUpWithEmailPassword(email, password);
        if (!res.ok) return notify(`註冊失敗：${res.error}`);
        notify(res.needsConfirm ? '✉️ 註冊成功，請至信箱完成驗證！' : '✦ 註冊並登入成功！已啟用免費層全功能');
      } else {
        if (!password) return notify('請輸入密碼');
        const res = await signInWithEmailPassword(email, password);
        notify(res.ok ? '✦ Supabase 登入成功！已同步 JWT 至工作台' : `登入失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGuestLogin = async () => {
    setBusy(true);
    try {
      const res = await signInAsGuestAnonymous();
      notify(
        res.ok
          ? '✦ 已透過匿名訪客工作階段啟用雲端免費層體驗！'
          : `匿名登入未開啟（可改用 Email 登入）：${res.error}`
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePushSnapshot = async () => {
    if (!user || !getCurrentRpgSnapshot) return notify('請先登入並於 RPG 主堡模式操作');
    setBusy(true);
    try {
      const { stateJson, meta } = getCurrentRpgSnapshot();
      const res = await pushCitadelSnapshot(user.id, stateJson, meta);
      if (res.ok) {
        notify(`☁ 已將 Lv.${meta.heroLevel}（${meta.totalXp} XP）快照同步至 Supabase Postgres！`);
        await refreshCloudOverview();
      } else {
        notify(`同步失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePullSnapshot = async () => {
    if (!user || !onRestoreRpgSnapshot) return notify('請先登入');
    setBusy(true);
    try {
      const res = await pullCitadelSnapshot(user.id);
      if (!res.ok) return notify(`讀取失敗：${res.error}`);
      if (!res.row) return notify('雲端尚無存檔快照，請先按「上傳雲端」');
      onRestoreRpgSnapshot(res.row.state_json);
      notify(`✦ 已從雲端還原 Lv.${res.row.hero_level}（來自 ${res.row.device_label}）！`);
    } finally {
      setBusy(false);
    }
  };

  const handleSyncBrain = async () => {
    if (!user) return notify('請先登入 Supabase');
    setBusy(true);
    try {
      const res = await syncOmniNotesToCloud(user.id, localNotes);
      if (res.ok) {
        notify(`🧠 已同步 ${res.count} 則萬能智庫片段至 Postgres 全文檢索表！`);
        await refreshCloudOverview();
        const searchRes = await searchOmniBrainCloud(searchQuery);
        if (searchRes.ok) setBrainResults(searchRes.items);
      } else {
        notify(`智庫同步失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSearchBrain = async () => {
    if (!user) return notify('請先登入 Supabase');
    setBusy(true);
    try {
      const res = await searchOmniBrainCloud(searchQuery);
      if (res.ok) {
        setBrainResults(res.items);
        notify(`🔍 Postgres FTS RPC 命中 ${res.items.length} 則知識片段`);
      } else {
        notify(`檢索失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEdgeDigest = async () => {
    if (!user) return notify('請先登入 Supabase');
    if (!digestInput.trim()) return notify('請貼上一段文章、想法或會議紀錄');
    setBusy(true);
    try {
      const res = await invokeEdgeAiDigest({
        rawText: digestInput,
        saveToBrain: true,
      });
      if (res.ok && res.digest) {
        setDigestResult(res.digest);
        if (onSaveDigestedNote) {
          onSaveDigestedNote({
            title: res.digest.title,
            content: digestInput.trim(),
            tags: res.digest.omniTags,
          });
        }
        const saveFailed =
          Boolean(res.saveError) || res.saved === false || (!res.saved && res.savedId === null);
        if (saveFailed) {
          notify(
            `⚠️ Edge 編撰完成，但雲端智庫寫入失敗：${res.saveError || '未知錯誤'}（印記：${res.digest.starSeal}）`,
          );
        } else {
          notify(`⚡ Edge Function 編撰完成並寫入雲端智庫（印記：${res.digest.starSeal}）`);
        }
        await refreshCloudOverview();
      } else {
        notify(`Edge 編撰失敗：${res.message || res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUploadBackup = async () => {
    if (!user || !getCurrentRpgSnapshot) return notify('請先登入並於 RPG 模式備份');
    setBusy(true);
    try {
      const { stateJson } = getCurrentRpgSnapshot();
      const res = await uploadVaultJsonBackup(user.id, stateJson);
      if (res.ok) {
        notify('📦 已上傳 JSON 備份至私有 Storage 保險庫（omni-citadel-vault）');
        await refreshCloudOverview();
      } else {
        notify(`上傳失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setBusy(true);
    try {
      const res = await uploadVaultAttachment(user.id, file);
      if (res.ok) {
        notify(`📎 已上傳附件「${file.name}」至 Supabase Storage！`);
        await refreshCloudOverview();
      } else {
        notify(`上傳失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreVaultFile = async (path: string) => {
    if (!onRestoreRpgSnapshot) return;
    setBusy(true);
    try {
      const res = await downloadVaultJson(path);
      if (res.ok && res.json) {
        onRestoreRpgSnapshot(res.json);
        notify('✦ 已從 Storage 保險庫備份還原 RPG 狀態！');
      } else {
        notify(`還原失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleOpenSignedUrl = async (path: string) => {
    const url = await createVaultSignedUrl(path, 300);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      notify('無法產生 5 分鐘暫時簽章連結');
    }
  };

  const handleDeleteVaultFile = async (path: string) => {
    setBusy(true);
    try {
      const res = await deleteVaultFile(path);
      if (res.ok) {
        notify('🗑 已自雲端保險庫刪除檔案');
        await refreshCloudOverview();
      } else {
        notify(`刪除失敗：${res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateWeeklyReport = async () => {
    if (!user) return notify('請先登入 Supabase');
    setBusy(true);
    try {
      const res = await invokeEdgeWeeklyReport();
      if (res.ok && res.markdown) {
        setWeeklyMd(res.markdown);
        if (res.warnings?.length) {
          notify(`⚠️ 雲端週報已產生（${res.date}），但部分查詢失敗：${res.warnings.join('；')}`);
        } else {
          notify(`📜 Edge Function 已鑄造 ${res.date} 雲端週報！`);
        }
      } else {
        notify(`週報產生失敗：${res.message || res.error}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendPulse = async () => {
    if (!user || !onSendRealtimePulse) return notify('請先登入以開啟多裝置 Realtime 共振');
    await onSendRealtimePulse(pulseText.trim() || '⚡ OmniCitadel 跨裝置共振訊號');
    notify('📡 已透過 Supabase Realtime Broadcast 廣播至您所有在線裝置！');
  };

  const toggleAutoSync = () => {
    const next = !autoSync;
    setAutoSync(next);
    setCloudAutoSyncEnabled(next);
    notify(next ? '☁ 已開啟 RPG 異動自動雲端同步（節流防抖）' : '⏸ 已切換為手動雲端同步');
  };

  const pillars = [
    { key: 'Auth', ok: Boolean(user), note: user ? '已登入' : '待登入' },
    { key: 'Postgres+RLS', ok: true, note: stats?.hasSnapshot ? `Lv.${stats.heroLevel}` : '就緒' },
    { key: 'Realtime', ok: Boolean(user), note: user ? `${Math.max(1, onlineDevices)} 裝置` : '就緒' },
    { key: 'Storage 1GB', ok: true, note: `${stats?.vaultFilesCount ?? vaultFiles.length} 檔` },
    { key: 'Edge Hub', ok: Boolean(edgeHealth?.ok), note: edgeHealth?.ok ? `${edgeHealth.latencyMs ?? 0}ms` : '測速中' },
    { key: 'FTS+Cron', ok: true, note: `${stats?.brainFragmentsCount ?? 0} 智庫` },
  ];

  const tabs: Array<{ id: CloudTab; icon: 'icon-rune-sockets' | 'icon-nav-brain' | 'icon-backup-export' | 'icon-battle-card'; label: string }> = [
    { id: 'sync', icon: 'icon-rune-sockets', label: '帳號＆存檔' },
    { id: 'brain', icon: 'icon-nav-brain', label: '智庫 FTS/AI' },
    { id: 'vault', icon: 'icon-backup-export', label: 'Storage 庫' },
    { id: 'edge', icon: 'icon-battle-card', label: '週報＆共振' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Supabase 免費層全應用雲端中樞"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90svh] flex flex-col rounded-2xl border border-emerald-500/40 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* 頂部精簡單列標頭 */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800 bg-gradient-to-r from-emerald-950/80 via-slate-950 to-cyan-950/60">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 flex items-center justify-center shrink-0">
              <OmniSvgIcon name="icon-rune-sockets" size={16} />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-emerald-200 leading-snug break-words">
                Supabase 免費層全應用中樞
              </h2>
              <p className="text-[10px] text-slate-400 leading-snug break-words">
                Omniesggo · {getDeviceLabel()} · {user ? user.email || '匿名訪客' : '本機離線優先'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshCloudOverview()}
              disabled={busy}
              title="重新整理雲端遙測與 Edge 健康狀態"
              className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-900 hover:border-emerald-400/60 text-slate-300 flex items-center justify-center"
            >
              <OmniSvgIcon name="icon-echo-refresh" size={16} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉"
              className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-sm font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 六大免費層服務實時狀態矩陣 */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 px-3 py-2 bg-slate-900/70 border-b border-slate-800">
          {pillars.map((p) => (
            <div
              key={p.key}
              className={`rounded-lg px-2 py-1 border text-center ${
                p.ok
                  ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-200'
                  : 'border-slate-700/80 bg-slate-900 text-slate-400'
              }`}
            >
              <div className="text-[10px] font-bold truncate">{p.key}</div>
              <div className="text-[9.5px] opacity-85 truncate">{p.note}</div>
            </div>
          ))}
        </div>

        {/* 四大功能頁籤（Icon 導向） */}
        <div className="grid grid-cols-4 gap-1 px-3 py-1.5 border-b border-slate-800 bg-slate-950">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <OmniSvgIcon name={t.icon} size={16} />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* 主內容捲動區 */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
          {statusMsg && (
            <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/40 px-3 py-2 text-[11px] text-cyan-200">
              {statusMsg}
            </div>
          )}

          {/* TAB 1: Auth + Postgres RLS Cloud Save */}
          {activeTab === 'sync' && (
            <div className="space-y-3">
              {!user ? (
                <form
                  onSubmit={handleAuthSubmit}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-300">🔐 啟用 Supabase 雲端帳號（Auth + RLS）</span>
                    <div className="flex gap-1 text-[10px]">
                      {(['signin', 'signup', 'magic'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setAuthMode(m)}
                          className={`px-2 py-0.5 rounded border ${
                            authMode === m
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-slate-700 text-slate-400'
                          }`}
                        >
                          {m === 'signin' ? '登入' : m === 'signup' ? '註冊' : '免密信箱'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="輸入您的 Email..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
                    />
                    {authMode !== 'magic' && (
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="密碼（至少 6 碼）..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                    >
                      {authMode === 'signin' ? '立即登入' : authMode === 'signup' ? '建立免費雲端帳號' : '寄送 Magic Link'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleGuestLogin()}
                      className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold disabled:opacity-50"
                    >
                      匿名訪客體驗
                    </button>
                  </div>
                  <p className="text-[10.5px] text-slate-400">
                    登入後自動同步 JWT 給 JunAiKey 工作台與 Cloudflare Sync Worker，所有資料表與 Storage 皆受嚴格 per-user RLS 保護。
                  </p>
                </form>
              ) : (
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="font-bold text-emerald-200">
                        🟢 {user.email || '匿名訪客'} · {Math.max(1, onlineDevices)} 台裝置在線共振
                      </div>
                      <div className="text-[10px] text-slate-400">
                        在線裝置：{deviceNames.length > 0 ? deviceNames.join('、') : getDeviceLabel()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOutCloud();
                        notify('已登出 Supabase 雲端帳號（本地資料完整保留）');
                      }}
                      className="px-2.5 py-1 rounded-lg border border-rose-500/50 bg-rose-950/40 text-rose-200 text-[11px] font-bold"
                    >
                      登出
                    </button>
                  </div>

                  {/* 即時雲端遙測數據 */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">雲端英雄快照</div>
                      <div className="font-bold text-amber-300">
                        {stats?.hasSnapshot ? `Lv.${stats.heroLevel} · ${stats.totalXp} XP` : '尚未上傳'}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">雲端智庫片段</div>
                      <div className="font-bold text-cyan-300">{stats?.brainFragmentsCount ?? 0} 則</div>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">工作台主表筆數</div>
                      <div className="font-bold text-emerald-300">{stats?.masterRecordsCount ?? 0} 筆</div>
                    </div>
                    <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2">
                      <div className="text-[10px] text-slate-400">Storage 檔案</div>
                      <div className="font-bold text-purple-300">{stats?.vaultFilesCount ?? vaultFiles.length} 檔</div>
                    </div>
                  </div>

                  {/* 雙向同步按鈕 + 自動同步開關 */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {getCurrentRpgSnapshot && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handlePushSnapshot()}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <OmniSvgIcon name="icon-backup-export" size={16} />
                        <span>立即上傳 RPG 雲端快照</span>
                      </button>
                    )}
                    {onRestoreRpgSnapshot && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handlePullSnapshot()}
                        className="px-3 py-1.5 rounded-lg border border-cyan-500/50 bg-cyan-950/50 hover:bg-cyan-900/50 text-cyan-200 font-bold flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <OmniSvgIcon name="icon-backup-import" size={16} />
                        <span>從雲端拉取還原</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={toggleAutoSync}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold ${
                        autoSync
                          ? 'border-amber-400/50 bg-amber-950/40 text-amber-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {autoSync ? '⚡ 自動同步：開' : '⏸ 自動同步：關'}
                    </button>
                  </div>
                </div>
              )}

              {/* 免費層額度與已啟用基礎設施清單 */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 space-y-1.5 text-[11px] text-slate-300">
                <div className="font-bold text-amber-200">✨ 已為您的平台全面啟用 Supabase Free Tier 六大引擎</div>
                <ul className="space-y-1 text-slate-400 list-disc list-inside">
                  <li><strong>Postgres 17 + RLS</strong>：`omni_citadel_snapshots`（跨裝置存檔）與 `omni_brain_fragments`（智庫全文檢索＋`pgvector` 384 維就緒）</li>
                  <li><strong>Auth 驗證</strong>：Email／密碼、Magic Link 免密登入與匿名體驗，自動共用 JWT 給工作台</li>
                  <li><strong>Realtime 即時引擎</strong>：多裝置 Presence 在線數、Broadcast 脈衝廣播與資料庫異動自動同步</li>
                  <li><strong>Storage 1GB 保險庫</strong>：私有 `omni-citadel-vault`（單檔 5MB），支援 JSON 備份與附件上傳</li>
                  <li><strong>Edge Function `omni-cloud-hub`</strong>：免費 50 萬次/月，提供 `/ai-digest` 雲端編撰與 `/weekly-report` 週報鑄造</li>
                  <li><strong>`pg_cron` 每日心跳</strong>：`omni-citadel-daily-heartbeat` 每日自動巡檢維持資料庫活躍</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 2: OmniBrain Postgres FTS + Edge AI Digest */}
          {activeTab === 'brain' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-cyan-300">🔍 Postgres 全文檢索智庫（FTS RPC + 萬能標籤）</span>
                  <button
                    type="button"
                    disabled={busy || !user}
                    onClick={() => void handleSyncBrain()}
                    className="px-2.5 py-1 rounded-lg bg-cyan-700 hover:bg-cyan-600 text-white text-[11px] font-bold disabled:opacity-50"
                  >
                    同步本地筆記 ({localNotes.length})
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleSearchBrain();
                    }}
                    placeholder="輸入關鍵字或萬能標籤，透過 search_omni_brain RPC 檢索..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={busy || !user}
                    onClick={() => void handleSearchBrain()}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold disabled:opacity-50"
                  >
                    檢索
                  </button>
                </div>
                {brainResults.length > 0 && (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
                    {brainResults.map((item) => (
                      <div key={item.id} className="rounded-lg border border-slate-800 bg-slate-950 p-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-100 leading-snug break-words">{item.title}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                            {item.star_seal || 'INT'}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-400 leading-relaxed break-words mt-0.5">{item.content}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(item.tags ?? []).map((tag) => (
                            <span key={tag} className="text-[9.5px] px-1.5 py-0.5 rounded-full bg-slate-800 text-cyan-300">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-slate-900/70 p-3 space-y-2">
                <div className="font-bold text-emerald-300">⚡ Edge Function `/ai-digest` 雲端智庫編撰器</div>
                <textarea
                  rows={3}
                  value={digestInput}
                  onChange={(e) => setDigestInput(e.target.value)}
                  placeholder="貼上任何文章段落、靈感或筆記，由 Supabase Edge Function 自動萃取標題、萬能標籤、星盤印記並寫入雲端智庫..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100"
                />
                <button
                  type="button"
                  disabled={busy || !user}
                  onClick={() => void handleEdgeDigest()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <OmniSvgIcon name="icon-note-compile" size={16} />
                  <span>雲端 AI 編撰並入庫</span>
                </button>
                {digestResult && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-2.5 space-y-1 text-[11px]">
                    <div className="font-bold text-emerald-200">{digestResult.title}</div>
                    <div className="text-slate-300">{digestResult.summary}</div>
                    <div className="text-amber-300">建議微行動：{digestResult.actionQuest}（印記：{digestResult.starSeal}）</div>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {digestResult.omniTags.map((t) => (
                        <span key={t} className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-900/70 text-emerald-200">
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Supabase Storage Vault */}
          {activeTab === 'vault' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-2">
                <div className="font-bold text-purple-300">📦 私有 Storage 雲端保險庫（`omni-citadel-vault` · 免費層 1GB）</div>
                <div className="flex flex-wrap items-center gap-2">
                  {getCurrentRpgSnapshot && (
                    <button
                      type="button"
                      disabled={busy || !user}
                      onClick={() => void handleUploadBackup()}
                      className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold disabled:opacity-50"
                    >
                      一鍵備份 RPG JSON 至雲端
                    </button>
                  )}
                  <label className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer">
                    上傳附件／戰報圖（≤5MB）
                    <input
                      type="file"
                      disabled={busy || !user}
                      onChange={handleUploadFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                {vaultFiles.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-slate-500">
                    {user ? '保險庫目前為空，可先按上方「一鍵備份 RPG JSON」或上傳圖片附件。' : '請先登入以檢視您的專屬私有保險庫。'}
                  </div>
                ) : (
                  vaultFiles.map((f) => (
                    <div
                      key={f.path}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-100 truncate">{f.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {(f.size / 1024).toFixed(1)} KB · {f.updatedAt ? new Date(f.updatedAt).toLocaleString('zh-TW') : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {f.name.endsWith('.json') && onRestoreRpgSnapshot && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRestoreVaultFile(f.path)}
                            className="px-2 py-1 rounded bg-cyan-800 hover:bg-cyan-700 text-cyan-100 text-[10px] font-bold"
                          >
                            還原
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleOpenSignedUrl(f.path)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold"
                        >
                          開啟
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteVaultFile(f.path)}
                          title="刪除檔案"
                          className="p-1 rounded bg-rose-950/60 hover:bg-rose-900/70 text-rose-300"
                        >
                          <OmniSvgIcon name="icon-delete" size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: Edge Weekly Report + Realtime Broadcast */}
          {activeTab === 'edge' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/35 bg-slate-900/70 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-300">📜 聖典定版裁決・Edge Function 雲端週報</span>
                  <button
                    type="button"
                    disabled={busy || !user}
                    onClick={() => void handleGenerateWeeklyReport()}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold disabled:opacity-50"
                  >
                    立即鑄造雲端週報
                  </button>
                </div>
                {weeklyMd ? (
                  <div className="space-y-2">
                    <pre className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-[10.5px] text-slate-200 whitespace-pre-wrap max-h-48 overflow-y-auto">
                      {weeklyMd}
                    </pre>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(weeklyMd);
                        notify('📋 已複製週報 Markdown！');
                      }}
                      className="px-2.5 py-1 rounded-lg border border-amber-400/50 text-amber-200 text-[11px] font-bold"
                    >
                      複製 Markdown
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    點擊上方按鈕將由 Supabase Edge Function 即時彙整您的 RPG 進度、萬能智庫片段與工作台紀錄，生成結構化週報。
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-cyan-500/35 bg-slate-900/70 p-3 space-y-2">
                <div className="font-bold text-cyan-300">📡 Realtime 多裝置即時共振廣播（{Math.max(1, onlineDevices)} 台在線）</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pulseText}
                    onChange={(e) => setPulseText(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={!user}
                    onClick={() => void handleSendPulse()}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold disabled:opacity-50"
                  >
                    發射脈衝
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
