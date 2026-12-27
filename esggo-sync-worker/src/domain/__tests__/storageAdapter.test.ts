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

  it('passes p_user_id on RPC when userId is a valid UUID and falls back to 5-arg RPC pre-migration', async () => {
    const userId = '11111111-2222-3333-4444-555555555555';
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { code: 'PGRST202', message: 'Could not find function public.upsert_omniesggo_if_newer(p_user_id)' },
      })
      .mockResolvedValueOnce({ data: 'OK', error: null });

    const storage = createSupabaseStorage(
      { url: 'http://localhost', serviceRoleKey: 'test-key' },
      { rpc, from: vi.fn() } as any
    );

    const record = {
      id: 'rec-uid-1',
      entityType: 'task',
      origin: { region: 'ap-east-1', nodeId: 'node-1' },
      timestamp: 200,
      meta: { title: 'owner check' },
    } as any;

    const res = await storage.put(record, undefined, userId);
    expect(res.isOk()).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[0]?.[1]).toMatchObject({ p_id: 'rec-uid-1', p_user_id: userId });
    expect(rpc.mock.calls[1]?.[1]).not.toHaveProperty('p_user_id');
  });

  it('retries fallback insert without user_id when column does not exist yet', async () => {
    const userId = '11111111-2222-3333-4444-555555555555';
    const insert = vi
      .fn()
      .mockResolvedValueOnce({
        data: null,
        error: { code: '42703', message: 'column "user_id" of relation "omniesggo_master" does not exist' },
      })
      .mockResolvedValueOnce({ data: null, error: null });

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
    const storage = createSupabaseStorage(
      { url: 'http://localhost', serviceRoleKey: 'test-key' },
      {
        rpc: vi.fn().mockResolvedValue({ data: null, error: { message: 'function not found' } }),
        from: vi.fn().mockReturnValue({
          update: vi.fn().mockReturnValue(updateChain),
          select: vi.fn().mockReturnValue(selectChain),
          insert,
        }),
      } as any
    );

    const res = await storage.put(
      {
        id: 'rec-uid-2',
        entityType: 'task',
        origin: { region: 'ap-east-1', nodeId: 'node-1' },
        timestamp: 201,
        meta: { title: 'fallback check' },
      } as any,
      undefined,
      userId
    );
    expect(res.isOk()).toBe(true);
    expect(insert).toHaveBeenCalledTimes(2);
    expect(insert.mock.calls[0]?.[0]).toMatchObject({ user_id: userId });
    expect(insert.mock.calls[1]?.[0]).not.toHaveProperty('user_id');
  });
});