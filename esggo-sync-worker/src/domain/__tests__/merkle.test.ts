import { describe, it, expect } from 'vitest';
import {
  canonicalStringify,
  buildMerkleSnapshot,
  diffMerkleSnapshots,
} from '../merkle';
import type { EntityEnvelopeMap, Immutable } from '../registry';

const makeCard = (
  id: string,
  cost: number
): Immutable<EntityEnvelopeMap['omnicard_tcg']> =>
  Object.freeze({
    id,
    entityType: 'omnicard_tcg',
    origin: Object.freeze({ region: 'ap-east-1', nodeId: 'node-01' }),
    timestamp: 1734849360000,
    meta: Object.freeze({
      cardCode: 'OM01-001',
      cardName: '萬能元鑰',
      expansion: 'OM01',
      rarity: 'UR',
      faction: '萬能核心',
      manaCost: cost,
    }),
  }) as Immutable<EntityEnvelopeMap['omnicard_tcg']>;

describe('merkle.ts (Web Crypto Checksum)', () => {
  it('canonicalStringify 應對不同 key 順序產出完全相同字串', () => {
    const a = { b: 2, a: { y: 1, x: 0 } };
    const b = { a: { x: 0, y: 1 }, b: 2 };
    expect(canonicalStringify(a)).toBe(canonicalStringify(b));
  });

  it('相同集合無論輸入順序如何，rootHash 應一致', async () => {
    const c1 = makeCard('card-01', 1);
    const c2 = makeCard('card-02', 2);

    const s1 = await buildMerkleSnapshot([c1, c2]);
    const s2 = await buildMerkleSnapshot([c2, c1]);

    expect(s1.rootHash).toBe(s2.rootHash);
    expect(diffMerkleSnapshots(s1, s2)).toEqual({
      added: [],
      removed: [],
      changed: [],
    });
  });

  it('diffMerkleSnapshots 應精準找出 added / changed / removed', async () => {
    const local = await buildMerkleSnapshot([
      makeCard('card-01', 1),
      makeCard('card-02', 99), // changed
      makeCard('card-03', 3),  // added
    ]);

    const remote = await buildMerkleSnapshot([
      makeCard('card-01', 1),
      makeCard('card-02', 2),
      makeCard('card-04', 4),  // removed
    ]);

    const diff = diffMerkleSnapshots(local, remote);
    expect(diff).toEqual({
      added: ['card-03'],
      removed: ['card-04'],
      changed: ['card-02'],
    });
  });
});
