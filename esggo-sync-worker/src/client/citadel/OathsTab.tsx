import { useState } from 'react';
import { resolveWorldview, type OathStatus, type OathType, type RpgAppState } from '../rpgStore';
import { OmniIconButton } from './OmniIcons';

interface OathsTabProps {
  readonly state: RpgAppState;
  readonly onAddOath: (payload: { text: string; type: OathType; witnessName: string }) => void;
  readonly onTransitionOath: (oathId: string, status: OathStatus) => void;
  readonly onShareOath: (oathId: string) => void;
  readonly onNeedleBreakAllStyx?: () => void;
  readonly onOpenOrderLamp?: () => void;
}

export function OathsTab({
  state,
  onAddOath,
  onTransitionOath,
  onShareOath,
  onNeedleBreakAllStyx,
  onOpenOrderLamp,
}: OathsTabProps) {
  const wv = resolveWorldview(state);
  const [filter, setFilter] = useState<'active' | 'done' | 'styx' | 'community'>('active');
  const [text, setText] = useState('');
  const [oathType, setOathType] = useState<OathType>('personal');
  const [witnessName, setWitnessName] = useState('');

  const handleSubmit = () => {
    const clean = text.trim();
    if (!clean) return;
    onAddOath({ text: clean, type: oathType, witnessName });
    setText('');
    setWitnessName('');
  };

  const activeCnt = state.oaths.filter((o) => o.status === 'active').length;
  const doneCnt = state.oaths.filter((o) => o.status === 'done').length;
  const styxCnt = state.oaths.filter((o) => o.status === 'styx').length;
  const filteredOaths = state.oaths.filter((o) => o.status === filter);
  const hasSilverCaneEquipped = state.equipped_artifacts.weapon_id === 'DC01-007';

  return (
    <div className="citadel-fade space-y-2.5">
      <div className="citadel-panel text-center py-2.5 space-y-1.5">
        <div className="text-2xl text-[var(--gold-dark)]">{wv.companionGlyph}</div>
        <div className="text-[11px] citadel-sans text-[var(--ink-muted)]">
          母牌 {wv.artifactCore}：正常兌現獲 <strong>✦ +2 星輝</strong>；從冥河重啟兌現獲 <strong>◈ +2 魂能</strong>
        </div>
        {onOpenOrderLamp && (
          <button
            type="button"
            onClick={onOpenOrderLamp}
            className="w-full py-2 px-3 rounded-xl border border-[#c9a14a] bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#0f2454] text-[#fef3c7] text-xs citadel-sans font-bold shadow-sm flex items-center justify-center gap-2 cursor-pointer hover:brightness-110"
          >
            <span>🏮 點亮雅典娜・秩序蕃茄燈（全螢幕桌燈／白噪音／已完成 {state.pomodoroCount} 輪）</span>
          </button>
        )}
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

      {/* 四分頁：履行中 / 已兌現 / 冥河登記 / 維度見證 */}
      <div className="grid grid-cols-4 gap-1">
        <button
          type="button"
          onClick={() => setFilter('active')}
          className={`citadel-tab-btn ${filter === 'active' ? 'active' : ''}`}
        >
          履行中
        </button>
        <button
          type="button"
          onClick={() => setFilter('done')}
          className={`citadel-tab-btn ${filter === 'done' ? 'active' : ''}`}
        >
          已兌現
        </button>
        <button
          type="button"
          onClick={() => setFilter('styx')}
          className={`citadel-tab-btn ${filter === 'styx' ? 'active' : ''}`}
        >
          {wv.vocab.styx}
        </button>
        <button
          type="button"
          onClick={() => setFilter('community')}
          className={`citadel-tab-btn ${filter === 'community' ? 'active' : ''}`}
        >
          維度見證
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
              placeholder={`立下新的${wv.vocab.oaths}...`}
              className="citadel-input"
            />
            <button
              type="button"
              onClick={handleSubmit}
              className="citadel-btn-primary !w-24 !py-0 shrink-0"
            >
              立下契約
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={oathType}
              onChange={(e) => setOathType(e.target.value as OathType)}
              className="citadel-select !py-1.5 !text-xs"
            >
              <option value="personal">🛡️ 個人誓約</option>
              <option value="team">⚯ 同盟契約</option>
              <option value="public">✦ 公開見證</option>
            </select>
            <input
              type="text"
              value={witnessName}
              onChange={(e) => setWitnessName(e.target.value)}
              placeholder="見證人姓名（選填）"
              className="citadel-input !py-1.5 !text-xs"
            />
          </div>
        </div>
      )}

      {filter === 'community' ? (
        <div className="space-y-2">
          {state.communityPosts.length === 0 ? (
            <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)]">
              尚無公開見證的契約，可在「履行中」點擊「見證分享」發布至此。
            </div>
          ) : (
            state.communityPosts.map((p) => (
              <div key={p.id} className="citadel-panel border-l-4 border-l-[var(--gold-dark)] space-y-1">
                <div className="flex justify-between text-[10.5px] citadel-sans text-[var(--accent-dark)] font-bold">
                  <span>✦ 公開見證 · {p.type.toUpperCase()}</span>
                  <span>{p.date}</span>
                </div>
                <div className="text-[13px] citadel-sans text-[var(--ink)]">{p.title}</div>
                {p.witnessName && (
                  <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">見證人：{p.witnessName}</div>
                )}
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
                className={`citadel-panel border-l-4 flex justify-between items-center gap-2 ${
                  o.status === 'styx'
                    ? 'border-l-[#6b7280] opacity-85'
                    : o.status === 'done'
                      ? 'border-l-[var(--gold-dark)]'
                      : 'border-l-[var(--accent)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] citadel-sans text-[var(--ink)]">{o.text}</div>
                  <div className="text-[10px] citadel-sans text-[var(--ink-muted)] mt-0.5">
                    {o.type === 'team' ? '同盟契約' : o.type === 'public' ? '公開見證' : '個人誓約'}
                    {o.witnessName ? ` · 見證人：${o.witnessName}` : ''}
                    {o.restartedFromStyx ? ' · ◈ 破緘重啟' : ''}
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
                      {!o.sharedToCommunity && (
                        <OmniIconButton
                          icon="icon-oath-share"
                          variant="compact"
                          size={18}
                          onClick={() => onShareOath(o.id)}
                        />
                      )}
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
  );
}
