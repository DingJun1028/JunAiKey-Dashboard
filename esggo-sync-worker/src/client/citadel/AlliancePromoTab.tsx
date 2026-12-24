import { useState } from 'react';
import {
  ALLIANCE_MILESTONES,
  buildReferralUrl,
  computeAllianceConversionRate,
  createInitialAllianceState,
  isMilestoneReady,
  resolveAllianceTier,
} from '../allianceEngine';
import type { RpgAppState } from '../rpgStore';

interface AlliancePromoTabProps {
  readonly state: RpgAppState;
  readonly onCustomizeCode: (newCode: string) => void;
  readonly onBindReferrerCode: (code: string) => void;
  readonly onRecordTestClick: () => void;
  readonly onRecordTestSignup: (nickname: string) => void;
  readonly onClaimMilestone: (milestoneId: string) => void;
  readonly onClaimPendingCredit: () => void;
  readonly onShowToast: (msg: string) => void;
}

const KIND_BADGE: Readonly<Record<string, { label: string; cls: string }>> = {
  milestone: { label: '里程碑', cls: 'bg-amber-100 text-amber-900 border-amber-400/60' },
  commission: { label: '推廣分潤', cls: 'bg-emerald-100 text-emerald-900 border-emerald-400/60' },
  oath_promo: { label: '誓言推廣', cls: 'bg-sky-100 text-sky-900 border-sky-400/60' },
  welcome_ref: { label: '綁定迎新', cls: 'bg-purple-100 text-purple-900 border-purple-400/60' },
};

