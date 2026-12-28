import { useEffect, useMemo, useState } from 'react';
import { TCG_MASTER_124, type TcgMasterCard } from '../tcgMaster124';
import { EQUIPPABLE_ARTIFACTS, type ArtifactEquipSlot } from '../tcgRealityCatalog';
import {
  getCardArtworkUrl,
  getCardDetailedDossier,
  hasDedicatedWebpArt,
  isCardOwnedInCollection,
} from '../tcgCardArtwork';
import { formatCanonicalCardRef, getPrimaryFactionFrame } from '../tcgFactionFrames';
import type { RpgAppState, StarlightSummonResultItem } from '../rpgStore';
import { LongPressZoomCard, openCardZoom, type ZoomableCardPayload } from './CardZoomLightbox';
import { FactionFrameBadge } from './FactionFrameBadge';
import { StarlightSummonGate } from './StarlightSummonGate';

const EXPANSIONS = ['ALL', 'DC01', 'DC02', 'DC03', 'DC04', 'DC05', 'NS01', 'EG01', 'TK01', 'OM01'] as const;
const RARITIES = ['ALL', 'SEC', 'UR', 'SSR', 'SR', 'R', 'C'] as const;
const RARITY_RANK: Readonly<Record<string, number>> = { SEC: 6, UR: 5, SSR: 4, SR: 3, R: 2, C: 1 };

interface TcgCodex124TabProps {
  readonly state: RpgAppState;
  readonly lastStarlightSummoned?: readonly StarlightSummonResultItem[];
  readonly onStarlightSummon?: (count: 1 | 3) => void;
  readonly onTransmuteStarlight?: () => void;
  readonly onEquipArtifact: (slot: ArtifactEquipSlot, artifactId: string | null) => void;
  readonly onUnlockAndEquipArtifact: (artifactId: string) => void;
}

