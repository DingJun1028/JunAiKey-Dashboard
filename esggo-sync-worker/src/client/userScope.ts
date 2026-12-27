/**
 * 使用者投影範圍（#14 CodeRabbit Major 修復）：
 * 投影 ID 與離線 fallback 讀取共用同一 sanitizer，避免 legacy／scoped 混雜或跨使用者外洩。
 */
export function sanitizeUserScopeId(userId?: string | null): string | undefined {
  const safe = userId?.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  return safe || undefined;
}

export function isRecordInUserScope(id: string, userId?: string | null): boolean {
  const safeUserId = sanitizeUserScopeId(userId);
  if (safeUserId) return id.startsWith(`u-${safeUserId}-`);
  // 訪客只讀 legacy 未加前綴投影，排除任何使用者 scoped 投影。
  return !/^u-.+-rpg-/.test(id);
}
