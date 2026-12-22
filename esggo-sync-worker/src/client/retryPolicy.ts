export interface RetryState {
  attempts: number;
  nextRetryAt: number;
}

export class BackoffTracker {
  private readonly states = new Map<string, RetryState>();

  constructor(
    private readonly baseDelayMs = 1_000,
    private readonly maxDelayMs = 60_000,
    private readonly maxAttempts = 8
  ) {}

  canAttempt(uuid: string, now = Date.now()): boolean {
    const state = this.states.get(uuid);
    if (!state) return true;
    if (state.attempts >= this.maxAttempts) return false;
    return now >= state.nextRetryAt;
  }

  recordFailure(uuid: string, now = Date.now()): RetryState {
    const prev = this.states.get(uuid) ?? { attempts: 0, nextRetryAt: 0 };
    const attempts = prev.attempts + 1;
    const expDelay = Math.min(this.baseDelayMs * 2 ** (attempts - 1), this.maxDelayMs);
    const jitter = expDelay * (0.8 + Math.random() * 0.4);

    const next: RetryState = {
      attempts,
      nextRetryAt: now + Math.round(jitter),
    };
    this.states.set(uuid, next);
    return next;
  }

  clear(uuid: string): void {
    this.states.delete(uuid);
  }
}
