import { describe, it, expect, vi } from 'vitest';
import { createSupabaseStorage } from '../../storageAdapter';

describe('storageAdapter fallback duplicate id', () => {
  it('returns CONFLICT instead of crashing when insert hits a duplicate key', async () => {
    const updateChain = {
      eq: vi.fn().mockReturnValue({
        lte: vi.fn().mockReturnValue({
          select: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
      }),
    };
    const selectChain = {
      eq: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      }),
    };
    const fromObj = {
      update: vi.fn().mockReturnValue(updateChain),
      select: vi.fn().mockReturnValue(selectChain),
      insert: vi.fn().mockResolvedValue({
        data: null,
        error: { code: '23505', message: 'duplicate key value violates unique constraint' },
      }),
    };
    const mockClient = {
      rpc: vi.fn().mockResolvedValue({ data: null, error: { message: 'function not found' } }),
      from: vi.fn().mockReturnValue(fromObj),
    };

    const storage = createSupabaseStorage(
      { url: 'http://localhost', serviceRoleKey: 'test-key' },
      mockClient as any
    );

    const record = {
      id: 'dup-1',
      entityType: 'task',
      origin: { region: 'ap-east-1', nodeId: 'node-1' },
      timestamp: 100,
      meta: { title: 'dup' },
    } as any;

    const res = await storage.put(record);
    expect(res.isErr()).toBe(true);
    if (res.isErr()) {
      expect(res.error.code).toBe('CONFLICT');
    }
  });
});