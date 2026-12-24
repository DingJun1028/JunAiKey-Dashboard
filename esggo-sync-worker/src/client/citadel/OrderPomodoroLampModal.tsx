import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayKey, type RpgAppState } from '../rpgStore';
import { getEnvCardById, getSystemModuleArtifactByKey } from '../tcgRealityCatalog';
import { isSystemModuleActive } from '../tcgRealityEngine';
import { LongPressZoomCard } from './CardZoomLightbox';

type LampThemeId = 'order_blue' | 'citadel_gold' | 'zero_silver' | 'sanctuary_green';
type AmbientSoundId = 'off' | 'rain' | 'hearth' | 'order_432';
type LampPresetId = 'quick2' | 'order25' | 'deep50' | 'rest5';
export type OrderLampTimerMode = 'pomodoro' | 'stopwatch';

interface LampThemeDef {
  readonly id: LampThemeId;
  readonly label: string;
  readonly glyph: string;
  readonly primary: string;
  readonly glow: string;
  readonly core: string;
  readonly bgTop: string;
  readonly bgBottom: string;
  readonly badgeText: string;
}

const LAMP_THEMES: readonly LampThemeDef[] = [
  {
    id: 'order_blue',
    label: '秩序藍光',
    glyph: '🔵',
    primary: '#1e3a8a',
    glow: 'rgba(56, 189, 248, 0.55)',
    core: '#93c5fd',
    bgTop: '#0b1429',
    bgBottom: '#070b16',
    badgeText: '雅典娜・理性秩序力場',
  },
  {
    id: 'citadel_gold',
    label: '聖典暖金',
    glyph: '🟡',
    primary: '#b45309',
    glow: 'rgba(251, 191, 36, 0.58)',
    core: '#fde68a',
    bgTop: '#1f160a',
    bgBottom: '#110c06',
    badgeText: '溫潤羊皮・護眼閱讀光',
  },
  {
    id: 'zero_silver',
    label: '零度銀白',
    glyph: '⚪',
    primary: '#475569',
    glow: 'rgba(226, 232, 240, 0.48)',
    core: '#f8fafc',
    bgTop: '#131720',
    bgBottom: '#0a0c12',
    badgeText: '零度潛行・極淨專注光',
  },
  {
    id: 'sanctuary_green',
    label: '翡翠休整',
    glyph: '🟢',
    primary: '#065f46',
    glow: 'rgba(52, 211, 153, 0.52)',
    core: '#a7f3d0',
    bgTop: '#081d18',
    bgBottom: '#05110e',
    badgeText: '聖域休整・呼吸舒壓光',
  },
];

const SOUND_MODES: readonly { readonly id: AmbientSoundId; readonly label: string }[] = [
  { id: 'off', label: '🔇 靜音' },
  { id: 'rain', label: '🌧️ 雨聲' },
  { id: 'hearth', label: '🔥 暖火' },
  { id: 'order_432', label: '🎵 432Hz' },
];

interface OrderPomodoroLampModalProps {
  readonly open: boolean;
  readonly state: RpgAppState;
  readonly initialTimerMode?: OrderLampTimerMode;
  readonly initialGoalId?: string;
  readonly onClose: () => void;
  readonly onCompletePomodoro: (minutes: number) => void;
  readonly onRecordGoalFocus?: (goalId: string, minutes: number) => void;
  readonly onDeliverQuest: (questId: string) => void;
  readonly onEngageQuest: (questId: string) => void;
  readonly onCaptureSpark: (text: string) => void;
  readonly onOpenModuleEquip: () => void;
  readonly onShowToast: (msg: string) => void;
}

