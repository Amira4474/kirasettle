# Changelog

All notable changes to KiraSettle are recorded here.
Versions follow [Semantic Versioning](https://semver.org/). Before 1.0.0, each completed milestone bumps the minor version.

## [1.3.0] - 2026-12-09

### Added
- **Platform admins** page in the platform console (System → Platform admins): list and search admins, add one with a generated one-time password, edit name and email, deactivate or reactivate, and reset another admin's password. You can't deactivate yourself or reset your own password (use Change password). Every change is recorded in the audit log, naming the admin affected.
- The platform console sign-in page (`admin.localhost/login`) has a "Back to KiraSettle website" link, like the shop sign-in pages.

### Fixed
- Platform console sessions now end when they should: a deactivated platform admin is signed out on their next request, and a password change or reset signs the admin out of their other sessions. Before, an open session kept working until it expired.

## [1.2.0] - 2026-12-09

### Added
- Change your own password: a key button next to "Sign out", for shop admins, staff and platform admins. It asks for the current password and needs 8+ characters with letters and numbers. Attempts are rate-limited. Other signed-in devices are signed out (shop accounts), and the change is recorded in the platform audit log (platform admins).
- `kirasettle:demo-data {tenant}` fills an existing shop for demonstrations: about 75 products in 10 categories with barcodes, 25 regular customers, two extra cashiers and 60 days of sales with supplier deliveries, stock write-offs, a few voids and real low-stock alerts. It only adds; existing users, products and sales are kept.

### Changed
- `kirasettle:demo` uses the same, larger catalogue and takes `--days` (default 60).

## [1.1.0] - 2026-12-08

### Added
- The app version (from `frontend/package.json`) is shown in the header next to the context badge, e.g. `v1.0.0`. Bump `version` in `frontend/package.json` with each release.
- `localhost` is now a marketing website modelled on RasaHub's: sticky nav, hero with an HTML till mock-up and a scrolling highlights strip, feature grid, a screenshot tour (real screens in `frontend/public/screens`), "How it works", pricing with a monthly/yearly toggle (placeholder prices), sample testimonials, about, FAQ and a closing call to action. Copy lives in `frontend/src/features/landing/content.ts`. **Shop admin** and **Staff** sign-in buttons ask for a shop code first, then go to `{code}.localhost/login?as=admin|staff`. The platform console is only a small key icon in the footer.
- The shop login page shows the shop code, the role picked on the website, and a "Not your shop?" link back to the website.

## [1.0.0] - 2026-12-04

### Added: Milestone 12, hardening
- GitHub Actions CI: backend tests on a MySQL 8.4 service, frontend lint, type check, tests and production build, on every push and pull request.
- `php artisan kirasettle:demo [--id] [--fresh]`: a reproducible demo shop (catalogue, stock, staff, customers, three weeks of sales, a void) built through the real services, with a test that checks every product's ledger balances.
- Error boundaries: a crashing page shows an error inside the layout (navigation keeps working); an app-level boundary catches errors outside the router.
- Accessibility: automated axe-core checks on the main pages, a "Skip to main content" link, focus moved to the main content after navigation, page titles, `<main>` landmarks on stand-alone screens, contrast fixes (no `slate-400` text).
- Phone-sized POS: a fixed checkout bar with item count, total, "View cart" and Checkout.
- POS product grid loads 48 products and says when more exist (`per_page` on the products API).
- Screenshots (`docs/screenshots`, regenerated with `capture.mjs` + Playwright); portfolio README; `docs/DEVELOPMENT.md` and `docs/DEPLOYMENT.md`.

### Changed
- Backend tests 3.3× faster (630 s → 190 s): tenant databases are copied from a migrated template (`TenantSchemaInstaller` interface, real migrations kept for the provisioning tests), and central tables are emptied with `DELETE` instead of `TRUNCATE`.
- Local MySQL relaxes crash durability for speed (development only; see DEPLOYMENT.md).
- Frontend async test queries wait up to 5 s (fixes timing-dependent failures under parallel load).

## [0.11.0] - 2026-12-01

Dashboard, reports and user management (Milestone 11 of [the project plan](docs/PROJECT_PLAN.md)).

### Added: Milestone 11, dashboard, reports and user management
- `SalesAnalytics` service: completed sales only, days in the shop's timezone (MySQL `CONVERT_TZ`), exact DECIMAL sums returned as strings, optional cashier scope.
- `GET /dashboard/summary`: today's revenue, transactions, items and average sale; last 7 days (quiet days included); low-stock products; recent sales. Cashiers see their own figures.
- Reports (admins): sales by day, product or category for a date range (max one year), with gross sales, discounts and revenue totals that reconcile; CSV export (`streamDownload`, UTF-8 BOM, formula-injection protection).
- User management (shop admins): create staff with a generated one-time password, edit role and active status, reset password; admins can't demote or deactivate themselves; `EnsureUserIsActive` signs deactivated users out on their next request.
- Frontend: dashboard with stat tiles, a 7-day revenue column chart (Recharts) with hover tooltip and table view, and low-stock and recent-sales cards; reports page with date presets, grouping tabs, ranked bars and tables, and a CSV link; users page with one-time-password dialogs.
- `useListParams().setFilters()` updates several URL filters at once (fixes date presets changing only one end).
- Recharts is lazy-loaded (`React.lazy` + `Suspense`): the main bundle went from 1,090 kB to 674 kB.

## [0.10.0] - 2026-12-01

Sales history with voids, customers and shop settings (Milestone 10 of [the project plan](docs/PROJECT_PLAN.md)).

### Added: Milestone 10, sales history, customers and shop settings
- Sales list (receipt search, status, shop-local date range, customer filter); cashiers see only their own sales. Receipt detail page with print.
- Voiding (admins, reason required): `SaleVoidService` locks the sale, marks it voided with who/when/why, and returns every item's stock through `void` movements, including archived products. A second void answers 409.
- Customers: tenant table and CRUD; all staff create and edit, admins delete (409 when the customer has sales). Optional customer on checkout, with a picker and quick-add in the POS payment dialog.
- Shop settings (one typed row): currency, timezone, receipt header/footer, plus the shop name (central tenant). Receipt numbers follow the shop's timezone; `/tenant` exposes currency and timezone.
- Frontend: sales, sale detail with void dialog, customers and settings pages; shared `Receipt` component (header/footer, customer, VOIDED stamp); `Textarea` component; money formatted in the shop's currency (`useFormatMoney`).

### Changed
- `TenantGate` uses TanStack Query (was hand-written `useEffect` fetching); saving settings updates the cached shop name and currency without a reload.

## [0.9.0] - 2026-12-01

The point of sale: safe, exact and concurrent checkout (Milestone 9 of [the project plan](docs/PROJECT_PLAN.md)).

### Added: Milestone 9, POS checkout
- Tenant `sales`, `sale_items` (name, SKU and price snapshots) and `receipt_sequences` tables.
- `CheckoutService`: one transaction, products locked in id order (`lockForUpdate`), prices from the database (never the client), bcmath arithmetic on decimal strings, stock checked before anything is written, `sale` stock movements recorded through `StockService` with a reference to the sale.
- Idempotent checkout: the POS sends an `Idempotency-Key` header; a retry with the same key returns the original sale (200) instead of charging twice.
- Atomic per-day receipt numbers (`KS-YYYYMMDD-0001`).
- Cash (with change) and card payments; fixed-amount discount that can't exceed the subtotal.
- `SalePolicy`: every staff member can sell; receipts are visible to admins and the selling cashier.
- `GET /products/lookup?code=`: exact barcode/SKU lookup for scanners.
- Concurrency test: two forked processes race for the last unit; exactly one sale succeeds.
- POS page: barcode/SKU field (scanner-friendly), product search grid, cart built with `useReducer` (pure, unit-tested reducer), integer-cent preview totals, idempotency key reused only for identical retries, printable receipt from server amounts.
- POS layout: the cart list fills the panel; discount, payment method, cash received (with quick-cash buttons: exact, RM 10/20/50/100) and change live in a Payment dialog opened by the Pay button.

## [0.8.0] - 2026-12-01

Inventory: an auditable stock ledger (Milestone 8 of [the project plan](docs/PROJECT_PLAN.md)).

### Added: Milestone 8, inventory
- Tenant `stock_movements` ledger (append-only): product, user, type (`stock_in`, `adjustment`, plus `sale`/`void` for later milestones), signed quantity, balance after, reason, polymorphic reference.
- `StockService`, the only code that changes stock: a database transaction with a row lock (`lockForUpdate`), the product's cached quantity and the ledger entry saved together, never below zero.
- API: `POST /products/{id}/stock-in`, `POST /products/{id}/adjustments` (reason required), `GET /stock-movements` (filter by product and type).
- `StockMovementPolicy`: all staff read the history; only admins receive or adjust stock.
- Inventory section with tabs (nested routes): stock levels with Stock in / Adjust / History actions and a live "new stock" preview, and the movements ledger with type and product filters.

## [0.7.0] - 2026-12-01

The product catalogue: categories and products (Milestones 6 and 7 of [the project plan](docs/PROJECT_PLAN.md)).

### Added: Milestone 6, categories
- Tenant `categories` table (unique name per shop, auto-generated unique slug) via a new tenant migration.
- First Laravel Policy, `CategoryPolicy`: all staff can view; only shop admins create, edit and delete (403 otherwise).
- Categories API: list with search and pagination, create, show, update, delete.
- Categories page: search and paging in the URL, one create/edit dialog, delete confirmation, read-only view for cashiers.
- Reusable `useListParams()` hook (extracted from the tenants page) and `ConfirmDialog`.

### Added: Milestone 7, products
- Tenant `products` table: category (required), unique SKU and barcode, name, `DECIMAL(12,2)` price and cost, stock quantity, reorder level, active flag, soft deletes.
- Money handled as decimal strings end to end. The API refuses JSON numbers for money, and the UI never does arithmetic with amounts.
- `ProductPolicy`: all staff read, admins manage. Cost prices are left out of API responses for cashiers.
- Products API with search (name, SKU, exact barcode), category, status and low-stock filters; archiving (soft delete) keeps SKUs reserved.
- Deleting a category that still has products (including archived ones) answers 409 `category_has_products`.
- Products page: filters in the URL, low-stock badges, create/edit form (money inputs validated in the browser), archive confirmation, read-only view for cashiers.
- `Checkbox` component; `Select` gained an `error` prop; `formatMoney()` helper.

## [0.5.0] - 2026-12-01

Authentication and the platform console (Milestones 4 and 5 of [the project plan](docs/PROJECT_PLAN.md)).

### Added: Milestone 4, authentication
- Laravel Sanctum SPA authentication with HttpOnly session cookies and CSRF protection. No tokens in browser storage.
- Separate sign-in for shop staff (`web` guard, tenant database) and platform admins (`platform` guard, central `platform_admins` table on `admin.localhost` only).
- Staff roles (`admin`, `cashier`) and deactivation (`is_active`) through a new tenant migration.
- Sessions bound to their tenant (`ScopeTenantSessions`); a session copied to another shop gets 403.
- Login throttling per tenant, email and IP; generic error messages that don't reveal which accounts exist.
- Commands: `tenants:create` now creates the first admin, plus new `tenants:add-user` and `platform:create-admin`. Passwords are generated and printed once.
- Frontend: `AuthProvider` + `useAuth`, login pages with React Hook Form + Zod, server errors shown on fields, `RequireAuth` / `RequireRole` route guards, role-filtered sidebar, user menu with sign-out, automatic CSRF refresh on 419.

### Added: Milestone 5, platform console
- Console pages on `admin.localhost`: overview (shop counts, newest shops, recent activity), tenant list (search, status filter, pagination via the URL), shop details, migrations, audit log.
- Create shops from the browser: database, tenant migrations and first admin, with the password shown once.
- Suspend, reactivate and delete shops. Deleting is permanent and only allowed for suspended or failed shops, after typing the shop address.
- Tenant migrations console: pending migrations per shop, run for one or all shops, and run history with output (`tenant_migration_runs`).
- Central audit log (`platform_audit_logs`) of sign-ins and every tenant action, including those run from artisan.
- TanStack Query for server data (cache, invalidation after changes), toast notifications, and native `<dialog>` modals.

### Changed
- Missing records on the API answer `{"message": "Not found."}` instead of exposing model class names.

## [0.3.0] - 2026-11-30

First published version: development environment, design system and the multi-tenancy foundation (Milestones 1–3 of [the project plan](docs/PROJECT_PLAN.md)).

### Added

**Milestone 1: environment and scaffolding**
- Docker Compose environment: nginx, PHP 8.4-FPM, MySQL 8.4 LTS and Node 24, served on `http://localhost` and `*.localhost`.
- Laravel 13 API with a versioned `/api/v1/health` endpoint, tested with Pest.
- React 19 + TypeScript 7 + Vite 8 frontend.

**Milestone 2: design system, layout and routing**
- Tailwind CSS v4 design tokens and UI components: Button, Input, Card, Badge, Spinner, PageHeader, EmptyState.
- Responsive SaaS layout with sidebar, top bar and mobile navigation.
- React Router route trees chosen by hostname: landing page, platform console (`admin.localhost`) and tenant app (`{tenant}.localhost`).
- Vitest + React Testing Library test setup.

**Milestone 3: multi-tenancy foundation**
- Database-per-tenant multi-tenancy with `stancl/tenancy`: a central database for the tenant registry, plus one `tenant_<id>` database per shop.
- `TenantProvisioningService`, which creates the database, runs tenant migrations and records the `active` or `failed` status.
- Strict subdomain identification, with JSON errors `tenant_not_found` (404), `tenant_suspended` (403) and `tenant_unavailable` (503).
- `GET /api/v1/tenant` endpoint and the `tenants:create` / `tenants:set-status` artisan commands.
- Tenant ID whitelist (`App\Rules\TenantId`), because the ID becomes part of a MySQL database name.
- Isolation tests proving one tenant cannot see another tenant's data.
- Frontend `TenantGate`: loads the shop, provides it through React Context, and shows full-page states for missing, suspended or unavailable shops.
- Shared axios API client with a typed error helper.

### Not yet implemented
- Authentication and roles (Milestone 4), the platform console's tenant management (Milestone 5), and all POS and inventory features (Milestones 6–11).
