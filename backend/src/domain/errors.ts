export type SyncError =
  | { type: 'VALIDATION_FAILED'; details: string[] }
  | { type: 'HASH_MISMATCH'; uuid: string; expected: string; actual: string }
  | { type: 'VERSION_CONFLICT'; uuid: string; localVersion: number; remoteVersion: number }
  | { type: 'DB_ERROR'; message: string };
