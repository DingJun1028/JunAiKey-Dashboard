import { useEffect } from 'react';

/** 共用 modal 行為：開啟時按 ESC 可關閉。 */
export default function useModalDismiss(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
}
