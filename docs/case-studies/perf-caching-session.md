# Perf, caching & session — measured baseline (as-built)

本文件只記錄本 repo **可指向的設定與在本機執行過的指令輸出**，不含推估的 Lighthouse 分數或外部 benchmark。

## React Query（client SWR）

來源：`apps/event-portal/src/libs/api/QueryProvider.tsx`、`libs/api-client/src/queryClient.ts`

| 設定 | 值 |
| --- | --- |
| `staleTime` | `5 * 60 * 1000`（300 000 ms） |
| `gcTime` | `10 * 60 * 1000`（600 000 ms） |
| `refetchOnWindowFocus` | `false` |
| `retry`（queries） | `1` |

事件列表 hook 另見 `apps/event-portal/src/libs/api/hooks/useEvents.ts`（同樣 `staleTime: 5 * 60 * 1000`）。

Catalog URL 會寫入 `sessionStorage`（`apps/event-portal/src/libs/api/catalog-query.ts` 的 `catalogHrefStorageKey`），僅用於返回列表時還原篩選狀態，不是 API response cache。

## Next.js App Router（HTTP / RSC）

來源：`apps/event-portal/src/libs/seo/presets.ts`

| 頁面預設 | `revalidate` | `fetchCache` |
| --- | --- | --- |
| `checkout` | `0` | `force-no-store` |
| `orderDetail` | `0` | `force-no-store` |
| `home` / `eventDetail` | `false` | `force-cache` |
| `hybrid` | `60` | `auto` |
| `edge` | `300` | `default-cache` |

BFF mutation 路徑固定 `cache-control: no-store`（`apps/event-portal/src/libs/api/labelled-demo-bff.ts` 的 `jsonResponse`）。

## Better Auth session

來源：`apps/event-portal/src/libs/auth/auth.ts`

```ts
cookieCache: {
  enabled: false,
},
session.expiresIn: 60 * 60 * 24 * 7,
```

## Write-path idempotency（記憶體邊界）

來源：`libs/api-fixtures/src/write-path/idempotency-store.ts`

| 參數 | 預設 |
| --- | --- |
| `maxEntries` | `256` |
| `ttlMs` | `86_400_000`（24 h） |
| fingerprint | SHA-256 over stable JSON of request body |

## 驗證指令（本分支執行紀錄）

在 Cloud Agent workspace（Node **v22.24.0**，repo 要求 Node 24+ 見 `.nvmrc`）執行：

```bash
pnpm exec nx run api-client:test --skip-nx-cache
pnpm exec nx run @nx-playground/api-fixtures:test --skip-nx-cache
pnpm exec nx run @nx-playground/event-portal:test --skip-nx-cache
pnpm exec nx run @nx-playground/api-server:test --skip-nx-cache
pnpm exec nx run-many -t build --projects=api-client,@nx-playground/api-fixtures,@nx-playground/api-server,@nx-playground/event-portal --skip-nx-cache
```

結果摘要（exit code 0）：

| Target | 結果 |
| --- | --- |
| `api-client:test` | 2 files, **10** tests passed |
| `@nx-playground/api-fixtures:test` | **24** tests, **24** passed |
| `@nx-playground/event-portal:test` | **216** tests, **216** passed |
| `@nx-playground/api-server:test` | **12** suites, **43** tests passed |
| `build`（上述四專案） | event-portal、api-server production build 成功 |

`event-portal:test` 中 labelled-demo idempotency 子測試單次 duration（TAP 輸出，2025-12-18 執行）：整體 suite **~38 ms**（`src/libs/api/labelled-demo-idempotency.test.ts`）。

## Playwright smoke（未在本文件執行）

Nx target：`@nx-playground/event-portal:smoke` → `pnpm exec playwright test --config=apps/event-portal/playwright.config.ts`（`apps/event-portal/project.json`）。本 case study 未跑 smoke，避免在無瀏覽器依賴的 CI slice 捏造時間。