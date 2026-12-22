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
    'merkle.label': 'Merkle',
    'merkle.items': '筆',
    'lock': '鎖定版面',
    'unlock': '已鎖定 (Alt+L)',
    'locale.toggle': '切換語言',
    'typebox.line': 'TypeBox AOT · neverthrow · Cloudflare Workers',
    'summary.week': '本週完成',
    'summary.items': '項',
    'summary.alchemy': '煉金',
    'summary.cards': '張',
    'summary.archive': '歸檔',
    'summary.records': '筆',
    'summary.energy': '近 7 日精力：',
    'temporal.echo': '時空回音',
    'energy.filter': '精力濾鏡 (valence:',
    'energy.resonance': '共振：',
    'entity.counts': '實體數量統計',
    'inbox.title': '熵減煉金爐 — 收件匣',
    'inbox.promote.task': '轉任務',
    'inbox.promote.card': '煉金',
    'inbox.archive': '歸檔',
    'inbox.title.task': '轉為任務',
    'inbox.title.card': '昇華為知識卡牌',
    'inbox.title.archive': '熵減歸檔留痕',
    'btn.add': '+ 新增',
    'btn.add.audit': '+ 新增稽核紀錄',
    'btn.add.memory': '+ 新增記憶',
    'btn.add.comm': '+ 新增溝通',
    'btn.add.evo': '+ 新增熵減報告',
    'card.knowledge': '知識與技能卡牌',
    'card.recommended': '推薦',
    'card.element': '元素 #',
    'audit.noremark': '無備註',
    'float.capture': '捕捉 (Alt+1)',
    'float.task': '任務 (Alt+2)',
    'float.card': '卡牌 (Alt+3)',
    'truth.lock': '真相鎖',
    'truth.locked': '已封印',
    'truth.merkle': 'Merkle (Alt+M)',
    'truth.lock.alt': '已鎖定 (Alt+L)',
    'truth.lock.title': 'SHA-256 封印當前聚焦狀態',
    'close': '✕',
  },
  en: {
    'app.title': 'JunAiKey Personal Productivity Workbench',
    'capture': 'Quick Capture',
    'export': 'Export Data',
    'conflict.close': 'Dismiss conflict notice',
    'conflict.prefix': '⚠️ Conflict',
    'merkle.verify': 'Verify Merkle Root',
    'merkle.calculating': 'Calculating…',
    'merkle.label': 'Merkle',
    'merkle.items': 'items',
    'lock': 'Lock layout',
    'unlock': 'Locked (Alt+L)',
    'locale.toggle': 'Switch language',
    'typebox.line': 'TypeBox AOT · neverthrow · Cloudflare Workers',
    'summary.week': 'Completed this week',
    'summary.items': 'items',
    'summary.alchemy': 'Alchemy',
    'summary.cards': 'cards',
    'summary.archive': 'Archived',
    'summary.records': 'records',
    'summary.energy': '7-day energy:',
    'temporal.echo': 'Temporal Echo',
    'energy.filter': 'Energy filter (valence:',
    'energy.resonance': 'Resonance:',
    'entity.counts': 'Entity counts',
    'inbox.title': 'Entropy Alchemy — Inbox',
    'inbox.promote.task': 'To task',
    'inbox.promote.card': 'Alchemy',
    'inbox.archive': 'Archive',
    'inbox.title.task': 'Promote to task',
    'inbox.title.card': 'Promote to knowledge card',
    'inbox.title.archive': 'Entropy archive with audit trail',
    'btn.add': '+ Add',
    'btn.add.audit': '+ Add audit log',
    'btn.add.memory': '+ Add memory',
    'btn.add.comm': '+ Add communication',
    'btn.add.evo': '+ Add evolution report',
    'card.knowledge': 'Knowledge & skill cards',
    'card.recommended': 'Recommended',
    'card.element': 'Element #',
    'audit.noremark': 'No remark',
    'float.capture': 'Capture (Alt+1)',
    'float.task': 'Task (Alt+2)',
    'float.card': 'Card (Alt+3)',
    'truth.lock': 'Truth Lock',
    'truth.locked': 'Sealed',
    'truth.merkle': 'Merkle (Alt+M)',
    'truth.lock.alt': 'Locked (Alt+L)',
    'truth.lock.title': 'SHA-256 seal current focus state',
    'close': '✕',
  },
};

let current: Locale = 'zh-TW';
try {
  const saved = (typeof localStorage !== 'undefined') ? localStorage.getItem('locale') : null;
  if (saved === 'zh-TW' || saved === 'en') current = saved as Locale;
} catch {}

export function setLocale(locale: Locale) {
  current = locale;
  try { localStorage.setItem('locale', locale); } catch {}
}

export function getLocale(): Locale {
  return current;
}

export function t(key: string): string {
  return dict[current]?.[key] ?? key;
}