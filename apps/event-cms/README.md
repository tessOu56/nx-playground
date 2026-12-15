---
id: event-cms
name: Event Management Console
version: 0.0.1
description: >-
  Metalcraft sandbox organizer console for the event stack (catalog BFF, no production payments).
techStack:
  - React 19
  - TypeScript
  - Vite 6
  - Zustand
  - React Query
  - React Hook Form
  - Tailwind CSS
features:
  - Event Management
  - Market snapshot (fixture catalog)
  - Organizer sandbox guide
  - Form Template Editor
lastUpdated: '2026-12-15'
---
# event-cms — Metalcraft 沙盒主辦台

> **Sandbox／示範**：UI 會顯示沙盒橫幅。金流與「常用帳戶」已關閉；付費請在 event-portal 的 mock 結帳驗證。

## 外部測試路徑

1. **啟動 API（擇一）**
   - `pnpm dev:api` → Nest `http://localhost:3001/api`
   - `pnpm dev:api-mock` → memory mock `http://localhost:3011/api`

2. **啟動 event-portal（Better Auth）** — `pnpm dev:event-portal` → `http://localhost:3000`  
   或已部署：**https://nx-event-portal.vercel.app**

3. **用主辦身份登入 portal**（Better Auth organizer 角色），瀏覽器需能帶 cookie 給 CMS BFF。

4. **啟動 CMS** — `pnpm dev:event-cms` → **http://localhost:3002**  
   瀏覽器呼叫同源 `/cms-api`，由 Vite BFF 驗證 portal session 並轉發 JWT 至 Nest。

5. **功能入口**
   - 活動建立／發佈：`/events`
   - 主辦指南：`/guide`
   - 市場／競品概覽（`listEvents` 彙總）：`/ops/market`

環境變數（monorepo 根 `.env`，詳見 [`docs/HOSTED-DEMO.md`](../../docs/HOSTED-DEMO.md)）：

```
EVENT_STACK_NEST_URL=http://localhost:3001/api
VITE_AUTH_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000
```

## Vercel 部署建議

- 專案名稱：`nx-event-cms`
- 設定檔：repo 根 [`vercel.event-cms.json`](../../vercel.event-cms.json)
- 建置：`pnpm exec nx build @nx-playground/event-cms`
- 輸出：`dist/apps/event-cms`

靜態託管不含 dev-only 的 `/cms-api` BFF；hosted 測試仍需對應的 API 與 auth 轉發策略（見 [`docs/HOSTED-DEMO.md`](../../docs/HOSTED-DEMO.md) 的一次性 Vercel 表）。

**Hosted URL（建立專案後）：** `https://nx-event-cms.vercel.app`

## 快速開始（本機）

```bash
# monorepo 根目錄
make setup
pnpm dev:event-portal   # :3000
pnpm dev:event-cms      # :3002
pnpm dev:api            # :3001（或 dev:api-mock :3011）
```

## 構建

```bash
nx build @nx-playground/event-cms
```

Vite 輸出：`apps/event-cms/dist`（Nx `project.json` 亦記錄 `dist/apps/event-cms` 路徑別名，以 Vite `outDir` 為準）。

## 相關文檔

- [`docs/EVENT-STACK-DEMO.md`](../../docs/EVENT-STACK-DEMO.md)
- [`docs/DEV-ENVIRONMENT.md`](../../docs/DEV-ENVIRONMENT.md)
- [`docs/HOSTED-DEMO.md`](../../docs/HOSTED-DEMO.md)