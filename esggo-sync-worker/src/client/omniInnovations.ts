import type { RpgAppState } from './rpgStore';

type QuestCard = RpgAppState['quests'][number];
type ChronicleEntry = RpgAppState['chronicles'][number];

// ============================================================================
// 1. 熵減煉金術 (Entropy Alchemy)
// ============================================================================
export function scanStaleQuests(quests: readonly QuestCard[], now = Date.now(), daysThreshold = 7): QuestCard[] {
  const cutoff = now - daysThreshold * 86_400_000;
  return quests.filter((q) => {
    if (q.status !== 'active') return false;
    const createdMs = Date.parse(q.createdAt || '');
    return q.sealCount > 0 || (Number.isFinite(createdMs) && createdMs < cutoff);
  });
}

// ============================================================================
// 2. 精力效價共振波 (Valence Resonance Weather)
// ============================================================================
export type WeatherMode = 'starlight_clear' | 'auric_breeze' | 'emerald_mist' | 'deep_sanctuary';

export interface ValenceWeatherInfo {
  readonly mode: WeatherMode;
  readonly label: string;
  readonly glyph: string;
  readonly advice: string;
  readonly accentHex: string;
}

export function computeValenceWeather(valence: number, completionRate = 0.5): ValenceWeatherInfo {
  if (valence >= 0.45 && completionRate >= 0.4) {
    return {
      mode: 'starlight_clear',
      label: '晴空星海・全速共鳴',
      glyph: '🌟',
      advice: '精力充沛，適合直擊 Q1/Q2 高價值核心任務！',
      accentHex: '#00a8c6',
    };
  }
  if (valence >= 0) {
    return {
      mode: 'auric_breeze',
      label: '金輝微風・穩步推進',
      glyph: '🌤️',
      advice: '節奏穩定，建議串聯 1 個番茄鐘完成關鍵步驟。',
      accentHex: '#d4af37',
    };
  }
  if (valence >= -0.45) {
    return {
      mode: 'emerald_mist',
      label: '翡翠晨霧・輕量暖機',
      glyph: '🌿',
      advice: '能量偏低，先以 5 分鐘微任務或習慣打卡維持連擊。',
      accentHex: '#10b981',
    };
  }
  return {
    mode: 'deep_sanctuary',
    label: '深海庇護所・溫柔休整',
    glyph: '🌊',
    advice: '進入低耗能庇護模式：暫緩重壓任務，專注呼吸與 1 件小事。',
    accentHex: '#3b82f6',
  };
}

// ============================================================================
// 3. 雙神合體・跨裝置接力鎖 (Cross-Device Relay Lock)
// ============================================================================
export interface RelayFocusPayload {
  readonly active: boolean;
  readonly goalTitle: string;
  readonly remainingSec: number;
  readonly mode: 'pomodoro' | 'stopwatch';
  readonly updatedAt: number;
}

export function broadcastRelayFocus(payload: RelayFocusPayload): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('omnicitadel_relay_focus_v1', JSON.stringify(payload));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('omnicitadel_relay_v1');
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // ignore storage/channel errors in restricted environments
  }
}

// ============================================================================
// 4. 時空回音・語音速記煉卡 (Voice-to-TCG Card)
// ============================================================================
export interface VoiceCardBlueprint {
  readonly title: string;
  readonly tag: string;
  readonly quadrant: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  readonly xp: number;
}

export function parseVoiceToTcgBlueprint(transcript: string): VoiceCardBlueprint {
  const clean = transcript.trim() || '語音靈感速記';
  const tagMatch = clean.match(/#([A-Za-z0-9_\u4e00-\u9fa5]+)/);
  const tag = tagMatch ? `#${tagMatch[1]}` : '#VoiceForge';
  const isUrgent = /(緊急|立刻|今天|馬上|urgent|asap|deadline)/i.test(clean);
  const isImportant = /(架構|策略|目標|核心|重要|設計|plan|core)/i.test(clean);
  const quadrant: 'Q1' | 'Q2' | 'Q3' | 'Q4' =
    isUrgent && isImportant ? 'Q1' : !isUrgent && isImportant ? 'Q2' : isUrgent ? 'Q3' : 'Q2';
  const xp = quadrant === 'Q1' ? 80 : quadrant === 'Q2' ? 60 : 40;
  const title = clean.replace(/#[A-Za-z0-9_\u4e00-\u9fa5]+/g, '').trim().slice(0, 48) || clean.slice(0, 48);
  return { title, tag, quadrant, xp };
}

// ============================================================================
// 5. 因果律時間軸 (Karma Replay Chronicle)
// ============================================================================
export interface KarmaNode {
  readonly id: string;
  readonly ts: string;
  readonly title: string;
  readonly category: 'quest' | 'chronicle';
  readonly statHint: 'STR' | 'VIT' | 'INT' | 'WIS' | 'LUK';
  readonly xpDelta: number;
}

export function buildKarmaTimeline(chronicles: readonly ChronicleEntry[], quests: readonly QuestCard[], limit = 12): KarmaNode[] {
  const nodes: KarmaNode[] = [];
  for (const q of quests) {
    if (q.status === 'done') {
      nodes.push({
        id: `q-${q.id}`,
        ts: q.deliveredAt ?? q.createdAt,
        title: q.title,
        category: 'quest',
        statHint: (q.questAttr?.toUpperCase() as KarmaNode['statHint']) ?? (q.slotRow === 'q1' ? 'STR' : q.slotRow === 'q2' ? 'INT' : 'WIS'),
        xpDelta: q.xp,
      });
    }
  }
  for (const c of chronicles) {
    nodes.push({
      id: `c-${c.id}`,
      ts: c.date,
      title: (c.highlight || c.lesson || c.sealName).slice(0, 42),
      category: 'chronicle',
      statHint: 'WIS',
      xpDelta: 15,
    });
  }
  return nodes.sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts)).slice(0, limit);
}

