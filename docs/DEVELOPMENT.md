# KiraSettle — Development guide

Everything needed to run, test and work on KiraSettle locally. For an overview of the project, see the [README](../README.md).

## Requirements

- Docker with Docker Compose v2+ (tested with Docker 29.8 / Compose 5.5). On Windows: Docker Desktop with WSL integration enabled for your distro.
- Free host ports **80** (web) and **3307** (MySQL for database clients).

PHP, Composer, Node and MySQL installed on your machine are **not** used: everything runs in containers.

> Run one Docker project at a time. Stop any other project that uses port 80 first (`docker compose down` in its folder).

## First-time setup

```bash
# 1. Docker settings. Then edit .env and set real passwords.
cp .env.example .env

# 2. Laravel settings. DB_PASSWORD must equal MYSQL_PASSWORD from step 1.
cp backend/.env.example backend/.env

# 3. Build the images and install dependencies.
docker compose build
docker compose run --rm --no-deps php composer install
docker compose run --rm --no-deps php php artisan key:generate
docker compose run --rm --no-deps node npm install

# 4. Start everything, then create the central database tables.
docker compose up -d
docker compose exec php php artisan migrate

# 5. A demo shop with products, stock, customers and three weeks of sales.
#    Prints the shop's URL and its owner and cashier passwords (once).
docker compose exec php php artisan kirasettle:demo

# 6. A platform admin for the console at http://admin.localhost (prints the password once).
docker compose exec php php artisan platform:create-admin you@example.test "Your Name"
```

Open **http://demo.localhost** and sign in as `owner@demo.test`.

`kirasettle:demo --fresh` deletes and recreates the demo shop. It uses a fixed random seed, so it produces the same shop every time (dated up to today).

## URLs

| URL | What |
|---|---|
| http://localhost | Landing page ("go to your shop", platform console link) |
| http://admin.localhost | Platform console (platform admins) |
| http://{shop}.localhost | A shop, e.g. http://demo.localhost. Unknown shops show "Shop not found". |
| http://demo.localhost/api/v1/tenant | The current shop as JSON (public) |
| http://localhost/api/v1/health | API health check (JSON) |
| `127.0.0.1:3307` | MySQL for DBeaver / TablePlus (user and password from `.env`) |

`*.localhost` subdomains resolve automatically in Chrome, Edge and Firefox, so no hosts-file changes are needed.

## Accounts

There is no public sign-up. Every command below prints a generated password **once**.

| Who | Signs in at | Created with |
|---|---|---|
| Shop administrator / cashier | `http://<shop>.localhost/login` | `tenants:create` (first admin), `tenants:add-user`, the shop's Users page |
| Platform admin (KiraSettle staff) | `http://admin.localhost/login` | `platform:create-admin` |

## Everyday commands

```bash
docker compose up -d                 # start
docker compose ps                    # status
docker compose logs -f php           # follow logs (php | nginx | node | mysql)
docker compose down                  # stop (data is kept)
docker compose up -d --build         # rebuild images after changing docker/*
docker compose down -v               # stop AND delete the MySQL volume (all data!)
```

### Backend (inside the `php` container)

```bash
docker compose exec php php artisan migrate
docker compose exec php ./vendor/bin/pest                 # all backend tests (~3 min)
docker compose exec php ./vendor/bin/pest --filter=Checkout
docker compose exec php php artisan route:list
```

### Tenants

Each shop (tenant) has its own database `tenant_<id>` and lives at `http://<id>.localhost`.

```bash
docker compose exec php php artisan tenants:create acme "Acme Mart" owner@acme.test   # DB + migrations + first admin
docker compose exec php php artisan tenants:add-user acme cashier@acme.test "Siti" --role=cashier
docker compose exec php php artisan tenants:list
docker compose exec php php artisan tenants:set-status acme suspended  # or: active
docker compose exec php php artisan tenants:migrate                    # new tenant migrations, all shops
```

The platform console can do the same from the browser (create, suspend, reactivate, delete, run migrations), and its audit log records every action, including the artisan ones (as "System").

| Migrations folder | Runs in | Command |
|---|---|---|
| `backend/database/migrations/` | central DB `kirasettle_central` (tenant registry, platform admins, audit log, sessions, cache, jobs) | `php artisan migrate` |
| `backend/database/migrations/tenant/` | every tenant DB (users, catalogue, stock, sales, customers, settings) | `php artisan tenants:migrate` |

### Frontend (inside the `node` container)

