export type HlcTimestamp = string; // 例：'1734840000000:0001:client-a'

/**
 * 比較兩個 HLC 時間戳
 * 回傳 > 0 表示 a 較新；< 0 表示 b 較新；0 表示相同
 * 固定寬度格式可直接用字典序比較。
 */
export function compareHlc(a: HlcTimestamp, b: HlcTimestamp): number {
  if (a === b) return 0;
  return a > b ? 1 : -1;
}

/**
 * 欄位級 CRDT 狀態包裝
 */
export interface FieldCrdtState<T extends Record<string, unknown>> {
  uuid: string;
  fields: T;
  clocks: Partial<Record<keyof T, HlcTimestamp>>;
}

/**
 * 無衝突合併（Commutative, Associative, Idempotent）
 * 逐欄位比對 HLC，永遠保留每個欄位時間戳較新的值
 */
export function mergeFieldCrdt<T extends Record<string, unknown>>(
  existing: FieldCrdtState<T>,
  incoming: FieldCrdtState<T>
): {
  merged: FieldCrdtState<T>;
  changedKeys: (keyof T)[];
  hasConflictResolved: boolean;
} {
  const mergedFields: Record<string, unknown> = { ...existing.fields };
  const mergedClocks: Partial<Record<keyof T, HlcTimestamp>> = { ...existing.clocks };
  const changedKeys: (keyof T)[] = [];
  let hasConflictResolved = false;

  const allKeys = new Set([
    ...Object.keys(existing.clocks),
    ...Object.keys(incoming.clocks),
  ]) as Set<keyof T>;

  for (const key of allKeys) {
    const existingClock = existing.clocks[key];
    const incomingClock = incoming.clocks[key];

    if (!incomingClock) {
      // 僅遠端有此欄位時鐘，保留現有值
      continue;
    }

    if (!existingClock || compareHlc(incomingClock, existingClock) > 0) {
      // 傳入欄位較新 -> 覆蓋該欄位與時鐘
      mergedFields[key as string] = incoming.fields[key];
      mergedClocks[key] = incomingClock;
      changedKeys.push(key);
    } else if (compareHlc(incomingClock, existingClock) < 0) {
      // 傳入欄位較舊 -> 保留遠端值，標記發生過併發衝突並已自動收斂
      hasConflictResolved = true;
    }
  }

  return {
    merged: {
      uuid: existing.uuid,
      fields: mergedFields as T,
      clocks: mergedClocks,
    },
    changedKeys,
    hasConflictResolved,
  };
}
