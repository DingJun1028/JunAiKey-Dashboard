import { useEffect, useRef, useState, type ButtonHTMLAttributes } from 'react';
import type { CitadelLocale } from '../citadelI18n';
import {
  getIconLabel,
  getIconMeta,
  OMNI_ICON_GROUPS,
  OMNI_ICON_REGISTRY,
  type OmniIconGroup,
  type OmniIconMeta,
  type OmniIconName,
} from './omniIconRegistry';

export {
  getIconLabel,
  getIconMeta,
  OMNI_ICON_GROUPS,
  OMNI_ICON_REGISTRY,
  type OmniIconGroup,
  type OmniIconMeta,
  type OmniIconName,
};

// 全站統一長按跳轉 Icon 說明頁事件通道
const ICON_GUIDE_EVENT = 'omnikey:open-icon-guide';

export function dispatchOpenIconGuide(iconId?: OmniIconName): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<{ iconId?: OmniIconName }>(ICON_GUIDE_EVENT, { detail: { iconId } }));
}

export function subscribeOpenIconGuide(handler: (iconId?: OmniIconName) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const listener = (e: Event) => {
    const custom = e as CustomEvent<{ iconId?: OmniIconName }>;
    handler(custom.detail?.iconId);
  };
  window.addEventListener(ICON_GUIDE_EVENT, listener);
  return () => window.removeEventListener(ICON_GUIDE_EVENT, listener);
}

/**
 * 全程式統一 SVG 元件庫
 * 嚴格遵守 24×24 格線、安全邊距 2（內容 2..22）、線寬 1.8、round cap / join
 */
export interface OmniSvgIconProps {
  readonly name: OmniIconName;
  readonly size?: 16 | 18 | 20 | 24 | 28;
  readonly filled?: boolean;
  readonly spinning?: boolean;
  readonly className?: string;
}

