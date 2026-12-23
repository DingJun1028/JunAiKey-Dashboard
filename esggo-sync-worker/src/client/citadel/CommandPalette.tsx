import { useEffect, useMemo, useRef, useState } from 'react';
import { tc, type CitadelLocale } from '../citadelI18n';

export interface CommandItem {
  readonly id: string;
  readonly glyph: string;
  readonly label: string;
  readonly hint?: string;
  readonly keywords: string;
  readonly run: () => void;
}

interface CommandPaletteProps {
  readonly open: boolean;
  readonly locale: CitadelLocale;
  readonly commands: readonly CommandItem[];
  readonly onClose: () => void;
}

export function CommandPalette({ open, locale, commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.keywords.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const execute = (item: CommandItem | undefined) => {
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-3 citadel-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tc('cmdTitle', locale)}
    >
      <div
        className="w-full max-w-[460px] rounded-2xl border-2 border-[var(--gold-dark)] bg-[#f6f0e2] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[var(--border-line)] bg-[#fffdf7]">
          <span className="text-base">⌘</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                execute(filtered[activeIdx]);
              }
            }}
            placeholder={tc('cmdPlaceholder', locale)}
            className="flex-1 bg-transparent text-sm citadel-sans text-[#2a241c] outline-none placeholder:text-[#6e604b]/70"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-[10px] citadel-sans px-2 py-0.5 rounded border border-[var(--border-line)] text-[#6e604b]"
          >
            {tc('cmdClose', locale)}
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-xs citadel-sans text-[#6e604b]">
              {tc('cmdEmpty', locale)}
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => execute(item)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                  idx === activeIdx
                    ? 'bg-[rgba(0,168,198,0.14)] border border-[var(--accent)] text-[#2a241c]'
                    : 'border border-transparent hover:bg-[rgba(201,161,74,0.12)] text-[#2a241c]'
                }`}
              >
                <span className="flex items-center gap-2.5 text-xs citadel-sans font-semibold">
                  <span className="text-base">{item.glyph}</span>
                  <span>{item.label}</span>
                </span>
                {item.hint && (
                  <span className="text-[10px] citadel-sans text-[#6e604b] shrink-0">{item.hint}</span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
