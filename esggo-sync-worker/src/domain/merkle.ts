import type { EntityEnvelopeMap, EntityType, Immutable } from './registry';

export interface MerkleEntry {
  readonly id: string;
  readonly hash: string;
}

export interface MerkleSnapshot {
  readonly rootHash: string;
  readonly count: number;
  readonly entries: Readonly<Record<string, string>>; // id -> leaf hash
}

export interface MerkleDiff {
  readonly added: readonly string[];    // 遠端沒有、本地新增
  readonly removed: readonly string[];  // 本地沒有、遠端多出
  readonly changed: readonly string[];  // id 相同但雜湊不同
}

/**
 * 穩定序列化（Canonical JSON）
 * 遞迴排序所有 Object Key，確保相同內容無論屬性順序如何皆產出相同字串（冪等性）
 */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalStringify).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const sortedKeys = Object.keys(obj).sort();
  const pairs = sortedKeys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`);
  return `{${pairs.join(',')}}`;
}

/** 使用 Cloudflare Workers 原生 Web Crypto API 計算 SHA-256 Hex */
export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** 計算單筆實體葉節點雜湊 */
export async function hashEntity<K extends EntityType>(
  record: Immutable<EntityEnvelopeMap[K]>
): Promise<string> {
  return sha256Hex(canonicalStringify(record));
}

/**
 * 建立整個集合的 Merkle Snapshot（可依 entityType 分組或跨全表）
 */
export async function buildMerkleSnapshot<K extends EntityType>(
  records: readonly Immutable<EntityEnvelopeMap[K]>[]
): Promise<MerkleSnapshot> {
  const sorted = [...records].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const entries: Record<string, string> = {};
  const leafPairs: string[] = [];

  for (const record of sorted) {
    const hash = await hashEntity(record);
    entries[record.id as string] = hash;
    leafPairs.push(`${record.id as string}:${hash}`);
  }

  const rootHash = await sha256Hex(leafPairs.join('|'));
  return Object.freeze({
    rootHash,
    count: sorted.length,
    entries: Object.freeze(entries),
  });
}

/**
 * 比對本地與遠端 MerkleSnapshot，回傳最小差異集
 */
export function diffMerkleSnapshots(
  local: MerkleSnapshot,
  remote: MerkleSnapshot
): MerkleDiff {
  if (local.rootHash === remote.rootHash) {
    return Object.freeze({ added: [], removed: [], changed: [] });
  }

  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];

  for (const [id, localHash] of Object.entries(local.entries)) {
    const remoteHash = remote.entries[id];
    if (!remoteHash) {
      added.push(id);
    } else if (remoteHash !== localHash) {
      changed.push(id);
    }
  }

  for (const id of Object.keys(remote.entries)) {
    if (!(id in local.entries)) {
      removed.push(id);
    }
  }

  return Object.freeze({
    added: Object.freeze(added.sort()),
    removed: Object.freeze(removed.sort()),
    changed: Object.freeze(changed.sort()),
  });
}
