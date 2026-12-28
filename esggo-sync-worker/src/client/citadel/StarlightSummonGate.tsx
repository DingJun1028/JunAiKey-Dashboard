import type { StarlightSummonResultItem } from '../rpgStore';
import { getCardArtworkUrl, getCardDetailedDossier } from '../tcgCardArtwork';
import { LongPressZoomCard, openCardZoom } from './CardZoomLightbox';
import { OmniCardTcgFrame } from './OmniCardTcgFrame';

interface StarlightSummonGateProps {
  readonly starlight: number;
  readonly shards: number;
  readonly lastSummoned: readonly StarlightSummonResultItem[];
  readonly onSummon: (count: 1 | 3) => void;
  readonly onTransmuteStarlight?: () => void;
}

export function StarlightSummonGate({
  starlight,
  shards,
  lastSummoned,
  onSummon,
  onTransmuteStarlight,
}: StarlightSummonGateProps) {
  return (
    <div className="citadel-panel citadel-panel-dark space-y-2.5 border-2 border-cyan-500/60 bg-gradient-to-br from-[#0e1b26] via-[#132638] to-[#1d1829] text-[#f8fafc]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-cyan-200 tracking-wide">
            🌌 星輝召喚門 · OmniCard_TCG
          </div>
          <div className="text-[10px] citadel-sans text-cyan-100/75">
            消耗星輝抽取全 124 張正典萬能卡牌（重複自動轉化 +12 碎片）
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="px-2 py-1 rounded-full bg-black/40 border border-cyan-400/40 text-[10.5px] citadel-sans font-bold text-amber-200 tabular-nums">
            ✦ 星輝 {starlight} / 9
          </div>
          {onTransmuteStarlight && starlight < 9 && (
            <button
              type="button"
              disabled={shards < 60}
              onClick={onTransmuteStarlight}
              title="消耗 60 碎片淬鍊 +1 星輝"
              className="px-2 py-1 rounded-full border border-emerald-400/60 bg-emerald-500/20 hover:bg-emerald-500/35 disabled:opacity-40 text-emerald-100 text-[10px] citadel-sans font-bold cursor-pointer transition"
            >
              +1 星輝 (60✦)
            </button>
          )}
        </div>
      </div>

      {/* 9 格星輝能量槽 */}
      <div className="grid grid-cols-9 gap-1" aria-label={`目前星輝 ${starlight} 點`}>
        {Array.from({ length: 9 }).map((_, idx) => {
          const lit = idx < starlight;
          return (
            <div
              key={idx}
              className={`h-2 rounded-full transition-all duration-300 ${
                lit
                  ? 'bg-gradient-to-r from-cyan-300 to-amber-300 shadow-[0_0_8px_rgba(34,211,238,0.7)]'
                  : 'bg-white/15'
              }`}
            />
          );
        })}
      </div>

      {/* 召喚按鈕 */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={starlight < 1}
          onClick={() => onSummon(1)}
          className="min-h-[38px] px-2.5 py-2 rounded-xl border border-cyan-400/60 bg-cyan-500/20 hover:bg-cyan-500/35 disabled:opacity-40 text-cyan-100 text-[11px] citadel-sans font-bold cursor-pointer transition"
        >
          ✨ 單次召喚 (1 星輝)
        </button>
        <button
          type="button"
          disabled={starlight < 3}
          onClick={() => onSummon(3)}
          className="min-h-[38px] px-2.5 py-2 rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-500/30 to-cyan-500/30 hover:from-amber-500/45 hover:to-cyan-500/45 disabled:opacity-40 text-amber-100 text-[11px] citadel-sans font-bold cursor-pointer transition"
        >
          🌟 三連儀式 (3 星輝·保底SR+)
        </button>
      </div>

      {/* 本次召喚結果展示（使用 OmniCard_TCG 正典卡框，支援點兩下放大檢視） */}
      {lastSummoned.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-white/15">
          <div className="flex items-center justify-between text-[10px] citadel-sans text-cyan-200/90">
            <span>🎴 本次召喚顯現（點兩下或長按放大卡面）</span>
            <span className="tabular-nums">共 {lastSummoned.length} 張</span>
          </div>
          <div
            className={`grid gap-3 ${
              lastSummoned.length === 1
                ? 'grid-cols-1 max-w-[240px] mx-auto'
                : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {lastSummoned.map((entry, idx) => {
              const { card, isNew, bonusShards } = entry;
              const dossier = getCardDetailedDossier(card);
              const payload = {
                code: card.id,
                name: card.name,
                subtitle: `${dossier.expansionTitle} · ${card.cardType}·${card.subtype}`,
                rarity: card.rarity,
                faction: card.faction,
                artUrl: getCardArtworkUrl(card),
                costBadge: `費用 ${card.manaCost}`,
                statsBadge:
                  card.attack !== null && card.health !== null
                    ? `⚔️ ${card.attack} / 🛡️ ${card.health}`
                    : undefined,
                effectTitle:
                  card.keywords.length > 0 ? `關鍵字：【${card.keywords.join('】【')}】` : '卡牌效果',
                effectDesc: card.rulesText,
                flavorText: card.flavorText,
                tacticalGuide: dossier.tacticalGuide,
                keywordDetails: dossier.keywordDetails,
                era: dossier.era,
                archiveCode: dossier.archiveCode,
                backgroundLore: dossier.backgroundStory,
                ownedLabel: isNew ? '✨ 新收錄！' : `重複轉化 +${bonusShards} 碎片`,
              };
              return (
                <LongPressZoomCard key={`${card.id}-${idx}`} card={payload}>
                  <OmniCardTcgFrame
                    id={card.id}
                    name={card.name}
                    faction={card.faction}
                    rarity={card.rarity}
                    artUrl={getCardArtworkUrl(card)}
                    manaCost={card.manaCost}
                    attack={card.attack}
                    health={card.health}
                    statusBadge={isNew ? 'NEW' : `+${bonusShards}✦`}
                    owned={isNew}
                    darkSurface
                    compact
                    onClick={() => openCardZoom(payload)}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openCardZoom(payload);
                    }}
                  />
                </LongPressZoomCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
