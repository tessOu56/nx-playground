# event-portal：效能、HTTP 快取與 Session 案例

## 背景

Portfolio Priority 1 要求在不破壞既有 **Nx module boundaries** 的前提下，為實際對外服務的 **`event-portal`** 補上可驗證的快取與 session 策略，並附上可重現的量測。本 repo 的公開展覽目錄在 labelled demo 模式下由 **`labelled-demo-bff`**（`apps/event-portal/src/app/api/[...path]/route.ts`）以記憶體 fixture 服務；身分驗證由 **Better Auth**（`apps/event-portal/src/libs/auth/auth.ts`）處理；前端資料層使用 **TanStack React Query**（`apps/event-portal/src/libs/api/QueryProvider.tsx`）。

優化前，所有 BFF JSON 一律 `cache-control: no-store`，`/api/health` 無快取標頭，Better Auth `session.cookieCache` 關閉，React Query 僅記憶體內快取且 `gcTime` 為 10 分鐘。

## 架構與決策

```mermaid
flowchart LR
  subgraph Browser
    RQ[React Query + sessionStorage persister]
    AC[auth-client 30s session memo]
  end
  subgraph event_portal [event-portal Next.js]
    BFF[labelled-demo-bff]
    Health[/api/health]
    BA[Better Auth cookieCache]
  end
  RQ -->|GET /api/events| BFF
  RQ -->|get-session| BA
  AC -->|get-session| BA
  BFF -->|Cache-Control public SWR| CDN[Browser / edge cache]
  Health -->|short public SWR| CDN
```

| 層級 | 策略 | 理由 |
|------|------|------|
| BFF `GET /api/events`, `GET /api/events/:id` | `public, max-age=60, stale-while-revalidate=300` | 目錄為公開 fixture，可接受 60s 新鮮度；SWR 讓 CDN/瀏覽器在 revalidate 時仍可顯示 stale |
| BFF 訂單／票券 mutations | `no-store` | 避免快取使用者交易狀態 |
| `/api/health` | `public, max-age=15, stale-while-revalidate=60` | 探針可短暫快取，降低 health 輪詢成本 |
| Better Auth `cookieCache` | `enabled: true`, `maxAge: 300` | 減少 `get-session` 對 DB 的讀取；登出仍清除 session token |
| React Query | `sessionStorage` 持久化僅 `events` / `event` / `lineSettings`；`gcTime` 30 分鐘 | 加速重整後目錄體驗，不持久化訂單／票券 |
| `auth-client` | 30s 記憶體 memo + `signOut` 清快取 | CMS organizer gate 減少重複 `fetch` |

## 關鍵實作

| 路徑 | 內容 |
|------|------|
| `apps/event-portal/src/libs/http/cache-control.ts` | `CACHE_POLICY` 與 `jsonResponseHeaders()` |
| `apps/event-portal/src/libs/api/labelled-demo-bff.ts` | 目錄 GET 套用 `PUBLIC_CATALOG` |
| `apps/event-portal/src/app/api/health/route.ts` | `PUBLIC_HEALTH` |
| `apps/event-portal/src/libs/auth/session-cache.ts` | Better Auth cookieCache 設定匯出 |
| `apps/event-portal/src/libs/auth/auth.ts` | 啟用 cookieCache |
| `apps/event-portal/src/libs/api/query-persist.ts` | 持久化白名單與預設時間 |
| `apps/event-portal/src/libs/api/QueryProvider.tsx` | `PersistQueryClientProvider` |
| `libs/auth-client/src/session.ts` | 客戶端 session memo / sign-out 失效 |
| `libs/api-client/src/queryClient.ts` | `gcTime` 與 portal 對齊（30 分鐘） |
| `scripts/perf/measure-portal.mjs` | 可重現量測腳本 |
| `apps/event-portal/lighthouserc.cjs` + `.github/workflows/lighthouse-portal.yml` | Lighthouse CI（獨立 workflow，不綁主要 `ci.yml`） |

### 測試

- `apps/event-portal/src/libs/http/cache-control.test.ts`
- `apps/event-portal/src/libs/api/labelled-demo-bff.test.ts`（驗證目錄 SWR、POST `no-store`）
- `apps/event-portal/src/libs/api/labelled-demo-idempotency.test.ts`（寫入冪等，見下文附錄）
- `apps/event-portal/src/app/api/health/route.test.ts`
- `apps/event-portal/src/libs/auth/session-cache.test.ts`
- `apps/event-portal/src/libs/api/query-persist.test.ts`
- `libs/auth-client/src/session.spec.ts`（memo 與 sign-out）
- `libs/api-client/src/queryClient.test.ts`

