# nx-playground 技術產品規格（As-Built）

> 狀態：**與本 repo 主幹程式一致**（write-path idempotency、`X-Request-Id`、structured errors）。規劃 SSOT 仍在 private **platform-command**，本文件不重複 roadmap。

---

## 1. Monorepo 架構

### 1.1 目錄與邊界

| 路徑 | Nx project | 角色 |
| --- | --- | --- |
| `apps/event-portal` | `@nx-playground/event-portal` | C-end Next.js 16（catalog、checkout、Better Auth、labelled-demo BFF） |
| `apps/event-cms` | `@nx-playground/event-cms` | Organizer Vite + BFF → Nest |
| `apps/api-server` | `@nx-playground/api-server` | NestJS 10 + Prisma/Postgres event-stack API |
| `apps/auth` | `@nx-playground/auth` | Auth redirect 輔助 app |
| `libs/api-client` | `api-client` | Orval + hand-written `event-stack` HTTP client |
| `libs/api-fixtures` | `@nx-playground/api-fixtures` | In-memory `EventStackStore` + write-path idempotency |
| `libs/validation` | `validation` | 共用 Zod schemas（表單/CMS；order write schema 在 api-fixtures/write-path） |
| `libs/design-system` | `design-system` | Portal design tokens adapter |

`.nxignore` / `labs/` 內 Angular、Vue、profile 等為 legacy mirror，**event-stack 新功能不延伸**（見 `AGENTS.md`）。

### 1.2 Toolchain（repo 宣告）

| 項目 | 來源 |
| --- | --- |
| Node | `>=24.22.1 <25`（`.nvmrc`、`package.json#engines`） |
| pnpm | `11.28.8`（`packageManager`） |
| Nx | workspace root `nx.json` / 各 `project.json` targets |

### 1.3 典型本機埠（`AGENTS.md` / `docs/EVENT-STACK-DEMO.md`）

| 服務 | 預設 URL |
| --- | --- |
| event-portal | `http://localhost:3000` |
| api-server | `http://localhost:3001/api` |
| event-cms | `http://localhost:3002` |
| auth | `http://localhost:3004` |
| api-mock | `http://localhost:3011/api` |

### 1.4 Nx task graph（event-stack 相關）

```text
@nx-playground/event-portal:build
  → depends on design-system / api-client build chain（project.json dependsOn）

@nx-playground/event-portal:test
  → dependsOn @nx-playground/api-server:prisma-generate

@nx-playground/api-server:build
  → dependsOn prisma-generate
```

CI 入口：`.github/workflows/ci.yml` 對 PR/push 執行 `nx affected -t lint,test,build`（排除 `tag:legacy`）。

---

## 2. Feature → Technology Matrix

### 2.1 活動目錄瀏覽

| 面向 | 技術 | 路徑 | 取捨 |
| --- | --- | --- | --- |
| UI | Next.js App Router、RSC 友善的 fetch | `apps/event-portal/src/libs/api/event-stack-fetch.ts` | Server 可直接 `listEvents`，client 用 React Query |
| 資料 | `listEvents` / exhibition fallback | `libs/api-client/src/event-stack/operations.ts` | Vercel 無 Nest URL 時走 labelled-demo BFF（見 `shouldUseLabelledDemoBff`） |
| Cache | React Query `staleTime` 5 min | `useEvents.ts`、`QueryProvider.tsx` | 減少重複 GET；mutation 不受影響 |

**免費入場 filter（`admission=free`）**

- 解析：`catalog-query.ts`；判定：`libs/catalog/admission-price.ts`。
- 只列入官方 `priceText` 以 Free／免費／無料開頭、且文字裡沒有另一筆付費金額的展覽。`Free（開幕座談 ¥3,000 現地）` 不算免費。沒有 `priceText` 時，僅在場次票價為 0 才列入。
- SSR `loadPortalCatalog` 與 client `/api/exhibitions/search` 共用 `rankDocuments`。Postgres 回想在免費篩選時先多取再過濾。
- 「清除篩選」一併清掉 `admission`。目錄返回連結保存此查詢。

