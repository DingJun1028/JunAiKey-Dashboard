import type { CitadelLocale } from '../citadelI18n';
import {
  DEFAULT_PLAYER_PREFS,
  type PlayerPreferences,
  type PreferredStartTab,
} from '../playerPrefs';

interface SystemSettingsModalProps {
  readonly open: boolean;
  readonly locale: CitadelLocale;
  readonly soundOn: boolean;
  readonly difficultyLabel: string;
  readonly focusVow: string;
  readonly prefs: PlayerPreferences;
  readonly onClose: () => void;
  readonly onToggleLocale: () => void;
  readonly onToggleSound: () => void;
  readonly onCycleDifficulty: () => void;
  readonly onChangeFocusVow: (vow: string) => void;
  readonly onUpdatePrefs: (next: PlayerPreferences) => void;
  readonly onResetPrefs: () => void;
  readonly onExportSave: () => void;
  readonly onOpenSaas: () => void;
}

const START_TAB_OPTIONS: readonly { readonly id: PreferredStartTab; readonly zh: string; readonly en: string }[] = [
  { id: 'hub', zh: '主堡中樞', en: 'Citadel Hub' },
  { id: 'quests', zh: '特急件', en: 'Quests' },
  { id: 'oaths', zh: '奉獻契約', en: 'Oaths' },
  { id: 'domains', zh: '神域建設', en: 'Domains' },
  { id: 'gennie', zh: '萬能精靈', en: 'OmniGennie' },
  { id: 'chronicle', zh: '萬能智庫', en: 'OmniNote' },
  { id: 'starchart', zh: '英雄星盤', en: 'Star Chart' },
  { id: 'seals', zh: '聖典寶庫', en: 'Vault & Runes' },
  { id: 'settings', zh: '系統中心', en: 'System Center' },
];

export function SystemSettingsModal({
  open,
  locale,
  soundOn,
  difficultyLabel,
  focusVow,
  prefs,
  onClose,
  onToggleLocale,
  onToggleSound,
  onCycleDifficulty,
  onChangeFocusVow,
  onUpdatePrefs,
  onResetPrefs,
  onExportSave,
  onOpenSaas,
}: SystemSettingsModalProps) {
  if (!open) return null;

  const togglePref = (key: keyof Omit<PlayerPreferences, 'defaultTab'>) => {
    onUpdatePrefs({ ...prefs, [key]: !prefs[key] });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="System Settings and Player Preferences"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[var(--gold)] bg-[#fffdf7] text-[var(--ink)] shadow-2xl p-4 sm:p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border-line)] pb-3">
          <div>
            <div className="text-[10.5px] citadel-sans font-bold tracking-widest text-[var(--gold-dark)] uppercase">
              SYSTEM SETTINGS · PREFERENCES
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--ink)]">
              {locale === 'en' ? 'System Settings & Player Preferences' : '系統設置與玩家偏好中心'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="citadel-btn-ghost !py-1 !px-2.5 !text-xs"
            aria-label="關閉"
          >
            ✕
          </button>
        </div>

        {/* 1. 介面、語言與感官偏好 */}
        <section className="citadel-panel space-y-2.5">
          <div className="text-xs font-bold text-[var(--gold-dark)]">
            🎨 {locale === 'en' ? 'Interface & Audio' : '介面、語言與感官偏好'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleLocale}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Language' : '顯示語言'}</span>
              <strong>{locale === 'en' ? 'English' : '繁體中文'}</strong>
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Chord Audio' : '和弦音效'}</span>
              <strong>{soundOn ? (locale === 'en' ? 'On' : '開啟') : locale === 'en' ? 'Muted' : '靜音'}</strong>
            </button>
            <button
              type="button"
              onClick={() => togglePref('compactMode')}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Compact Layout' : '精簡資訊密度'}</span>
              <strong>{prefs.compactMode ? 'ON' : 'OFF'}</strong>
            </button>
            <button
              type="button"
              onClick={() => togglePref('reducedMotion')}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Reduced Motion' : '減少動態特效'}</span>
              <strong>{prefs.reducedMotion ? 'ON' : 'OFF'}</strong>
            </button>
          </div>
        </section>

        {/* 2. 遊戲與起始分頁偏好 */}
        <section className="citadel-panel space-y-2.5">
          <div className="text-xs font-bold text-[var(--gold-dark)]">
            🎮 {locale === 'en' ? 'Gameplay & Focus' : '冒險與專注偏好'}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] citadel-sans font-bold text-[var(--ink-muted)]">
              {locale === 'en' ? 'Default Startup Tab' : '進入系統預設分頁'}
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {START_TAB_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ ...prefs, defaultTab: opt.id })}
                  className={`citadel-tab-btn !py-1.5 !text-[10.5px] ${
                    prefs.defaultTab === opt.id ? 'active' : ''
                  }`}
                >
                  {locale === 'en' ? opt.en : opt.zh}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onCycleDifficulty}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Difficulty Mode' : '冒險難度模式'}</span>
              <strong className="truncate ml-2">{difficultyLabel}</strong>
            </button>
            <button
              type="button"
              onClick={() => togglePref('dailyCheckinBanner')}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Daily Check-in Hint' : '每日燈塔提醒'}</span>
              <strong>{prefs.dailyCheckinBanner ? 'ON' : 'OFF'}</strong>
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] citadel-sans font-bold text-[var(--ink-muted)]">
              {locale === 'en' ? 'Default Focus Vow (Pomodoro)' : '預設番茄遠征・居合防打斷宣言'}
            </label>
            <input
              type="text"
              value={focusVow}
              onChange={(e) => onChangeFocusVow(e.target.value)}
              placeholder="例：雜事先丟收件匣，專注完成眼前這張牌"
              className="citadel-input !py-1.5 !text-xs"
            />
          </div>
        </section>

        {/* 3. AI 與雲端可觀測性偏好 */}
        <section className="citadel-panel space-y-2">
          <div className="text-xs font-bold text-[var(--gold-dark)]">
            ☁ {locale === 'en' ? 'Cloudflare AI & Observability' : 'Cloudflare AI 與診斷偏好'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => togglePref('aiStreamingEnabled')}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Workers AI SSE Stream' : 'OmniGennie SSE 串流'}</span>
              <strong>{prefs.aiStreamingEnabled ? 'ON' : 'OFF'}</strong>
            </button>
            <button
              type="button"
              onClick={() => togglePref('autoRelayErrorLogs')}
              className="citadel-btn-ghost !py-2 !text-xs flex items-center justify-between"
            >
              <span>{locale === 'en' ? 'Auto Error Telemetry' : '錯誤日誌雲端上報'}</span>
              <strong>{prefs.autoRelayErrorLogs ? 'ON' : 'OFF'}</strong>
            </button>
          </div>
        </section>

        {/* 4. 資料與帳戶動作 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-line)]">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={onExportSave} className="citadel-btn-ghost !py-1.5 !px-2.5 !text-xs">
              ⬇ {locale === 'en' ? 'Export Backup' : '匯出存檔'}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSaas();
              }}
              className="citadel-btn-ghost !py-1.5 !px-2.5 !text-xs"
            >
              SaaS 帳號與方案
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdatePrefs(DEFAULT_PLAYER_PREFS);
              onResetPrefs();
            }}
            className="citadel-btn-ghost !py-1.5 !px-2.5 !text-xs text-rose-700"
          >
            ↺ {locale === 'en' ? 'Reset Defaults' : '恢復預設值'}
          </button>
        </div>
      </div>
    </div>
  );
}
