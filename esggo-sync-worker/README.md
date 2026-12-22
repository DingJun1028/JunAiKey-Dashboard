# omniesggo-sync-worker

基於 **TypeBox AOT + `neverthrow` + Hono + Cloudflare Workers** 打造的單表多實體（Single-Table Multi-Entity）邊緣同步核心。  
架構設計對齊 **3 層 × 4 象（12 訣）** 工程範式，實現靜態契約收窄、純淨不可變執行、型別安全容錯與無狀態雜湊差異比對。

---

## 目錄結構

```text
.
├── src/
│   ├── authMiddleware.ts   # Hono Supabase Auth JWT 驗證中介層
│   ├── worker.ts           # Hono on Cloudflare Workers 邊緣 HTTP 路由入口
│   ├── syncService.ts      # 寫入前強制驗證防線與單表查詢服務 (SyncService)
│   ├── merkle.ts (src/domain/merkle.ts) # Web Crypto SHA-256 穩定序列化與 Merkle 差異比對
│   ├── registry.ts (src/domain/registry.ts) # 8 種實體 Schema、AOT 編譯驗證器 (validateWithMeta)
│   ├── queueTransport.ts   # Cloudflare Queue 非同步傳輸層與 Batch Consumer
│   ├── aiService.ts        # Cloudflare Workers AI 封裝
│   ├── client/             # React 前端原始碼
│   └── domain/__tests__/   # 單元測試（registry, hlc, merkle, hlcClock）
├── scripts/                # 部署與煙霧測試腳本
├── supabase/               # migration.sql 與 Edge Function
├── openapi.yaml            # OpenAPI 3.1 規格
└── wrangler.toml           # Cloudflare Workers 與 Queue 綁定設定
```

## 模組依賴與資料流

```mermaid
graph TD
    Client[前端 / 邊緣節點] -->|POST /api/sync| Worker[worker.ts]
    Worker -->|routeIncomingSync| Registry[registry.ts]
    Registry -->|AOT Check + freeze| Service[syncService.ts]
    Service -->|put / listByType| Storage[(omniesggo_master)]
    Service -->|非同步派送| Queue[queueTransport.ts]
    Queue -->|ack / retry| Consumer[Queue Consumer]
    Storage -->|buildMerkleSnapshot| Merkle[merkle.ts]
    Merkle -->|diffMerkleSnapshots| Client
```

## 支援的四大實體 (omniesggo_master)

| entityType | 核心欄位 (meta) | 關鍵約束 |
|---|---|---|
| task | title, status, assigneeId?, dueAt? | status: todo \| in_progress \| done |
| esg_metric | metricCode, value, unit, reportingPeriod, sourceOrigin | 強制 sourceOrigin 可溯源欄位 |
| space_template | name, mode, slotCount, locked | mode: bento \| canvas，slotCount >= 1 |
| tcg_card | cardName, tier, elementIndex, cost | tier: ROOT \| CORE \| PEAK，elementIndex: 0–11 |

## 3 × 4 核心架構對應

| 層次 | 體（本體契約） | 相（邊界形態） | 用（執行法則） | 極（終極狀態） |
|---|---|---|---|---|
| 本質層 | 無有定義<br>Type.Unknown() / 最小契約 | 無相可執<br>泛型 createEnvelopeSchema | 無住生心<br>無狀態轉換函式 | 無智無得<br>冪等正規化 / canonicalStringify |
| 運行層 | 無作妙德<br>TypeBox AOT 宣告式編譯 | 無染清淨<br>Immutable<T> / Object.freeze | 無漏真智<br>Disposable / 明確資源生命週期 | 無生法忍<br>neverthrow Result 承接錯誤 |
| 通達層 | 無礙圓通<br>多型 Transport<T> 介面 | 無邊法界<br>Cloudflare Edge / Workers | 無盡藏海<br>AsyncGenerator 惰性串流 | 無始無終<br>Hono 路由 / Queue 事件迴圈 |

## 快速開始

### 1. 執行單元與整合測試

```bash
npx vitest run registry.test.ts worker.test.ts merkle.test.ts
```

### 2. 建立 Cloudflare Queue（首次部署）

```bash
npx wrangler queues create omniesggo-sync-events
```

### 3. 部署至 Cloudflare Workers

```bash
npx wrangler deploy
```

## API 端點一覽

- `POST /api/sync` — 寫入單筆實體，依 entityType 執行 AOT 驗證；成功回傳 202，未知類型回傳 404，驗證失敗回傳 400。
- `GET /api/sync/:entityType` — 依指定 entityType 讀取單表集合；非法類型回傳 400。

整套架構的文件、契約、測試與部署設定都已齊備，可以直接落地整合。
