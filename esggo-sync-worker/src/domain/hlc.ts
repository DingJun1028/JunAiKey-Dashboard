import { compareHlc } from './hlcClock';
import type { SyncFields, SyncClocks } from './schemas';

export interface CrdtMergeResult {
  readonly fields: SyncFields;
  readonly clocks: SyncClocks;
  readonly changedKeys: (keyof SyncFields)[];
  readonly conflictResolved: boolean;
}

export function mergeFieldCrdt(
  existing: { fields: SyncFields; clocks: SyncClocks },
  incoming: { fields: SyncFields; clocks: SyncClocks }
): CrdtMergeResult {
  const mergedFields: SyncFields = { ...existing.fields };
  const mergedClocks: SyncClocks = { ...existing.clocks };
  const changedKeys: (keyof SyncFields)[] = [];
  let conflictResolved = false;

  const keys = Object.keys(incoming.clocks) as (keyof SyncFields)[];
  for (const key of keys) {
    const incomingClock = incoming.clocks[key];
    const existingClock = existing.clocks[key];
    if (!incomingClock) continue;

    if (!existingClock || compareHlc(incomingClock, existingClock) > 0) {
      if (key === 'title') mergedFields.title = incoming.fields.title;
      if (key === 'sourceOrigin') mergedFields.sourceOrigin = incoming.fields.sourceOrigin;
      if (key === 'deletedAt') mergedFields.deletedAt = incoming.fields.deletedAt;
      mergedClocks[key] = incomingClock;
      changedKeys.push(key);
    } else if (compareHlc(incomingClock, existingClock) < 0) {
      conflictResolved = true;
    }
  }

  return { fields: mergedFields, clocks: mergedClocks, changedKeys, conflictResolved };
}
