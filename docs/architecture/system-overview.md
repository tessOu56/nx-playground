# System Overview — nx-playground event stack

> Ecosystem node: `nx-playground`（role: practice / event product mainline）— 跨專案關係見 platform-command `dashboards/GRAPH.md`；文件慣例見 platform-command `docs/architecture-doc-convention.md`。

Nx monorepo，主線是**活動 + 電商整合 stack**：`event-portal`、`event-cms`、`api-server`（NestJS 公開 API）、`auth`。契約優先（TypeSpec → OpenAPI），Postgres 為真理來源，`api-mock` 為 CI / Nest-off 用的 in-memory 對照。

## 元件圖（Components）與埠

```mermaid
flowchart TB
  subgraph fe [Frontend apps]
    Portal["event-portal (Next.js 15, :3000)"]
    CMS["event-cms (React 19, :3002)"]
  end
  subgraph be [Backend]
    Nest["api-server NestJS (:3001, /api/docs)"]
    Mock["api-mock in-memory (:3011, CI / Nest-off)"]
    Auth["auth SPA redirects to portal login (:3004)"]
  end
  subgraph data [Data]
    PG[("Postgres (Neon or make db-up :5433)")]
  end
  subgraph design [Design system]
    DS["libs/design-system (adapter for explore-design-sdk)"]
  end
  Portal -->|"NEXT_PUBLIC_API_BASE_URL"| Nest
  CMS --> Nest
  Portal -. mock path .-> Mock
  Nest --> PG
  Auth --> PG
  Portal --> DS
  CMS --> DS
```

## 主要流程（Primary flow）— contract-first

```mermaid
flowchart LR
  TS["TypeSpec source"]
  OAS["OpenAPI spec"]
  Nest["api-server (Nest handlers)"]
  Mock["api-mock (same OpenAPI, in-memory)"]
  Client["typed API client"]
  UI["event-portal / event-cms"]
  TS --> OAS
  OAS --> Nest
  OAS --> Mock
  OAS --> Client
  Client --> UI
  UI -->|"HTTP /api"| Nest
```

同一份 OpenAPI 同時餵 Nest（產品路徑）與 api-mock（CI / 無 Nest 時），確保前端對兩者形狀一致。

## 對外整合（Integrations）

- **資料**：Postgres（Neon event-stack 或 `make db-up` → `postgresql://event:event@127.0.0.1:5433/event_stack`）。SQLite 不允許。後端設計（Supabase Mode S + NestJS hybrid：RLS、Realtime、Edge Functions）見 [specs/BACKEND/ARCHITECTURE.md](../../specs/BACKEND/ARCHITECTURE.md)。
- **身份**：Better Auth on event-portal（LINE Taiwan + Google；DB session cookies；Nest 用 JWKS 驗 JWT）。`user_role` 只有 organizer/admin（admin 指派，預設拒絕）。CMS BFF 走 organizer session。LINE Official Account 展覽查詢 webhook 在 event-portal（`/api/line/webhook`），直連 Neon，不經過 Render Nest。見 [`docs/runbooks/identity.md`](../runbooks/identity.md)。
- **契約**：TypeSpec → OpenAPI（見 [docs/CONTRACT-PIPELINE.md](../CONTRACT-PIPELINE.md)）。
- **Design system**：consume `explore-design-sdk`；`libs/design-system` 為其中一個 adapter。

## Nx 模組邊界（tags + layers）

每個 Nx 專案在 `project.json` 帶 **兩個維度** 的 tag（另可選 `stack:*`、`mf:*` 等輔助標籤，不參與 ESLint 約束）：

| 維度 | 範例 | 用途 |
|------|------|------|
| `type:*` | `type:app`, `type:ui`, `type:data-access`, `type:util`, `type:tool` | 依賴只能 **向下**（app → ui/data-access/util 等） |
| `scope:*` | `scope:shared`, `scope:portal`, `scope:cms`, `scope:api`, `scope:event-stack`, `scope:mfe`, `scope:sandbox`, … | 產品域隔離；各 app 可讀 `scope:shared`（與必要時的 `scope:event-stack`），不可跨域互偷 |

