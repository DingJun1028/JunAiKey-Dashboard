export type SyncError =
  | { readonly type: 'VALIDATION_FAILED'; readonly details: readonly string[] }
  | { readonly type: 'HASH_MISMATCH'; readonly uuid: string; readonly expected: string; readonly actual: string }
  | { readonly type: 'CLOCK_ERROR'; readonly message: string }
  | { readonly type: 'DB_ERROR'; readonly message: string };