**詳情行事曆**

- `AddToCalendarButton` 下載全天 `.ics`（`exhibition-calendar.ts`）。`DTEND` 為結束日的隔天。說明要求先看官方頁面確認開館時間。結束展覽仍可下載，方便回看會期。

**我的票券（`/{locale}/orders`）**

- 標頭有「我的票券」。列表合併 `GET /api/orders` 與瀏覽器 `nx-labelled-demo-orders-v1`，同一筆取 `updatedAt` 較新者。
- 伺服器列表失敗時，只要瀏覽器裡有訂單就顯示那些訂單。取消成功後會改寫同一筆瀏覽器快照。
- Hobby 記憶體訂單不跨 serverless instance；訪客票券以這個瀏覽器保存為準，不跨裝置。

**參觀日 filter（`visitDate` + `visitMode`）**

- Query 解析：`apps/event-portal/src/libs/api/catalog-query.ts`（無效 `visitMode` 時預設 `within_run`）。
- 判定 SSOT：`libs/api-fixtures/src/catalog/visit-date.ts` → `matchesCatalogVisitDate`，並在 `rankDocuments` / `searchExhibitions`（含 Postgres recall 後）套用。
- `visitMode=open_that_day`（venue 當地曆日）必須 **全部** 成立才列入：
  1. `visitDate` 落在展期 `runStartDate…runEndDate`（IANA timezone 換算）。
  2. 不在 `closures.periods` 休館區間內。
  3. 不在 `visitSchedule.weeklyClosedWeekdays` 定休日（venue 時區 `isoWeekdayInTimeZone`）。
  4. 非「未知開館日」：`summaryOnly` 且無 `sessions`、無 `closures`、無 `visitSchedule.hoursConfirmed` 之外部 scrape **不** 列入。
  5. SSR（`events/page.tsx` → `loadPortalCatalog`）與 client `/api/exhibitions/search` 共用同一 predicate，避免 reload 後回到未過濾的 39 筆。
- **開館資料 SSOT**：`libs/api-fixtures/src/catalog/venue-schedules.ts`（`VENUE_SCHEDULE_BY_SOURCE`）依 `data.source` 合併 `visitSchedule`、`closures`，並在 `loadFixtureEvents()` 寫入 seed；未收錄的來源維持 `summaryOnly`（誠實排除於 `open_that_day`）。維護索引見 `libs/api-fixtures/SOURCES.md`。
- **0 筆空狀態**：`catalogEmptyKind` → `visitOpenThatDay`；`CatalogEmpty` 顯示「沒有確認當天開館的展覽」＋ primary CTA「查看在展期內的展覽」（保留 `visitDate` 與其他篩選，僅將 `visitMode` 改為 `within_run`）。
- **21_21 DESIGN SIGHT**：`venue-schedules.ts` 依官網休館，關閉 2026-12-27 至 2027-01-03。`open_that_day` 在這些日期不列出該館展覽。森美術館於森萬里子展期間每日開館，含 2026-12-29。
- **除錯**：比對單筆 `matchesCatalogVisitDate` 輸入（run 邊界、`closures`、`weeklyClosedWeekdays`、`hoursConfirmed`）；回歸測試 `libs/api-fixtures/src/catalog/fixture-visit-audit.test.ts`（`2026-12-26` / `2026-12-29`）；Playwright `e2e/acceptance-a-visit-date.spec.ts`。
- `within_run` 僅檢查展期；`all` / 未帶參數不套用參觀日。

**Checkout「參加」CTA**

- `OrderSummary` 在 `canProceed` 為 false 時維持 disabled，並以 `aria-describedby` 指向同區塊的 `checkout-register-selection-hint`（`demo-copy`：`checkoutRegisterSelectionHint`，zh-TW / en / ja）。

### 2.2 Checkout / 報名（寫入路徑）

