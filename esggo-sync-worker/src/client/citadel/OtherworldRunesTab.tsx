import { useState } from 'react';
import { OMNI_12_ELEMENTS, type OmniElementId, type OtherworldRuneDef } from '../rpgCatalog';
import {
  computeRuneResonance,
  getAllRunes,
  isRuneSocketed,
  type RpgAppState,
} from '../rpgStore';
import { OmniIconButton } from './OmniIcons';

interface OtherworldRunesTabProps {
  readonly state: RpgAppState;
  readonly isLayoutLocked: boolean;
  readonly onSocketRune: (runeId: string, slotIdx?: number) => void;
  readonly onUnsocketRune: (slotIdx: number) => void;
  readonly onInvokeRune: (rune: OtherworldRuneDef) => void;
  readonly onOpenRuneApp: (rune: OtherworldRuneDef) => void;
  readonly onForgeCustomRune: (payload: {
    appName: string;
    glyph: string;
    launchUrl: string;
    integrationEffect: string;
    actionLabel: string;
    elementId: OmniElementId;
  }) => void;
  readonly onShowToast: (msg: string) => void;
}

export function OtherworldRunesTab({
  state,
  isLayoutLocked,
  onSocketRune,
  onUnsocketRune,
  onInvokeRune,
  onOpenRuneApp,
  onForgeCustomRune,
  onShowToast,
}: OtherworldRunesTabProps) {
  const allRunes = getAllRunes(state);
  const resonance = computeRuneResonance(state);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [showForge, setShowForge] = useState(false);

  // 自訂符文鑄造欄位
  const [appName, setAppName] = useState('');
  const [glyph, setGlyph] = useState('🔮');
  const [launchUrl, setLaunchUrl] = useState('https://');
  const [actionLabel, setActionLabel] = useState('');
  const [elementId, setElementId] = useState<OmniElementId>('omni_evolve');

  const handleForge = () => {
    if (!appName.trim()) {
      onShowToast('請輸入要串接的外部 APP 名稱（例：LINE / Slack / Obsidian）');
      return;
    }
    onForgeCustomRune({
      appName,
      glyph,
      launchUrl,
      integrationEffect: `開啟 ${appName.trim()} 完全集成：跨界直連工作流並累積元鑰共鳴。`,
      actionLabel: actionLabel.trim() || `執行 ${appName.trim()} 集成同步`,
      elementId,
    });
    setAppName('');
    setActionLabel('');
    setLaunchUrl('https://');
    setShowForge(false);
  };

  return (
    <div className="citadel-fade space-y-2.5">
      {/* 異界符文共鳴總覽 */}
      <div
        className={`citadel-panel space-y-1.5 ${
          resonance.all12Awakened
            ? '!border-purple-600/70 bg-gradient-to-br from-[#fffdf7] to-[#f3e8ff]'
            : resonance.socketedCount > 0
              ? '!border-[var(--accent)]'
              : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[var(--gold-dark)]">
              🔮 異界符文系統 · {resonance.tierName}
            </div>
            <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
              已插入 {resonance.socketedCount}/{resonance.totalSlots} 插槽
              {resonance.xpBonusPct > 0 ? ` · 全集成 +${resonance.xpBonusPct}% XP` : ''}
              {resonance.shardBonus > 0 ? ` · +${resonance.shardBonus} 碎片` : ''}
            </div>
          </div>
          <button
            type="button"
            disabled={isLayoutLocked}
            onClick={() => setShowForge((v) => !v)}
            className="citadel-btn-ghost !text-[10.5px] shrink-0 disabled:opacity-40"
          >
            {showForge ? '收合鑄造' : '＋ 鑄造符文'}
          </button>
        </div>

        {/* 6 座異界符文插槽陣列 */}
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {state.runeSlots.map((runeId, idx) => {
            const rune = runeId ? allRunes.find((r) => r.id === runeId) ?? null : null;
            const isSelected = selectedSlot === idx;
            return (
              <div
                key={`slot-${idx}`}
                onClick={() => setSelectedSlot(isSelected ? null : idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSelectedSlot(isSelected ? null : idx)}
                className={`rounded-xl border-2 p-2 text-center transition cursor-pointer select-none ${
                  rune
                    ? 'bg-[#fffdf7] shadow-sm'
                    : isSelected
                      ? 'border-dashed border-[var(--accent)] bg-[rgba(0,168,198,0.08)]'
                      : 'border-dashed border-[var(--border-line)] bg-[rgba(236,226,204,0.35)] hover:border-[var(--gold)]'
                }`}
                style={rune ? { borderColor: rune.accentColor } : undefined}
              >
                <div className="text-[9px] citadel-sans text-[var(--ink-muted)] flex justify-between items-center">
                  <span>插槽 #{idx + 1}</span>
                  {rune && (
                    <span
                      className="text-[8.5px] font-bold px-1 rounded"
                      style={{ color: rune.accentColor, backgroundColor: `${rune.accentColor}18` }}
                    >
                      集成中
                    </span>
                  )}
                </div>
                {rune ? (
                  <div className="mt-1 space-y-1">
                    <div className="text-xl leading-none">{rune.glyph}</div>
                    <div className="text-[10.5px] font-bold text-[var(--ink)] truncate">{rune.appName}</div>
                    <div className="flex justify-center gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInvokeRune(rune);
                        }}
                        className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded bg-[var(--accent)] text-white font-bold"
                        title={rune.actionLabel}
                      >
                        觸發
                      </button>
                      <button
                        type="button"
                        disabled={isLayoutLocked}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUnsocketRune(idx);
                        }}
                        className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-red-700 disabled:opacity-40"
                        title="拔除符文"
                      >
                        拔除
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="py-2.5 text-[10px] citadel-sans text-[var(--ink-muted)]">
                    <div className="text-base opacity-50">◇</div>
                    <div className="mt-0.5">{isSelected ? '請點下方符文' : '空符文槽'}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 自訂符文鑄造區 */}
        {showForge && (
          <div className="pt-2 border-t border-[var(--border-line)] space-y-1.5">
            <div className="text-[11px] font-bold text-[var(--accent-dark)]">✦ 鑄造自訂異界 APP 符文</div>
            <div className="grid grid-cols-4 gap-1.5">
              <input
                type="text"
                value={glyph}
                onChange={(e) => setGlyph(e.target.value)}
                placeholder="符號"
                className="citadel-input !py-1 !text-center"
              />
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="APP 名稱（例：Slack / LINE）"
                className="citadel-input !py-1 !text-xs col-span-3"
              />
            </div>
            <input
              type="text"
              value={launchUrl}
              onChange={(e) => setLaunchUrl(e.target.value)}
              placeholder="開啟網址（例：https://app.slack.com）"
              className="citadel-input !py-1 !text-xs"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={actionLabel}
                onChange={(e) => setActionLabel(e.target.value)}
                placeholder="集成動作名稱（選填）"
                className="citadel-input !py-1 !text-xs"
              />
              <select
                value={elementId}
                onChange={(e) => setElementId(e.target.value as OmniElementId)}
                className="citadel-select !py-1 !text-xs"
              >
                {OMNI_12_ELEMENTS.map((el) => (
                  <option key={el.id} value={el.id}>
                    {el.glyph} {el.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="button" onClick={handleForge} className="citadel-btn-primary !py-1.5 !text-xs">
              🔮 鑄造符文並自動插入插槽
            </button>
          </div>
        )}
      </div>

      {/* 異界符文典藏列表（插入開啟完全集成效果） */}
      <div>
        <div className="citadel-divider-title !my-1.5">
          異界符文典藏（插入插槽即刻開啟完全集成效果）
        </div>
        <div className="space-y-2">
          {allRunes.map((rune) => {
            const socketed = isRuneSocketed(state, rune.id);
            const uses = state.runeUsageCount[rune.id] ?? 0;
            const el = OMNI_12_ELEMENTS.find((e) => e.id === rune.elementId);

            return (
              <div
                key={rune.id}
                className={`citadel-panel space-y-1.5 border-l-4 transition ${
                  socketed ? 'bg-[#fffdf7]' : 'opacity-90'
                }`}
                style={{ borderLeftColor: socketed ? rune.accentColor : 'var(--border-line)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <div
                      className="w-9 h-9 rounded-full border-2 flex items-center justify-center text-lg shrink-0 bg-[#fffdf7]"
                      style={{ borderColor: socketed ? rune.accentColor : 'var(--gold-dark)' }}
                    >
                      {rune.glyph}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5 flex-wrap">
                        <span>{rune.runeName}</span>
                        {socketed ? (
                          <span className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded-full bg-emerald-600/15 text-emerald-800 border border-emerald-600/35">
                            ✦ 完全集成已啟動
                          </span>
                        ) : (
                          <span className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded-full bg-[var(--parchment-deep)] text-[var(--ink-muted)]">
                            🔒 需插入符文
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] citadel-sans text-[var(--ink-muted)] mt-0.5 leading-snug">
                        {rune.integrationEffect}
                      </p>
                      <div className="text-[9.5px] citadel-sans text-[var(--gold-dark)] mt-0.5">
                        {rune.category} · 充能 {el?.glyph} {el?.short} · +{rune.actionXp} XP / +{rune.actionShards} 碎片
                        {uses > 0 ? ` · 已集成 ${uses} 次` : ''}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end items-center gap-2 pt-1.5 border-t border-[var(--border-line)] flex-wrap">
                  {socketed ? (
                    <>
                      <OmniIconButton
                        icon="icon-rune-launch"
                        variant="surface"
                        onClick={() => onOpenRuneApp(rune)}
                      />
                      <OmniIconButton
                        icon="icon-rune-invoke"
                        variant="accent"
                        onClick={() => onInvokeRune(rune)}
                      />
                    </>
                  ) : (
                    <>
                      <OmniIconButton
                        icon="icon-rune-invoke"
                        variant="surface"
                        onClick={() => onInvokeRune(rune)}
                      />
                      <button
                        type="button"
                        disabled={isLayoutLocked}
                        onClick={() => {
                          onSocketRune(rune.id, selectedSlot ?? -1);
                          setSelectedSlot(null);
                        }}
                        className="citadel-btn-primary !w-auto !px-3 !py-2 !text-[11px] disabled:opacity-40"
                      >
                        ＋ 插入{selectedSlot !== null ? `插槽 #${selectedSlot + 1}` : '符文插槽'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
