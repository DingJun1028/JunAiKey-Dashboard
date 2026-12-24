import { useEffect } from 'react';

interface UseCitadelHotkeysOptions {
  readonly onToggleCommandPalette: () => void;
  readonly onSwitchTab: (tab: any) => void;
  readonly onOpenOmniNote: () => void;
  readonly onOpenRunes: () => void;
  readonly onDailyCheckin: () => void;
  readonly onCycleForm: () => void;
  readonly onToggleLayoutLock: () => void;
  readonly onOpenIconGuide: () => void;
  readonly onToggleOrderLamp: () => void;
  readonly onEscapePressed?: () => void;
}

export function useCitadelHotkeys({
  onToggleCommandPalette,
  onSwitchTab,
  onOpenOmniNote,
  onOpenRunes,
  onDailyCheckin,
  onCycleForm,
  onToggleLayoutLock,
  onOpenIconGuide,
  onToggleOrderLamp,
  onEscapePressed,
}: UseCitadelHotkeysOptions): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onToggleCommandPalette();
        return;
      }
      if (e.key === 'Escape' && onEscapePressed) {
        onEscapePressed();
        return;
      }
      if (!e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === '1') { e.preventDefault(); onSwitchTab('hub'); }
      else if (key === '2') { e.preventDefault(); onSwitchTab('quests'); }
      else if (key === '3') { e.preventDefault(); onSwitchTab('oaths'); }
      else if (key === '4') { e.preventDefault(); onSwitchTab('domains'); }
      else if (key === '5') { e.preventDefault(); onSwitchTab('gennie'); }
      else if (key === '6') { e.preventDefault(); onSwitchTab('chronicle'); }
      else if (key === '7') { e.preventDefault(); onSwitchTab('starchart'); }
      else if (key === '8') { e.preventDefault(); onSwitchTab('seals'); }
      else if (key === '9') { e.preventDefault(); onSwitchTab('settings'); }
      else if (key === 'n') { e.preventDefault(); onOpenOmniNote(); }
      else if (key === 'r') { e.preventDefault(); onOpenRunes(); }
      else if (key === 'c') { e.preventDefault(); onDailyCheckin(); }
      else if (key === 'f') { e.preventDefault(); onCycleForm(); }
      else if (key === 'l') { e.preventDefault(); onToggleLayoutLock(); }
      else if (key === 'i') { e.preventDefault(); onOpenIconGuide(); }
      else if (key === 'p') { e.preventDefault(); onToggleOrderLamp(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    onToggleCommandPalette,
    onSwitchTab,
    onOpenOmniNote,
    onOpenRunes,
    onDailyCheckin,
    onCycleForm,
    onToggleLayoutLock,
    onOpenIconGuide,
    onToggleOrderLamp,
    onEscapePressed,
  ]);
}
