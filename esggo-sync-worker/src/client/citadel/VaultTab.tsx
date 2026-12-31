import { lazy, Suspense, useEffect, useState } from 'react';
import {
  ACHIEVEMENT_DEFS,
  CITADEL_BUILDINGS,
  COLLECTION_CATALOG,
  KEY_SKILLS,
  SEAL_GROUPS,
  type CatalogItem,
  type OmniElementId,
  type OtherworldRuneDef,
  type RuneIntegrationConfig,
  type SealItem,
} from '../rpgCatalog';
import {
  computeBuildingUpgradeCost,
  computeSkillTrainCost,
  resolveWorldview,
  type RpgAppState,
  type StarlightSummonResultItem,
} from '../rpgStore';
import { getCatalogCardArtworkUrl } from '../tcgCardArtwork';
import { formatCanonicalCardRef, getPrimaryFactionFrame } from '../tcgFactionFrames';
import { FactionFrameBadge } from './FactionFrameBadge';
import { OtherworldRunesTab } from './OtherworldRunesTab';
import { OmniSvgIcon } from './OmniIcons';

const TcgCodex124Tab = lazy(() =>
  import('./TcgCodex124Tab').then((m) => ({ default: m.TcgCodex124Tab }))
);

export type VaultSubTab = 'runes' | 'codex' | 'seals' | 'archive' | 'citadel';

interface VaultTabProps {
  readonly state: RpgAppState;
  readonly initialSubTab?: VaultSubTab;
  readonly isLayoutLocked: boolean;
  readonly lastPulled: readonly CatalogItem[];
  readonly lastStarlightSummoned?: readonly StarlightSummonResultItem[];
  readonly onStarlightSummon?: (count: 1 | 3) => void;
  readonly onTransmuteStarlight?: () => void;
  readonly onSelectSeal: (seal: SealItem) => void;
  readonly onPullGacha: () => void;
  readonly onUpgradeBuilding: (code: string) => void;
  readonly onTrainSkill: (code: string) => void;
  readonly onEquipTitle: (title: string) => void;
  readonly onSocketRune: (runeId: string, slotIdx?: number) => void;
  readonly onSocketAllRunes?: () => void;
  readonly onUnsocketRune: (slotIdx: number) => void;
  readonly onInvokeRune: (rune: OtherworldRuneDef) => void;
  readonly onRuneQuickAction?: (rune: OtherworldRuneDef, actionId: string) => void;
  readonly onUpdateRuneConfig?: (runeId: string, patch: Partial<RuneIntegrationConfig>) => void;
  readonly onOpenRuneApp: (rune: OtherworldRuneDef) => void;
  readonly onForgeCustomRune: (payload: {
    appName: string;
    glyph: string;
    launchUrl: string;
    integrationEffect: string;
    actionLabel: string;
    elementId: OmniElementId;
  }) => void;
  readonly onEquipArtifact?: (slot: 'weapon' | 'relic' | 'module', artifactId: string | null) => void;
  readonly onUnlockAndEquipArtifact?: (artifactId: string) => void;
  readonly onShowToast: (msg: string) => void;
}

