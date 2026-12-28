import type { KeyboardEvent, MouseEvent } from 'react';
import { getPrimaryFactionFrame, formatCanonicalCardRef } from '../tcgFactionFrames';
import { FactionFrameBadge } from './FactionFrameBadge';

export interface OmniCardTcgFrameProps {
  readonly id: string;
  readonly name: string;
  readonly faction: string;
  readonly rarity: string;
  readonly artUrl: string;
  readonly manaCost: string | number;
  readonly attack?: string | number | null;
  readonly health?: string | number | null;
  readonly rulesSummary?: string;
  readonly artSourceLabel?: string;
  readonly statusBadge?: string;
  readonly owned?: boolean;
  readonly compact?: boolean;
  readonly darkSurface?: boolean;
  readonly onClick?: () => void;
  readonly onDoubleClick?: (e: MouseEvent<HTMLDivElement>) => void;
}

const RARITY_BADGE_CLASS: Readonly<Record<string, string>> = {
  SEC: 'bg-gradient-to-r from-[#581c87] via-[#b8860b] to-[#0f172a] text-[#fff9ed]',
  UR: 'bg-gradient-to-r from-[#8c6408] via-[#d7b462] to-[#673c2a] text-[#fff9ed]',
  SSR: 'bg-gradient-to-r from-[#00362a] to-[#006f85] text-[#fff9ed]',
  SR: 'bg-[#1e3a8a] text-[#fff9ed]',
  R: 'bg-[#0369a1] text-[#fff9ed]',
  C: 'bg-[#475569] text-[#f8fafc]',
};

/**
 * 《萬能卡牌 OmniCard_TCG》正典卡框元件（V3 融合版 × OmniUIX × RWDUIX）
 * 遵循 12 / 48 / 28 / 12 視覺基準比例，採自然撐高不截斷原則與四重無障礙編碼。
 */
export function OmniCardTcgFrame({
  id,
  name,
  faction,
  rarity,
  artUrl,
  manaCost,
  attack = null,
  health = null,
  rulesSummary,
  artSourceLabel,
  statusBadge,
  owned = true,
  compact = false,
  darkSurface = false,
  onClick,
  onDoubleClick,
}: OmniCardTcgFrameProps) {
  const primaryFaction = getPrimaryFactionFrame(faction);
  const rarityBadgeCls = RARITY_BADGE_CLASS[rarity] ?? RARITY_BADGE_CLASS.C;
  const canonicalRef = formatCanonicalCardRef(id, name);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      aria-label={canonicalRef}
      style={{
        ['--faction-primary' as string]: owned ? primaryFaction.color : '#8b8378',
      }}
      className={`omnicard-tcg-shell group no-break-inside rarity-${rarity} ${
        owned ? 'is-owned' : 'is-unowned'
      } ${darkSurface ? 'is-dark' : ''} ${compact ? 'is-compact' : ''} ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {/* Top 12% 視覺基準：四重編碼陣營徽記 + 費用晶石 + 稀有度印章 */}
      <div className="omnicard-tcg-header">
        <div className="flex items-center gap-1 min-w-0">
          <FactionFrameBadge faction={faction} compact />
          <span className="omnicard-tcg-cost tabular-nums" title={`費用 ${manaCost}`}>
            {manaCost}
          </span>
        </div>
        <span className={`omnicard-tcg-rarity ${rarityBadgeCls}`}>{rarity}</span>
      </div>

      {/* Art 48% 視覺基準：object-top 防人物裁切 + 微弱漸層暗角保護可讀性 */}
      <div className="omnicard-tcg-art">
        <img
          src={artUrl}
          alt={name}
          loading="lazy"
          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <div className="omnicard-tcg-art-vignette" aria-hidden="true" />
        {artSourceLabel && (
          <span className="omnicard-tcg-art-chip">{artSourceLabel}</span>
        )}
        {statusBadge && (
          <span
            className={`omnicard-tcg-status-chip ${
              owned ? 'is-owned' : 'is-pending'
            }`}
          >
            {statusBadge}
          </span>
        )}
      </div>

      {/* Plaque 28%+：自然撐高不截斷（襯線卡名 + 等寬編號 + 陣營與效果摘要） */}
      <div className="omnicard-tcg-plaque">
        <div className="omnicard-tcg-title">{name}</div>
        <div className="omnicard-tcg-meta">
          <span className="omnicard-tcg-code tabular-nums">{id}</span>
          <span className="omnicard-tcg-faction">{faction}</span>
        </div>
        {rulesSummary && !compact && (
          <p className="omnicard-tcg-rules">{rulesSummary}</p>
        )}
      </div>

      {/* Footer 12% 視覺基準：池別印記 + 攻防數值 */}
      <div className="omnicard-tcg-footer">
        <span className="omnicard-tcg-pool">{primaryFaction.en}</span>
        {attack !== null && health !== null ? (
          <span className="omnicard-tcg-stat-pill tabular-nums" aria-label={`攻擊 ${attack} 生命 ${health}`}>
            ⚔ {attack} / 🛡 {health}
          </span>
        ) : (
          <span className="omnicard-tcg-pool-tag">OmniCard</span>
        )}
      </div>
    </div>
  );
}