## Before / After 量測（本 VM 實測）

**環境**：Linux cloud VM，Node v22.24.0（CI 使用 `.nvmrc` Node 24），`EVENT_STACK_LABELLED_DEMO_BFF=1`，`next start` port `3099`。

### 建置產物

| 指標 | Before (`main`) | After |
|------|-----------------|-------|
| `.next/static` 位元組 | 2,713,218 | 2,716,678 |

（快取標頭不改變 bundle；差異來自依賴與建置時間戳，屬正常波動。）

### API `Cache-Control`

| 端點 | Before | After |
|------|--------|-------|
| `GET /api/events?limit=5` | `no-store` | `public, max-age=60, stale-while-revalidate=300` |
| `GET /api/health` | （無） | `public, max-age=15, stale-while-revalidate=60` |

### API 延遲（伺服器本機 curl，秒）

```bash
curl -sf -o /dev/null -w '%{time_total}\n' 'http://127.0.0.1:3099/api/events?limit=5'
```

三次取樣：**0.00484、0.009181、0.003589**（After；本機 BFF 已極快，主要收益在瀏覽器/CDN 重複請求與減少 session DB 讀取）。

### Lighthouse（`/zh-TW/events`，1 次 run）

| 類別 | 分數 |
|------|------|
| Performance | 0.68 |
| Accessibility | 0.96 |
| Best Practices | 1.00 |
| SEO | 0.92 |

完整報告：`docs/case-studies/artifacts/lighthouse/manifest.json`（JSON/HTML 同目錄）。

### 重現指令

```bash
make setup
pnpm exec prisma generate --schema=apps/api-server/prisma/schema.prisma
pnpm exec nx build @nx-playground/event-portal --skip-nx-cache
# 終端 A
cd apps/event-portal && EVENT_STACK_LABELLED_DEMO_BFF=1 BETTER_AUTH_SECRET=ci-only-better-auth-secret pnpm exec next start --port 3099
# 終端 B
node scripts/perf/measure-portal.mjs --label after --skip-build --port 3099
cd apps/event-portal && pnpm dlx @lhci/cli@0.14.0 autorun --config=./lighthouserc.cjs --collect.url="http://127.0.0.1:3099/zh-TW/events"
pnpm exec nx test @nx-playground/event-portal
pnpm exec nx test auth-client api-client
```

結構化摘要：`docs/case-studies/artifacts/before-optimizations.json`、`after-optimizations.json`。

## 權衡與限制

- **目錄 SWR 不適用 Postgres 即時 CMS 變更**：production 若改走 `api-server`，需在對應 route 重新評估 `Cache-Control` 與 invalidation。
- **Better Auth cookieCache** 為簽名 cookie 快取，仍依賴 session token；角色變更最壞情況下最多延遲 `maxAge`（300s）才反映，必要時可呼叫 `get-session?disableCookieCache`。
- **React Query sessionStorage** 僅覆蓋公開查詢；訂單流程仍每次重新 fetch。
- **Lighthouse 實驗室分數** 受 VM CPU 影響，CI workflow 採 **warn** 門檻，避免與主 `ci.yml` 互相拖垮。

---

## 附錄：Write-path idempotency 與 `X-Request-Id`（PR #129，不覆寫上述量測）

與快取正交：`POST /api/orders` 仍使用 `CACHE_POLICY.NO_STORE`（`cache-control.ts`），並額外要求 `Idempotency-Key`；回應帶 `X-Request-Id`。實作：`libs/api-fixtures/src/write-path/idempotency-store.ts`、`labelled-demo-bff.ts` 的 `handleCreateOrder`。

| 參數 | 預設 |
| --- | --- |
| `maxEntries` | `256` |
| `ttlMs` | `86_400_000`（24 h） |
| fingerprint | SHA-256 over stable JSON of request body |

**合併後 CI 子集（Cloud Agent，2025-12-18，merge `main` 後重跑）**

```bash
pnpm exec nx run-many -t test,build \
  --projects=api-client,@nx-playground/api-fixtures,@nx-playground/api-server,@nx-playground/event-portal \
  --skip-nx-cache
```

| Target | 結果（merge `main` 後本機 `nx … --skip-nx-cache`） |
| --- | --- |
| `api-client:test` | **11** passed |
| `@nx-playground/api-fixtures:test` | **24** passed |
| `@nx-playground/event-portal:test` | **222** passed |
| `@nx-playground/api-server:test` | **43** passed |

`labelled-demo-idempotency.test.ts` TAP duration 於本機 merge 後約 **~40 ms**（僅 idempotency suite，非 Lighthouse）。