約束定義在 [`eslint.boundaries.mjs`](../../eslint.boundaries.mjs)，根 [`eslint.config.mjs`](../../eslint.config.mjs) 與 sandbox MFE 子專案共用。`tsconfig.base.json` 的 path alias 指向 **library 原始碼**（非 `dist/`），讓 `@nx/enforce-module-boundaries` 能對應到正確的 Nx 專案（避免誤判 workspace root）。少數 buildable lib（例如 `ui-components`）在 `tsconfig.lib.json` 內覆寫為已建置的 `dist/` 型別，以滿足 `rootDir`／dts 產物約束。根 `package.json` 名稱為 `nx-playground`（非 `@nx-playground/*`），以免與 workspace 套件 scope 衝突。

```mermaid
flowchart TB
  subgraph apps [type:app]
    Portal["scope:portal — event-portal"]
    CMS["scope:cms — event-cms"]
    API["scope:api — api-server / api-mock"]
    MFE["scope:mfe — mfe-host / mfe-ui"]
  end
  subgraph libs [libraries]
    DA["type:data-access — api-client, auth-client, api-fixtures, …"]
    UI["type:ui — design-system, ui-components, charts"]
    U["type:util — i18n, logger, validation, …"]
  end
  Portal --> DA
  Portal --> UI
  Portal --> U
  CMS --> DA
  CMS --> UI
  CMS --> U
  API --> DA
  API --> U
  MFE --> UI
  MFE --> U
  UI --> U
  UI --> DA
  DA --> U
```

查專案：`nx show projects --projects='tag:scope:cms'` · `nx graph --projects='tag:type:data-access'`

### Module Federation（`mfe-host` / `mfe-ui`）

Nx 標籤：`scope:mfe`，host 以執行期載入 remote（`mfe-ui`）；CI 仍將兩者視為獨立 app。取捨摘要：

- **Shared deps**：host 與 remote 應對齊 React 等大依賴的版本，並在 federation `shared` 設定 singleton，否則易出現雙實例或 hook 錯誤。
- **Version skew**：remote 可獨立部署時，契約（exposed modules / props）必須向後相容；否則 host 升級會打壛舊 remote。
- **何時值得**：團隊邊界、獨立發布節奏、或逐步遷移巨型前端；代價是執行期載入、除錯與 CI 矩陣變複雜。事件主線（portal / cms）目前 **不走 MF**；sandbox 僅示範對照 [micro_frontends](https://github.com/tessOu56/micro_frontends)。

## 邊界與不變式（Boundaries）

- `api-mock`（:3011）是 CI / Nest-off 對照，**非金流路徑**；產品路徑一律 Nest（:3001）。
- 真金流卡在 human STOP（ECPay 特約）；程式 `ECPAY_MODE=live` 僅在 STOP 清除後開。
- 事件 stack 是主線；`profile`／`mobile-approvals` 仍在 `apps/` 但不加新功能。Vue／Angular leftover 在 [`labs/`](../../labs/README.md)（legacy — do not extend）。見 AGENTS.md Forbidden。
- 鏡像：Angular／Vue 獨立 repo，勿雙寫（見 [docs/ECOSYSTEM.md](../ECOSYSTEM.md)）。

## 相關

- 執行/示範：[docs/EVENT-STACK-DEMO.md](../EVENT-STACK-DEMO.md)、[docs/DEV-ENVIRONMENT.md](../DEV-ENVIRONMENT.md)
- 公開 crawler 契約（SEO + AEO）：[docs/seo-aeo-standard.md](../seo-aeo-standard.md)
- 後端細節：[specs/BACKEND/ARCHITECTURE.md](../../specs/BACKEND/ARCHITECTURE.md)

*Created 2026-09-17 — 依 platform-command architecture-doc-convention。*
