# KiraSettle

**A multi-tenant retail point of sale and inventory system.** Every shop gets its own subdomain and its own database; KiraSettle staff manage all shops from a central console.

[![CI](https://github.com/Amira4474/kirasettle/actions/workflows/ci.yml/badge.svg)](https://github.com/Amira4474/kirasettle/actions/workflows/ci.yml)

Laravel 13 · React 19 · TypeScript 7 · MySQL 8.4 · Docker

![Shop dashboard: today's sales, a 7-day revenue chart, low-stock alerts and recent sales](docs/screenshots/03-dashboard.png)

## Features

**Point of sale**
- Barcode/SKU entry (scanner-friendly) and a product grid; cart with quantities
- Cash (quick-cash buttons, change) or card; sale discount; optional customer with quick-add
- Printable receipts with the shop's own header and footer; works on a phone-sized screen

**Shop back office**
- Products and categories with search, filters and archiving; cost prices visible to admins only
- Inventory: stock-in and adjustments with reasons, and a full **stock ledger** (every change, who and why)
- Sales history with receipt view and **voids** (stock is returned through the ledger)
- Dashboard, reports by day / product / category, CSV export
- Staff accounts with roles (administrator, cashier); deactivation signs a user out immediately
- Shop settings: currency, timezone, receipt texts

**Platform console** (KiraSettle staff)
- Create shops (their database, migrations and first admin), suspend, reactivate, delete
- Run pending database migrations across all shops, with per-shop results
- Audit log of every platform action

## Screenshots

| | |
|---|---|
| ![Point of sale with a cart](docs/screenshots/04-pos.png) **Point of sale** | ![Payment dialog with quick-cash buttons and change](docs/screenshots/05-payment.png) **Payment** |
| ![Receipt after a sale](docs/screenshots/06-receipt.png) **Receipt** | ![Product catalogue with low-stock badges](docs/screenshots/07-products.png) **Products** |
| ![Stock ledger: every stock change with balance, reason and user](docs/screenshots/08-stock-ledger.png) **Stock ledger** | ![Sales report by product, reconciled with discounts](docs/screenshots/09-reports.png) **Reports** |
| ![Platform console listing tenant shops](docs/screenshots/10-platform-tenants.png) **Platform console** | ![The point of sale on a phone, with a checkout bar](docs/screenshots/11-mobile-pos.png) **On a phone** |

## Engineering highlights

The interesting problems in a POS are correctness problems. How KiraSettle handles them:

| Problem | Approach |
|---|---|
| **Money** | `DECIMAL(12,2)` in MySQL; decimal **strings** in the API (JSON numbers are rejected, because a float may already be rounded); `bcmath` in PHP; the browser previews in integer cents and never does authoritative arithmetic. |
| **Two cashiers sell the last unit at once** | Checkout runs in one transaction that locks the products (`SELECT … FOR UPDATE`, in id order to avoid deadlocks) before checking stock. A test forks **two processes** that race for the last unit; exactly one succeeds. |
| **Double click / network retry** | Every checkout carries an `Idempotency-Key`; a retry returns the original sale instead of charging twice. The POS reuses the key only for an identical cart. |
| **Prices** | The client sends product ids and quantities only; prices and totals come from the database. Receipts keep a snapshot of name and price. |
| **Stock you can trust** | A single `StockService` changes stock, always together with an append-only ledger entry (`balance_after`). Tests check that every product's stock equals the sum of its ledger. |
| **Tenant isolation** | Database per tenant (`stancl/tenancy`), identified by subdomain. Sessions are bound to their shop (a copied cookie gets 403), and isolation tests run against real databases. |
| **Authentication** | Laravel Sanctum with HttpOnly session cookies and CSRF; no tokens in browser storage; separate guards for shop staff and platform admins; login throttling per shop, email and IP. |
| **Reports that add up** | Sales by product are reported *before* discounts, and the totals show gross − discounts = revenue. Days follow each shop's timezone (`CONVERT_TZ`). CSV exports are protected against formula injection. |
| **Authorisation** | Laravel policies on every endpoint (the React UI only hides what the API already refuses). |

More decisions and their reasons: [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md).

## Architecture

```
Browser ──► acme.localhost ──► nginx ──┬── /api, /sanctum ──► Laravel (php-fpm)
                                       └── everything else ─► React SPA (Vite)

Laravel ──► kirasettle_central   tenants, domains, platform admins, audit log, sessions
        └─► tenant_acme          users, catalogue, stock ledger, sales, customers, settings
            tenant_demo          … one database per shop
```

| Layer | Stack |
|---|---|
| Frontend | React 19, TypeScript 7 (strict), Vite 8, Tailwind CSS 4, React Router 8, TanStack Query 5, React Hook Form + Zod, Recharts (lazy-loaded), axios |
| Backend | Laravel 13 (PHP 8.4), Sanctum, stancl/tenancy 3, Form Requests, API Resources, Policies, services for workflows |
| Data | MySQL 8.4: central database + one database per tenant |
| Quality | Pest (feature tests on real MySQL), Vitest + React Testing Library, axe-core accessibility checks, oxlint, GitHub Actions CI |
| Environment | Docker Compose: nginx, php-fpm, MySQL, Node |

## Try it locally

Requires Docker. Full instructions: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

```bash
cp .env.example .env && cp backend/.env.example backend/.env   # then set the database passwords
docker compose build
docker compose run --rm --no-deps php composer install
docker compose run --rm --no-deps php php artisan key:generate
docker compose run --rm --no-deps node npm install
docker compose up -d
docker compose exec php php artisan migrate
docker compose exec php php artisan kirasettle:demo     # demo shop; prints its logins once
```

Then open **http://demo.localhost** and sign in with the printed owner or cashier account.

To fill a shop that already exists for a presentation (about 75 products in 10 categories, regular customers, two months of sales, deliveries and a few low-stock alerts), without touching its users or data:

```bash
docker compose exec php php artisan kirasettle:demo-data acme   # --days=60 --staff=2
```

## Tests

```bash
docker compose exec php ./vendor/bin/pest     # 144 backend tests on real MySQL (~3 min)
docker compose exec node npm test             # 133 frontend tests, including axe-core accessibility checks
```

CI runs both suites, the linter, the TypeScript compiler and the production build on every push.

## Documentation

- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md): setup, commands, tenants, tests, troubleshooting
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): what changes for production
- [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md): requirements, architecture, milestones and the decisions made while building
- [CHANGELOG.md](CHANGELOG.md): what each version added

## Status

The MVP (Milestones 1–12 of the plan) is complete. Possible next steps: production Docker images, queued shop provisioning, returns and partial refunds, multiple branches per shop, dark mode.
