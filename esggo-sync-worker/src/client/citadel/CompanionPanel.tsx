import { lazy, memo, Suspense, useEffect, useState } from 'react';
import type { KnowledgeTier, OmniElementId } from '../rpgCatalog';
import type { ExNihiloKernelReport } from '../omniCoreKernel';
import { tc, type CitadelLocale } from '../citadelI18n';
import {
  askGennieCloudOrLocal,
  computeRuneResonance,
  computeGennieEvolution,
  evaluateGennieCompanion,
  getAllRunes,
  getAllWorldviews,
  pickTemporalEcho,
  resolveWorldview,
  type RpgAppState,
} from '../rpgStore';
import { getEnvCardById } from '../tcgRealityCatalog';
import { computeOmniGennieDiagnosis } from '../omniGennieBrain';
import {
  clearClientErrorLogs,
  exportClientErrorLogsJson,
  getClientErrorLogs,
  type ClientErrorEntry,
} from '../errorLogger';
import { OmniIconButton } from './OmniIcons';

const GrowthChartCard = lazy(() =>
  import('./GrowthChartCard').then((m) => ({ default: m.GrowthChartCard }))
);
const UniqueDeckCard = lazy(() =>
  import('./UniqueDeckCard').then((m) => ({ default: m.UniqueDeckCard }))
);

export type DeckLens = 'gennie' | 'kernel' | 'evolve';

interface CompanionPanelProps {
  readonly state: RpgAppState;
  readonly locale: CitadelLocale;
  readonly kernelReport: ExNihiloKernelReport | null;
  readonly isLayoutLocked: boolean;
  readonly activeLens?: DeckLens;
  readonly onChangeLens?: (lens: DeckLens) => void;
  readonly onToggleLayoutLock: () => void;
  readonly onChangeValence: (valence: number) => void;
  readonly onChangeFocusVow?: (vow: string) => void;
  readonly onSwitchWorldview: (id: string) => void;
  readonly onCreateCustomWorldview: (payload: {
    name: string;
    companionName: string;
    motto: string;
    questLabel: string;
    xpLabel: string;
  }) => void;
  readonly onSelectForm: (idx: number) => void;
  readonly onRecordRealization: (text: string) => void;
  readonly onGennieAsked: () => void;
  readonly onCompletePomodoro: (minutes: number) => void;
  readonly onCopyWeeklyReport: (markdown: string) => void;
  readonly onOpenBattleCard?: () => void;
  readonly onCaptureSpark: (text: string) => void;
  readonly onPromoteSpark: (sparkId: string) => void;
  readonly onAlchemizeSpark: (sparkId: string, tier: KnowledgeTier, elementId: OmniElementId) => void;
  readonly onArchiveSpark: (sparkId: string) => void;
  readonly onSynthesizeElement: (elementId: OmniElementId) => void;
  readonly onTruthLock: () => void;
  readonly onAutoOrganize: () => void;
  readonly onOpenRunes: () => void;
  readonly onInvokeSocketedRune: (runeId: string) => void;
  readonly onShowToast: (msg: string) => void;
}

