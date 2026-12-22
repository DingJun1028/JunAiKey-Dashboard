#!/usr/bin/env bash
set -euo pipefail

PROJECT_NAME="${1:-esggo-sync-worker}"
echo "==> Scaffolding $PROJECT_NAME (TypeBox + HLC-CRDT + CF Workers)"

rm -rf "$PROJECT_NAME"
mkdir -p "$PROJECT_NAME"/{src/{domain,repository,services,controllers,middleware,client/__tests__,domain/__tests__,services/__tests__},scripts,schemas,.github/workflows}
cd "$PROJECT_NAME"

cat > package.json <<'EOF'
{
  "name": "esggo-sync-worker",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "wrangler dev",
    "deploy": "wrangler deploy",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "smoke": "node scripts/smoke-test.mjs",
    "schema:export": "npx tsx scripts/export-schema.mjs schemas/current.schema.json",
    "schema:baseline": "npx tsx scripts/export-schema.mjs schemas/baseline.schema.json",
    "schema:check": "node scripts/check-schema-compat.mjs schemas/baseline.schema.json schemas/current.schema.json",
    "verify": "npm run typecheck && npm run test",
    "verify:all": "node scripts/verify-all.mjs"
  },
  "dependencies": {
    "@sinclair/typebox": "^0.34.0",
    "@supabase/supabase-js": "^2.45.0",
    "hono": "^4.7.0",
    "msgpackr": "^1.11.0",
    "neverthrow": "^8.1.0",
    "ts-pattern": "^5.6.0"
  },
  "devDependencies": {
    "@cloudflare/workers-types": "^4.20250101.0",
    "@types/node": "^22.10.0",
    "tsx": "^4.19.0",
    "typescript": "^5.7.0",
    "vitest": "^3.0.0",
    "wrangler": "^3.100.0"
  }
}
EOF

cat > tsconfig.json <<'EOF'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022"],
    "types": ["@cloudflare/workers-types"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true,
    "isolatedModules": true,
    "noEmit": true
  },
  "include": ["src/**/*.ts", "src/**/*.tsx"]
}
EOF

cat > wrangler.toml <<'EOF'
name = "esggo-sync-worker"
main = "src/index.ts"
compatibility_date = "2024-12-01"

[vars]
ENVIRONMENT = "development"
EOF

echo "==> Installing dependencies..."
npm install

echo ""
echo "==> Scaffold ready."
echo "    Copy the refined source files (src/, scripts/) into $PROJECT_NAME/ then run:"
echo "    npm run verify"
echo "    npm run schema:baseline && npm run schema:export && npm run schema:check"
echo "    npm run dev"
