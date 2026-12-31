import { useState } from 'react';
import { OMNI_12_ELEMENTS, type KnowledgeTier, type OmniElementId } from '../rpgCatalog';
import type { ExNihiloKernelReport } from '../omniCoreKernel';
import { evaluateWuZi12Books, type WuZiBookDef } from '../wuZi12Books';
import {
  computeRuneResonance,
  getAllRunes,
  pickTemporalEcho,
  type RpgAppState,
} from '../rpgStore';
import { OmniIconButton } from './OmniIcons';

interface UniqueDeckCardProps {
  readonly state: RpgAppState;
  readonly kernelReport: ExNihiloKernelReport | null;
  readonly isLayoutLocked: boolean;
  readonly hideEchoAndRunes?: boolean;
  readonly onToggleLayoutLock: () => void;
  readonly onCaptureSpark: (text: string) => void;
  readonly onPromoteSpark: (sparkId: string) => void;
  readonly onAlchemizeSpark: (sparkId: string, tier: KnowledgeTier, elementId: OmniElementId) => void;
  readonly onArchiveSpark: (sparkId: string) => void;
  readonly onSynthesizeElement: (elementId: OmniElementId) => void;
  readonly onTruthLock: () => void;
  readonly onAutoOrganize: () => void;
  readonly onOpenRunes: () => void;
  readonly onInvokeSocketedRune: (runeId: string) => void;
}

