import { test, expect } from '@playwright/test';

test('health endpoint responds 200', async ({ request }) => {
  const base = process.env.E2E_API_URL ?? 'http://localhost:8787';
  const res = await request.get(`${base}/health`);
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
});

test('sync endpoint requires auth', async ({ request }) => {
  const base = process.env.E2E_API_URL ?? 'http://localhost:8787';
  const res = await request.post(`${base}/api/sync`, { data: {} });
  expect(res.status()).toBe(401);
});