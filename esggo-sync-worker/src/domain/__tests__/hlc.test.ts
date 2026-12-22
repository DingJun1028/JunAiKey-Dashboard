import { describe, it, expect } from 'vitest';
import { mergeFieldCrdt } from '../hlc';
import type { SyncFields, SyncClocks } from '../schemas';

function makeFields(title: string): SyncFields {
  return { title, sourceOrigin: 'node-a', deletedAt: null };
}

describe('mergeFieldCrdt', () => {
  it('applies incoming field when its clock is greater', () => {
    const existing = {
      fields: makeFields('old'),
      clocks: { title: '0000000000001:0000:node-a' } as SyncClocks,
    };
    const incoming = {
      fields: makeFields('new'),
      clocks: { title: '0000000000002:0000:node-a' } as SyncClocks,
    };
    const res = mergeFieldCrdt(existing, incoming);
    expect(res.fields.title).toBe('new');
    expect(res.changedKeys).toContain('title');
    expect(res.conflictResolved).toBe(false);
  });

  it('keeps existing field when its clock is greater (conflict resolved)', () => {
    const existing = {
      fields: makeFields('old'),
      clocks: { title: '0000000000002:0000:node-a' } as SyncClocks,
    };
    const incoming = {
      fields: makeFields('new'),
      clocks: { title: '0000000000001:0000:node-a' } as SyncClocks,
    };
    const res = mergeFieldCrdt(existing, incoming);
    expect(res.fields.title).toBe('old');
    expect(res.changedKeys).not.toContain('title');
    expect(res.conflictResolved).toBe(true);
  });

  it('is idempotent: merging same incoming twice yields same result', () => {
    const existing = {
      fields: makeFields('old'),
      clocks: { title: '0000000000001:0000:node-a' } as SyncClocks,
    };
    const incoming = {
      fields: makeFields('new'),
      clocks: { title: '0000000000002:0000:node-a' } as SyncClocks,
    };
    const first = mergeFieldCrdt(existing, incoming);
    const second = mergeFieldCrdt(first, incoming);
    expect(second.fields.title).toBe(first.fields.title);
    expect(second.changedKeys).toEqual([]);
  });

  it('merges multiple fields independently', () => {
    const existing = {
      fields: { title: 't1', sourceOrigin: 'a', deletedAt: null } as SyncFields,
      clocks: { title: '0000000000001:0000:node-a', sourceOrigin: '0000000000001:0000:node-a' } as SyncClocks,
    };
    const incoming = {
      fields: { title: 't2', sourceOrigin: 'b', deletedAt: 123 } as SyncFields,
      clocks: { title: '0000000000002:0000:node-a', deletedAt: '0000000000003:0000:node-a' } as SyncClocks,
    };
    const res = mergeFieldCrdt(existing, incoming);
    expect(res.fields.title).toBe('t2');
    expect(res.fields.sourceOrigin).toBe('a');
    expect(res.fields.deletedAt).toBe(123);
    expect(res.changedKeys).toContain('title');
    expect(res.changedKeys).toContain('deletedAt');
  });
});
