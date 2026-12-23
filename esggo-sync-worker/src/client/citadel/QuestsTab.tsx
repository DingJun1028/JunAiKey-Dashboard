import { useRef, useState } from 'react';
import { QUEST_TEMPLATES } from '../rpgCatalog';
import {
  canUseSilverCane,
  detectQuestStarAttr,
  getTodayKey,
  resolveWorldview,
  type RpgAppState,
} from '../rpgStore';
import { HERO_STAT_META, type HeroStatKey } from '../heroStarChartCatalog';
import {
  computeMaatBalance,
  getRowCap,
  isQuestSubmerged,
  normalizeQuestRow,
  QUEST_DOMAINS,
  TACTICAL_BOARD_COLS,
  TACTICAL_BOARD_ROWS,
  type QuestDomain,
  type QuestSlotRow,
} from '../tcgRealityEngine';
import { OmniIconButton, SafeDeleteButton } from './OmniIcons';

interface QuestsTabProps {
  readonly state: RpgAppState;
  readonly onOpenSeals: () => void;
  readonly onCreateQuest: (payload: {
    title: string;
    description: string;
    xp: number;
    steps: string[];
    reminder: boolean;
    calendar: boolean;
    deliverNow: boolean;
    slotRow?: QuestSlotRow;
    domain?: QuestDomain;
    questAttr?: HeroStatKey;
  }) => void;
  readonly onToggleStep: (questId: string, stepId: string) => void;
  readonly onDeliverQuest: (questId: string) => void;
  readonly onEngageQuest?: (questId: string, slotLabel?: string) => void;
  readonly onShiftQuestSlot?: (questId: string, targetRow: QuestSlotRow) => void;
  readonly onRollbackQuest?: (questId: string) => void;
  readonly onSealDelayQuest: (questId: string) => void;
  readonly onUseSilverCane: (questId: string) => void;
  readonly onDeleteQuest: (questId: string) => void;
  readonly onAddHabit: (name: string) => void;
  readonly onCheckinHabit: (habitId: string) => void;
  readonly onDeleteHabit: (habitId: string) => void;
}

