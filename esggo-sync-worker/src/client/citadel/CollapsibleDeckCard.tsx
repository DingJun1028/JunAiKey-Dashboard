import { memo, type ReactNode } from 'react';

interface CollapsibleDeckCardProps {
  readonly id: string;
  readonly title: string;
  readonly glyph?: string;
  readonly badge?: string;
  readonly collapsedSummary?: string;
  readonly collapsed: boolean;
  readonly onToggle: (id: string) => void;
  readonly accent?: boolean;
  readonly headerAction?: ReactNode;
  readonly children: ReactNode;
}

export const CollapsibleDeckCard = memo(function CollapsibleDeckCard({
  id,
  title,
  glyph,
  badge,
  collapsedSummary,
  collapsed,
  onToggle,
  accent = false,
  headerAction,
  children,
}: CollapsibleDeckCardProps) {
  const bodyId = `deck-card-body-${id}`;
  return (
    <section
      className={`citadel-deck-card ${accent ? 'citadel-deck-card-accent' : ''}`}
      aria-label={title}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onToggle(id)}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer py-0.5 min-h-[34px]"
        >
          <span
            className="w-5 h-5 rounded-md border border-[var(--border-line)] bg-[#fffdf7] flex items-center justify-center text-[10px] font-bold text-[var(--gold-dark)] shrink-0 transition-transform"
            aria-hidden="true"
          >
            {collapsed ? '▸' : '▾'}
          </span>
          {glyph && <span className="text-sm leading-none shrink-0">{glyph}</span>}
          <h3 className="text-xs font-bold text-[var(--ink)] truncate">{title}</h3>
          {badge && (
            <span className="px-1.5 py-0.5 rounded-full border border-[var(--border-line)] bg-[#fffdf7] text-[10px] citadel-sans font-bold text-[var(--accent-dark)] shrink-0 tabular-nums">
              {badge}
            </span>
          )}
          {collapsed && collapsedSummary && (
            <span className="text-[10px] citadel-sans text-[var(--ink-muted)] truncate ml-1">
              · {collapsedSummary}
            </span>
          )}
        </button>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      {!collapsed && (
        <div id={bodyId} className="citadel-fade pt-2 mt-2 border-t border-[var(--border-line)]/65">
          {children}
        </div>
      )}
    </section>
  );
});
