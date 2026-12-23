import { useEffect } from 'react';
import {
  EQUIPPABLE_ARTIFACTS,
  type ArtifactEquipSlot,
} from '../tcgRealityCatalog';
import type { RpgAppState } from '../rpgStore';

interface TcgEquipModalProps {
  readonly open: boolean;
  readonly slot: ArtifactEquipSlot;
  readonly state: RpgAppState;
  readonly onEquip: (slot: ArtifactEquipSlot, artifactId: string | null) => void;
  readonly onUnlockAndEquip: (artifactId: string) => void;
  readonly onClose: () => void;
}

export function TcgEquipModal({
  open,
  slot,
  state,
  onEquip,
  onUnlockAndEquip,
  onClose,
}: TcgEquipModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const equippedId =
    slot === 'weapon' ? state.equipped_artifacts.weapon_id : state.equipped_artifacts.relic_id;
  const items = EQUIPPABLE_ARTIFACTS.filter((a) => a.slot === slot);

  return (
    <div
      className="fixed inset-0 z-[135] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 citadel-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={slot === 'weapon' ? '裝備專屬武器' : '裝備專屬寶具與聖物'}
    >
      <div
        className="w-full max-w-[440px] max-h-[85dvh] overflow-y-auto rounded-2xl border-2 border-[var(--gold-dark)] bg-[#f6f0e2] p-4 shadow-2xl space-y-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
          <div>
            <div className="text-[10px] tracking-[2px] citadel-sans font-bold text-[var(--accent-dark)]">
              EQUIP ARTIFACT · 神器功能重構
            </div>
            <h2 className="text-base font-bold text-[#2a241c]">
              {slot === 'weapon' ? '⚔️ 專屬武器／防具槽' : '🗝️ 專屬寶具／聖物槽'}
            </h2>
          </div>
          <span className="text-xs citadel-sans font-bold text-[var(--gold-dark)]">
            ✦ {state.shards} 碎片
          </span>
        </div>

        <div className="space-y-2">
          {items.map((art) => {
            const owned = (state.collection[art.collectionId] ?? 0) > 0;
            const isEquipped = equippedId === art.id;
            return (
              <div
                key={art.id}
                className={`rounded-xl border p-3 transition space-y-1.5 ${
                  isEquipped
                    ? 'border-2 border-[var(--accent)] bg-[#e6f7fa]'
                    : 'border-[var(--border-line)] bg-[#fffdf7]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#2a241c]">
                      {art.glyph} {art.name}{' '}
                      <span className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded bg-[#f0e6d2] text-[var(--gold-dark)]">
                        {art.id} · {art.rarity}
                      </span>
                    </div>
                    <div className="text-[11px] citadel-sans font-bold text-[var(--accent-dark)] mt-0.5">
                      {art.systemEffectTitle}
                    </div>
                  </div>
                  {isEquipped ? (
                    <button
                      type="button"
                      onClick={() => onEquip(slot, null)}
                      className="citadel-btn-ghost !text-[10.5px] shrink-0"
                    >
                      已裝備（卸下）
                    </button>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquip(slot, art.id)}
                      className="citadel-btn-accent !text-[10.5px] shrink-0"
                    >
                      裝備啟用
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUnlockAndEquip(art.id)}
                      className="citadel-btn-primary !w-auto !px-2.5 !py-1.5 !text-[10.5px] shrink-0"
                    >
                      ✦ {art.unlockCostShards} 兌換
                    </button>
                  )}
                </div>
                <p className="text-[11px] citadel-sans text-[var(--ink-muted)] leading-snug">
                  {art.systemEffectDesc}
                </p>
                <p className="text-[10px] italic text-[var(--ink-muted)]">「{art.flavorText}」</p>
              </div>
            );
          })}
        </div>

        <button type="button" onClick={onClose} className="citadel-btn-ghost w-full !py-2 !text-xs font-bold">
          關閉視窗
        </button>
      </div>
    </div>
  );
}