export const CompanionPanel = memo(function CompanionPanel({
  state,
  locale,
  kernelReport,
  isLayoutLocked,
  activeLens,
  onChangeLens,
  onToggleLayoutLock,
  onChangeValence,
  onChangeFocusVow,
  onSwitchWorldview,
  onCreateCustomWorldview,
  onSelectForm,
  onRecordRealization,
  onGennieAsked,
  onCompletePomodoro,
  onCopyWeeklyReport,
  onOpenBattleCard,
  onCaptureSpark,
  onPromoteSpark,
  onAlchemizeSpark,
  onArchiveSpark,
  onSynthesizeElement,
  onTruthLock,
  onAutoOrganize,
  onOpenRunes,
  onInvokeSocketedRune,
  onShowToast,
}: CompanionPanelProps) {
  const wv = resolveWorldview(state);
  const allWorldviews = getAllWorldviews(state);
  const briefing = evaluateGennieCompanion(state);
  const gennieEvo = computeGennieEvolution(state.gennieXp);
  const resonance = computeRuneResonance(state);
  const envCard = getEnvCardById(state.daily_draw.environment_card_id);
  const hasBriefcaseSkin = state.equipped_artifacts.relic_id === 'DC01-006';
  const hasAegisShield = state.equipped_artifacts.weapon_id === 'DC01-013';
  const focusPresets = envCard.focusMinutesOverride ? [5, 15, envCard.focusMinutesOverride] : [5, 15, 25];
  const allRunes = getAllRunes(state);
  const socketedRunes = state.runeSlots
    .map((id) => (id ? allRunes.find((r) => r.id === id) ?? null : null))
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const [internalLens, setInternalLens] = useState<DeckLens>('gennie');
  const lens = activeLens ?? internalLens;
  const setLens = (next: DeckLens) => {
    setInternalLens(next);
    onChangeLens?.(next);
  };

  const [prompt, setPrompt] = useState('');
  const [thinking, setThinking] = useState(false);
  const [reply, setReply] = useState<{ text: string; source: 'workers-ai' | 'local-gennie' } | null>(null);
  const [showErrorLogs, setShowErrorLogs] = useState(false);
  const [errorLogs, setErrorLogs] = useState<readonly ClientErrorEntry[]>(() => getClientErrorLogs());
  const [realizationInput, setRealizationInput] = useState('');
  const [echoCursor, setEchoCursor] = useState(0);

  // 自訂世界觀鍛造表單
  const [showForge, setShowForge] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCompanion, setCustomCompanion] = useState('');
  const [customMotto, setCustomMotto] = useState('');
  const [customQuestLabel, setCustomQuestLabel] = useState('星際任務');
  const [customXpLabel, setCustomXpLabel] = useState('星能');

  // 番茄遠征計時器
  const [pomoMinutes, setPomoMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onCompletePomodoro(pomoMinutes);
          return pomoMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, pomoMinutes, onCompletePomodoro]);

  const handleSelectPomo = (mins: number) => {
    setRunning(false);
    setPomoMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleAsk = async () => {
    const q = prompt.trim();
    if (!q || thinking) return;
    setThinking(true);
    try {
      const res = await askGennieCloudOrLocal(q, state, (partial) => {
        setReply({ text: partial, source: 'workers-ai' });
      });
      setReply({ text: res.reply, source: res.source });
      setPrompt('');
      onGennieAsked();
    } finally {
      setThinking(false);
    }
  };

  const handleRealize = () => {
    const clean = realizationInput.trim();
    if (!clean) {
      onShowToast(locale === 'en' ? 'Please enter a Gennie realization' : '請先輸入萬能精靈的新體悟');
      return;
    }
    onRecordRealization(clean);
    setRealizationInput('');
  };

  const handleForgeWorldview = () => {
    if (!customName.trim() || !customCompanion.trim()) {
      onShowToast(locale === 'en' ? 'Enter worldview and companion name' : '請填寫世界觀名稱與精靈夥伴名稱');
      return;
    }
    onCreateCustomWorldview({
      name: customName,
      companionName: customCompanion,
      motto: customMotto,
      questLabel: customQuestLabel,
      xpLabel: customXpLabel,
    });
    setCustomName('');
    setCustomCompanion('');
    setCustomMotto('');
    setShowForge(false);
  };

  const echo = pickTemporalEcho(state, echoCursor);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-2.5">
      {/* 三鏡空間切換列：精靈・專注 / 內核・煉金 / 進化・維度 */}
      <div className="grid grid-cols-3 gap-1" role="tablist" aria-label="Command Deck Lenses">
        {(
          [
            ['gennie', tc('lensGennie', locale)],
            ['kernel', tc('lensKernel', locale)],
            ['evolve', tc('lensEvolve', locale)],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={lens === key}
            onClick={() => setLens(key)}
            className={`citadel-tab-btn !py-1.5 !text-[10.5px] ${lens === key ? 'active' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 鏡面 1：✨ 精靈・專注（AI 伴侶 + 精力共振 + 番茄遠征 + 時空回音 + 異界符文快捷列） */}
      {lens === 'gennie' && (
        <div className="citadel-fade space-y-2.5">
          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-full border border-[var(--gold-dark)] bg-[#fffdf7] flex items-center justify-center text-sm shrink-0">
                  {gennieEvo.stageGlyph}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--gold-dark)] leading-snug break-words">
                    {locale === 'en' ? 'OmniGennie' : '萬能精靈'} · {wv.companionName}
                  </div>
                  <div className="text-[10px] citadel-sans text-[var(--ink-muted)] leading-snug break-words">
                    Lv.{gennieEvo.level} {gennieEvo.stageName} · {wv.companionTags.slice(0, 2).join(' ')}
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold citadel-sans border border-[var(--accent)] text-[var(--accent-dark)] bg-[rgba(0,168,198,0.08)] shrink-0">
                {briefing.modeLabel}
              </span>
            </div>

            <p className="text-xs citadel-sans leading-relaxed text-[var(--ink)] bg-[rgba(236,226,204,0.45)] border-l-[3px] border-[var(--accent)] rounded-r-md px-2.5 py-2">
              {briefing.greeting}
            </p>
            <div className="flex items-center justify-between gap-2 text-[11px] citadel-sans text-[var(--ink-muted)]">
              <span>💡 {briefing.tip}</span>
              {briefing.recommendedFormIdx !== state.formIdx && (
                <button
                  type="button"
                  onClick={() => onSelectForm(briefing.recommendedFormIdx)}
                  className="citadel-btn-ghost shrink-0"
                >
                  {locale === 'en' ? 'Apply Form' : '套用推薦形態'}
                </button>
              )}
            </div>

            {/* 精力效價滑桿 */}
            <div className="pt-1 border-t border-[var(--border-line)]">
              <div className="flex justify-between text-[10.5px] citadel-sans text-[var(--ink-muted)] mb-1">
                <span>{locale === 'en' ? '⚡ Energy Valence' : '⚡ 精力效價共振'}</span>
                <strong className="text-[var(--accent-dark)] tabular-nums">
                  {state.valence >= 0.4 ? 'PEAK' : state.valence <= -0.25 ? 'ROOT' : 'CORE'} ({state.valence.toFixed(1)})
                </strong>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.1}
                value={state.valence}
                onChange={(e) => onChangeValence(Number(e.target.value))}
                aria-label="精力效價共振"
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>

            {/* 🧠 萬能精靈全盤戰術雷達（全盤了解度 100% · 最佳策略 / 下一步 / 結算 / 卡牌解析 · 優先連線 Cloudflare AI） */}
            {(() => {
              const diag = computeOmniGennieDiagnosis(state);
              const runQuickAi = async (mode: 'strategy' | 'next' | 'settlement' | 'card') => {
                if (thinking) return;
                const query =
                  mode === 'strategy'
                    ? '最佳策略'
                    : mode === 'next'
                      ? '提示下一步'
                      : mode === 'settlement'
                        ? '戰況結算'
                        : prompt.trim()
                          ? `解析 ${prompt.trim()}`
                          : '卡牌解析';
                setThinking(true);
                try {
                  const res = await askGennieCloudOrLocal(query, state, (partial) => {
                    setReply({ text: partial, source: 'workers-ai' });
                  });
                  setReply({ text: res.reply, source: res.source });
                  onGennieAsked();
                } finally {
                  setThinking(false);
                }
              };
              return (
                <div className="rounded-xl border border-[var(--gold)] bg-gradient-to-br from-[#fffdf7] to-[#f4ecdb] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-1 text-[10px] citadel-sans font-bold">
                    <span className="text-[var(--accent-dark)]">
                      🧠 萬能精靈全盤戰術雷達
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-400 text-emerald-800">
                      全盤了解度 {diag.awarenessPct}%
                    </span>
                  </div>
                  <div className="text-[11px] citadel-sans text-[#2a241c] leading-snug">
                    {diag.bestStrategy}
                  </div>
                  {diag.nextSteps[0] && (
                    <div className="text-[10px] citadel-sans text-[var(--gold-dark)] font-bold">
                      🧭 下一步：{diag.nextSteps[0].glyph} {diag.nextSteps[0].title}
                    </div>
                  )}
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {(
                      [
                        { mode: 'strategy', icon: 'icon-ai-strategy', shortZh: '最佳策略', shortEn: 'Strategy' },
                        { mode: 'next', icon: 'icon-ai-next', shortZh: '下一步', shortEn: 'Next' },
                        { mode: 'settlement', icon: 'icon-ai-settlement', shortZh: '戰況結算', shortEn: 'Report' },
                        { mode: 'card', icon: 'icon-ai-card', shortZh: '卡牌解析', shortEn: 'Cards' },
                      ] as const
                    ).map((item) => (
                      <div key={item.mode} className="flex flex-col items-center gap-0.5">
                        <OmniIconButton
                          icon={item.icon}
                          variant="surface"
                          size={18}
                          locale={locale}
                          disabled={thinking}
                          onClick={() => void runQuickAi(item.mode)}
                          className="!w-full !min-h-[38px]"
                        />
                        <span className="text-[9px] citadel-sans font-bold text-[#6e604b]">
                          {locale === 'en' ? item.shortEn : item.shortZh}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* 詢問萬能精靈 AI（支援提問策略／結算／任意卡名卡號解析如「解析 雅典娜」） */}
            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleAsk()}
                placeholder={
                  locale === 'en'
                    ? 'Ask OmniGennie: strategy, next step, or card...'
                    : '問萬能精靈：策略／結算／卡號…'
                }
                className="citadel-input !py-1.5 !text-xs"
              />
              <OmniIconButton
                icon="icon-gennie-ask"
                variant="accent"
                locale={locale}
                loading={thinking}
                disabled={thinking || !prompt.trim()}
                onClick={() => void handleAsk()}
              />
            </div>

            {reply && (
              <div className="rounded-lg border border-[var(--accent)] bg-[rgba(0,168,198,0.08)] px-2.5 py-2 text-xs citadel-sans leading-relaxed text-[var(--ink)]">
                <div className="flex justify-between items-center text-[10px] font-bold text-[var(--accent-dark)] mb-1">
                  <span>✨ {locale === 'en' ? 'OmniGennie Tactical Reply (+5)' : '萬能精靈全盤分析 (+5 共鳴)'}</span>
                  <span>{reply.source === 'workers-ai' ? 'Cloudflare Workers AI' : 'Omniscient Brain'}</span>
                </div>
                <p className="whitespace-pre-line">{reply.text}</p>
              </div>
            )}
          </div>

          {/* 番茄遠征專注計時器（圓形 SVG 進度環 + DC01-006 白金手提箱外觀 + DC01-013 埃癸斯神盾 + 居合反擊宣言） */}
          <div
            className={`citadel-panel space-y-2 ${hasBriefcaseSkin ? 'citadel-briefcase-skin' : ''} ${
              running && hasAegisShield ? 'citadel-aegis-shield' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--gold-dark)] leading-snug break-words">
                {hasBriefcaseSkin
                  ? locale === 'en'
                    ? '💼 Briefcase Focus Vault'
                    : '💼 白金雙蛇手提箱・專注儀'
                  : locale === 'en'
                    ? '⧗ Pomodoro Expedition'
                    : '⧗ 番茄遠征專注儀'}
              </span>
              <span className="text-[10px] citadel-sans text-[var(--ink-muted)] tabular-nums shrink-0">
                {envCard.doubleFocusShards ? '✦×2 星輝 · ' : ''}
                {locale === 'en' ? `${state.pomodoroCount} done` : `已完成 ${state.pomodoroCount} 趟`}
              </span>
            </div>

            {hasAegisShield && (
              <div className="text-[10px] citadel-sans font-bold text-[var(--accent-dark)] bg-[rgba(0,168,198,0.1)] border border-[var(--accent)]/40 rounded-lg px-2 py-1">
                🛡️ 埃癸斯全息神盾（DC01-013）：{running ? '防打斷護盾已全面展開，非緊急提醒靜音中' : '就緒，開始專注即展開防打斷護盾'}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="relative w-[68px] h-[68px] flex items-center justify-center shrink-0">
                {(() => {
                  const totalSec = Math.max(1, pomoMinutes * 60);
                  const ratio = Math.max(0, Math.min(1, secondsLeft / totalSec));
                  const r = 29;
                  const circ = 2 * Math.PI * r;
                  const dashOffset = circ * (1 - ratio);
                  return (
                    <svg className="w-[68px] h-[68px] -rotate-90" viewBox="0 0 68 68" aria-hidden="true">
                      <circle cx="34" cy="34" r={r} fill="none" stroke="rgba(143,107,40,0.22)" strokeWidth="4.5" />
                      <circle
                        cx="34"
                        cy="34"
                        r={r}
                        fill="none"
                        stroke={running ? 'var(--accent)' : 'var(--gold-dark)'}
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={dashOffset}
                        style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                      />
                    </svg>
                  );
                })()}
                <span className="absolute text-sm font-bold tracking-wider text-[var(--ink)] tabular-nums">
                  {mm}:{ss}
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                  {focusPresets.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSelectPomo(m)}
                      className={`citadel-btn-ghost !px-2 !py-1 !text-[10.5px] ${
                        pomoMinutes === m ? '!border-[var(--accent)] !text-[var(--accent-dark)] !bg-[rgba(0,168,198,0.1)]' : ''
                      }`}
                    >
                      {m}m{envCard.focusMinutesOverride === m ? '⚡' : ''}
                    </button>
                  ))}
                  <OmniIconButton
                    icon={running ? 'icon-focus-pause' : 'icon-focus-play'}
                    variant="surface"
                    locale={locale}
                    active={running}
                    onClick={() => setRunning((r) => !r)}
                  />
                  <OmniIconButton
                    icon="icon-focus-complete"
                    variant="accent"
                    locale={locale}
                    onClick={() => {
                      setRunning(false);
                      onCompletePomodoro(pomoMinutes);
                      setSecondsLeft(pomoMinutes * 60);
                    }}
                  />
                </div>
                {/* 居合反擊・後場防打斷宣言 */}
                <input
                  type="text"
                  value={state.focusVow}
                  onChange={(e) => onChangeFocusVow?.(e.target.value)}
                  aria-label="居合反擊防打斷宣言"
                  placeholder="⚔️ 防打斷宣言…"
                  className="citadel-input !py-1 !px-2 !text-[10.5px]"
                />
              </div>
            </div>
          </div>

          {/* 時空回音 */}
          <div className="citadel-panel !py-2 space-y-1 bg-gradient-to-r from-[#fffdf7] to-[rgba(235,212,154,0.3)]">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 text-[11px] font-bold text-[var(--gold-dark)] leading-snug break-words">
                ⏳ {locale === 'en' ? 'Temporal Echo' : '時空回音'} · {echo.source}
              </span>
              <OmniIconButton
                icon="icon-echo-refresh"
                variant="compact"
                size={18}
                locale={locale}
                onClick={() => setEchoCursor((c) => c + 1)}
              />
            </div>
            <p className="text-[11.5px] citadel-sans text-[var(--ink)] leading-snug">{echo.text}</p>
          </div>

          {/* 已插入異界符文快捷啟動列 */}
          <div className="citadel-panel space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--gold-dark)]">
                🔮 {locale === 'en' ? 'Otherworld Runes' : '異界符文插槽'} ({resonance.socketedCount}/{resonance.totalSlots})
              </span>
              <OmniIconButton
                icon="icon-rune-sockets"
                variant="compact"
                size={18}
                locale={locale}
                active={resonance.socketedCount > 0}
                onClick={onOpenRunes}
              />
            </div>
            {socketedRunes.length === 0 ? (
              <div className="text-[10.5px] citadel-sans text-[var(--ink-muted)]">
                {locale === 'en'
                  ? 'Socket a Rune to unlock App Integration.'
                  : '尚未插入符文，插入即啟用集成'}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {socketedRunes.map((rune) => (
                  <button
                    key={rune.id}
                    type="button"
                    onClick={() => onInvokeSocketedRune(rune.id)}
                    className="px-2 py-1 rounded-lg border text-[10.5px] citadel-sans font-bold bg-[#fffdf7] hover:brightness-95 transition flex items-center gap-1"
                    style={{ borderColor: rune.accentColor, color: rune.accentColor }}
                  >
                    <span>{rune.glyph}</span>
                    <span>{rune.appName}</span>
                    <span className="text-[9px] opacity-80">⚡</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 鏡面 2：☯ 內核・煉金（熵減煉金爐 + 12 大元素矩陣 + 真相鎖 + 一鍵打點 + 12 部無字天書） */}
      {lens === 'kernel' && (
        <div className="citadel-fade">
          <Suspense fallback={<div className="py-6 text-center text-xs citadel-sans text-[var(--ink-muted)]">✦ {tc('loadingTab', locale)}</div>}>
            <UniqueDeckCard
              state={state}
              kernelReport={kernelReport}
              isLayoutLocked={isLayoutLocked}
              hideEchoAndRunes
              onToggleLayoutLock={onToggleLayoutLock}
              onCaptureSpark={onCaptureSpark}
              onPromoteSpark={onPromoteSpark}
              onAlchemizeSpark={onAlchemizeSpark}
              onArchiveSpark={onArchiveSpark}
              onSynthesizeElement={onSynthesizeElement}
              onTruthLock={onTruthLock}
              onAutoOrganize={onAutoOrganize}
              onOpenRunes={onOpenRunes}
              onInvokeSocketedRune={onInvokeSocketedRune}
            />
          </Suspense>

          {/* 系統錯誤日誌與診斷面板 */}
          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--gold-dark)]">
                🩺 {locale === 'en' ? 'Error Logs & Diagnostics' : '系統錯誤日誌與診斷'}
              </span>
              <div className="flex items-center gap-1.5">
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    errorLogs.length === 0
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                      : 'bg-amber-50 border-amber-400 text-amber-800'
                  }`}
                >
                  {errorLogs.length === 0
                    ? locale === 'en'
                      ? 'Healthy (0)'
                      : '正常 (0)'
                    : `${errorLogs.length} 筆`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setErrorLogs(getClientErrorLogs());
                    setShowErrorLogs((v) => !v);
                  }}
                  className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
                >
                  {showErrorLogs ? (locale === 'en' ? 'Hide' : '收合') : locale === 'en' ? 'Inspect' : '檢視'}
                </button>
              </div>
            </div>

            {showErrorLogs && (
              <div className="space-y-2 pt-1 border-t border-[var(--border-line)]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([exportClientErrorLogsJson()], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `omnicitadel-error-logs-${Date.now()}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="citadel-btn-ghost !py-1 !px-2 !text-[10px]"
                  >
                    ⬇ {locale === 'en' ? 'Export JSON' : '匯出 JSON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearClientErrorLogs();
                      setErrorLogs([]);
                      onShowToast(locale === 'en' ? 'Error logs cleared' : '✓ 已清空本地錯誤日誌');
                    }}
                    className="citadel-btn-ghost !py-1 !px-2 !text-[10px]"
                  >
                    🗑 {locale === 'en' ? 'Clear' : '清空'}
                  </button>
                </div>

                {errorLogs.length === 0 ? (
                  <div className="text-[11px] citadel-sans text-[var(--ink-muted)]">
                    {locale === 'en'
                      ? 'No runtime errors or AI fallback warnings recorded.'
                      : '目前無任何執行期錯誤或異常紀錄。'}
                  </div>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {errorLogs.slice(0, 12).map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-[var(--border-line)] bg-[#fffdf7] px-2 py-1.5 text-[10.5px] citadel-sans"
                      >
                        <div className="flex items-center justify-between gap-1 text-[9.5px] text-[var(--ink-muted)]">
                          <span className="font-bold text-amber-800">
                            [{entry.level.toUpperCase()}] {entry.source}
                          </span>
                          <span>{entry.isoTime.slice(11, 19)}</span>
                        </div>
                        <div className="text-[var(--ink)] break-all mt-0.5">{entry.message}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 鏡面 3：📈 進化・維度（精靈進化 + 7日動能圖 + 戰報卡 + 週報 + 世界觀切換與鍛造 + 體悟銘刻） */}
      {lens === 'evolve' && (
        <div className="citadel-fade space-y-2.5">
          {onOpenBattleCard && (
            <button
              type="button"
              onClick={onOpenBattleCard}
              className="citadel-btn-primary !py-2 !text-xs"
            >
              🎴 {locale === 'en' ? 'Mint 63×88 Art Nouveau Battle Card (PNG/SVG)' : '鑄造 63×88 新藝術本週成就戰報卡（PNG / SVG）'}
            </button>
          )}
          <Suspense fallback={<div className="py-6 text-center text-xs citadel-sans text-[var(--ink-muted)]">✦ {tc('loadingTab', locale)}</div>}>
            <GrowthChartCard state={state} onCopyReport={onCopyWeeklyReport} />
          </Suspense>

          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--gold-dark)]">
                🌌 {locale === 'en' ? 'Worldview Realms' : '世界觀維度切換'}
              </span>
              <button
                type="button"
                onClick={() => setShowForge((v) => !v)}
                className="citadel-btn-ghost !py-0.5 !px-2 !text-[10px]"
              >
                {showForge
                  ? locale === 'en'
                    ? 'Close'
                    : '收合工坊'
                  : locale === 'en'
                    ? '+ Forge Realm'
                    : '＋ 鍛造世界觀'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {allWorldviews.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSwitchWorldview(item.id)}
                  className={`citadel-tab-btn !py-1.5 !text-[10.5px] ${state.worldviewId === item.id ? 'active' : ''}`}
                >
                  <div>{item.companionGlyph}</div>
                  <div className="whitespace-normal leading-snug break-words mt-0.5">{item.name.split('：')[0]?.split('・')[0]}</div>
                </button>
              ))}
            </div>

            {showForge && (
              <div className="pt-2 border-t border-[var(--border-line)] space-y-1.5">
                <div className="text-[10.5px] font-bold text-[var(--accent-dark)]">
                  ✦ {locale === 'en' ? 'Forge Custom Worldview' : '鍛造專屬進化世界觀'}
                </div>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="世界觀名稱（例：星際拓荒紀元）"
                  className="citadel-input !py-1.5 !text-xs"
                />
                <input
                  type="text"
                  value={customCompanion}
                  onChange={(e) => setCustomCompanion(e.target.value)}
                  placeholder="精靈夥伴名稱（例：奧利安・星圖官）"
                  className="citadel-input !py-1.5 !text-xs"
                />
                <input
                  type="text"
                  value={customMotto}
                  onChange={(e) => setCustomMotto(e.target.value)}
                  placeholder="座右銘（選填）"
                  className="citadel-input !py-1.5 !text-xs"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    value={customQuestLabel}
                    onChange={(e) => setCustomQuestLabel(e.target.value)}
                    placeholder="任務詞彙"
                    className="citadel-input !py-1 !text-xs"
                  />
                  <input
                    type="text"
                    value={customXpLabel}
                    onChange={(e) => setCustomXpLabel(e.target.value)}
                    placeholder="經驗值詞彙"
                    className="citadel-input !py-1 !text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleForgeWorldview}
                  className="citadel-btn-primary !py-1.5 !text-xs"
                >
                  ✶ {locale === 'en' ? 'Forge & Activate (+25 Gennie XP)' : '鑄造並立即切換 (+25 精靈共鳴)'}
                </button>
              </div>
            )}
          </div>

          <div className="citadel-panel space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--gold-dark)]">
                ✧ {locale === 'en' ? 'Gennie Realizations' : '萬能精靈體悟（世界觀演進）'}
              </span>
              <span className="text-[10px] citadel-sans text-[var(--ink-muted)]">+20 {wv.vocab.xp}</span>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={realizationInput}
                onChange={(e) => setRealizationInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleRealize()}
                placeholder={
                  locale === 'en'
                    ? 'Inscribe an insight or principle…'
                    : '銘刻一條屬於你的工作哲學或體悟...'
                }
                className="citadel-input !py-1.5 !text-xs"
              />
              <button type="button" onClick={handleRealize} className="citadel-btn-accent shrink-0">
                {locale === 'en' ? 'Save' : '銘刻'}
              </button>
            </div>
            {state.realizations.length > 0 && (
              <ul className="space-y-1 max-h-28 overflow-y-auto">
                {state.realizations.slice(0, 5).map((r) => (
                  <li
                    key={r.id}
                    className="text-[11px] citadel-sans px-2 py-1 rounded bg-[rgba(236,226,204,0.45)] flex justify-between gap-2"
                  >
                    <span className="text-[var(--ink)]">✦ {r.text}</span>
                    <span className="text-[10px] text-[var(--ink-muted)] shrink-0">{r.date}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
