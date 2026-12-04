# KiraSettle — Project Plan (v0.4)

> Status: **approved**. Milestones 1–3 implemented 2026-11-30, Milestones 4–11 on 2026-12-01, Milestone 12 on 2026-12-04. **The MVP is complete.**
> Date: 2026-11-30
> v0.3: multi-tenancy in MVP; served on http://localhost (port 80); Pest for backend tests (decisions 2026-11-30).

---

## 0. Environment findings

| Item | Found | Notes |
|---|---|---|
| Working dir | `/home/amira/projects/kirasettle` | Git repo on `main`, **no commits yet**. Only `Planning.md` and this plan exist. |
| OS | WSL2 (Linux 6.18) | 8 CPUs, **3.8 GiB RAM** visible to Docker. |
| Node / npm | 24.21.0 / 11.19.0 | Node 24 is Active LTS. |
| PHP | 8.5.11 (Homebrew, host) | pdo_mysql, mbstring, bcmath, intl, zip, xml, curl, openssl present. |
| Composer | 2.10.3 | |
| Laravel installer | 5.32.0 | Latest framework: **13.44.1** (PHP ^8.3). |
| MySQL (host) | Homebrew server **listening on 3306** | ⚠️ Port conflict. The Docker MySQL will be published on **3307**. |
| Docker | Engine 29.8.2 (Docker Desktop), Compose v5.5.1 | |
| Git | 2.53.0 | |

No `.env` files were read.

## 1. Project overview

KiraSettle is a **multi-tenant SaaS** retail POS and inventory system.

- **Platform Admins** (KiraSettle staff) create and manage tenant businesses from a central console.
- Each **tenant** is one retail business with one stock location and its own isolated database. Tenant **Administrators** and **Cashiers** use the POS on their own subdomain.

Laravel is the authority on prices, stock, totals and tenant isolation. React is the user interface.

It is also a learning vehicle: each milestone introduces a small, explained set of React/TypeScript concepts.

### Tenancy model (key decision)

| Question | Decision | Why |
|---|---|---|
| Isolation strategy | **Database per tenant** | `Planning.md` asks for central *and* tenant database migrations. This gives the strongest data isolation, per-tenant backup and restore, and no `tenant_id` on every query. |
| Library | **`stancl/tenancy` v3.10** (stable, supports Laravel 13) | The de facto Laravel tenancy package. It handles DB switching, tenant migrations and provisioning events. v4 is still in development, so we avoid it. Writing this ourselves would be a large, risky detour. |
| Tenant identification | **Subdomain**: `{tenant}.localhost` | Standard SaaS pattern. Each tenant gets its own origin, so session cookies are naturally isolated per tenant. |
| Platform console | `admin.localhost` (a "central domain") | Same SPA, different route tree. |
| Branches | Still **one location per tenant** | Multi-branch remains post-MVP. |

> `*.localhost` resolves to 127.0.0.1 automatically in Chrome, Edge and Firefox (including on Windows with Docker Desktop), so **no hosts-file edits** are needed.

## 2. Roles

| Role | Lives in | Scope |
|---|---|---|
| **Platform Admin** | Central DB (`platform_admins`) | Manage tenants, provisioning, suspension, migrations. **No access to tenant business data** in the MVP; impersonation comes later. |
| **Administrator** (tenant admin) | Tenant DB (`users`, role `admin`) | Everything inside their business. |
| **Cashier** (tenant staff) | Tenant DB (`users`, role `cashier`) | POS, own sales, customers, read-only catalogue. |

Platform admins and tenant users are **different models with different auth guards**. A tenant user can never log in to the console, and the reverse is also true.

## 3. Functional requirements (MVP)

### Central / platform (`admin.localhost`)

