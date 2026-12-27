/**
 * OmniManga 萬能漫畫閱讀進度橋接（omnimanga.html → 主城）。
 *
 * 發送端：frontend/omnimanga.html 於換話時寫入 localStorage `omnimanga_progress_v1`，
 * 並於 BroadcastChannel('omnikey-unified-bridge') 廣播 `{ type: 'manga_progress', ... }`。
 * 此模組負責以防禦式驗證解析該資料，避免不受信任的跨頁訊息污染 UI 狀態。
 */
export const MANGA_PROGRESS_STORAGE_KEY = 'omnimanga_progress_v1';
export const MANGA_PROGRESS_MESSAGE_TYPE = 'manga_progress';

export interface MangaProgress {
  chapter: number;
  chapterId?: string;
  totalChapters: number;
  timestamp: number;
}

const MAX_CHAPTERS = 10_000;

function isPositiveInt(v: unknown, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= max;
}

/** 驗證並正規化任意輸入；不合法時回傳 null（fail-closed）。 */
export function parseMangaProgress(input: unknown): MangaProgress | null {
  if (!input || typeof input !== 'object') return null;
  const o = input as Record<string, unknown>;
  if (!isPositiveInt(o.totalChapters, MAX_CHAPTERS)) return null;
  if (!isPositiveInt(o.chapter, o.totalChapters)) return null;
  if (typeof o.timestamp !== 'number' || !Number.isFinite(o.timestamp) || o.timestamp <= 0) return null;
  const out: MangaProgress = {
    chapter: o.chapter,
    totalChapters: o.totalChapters,
    timestamp: o.timestamp,
  };
  if (typeof o.chapterId === 'string' && o.chapterId.length > 0 && o.chapterId.length <= 64) {
    out.chapterId = o.chapterId;
  }
  return out;
}

/** 解析 BroadcastChannel 訊息；非 manga_progress 類型回傳 null。 */
export function parseMangaProgressMessage(data: unknown): MangaProgress | null {
  if (!data || typeof data !== 'object') return null;
  if ((data as { type?: unknown }).type !== MANGA_PROGRESS_MESSAGE_TYPE) return null;
  return parseMangaProgress(data);
}

/** 讀取 localStorage 中最近一次的閱讀進度（無或損毀時回傳 null）。 */
export function readMangaProgress(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): MangaProgress | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(MANGA_PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    return parseMangaProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** 閱讀百分比（0–100，整數）。 */
export function mangaProgressPercent(p: MangaProgress): number {
  return Math.round((p.chapter / p.totalChapters) * 100);
}