export function OmniSvgIcon({
  name,
  size = 20,
  filled = false,
  spinning = false,
  className = '',
}: OmniSvgIconProps) {
  const fillVal = filled ? 'currentColor' : 'none';
  const fillOpacity = filled ? 0.22 : undefined;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${spinning ? 'animate-spin' : ''} ${className}`}
    >
      {renderIconPaths(name, fillVal, fillOpacity, filled)}
    </svg>
  );
}

function renderIconPaths(
  name: OmniIconName,
  fillVal: string,
  fillOpacity: number | undefined,
  filled: boolean
) {
  switch (name) {
    case 'icon-nav-hub':
      return (
        <>
          <path d="M4 10.5L12 4l8 6.5" />
          <path d="M6 9.5V19h12V9.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M10 19v-5h4v5" />
        </>
      );
    case 'icon-nav-quests':
      return (
        <>
          <rect x="5" y="3.5" width="14" height="17" rx="2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M9 8.5h6M9 12.5h6M9 16.5h4" />
        </>
      );
    case 'icon-nav-oaths':
      return (
        <>
          <circle cx="9" cy="12" r="4" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M13 12h7M17 12v3M20 12v2.5" />
        </>
      );
    case 'icon-nav-brain':
      return (
        <>
          <path
            d="M9.5 4.5a3.5 3.5 0 0 0-3.3 4.6A3.2 3.2 0 0 0 5 14.8 3.5 3.5 0 0 0 9.5 19.5V4.5Z"
            fill={fillVal}
            fillOpacity={fillOpacity}
          />
          <path
            d="M14.5 4.5a3.5 3.5 0 0 1 3.3 4.6 3.2 3.2 0 0 1 1.2 5.7 3.5 3.5 0 0 1-4.5 4.7V4.5Z"
            fill={fillVal}
            fillOpacity={fillOpacity}
          />
          <path d="M12 5v14" />
        </>
      );
    case 'icon-nav-vault':
      return (
        <>
          <polygon points="12,3 20,8 20,16 12,21 4,16 4,8" fill={fillVal} fillOpacity={fillOpacity} />
          <circle cx="12" cy="12" r="2.6" />
        </>
      );
    case 'icon-cmd-palette':
      return (
        <>
          <path d="M7 9a2 2 0 1 1 2-2v10a2 2 0 1 1-2-2h10a2 2 0 1 1-2 2V7a2 2 0 1 1 2 2H7Z" />
        </>
      );
    case 'icon-deck-toggle':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M14 4.5v15M7.5 9.5h3M7.5 13.5h3" />
        </>
      );
    case 'icon-quest-deliver':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M8.5 12.2l2.4 2.4 4.8-5.1" />
        </>
      );
    case 'icon-quest-seal':
      return (
        <>
          <path d="M6.5 4h11M6.5 20h11" />
          <path
            d="M8 4v3.2c0 1.4.8 2.7 2 3.4l2 1.4 2-1.4c1.2-.7 2-2 2-3.4V4"
            fill={fillVal}
            fillOpacity={fillOpacity}
          />
          <path d="M8 20v-3.2c0-1.4.8-2.7 2-3.4l2-1.4 2 1.4c1.2.7 2 2 2 3.4V20" />
        </>
      );
    case 'icon-quest-unseal':
      return (
        <>
          <path d="M5 19L19 5" />
          <path d="M13 5h6v6" />
          <path d="M6.5 9.5L9 7M15 17l2.5-2.5" />
        </>
      );
    case 'icon-habit-checkin':
      return (
        <>
          <path
            d="M12 3.5c3 4.2 6 7.4 6 10.7a6 6 0 1 1-12 0c0-3.3 3-6.5 6-10.7Z"
            fill={fillVal}
            fillOpacity={fillOpacity}
          />
          <path d="M9.5 14.5l1.7 1.7 3.5-3.7" />
        </>
      );
    case 'icon-focus-play':
      return <polygon points="7,5 19,12 7,19" fill={fillVal} fillOpacity={filled ? 0.9 : undefined} />;
    case 'icon-focus-pause':
      return (
        <>
          <rect x="6.5" y="5" width="3.8" height="14" rx="1" fill={fillVal} fillOpacity={filled ? 0.9 : undefined} />
          <rect x="13.7" y="5" width="3.8" height="14" rx="1" fill={fillVal} fillOpacity={filled ? 0.9 : undefined} />
        </>
      );
    case 'icon-focus-complete':
      return (
        <>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </>
      );
    case 'icon-oath-share':
      return (
        <>
          <circle cx="17.5" cy="5.5" r="2.2" fill={fillVal} fillOpacity={fillOpacity} />
          <circle cx="6.5" cy="12" r="2.2" fill={fillVal} fillOpacity={fillOpacity} />
          <circle cx="17.5" cy="18.5" r="2.2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M8.5 10.9l7-4.3M8.5 13.1l7 4.3" />
        </>
      );
    case 'icon-tcg-draw':
      return (
        <>
          <rect x="4.5" y="5.5" width="10" height="14" rx="2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M14.5 7.5l4.2 1.2a1.8 1.8 0 0 1 1.2 2.2l-2.6 8.6a1.8 1.8 0 0 1-2.2 1.2l-1.6-.5" />
          <path d="M9.5 10v5M7 12.5h5" />
        </>
      );
    case 'icon-tcg-engage':
      return (
        <>
          <path d="M5 19L15.5 8.5M13 5.5l5.5 5.5" />
          <path d="M19 5L8.5 15.5M5.5 13l5.5 5.5" />
          <path d="M14.5 4.5h5v5" />
        </>
      );
    case 'icon-tcg-artifact':
      return (
        <>
          <path d="M12 3.5l7 3v5.5c0 4.5-3 7.8-7 8.8-4-1-7-4.3-7-8.8V6.5l7-3Z" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M12 8v8M9 11.5h6" />
        </>
      );
    case 'icon-tcg-rollback':
      return (
        <>
          <path d="M5 12a7 7 0 1 1 2.1 5" />
          <path d="M5 16v-4h4" />
          <path d="M12 8v4l2.5 1.8" />
        </>
      );
    case 'icon-playmat-view':
      return (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M9 5v14M15 5v14M3 12h18" />
        </>
      );
    case 'icon-battle-card':
      return (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2.2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M8.5 8.5h7M12 11.5l1.2 2.4 2.6.4-1.9 1.8.4 2.5-2.3-1.2-2.3 1.2.4-2.5-1.9-1.8 2.6-.4L12 11.5Z" />
        </>
      );
    case 'icon-note-compile':
      return (
        <>
          <path d="M12 3l1.7 4.6L18.5 9l-4.8 1.5L12 15l-1.7-4.5L5.5 9l4.8-1.4L12 3Z" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M18 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
        </>
      );
    case 'icon-spark-capture':
      return (
        <>
          <path d="M12 5v14M5 12h14" />
        </>
      );
    case 'icon-spark-promote':
      return (
        <>
          <polygon points="13,3 5.5,13.5 11.5,13.5 11,21 18.5,10.5 12.5,10.5" fill={fillVal} fillOpacity={fillOpacity} />
        </>
      );
    case 'icon-spark-alchemize':
      return (
        <>
          <rect x="5" y="4" width="14" height="16" rx="2.2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M12 8.5l1.2 2.3 2.5.4-1.8 1.7.4 2.5-2.3-1.2-2.3 1.2.4-2.5-1.8-1.7 2.5-.4L12 8.5Z" />
        </>
      );
    case 'icon-spark-archive':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="4" rx="1" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M5.5 8.5v10a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-10" />
          <path d="M10 13h4" />
        </>
      );
    case 'icon-sprite-ask':
      return (
        <>
          <path d="M20 4L10.5 13.5" />
          <polygon points="20,4 13.5,20 10.5,13.5 4,10.5" fill={fillVal} fillOpacity={fillOpacity} />
        </>
      );
    case 'icon-echo-refresh':
      return (
        <>
          <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
          <path d="M19.5 4.5v3.8h-3.8" />
        </>
      );
    case 'icon-rune-sockets':
      return (
        <>
          <polygon points="12,3 20,12 12,21 4,12" fill={fillVal} fillOpacity={fillOpacity} />
          <circle cx="12" cy="12" r="2.5" />
        </>
      );
    case 'icon-rune-invoke':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" fill={fillVal} fillOpacity={fillOpacity} />
          <polygon points="13,6.5 8.5,12.5 12,12.5 11,17.5 15.5,11.5 12,11.5" />
        </>
      );
    case 'icon-rune-launch':
      return (
        <>
          <path d="M14 4.5h5.5V10" />
          <path d="M10 14l9.5-9.5" />
          <path d="M18.5 13.5v4.5a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V7A1.5 1.5 0 0 1 6 5.5h4.5" />
        </>
      );
    case 'icon-kernel-organize':
      return (
        <>
          <path d="M12 3.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5 1.5-4Z" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M6 16.5l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8.8-1.8Z" />
          <path d="M17.5 15.5l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7.7-1.5Z" />
        </>
      );
    case 'icon-kernel-lock':
      return (
        <>
          <path d="M12 3.5l7 3v5.2c0 4.3-2.9 7.8-7 8.8-4.1-1-7-4.5-7-8.8V6.5l7-3Z" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M9.5 12l1.8 1.8 3.5-3.6" />
        </>
      );
    case 'icon-layout-lock':
      return (
        <>
          <rect x="5.5" y="10.5" width="13" height="9.5" rx="2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" />
        </>
      );
    case 'icon-wuzi-books':
      return (
        <>
          <path d="M4 5.5h5.5A2.5 2.5 0 0 1 12 8v11.5a2 2 0 0 0-2-2H4V5.5Z" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M20 5.5h-5.5A2.5 2.5 0 0 0 12 8v11.5a2 2 0 0 1 2-2h6V5.5Z" fill={fillVal} fillOpacity={fillOpacity} />
        </>
      );
    case 'icon-backup-export':
      return (
        <>
          <path d="M12 4v11M8 11l4 4 4-4" />
          <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
        </>
      );
    case 'icon-backup-import':
      return (
        <>
          <path d="M12 15V4M8 8l4-4 4 4" />
          <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
        </>
      );
    case 'icon-sound-on':
      return (
        <>
          <polygon points="4.5,9.5 8.5,9.5 13.5,5.5 13.5,18.5 8.5,14.5 4.5,14.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.8a7.5 7.5 0 0 1 0 10.4" />
        </>
      );
    case 'icon-sound-off':
      return (
        <>
          <polygon points="4.5,9.5 8.5,9.5 13.5,5.5 13.5,18.5 8.5,14.5 4.5,14.5" />
          <path d="M16.5 9.5l4 5M20.5 9.5l-4 5" />
        </>
      );
    case 'icon-lang-switch':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M3.8 12h16.4M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17" />
        </>
      );
    case 'icon-workbench':
      return (
        <>
          <rect x="4" y="4.5" width="16" height="15" rx="2.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M8 9.5h8M8 13.5h5M8 16.5h3" />
          <circle cx="16.5" cy="15.5" r="1.3" />
        </>
      );
    case 'icon-icon-help':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M9.7 9.4a2.4 2.4 0 0 1 4.6.8c0 1.6-2.3 2-2.3 3.3" />
          <circle cx="12" cy="16.8" r="0.6" fill="currentColor" />
        </>
      );
    case 'icon-star-chart':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M12 4.5l1.6 5.2L19 12l-5.4 2.3L12 19.5l-1.6-5.2L5 12l5.4-2.3L12 4.5Z" />
          <circle cx="12" cy="12" r="1.4" fill="currentColor" />
        </>
      );
    case 'icon-idle-domains':
      return (
        <>
          <path d="M4 9.5L12 4l8 5.5" />
          <path d="M5.5 9.5h13M6.5 9.5v8M10.2 9.5v8M13.8 9.5v8M17.5 9.5v8" />
          <path d="M4 17.5h16M3.5 20h17" />
        </>
      );
    case 'icon-difficulty':
      return (
        <>
          <path d="M12 3.5l7 3v5.2c0 4.4-2.9 7.8-7 8.8-4.1-1-7-4.4-7-8.8V6.5l7-3Z" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M9.5 14.5l5-5M9.5 9.5h5v5" />
        </>
      );
    case 'icon-ai-strategy':
      return (
        <>
          <circle cx="12" cy="12" r="8" fill={fillVal} fillOpacity={fillOpacity} />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2" />
        </>
      );
    case 'icon-ai-next':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" fill={fillVal} fillOpacity={fillOpacity} />
          <polygon points="15.8,8.2 13.6,13.6 8.2,15.8 10.4,10.4" />
        </>
      );
    case 'icon-ai-settlement':
      return (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2.5" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M8 16v-4M12 16V8.5M16 16v-6" />
        </>
      );
    case 'icon-ai-card':
      return (
        <>
          <rect x="5" y="3.5" width="11.5" height="15.5" rx="2" fill={fillVal} fillOpacity={fillOpacity} />
          <path d="M8.5 8h4.5M8.5 11.5h3" />
          <circle cx="16.2" cy="15.8" r="3.2" fill="#fffdf7" />
          <path d="M18.6 18.2l2 2" />
        </>
      );
    case 'icon-delete':
      return (
        <>
          <path d="M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" />
          <path d="M6.8 7l.8 11.5a1.5 1.5 0 0 0 1.5 1.5h5.8a1.5 1.5 0 0 0 1.5-1.5L17.2 7" />
          <path d="M10.2 11v5M13.8 11v5" />
        </>
      );
  }
}

export interface OmniIconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  readonly icon: OmniIconName;
  readonly locale?: CitadelLocale;
  /** 覆寫標籤（未傳則自動採用說明頁同字標題，保證 aria-label/tooltip/說明頁三處同字） */
  readonly label?: string;
  readonly variant?: 'toolbar' | 'surface' | 'accent' | 'compact';
  readonly active?: boolean;
  readonly expanded?: boolean;
  readonly loading?: boolean;
  readonly size?: 16 | 18 | 20 | 24;
  readonly badge?: string | number;
  readonly onLongPressGuide?: (iconId: OmniIconName) => void;
}

/**
 * 規範化純圖示功能鍵：
 * - aria-label 與 title 與 Icon 說明頁標題三處同字
 * - 支援桌面 hover tooltip + 行動長按 (480ms) 直達 Icon 說明頁對應條目
 * - 工具列常態 ≥ 44×44px 觸控目標、狀態色統一
 */
export function OmniIconButton({
  icon,
  locale = 'zh-TW',
  label,
  variant = 'surface',
  active = false,
  expanded,
  loading = false,
  size = 20,
  badge,
  className = '',
  disabled,
  onClick,
  onLongPressGuide,
  ...rest
}: OmniIconButtonProps) {
  const canonicalLabel = label ?? getIconLabel(icon, locale);
  const timerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const clearLongPress = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handlePointerDown = () => {
    longPressedRef.current = false;
    clearLongPress();
    timerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      if (onLongPressGuide) onLongPressGuide(icon);
      else dispatchOpenIconGuide(icon);
    }, 480);
  };

  const handleClick: ButtonHTMLAttributes<HTMLButtonElement>['onClick'] = (e) => {
    if (longPressedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      longPressedRef.current = false;
      return;
    }
    onClick?.(e);
  };

  const baseClass =
    variant === 'toolbar'
      ? `citadel-toolbar-icon ${active ? 'citadel-toolbar-icon-active' : ''}`
      : variant === 'accent'
        ? `citadel-icon-btn citadel-icon-btn-accent`
        : variant === 'compact'
          ? `citadel-icon-btn-sm ${active ? 'citadel-icon-btn-active' : ''}`
          : `citadel-icon-btn ${active ? 'citadel-icon-btn-active' : ''}`;

  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-label={canonicalLabel}
      aria-pressed={active ? true : undefined}
      aria-expanded={expanded}
      title={`${canonicalLabel}${locale === 'en' ? ' (Long-press for icon guide)' : '（長按查看圖示說明）'}`}
      onPointerDown={handlePointerDown}
      onPointerUp={clearLongPress}
      onPointerLeave={clearLongPress}
      onPointerCancel={clearLongPress}
      onClick={handleClick}
      className={`relative ${baseClass} ${className}`}
      {...rest}
    >
      <OmniSvgIcon name={icon} size={size} filled={active} spinning={loading} />
      {badge !== undefined && badge !== '' && (
        <span className="citadel-icon-badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </button>
  );
}

/**
 * 危險動作專用鍵（依規格書裁決）：
 * 刪除等不可逆動作「必保留圖示＋文字並列」並採「二次確認」，不可只剩圖示。
 */
export function SafeDeleteButton({
  onConfirm,
  locale = 'zh-TW',
  label,
  className = '',
}: {
  readonly onConfirm: () => void;
  readonly locale?: CitadelLocale;
  readonly label?: string;
  readonly className?: string;
}) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const t = window.setTimeout(() => setConfirming(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirming]);

  const idleText = label ?? (locale === 'en' ? 'Delete' : '刪除');
  const confirmText = locale === 'en' ? 'Confirm Delete' : '確認刪除';

  return (
    <button
      type="button"
      onClick={() => {
        if (confirming) {
          setConfirming(false);
          onConfirm();
        } else {
          setConfirming(true);
        }
      }}
      aria-label={confirming ? confirmText : idleText}
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold citadel-sans transition cursor-pointer ${
        confirming
          ? 'bg-[#a82424] text-white border border-[#7d1818] shadow-sm'
          : 'bg-[#fff5f5] text-[#a82424] border border-[#e3a3a3] hover:bg-[#fee2e2]'
      } ${className}`}
    >
      <OmniSvgIcon name="icon-delete" size={16} />
      <span>{confirming ? confirmText : idleText}</span>
    </button>
  );
}
