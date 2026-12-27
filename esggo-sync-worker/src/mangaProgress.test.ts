import { describe, expect, it } from 'vitest';
import {
  MANGA_PROGRESS_STORAGE_KEY,
  mangaProgressPercent,
  parseMangaProgress,
  parseMangaProgressMessage,
  readMangaProgress,
} from './client/mangaProgress';

const valid = { chapter: 3, chapterId: 'ch3', totalChapters: 12, timestamp: 1_700_000_000_000 };

describe('mangaProgress bridge', () => {
  it('parses a valid payload (matches omnimanga.html shape)', () => {
    expect(parseMangaProgress(valid)).toEqual(valid);
    expect(parseMangaProgressMessage({ type: 'manga_progress', ...valid })).toEqual(valid);
  });

  it('rejects other message types and malformed data (fail-closed)', () => {
    expect(parseMangaProgressMessage({ type: 'rpg_snapshot', ...valid })).toBeNull();
    expect(parseMangaProgress(null)).toBeNull();
    expect(parseMangaProgress({ ...valid, chapter: 0 })).toBeNull();
    expect(parseMangaProgress({ ...valid, chapter: 13 })).toBeNull();
    expect(parseMangaProgress({ ...valid, chapter: 1.5 })).toBeNull();
    expect(parseMangaProgress({ ...valid, totalChapters: '12' })).toBeNull();
    expect(parseMangaProgress({ ...valid, timestamp: Number.NaN })).toBeNull();
  });

  it('drops oversize or non-string chapterId but keeps the record', () => {
    expect(parseMangaProgress({ ...valid, chapterId: 'x'.repeat(65) })).not.toHaveProperty('chapterId');
    expect(parseMangaProgress({ ...valid, chapterId: 42 })).not.toHaveProperty('chapterId');
  });

  it('reads from storage and tolerates corrupt JSON', () => {
    const store = (v: string | null) => ({ getItem: (k: string) => (k === MANGA_PROGRESS_STORAGE_KEY ? v : null) });
    expect(readMangaProgress(store(JSON.stringify(valid)))).toEqual(valid);
    expect(readMangaProgress(store('{bad'))).toBeNull();
    expect(readMangaProgress(store(null))).toBeNull();
    expect(readMangaProgress(undefined)).toBeNull();
  });

  it('computes percent', () => {
    expect(mangaProgressPercent(valid)).toBe(25);
  });
});
