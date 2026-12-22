// 簡易 i18n：繁中為預設，可擴充英文
export type Locale = 'zh-TW' | 'en';

const dict: Record<Locale, Record<string, string>> = {
  'zh-TW': {
    'app.title': 'JunAiKey 個人生產力工作台',
    'capture': '極速捕捉',
    'export': '匯出資料',
    'conflict.close': '關閉衝突提示',
    'conflict.prefix': '⚠️ 衝突',
    'merkle.verify': '校驗 Merkle Root',
    'merkle.calculating': '計算中…',
    'lock': '鎖定版面',
    'unlock': '已鎖定 (Alt+L)',
    'locale.toggle': '切換語言',
  },
  en: {
    'app.title': 'JunAiKey Personal Productivity Workbench',
    'capture': 'Quick Capture',
    'export': 'Export Data',
    'conflict.close': 'Dismiss conflict notice',
    'conflict.prefix': '⚠️ Conflict',
    'merkle.verify': 'Verify Merkle Root',
    'merkle.calculating': 'Calculating…',
    'lock': 'Lock layout',
    'unlock': 'Locked (Alt+L)',
    'locale.toggle': 'Switch language',
  },
};

let current: Locale = 'zh-TW';

export function setLocale(locale: Locale) {
  current = locale;
}

export function getLocale(): Locale {
  return current;
}

export function t(key: string): string {
  return dict[current]?.[key] ?? key;
}