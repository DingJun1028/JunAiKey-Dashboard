import { createHash } from 'node:crypto';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { okAsync, errAsync } from 'neverthrow';
import { SyncService } from '../syncService';
import type { EntityRepository } from '../../repository/entityRepo';
import type { SyncEntityInput } from '../../domain/schemas';

// 輔助函式：計算與 SyncService 相同規則的合法 SHA-256 雜湊
function computePayloadHash(payload: { uuid: string; title: string; version: number }): string {
  return createHash('sha256')
    .update(JSON.stringify({ uuid: payload.uuid, title: payload.title, version: payload.version }))
    .digest('hex');
}

// 輔助函式：建立合法的測試實體
function createValidEntity(overrides: Partial<SyncEntityInput> = {}): SyncEntityInput {
  const base = {
    uuid: '550e8400-e29b-41d4-a716-446655440000',
    version: 2,
    updatedAt: 1734840000000,
    sourceOrigin: 'client-web',
    title: 'ESG 碳盤查報告 v2',
    deletedAt: null,
    ...overrides,
  };

  return {
    ...base,
    payloadHash: overrides.payloadHash ?? computePayloadHash(base),
  };
}

describe('SyncService - commitEntity', () => {
  let mockRepo: {
    findByUuid: ReturnType<typeof vi.fn>;
    upsert: ReturnType<typeof vi.fn>;
  };
  let service: SyncService;

  beforeEach(() => {
    mockRepo = {
      findByUuid: vi.fn(),
      upsert: vi.fn(),
    };
    service = new SyncService(mockRepo as unknown as EntityRepository);
  });

  it('1. 驗證成功且無衝突時，應淨化多餘欄位並成功寫入', async () => {
    const valid = createValidEntity();
    // 刻意混入前端 UI 暫存屬性，驗證 Value.Clean 是否正確剝除
    const rawWithUiNoise = {
      ...valid,
      isSelected: true,
      isHovered: false,
    };

    mockRepo.findByUuid.mockReturnValue(okAsync(null));
    mockRepo.upsert.mockImplementation((entity) => okAsync(Object.freeze({ ...entity })));

    const result = await service.commitEntity(rawWithUiNoise);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value).toEqual(valid);
      expect('isSelected' in result.value).toBe(false);
      expect('isHovered' in result.value).toBe(false);
    }
    expect(mockRepo.findByUuid).toHaveBeenCalledWith(valid.uuid);
    expect(mockRepo.upsert).toHaveBeenCalledWith(valid);
  });

  it('2. 格式不符合 TypeBox 契約時，應回傳 VALIDATION_FAILED 且不查詢資料庫', async () => {
    const invalidPayload = {
      uuid: 'not-a-valid-uuid',
      version: 0, // minimum 為 1
      title: '',  // minLength 為 1
    };

    const result = await service.commitEntity(invalidPayload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.type).toBe('VALIDATION_FAILED');
      if (result.error.type === 'VALIDATION_FAILED') {
        expect(result.error.details.length).toBeGreaterThan(0);
      }
    }
    // 短路保護：驗證失敗時不應觸發任何 DB 操作
    expect(mockRepo.findByUuid).not.toHaveBeenCalled();
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });

  it('3. SHA-256 雜湊不符（資料遭竄改）時，應回傳 HASH_MISMATCH 並阻斷寫入', async () => {
    const tamperedEntity = createValidEntity({
      title: '被竄改後的標題',
      payloadHash: 'a'.repeat(64), // 格式合法的 64 位 hex，但與內容不符
    });

    const result = await service.commitEntity(tamperedEntity);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.type).toBe('HASH_MISMATCH');
      if (result.error.type === 'HASH_MISMATCH') {
        expect(result.error.uuid).toBe(tamperedEntity.uuid);
        expect(result.error.expected).toBe('a'.repeat(64));
      }
    }
    expect(mockRepo.findByUuid).not.toHaveBeenCalled();
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });

  it('4. 送入版本低於現有版本時，應回傳 VERSION_CONFLICT', async () => {
    const incomingOlder = createValidEntity({ version: 1, title: '舊版本資料' });
    const existingNewer = createValidEntity({ version: 3, title: '較新版本資料' });

    mockRepo.findByUuid.mockReturnValue(okAsync(existingNewer));

    const result = await service.commitEntity(incomingOlder);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.type).toBe('VERSION_CONFLICT');
      if (result.error.type === 'VERSION_CONFLICT') {
        expect(result.error.localVersion).toBe(1);
        expect(result.error.remoteVersion).toBe(3);
      }
    }
    expect(mockRepo.findByUuid).toHaveBeenCalledTimes(1);
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });

  it('5. 資料庫查詢失敗時，應將 DB_ERROR 透過 Result 管線往外傳遞', async () => {
    const valid = createValidEntity();

    mockRepo.findByUuid.mockReturnValue(
      errAsync({ type: 'DB_ERROR', message: 'Connection timeout' })
    );

    const result = await service.commitEntity(valid);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error).toEqual({
        type: 'DB_ERROR',
        message: 'Connection timeout',
      });
    }
    expect(mockRepo.upsert).not.toHaveBeenCalled();
  });
});