export function AlliancePromoTab({
  state,
  onCustomizeCode,
  onBindReferrerCode,
  onRecordTestClick,
  onRecordTestSignup,
  onClaimMilestone,
  onClaimPendingCredit,
  onShowToast,
}: AlliancePromoTabProps) {
  const alliance = state.alliance ?? createInitialAllianceState();
  const referralUrl = buildReferralUrl(alliance.referralCode);
  const tierInfo = resolveAllianceTier(alliance.stats.signups);
  const convRate = computeAllianceConversionRate(alliance.stats);

  const [editingCode, setEditingCode] = useState(false);
  const [codeDraft, setCodeDraft] = useState(alliance.referralCode);
  const [inboundCode, setInboundCode] = useState('');
  const [subTab, setSubTab] = useState<'overview' | 'rewards' | 'allies'>('overview');

  const copyText = (text: string, successMsg: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).then(
        () => onShowToast(successMsg),
        () => onShowToast(successMsg)
      );
    } else {
      onShowToast(successMsg);
    }
  };

  const promoCopy = [
    `🗝️ 推薦你我正在用的《萬能元鑰・始源》RPG 生產力宇宙！`,
    `把待辦四象限、習慣打卡、記帳生活追蹤、番茄燈與卡牌養成合而為一！`,
    `🔗 專屬聯盟邀請連結：${referralUrl}`,
    `🎫 輸入我的推廣碼「${alliance.referralCode}」立即領取新盟友禮（+80 碎片 · +1 ✦星輝）！`,
  ].join('\n');

  const readyMilestoneCount = ALLIANCE_MILESTONES.filter((m) =>
    isMilestoneReady(alliance, m)
  ).length;

  return (
    <div className="space-y-2.5 citadel-fade">
      {/* 聯盟階級橫幅（深曜石金高對比卡，避免受 .citadel-panel 淺底覆蓋） */}
      <div
        className="rounded-2xl border-2 border-[#c9a14a] p-3 text-[#f6f0e2] shadow-md space-y-2"
        style={{
          background: 'linear-gradient(135deg, #231d14 0%, #2d2418 55%, #1a150e 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 border-2 border-[#ebd49a]"
              style={{ backgroundColor: `${tierInfo.current.badgeColor}33` }}
            >
              {tierInfo.current.glyph}
            </span>
            <div className="min-w-0">
              <div className="text-[9.5px] citadel-sans font-bold tracking-[2px] text-[#ebd49a]">
                ALLIANCE PARTNER · 聯盟推廣系統
              </div>
              <div className="text-sm font-bold text-[#fffdf7] truncate">
                {tierInfo.current.name}（分潤 {tierInfo.current.commissionPct}%）
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] citadel-sans text-[#ebd49a]">待領分潤</div>
            <div className="text-base font-bold text-emerald-300 tabular-nums">
              {alliance.stats.pendingCredit} 盟點
            </div>
          </div>
        </div>

        {/* 升級進度條 */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] citadel-sans text-[#ebd49a]/90">
            <span>
              {tierInfo.next
                ? `距離下一階【${tierInfo.next.glyph} ${tierInfo.next.name}】還差 ${Math.max(0, tierInfo.next.minSignups - alliance.stats.signups)} 位盟友`
                : '👑 已達最高聯盟合夥人階級！'}
            </span>
            <span className="tabular-nums font-bold">{tierInfo.progressPct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#c9a14a] to-[#34d399]"
              style={{ width: `${tierInfo.progressPct}%` }}
            />
          </div>
        </div>

        {alliance.stats.pendingCredit > 0 && (
          <button
            type="button"
            onClick={onClaimPendingCredit}
            className="w-full py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold text-xs citadel-sans cursor-pointer hover:brightness-110 shadow"
          >
            💎 一鍵結算領取待領分潤（{alliance.stats.pendingCredit} 盟點 → 碎片＆元素＆星輝）
          </button>
        )}
      </div>

      {/* 三子分頁：推廣與統計 / 獎勵領取記錄 / 盟友名單 */}
      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setSubTab('overview')}
          className={`citadel-tab-btn !text-[10.5px] !px-1 ${subTab === 'overview' ? 'active' : ''}`}
        >
          🔗 推廣＆統計
        </button>
        <button
          type="button"
          onClick={() => setSubTab('rewards')}
          className={`citadel-tab-btn !text-[10.5px] !px-1 ${subTab === 'rewards' ? 'active' : ''}`}
        >
          🎁 領取記錄{readyMilestoneCount > 0 ? ` (${readyMilestoneCount}!)` : ` (${alliance.rewardClaims.length})`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('allies')}
          className={`citadel-tab-btn !text-[10.5px] !px-1 ${subTab === 'allies' ? 'active' : ''}`}
        >
          🤝 盟友 ({alliance.invitedAllies.length})
        </button>
      </div>

      {/* 子頁 1：專屬推廣碼、專屬推廣連結、聯盟統計儀表板 */}
      {subTab === 'overview' && (
        <div className="space-y-2.5">
          {/* 專屬推廣碼 ＋ 推廣連結卡片 */}
          <div className="citadel-panel space-y-2 border-[var(--gold)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--gold-dark)]">🎫 我的專屬推廣碼</span>
              <button
                type="button"
                onClick={() => {
                  setEditingCode((v) => !v);
                  setCodeDraft(alliance.referralCode);
                }}
                className="text-[10px] citadel-sans font-bold text-[var(--accent-dark)] underline cursor-pointer"
              >
                {editingCode ? '取消編輯' : '✏️ 自訂推廣碼'}
              </button>
            </div>

            {editingCode ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={codeDraft}
                  onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                  placeholder="輸入 4~20 碼英數（例：OMNI-VIP88）"
                  className="citadel-input !py-1.5 !text-xs font-mono font-bold flex-1"
                />
                <button
                  type="button"
                  onClick={() => {
                    onCustomizeCode(codeDraft);
                    setEditingCode(false);
                  }}
                  className="citadel-btn-accent !px-3 !py-1.5 !text-xs shrink-0"
                >
                  保存
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--gold)] bg-[#fffdf7] px-3 py-2">
                <span className="font-mono text-base font-bold tracking-widest text-[var(--ink)]">
                  {alliance.referralCode}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(alliance.referralCode, `📋 已複製專屬推廣碼：${alliance.referralCode}`)
                  }
                  className="citadel-btn-accent !px-2.5 !py-1 !text-[10.5px] shrink-0"
                >
                  📋 複製碼
                </button>
              </div>
            )}

            <div className="space-y-1">
              <div className="text-[10.5px] citadel-sans font-bold text-[var(--ink-muted)]">
                🔗 我的專屬推廣連結（自動綁定 ?ref 歸因）：
              </div>
              <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-line)] bg-[#faf5e8] px-2.5 py-1.5">
                <span className="text-[10.5px] font-mono text-[var(--ink)] truncate flex-1">
                  {referralUrl}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(referralUrl, '🔗 已複製專屬聯盟推廣連結！')}
                  className="px-2 py-1 rounded-lg bg-[#2a241c] text-[#ebd49a] text-[10px] citadel-sans font-bold cursor-pointer shrink-0"
                >
                  複製連結
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => copyText(promoCopy, '📣 已複製社群推廣文案（含專屬連結與推廣碼）！')}
              className="citadel-btn-primary !py-2 !text-xs"
            >
              📣 一鍵複製社群推廣貼文（LINE / Threads / IG）
            </button>
          </div>

          {/* 聯盟統計 4 格數據儀表板 */}
          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--gold-dark)]">📊 聯盟推廣即時統計</span>
              <span className="text-[10px] citadel-sans text-[var(--ink-muted)]">
                累計已領 {alliance.stats.totalClaimedCredit} 盟點 · {alliance.stats.totalClaimedShards} 碎片
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] py-2 px-1">
                <div className="text-base font-bold text-[var(--ink)] tabular-nums">
                  {alliance.stats.clicks}
                </div>
                <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">連結點擊</div>
              </div>
              <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] py-2 px-1">
                <div className="text-base font-bold text-[var(--accent-dark)] tabular-nums">
                  {alliance.stats.signups}
                </div>
                <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">註冊盟友</div>
              </div>
              <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] py-2 px-1">
                <div className="text-base font-bold text-emerald-700 tabular-nums">
                  {alliance.stats.activeAllies}
                </div>
                <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">活躍盟友</div>
              </div>
              <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] py-2 px-1">
                <div className="text-base font-bold text-amber-700 tabular-nums">{convRate}%</div>
                <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">轉化率</div>
              </div>
            </div>

            {/* 實戰推廣測試／手動登錄盟友條 */}
            <div className="flex gap-1.5 pt-1 border-t border-[var(--border-line)]/60">
              <button
                type="button"
                onClick={onRecordTestClick}
                className="citadel-btn-ghost flex-1 !py-1.5 !text-[10.5px]"
              >
                🖱️ 模擬連結點擊 (+5)
              </button>
              <button
                type="button"
                onClick={() =>
                  onRecordTestSignup(`特派盟友 #${alliance.stats.signups + 1}`)
                }
                className="citadel-btn-accent flex-1 !py-1.5 !text-[10.5px]"
              >
                🤝 登錄新盟友加入 (+分潤)
              </button>
            </div>
          </div>

          {/* 綁定推薦人推廣碼（領新盟友迎新禮） */}
          <div className="citadel-panel space-y-1.5">
            <div className="text-[11px] font-bold text-[var(--ink)]">
              🎁 填寫推薦人推廣碼（綁定即領 +80 碎片 · +1 ✦星輝）
            </div>
            {alliance.boundReferrerCode ? (
              <div className="text-xs citadel-sans font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 rounded-lg px-2.5 py-1.5">
                ✓ 已成功綁定引路人推廣碼：{alliance.boundReferrerCode}
              </div>
            ) : (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={inboundCode}
                  onChange={(e) => setInboundCode(e.target.value.toUpperCase())}
                  placeholder="輸入好友的推廣碼（例：OMNI-FRIEND）..."
                  className="citadel-input !py-1.5 !text-xs font-mono flex-1"
                />
                <button
                  type="button"
                  disabled={!inboundCode.trim()}
                  onClick={() => {
                    onBindReferrerCode(inboundCode);
                    setInboundCode('');
                  }}
                  className="citadel-btn-accent !px-3 !py-1.5 !text-xs shrink-0 disabled:opacity-45"
                >
                  綁定領禮
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 子頁 2：聯盟里程碑獎勵 ＋ 完整聯盟獎勵領取記錄表 */}
      {subTab === 'rewards' && (
        <div className="space-y-2.5">
          <div className="citadel-panel space-y-2">
            <div className="text-xs font-bold text-[var(--gold-dark)]">
              🏆 聯盟推廣里程碑獎勵（達標一鍵領取）
            </div>
            <div className="space-y-1.5">
              {ALLIANCE_MILESTONES.map((ms) => {
                const claimed = alliance.claimedMilestoneIds.includes(ms.id);
                const ready = isMilestoneReady(alliance, ms);
                const cur = alliance.stats[ms.requirementType];
                const pct = Math.min(100, Math.round((cur / ms.threshold) * 100));
                return (
                  <div
                    key={ms.id}
                    className={`rounded-xl border p-2.5 space-y-1.5 ${
                      claimed
                        ? 'border-emerald-300 bg-emerald-50/40 opacity-80'
                        : ready
                          ? 'border-amber-500 bg-amber-50/75 shadow-sm'
                          : 'border-[var(--border-line)] bg-[#fffdf7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--ink)]">{ms.title}</div>
                        <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">
                          獎勵：+{ms.rewardShards} 碎片 · +{ms.rewardStarlight} ✦星輝 · +{ms.rewardElementShards} ❖ · +{ms.rewardCredit} 盟點
                        </div>
                      </div>
                      {claimed ? (
                        <span className="px-2 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] citadel-sans font-bold shrink-0">
                          ✓ 已領取
                        </span>
                      ) : ready ? (
                        <button
                          type="button"
                          onClick={() => onClaimMilestone(ms.id)}
                          className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 text-[10.5px] citadel-sans font-bold cursor-pointer shrink-0 animate-pulse"
                        >
                          🎁 領取
                        </button>
                      ) : (
                        <span className="text-[10px] citadel-sans font-bold text-[var(--ink-muted)] tabular-nums shrink-0">
                          {cur}/{ms.threshold}
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#e8dfc8] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 聯盟獎勵領取記錄明細表 */}
          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--gold-dark)]">
                📜 聯盟獎勵領取記錄（{alliance.rewardClaims.length} 筆）
              </span>
              <span className="text-[10px] citadel-sans text-emerald-700 font-bold">
                累計 {alliance.stats.totalClaimedCredit} 盟點
              </span>
            </div>

            {alliance.rewardClaims.length === 0 ? (
              <div className="text-center py-4 text-xs citadel-sans text-[var(--ink-muted)]">
                尚無領取記錄，達成上方聯盟里程碑或結算推廣分潤後會自動寫入此明細表！
              </div>
            ) : (
              <div className="space-y-1.5">
                {alliance.rewardClaims.map((rec) => {
                  const badge = KIND_BADGE[rec.kind] ?? KIND_BADGE.milestone!;
                  return (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] px-2.5 py-2 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded border text-[9px] citadel-sans font-bold shrink-0 ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-xs font-bold text-[var(--ink)] truncate">
                            {rec.title}
                          </span>
                        </div>
                        <span className="text-[9.5px] citadel-sans font-bold text-emerald-700 shrink-0">
                          ✅ 已入帳
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] citadel-sans text-[var(--ink-muted)]">
                        <span>
                          +{rec.shards} 碎片
                          {rec.starlight > 0 ? ` · +${rec.starlight} ✦` : ''}
                          {rec.elementShards > 0 ? ` · +${rec.elementShards} ❖` : ''}
                          {rec.creditPoints > 0 ? ` · +${rec.creditPoints} 盟點` : ''}
                        </span>
                        <span className="tabular-nums">{rec.claimedAt}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 子頁 3：已邀請盟友名單 */}
      {subTab === 'allies' && (
        <div className="citadel-panel space-y-2">
          <div className="text-xs font-bold text-[var(--gold-dark)]">
            🤝 已邀請聯盟夥伴（{alliance.invitedAllies.length} 位）
          </div>
          {alliance.invitedAllies.length === 0 ? (
            <div className="text-center py-4 text-xs citadel-sans text-[var(--ink-muted)]">
              尚未有盟友透過你的推廣連結加入，快去分享專屬推廣連結或公開誓言吧！
            </div>
          ) : (
            <div className="space-y-1.5">
              {alliance.invitedAllies.map((ally) => (
                <div
                  key={ally.id}
                  className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--ink)] truncate">
                      {ally.active ? '🌟' : '🌱'} {ally.nickname}
                    </div>
                    <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">
                      來源：{ally.source === 'oath_card' ? '誓言推廣卡' : ally.source === 'code' ? '推廣碼' : '專屬連結'} · {ally.joinedAt}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-emerald-700 tabular-nums">
                      +{ally.commissionCredit} 盟點
                    </div>
                    <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">
                      {ally.active ? '活躍推進中' : '已註冊'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