| 面向 | 技術 | 路徑 | 取捨 |
| --- | --- | --- | --- |
| UI | Checkout store + `OrderSummary` | `apps/event-portal/.../checkout/components/order/OrderSummary.tsx` | 按鈕在 `isPending` 或未完成場次／票種選擇時鎖定；未完成選擇時顯示 `checkoutRegisterSelectionHint`；失敗顯示 `requestId` |
| Client mutation | TanStack Query `useCreateOrder` | `useOrderMutations.ts` | 單次提交固定 `Idempotency-Key`（`submissionIdempotencyKey` ref） |
| HTTP | `createOrder` + headers | `libs/api-client/src/event-stack/http.ts` | 自動附 `X-Request-Id`、`Idempotency-Key` |
| BFF | Memory store + Zod | `labelled-demo-bff.ts` + `libs/api-fixtures/src/write-path/*` | 託管 demo 不需 Postgres；與 Nest 相同 idempotency 語意 |
| 瀏覽器訂單 | `localStorage` `nx-labelled-demo-orders-v1` | `demo-order-store.ts` | 建立訂單後保存票券。重載訂單頁時，明細與示範帳單由快照還原。列表頁合併這份快照。 |
| API | Nest `OrdersController.create` | `orders.controller.ts` + `order-create-idempotency.ts` | Prisma 持久化；idempotency 目前 in-memory（單 instance），適合 demo/單 pod |

### 2.3 身分（參加者 / Better Auth）

| 面向 | 技術 | 路徑 |
| --- | --- | --- |
| Session | Better Auth + Prisma adapter | `apps/event-portal/src/libs/auth/auth.ts` |
| LINE attendee id | `useAttendeeUserId` | `apps/event-portal/src/libs/line/useAttendeeUserId.ts` |
| Order `userId` | 傳入 `createOrder` | `useOrderMutations.ts` |

### 2.4 CMS / 營運（簡述）

| App | Stack | 與 event-stack 關係 |
| --- | --- | --- |
| event-cms | Vite + session JWT → Nest | 不經 portal labelled-demo BFF |
| api-server modules | events, orders, tickets, users, catalog, stats | OpenAPI `/api-json` 餵給 `api-client` |

---

## 3. Caching、Session 與 Write Consistency

細項量測與指令輸出見 **[docs/case-studies/perf-caching-session.md](./case-studies/perf-caching-session.md)**。

### 3.1 讀路徑

- **HTTP**：Next `PageConfigs` 對 checkout/order 使用 `revalidate: 0`、`fetchCache: 'force-no-store'`（`libs/seo/presets.ts`）。
- **Client SWR**：React Query 預設 `staleTime` / `gcTime` 見 case study。
- **BFF GET**：`cache-control: no-store`（`labelled-demo-bff.ts`）。

### 3.2 Session

- Better Auth `cookieCache`：`enabled: true`、`maxAge: 300`（見 `apps/event-portal/src/libs/auth/session-cache.ts` 與 `auth.ts`）。
- Session TTL：`expiresIn` 7 天（秒數見 `auth.ts`）。
- React Query `sessionStorage` 持久化白名單與 `gcTime` 30 分鐘 — 見 case study 與 `query-persist.ts`。

### 3.3 寫路徑一致性 — `Idempotency-Key`

**契約（BFF + Nest `POST /api/orders`）：**

1. 必須帶 header `Idempotency-Key`（否則 structured `400`，`code: IDEMPOTENCY_KEY_REQUIRED`）。
2. Body 以 stable JSON fingerprint（SHA-256）；同 key + 同 payload → **replay** 快取回應，header `X-Idempotent-Replayed: true`。
3. 同 key + 不同 payload → **409**，`code: IDEMPOTENCY_KEY_REUSED`。
4. Invalid body → **400**，`code: VALIDATION_ERROR` + Zod flatten `details`（BFF）；Nest 仍用 `class-validator` DTO + global `StructuredExceptionFilter`。

**實作位置：**

| 層 | 模組 |
| --- | --- |
| Store + schema | `libs/api-fixtures/src/write-path/idempotency-store.ts`、`create-order.schema.ts` |
| Nest 整合 | `order-create-idempotency.ts` + `OrdersController.create` |
| Portal BFF | `apps/event-portal/src/libs/api/labelled-demo-bff.ts` → `handleCreateOrder` |

