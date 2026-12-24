import { recordClientError } from './errorLogger';

export interface PerfSample {
  readonly name: string;
  readonly durationMs: number;
  readonly timestamp: number;
}

const MAX_SAMPLES = 40;
const samples: PerfSample[] = [];

export function markPerfStart(name: string): void {
  if (typeof performance === 'undefined' || typeof performance.mark !== 'function') return;
  try {
    performance.mark(`omni:${name}:start`);
  } catch {
    // ignore unsupported mark
  }
}

export function markPerfEnd(name: string, warnThresholdMs = 1800): number {
  if (typeof performance === 'undefined' || typeof performance.mark !== 'function') return 0;
  try {
    const startMark = `omni:${name}:start`;
    const endMark = `omni:${name}:end`;
    performance.mark(endMark);
    const measure = performance.measure(`omni:${name}`, startMark, endMark);
    const durationMs = Math.round(measure.duration);
    samples.push({ name, durationMs, timestamp: Date.now() });
    if (samples.length > MAX_SAMPLES) samples.shift();

    if (durationMs > warnThresholdMs) {
      recordClientError('api-sync', `Slow operation [${name}]: ${durationMs}ms`, {
        level: 'warn',
        relayToCloud: false,
      });
    }
    return durationMs;
  } catch {
    return 0;
  }
}

export function getPerfSamples(): readonly PerfSample[] {
  return samples.slice().reverse();
}