| # | Feature |
|---|---|
| P1 | Platform admin login/logout (separate guard) |
| P2 | Tenant list: name, subdomain, status, created date, schema version |
| P3 | **Create tenant** *(built in M5; the first admin's password is generated and shown once)*: name, subdomain, first admin's name/email/password. Creates the DB, runs tenant migrations, then seeds the admin user and default settings. |
| P4 | Suspend / reactivate a tenant. A suspended tenant's API returns `403 tenant_suspended`. |
| P5 | Delete a tenant: typed-name confirmation, then drop the DB. *(As built in M5: permanent, but only for suspended or failed shops, so it takes two deliberate steps. Soft-delete with a delayed purge is post-MVP.)* |
| P6 | **Migrations console**: show pending tenant migrations per tenant, and run them for one or all tenants. Results are recorded in `tenant_migration_runs`. |
| P7 | Platform overview: tenant counts by status, recently created tenants |

### Tenant (`{tenant}.localhost`)

| # | Area | Admin | Cashier |
|---|---|---|---|
| F1 | Login / logout / session persistence | ✅ | ✅ |
| F2 | Dashboard: today's sales, transaction count, low-stock list, 7-day chart | ✅ full | ✅ own sales |
| F3 | Categories CRUD | ✅ | read |
| F4 | Products CRUD (SKU, barcode, price, cost, reorder level, active) | ✅ | read |
| F5 | Inventory: stock-in, adjustments with reason, movement history | ✅ | read |
| F6 | POS checkout: search/scan, cart, sale discount, cash/card, change due, receipt | ✅ | ✅ |
| F7 | Sales: list, filter, receipt, **void** (restores stock, audited) | ✅ | own |
| F8 | Customers: basic CRUD, optional link on sale | ✅ | create/select |
| F9 | Users: CRUD, role, activate/deactivate | ✅ | ❌ |
| F10 | Reports: sales by day/product/category, CSV export | ✅ | ❌ |
| F11 | Business settings: display name, currency, receipt header/footer | ✅ | ❌ |

**Out of the MVP:** multi-branch, billing and subscriptions, custom domains, impersonation, returns or partial refunds, tax engines, offline mode, hardware printers.

## 4. Non-functional requirements

- **Tenant isolation (top priority):**
  - No request can read or write another tenant's data.
  - Sessions are bound to their tenant.
  - Automated tests prove this.
- **Correctness:** totals are computed server-side, and stock never goes negative under concurrent checkouts.
- **Security:**
  - Sanctum cookie sessions, CSRF protection and policies.
  - Login is rate-limited **per tenant and per IP**.
  - No tokens in `localStorage`.
  - Separate guards for platform and tenant users.
- **Auditability:**
  - Stock changes are kept as a ledger.
  - Sales are voided, never deleted.
  - Platform actions (create/suspend/delete/migrate) are logged centrally.
- **Operability:**
  - Tenant provisioning is idempotent and recoverable: a failed provisioning leaves a clear `failed` status, not a half-created mystery.
  - Migrations can be run for every tenant.
- **Performance:**
  - Paginated lists and indexed search.
  - POS lookup under 200 ms locally.
- **Usability:** responsive from 768 px, keyboard-friendly POS, and loading, empty and error states.
- **Maintainability and testability:** strict TypeScript, feature folders, thin controllers, services, and tests on both sides.

## 5. Frontend architecture

**One** React SPA serves both contexts. At startup, `getAppContext()` reads `window.location.hostname`:

- `admin.localhost` → platform route tree
- anything else → tenant route tree

The tenant's display name and status come from `GET /api/v1/tenant` (they are never hard-coded).

```
frontend/src/
├── app/                 # main.tsx, App.tsx, context detection, providers
│   ├── platformRouter.tsx
│   └── tenantRouter.tsx
├── components/
│   ├── ui/              # Button, Input, Select, Modal, Badge, Spinner, Table, Toast
│   ├── layout/          # AppLayout (sidebar items passed in), Topbar, AuthLayout
│   └── shared/          # PageHeader, EmptyState, ErrorState, ConfirmDialog, Pagination
├── features/
│   ├── platform/        # central console
│   │   ├── auth/
│   │   ├── tenants/     # list, create wizard, detail, suspend/delete
│   │   └── migrations/
│   ├── auth/            # tenant login, useAuth, ProtectedRoute
│   ├── dashboard/
│   ├── categories/
│   ├── products/        # pages/, components/, hooks/, products.api.ts, types.ts, schemas.ts
│   ├── inventory/
│   ├── pos/             # cart state (useReducer)
│   ├── sales/
│   ├── customers/
│   ├── users/
│   └── settings/
├── lib/                 # axios instance, queryClient, formatters (currency from tenant settings)
├── types/               # Paginated<T>, ApiError, AppContext = 'platform' | 'tenant'
└── test/
```

Key decisions:

- **State:**
  - TanStack Query for server state (introduced in M6).
  - `useState`/`useReducer` locally.
  - A small Auth Context for each context.
  - No Redux.
- **Typing:** a discriminated union `AppContext` drives which router and auth provider load. This is a good TypeScript lesson.
- **Shared design system:** the platform console and the tenant app share `components/` but have different sidebars and accent labels.
- **Money:** handled as decimal strings and formatted with the tenant's currency. The UI never does authoritative arithmetic.

## 6. Backend architecture

```
backend/
├── app/
│   ├── Enums/                       # UserRole, TenantStatus, PaymentMethod, SaleStatus, StockMovementType
│   ├── Models/
│   │   ├── Central/                 # Tenant, Domain, PlatformAdmin, TenantMigrationRun, PlatformAuditLog
│   │   └── (tenant models)          # User, Category, Product, Sale, SaleItem, StockMovement, Customer, Setting
│   ├── Http/
│   │   ├── Controllers/Api/Platform/  # central controllers
│   │   ├── Controllers/Api/           # tenant controllers
│   │   ├── Middleware/InitializeTenancyBySubdomain.php   # identifies tenant + checks status (M3)
│   │   ├── Requests/  Resources/
│   ├── Policies/
│   └── Services/
│       ├── Platform/TenantProvisioningService.php   # create DB → migrate → seed admin
│       ├── Platform/TenantMigrationService.php
│       ├── CheckoutService.php
│       ├── StockService.php
│       ├── SaleVoidService.php
│       └── ReceiptNumberGenerator.php
├── database/
│   ├── migrations/            # CENTRAL migrations
│   └── migrations/tenant/     # TENANT migrations (run per tenant DB)
└── routes/
    ├── api.php                # central (platform) API, central domains only
    └── tenant.php             # tenant API, wrapped in tenancy middleware
```

### How a tenant request works

1. The browser calls `acme.localhost/api/v1/products`, and nginx forwards it to php-fpm.
2. `InitializeTenancyBySubdomain` looks up `acme` in the central `domains` table, and the `tenant` DB connection now points to `tenant_acme`.
3. `PreventAccessFromCentralDomains` stops tenant routes from running on `admin.localhost`.
4. The tenant's status is checked **in the same middleware, before tenancy initialises**: suspended returns `403 tenant_suspended`, and provisioning or failed returns `503 tenant_unavailable`. *(Changed in M3: a separate `EnsureTenantIsActive` running after initialisation would crash for tenants whose database doesn't exist.)*
5. `ScopeSessions` (from stancl) binds the session to the tenant, so a cookie copied from tenant A is rejected on tenant B.
6. The usual flow follows: `auth:sanctum` → policy → service → resource.

