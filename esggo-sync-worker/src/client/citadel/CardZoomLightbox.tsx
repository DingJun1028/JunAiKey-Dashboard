import React, { useEffect, useRef, useState } from 'react';
import { getPrimaryFactionFrame } from '../tcgFactionFrames';
import { FactionFrameBadge } from './FactionFrameBadge';

export interface ZoomableCardPayload {
  readonly code: string;
  readonly name: string;
  readonly subtitle?: string;
  readonly rarity?: string;
  readonly faction?: string;
  readonly glyph?: string;
  readonly artUrl?: string;
  readonly costBadge?: string;
  readonly statsBadge?: string;
  readonly effectTitle?: string;
  readonly effectDesc: string;
  readonly realityPower?: string;
  readonly flavorText?: string;
  readonly tacticalGuide?: string;
  readonly backgroundLore?: string;
  readonly era?: string;
  readonly archiveCode?: string;
  readonly keywordDetails?: readonly { keyword: string; desc: string }[];
  readonly accentColor?: string;
  readonly ownedLabel?: string;
}

type ZoomListener = (card: ZoomableCardPayload | null) => void;

const zoomListeners = new Set<ZoomListener>();
let isCardZoomModuleUnlocked = true;
let onZoomLockedNotice: (() => void) | null = null;

/** 由 OmniCitadelApp 同步目前【OM01-015 全視之鏡】神器裝備狀態 */
export function setCardZoomArtifactActive(active: boolean, onLocked?: () => void) {
  isCardZoomModuleUnlocked = active;
  onZoomLockedNotice = onLocked ?? null;
}

/** 任何元件皆可呼叫：開啟全站 63×88 新藝術精裝卡牌放大檢視 */
export function openCardZoom(card: ZoomableCardPayload): boolean {
  if (!isCardZoomModuleUnlocked) {
    onZoomLockedNotice?.();
    return false;
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(18);
    } catch {
      // ignore haptic unsupported
    }
  }
  for (const fn of zoomListeners) fn(card);
  return true;
}

export function closeCardZoom() {
  for (const fn of zoomListeners) fn(null);
}

/**
 * 通用長按放大 Hook（手機長按 380ms 或桌機右鍵/長按皆可觸發）
 * - 自動偵測滑動 (>10px) 取消長按，絕不干擾清單滾動或左右滑換頁
 * - 觸發長按後自動吞掉緊接而來的 onClick，避免誤觸出牌或裝備
 */
export function useLongPressCardZoom(
  getCard: () => ZoomableCardPayload | null,
  holdMs = 380
) {
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const longPressedRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const begin = (x: number, y: number) => {
    clearTimer();
    longPressedRef.current = false;
    startPosRef.current = { x, y };
    timerRef.current = window.setTimeout(() => {
      const payload = getCard();
      if (payload) {
        longPressedRef.current = true;
        openCardZoom(payload);
      }
      timerRef.current = null;
    }, holdMs);
  };

  const move = (x: number, y: number) => {
    if (!startPosRef.current || timerRef.current === null) return;
    const dx = Math.abs(x - startPosRef.current.x);
    const dy = Math.abs(y - startPosRef.current.y);
    if (dx > 10 || dy > 10) {
      clearTimer();
    }
  };

  const end = () => {
    clearTimer();
    startPosRef.current = null;
  };

  return {
    bindLongPress: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button === 2) return;
        begin(e.clientX, e.clientY);
      },
      onPointerMove: (e: React.PointerEvent) => move(e.clientX, e.clientY),
      onPointerUp: end,
      onPointerCancel: end,
      onPointerLeave: end,
      onContextMenu: (e: React.MouseEvent) => {
        const payload = getCard();
        if (payload) {
          e.preventDefault();
          openCardZoom(payload);
        }
      },
      onClickCapture: (e: React.MouseEvent) => {
        if (longPressedRef.current) {
          e.preventDefault();
          e.stopPropagation();
          longPressedRef.current = false;
        }
      },
    },
  };
}

