# KiraSettle

A multi-tenant retail POS and inventory management system.

- **Frontend:** React 19 + TypeScript 7 + Vite 8 (`frontend/`)
- **Backend:** Laravel 13 REST API on PHP 8.4 (`backend/`)
- **Database:** MySQL 8.4: one central database, plus one database per tenant (from Milestone 3)
- **Local environment:** Docker Compose (nginx, php-fpm, MySQL, Node)

The project plan is in [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md).

> **Status:** Milestones 1–3 are done: environment, design system, layout and routing, and multi-tenancy (one database per shop, identified by subdomain). Feature pages are placeholders until their milestones.

---

## Requirements

- Docker with Docker Compose v2+ (tested with Docker 29.8 / Compose 5.5)
- Free host ports **80** (web) and **3307** (MySQL for database clients)

PHP, Composer, Node and MySQL installed on your machine are **not** used. Everything runs in containers.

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

# 5. Create a demo shop (its own database tenant_acme) and its first admin.
#    The admin's password is generated and printed once. Store it.
docker compose exec php php artisan tenants:create acme "Acme Mart" owner@acme.test

# 6. Optional: a platform admin for the console at http://admin.localhost
docker compose exec php php artisan platform:create-admin you@kirasettle.test "Your Name"
```

Open **http://acme.localhost** and sign in as `owner@acme.test`. You should see the Acme Mart dashboard with *API: Online* and *Database: Connected*.

## URLs

| URL | What |
|---|---|
| http://localhost | React app (served by Vite through nginx) |
| http://admin.localhost | Platform console (layout + navigation; features from Milestone 5) |
| http://{tenant}.localhost | A shop, e.g. http://acme.localhost. Unknown shops show "Shop not found". |
| http://acme.localhost/api/v1/tenant | The current shop as JSON |
| http://localhost/api/v1/health | API health check (JSON) |
| http://localhost/up | Laravel's built-in liveness check |
| `127.0.0.1:3307` | MySQL for DBeaver / TablePlus (user and password from `.env`) |

`*.localhost` subdomains resolve automatically in Chrome, Edge and Firefox, so no hosts-file changes are needed.

## Everyday commands

```bash
docker compose up -d                 # start
docker compose ps                    # status
docker compose logs -f php           # follow logs (php | nginx | node | mysql)
docker compose down                  # stop (data is kept)
docker compose up -d --build         # rebuild images after changing docker/*
docker compose down -v               # stop AND delete the MySQL volume (all data!)
```

### Backend (run inside the `php` container)

```bash
docker compose exec php php artisan migrate
docker compose exec php ./vendor/bin/pest          # tests (uses kirasettle_testing DB)
docker compose exec php composer require vendor/package
docker compose exec php php artisan route:list
```

### Tenants

Each shop (tenant) has its own database `tenant_<id>`. Its address is `http://<id>.localhost`.

```bash
docker compose exec php php artisan tenants:create acme "Acme Mart" owner@acme.test   # DB + migrations + first admin
docker compose exec php php artisan tenants:add-user acme cashier@acme.test "Siti" --role=cashier
docker compose exec php php artisan tenants:list
docker compose exec php php artisan tenants:set-status acme suspended  # or: active
docker compose exec php php artisan tenants:migrate                    # run new tenant migrations for all shops
```

Accounts have no sign-up page. Each command above prints a generated password **once**. Run the command again with a different email if you lose it.

| Who | Signs in at | Created with |
|---|---|---|
| Shop administrator / cashier | `http://<shop>.localhost/login` | `tenants:create` (first admin), `tenants:add-user` |
| Platform admin (KiraSettle staff) | `http://admin.localhost/login` | `platform:create-admin` |

