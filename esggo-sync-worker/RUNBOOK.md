# Version Evolution and Safe Rollback Runbook

## Scenario table

| Scenario | Standard procedure | Rollback / safety |
|---|---|---|
| Add optional field (e.g. priority) | Add `Type.Optional(...)` or default in `SyncFieldsSchema` and `SyncClocksSchema` → update `schemas/baseline.schema.json` → run `npm run schema:check` | Old offline devices without the field still pass validation; `mergeFieldCrdt` keeps untouched fields |
| Switch storage backend (NCB ↔ Supabase) | Add new `EntityRepository` impl → swap factory in `src/index.ts` → run `npm run smoke` with `ENVIRONMENT=development` | `wrangler deployments list` + `wrangler rollback` revert within seconds |
| 5xx spike after deploy | `npx wrangler tail esggo-sync-worker --format=pretty`, filter `level: "error"` | Roll back with `npx wrangler rollback`; client Outbox retries with exponential backoff |
| Suspected client data divergence | Call `GET /api/v1/sync/merkle`, compare remote `rootHash` with local `buildMerkleSummary` | Re-pull only buckets returned by `diffMerkleBuckets`; no need to clear IndexedDB |

## Operational commands

- Deploy: `npm run deploy`
- Tail logs: `npx wrangler tail esggo-sync-worker --format=pretty`
- Rollback: `npx wrangler rollback`
- Smoke test: `WORKER_URL=https://esggo-sync-worker.<subdomain>.workers.dev npm run smoke`
- Full verify: `npm run verify:all`
- Benchmark: `npx tsx scripts/bench-sync.mjs`

## 依賴釘死與 Dependabot

- `package.json` 的 `overrides.ws = ^8.23.4` 是刻意的：`miniflare` 把 `ws` 鎖在 8.23.1（dev-only），Dependabot 對 transitive 依賴無法開 PR，安全更新會一直失敗。
- 升 `miniflare`／`wrangler` 時一併確認 `ws` 解析版本不低於 override；不要移除這段，除非上游已自行放寬。
- 鎖檔僅手改 `node_modules/ws` 一筆（version／resolved／integrity 與 registry tarball sha512 對過），其餘 320 筆未動。