### Checkout flow (inside the tenant DB)

1. `CheckoutRequest` validates `items[].product_id/quantity`, payment method, amount tendered, and optional customer and discount.
2. Inside `DB::transaction()`:
   1. `lockForUpdate()` the products, ordered by id.
   2. Reject inactive products or insufficient stock.
   3. Compute totals from **database prices**.
   4. Insert the sale with a receipt number, and the sale items with price snapshots.
   5. Decrement stock and write `stock_movements`.
3. An `Idempotency-Key` header prevents duplicate sales.

### Tenant provisioning flow

1. `POST /platform/tenants` creates the central records: a `tenants` row with status `provisioning`, plus a `domains` row.
2. `TenantProvisioningService` creates the database `tenant_<id>` (hyphens become underscores), then runs `migrations/tenant`, by dispatching stancl's jobs itself. *(Changed in M3: not through stancl's `TenantCreated` event pipeline, so the status is always recorded around those steps.)*
3. Our seeder creates the tenant admin user and the default settings.
4. Status changes to `active`. On any exception it changes to `failed`, with the error stored and a retry action available.
5. Jobs run **synchronously** in the MVP (it takes a few seconds). Moving to a queue worker is listed as a later improvement.

## 7. Database design

All money uses `DECIMAL(12,2)`, quantities use `INT`, and every table is InnoDB with `utf8mb4`.

