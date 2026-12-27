import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT_PATH = path.resolve(process.cwd(), 'scripts/inject-sw-precache.mjs');
const SW_TEMPLATE_PATH = path.resolve(process.cwd(), '../frontend/sw.js');

const tmpDirs: string[] = [];

function createTempSite(mainJsContent: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-sw-precache-'));
  tmpDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'css'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'sw.js'), fs.readFileSync(SW_TEMPLATE_PATH, 'utf8'));
  fs.writeFileSync(path.join(dir, 'css/tailwind.css'), 'body{margin:0}');
  fs.writeFileSync(path.join(dir, 'icon-192.png'), 'png-bytes');
  fs.writeFileSync(path.join(dir, 'assets/main.js'), mainJsContent);
  fs.writeFileSync(path.join(dir, 'assets/chunk.js'), 'export const ok = true;');
  fs.writeFileSync(path.join(dir, 'assets/main.js.map'), '{}');
  return dir;
}

afterEach(() => {
  while (tmpDirs.length > 0) {
    const dir = tmpDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('inject-sw-precache.mjs', () => {
  it('injects built JS/CSS assets and hashes CACHE name deterministically', () => {
    const siteA = createTempSite('console.log("v1");');
    execFileSync(process.execPath, [SCRIPT_PATH, siteA], { stdio: 'pipe' });
    const outA = fs.readFileSync(path.join(siteA, 'sw.js'), 'utf8');

    expect(outA).toMatch(/const CACHE = "omnicitadel-v\d+-[0-9a-f]{8}";/);
    expect(outA).toContain('./assets/chunk.js');
    expect(outA).toContain('./assets/main.js');
    expect(outA).toContain('./css/tailwind.css');
    expect(outA).toContain('./icon-192.png');
    expect(outA).not.toContain('main.js.map');
    expect(outA).not.toContain('/*__PRECACHE_ASSETS__*/');

    const siteB = createTempSite('console.log("v2");');
    execFileSync(process.execPath, [SCRIPT_PATH, siteB], { stdio: 'pipe' });
    const outB = fs.readFileSync(path.join(siteB, 'sw.js'), 'utf8');

    const cacheA = outA.match(/const CACHE = "([^"]+)";/)?.[1];
    const cacheB = outB.match(/const CACHE = "([^"]+)";/)?.[1];
    expect(cacheA).toBeTruthy();
    expect(cacheB).toBeTruthy();
    expect(cacheA).not.toBe(cacheB);
  });

  it('fails closed when the precache marker is missing', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-sw-precache-bad-'));
    tmpDirs.push(dir);
    fs.writeFileSync(path.join(dir, 'sw.js'), 'const CACHE = "omnicitadel-v24";\n');

    expect(() => execFileSync(process.execPath, [SCRIPT_PATH, dir], { stdio: 'pipe' })).toThrow();
  });
});
