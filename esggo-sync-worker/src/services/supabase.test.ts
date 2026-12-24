import { describe, it, expect, vi } from 'vitest';
import { clampLimit, createTimeoutRetryFetch } from './supabase';

describe('services/supabase', () => {
  describe('clampLimit', () => {
    it('returns defaultLimit for invalid or non-positive values and clamps to maxLimit', () => {
      expect(clampLimit(undefined, 100, 500)).toBe(100);
      expect(clampLimit(-5, 100, 500)).toBe(100);
      expect(clampLimit('abc', 100, 500)).toBe(100);
      expect(clampLimit(42.9, 100, 500)).toBe(42);
      expect(clampLimit(9999, 100, 500)).toBe(500);
    });
  });

  describe('createTimeoutRetryFetch', () => {
    it('retries idempotent GET once on 503 and succeeds', async () => {
      const mockFetch = vi
        .fn()
        .mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
        .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }));

      const wrapped = createTimeoutRetryFetch(5000, 1, mockFetch as unknown as typeof fetch);
      const res = await wrapped('https://demo.supabase.co/rest/v1/rpg_tasks', { method: 'GET' });
      expect(res.status).toBe(200);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('does NOT retry non-idempotent POST on 503', async () => {
      const mockFetch = vi.fn().mockResolvedValue(new Response('unavailable', { status: 503 }));

      const wrapped = createTimeoutRetryFetch(5000, 1, mockFetch as unknown as typeof fetch);
      const res = await wrapped('https://demo.supabase.co/rest/v1/rpg_tasks', { method: 'POST' });
      expect(res.status).toBe(503);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('attaches an AbortSignal to every request', async () => {
      const mockFetch = vi.fn().mockResolvedValue(new Response('ok', { status: 200 }));
      const wrapped = createTimeoutRetryFetch(5000, 0, mockFetch as unknown as typeof fetch);
      await wrapped('https://demo.supabase.co/rest/v1/rpg_tasks', { method: 'GET' });
      const init = mockFetch.mock.calls[0]?.[1] as RequestInit;
      expect(init.signal).toBeInstanceOf(AbortSignal);
    });
  });
});
