import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test, expect } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

test('mobile viewport (390x844) renders os.html without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const osUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'os.html')).href;
  await page.goto(osUrl, { waitUntil: 'domcontentloaded' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  const taskbar = page.locator('.taskbar');
  await expect(taskbar).toBeVisible();
  const box = await taskbar.boundingBox();
  expect(box).not.toBeNull();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(845);
});
