import { describe, expect, it } from 'vitest';
import {
  FACTION_FRAMES_44,
  formatCanonicalCardRef,
  getFactionFrames,
  normalizeFactionKey,
} from '../tcgFactionFrames';

describe('V3 canonical 44-faction frames', () => {
  it('contains all 44 documented canonical faction entries', () => {
    expect(Object.keys(FACTION_FRAMES_44)).toHaveLength(44);
  });

  it('normalizes trailing 陣營 suffix', () => {
    expect(normalizeFactionKey('光輝陣營')).toBe('光輝');
    expect(normalizeFactionKey('秩序陣營')).toBe('秩序');
    expect(normalizeFactionKey('創世中樞')).toBe('創世中樞');
  });

  it('splits dual and tri faction strings preserving distinct 4-channel specs', () => {
    const tri = getFactionFrames('日光·星辰·高天原');
    expect(tri.map((f) => f.glyph)).toEqual(['日', '星', '原']);
    expect(tri.map((f) => f.shape)).toEqual(['circle', 'circle', 'square']);

    // Ensure similar factions remain distinct per whitepaper
    expect(FACTION_FRAMES_44.冥界?.shape).not.toBe(FACTION_FRAMES_44.冥界審判?.shape);
    expect(FACTION_FRAMES_44.聖域?.pattern).not.toBe(FACTION_FRAMES_44.聖火?.pattern);
    expect(FACTION_FRAMES_44.英靈殿?.pattern).not.toBe(FACTION_FRAMES_44.瓦爾哈拉?.pattern);
    expect(FACTION_FRAMES_44.跨界?.glyph).not.toBe(FACTION_FRAMES_44.跨界聯合?.glyph);
  });

  it('formats canonical pool + code + name references', () => {
    expect(formatCanonicalCardRef('courier:DC01-001', '標準特派·荷米斯')).toBe('124 池 DC01-001 標準特派·荷米斯');
    expect(formatCanonicalCardRef('omni:OMNI-CORE-01', '萬能元鑰核心')).toBe('OmniCard 池 OMNI-CORE-01 萬能元鑰核心');
  });
});