### Central database `kirasettle_central`

| Table | Key columns | Constraints |
|---|---|---|
| `tenants` | id (slug string, e.g. `acme`), name, status enum(provisioning, active, suspended, failed, deleted), data JSON (stancl), provisioning_error?, timestamps, deleted_at | PK id |
| `domains` | domain, tenant_id FK | unique(domain), FK cascade |
| `platform_admins` | name, email, password, is_active | unique(email) |
| `tenant_migration_runs` | tenant_id FK, triggered_by FK, status, output TEXT, started_at, finished_at | index(tenant_id, started_at) |
| `platform_audit_logs` | platform_admin_id FK, action, tenant_id?, meta JSON | index(created_at) |
| `sessions`, `cache`, `jobs` | Laravel defaults (central context) | |

### Tenant database `tenant_<id>` (identical schema in every tenant)

| Table | Key columns | Constraints / indexes |
|---|---|---|
| `users` | name, email, password, role enum(admin,cashier), is_active | unique(email). Unique **per tenant** by construction. |
| `settings` | key, value | unique(key) |
| `categories` | name, slug, description | unique(slug) |
| `products` | category_id FK, sku, barcode?, name, price, cost?, stock_quantity INT UNSIGNED, reorder_level, is_active, softDeletes | unique(sku), unique(barcode), index(name) |
| `customers` | name, phone?, email? | index(phone) |
| `sales` | receipt_no, user_id FK, customer_id FK?, subtotal, discount_total, total, amount_tendered, change_due, payment_method, status, voided_at?, voided_by?, idempotency_key? | unique(receipt_no), unique(idempotency_key), index(created_at), index(user_id, created_at) |
| `sale_items` | sale_id FK cascade, product_id FK restrict, product_name, sku, unit_price, quantity, line_total | index(sale_id) |
| `stock_movements` | product_id FK, user_id FK, type enum(stock_in, adjustment, sale, void), quantity (signed), balance_after, reason?, reference_type/id? | index(product_id, created_at) |
| `sessions` | tenant-context sessions | |

```
CENTRAL:  platform_admins ──< platform_audit_logs
          tenants ──< domains
          tenants ──< tenant_migration_runs

TENANT:   users ──┬──< sales >── customers
                  │      └──< sale_items >── products >── categories
                  └──< stock_movements >─────┘
```

Notes:

- Because the database is per tenant, SKUs and receipt numbers are automatically unique *within a tenant*. Two shops can both have SKU `A-001`.
- There are **no foreign keys between databases**. The tenant DB never references central tables.
- The MySQL user needs `CREATE`/`DROP` privileges on `tenant\_%` databases. A Docker init script grants exactly that, rather than using root.

## 8. Proposed API endpoints (`/api/v1`, JSON)

### Central — `admin.localhost`

| Method | Path | Auth |
|---|---|---|
| POST | `/platform/auth/login` · `/platform/auth/logout` · GET `/platform/auth/me` | guard `platform` |
| GET | `/platform/overview` | platform |
| GET/POST | `/platform/tenants` · GET/PATCH/DELETE `/platform/tenants/{id}` | platform |
| POST | `/platform/tenants/{id}/suspend` · `/activate` | platform |
| GET | `/platform/migrations/status` (pending per tenant) | platform |
| POST | `/platform/migrations/run` (`{tenant_ids?: string[]}`; all if omitted) | platform |
| GET | `/platform/migrations/runs` | platform |

### Tenant — `{tenant}.localhost`

