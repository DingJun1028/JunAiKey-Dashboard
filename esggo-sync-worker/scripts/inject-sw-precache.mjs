import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PRECACHE_MARKER = 'const PRECACHE_ASSETS = [/*__PRECACHE_ASSETS__*/];';
const CACHE_NAME_RE = /const CACHE = "([^"]+)";/;

function collectAssetsRecursively(baseDir, currentDir, out) {
  if (!fs.existsSync(currentDir)) return;
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const absPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectAssetsRecursively(baseDir, absPath, out);
    } else if (entry.isFile() && /\.(?:js|css)$/i.test(entry.name)) {
      const rel = path.relative(baseDir, absPath).split(path.sep).join('/');
      out.push(rel);
    }
  }
}

export function injectSwPrecache(siteDir) {
  const resolvedSiteDir = path.resolve(siteDir);
  const swPath = path.join(resolvedSiteDir, 'sw.js');
  if (!fs.existsSync(swPath)) {
    throw new Error(`Missing Service Worker file: ${swPath}`);
  }

  const swSource = fs.readFileSync(swPath, 'utf8');
  if (!swSource.includes(PRECACHE_MARKER)) {
    throw new Error(`Missing precache marker in ${swPath}`);
  }
  const cacheMatch = swSource.match(CACHE_NAME_RE);
  if (!cacheMatch || !cacheMatch[1]) {
    throw new Error(`Missing CACHE constant in ${swPath}`);
  }

  const relAssets = [];
  for (const fixed of ['css/tailwind.css', 'icon-192.png']) {
    if (fs.existsSync(path.join(resolvedSiteDir, fixed))) {
      relAssets.push(fixed);
    }
  }
  collectAssetsRecursively(resolvedSiteDir, path.join(resolvedSiteDir, 'assets'), relAssets);

  const uniqueSorted = Array.from(new Set(relAssets)).sort((a, b) => a.localeCompare(b));
  const hash = createHash('sha256');
  for (const rel of uniqueSorted) {
    hash.update(rel);
    hash.update('\0');
    hash.update(fs.readFileSync(path.join(resolvedSiteDir, rel)));
    hash.update('\0');
  }
  const shortHash = hash.digest('hex').slice(0, 8);
  const precacheEntries = uniqueSorted.map((rel) => `./${rel}`);
  const nextCacheName = `${cacheMatch[1]}-${shortHash}`;

  const updated = swSource
    .replace(CACHE_NAME_RE, `const CACHE = "${nextCacheName}";`)
    .replace(PRECACHE_MARKER, `const PRECACHE_ASSETS = ${JSON.stringify(precacheEntries)};`);

  fs.writeFileSync(swPath, updated, 'utf8');
  return { cacheName: nextCacheName, count: precacheEntries.length, assets: precacheEntries };
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isCli) {
  const targetDir = process.argv[2];
  if (!targetDir) {
    console.error('Usage: node inject-sw-precache.mjs <site-dir>');
    process.exit(1);
  }
  const result = injectSwPrecache(targetDir);
  console.log(`[sw-precache] Injected ${result.count} assets into ${path.join(targetDir, 'sw.js')} (cache=${result.cacheName})`);
}
