import { useRef, type TouchEvent } from 'react';

export interface SwipeNavOptions {
  readonly onSwipeLeft?: () => void;
  readonly onSwipeRight?: () => void;
  readonly disabled?: boolean;
  /** 一般橫滑觸發距離（px） */
  readonly thresholdPx?: number;
  /** 螢幕左右邊緣（<=28px）滑邊換頁的靈敏距離（px） */
  readonly edgeThresholdPx?: number;
}

function isInteractiveSwipeBlocker(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest('input, textarea, select, [contenteditable="true"], [data-no-swipe="true"]')) {
    return true;
  }
  // 若觸控起點位於真正可橫向捲動的容器內，優先保留原生橫捲
  let cur: HTMLElement | null = target;
  for (let depth = 0; cur && depth < 5; depth += 1) {
    const style = window.getComputedStyle(cur);
    if (
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      cur.scrollWidth > cur.clientWidth + 8
    ) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

/**
 * 原生手感左右滑邊換頁 Hook：
 * - 支援螢幕左右邊緣短滑（40px 即換頁）與內容區橫滑（56px 且 |dx| > |dy| * 1.45）
 * - 自動避開垂直捲動、表單輸入框與橫向捲動條，不誤觸
 */
export function useSwipeNav({
  onSwipeLeft,
  onSwipeRight,
  disabled = false,
  thresholdPx = 56,
  edgeThresholdPx = 38,
}: SwipeNavOptions) {
  const startRef = useRef<{
    x: number;
    y: number;
    time: number;
    isEdge: boolean;
    blocked: boolean;
  } | null>(null);

  const onTouchStart = (e: TouchEvent) => {
    if (disabled || e.touches.length !== 1) {
      startRef.current = null;
      return;
    }
    const touch = e.touches[0]!;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
    const isEdge = touch.clientX <= 30 || touch.clientX >= vw - 30;
    const blocked = !isEdge && isInteractiveSwipeBlocker(e.target);
    startRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      isEdge,
      blocked,
    };
  };

  const onTouchEnd = (e: TouchEvent) => {
    const start = startRef.current;
    startRef.current = null;
    if (!start || start.blocked || disabled || e.changedTouches.length === 0) return;

    const touch = e.changedTouches[0]!;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const elapsed = Date.now() - start.time;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (elapsed > 700) return;
    const minDx = start.isEdge ? edgeThresholdPx : thresholdPx;
    if (absX < minDx) return;
    if (absX < absY * 1.35) return;

    if (dx < 0) {
      onSwipeLeft?.();
    } else {
      onSwipeRight?.();
    }
  };

  const onTouchCancel = () => {
    startRef.current = null;
  };

  return { onTouchStart, onTouchEnd, onTouchCancel };
}
