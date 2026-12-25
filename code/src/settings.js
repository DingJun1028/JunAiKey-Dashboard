// 應用設定（AI 寫作風格、通知開關）— 全站單一來源。
// 儲存在 user_documents 的 settings / app-settings；SettingsPage 寫入，
// AI 轉接器與通知監聽器讀取，確保設定真的影響行為。
import { db } from './backend/dbSupabase.js';

const COLLECTION = 'settings';
const KEY = 'app-settings';

export const AI_TONES = [
  { key: 'professional', label: '專業', hint: '客觀、專業的企業永續報告語氣', prompt: '請使用專業、客觀的企業永續報告語氣。' },
  { key: 'friendly', label: '友善', hint: '親切、容易理解的說明語氣', prompt: '請使用友善、親切、容易理解的語氣。' },
  { key: 'formal', label: '正式', hint: '嚴謹、正式的書面語氣', prompt: '請使用嚴謹、正式的書面語氣。' },
  { key: 'concise', label: '精簡', hint: '重點條列、避免冗長', prompt: '請使用精簡、重點式條列的語氣，避免冗長。' },
];

export const DEFAULT_SETTINGS = Object.freeze({
  language: 'zh-TW',
  notifications: true,
  aiTone: 'professional',
});

const KNOWN_KEYS = Object.keys(DEFAULT_SETTINGS);
const listeners = new Set();

let cached = null;
let inflight = null;

function pickSettings(source) {
  const out = { ...DEFAULT_SETTINGS };
  for (const key of KNOWN_KEYS) {
    if (source && source[key] !== undefined) out[key] = source[key];
  }
  return out;
}

function emit() {
  for (const fn of listeners) {
    try { fn(cached); } catch (e) { /* 個別監聽器失敗不影響其他 */ }
  }
}

/** 讀取設定（第一次讀資料庫，之後用快取）。讀取失敗時退回預設值，不拋錯。 */
export async function loadSettings({ force = false } = {}) {
  if (cached && !force) return cached;
  if (inflight) return inflight;
  inflight = (async () => {
    let saved = null;
    try {
      saved = await db.get(COLLECTION, KEY);
    } catch (e) {
      saved = null;
    }
    cached = pickSettings(saved);
    emit();
    return cached;
  })();
  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

/** 儲存設定：先寫入資料庫，成功後更新快取並通知監聽器；失敗則拋錯，不改快取。 */
export async function saveSettings(patch = {}) {
  const current = await loadSettings();
  const next = pickSettings({ ...current, ...patch });
  const { language, notifications, aiTone } = next;
  await db.upsert(COLLECTION, { language, notifications, aiTone }, KEY);
  cached = next;
  emit();
  return next;
}

/** 訂閱設定變更（套用或切換後立即觸發）。回傳取消訂閱函式。 */
export function subscribeSettings(fn) {
  listeners.add(fn);
  if (cached) {
    try { fn(cached); } catch (e) { /* ignore */ }
  }
  return () => listeners.delete(fn);
}

export function getCachedSettings() {
  return cached;
}

/** 依風格代碼取得要附加到 AI 提示詞的語氣指示。 */
export function aiTonePrompt(toneKey) {
  const tone = AI_TONES.find(t => t.key === toneKey) || AI_TONES[0];
  return tone.prompt;
}