```bash
docker compose exec node npm test            # Vitest + React Testing Library + axe-core
docker compose exec node npm run test:watch  # re-run tests on every save
docker compose exec node npm run typecheck   # TypeScript compiler, no output = no errors
docker compose exec node npm run lint        # oxlint
docker compose exec node npm run build       # production build into frontend/dist
```

## Tests

| Suite | What | Notes |
|---|---|---|
| Backend: Pest feature tests | HTTP API, services, commands, against **real MySQL** | Each test creates real `tenant_test_*` databases (copied from a migrated template, `tests/Support/TemplateSchemaInstaller.php`) and drops them afterwards. Your `tenant_*` dev databases are never touched. |
| Frontend: Vitest + RTL | Components and pages through the real router, with `fetch` mocked (`src/test/mockApi.ts`) | `src/test/a11y.test.tsx` runs **axe-core** on the main pages. |
| CI | `.github/workflows/ci.yml` | Both suites, lint, type check and build on every push and pull request. |

**Never run two backend test runs at the same time:** they share the `kirasettle_testing` and `tenant_test_*` databases and would wipe each other's data.

The checkout concurrency test forks two PHP processes (`pcntl_fork`) that race for the last unit of stock; exactly one may succeed.

## Screenshots

`docs/screenshots/capture.mjs` regenerates the README screenshots with Playwright from the running stack. The usage is at the top of the file. It needs the demo shop and a platform admin.

## How the pieces fit together

```
Browser ──► nginx :80 ──┬── /api/*, /sanctum/*, /up ──► php (php-fpm) ──► Laravel ──► mysql:3306
                        └── everything else ─────────► node (Vite :5173) ──► React SPA
```

- The SPA and the API share **one origin** per host, so Sanctum session cookies work and no CORS setup is needed.
- Containers reach each other by service name (`php`, `mysql`, `node`) on the `kirasettle_default` network.

### Services

| Service | Image | Purpose |
|---|---|---|
| `nginx` | `nginx:1.30.5-alpine` | Entry point. Routes requests to Laravel or Vite for every `*.localhost` host. |
| `php` | built from `php:8.4.28-fpm-trixie` (`docker/php/Dockerfile`) | Laravel runtime, Composer, artisan, Pest |
| `mysql` | `mysql:8.4.13` | Central DB, test DB, one `tenant_<id>` DB per shop |
| `node` | built from `node:24.21.0-trixie-slim` (`docker/node/Dockerfile`) | Vite dev server with hot reload |

### Configuration files

| File | Purpose |
|---|---|
| `docker-compose.yml` | The four services, ports, mounts and the MySQL volume |
| `.env` / `.env.example` | Docker settings: ports, your UID/GID, MySQL credentials |
| `docker/nginx/default.conf` | Routing (API → PHP, rest → Vite, websocket for hot reload) |
| `docker/php/Dockerfile` | PHP extensions (pdo_mysql, bcmath, intl, zip, pcntl), Composer, non-root user |
| `docker/mysql/conf.d/kirasettle.cnf` | Small memory footprint, utf8mb4, and **dev-only** relaxed durability (faster DDL for tests) |
| `docker/mysql/init/01-grants.sh` | First start only: creates the test DB and grants the app user `tenant_*` databases |
| `backend/.env` | Laravel settings (`DB_HOST=mysql`, tenancy domains) |

### Data and persistence

| Data | Stored in | Survives `down` | Removed by `down -v` |
|---|---|---|---|
| Source code, `vendor/`, `node_modules/` | the project folder (bind mounts) | yes | no |
| MySQL data (all databases) | Docker volume `kirasettle_mysql_data` | yes | **yes** |

`vendor/` and `node_modules/` are deliberately in the project folder, not in Docker volumes, so VS Code can read them for PHP and TypeScript autocompletion.

> The MySQL init script runs only when the volume is first created. If you change it, run `docker compose down -v` (this deletes local data) and start again.

## Troubleshooting

- **`docker` not found in WSL:** start Docker Desktop and enable *Settings → Resources → WSL integration* for your distro.
- **Port 80 already in use:** another project is running. Stop it, or set `APP_PORT=8080` in `.env` and use http://localhost:8080.
- **"Cannot reach the API":** check `docker compose ps` and `docker compose logs php nginx`.
- **Database unreachable:** `DB_PASSWORD` in `backend/.env` must equal `MYSQL_PASSWORD` in `.env`; see `backend/storage/logs/laravel.log`.
- **Lost a password:** reset it on the shop's Users page, or for a platform admin on the console's Platform admins page (another admin does this). If no admin can sign in, create another account with a new email (`tenants:add-user`, `platform:create-admin`).
