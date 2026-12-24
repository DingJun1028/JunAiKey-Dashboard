import { useCallback, useState } from 'react';

const CURRENCY_COLLAPSED_KEY = 'omnicitadel_currency_collapsed_v1';
const CARD_COLLAPSE_KEY = 'omnicitadel_card_collapse_v1';

export function useCardCollectionControls() {
  const [currencyCollapsed, setCurrencyCollapsed] = useState<boolean>(() => {
    try {
      return (
        typeof localStorage !== 'undefined' &&
        localStorage.getItem(CURRENCY_COLLAPSED_KEY) === 'true'
      );
    } catch {
      return false;
    }
  });

  const [collapsedCards, setCollapsedCards] = useState<Record<string, boolean>>(() => {
    try {
      if (typeof localStorage === 'undefined') return {};
      const raw = localStorage.getItem(CARD_COLLAPSE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const toggleCurrencyCollapsed = useCallback(() => {
    setCurrencyCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(CURRENCY_COLLAPSED_KEY, String(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const toggleCardCollapse = useCallback((cardId: string) => {
    setCollapsedCards((prev) => {
      const next = { ...prev, [cardId]: !prev[cardId] };
      try {
        localStorage.setItem(CARD_COLLAPSE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const setAllCardsCollapsed = useCallback((collapsed: boolean, ids: readonly string[]) => {
    setCollapsedCards((prev) => {
      const next = { ...prev };
      for (const id of ids) next[id] = collapsed;
      try {
        localStorage.setItem(CARD_COLLAPSE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  return {
    currencyCollapsed,
    collapsedCards,
    toggleCurrencyCollapsed,
    toggleCardCollapse,
    setAllCardsCollapsed,
  };
}