// ============================================================================
// 6. 盟軍靈魂共鳴 (Async Co-op Raid Boss)
// ============================================================================
export interface WeeklyRaidBoss {
  readonly bossId: string;
  readonly name: string;
  readonly maxHp: number;
  readonly currentHp: number;
  readonly allyHits: number;
  readonly defeated: boolean;
}

export function createWeeklyRaidBoss(): WeeklyRaidBoss {
  return {
    bossId: 'boss-chaos-leviathan',
    name: '混沌拖延巨獸・利維坦',
    maxHp: 1000,
    currentHp: 1000,
    allyHits: 0,
    defeated: false,
  };
}

export function dealRaidDamage(boss: WeeklyRaidBoss, rawXp: number): WeeklyRaidBoss {
  const dmg = Math.max(10, Math.round(rawXp * 1.5));
  const nextHp = Math.max(0, boss.currentHp - dmg);
  return {
    ...boss,
    currentHp: nextHp,
    allyHits: boss.allyHits + 1,
    defeated: nextHp === 0,
  };
}

// ============================================================================
// 8. 生理節律 × 難度動態調頻 (Circadian Difficulty Tuner)
// ============================================================================
export interface CircadianTuneResult {
  readonly currentHour: number;
  readonly peakHour: number;
  readonly phase: 'peak_flow' | 'steady' | 'recovery_gentle';
  readonly recommendation: string;
}

export function analyzeCircadianPeak(quests: readonly QuestCard[], nowDate = new Date()): CircadianTuneResult {
  const hourCounts = new Array<number>(24).fill(0);
  for (const q of quests) {
    if (q.status === 'done' && (q.deliveredAt || q.createdAt)) {
      const h = new Date(q.deliveredAt ?? q.createdAt).getHours();
      if (h >= 0 && h < 24) hourCounts[h] = (hourCounts[h] ?? 0) + 1;
    }
  }
  let peakHour = 10;
  let maxHits = -1;
  for (let h = 0; h < 24; h++) {
    if ((hourCounts[h] ?? 0) > maxHits) {
      maxHits = hourCounts[h] ?? 0;
      peakHour = h;
    }
  }
  if (maxHits <= 0) peakHour = 10;
  const currentHour = nowDate.getHours();
  const dist = Math.min(Math.abs(currentHour - peakHour), 24 - Math.abs(currentHour - peakHour));
  if (dist <= 2) {
    return {
      currentHour,
      peakHour,
      phase: 'peak_flow',
      recommendation: `黃金心流時段（峰值 ${peakHour}:00）— 推薦攻克 Q1/Q2 深度任務`,
    };
  }
  if (currentHour >= 22 || currentHour < 6) {
    return {
      currentHour,
      peakHour,
      phase: 'recovery_gentle',
      recommendation: '夜間修復時段 — 建議僅做睡前復盤或低摩擦打卡',
    };
  }
  return {
    currentHour,
    peakHour,
    phase: 'steady',
    recommendation: `平穩推進時段（峰值 ${peakHour}:00）— 適合處理日常任務與習慣打卡`,
  };
}

// ============================================================================
// 9. NFC / QR 實體聖物綁定 (Physical Relic Trigger)
// ============================================================================
export interface RelicTrigger {
  readonly type: 'lamp' | 'quest' | 'vault';
  readonly targetId?: string;
}

export function parseRelicDeepLink(search: string): RelicTrigger | null {
  const params = new URLSearchParams(search);
  const relic = params.get('relic');
  if (relic === 'lamp' || relic === 'quest' || relic === 'vault') {
    const id = params.get('id') ?? undefined;
    return { type: relic, targetId: id };
  }
  return null;
}

export function buildRelicUrl(baseUrl: string, type: RelicTrigger['type'], targetId?: string): string {
  const u = new URL(baseUrl);
  u.searchParams.set('relic', type);
  if (targetId) u.searchParams.set('id', targetId);
  return u.toString();
}

// ============================================================================
// 10. SVG 動態戰報明信片雷達與 5T 雜湊水印 (Chronicle Mint)
// ============================================================================
export function buildChronicleRadarPoints(
  stats: { readonly str: number; readonly vit: number; readonly int: number; readonly wis: number; readonly luk: number },
  cx = 60,
  cy = 60,
  maxR = 44
): string {
  const vals = [stats.str, stats.vit, stats.int, stats.wis, stats.luk];
  const peak = Math.max(20, ...vals);
  return vals
    .map((v, i) => {
      const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
      const r = (Math.max(4, v) / peak) * maxR;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');
}

export function computeChronicle5THash(summary: string): string {
  let h = 2166136261;
  for (let i = 0; i < summary.length; i++) {
    h ^= summary.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `5T-${(h >>> 0).toString(16).padStart(8, '0').toUpperCase()}`;
}