**邊界：** in-memory store 預設最多 **256** 筆、TTL **24 h**；多 replica 間不重複（production 若要強一致需外接 Redis/DB — **尚未實作**）。

### 3.4 訂單取消狀態機 — `POST /api/orders/{id}/cancel`

**契約（BFF + Nest，與 `POST /api/orders` 相同 header / error envelope）：**

| 規則 | 行為 |
| --- | --- |
| Headers | 必須 `Idempotency-Key`；建議 `X-Request-Id`（response 必定回顯） |
| Body（Zod） | `reason?`（1–500 字）、`expectedVersion?`（整數 ≥ 1，optimistic concurrency） |
| 允許轉換 | `pending` / `confirmed` → `cancelled` |
| 終態 | `cancelled`（非 replay 路徑）、`refunded`、`checked_in` → **409** `ORDER_STATE_CONFLICT`，`details.currentStatus` + `details.allowedTransitions` |
| Version | `order.data.version` 缺省為 **1**；`confirm` / `cancel` 成功後遞增；`expectedVersion` 不符 → **409** `ORDER_VERSION_CONFLICT` |
| Idempotency | fingerprint = `sha256({ orderId, body })`；同 key + 同 payload → **200** replay + `X-Idempotent-Replayed: true`；同 key + 不同 payload → **409** `IDEMPOTENCY_KEY_REUSED` |
| 副作用 | 已 `issued` 票券標為 `cancelled`；`data.cancelledAt`、`data.cancellationReason?`、`data.audit[]` 追加 `order.cancelled` 事件 |

**狀態轉換（cancel 視角）：**

```text
pending ──cancel──► cancelled
confirmed ──cancel──► cancelled

cancelled ──(retry, new key)──► 409 ORDER_STATE_CONFLICT
refunded / checked_in ──cancel──► 409 ORDER_STATE_CONFLICT
```

**實作位置：**

| 層 | 模組 |
| --- | --- |
| State machine + apply | `libs/api-fixtures/src/write-path/order-state-machine.ts`、`cancel-order.ts`、`order-version.ts` |
| Schema + idempotency | `cancel-order.schema.ts`、`order-cancel-idempotency.ts` |
| In-memory store | `EventStackStore.cancelOrder` |
| Nest | `OrdersController.cancel`、`OrdersService.cancel` |
| Portal BFF | `labelled-demo-bff.ts` → `handleCancelOrder` |
| Client | `cancelOrder()` in `operations.ts`、`useCancelOrder` + `OrderCancelAction` |

**除錯 checklist（cancel）：**

1. UI：`data-testid=order-cancel-error-request-id` 或 toast 內 `requestId`。
2. 比對 `X-Request-Id` / response `requestId` 與 BFF log。
3. **409 `ORDER_STATE_CONFLICT`**：讀 `details.currentStatus`；若已是 `cancelled`，檢查是否重試未帶相同 `Idempotency-Key`。
4. **409 `ORDER_VERSION_CONFLICT`**：比對 UI `concurrencyVersion`（來自 `order.data.version`）與 API `details.currentVersion`；先 `GET /orders/{id}` 再送 cancel。
5. **409 `IDEMPOTENCY_KEY_REUSED`**：同 key 曾用於不同 `reason` / `expectedVersion`；换新 key 或還原 payload。

---

## 4. Root-Cause Debugging & Observability

### 4.1 `X-Request-Id` 傳播

| 跳點 | 行為 | 檔案 |
| --- | --- | --- |
| Browser → API | `eventStackRequest` 預設產生或沿用 `requestId` | `libs/api-client/src/event-stack/http.ts` |
| Portal BFF | `resolveRequestId` + response header | `labelled-demo-bff.ts` |
| Nest | `RequestIdMiddleware` 設 `req.requestId` + response header | `request-id.middleware.ts` |
| 錯誤 JSON | `{ code, message, requestId, details? }` | `structured-error.ts`、`structured-exception.filter.ts` |

