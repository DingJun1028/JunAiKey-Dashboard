import { describe, expect, it } from 'vitest';
import { getPerfSamples, markPerfEnd, markPerfStart } from '../perfTelemetry';

describe('perfTelemetry', () => {
  it('records start/end duration samples safely', () => {
    markPerfStart('unit_test_op');
    const elapsed = markPerfEnd('unit_test_op', 5000);
    expect(elapsed).toBeGreaterThanOrEqual(0);

    const samples = getPerfSamples();
    expect(samples.length).toBeGreaterThan(0);
    expect(samples[0]?.name).toBe('unit_test_op');
  });
});
