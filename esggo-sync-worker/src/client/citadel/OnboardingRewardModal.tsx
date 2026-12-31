import { useEffect, useState } from 'react';
import { getCatalogCardArtworkUrl, OMNI_SPRITE_GUIDE_ART } from '../tcgCardArtwork';
import { formatCanonicalCardRef, getPrimaryFactionFrame } from '../tcgFactionFrames';
import type { CatalogItem } from '../rpgCatalog';
import { playHarmonicChime } from '../rpgStore';
import { FactionFrameBadge } from './FactionFrameBadge';

interface OnboardingRewardModalProps {
  readonly open: boolean;
  readonly cards: readonly CatalogItem[];
  readonly alreadyClaimed: boolean;
  readonly onOpenComics?: () => void;
  readonly onClose: () => void;
}

const RARITY_GLOW: Readonly<Record<string, string>> = {
  SEC: 'from-purple-600 via-fuchsia-500 to-amber-400 text-white',
  UR: 'from-amber-500 via-yellow-400 to-amber-600 text-[#1c160e]',
  SSR: 'from-cyan-500 via-teal-400 to-sky-600 text-white',
  SR: 'from-emerald-500 via-teal-500 to-emerald-700 text-white',
  R: 'from-sky-500 to-blue-600 text-white',
  C: 'from-slate-500 to-slate-600 text-white',
};

