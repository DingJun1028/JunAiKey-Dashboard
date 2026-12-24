export type PreferredStartTab =
  | 'hub'
  | 'quests'
  | 'oaths'
  | 'domains'
  | 'gennie'
  | 'chronicle'
  | 'starchart'
  | 'seals'
  | 'settings';

export interface PlayerPreferences {
  readonly defaultTab: PreferredStartTab;
  readonly aiStreamingEnabled: boolean;
  readonly autoRelayErrorLogs: boolean;
  readonly reducedMotion: boolean;
  readonly compactMode: boolean;
  readonly dailyCheckinBanner: boolean;
}

const PREFS_KEY = 'omnicitadel_prefs_v1';

export const DEFAULT_PLAYER_PREFS: PlayerPreferences = {
  defaultTab: 'hub',
  aiStreamingEnabled: true,
  autoRelayErrorLogs: true,
  reducedMotion: false,
  compactMode: false,
  dailyCheckinBanner: true,
};

export function loadPlayerPrefs(): PlayerPreferences {
  if (typeof localStorage === 'undefined') return DEFAULT_PLAYER_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PLAYER_PREFS;
    const parsed = JSON.parse(raw) as Partial<PlayerPreferences>;
    const validTabs: readonly PreferredStartTab[] = [
      'hub',
      'quests',
      'oaths',
      'domains',
      'gennie',
      'chronicle',
      'starchart',
      'seals',
      'settings',
    ];
    return {
      defaultTab: parsed.defaultTab && validTabs.includes(parsed.defaultTab) ? parsed.defaultTab : 'hub',
      aiStreamingEnabled: typeof parsed.aiStreamingEnabled === 'boolean' ? parsed.aiStreamingEnabled : true,
      autoRelayErrorLogs: typeof parsed.autoRelayErrorLogs === 'boolean' ? parsed.autoRelayErrorLogs : true,
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : false,
      compactMode: typeof parsed.compactMode === 'boolean' ? parsed.compactMode : false,
      dailyCheckinBanner: typeof parsed.dailyCheckinBanner === 'boolean' ? parsed.dailyCheckinBanner : true,
    };
  } catch {
    return DEFAULT_PLAYER_PREFS;
  }
}

export function applyPlayerPrefsToDom(prefs: PlayerPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (prefs.reducedMotion) {
    root.setAttribute('data-reduced-motion', 'true');
  } else {
    root.removeAttribute('data-reduced-motion');
  }
  if (prefs.compactMode) {
    root.setAttribute('data-compact', 'true');
  } else {
    root.removeAttribute('data-compact');
  }
}

export function savePlayerPrefs(prefs: PlayerPreferences): PlayerPreferences {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }
  applyPlayerPrefsToDom(prefs);
  return prefs;
}

export function resetPlayerPrefs(): PlayerPreferences {
  return savePlayerPrefs(DEFAULT_PLAYER_PREFS);
}
