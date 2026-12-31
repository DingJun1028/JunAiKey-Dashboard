import { useEffect, useState } from 'react';
import {
  getStrategyCardById,
  STRATEGY_HAND_CARDS,
} from '../tcgRealityCatalog';
import {
  canCompleteEncounter,
  CRYSTAL_MAX_CAP,
  getCrystalActionCost,
  getEncounterProgress,
  getQuadrantDef,
  MANA_MAX_CAP,
  normalizeQuestQuadrant,
  type ActiveEncounterState,
} from '../tcgRealityEngine';
import { getHeroFactionById } from '../heroStarChartCatalog';
import {
  computeActiveStarChartBonuses,
  getActiveEncounterHeroSkills,
} from '../heroStarChartEngine';
import { buildEncounterTacticalAdvice } from '../omniGennieBrain';
import type { RpgAppState } from '../rpgStore';
import { LongPressZoomCard } from './CardZoomLightbox';

type ActionTab = 'hand' | 'summon' | 'patron';

interface TcgEncounterModalProps {
  readonly state: RpgAppState;
  readonly encounter: ActiveEncounterState;
  readonly onPlayCard: (cardId: string, distractionNote?: string) => void;
  readonly onSummonCard: (
    mode: 'random_strategy' | 'pick_strategy' | 'canon_124' | 'supreme_fusion',
    strategyCardId?: string,
    distractionNote?: string
  ) => void;
  readonly onCastHeroStarSkill: (nodeId: string) => void;
  readonly onOpenStarChart: () => void;
  readonly onClaimQuickDraw: () => void;
  readonly onComplete: () => void;
  readonly onClose: () => void;
}