export function OnboardingRewardModal({
  open,
  cards,
  alreadyClaimed,
  onOpenComics,
  onClose,
}: OnboardingRewardModalProps) {
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [inspectedCard, setInspectedCard] = useState<CatalogItem | null>(null);

  useEffect(() => {
    if (open) {
      setFlippedIndices([]);
      setInspectedCard(null);
    }
  }, [open, cards]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (inspectedCard) {
          setInspectedCard(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, inspectedCard, onClose]);

  if (!open || cards.length === 0) return null;

  const allFlipped = flippedIndices.length >= cards.length;

  const flipCard = (idx: number) => {
    if (flippedIndices.includes(idx)) {
      const card = cards[idx];
      if (card) setInspectedCard(card);
      return;
    }
    setFlippedIndices((prev) => [...prev, idx]);
    const card = cards[idx];
    const freq =
      card?.rarity === 'SEC' || card?.rarity === 'UR' ? 880 : card?.rarity === 'SSR' ? 740 : 620;
    playHarmonicChime(freq, 0.22);
  };

  const flipAll = () => {
    setFlippedIndices(cards.map((_, i) => i));
    playHarmonicChime(880, 0.28);
  };

  return (
    <div
      className="fixed inset-0 z-[150] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 citadel-fade"
      role="dialog"
      aria-modal="true"
      aria-label="新手教學畢業大禮：免費 3 連抽實圖卡牌"
    >
      <div className="w-full max-w-[920px] max-h-[92svh] rounded-[24px] border-2 border-[#d4af37] bg-gradient-to-b from-[#1a1510] via-[#241d15] to-[#17120d] text-[#f6f0e2] shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* 頂部慶祝標題與萬能精靈賀詞 */}
        <div className="px-4 py-3 border-b border-[#c9a14a]/45 flex items-center justify-between gap-3 shrink-0 bg-gradient-to-r from-[#241c13] via-[#2d2318] to-[#241c13]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={OMNI_SPRITE_GUIDE_ART}
              alt="萬能精靈嚮導"
              className="w-12 h-12 rounded-full border-2 border-[#00d2f0] object-cover shrink-0 shadow-lg"
            />
            <div className="min-w-0">
              <div className="text-[10.5px] citadel-sans font-extrabold tracking-widest text-[#67e8f9]">
                ✦ 新手教學全制霸 · 萬能精靈畢業贈禮 ✦
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#fffdf7]">
                🎁 《維度信使》啟程免費三連抽（真實插畫卡面）
              </h2>
              <p className="text-[11px] citadel-sans text-[#ebd49a] leading-snug break-words">
                {alreadyClaimed
                  ? '已收錄於你的維度檔案庫，點擊卡面可再次欣賞 3D 翻牌與全幅插畫！'
                  : '已同時入帳：+50 XP · +30 ✦ 原初碎片 · +2 🍀 LUK！點擊下方 3 張金封卡面逐一翻開！'}
              </p>
            </div>
          </div>
          {!allFlipped && (
            <button
              type="button"
              onClick={flipAll}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#00a8c6] text-[#15110c] text-xs citadel-sans font-extrabold shadow cursor-pointer hover:brightness-110 shrink-0"
            >
              ✨ 一鍵全翻
            </button>
          )}
        </div>

        {/* 三張 3D 翻牌實圖卡面區 */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
            {cards.map((card, idx) => {
              const flipped = flippedIndices.includes(idx);
              const artUrl = getCatalogCardArtworkUrl(card.id);
              const badgeGrad = RARITY_GLOW[card.rarity] ?? RARITY_GLOW.R;
              const isAwakened = Boolean(card.cardType?.includes('覺醒'));
              const primaryFaction = getPrimaryFactionFrame(card.faction);

              return (
                <div key={`${card.id}-${idx}`} className="onboarding-flip-scene no-break-inside">
                  <button
                    type="button"
                    onClick={() => flipCard(idx)}
                    aria-label={flipped ? `檢視卡牌 ${card.name}` : `翻開第 ${idx + 1} 張獎勵卡牌`}
                    className={`onboarding-flip-card w-full text-left cursor-pointer ${
                      flipped ? 'is-flipped' : ''
                    }`}
                  >
                    {/* 雙版卡背：主牌庫深靛藍黑 #0F172A ／ 覺醒月白 #F8FAFC */}
                    <div
                      className={`onboarding-flip-face onboarding-flip-back rounded-[18px] border-2 p-4 flex flex-col items-center justify-between shadow-2xl ${
                        isAwakened ? 'v3-cardback-awakened' : 'v3-cardback-main'
                      }`}
                    >
                      <div className="w-full flex items-center justify-between text-[10px] citadel-sans font-bold opacity-85">
                        <span>PACK #{idx + 1}</span>
                        <span>{isAwakened ? '覺醒・月白' : '信使紋'}</span>
                      </div>
                      <div className="flex flex-col items-center gap-3 my-auto">
                        <div className="w-24 h-24 rounded-full border-2 border-[#B8860B] bg-[radial-gradient(circle,rgba(0,168,198,0.28),rgba(184,134,11,0.1))] flex items-center justify-center shadow-[0_0_28px_rgba(184,134,11,0.42)] animate-pulse">
                          <span className="text-4xl">⚿</span>
                        </div>
                        <div className="text-center space-y-1">
                          <div className="text-xs font-bold tracking-widest">
                            點擊翻開命運卡面
                          </div>
                          <div className={`text-[10px] citadel-sans font-bold ${isAwakened ? 'text-[#006F85]' : 'text-[#67e8f9]'}`}>
                            {idx === 0
                              ? '★ 保底 SSR / UR / SEC'
                              : idx === 1
                                ? '✦ 保底 SR+ 戰術卡'
                                : '❖ 維度驚喜槽'}
                          </div>
                        </div>
                      </div>
                      <div className="w-full text-center text-[10px] citadel-sans opacity-80 border-t border-[#B8860B]/35 pt-2">
                        《萬能卡牌・維度信使》正典實圖
                      </div>
                    </div>

                    {/* 卡面（V3 一體成型 3px 陣營框＋四重無障礙徽記＋全幅實圖不裁切） */}
                    <div
                      className={`onboarding-flip-face onboarding-flip-front v3-faction-card-frame rounded-[18px] overflow-hidden flex flex-col shadow-2xl rarity-${card.rarity}`}
                      style={{ ['--faction-primary' as string]: primaryFaction.color }}
                    >
                      <div className="relative h-[240px] w-full overflow-hidden shrink-0 bg-[#1a1510]">
                        <img
                          src={artUrl}
                          alt={card.name}
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1510] via-transparent to-black/45 pointer-events-none" />

                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5">
                            <FactionFrameBadge faction={card.faction} />
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] citadel-sans font-extrabold bg-gradient-to-r shadow ${badgeGrad}`}
                            >
                              {card.rarity}
                            </span>
                          </div>
                          {card.manaCost != null && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] citadel-sans font-bold bg-black/75 text-[#67e8f9] border border-[#00d2f0]/50">
                              💎 費 {card.manaCost}
                            </span>
                          )}
                        </div>

                        <div className="absolute bottom-2 left-2.5 right-2.5">
                          <div className="text-[9.5px] citadel-sans font-bold text-[#ebd49a] drop-shadow break-words">
                            {formatCanonicalCardRef(card.id, card.faction ? `${card.faction} · ${card.cardType}` : card.cardType)}
                          </div>
                          <div className="text-sm font-bold text-white drop-shadow leading-snug break-words">
                            {card.name}
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 flex-1 flex flex-col justify-between gap-1.5 text-[#2a241c]">
                        <div className="space-y-1">
                          {card.attack != null && card.health != null && (
                            <div className="flex items-center gap-2 text-[10px] citadel-sans font-bold text-[#8f6b28]">
                              <span>⚔️ 攻 {card.attack}</span>
                              <span>🛡️ 血 {card.health}</span>
                            </div>
                          )}
                          {card.productivityBuff && (
                            <p className="text-[10.5px] citadel-sans font-bold text-[#006f85] leading-relaxed break-words">
                              ⚡ {card.productivityBuff}
                            </p>
                          )}
                          {card.rulesText && (
                            <p className="text-[10.5px] citadel-sans text-[#2a241c] leading-relaxed break-words">
                              {card.rulesText}
                            </p>
                          )}
                        </div>
                        <div className="border-t border-[#c9a14a]/40 pt-1 flex items-end justify-between gap-2">
                          <span className="text-[9.5px] italic text-[#6e604b] leading-snug break-words">
                            「{card.flavorText}」
                          </span>
                          <span className="text-[9.5px] citadel-sans font-bold text-[#006f85] shrink-0">
                            放大 ›
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* 底部操作列 */}
        <div className="px-4 py-3 border-t border-[#c9a14a]/40 bg-[#18130e] flex items-center justify-between gap-2 flex-wrap shrink-0">
          {onOpenComics ? (
            <button
              type="button"
              onClick={onOpenComics}
              className="px-3 py-1.5 rounded-xl border border-[#c9a14a]/50 bg-white/5 text-[#ebd49a] text-xs citadel-sans font-bold hover:bg-white/15 cursor-pointer"
            >
              📖 檢視／下載《維度信使》漫畫典藏
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => {
              if (!allFlipped) {
                flipAll();
                return;
              }
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#00a8c6] text-[#15110c] text-xs sm:text-sm citadel-sans font-extrabold shadow-lg cursor-pointer hover:brightness-110"
          >
            {allFlipped ? '🏛️ 收進維度檔案庫，展開冒險！' : '✨ 翻開全部 3 張卡牌'}
          </button>
        </div>
      </div>

      {/* 放大檢視單張實圖卡面 */}
      {inspectedCard && (
        <div
          className="fixed inset-0 z-[160] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3"
          onClick={() => setInspectedCard(null)}
        >
          <div
            className={`w-full max-w-[380px] max-h-[92svh] overflow-y-auto rounded-[22px] border-2 bg-gradient-to-b from-[#fbf6ea] to-[#ead8b1] text-[#2a241c] shadow-2xl rarity-${inspectedCard.rarity}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-[300px] w-full bg-[#1a1510]">
              <img
                src={getCatalogCardArtworkUrl(inspectedCard.id)}
                alt={inspectedCard.name}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30" />
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-[#2a241c] text-[#ebd49a] text-xs font-bold citadel-sans">
                  [{inspectedCard.rarity}] {inspectedCard.cardType}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedCard(null)}
                  className="w-7 h-7 rounded-full bg-black/60 text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <div className="text-lg font-bold">{inspectedCard.name}</div>
                <div className="text-[11px] citadel-sans text-[#ebd49a]">
                  {inspectedCard.faction ?? '維度檔案庫'}
                  {inspectedCard.manaCost != null ? ` · 費用 ${inspectedCard.manaCost}` : ''}
                  {inspectedCard.attack != null
                    ? ` · 攻 ${inspectedCard.attack} / 血 ${inspectedCard.health}`
                    : ''}
                </div>
              </div>
            </div>
            <div className="p-4 space-y-2">
              {inspectedCard.productivityBuff && (
                <p className="text-xs citadel-sans font-bold text-[#006f85] leading-relaxed">
                  ⚡ 生產力增益：{inspectedCard.productivityBuff}
                </p>
              )}
              {inspectedCard.rulesText && (
                <p className="text-xs citadel-sans text-[#2a241c] leading-relaxed">
                  {inspectedCard.rulesText}
                </p>
              )}
              <p className="text-[11px] italic text-[#6e604b] border-t border-[#c9a14a]/40 pt-2">
                「{inspectedCard.flavorText}」
              </p>
              <button
                type="button"
                onClick={() => setInspectedCard(null)}
                className="citadel-btn-ghost w-full !py-1.5 !text-xs font-bold"
              >
                返回三連抽介面
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
