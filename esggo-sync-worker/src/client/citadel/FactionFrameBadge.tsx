import React from 'react';
import { getFactionFrames, type FactionFrameSpec } from '../tcgFactionFrames';

interface FactionFrameBadgeProps {
  faction?: string | null;
  compact?: boolean;
  showLabel?: boolean;
  className?: string;
}

/** 四重無障礙編碼陣營徽記：框形（6 種）＋紋樣（6 種）＋徽記字＋主色 hex */
export function FactionFrameBadge({
  faction,
  compact = false,
  showLabel = false,
  className = '',
}: FactionFrameBadgeProps) {
  const specs = getFactionFrames(faction);

  return (
    <span className={`inline-flex items-center gap-1 flex-wrap ${className}`}>
      {specs.map((spec: FactionFrameSpec, idx: number) => (
        <span
          key={`${spec.key}-${idx}`}
          title={`${spec.key} (${spec.en})`}
          aria-label={`陣營：${spec.key}`}
          className={`inline-flex items-center gap-1 ${showLabel ? 'pr-1.5 rounded-full bg-[#F7F0DC]/95 border border-[#B8860B]/45 text-[#2A241C]' : ''}`}
        >
          <span
            className={`v3-faction-badge v3-shape-${spec.shape} v3-pattern-${spec.pattern} ${
              compact ? 'is-compact' : ''
            }`}
            style={{ ['--faction-color' as string]: spec.color }}
          >
            <span className="v3-faction-glyph">{spec.glyph}</span>
          </span>
          {showLabel && (
            <span className="text-[9.5px] font-bold leading-none whitespace-nowrap">
              {spec.key}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
