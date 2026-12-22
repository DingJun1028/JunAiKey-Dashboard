import { createHash } from 'node:crypto';
import { ok, err, Result, ResultAsync } from 'neverthrow';
import {
  cleanSyncEntity,
  SyncEntityValidator,
  type SyncEntityInput,
} from '../domain/schemas.ts';
import type { SyncError } from '../domain/errors.ts';
import type { EntityRepository } from '../repository/entityRepo.ts';

// 步驟 1：TypeBox 淨化與 AOT 驗證
function validateInput(raw: unknown): Result<SyncEntityInput, SyncError> {
  const cleaned = cleanSyncEntity(raw);
  if (!SyncEntityValidator.Check(cleaned)) {
    const details = [...SyncEntityValidator.Errors(cleaned)].map(
      (e) => `${e.path || '/'}: ${e.message}`
    );
    return err({ type: 'VALIDATION_FAILED', details });
  }
  return ok(cleaned as SyncEntityInput);
}

// 步驟 2：SHA-256 完整性驗算 (Trustworthy)
function verifyIntegrity(entity: SyncEntityInput): Result<SyncEntityInput, SyncError> {
  const computedHash = createHash('sha256')
    .update(JSON.stringify({ uuid: entity.uuid, title: entity.title, version: entity.version }))
    .digest('hex');

  if (computedHash !== entity.payloadHash) {
    return err({
      type: 'HASH_MISMATCH',
      uuid: entity.uuid,
      expected: entity.payloadHash,
      actual: computedHash,
    });
  }
  return ok(entity);
}

// 步驟 3：版本衝突檢查 (LWW)
function checkVersionConflict(
  incoming: SyncEntityInput,
  existing: SyncEntityInput | null
): Result<SyncEntityInput, SyncError> {
  if (existing && incoming.version < existing.version) {
    return err({
      type: 'VERSION_CONFLICT',
      uuid: incoming.uuid,
      localVersion: incoming.version,
      remoteVersion: existing.version,
    });
  }
  return ok(incoming);
}

// 組合核心 Service 流程
export class SyncService {
  private readonly repo: EntityRepository;
  constructor(repo: EntityRepository) {
    this.repo = repo;
  }

  commitEntity(rawPayload: unknown): ResultAsync<SyncEntityInput, SyncError> {
    return validateInput(rawPayload)
      .andThen(verifyIntegrity)
      .asyncAndThen((validated) =>
        this.repo.findByUuid(validated.uuid).andThen((existing) =>
          checkVersionConflict(validated, existing).asyncAndThen((safeEntity) =>
            this.repo.upsert(safeEntity)
          )
        )
      );
  }
}
