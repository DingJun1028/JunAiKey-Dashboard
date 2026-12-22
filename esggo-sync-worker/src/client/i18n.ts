// 簡易 i18n：繁中為預設，可擴充英文
export type Locale = 'zh-TW' | 'en';

const dict: Record<Locale, Record<string, string>> = {
  'zh-TW': {
    'app.title': 'JunAiKey 個人生產力工作台',
    'capture': '極速捕捉',
    'export': '匯出資料',
  },
  en: {
    'app.title': 'JunAiKey Personal Productivity Workbench',
    'capture': 'Quick Capture',
    'export': 'Export Data',
  },
};

let current: Locale = 'zh-TW';

export function setLocale(locale: Locale) {
  current = locale;
}

export function t(key: string): string {
  return dict[current]?.[key] ?? key;
}