**建議追查順序：** UI toast / `data-testid=checkout-error-request-id` → 同時間 portal logs → BFF route `/api/orders` →（若直連）Nest access log 搜尋相同 `X-Request-Id`。

### 4.2 Structured errors（客戶端）

- `EventStackHttpError` 帶 `status`、`code`、`requestId`（`libs/api-client/src/event-stack/write-path/structured-error.ts`）。
- 非 structured body 仍 fallback 為 plain `Error` 字串（向後相容）。

### 4.3 效能 / E2E

- 單元測試耗時：見 case study TAP duration。
- Playwright：`@nx-playground/event-portal:smoke`（本 spec 未宣稱已執行結果）。
- Nest Swagger：`http://localhost:3001/api/docs`（`main.ts`）。

---

## 5. Verified Commands & Measured Baseline

### 5.1 開發啟動

```bash
make setup   # 或 pnpm install && scripts/env-setup.sh
pnpm dev:event-portal
pnpm dev:api
```

### 5.2 本變更相關 CI 子集

```bash
pnpm exec nx run-many -t test,build \
  --projects=api-client,@nx-playground/api-fixtures,@nx-playground/api-server,@nx-playground/event-portal \
  --skip-nx-cache
```

### 5.3 實測測試計數（本 branch Cloud Agent，2026-12-18）

| Project | 結果 |
| --- | --- |
| `api-client` | 見 CI / 本機 `nx test` |
| `@nx-playground/api-fixtures` | 見 CI |
| `@nx-playground/event-portal` | 見 CI |
| `@nx-playground/api-server` | **58** unit tests（含 health、pagination、structured filter、orders confirm） |

完整表格與 build 成功紀錄：**[perf-caching-session.md](./case-studies/perf-caching-session.md)**。

### 5.4 Supply chain

```bash
pnpm audit --audit-level high
```

需在 PR 前與 `ci.yml` 一併綠燈；本文件不記錄 audit 輸出 snapshot，以免與日後 advisory 漂移。

---

## 5.5 Deployment URL 與目錄 UX（event-portal）

### 集中設定（`@nx-playground/constants` · `deployment-urls.ts`）

| 變數 | 用途 | Hobby 預設 |
| --- | --- | --- |
| `PORTAL_PUBLIC_URL` / `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_EVENT_PORTAL_BASE_URL` | Portal 公開 origin（LINE Flex、BFF、auth）。SEO canonical **不**用此 resolver 的 localhost / Vercel 預覽值 | Hobby / preview: `https://nx-event-portal.vercel.app` |
| SEO / AEO origin (`getSiteOrigin()`) | Canonical、hreflang、OG、JSON-LD、`robots.txt` `Sitemap:`、`/llms.txt` | `https://nx.tess-portfolio.workers.dev`（`DEPLOYMENT_URL_DEFAULTS.eventPortalWorker`） |
| `NEXT_PUBLIC_API_BASE_URL` | Nest / mock API base（含 `/api`） | `http://localhost:3001/api` |
| `NEXT_PUBLIC_STOREFRONT_BASE_URL` | Metalcraft storefront（Plinth lot 深連結範例） | `https://metalcraft-storefront-eta.vercel.app` |
| `NEXT_PUBLIC_PLINTH_BASE_URL` | Plinth Workers 服務 | `https://plinth.tess-portfolio.workers.dev` |
| `AI_SEARCH_PORTAL_URL` / `NEXT_PUBLIC_AI_SEARCH_PORTAL_URL` / `NEXT_PUBLIC_AI_SEARCH_BASE_URL` | AI Search Portal origin（僅跨站資料來源連結） | `https://ai.tess-portfolio.workers.dev` |

`resolveEventPortalBaseUrl` 等 resolver 會 trim 尾隨 `/`；Nest / api-mock 預設 CORS 清單取自 `defaultEventStackCorsOrigins()`。

**SEO / AEO：** 公開 crawler 契約見 [seo-aeo-standard.md](./seo-aeo-standard.md)。`apps/event-portal/src/libs/seo/site-origin.ts` 的 `getSiteOrigin()` 忽略 loopback 與 `*.vercel.app` 預覽 host，fallback 永遠是 Workers 生產 origin。