export function QuestsTab({
  state,
  onOpenSeals,
  onCreateQuest,
  onToggleStep,
  onDeliverQuest,
  onEngageQuest,
  onShiftQuestSlot,
  onRollbackQuest,
  onSealDelayQuest,
  onUseSilverCane,
  onDeleteQuest,
  onAddHabit,
  onCheckinHabit,
  onDeleteHabit,
}: QuestsTabProps) {
  const wv = resolveWorldview(state);
  const [subTab, setSubTab] = useState<'dispatch' | 'habits'>('dispatch');
  const [composerOpen, setComposerOpen] = useState(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  // 表單狀態
  const [title, setTitle] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [description, setDescription] = useState('');
  const [stepInput, setStepInput] = useState('');
  const [tempSteps, setTempSteps] = useState<string[]>([]);
  const [xp, setXp] = useState(50);
  const [slotRow, setSlotRow] = useState<QuestSlotRow>('front');
  const [domain, setDomain] = useState<QuestDomain>('olympus');
  const [manualAttr, setManualAttr] = useState<HeroStatKey | null>(null);
  const [reminder, setReminder] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const [habitInput, setHabitInput] = useState('');

  const autoDetectedAttr = detectQuestStarAttr(title, description, domain);
  const resolvedAttr = manualAttr ?? autoDetectedAttr;
  const resolvedAttrMeta = HERO_STAT_META[resolvedAttr];

  const today = getTodayKey();
  const activeQuests = state.quests.filter((q) => q.status === 'active');
  const deliveredQuests = state.quests.filter((q) => q.status === 'done');

  // 3×5 戰術部署矩陣（3 列 × 5 欄：前排 / 後排 / 軌道滯空，共 15 格）
  const questsByRow: Record<QuestSlotRow, typeof activeQuests> = {
    front: activeQuests.filter((q) => normalizeQuestRow(q.slotRow) === 'front'),
    back: activeQuests.filter((q) => normalizeQuestRow(q.slotRow) === 'back'),
    slipstream: activeQuests.filter((q) => normalizeQuestRow(q.slotRow) === 'slipstream'),
  };
  const totalOccupiedSlots = Math.min(TACTICAL_BOARD_ROWS.length * TACTICAL_BOARD_COLS, activeQuests.length);
  const maat = computeMaatBalance(state, today);

  // 專屬神器主動／被動判定
  const hasBriefcase =
    state.equipped_artifacts.relic_id === 'DC01-006' || (state.collection['item:DC01-006'] ?? 0) > 0;
  const silverCaneReady = canUseSilverCane(state, today);
  const hasHourglassEquipped = state.equipped_artifacts.weapon_id === 'OM01-002';
  const hasLantern =
    state.equipped_artifacts.relic_id === 'DC05-003' || (state.collection['item:DC05-003'] ?? 0) > 0;
  const todayQuestsDone = state.dailyLog[today]?.quests ?? 0;

  const openComposerForRow = (targetRow: QuestSlotRow) => {
    setSlotRow(targetRow);
    setComposerOpen(true);
    window.setTimeout(() => titleInputRef.current?.focus(), 60);
  };

  const applyTemplate = (id: string) => {
    setTemplateId(id);
    const tpl = QUEST_TEMPLATES.find((t) => t.id === id);
    if (tpl) {
      setTitle(tpl.title);
      setDescription(tpl.description);
      setXp(tpl.xp);
      setTempSteps([...tpl.steps]);
    }
  };

  const handleAddStep = () => {
    const clean = stepInput.trim();
    if (!clean) return;
    setTempSteps((prev) => [...prev, clean]);
    setStepInput('');
  };

  const submitQuest = (deliverNow: boolean) => {
    onCreateQuest({
      title: title.trim() || '未命名特急件',
      description,
      xp,
      steps: tempSteps,
      reminder,
      calendar,
      deliverNow,
      slotRow,
      domain,
      questAttr: resolvedAttr,
    });
    setTitle('');
    setDescription('');
    setTemplateId('');
    setManualAttr(null);
    setTempSteps([]);
    setComposerOpen(false);
  };

  const handleAddHabit = () => {
    const clean = habitInput.trim();
    if (!clean) return;
    onAddHabit(clean);
    setHabitInput('');
  };

  return (
    <div className="citadel-fade space-y-2.5">
      {/* 子分頁切換：3×5 戰術矩陣與特急件 / 姿態連鎖 */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSubTab('dispatch')}
          className={`citadel-tab-btn ${subTab === 'dispatch' ? 'active' : ''}`}
        >
          ⚔️ {wv.vocab.quests}・3×5 ({activeQuests.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('habits')}
          className={`citadel-tab-btn ${subTab === 'habits' ? 'active' : ''}`}
        >
          💧 {wv.vocab.habits} ({state.habits.length})
        </button>
      </div>

      {subTab === 'dispatch' ? (
        <div className="space-y-3">
          {/* 3×5 戰術部署矩陣（3 列 × 5 欄 = 15 戰術格位） */}
          <div className="citadel-panel space-y-2 border-[var(--gold-dark)] bg-gradient-to-b from-[#fffdf7] to-[#f4ead4]">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--border-line)]">
              <div className="text-[11px] citadel-sans font-bold text-[var(--gold-dark)] truncate">
                🗺️ 3×5 戰術部署矩陣（點任務迎戰・點空格部署）
              </div>
              <span className="text-[10px] citadel-sans font-bold px-2 py-0.5 rounded-full bg-[#fffdf7] border border-[var(--gold)] text-[var(--accent-dark)] shrink-0 tabular-nums">
                {totalOccupiedSlots}/15 格
              </span>
            </div>

            <div className="space-y-2">
              {TACTICAL_BOARD_ROWS.map((rowDef) => {
                const rowCap = getRowCap(state, rowDef.id);
                const rowQuests = questsByRow[rowDef.id];
                return (
                  <div key={rowDef.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-1 text-[10px] citadel-sans">
                      <span className="font-bold flex items-center gap-1" style={{ color: rowDef.accentColor }}>
                        <span>{rowDef.glyph}</span>
                        <span>
                          R{rowDef.index} {rowDef.name}
                          {rowDef.id === 'front' ? '（同時佇列上限 5）' : ''}
                        </span>
                        <span className="text-[9px] font-normal text-[var(--ink-muted)] hidden sm:inline">
                          · {rowDef.desc}
                        </span>
                      </span>
                      <span className="text-[9.5px] font-bold text-[var(--ink-muted)] tabular-nums">
                        {Math.min(rowQuests.length, rowCap)}/{rowCap}
                        {rowCap < TACTICAL_BOARD_COLS ? '（靜默）' : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
                      {[0, 1, 2, 3, 4].map((colIdx) => {
                        if (colIdx >= rowCap) {
                          return (
                            <div
                              key={`${rowDef.id}-lock-${colIdx}`}
                              className="tactical-slot-card min-w-0 overflow-hidden !p-1 border border-dashed border-[var(--border-line)] bg-[#e5dfd1] items-center justify-center text-[9px] citadel-sans text-[var(--ink-muted)] opacity-60"
                              title="斯提克斯靜默領域封鎖"
                            >
                              🌑
                            </div>
                          );
                        }
                        const q = rowQuests[colIdx];
                        const submerged = q ? isQuestSubmerged(q) : false;
                        return q ? (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => onEngageQuest?.(q.id, `${rowDef.id}_${colIdx}`)}
                            title={`${q.title} (+${q.xp} XP) — 點擊迎戰`}
                            className={`tactical-slot-card tcg-foil-card min-w-0 overflow-hidden !p-1 sm:!p-1.5 text-center cursor-pointer border-2 ${
                              submerged
                                ? 'border-sky-600 bg-sky-50'
                                : rowDef.isFrontTier
                                  ? 'border-[var(--accent-dark)] bg-gradient-to-b from-[#fffdf8] to-[#f0e5c8]'
                                  : 'border-[var(--gold-dark)] bg-[#fffdf7]'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full text-[8.5px] citadel-sans">
                              <span>{submerged ? '🌊' : q.glyph}</span>
                              <span className="font-bold text-[var(--gold-dark)] tabular-nums">+{q.xp}</span>
                            </div>
                            <div className="text-[9px] sm:text-[9.5px] citadel-sans font-bold text-[var(--ink)] line-clamp-2 leading-tight my-0.5 break-words">
                              {q.title}
                            </div>
                            <div
                              className="text-[8.5px] citadel-sans font-bold truncate w-full"
                              style={{ color: submerged ? '#0369a1' : rowDef.accentColor }}
                            >
                              {submerged ? '淹沒' : '⚔️迎戰'}
                            </div>
                          </button>
                        ) : (
                          <button
                            key={`${rowDef.id}-empty-${colIdx}`}
                            type="button"
                            onClick={() => openComposerForRow(rowDef.id)}
                            className="tactical-slot-card min-w-0 overflow-hidden !p-1 border border-dashed border-[var(--border-line)] bg-white/55 hover:bg-white/90 hover:border-[var(--accent)] items-center justify-center text-[9px] citadel-sans text-[var(--ink-muted)] cursor-pointer"
                            title={`點擊快速部署任務至【${rowDef.name}】第 ${colIdx + 1} 格`}
                          >
                            <span className="truncate">
                              ＋{rowDef.shortName}
                              {colIdx + 1}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {maat.overloaded && (
              <div className="rounded-lg bg-amber-50 border border-amber-500 px-2.5 py-1.5 text-[10.5px] citadel-sans text-amber-900">
                ⚖️ <strong>靈魂天秤過載警戒</strong>：前排累計 {maat.frontXpLoad} XP（＞300），建議將次要任務調度至後排支援或軌道滯空區！
              </div>
            )}
          </div>

          {/* 神器被動加持提示列 */}
          {hasBriefcase && (
            <div className="citadel-panel !py-1.5 !px-2.5 border-[var(--accent)] bg-[rgba(0,168,198,0.08)] flex justify-between items-center text-[11px] citadel-sans">
              <span className="font-bold text-[var(--accent-dark)]">💼 機密公事包：原初協議 生效中</span>
              <span className="text-[var(--ink-muted)]">
                今日送達 {todayQuestsDone}/3 {todayQuestsDone >= 3 ? '（已觸發 +10% XP）' : '（達 3 封觸發超頻）'}
              </span>
            </div>
          )}

          {/* 可收合的新增特急件表單（讓 3×5 戰術板與待送達任務直覺置頂） */}
          <div className="citadel-panel !p-2.5 space-y-2.5">
            <button
              type="button"
              aria-expanded={composerOpen}
              onClick={() => setComposerOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-xs font-bold text-[var(--gold-dark)] cursor-pointer"
            >
              <span>📜 {composerOpen ? '收合特急件撰寫儀' : '＋ 部署新加密特急件至 3×5 戰術格位'}</span>
              <span className="text-[10.5px] citadel-sans text-[var(--accent-dark)]">
                {composerOpen ? '▴ 收合' : '▾ 展開'}
              </span>
            </button>

            {composerOpen && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--border-line)] citadel-fade">
                <div>
                  <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
                    <span>信件主旨 / 特急件代號</span>
                    <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">QUEST TITLE</span>
                  </label>
                  <input
                    ref={titleInputRef}
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="輸入必須送達的核心行動..."
                    className="citadel-input"
                  />
                </div>

                {/* 3×5 格位排組 + 四大神域象限 */}
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={slotRow}
                    onChange={(e) => setSlotRow(e.target.value as QuestSlotRow)}
                    className="citadel-select !py-1.5 !text-xs"
                    aria-label="3×5 戰術部署列"
                  >
                    {TACTICAL_BOARD_ROWS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.glyph} R{r.index} {r.name}（{r.desc}）
                      </option>
                    ))}
                  </select>
                  <select
                    value={domain}
                    onChange={(e) => setDomain(e.target.value as QuestDomain)}
                    className="citadel-select !py-1.5 !text-xs"
                    aria-label="對應神域象限"
                  >
                    {QUEST_DOMAINS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.glyph} {d.name}（{d.area}）
                      </option>
                    ))}
                  </select>
                </div>

            <div>
              <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
                <span>維度範本</span>
                <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">EXAMPLES</span>
              </label>
              <select
                value={templateId}
                onChange={(e) => applyTemplate(e.target.value)}
                className="citadel-select"
              >
                <option value="">— 快速套用常見特急件範本 —</option>
                {QUEST_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
                <span>加密附註（選填・自動辨識星盤印記）</span>
                <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">DESCRIPTION</span>
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="輸入任務內容（如「運動重訓」「閱讀筆記」「冥想復盤」「跨界探索」），自動決定星盤印記..."
                className="citadel-textarea"
              />
              {/* 自動抓取任務星盤印記（完成獲得對應素質＋星盤碎片） */}
              <div className="mt-1.5 rounded-lg border border-[var(--gold)] bg-[#fffdf7] px-2.5 py-1.5 space-y-1">
                <div className="flex items-center justify-between gap-1 text-[10px] citadel-sans">
                  <span className="font-bold" style={{ color: resolvedAttrMeta.color }}>
                    🌠 自動任務星盤印記：{resolvedAttrMeta.glyph} {resolvedAttrMeta.code} {resolvedAttrMeta.name}（{resolvedAttrMeta.taskTypeLabel}）
                  </span>
                  <span className="text-[var(--gold-dark)] font-bold shrink-0">
                    完成 +{Math.max(1, Math.round(xp / 25))} {resolvedAttrMeta.code} · +🌠星盤碎片
                  </span>
                </div>
                <div className="flex items-center flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setManualAttr(null)}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] citadel-sans font-bold border cursor-pointer ${
                      manualAttr === null
                        ? 'bg-[var(--accent-dark)] text-white border-[var(--accent-dark)]'
                        : 'bg-white text-[var(--ink-muted)] border-[var(--border-line)]'
                    }`}
                  >
                    ✨ 自動辨識
                  </button>
                  {(['str', 'vit', 'int', 'wis', 'luk'] as const).map((k) => {
                    const m = HERO_STAT_META[k];
                    const active = resolvedAttr === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setManualAttr(k)}
                        className={`px-1.5 py-0.5 rounded text-[9.5px] citadel-sans font-bold border cursor-pointer ${
                          active
                            ? 'bg-amber-100 border-amber-500 text-amber-950'
                            : 'bg-white border-[var(--border-line)] text-[var(--ink-muted)]'
                        }`}
                      >
                        {m.glyph} {m.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 聖典印記觸發條 */}
            <div>
              <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
                <span>聖典印記｜權限章戳</span>
                <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">SEAL</span>
              </label>
              <button
                type="button"
                onClick={onOpenSeals}
                className="w-full flex items-center gap-3 text-left rounded-[10px] border-[1.5px] border-[var(--gold)] bg-gradient-to-br from-[rgba(255,253,248,0.95)] to-[rgba(236,226,204,0.65)] px-3 py-2 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full border-2 border-[var(--gold-dark)] bg-[#fffdf7] flex items-center justify-center text-lg shrink-0">
                  {state.seal.glyph}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-[var(--ink)] truncate">{state.seal.name}</div>
                  <div className="text-[11px] citadel-sans text-[var(--ink-muted)]">點擊切換 48 枚雙環印記 ›</div>
                </div>
              </button>
            </div>

            {/* 拆解子步驟 */}
            <div>
              <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
                <span>拆解子步驟（姿態連鎖節點）</span>
                <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">STEPS</span>
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={stepInput}
                  onChange={(e) => setStepInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddStep()}
                  placeholder="新增一個可勾選的小步驟..."
                  className="citadel-input"
                />
                <button
                  type="button"
                  onClick={handleAddStep}
                  className="w-9 shrink-0 rounded-lg bg-[var(--gold-dark)] text-white text-base font-bold cursor-pointer"
                >
                  ＋
                </button>
              </div>
              {tempSteps.length > 0 && (
                <div className="mt-1.5 space-y-1">
                  {tempSteps.map((s, idx) => (
                    <div
                      key={`${s}-${idx}`}
                      className="flex justify-between items-center bg-[rgba(255,253,248,0.85)] border border-[var(--border-line)] rounded-md px-2.5 py-1 text-xs citadel-sans"
                    >
                      <span>{idx + 1}. {s}</span>
                      <button
                        type="button"
                        onClick={() => setTempSteps((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#9e4747] font-bold px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 元鑰共鳴值 XP */}
            <div>
              <label className="flex justify-between items-center text-xs font-bold text-[var(--gold-dark)] mb-1">
                <span>元鑰共鳴值（+{Math.max(10, Math.round(xp * 0.4))} {wv.vocab.shards}）</span>
                <span className="text-[9px] font-normal text-[var(--ink-muted)] tracking-wider">XP REWARD</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[25, 50, 75, 100].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setXp(v)}
                    className={`citadel-xp-btn ${xp === v ? 'active' : ''}`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* 提醒與排程開關 */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setReminder((r) => !r)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs citadel-sans transition ${
                  reminder
                    ? 'border-[var(--accent)] bg-[rgba(0,168,198,0.09)]'
                    : 'border-[var(--border-line)] bg-[rgba(255,253,248,0.85)]'
                }`}
              >
                <span>🔔 燈塔信標提醒</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full ${
                    reminder ? 'bg-[var(--accent)] text-white' : 'bg-[var(--parchment-deep)] text-[var(--ink-muted)]'
                  }`}
                >
                  {reminder ? '已啟用' : '未啟用'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setCalendar((c) => !c)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs citadel-sans transition ${
                  calendar
                    ? 'border-[var(--accent)] bg-[rgba(0,168,198,0.09)]'
                    : 'border-[var(--border-line)] bg-[rgba(255,253,248,0.85)]'
                }`}
              >
                <span>📅 寫入時空排程</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full ${
                    calendar ? 'bg-[var(--accent)] text-white' : 'bg-[var(--parchment-deep)] text-[var(--ink-muted)]'
                  }`}
                >
                  {calendar ? '已啟用' : '未啟用'}
                </span>
              </button>
            </div>

                {/* 雙動作按鈕 */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => submitQuest(false)}
                    className="citadel-btn-ghost !py-2.5 !text-xs font-bold"
                  >
                    📌 部署至 3×5 矩陣
                  </button>
                  <button
                    type="button"
                    onClick={() => submitQuest(true)}
                    className="citadel-btn-primary !py-2.5 !text-xs"
                  >
                    SEAL &amp; DELIVER｜送達
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 進行中特急件看板 */}
          <div>
            <div className="citadel-divider-title">進行中特急件（{activeQuests.length}）</div>
            {activeQuests.length === 0 ? (
              <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)]">
                目前沒有待送達的特急件，建立一封或享受聖域休憩吧。
              </div>
            ) : (
              <div className="space-y-2">
                {activeQuests.map((q) => (
                  <div
                    key={q.id}
                    className={`citadel-panel space-y-2 ${
                      q.sealCount > 0 ? '!border-amber-600/70' : q.sealImmune ? '!border-[var(--accent)]' : ''
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-[var(--ink)] flex items-center gap-1.5 flex-wrap">
                          <span>{q.glyph}</span>
                          <span>{q.title}</span>
                          {q.sealCount > 0 && (
                            <span className="text-[10px] citadel-sans px-1.5 py-0.5 rounded bg-amber-600/15 text-amber-800 border border-amber-600/30">
                              {wv.debuffName} {q.sealCount}/2
                            </span>
                          )}
                          {q.sealImmune && (
                            <span className="text-[10px] citadel-sans px-1.5 py-0.5 rounded bg-[rgba(0,168,198,0.14)] text-[var(--accent-dark)] border border-[var(--accent)]">
                              ◈ 免疫保護
                            </span>
                          )}
                        </div>
                        {q.description && (
                          <p className="text-[11px] citadel-sans text-[var(--ink-muted)] mt-0.5">{q.description}</p>
                        )}
                        <div className="text-[10.5px] citadel-sans text-[var(--gold-dark)] font-bold mt-1">
                          +{q.xp} {wv.vocab.xp} · +{q.shards} {wv.vocab.shards}
                          {q.reminder ? ' · 🔔' : ''}
                          {q.calendar ? ' · 📅' : ''}
                        </div>
                      </div>
                      <SafeDeleteButton onConfirm={() => onDeleteQuest(q.id)} />
                    </div>

                    {q.steps.length > 0 && (
                      <div className="space-y-1 pl-1">
                        {q.steps.map((s) => (
                          <label
                            key={s.id}
                            className="flex items-center gap-2 text-xs citadel-sans cursor-pointer select-none"
                          >
                            <input
                              type="checkbox"
                              checked={s.done}
                              onChange={() => onToggleStep(q.id, s.id)}
                              className="accent-[var(--accent)]"
                            />
                            <span className={s.done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'}>
                              {s.text}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}

                    <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-[var(--border-line)] flex-wrap">
                      {onShiftQuestSlot && (
                        <select
                          value={normalizeQuestRow(q.slotRow)}
                          onChange={(e) => onShiftQuestSlot(q.id, e.target.value as QuestSlotRow)}
                          aria-label="調度 3×5 戰術列"
                          className="citadel-select !w-auto !py-1 !px-2 !text-[10.5px] font-bold"
                        >
                          {TACTICAL_BOARD_ROWS.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.glyph} R{r.index} {r.shortName}
                            </option>
                          ))}
                        </select>
                      )}
                      <div className="flex items-center gap-2 ml-auto">
                        {hasHourglassEquipped && onRollbackQuest && (
                          <OmniIconButton
                            icon="icon-tcg-rollback"
                            variant="surface"
                            onClick={() => onRollbackQuest(q.id)}
                          />
                        )}
                        {q.sealCount > 0 && silverCaneReady && (
                          <OmniIconButton
                            icon="icon-quest-unseal"
                            variant="surface"
                            onClick={() => onUseSilverCane(q.id)}
                          />
                        )}
                        <OmniIconButton
                          icon="icon-quest-seal"
                          variant="surface"
                          onClick={() => onSealDelayQuest(q.id)}
                        />
                        {onEngageQuest && (
                          <OmniIconButton
                            icon="icon-tcg-engage"
                            variant="surface"
                            className="gold"
                            onClick={() => onEngageQuest(q.id, `${q.slotRow ?? 'front'}_card`)}
                          />
                        )}
                        <OmniIconButton
                          icon="icon-quest-deliver"
                          variant="accent"
                          onClick={() => onDeliverQuest(q.id)}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 已封緘送達紀錄 */}
          <div>
            <div className="citadel-divider-title">已封緘送達紀錄（{deliveredQuests.length}）</div>
            {deliveredQuests.length === 0 ? (
              <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)]">
                尚無已送達的特急件。
              </div>
            ) : (
              <div className="space-y-1.5">
                {deliveredQuests.slice(0, 12).map((q) => (
                  <div
                    key={q.id}
                    className="citadel-panel !py-2 flex justify-between items-center gap-2"
                  >
                    <span className="text-xs citadel-sans truncate">
                      {q.glyph} {q.title}
                      {q.steps.length > 0 && (
                        <span className="text-[10.5px] text-[var(--ink-muted)]"> ({q.steps.length} 步驟)</span>
                      )}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--gold-dark)] shrink-0">
                      +{q.xp} {wv.vocab.xp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* 姿態連鎖（每日習慣） */
        <div className="space-y-2.5">
          <div className="citadel-panel text-center py-2.5 space-y-1">
            <div className="text-lg">{hasLantern ? '🏮' : '💧'}</div>
            <div className="text-xs citadel-sans text-[var(--ink-muted)]">
              每日打卡維持【{wv.vocab.habits}】連擊，每次 +{hasLantern ? 20 : 15} {wv.vocab.xp} 與 +5 {wv.vocab.shards}
            </div>
            {hasLantern && (
              <div className="text-[10.5px] citadel-sans font-bold text-[var(--accent-dark)]">
                ✦ 永恆聖火提燈守護中：斷鏈自動防護 + 額外 +5 {wv.vocab.xp}
              </div>
            )}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={habitInput}
              onChange={(e) => setHabitInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddHabit()}
              placeholder={`新增一項每日${wv.vocab.habits}...`}
              className="citadel-input"
            />
            <button type="button" onClick={handleAddHabit} className="citadel-btn-primary !w-24 !py-0 shrink-0">
              新增習慣
            </button>
          </div>

          {state.habits.length === 0 ? (
            <div className="citadel-panel text-center text-xs citadel-sans text-[var(--ink-muted)]">
              尚未建立習慣節點，新增第一個日常節奏吧。
            </div>
          ) : (
            <div className="space-y-2">
              {state.habits.map((h) => {
                const doneToday = h.lastCheckinDate === today;
                return (
                  <div
                    key={h.id}
                    className={`citadel-panel flex items-center justify-between gap-2 border-l-4 ${
                      doneToday ? 'border-l-[var(--gold-dark)]' : 'border-l-[var(--accent)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[var(--ink)] truncate">{h.name}</div>
                      <div className="text-[11px] citadel-sans text-[var(--ink-muted)]">
                        🔥 連續 {h.streak} 天 · +{h.xpReward + (hasLantern ? 5 : 0)} {wv.vocab.xp}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <OmniIconButton
                        icon="icon-habit-checkin"
                        variant={doneToday ? 'surface' : 'accent'}
                        active={doneToday}
                        disabled={doneToday}
                        onClick={() => onCheckinHabit(h.id)}
                      />
                      <SafeDeleteButton onConfirm={() => onDeleteHabit(h.id)} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