/** 輕量包裝元件：讓任何一張卡牌一秒獲得「長按放大 63×88 卡面」能力 */
export function LongPressZoomCard({
  card,
  className = '',
  children,
}: {
  readonly card: ZoomableCardPayload;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  const { bindLongPress } = useLongPressCardZoom(() => card);
  return (
    <div
      className={`select-none ${className}`}
      {...bindLongPress}
      onDoubleClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openCardZoom(card);
      }}
      title="點兩下或長按 0.4 秒（或右鍵）放大檢視 63×88 新藝術全息卡面"
    >
      {children}
    </div>
  );
}

/** 全站單例 63×88 新藝術精裝卡牌放大檢視燈箱 */
export function CardZoomLightbox() {
  const [card, setCard] = useState<ZoomableCardPayload | null>(null);

  useEffect(() => {
    const handler: ZoomListener = (next) => setCard(next);
    zoomListeners.add(handler);
    return () => {
      zoomListeners.delete(handler);
    };
  }, []);

  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCard(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card]);

  if (!card) return null;

  const accent = card.accentColor || (card.faction ? getPrimaryFactionFrame(card.faction).color : '#B8860B');

  return (
    <div
      className="fixed inset-0 z-[210] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 citadel-fade"
      onClick={() => setCard(null)}
      role="dialog"
      aria-modal="true"
      aria-label={`卡牌放大檢視：${card.name}`}
    >
      <div
        className="w-full max-w-[356px] rounded-[26px] p-[6px] shadow-[0_28px_80px_rgba(0,0,0,0.72)] transition-transform animate-[fadeIn_0.18s_ease-out]"
        style={{
          background: `linear-gradient(145deg, ${accent}, #F5ECD7 48%, #8C6408)`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="rounded-[21px] border-2 bg-[#FFFDF8] overflow-hidden flex flex-col max-h-[88svh]"
          style={{ borderColor: accent }}
        >
          {/* 頂部卡號・四重編碼陣營徽記・稀有度列 */}
          <div
            className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-white"
            style={{
              background: `linear-gradient(135deg, #1b1712 0%, ${accent} 100%)`,
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              {card.faction && <FactionFrameBadge faction={card.faction} compact />}
              <span className="text-[10.5px] citadel-sans font-bold tracking-wider px-2 py-0.5 rounded-full bg-black/35 border border-white/25">
                {card.code}
              </span>
              {card.rarity && (
                <span className="text-[10px] citadel-sans font-extrabold px-1.5 py-0.5 rounded-full bg-[#FFEFD7] text-[#2a241c]">
                  {card.rarity}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCard(null)}
              className="w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 text-white text-xs font-bold flex items-center justify-center cursor-pointer shrink-0"
              aria-label="關閉放大檢視"
            >
              ✕
            </button>
          </div>

          {/* 63×88 新藝術拱形畫框主體 */}
          <div className="p-3.5 overflow-y-auto space-y-2.5">
            {card.artUrl ? (
              <div
                className="relative rounded-t-[80px] rounded-b-xl overflow-hidden border-2 bg-[#231d16] shadow-inner aspect-[4/3.6] flex items-center justify-center"
                style={{ borderColor: accent }}
              >
                <img
                  src={card.artUrl}
                  alt={card.name}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 py-2 text-white">
                  <div className="text-base font-bold leading-tight drop-shadow">{card.name}</div>
                  {card.subtitle && (
                    <div className="text-[10.5px] citadel-sans text-[#f3dfb0] mt-0.5">
                      {card.subtitle}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                className="relative rounded-t-[68px] rounded-b-xl border-2 px-4 py-5 text-center shadow-inner"
                style={{
                  borderColor: accent,
                  background: `radial-gradient(circle at 50% 25%, #fffef9 0%, #f1e4c7 70%, ${accent}33 100%)`,
                }}
              >
                <div className="text-5xl leading-none drop-shadow-sm">{card.glyph || '🎴'}</div>
                <h3 className="text-lg font-bold text-[#2a241c] mt-2.5 leading-snug">{card.name}</h3>
                {card.subtitle && (
                  <div className="text-[11px] citadel-sans font-semibold text-[#6e604b] mt-0.5">
                    {card.subtitle}
                  </div>
                )}
              </div>
            )}

            {/* 陣營・費用・三圍膠囊 */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10.5px] citadel-sans font-bold">
              {card.faction && (
                <span className="px-2 py-0.5 rounded-full bg-[#fffdf7] border border-[var(--border-line)] text-[#2a241c]">
                  🏛️ {card.faction}
                </span>
              )}
              {card.costBadge && (
                <span className="px-2 py-0.5 rounded-full bg-cyan-50 border border-cyan-500/60 text-cyan-900">
                  {card.costBadge}
                </span>
              )}
              {card.statsBadge && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-500/60 text-amber-900">
                  {card.statsBadge}
                </span>
              )}
              {card.ownedLabel && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-500/60 text-emerald-900">
                  {card.ownedLabel}
                </span>
              )}
            </div>

            {/* 遊戲效果／神器系統功能 */}
            <div className="rounded-xl border border-[var(--gold)] bg-[#fffdf7] p-3 space-y-1.5">
              {card.effectTitle && (
                <div className="text-xs font-bold text-[var(--accent-dark)]">
                  ✦ {card.effectTitle}
                </div>
              )}
              <p className="text-xs citadel-sans text-[#2a241c] leading-relaxed whitespace-pre-line">
                {card.effectDesc}
              </p>
              {card.realityPower && (
                <div className="pt-1.5 border-t border-[var(--border-line)] text-[11px] citadel-sans text-[#006f85] leading-relaxed">
                  <strong>⚡ 現實化系統效果：</strong>
                  {card.realityPower}
                </div>
              )}
            </div>

            {card.flavorText && (
              <p className="text-[11px] italic text-center text-[#6e604b] px-2 leading-relaxed">
                「{card.flavorText}」
              </p>
            )}

            {/* 詳細戰術解說 */}
            {card.tacticalGuide && (
              <div className="rounded-xl border border-cyan-600/30 bg-cyan-50/70 p-2.5 space-y-1.5">
                <div className="text-[11px] font-bold text-[#006f85]">
                  📖 卡牌詳細戰術解說
                </div>
                <p className="text-[11px] citadel-sans text-[#1e293b] leading-relaxed whitespace-pre-line">
                  {card.tacticalGuide}
                </p>
                {card.keywordDetails && card.keywordDetails.length > 0 && (
                  <div className="pt-1 border-t border-cyan-600/20 space-y-1">
                    {card.keywordDetails.map((item) => (
                      <div key={item.keyword} className="text-[10.5px] citadel-sans text-[#0f172a]">
                        <span className="font-bold text-[#006f85]">【{item.keyword}】</span>
                        {item.desc}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 背景資料與典故檔案 */}
            {(card.backgroundLore || card.era || card.archiveCode) && (
              <div className="rounded-xl border border-amber-700/30 bg-amber-50/70 p-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold text-[#7a5a1e]">
                  <span>📜 背景資料與典故檔案</span>
                  {card.archiveCode && (
                    <span className="font-mono text-[9.5px] opacity-80">{card.archiveCode}</span>
                  )}
                </div>
                {card.era && (
                  <div className="text-[10px] citadel-sans font-semibold text-[#92400e]">
                    紀元歸屬：{card.era}
                  </div>
                )}
                {card.backgroundLore && (
                  <p className="text-[10.5px] citadel-sans text-[#451a03] leading-relaxed">
                    {card.backgroundLore}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between text-[10px] citadel-sans text-[#7a6b54] pt-1 border-t border-[var(--border-line)]">
              <span>🔍 全視之鏡 · 63×88 新藝術精裝檢視</span>
              <span>點背景或 ESC 關閉</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
