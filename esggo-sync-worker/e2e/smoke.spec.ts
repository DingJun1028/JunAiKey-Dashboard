import { test, expect } from '@playwright/test';

test('health endpoint responds 200', async ({ request }) => {
  const res = await request.get('/health');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
});

test('sync endpoint requires auth', async ({ request }) => {
  const res = await request.post('/api/sync', { data: {} });
  expect(res.status()).toBe(401);
});

test('rpg character endpoint requires auth', async ({ request }) => {
  const res = await request.get('/api/rpg/character');
  expect(res.status()).toBe(401);
});

test('sprite think endpoint requires auth', async ({ request }) => {
  const res = await request.post('/api/sprite/think', {
    data: { prompt: 'ping', valence: 0 },
  });
  expect(res.status()).toBe(401);
});