### P1 — event-portal ↔ AI Search Portal 邊界（日期／票價／報名留在 Portal）

| 規則 | 說明 |
| --- | --- |
| **範圍** | 參觀日、票價、報名／結帳 CTA **只在** `event-portal` 完成；不得把訪客導向 AI Search Portal 查日期、票價或報名。 |
| **唯一對外連結** | 僅當展覽 `listingSource` 落在 typed 登錄 `VERIFIED_PUBLIC_COLLECTOR_SOURCES`（`@nx-playground/constants` · `verified-public-collector-sources.ts`：`tfam-official`、`huashan1914`、`songshanculturalpark`、`nact-tokyo`、`mori-art-museum`、`teien-art-museum`、`mot-tokyo`、`2121-design-sight`）時，詳情側欄與目錄卡片顯示 **「查看資料來源與更新時間」** / **"View data source & freshness"**。 |
| **URL 契約** | `buildAiSearchCatalogProvenanceUrl` → `{resolveAiSearchBaseUrl()}/catalog-search?source=nx-playground&eventSource=<source>&scope=public`；verified 展覽另帶 `eventId`、可選 `eventLocale`（`zh-TW` \| `en`）、與 `officialUrl`（僅 `https:` 展頁，取自 `event.sourceUrl`）（`ai-search-portal-catalog.ts`）。 |
| **隱藏條件** | 內部 seed、`metalcraft`、`sample` 或未登錄 collector source：**不**渲染任何 AI Search Portal 連結（避免空搜尋結果頁）。 |
| **UI** | `ExhibitionDataProvenanceLink`（`apps/event-portal/src/components/catalog/`）；官方展頁仍用 `event.sourceUrl`（博物館官網），與 ASP 來源頁分離。 |

回歸：`libs/constants/src/lib/ai-search-portal-catalog.test.ts`、`apps/event-portal/src/libs/catalog/exhibition-data-provenance.test.ts`、`e2e/acceptance-p1-data-provenance.spec.ts`。

### 展覽休館與報名 CTA

- **休館**：`formatEventClosureLabeledInline`（`libs/api-fixtures`）組出單一標籤行（例：`休館：12/28–1/5 年末年始`），卡片與詳情標題不再重複「休館」。
- **票種未開賣**：Metalcraft demo 活動若所有 session 皆為 `not_on_sale` / waitlist notify-only（如 Hammer & Fire II），詳情側欄 CTA 與 checkout session 一致顯示「登記開賣通知」，而非「前往報名」；checkout 頁頂標題／琥珀色 banner 亦在初次載入時使用同一套 notify 文案（`CheckoutPageIntro` / `CheckoutMockBanner`），避免仍顯示「模擬報名」。
- **工作坊週末班**：fixture `event_mc_taipei_silver_ring` 場次 ISO 日期對齊實際週六／週日；UI 以 `sessionDisplayNameForEvent`（`libs/catalog/session-label.ts`）依活動時區從日期推導「週X班」，避免標籤與日曆漂移。
- **免費票 checkout**：總計 NT$0 時隱藏「現場付費／選擇付款方式」、`canProceed` 不要求 `selectedPaymentMethod`，訂單 `settlement: free`（`checkoutSelection` + `OrderSummary`）。訪客不必先登入；送出失敗可重試並保留已選場次。成功回執顯示「免費報名已完成／無需付款」、票號與 QR。重新整理後仍可回查同一張票；若瀏覽器沒有本機快照，但示範訂單仍在，票項會從訂單與已發票券重建。
- **目錄預設排序**：無關鍵字時 `rankDocuments` 使用 `compareDefaultCatalogHits`（進行中台北／東京優先、已結束列於後）；首頁 `FeaturedCities` 共用 `sortPortalDiscoveryEvents`。
- **桌機篩選列**：`EventCatalog` 在 `lg:` 將城市／參觀日／狀態／分類收斂為單列緊湊工具列（`data-testid="catalog-filter-bar"`），讓 1280×800 視窗內可見第一列活動卡片。

---

## 6. Nest API & Postgres（as-built）

