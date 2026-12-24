import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('openapi contract', () => {
  const spec = readFileSync(join(process.cwd(), 'openapi.yaml'), 'utf8');

  it('declares the core sync endpoints', () => {
    expect(spec).toContain('/api/sync:');
    expect(spec).toContain('/api/sync/{entityType}:');
    expect(spec).toContain('/api/gennie/think:');
  });

  it('declares 413 and 429 responses', () => {
    expect(spec).toContain('PayloadTooLarge');
    expect(spec).toContain('RateLimited');
  });

  it('uses 768-dim embedding', () => {
    expect(spec).toContain('minItems: 768');
  });

  it('declares /api/sync/export with format and content types', () => {
    expect(spec).toContain('/api/sync/export:');
    expect(spec).toContain('enum: [json, md, csv]');
    expect(spec).toContain('application/json:');
    expect(spec).toContain('text/markdown:');
    expect(spec).toContain('text/csv:');
  });

  it('declares RPG endpoints', () => {
    expect(spec).toContain('/api/rpg/character:');
    expect(spec).toContain('/api/rpg/tasks:');
    expect(spec).toContain('/api/rpg/gennie/realize:');
    expect(spec).toContain('/api/rpg/catalog:');
  });

  it('declares /api/search/semantic endpoint and schemas', () => {
    expect(spec).toContain('/api/search/semantic:');
    expect(spec).toContain('operationId: textSemanticSearch');
    expect(spec).toContain('SemanticSearchRequest:');
    expect(spec).toContain('SemanticSearchResponse:');
    expect(spec).toContain('/api/search/backfill:');
    expect(spec).toContain('operationId: backfillSecondBrainEmbeddings');
  });
});