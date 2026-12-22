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