| Method | Path | Role |
|---|---|---|
| GET | `/tenant` (public info: name, status, currency) | public |
| POST | `/auth/login` · `/auth/logout` · GET `/auth/me` | — / auth |
| GET | `/dashboard/summary` | auth (role-scoped) |
| CRUD | `/categories` | read: auth · write: admin |
| CRUD | `/products` (`?search=&category_id=&low_stock=&page=`) | read: auth · write: admin |
| GET | `/products/lookup?code=` | auth |
| GET | `/stock-movements` · POST `/products/{id}/stock-in` · `/products/{id}/adjustments` | admin |
| POST | `/sales` (checkout, `Idempotency-Key`) · GET `/sales`, `/sales/{id}` · POST `/sales/{id}/void` | auth / admin |
| CRUD | `/customers` | auth |
| CRUD | `/users` · PATCH `/users/{id}/status` | admin |
| GET/PUT | `/settings` | admin |
| GET | `/reports/sales` · `/reports/sales/export` | admin |

`GET /sanctum/csrf-cookie` is served on each host.

**Errors:**

- `422 {message, errors}`, plus 401, 403, 404 and 409.
- `403 {code: "tenant_suspended"}` triggers a dedicated "account suspended" page.
- An unknown subdomain returns `404 {code: "tenant_not_found"}`.

## 9. Development milestones

