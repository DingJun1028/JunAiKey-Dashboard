import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('openapi contract', () => {
  const spec = readFileSync(join(process.cwd(), 'openapi.yaml'), 'utf8');

  it('declares the core sync endpoints', () => {
    expect(spec).toContain('/api/sync:');
    expect(spec).toContain('/api/sync/{entityType}:');
    expect(spec).toContain('/api/sprite/think:');
  });

  it('declares 413 and 429 responses', () => {
    expect(spec).toContain('PayloadTooLarge');
    expect(spec).toContain('RateLimited');
  });

  it('uses 768-dim embedding', () => {
    expect(spec).toContain('minItems: 768');
  });
});