export function TcgEncounterModal({
  state,
  encounter,
  onPlayCard,
  onSummonCard,
  onCastHeroStarSkill,
  onOpenStarChart,
  onClaimQuickDraw,
  onComplete,
  onClose,
}: TcgEncounterModalProps) {
  const quest = state.quests.find((q) => q.id === encounter.quest_id);
  const [actionTab, setActionTab] = useState<ActionTab>('hand');
  const [showPickStrategy, setShowPickStrategy] = useState(false);
  const [quickDrawSec, setQuickDrawSec] = useState(120);
  const [distractionText, setDistractionText] = useState('');

  useEffect(() => {
    if (!encounter.quick_draw_active || encounter.quick_draw_claimed) return;
    const timer = window.setInterval(() => {
      setQuickDrawSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [encounter.quick_draw_active, encounter.quick_draw_claimed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const enemyCards = encounter.enemy_obstacle_cards?.length
    ? encounter.enemy_obstacle_cards
    : [{ ...encounter.enemy_obstacle_card, uid: 'obs-0' }];
  const progress = getEncounterProgress(encounter);
  const canSignOff = canCompleteEncounter(state);
  const activeAlly = state.alliedBannerFactionId
    ? getHeroFactionById(state.alliedBannerFactionId)
    : null;
  const starBonuses = computeActiveStarChartBonuses(state);
  const heroActiveSkills = getActiveEncounterHeroSkills(state);

  const playHandCost = getCrystalActionCost(state, 'play_hand');
  const encQuadrant = encounter.quadrant ?? normalizeQuestQuadrant(quest?.slotRow);
  const encQuadDef = getQuadrantDef(encQuadrant);
  const isQ3FastMana = playHandCost > 0 && encQuadrant === 'q3' && state.gennieMana >= 1;
  const handCostBadge = playHandCost === 0 ? '0💧免耗' : isQ3FastMana ? '-1💧快清' : `-${playHandCost}💎`;
  const randomSummonCost = getCrystalActionCost(state, 'random_strategy');
  const pickSummonCost = getCrystalActionCost(state, 'pick_strategy');
  const canon124Cost = getCrystalActionCost(state, 'canon_124');
  const supremeCost = getCrystalActionCost(state, 'supreme_fusion');

  const hasDecoyCard =
    state.daily_draw.hand_card_ids.includes('DC01-010') &&
    !state.daily_draw.used_cards.includes('DC01-010');

  return (
    <div
      className="fixed inset-0 z-[135] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 citadel-fade"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="任務動態出牌遭遇戰"
    >
      <div
        className="w-full max-w-[470px] max-h-[90svh] overflow-y-auto rounded-2xl border-2 border-[var(--gold-dark)] bg-[#f6f0e2] p-4 shadow-2xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 頂部標題與雙能量即時條 */}
        <div className="text-center border-b border-[var(--border-line)] pb-2 space-y-1.5">
          <div className="text-[10px] tracking-[2.2px] citadel-sans font-bold text-[var(--accent-dark)]">
            TASK ENCOUNTER · {encounter.difficulty_label}（敵方出 {progress.total} 張牌）
          </div>
          <h2 className="text-base font-bold text-[#2a241c]">
            {quest?.glyph ?? '📜'} {quest?.title ?? '加密特急件'}
          </h2>
          <div className="flex items-center justify-center flex-wrap gap-1 text-[9.5px] citadel-sans font-bold">
            <span
              className="px-2 py-0.5 rounded-full border bg-white/90"
              style={{ borderColor: encQuadDef.borderColor, color: encQuadDef.accentColor }}
            >
              {encQuadDef.glyph} {encQuadDef.code} {encQuadDef.shortName} · {encQuadDef.rewardBadge}
            </span>
            {encounter.q3_noise_pressure && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-500">
                ⚡ Q3 積壓引發訊號雜訊
              </span>
            )}
          </div>
          <div className="flex items-center justify-center flex-wrap gap-1.5 text-[10px] citadel-sans font-bold">
            <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-900 border border-cyan-500 tabular-nums">
              💎 水晶 {state.elementalCrystals}/{CRYSTAL_MAX_CAP}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-900 border border-indigo-400 tabular-nums">
              🔷 法力 {state.gennieMana}/{MANA_MAX_CAP}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full border tabular-nums ${
                progress.isPerfectClear
                  ? 'bg-amber-100 text-amber-900 border-amber-500'
                  : 'bg-[#fffdf7] text-[var(--gold-dark)] border-[var(--gold)]'
              }`}
            >
              {progress.isPerfectClear
                ? '🌟 完美破局 (+20% XP)'
                : `⚔️ 已破除 ${progress.broken}/${progress.total} 張`}
            </span>
          </div>
          {(encounter.focus_shield_active || encounter.anchored_double_reward || encounter.overdrive_1_5x || encounter.bonus_xp > 0) && (
            <div className="flex items-center justify-center flex-wrap gap-1 text-[9.5px] citadel-sans">
              {encounter.focus_shield_active && (
                <span className="px-2 py-0.5 rounded-full bg-[#e0f7fa] text-[#006f85] border border-[#00a8c6] font-bold">
                  🛡️ 專注護盾
                </span>
              )}
              {encounter.anchored_double_reward && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-500 font-bold">
                  ⚓ 2× 星輝＆XP
                </span>
              )}
              {encounter.overdrive_1_5x && (
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 border border-purple-500 font-bold">
                  👑 超維 1.5× 獎勵
                </span>
              )}
              {encounter.bonus_xp > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-500 font-bold">
                  +{encounter.bonus_xp} XP
                </span>
              )}
            </div>
          )}
          {starBonuses.activePassiveSkills && starBonuses.activePassiveSkills.length > 0 && (
            <div className="flex items-center justify-center flex-wrap gap-1 text-[9px] citadel-sans">
              {starBonuses.activePassiveSkills.map((ps) => (
                <span
                  key={ps.id}
                  className="px-1.5 py-0.5 rounded-full bg-[#fefce8] text-[#854d0e] border border-[#fde047] font-semibold"
                  title={ps.desc}
                >
                  ⚡ [{ps.badge}] {ps.name}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 系統依難度打出的敵方阻礙牌組（1～4 張） */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px] citadel-sans font-bold text-[#7f1d1d]">
            <span>🎴 系統出牌（破除 ≥1 張即可簽收，清光享完美破局）</span>
            <span className="text-[var(--gold-dark)]">勝利返還 +{encounter.crystal_refund} 💎</span>
          </div>
          <div className={`grid gap-1.5 ${enemyCards.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {enemyCards.map((obs) => {
              const countered = Boolean(obs.countered_by);
              return (
                <LongPressZoomCard
                  key={obs.uid}
                  card={{
                    code: obs.id.toUpperCase(),
                    name: obs.name,
                    subtitle: obs.is_boss ? '冥界首領阻礙牌' : '敵方心理阻礙牌',
                    rarity: obs.is_boss ? 'BOSS' : 'ENEMY',
                    glyph: obs.glyph,
                    accentColor: obs.is_boss ? '#7e22ce' : '#991b1b',
                    statsBadge: obs.armor_layers > 0 ? `🛡️ 護甲 ×${obs.armor_layers}` : undefined,
                    effectTitle: countered ? '✅ 已被策略破除' : '⚠️ 敵方阻力效果',
                    effectDesc: countered && obs.counter_effect ? obs.counter_effect : obs.effect,
                  }}
                >
                  <div
                    className={`no-break-inside rounded-xl border-2 p-2.5 transition ${
                      countered
                        ? 'border-[#16a34a] bg-gradient-to-br from-[#142a1e] to-[#0d1f15] text-[#f0fdf4]'
                        : obs.is_boss
                          ? 'border-[#a855f7] bg-gradient-to-br from-[#2e1065] to-[#1a102b] text-[#f6f0e2]'
                          : 'border-[#991b1b] bg-gradient-to-br from-[#27222f] to-[#1a1621] text-[#f6f0e2]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div
                        className={`text-[11px] font-bold leading-snug break-words ${
                          countered ? 'text-[#86efac]' : obs.is_boss ? 'text-[#e9d5ff]' : 'text-[#fca5a5]'
                        }`}
                      >
                        {countered ? '✅ ' : obs.is_boss ? '👑 ' : ''}
                        {obs.glyph} {obs.name}
                      </div>
                      {obs.armor_layers > 0 && !countered && (
                        <span className="text-[9px] citadel-sans px-1.5 py-0.5 rounded-full bg-red-900/70 text-red-200 border border-red-400/50 shrink-0">
                          🛡️×{obs.armor_layers}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] citadel-sans mt-1 leading-relaxed break-words opacity-90">
                      {countered && obs.counter_effect ? obs.counter_effect : obs.effect}
                    </p>
                  </div>
                </LongPressZoomCard>
              );
            })}
          </div>
        </div>

        {/* 本場已召喚援軍與施放主神技能紀錄 */}
        {encounter.summoned_allies.length > 0 && (
          <div className="rounded-xl border border-[var(--gold)] bg-[#fffdf7] px-2.5 py-1.5 space-y-1">
            <div className="text-[10px] citadel-sans font-bold text-[var(--gold-dark)]">
              ✨ 本場進場援軍與精靈施法（{encounter.summoned_allies.length}）
            </div>
            <div className="flex flex-wrap gap-1">
              {encounter.summoned_allies.map((a, idx) => (
                <span
                  key={`${a.id}-${idx}`}
                  className={`text-[9.5px] citadel-sans font-bold px-2 py-0.5 rounded-full border ${
                    a.source === 'patron_skill'
                      ? 'bg-indigo-50 text-indigo-900 border-indigo-400'
                      : 'bg-amber-50 text-amber-900 border-amber-500'
                  }`}
                  title={a.note}
                >
                  {a.glyph} {a.name} [{a.rarity}]
                </span>
              ))}
            </div>
          </div>
        )}

        {/* TK01-007 / 天叢雲 120 秒極速拔刀儀 */}
        {encounter.quick_draw_active && (
          <div className="rounded-xl border border-[var(--gold-dark)] bg-[#fffdf7] p-2.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[var(--gold-dark)]">⚔️ 劍氣拔刀 · 2 分鐘極速啟動</div>
              <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
                打開檔案或寫下第一句即算拔刀成功！
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-base font-bold tabular-nums text-[var(--accent-dark)]">
                {String(Math.floor(quickDrawSec / 60)).padStart(2, '0')}:
                {String(quickDrawSec % 60).padStart(2, '0')}
              </span>
              <button
                type="button"
                disabled={encounter.quick_draw_claimed}
                onClick={onClaimQuickDraw}
                className="citadel-btn-accent !py-1.5 !px-2.5 !text-[10.5px] disabled:opacity-50"
              >
                {encounter.quick_draw_claimed ? '✓ 已拔刀' : '拔刀 +15XP'}
              </button>
            </div>
          </div>
        )}

        {/* ✨ 萬能精靈即時破局策略提示（全盤分析剩餘敵牌／手牌／雙能量／雙星盤主動技） */}
        {(() => {
          const tip = buildEncounterTacticalAdvice(state);
          if (!tip) return null;
          return (
            <div className="rounded-xl border border-[var(--accent)] bg-gradient-to-r from-[#ecfeff] to-[#fffdf7] px-2.5 py-1.5 text-[10.5px] citadel-sans text-[#0f3d4c] leading-snug">
              <strong className="text-[var(--accent-dark)]">✨ 精靈破局提示：</strong>
              {tip}
            </div>
          );
        })()}

        {/* 三模式雙能量戰術切換列：手牌出牌(扣💎) / 水晶召喚(扣💎) / 主神星盤技能(扣🔷) */}
        <div className="grid grid-cols-3 gap-1" role="tablist" aria-label="遭遇戰反制方式">
          <button
            type="button"
            role="tab"
            aria-selected={actionTab === 'hand'}
            onClick={() => setActionTab('hand')}
            className={`citadel-tab-btn !py-1.5 !text-[10.5px] ${actionTab === 'hand' ? 'active' : ''}`}
          >
            🃏 手牌 ({handCostBadge})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={actionTab === 'summon'}
            onClick={() => setActionTab('summon')}
            className={`citadel-tab-btn !py-1.5 !text-[10.5px] ${actionTab === 'summon' ? 'active' : ''}`}
          >
            💎 水晶召喚卡
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={actionTab === 'patron'}
            onClick={() => setActionTab('patron')}
            className={`citadel-tab-btn !py-1.5 !text-[10.5px] ${actionTab === 'patron' ? 'active' : ''}`}
          >
            {activeAlly?.glyph ?? '🗝️'} 星盤主動技 (🔷)
          </button>
        </div>

        {/* 模式 1：今日策略手牌（出牌扣元素水晶） */}
        {actionTab === 'hand' && (
          <div className="space-y-1.5">
            {hasDecoyCard && (
              <input
                type="text"
                value={distractionText}
                onChange={(e) => setDistractionText(e.target.value)}
                placeholder="🪞 若打出【水星全息殘影】，可先填入突發雜念（選填）"
                className="citadel-input !py-1.5 !text-xs"
              />
            )}
            <div className="space-y-1.5">
              {state.daily_draw.hand_card_ids.map((cid) => {
                const card = getStrategyCardById(cid);
                if (!card) return null;
                const used = state.daily_draw.used_cards.includes(cid);
                const isCounter = enemyCards.some(
                  (e) => !e.countered_by && card.countersObstacleIds.includes(e.id)
                );
                return (
                  <LongPressZoomCard
                    key={cid}
                    card={{
                      code: card.id,
                      name: card.name,
                      subtitle: '策略破局手牌（長按檢視全效）',
                      rarity: card.rarity,
                      glyph: card.glyph,
                      costBadge: `💎 消耗 ${playHandCost} 水晶`,
                      effectTitle: card.realityActionLabel,
                      effectDesc: card.gameEffect,
                      realityPower: card.realityEffectDesc,
                      accentColor: isCounter ? '#00829c' : '#c9a14a',
                    }}
                  >
                    <button
                      type="button"
                      disabled={used || state.elementalCrystals < playHandCost}
                      onClick={() => onPlayCard(cid, cid === 'DC01-010' ? distractionText : undefined)}
                      className={`w-full text-left rounded-xl border p-2.5 transition cursor-pointer ${
                        used || state.elementalCrystals < playHandCost
                          ? 'opacity-45 cursor-not-allowed bg-[#ece2cc] border-[var(--border-line)]'
                          : isCounter
                            ? 'bg-[#fffdf7] border-[var(--accent)] hover:bg-[rgba(0,168,198,0.08)] shadow-sm'
                            : 'bg-[#fffdf7] border-[var(--border-line)] hover:border-[var(--gold-dark)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#2a241c]">
                          {card.glyph} {card.name}
                        </span>
                        <span className="text-[9.5px] citadel-sans font-bold px-1.5 py-0.5 rounded-full bg-cyan-50 text-cyan-900 border border-cyan-400">
                          {used ? '已使用' : `💎 ${playHandCost}${isCounter ? ' · ★克制' : ''}`}
                        </span>
                      </div>
                      <div className="text-[10.5px] citadel-sans text-[var(--gold-dark)] font-semibold mt-0.5">
                        {card.realityActionLabel} — {card.realityEffectDesc}
                      </div>
                    </button>
                  </LongPressZoomCard>
                );
              })}
            </div>
          </div>
        )}

        {/* 模式 2：消耗元素水晶 💎 即時召喚萬能卡牌 */}
        {actionTab === 'summon' && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                disabled={state.elementalCrystals < randomSummonCost}
                onClick={() => onSummonCard('random_strategy', undefined, distractionText)}
                className="rounded-xl border border-[var(--gold-dark)] bg-[#fffdf7] hover:bg-amber-50 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45"
              >
                <div>
                  <div className="text-xs font-bold text-[#2a241c]">⚡ 隨機召喚策略破局卡（破 1 張敵牌）</div>
                  <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
                    立即召喚 1 張現實化策略卡進場並發動降維效果
                  </div>
                </div>
                <span className="px-2 py-1 rounded-lg bg-cyan-600 text-white text-[11px] font-bold citadel-sans shrink-0">
                  💎 {randomSummonCost}
                </span>
              </button>

              <button
                type="button"
                disabled={state.elementalCrystals < canon124Cost}
                onClick={() => onSummonCard('canon_124')}
                className="rounded-xl border border-[var(--accent-dark)] bg-gradient-to-r from-[#fffdf7] to-[#e6f7fa] hover:brightness-95 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45"
              >
                <div>
                  <div className="text-xs font-bold text-[var(--accent-dark)]">
                    🌟 召喚正典 124 卡神域援軍（一次破 2 張敵牌）
                  </div>
                  <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
                    依任務神域降臨正典英雄卡，充能神域同調 +1 與 +15 XP
                  </div>
                </div>
                <span className="px-2 py-1 rounded-lg bg-[var(--accent-dark)] text-white text-[11px] font-bold citadel-sans shrink-0">
                  💎 {canon124Cost}
                </span>
              </button>

              <button
                type="button"
                disabled={state.elementalCrystals < supremeCost}
                onClick={() => onSummonCard('supreme_fusion')}
                className="rounded-xl border-2 border-[#c9a14a] bg-gradient-to-r from-[#fbf4df] to-[#f2dfb0] hover:brightness-95 p-2.5 text-left flex items-center justify-between gap-2 cursor-pointer disabled:opacity-45"
              >
                <div>
                  <div className="text-xs font-bold text-[#7c2d12]">
                    👑 召喚超維傳說／雙神合體（一鍵清全場＋1.5× 獎勵）
                  </div>
                  <div className="text-[10.5px] citadel-sans text-[#5c3d15]">
                    SEC 級傳說降臨，瞬間粉碎全部阻礙與領主壓迫！
                  </div>
                </div>
                <span className="px-2 py-1 rounded-lg bg-[#9b7326] text-white text-[11px] font-bold citadel-sans shrink-0">
                  💎 {supremeCost}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowPickStrategy((v) => !v)}
              className="citadel-btn-ghost w-full !py-1.5 !text-[11px]"
            >
              🎯 {showPickStrategy ? '收合指定召喚策略卡清單' : `指定召喚任意 1 張策略卡（💎 ${pickSummonCost}）▾`}
            </button>

            {showPickStrategy && (
              <div className="grid grid-cols-2 gap-1.5">
                {STRATEGY_HAND_CARDS.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    disabled={state.elementalCrystals < pickSummonCost}
                    onClick={() => onSummonCard('pick_strategy', card.id, distractionText)}
                    className="rounded-lg border border-[var(--border-line)] bg-[#fffdf7] hover:border-[var(--accent)] p-2 text-left cursor-pointer disabled:opacity-45"
                  >
                    <div className="text-[11px] font-bold text-[#2a241c] leading-snug break-words">
                      {card.glyph} {card.name.split('·')[0]}
                    </div>
                    <div className="text-[9.5px] citadel-sans text-[var(--accent-dark)] leading-snug break-words">
                      💎 {pickSummonCost} · {card.realityActionLabel.split('・')[0]}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 模式 3：萬能精靈施放「荷米斯本命星盤 ＋ 血誓盟軍化身星盤」主動技能（扣法力 🔷） */}
        {actionTab === 'patron' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10.5px] citadel-sans bg-[#fffdf7] border border-[var(--gold)] rounded-lg px-2.5 py-1.5">
              <div className="min-w-0">
                <div className="font-bold text-[#2a241c] leading-snug break-words">
                  🗝️ 荷米斯本命
                  {activeAlly
                    ? ` ＋ 🚩 ${activeAlly.glyph} ${activeAlly.shortName}化身`
                    : '（尚未締結盟軍血誓）'}
                </div>
                <div className="text-[9.5px] text-[var(--gold-dark)]">
                  雙星盤被動：XP +{starBonuses.xpBonusPct}% · 法力減耗 -{starBonuses.manaCostReduction}🔷
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenStarChart}
                className="text-[10.5px] font-bold text-[var(--accent-dark)] cursor-pointer hover:underline shrink-0"
              >
                🌌 開 60 技能星盤 ›
              </button>
            </div>

            <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-0.5">
              {heroActiveSkills.map(({ faction, node, effectiveManaCost, isAllyAvatar }) => {
                const enoughMana = state.gennieMana >= effectiveManaCost;
                return (
                  <div
                    key={node.id}
                    className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                      isAllyAvatar
                        ? 'bg-gradient-to-r from-[#fffdf7] to-[#fff1f2] border-rose-300'
                        : 'bg-[#fffdf7] border-[var(--gold)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[9px] citadel-sans font-bold px-1.5 py-0.5 rounded-full ${
                            isAllyAvatar
                              ? 'bg-rose-100 text-rose-900 border border-rose-300'
                              : 'bg-cyan-50 text-cyan-900 border border-cyan-400'
                          }`}
                        >
                          {isAllyAvatar
                            ? `🚩 ${faction.shortName}化身`
                            : '🗝️ 荷米斯本命'}
                        </span>
                        <span className="text-xs font-bold text-[#2a241c]">
                          {node.glyph} #{node.nodeIndex} {node.name}
                        </span>
                      </div>
                      <div className="text-[10px] citadel-sans text-[var(--ink-muted)] leading-snug mt-0.5">
                        {node.desc}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!enoughMana}
                      onClick={() => onCastHeroStarSkill(node.id)}
                      className="citadel-btn-accent !py-1.5 !px-2.5 !text-[10.5px] shrink-0 disabled:opacity-45"
                    >
                      施放 🔷{effectiveManaCost}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 底部結算動作（破 1 張解鎖簽收，清光享完美破局） */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-line)]">
          <button
            type="button"
            disabled={!canSignOff}
            onClick={onComplete}
            className="citadel-btn-primary !py-2.5 !text-xs disabled:opacity-50"
          >
            {!canSignOff
              ? '先破除 1 張敵牌解鎖簽收'
              : progress.isPerfectClear
                ? `🌟 完美破局簽收 (+${encounter.crystal_refund}💎)`
                : `✓ 完成簽收 (+${encounter.crystal_refund}💎)`}
          </button>
          <button type="button" onClick={onClose} className="citadel-btn-ghost !py-2.5 !text-xs font-bold">
            稍後處理
          </button>
        </div>
      </div>
    </div>
  );
}
