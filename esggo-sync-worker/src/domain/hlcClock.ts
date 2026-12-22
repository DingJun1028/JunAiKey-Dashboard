export type HlcTimestamp = string;

export interface ParsedHlc {
  readonly physicalMs: number;
  readonly counter: number;
  readonly nodeId: string;
}

const HLC_REGEX = /^(\d{13}):(\d{4}):([a-zA-Z0-9_-]+)$/;

export function compareHlc(a: HlcTimestamp, b: HlcTimestamp): number {
  return a === b ? 0 : a > b ? 1 : -1;
}

export function parseHlc(hlc: HlcTimestamp): ParsedHlc | null {
  const match = HLC_REGEX.exec(hlc);
  if (!match) return null;
  return { physicalMs: Number(match[1]), counter: Number(match[2]), nodeId: match[3]! };
}

export function formatHlc(physicalMs: number, counter: number, nodeId: string): HlcTimestamp {
  return `${String(Math.floor(physicalMs)).padStart(13, '0')}:${String(counter).padStart(4, '0')}:${nodeId}`;
}

export class HlcClock {
  private lastPhysicalMs: number;
  private counter: number;

  constructor(
    public readonly nodeId: string,
    initialHlc?: HlcTimestamp,
    private readonly maxDriftMs = 60_000
  ) {
    const parsed = initialHlc ? parseHlc(initialHlc) : null;
    this.lastPhysicalMs = parsed?.physicalMs ?? 0;
    this.counter = parsed?.counter ?? 0;
  }

  tick(nowMs = Date.now()): HlcTimestamp {
    const nextPhysical = Math.max(this.lastPhysicalMs, nowMs);
    if (nextPhysical === this.lastPhysicalMs) {
      this.counter += 1;
      if (this.counter > 9999) {
        this.lastPhysicalMs += 1;
        this.counter = 0;
      }
    } else {
      this.lastPhysicalMs = nextPhysical;
      this.counter = 0;
    }
    return formatHlc(this.lastPhysicalMs, this.counter, this.nodeId);
  }

  receive(remoteHlc: HlcTimestamp, nowMs = Date.now()): HlcTimestamp {
    const remote = parseHlc(remoteHlc);
    if (!remote) throw new Error(`Invalid remote HLC format: ${remoteHlc}`);
    if (remote.physicalMs - nowMs > this.maxDriftMs) {
      throw new Error(`Remote clock drift exceeded limit (${remote.physicalMs - nowMs}ms)`);
    }

    const nextPhysical = Math.max(this.lastPhysicalMs, remote.physicalMs, nowMs);
    if (nextPhysical === this.lastPhysicalMs && nextPhysical === remote.physicalMs) {
      this.counter = Math.max(this.counter, remote.counter) + 1;
    } else if (nextPhysical === this.lastPhysicalMs) {
      this.counter += 1;
    } else if (nextPhysical === remote.physicalMs) {
      this.counter = remote.counter + 1;
    } else {
      this.counter = 0;
    }
    this.lastPhysicalMs = nextPhysical;
    return formatHlc(this.lastPhysicalMs, this.counter, this.nodeId);
  }

  current(): HlcTimestamp {
    return formatHlc(this.lastPhysicalMs, this.counter, this.nodeId);
  }
}
