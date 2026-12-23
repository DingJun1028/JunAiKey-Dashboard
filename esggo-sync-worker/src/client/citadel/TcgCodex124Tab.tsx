import { useEffect, useMemo, useState } from 'react';
import { TCG_MASTER_124, type TcgMasterCard } from '../tcgMaster124';
import { EQUIPPABLE_ARTIFACTS, type ArtifactEquipSlot } from '../tcgRealityCatalog';
import type { RpgAppState } from '../rpgStore';
import { LongPressZoomCard } from './CardZoomLightbox';

const EXPANSIONS = ['ALL', 'DC01', 'DC02', 'DC03', 'DC04', 'DC05', 'NS01', 'EG01', 'TK01', 'OM01'] as const;
const RARITIES = ['ALL', 'SEC', 'UR', 'SSR', 'SR', 'R', 'C'] as const;

interface TcgCodex124TabProps {
  readonly state: RpgAppState;
  readonly onEquipArtifact: (slot: ArtifactEquipSlot, artifactId: string | null) => void;
  readonly onUnlockAndEquipArtifact: (artifactId: string) => void;
}

export function TcgCodex124Tab({
  state,
  onEquipArtifact,
  onUnlockAndEquipArtifact,
}: TcgCodex124TabProps) {
  const [expansion, setExpansion] = useState<(typeof EXPANSIONS)[number]>('ALL');
  const [rarityFilter, setRarityFilter] = useState<(typeof RARITIES)[number]>('ALL');
  const [query, setQuery] = useState('');
  const [inspectedCard, setInspectedCard] = useState<TcgMasterCard | null>(null);

  useEffect(() => {
    if (!inspectedCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setInspectedCard(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedCard]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TCG_MASTER_124.filter((c) => {
      if (expansion !== 'ALL' && c.expansion !== expansion) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (!q) return true;
      return `${c.id} ${c.name} ${c.faction} ${c.cardType} ${c.keywords.join(' ')} ${c.rulesText}`
        .toLowerCase()
        .includes(q);
    });
  }, [expansion, rarityFilter, query]);

  const inspectedArtifact = useMemo(
    () => (inspectedCard ? EQUIPPABLE_ARTIFACTS.find((a) => a.id === inspectedCard.id) ?? null : null),
    [inspectedCard]
  );

  return (
    <div className="citadel-fade space-y-3">
      {/* 8 件現實化專屬神器快速裝備庫 */}
      <div className="citadel-panel space-y-2 border-[var(--accent)]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--gold-dark)]">
            ⚔️ v8.0 神器裝備庫（8 件功能改寫武裝）
          </span>
          <span className="text-[10px] citadel-sans text-[var(--accent-dark)] font-bold">
            ✦ {state.shards} 碎片
          </span>
        </div>
        <div className="space-y-1.5">
          {EQUIPPABLE_ARTIFACTS.map((art) => {
            const owned = (state.collection[art.collectionId] ?? 0) > 0;
            const equipped =
              art.slot === 'module'
                ? (state.equipped_artifacts.system_modules ?? []).includes(art.id)
                : state.equipped_artifacts.weapon_id === art.id ||
                  state.equipped_artifacts.relic_id === art.id;
            return (
              <LongPressZoomCard
                key={art.id}
                card={{
                  code: art.id,
                  name: art.name,
                  subtitle: art.slotLabel,
                  rarity: art.rarity,
                  glyph: art.glyph,
                  effectTitle: art.systemEffectTitle,
                  effectDesc: art.systemEffectDesc,
                  flavorText: art.flavorText,
                  ownedLabel: equipped
                    ? '⚡ 已裝備生效'
                    : owned
                      ? '✓ 已擁有（可插上）'
                      : `✦ ${art.unlockCostShards} 碎片`,
                }}
              >
                <div
                  className={`rounded-lg border px-2.5 py-2 flex items-start justify-between gap-2 transition ${
                    equipped
                      ? 'bg-[#e6f7fa] border-[var(--accent)]'
                      : 'bg-[#fffdf7] border-[var(--border-line)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-bold text-[var(--ink)]">
                      {art.glyph} {art.name}{' '}
                      <span className="text-[9.5px] citadel-sans text-[var(--gold-dark)]">
                        [{art.slot === 'weapon' ? '武器' : art.slot === 'module' ? '系統神具' : '寶具'}]
                      </span>
                    </div>
                    <div className="text-[10px] citadel-sans text-[var(--accent-dark)] font-semibold">
                      {art.systemEffectTitle}
                    </div>
                  </div>
                  {equipped ? (
                    <button
                      type="button"
                      onClick={() => onEquipArtifact(art.slot, art.slot === 'module' ? art.id : null)}
                      className="px-2 py-1 rounded-md border border-rose-400/70 bg-rose-50 text-rose-800 text-[10px] citadel-sans font-bold shrink-0 cursor-pointer"
                    >
                      🔌 拔掉
                    </button>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipArtifact(art.slot, art.id)}
                      className="citadel-btn-accent !text-[10px] shrink-0"
                    >
                      ⚡ 裝備
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUnlockAndEquipArtifact(art.id)}
                      className="citadel-btn-primary !w-auto !px-2 !py-1 !text-[10px] shrink-0"
                    >
                      ✦ {art.unlockCostShards}
                    </button>
                  )}
                </div>
              </LongPressZoomCard>
            );
          })}
        </div>
      </div>

      {/* 全 124 張正典圖鑑（五大賽季・稀有度篩選＋長按/點擊 63×88 卡面詳覽） */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="citadel-divider-title !my-0">
            🎴 正典全卡池圖鑑（{filtered.length}/{TCG_MASTER_124.length}）
          </div>
          <span className="text-[10px] citadel-sans text-[var(--ink-muted)]">點擊或長按放大卡面🔍</span>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜尋卡號、卡名、陣營或關鍵字（如 荷米斯、淹沒、拔刀）…"
          className="citadel-input !py-1.5 !text-xs"
        />

        {/* 系列篩選 */}
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {EXPANSIONS.map((exp) => (
            <button
              key={exp}
              type="button"
              onClick={() => setExpansion(exp)}
              className={`px-2 py-1 rounded-lg text-[10px] citadel-sans font-bold shrink-0 cursor-pointer transition ${
                expansion === exp
                  ? 'bg-[#2a241c] text-[#ebd49a]'
                  : 'bg-[#fffdf7] border border-[var(--border-line)] text-[var(--ink-muted)]'
              }`}
            >
              {exp === 'ALL' ? '全部 124' : exp}
            </button>
          ))}
        </div>

        {/* 稀有度篩選 */}
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {RARITIES.map((rar) => (
            <button
              key={rar}
              type="button"
              onClick={() => setRarityFilter(rar)}
              className={`px-2 py-0.5 rounded-full text-[9.5px] citadel-sans font-bold shrink-0 cursor-pointer border transition ${
                rarityFilter === rar
                  ? 'bg-[var(--accent)] text-white border-[var(--accent-dark)]'
                  : 'bg-[#fffdf7] border-[var(--border-line)] text-[var(--ink-muted)]'
              }`}
            >
              {rar === 'ALL' ? '全稀有度' : rar}
            </button>
          ))}
        </div>

        <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-0.5">
          {filtered.map((card) => (
            <LongPressZoomCard
              key={card.id}
              card={{
                code: card.id,
                name: card.name,
                subtitle: `${card.expansion} · ${card.cardType}`,
                rarity: card.rarity,
                faction: card.faction,
                costBadge: `費用 ${card.manaCost}`,
                statsBadge:
                  card.attack !== null && card.health !== null
                    ? `⚔️ ${card.attack} / 🛡️ ${card.health}`
                    : undefined,
                effectTitle: card.keywords.length > 0 ? `關鍵字：【${card.keywords.join('】【')}】` : undefined,
                effectDesc: card.rulesText,
                flavorText: card.flavorText,
              }}
            >
              <button
                type="button"
                onClick={() => setInspectedCard(card)}
                className={`citadel-panel tcg-foil-card w-full text-left !py-2 space-y-1 border-l-4 rarity-${card.rarity} cursor-pointer`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[var(--ink)] truncate">
                    <span className="text-[10px] font-mono text-[var(--gold-dark)] mr-1">{card.id}</span>
                    {card.name}
                  </div>
                  <span className="text-[9.5px] citadel-sans font-bold px-1.5 py-0.5 rounded bg-[#f0e6d2] text-[var(--ink)] shrink-0">
                    {card.rarity} · 費{card.manaCost}
                    {card.attack !== null && card.health !== null ? ` · ${card.attack}/${card.health}` : ''}
                  </span>
                </div>
                <div className="text-[10px] citadel-sans text-[var(--accent-dark)]">
                  {card.faction} · {card.cardType}
                  {card.keywords.length > 0 ? ` · 【${card.keywords.join('】【')}】` : ''}
                </div>
                <p className="text-[10.5px] citadel-sans text-[var(--ink)] leading-snug line-clamp-2">
                  {card.rulesText}
                </p>
              </button>
            </LongPressZoomCard>
          ))}
        </div>
      </div>

      {/* 63×88 新藝術全息卡面詳覽彈窗 */}
      {inspectedCard && (
        <div
          className="fixed inset-0 z-[136] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 citadel-fade"
          onClick={() => setInspectedCard(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`卡牌詳情 ${inspectedCard.name}`}
        >
          <div
            className={`w-full max-w-[360px] rounded-[22px] border-2 bg-gradient-to-b from-[#fbf7ec] via-[#f4ead4] to-[#e9d8b3] p-4 shadow-2xl space-y-3 rarity-${inspectedCard.rarity}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-line)] pb-2">
              <span className="text-[10px] font-mono font-bold text-[var(--gold-dark)]">
                {inspectedCard.id} · {inspectedCard.expansion}
              </span>
              <span className="text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full bg-[#2a241c] text-[#ebd49a]">
                {inspectedCard.rarity} · 費用 {inspectedCard.manaCost}
              </span>
            </div>

            <div className="text-center space-y-1">
              <div className="text-[11px] citadel-sans font-bold text-[var(--accent-dark)]">
                {inspectedCard.faction} · {inspectedCard.cardType}
              </div>
              <h3 className="text-lg font-bold text-[#2a241c] leading-snug">{inspectedCard.name}</h3>
              {inspectedCard.attack !== null && inspectedCard.health !== null && (
                <div className="inline-flex items-center gap-3 px-3 py-0.5 rounded-full bg-[#fffdf7] border border-[var(--gold)] text-xs font-bold citadel-sans text-[#2a241c]">
                  <span>⚔️ 攻 {inspectedCard.attack}</span>
                  <span>🛡️ 血 {inspectedCard.health}</span>
                </div>
              )}
            </div>

            {inspectedCard.keywords.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1">
                {inspectedCard.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-0.5 rounded-full text-[10px] citadel-sans font-bold bg-[rgba(0,168,198,0.12)] text-[var(--accent-dark)] border border-[var(--accent)]/40"
                  >
                    【{kw}】
                  </span>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-[var(--gold)] bg-[#fffdf7] p-3 space-y-2">
              <p className="text-xs citadel-sans text-[#2a241c] leading-relaxed">
                {inspectedCard.rulesText}
              </p>
              <p className="text-[11px] italic text-[var(--ink-muted)] border-t border-[var(--border-line)] pt-2">
                「{inspectedCard.flavorText}」
              </p>
            </div>

            {inspectedArtifact && (
              <div className="rounded-xl border border-[var(--accent)] bg-[#e6f7fa] p-2.5 space-y-1.5">
                <div className="text-[11px] font-bold text-[var(--accent-dark)]">
                  ⚔️ 現實化神器效果：{inspectedArtifact.systemEffectTitle}
                </div>
                <p className="text-[10.5px] citadel-sans text-[#2a241c]">
                  {inspectedArtifact.systemEffectDesc}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const owned = (state.collection[inspectedArtifact.collectionId] ?? 0) > 0;
                    if (owned) {
                      onEquipArtifact(inspectedArtifact.slot, inspectedArtifact.id);
                    } else {
                      onUnlockAndEquipArtifact(inspectedArtifact.id);
                    }
                    setInspectedCard(null);
                  }}
                  className="citadel-btn-primary !py-1.5 !text-xs"
                >
                  {(state.collection[inspectedArtifact.collectionId] ?? 0) > 0
                    ? `立即裝備至${inspectedArtifact.slot === 'weapon' ? '武器槽' : '寶具槽'}`
                    : `消耗 ✦ ${inspectedArtifact.unlockCostShards} 碎片兌換並裝備`}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setInspectedCard(null)}
              className="citadel-btn-ghost w-full !py-2 !text-xs font-bold"
            >
              關閉卡面詳覽 (Esc)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