| # | Milestone | Main React/TS learning focus |
|---|---|---|
| **M1** | Repo + Docker Compose (nginx with wildcard subdomains, php-fpm, MySQL, node). Laravel and Vite scaffolds, plus a health endpoint shown in React. | Vite anatomy, strict `tsconfig`, TSX, first component |
| **M2** | Design system basics: Tailwind, layouts, Sidebar/Topbar, Button/Input/Card, **context detection + two router skeletons** | Props and typing, `children`, composition, React Router, discriminated unions |
| **M3** | **Tenancy foundation** (mostly backend): install stancl, central vs tenant migrations, `tenants:create` artisan command, subdomain identification, suspended/not-found handling, **isolation tests**. The frontend shows the tenant name from `/tenant`. | Fetching with `useEffect`, loading/error states, typing API responses |
| **M4** | Auth: platform guard and tenant guard, Sanctum SPA, ScopeSessions, login forms, ProtectedRoute, role guards | Context, custom hooks, RHF + Zod, mapping 422s to fields |
| **M5** | **Platform console**: tenant list, create-tenant wizard (provisioning), suspend/activate/delete, migrations console, audit log | Multi-step forms, confirmation dialogs, polling status | *(As built: TanStack Query was introduced here instead of M6, because the console's lists and mutations are where hand-written fetching stops scaling. A failed shop is deleted and recreated instead of having a "retry provisioning" action.)*
| **M6** | Categories CRUD (fetched by hand first, then refactored to TanStack Query) | Generics (`Paginated<T>`), queries/mutations, invalidation | *(As built: TanStack Query was already in place from M5. M6 added the first Laravel Policy (`CategoryPolicy`), the shared `useListParams()` hook and `ConfirmDialog`. "Can't delete a category that still has products" arrives with products in M7.)*
| **M7** | Products: search, filters, pagination, toasts | Derived state, debouncing, URL params as state | *(As built: the API requires money as JSON strings and refuses JSON numbers; cost price is visible to admins only (`ProductPolicy::viewCost`); archiving is a soft delete and keeps the SKU reserved; stock isn't editable in the product form; display currency is MYR until shop settings arrive in M10.)*
| **M8** | Inventory: stock-in, adjustments, history, low-stock | Pattern reuse, modal forms | *(As built: `StockService` is the only code that changes stock, using a transaction plus `lockForUpdate()`, and the `stock_movements` ledger is append-only with `balance_after`. Adjustments are signed with a required reason and can never go below zero. All staff read; admins record movements (`StockMovementPolicy`). The UI uses tabbed nested routes: /inventory and /inventory/movements. Proving the lock under truly parallel requests belongs with the M9 checkout concurrency test, which uses the same `StockService::record()`.)*
| **M9** | **POS checkout** (locking + concurrency test, cart, receipt) | `useReducer`, keyboard handling, refs | *(As built: `CheckoutService` locks products in id order, takes prices from the DB, computes with bcmath, and records `sale` movements through `StockService`. A repeated `Idempotency-Key` returns the original sale (200) rather than 409. Receipt numbers come from an atomic per-day counter (`LAST_INSERT_ID` upsert) using the app timezone (UTC) until shop settings exist. Linking a customer to a sale is deferred to M10 with customers. The race for the last unit is tested with two forked processes. The cart preview uses integer cents; the receipt shows server amounts.)*
| **M10** | Sales list/detail/void, Customers, Business settings | Nested routes, detail pages | *(As built: sales history with cashier scoping and shop-local date filters; `SaleVoidService` locks the sale, returns stock through `void` movements, and answers 409 on a second void; customers can be created by all staff and deleted only by admins, and not when they have sales; shop settings are one typed row (currency, timezone, receipt header and footer) instead of key/value, and the shop's display name stays on the central tenant; receipt numbers use the shop timezone. `TenantGate` was refactored to TanStack Query, and money is formatted in the shop's currency via `useFormatMoney()`.)*
| **M11** | Dashboard + Recharts, Reports + CSV, Users management | Charts, `useMemo` when justified | *(As built: a `SalesAnalytics` service shared by the dashboard and reports, with completed sales only, shop-local days via MySQL `CONVERT_TZ`, and exact decimal sums. Product and category rows are sales before discounts; totals reconcile gross − discounts = revenue. CSV export guards against formula injection. User management generates passwords shown once, blocks self-demotion and self-deactivation (so an active admin always remains), and signs deactivated users out on their next request. Charts follow the dataviz guidelines (single-series brand teal, validated); Recharts is lazy-loaded.)*
| **M12** | Hardening: error boundaries, a11y, test gaps, README, screenshots, GitHub Actions CI | Error boundaries, testing strategy | *(As built: GitHub Actions CI (backend on MySQL 8.4, frontend lint/types/tests/build); backend suite 3.3× faster (template tenant database copied per test, DELETE-based central cleanup); route-level and app-level error boundaries; accessibility pass (axe-core in tests, skip link, focus on navigation, page titles, contrast, landmarks); `kirasettle:demo` demo shop; Playwright screenshots; README, DEVELOPMENT and DEPLOYMENT guides. Screenshot review also fixed the POS grid hiding products beyond the first page and the cart being out of sight on phones.)*
| *Post-MVP* | Queued provisioning, impersonation, billing/plans, custom domains, multi-branch, returns | |

Multi-tenancy adds roughly two milestones (M3 and M5) and some complexity to every later one: every tenant test must run inside a tenant.

## 10. Dependencies (installed per milestone)

| Package | Version | Milestone | Purpose |
|---|---|---|---|
| Laravel | **13.x** | M1 | API framework |
| PHP (container) | **8.4-fpm** | M1 | Satisfies Laravel 13 (^8.3) and has mature extension support |
| MySQL (container) | **8.4 LTS** | M1 | Central + tenant databases |
| Nginx | stable-alpine | M1 | Wildcard `server_name`, `/api` → php-fpm, rest → Vite |
| React / react-dom | 19.3 | M1 | UI |
| Vite | 8.x | M1 | Dev server/bundler (`server.allowedHosts: ['.localhost']` for subdomains) |
| TypeScript | **7.0.x** | M1 | Ships with the official Vite `react-ts` template. *(Revised in M1: v0.3 said 6.0 because of `typescript-eslint`, but the template now lints with **oxlint**, which has no TypeScript version limit.)* |
| oxlint | 1.x | M1 | Linter from the Vite template (fast, Rust-based, includes React Hooks rules) |
| Tailwind + `@tailwindcss/vite` | 4.3 | M2 | Styling |
| lucide-react | 1.x | M2 | Icons |
| react-router | 8.x | M2 | Routing (declarative mode) |
| **stancl/tenancy** | **3.10.x** | M3 | DB-per-tenant, identification, tenant migrations |
| axios | 1.x | M3 | HTTP client with XSRF cookie support |
| laravel/sanctum | 4.x | M4 | SPA cookie auth |
| react-hook-form, zod, @hookform/resolvers | 7.x / 4.x | M4 | Forms and validation |
| @tanstack/react-query | 5.x | M6 | Server-state cache |
| recharts | 3.x | M11 | Charts |
| vitest, @testing-library/react, user-event, jsdom | 5.x / 16.x | M2 onward | Frontend tests |
| Pest | latest | M1 | Backend tests (decided) |

Exact versions are pinned by lockfiles at scaffold time.

## 11. Testing strategy

- **Isolation tests (M3+, mandatory):**
  - Create tenants A and B, and seed a product in A.
  - Assert that B's API cannot see it, that A's session cookie is rejected on B, and that tenant users cannot hit `/platform/*`.
  - Assert that suspended tenants get 403 and unknown subdomains get 404.
- **Tenant feature tests:** a reusable `TenantTestCase` creates one tenant DB, reuses it across tests and truncates between them. Re-creating DBs per test would be too slow.
- **Platform tests:**
  - Provisioning succeeds and creates the DB and admin user.
  - Provisioning failure is marked `failed`.
  - The migration runner records results.
- **Checkout:** DB prices, stock decrement, ledger rows, oversell rejection, idempotency, void restores stock. Plus a **concurrency test on MySQL**, not SQLite.
- **Frontend:** Vitest + RTL for the cart reducer, forms, ProtectedRoute and `getAppContext()`.
- **CI (M12):** GitHub Actions with a MySQL service runs `composer test`, `npm run lint`, `npm run typecheck` and `npm test`.

## 12. Local development & deployment

```
kirasettle/
├── backend/
├── frontend/
├── docker/
│   ├── nginx/default.conf      # server_name localhost *.localhost; /api,/sanctum → php; else → vite (HMR ws)
│   ├── php/Dockerfile          # php 8.4-fpm + pdo_mysql, bcmath, intl, zip, composer
│   └── mysql/init/01-grants.sql# central DB + user with CREATE/DROP on tenant\_% only
├── docs/
├── docker-compose.yml
├── .env.example
└── README.md
```

| Service | Purpose | Host port |
|---|---|---|
| `nginx` | Single entry for `admin.localhost` and `*.localhost` | **80** |
| `php` | php-fpm, artisan, composer (`docker compose exec php …`) | — |
| `mysql` | MySQL 8.4, volume `kirasettle_mysql_data` | **3307** (`FORWARD_DB_PORT` in `.env`). Only GUI clients use it; containers talk on the internal network at `mysql:3306`. |
| `node` | Vite dev server | — (behind nginx) |

### One project at a time

You run one Docker project at a time, so every project can own `http://localhost` (port 80).

- The compose file sets `name: kirasettle`, so containers, the network and volumes are prefixed `kirasettle_`. They never clash with another project's, even though the ports are the same.
- Before `docker compose up`, stop the other project with `docker compose down` (in its folder). Otherwise port 80 is already taken.
- Host ports are overridable in the root `.env` (`APP_PORT=80`, `FORWARD_DB_PORT=3307`).

### Sanctum and session configuration

*As built in M4:*

- **Stateful origin:** `config/sanctum.php` uses Sanctum's *current request host* placeholder. Because the SPA and API always share a host, every subdomain is stateful automatically, with no wildcard list. `SANCTUM_STATEFUL_DOMAINS` can still add extra domains.
- **Host-only cookies:** `SESSION_DOMAIN=null`, so each tenant subdomain has its own cookie jar.
- **Where sessions, cache and queue live:** in the **central** database, pinned in `config/session.php`, `cache.php` and `queue.php`. Tenancy switches the default connection to the tenant DB, which has none of these tables.
- **Session scoping:** `ScopeTenantSessions` (stancl's `ScopeSessions` with a no-session guard) ties each session to its tenant, and a session presented to another tenant gets 403.
- **Middleware order on tenant routes:** tenancy → Sanctum (session + CSRF) → `ScopeTenantSessions` → `AuthenticateSession` → `auth:web`. This is enforced through the middleware priority list in `TenancyServiceProvider`. Sanctum's own `authenticate_session` is set to `null`, so the tenant check runs first.
- **Guards:** `web` for tenant staff (tenant DB `users`) and `platform` for platform admins (central `platform_admins`). Platform routes exist only on `TENANCY_PLATFORM_DOMAIN` (admin.localhost).
- **Login throttling:** 5 failed attempts per minute per *scope + email + IP*. The scope is `tenant:<id>` or `platform`, because the cache is shared centrally.
- **Accounts:** created by artisan commands with a generated password shown once (`tenants:create`, `tenants:add-user`, `platform:create-admin`). There is no public sign-up.
- `config/tenancy.php` → `central_domains = ['localhost', 'admin.localhost']`

### Useful commands (README at M1)

```bash
docker compose up -d --build
docker compose exec php php artisan migrate                 # central
docker compose exec php php artisan tenants:migrate         # all tenants
docker compose exec php php artisan tenants:create acme "Acme Mart" owner@acme.test   # shop + DB + first admin (prints password)
docker compose exec php php artisan tenants:add-user acme cashier@acme.test "Siti" --role=cashier
docker compose exec php php artisan platform:create-admin you@kirasettle.test "Your Name"
docker compose exec php php artisan tenants:set-status acme suspended     # or active
docker compose logs -f php
docker compose down        # keep data
docker compose down -v     # wipe all DBs
```

### Deployment (M12)

- One VPS with Docker Compose in production mode.
- **Wildcard DNS** (`*.kirasettle.app`) and a **wildcard TLS certificate**, which needs a DNS-01 challenge through Caddy or Certbot with a DNS-provider plugin.
- Per-tenant database backups (`mysqldump` loop or managed MySQL).
- A queue worker for provisioning once that is moved off the request.

## 13. Risks and technical considerations

1. **Complexity vs learning.** Tenancy is mostly a backend concern. To keep React learning on track, M3 is backend-heavy with a light frontend, and the stancl internals will be explained rather than treated as magic.
2. **Cross-tenant leakage** is the worst-case bug. Mitigations:
   - DB-per-tenant
   - host-only cookies
   - ScopeSessions
   - separate guards
   - mandatory isolation tests
   - tenant-scoped cache keys and file storage. ⚠️ *M3 status:* stancl's Cache and Filesystem bootstrappers are **disabled**. The cache one needs a tag-capable store (Redis), and nothing uploads files yet. Until Redis is added, any cache key used in tenant context (e.g. login rate limiting in M4) must include the tenant id explicitly.
3. **Partial migrations across tenants.** Running migrations for every tenant can fail halfway. They run per tenant, each result is recorded, and failures are retryable. Tenant migrations must be backward-compatible.
4. **Provisioning failure** leaves an orphan DB. The `failed` status, a retry endpoint and a cleanup on delete handle it.
5. **MySQL privileges.** The app user needs to create databases. Grant this narrowly (`tenant\_%`) and never use root in `.env`.
   - stancl puts the database name into `CREATE`/`DROP DATABASE` unescaped, so tenant IDs are whitelisted by `App\Rules\TenantId`: `[a-z0-9-]`, 1–50 characters. The service validates even when the caller already did.
6. **Port 3306 is taken by the Homebrew MySQL installed directly in WSL**, not by another Docker project. The container's MySQL is published on 3307. Alternatively you can stop Homebrew MySQL (`brew services stop mysql`), but I won't change it.
7. **Low RAM (3.8 GiB).** Each tenant DB is small, but keep the test-tenant count low. Optionally raise the WSL memory limit (only with your approval).
8. **TypeScript 7 is new.** We use oxlint, not `typescript-eslint`, which does not support TS 7 yet. Some editor plugins or older tools may lag behind; pin TS 6.0 only if we hit a concrete incompatibility.
9. **`*.localhost` browser support.** Chrome, Edge and Firefox resolve it, Safari does not. Not an issue on WSL/Windows.
10. **Concurrency** must be tested on MySQL.
    - *As of M9:* the backend suite creates a real tenant database (with all tenant migrations) per test, about 3 s each, so the full suite takes about 6 minutes. Reusing a migrated template tenant between tests is planned for M12.
    - *As of M11:* the analytics SQL uses `CONVERT_TZ` with named zones, which needs MySQL's timezone tables. The Docker image loads them; a production database must too (most managed MySQL services do).
    - Never run two backend test runs at once: they share the `kirasettle_testing` and `tenant_test_*` databases.
11. **Money precision.** Decimal strings, and never trust JS floats.
12. **Newer major versions** (React Router 8, Vitest 5, Vite 8). Online tutorials may lag, so I'll flag API differences as we go.
