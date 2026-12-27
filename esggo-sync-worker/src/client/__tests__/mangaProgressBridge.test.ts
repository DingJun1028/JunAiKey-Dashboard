import { afterEach, describe, expect, it } from 'vitest';
import {
  MANGA_PROGRESS_STORAGE_KEY,
  parseMangaProgressPayload,
  readMangaProgressSnapshot,
} from '../rpgStore';

describe('mangaProgressBridge', () => {
  afterEach(() => {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  });

  it('parses valid manga_progress payloads and strips unrelated fields', () => {
    const parsed = parseMangaProgressPayload({
      type: 'manga_progress',
      chapter: 3,
      chapterId: 'ch3',
      totalChapters: 6,
      timestamp: 1766810000000,
    });
    expect(parsed).toEqual({
      chapter: 3,
      chapterId: 'ch3',
      totalChapters: 6,
      timestamp: 1766810000000,
    });
  });

  it('rejects malformed or out-of-range payloads', () => {
    expect(parseMangaProgressPayload(null)).toBeNull();
    expect(parseMangaProgressPayload({ chapter: 0, totalChapters: 6, timestamp: 1 })).toBeNull();
    expect(parseMangaProgressPayload({ chapter: 7, totalChapters: 6, timestamp: 1 })).toBeNull();
    expect(parseMangaProgressPayload({ chapter: 1.5, totalChapters: 6, timestamp: 1 })).toBeNull();
    expect(parseMangaProgressPayload({ chapter: 1, totalChapters: 6, timestamp: NaN })).toBeNull();
  });

  it('reads valid progress from localStorage and returns null on corrupt JSON', () => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: Pick<Storage, 'getItem' | 'setItem'> }).localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };

    expect(readMangaProgressSnapshot()).toBeNull();

    store.set(MANGA_PROGRESS_STORAGE_KEY, '{not-json');
    expect(readMangaProgressSnapshot()).toBeNull();

    store.set(
      MANGA_PROGRESS_STORAGE_KEY,
      JSON.stringify({ chapter: 2, chapterId: 'ch2', totalChapters: 6, timestamp: 123456 })
    );
    expect(readMangaProgressSnapshot()).toEqual({
      chapter: 2,
      chapterId: 'ch2',
      totalChapters: 6,
      timestamp: 123456,
    });
  });
});
