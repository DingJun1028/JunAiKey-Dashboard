import { describe, it, expect, vi, beforeEach } from 'vitest';
import { okAsync, errAsync } from 'neverthrow';
import { handleSyncRequest } from '../syncHandler';

vi.mock('../../repository/entityRepo', () => ({
  entityRepo: {
    findByUuid: vi.fn(),
    upsert: vi.fn(),
    findSince: vi.fn(),
  },
}));

import { entityRepo } from '../../repository/entityRepo';

const mockRepo = entityRepo as unknown as {
  findByUuid: ReturnType<typeof vi.fn>;
  upsert: ReturnType<typeof vi.fn>;
};

function computeHash(uuid: string, title: string, version: number): string {
  // lazy import to avoid top-level crypto in test env issues
  const { createHash } = require('node:crypto');
  return createHash('sha256')
    .update(JSON.stringify({ uuid, title, version }))
    .digest('hex');
}

const UUID = '550e8400-e29b-41d4-a716-446655440000';

function validPayload(overrides: Record<string, unknown> = {}) {
  const title = (overrides.title as string) ?? 'Test';
  const version = (overrides.version as number) ?? 1;
  return {
    uuid: UUID,
    version,
    updatedAt: 1734840000000,
    sourceOrigin: 'client-web',
    title,
    deletedAt: null,
    payloadHash: computeHash(UUID, title, version),
    ...overrides,
  };
}

describe('handleSyncRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRepo.findByUuid.mockReturnValue(okAsync(null));
    mockRepo.upsert.mockImplementation((e: unknown) => okAsync(e));
  });

  it('returns 200 on successful commit', async () => {
    const res = await handleSyncRequest(validPayload());
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect((res.body.data as { uuid: string }).uuid).toBe(UUID);
  });

  it('returns 400 on validation failure', async () => {
    const res = await handleSyncRequest({ uuid: 'bad', version: 0, title: '' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(Array.isArray(res.body.details)).toBe(true);
    expect(mockRepo.findByUuid).not.toHaveBeenCalled();
  });

  it('returns 422 on hash mismatch', async () => {
    const payload = validPayload({ payloadHash: 'a'.repeat(64) });
    const res = await handleSyncRequest(payload);
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('HASH_MISMATCH');
    expect(mockRepo.findByUuid).not.toHaveBeenCalled();
  });

  it('returns 409 on version conflict', async () => {
    const existing = validPayload({ version: 3, title: 'newer' });
    // recompute hash for existing (version 3)
    (existing as Record<string, unknown>).payloadHash = computeHash(UUID, 'newer', 3);
    mockRepo.findByUuid.mockReturnValue(okAsync(existing));

    const incoming = validPayload({ version: 1, title: 'older' });
    (incoming as Record<string, unknown>).payloadHash = computeHash(UUID, 'older', 1);
    const res = await handleSyncRequest(incoming);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VERSION_CONFLICT');
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });

  it('returns 500 on DB error', async () => {
    mockRepo.findByUuid.mockReturnValue(errAsync({ type: 'DB_ERROR', message: 'Connection timeout' }));
    const res = await handleSyncRequest(validPayload());
    expect(res.status).toBe(500);
    expect(res.body.code).toBe('DB_ERROR');
    expect(res.body.message).toBe('Connection timeout');
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });
});
