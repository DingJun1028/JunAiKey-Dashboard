import { describe, it, expect, vi, afterEach } from 'vitest';
import { BackoffTracker } from '../retryPolicy';

describe('BackoffTracker', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('初次與清除後應允許立即重試', () => {
    const tracker = new BackoffTracker(1000, 10000, 3);
    expect(tracker.canAttempt('uuid-1', 0)).toBe(true);

    tracker.recordFailure('uuid-1', 0);
    tracker.clear('uuid-1');
    expect(tracker.canAttempt('uuid-1', 0)).toBe(true);
  });

  it('失敗後應依指數退避延後下次重試時間', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const tracker = new BackoffTracker(1000, 10000, 5);

    const r1 = tracker.recordFailure('uuid-1', 0);
    expect(r1.attempts).toBe(1);
    expect(r1.nextRetryAt).toBe(1000);
    expect(tracker.canAttempt('uuid-1', 999)).toBe(false);
    expect(tracker.canAttempt('uuid-1', 1000)).toBe(true);

    const r2 = tracker.recordFailure('uuid-1', 1000);
    expect(r2.attempts).toBe(2);
    expect(r2.nextRetryAt).toBe(3000);
  });

  it('超過 maxAttempts 後應停止重試', () => {
    const tracker = new BackoffTracker(1000, 10000, 2);
    tracker.recordFailure('uuid-1', 0);
    tracker.recordFailure('uuid-1', 5000);

    expect(tracker.canAttempt('uuid-1', 999_999)).toBe(false);
  });
});
