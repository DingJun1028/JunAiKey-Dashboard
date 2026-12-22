export type HlcTimestamp = string; // 格式：<13位物理毫秒>:<4位邏輯計數器>:<節點ID>

export interface ParsedHlc {
  physicalMs: number;
  counter: number;
  nodeId: string;
}

const HLC_REGEX = /^(\d{13}):(\d{4}):([a-zA-Z0-9_-]+)$/;

/**
 * 解析 HLC 字串
 */
export function parseHlc(hlc: HlcTimestamp): ParsedHlc | null {
  const match = HLC_REGEX.exec(hlc);
  if (!match) return null;
  return {
    physicalMs: Number(match[1]),
    counter: Number(match[2]),
    nodeId: match[3]!,
  };
}

/**
 * 格式化為可安全用於字典序比較 (a > b) 的固定寬度字串
 */
export function formatHlc(physicalMs: number, counter: number, nodeId: string): HlcTimestamp {
  const ts = String(Math.floor(physicalMs)).padStart(13, '0');
  const cnt = String(counter).padStart(4, '0');
  return `${ts}:${cnt}:${nodeId}`;
}

/**
 * 混合邏輯時鐘產生器（相容瀏覽器、Node.js 與 Cloudflare Workers）
 */
export class HlcClock {
  public readonly nodeId: string;
  private readonly maxDriftMs: number;
  private lastPhysicalMs: number;
  private counter: number;

  constructor(
    nodeId: string,
    initialHlc?: HlcTimestamp,
    maxDriftMs: number = 60_000
  ) {
    this.nodeId = nodeId;
    this.maxDriftMs = maxDriftMs;
    if (initialHlc) {
      const parsed = parseHlc(initialHlc);
      this.lastPhysicalMs = parsed ? parsed.physicalMs : 0;
      this.counter = parsed ? parsed.counter : 0;
    } else {
      this.lastPhysicalMs = 0;
      this.counter = 0;
    }
  }

  /**
   * 本地產生事件時呼叫（例如：使用者修改標題、軟刪除）
   */
  tick(nowMs: number = Date.now()): HlcTimestamp {
    const nextPhysical = Math.max(this.lastPhysicalMs, nowMs);

    if (nextPhysical === this.lastPhysicalMs) {
      this.counter += 1;
      if (this.counter > 9999) {
        // 極端情況：同一毫秒內超過 10,000 次事件，強制進位 1ms
        this.lastPhysicalMs += 1;
        this.counter = 0;
      }
    } else {
      this.lastPhysicalMs = nextPhysical;
      this.counter = 0;
    }

    return formatHlc(this.lastPhysicalMs, this.counter, this.nodeId);
  }

  /**
   * 接收到遠端同步封包的 HLC 時呼叫，確保本地時鐘追上並維持因果順序
   */
  receive(remoteHlc: HlcTimestamp, nowMs: number = Date.now()): HlcTimestamp {
    const remote = parseHlc(remoteHlc);
    if (!remote) {
      throw new Error(`Invalid remote HLC format: ${remoteHlc}`);
    }

    // 防禦惡意或嚴重失準的未來時鐘
    if (remote.physicalMs - nowMs > this.maxDriftMs) {
      throw new Error(
        `Remote clock drift exceeded limit (${remote.physicalMs - nowMs}ms > ${this.maxDriftMs}ms)`
      );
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

  /**
   * 取得目前最新狀態字串（適合持久化存回 localStorage / SQLite WASM）
   */
  current(): HlcTimestamp {
    return formatHlc(this.lastPhysicalMs, this.counter, this.nodeId);
  }
}