export function UniqueDeckCard({
  state,
  kernelReport,
  isLayoutLocked,
  hideEchoAndRunes = false,
  onToggleLayoutLock,
  onCaptureSpark,
  onPromoteSpark,
  onAlchemizeSpark,
  onArchiveSpark,
  onSynthesizeElement,
  onTruthLock,
  onAutoOrganize,
  onOpenRunes,
  onInvokeSocketedRune,
}: UniqueDeckCardProps) {
  const [sparkInput, setSparkInput] = useState('');
  const [echoCursor, setEchoCursor] = useState(0);
  const [alchTier, setAlchTier] = useState<KnowledgeTier>('CORE');
  const [showBooks, setShowBooks] = useState(false);
  const [selectedBook, setSelectedBook] = useState<WuZiBookDef | null>(null);

  const bookStatuses = evaluateWuZi12Books(state, kernelReport);
  const manifestedBooks = bookStatuses.filter((b) => b.manifested).length;

  const echo = pickTemporalEcho(state, echoCursor);
  const latestLock = state.truthLocks[0] ?? null;
  const resonance = computeRuneResonance(state);
  const allRunes = getAllRunes(state);
  const socketedRunes = state.runeSlots
    .map((id) => (id ? allRunes.find((r) => r.id === id) ?? null : null))
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const handleCapture = () => {
    const clean = sparkInput.trim();
    if (!clean) return;
    onCaptureSpark(clean);
    setSparkInput('');
  };

  return (
    <div className="space-y-2.5">
      {!hideEchoAndRunes && (
        <>
          {/* 1. 時空回音 (Temporal Echo) */}
          <div className="citadel-panel !py-2 space-y-1 bg-gradient-to-r from-[#fffdf7] to-[rgba(235,212,154,0.3)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[var(--gold-dark)]">
                ⏳ 時空回音 · {echo.source}
              </span>
              <button
                type="button"
                onClick={() => setEchoCursor((c) => c + 1)}
                className="citadel-btn-ghost !py-0.5 !px-1.5 !text-[9.5px]"
              >
                🔄 換一則
              </button>
            </div>
            <p className="text-[11.5px] citadel-sans text-[var(--ink)] leading-snug">{echo.text}</p>
          </div>

          {/* 2. 已插入異界符文快捷啟動列 */}
          <div className="citadel-panel space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--gold-dark)]">
                🔮 異界符文插槽 ({resonance.socketedCount}/{resonance.totalSlots})
              </span>
              <button
                type="button"
                onClick={onOpenRunes}
                className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
              >
                配置符文 ›
              </button>
            </div>
            {socketedRunes.length === 0 ? (
              <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)] flex items-center justify-between gap-2">
                <span>尚未插入符文（如 Gmail 符文），插入即開啟完全集成效果</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {socketedRunes.map((rune) => (
                  <button
                    key={rune.id}
                    type="button"
                    onClick={() => onInvokeSocketedRune(rune.id)}
                    className="px-2 py-1 rounded-lg border text-[10.5px] citadel-sans font-bold bg-[#fffdf7] hover:brightness-95 transition flex items-center gap-1"
                    style={{ borderColor: rune.accentColor, color: rune.accentColor }}
                    title={`${rune.runeName}｜${rune.actionLabel}`}
                  >
                    <span>{rune.glyph}</span>
                    <span>{rune.appName}</span>
                    <span className="text-[9px] opacity-80">⚡</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* 3. 熵減煉金爐 (Quick Capture + 轉任務/煉知識卡/歸檔) */}
      <div className="citadel-panel space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--gold-dark)]">
            🔥 熵減煉金爐（收件匣 {state.inbox.length} · 知識卡 {state.knowledgeCards.length}）
          </span>
          <select
            value={alchTier}
            onChange={(e) => setAlchTier(e.target.value as KnowledgeTier)}
            className="citadel-select !w-auto !py-0.5 !px-1.5 !text-[10px]"
            aria-label="煉金知識卡階級"
          >
            <option value="ROOT">ROOT 原則</option>
            <option value="CORE">CORE 核心</option>
            <option value="PEAK">PEAK 巔峰</option>
          </select>
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={sparkInput}
            onChange={(e) => setSparkInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCapture()}
            placeholder="極速捕捉靈感碎片，丟進煉金爐..."
            className="citadel-input !py-1.5 !text-xs"
            disabled={isLayoutLocked}
          />
          <OmniIconButton
            icon="icon-spark-capture"
            variant="accent"
            disabled={isLayoutLocked || !sparkInput.trim()}
            onClick={handleCapture}
          />
        </div>

        {state.inbox.length > 0 && (
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {state.inbox.slice(0, 4).map((s) => (
              <div
                key={s.id}
                className="rounded-lg bg-[rgba(236,226,204,0.45)] border border-[var(--border-line)] px-2 py-1.5 flex items-center justify-between gap-2"
              >
                <div className="text-[11px] citadel-sans text-[var(--ink)] leading-relaxed break-words flex-1">
                  {s.text}
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <OmniIconButton
                    icon="icon-spark-promote"
                    variant="compact"
                    size={18}
                    disabled={isLayoutLocked}
                    onClick={() => onPromoteSpark(s.id)}
                  />
                  <OmniIconButton
                    icon="icon-spark-alchemize"
                    variant="compact"
                    size={18}
                    disabled={isLayoutLocked}
                    onClick={() => onAlchemizeSpark(s.id, alchTier, 'omni_create')}
                  />
                  <OmniIconButton
                    icon="icon-spark-archive"
                    variant="compact"
                    size={18}
                    disabled={isLayoutLocked}
                    onClick={() => onArchiveSpark(s.id)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. 12 大元素知識矩陣（滿 3 枚可點擊合成知識晶核卡） */}
      <div className="citadel-panel space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--gold-dark)]">❖ 12 大元素共振矩陣</span>
          <span className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">滿 3 枚點擊合成</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          {OMNI_12_ELEMENTS.map((el) => {
            const count = state.elements[el.id] ?? 0;
            const ready = count >= 3;
            return (
              <button
                key={el.id}
                type="button"
                disabled={isLayoutLocked}
                onClick={() => onSynthesizeElement(el.id)}
                title={`${el.name}：${el.role}（目前 ${count} 枚${ready ? '，點擊消耗 3 枚合成知識卡！' : ''}）`}
                className={`rounded-lg border px-1 py-1 text-center transition cursor-pointer disabled:opacity-40 ${
                  ready
                    ? 'bg-[rgba(0,168,198,0.12)] border-[var(--accent)] font-bold shadow-sm'
                    : 'bg-[#fffdf7] border-[var(--border-line)] hover:border-[var(--gold)]'
                }`}
              >
                <div className="text-xs leading-none">
                  {el.glyph} <span className="text-[9.5px] citadel-sans text-[var(--ink)]">{el.short}</span>
                </div>
                <div
                  className="text-[9.5px] citadel-sans font-bold mt-0.5 tabular-nums"
                  style={{ color: ready ? el.color : 'var(--ink-muted)' }}
                >
                  {count}{ready ? ' ⚗️' : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. 真相鎖 (SHA-256) + 萬能精靈一鍵打點一切 + 防誤觸鎖定 */}
      <div className="citadel-panel space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[var(--gold-dark)]">☯ 內核中樞控制</span>
          <div className="flex items-center gap-2">
            <OmniIconButton
              icon="icon-kernel-organize"
              variant="surface"
              className="gold"
              disabled={isLayoutLocked}
              onClick={onAutoOrganize}
            />
            <OmniIconButton
              icon="icon-kernel-lock"
              variant="accent"
              onClick={onTruthLock}
            />
            <OmniIconButton
              icon="icon-layout-lock"
              variant="surface"
              active={isLayoutLocked}
              onClick={onToggleLayoutLock}
            />
          </div>
        </div>
        {latestLock && (
          <div className="text-[10px] citadel-sans text-[var(--ink-muted)] flex justify-between items-center bg-[rgba(236,226,204,0.45)] rounded px-2 py-1">
            <span className="truncate">
              🔐 <code className="font-mono text-[var(--accent-dark)]">{latestLock.hash.slice(0, 12)}…</code> · {latestLock.summary}
            </span>
            <span className="shrink-0 ml-1">{latestLock.date}</span>
          </div>
        )}
        {kernelReport && (
          <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)] bg-[rgba(0,168,198,0.07)] border border-[var(--border-line)] rounded px-2 py-1.5 space-y-1.5">
            <div className="flex justify-between items-center font-bold text-[var(--accent-dark)]">
              <span>☯ 無中生有・12 部無字天書</span>
              <span className="flex items-center gap-2">
                <span className="tabular-nums">AOT {kernelReport.validatedCount}</span>
                <OmniIconButton
                  icon="icon-wuzi-books"
                  variant="compact"
                  size={18}
                  active={showBooks}
                  expanded={showBooks}
                  badge={`${manifestedBooks}`}
                  onClick={() => setShowBooks((v) => !v)}
                />
              </span>
            </div>
            <div className="truncate">
              HLC <code className="font-mono">{kernelReport.hlc.slice(-16)}</code> · Merkle{' '}
              <code className="font-mono">{kernelReport.snapshot.rootHash.slice(0, 10)}…</code> · MsgPack 省{' '}
              {kernelReport.compressionPct}%
              {kernelReport.persistedToIndexedDb ? ' · IDB✓' : ''}
            </div>

            {showBooks && (
              <div className="pt-1.5 border-t border-[var(--border-line)] space-y-1.5">
                {(['本質層', '運行層', '通達層'] as const).map((layer) => (
                  <div key={layer} className="space-y-1">
                    <div className="text-[9px] font-bold text-[var(--gold-dark)]">{layer}</div>
                    <div className="grid grid-cols-4 gap-1">
                      {bookStatuses
                        .filter((s) => s.book.layer === layer)
                        .map(({ book, manifested, telemetry }) => (
                          <button
                            key={book.id}
                            type="button"
                            onClick={() => setSelectedBook(selectedBook?.id === book.id ? null : book)}
                            title={`${book.name}｜${book.kernelModule}｜${telemetry}`}
                            className={`rounded border px-1 py-1 text-center transition cursor-pointer ${
                              selectedBook?.id === book.id
                                ? 'border-[var(--accent)] bg-[rgba(0,168,198,0.16)] font-bold text-[var(--ink)]'
                                : manifested
                                  ? 'border-[var(--gold)] bg-[#fffdf7] text-[var(--ink)]'
                                  : 'border-[var(--border-line)] bg-[rgba(236,226,204,0.4)] opacity-70'
                            }`}
                          >
                            <div className="text-[10px] leading-none">
                              {book.glyph} {book.name}
                            </div>
                            <div className="text-[8.5px] mt-0.5 text-[var(--accent-dark)]">
                              {manifested ? '✦ 顯化' : '◇ 待啟'}
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>
                ))}

                {selectedBook && (
                  <div className="rounded border border-[var(--gold)] bg-[#fffdf7] p-2 space-y-1 text-[10px]">
                    <div className="flex justify-between font-bold text-[var(--gold-dark)]">
                      <span>
                        第 {selectedBook.index} 部《{selectedBook.name}》· {selectedBook.layer}
                      </span>
                      <span className="text-[var(--accent-dark)]">
                        {bookStatuses.find((b) => b.book.id === selectedBook.id)?.telemetry}
                      </span>
                    </div>
                    <div className="text-[var(--ink)]">{selectedBook.essence}</div>
                    <div className="text-[9.5px] text-[var(--ink-muted)]">
                      底層源碼：<code className="font-mono">{selectedBook.kernelModule}</code>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
