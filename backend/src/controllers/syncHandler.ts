import { match } from 'ts-pattern';
import { SyncService } from '../services/syncService.ts';
import { entityRepo } from '../repository/entityRepo.ts';

const syncService = new SyncService(entityRepo);

export interface HttpResponse {
  status: number;
  body: Record<string, unknown>;
}

export async function handleSyncRequest(rawBody: unknown): Promise<HttpResponse> {
  const result = await syncService.commitEntity(rawBody);

  if (result.isOk()) {
    return {
      status: 200,
      body: {
        ok: true,
        data: result.value,
      },
    };
  }

  // result is Err<SyncError>; exhaustive match on error type
  return match(result.error)
    .with({ type: 'VALIDATION_FAILED' }, (error) => ({
      status: 400,
      body: {
        ok: false,
        code: 'VALIDATION_FAILED',
        message: '輸入資料不符合契約規範',
        details: error.details,
      },
    }))
    .with({ type: 'HASH_MISMATCH' }, (error) => ({
      status: 422,
      body: {
        ok: false,
        code: 'HASH_MISMATCH',
        message: `實體 ${error.uuid} 雜湊校驗失敗，拒絕寫入`,
      },
    }))
    .with({ type: 'VERSION_CONFLICT' }, (error) => ({
      status: 409,
      body: {
        ok: false,
        code: 'VERSION_CONFLICT',
        message: `版本衝突：送入版本 ${error.localVersion} 低於目前版本 ${error.remoteVersion}`,
      },
    }))
    .with({ type: 'DB_ERROR' }, (error) => ({
      status: 500,
      body: {
        ok: false,
        code: 'DB_ERROR',
        message: error.message,
      },
    }))
    .exhaustive();
}
