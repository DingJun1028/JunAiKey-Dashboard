import { lazy, Suspense, useEffect, useState } from 'react';
import {
  resolveWorldview,
  type AddHabitOptions,
  type OathStatus,
  type OathType,
  type RpgAppState,
} from '../rpgStore';
import {
  buildOathPromotionCopy,
  createInitialAllianceState,
} from '../allianceEngine';
import { HabitFormationPanel } from './HabitFormationPanel';
import { OmniIconButton } from './OmniIcons';

const AlliancePromoTab = lazy(() =>
  import('./AlliancePromoTab').then((m) => ({ default: m.AlliancePromoTab }))
);

export type OathsHubSection = 'habits' | 'oaths' | 'alliance';

const OATH_PROMO_TAGS = ['#自律挑戰', '#健康遠征', '#創作打卡', '#早起盟約'] as const;

interface OathsTabProps {
  readonly state: RpgAppState;
  readonly initialSection?: OathsHubSection;
  readonly isLayoutLocked?: boolean;
  readonly onAddOath: (payload: { text: string; type: OathType; witnessName: string }) => void;
  readonly onTransitionOath: (oathId: string, status: OathStatus) => void;
  readonly onShareOath: (oathId: string, tag?: string) => void;
  readonly onCheerPost: (postId: string) => void;
  readonly onAdoptOath: (postId: string) => void;
  readonly onNeedleBreakAllStyx?: () => void;
  readonly onOpenOrderLamp?: () => void;
  // 習慣養成＆打卡記錄
  readonly onAddHabit: (name: string, options?: AddHabitOptions) => void;
  readonly onToggleHabitDate: (habitId: string, dateKey: string, note?: string) => void;
  readonly onUpdateHabitNote: (habitId: string, dateKey: string, note: string) => void;
  readonly onRemoveHabit: (habitId: string) => void;
  // 聯盟推廣系統
  readonly onCustomizeReferralCode: (newCode: string) => void;
  readonly onBindReferrerCode: (code: string) => void;
  readonly onRecordAllianceClick: () => void;
  readonly onRecordAllianceSignup: (nickname: string) => void;
  readonly onClaimAllianceMilestone: (milestoneId: string) => void;
  readonly onClaimPendingAllianceCredit: () => void;
  readonly onShowToast: (msg: string) => void;
}