The **platform console** (http://admin.localhost) can also create shops (the first admin's password is shown once), suspend, reactivate and delete them (suspended shops only, after typing the shop address), run pending tenant migrations for one or all shops, and show the audit log of every platform action. Changes made with the artisan commands appear there too, attributed to "System".

| Migrations folder | Runs in | Command |
|---|---|---|
| `backend/database/migrations/` | central DB `kirasettle_central` (tenant registry, sessions, cache, jobs) | `php artisan migrate` |
| `backend/database/migrations/tenant/` | every tenant DB (users, and later products and sales) | `php artisan tenants:migrate` |

Backend tests create real `tenant_test_*` databases and drop them afterwards. Your `tenant_*` development databases are never touched.

### Frontend (run inside the `node` container)

```bash
docker compose exec node npm test            # Vitest + React Testing Library (once)
docker compose exec node npm run test:watch  # re-run tests on every save
docker compose exec node npm run typecheck   # TypeScript compiler, no output = no errors
docker compose exec node npm run lint        # oxlint
docker compose exec node npm run build       # production build into frontend/dist
docker compose exec node npm install package-name
```

## How the pieces fit together

```
Browser ──► nginx :80 ──┬── /api/*, /sanctum/*, /up ──► php (php-fpm) ──► Laravel ──► mysql:3306
                        └── everything else ─────────► node (Vite :5173) ──► React SPA
```

- The SPA and the API share **one origin**, so Sanctum session cookies work and no CORS setup is needed (Milestone 4).
- Containers reach each other by service name (`php`, `mysql`, `node`) on the `kirasettle_default` network.

### Services

| Service | Image | Purpose |
|---|---|---|
| `nginx` | `nginx:1.30.5-alpine` | Entry point. Routes requests to Laravel or Vite. Handles all `*.localhost` subdomains. |
| `php` | built from `php:8.4.28-fpm-trixie` (`docker/php/Dockerfile`) | Laravel runtime, Composer, artisan, Pest |
| `mysql` | `mysql:8.4.13` | Central DB `kirasettle_central`, test DB `kirasettle_testing`, one `tenant_<id>` DB per shop |
| `node` | built from `node:24.21.0-trixie-slim` (`docker/node/Dockerfile`) | Vite dev server with hot reload |

### Configuration files

| File | Purpose |
|---|---|
| `docker-compose.yml` | Defines the four services, ports, mounts and the MySQL volume |
| `.env` / `.env.example` | Docker settings: ports, your UID/GID, MySQL credentials |
| `docker/nginx/default.conf` | Routing rules (API → PHP, rest → Vite, websocket for hot reload) |
| `docker/php/Dockerfile` | PHP extensions (pdo_mysql, bcmath, intl, zip, pcntl), Composer, non-root user |
| `docker/php/php.ini`, `php-fpm.conf` | Dev PHP settings and a small worker pool |
| `docker/node/Dockerfile` | Node 24 with a non-root user matching yours |
| `docker/mysql/conf.d/kirasettle.cnf` | Small memory footprint, utf8mb4 |
| `docker/mysql/init/01-grants.sh` | First start only: creates the test DB and grants the app user `tenant_*` databases |
| `backend/.env` | Laravel settings (`DB_HOST=mysql`, `DB_PORT=3306`) |

### Data and persistence

| Data | Stored in | Survives `down` | Removed by `down -v` |
|---|---|---|---|
| Source code, `vendor/`, `node_modules/` | the project folder (bind mounts) | yes | no |
| MySQL data | Docker volume `kirasettle_mysql_data` | yes | **yes** |

`vendor/` and `node_modules/` are deliberately in the project folder, not in Docker volumes, so VS Code can read them for PHP and TypeScript autocompletion.

> The MySQL init script runs only when the volume is first created. If you change it, run `docker compose down -v` (this deletes local data) and start again.

## Troubleshooting

- **Port 80 already in use:** another project is running. Stop it, or set `APP_PORT=8080` in `.env` and use http://localhost:8080.
- **Health card says "Cannot reach the API":** check `docker compose ps` and `docker compose logs php nginx`.
- **Database: Unreachable:** check that `DB_PASSWORD` in `backend/.env` equals `MYSQL_PASSWORD` in `.env`, then see `backend/storage/logs/laravel.log`.
