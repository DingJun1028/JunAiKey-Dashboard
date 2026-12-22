import { describe, it, expect } from 'vitest';
import { compareHlc, mergeFieldCrdt, type FieldCrdtState } from '../hlc';

type DemoFields = {
  title: string;
  sourceOrigin: string;
  deletedAt: number | null;
};

describe('HLC-CRDT Field-Level Merge Engine', () => {
  it('1. 字典序正確比較 HLC（同毫秒比計數器，同計數器比節點 ID）', () => {
    expect(compareHlc('1734840000001:0000:node-a', '1734840000000:0009:node-z')).toBeGreaterThan(0);
    expect(compareHlc('1734840000000:0002:node-a', '1734840000000:0001:node-z')).toBeGreaterThan(0);
    expect(compareHlc('1734840000000:0001:node-b', '1734840000000:0001:node-a')).toBeGreaterThan(0);
    expect(compareHlc('1734840000000:0001:node-a', '1734840000000:0001:node-a')).toBe(0);
  });

  it('2. 多端離線修改不同欄位時，應無衝突保留各自較新的變更', () => {
    const existing: FieldCrdtState<DemoFields> = {
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      fields: {
        title: '遠端較新標題',
        sourceOrigin: 'server-cron',
        deletedAt: null,
      },
      clocks: {
        title: '1734840000500:0000:node-server',
        sourceOrigin: '1734840000100:0000:node-server',
        deletedAt: '1734840000100:0000:node-server',
      },
    };

    const incoming: FieldCrdtState<DemoFields> = {
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      fields: {
        title: '客戶端離線舊標題',
        sourceOrigin: 'client-mobile',
        deletedAt: 1734840000900, // 軟刪除時間最新
      },
      clocks: {
        title: '1734840000200:0000:node-client', // 比遠端舊
        sourceOrigin: '1734840000600:0000:node-client', // 比遠端新
        deletedAt: '1734840000900:0000:node-client', // 比遠端新
      },
    };

    const result = mergeFieldCrdt(existing, incoming);

    expect(result.merged.fields).toEqual({
      title: '遠端較新標題',      // 保留遠端
      sourceOrigin: 'client-mobile', // 採用客戶端
      deletedAt: 1734840000900,      // 採用客戶端
    });
    expect(result.changedKeys).toEqual(['sourceOrigin', 'deletedAt']);
    expect(result.hasConflictResolved).toBe(true);
  });

  it('3. 滿足交換律（merge(A, B) 與 merge(B, A) 結果完全相同）', () => {
    const a: FieldCrdtState<DemoFields> = {
      uuid: 'uuid-1',
      fields: { title: 'A', sourceOrigin: 'web', deletedAt: null },
      clocks: {
        title: '1734840000300:0000:a',
        sourceOrigin: '1734840000100:0000:a',
        deletedAt: '1734840000100:0000:a',
      },
    };
    const b: FieldCrdtState<DemoFields> = {
      uuid: 'uuid-1',
      fields: { title: 'B', sourceOrigin: 'ios', deletedAt: null },
      clocks: {
        title: '1734840000200:0000:b',
        sourceOrigin: '1734840000400:0000:b',
        deletedAt: '1734840000100:0000:b',
      },
    };

    expect(mergeFieldCrdt(a, b).merged).toEqual(mergeFieldCrdt(b, a).merged);
  });

  it('4. 滿足冪等性（重複同步同一封包不會產生副作用）', () => {
    const state: FieldCrdtState<DemoFields> = {
      uuid: 'uuid-1',
      fields: { title: '穩定版本', sourceOrigin: 'web', deletedAt: null },
      clocks: {
        title: '1734840000100:0000:a',
        sourceOrigin: '1734840000100:0000:a',
        deletedAt: '1734840000100:0000:a',
      },
    };

    const result = mergeFieldCrdt(state, state);

    expect(result.merged).toEqual(state);
    expect(result.changedKeys).toEqual([]);
    expect(result.hasConflictResolved).toBe(false);
  });
});