export function OathsTab({
  state,
  initialSection = 'habits',
  isLayoutLocked = false,
  onAddOath,
  onTransitionOath,
  onShareOath,
  onCheerPost,
  onAdoptOath,
  onNeedleBreakAllStyx,
  onOpenOrderLamp,
  onAddHabit,
  onToggleHabitDate,
  onUpdateHabitNote,
  onRemoveHabit,
  onCustomizeReferralCode,
  onBindReferrerCode,
  onRecordAllianceClick,
  onRecordAllianceSignup,
  onClaimAllianceMilestone,
  onClaimPendingAllianceCredit,
  onShowToast,
}: OathsTabProps) {
  const wv = resolveWorldview(state);
  const alliance = state.alliance ?? createInitialAllianceState();

  const [section, setSection] = useState<OathsHubSection>(initialSection);
  const [filter, setFilter] = useState<'active' | 'done' | 'styx' | 'community'>('active');
  const [text, setText] = useState('');
  const [oathType, setOathType] = useState<OathType>('public');
  const [witnessName, setWitnessName] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>(OATH_PROMO_TAGS[0]);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const handleSubmit = () => {
    const clean = text.trim();
    if (!clean) return;
    onAddOath({ text: clean, type: oathType, witnessName });
    setText('');
    setWitnessName('');
  };

  const copyOathPromo = (oathText: string, witness?: string, tag?: string) => {
    const copy = buildOathPromotionCopy({
      oathText,
      witnessName: witness,
      referralCode: alliance.referralCode,
      tag: tag || selectedTag,
    });
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(copy).then(
        () => onShowToast('📣 已複製誓言社群推廣貼文（自動附帶你的專屬聯盟推廣連結！）'),
        () => onShowToast('📣 已生成誓言社群推廣貼文！')
      );
    } else {
      onShowToast('📣 已生成誓言社群推廣貼文！');
    }
  };

  const activeCnt = state.oaths.filter((o) => o.status === 'active').length;
  const doneCnt = state.oaths.filter((o) => o.status === 'done').length;
  const styxCnt = state.oaths.filter((o) => o.status === 'styx').length;
  const filteredOaths = state.oaths.filter((o) => o.status === filter);
  const hasSilverCaneEquipped = state.equipped_artifacts.weapon_id === 'DC01-007';

  return (
    <div className="citadel-fade space-y-2.5">
      {/* 頂部三大核心分頁：🌱 習慣養成＆打卡 / 🛡️ 誓言社群推廣 / 🤝 聯盟推廣 */}
      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setSection('habits')}
          className={`citadel-tab-btn !text-[11px] !px-1 ${section === 'habits' ? 'active' : ''}`}
        >
          🌱 習慣打卡 ({state.habits.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('oaths')}
          className={`citadel-tab-btn !text-[11px] !px-1 ${section === 'oaths' ? 'active' : ''}`}
        >
          🛡️ 誓言社群 ({state.oaths.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('alliance')}
          className={`citadel-tab-btn !text-[11px] !px-1 ${section === 'alliance' ? 'active' : ''}`}
        >
          🤝 聯盟推廣
          {alliance.stats.pendingCredit > 0 ? `·${alliance.stats.pendingCredit}` : ''}
        </button>
      </div>

      {/* 秩序蕃茄燈快捷條 */}
      {onOpenOrderLamp && section !== 'alliance' && (
        <button
          type="button"
          onClick={onOpenOrderLamp}
          className="w-full py-1.5 px-3 rounded-xl border border-[#c9a14a] bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#0f2454] text-[#fef3c7] text-[11px] citadel-sans font-bold shadow-sm flex items-center justify-between gap-2 cursor-pointer hover:brightness-110"
        >
          <span className="leading-snug break-words text-left">🏮 雅典娜・秩序蕃茄燈（番茄鐘 × 正計時 × 白噪音）</span>
          <span className="text-[10px] text-[#ebd49a] shrink-0">累積 {state.pomodoroCount} 輪 ›</span>
        </button>
      )}

      {/* 分頁 1：習慣養成與打卡記錄（完整日曆熱力圖＋7日補卡＋心得日誌） */}
      {section === 'habits' && (
        <HabitFormationPanel
          state={state}
          isLayoutLocked={isLayoutLocked}
          onAddHabit={onAddHabit}
          onToggleHabitDate={onToggleHabitDate}
          onUpdateHabitNote={onUpdateHabitNote}
          onRemoveHabit={onRemoveHabit}
        />
      )}

      {/* 分頁 2：誓言系統（社群公布／見證打氣／推廣分享自動附帶聯盟連結） */}
      {section === 'oaths' && (
        <div className="space-y-2.5">
          <div className="citadel-panel text-center py-2 space-y-1.5">
            <div className="text-xl text-[var(--gold-dark)]">{wv.companionGlyph}</div>
            <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
              母牌 {wv.artifactCore}：公開誓言推廣 <strong>+15 XP & +15 盟點</strong>；兌現獲 <strong>✦ +2 星輝</strong>
            </div>
            {hasSilverCaneEquipped && onNeedleBreakAllStyx && (
              <button
                type="button"
                onClick={onNeedleBreakAllStyx}
                className="citadel-btn-accent !w-full !py-1.5 !text-[11px]"
              >
                🗡️ 神器解鎖【純銀羽翼刺針】一鍵破緘重啟全部冥河契約 ({styxCnt})
              </button>
            )}
          </div>

          {/* 四分頁：履行中 / 已兌現 / 冥河登記 / 🌐 社群公布牆 */}
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => setFilter('active')}
              className={`citadel-tab-btn !text-[10.5px] ${filter === 'active' ? 'active' : ''}`}
            >
              履行中 ({activeCnt})
            </button>
            <button
              type="button"
              onClick={() => setFilter('done')}
              className={`citadel-tab-btn !text-[10.5px] ${filter === 'done' ? 'active' : ''}`}
            >
              已兌現 ({doneCnt})
            </button>
            <button
              type="button"
              onClick={() => setFilter('styx')}
              className={`citadel-tab-btn !text-[10.5px] ${filter === 'styx' ? 'active' : ''}`}
            >
              {wv.vocab.styx}
            </button>
            <button
              type="button"
              onClick={() => setFilter('community')}
              className={`citadel-tab-btn !text-[10.5px] ${filter === 'community' ? 'active' : ''}`}
            >
              🌐 社群 ({state.communityPosts.length})
            </button>
          </div>

          {filter !== 'community' && (
            <div className="citadel-panel space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                  placeholder={`立下新的${wv.vocab.oaths}（可社群公開並附帶聯盟推廣連結）...`}
                  className="citadel-input"
                />
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="citadel-btn-primary !w-24 !py-0 shrink-0"
                >
                  立下誓言
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={oathType}
                  onChange={(e) => setOathType(e.target.value as OathType)}
                  className="citadel-select !py-1.5 !text-xs"
                >
                  <option value="public">🌐 公開見證（社群推廣）</option>
                  <option value="team">⚯ 同盟契約</option>
                  <option value="personal">🛡️ 個人誓約</option>
                </select>
                <input
                  type="text"
                  value={witnessName}
                  onChange={(e) => setWitnessName(e.target.value)}
                  placeholder="見證人姓名（選填）"
                  className="citadel-input !py-1.5 !text-xs"
                />
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] citadel-sans text-[var(--ink-muted)]">推廣標籤：</span>
                {OATH_PROMO_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className={`px-2 py-0.5 rounded-full text-[10px] citadel-sans font-bold cursor-pointer border ${
                      selectedTag === tag
                        ? 'bg-[#2a241c] text-[#ebd49a] border-[#2a241c]'
                        : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filter === 'community' ? (
            <div className="space-y-2">
              <div className="citadel-panel bg-[#f4f8fb] border-[var(--accent)] flex items-center justify-between gap-2 py-2">
                <div className="text-[11px] citadel-sans text-[var(--ink)]">
                  <strong>🌐 社群誓言公布牆</strong> · 每一則公開誓言自動綁定你的推廣碼{' '}
                  <span className="font-mono font-bold text-[var(--accent-dark)]">
                    {alliance.referralCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSection('alliance')}
                  className="text-[10px] citadel-sans font-bold text-[var(--accent-dark)] underline shrink-0 cursor-pointer"
                >
                  聯盟統計 ›
                </button>
              </div>

              {state.communityPosts.length === 0 ? (
                <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)] py-5">
                  尚無公開見證的誓言，可在「履行中」點擊「🌐 公開社群」發布並賺取 +15 聯盟點數！
                </div>
              ) : (
                state.communityPosts.map((p) => (
                  <div key={p.id} className="citadel-panel no-break-inside border border-[#B8860B]/60 space-y-2">
                    <div className="flex justify-between items-center text-[10px] citadel-sans text-[var(--accent-dark)] font-bold">
                      <span>
                        🌐 {p.tag || '#自律挑戰'} · {p.type.toUpperCase()}
                      </span>
                      <span>{p.date}</span>
                    </div>
                    <div className="text-[13px] font-bold citadel-sans text-[var(--ink)]">
                      「{p.title}」
                    </div>
                    <div className="text-[10px] citadel-sans text-[var(--ink-muted)] flex flex-wrap gap-2">
                      {p.witnessName && <span>👥 見證人：{p.witnessName}</span>}
                      {p.referralCode && <span>🎫 聯盟碼：{p.referralCode}</span>}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[var(--border-line)]/50">
                      <button
                        type="button"
                        onClick={() => onCheerPost(p.id)}
                        className="px-2.5 py-1 rounded-full border border-amber-400 bg-amber-50 hover:bg-amber-100 text-[10.5px] citadel-sans font-bold text-amber-900 cursor-pointer"
                      >
                        🔥 見證打氣 ({p.cheers ?? 1})
                      </button>
                      <button
                        type="button"
                        onClick={() => copyOathPromo(p.title, p.witnessName, p.tag)}
                        className="px-2.5 py-1 rounded-full border border-[var(--accent)] bg-[#e6f7fa] hover:brightness-95 text-[10.5px] citadel-sans font-bold text-[#005e70] cursor-pointer"
                      >
                        📣 複製推廣貼文
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdoptOath(p.id)}
                        className="px-2.5 py-1 rounded-full border border-[var(--border-line)] bg-white hover:bg-[#faf5e8] text-[10.5px] citadel-sans font-bold text-[var(--ink)] cursor-pointer"
                      >
                        🤝 跟單立誓
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredOaths.length === 0 ? (
                <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)]">
                  此分類目前沒有{wv.vocab.oaths}
                </div>
              ) : (
                filteredOaths.map((o) => (
                  <div
                    key={o.id}
                    className={`citadel-panel no-break-inside border space-y-1.5 ${
                      o.status === 'styx'
                        ? 'border-[#6b7280]/60 opacity-85'
                        : o.status === 'done'
                          ? 'border-[#B8860B]/65 bg-[#FFEFD7]/30'
                          : 'border-[#C0C9C3]'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold citadel-sans text-[var(--ink)]">{o.text}</div>
                        <div className="text-[10px] citadel-sans text-[var(--ink-muted)] mt-0.5">
                          {o.type === 'team' ? '同盟契約' : o.type === 'public' ? '公開見證' : '個人誓約'}
                          {o.witnessName ? ` · 見證人：${o.witnessName}` : ''}
                          {o.restartedFromStyx ? ' · ◈ 破緘重啟' : ''}
                          {o.sharedToCommunity ? ' · 🌐 已公布社群' : ''}
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0 items-center">
                        {o.status === 'active' && (
                          <>
                            <OmniIconButton
                              icon="icon-quest-deliver"
                              variant="accent"
                              onClick={() => onTransitionOath(o.id, 'done')}
                            />
                            <OmniIconButton
                              icon="icon-quest-seal"
                              variant="compact"
                              size={18}
                              onClick={() => onTransitionOath(o.id, 'styx')}
                            />
                          </>
                        )}
                        {o.status === 'styx' && (
                          <OmniIconButton
                            icon="icon-quest-unseal"
                            variant="accent"
                            onClick={() => onTransitionOath(o.id, 'active')}
                          />
                        )}
                      </div>
                    </div>

                    {/* 社群公布＆推廣操作列 */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-[var(--border-line)]/50">
                      {!o.sharedToCommunity ? (
                        <button
                          type="button"
                          onClick={() => onShareOath(o.id, selectedTag)}
                          className="px-2.5 py-1 rounded-full bg-[#2a241c] text-[#ebd49a] text-[10px] citadel-sans font-bold cursor-pointer hover:brightness-110"
                        >
                          🌐 公開至社群牆 (+15 XP · +15 盟點)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setFilter('community')}
                          className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-[10px] citadel-sans font-bold cursor-pointer"
                        >
                          ✓ 已公開（前往社群牆 ›）
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyOathPromo(o.text, o.witnessName, selectedTag)}
                        className="px-2.5 py-1 rounded-full border border-[var(--accent)] bg-[#e6f7fa] text-[#005e70] text-[10px] citadel-sans font-bold cursor-pointer"
                      >
                        📣 推廣分享（附聯盟連結）
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 底部三項統計列 */}
          <div className="grid grid-cols-3 gap-1.5 text-center pt-2.5 border-t border-[var(--border-line)]">
            <div>
              <div className="text-base font-bold text-[var(--ink)]">{activeCnt}</div>
              <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">🛡️ 守護中</div>
            </div>
            <div>
              <div className="text-base font-bold text-[var(--gold-dark)]">{doneCnt}</div>
              <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">✦ 已兌現</div>
            </div>
            <div>
              <div className="text-base font-bold text-[var(--ink-muted)]">{styxCnt}</div>
              <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">◈ {wv.vocab.styx}</div>
            </div>
          </div>
        </div>
      )}

      {/* 分頁 3：聯盟推廣系統（專屬推廣碼 / 連結 / 聯盟統計 / 獎勵領取記錄） */}
      {section === 'alliance' && (
        <Suspense
          fallback={
            <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)] py-6">
              ✦ 正在開啟聯盟推廣指揮中心…
            </div>
          }
        >
          <AlliancePromoTab
            state={state}
            onCustomizeCode={onCustomizeReferralCode}
            onBindReferrerCode={onBindReferrerCode}
            onRecordTestClick={onRecordAllianceClick}
            onRecordTestSignup={onRecordAllianceSignup}
            onClaimMilestone={onClaimAllianceMilestone}
            onClaimPendingCredit={onClaimPendingAllianceCredit}
            onShowToast={onShowToast}
          />
        </Suspense>
      )}
    </div>
  );
}