export function VaultTab({
  state,
  initialSubTab = 'runes',
  isLayoutLocked,
  lastPulled,
  lastStarlightSummoned = [],
  onStarlightSummon,
  onTransmuteStarlight,
  onSelectSeal,
  onPullGacha,
  onUpgradeBuilding,
  onTrainSkill,
  onEquipTitle,
  onSocketRune,
  onSocketAllRunes,
  onUnsocketRune,
  onInvokeRune,
  onRuneQuickAction,
  onUpdateRuneConfig,
  onOpenRuneApp,
  onForgeCustomRune,
  onEquipArtifact,
  onUnlockAndEquipArtifact,
  onShowToast,
}: VaultTabProps) {
  const wv = resolveWorldview(state);
  const [subTab, setSubTab] = useState<VaultSubTab>(initialSubTab);
  const [inspectedCard, setInspectedCard] = useState<CatalogItem | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const ownedUniqueCount = Object.values(state.collection).filter((n) => n > 0).length;
  const socketedCount = state.runeSlots.filter(Boolean).length;

  return (
    <div className="citadel-fade space-y-2">
      {/* 五分頁全面 Icon 化（大空間純 SVG 圖示＋微角標） */}
      <div className="grid grid-cols-5 gap-1" role="tablist" aria-label="聖典寶庫子分頁">
        {(
          [
            { id: 'runes', icon: 'icon-rune-sockets', title: '異界符文系統', badge: String(socketedCount) },
            { id: 'codex', icon: 'icon-ai-card', title: '124 張正典圖鑑與神器', badge: '124' },
            { id: 'seals', icon: 'icon-star-chart', title: '48 枚聖典印記', badge: '48' },
            { id: 'archive', icon: 'icon-tcg-draw', title: '維度檔案庫抽卡', badge: String(ownedUniqueCount) },
            { id: 'citadel', icon: 'icon-idle-domains', title: '主堡建設與稱號', badge: '' },
          ] as const
        ).map((item) => {
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={item.title}
              title={item.title}
              onClick={() => setSubTab(item.id)}
              className={`citadel-tab-btn !py-1.5 !px-1 flex items-center justify-center gap-1 relative ${
                active ? 'active' : ''
              }`}
            >
              <OmniSvgIcon name={item.icon} size={18} filled={active} />
              {item.badge && (
                <span className="text-[9px] citadel-sans font-bold tabular-nums opacity-85">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 0.5. 124 張正典圖鑑 ＋ 8 件現實化神器庫 */}
      {subTab === 'codex' && (
        <Suspense
          fallback={
            <div className="py-10 text-center text-xs citadel-sans text-[var(--ink-muted)] animate-pulse">
              ✦ 正在展開 124 張《維度信使》正典圖鑑…
            </div>
          }
        >
          <TcgCodex124Tab
            state={state}
            lastStarlightSummoned={lastStarlightSummoned}
            onStarlightSummon={onStarlightSummon}
            onTransmuteStarlight={onTransmuteStarlight}
            onEquipArtifact={(slot, id) => onEquipArtifact?.(slot, id)}
            onUnlockAndEquipArtifact={(id) => onUnlockAndEquipArtifact?.(id)}
          />
        </Suspense>
      )}

      {/* 0. 異界符文系統（APP 串接插槽） */}
      {subTab === 'runes' && (
        <OtherworldRunesTab
          state={state}
          isLayoutLocked={isLayoutLocked}
          onSocketRune={onSocketRune}
          onSocketAllRunes={onSocketAllRunes}
          onUnsocketRune={onUnsocketRune}
          onInvokeRune={onInvokeRune}
          onRuneQuickAction={onRuneQuickAction}
          onUpdateRuneConfig={onUpdateRuneConfig}
          onOpenRuneApp={onOpenRuneApp}
          onForgeCustomRune={onForgeCustomRune}
          onShowToast={onShowToast}
        />
      )}

      {/* 1. 48 枚聖典印記庫 */}
      {subTab === 'seals' && (
        <div className="space-y-2">
          <div className="citadel-panel text-center py-2">
            <div className="text-xs font-bold text-[var(--gold-dark)]">
              當前選中印記：{state.seal.glyph} {state.seal.name}
            </div>
            <div className="text-[11px] citadel-sans text-[var(--ink-muted)] mt-0.5">
              點擊任一雙環印記，即刻套用至特急件與主堡日誌
            </div>
          </div>

          {SEAL_GROUPS.map((group) => (
            <div key={group.cat}>
              <div className="citadel-divider-title !my-2">{group.cat}</div>
              <div className="grid grid-cols-4 gap-1.5">
                {group.items.map((item) => {
                  const selected = state.seal.name === item.name;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => onSelectSeal(item)}
                      className={`flex flex-col items-center py-1.5 px-1 rounded-lg border transition cursor-pointer ${
                        selected
                          ? 'bg-[rgba(0,168,198,0.12)] border-[var(--accent)]'
                          : 'border-transparent hover:bg-[rgba(201,161,74,0.12)]'
                      }`}
                    >
                      <div className="citadel-seal-ring mb-1">{item.glyph}</div>
                      <span className="text-[9.5px] citadel-sans text-[var(--ink)]">{item.short}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 2. 維度檔案庫（抽卡台 & 卡牌寶具圖鑑） */}
      {subTab === 'archive' && (
        <div className="space-y-2.5">
          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[13px] font-bold text-[var(--gold-dark)]">🃏 維度檔案庫 · 標準卡包</div>
                <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
                  已收錄 {ownedUniqueCount} / {COLLECTION_CATALOG.length} 種 · 持有 {state.shards} {wv.vocab.shards}
                </div>
              </div>
              <button
                type="button"
                onClick={onPullGacha}
                disabled={state.shards < 100}
                className="citadel-btn-primary !w-auto !px-3 !py-1.5 !text-xs shrink-0"
              >
                抽卡 (100)
              </button>
            </div>
            <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">
              每包 3 張（機率：C/R 65% · SR 22% · SSR 10% · UR/SEC 3%）
            </div>

            {lastPulled.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-line)]">
                <div className="text-[11px] font-bold text-[var(--accent-dark)] mb-1.5">✦ 本次開啟結果（點擊檢視卡面）</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {lastPulled.map((card, idx) => {
                    const primaryFaction = getPrimaryFactionFrame(card.faction);
                    return (
                    <button
                      key={`${card.id}-${idx}`}
                      type="button"
                      onClick={() => setInspectedCard(card)}
                      style={{ borderColor: primaryFaction.color }}
                      className={`tcg-foil-card no-break-inside text-left rounded-xl border-2 bg-[#F5ECD7] overflow-hidden transition cursor-pointer rarity-${card.rarity}`}
                    >
                      <div className="relative h-24 w-full bg-[#1a1510]">
                        <img
                          src={getCatalogCardArtworkUrl(card.id)}
                          alt={card.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-top"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
                        <div className="absolute top-1 left-1 right-1 flex items-center justify-between gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-black/75 text-[#ebd49a] text-[9px] font-bold citadel-sans">
                            {card.rarity}
                          </span>
                          <FactionFrameBadge faction={card.faction} compact />
                        </div>
                      </div>
                      <div className="p-1.5">
                        <div className="text-[10.5px] font-bold text-[var(--ink)] leading-snug break-words">{card.name}</div>
                        <div className="text-[8.5px] citadel-sans text-[var(--ink-muted)] mt-0.5 leading-snug break-words">{card.cardType}</div>
                      </div>
                    </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {inspectedCard && (
            <div
              style={{ ['--faction-primary' as string]: getPrimaryFactionFrame(inspectedCard.faction).color }}
              className={`citadel-panel v3-faction-card-frame !p-0 overflow-hidden rarity-${inspectedCard.rarity}`}
            >
              <div className="relative h-48 w-full bg-[#1a1510]">
                <img
                  src={getCatalogCardArtworkUrl(inspectedCard.id)}
                  alt={inspectedCard.name}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35" />
                <div className="absolute top-2 left-2">
                  <FactionFrameBadge faction={inspectedCard.faction} showLabel />
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedCard(null)}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <div className="text-[10px] citadel-sans font-bold text-[#ebd49a] break-words">
                    [{inspectedCard.rarity}] {formatCanonicalCardRef(inspectedCard.id, inspectedCard.cardType)}
                    {inspectedCard.manaCost != null ? ` · 費用 ${inspectedCard.manaCost}` : ''}
                    {inspectedCard.attack != null ? ` · 攻 ${inspectedCard.attack} / 血 ${inspectedCard.health}` : ''}
                  </div>
                  <div className="text-sm font-bold leading-snug break-words">{inspectedCard.name}</div>
                </div>
              </div>
              <div className="p-3 space-y-1.5 bg-[#FFFDF8]">
                {inspectedCard.rulesText && (
                  <p className="text-[11.5px] citadel-sans text-[var(--ink)] leading-relaxed break-words">{inspectedCard.rulesText}</p>
                )}
                {inspectedCard.productivityBuff && (
                  <p className="text-[11.5px] citadel-sans text-[#006F85] font-bold leading-relaxed break-words">
                    ⚡ 生產力增益：{inspectedCard.productivityBuff}
                  </p>
                )}
                <p className="text-[10.5px] italic text-[var(--ink-muted)] break-words">「{inspectedCard.flavorText}」</p>
              </div>
            </div>
          )}

          <div>
            <div className="citadel-divider-title !my-2">檔案庫圖鑑（四重編碼陣營框・點擊檢視效果）</div>
            <div className="grid grid-cols-2 gap-1.5">
              {COLLECTION_CATALOG.map((item) => {
                const count = state.collection[item.id] ?? 0;
                const owned = count > 0;
                const primaryFaction = getPrimaryFactionFrame(item.faction);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInspectedCard(item)}
                    style={owned ? { borderColor: primaryFaction.color } : undefined}
                    className={`tcg-foil-card no-break-inside flex flex-col text-left rounded-xl border-2 overflow-hidden transition cursor-pointer ${
                      owned
                        ? `bg-[#F5ECD7] rarity-${item.rarity}`
                        : 'bg-[rgba(236,226,204,0.4)] border-[var(--border-line)] opacity-70'
                    }`}
                  >
                    <div className="relative h-24 w-full shrink-0 bg-[#1a1510]">
                      <img
                        src={getCatalogCardArtworkUrl(item.id)}
                        alt={item.name}
                        loading="lazy"
                        className={`w-full h-full object-cover object-top ${owned ? '' : 'grayscale opacity-75'}`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25" />
                      <div className="absolute top-1.5 left-1.5 right-1.5 flex justify-between items-center text-[9.5px] citadel-sans gap-1">
                        <span className="inline-flex items-center gap-1">
                          <FactionFrameBadge faction={item.faction} compact />
                          <strong className="px-1.5 py-0.5 rounded bg-black/75 text-[#ebd49a]">[{item.rarity}]</strong>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold shrink-0 ${
                            owned ? 'bg-[#00362A]/95 text-[#FFF9ED]' : 'bg-black/65 text-slate-300'
                          }`}
                        >
                          {owned ? `x${count}` : '未收錄'}
                        </span>
                      </div>
                    </div>
                    <div className="px-2 py-1.5 flex-1 flex flex-col justify-between gap-0.5 bg-[#FFFDF8]">
                      <div className="text-[11px] font-bold text-[var(--ink)] leading-snug break-words">
                        {item.name}
                      </div>
                      <div className="text-[9.5px] citadel-sans text-[var(--ink-muted)] leading-snug break-words">
                        {item.cardType}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. 主堡擴建、元鑰技能與成就稱號 */}
      {subTab === 'citadel' && (
        <div className="space-y-2.5">
          <div>
            <div className="citadel-divider-title !my-1.5">🏛️ 主堡擴建區（消耗 {wv.vocab.shards} 升級）</div>
            <div className="space-y-1.5">
              {CITADEL_BUILDINGS.map((b) => {
                const lv = state.buildings[b.code] ?? 0;
                const cost = computeBuildingUpgradeCost(b.baseCost, lv);
                return (
                  <div key={b.code} className="citadel-panel flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--ink)]">
                        {b.glyph} {b.name} <span className="text-[var(--accent-dark)]">Lv.{lv}</span>
                      </div>
                      <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">{b.bonusLabel}</div>
                    </div>
                    <button
                      type="button"
                      disabled={state.shards < cost}
                      onClick={() => onUpgradeBuilding(b.code)}
                      className="citadel-btn-accent shrink-0 disabled:opacity-40"
                    >
                      升級 ({cost})
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="citadel-divider-title !my-1.5">⚡ 元鑰技能（動態碎片成長曲線）</div>
            <div className="grid grid-cols-2 gap-1.5">
              {KEY_SKILLS.map((s) => {
                const prog = state.skills[s.code] ?? { level: 1, xp: 0 };
                const skillCost = computeSkillTrainCost(prog.level);
                return (
                  <div key={s.code} className="citadel-panel space-y-1">
                    <div className="flex justify-between items-center text-xs font-bold">
                      <span>{s.glyph} {s.name}</span>
                      <span className="text-[var(--accent-dark)]">Lv.{prog.level}</span>
                    </div>
                    <div className="text-[10px] citadel-sans text-[var(--ink-muted)]">{s.desc}</div>
                    <button
                      type="button"
                      disabled={state.shards < skillCost || prog.level >= 10}
                      onClick={() => onTrainSkill(s.code)}
                      className="citadel-btn-ghost w-full !text-[10.5px] disabled:opacity-40"
                    >
                      {prog.level >= 10 ? '已達滿級' : `鍛鍊 (${skillCost} 碎片)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="citadel-divider-title !my-1.5">
              🏆 聖典成就與稱號（已解鎖 {state.achievements.length}/{ACHIEVEMENT_DEFS.length}）
            </div>
            <div className="space-y-1.5">
              {ACHIEVEMENT_DEFS.map((a) => {
                const unlocked = state.achievements.includes(a.code);
                const equipped = a.rewardTitle && state.equippedTitle === a.rewardTitle;
                return (
                  <div
                    key={a.code}
                    className={`citadel-panel flex items-center justify-between gap-2 ${
                      unlocked ? `rarity-${a.rarity}` : 'opacity-65'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--ink)]">
                        {unlocked ? a.glyph : '🔒'} {a.name}{' '}
                        <span className="text-[10px] text-[var(--gold-dark)]">[{a.rarity}]</span>
                      </div>
                      <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">{a.conditionText}</div>
                      {a.rewardTitle && (
                        <div className="text-[10px] citadel-sans text-[var(--accent-dark)]">
                          獎勵稱號：【{a.rewardTitle}】 · +{a.rewardShards} {wv.vocab.shards}
                        </div>
                      )}
                    </div>
                    {unlocked && a.rewardTitle && (
                      <button
                        type="button"
                        disabled={Boolean(equipped)}
                        onClick={() => onEquipTitle(a.rewardTitle!)}
                        className={equipped ? 'citadel-btn-ghost opacity-60 shrink-0' : 'citadel-btn-accent shrink-0'}
                      >
                        {equipped ? '已配戴' : '配戴稱號'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
