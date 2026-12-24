import { useEffect, useState } from 'react';
import type { CitadelLocale } from '../citadelI18n';
import { getCloudToken, API_BASE } from '../rpgStore';

interface SaasPlan {
  readonly id: 'free' | 'pro' | 'sovereign';
  readonly name: string;
  readonly priceLabel: string;
  readonly aiDailyQuota: number;
  readonly syncRatePerMin: number;
  readonly runeSlots: number;
  readonly features: readonly string[];
}

interface SaasAccountInfo {
  readonly userId: string;
  readonly email: string | null;
  readonly plan: 'free' | 'pro' | 'sovereign';
  readonly aiAvailable: boolean;
  readonly region: string;
  readonly nodeId: string;
  readonly limits: {
    readonly aiDailyQuota: number;
    readonly syncRatePerMin: number;
    readonly runeSlots: number;
  };
}

const FALLBACK_PLANS: readonly SaasPlan[] = [
  {
    id: 'free',
    name: 'Explorer Free',
    priceLabel: '$0 / 月',
    aiDailyQuota: 50,
    syncRatePerMin: 60,
    runeSlots: 6,
    features: ['離線優先 PWA + 本地主權儲存', 'Supabase RLS 雲端同步', 'OmniGennie Workers AI 基礎配額', '124 張 OmniCard_TCG 圖鑑'],
  },
  {
    id: 'pro',
    name: 'Citadel Pro',
    priceLabel: '$12 / 月',
    aiDailyQuota: 500,
    syncRatePerMin: 240,
    runeSlots: 6,
    features: ['OmniGennie 優先 SSE 串流配額', '第二大腦向量檢索 RAG 強化', '多裝置即時廣播與自動快照', '進階 5T 稽核軌跡保留'],
  },
  {
    id: 'sovereign',
    name: 'Sovereign Enterprise',
    priceLabel: '$39 / 月',
    aiDailyQuota: 5000,
    syncRatePerMin: 1000,
    runeSlots: 12,
    features: ['專屬組織租戶與自訂 Workers 節點', 'SLA 99.9% Edge API 保障', '自動化熵減排程與 Webhook 整合', '完整審計日誌匯出'],
  },
];

interface SaasAccountModalProps {
  readonly open: boolean;
  readonly locale: CitadelLocale;
  readonly cloudEmail?: string | null;
  readonly onClose: () => void;
  readonly onOpenCloudHub: () => void;
  readonly onExportSave: () => void;
}

export function SaasAccountModal({
  open,
  locale,
  cloudEmail,
  onClose,
  onOpenCloudHub,
  onExportSave,
}: SaasAccountModalProps) {
  const [plans, setPlans] = useState<readonly SaasPlan[]>(FALLBACK_PLANS);
  const [account, setAccount] = useState<SaasAccountInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    void (async () => {
      try {
        const plansRes = await fetch(`${API_BASE}/api/saas/plans`);
        if (plansRes.ok) {
          const json = (await plansRes.json()) as { ok?: boolean; plans?: SaasPlan[] };
          if (active && json.ok && Array.isArray(json.plans) && json.plans.length > 0) {
            setPlans(json.plans);
          }
        }
        const token = await getCloudToken();
        if (token) {
          const accRes = await fetch(`${API_BASE}/api/saas/account`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (accRes.ok) {
            const json = (await accRes.json()) as { ok?: boolean; account?: SaasAccountInfo };
            if (active && json.ok && json.account) {
              setAccount(json.account);
            }
          }
        } else if (active) {
          setAccount(null);
        }
      } catch {
        // fallback cleanly
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const activePlan = account?.plan ?? 'free';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="SaaS Account and Plans"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[var(--gold)] bg-[#fffdf7] text-[var(--ink)] shadow-2xl p-4 sm:p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border-line)] pb-3">
          <div>
            <div className="text-[10.5px] citadel-sans font-bold tracking-widest text-[var(--gold-dark)] uppercase">
              OMNICITADEL SAAS · TENANT &amp; QUOTA
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--ink)]">
              {locale === 'en' ? 'SaaS Workspace, Plan & Compliance' : 'SaaS 租戶帳號、方案配額與合規中心'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="citadel-btn-ghost !py-1 !px-2.5 !text-xs"
            aria-label="關閉"
          >
            ✕
          </button>
        </div>

        {/* 目前租戶狀態與連線 */}
        <div className="citadel-panel space-y-2 bg-gradient-to-br from-[#fffdf7] to-[#f4ecdb]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[var(--ink)]">
                {account
                  ? `☁ 已連線雲端租戶 (${account.email ?? cloudEmail ?? account.userId.slice(0, 8)})`
                  : cloudEmail
                    ? `☁ 雲端帳號：${cloudEmail}`
                    : '☯ 本地主權訪客模式（Local-First Explorer）'}
              </div>
              <div className="text-[11px] citadel-sans text-[var(--ink-muted)] mt-0.5">
                {loading
                  ? '正在同步邊緣節點配額…'
                  : account
                    ? `目前方案：${activePlan.toUpperCase()} · Workers AI：${account.aiAvailable ? '已啟用' : '待機'} · 節點：${account.region}/${account.nodeId}`
                    : '登入 Supabase 雲端中樞即可啟用跨裝置同步與 Cloudflare Workers AI 雲端配額'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCloudHub();
                }}
                className="citadel-btn-primary !py-1.5 !px-3 !text-xs"
              >
                {account || cloudEmail ? '管理雲端連線' : '登入 / 註冊雲端'}
              </button>
              <button
                type="button"
                onClick={onExportSave}
                className="citadel-btn-ghost !py-1.5 !px-2.5 !text-xs"
              >
                匯出資料 (JSON)
              </button>
            </div>
          </div>
        </div>

        {/* SaaS 三階方案矩陣 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {plans.map((plan) => {
            const isCurrent = plan.id === activePlan;
            return (
              <div
                key={plan.id}
                className={`rounded-xl border p-3 space-y-2 ${
                  isCurrent
                    ? 'border-[var(--accent)] bg-[rgba(0,168,198,0.07)] shadow-sm'
                    : 'border-[var(--border-line)] bg-white/80'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[var(--ink)]">{plan.name}</span>
                  {isCurrent && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-white text-[9.5px] font-bold">
                      目前方案
                    </span>
                  )}
                </div>
                <div className="text-sm font-extrabold text-[var(--gold-dark)]">{plan.priceLabel}</div>
                <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
                  AI 每日 {plan.aiDailyQuota} 次 · 同步 {plan.syncRatePerMin}/分
                </div>
                <ul className="space-y-1 text-[10.5px] citadel-sans text-[var(--ink)]">
                  {plan.features.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* 隱私權、服務條款與健康狀態 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-line)] text-[11px] citadel-sans text-[var(--ink-muted)]">
          <div className="flex items-center gap-3">
            <a href="./privacy.html" target="_blank" rel="noreferrer" className="underline hover:text-[var(--accent-dark)]">
              隱私權政策 (Privacy)
            </a>
            <a href="./terms.html" target="_blank" rel="noreferrer" className="underline hover:text-[var(--accent-dark)]">
              服務條款 (Terms)
            </a>
            <a
              href={`${API_BASE}/health`}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[var(--accent-dark)]"
            >
              Edge API 狀態
            </a>
          </div>
          <span>5T Protocol · RLS Isolated</span>
        </div>
      </div>
    </div>
  );
}
