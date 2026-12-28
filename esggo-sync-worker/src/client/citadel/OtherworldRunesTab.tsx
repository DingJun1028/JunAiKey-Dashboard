import { useState } from 'react';
import {
  OMNI_12_ELEMENTS,
  type OmniElementId,
  type OtherworldRuneDef,
  type RuneIntegrationConfig,
} from '../rpgCatalog';
import {
  computeRuneResonance,
  getAllRunes,
  getRuneConfig,
  isRuneSocketed,
  type RpgAppState,
} from '../rpgStore';
import { OmniIconButton } from './OmniIcons';

interface OtherworldRunesTabProps {
  readonly state: RpgAppState;
  readonly isLayoutLocked: boolean;
  readonly onSocketRune: (runeId: string, slotIdx?: number) => void;
  readonly onSocketAllRunes?: () => void;
  readonly onUnsocketRune: (slotIdx: number) => void;
  readonly onInvokeRune: (rune: OtherworldRuneDef) => void;
  readonly onRuneQuickAction?: (rune: OtherworldRuneDef, actionId: string) => void;
  readonly onUpdateRuneConfig?: (runeId: string, patch: Partial<RuneIntegrationConfig>) => void;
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

function getConfigLabels(runeId: string): {
  endpointLabel: string;
  accountLabel: string;
  queryLabel: string;
} {
  switch (runeId) {
    case 'rune-gmail':
      return { endpointLabel: 'Gmail 入口網址', accountLabel: '綁定 Gmail 帳號', queryLabel: '未讀篩選語法' };
    case 'rune-gcalendar':
      return { endpointLabel: '行事曆網址', accountLabel: '預設時區', queryLabel: '預設專注時段名稱' };
    case 'rune-notion':
      return { endpointLabel: 'Notion 知識庫頁網址', accountLabel: '目標資料庫名稱', queryLabel: '同步標籤前綴' };
    case 'rune-github':
      return { endpointLabel: 'GitHub 倉庫網址', accountLabel: '倉庫路徑 (owner/repo)', queryLabel: '預設分支' };
    case 'rune-gdrive':
      return { endpointLabel: '專屬 Drive 資料夾網址', accountLabel: '綁定雲端帳號', queryLabel: '備份檔名前綴' };
    case 'rune-edge':
      return { endpointLabel: 'Cloudflare Worker 端點', accountLabel: 'Supabase 專案參考', queryLabel: '邊緣區域' };
    default:
      return { endpointLabel: '目標 APP 網址', accountLabel: '帳號／空間代號', queryLabel: '過濾／標籤參數' };
  }
}

export function OtherworldRunesTab({
  state,
  isLayoutLocked,
  onSocketRune,
  onSocketAllRunes,
  onUnsocketRune,
  onInvokeRune,
  onRuneQuickAction,
  onUpdateRuneConfig,
  onOpenRuneApp,
  onForgeCustomRune,
  onShowToast,
}: OtherworldRunesTabProps) {
  const allRunes = getAllRunes(state);
  const resonance = computeRuneResonance(state);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [showForge, setShowForge] = useState(false);
  const [editingRuneId, setEditingRuneId] = useState<string | null>(null);
  const [draftConfig, setDraftConfig] = useState<RuneIntegrationConfig>({});

  // 自訂符文鑄造欄位
  const [appName, setAppName] = useState('');
  const [glyph, setGlyph] = useState('🔮');
  const [launchUrl, setLaunchUrl] = useState('https://');
  const [actionLabel, setActionLabel] = useState('');
  const [elementId, setElementId] = useState<OmniElementId>('omni_evolve');

  const openConfigEditor = (rune: OtherworldRuneDef) => {
    if (editingRuneId === rune.id) {
      setEditingRuneId(null);
      return;
    }
    setDraftConfig(getRuneConfig(state, rune.id));
    setEditingRuneId(rune.id);
  };

  const handleSaveConfig = (rune: OtherworldRuneDef) => {
    onUpdateRuneConfig?.(rune.id, draftConfig);
    setEditingRuneId(null);
    onShowToast(`⚙️ 已儲存【${rune.appName} 符文】完全集成配置！`);
  };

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
      {/* 異界符文共鳴總覽與 6 座插槽陣列 */}
      <div
        className={`citadel-panel space-y-2 ${
          resonance.all12Awakened
            ? '!border-purple-600/70 bg-gradient-to-br from-[#fffdf7] to-[#f3e8ff]'
            : resonance.socketedCount > 0
              ? '!border-[var(--accent)]'
              : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div>
            <div className="text-xs font-bold text-[var(--gold-dark)]">
              🔮 異界符文系統 · {resonance.tierName}
            </div>
            <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
              已插入 {resonance.socketedCount}/{resonance.totalSlots} 插槽
              {resonance.xpBonusPct > 0 ? ` · 全集成 +${resonance.xpBonusPct}% XP` : ''}
              {resonance.shardBonus > 0 ? ` · +${resonance.shardBonus} 碎片` : ''}
              {resonance.all12Awakened ? ' · ✨ 十二元素全覺醒' : ''}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onSocketAllRunes && resonance.socketedCount < resonance.totalSlots && (
              <button
                type="button"
                disabled={isLayoutLocked}
                onClick={onSocketAllRunes}
                className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-white text-[10px] citadel-sans font-bold hover:brightness-110 transition cursor-pointer disabled:opacity-40"
                title="一鍵插入 6 枚正典符文，開啟完全集成與十二元素全覺醒"
              >
                ⚡ 一鍵全插覺醒
              </button>
            )}
            <button
              type="button"
              disabled={isLayoutLocked}
              onClick={() => setShowForge((v) => !v)}
              className="citadel-btn-ghost !text-[10.5px] shrink-0 disabled:opacity-40"
            >
              {showForge ? '收合鑄造' : '＋ 鑄造符文'}
            </button>
          </div>
        </div>

        {/* 6 座異界符文插槽陣列 */}
        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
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
                        className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded bg-[var(--accent)] text-white font-bold cursor-pointer"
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
                        className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded border border-[var(--border-line)] text-[var(--ink-muted)] hover:text-red-700 disabled:opacity-40 cursor-pointer"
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

      {/* 異界符文典藏與完全集成配置清單 */}
      <div>
        <div className="citadel-divider-title !my-1.5">
          異界符文完全集成中心（插入插槽即刻解鎖專屬能力與參數設定）
        </div>
        <div className="space-y-2">
          {allRunes.map((rune) => {
            const socketed = isRuneSocketed(state, rune.id);
            const uses = state.runeUsageCount[rune.id] ?? 0;
            const el = OMNI_12_ELEMENTS.find((e) => e.id === rune.elementId);
            const cfg = getRuneConfig(state, rune.id);
            const isEditing = editingRuneId === rune.id;
            const labels = getConfigLabels(rune.id);

            return (
              <div
                key={rune.id}
                className={`citadel-panel no-break-inside space-y-2 border transition ${
                  socketed ? 'bg-[#FFFDF8] border-[#B8860B]/60' : 'border-[#C0C9C3] opacity-90'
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
                      <div className="text-[9.5px] citadel-sans text-[var(--gold-dark)] mt-0.5 flex flex-wrap gap-x-2">
                        <span>
                          {rune.category} · 充能 {el?.glyph} {el?.short} · +{rune.actionXp} XP / +{rune.actionShards} 碎片
                        </span>
                        {uses > 0 && <span>· 已集成 {uses} 次</span>}
                        {cfg.accountOrRepo && <span className="text-[var(--accent-dark)]">· 綁定：{cfg.accountOrRepo}</span>}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 完全集成已解鎖能力清單（插入後顯示） */}
                {socketed && rune.fullIntegrationPerks && rune.fullIntegrationPerks.length > 0 && (
                  <div className="rounded-lg bg-[#faf5e8] border border-[var(--border-line)] px-2.5 py-1.5 space-y-0.5">
                    <div className="text-[9.5px] citadel-sans font-bold text-[var(--gold-dark)]">
                      ✦ 完全集成解鎖項目：
                    </div>
                    {rune.fullIntegrationPerks.map((perk) => (
                      <div key={perk} className="text-[10px] citadel-sans text-[#2a241c]/85 leading-snug">
                        • {perk}
                      </div>
                    ))}
                  </div>
                )}

                {/* 實戰完全集成子動作列（插入後顯示） */}
                {socketed && rune.quickActions && rune.quickActions.length > 0 && (
                  <div className="flex items-center flex-wrap gap-1.5">
                    {rune.quickActions.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => onRuneQuickAction?.(rune, act.id)}
                        className="px-2.5 py-1 rounded-lg border text-[10.5px] citadel-sans font-bold bg-white hover:brightness-95 transition cursor-pointer flex items-center gap-1"
                        style={{ borderColor: `${rune.accentColor}66`, color: rune.accentColor }}
                      >
                        <span>{act.glyph}</span>
                        <span>{act.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* 內嵌「完全集成參數設定」表單 */}
                {isEditing && (
                  <div className="rounded-xl border border-[var(--accent)]/50 bg-[#f6fbfc] p-2.5 space-y-1.5 text-[10.5px] citadel-sans">
                    <div className="font-bold text-[var(--accent-dark)] flex items-center justify-between">
                      <span>⚙️ {rune.appName} 完全集成參數設定</span>
                      <button
                        type="button"
                        onClick={() => setEditingRuneId(null)}
                        className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[9.5px] text-[var(--ink-muted)]">{labels.endpointLabel}</label>
                      <input
                        type="text"
                        value={draftConfig.endpointOrUrl ?? ''}
                        onChange={(e) => setDraftConfig((prev) => ({ ...prev, endpointOrUrl: e.target.value }))}
                        className="citadel-input !py-1 !text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[9.5px] text-[var(--ink-muted)]">{labels.accountLabel}</label>
                        <input
                          type="text"
                          value={draftConfig.accountOrRepo ?? ''}
                          onChange={(e) => setDraftConfig((prev) => ({ ...prev, accountOrRepo: e.target.value }))}
                          className="citadel-input !py-1 !text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[9.5px] text-[var(--ink-muted)]">{labels.queryLabel}</label>
                        <input
                          type="text"
                          value={draftConfig.queryOrTag ?? ''}
                          onChange={(e) => setDraftConfig((prev) => ({ ...prev, queryOrTag: e.target.value }))}
                          className="citadel-input !py-1 !text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-0.5 text-[10.5px] text-[#2a241c]">
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(draftConfig.autoCreateQuest)}
                          onChange={(e) =>
                            setDraftConfig((prev) => ({ ...prev, autoCreateQuest: e.target.checked }))
                          }
                        />
                        <span>觸發時自動建立追蹤特急件</span>
                      </label>
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draftConfig.autoChronicle !== false}
                          onChange={(e) =>
                            setDraftConfig((prev) => ({ ...prev, autoChronicle: e.target.checked }))
                          }
                        />
                        <span>自動封存集成日誌</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveConfig(rune)}
                      className="citadel-btn-primary !py-1.5 !text-xs"
                    >
                      💾 儲存完全集成設定
                    </button>
                  </div>
                )}

                <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-[var(--border-line)] flex-wrap">
                  <button
                    type="button"
                    onClick={() => openConfigEditor(rune)}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-line)] bg-[#faf5e8] hover:border-[var(--accent)] text-[10.5px] citadel-sans font-bold text-[#2a241c] cursor-pointer"
                  >
                    {isEditing ? '收合設定' : '⚙️ 集成設定'}
                  </button>

                  <div className="flex items-center gap-2">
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
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
