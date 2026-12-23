import { useEffect, useMemo, useState } from 'react';
import {
  DEVOTION_TIER_COSTS,
  getDevotionTierInfo,
  getHeroFactionById,
  HERO_FACTIONS,
  HERO_STAT_META,
  type AllyFactionId,
  type HeroFactionId,
  type HeroStarNodeDef,
} from '../heroStarChartCatalog';
import {
  computeActiveStarChartBonuses,
  computeStoryEpisodesStatus,
} from '../heroStarChartEngine';
import type { RpgAppState } from '../rpgStore';

type StarChartViewMode = 'branch' | 'overview' | 'story';

interface PatronStarChartModalProps {
  readonly open: boolean;
  readonly state: RpgAppState;
  readonly onOfferToDeity: (factionId: HeroFactionId) => void;
  readonly onForgeOrRaiseBanner: (allyId: AllyFactionId) => void;
  readonly onUnlockHeroNode: (nodeId: string) => void;
  readonly onClose: () => void;
}

export function PatronStarChartModal({
  open,
  state,
  onOfferToDeity,
  onForgeOrRaiseBanner,
  onUnlockHeroNode,
  onClose,
}: PatronStarChartModalProps) {
  const [viewingFactionId, setViewingFactionId] = useState<HeroFactionId>('radiant');
  const [branchIdx, setBranchIdx] = useState<1 | 2 | 3>(1);
  const [viewMode, setViewMode] = useState<StarChartViewMode>('branch');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('radiant-b1-n1');

  const faction = useMemo(() => getHeroFactionById(viewingFactionId), [viewingFactionId]);
  const branch = useMemo(
    () => faction.branches.find((b) => b.index === branchIdx) ?? faction.branches[0],
    [faction, branchIdx]
  );

  // 切換陣營或系別時自動聚焦第一個可解鎖或第一個節點
  useEffect(() => {
    const firstLock = branch.nodes.find((n) => !state.unlockedHeroStarNodes.includes(n.id));
    setSelectedNodeId((firstLock ?? branch.nodes[0])!.id);
  }, [faction.id, branch.index]);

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

  const bonuses = useMemo(
    () => computeActiveStarChartBonuses(state),
    [state.unlockedHeroStarNodes, state.alliedBannerFactionId]
  );
  const storyEpisodes = useMemo(
    () => computeStoryEpisodesStatus(state),
    [state.bloodOathFactions, state.unlockedHeroStarNodes]
  );

  if (!open) return null;

  const unlockedSet = new Set(state.unlockedHeroStarNodes);
  const selectedNode: HeroStarNodeDef =
    branch.nodes.find((n) => n.id === selectedNodeId) ?? branch.nodes[0]!;

  const curDevotionTier = state.deityDevotion[faction.id] ?? 1;
  const curDevotionInfo = getDevotionTierInfo(curDevotionTier);
  const nextDevotionInfo =
    curDevotionTier < 4
      ? DEVOTION_TIER_COSTS.find((d) => d.tier === curDevotionTier + 1) ?? null
      : null;

  const isAllySworn =
    faction.isPlayerMain || state.bloodOathFactions.includes(faction.id as AllyFactionId);
  const isCurrentBanner =
    !faction.isPlayerMain && state.alliedBannerFactionId === faction.id;

  const activeAllyFaction = state.alliedBannerFactionId
    ? getHeroFactionById(state.alliedBannerFactionId)
    : null;

  const nodeUnlocked = unlockedSet.has(selectedNode.id);
  const prereqMet =
    !selectedNode.requiresNodeId || unlockedSet.has(selectedNode.requiresNodeId);
  const devotionMet = curDevotionTier >= selectedNode.requiredDevotionTier;
  const statMeta = HERO_STAT_META[selectedNode.requiredStatKey];
  const curStatVal = state.heroStats?.[selectedNode.requiredStatKey] ?? 10;
  const statMet = curStatVal >= selectedNode.requiredStatValue;
  const canAffordStarShards = state.starChartShards >= selectedNode.unlockCostStarShards;
  const canUnlockNode =
    !nodeUnlocked && isAllySworn && devotionMet && statMet && prereqMet && canAffordStarShards;

  const factionUnlockedCount = faction.allNodes.filter((n) => unlockedSet.has(n.id)).length;
  const unlockedStoryCount = storyEpisodes.filter((e) => e.unlocked).length;

  return (
    <div
      className="fixed inset-0 z-[139] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-3 citadel-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="四大神域五大陣營英雄星盤"
    >
      <div
        className="w-full max-w-[540px] max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-[var(--gold)] bg-[#f6f0e2] p-3.5 sm:p-4 shadow-2xl space-y-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 頂部標題與雙碎片餘額 */}
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border-line)] pb-2">
          <div className="min-w-0">
            <div className="text-[9.5px] tracking-[2px] citadel-sans font-bold text-[var(--accent-dark)]">
              PANTHEON ASTROLABE · 4 神域 5 陣營 × 60 技能星盤
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#2a241c] leading-snug">
              🌌 英雄星盤・主神供養與血誓同盟殿堂
            </h2>
          </div>
          <button type="button" onClick={onClose} className="citadel-btn-ghost shrink-0" aria-label="關閉星盤">
            ✕
          </button>
        </div>

        {/* 玩家本尊（荷米斯）× 萬能精靈血誓盟軍化身 雙星盤疊加橫幅 */}
        <div className="rounded-xl border border-[var(--gold)] bg-gradient-to-r from-[#fffdf7] via-[#f9f3e3] to-[#e9f7fa] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between flex-wrap gap-1.5 text-[10.5px] citadel-sans font-bold">
            <div className="flex items-center flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-900 border border-cyan-500">
                🗝️ 本命：荷米斯 ({bonuses.hermesUnlockedCount}/60)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-900 border border-rose-400">
                {activeAllyFaction
                  ? `🚩 同盟化身：${activeAllyFaction.glyph} ${activeAllyFaction.shortName} (${bonuses.allyUnlockedCount}/60)`
                  : '🚩 尚未締結盟軍血誓'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 tabular-nums">
              <span
                className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-500"
                title="萬能元素碎片：經驗成長自動獲得，交給萬能精靈供養主神＆締結血誓"
              >
                ✨ 元素碎片 {state.omniElementShards}
              </span>
              <span
                className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-500"
                title="星盤碎片：遊戲中獲得，用於點亮解鎖 60 技能星盤節點"
              >
                🌠 星盤碎片 {state.starChartShards}
              </span>
            </div>
          </div>
          {/* 主角五大任務素質條（STR/VIT/INT/WIS/LUK 依完成任務種類成長，解鎖對應星盤） */}
          <div className="flex items-center flex-wrap gap-1 text-[9.5px] citadel-sans">
            <span className="font-bold text-[var(--accent-dark)]">主角素質：</span>
            {(['str', 'vit', 'int', 'wis', 'luk'] as const).map((k) => {
              const m = HERO_STAT_META[k];
              return (
                <span
                  key={k}
                  title={m.taskSourceHint}
                  className="px-1.5 py-0.5 rounded-full bg-white border border-[var(--border-line)] font-bold tabular-nums"
                  style={{ color: m.color }}
                >
                  {m.glyph} {m.code} {m.name} {state.heroStats?.[k] ?? 10}
                </span>
              );
            })}
          </div>
          <div className="flex items-center flex-wrap gap-1 text-[9.5px] citadel-sans text-[#2a241c]">
            <span className="font-bold text-[var(--gold-dark)]">雙星盤即時加成：</span>
            <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[var(--border-line)]">
              XP +{bonuses.xpBonusPct}%
            </span>
            {bonuses.focusXpPct > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-400 text-emerald-900 font-bold">
                專注 XP +{bonuses.focusXpPct}%
              </span>
            )}
            <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[var(--border-line)]">
              水晶回復 +{bonuses.crystalRegenPct}%
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[var(--border-line)]">
              碎片 +{bonuses.shardBonusPct}%
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/80 border border-[var(--border-line)]">
              星盤碎片 +{bonuses.starShardBonusPct}%
            </span>
            {bonuses.manaCostReduction > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-300 text-indigo-900 font-bold">
                法力 -{bonuses.manaCostReduction}🔷
              </span>
            )}
            {bonuses.startArmorShred > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-red-50 border border-red-300 text-red-900 font-bold">
                開場破甲 -{bonuses.startArmorShred}
              </span>
            )}
            {bonuses.startFocusShield && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-50 border border-cyan-400 text-cyan-900 font-bold">
                🛡️ 開場專注護盾
              </span>
            )}
          </div>
        </div>

        {/* 四大神域・五大英雄陣營框切換列（100% 對齊 OmniCard_TCG 2026-12-23 定版：主色 hex＋紋樣＋六種框形＋徽記字 光/序/雷/陽/輪） */}
        <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="五大英雄陣營星盤">
          {HERO_FACTIONS.map((f) => {
            const active = f.id === faction.id;
            const sworn = f.isPlayerMain || state.bloodOathFactions.includes(f.id as AllyFactionId);
            const raised = !f.isPlayerMain && state.alliedBannerFactionId === f.id;
            const cnt = f.allNodes.filter((n) => unlockedSet.has(n.id)).length;
            const isDiamond = f.sealShape === 'diamond';
            const sealRadius =
              f.sealShape === 'circle'
                ? '50%'
                : f.sealShape === 'square'
                  ? '3px'
                  : f.sealShape === 'diamond'
                    ? '4px'
                    : f.sealShape === 'shield'
                      ? '5px 5px 14px 14px'
                      : '10px 10px 3px 3px';
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setViewingFactionId(f.id);
                  setBranchIdx(1);
                }}
                style={{
                  backgroundImage: f.frameBg,
                  borderColor: active ? '#F5ECD7' : f.frameBorder,
                  boxShadow: active ? `0 0 0 2px ${f.framePrimaryHex}99` : undefined,
                }}
                className={`rounded-xl border-2 p-1.5 text-center transition cursor-pointer relative text-[#f8f4e8] ${
                  active ? 'scale-[1.02]' : 'opacity-88 hover:opacity-100'
                }`}
              >
                {f.isPlayerMain ? (
                  <span className="absolute -top-1.5 right-1 text-[8px] px-1 rounded bg-emerald-600 text-white font-bold citadel-sans">
                    本尊
                  </span>
                ) : raised ? (
                  <span className="absolute -top-1.5 right-1 text-[8px] px-1 rounded bg-rose-600 text-white font-bold citadel-sans">
                    化身
                  </span>
                ) : sworn ? (
                  <span className="absolute -top-1.5 right-1 text-[8px] px-1 rounded bg-amber-600 text-white font-bold citadel-sans">
                    血誓
                  </span>
                ) : null}
                {/* 正典四重編碼徽記（徽記底 #F7F0DC ＋ 主色框與字 ＋ 拱/方/菱/圓框形） */}
                <div className="mx-auto w-8 h-8 flex items-center justify-center mt-0.5">
                  <div
                    style={{
                      background: f.sealBg,
                      borderColor: f.framePrimaryHex,
                      color: f.framePrimaryHex,
                      borderRadius: sealRadius,
                      transform: isDiamond ? 'rotate(45deg) scale(0.84)' : undefined,
                    }}
                    className="w-7 h-7 flex items-center justify-center text-[13px] font-extrabold shadow-inner border-2"
                  >
                    <span style={{ transform: isDiamond ? 'rotate(-45deg)' : undefined, display: 'inline-block' }}>
                      {f.sealChar}
                    </span>
                  </div>
                </div>
                <div className="text-[9.5px] citadel-sans font-bold text-[#fffdf7] mt-1 truncate">
                  {f.shortName}
                </div>
                <div className="text-[8px] citadel-sans text-[#F5ECD7]/85 truncate">
                  {f.realmName.slice(0, 4)}
                </div>
                <div className="text-[8.5px] citadel-sans font-bold tabular-nums text-[#fef08a]">
                  {cnt}/60
                </div>
              </button>
            );
          })}
        </div>

        {/* 當前檢視陣營卡片：OmniCard_TCG 正典英雄陣營框 ＋ 主神供養 ＋ 血誓同盟陣營旗操作 */}
        <div
          className="rounded-xl border-2 p-2.5 space-y-2 text-[#f8f4e8]"
          style={{ backgroundImage: faction.frameBg, borderColor: faction.frameBorder }}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              {(() => {
                const isDiamond = faction.sealShape === 'diamond';
                const bigRadius =
                  faction.sealShape === 'circle'
                    ? '50%'
                    : faction.sealShape === 'square'
                      ? '4px'
                      : faction.sealShape === 'diamond'
                        ? '5px'
                        : faction.sealShape === 'shield'
                          ? '7px 7px 18px 18px'
                          : '14px 14px 4px 4px';
                return (
                  <div className="w-11 h-11 shrink-0 flex items-center justify-center">
                    <div
                      style={{
                        background: faction.sealBg,
                        borderColor: faction.framePrimaryHex,
                        color: faction.framePrimaryHex,
                        borderRadius: bigRadius,
                        transform: isDiamond ? 'rotate(45deg) scale(0.84)' : undefined,
                      }}
                      className="w-10 h-10 flex items-center justify-center text-lg font-extrabold border-2 shadow"
                      title={`${faction.factionName} 正典印記「${faction.sealChar}」(${faction.framePrimaryHex})`}
                    >
                      <span style={{ transform: isDiamond ? 'rotate(-45deg)' : undefined, display: 'inline-block' }}>
                        {faction.sealChar}
                      </span>
                    </div>
                  </div>
                );
              })()}
              <div className="min-w-0">
                <div className="text-[10px] citadel-sans font-bold text-[#F5ECD7]/90">
                  {faction.heroCode} · {faction.realmName} · {faction.factionName} · {faction.cardCode}
                </div>
                <div className="text-sm font-bold flex items-center flex-wrap gap-1.5 text-[#fef08a]">
                  <span>{faction.glyph} {faction.heroName}</span>
                  <span className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded-full bg-black/35 border border-amber-300/60 text-amber-100">
                    {faction.roleTag} · {faction.cardStats}
                  </span>
                  <span className="text-[9.5px] citadel-sans px-1.5 py-0.5 rounded-full bg-black/30 border border-white/30 text-white/90">
                    信物：{faction.relicToken}
                  </span>
                </div>
                <div className="text-[10.5px] citadel-sans text-white/90 mt-0.5 leading-snug">
                  <strong className="text-[#fde68a]">固有神力【{faction.innatePassiveTitle}】：</strong>
                  {faction.innatePassiveDesc}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full bg-black/40 border border-amber-300/70 text-[#fef08a]">
                供養 Lv.{curDevotionTier}/4
              </div>
              <div className="text-[9px] citadel-sans text-white/80 mt-0.5">
                已點亮 {factionUnlockedCount}/60
              </div>
            </div>
          </div>

          {/* 供養按鈕 ＋ 血誓同盟陣營旗按鈕 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {nextDevotionInfo ? (
              <button
                type="button"
                disabled={state.omniElementShards < nextDevotionInfo.offerCostElementShards}
                onClick={() => onOfferToDeity(faction.id)}
                className="citadel-btn-primary !py-1.5 !px-2.5 !text-[10.5px] disabled:opacity-45"
              >
                🔥 主神供養 → Lv.{nextDevotionInfo.tier}（耗 ✨{nextDevotionInfo.offerCostElementShards} · 送 🌠+{nextDevotionInfo.rewardStarShards}）
              </button>
            ) : (
              <div className="rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-[10.5px] citadel-sans font-bold text-emerald-800 text-center">
                ✦ 供養滿階・全部 60 星點層級已開放
              </div>
            )}

            {faction.isPlayerMain ? (
              <div className="rounded-lg border border-cyan-500 bg-cyan-50 px-2.5 py-1.5 text-[10.5px] citadel-sans font-bold text-cyan-900 text-center">
                🗝️ 玩家固定本尊・星盤永久生效
              </div>
            ) : isCurrentBanner ? (
              <div className="rounded-lg border border-rose-500 bg-rose-50 px-2.5 py-1.5 text-[10.5px] citadel-sans font-bold text-rose-900 text-center">
                🚩 已高舉【{faction.bannerName}】・精靈化身為此主神
              </div>
            ) : (
              <button
                type="button"
                disabled={!isAllySworn && state.omniElementShards < faction.bloodOathCost}
                onClick={() => onForgeOrRaiseBanner(faction.id as AllyFactionId)}
                className="citadel-btn-accent !py-1.5 !px-2.5 !text-[10.5px] disabled:opacity-45"
              >
                {isAllySworn
                  ? `🚩 切換高舉【${faction.bannerName}】（精靈化身）`
                  : `🩸 締結血誓同盟・化身主神（耗 ✨${faction.bloodOathCost}）`}
              </button>
            )}
          </div>
        </div>

        {/* 視圖切換：三系深潛（每系 20 技能） / 全景 60 星羅盤 / 五幕劇情軌 */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1">
            {faction.branches.map((b) => {
              const bLit = b.nodes.filter((n) => unlockedSet.has(n.id)).length;
              const isCur = viewMode === 'branch' && branchIdx === b.index;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setViewMode('branch');
                    setBranchIdx(b.index);
                  }}
                  className={`px-2 py-1 rounded-lg border text-[10px] citadel-sans font-bold cursor-pointer transition ${
                    isCur
                      ? 'border-[var(--accent-dark)] bg-[var(--accent-dark)] text-white'
                      : 'border-[var(--border-line)] bg-[#fffdf7] text-[#2a241c] hover:border-[var(--gold-dark)]'
                  }`}
                >
                  {b.glyph} {b.name} ({bLit}/20)
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'overview' ? 'branch' : 'overview')}
              className={`px-2 py-1 rounded-lg border text-[10px] citadel-sans font-bold cursor-pointer ${
                viewMode === 'overview'
                  ? 'border-[var(--gold-dark)] bg-[var(--gold)] text-[#2a241c]'
                  : 'border-[var(--border-line)] bg-[#fffdf7] text-[var(--gold-dark)]'
              }`}
            >
              🌐 60星全景
            </button>
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'story' ? 'branch' : 'story')}
              className={`px-2 py-1 rounded-lg border text-[10px] citadel-sans font-bold cursor-pointer ${
                viewMode === 'story'
                  ? 'border-[var(--gold-dark)] bg-[var(--gold)] text-[#2a241c]'
                  : 'border-[var(--border-line)] bg-[#fffdf7] text-[var(--gold-dark)]'
              }`}
            >
              📖 劇情 ({unlockedStoryCount}/6)
            </button>
          </div>
        </div>

        {/* 模式 A：單系 20 技能互動星座圖（含主動星芒與被動星點） */}
        {viewMode === 'branch' && (
          <>
            <div className="rounded-2xl border-2 border-[#c9a14a] bg-[radial-gradient(circle_at_50%_30%,#1b2638_0%,#0e141f_68%,#080a0f_100%)] p-2 relative overflow-hidden">
              <div className="flex items-center justify-between px-1.5 pb-1 text-[9.5px] citadel-sans text-[#ebd49a]">
                <span>
                  {branch.glyph} {branch.name}（20 技能：5 主動 ⚡ + 15 被動 ✦）
                </span>
                <span className="opacity-85">開放至第 {curDevotionInfo.unlockMaxNode} 階</span>
              </div>
              <svg
                viewBox="0 0 360 218"
                className="w-full h-auto block"
                role="img"
                aria-label={`${faction.heroName} ${branch.name} 20技能星盤`}
              >
                {/* 星座羅盤裝飾環 */}
                <circle cx="180" cy="109" r="96" fill="none" stroke="rgba(235,212,154,0.12)" strokeWidth="1" strokeDasharray="3 4" />
                <circle cx="180" cy="109" r="56" fill="none" stroke="rgba(0,168,198,0.15)" strokeWidth="1" />

                {/* 1 -> 20 星座連線 */}
                {branch.nodes.slice(0, -1).map((a, i) => {
                  const b = branch.nodes[i + 1]!;
                  const lit = unlockedSet.has(a.id) && unlockedSet.has(b.id);
                  const tierLocked = curDevotionTier < b.requiredDevotionTier;
                  return (
                    <line
                      key={`${a.id}-${b.id}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={lit ? '#ebd49a' : tierLocked ? 'rgba(100,116,139,0.22)' : 'rgba(148,163,184,0.45)'}
                      strokeWidth={lit ? 2.2 : 1.2}
                      strokeDasharray={lit ? undefined : '3 3'}
                    />
                  );
                })}

                {/* 20 顆可點擊星點節點 */}
                {branch.nodes.map((node) => {
                  const unlocked = unlockedSet.has(node.id);
                  const selected = node.id === selectedNode.id;
                  const tierLocked = curDevotionTier < node.requiredDevotionTier;
                  const isActive = node.kind === 'active';
                  const r = isActive ? 14 : 10.5;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedNodeId(node.id)}
                      style={{ cursor: 'pointer' }}
                      aria-label={`${node.name}`}
                    >
                      {selected && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r + 5}
                          fill="none"
                          stroke="#fef08a"
                          strokeWidth="1.8"
                        />
                      )}
                      {isActive && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={r + 2.5}
                          fill="none"
                          stroke={unlocked ? '#ebd49a' : 'rgba(235,212,154,0.4)'}
                          strokeWidth="1"
                          strokeDasharray="2 2"
                        />
                      )}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r}
                        fill={
                          unlocked
                            ? branch.accentHex
                            : tierLocked
                              ? '#0f172a'
                              : '#1e293b'
                        }
                        fillOpacity={unlocked ? 0.95 : 0.88}
                        stroke={unlocked ? '#ebd49a' : tierLocked ? '#334155' : '#94a3b8'}
                        strokeWidth={selected ? 2.4 : isActive ? 1.8 : 1.2}
                      />
                      <text
                        x={node.x}
                        y={node.y + (isActive ? 4.5 : 3.5)}
                        textAnchor="middle"
                        fontSize={isActive ? '11.5' : '8.5'}
                        fill={unlocked ? '#fffbeb' : tierLocked ? '#64748b' : '#cbd5e1'}
                        fontWeight="700"
                      >
                        {isActive ? node.glyph : node.nodeIndex}
                      </text>
                      <text
                        x={node.x}
                        y={node.y + r + 10}
                        textAnchor="middle"
                        fontSize="7.5"
                        fontFamily="Noto Sans TC, sans-serif"
                        fontWeight={isActive ? '700' : '500'}
                        fill={unlocked ? '#ebd49a' : tierLocked ? '#64748b' : '#94a3b8'}
                      >
                        {isActive ? `⚡${node.nodeIndex}` : `N${node.nodeIndex}`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* 選定星點詳情與點亮解鎖面板 */}
            <div className="rounded-xl border border-[var(--accent)] bg-[#fffdf7] p-3 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-1.5">
                <div className="text-xs font-bold text-[#2a241c]">
                  {selectedNode.glyph} {branch.name} #{selectedNode.nodeIndex}・{selectedNode.name}
                </div>
                <div className="flex items-center gap-1 text-[9.5px] citadel-sans font-bold">
                  <span
                    className={`px-2 py-0.5 rounded-full border ${
                      selectedNode.kind === 'active'
                        ? 'bg-sky-100 text-sky-900 border-sky-400'
                        : 'bg-purple-50 text-purple-900 border-purple-300'
                    }`}
                  >
                    {selectedNode.kind === 'active'
                      ? `⚡ 主動技 (🔷${selectedNode.active?.manaCost ?? 15})`
                      : '✦ 永久被動'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full border ${
                      statMet
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-400'
                        : 'bg-rose-50 text-rose-900 border-rose-400'
                    }`}
                    title={statMeta.taskSourceHint}
                  >
                    {statMeta.glyph} {statMeta.code} {curStatVal}/{selectedNode.requiredStatValue}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full border ${
                      nodeUnlocked
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-500'
                        : 'bg-indigo-50 text-indigo-900 border-indigo-400'
                    }`}
                  >
                    {nodeUnlocked ? '★ 已點亮' : `🌠 ${selectedNode.unlockCostStarShards} 星盤碎片`}
                  </span>
                </div>
              </div>
              <p className="text-[11.5px] citadel-sans text-[var(--ink)] leading-relaxed">
                {selectedNode.desc}
              </p>

              {nodeUnlocked ? (
                <div className="text-[11px] citadel-sans font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-lg px-2.5 py-1.5 text-center">
                  {selectedNode.kind === 'active'
                    ? `✓ 已點亮！遭遇戰可由萬能精靈扣 ${Math.max(8, (selectedNode.active?.manaCost ?? 15) - bonuses.manaCostReduction)} 🔷 法力施放`
                    : faction.isPlayerMain || isCurrentBanner
                      ? '✓ 已點亮！此星盤被動能力正即時加成於荷米斯（玩家）身上'
                      : `✓ 已點亮！高舉【${faction.bannerName}】即可即時加成於玩家身上`}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canUnlockNode}
                  onClick={() => onUnlockHeroNode(selectedNode.id)}
                  className="citadel-btn-primary !py-2 !text-xs disabled:opacity-50"
                >
                  {!isAllySworn
                    ? `🩸 請先與【${faction.heroName}】締結血誓同盟`
                    : !devotionMet
                      ? `🔥 請先進行主神供養達 Lv.${selectedNode.requiredDevotionTier} 開啟此層星盤`
                      : !statMet
                        ? `🔒 需 ${statMeta.glyph} ${statMeta.code} ${statMeta.name} ${selectedNode.requiredStatValue}（目前 ${curStatVal}）— ${statMeta.taskTypeLabel}提升`
                        : !prereqMet
                          ? `🔒 請先點亮同系第 #${selectedNode.nodeIndex - 1} 顆前置星點`
                          : !canAffordStarShards
                            ? `🌠 星盤碎片不足（需 ${selectedNode.unlockCostStarShards}，目前 ${state.starChartShards}）`
                            : `✨ 消耗 ${selectedNode.unlockCostStarShards} 🌠 星盤碎片點亮【${selectedNode.name}】`}
                </button>
              )}
            </div>
          </>
        )}

        {/* 模式 B：全景 60 技能三臂星象羅盤鳥瞰圖 */}
        {viewMode === 'overview' && (
          <div className="rounded-2xl border-2 border-[#c9a14a] bg-[radial-gradient(circle_at_50%_50%,#1b2638_0%,#0b1019_75%,#06080c_100%)] p-2.5 space-y-1.5">
            <div className="text-[10px] citadel-sans text-[#ebd49a] flex items-center justify-between">
              <span>🌐 {faction.heroName}・三系 60 技能星盤全景（點擊星臂聚焦該系）</span>
              <span className="font-bold">{factionUnlockedCount}/60 點亮</span>
            </div>
            <svg viewBox="0 0 360 260" className="w-full h-auto block" role="img" aria-label="60技能三系星盤全景">
              <circle cx="180" cy="130" r="118" fill="none" stroke="rgba(235,212,154,0.16)" strokeWidth="1" strokeDasharray="3 4" />
              <circle cx="180" cy="130" r="78" fill="none" stroke="rgba(235,212,154,0.12)" strokeWidth="1" />
              <circle cx="180" cy="130" r="38" fill="none" stroke="rgba(0,168,198,0.22)" strokeWidth="1" />
              {/* 中心主神核心 */}
              <circle cx="180" cy="130" r="18" fill={faction.accentHex} stroke="#ebd49a" strokeWidth="2" />
              <text x="180" y="136" textAnchor="middle" fontSize="15">
                {faction.glyph}
              </text>

              {faction.branches.map((b) => (
                <g
                  key={b.id}
                  onClick={() => {
                    setBranchIdx(b.index);
                    setViewMode('branch');
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {b.nodes.slice(0, -1).map((a, i) => {
                    const next = b.nodes[i + 1]!;
                    const lit = unlockedSet.has(a.id) && unlockedSet.has(next.id);
                    return (
                      <line
                        key={`${a.id}-${next.id}`}
                        x1={a.overviewX}
                        y1={a.overviewY}
                        x2={next.overviewX}
                        y2={next.overviewY}
                        stroke={lit ? '#ebd49a' : b.accentHex}
                        strokeOpacity={lit ? 0.95 : 0.35}
                        strokeWidth={lit ? 2 : 1}
                      />
                    );
                  })}
                  {b.nodes.map((n) => {
                    const lit = unlockedSet.has(n.id);
                    const isAct = n.kind === 'active';
                    return (
                      <circle
                        key={n.id}
                        cx={n.overviewX}
                        cy={n.overviewY}
                        r={isAct ? 5.2 : 3.2}
                        fill={lit ? '#fef08a' : b.accentHex}
                        fillOpacity={lit ? 1 : 0.45}
                        stroke={lit ? '#ffffff' : 'rgba(235,212,154,0.5)'}
                        strokeWidth={isAct ? 1.2 : 0.6}
                      />
                    );
                  })}
                </g>
              ))}
            </svg>
          </div>
        )}

        {/* 模式 C：《維度信使》五幕史詩劇情進度軌（對齊影片《第三回合的無聲簽收》） */}
        {viewMode === 'story' && (
          <div className="space-y-1.5">
            <div className="text-[10.5px] citadel-sans font-bold text-[var(--gold-dark)] px-1">
              📖 《萬能卡牌・維度信使》影片劇情發展軌（締結四大盟軍血誓推進史詩終章）
            </div>
            {storyEpisodes.map((ep) => (
              <div
                key={ep.code}
                className={`rounded-xl border p-2.5 transition ${
                  ep.unlocked
                    ? 'border-[var(--gold)] bg-[#fffdf7]'
                    : 'border-dashed border-[var(--border-line)] bg-[#ece2cc]/65 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#2a241c]">
                    {ep.unlocked ? '✨ ' : '🔒 '}
                    {ep.code} · {ep.title}
                  </div>
                  <span className="text-[9px] citadel-sans font-bold px-1.5 py-0.5 rounded-full bg-amber-50 border border-amber-400 text-amber-900 shrink-0">
                    {ep.realmName}
                  </span>
                </div>
                <p className="text-[10.5px] citadel-sans text-[var(--ink-muted)] mt-1 leading-relaxed">
                  {ep.synopsis}
                </p>
                {!ep.unlocked && (
                  <div className="text-[9.5px] citadel-sans font-bold text-[var(--accent-dark)] mt-1">
                    解鎖條件：{ep.unlockHint}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