export function OrderPomodoroLampModal({
  open,
  state,
  initialTimerMode = 'pomodoro',
  initialGoalId = '',
  onClose,
  onCompletePomodoro,
  onRecordGoalFocus,
  onDeliverQuest,
  onEngageQuest,
  onCaptureSpark,
  onOpenModuleEquip,
  onShowToast,
}: OrderPomodoroLampModalProps) {
  const lampUnlocked = isSystemModuleActive(state, 'order_pomodoro_lamp');
  const envCard = getEnvCardById(state.daily_draw.environment_card_id);
  const standardMinutes = envCard.focusMinutesOverride ?? 25;

  const [timerMode, setTimerMode] = useState<OrderLampTimerMode>(initialTimerMode);
  const [preset, setPreset] = useState<LampPresetId>('order25');
  const [totalSec, setTotalSec] = useState<number>(standardMinutes * 60);
  const [leftSec, setLeftSec] = useState<number>(standardMinutes * 60);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [lampLit, setLampLit] = useState(true);
  const [themeId, setThemeId] = useState<LampThemeId>('order_blue');
  const [brightness, setBrightness] = useState<number>(82);
  const [soundMode, setSoundMode] = useState<AmbientSoundId>('off');
  const [deskFullscreen, setDeskFullscreen] = useState(false);
  const [selectedQuestId, setSelectedQuestId] = useState<string>('');
  const [selectedGoalId, setSelectedGoalId] = useState<string>(initialGoalId);
  const [distractionInput, setDistractionInput] = useState('');
  const [justFinishedMinutes, setJustFinishedMinutes] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setTimerMode(initialTimerMode);
      if (initialGoalId) setSelectedGoalId(initialGoalId);
    }
  }, [open, initialTimerMode, initialGoalId]);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const soundCleanupRef = useRef<(() => void) | null>(null);
  const wakeLockRef = useRef<{ release?: () => Promise<void> } | null>(null);

  const activeQuests = useMemo(
    () => state.quests.filter((q) => q.status === 'active'),
    [state.quests]
  );

  // 自動選定第一件進行中的核心任務
  useEffect(() => {
    if (!selectedQuestId && activeQuests.length > 0) {
      setSelectedQuestId(activeQuests[0]!.id);
    } else if (selectedQuestId && !activeQuests.some((q) => q.id === selectedQuestId)) {
      setSelectedQuestId(activeQuests[0]?.id ?? '');
    }
  }, [activeQuests, selectedQuestId]);

  const selectedQuest = useMemo(
    () => activeQuests.find((q) => q.id === selectedQuestId) ?? null,
    [activeQuests, selectedQuestId]
  );

  const theme = useMemo(
    () => LAMP_THEMES.find((t) => t.id === themeId) ?? LAMP_THEMES[0]!,
    [themeId]
  );

  const todayPomodoros = state.dailyLog?.[getTodayKey()]?.pomodoros ?? 0;

  // 停止並釋放 Web Audio 環境音
  const stopAmbientAudio = useCallback(() => {
    if (soundCleanupRef.current) {
      try {
        soundCleanupRef.current();
      } catch {
        // ignore cleanup error
      }
      soundCleanupRef.current = null;
    }
  }, []);

  // 啟動零依賴 Web Audio 秩序白噪音／432Hz 音叉共振
  useEffect(() => {
    stopAmbientAudio();
    if (!open || !lampUnlocked || soundMode === 'off') return;
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = audioCtxRef.current ?? new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const masterGain = ctx.createGain();
      masterGain.gain.value = soundMode === 'order_432' ? 0.045 : 0.08;
      masterGain.connect(ctx.destination);

      if (soundMode === 'order_432') {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.value = 432;
        osc2.frequency.value = 648;
        const g2 = ctx.createGain();
        g2.gain.value = 0.25;
        osc1.connect(masterGain);
        osc2.connect(g2);
        g2.connect(masterGain);
        osc1.start();
        osc2.start();
        soundCleanupRef.current = () => {
          osc1.stop();
          osc2.stop();
          osc1.disconnect();
          osc2.disconnect();
          masterGain.disconnect();
        };
      } else {
        // 合成柔和粉紅／棕色噪音（雨聲或壁爐暖火）
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.025 * white) / 1.025;
          data[i] = soundMode === 'hearth' ? lastOut * 2.4 : (lastOut * 1.4 + white * 0.22);
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = soundMode === 'rain' ? 'bandpass' : 'lowpass';
        filter.frequency.value = soundMode === 'rain' ? 950 : 320;
        filter.Q.value = soundMode === 'rain' ? 0.65 : 0.9;

        source.connect(filter);
        filter.connect(masterGain);
        source.start();
        soundCleanupRef.current = () => {
          source.stop();
          source.disconnect();
          filter.disconnect();
          masterGain.disconnect();
        };
      }
    } catch {
      // ignore autoplay restriction
    }

    return stopAmbientAudio;
  }, [open, lampUnlocked, soundMode, stopAmbientAudio]);

  // 桌燈運作期間請求 Screen Wake Lock（讓手機放桌邊當實體秩序燈時螢幕不自動熄滅）
  useEffect(() => {
    if (!open || (!running && !deskFullscreen)) {
      if (wakeLockRef.current?.release) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      return;
    }
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (nav.wakeLock?.request) {
      void nav.wakeLock
        .request('screen')
        .then((lock) => {
          wakeLockRef.current = lock;
        })
        .catch(() => {
          // unsupported or denied
        });
    }
    return () => {
      if (wakeLockRef.current?.release) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [open, running, deskFullscreen]);

  // ESC 關閉或退出全螢幕桌燈
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (deskFullscreen) {
          setDeskFullscreen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, deskFullscreen, onClose]);

  const lifeGoals = useMemo(() => state.lifeOs?.goals ?? [], [state.lifeOs]);
  const selectedGoal = useMemo(
    () => lifeGoals.find((g) => g.id === selectedGoalId) ?? null,
    [lifeGoals, selectedGoalId]
  );

  // 番茄倒數 ＋ 正計時 雙模式核心計時器
  useEffect(() => {
    if (!running || !open) return;
    if (timerMode === 'stopwatch') {
      const timer = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
      return () => window.clearInterval(timer);
    }
    const timer = window.setInterval(() => {
      setLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setRunning(false);
          const mins = Math.max(1, Math.round(totalSec / 60));
          if (preset === 'rest5') {
            onShowToast('🌿 秩序休整完畢！身心已重新校準，準備點亮下一輪秩序藍光！');
            setThemeId('order_blue');
          } else {
            onCompletePomodoro(mins);
            if (selectedGoalId) {
              onRecordGoalFocus?.(selectedGoalId, mins);
            }
            setJustFinishedMinutes(mins);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    running,
    open,
    timerMode,
    totalSec,
    preset,
    selectedGoalId,
    onCompletePomodoro,
    onRecordGoalFocus,
    onShowToast,
  ]);

  const applyPreset = (id: LampPresetId) => {
    setRunning(false);
    setJustFinishedMinutes(null);
    setPreset(id);
    const mins =
      id === 'quick2'
        ? 2
        : id === 'order25'
          ? standardMinutes
          : id === 'deep50'
            ? 50
            : 5;
    setTotalSec(mins * 60);
    setLeftSec(mins * 60);
    if (id === 'rest5') {
      setThemeId('sanctuary_green');
    } else if (themeId === 'sanctuary_green') {
      setThemeId('order_blue');
    }
  };

  const handleSwitchTimerMode = (mode: OrderLampTimerMode) => {
    if (mode === timerMode) return;
    setRunning(false);
    setJustFinishedMinutes(null);
    setTimerMode(mode);
  };

  const handleFinishStopwatch = () => {
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    setRunning(false);
    setElapsedSec(0);
    onCompletePomodoro(mins);
    if (selectedGoalId) {
      onRecordGoalFocus?.(selectedGoalId, mins);
    }
    setJustFinishedMinutes(mins);
  };

  const handleFinishEarly = () => {
    if (preset === 'rest5') {
      setRunning(false);
      applyPreset('order25');
      return;
    }
    const elapsedMin = Math.max(1, Math.round((totalSec - leftSec) / 60));
    const creditMin = leftSec === totalSec ? Math.round(totalSec / 60) : Math.max(2, elapsedMin);
    setRunning(false);
    setLeftSec(0);
    onCompletePomodoro(creditMin);
    if (selectedGoalId) {
      onRecordGoalFocus?.(selectedGoalId, creditMin);
    }
    setJustFinishedMinutes(creditMin);
  };

  const handleCaptureDistraction = () => {
    const clean = distractionInput.trim();
    if (!clean) return;
    onCaptureSpark(`[秩序燈專注雜念] ${clean}`);
    setDistractionInput('');
  };

  if (!open) return null;

  // 若【OM01-016 秩序蕃茄燈】被拔除，顯示真實神具鎖定卡槽！
  if (!lampUnlocked) {
    const def = getSystemModuleArtifactByKey('order_pomodoro_lamp');
    const owned = def ? (state.collection[def.collectionId] ?? 0) > 0 : false;
    return (
      <div
        className="fixed inset-0 z-[155] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 citadel-fade"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="秩序蕃茄燈神具未裝備"
      >
        <div
          className="w-full max-w-[400px] rounded-2xl border-2 border-[var(--gold-dark)] bg-[#f7f0df] p-5 text-center space-y-3 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-[10px] citadel-sans font-bold tracking-[2px] text-[#1e3a8a]">
            ORDER POMODORO LAMP · 神具未裝備
          </div>
          {def && (
            <LongPressZoomCard
              card={{
                code: def.id,
                name: def.name,
                subtitle: def.slotLabel,
                rarity: def.rarity,
                glyph: def.glyph,
                accentColor: '#1e3a8a',
                effectTitle: def.systemEffectTitle,
                effectDesc: def.systemEffectDesc,
                flavorText: def.flavorText,
                ownedLabel: owned ? '✓ 已擁有（目前拔除）' : `未解鎖（✦ ${def.unlockCostShards}）`,
              }}
              className="mx-auto max-w-[250px] rounded-2xl border-2 border-[#1e3a8a] bg-[#fffef9] p-3.5 shadow-sm cursor-pointer"
            >
              <div className="text-4xl">{def.glyph}</div>
              <div className="text-sm font-bold text-[#1e3a8a] mt-1">{def.name}</div>
              <div className="text-[10px] citadel-sans text-[#6e604b] mt-0.5">
                {def.id} · {def.rarity}（長按放大看卡面）
              </div>
            </LongPressZoomCard>
          )}
          <p className="text-xs citadel-sans text-[#4a3f2f] leading-relaxed">
            <strong>「秩序蕃茄燈」</strong>由雅典娜系統神具 <strong>【OM01-016】</strong> 驅動。
            <br />
            {owned
              ? '你已擁有此神具，目前處於「拔除熄燈」狀態——插回即可重新點亮桌燈！'
              : '完成新手第 3 話（雅典娜防線）或前往系統神具槽兌換即可點亮！'}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="citadel-btn-ghost flex-1 !py-2 !text-xs">
              關閉
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenModuleEquip();
              }}
              className="citadel-btn-primary flex-1 !py-2 !text-xs"
            >
              {owned ? '🏮 立即裝回點燈' : '⚔️ 前往神具槽解鎖'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displaySec = timerMode === 'stopwatch' ? elapsedSec : leftSec;
  const mm = String(Math.floor(displaySec / 60)).padStart(2, '0');
  const ss = String(displaySec % 60).padStart(2, '0');
  const progress =
    timerMode === 'stopwatch'
      ? elapsedSec > 0
        ? Math.max(0.03, (elapsedSec % 3600) / 3600)
        : 0
      : totalSec > 0
        ? Math.max(0, Math.min(1, (totalSec - leftSec) / totalSec))
        : 0;
  const ringR = 86;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - progress);
  const glowOpacity = lampLit ? (brightness / 100) * (running ? 1 : 0.72) : 0.08;

  return (
    <div
      className={`fixed inset-0 z-[155] flex items-center justify-center citadel-fade transition-colors duration-500 ${
        deskFullscreen ? 'p-0' : 'p-2.5 sm:p-4 bg-black/80 backdrop-blur-md'
      }`}
      style={
        deskFullscreen
          ? {
              background: `radial-gradient(circle at 50% 35%, ${
                lampLit ? theme.glow : 'rgba(20,24,35,0.2)'
              } 0%, ${theme.bgTop} 52%, ${theme.bgBottom} 100%)`,
            }
          : undefined
      }
      onClick={() => {
        if (!deskFullscreen) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="雅典娜秩序蕃茄燈"
    >
      <div
        className={`relative overflow-y-auto text-[#f6f0e2] transition-all duration-300 flex flex-col ${
          deskFullscreen
            ? 'w-full h-full max-w-[540px] px-5 py-6 justify-between'
            : 'w-full max-w-[450px] max-h-[92dvh] rounded-[24px] border-2 border-[#c9a14a] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.75)] space-y-3'
        }`}
        style={
          deskFullscreen
            ? undefined
            : {
                background: `radial-gradient(circle at 50% 18%, ${
                  lampLit ? theme.glow : 'rgba(30,41,59,0.2)'
                } 0%, ${theme.bgTop} 46%, ${theme.bgBottom} 100%)`,
              }
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* 頂部秩序銘文列 */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-8 h-8 rounded-lg border-2 border-[#c9a14a] flex items-center justify-center text-sm font-bold shrink-0 shadow"
              style={{ backgroundColor: theme.primary }}
            >
              序
            </span>
            <div className="min-w-0">
              <div className="text-[9.5px] citadel-sans font-bold tracking-[2px] text-[#ebd49a] truncate">
                OM01-016 · ORDER POMODORO LAMP
              </div>
              <h2 className="text-sm sm:text-base font-bold text-[#fffdf7] truncate">
                雅典娜・秩序蕃茄燈
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLampLit((v) => !v)}
              className={`px-2 py-1 rounded-lg border text-[10.5px] citadel-sans font-bold cursor-pointer ${
                lampLit
                  ? 'border-[#ebd49a] bg-[#ebd49a]/20 text-[#fef3c7]'
                  : 'border-white/25 bg-white/5 text-white/60'
              }`}
              title={lampLit ? '熄滅桌燈光暈（保留計時）' : '點亮秩序琉璃桌燈'}
            >
              {lampLit ? '💡 亮燈' : '🌑 熄燈'}
            </button>
            <button
              type="button"
              onClick={() => setDeskFullscreen((v) => !v)}
              className="px-2 py-1 rounded-lg border border-[#c9a14a]/70 bg-black/30 hover:bg-white/10 text-[10.5px] citadel-sans font-bold text-[#ebd49a] cursor-pointer"
              title={deskFullscreen ? '退出全螢幕桌燈模式' : '展開為全螢幕桌邊秩序氛圍燈（螢幕常亮）'}
            >
              {deskFullscreen ? '⤢ 縮小' : '⛶ 桌燈'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉秩序蕃茄燈"
              className="w-7 h-7 rounded-full border border-white/25 bg-black/35 hover:bg-white/15 text-xs font-bold flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 雙模式切換膠囊：番茄鐘 | 正計時（MindKit 融合） */}
        <div
          className="grid grid-cols-2 p-1 rounded-full border border-[#c9a14a]/45 bg-black/35 shrink-0"
          role="tablist"
          aria-label="專注計時模式切換"
        >
          <button
            type="button"
            role="tab"
            aria-selected={timerMode === 'pomodoro'}
            onClick={() => handleSwitchTimerMode('pomodoro')}
            className={`py-1.5 rounded-full text-xs citadel-sans font-bold transition cursor-pointer ${
              timerMode === 'pomodoro'
                ? 'bg-[#ebd49a] text-[#1c160e] shadow'
                : 'text-white/75 hover:text-white'
            }`}
          >
            🍅 番茄鐘（倒數）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={timerMode === 'stopwatch'}
            onClick={() => handleSwitchTimerMode('stopwatch')}
            className={`py-1.5 rounded-full text-xs citadel-sans font-bold transition cursor-pointer ${
              timerMode === 'stopwatch'
                ? 'bg-[#ebd49a] text-[#1c160e] shadow'
                : 'text-white/75 hover:text-white'
            }`}
          >
            ⏱️ 正計時（自由累積）
          </button>
        </div>

        {/* 核心：新藝術琉璃秩序蕃茄燈 SVG ＋ 呼吸光暈 ＋ 進度環 ＋ 倒數／正計時數字 */}
        <div className="relative flex flex-col items-center justify-center py-1.5">
          {/* 動態環境光暈 */}
          <div
            aria-hidden="true"
            className={`absolute w-56 h-56 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
              running && lampLit ? 'animate-pulse' : ''
            }`}
            style={{
              background: theme.glow,
              opacity: glowOpacity,
              transform: `scale(${0.85 + (brightness / 100) * 0.35})`,
            }}
          />

          <div className="relative w-[212px] h-[212px] flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
              <defs>
                <radialGradient id="orderLampCore" cx="50%" cy="42%" r="55%">
                  <stop offset="0%" stopColor={lampLit ? '#ffffff' : '#64748b'} stopOpacity={lampLit ? 0.95 : 0.25} />
                  <stop offset="48%" stopColor={lampLit ? theme.core : '#334155'} stopOpacity={lampLit ? 0.72 : 0.2} />
                  <stop offset="100%" stopColor={theme.primary} stopOpacity={lampLit ? 0.88 : 0.35} />
                </radialGradient>
              </defs>

              {/* 外圈秩序進度軌道 */}
              <circle
                cx="100"
                cy="100"
                r={ringR}
                fill="none"
                stroke="rgba(235, 212, 154, 0.18)"
                strokeWidth="5"
              />
              {/* 動態進度弧 */}
              <circle
                cx="100"
                cy="100"
                r={ringR}
                fill="none"
                stroke="#ebd49a"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                transform="rotate(-90 100 100)"
                style={{ transition: 'stroke-dashoffset 0.5s linear' }}
              />

              {/* 新藝術琉璃番茄燈頂冠 */}
              <path d="M92 32 Q100 20 108 32" fill="none" stroke="#c9a14a" strokeWidth="3" strokeLinecap="round" />
              <circle cx="100" cy="24" r="4" fill="#ebd49a" />
              {/* 番茄葉蒂造型古金燈蓋 */}
              <path
                d="M72 48 Q100 34 128 48 L120 56 Q100 48 80 56 Z"
                fill="#c9a14a"
                stroke="#fff7df"
                strokeWidth="1"
              />

              {/* 琉璃燈罩主體（圓潤秩序番茄輪廓） */}
              <path
                d="M54 96 C54 62 74 50 100 50 C126 50 146 62 146 96 C146 130 124 148 100 148 C76 148 54 130 54 96 Z"
                fill="url(#orderLampCore)"
                stroke="#ebd49a"
                strokeWidth="2.4"
                style={{ opacity: lampLit ? Math.max(0.42, brightness / 100) : 0.32 }}
              />

              {/* 雅典娜埃癸斯秩序格紋（對稱幾何線） */}
              <path
                d="M100 50 L100 148 M68 68 Q100 78 132 68 M60 100 Q100 112 140 100 M72 130 Q100 138 128 130"
                fill="none"
                stroke="rgba(255, 248, 224, 0.32)"
                strokeWidth="1.2"
              />

              {/* 古銅底座 */}
              <path
                d="M76 148 L124 148 L132 164 L68 164 Z"
                fill="#2c2317"
                stroke="#c9a14a"
                strokeWidth="2"
              />
              <rect x="62" y="164" width="76" height="9" rx="4" fill="#c9a14a" />
            </svg>

            {/* 燈罩正中央清晰數字 */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-2">
              <div
                className="text-4xl font-bold tracking-wider tabular-nums drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                style={{ color: '#fffef9' }}
              >
                {mm}:{ss}
              </div>
              <div className="text-[10px] citadel-sans font-bold tracking-widest text-[#fef3c7] mt-1 px-2 py-0.5 rounded-full bg-black/45 border border-[#ebd49a]/40">
                {timerMode === 'stopwatch'
                  ? running
                    ? '⏱️ 心流正計時累積中'
                    : elapsedSec > 0
                      ? '⏸ 正計時已暫停'
                      : '⏱️ 自由心流正計時'
                  : running
                    ? preset === 'rest5'
                      ? '🌿 秩序休整中'
                      : '🛡️ 埃癸斯專注護盾'
                    : leftSec === 0
                      ? '✦ 本輪圓滿點燈'
                      : theme.badgeText}
              </div>
            </div>
          </div>

          {/* 今日點燈軌跡（4 盞燈芯） */}
          <div className="flex items-center gap-2 text-[11px] citadel-sans text-[#ebd49a] mt-1">
            <span>今日點燈：</span>
            <span className="tracking-widest">
              {Array.from({ length: 4 }, (_, i) => (i < todayPomodoros % 4 || (todayPomodoros > 0 && todayPomodoros % 4 === 0) ? '🏮' : '○')).join(' ')}
            </span>
            <span className="text-[#cbd5e1]">（累積 {state.pomodoroCount} 輪）</span>
          </div>
          {selectedGoal && (
            <div className="mt-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[10.5px] citadel-sans text-emerald-200 font-bold">
              🎯 綁定目標：{selectedGoal.title}（{selectedGoal.current}/{selectedGoal.target} {selectedGoal.unit}）
            </div>
          )}
        </div>

        {/* 專注完畢慶祝與直連簽收條 */}
        {justFinishedMinutes !== null && (
          <div className="rounded-xl border border-emerald-400/70 bg-emerald-950/75 px-3 py-2 space-y-1.5 text-xs citadel-sans">
            <div className="font-bold text-emerald-200">
              ✦ 秩序蕃茄燈完成 {justFinishedMinutes} 分鐘專注！已入帳 XP・碎片・星輝・+8💎・+15🔷・+2 WIS
              {selectedGoal ? `（已記入「${selectedGoal.title}」專注里程）` : ''}！
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedQuest && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onDeliverQuest(selectedQuest.id);
                      setJustFinishedMinutes(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-[11px] cursor-pointer"
                  >
                    ✅ 立即簽收【{selectedQuest.title.slice(0, 12)}】
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEngageQuest(selectedQuest.id);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                  >
                    ⚔️ 發起遭遇戰破局
                  </button>
                </>
              )}
              {timerMode === 'pomodoro' && (
                <button
                  type="button"
                  onClick={() => applyPreset('rest5')}
                  className="px-2.5 py-1 rounded-lg bg-white/15 text-white font-bold text-[11px] cursor-pointer"
                >
                  🌿 進入 5 分鐘秩序休整
                </button>
              )}
            </div>
          </div>
        )}

        {/* 主控制按鈕列 */}
        {timerMode === 'stopwatch' ? (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setJustFinishedMinutes(null);
                setRunning((v) => !v);
              }}
              className="col-span-2 py-2.5 rounded-xl border-2 border-[#ebd49a] font-bold text-sm citadel-sans shadow-lg cursor-pointer transition hover:brightness-110"
              style={{
                background: running
                  ? 'linear-gradient(135deg, #991b1b, #7f1d1d)'
                  : `linear-gradient(135deg, ${theme.primary}, #c9a14a)`,
                color: '#fffef9',
              }}
            >
              {running ? '⏸ 暫停正計時' : elapsedSec > 0 ? '▶ 繼續正計時' : '⏱️ 啟動正計時'}
            </button>
            {elapsedSec > 0 ? (
              <button
                type="button"
                onClick={handleFinishStopwatch}
                className="py-2.5 rounded-xl border border-emerald-400 bg-emerald-600/85 hover:bg-emerald-500 text-xs citadel-sans font-bold text-white cursor-pointer"
              >
                ✓ 結束結算
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setElapsedSec(0);
                  setJustFinishedMinutes(null);
                }}
                className="py-2.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/15 text-xs citadel-sans font-bold text-[#f6f0e2] cursor-pointer"
              >
                ↺ 歸零
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                if (leftSec === 0) setLeftSec(totalSec);
                setJustFinishedMinutes(null);
                setRunning((v) => !v);
              }}
              className="col-span-2 py-2.5 rounded-xl border-2 border-[#ebd49a] font-bold text-sm citadel-sans shadow-lg cursor-pointer transition hover:brightness-110"
              style={{
                background: running
                  ? 'linear-gradient(135deg, #991b1b, #7f1d1d)'
                  : `linear-gradient(135deg, ${theme.primary}, #c9a14a)`,
                color: '#fffef9',
              }}
            >
              {running ? '⏸ 暫停秩序計時' : leftSec < totalSec && leftSec > 0 ? '▶ 繼續點燈專注' : '🏮 點亮秩序蕃茄燈'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setLeftSec(totalSec);
                setJustFinishedMinutes(null);
              }}
              className="py-2.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/15 text-xs citadel-sans font-bold text-[#f6f0e2] cursor-pointer"
            >
              ↺ 重設
            </button>
          </div>
        )}

        {/* 4 種戰術時長切換（番茄鐘模式）或正計時快速提示 */}
        {timerMode === 'pomodoro' ? (
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'quick2', label: '⚔️ 2分拔刀' },
                { id: 'order25', label: `🔵 ${standardMinutes}分秩序` },
                { id: 'deep50', label: '🔥 50分攻堅' },
                { id: 'rest5', label: '🌿 5分休整' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`py-1.5 px-1 rounded-lg text-[10.5px] citadel-sans font-bold border cursor-pointer transition ${
                  preset === p.id
                    ? 'border-[#ebd49a] bg-[#ebd49a]/25 text-[#fffef9]'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[10.5px] citadel-sans text-white/80">
            <span>⏱️ 不限時長自由心流，隨時點「✓ 結束結算」即可入帳</span>
            {elapsedSec > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setElapsedSec(0);
                }}
                className="text-[#ebd49a] underline shrink-0 cursor-pointer"
              >
                歸零
              </button>
            )}
          </div>
        )}

        {/* 光色主題 ＋ 亮度滑桿 ＋ 白噪音環境音 */}
        <div className="rounded-xl border border-[#c9a14a]/40 bg-black/30 p-2.5 space-y-2">
          <div className="grid grid-cols-4 gap-1">
            {LAMP_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`py-1 px-1 rounded-lg text-[10px] citadel-sans font-bold border cursor-pointer ${
                  themeId === t.id
                    ? 'border-[#ebd49a] bg-white/20 text-white'
                    : 'border-white/10 bg-white/5 text-white/70'
                }`}
              >
                {t.glyph} {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[10.5px] citadel-sans text-[#ebd49a]">
            <span className="shrink-0">🔆 燈光亮度</span>
            <input
              type="range"
              min={25}
              max={100}
              value={brightness}
              onChange={(e) => {
                setBrightness(Number(e.target.value));
                if (!lampLit) setLampLit(true);
              }}
              aria-label="調整秩序蕃茄燈光暈亮度"
              className="flex-1 accent-[#ebd49a] cursor-pointer"
            />
            <span className="w-8 text-right tabular-nums">{brightness}%</span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {SOUND_MODES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSoundMode(s.id)}
                className={`py-1 px-1 rounded-lg text-[10px] citadel-sans font-bold border cursor-pointer ${
                  soundMode === s.id
                    ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100'
                    : 'border-white/10 bg-white/5 text-white/70'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* 非全螢幕時顯示：綁定 2×2 四象限任務 ＋ 綁定人生目標 ＋ 防分心雜念攔截 */}
        {!deskFullscreen && (
          <div className="space-y-2">
            <div className="rounded-xl border border-white/15 bg-white/5 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px] citadel-sans text-[#ebd49a]">
                <span>🎯 綁定 2×2 四象限任務（燈下推進）</span>
                {timerMode === 'pomodoro' && running && preset !== 'rest5' && (
                  <button
                    type="button"
                    onClick={handleFinishEarly}
                    className="text-[10px] underline text-emerald-300 cursor-pointer"
                  >
                    提前完成結算 ›
                  </button>
                )}
              </div>
              {activeQuests.length > 0 ? (
                <select
                  value={selectedQuestId}
                  onChange={(e) => setSelectedQuestId(e.target.value)}
                  aria-label="選擇綁定的四象限任務"
                  className="w-full rounded-lg border border-[#c9a14a]/50 bg-[#141925] text-[#fffdf7] text-xs px-2.5 py-1.5 outline-none"
                >
                  {activeQuests.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title} (+{q.xp} XP)
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-[11px] citadel-sans text-white/65">
                  目前尚無進行中四象限任務，可直接進行純粹專注遠征領取 XP 與法力！
                </div>
              )}

              {lifeGoals.length > 0 && (
                <div className="pt-1 border-t border-white/10 space-y-1">
                  <div className="text-[10px] citadel-sans text-emerald-200/90">
                    📈 同步累計至「生命星盤儀」目標進度：
                  </div>
                  <select
                    value={selectedGoalId}
                    onChange={(e) => setSelectedGoalId(e.target.value)}
                    aria-label="選擇同步累計的人生目標"
                    className="w-full rounded-lg border border-emerald-400/45 bg-[#111c1b] text-[#ecfdf5] text-xs px-2.5 py-1.5 outline-none"
                  >
                    <option value="">（不綁定目標，僅計入常規專注）</option>
                    {lifeGoals.map((g) => (
                      <option key={g.id} value={g.id}>
                        🎯 {g.title} ({g.current}/{g.target} {g.unit} · 已專注 {g.focusMinutes} 分)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="text-[10px] citadel-sans text-sky-200/85">
                🛡️ 防打斷宣言：{state.focusVow}
              </div>
            </div>

            {/* 雜念攔截條（水星全息誘餌概念，不打斷當前計時） */}
            <div className="flex gap-1.5">
              <input
                type="text"
                value={distractionInput}
                onChange={(e) => setDistractionInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCaptureDistraction()}
                placeholder="💭 專注時突然想到雜事？先丟進靈感箱不中斷心流…"
                className="flex-1 rounded-lg border border-white/20 bg-black/35 px-2.5 py-1.5 text-xs text-white placeholder:text-white/45 outline-none focus:border-[#ebd49a]"
              />
              <button
                type="button"
                disabled={!distractionInput.trim()}
                onClick={handleCaptureDistraction}
                className="px-2.5 py-1.5 rounded-lg bg-[#c9a14a] text-[#1c160e] text-[11px] citadel-sans font-bold disabled:opacity-40 cursor-pointer shrink-0"
              >
                暫存
              </button>
            </div>
          </div>
        )}

        {deskFullscreen && (selectedQuest || selectedGoal) && (
          <div className="text-center text-xs citadel-sans text-[#ebd49a]/90 pb-2 space-y-0.5">
            {selectedQuest && (
              <div>
                🎯 正在推進：<strong>{selectedQuest.title}</strong>
              </div>
            )}
            {selectedGoal && (
              <div className="text-emerald-200">
                📈 目標累計：{selectedGoal.title}（{selectedGoal.current}/{selectedGoal.target} {selectedGoal.unit}）
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