### 6.1 模組與資料層

| 模組 | 路徑 | 持久化 |
| --- | --- | --- |
| Events | `apps/api-server/src/modules/events` | `events` + optional `forms` join |
| Orders / Tickets | `modules/orders`, `modules/tickets` | `orders`, `tickets` |
| Users (demo) | `modules/users` | `users` |
| Identity / RBAC | `identity.module`, `guards/*` | Better Auth tables + `user_role` |
| Health | `health/health.service.ts` | `$queryRaw SELECT 1` readiness |

**Prisma SSOT：** `apps/api-server/prisma/schema.prisma`；歷史已收斂為 baseline migration `20261216150000_baseline`（`pg_trgm`、`vector`、generated `search_document` / `search_tsv`、GIN indexes）。Collector 專用 role `event_collector` 於 baseline GRANT。

**近期索引：** `events_status_region_idx`（`status`, `region`）對應 `GET /api/events?status=&region=` 與 portal Postgres recall 的常見過濾組合。

### 6.2 列表分頁與輸入邊界

- 共用：`apps/api-server/src/common/http/pagination.ts` → `normalizePagination`。
- 規則：`page ≥ 1`；`limit` 預設 **10**、上限 **100**（避免 `take` 過大拖垮連線池）。
- 套用：`EventsService.findAll`、`OrdersService.findAll`、`UsersService.findAll`。
- 寫入驗證：global `ValidationPipe`（`whitelist` + `forbidNonWhitelisted` + `transform`）於 `main.ts`。

### 6.3 健康檢查

| 路徑 | 用途 | HTTP |
| --- | --- | --- |
| `/health`、`/api/health` | Liveness（程序存活，不查 DB） | 200 |
| `/health/ready`、`/api/health/ready` | Readiness（Postgres `SELECT 1`） | 200 / **503** `degraded` |

實作：`HealthService` + root adapter 註冊（`main.ts`）與 `HealthController` 同型別 payload（`health.types.ts`）。

### 6.4 寫路徑交易與批次

- **確認訂單發票：** `OrdersService.confirm` 於單一 `$transaction` 內 `order.update` + `ticket.createMany`（取代逐張 `create`，避免 N+1）。
- **取消訂單：** `ticket.updateMany` where `status = issued`（取代逐張 update）。
- Idempotency / state machine 語意不變（`@nx-playground/api-fixtures/write-path`）。

### 6.5 錯誤 envelope

- Global `StructuredExceptionFilter` → `{ code, message, requestId, details? }`（與 `libs/api-client` `structuredErrorBody` 對齊）。
- `X-Request-Id`：`RequestIdMiddleware` 於所有路由。

### 6.6 後端 / DB 除錯 playbook

1. **503 on `/health/ready`：** 檢查 `DATABASE_URL`（Neon pooled URL）、Cloud Run / 本機防火牆、`assertPostgresUrl` 是否拒絕非 `postgresql:` scheme。
2. **Catalog 搜尋慢或全表掃：** 確認 migration 已套用 `events_search_tsv_idx`、`events_search_document_trgm_idx`；`EXPLAIN` portal 查詢見 `apps/event-portal/src/libs/exhibition-search/sql.ts`（參數化 Prisma tagged template）。
3. **訂單 409：** 依 `code` 分支 — `ORDER_STATE_CONFLICT` / `ORDER_VERSION_CONFLICT` / `IDEMPOTENCY_KEY_REUSED`（§3.4）。
4. **多 instance idempotency：** in-memory store 不跨 pod；需外接 Redis/DB 前勿假設強一致 replay。

---

## 7. 相關文件

| 文件 | 用途 |
| --- | --- |
| `AGENTS.md` | Agent / 開發邊界 |
| `docs/EVENT-STACK-DEMO.md` | 訪談 demo 路徑 |
| `docs/DEV-ENVIRONMENT.md` | 平台差異 |
| `docs/HOSTED-DEMO.md` | Vercel labelled-demo BFF 行為 |
| `docs/security/threat-model.md` | 威脅模型（含 `/api` 面） |