export function TcgCodex124Tab({
  state,
  lastStarlightSummoned = [],
  onStarlightSummon,
  onTransmuteStarlight,
  onEquipArtifact,
  onUnlockAndEquipArtifact,
}: TcgCodex124TabProps) {
  const [expansion, setExpansion] = useState<(typeof EXPANSIONS)[number]>('ALL');
  const [rarityFilter, setRarityFilter] = useState<(typeof RARITIES)[number]>('ALL');
  const [factionFilter, setFactionFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'id' | 'cost_asc' | 'rarity_desc'>('id');
  const [viewMode, setViewMode] = useState<'album' | 'list'>('album');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [inspectedCard, setInspectedCard] = useState<TcgMasterCard | null>(null);

  const factions = useMemo(
    () => ['ALL', ...Array.from(new Set(TCG_MASTER_124.map((c) => c.faction)))],
    []
  );

  const rarityStats = useMemo(
    () =>
      (['SEC', 'UR', 'SSR', 'SR', 'R', 'C'] as const).map((r) => {
        const list = TCG_MASTER_124.filter((c) => c.rarity === r);
        const owned = list.filter((c) => isCardOwnedInCollection(state.collection, c.id)).length;
        return { rarity: r, owned, total: list.length };
      }),
    [state.collection]
  );

  const ownedCount = useMemo(
    () => TCG_MASTER_124.filter((c) => isCardOwnedInCollection(state.collection, c.id)).length,
    [state.collection]
  );

  const toZoomPayload = (card: TcgMasterCard): ZoomableCardPayload => {
    const dossier = getCardDetailedDossier(card);
    const owned = isCardOwnedInCollection(state.collection, card.id);
    return {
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
      effectTitle: card.keywords.length > 0 ? `關鍵字：【${card.keywords.join('】【')}】` : '卡牌效果',
      effectDesc: card.rulesText,
      flavorText: card.flavorText,
      tacticalGuide: dossier.tacticalGuide,
      keywordDetails: dossier.keywordDetails,
      era: dossier.era,
      archiveCode: dossier.archiveCode,
      backgroundLore: dossier.backgroundStory,
      ownedLabel: owned ? '✓ 已收錄於收藏冊' : '尚未收錄',
    };
  };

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
    const list = TCG_MASTER_124.filter((c) => {
      if (expansion !== 'ALL' && c.expansion !== expansion) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (factionFilter !== 'ALL' && c.faction !== factionFilter) return false;
      if (ownedOnly && !isCardOwnedInCollection(state.collection, c.id)) return false;
      if (!q) return true;
      return `${c.id} ${c.name} ${c.faction} ${c.cardType} ${c.keywords.join(' ')} ${c.rulesText}`
        .toLowerCase()
        .includes(q);
    });
    if (sortBy === 'cost_asc') {
      return [...list].sort((a, b) => a.manaCost - b.manaCost || a.id.localeCompare(b.id));
    }
    if (sortBy === 'rarity_desc') {
      return [...list].sort(
        (a, b) => (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0) || a.id.localeCompare(b.id)
      );
    }
    return list;
  }, [expansion, rarityFilter, factionFilter, sortBy, ownedOnly, state.collection, query]);

  const inspectedArtifact = useMemo(
    () => (inspectedCard ? EQUIPPABLE_ARTIFACTS.find((a) => a.id === inspectedCard.id) ?? null : null),
    [inspectedCard]
  );

  const inspectedDossier = useMemo(
    () => (inspectedCard ? getCardDetailedDossier(inspectedCard) : null),
    [inspectedCard]
  );

  const rarityTelemetry = useMemo(() => {
    const ownedCards = TCG_MASTER_124.filter((c) => isCardOwnedInCollection(state.collection, c.id));
    const avgCost =
      ownedCards.length > 0
        ? (ownedCards.reduce((sum, c) => sum + c.manaCost, 0) / ownedCards.length).toFixed(1)
        : '0.0';
    const highRarityOwned = ownedCards.filter((c) => c.rarity === 'SEC' || c.rarity === 'UR' || c.rarity === 'SSR').length;
    return {
      ownedCount: ownedCards.length,
      totalCount: TCG_MASTER_124.length,
      pct: Math.round((ownedCards.length / Math.max(1, TCG_MASTER_124.length)) * 100),
      avgCost,
      highRarityOwned,
    };
  }, [state.collection]);

  return (
    <div className="citadel-fade space-y-3">
      {/* 124 卡牌平衡與收集遙測條 */}
      <div className="citadel-panel !py-2 !px-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px] citadel-sans">
        <span className="font-bold text-[var(--gold-dark)]">
          📊 圖鑑收集率：{rarityTelemetry.ownedCount}/{rarityTelemetry.totalCount}（{rarityTelemetry.pct}%）
        </span>
        <div className="flex items-center gap-2 text-[var(--ink-muted)] tabular-nums">
          <span>高階卡 (SSR+)：{rarityTelemetry.highRarityOwned}</span>
          <span>·</span>
          <span>平均費用：{rarityTelemetry.avgCost} 費</span>
        </div>
      </div>

      {/* 星輝召喚門：消耗星輝抽取 OmniCard_TCG */}
      {onStarlightSummon && (
        <StarlightSummonGate
          starlight={state.starlight}
          shards={state.shards}
          lastSummoned={lastStarlightSummoned}
          onSummon={onStarlightSummon}
          onTransmuteStarlight={onTransmuteStarlight}
        />
      )}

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

      {/* 萬能卡牌收藏冊 & 全 124 張正典圖鑑 */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="citadel-divider-title !my-0">
            📖 萬能卡牌收藏冊（{filtered.length}/{TCG_MASTER_124.length}）
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode('album')}
              className={`px-2 py-1 rounded-lg text-[10px] citadel-sans font-bold cursor-pointer transition ${
                viewMode === 'album'
                  ? 'bg-[#2a241c] text-[#ebd49a]'
                  : 'bg-[#fffdf7] border border-[var(--border-line)] text-[var(--ink-muted)]'
              }`}
            >
              🖼️ 收藏冊縮圖
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-2 py-1 rounded-lg text-[10px] citadel-sans font-bold cursor-pointer transition ${
                viewMode === 'list'
                  ? 'bg-[#2a241c] text-[#ebd49a]'
                  : 'bg-[#fffdf7] border border-[var(--border-line)] text-[var(--ink-muted)]'
              }`}
            >
              📜 條列清單
            </button>
          </div>
        </div>

        {/* 收藏進度條與操作提示 */}
        <div className="rounded-xl border border-[var(--border-line)] bg-[#fffdf7] px-2.5 py-2 space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px] citadel-sans">
            <span className="font-bold text-[var(--ink)]">
              已收錄 {ownedCount} / {TCG_MASTER_124.length} 張（{Math.round((ownedCount / TCG_MASTER_124.length) * 100)}%）
            </span>
            <button
              type="button"
              onClick={() => setOwnedOnly((v) => !v)}
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border cursor-pointer transition ${
                ownedOnly
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
              }`}
            >
              {ownedOnly ? '✓ 僅顯示已收錄' : '顯示全部 124 張'}
            </button>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#e6dcc8] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[var(--accent)] to-[var(--gold)] transition-all duration-300"
              style={{ width: `${Math.max(2, Math.round((ownedCount / TCG_MASTER_124.length) * 100))}%` }}
            />
          </div>
          {/* 6 階稀有度收集率統計列（點擊可快速篩選） */}
          <div className="grid grid-cols-6 gap-1">
            {rarityStats.map((st) => {
              const active = rarityFilter === st.rarity;
              return (
                <button
                  key={st.rarity}
                  type="button"
                  onClick={() => setRarityFilter(active ? 'ALL' : st.rarity)}
                  className={`rounded-md py-1 px-0.5 text-center border text-[9px] citadel-sans cursor-pointer transition ${
                    active
                      ? 'bg-[var(--accent)] text-white border-[var(--accent-dark)]'
                      : 'bg-white border-[var(--border-line)] text-[var(--ink)]'
                  }`}
                >
                  <div className="font-extrabold">{st.rarity}</div>
                  <div className="opacity-80 tabular-nums">{st.owned}/{st.total}</div>
                </button>
              );
            })}
          </div>
          {/* 陣營與排序控制列 */}
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={factionFilter}
              onChange={(e) => setFactionFilter(e.target.value)}
              aria-label="篩選卡牌陣營"
              className="citadel-input !py-1 !text-[10.5px]"
            >
              {factions.map((f) => (
                <option key={f} value={f}>
                  {f === 'ALL' ? '全部陣營' : f}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'id' | 'cost_asc' | 'rarity_desc')}
              aria-label="卡牌排序方式"
              className="citadel-input !py-1 !text-[10.5px]"
            >
              <option value="id">排序：卡號順序</option>
              <option value="cost_asc">排序：費用由低至高</option>
              <option value="rarity_desc">排序：稀有度由高至低</option>
            </select>
          </div>
          <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)]">
            💡 提示：在縮圖上「點兩下」或長按立即放大 63×88 全息卡面；單擊開啟詳細解說與背景資料檔案。
          </div>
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

        {viewMode === 'album' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[430px] overflow-y-auto pr-0.5">
            {filtered.map((card) => {
              const owned = isCardOwnedInCollection(state.collection, card.id);
              const hasRealArt = hasDedicatedWebpArt(card.id);
              const zoomPayload = toZoomPayload(card);
              const primaryFaction = getPrimaryFactionFrame(card.faction);
              return (
                <LongPressZoomCard key={card.id} card={zoomPayload}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setInspectedCard(card)}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openCardZoom(zoomPayload);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setInspectedCard(card);
                      }
                    }}
                    style={owned ? { borderColor: primaryFaction.color } : undefined}
                    className={`group no-break-inside rounded-xl border-2 overflow-hidden bg-[#FFFDF8] transition cursor-pointer shadow-sm hover:shadow-md rarity-${card.rarity} ${
                      owned ? '' : 'border-[var(--border-line)] opacity-85 hover:opacity-100'
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-[#1b1712] overflow-hidden">
                      <img
                        src={getCardArtworkUrl(card)}
                        alt={card.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                      {hasRealArt && (
                        <>
                          <span className="absolute top-1 left-1 inline-flex items-center gap-1">
                            <FactionFrameBadge faction={card.faction} compact />
                            <span className="px-1.5 py-0.5 rounded bg-black/70 text-[#ebd49a] text-[9px] font-mono font-bold">
                              {card.id}
                            </span>
                          </span>
                          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-[#2a241c]/85 text-white text-[9px] citadel-sans font-bold">
                            {card.rarity}
                          </span>
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/65 text-cyan-200 text-[8.5px] citadel-sans font-bold">
                            原畫 · 費{card.manaCost}
                          </span>
                          {owned && (
                            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#00362A]/95 text-[#FFF9ED] text-[8.5px] citadel-sans font-bold">
                              ✓ 已收錄
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    <div className="p-1.5 space-y-1">
                      {!hasRealArt && (
                        <div className="flex items-center justify-between gap-1 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <FactionFrameBadge faction={card.faction} compact />
                            <span className="text-[8.5px] font-mono font-bold text-[#673C2A] bg-[#FFEFD7] px-1 rounded">
                              {card.id}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 text-[8.5px] citadel-sans font-bold">
                            <span className="px-1 rounded bg-[#2a241c] text-[#ebd49a]">{card.rarity}</span>
                            <span className="text-[#006F85]">費{card.manaCost}</span>
                            {owned && (
                              <span className="px-1 rounded bg-[#00362A] text-[#FFF9ED]">✓</span>
                            )}
                          </span>
                        </div>
                      )}
                      <div className="text-[11px] font-bold text-[var(--ink)] leading-snug break-words">{card.name}</div>
                      <div className="flex items-start justify-between gap-1 text-[9.5px] citadel-sans text-[var(--ink-muted)]">
                        <span className="leading-snug break-words">{card.faction}</span>
                        {card.attack !== null && card.health !== null && (
                          <span className="font-bold text-[#006F85] shrink-0">
                            {card.attack}/{card.health}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </LongPressZoomCard>
              );
            })}
          </div>
        ) : (
          <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-0.5">
            {filtered.map((card) => {
              const zoomPayload = toZoomPayload(card);
              const primaryFaction = getPrimaryFactionFrame(card.faction);
              return (
                <LongPressZoomCard key={card.id} card={zoomPayload}>
                  <button
                    type="button"
                    onClick={() => setInspectedCard(card)}
                    onDoubleClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openCardZoom(zoomPayload);
                    }}
                    style={{ borderColor: primaryFaction.color }}
                    className={`citadel-panel tcg-foil-card no-break-inside w-full text-left !py-2 space-y-1 !border-2 rarity-${card.rarity} cursor-pointer flex items-start gap-2.5`}
                  >
                    <img
                      src={getCardArtworkUrl(card)}
                      alt={card.name}
                      loading="lazy"
                      className="w-12 h-12 rounded-lg object-cover object-top border border-[var(--border-line)] shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-[var(--ink)] leading-snug break-words">
                          <span className="text-[10px] font-mono text-[var(--gold-dark)] mr-1">{card.id}</span>
                          {card.name}
                        </div>
                        <span className="text-[9.5px] citadel-sans font-bold px-1.5 py-0.5 rounded bg-[#FFEFD7] text-[#673C2A] border border-[#B8860B]/40 shrink-0">
                          {card.rarity} · 費{card.manaCost}
                          {card.attack !== null && card.health !== null ? ` · ${card.attack}/${card.health}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px] citadel-sans text-[#006F85]">
                        <FactionFrameBadge faction={card.faction} compact />
                        <span>
                          {card.faction} · {card.cardType}
                          {card.keywords.length > 0 ? ` · 【${card.keywords.join('】【')}】` : ''}
                        </span>
                      </div>
                      <p className="text-[10.5px] citadel-sans text-[var(--ink)] leading-relaxed break-words">
                        {card.rulesText}
                      </p>
                    </div>
                  </button>
                </LongPressZoomCard>
              );
            })}
          </div>
        )}
      </div>

      {/* 63×88 V3 四重編碼陣營框全息卡面詳覽彈窗 */}
      {inspectedCard && inspectedDossier && (
        <div
          className="fixed inset-0 z-[136] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 citadel-fade"
          onClick={() => setInspectedCard(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`卡牌詳情 ${inspectedCard.name}`}
        >
          <div
            style={{ ['--faction-primary' as string]: getPrimaryFactionFrame(inspectedCard.faction).color }}
            className={`v3-faction-card-frame w-full max-w-[380px] max-h-[88svh] overflow-y-auto rounded-[22px] p-4 shadow-2xl space-y-3 rarity-${inspectedCard.rarity}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-line)] pb-2 flex-wrap">
              <div className="flex items-center gap-1.5 min-w-0">
                <FactionFrameBadge faction={inspectedCard.faction} showLabel />
              </div>
              <span className="text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full bg-[#00362A] text-[#FFF9ED] shrink-0">
                {inspectedCard.rarity} · 費用 {inspectedCard.manaCost}
              </span>
            </div>

            <div className="text-[10px] font-mono font-bold text-[#673C2A] bg-[#FFEFD7]/90 border border-[#B8860B]/40 rounded-lg px-2 py-1 break-words text-center">
              {formatCanonicalCardRef(`courier:${inspectedCard.id}`, inspectedCard.name)}
            </div>

            <div className="rounded-xl overflow-hidden border-2 border-[#B8860B] bg-[#1b1712] aspect-[4/3]">
              <img
                src={getCardArtworkUrl(inspectedCard)}
                alt={inspectedCard.name}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="text-center space-y-1">
              <div className="text-[11px] citadel-sans font-bold text-[#006F85]">
                {inspectedCard.faction} · {inspectedCard.cardType}·{inspectedCard.subtype}
              </div>
              <h3 className="text-lg font-bold text-[#2a241c] leading-snug break-words">{inspectedCard.name}</h3>
              {inspectedCard.attack !== null && inspectedCard.health !== null && (
                <div className="inline-flex items-center gap-3 px-3 py-0.5 rounded-full bg-[#fffdf7] border border-[#B8860B] text-xs font-bold citadel-sans text-[#2a241c]">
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

            {/* 詳細戰術解說 */}
            <div className="rounded-xl border border-cyan-600/30 bg-cyan-50/80 p-3 space-y-1.5">
              <div className="text-[11px] font-bold text-[#006f85]">📖 卡牌詳細戰術解說</div>
              <p className="text-[11px] citadel-sans text-[#1e293b] leading-relaxed whitespace-pre-line">
                {inspectedDossier.tacticalGuide}
              </p>
              {inspectedDossier.keywordDetails.length > 0 && (
                <div className="pt-1 border-t border-cyan-600/20 space-y-1">
                  {inspectedDossier.keywordDetails.map((item) => (
                    <div key={item.keyword} className="text-[10.5px] citadel-sans text-[#0f172a]">
                      <span className="font-bold text-[#006f85]">【{item.keyword}】</span>
                      {item.desc}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 世界觀背景資料 */}
            <div className="rounded-xl border border-amber-700/30 bg-amber-50/80 p-3 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#7a5a1e]">
                <span>📜 背景資料與典故檔案</span>
                <span className="font-mono text-[9.5px] opacity-80">{inspectedDossier.archiveCode}</span>
              </div>
              <div className="text-[10px] citadel-sans font-semibold text-[#92400e]">
                {inspectedDossier.era} · {inspectedDossier.expansionTitle}
              </div>
              <p className="text-[10.5px] citadel-sans text-[#451a03] leading-relaxed">
                {inspectedDossier.backgroundStory}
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

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const payload = toZoomPayload(inspectedCard);
                  setInspectedCard(null);
                  openCardZoom(payload);
                }}
                className="citadel-btn-accent !py-2 !text-xs font-bold"
              >
                🔍 63×88 全息放大
              </button>
              <button
                type="button"
                onClick={() => setInspectedCard(null)}
                className="citadel-btn-ghost !py-2 !text-xs font-bold"
              >
                關閉 (Esc)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
